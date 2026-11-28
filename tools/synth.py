"""Sintetizador simples para trilhas ORIGINAIS da Física Sem Juízo (sem samples externos).
Instrumentos: pizzicato/pluck (Karplus-Strong), marimba, piano elétrico FM, baixo, pad, metais, bateria.
"""
import numpy as np
from scipy import signal

SR = 48000
RNG = np.random.default_rng(1234)
NOTE = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
NOTE.update({'Db': 1, 'Eb': 3, 'Gb': 6, 'Ab': 8, 'Bb': 10})

def hz(n):
    if isinstance(n, (int, float)): return 440.0 * 2 ** ((n - 69) / 12)
    name, octv = (n[:-1], int(n[-1]))
    return 440.0 * 2 ** ((NOTE[name] + 12 * (octv + 1) - 69) / 12)

def midi(n):
    name, octv = (n[:-1], int(n[-1])); return NOTE[name] + 12 * (octv + 1)

def t_(d): return np.arange(int(d * SR)) / SR

def adsr(n, a=.005, d=.1, s=.6, r=.1, sus=None):
    a_, d_, r_ = int(a * SR), int(d * SR), int(r * SR)
    sus_n = max(0, n - a_ - d_ - r_)
    e = np.concatenate([np.linspace(0, 1, max(a_, 1)), np.linspace(1, s, max(d_, 1)), np.full(sus_n, s), np.linspace(s, 0, max(r_, 1))])
    return e[:n] if len(e) >= n else np.pad(e, (0, n - len(e)))

def lowpass(x, fc, order=2):
    b, a = signal.butter(order, min(fc, SR / 2 * .95) / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def highpass(x, fc, order=2):
    b, a = signal.butter(order, fc / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bandpass(x, f1, f2, order=2):
    b, a = signal.butter(order, [f1 / (SR / 2), min(f2, SR / 2 * .95) / (SR / 2)], 'band'); return signal.lfilter(b, a, x)

# ---------------- instrumentos ----------------
def pluck(f, dur, bright=.5, decay=.996):
    N = max(2, int(SR / f)); total = int(dur * SR)
    buf = RNG.uniform(-1, 1, N); buf = lowpass(buf, 800 + 6000 * bright, 1)
    out = np.empty(total); i = 0
    while i < total:
        k = min(N, total - i); out[i:i + k] = buf[:k]
        buf = decay * .5 * (buf + np.roll(buf, -1)); i += k
    return out * adsr(total, .001, .01, 1, min(.05, dur * .3))

def marimba(f, dur, vel=1.):
    t = t_(dur); x = np.zeros_like(t)
    for ratio, amp, dec in [(1, 1, 3.2), (3.93, .32, 9), (9.2, .1, 20), (2.0, .08, 6)]:
        x += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-dec * t * (1 + f / 900))
    click = RNG.uniform(-1, 1, len(t)) * np.exp(-t * 400) * .15
    return (x + click) * vel * adsr(len(t), .001, .01, 1, .02)

def epiano(f, dur, vel=1.):
    t = t_(dur + .4); idx = 2.2 * np.exp(-t * 3) * vel
    mod = np.sin(2 * np.pi * f * t) * idx
    x = np.sin(2 * np.pi * f * t + mod) * np.exp(-t * 1.3) + .25 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 4)
    return x * adsr(len(t), .003, .2, .7, .35) * vel

def piano(f, dur, vel=1.):
    t = t_(dur + .6); x = np.zeros_like(t)
    for k, a in enumerate([1, .45, .25, .12, .08, .05], 1):
        x += a * np.sin(2 * np.pi * f * k * 1.0008 ** k * t) * np.exp(-t * (1.1 + k * .55) * (1 + f / 1500))
    return x * adsr(len(t), .002, .1, .9, .4) * vel

def bass(f, dur, vel=1., drive=1.6):
    t = t_(dur); x = np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * 2 * f * t) + .12 * np.sin(2 * np.pi * 3 * f * t)
    x = np.tanh(x * drive) / np.tanh(drive)
    return x * adsr(len(t), .004, .12, .65, .06) * vel

def saw(f, t, nh=None):
    nh = nh or max(1, int(min(40, 9000 / f))); x = np.zeros_like(t)
    for k in range(1, nh + 1): x += np.sin(2 * np.pi * f * k * t) / k
    return x * .6

def pad(fs, dur, cutoff=1800, att=.6, rel=.8):
    t = t_(dur); x = np.zeros_like(t)
    for f in fs:
        for det in (-.12, 0, .11): x += saw(f * 2 ** (det / 12), t, nh=14)
    x = lowpass(x / (3 * len(fs)), cutoff, 2)
    return x * adsr(len(t), att, .3, .85, rel)

def brass(f, dur, vel=1.):
    t = t_(dur); x = saw(f, t, 24) + saw(f * 1.004, t, 24)
    cutoff = 600 + 3500 * np.exp(-t * 6) * vel
    y = np.zeros_like(x)
    # filtro com envelope (por blocos)
    blk = 512
    for i in range(0, len(x), blk): y[i:i + blk] = lowpass(x[max(0, i - 256):i + blk], cutoff[i])[-len(x[i:i + blk]):]
    return y * .5 * adsr(len(t), .015, .08, .7, .07) * vel

def strings(f, dur, vel=1.):
    t = t_(dur); vib = np.sin(2 * np.pi * 5.2 * t) * .004 * np.clip(t * 2, 0, 1)
    x = np.zeros_like(t)
    for det in (-.07, .05):
        ph = np.cumsum(2 * np.pi * f * 2 ** (det / 12) * (1 + vib) / SR)
        for k in range(1, 12): x += np.sin(k * ph) / k
    x = lowpass(x, 2800)
    return x * .35 * adsr(len(t), .25, .2, .85, .4) * vel

def kick(vel=1.):
    t = t_(.45); f = 45 + 110 * np.exp(-t * 28)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5) + RNG.uniform(-1, 1, len(t)) * np.exp(-t * 300) * .3
    return np.tanh(x * 1.5) * vel

def snare(vel=1.):
    t = t_(.25); n = bandpass(RNG.uniform(-1, 1, len(t)), 1500, 9000) * np.exp(-t * 18)
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25) * .6
    return (n * 1.4 + tone) * vel

def hat(vel=1., open_=False):
    t = t_(.3 if open_ else .06); n = highpass(RNG.uniform(-1, 1, len(t)), 7000) * np.exp(-t * (12 if open_ else 70))
    return n * vel * .6

def clap(vel=1.):
    t = t_(.25); n = bandpass(RNG.uniform(-1, 1, len(t)), 900, 5000)
    env = np.zeros_like(t)
    for d in (0, .011, .022): env += np.exp(-np.clip(t - d, 0, None) * 60) * (t >= d)
    env += np.exp(-t * 12) * .4
    return n * env * vel * .9

def tom(f=110, vel=1.):
    t = t_(.5); ff = f * (1 + .6 * np.exp(-t * 20))
    return np.sin(2 * np.pi * np.cumsum(ff) / SR) * np.exp(-t * 6) * vel

def shaker(vel=1.):
    t = t_(.08); return highpass(RNG.uniform(-1, 1, len(t)), 5000) * np.sin(np.pi * t / .08) * vel * .35

def riser(dur, f0=200, f1=2000):
    t = t_(dur); n = RNG.uniform(-1, 1, len(t)); y = np.zeros_like(n); blk = 1024
    for i in range(0, len(n), blk):
        fc = f0 * (f1 / f0) ** (i / len(n)); y[i:i + blk] = bandpass(n[max(0, i - 512):i + blk], fc * .7, fc * 1.4)[-len(n[i:i + blk]):]
    tone = np.sin(2 * np.pi * np.cumsum(np.geomspace(f0 / 2, f1 / 4, len(t))) / SR) * .3
    return (y + tone) * np.linspace(0, 1, len(t)) ** 2

def boom(vel=1.):
    t = t_(2.5); f = 32 + 60 * np.exp(-t * 6)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6) + lowpass(RNG.uniform(-1, 1, len(t)), 400) * np.exp(-t * 3) * 1.2
    return np.tanh(x * 1.3) * vel

# ---------------- mixagem ----------------
class Track:
    def __init__(self, dur):
        self.L = np.zeros(int((dur + 3) * SR)); self.R = np.zeros_like(self.L)
    def add(self, x, t, gain=1., pan=0.):
        i = int(t * SR)
        if i >= len(self.L) or i + len(x) <= 0: return
        if i < 0: x = x[-i:]; i = 0
        x = x[:len(self.L) - i]
        gl, gr = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
        self.L[i:i + len(x)] += x * gain * gl; self.R[i:i + len(x)] += x * gain * gr
    def stereo(self): return np.stack([self.L, self.R], 1)

def reverb(st, mix=.18, size=1.8, seed=3):
    r = np.random.default_rng(seed); n = int(size * SR); t = np.arange(n) / SR
    out = st.copy()
    for ch in range(2):
        ir = r.uniform(-1, 1, n) * np.exp(-t * 6.9 / size); ir = lowpass(ir, 5000); ir[:int(.012 * SR)] = 0
        wet = signal.fftconvolve(st[:, ch], ir)[:len(st)]
        wet /= (np.abs(wet).max() + 1e-9); out[:, ch] = st[:, ch] * (1 - mix) + wet * mix * np.abs(st[:, ch]).max()
    return out

def tape_stop(x, t0, dur):
    """efeito "desligou a tomada": desacelera o áudio a partir de t0 até parar."""
    i0 = int(t0 * SR); n = int(dur * SR)
    seg = x[i0:]
    rate = np.linspace(1, 0, n) ** 1.5
    pos = np.cumsum(rate); pos = pos[pos < len(seg) - 1]
    y = np.interp(pos, np.arange(len(seg)), seg) if seg.ndim == 1 else np.stack([np.interp(pos, np.arange(len(seg)), seg[:, c]) for c in range(seg.shape[1])], 1)
    out = x.copy(); out[i0:] = 0; out[i0:i0 + len(y)] = y * np.linspace(1, .3, len(y))[:, None] if y.ndim > 1 else y
    return out

def norm(x, peak=.9): m = np.abs(x).max(); return x * (peak / m) if m > 0 else x
