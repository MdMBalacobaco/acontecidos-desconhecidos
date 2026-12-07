"""EP10 — guerra de 38 minutos: marcha cômica militar (caixa, tuba "um-pá", flautim) + efeitos pontuais.
Só escreve STEMS; a mix fica com tools/mix.py (música −12 dB, efeitos −9 dB, picos ≤ 0,5 × voz).
A trilha some no G2 ("do outro lado… mortos e feridos": tom respeitoso, sem piada) e volta no H3.
Efeitos: motor da lambreta, explosões, bala de canhão, cronômetro, bandeira a meio-mastro, passos, chaleira (almirante fervendo),
papel, carimbo, pisão, soldados e canhões surgindo, relógio 9h02, canhonaço dos navios, trombone da retirada, porta, fogo, bandeira caindo."""
import sys, os, json
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
F = json.load(open(os.path.join(HERE, 'work', 'shots.json')))['F']; SH = {s[0]: s[1] for s in json.load(open(os.path.join(HERE, 'work', 'shots.json')))['SHOTS']}
S = {k: v / 30 for k, v in F.items()}; shot = lambda k: SH[k] / 30; fr = lambda k: k / 30
rnd = lambda a, b: ((np.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1)

# ---------------- trilha: marcha cômica (tuba um-pá, caixa, flautim), 2/4 a 116 bpm ----------------
BPM = 116; B = 60 / BPM; mus = Track(DUR)
def tuba(f, dur, vel=1.): t = t_(dur); return lowpass(saw(f, t, 10), 500) * np.minimum(1, t / .02) * np.exp(-t * 3) * vel
def piccolo(f, dur, vel=1.): t = t_(dur); ff = f * (1 + .006 * np.sin(2 * np.pi * 6 * t)); return (np.sin(2 * np.pi * np.cumsum(ff) / SR) + .15 * np.sin(4 * np.pi * np.cumsum(ff) / SR)) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .04) * vel
CH = [('C2', ['E3', 'G3', 'C4']), ('G1', ['D3', 'G3', 'B3']), ('G1', ['D3', 'F3', 'B3']), ('C2', ['E3', 'G3', 'C4']),
      ('F1', ['F3', 'A3', 'C4']), ('C2', ['E3', 'G3', 'C4']), ('G1', ['D3', 'F3', 'B3']), ('C2', ['E3', 'G3', 'C4'])]
MEL = [('G5', .5), ('E5', .5), ('C5', .5), ('E5', .5), ('G5', 1), ('C6', 1), ('B5', .5), ('A5', .5), ('G5', .5), ('F5', .5), ('E5', 1), ('D5', 1),
       ('F5', .5), ('D5', .5), ('B4', .5), ('D5', .5), ('F5', 1), ('A5', 1), ('G5', .5), ('F5', .5), ('E5', .5), ('D5', .5), ('C5', 2)]
beat, t = 0, 0.0
while t < DUR + 1:
    bar = beat // 2; root, chord = CH[bar % len(CH)]
    mus.add(tuba(hz(root) * 2, B * .7, 1.), t, .30, pan=-.1)
    for nn in chord: mus.add(brass(hz(nn), B * .3, .5), t + B / 2, .03, pan=.2)
    mus.add(snare(.5), t + B / 2, .10, pan=.1)
    if beat % 4 == 3: [mus.add(snare(.25), t + B / 2 + k * B / 8, .05, pan=.1) for k in range(1, 4)]
    beat += 1; t = beat * B
t, i = 0.0, 0
while t < DUR + 1:
    n_, d = MEL[i % len(MEL)]; mus.add(piccolo(hz(n_), d * B * .85, 1.), t, .06, pan=-.15); t += d * B; i += 1
music = reverb(mus.stereo(), .12, 1.1)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
a0, a1 = int((shot('G2') - .05) * SR), int((shot('H3') - .1) * SR); env = np.ones(n)
env[a0 - int(.25 * SR):a0] = np.linspace(1, 0, int(.25 * SR)); env[a0:a1] = 0; env[a1:a1 + int(.3 * SR)] = np.linspace(0, 1, int(.3 * SR)); music *= env[:, None]

# ---------------- efeitos ----------------
sfx = Track(DUR)
def slide(f0, f1, dur, vel=1.): t = t_(dur); f = f0 * (f1 / f0) ** (t / dur); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .05) * vel
def crunch(vel=1.): t = t_(.14); return bandpass(RNG.uniform(-1, 1, len(t)), 900, 6000) * (RNG.uniform(0, 1, len(t)) > .55) * np.exp(-t * 22) * vel
def oink(vel=1., f0=180):
    t = t_(.32); f = f0 * (1 + .35 * np.sin(np.pi * t / .32)); x = saw(f, t, 25) * (0.65 + 0.35 * np.sign(np.sin(2 * np.pi * 38 * t)))
    return bandpass(x, 350, 2200) * np.minimum(1, t / .015) * np.minimum(1, (.32 - t) / .06) * vel * .7
def click(vel=1.): t = t_(.05); return bandpass(RNG.uniform(-1, 1, len(t)), 2000, 9000) * np.exp(-t * 120) * vel
def cock(vel=1.): return np.concatenate([click(vel), np.zeros(int(.07 * SR)), click(vel * 1.2)])
def bang_(vel=1.):
    t = t_(1.4); x = RNG.uniform(-1, 1, len(t)); y = lowpass(x, 3500) * np.exp(-t * 9) * 1.4 + np.sin(2 * np.pi * (60 + 90 * np.exp(-t * 25)) * t) * np.exp(-t * 6)
    echo = np.zeros_like(y); d = int(.22 * SR); echo[d:] = y[:-d] * .35; d2 = int(.45 * SR); echo[d2:] += y[:-d2] * .15
    return np.tanh((y + echo) * 1.5) * vel
def thud(vel=1.): t = t_(.3); return (np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 20)) * t) * np.exp(-t * 14) + lowpass(RNG.uniform(-1, 1, len(t)), 600) * np.exp(-t * 25) * .5) * vel
def whoosh(dur=.5, vel=1., f1=600, f2=5000): t = t_(dur); x = bandpass(RNG.uniform(-1, 1, len(t)), f1, f2); return x * np.sin(np.pi * t / dur) ** 2 * vel
def boing(vel=1.): t = t_(.6); f = 180 + 120 * np.sin(2 * np.pi * 11 * t) * np.exp(-t * 4); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) * vel
def ping(vel=1., f=2600): t = t_(.4); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 10) * vel
def stamp(vel=1.): t = t_(.25); return (np.sin(2 * np.pi * 160 * t) * np.exp(-t * 30) + bandpass(RNG.uniform(-1, 1, len(t)), 400, 3000) * np.exp(-t * 50) * .7) * vel
def sparkle(vel=1.): t = t_(.6); return sum(np.sin(2 * np.pi * f * t) * np.exp(-(t - d) ** 2 / .002) for f, d in [(2640, .05), (3520, .15), (4400, .25)]) * vel
def scratch(vel=1.): t = t_(.35); f = 900 * (1 - .7 * t / .35); x = bandpass(RNG.uniform(-1, 1, len(t)), 500, 4000) * (.5 + .5 * np.sin(2 * np.pi * np.cumsum(f / 40) / SR * 40)); return x * np.exp(-t * 4) * vel
def harp(notes, step=.045, vel=1.):
    out = Track(len(notes) * step + 1.2)
    for k, n_ in enumerate(notes): out.add(pluck(hz(n_), 1.0, .7), k * step, .5)
    return out.stereo()[:, 0] * vel
def choir(chord, dur, vel=1.):
    t = t_(dur); x = sum(np.sin(2 * np.pi * hz(c) * t * (1 + .004 * np.sin(2 * np.pi * 5 * t + i))) + .3 * np.sin(4 * np.pi * hz(c) * t) for i, c in enumerate(chord))
    return bandpass(x, 300, 3000) * np.minimum(1, t / .25) * np.minimum(1, (dur - t) / .4) * vel / len(chord)
def coin(vel=1.): return ping(vel, 3200) + np.pad(ping(vel * .7, 4100), (int(.06 * SR), 0))[:int(.4 * SR)]
def kaching(vel=1.):
    t = t_(.15); rat = bandpass(RNG.uniform(-1, 1, len(t)), 3000, 9000) * (np.sin(2 * np.pi * 40 * t) > 0) * .5
    return np.concatenate([rat * vel, ping(vel, 2100) + ping(vel * .8, 2650)])
def bell(vel=1., f=880): t = t_(1.6); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 2), (2.4, .5, 3), (3.9, .3, 5)]) * vel
def horn(dur=1.0, vel=1.): t = t_(dur); return lowpass(saw(hz('A#2'), t, 14) + saw(hz('F3'), t, 14) * .6, 700) * np.minimum(1, t / .08) * np.minimum(1, (dur - t) / .15) * vel * .45
def rumble(dur, vel=1.): t = t_(dur); x = lowpass(RNG.uniform(-1, 1, len(t)), 260) * (1 + .5 * np.sin(2 * np.pi * 7 * t)); return x * np.sin(np.pi * t / dur) * vel * 1.4
def cricket(dur, vel=1.): t = t_(dur); g = (np.sin(2 * np.pi * 3.2 * t) > .3) * (np.sin(2 * np.pi * 60 * t) > 0); return np.sin(2 * np.pi * 4300 * t) * g * vel * .5
def fanfare(vel=1.):
    out = []
    for n_, d in [('G4', .12), ('C5', .12), ('E5', .12), ('G5', .45)]: out.append(brass(hz(n_), d, 1.))
    return np.concatenate(out) * vel
def trombone(notes, vel=1.):
    out = []
    for n_, d in notes: t = t_(d); out.append(lowpass(saw(hz(n_), t, 12), 1400) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .06))
    return np.concatenate(out) * vel * .5
def step(vel=1.): t = t_(.12); return lowpass(RNG.uniform(-1, 1, len(t)), 500) * np.exp(-t * 35) * vel

def squelch(vel=1.): t = t_(.35); f = 120 * (1 + 2.5 * t / .35); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 + .6 * np.sin(2 * np.pi * 30 * t)); return lowpass(x, 900) * np.sin(np.pi * t / .35) * vel
def bloop(vel=1., f0=400): t = t_(.12); f = f0 * (1 + 2 * t / .12); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .12) * vel
def plate(vel=1., f=1800): t = t_(.5); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.3 * t) + .3 * np.sin(2 * np.pi * f * 3.9 * t)) * np.exp(-t * 9) * vel * .6
def pop(vel=1.): t = t_(.06); return bandpass(RNG.uniform(-1, 1, len(t)), 1500, 6000) * np.exp(-t * 90) * vel + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 70) * vel * .5
def drip(vel=1.): t = t_(.18); f = 900 * (1 + 1.5 * t / .18); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 25) * vel
def whistle(notes, vel=1.):
    out = []
    for n_, d in notes: tt = t_(d); f = hz(n_) * (1 + .01 * np.sin(2 * np.pi * 6 * tt)); out.append(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, tt / .03) * np.minimum(1, (d - tt) / .04))
    return np.concatenate(out) * vel * .6
def bikebell(vel=1.): one = bell(1., 2200)[:int(.25 * SR)]; return np.concatenate([one, one, bell(1., 2200)[:int(.8 * SR)]]) * vel
def applause(dur, vel=1.):
    t = t_(dur); x = np.zeros(len(t))
    for _ in range(int(dur * 90)): k = RNG.integers(0, len(t) - 800); x[k:k + 800] += bandpass(RNG.uniform(-1, 1, 800), 1000, 6000) * np.exp(-np.arange(800) / 120)
    return x * np.minimum(1, t / .2) * np.minimum(1, (dur - t) / .5) * vel * .5
def tick(vel=1.): t = t_(.03); return bandpass(RNG.uniform(-1, 1, len(t)), 3000, 9000) * np.exp(-t * 200) * vel

def splat(vel=1.): t = t_(.18); x = lowpass(RNG.uniform(-1, 1, len(t)), 1400) * np.exp(-t * 30) + np.sin(2 * np.pi * (180 - 300 * t) * t) * np.exp(-t * 25) * .6; return x * vel
def cluck(vel=1.):
    out = []
    for f0 in (700, 650, 900):
        tt = t_(.08); f = f0 * (1 + .4 * np.exp(-tt * 30)); out.append(bandpass(saw(f, tt, 8), 500, 3000) * np.sin(np.pi * tt / .08) * .6); out.append(np.zeros(int(.04 * SR)))
    return np.concatenate(out) * vel
def chew(vel=1.): t = t_(.12); return lowpass(RNG.uniform(-1, 1, len(t)), 900) * (np.sin(np.pi * t / .12) ** 2) * vel * .8
def flap(vel=1.): t = t_(.22); return bandpass(RNG.uniform(-1, 1, len(t)), 200, 1500) * np.sin(np.pi * t / .22) ** 3 * vel * 1.4
def coolchord(vel=1.):
    out = Track(1.6)
    for k, n_ in enumerate(['E3', 'B3', 'E4', 'G#4', 'B4']): out.add(pluck(hz(n_), 1.4, .5), k * .025, .4)
    return out.stereo()[:, 0] * vel
def blergh(vel=1.): t = t_(.6); f = 260 * (1 - .5 * t / .6); x = saw(f, t, 10) * (1 + .5 * np.sin(2 * np.pi * 22 * t)); return lowpass(x, 900) * np.sin(np.pi * t / .6) * vel * .5

def shh(vel=1., dur=.5): t = t_(dur); return bandpass(RNG.uniform(-1, 1, len(t)), 2500, 9000) * np.sin(np.pi * t / dur) ** 1.5 * vel
def copwhistle(dur=.8, vel=1.): t = t_(dur); f = 2900 + 260 * np.sign(np.sin(2 * np.pi * 26 * t)); return (np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * bandpass(RNG.uniform(-1, 1, len(t)), 2000, 6000)) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .05) * vel * .55
def trainwhistle(dur=.9, vel=1.): t = t_(dur); x = sum(np.sin(2 * np.pi * f * t) for f in (hz('A4'), hz('C#5'), hz('E5'))) / 3; return x * np.minimum(1, t / .08) * np.minimum(1, (dur - t) / .2) * vel
def chug(vel=1.): t = t_(.18); return lowpass(RNG.uniform(-1, 1, len(t)), 1200) * np.exp(-t * 18) * vel
def clang(vel=1., f=420): t = t_(1.0); return (sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 4), (2.76, .6, 6), (5.4, .4, 9)]) + lowpass(RNG.uniform(-1, 1, len(t)), 3000) * np.exp(-t * 30) * .6) * vel * .7


def engine(dur, vel=1., f0=95): t = t_(dur); f = f0 * (1 + .08 * np.sin(2 * np.pi * 1.3 * t)); return lowpass(saw(f, t, 12) * (1 + .3 * np.sin(2 * np.pi * 31 * t)), 1200) * np.minimum(1, t / .05) * np.minimum(1, (dur - t) / .1) * vel * .5
def crackle(dur, vel=1.):
    t = t_(dur); x = lowpass(RNG.uniform(-1, 1, len(t)), 900) * .4
    for _ in range(int(dur * 25)): k = RNG.integers(0, len(t) - 400); x[k:k + 400] += bandpass(RNG.uniform(-1, 1, 400), 1500, 7000) * np.exp(-np.arange(400) / 60)
    return x * np.minimum(1, t / .3) * np.minimum(1, (dur - t) / .3) * vel
def kettle(dur=.9, vel=1.): t = t_(dur); f = 2400 + 300 * np.sin(2 * np.pi * 7 * t); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * .6 + bandpass(RNG.uniform(-1, 1, len(t)), 3000, 8000) * .5) * np.minimum(1, t / .15) * np.minimum(1, (dur - t) / .1) * vel * .5
def paper(vel=1.): t = t_(.3); return bandpass(RNG.uniform(-1, 1, len(t)), 2000, 8000) * (RNG.uniform(0, 1, len(t)) > .6) * np.sin(np.pi * t / .3) * vel
def chime(vel=1.): return np.concatenate([bell(vel, 659)[:int(.45 * SR)], bell(vel, 523)[:int(1.2 * SR)]])

# H1: lambreta acelerando, bala de canhão, duas explosões, a pizza
sfx.add(engine(shot('H2') + .2, .9), 0, .35, pan=0)
sfx.add(whoosh(.8, 1., 800, 6000), 0, .35, pan=.4)
sfx.add(bang_(1.1), S['guerra'] - .1, .55, pan=.3); sfx.add(rumble(1.2, .8), S['guerra'], .3)
sfx.add(bang_(.8), S['menos'] - .2, .4, pan=-.3)
sfx.add(sparkle(.9), S['sua'], .3)
# H2: cronômetro gira até 38
for k in range(int((F['minutos'] - F['trinta']) / 2.2)): sfx.add(tick(.9), fr(F['trinta']) + k * 2.2 / 30, .3)
sfx.add(bell(.8, 1760), S['minutos'] - .07, .35); sfx.add(stamp(.8), S['minutos'] - .07, .3)
# A1: Zanzibar — ondas, bandeira a meio-mastro
sfx.add(whoosh(1.6, .5, 200, 1200), shot('A1'), .2); sfx.add(bell(.6, 330), S['morre'] + .05, .3); sfx.add(slide(900, 500, .6, .3), S['morre'] + .05, .12)
# A2: o sobrinho entra e se joga no trono
for k in range(6): sfx.add(step(.7), shot('A2') + .05 + k * .27, .25, pan=-.3 + .06 * k)
sfx.add(thud(.8), fr(F['toma'] + 4), .4); sfx.add(boing(.6), fr(F['toma'] + 4), .25); sfx.add(sparkle(.8), S['palácio'] - .05, .3)
# A3: almirante ferve
sfx.add(slide(500, 1400, .25, .5), S['aos'] - .05, .2); sfx.add(kettle(1.0, 1.), S['ingleses'] - .05, .35)
# B1/B2: o recado
for k in range(5): sfx.add(step(.8), S['recado'] + k * .12, .25, pan=.2 + .1 * k)
sfx.add(whoosh(.4, .8, 1500, 7000), S['recado'], .25, pan=.4)
sfx.add(paper(1.), shot('B2') + .02, .35); sfx.add(stamp(1.1), S['sai'] - .05, .45); sfx.add(tick(1.), S['nove'] - .1, .4); sfx.add(ping(.8, 1980), S['nove'] - .07, .3)
# C1: bateu o pé — de jeito nenhum
sfx.add(whoosh(.25, .6, 400, 2000), S['bateu'], .2); sfx.add(thud(1.3), fr(F['pé'] - 1), .6); sfx.add(rumble(.6, .5), fr(F['pé'] - 1), .3)
for k in range(3): sfx.add(whoosh(.15, .5, 1500, 5000), S['jeito'] + k * .16, .15, pan=(-1) ** k * .4)
# C2: soldados e canhões surgem
for i in range(8): sfx.add(pop(.9), fr(F['encheu'] + i * 4), .28, pan=-.5 + i * .14)
for i in range(3): sfx.add(clang(.8, 300 + 40 * i), fr(F['canhões'] - 4 + i * 4), .35, pan=-.4 + .4 * i)
# D1: o relógio — 9h02
sfx.add(tick(1.), fr(F['às'] + 8), .5); sfx.add(tick(1.), fr(F['dois'] - 1), .5); sfx.add(chime(.9), S['dois'] - .05, .35)
# D2: os navios abrem fogo
sfx.add(whoosh(.8, .4, 150, 900), shot('D2'), .2)
for i in range(3):
    for j in range(3): sfx.add(bang_(.9 - .1 * j), fr(F['fogo'] - 1 + i * 3 + j * 11), .5 - .08 * j, pan=-.5 + .5 * i)
for j in range(4): sfx.add(whoosh(.45, .7, 600, 5000), fr(F['fogo'] + 2 + j * 7), .25, pan=-.3 + .2 * j)
# E1: o valente bateu… em retirada
sfx.add(fanfare(.7), S['valente'] - .05, .25); sfx.add(bang_(1.0), fr(F['bateu2'] + 3), .5, pan=.4); sfx.add(rumble(.8, .6), fr(F['bateu2'] + 3), .3)
sfx.add(trombone([('D4', .22), ('C#4', .22), ('C4', .22), ('B3', .7)], .9), S['em_ret'] - .05, .3)
for k in range(int((shot('E2') - S['em_ret']) / .11)): sfx.add(step(.8), S['em_ret'] + k * .11, .25, pan=-.2 - .03 * k)
# E2: corre pro consulado da Alemanha
for k in range(int((S['consulado'] - shot('E2')) / .11)): sfx.add(step(.8), shot('E2') + k * .11, .25, pan=-.5 + .02 * k)
sfx.add(slide(300, 600, .35, .5), fr(F['vizinho'] - 4), .25); sfx.add(thud(.7), S['consulado'] + .3, .35)
sfx.add(brass(hz('C5'), .18, 1.) * .5, S['alemanha'] - .05, .2); sfx.add(sparkle(.9), S['alemanha'], .3)
# F1/F2/F3: 38 minutos depois, chamas, a bandeira cai, FIM
for k in range(int((F['depois'] - F['trinta2']) / 2)): sfx.add(tick(.9), fr(F['trinta2']) + k * 2 / 30, .3)
sfx.add(bell(.8, 1760), S['depois'] - .12, .35)
for k in range(4): sfx.add(bang_(.5), shot('F1') + .1 + k * .3, .15, pan=-.4 + .25 * k)
sfx.add(crackle(shot('G1') - shot('F2'), 1.), shot('F2'), .3); sfx.add(whoosh(.8, .8, 300, 3000), S['chamas'] - .2, .3)
sfx.add(crunch(1.), S['fim'] - .05, .4); sfx.add(slide(900, 200, .45, .6), S['fim'], .25); sfx.add(thud(1.), fr(F['fim'] + 12), .45)
sfx.add(stamp(1.3), S['curta'] - .07, .5)
# G1/G2: o marinheiro ferido e o outro lado (sem piada, sem trilha)
sfx.add(pop(.6), S['marinheiro'] - .07, .2); sfx.add(whoosh(2.5, .35, 150, 700), shot('G2'), .25)
# H3: o sultão de confiança
sfx.add(slide(1400, 400, .4, .7), fr(F['botaram'] - 4), .25); sfx.add(thud(1.), fr(F['botaram'] + 8), .45); sfx.add(boing(.5), fr(F['botaram'] + 8), .2)
sfx.add(sparkle(1.), S['confiança'] - .05, .35); sfx.add(fanfare(.6), S['lugar'] - .1, .25)
# Z1/Z2: a pizza ainda chegando — comenta GUERRA
sfx.add(engine(shot('Z2') - shot('Z1') + .3, .8, 80), shot('Z1'), .3)
for k in range(int((shot('Z2') - shot('Z1')) / .5)): sfx.add(tick(.8), shot('Z1') + .1 + k * .5, .25, pan=.3)
sfx.add(slide(1800, 900, .5, .5), shot('Z2') + .02, .25); sfx.add(bikebell(.6), S['comenta'] + .1, .25)
sfx.add(pop(1.), S['guerra2'] - .1, .4); sfx.add(sparkle(1.), S['guerra2'], .35)

sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
