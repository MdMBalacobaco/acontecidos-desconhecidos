"""EP08 — trilha leve de interior (banjo, rabeca, contrabaixo, vassourinha) + efeitos pontuais.
Só escreve STEMS; a mix fica com tools/mix.py (música −12 dB, efeitos −9 dB, picos ≤ 0,5 × voz).
A trilha some no re-gancho "Mas de onde veio essa carne?" e volta no gabinete dos cientistas.
Efeitos: pedaços de carne caindo (splat), ploft no caldeirão, galinha, régua, mastigadas, balões, interrogações, pote, alga,
microscópio, pulmão, acorde "cool" do urubu, susto, vômito, asas, bando, nojo final, prato e brilho."""
import sys, os, json, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
WD = json.load(open(os.path.join(HERE, 'work', 'words.json'))); DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
F = json.load(open(os.path.join(HERE, 'work', 'shots.json')))['F']; SH = {s[0]: s[1] for s in json.load(open(os.path.join(HERE, 'work', 'shots.json')))['SHOTS']}
S = {k: v / 30 for k, v in F.items()}; shot = lambda k: SH[k] / 30
rnd = lambda a, b: ((np.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1)

# ---------------- trilha: banjo + rabeca + baixo + vassourinha, volume constante ----------------
BPM = 122; B = 60 / BPM; mus = Track(DUR)
def fiddle(f, dur, vel=1.):
    t = t_(dur); vib = 1 + .008 * np.sin(2 * np.pi * 6 * t) * np.minimum(1, t / .15); ph = np.cumsum(f * vib) / SR
    x = saw(f * vib, t, 10) if False else 2 * (ph % 1) - 1
    return lowpass(bandpass(x, 300, 4000), 3200) * np.minimum(1, t / .05) * np.minimum(1, (dur - t) / .06) * vel * .6
def brush(vel=1.): t = t_(.16); return bandpass(RNG.uniform(-1, 1, len(t)), 3000, 10000) * np.exp(-t * 20) * vel
CH = [('G2', ['G3', 'B3', 'D4']), ('G2', ['G3', 'B3', 'D4']), ('C3', ['C4', 'E4', 'G4']), ('D3', ['D4', 'F#4', 'A4'])]
ROLL = [0, 1, 2, 1, 0, 2, 1, 2]
MEL = [('D5', 1), ('B4', .5), ('D5', .5), ('E5', 1), ('D5', 1), ('B4', 1), ('G4', 1), ('A4', 2), ('B4', 1), ('D5', .5), ('E5', .5), ('G5', 1), ('E5', 1), ('D5', 2), ('B4', 2)]
beat, t = 0, 0.0
while t < DUR + 1:
    bar = beat // 4; root, chord = CH[bar % len(CH)]
    mus.add(pluck(hz(root) * (1.5 if beat % 2 else 1), B * .5, .4), t, .2, pan=-.2)
    for k in range(4): mus.add(pluck(hz(chord[ROLL[(beat * 4 + k) % 8]]) * 2, B * .22, .85), t + k * B / 4, .045, pan=.3)
    mus.add(brush(.6), t + B / 2, .05, pan=-.3)
    beat += 1; t = beat * B
t, i = 0.0, 0
while t < DUR + 1:
    n_, d = MEL[i % len(MEL)]; mus.add(fiddle(hz(n_), d * B * .92, .8), t, .06, pan=-.1); t += d * B; i += 1
music = reverb(mus.stereo(), .12, 1.2)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
a0, a1 = int((S['mas'] - .1) * SR), int((shot('E1') + .05) * SR); env = np.ones(n)
env[a0 - int(.08 * SR):a0] = np.linspace(1, 0, int(.08 * SR)); env[a0:a1] = 0; env[a1:a1 + int(.25 * SR)] = np.linspace(0, 1, int(.25 * SR)); music *= env[:, None]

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

# H1: chuva de carne + mordida
for k in range(7): sfx.add(splat(.6), .25 + k * .33, .22, pan=(-1) ** k * .4)
sfx.add(chew(1.), S['provou'] + .1, .4); sfx.add(chew(1.), S['provou'] + .3, .35)
# A1/A2: galinha, caldeirão, ploft
sfx.add(cluck(.8), shot('A1') + .4, .25, pan=.4)
sfx.add(slide(1200, 300, .4, .5), S['carne1'] - .45, .2); sfx.add(splat(1.), S['carne1'], .5); sfx.add(bloop(.8, 300), S['carne1'] + .05, .3)
# B1/B2: régua, chuva grossa, galinha correndo
sfx.add(splat(.9), shot('B1') + .3, .4); sfx.add(whoosh(.3, .7, 1500, 6000), S['dez'] - .2, .3); sfx.add(click(.8), S['dez'] + .05, .3)
for k in range(int((shot('C1') - shot('B2')) / .14)): sfx.add(splat(.5 + .3 * rnd(k, 1)), shot('B2') + k * .14, .2, pan=rnd(k, 2) - .5)
sfx.add(cluck(1.), shot('B2') + .3, .3, pan=.3); sfx.add(cluck(.9), shot('B2') + 1.1, .25, pan=-.3)
# C1/C2: provaram; balões
for k in range(6): sfx.add(chew(.9), S['provaram'] + .05 + k * .2, .3, pan=(-1) ** k * .2)
sfx.add(bloop(.8, 500), S['carneiro'] - .05, .3, pan=-.3); sfx.add(bloop(.8, 600), S['veado'] - .05, .3, pan=.3)
for k in range(5): sfx.add(chew(.7), S['veredito'] + .3 + k * .25, .22)
# D1: silêncio + interrogações
sfx.add(ping(.6, 1500), shot('D1') + .25, .25, pan=-.3); sfx.add(ping(.6, 1800), shot('D1') + .55, .25, pan=.3)
# E1–F0: cientistas
sfx.add(plate(.7, 2400), shot('E1') + .55, .3); sfx.add(sparkle(.7), shot('E1') + .65, .25)
sfx.add(boing(.7), S['alga'] - .05, .3)
sfx.add(whoosh(.4, .8, 800, 6000), shot('E4') - .1, .3); sfx.add(click(.9), shot('E4') + .05, .3); sfx.add(boing(.9), S['pulmão'] - .05, .35)
sfx.add(ping(.6, 1500), shot('F0') + .2, .2); sfx.add(ping(.6, 1800), shot('F0') + .45, .2)
# F1/F2: urubu
sfx.add(coolchord(1.), S['urubu'] - .05, .4); sfx.add(slide(500, 2200, .25, .8), S['assusta'] - .05, .35); sfx.add(flap(1.), S['assusta'], .4)
sfx.add(blergh(1.), S['vomita'] - .02, .45)
for k in range(5): sfx.add(splat(.7), S['vomita'] + .25 + k * .12, .3, pan=.3)
sfx.add(slide(300, 900, .3, .6), S['leve'] - .05, .25)
for k in range(5): sfx.add(flap(.9), S['voando'] - .1 + k * .18, .35)
# G1: bando + aliviou a carga
for k in range(int((shot('H2') - shot('G1')) / .3)): sfx.add(flap(.5), shot('G1') + k * .3, .2, pan=(-1) ** k * .4)
for k in range(10): sfx.add(splat(.7), S['aliviou'] + .3 + k * .13, .25, pan=rnd(k, 3) - .5)
# H2: vômito de urubu
for k in range(4): sfx.add(chew(.7), shot('H2') + .2 + k * .25, .25)
sfx.add(scratch(.9), S['vômito'] - .08, .35); sfx.add(blergh(.9), S['vômito'] + .25, .35, pan=-.2); sfx.add(blergh(.8), S['vômito'] + .45, .3, pan=.2)
# Z1: prato e piscadela
for k in range(4): sfx.add(splat(.5), shot('Z1') + .2 + k * .35, .2, pan=(-1) ** k * .4)
sfx.add(plate(1., 1900), S['prato'] - .02, .4); sfx.add(splat(.8), S['prato'], .3); sfx.add(sparkle(.9), S['prato'] + .05, .35)

sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
