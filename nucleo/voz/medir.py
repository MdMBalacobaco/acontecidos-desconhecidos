"""Medidas objetivas de um WAV. Nenhuma diz se a interpretação é boa: isso é de ouvido."""
import json, re, subprocess
import numpy as np, soundfile as sf


def silencios(a, sr, minimo=.12, db=-42):
    j = int(.01 * sr); q = 20 * np.log10(np.sqrt(np.mean(a[:len(a) // j * j].reshape(-1, j) ** 2, 1)) + 1e-9) < db
    out, i = [], 0
    while i < len(q):
        k = i
        while k < len(q) and q[k] == q[i]: k += 1
        if q[i] and (k - i) * .01 >= minimo: out.append((round(i * .01, 2), round(k * .01, 2)))
        i = k
    return out


def loudness(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    r = r[r.rfind('Summary'):]; g = lambda p: (lambda m: float(m[1]) if m else None)(re.search(p, r))
    return dict(lufs=g(r'I:\s+(-?[\d.]+) LUFS'), lra=g(r'LRA:\s+(-?[\d.]+) LU'), pico_dbtp=g(r'Peak:\s+(-?[\d.]+) dBFS'))


def tom(a, sr):
    """Altura da voz por autocorrelação (Hz): mediana e variação em semitons. Serve para comparar entonação, não qualidade."""
    n, h = int(.04 * sr), int(.02 * sr); lo, hi = int(sr / 350), int(sr / 65); f = []
    lim = np.sqrt(np.mean(a ** 2)) * .5
    for i in range(0, len(a) - n, h):
        x = a[i:i + n] - a[i:i + n].mean()
        if np.sqrt(np.mean(x ** 2)) < lim: continue
        X = np.fft.rfft(x * np.hanning(n), 2 * n); c = np.fft.irfft(np.abs(X) ** 2)[:hi + 1]; k = lo + int(np.argmax(c[lo:hi]))
        if c[k] > .45 * c[0]: f.append(sr / k)
    if len(f) < 10: return None, None
    f = np.array(f); m = np.median(f); st = 12 * np.log2(f / m); st = st[np.abs(st) < 11]
    return round(float(m), 1), round(float(np.percentile(st, 90) - np.percentile(st, 10)), 2)


def medir(path, palavras=None):
    a, sr = sf.read(path, dtype='float32')
    ch = 1 if a.ndim == 1 else a.shape[1]; m = a if a.ndim == 1 else a.mean(1)
    s = silencios(m, sr); meio = [(x, y) for x, y in s if x > .05 and y < len(m) / sr - .05]
    dur = len(m) / sr; f0, var = tom(m, sr)
    d = dict(duracao=round(dur, 3), taxa=sr, canais=ch, clipping=int(np.sum(np.abs(m) >= .999)), silencio_inicio=round(s[0][1], 2) if s and s[0][0] == 0 else 0,
             maior_pausa=round(max([y - x for x, y in meio] or [0]), 2), pausas=len(meio), silencio_pct=round(100 * sum(y - x for x, y in s) / dur, 1), tom_hz=f0, entonacao_st=var, **loudness(path))
    if palavras: fala = dur - sum(y - x for x, y in s); d.update(palavras_s=round(palavras / dur, 2), palavras_s_falando=round(palavras / max(.1, fala), 2))
    return d
