"""Narração longa em blocos: junta sem mudar a voz. Um ganho fixo por bloco (nunca por frase), pausa de respiro na emenda e aviso de deriva de tom."""
import numpy as np, soundfile as sf
from . import medir

ALVO_TOM, ALVO_DB, TETO = 2.0, 1.0, 4.0   # semitons entre blocos, LU entre blocos, dB máximos de correção


def juntar(blocos, saida, pausa=.45):
    """blocos: WAVs na ordem. Devolve o relatório; grava a voz contínua com o silêncio das bordas trocado por uma pausa igual em toda emenda."""
    A, M, sr = [], [], None
    for p in blocos:
        a, t = sf.read(p, dtype='float32'); a = a if a.ndim == 1 else a.mean(1)
        if sr and t != sr: raise ValueError(f'{p}: {t} Hz, o primeiro bloco tem {sr} Hz')
        sr = t; m = medir.medir(p); s = medir.silencios(a, sr); i = int(s[0][1] * sr) if s and s[0][0] == 0 else 0; f = int(s[-1][0] * sr) if s and s[-1][1] >= len(a) / sr - .03 else len(a)
        i, f = max(0, i - int(.03 * sr)), min(len(a), f + int(.08 * sr)); x = a[i:f].copy(); r = int(.008 * sr); x[:r] *= np.linspace(0, 1, r); x[-r:] *= np.linspace(1, 0, r); A.append(x); M.append(m)
    ref = float(np.median([m['lufs'] for m in M])); G = [float(np.clip(ref - m['lufs'], -TETO, TETO)) for m in M]; teto = 10 ** (-1 / 20)
    pico = max(float(np.abs(x).max()) * 10 ** (g / 20) for x, g in zip(A, G)); comum = min(0., 20 * np.log10(teto / pico)); q = np.zeros(int(pausa * sr), np.float32); out, em, n = [], [], 0
    for k, (x, g) in enumerate(zip(A, G)):
        if k: out.append(q); n += len(q); em.append(round((n - len(q) / 2) / sr, 3))
        out.append(x * 10 ** ((g + comum) / 20)); n += len(x)
    y = np.concatenate(out); sf.write(saida, y, sr, subtype='PCM_24'); tom = [m['tom_hz'] for m in M if m['tom_hz']]; base = float(np.median(tom)) if tom else 0
    av = [f"bloco {k + 1}: tom {m['tom_hz']} Hz, {12 * np.log2(m['tom_hz'] / base):+.1f} semitons do resto; ouça a emenda" for k, m in enumerate(M) if base and m['tom_hz'] and abs(12 * np.log2(m['tom_hz'] / base)) > ALVO_TOM]
    av += [f'bloco {k + 1}: precisaria de {ref - m["lufs"]:+.1f} dB, acima do limite de correção' for k, m in enumerate(M) if abs(ref - m['lufs']) > TETO]
    return dict(duracao_s=round(len(y) / sr, 3), emendas=em, ganhos_db=[round(float(g + comum), 2) for g in G], lufs_antes=[m['lufs'] for m in M], tom_hz=[m['tom_hz'] for m in M], avisos=av)
