"""Plano → pistas separadas → mixagem → master. Usa arquivo em disco como memória (vídeo de 9 min cabe em máquina simples)."""
import hashlib, json, os, re, subprocess
import numpy as np
from .tempo import SR, segundos
from .plano import fala_ativa, semente

VERSAO = '1.1'
BUSES = ('VOZ', 'FOLEY', 'PERSONAGENS', 'AMBIENCIA', 'DESTAQUES', 'TRILHA')
db = lambda x: 10 ** (x / 20)


def _fade(x, ini, fim):
    a, b = min(ini, len(x) // 2), min(fim, len(x) // 2)
    if a: x[:a] *= np.linspace(0, 1, a, dtype=np.float32)[:, None]
    if b: x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b, dtype=np.float32))[:, None]
    return x


def laco(x, n, r, cruza=.4):
    """Repete um som contínuo até n amostras com emenda cruzada de energia constante; começa num ponto diferente por projeto."""
    e = np.flatnonzero(np.abs(x).max(1) > np.abs(x).max() * .02); x = x[e[0]:e[-1] + 1]; c = min(int(cruza * SR), len(x) // 3)
    if len(x) >= n + 2 * c: i = int(r.integers(0, len(x) - n)); return x[i:i + n].copy()
    t = np.linspace(0, np.pi / 2, c, dtype=np.float32)[:, None]; ciclo = x[:len(x) - c].copy(); ciclo[:c] = x[:c] * np.sin(t) + x[len(x) - c:] * np.cos(t)
    i = int(r.integers(0, len(ciclo))); return np.take(ciclo, np.arange(i, i + n), axis=0, mode='wrap')


def filtro(x, f_db):
    """Filtro suave de fase zero: f_db(frequências) → ganho em dB."""
    n = 1 << int(np.ceil(np.log2(len(x) + 4096))); f = np.fft.rfftfreq(n, 1 / SR); return np.fft.irfft(np.fft.rfft(x, n, axis=0) * db(f_db(f))[:, None], n, axis=0)[:len(x)].astype(np.float32)


def sino(db_, f0=1500, f1=4000): return lambda f: db_ * np.exp(-(np.log2(np.maximum(f, 1) / np.sqrt(f0 * f1)) / (np.log2(f1 / f0) / 1.6)) ** 2)


def clipe(i, a, onda, perfil, ref_db):
    x = onda
    if abs(i['rate'] - 1) > 1e-4: k = np.arange(int(len(x) / i['rate'])) * i['rate']; x = np.stack([np.interp(k, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
    if i['duracao_s']: n = segundos(i['duracao_s']); x = laco(x, n, np.random.default_rng(semente(i['event_id'], 'laco')), .12) if a.get('continuo') else x[:n].copy(); x = _fade(x, 480, min(int(.18 * SR), n // 3))
    else: x = _fade(x.copy(), 48, 480)                               # 1 ms e 10 ms: tira o clique da borda sem comer o ataque
    if i['curva']: t = np.arange(len(x)) / SR; x *= np.interp(t, [p[0] for p in i['curva']], [p[1] for p in i['curva']]).astype(np.float32)[:, None]
    if a['familia'].startswith('contato') is False and i['perspective'] == 'far': x = filtro(x, lambda f: -np.clip(np.log2(np.maximum(f, 1) / 4500), 0, 2) * 6)
    if i['sob_fala'] and perfil['eq_sob_fala_db']: x = filtro(x, sino(perfil['eq_sob_fala_db']))
    x *= db(ref_db + i['db'] - a['energia_db']); pk = np.abs(x).max(); teto = db(ref_db + 11)      # pico curto demais não vira susto
    if pk > teto: x *= teto / pk
    p = (i['pan'] + 1) * np.pi / 4; m = x.mean(1, keepdims=True) if abs(i['pan']) > .02 else x
    return m * np.array([np.cos(p), np.sin(p)], np.float32) * np.float32(np.sqrt(2))


def sala(dur, brilho, seed):
    """Resposta curta de sala, própria (ruído que decai). dur em segundos."""
    r = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / SR; x = r.standard_normal((n, 2)).astype(np.float32) * np.exp(-6.9 * t / dur)[:, None].astype(np.float32); x[:int(.008 * SR)] = 0
    x = filtro(x, lambda f: -np.clip(np.log2(np.maximum(f, 1) / brilho), 0, 4) * 6 - np.clip(np.log2(200 / np.maximum(f, 1)), 0, 4) * 6); return x / np.sqrt((x ** 2).sum(0).mean())


def convolve(bus, ir, a, b, ganho, passo=1 << 17):
    """Soma em bus[a:b] a reverberação do próprio trecho, em blocos. A cauda não passa de b."""
    n = passo + len(ir); m = 1 << int(np.ceil(np.log2(n))); H = np.fft.rfft(ir, m, axis=0)
    cauda = np.zeros((len(ir), 2), np.float32)
    for i in range(a, b, passo):
        x = np.array(bus[i:min(i + passo, b)]); y = np.zeros((len(x) + len(ir), 2), np.float32); y[:len(ir)] += cauda
        if x.any(): y += np.fft.irfft(np.fft.rfft(x, m, axis=0) * H, m, axis=0)[:len(y)].astype(np.float32)
        bus[i:i + len(x)] = x + y[:len(x)] * ganho; cauda = y[len(x):]


def rampa(alvo, ataque_ms, solta_ms, passo_ms=5):
    """Ganho a cada 5 ms com ataque e soltura (dB → linear)."""
    ka, ks = np.exp(-passo_ms / ataque_ms), np.exp(-passo_ms / solta_ms); g = np.empty(len(alvo)); c = alvo[0]
    for i, v in enumerate(alvo): k = ka if v < c else ks; c = v + (c - v) * k; g[i] = c
    return g


def aplica(bus, g, passo=240, bloco=1 << 18):
    for i in range(0, len(bus), bloco): n = min(bloco, len(bus) - i); bus[i:i + n] *= np.interp(np.arange(i, i + n), np.arange(len(g)) * passo, db(g)).astype(np.float32)[:, None]


def _abrir(pasta, nome, N): return np.lib.format.open_memmap(os.path.join(pasta, nome + '.npy'), 'w+', np.float32, (N, 2))


def chave(*x): return hashlib.sha256(json.dumps([VERSAO, *x], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]


def musica(ev, plano, perfil, acervo, voz):
    """Pista de música autorizada: trechos do próprio arquivo, com volume preso à voz e recuo nas piadas. Não cria nem muda a música."""
    m, M, N = ev['musica'], perfil['musica'], plano['duracao_amostras']
    if not M['permitida']: raise ValueError('este canal não usa trilha musical (som/perfil.json, musica.permitida)')
    f = acervo.por_id.get(m['asset_id'])
    if f is None: raise ValueError(f'música "{m["asset_id"]}" não está liberada no acervo: ' + '; '.join(acervo.recusados.get(m['asset_id'], ['sem ficha'])))
    if not f['familia'].startswith('musica'): raise ValueError(f'"{m["asset_id"]}" não é música')
    x = acervo.onda(f); i0 = segundos(m.get('de_s', 0)); w = np.zeros((N, 2), np.float32); usa = x[i0:]
    if len(usa) < N: raise ValueError(f'a música tem {len(usa) / SR:.1f} s a partir do ponto escolhido e o vídeo pede {N / SR:.1f} s: escolha outro ponto (não se repete em laço escondido)')
    ativa, _ = fala_ativa(voz); tt = np.arange(len(ativa)) * .005; g = np.where(ativa, 0.0, M['vao_db'] + 0.0)
    for i in plano['itens']:
        if i['priority'] == 'essential' and i['bus'] in ('PERSONAGENS', 'DESTAQUES') or i['event_id'] in m.get('gags', []): t = i['contato'] / SR; g[(tt >= t - .12) & (tt < t + .7)] += M['gag_db']
    g = rampa(g, M['ataque_ms'], M['solta_ms']); lin = db(g); Z = m.get('trechos') or [dict(ini=0, fim=N / SR)]; e = np.zeros(len(tt))
    for z in Z: e = np.maximum(e, np.clip(np.minimum((tt - z['ini']) / M['entra_s'] if z['ini'] > 0 else 1, (z['fim'] - tt) / M['sai_s']), 0, 1))
    for z in m.get('pausas', []): e *= 1 - np.clip(np.minimum((tt - z['ini'] + .25) / .25, (z['fim'] + .4 - tt) / .4), 0, 1)
    env = np.interp(np.arange(N), np.arange(len(tt)) * 240, lin * np.sin(e * np.pi / 2)).astype(np.float32)[:, None]; w[:] = usa[:N]
    w *= np.float32(db(plano['voz_ref_db'] + M['sob_voz_db']) / max(1e-6, float(np.sqrt(np.mean(w ** 2))))); return w * env


def trilha_aprovada(raiz, voz, gags=(), pausas=()):
    """Trilha aprovada pelo dono (perfil.musica.aprovada) no nível aprovado, para o mixador antigo da fábrica. Devolve a pista pronta (48 kHz, estéreo).
    voz: narração em 48 kHz. gags: segundos em que a música recua. pausas: [[ini, fim], ...] em silêncio. Sem ativo liberado, erro: nunca troca por outra música."""
    from . import acervo as A, perfil as Pf
    P = Pf.ler(raiz); ap = P and P['musica']['aprovada']
    if not ap: raise ValueError('nenhuma trilha aprovada neste canal (som/perfil.json, musica.aprovada)')
    ac = A.Acervo(raiz, os.path.exists(os.path.join(raiz, 'som', 'PUBLICO'))); voz = np.asarray(voz, np.float32); voz = voz if voz.ndim > 1 else np.repeat(voz[:, None], 2, 1); ativa, ref = fala_ativa(voz)
    pl = dict(duracao_amostras=len(voz), voz_ref_db=20 * float(np.log10(ref)), itens=[dict(priority='essential', bus='DESTAQUES', event_id=f'gag_{i}', contato=segundos(t)) for i, t in enumerate(gags)])
    return musica(dict(musica=dict(asset_id=ap['asset_id'], de_s=ap.get('de_s', 0), pausas=[dict(ini=a, fim=b) for a, b in pausas])), pl, P, ac, voz)


def pistas(ev, plano, perfil, acervo, voz, trilha, pasta):
    """Grava uma pista por grupo, todas do mesmo tamanho. Pista cuja receita não mudou é reaproveitada."""
    os.makedirs(pasta, exist_ok=True); N = plano['duracao_amostras']; ref_db = plano['voz_ref_db']; kf = os.path.join(pasta, 'chaves.json'); velho = json.load(open(kf)) if os.path.exists(kf) else {}
    ativa, _ = fala_ativa(voz); duck = np.where(ativa, 1.0, 0.0); D = perfil['duck']; amb = perfil.get('ambientes') or {}; novo, feitos = {}, []
    ass = lambda w: hashlib.sha256(np.ascontiguousarray(w).tobytes()).hexdigest()[:16] if w is not None else None; hv = ass(voz)
    cenas = [dict(id=c['id'], a=segundos(c['ini']), b=min(N, segundos(c['fim'])), amb=c['ambiente'], niv=c.get('nivel_ambiente', 0), sil=c.get('silencio', []), curva=c.get('curva_ambiente')) for c in ev['cenas']]
    acústica = {k: v.get('reverb') for k, v in amb.items()}
    def precisa(b, k):
        novo[b] = k; f = os.path.join(pasta, b + '.npy')
        if velho.get(b) == k and os.path.exists(f) and np.load(f, mmap_mode='r').shape == (N, 2): return False
        feitos.append(b); return True
    for b, w in (('VOZ', voz), ('TRILHA', trilha)):
        if precisa(b, chave(b, N, ass(w))):
            m = _abrir(pasta, b, N)
            if w is not None: w2 = w if w.ndim > 1 else np.repeat(w[:, None], 2, 1); n = min(N, len(w2)); m[:n] = w2[:n]
            m.flush()
    for b in ('FOLEY', 'PERSONAGENS', 'DESTAQUES'):
        it = [i for i in plano['itens'] if i['bus'] == b]
        if not precisa(b, chave(b, N, it, ref_db, perfil['eq_sob_fala_db'], D, perfil['reverb'], acústica, [(c['a'], c['b'], c['amb']) for c in cenas], hv)): continue
        m = _abrir(pasta, b, N)
        for i in it:
            x = clipe(i, acervo.por_id[i['asset_id']], acervo.onda(acervo.por_id[i['asset_id']]), perfil, ref_db); a = i['inicio']
            if i['recuo_db']: k = np.arange(a, a + len(x)); x = x * db(np.interp(k, np.arange(len(duck)) * 240, rampa(duck * i['recuo_db'], D['ataque_ms'], D['solta_ms']))).astype(np.float32)[:, None]
            if a < 0: x = _fade(x[-a:].copy(), 48, 0); a = 0
            n = min(len(x), N - a); m[a:a + n] += x[:n]
        if b != 'DESTAQUES':
            j = 0
            while j < len(cenas):                                         # planos seguidos na mesma sala dividem a mesma reverberação
                k = j
                while k + 1 < len(cenas) and cenas[k + 1]['amb'] == cenas[j]['amb']: k += 1
                rv = acústica.get(cenas[j]['amb'])
                if rv: convolve(m, sala(rv['dur'], rv.get('brilho', 4000), semente(cenas[j]['amb'])), cenas[j]['a'], cenas[k]['b'], db(perfil['reverb']['mix_db'] + rv.get('db', 0)))
                j = k + 1
        n = min(N, int(.05 * SR)); m[N - n:] *= np.linspace(1, 0, n, dtype=np.float32)[:, None]; m.flush()
    if precisa('AMBIENCIA', chave('AMB', N, [(c['a'], c['b'], c['amb'], c['niv'], c['sil'], c['curva']) for c in cenas], amb, ref_db, perfil['ambiente_db'], perfil['ambiente_vao_db'], D, hv, ev['projeto'])):
        m = _abrir(pasta, 'AMBIENCIA', N); x_ = int(.12 * SR); j = 0
        while j < len(cenas):
            k = j
            while k + 1 < len(cenas) and cenas[k + 1]['amb'] == cenas[j]['amb']: k += 1
            a, b = cenas[j]['a'], cenas[k]['b']; a0, b0 = max(0, a - x_), min(N, b + x_)
            for q, cam in enumerate((amb.get(cenas[j]['amb']) or {}).get('camadas', [])):
                f = acervo.por_id.get(cam['asset_id'])
                if f is None: plano['faltas'].append(dict(event_id=f'ambiente:{cenas[j]["amb"]}', motivo=f'camada {cam["asset_id"]} não está no acervo liberado', critico=False)); continue
                for s in range(a0, b0, 1 << 21):                          # blocos de ~44 s com emenda cruzada: não guarda 9 min na memória
                    e = min(b0, s + (1 << 21) + (x_ if s + (1 << 21) < b0 else 0)); w = laco(acervo.onda(f), e - s, np.random.default_rng(semente(ev['projeto'], cenas[j]['id'], q, s)))
                    w = w * np.float32(db(ref_db + perfil['ambiente_db'] + cam.get('db', 0)) / max(1e-6, float(np.sqrt(np.mean(w ** 2)))))
                    fi = x_ if s > a0 or a0 > 0 else int(.02 * SR); t = np.linspace(0, np.pi / 2, min(fi, len(w)), dtype=np.float32)[:, None]; w[:len(t)] *= np.sin(t); fo = min(2 * x_ if e == b0 and b0 < N else x_, len(w))
                    t = np.linspace(0, np.pi / 2, fo, dtype=np.float32)[:, None]; w[-fo:] *= np.cos(t); m[s:e] += w
            j = k + 1
        g = rampa(np.where(ativa, D['ambiente_db'], perfil['ambiente_vao_db'] + 0.0), 120, 500); tt = np.arange(len(g)) * .005
        for c in cenas:
            z = (tt >= c['a'] / SR) & (tt < c['b'] / SR); g[z] += c['niv']
            if c['curva']: g[z] += np.interp(tt[z], [p[0] for p in c['curva']], [p[1] for p in c['curva']])
        for c in cenas:
            for s in c['sil']: g -= np.clip(np.minimum((tt - s['ini'] + .06) / .06, (s['fim'] + .15 - tt) / .15), 0, 1) * s.get('ambiente_db', 14)
        aplica(m, np.convolve(np.pad(g, 6, 'edge'), np.ones(13) / 13, 'valid')); m.flush()
    json.dump(novo, open(kf, 'w')); return feitos


def somar(pasta, N, buses=BUSES, bloco=1 << 19):
    M = [np.load(os.path.join(pasta, b + '.npy'), mmap_mode='r') for b in buses]
    for i in range(0, N, bloco): yield sum(np.asarray(m[i:i + bloco], np.float32) for m in M)


def gravar(blocos, saida, af=None, codec=('-c:a', 'pcm_s24le')):
    p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', *(['-af', af] if af else []), '-ar', str(SR), *codec, saida], stdin=subprocess.PIPE)
    for b in blocos: p.stdin.write(np.ascontiguousarray(b).tobytes())
    p.stdin.close()
    if p.wait(): raise RuntimeError(f'ffmpeg falhou ao gravar {saida}')


def medir(arq, af=''):
    s = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', arq, '-map', '0:a', '-af', af + 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; s = s[s.rfind('Summary:'):]
    g = lambda r: float(m.group(1)) if (m := re.search(r, s)) and 'inf' not in m.group(1) else None
    return dict(lufs=g(r'I:\s+(-?[\d.]+|-inf) LUFS'), lra=g(r'LRA:\s+(-?[\d.]+) LU'), pico_dbtp=g(r'Peak:\s+(-?[\d.]+|-inf) dBFS'))


def master(pasta, N, perfil, saida, buses=BUSES, folga=0.):
    """Um ganho só para o programa inteiro + limitador a 192 kHz (pega o pico entre amostras). Não comprime a voz."""
    bruto = os.path.join(pasta, 'bruto.wav'); gravar(somar(pasta, N, buses), bruto, codec=('-c:a', 'pcm_f32le')); a = medir(bruto); M = perfil['master']; g = M['lufs'] - a['lufs']; teto = db(M['pico_dbtp'] - .2 - folga)
    for _ in range(3):
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', bruto, '-af', f'volume={g:.3f}dB,aresample=192000,alimiter=limit={teto:.5f}:attack=4:release=70:level=false:latency=1,aresample={SR}', '-ar', str(SR), '-c:a', 'pcm_s24le', saida], check=True); d = medir(saida)
        if abs(d['lufs'] - M['lufs']) <= .2: break
        g += M['lufs'] - d['lufs']
    os.remove(bruto); return dict(antes=a, ganho_db=round(g, 2), depois=d, reducao_pico_db=round(max(0, a['pico_dbtp'] + g - M['pico_dbtp']), 1))


def juntar_video(video, wav, saida):
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', video, '-i', wav, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', saida], check=True)
