"""Áudio real → relógio da cena. O áudio manda: nada aqui estima por palavras por minuto.
montar(): abre espaço para os beats só de imagem (silêncio num ponto que já é silêncio) e desloca os tempos.
eventos(): resolve "coisa que acontece" → instante, preso a palavra, beat ou evento anterior."""
import re, unicodedata
import numpy as np

SEM_FALA = .12      # respiro mínimo que sobra antes e depois de um silêncio aberto


def montar(plano, wav, palavras, saida, cauda=.9, ganho_db=0.):
    """Grava `saida` (24 kHz ou a taxa do motor, PCM 16) e devolve {duracao, palavras, beats}. O som da voz não é alterado: só se corta em silêncio."""
    import soundfile as sf
    a, sr = sf.read(wav, dtype='float32'); a = a if a.ndim == 1 else a.mean(1); a = a * 10 ** (ganho_db / 20)
    ini = max(0., palavras[0]['t0'] - .1); por = {}
    for w in palavras: por.setdefault(w['beat'], []).append(w)
    cortes, falas = [], [b for b in plano['beats'] if not b.get('visual_only')]           # [(instante no original, silêncio a abrir, id do beat mudo)]
    for i, b in enumerate(plano['beats']):
        if not b.get('visual_only'): continue
        ant = next((x for x in reversed(plano['beats'][:i]) if not x.get('visual_only')), None); prox = next((x for x in plano['beats'][i + 1:] if not x.get('visual_only')), None)
        t = len(a) / sr if not prox else ini if not ant else _vale(a, sr, por[ant['id']][-1]['t0'] + .1, por[prox['id']][0]['t0'] + .05)
        cortes.append((t, float(b['duration_s']), b['id']))
    out, pos, desl, mapa, mudos = [], int(ini * sr), -ini, [], {}
    for t, d, bid in cortes:
        k = max(pos, int(t * sr)); out.append(_borda(a[pos:k], sr)); mudos[bid] = (round(t + desl, 3), round(t + desl + d, 3)); out.append(np.zeros(int(d * sr), np.float32)); mapa.append((t, d)); desl += d; pos = k
    out.append(_borda(a[pos:], sr)); y = np.concatenate(out)
    P = []
    for w in palavras:
        s = -ini + sum(d for t, d in mapa if w['t0'] >= t - .02); P.append(dict(w, t0=round(w['t0'] + s, 3), t1=round(w['t1'] + s, 3)))
    ult = P[-1]['t1']; fim = 0.; B = []
    for b in plano['beats']:
        if b['id'] in mudos: t0, t1 = mudos[b['id']]
        else: q = [w for w in P if w['beat'] == b['id']]; t0, t1 = q[0]['t0'], q[-1]['t1']
        B.append(dict(id=b['id'], t0=round(t0, 3), t1=round(t1, 3), mudo=bool(b.get('visual_only'))))
    for x, z in zip(B, B[1:]):
        if z['mudo'] and x['t1'] > z['t0']: x['t1'] = z['t0']   # o reconhecedor estica a última palavra até a próxima
    for w in P:
        for x in B:
            if x['mudo'] and w['t0'] < x['t0'] < w['t1']: w['t1'] = x['t0']
    fim = max(ult, max(x['t1'] for x in B)) + cauda; n = int(round(fim * sr)); y = np.pad(y, (0, max(0, n - len(y))))[:n]
    sf.write(saida, y, sr, subtype='PCM_16'); return dict(duracao=round(n / sr, 3), amostras=n, taxa=sr, palavras=P, beats=B)


def _vale(a, sr, t0, t1):
    """Meio do silêncio mais fundo entre duas falas: é onde se pode cortar sem comer consoante."""
    j = int(.01 * sr); i0 = int(t0 * sr); s = a[i0:int(t1 * sr)]; e = np.sqrt(np.mean(s[:len(s) // j * j].reshape(-1, j) ** 2, 1)) + 1e-9
    e = np.convolve(e, np.ones(5) / 5, 'same'); lim = max(e.min() * 2, 10 ** (-48 / 20)); q = np.where(e <= lim)[0]; return t0 + (q[len(q) // 2] if len(q) else int(np.argmin(e))) * .01


def _borda(x, sr, ms=6):
    k = min(int(ms / 1000 * sr), len(x) // 2); x = x.copy()
    if k: x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k)
    return x


def _n(s): return re.sub(r'[^a-z0-9]', '', ''.join(c for c in unicodedata.normalize('NFKD', s.lower()) if not unicodedata.combining(c)))


def eventos(defs, rel):
    """defs: {"nome": {"at": "palavra", "n": 1, "beat": "L04", "edge": "start|end", "plus": 0.1}} | {"beat": "gag", "u": 0.5} | {"after": "outro", "plus": 0.2}"""
    out, falta = {}, dict(defs)
    B = {b['id']: b for b in rel['beats']}
    while falta:
        antes = len(falta)
        for k, d in list(falta.items()):
            if 'after' in d:
                if d['after'] not in out: continue
                t, c = out[d['after']]['t'], out[d['after']]['conf']
            elif 'at' in d:
                q = [w for w in rel['palavras'] if _n(w['w']) == _n(d['at']) and ('beat' not in d or w['beat'] == d['beat'])]
                if len(q) < d.get('n', 1): raise ValueError(f'evento "{k}": a palavra "{d["at"]}" não está na narração')
                w = q[d.get('n', 1) - 1]; t, c = w['t1' if d.get('edge') == 'end' else 't0'], w['conf']
            else: b = B[d['beat']]; t, c = b['t0'] + (b['t1'] - b['t0']) * d.get('u', 0), 'alta'
            t += d.get('plus', 0)
            if not 0 <= t <= rel['duracao']: raise ValueError(f'evento "{k}" cai fora do vídeo ({t:.2f} s)')
            out[k] = dict(t=round(t, 3), conf=c); del falta[k]
        if len(falta) == antes: raise ValueError(f'eventos em círculo: {sorted(falta)}')
    return out


def quadro(t, fps): return int(round(t * fps))   # só aqui segundo vira quadro: sem erro que se acumula de cena em cena
