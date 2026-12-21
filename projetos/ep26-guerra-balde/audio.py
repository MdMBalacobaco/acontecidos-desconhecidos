"""EP26 — Guerra do balde: alaúde (pluck) e tambor de marcha em Ré dórico (~100 bpm); sóbria nas mortes. Só escreve STEMS; a mix fica com tools/mix.py."""
import sys, os, json
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *
HERE = os.path.dirname(os.path.abspath(__file__))
DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
_sh = json.load(open(os.path.join(HERE, 'work', 'shots.json'))); F = _sh['F']; SH = {s[0]: s[1] for s in _sh['SHOTS']}; SE = {s[0]: s[2] for s in _sh['SHOTS']}
S = {k: v / 30 for k, v in F.items()}; shot = lambda k: SH[k] / 30
sfx = Track(DUR)
def click(vel=1.): t = t_(.05); return bandpass(RNG.uniform(-1, 1, len(t)), 2000, 9000) * np.exp(-t * 120) * vel
def whoosh(dur=.5, vel=1., f1=600, f2=5000): t = t_(dur); x = bandpass(RNG.uniform(-1, 1, len(t)), f1, f2); return x * np.sin(np.pi * t / dur) ** 2 * vel
def thud(vel=1.): t = t_(.3); return (np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 20)) * t) * np.exp(-t * 14) + lowpass(RNG.uniform(-1, 1, len(t)), 600) * np.exp(-t * 25) * .5) * vel
def boing(vel=1.): t = t_(.6); f = 180 + 120 * np.sin(2 * np.pi * 11 * t) * np.exp(-t * 4); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) * vel
def ping(vel=1., f=2600): t = t_(.4); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 10) * vel
def stamp(vel=1.): t = t_(.25); return (np.sin(2 * np.pi * 160 * t) * np.exp(-t * 30) + bandpass(RNG.uniform(-1, 1, len(t)), 400, 3000) * np.exp(-t * 50) * .7) * vel
def sparkle(vel=1.): t = t_(.6); return sum(np.sin(2 * np.pi * f * t) * np.exp(-(t - d) ** 2 / .002) for f, d in [(2640, .05), (3520, .15), (4400, .25)]) * vel
def coin(vel=1.): return ping(vel, 3200) + np.pad(ping(vel * .7, 4100), (int(.06 * SR), 0))[:int(.4 * SR)]
def kaching(vel=1.):
    t = t_(.15); rat = bandpass(RNG.uniform(-1, 1, len(t)), 3000, 9000) * (np.sin(2 * np.pi * 40 * t) > 0) * .5
    return np.concatenate([rat * vel, ping(vel, 2100) + ping(vel * .8, 2650)])
def bell(vel=1., f=880): t = t_(1.6); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 2), (2.4, .5, 3), (3.9, .3, 5)]) * vel
def fanfare(vel=1.):
    out = []
    for n_, d in [('G4', .12), ('C5', .12), ('E5', .12), ('G5', .45)]: out.append(brass(hz(n_), d, 1.))
    return np.concatenate(out) * vel
def trombone(notes, vel=1.):
    out = []
    for n_, d in notes: t = t_(d); out.append(lowpass(saw(hz(n_), t, 12), 1400) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .06))
    return np.concatenate(out) * vel * .5
def pop(vel=1.): t = t_(.06); return bandpass(RNG.uniform(-1, 1, len(t)), 1500, 6000) * np.exp(-t * 90) * vel + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 70) * vel * .5
def paper(vel=1.): t = t_(.3); return bandpass(RNG.uniform(-1, 1, len(t)), 2000, 8000) * (RNG.uniform(0, 1, len(t)) > .6) * np.sin(np.pi * t / .3) * vel
def copwhistle(dur=.8, vel=1.): t = t_(dur); f = 2900 + 260 * np.sign(np.sin(2 * np.pi * 26 * t)); return (np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * bandpass(RNG.uniform(-1, 1, len(t)), 2000, 6000)) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .05) * vel * .55
def clang(vel=1., f=420): t = t_(1.0); return (sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 4), (2.76, .6, 6), (5.4, .4, 9)]) + lowpass(RNG.uniform(-1, 1, len(t)), 3000) * np.exp(-t * 30) * .6) * vel * .7
def cricket(dur, vel=1.): t = t_(dur); g = (np.sin(2 * np.pi * 3.2 * t) > .3) * (np.sin(2 * np.pi * 60 * t) > 0); return np.sin(2 * np.pi * 4300 * t) * g * vel * .5
def applause(dur, vel=1.):
    t = t_(dur); x = np.zeros(len(t))
    for _ in range(int(dur * 90)): k = RNG.integers(0, len(t) - 800); x[k:k + 800] += bandpass(RNG.uniform(-1, 1, 800), 1000, 6000) * np.exp(-np.arange(800) / 120)
    return x * np.minimum(1, t / .2) * np.minimum(1, (dur - t) / .5) * vel * .5
def wind(dur, vel=1.): t = t_(dur); x = bandpass(RNG.uniform(-1, 1, len(t)), 300, 1500) * (.6 + .4 * np.sin(2 * np.pi * .4 * t)); return x * np.minimum(1, t / .4) * np.minimum(1, (dur - t) / .4) * vel
def engine(dur, vel=1., f0=95): t = t_(dur); f = f0 * (1 + .08 * np.sin(2 * np.pi * 1.3 * t)); return lowpass(saw(f, t, 12) * (1 + .3 * np.sin(2 * np.pi * 31 * t)), 1200) * np.minimum(1, t / .05) * np.minimum(1, (dur - t) / .1) * vel * .5
def step(vel=1.): t = t_(.12); return lowpass(RNG.uniform(-1, 1, len(t)), 500) * np.exp(-t * 35) * vel
def slide(f0, f1, dur, vel=1.): t = t_(dur); f = f0 * (f1 / f0) ** (t / dur); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .05) * vel
def hmph(vel=1.): t = t_(.25); return lowpass(saw(140 - 40 * t / .25, t, 10), 700) * np.sin(np.pi * t / .25) * vel * .6
def chime(vel=1.): return np.concatenate([bell(vel, 659)[:int(.45 * SR)], bell(vel, 523)[:int(1.2 * SR)]])
def squeak(vel=1.): t = t_(.18); f = 1300 + 700 * np.sin(np.pi * t / .18); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .18) * vel * .6
def march(dur, vel=1.):
    t = t_(dur); x = np.zeros(len(t))
    for k in range(int(dur / .3)): a = int(k * .3 * SR); s_ = step(.6 + .3 * (k % 2)); x[a:a + len(s_)] += s_[:max(0, len(x) - a)]
    return x * vel
def snore(vel=1.): t = t_(1.0); return lowpass(saw(90 + 30 * np.sin(np.pi * t), t, 8), 500) * np.sin(np.pi * t) ** 2 * vel * .5

n = int((DUR + .05) * SR); BPM = 100; B = 60 / BPM
prog = [('D', 'F', 'A'), ('C', 'E', 'G'), ('D', 'F', 'A'), ('A', 'C', 'E')]; mono = np.zeros(n)
q0, q1 = shot('S'), shot('G')
for k in range(int(DUR / B) + 1):
    s0 = int(k * B * SR); ch = prog[(k // 4) % 4]; tt = k * B; soft = .35 if q0 <= tt < q1 else 1.
    if k % 2 == 0: b_ = bass(hz(ch[0] + '2'), B * 1.6, .7); mono[s0:s0 + len(b_)] += b_[:max(0, n - s0)] * .4 * soft
    nt = [ch[0] + '4', ch[1] + '4', ch[2] + '4', ch[1] + '4'][k % 4]; m = pluck(hz(nt), B * .9, .6); mono[s0:s0 + len(m)] += m[:max(0, n - s0)] * .55 * soft
    if not (q0 <= tt < q1): d_ = tom(110 if k % 2 == 0 else 150, .6); mono[s0:s0 + len(d_)] += d_[:max(0, n - s0)] * .3
music = reverb(np.stack([mono, mono], 1), .3, 1.6)[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
# H1: marcha; o balde cai na cabeça
sfx.add(march(shot('M') - .1, .5), 0.0, .2); sfx.add(slide(1400, 400, .4, .3), S['ba1'] - .4, .16); sfx.add(clang(.8, 330), S['ba1'] - .02, .3); sfx.add(boing(.5), S['ba1'] + .15, .18); sfx.add(sparkle(.4), S['ba1'] + .3, .14)
# M: Modena, 7 mil
sfx.add(whoosh(.4, .5), shot('M') - .15, .18); sfx.add(pop(.5), S['sete'], .16)
# W: Modena ganhou
sfx.add(fanfare(.6), S['ganhou'] - .1, .26); sfx.add(applause(1.4, .45), S['ganhou'] + .1, .18); sfx.add(march(1.2, .4), shot('W') + .2, .14)
# F: fogem para as muralhas; portão fecha
sfx.add(march(1.6, .5), shot('F'), .18); sfx.add(thud(.9), S['muralhas'] - .03, .3); sfx.add(stamp(.6), S['muralhas'] + .12, .2)
# S: sóbrio
sfx.add(wind(shot('G') - shot('S'), .4), shot('S'), .2)
# G: mapa; nem era por um balde
sfx.add(paper(.5), shot('G') + .1, .16); sfx.add(ping(.5, 1800), S['cinco'], .14); sfx.add(stamp(.8), S['ba2'] - .03, .28)
# C: castelo tomado
sfx.add(fanfare(.5), S['tomado'] - .1, .24); sfx.add(sparkle(.5), S['tomado'] + .1, .16)
# B: o poço; o guarda dorme; o balde sobe e some
sfx.add(snore(.5), shot('B') + .1, .14); sfx.add(squeak(.5), S['tradição'], .16); sfx.add(squeak(.5), S['tradição'] + .5, .16); sfx.add(pop(.6), S['lev2'], .18); sfx.add(march(.9, .4), S['lev2'] + .2, .14)
sfx.add(hmph(.6), S['poço'], .16)
# P: o poeta
sfx.add(paper(.45), S['poeta'], .14); sfx.add(paper(.45), S['poema'], .14); sfx.add(sparkle(.5), S['cômico'], .16)
# R: a torre de hoje
sfx.add(bell(.5, 523), shot('R') + .1, .2); sfx.add(sparkle(.6), S['réplica'], .18)
# L: perdeu a pose
sfx.add(clang(.4, 360), S['ba5'], .16); sfx.add(trombone([('G3', .25), ('F#3', .25), ('F3', .25), ('E3', .7)], .5), S['pose'] - .25, .22)
# Z: CTA
sfx.add(chime(.5), S['você'], .18); sfx.add(clang(.3, 400), S['ba6'], .12)
sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
