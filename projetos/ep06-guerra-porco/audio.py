"""EP06 — trilha leve de marcha de pífano e tambor (flautim, caixa, bumbo, banjo) + efeitos pontuais nas ações e piadas.
Só escreve STEMS; a mix fica com tools/mix.py (música −12 dB, efeitos −9 dB, picos ≤ 0,5 × voz).
A trilha some por ~1 s no re-gancho "Ninguém atirou" (sobram os grilos) e volta em seguida.
Efeitos: mastigadas, oinc, engatilhar, bandeiras, susto, disco arranhado no flagra, TIRO, harpa + coro do porco-anjo, moedas e caixa
registradora, carimbo, passos da tropa, sino e buzina dos navios, rodas de canhão, cliques dos mosquetes, grilos, calendário,
taças, martelo do juiz, fanfarra, coro final, voo, crocância e piscadela."""
import sys, os, json, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
WD = json.load(open(os.path.join(HERE, 'work', 'words.json'))); DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
F = json.load(open(os.path.join(HERE, 'work', 'shots.json')))['F']; SH = {s[0]: s[1] for s in json.load(open(os.path.join(HERE, 'work', 'shots.json')))['SHOTS']}
S = {k: v / 30 for k, v in F.items()}; shot = lambda k: SH[k] / 30

# ---------------- trilha: marcha de pífano (flautim + caixa + bumbo + banjo), volume constante ----------------
BPM = 116; B = 60 / BPM; mus = Track(DUR)
def fife(f, dur, vel=1.):
    t = t_(dur); vib = 1 + .006 * np.sin(2 * np.pi * 6 * t) * np.minimum(1, t / .15)
    x = np.sin(2 * np.pi * np.cumsum(f * vib) / SR) + .18 * np.sin(4 * np.pi * np.cumsum(f * vib) / SR)
    x += .05 * bandpass(RNG.uniform(-1, 1, len(t)), 2000, 8000)
    return x * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .04) * vel
CH = [('G2', ['G3', 'B3', 'D4']), ('C3', ['C4', 'E4', 'G4']), ('D3', ['D4', 'F#4', 'A4']), ('G2', ['G3', 'B3', 'D4'])]
MEL = [('G5', 1), ('A5', .5), ('B5', .5), ('G5', 1), ('D5', 1), ('E5', .5), ('F#5', .5), ('G5', 1), ('A5', 1), ('B5', 1),
       ('C6', .5), ('B5', .5), ('A5', 1), ('G5', 1), ('F#5', 1), ('D5', 1), ('G5', 2)]
beat, t = 0, 0.0
while t < DUR + 1:
    bar = beat // 4; root, chord = CH[bar % len(CH)]
    if beat % 2 == 0: mus.add(kick(.5) * .7, t, .22)
    mus.add(snare(.35), t + B / 2, .07, pan=.15)
    if beat % 4 == 3: [mus.add(snare(.25), t + B * (0.5 + k / 4), .05, pan=.15) for k in range(1, 3)]
    mus.add(pluck(hz(root), B * .6, .3), t, .14, pan=-.25)
    for n_ in chord: mus.add(pluck(hz(n_), B * .35, .6), t + B / 2, .05, pan=-.3)
    beat += 1; t = beat * B
t, i = 0.0, 0
while t < DUR + 1:
    n_, d = MEL[i % len(MEL)]; mus.add(fife(hz(n_), d * B * .92, .8), t, .07, pan=.2); t += d * B; i += 1
music = reverb(mus.stereo(), .12, 1.2)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
# re-gancho: silêncio da trilha em "Ninguém atirou"
a0, a1 = int((S['ninguém'] - .1) * SR), int((shot('G2') + .05) * SR); env = np.ones(n)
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

# H1–H2: mastigando + engatilhar + oinc
sfx.add(cock(.9), .15, .4, pan=-.3)
for k in range(int((shot('A1') - .2) / .42)): sfx.add(crunch(.9), .3 + k * .42, .3, pan=.25)
sfx.add(oink(1., 190), S['porco0'] + .05, .4, pan=.2); sfx.add(crunch(1.), S['bat0'], .45)
# A1: bandeiras
sfx.add(whoosh(.35, .9, 800, 5000), S['am0'] - .1, .3, pan=.3); sfx.add(boing(.7), S['am0'], .3, pan=.3)
sfx.add(whoosh(.35, .9, 800, 5000), S['ing0'] - .1, .3, pan=-.3); sfx.add(boing(.7), S['ing0'], .3, pan=-.3)
# B1/B2: susto e flagra
sfx.add(slide(300, 1200, .3, .8), S['pegou'] - .1, .3); sfx.add(scratch(1.), S['flagra'] - .08, .45)
for k in range(4): sfx.add(crunch(.8), S['com1'] + k * .4, .28, pan=.2)
# C1: TIRO / C2: porco-anjo
sfx.add(bang_(1.), S['atirou0'] - .03, .7)
sfx.add(harp(['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7']), shot('C2') - .05, .35, pan=.2); sfx.add(choir(['C4', 'E4', 'G4', 'C5'], 1.4, 1.), shot('C2'), .35)
# D1/D2: dono, dinheiro
sfx.add(trombone([('A3', .12), ('D4', .3)], .9), (F['o_dono'] + 4) / 30, .35)
sfx.add(coin(.9), S['dez'], .4, pan=-.2); sfx.add(kaching(1.), S['cem'] - .05, .45, pan=.2)
# E1–E5: escalada
sfx.add(stamp(1.), S['prender'] - .02, .5)
for k in range(int((shot('E3') - shot('E2')) / .26)): sfx.add(step(.9), shot('E2') + k * .26, .3, pan=(-1) ** k * .3)
sfx.add(fanfare(.8), S['sold0'] - .05, .3)
sfx.add(bell(.8, 880), shot('E3') + .1, .25, pan=-.3); sfx.add(bell(.6, 880), shot('E3') + .45, .2, pan=-.3); sfx.add(horn(1.1, 1.), S['navios'] - .05, .45)
sfx.add(rumble(1.4, 1.), S['canhões'] - .7, .4); sfx.add(thud(1.), S['canhões'] + .05, .45)
for k in range(int((shot('E5') - shot('E4')) / .3)): sfx.add(step(.8), shot('E4') + k * .3, .25, pan=(-1) ** k * .4)
for k in range(8): sfx.add(cock(.8), S['apontando'] - .2 + k * .09, .25, pan=(k % 2 * 2 - 1) * .6)
# F1/F2: almirante
sfx.add(slide(500, 1400, .35, .5), shot('F1') + .1, .2); sfx.add(slide(1400, 500, .3, .5), S['olhou'] + .2, .2)
for k in range(5): sfx.add(click(.7), S['não'] + k * .16, .25)
sfx.add(oink(.8, 210), S['porco2'] + .1, .3)
# G1: silêncio + grilos
sfx.add(cricket(1.3, 1.), S['ninguém'] - .05, .3, pan=-.3)
for k in range(8): sfx.add(click(.5), S['atirou1'] - .1 + k * .05, .15, pan=(k % 2 * 2 - 1) * .5)
# G2: doze anos
for k in range(int((shot('G3') - shot('G2')) / .22)): sfx.add(whoosh(.2, .6, 1500, 7000), shot('G2') + .1 + k * .22, .18, pan=(-1) ** k * .5)
sfx.add(boing(.9), S['doze'], .35)
# G3: festa
for k in range(3): sfx.add(ping(.8, 3000 + 300 * k), S['festa'] + .1 + k * .08, .3, pan=(k - 1) * .4)
for k in range(3): sfx.add(ping(.8, 3200 + 250 * k), S['jantar'] + .15 + k * .08, .3, pan=(1 - k) * .4)
# K1/K2: juiz e fanfarra
sfx.add(thud(1.), S['juiz'] + .03, .55); sfx.add(stamp(1.), S['juiz'] + .03, .4)
sfx.add(fanfare(1.), S['am2'] - .05, .4)
# L1: única vítima
sfx.add(choir(['F4', 'A4', 'C5', 'F5'], 1.6, 1.), shot('L1'), .3); sfx.add(harp(['F5', 'A5', 'C6', 'F6']), shot('L1') + .05, .25)
sfx.add(oink(.7, 160), S['porco3'] + .2, .3)
# Z1: volta à horta, rouba batata, pisca
sfx.add(whoosh(.6, .8, 400, 3000), shot('Z1'), .3, pan=.4)
for k in range(4): sfx.add(crunch(.9), S['amigo'] + .1 + k * .38, .3, pan=.2)
sfx.add(sparkle(.9), S['viz2'] - .05, .35)

sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
