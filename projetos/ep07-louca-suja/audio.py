"""EP07 — trilha leve e saltitante de laboratório (clarinete, pizzicato, vassourinha) + efeitos pontuais nas ações e piadas.
Só escreve STEMS; a mix fica com tools/mix.py (música −12 dB, efeitos −9 dB, picos ≤ 0,5 × voz).
A trilha some no re-gancho "É sério." e volta na bicicleta.
Efeitos: mofo brotando, passos, assobio, louça batendo, bolhas das bactérias, eca, lixeira, lupa, bactérias estourando, harpa + coro da
penicilina, trombone triste, calendário, gota, xixi, campainha de bicicleta, coro do melão, fanfarra, aplausos, brilho e piscadela."""
import sys, os, json, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
WD = json.load(open(os.path.join(HERE, 'work', 'words.json'))); DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
F = json.load(open(os.path.join(HERE, 'work', 'shots.json')))['F']; SH = {s[0]: s[1] for s in json.load(open(os.path.join(HERE, 'work', 'shots.json')))['SHOTS']}
S = {k: v / 30 for k, v in F.items()}; shot = lambda k: SH[k] / 30

# ---------------- trilha: clarinete + pizzicato + vassourinha, volume constante ----------------
BPM = 108; B = 60 / BPM; mus = Track(DUR)
def clar(f, dur, vel=1.):
    t = t_(dur); vib = 1 + .005 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / .2); ph = 2 * np.pi * np.cumsum(f * vib) / SR
    x = np.sin(ph) + .33 * np.sin(3 * ph) + .14 * np.sin(5 * ph) + .06 * np.sin(7 * ph)
    return lowpass(x, 2600) * np.minimum(1, t / .03) * np.minimum(1, (dur - t) / .05) * vel
def brush(vel=1.): t = t_(.18); return bandpass(RNG.uniform(-1, 1, len(t)), 3000, 10000) * np.exp(-t * 18) * vel
CH = [('F2', ['A3', 'C4', 'F4']), ('D2', ['A3', 'D4', 'F4']), ('G2', ['Bb3', 'D4', 'G4']), ('C2', ['Bb3', 'E4', 'G4'])]
MEL = [('C5', .5), ('F5', .5), ('A5', .5), ('G5', .5), ('F5', 1), ('C5', 1), ('D5', .5), ('F5', .5), ('A5', .5), ('D6', .5), ('C6', 2),
       ('Bb5', .5), ('A5', .5), ('G5', .5), ('F5', .5), ('G5', 1), ('D5', 1), ('E5', .5), ('G5', .5), ('Bb5', .5), ('A5', .5), ('G5', 2)]
beat, t = 0, 0.0
while t < DUR + 1:
    bar = beat // 4; root, chord = CH[bar % len(CH)]
    mus.add(pluck(hz(root) * (1.5 if beat % 2 else 1), B * .5, .4), t, .2, pan=-.2)
    if beat % 2 == 1:
        for n_ in chord: mus.add(pluck(hz(n_), B * .3, .7), t, .05, pan=.25)
    mus.add(brush(.6), t, .05, pan=.3); mus.add(brush(.35), t + B * .66, .04, pan=.3)
    beat += 1; t = beat * B
t, i = 0.0, 0
while t < DUR + 1:
    n_, d = MEL[i % len(MEL)]; mus.add(clar(hz(n_), d * B * .9, .8), t, .07, pan=-.1); t += d * B; i += 1
music = reverb(mus.stereo(), .14, 1.3)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
# re-gancho: silêncio da trilha em "É sério."
a0, a1 = int((S['é'] - .1) * SR), int((shot('F2') + .05) * SR); env = np.ones(n)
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

# H1: o mofo brota na louça
sfx.add(squelch(1.), .05, .45); sfx.add(sparkle(.8), S['milhões'] - .05, .3, pan=.2)
sfx.add(harp(['F5', 'A5', 'C6', 'F6']), S['vidas'] - .05, .25)
# H2: sai de férias assobiando; a louça fica
for k in range(int((S['sem0'] - shot('H2')) / .3)): sfx.add(step(.7), shot('H2') + k * .3, .22, pan=(-1) ** k * .3)
sfx.add(whistle([('A5', .18), ('C6', .18), ('F6', .35), ('E6', .15), ('C6', .3)], 1.), shot('H2') + .2, .2, pan=-.2)
sfx.add(plate(.9), S['louca0'] + .05, .35, pan=.3); sfx.add(squelch(.7), S['louca0'] + .35, .3, pan=.3)
# A1: bactérias borbulhando
for k in range(6): sfx.add(bloop(.7, 350 + 60 * k), shot('A1') + .2 + k * .3, .2, pan=.3)
# A2: larga tudo e sai
sfx.add(plate(1., 1600), S['largou'] + .1, .4); sfx.add(plate(.8, 2100), S['largou'] + .2, .35)
for k in range(5): sfx.add(step(.8), S['mesa'] - .1 + k * .2, .22, pan=-.4)
# B1: volta… mofado
for k in range(3): sfx.add(step(.7), shot('B1') + k * .3, .2)
sfx.add(boing(.9), S['mofado'] - .03, .35); sfx.add(squelch(.8), S['mofado'] + .1, .35)
# B2/B3: quase vai pro lixo; lupa
sfx.add(slide(700, 250, .5, .7), S['fora'] - .2, .25); sfx.add(slide(300, 1300, .25, .7), S['ele1'] + .05, .25)
sfx.add(whoosh(.35, .9, 600, 5000), S['perto'] - .2, .3); sfx.add(ping(.8, 2000), S['perto'] + .05, .3)
# C1/C2: bactérias morrendo e voando
for k in range(8): sfx.add(pop(.9), S['morrido'] - .35 + k * .07, .3, pan=(k % 2 * 2 - 1) * .5)
sfx.add(whoosh(.5, .9, 800, 6000), S['matava'] - .05, .35)
for k in range(5): sfx.add(pop(.8), S['matava'] + .1 + k * .06, .25, pan=(k % 2 * 2 - 1) * .6)
# C3: penicilina
sfx.add(harp(['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7']), S['pen0'] - .15, .35, pan=.2); sfx.add(choir(['C4', 'E4', 'G4', 'C5'], 1.3, 1.), S['pen0'] - .05, .3)
# D1/D2: não dá pra fabricar; anos passando
sfx.add(drip(.9), shot('D1') + .3, .3); sfx.add(trombone([('A3', .25), ('G#3', .25), ('G3', .25), ('F#3', .6)], .9), S['fabricar'] + .1, .35)
for k in range(int((shot('E1') - shot('D2')) / .2)): sfx.add(whoosh(.18, .6, 1500, 7000), shot('D2') + .1 + k * .2, .16, pan=(-1) ** k * .5)
sfx.add(boing(.8), S['dez'], .3)
# E1/E2: tão pouco remédio; xixi
sfx.add(drip(1.), S['pouco'] + .05, .4); sfx.add(slide(400, 1100, .3, .6), S['xixi0'] - .05, .3); sfx.add(squelch(.6), S['xixi0'] + .2, .25)
# F1: É sério (trilha some) / F2: bicicleta
sfx.add(scratch(.9), S['é'] - .1, .35)
for k in range(int((shot('G1') - shot('F2')) / .18)): sfx.add(tick(.6), shot('F2') + k * .18, .2, pan=.2)
sfx.add(bikebell(1.), S['bicicleta'] - .05, .35, pan=.3)
# G1/G2: melão podre
sfx.add(whoosh(.4, .7, 500, 4000), shot('G1'), .25)
sfx.add(choir(['F4', 'A4', 'C5', 'F5'], 1.5, 1.), S['melão'] - .05, .3); sfx.add(harp(['F5', 'A5', 'C6', 'F6', 'A6']), S['melão'], .25); sfx.add(squelch(.7), S['podre'], .3)
# W1: milhares
sfx.add(fanfare(.9), S['milhares'] - .1, .35)
# N1: Nobel
sfx.add(fanfare(1.), S['nobel'] - .1, .4); sfx.add(applause(2.0, 1.), S['nobel'], .3)
# K1/Z1: louça e piscadela
sfx.add(plate(1.), S['louca2'] + .05, .4); sfx.add(squelch(.7), S['louca2'] + .3, .3)
sfx.add(plate(.7, 2000), S['pia'] + .05, .3); sfx.add(sparkle(.9), S['coisa'] - .1, .35)

sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
