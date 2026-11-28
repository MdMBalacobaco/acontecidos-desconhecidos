"""Mixagem com níveis travados (sem ducking, sem compressão):
  música = 50 % do RMS "com porta" da voz (−6,0 dB) · efeitos = 50 % (ou menos), picos ≤ 0,7 × pico da voz.
Uso: python3 tools/mix.py voz.wav music.wav sfx.wav [--out work/mix.wav]
A voz entra intacta (só reamostrada para 48 kHz estéreo)."""
import sys, os, numpy as np, soundfile as sf
from scipy import signal
from scipy.ndimage import minimum_filter1d
SR = 48000
args = [a for a in sys.argv[1:] if not a.startswith('--')]
out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(os.path.dirname(args[1]), 'mix.wav')
args = [a for a in args if a != out]
def load(p):
    a, sr = sf.read(p, dtype='float64', always_2d=True)
    if sr != SR: a = signal.resample_poly(a, SR, sr, axis=0)
    if a.shape[1] == 1: a = np.repeat(a, 2, 1)
    return a
v, m, s = load(args[0]), load(args[1]), load(args[2])
n = max(len(v), len(m), len(s)); pad = lambda x: np.pad(x, ((0, n - len(x)), (0, 0)))
v, m, s = pad(v), pad(m), pad(s)
def gated_rms(x):
    mono = x.mean(1); B, H = int(.4 * SR), int(.1 * SR)
    e = np.array([np.mean(mono[i:i + B] ** 2) for i in range(0, max(1, len(mono) - B), H)])
    e = e[e > 1e-7]                                   # porta absoluta (~ −70 dB)
    if not len(e): return 1e-9
    rel = np.mean(e) * 10 ** (-10 / 10); e = e[e > rel]  # porta relativa −10 dB (como no LUFS)
    return np.sqrt(np.mean(e))
db = lambda r: 20 * np.log10(max(r, 1e-12))
Rv = gated_rms(v); Pv = np.abs(v).max()
gm = 0.5 * Rv / gated_rms(m); m2 = m * gm
gs = 0.5 * Rv / gated_rms(s); s2 = s * gs
cap = 0.7 * Pv  # limitador de pico só no stem de efeitos (antecipação 5 ms, soltura 60 ms)
env = np.abs(s2).max(1); la = int(.005 * SR)
need = np.minimum(1, cap / np.maximum(env, 1e-9))
# janela mínima eficiente (lookahead) + soltura exponencial
g = minimum_filter1d(need, size=2 * la + 1)
rel = np.exp(-1 / (.06 * SR)); gg = np.empty_like(g); cur = 1.0
for i in range(len(g)):
    cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * rel; gg[i] = cur
s2 = s2 * gg[:, None]
mix = v + m2 + s2
sf.write(out, mix.astype(np.float32), SR)
print(f'voz      : RMS com porta {db(Rv):6.1f} dBFS · pico {db(Pv):6.1f} dBFS')
print(f'música   : {db(gated_rms(m2)) - db(Rv):+5.1f} dB vs voz (alvo −6,0)  · ganho {gm:.3f}')
print(f'efeitos  : {db(gated_rms(s2)) - db(Rv):+5.1f} dB vs voz (alvo ≤ −6,0) · pico {db(np.abs(s2).max()) - db(Pv):+5.1f} dB vs pico da voz (teto −3,1)')
print(f'mix      : pico {db(np.abs(mix).max()):.1f} dBFS → {out}')
