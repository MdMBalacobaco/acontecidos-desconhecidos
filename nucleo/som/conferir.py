"""Conferência no arquivo FINAL (vídeo já codificado): atraso de cada som essencial, volume, picos, vãos sem som e mono."""
import json, os, subprocess
import numpy as np
from .tempo import SR, ms
from .mesa import clipe, medir
from .plano import fala_ativa


def faixas(arq):
    j = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,codec_name,start_time,duration,sample_rate,channels,nb_frames,r_frame_rate', '-of', 'json', arq], capture_output=True, text=True).stdout)['streams']
    return {s['codec_type']: s for s in j}


def ler(arq):
    """Áudio decodificado do arquivo final, já com o start_time do contêiner (é assim que o tocador alinha)."""
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', arq, '-map', '0:a:0', '-af', 'aresample=async=1:first_pts=0', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
    return x


def procurar(final, resto, clip, onde, folga=ms(120)):
    """Atraso (amostras) do clipe dentro do final, tirando o que já se conhece (voz e demais pistas). Correlação normalizada."""
    a = max(0, onde - folga); b = min(len(final), onde + len(clip) + folga); y = (final[a:b] - resto[a:b]).mean(1); c = clip.mean(1)
    if len(y) <= len(c): return None, 0.0
    n = 1 << int(np.ceil(np.log2(len(y) + len(c)))); r = np.fft.irfft(np.fft.rfft(y, n) * np.conj(np.fft.rfft(c, n)), n)[:len(y) - len(c) + 1]; e = np.cumsum(np.concatenate([[0], y ** 2])); q = r / np.sqrt(np.maximum(1e-12, (e[len(c):] - e[:-len(c)])[:len(r)] * (c ** 2).sum()))
    k = int(np.argmax(q)); return a + k - onde, float(q[k])


def contatos(arq, plano, perfil, acervo, pasta, ganho_db):
    """Para cada essencial: onde o ataque caiu de fato × onde a imagem pede. confianca do achado = correlação."""
    y = ler(arq); N = plano['duracao_amostras']; g = 10 ** (ganho_db / 20); y = y[:N] / g; out = []
    pistas = sum(np.load(os.path.join(pasta, b + '.npy'), mmap_mode='r')[:len(y)] for b in ('VOZ', 'AMBIENCIA', 'TRILHA')); outros = {b: np.load(os.path.join(pasta, b + '.npy'), mmap_mode='r') for b in ('FOLEY', 'PERSONAGENS', 'DESTAQUES')}
    for i in [i for i in plano['itens'] if i['priority'] == 'essential']:
        x = clipe(i, acervo.por_id[i['asset_id']], acervo.onda(acervo.por_id[i['asset_id']]), perfil, plano['voz_ref_db']); k0 = max(-i['inicio'], i['ataque_amostras'] - int(.08 * SR), 0); x = x[k0:k0 + int(.5 * SR)]; a = i['inicio'] + k0      # janela em volta do ataque, mesmo quando o som começa antes do vídeo ou demora a bater
        x = x[:N - a]; resto = np.array(pistas); s0, s1 = max(0, a - SR), min(len(y), a + 2 * SR); r = resto[s0:s1]
        for b, m in outros.items():
            p = np.array(m[s0:s1])
            if b == i['bus']: k = a - s0; p[k:k + len(x)] -= x[:len(p) - k]
            r = r + p
        d, q = procurar(y[s0:s1], r, x, a - s0); alvo = 34 if i['confidence'] == 'high' and i['ataque_amostras'] >= 0 and not i['duracao_s'] else 125
        out.append(dict(event_id=i['event_id'], asset_id=i['asset_id'], t_visual=round((i['contato'] - ms(i['offset_ms'])) / SR, 3), t_ataque=None if d is None else round((i['contato'] + d) / SR, 4), offset_intencional_ms=i['offset_ms'], erro_ms=None if d is None else round(d * 1000 / SR, 2), correlacao=round(q, 2), confidence=i['confidence'],
                        tolerancia_ms=alvo, ok=bool(d is not None and q >= .35 and abs(d) * 1000 / SR <= alvo)))
    return out


def vaos(y, ev, minimo=.7, piso_db=-46):
    """Trechos quase mudos (energia de 50 ms abaixo de piso_db da fala): classifica em intencional ou acidental."""
    m = y.mean(1); n = 2400; e = np.sqrt(np.add.reduceat(m.astype(np.float64) ** 2, np.arange(0, len(m), n)) / n); fala = np.sqrt(np.mean(e[e > e.max() * .1] ** 2)); q = e < fala * 10 ** (piso_db / 20); out = []; i = 0
    sil = [(s['ini'], s['fim'], s['motivo']) for c in ev['cenas'] for s in c.get('silencio', [])]
    while i < len(q):
        if q[i]:
            j = i
            while j < len(q) and q[j]: j += 1
            a, b = i * n / SR, j * n / SR; mot = next((s[2] for s in sil if a >= s[0] - .15 and b <= s[1] + .25), None)
            if b - a >= minimo: out.append(dict(ini=round(a, 2), fim=round(b, 2), tipo='intencional' if mot else 'acidental', motivo=mot))
            i = j
        else: i += 1
    return out


def sem_evento(plano, voz, ev, minimo=.7):
    """Pausas da voz em que nada acontece no som além do ambiente. Não é erro: é aviso para quem dirige."""
    a, _ = fala_ativa(voz); L = []; i = 0; T = [(x['inicio'] / SR, (x['inicio'] / SR) + (x['duracao_s'] or .5)) for x in plano['itens']]
    while i < len(a):
        if not a[i]:
            j = i
            while j < len(a) and not a[j]: j += 1
            s, f = i * .005, j * .005
            if f - s >= minimo: L.append(dict(ini=round(s, 2), fim=round(f, 2), sons=sum(x < f and y > s for x, y in T), intencional=any(q['ini'] - .1 <= s + .2 and f <= q['fim'] + .4 for c in ev['cenas'] for q in c.get('silencio', []))))
            i = j
        else: i += 1
    return L


def inteligivel(pasta, palavras, N):
    """Voz × resto na faixa da fala (300 a 4000 Hz), palavra por palavra. Mede mascaramento; não substitui ouvido."""
    from .mesa import filtro
    f = lambda x: filtro(x, lambda q: -np.clip(np.log2(300 / np.maximum(q, 1)), 0, 4) * 18 - np.clip(np.log2(np.maximum(q, 1) / 4000), 0, 4) * 18).mean(1); L = []; P = lambda b: np.load(os.path.join(pasta, b + '.npy'), mmap_mode='r')
    for s in range(0, N, 20 * SR):
        e = min(N, s + 21 * SR); v = f(np.array(P('VOZ')[s:e])); r = f(sum(np.array(P(b)[s:e]) for b in ('FOLEY', 'PERSONAGENS', 'AMBIENCIA', 'DESTAQUES', 'TRILHA'))); ref = np.sqrt(np.mean(v ** 2)) + 1e-9
        for w in palavras:
            a, b = int(w['t0'] * SR) - s, int(max(w['t1'], w['t0'] + .12) * SR) - s
            if a < 0 or w['t0'] * SR >= s + 20 * SR or b > len(v): continue
            k = np.arange(a, b - 479, 480)                                # só os quadros de 10 ms em que há voz: a pausa depois da palavra não conta como palavra encoberta
            ve = np.array([np.mean(v[i:i + 480] ** 2) for i in k]); re_ = np.array([np.mean(r[i:i + 480] ** 2) for i in k]); q = ve > (ref * .1) ** 2
            if not q.any(): continue
            x = np.sqrt(ve[q].mean())
            if x > ref * .25: L.append((round(float(20 * np.log10(x / (np.sqrt(re_[q].mean()) + 1e-7))), 1), w['w'], round(w['t0'], 2)))
    L.sort(); return dict(mediana_db=L[len(L) // 2][0], minimo=L[0], abaixo_de_5=[q for q in L if q[0] < 5]) if L else None


def mono(y):
    """Quanto se perde ao somar os dois lados (celular em pé, caixa única)."""
    e, m = np.sqrt(np.mean(y ** 2)), np.sqrt(np.mean(y.mean(1) ** 2)); return round(float(20 * np.log10(m / e)), 2)


def entrega(arq, ev, plano, perfil, video_ref=None):
    """Itens que bloqueiam a entrega."""
    s = faixas(arq); m = medir(arq); er = []; M = perfil['master']; a, v = s.get('audio'), s.get('video')
    if not a: er.append('arquivo sem áudio')
    else:
        if v and abs(float(a['duration']) - float(v['duration'])) > .1: er.append(f'áudio ({a["duration"]} s) e imagem ({v["duration"]} s) com durações diferentes')
        if m['pico_dbtp'] > -1: er.append(f'pico {m["pico_dbtp"]} dBTP passa de -1')
        if m['lufs'] is None or abs(m['lufs'] - M['lufs']) > 1: er.append(f'volume {m["lufs"]} LUFS fora de {M["lufs"]} ± 1')
    er += [f'{f["event_id"]}: {f["motivo"]}' for f in plano['faltas'] if f['critico']]
    if v and video_ref and md5_video(arq) != md5_video(video_ref): er.append('a imagem mudou em relação ao vídeo de origem')
    return dict(erros=er, medidas=m, faixas={k: {q: x.get(q) for q in ('codec_name', 'start_time', 'duration', 'sample_rate', 'nb_frames') if q in x} for k, x in s.items()})


def md5_video(arq): return subprocess.run(['ffmpeg', '-v', 'error', '-i', arq, '-map', '0:v', '-c', 'copy', '-f', 'md5', '-'], capture_output=True, text=True).stdout.strip()
