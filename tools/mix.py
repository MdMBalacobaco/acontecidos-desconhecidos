"""Mixagem com níveis travados (sem ducking, sem compressão):
  música = 50 % do RMS "com porta" da voz (−6,0 dB) · efeitos = 50 % (ou menos), picos ≤ 0,7 × pico da voz.
Uso: python3 tools/mix.py voz.wav music.wav sfx.wav [--out work/mix.wav] [--musica-db -12] [--efeitos-db -9] [--efeitos-pico 0.5]
Padrão (a partir do EP03): trilha leve e constante a −12 dB da voz; efeitos discretos a −9 dB, picos ≤ 0,5 × pico da voz.
A voz entra intacta (só reamostrada para 48 kHz estéreo)."""
import sys, os, numpy as np, soundfile as sf
from scipy import signal
from scipy.ndimage import minimum_filter1d
SR = 48000
def arg(k, d):
    return float(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
MUS_DB, SFX_DB, SFX_PK = arg('--musica-db', -12.0), arg('--efeitos-db', -9.0), arg('--efeitos-pico', 0.5)
skip = {sys.argv[sys.argv.index(k) + 1] for k in ('--musica-db', '--efeitos-db', '--efeitos-pico', '--out') if k in sys.argv}
args = [a for a in sys.argv[1:] if not a.startswith('--') and a not in skip]
out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(os.path.dirname(args[1]), 'mix.wav')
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
gm = 10 ** (MUS_DB / 20) * Rv / gated_rms(m); m2 = m * gm
gs = 10 ** (SFX_DB / 20) * Rv / gated_rms(s); s2 = s * gs
cap = SFX_PK * Pv  # limitador de pico só no stem de efeitos (antecipação 5 ms, soltura 60 ms)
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
if '--pistas' in sys.argv:  # opcional: voz, música e efeitos no nível exato da mix (a mix não muda)
    for n_, x_ in (('voz', v), ('trilha', m2), ('efeitos', s2)): sf.write(os.path.join(os.path.dirname(out), f'legado_{n_}.wav'), x_.astype(np.float32), SR, subtype='FLOAT')
print(f'voz      : RMS com porta {db(Rv):6.1f} dBFS · pico {db(Pv):6.1f} dBFS')
print(f'música   : {db(gated_rms(m2)) - db(Rv):+5.1f} dB vs voz (alvo {MUS_DB:+.1f})  · ganho {gm:.3f}')
print(f'efeitos  : {db(gated_rms(s2)) - db(Rv):+5.1f} dB vs voz (alvo ≤ {SFX_DB:+.1f}) · pico {db(np.abs(s2).max()) - db(Pv):+5.1f} dB vs pico da voz (teto {20*np.log10(SFX_PK):+.1f})')
print(f'mix      : pico {db(np.abs(mix).max()):.1f} dBFS → {out}')
