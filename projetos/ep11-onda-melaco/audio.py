"""EP11 — onda de melaço: ragtime de piano (Boston, 1919) + efeitos pontuais.
Só escreve STEMS; a mix fica com tools/mix.py. A trilha some no G1 ("vinte e uma pessoas morreram": sem piada) e volta no H4.
Efeitos: rugido da onda, rebobinar, rangido do tanque, glub-glub, pingos, pincel, termômetro, rebites estourando, casa caindo,
trilho entortando, gosma, martelo do juiz, calendário, cheirada, afundar e a lambida final."""
import sys, os, json
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
F = json.load(open(os.path.join(HERE, 'work', 'shots.json')))['F']; SH = {s[0]: s[1] for s in json.load(open(os.path.join(HERE, 'work', 'shots.json')))['SHOTS']}
S = {k: v / 30 for k, v in F.items()}; shot = lambda k: SH[k] / 30; fr = lambda k: k / 30

# ---------------- trilha: ragtime (baixo/acorde alternados na mão esquerda, melodia sincopada) ----------------
BPM = 104; B = 60 / BPM; mus = Track(DUR)
CH = [('C2', ['E3', 'G3', 'C4']), ('C2', ['E3', 'G3', 'C4']), ('G1', ['F3', 'G3', 'B3']), ('C2', ['E3', 'G3', 'C4']),
      ('F1', ['F3', 'A3', 'C4']), ('C2', ['E3', 'G3', 'C4']), ('D2', ['F#3', 'A3', 'C4']), ('G1', ['F3', 'G3', 'B3'])]
MEL = [('E5', .5), ('G5', .25), ('A5', .25), ('G5', .5), ('E5', .5), ('C5', .75), ('D5', .25), ('E5', 1), ('D5', .5), ('E5', .25), ('D5', .25), ('B4', .5), ('G4', .5), ('A4', .75), ('B4', .25), ('C5', 1),
       ('A5', .5), ('G5', .25), ('E5', .25), ('C5', .5), ('A4', .5), ('F5', .75), ('E5', .25), ('D5', 1), ('C5', .5), ('E5', .5), ('D5', .5), ('B4', .5), ('C5', 2)]
beat, t = 0, 0.0
while t < DUR + 1:
    bar = beat // 4; root, chord = CH[bar % len(CH)]
    if beat % 2 == 0: mus.add(piano(hz(root) * (1 if beat % 4 == 0 else 1.5), B * .8, .9), t, .22, pan=-.2)
    else:
        for nn in chord: mus.add(piano(hz(nn), B * .45, .6), t, .07, pan=.1)
    beat += 1; t = beat * B
t, i = 0.0, 0
while t < DUR + 1:
    n_, d = MEL[i % len(MEL)]; mus.add(piano(hz(n_), d * B * 1.2, .9), t, .11, pan=.15); t += d * B; i += 1
music = reverb(mus.stereo(), .1, 1.0)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
a0, a1 = int((shot('G1') - .05) * SR), int((shot('H4') - .1) * SR); env = np.ones(n)
env[a0 - int(.25 * SR):a0] = np.linspace(1, 0, int(.25 * SR)); env[a0:a1] = 0; env[a1:a1 + int(.3 * SR)] = np.linspace(0, 1, int(.3 * SR)); music *= env[:, None]
# no H2 ("bom…") a trilha rebobina: corte seco de 0,35 s
r0 = int(shot('H2') * SR); music[r0:r0 + int(.35 * SR)] *= .15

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


def roar(dur, vel=1.): t = t_(dur); x = lowpass(RNG.uniform(-1, 1, len(t)), 500) * 1.2 + bandpass(RNG.uniform(-1, 1, len(t)), 500, 2500) * .35 * (1 + .4 * np.sin(2 * np.pi * 3 * t)); return x * np.minimum(1, t / .08) * np.minimum(1, (dur - t) / .3) * vel
def creak(dur=.7, vel=1., f0=90): t = t_(dur); f = f0 * (1 + .3 * np.sin(2 * np.pi * 1.5 * t)); x = saw(f, t, 20) * (np.sin(2 * np.pi * 23 * t) > -.2); return bandpass(x, 150, 1600) * np.sin(np.pi * t / dur) * vel * .6
def glug(vel=1.): return bloop(vel, 180)
def rewind(dur=.35, vel=1.): t = t_(dur); f = 2500 * (1 - .8 * t / dur); return (bandpass(RNG.uniform(-1, 1, len(t)), 1500, 7000) * .5 + np.sin(2 * np.pi * np.cumsum(f) / SR) * .5) * vel
def paper(vel=1.): t = t_(.25); return bandpass(RNG.uniform(-1, 1, len(t)), 2000, 8000) * (RNG.uniform(0, 1, len(t)) > .6) * np.sin(np.pi * t / .25) * vel
def lick(vel=1.): t = t_(.18); return bandpass(RNG.uniform(-1, 1, len(t)), 800, 4000) * np.sin(np.pi * t / .18) ** 2 * vel + np.sin(2 * np.pi * (600 + 900 * t) * t) * np.exp(-t * 20) * vel * .4

# H1: a onda vem descendo a sua rua
sfx.add(roar(shot('H2') + .1, 1.), 0, .5); sfx.add(whoosh(.9, .8, 300, 3000), S['onda'] - .1, .3)
for k in range(10): sfx.add(step(.8), .05 + k * .2, .25, pan=-.2)
sfx.add(splat(1.), S['sua'] - .05, .45, pan=.4); sfx.add(squelch(.7), S['rua'], .3, pan=.4)
# H2: "bom…" — rebobina
sfx.add(rewind(.4, 1.), shot('H2') + .02, .45); sfx.add(scratch(.8), shot('H2'), .35)
# H3/A1/A2: Boston 1919, o tanque, 8 milhões de litros
sfx.add(bell(.5, 523), shot('H3') + .1, .15); sfx.add(creak(1.2, .9, 70), S['gigante'] - .1, .35)
for k in range(int((S['litros'] - S['guardava']) / .22)): sfx.add(glug(.8), S['guardava'] + k * .22, .3)
sfx.add(stamp(.8), S['milhões'] - .05, .3)
# B1/B2/B3: vazava, não consertou, pintou
for k in range(5): sfx.add(drip(.9), shot('B1') + .1 + k * .25, .35, pan=-.3 + .15 * k)
sfx.add(boing(.5), S['consertou'] - .05, .25)
for k in range(6): sfx.add(shh(.8, .25), S['pintou'] + k * .27, .25, pan=(-1) ** k * .3)
sfx.add(whistle([('G5', .15), ('E5', .15), ('G5', .3)], .7), S['ninguém'] - .1, .15)
# C1/C2: esquentou, estourou
sfx.add(slide(300, 1600, .9, .6), S['esquentou'] - .1, .25); sfx.add(creak(.9, 1., 80), S['repente'], .4)
for k in range(6): sfx.add(pop(1.), fr(F['e_est'] + k * 2), .35, pan=-.5 + .2 * k)
sfx.add(bang_(1.2), S['estourou'] - .05, .55); sfx.add(roar(1.2, 1.), S['estourou'], .45)
# D1/D2: a onda varre as ruas (+50 km/h, segundo relatos)
sfx.add(roar(shot('E1') - shot('D1'), 1.), shot('D1'), .45); sfx.add(whoosh(.6, .8, 400, 4000), S['varreu'] - .1, .3)
sfx.add(slide(400, 1400, .5, .6), S['cinquenta'] - .1, .25); sfx.add(ping(.7, 1760), S['hora'], .25); sfx.add(paper(1.), S['segundo'] - .1, .3)
# E1/E2: derrubou casas, entortou o trilho
sfx.add(crunch(1.2), S['casas'] - .05, .5); sfx.add(thud(1.2), S['casas'] + .1, .45); sfx.add(splat(.8), S['casas'] + .2, .3)
sfx.add(clang(1.1, 260), S['entortou'] - .02, .45); sfx.add(creak(.9, 1., 120), S['entortou'] + .1, .35); sfx.add(slide(800, 250, .6, .6), S['trilho'] - .1, .2)
# F1/F2: quanto mais se mexia, mais grudava (sem piada)
for k in range(5): sfx.add(squelch(.7), S['quanto'] + k * .3, .25, pan=(-1) ** k * .2)
sfx.add(squelch(.9), S['grudava'] - .05, .3)
# G1: silêncio respeitoso (só vento baixo)
sfx.add(whoosh(shot('H4') - shot('G1'), .3, 150, 700), shot('G1'), .2)
# H4/H5: culpou anarquistas; a justiça não comprou: mal feito
sfx.add(pop(.8), S['anarquistas'] - .2, .3); sfx.add(stamp(.7), S['anarquistas'], .25)
sfx.add(thud(1.3), fr(F['mal'] - 2), .55); sfx.add(stamp(1.1), fr(F['mal'] - 2), .35)
# J1: cheiro por décadas (calendário)
for k in range(4): sfx.add(paper(.9), S['doce'] + k * (S['décadas'] - S['doce'] + .2) / 4, .3)
sfx.add(shh(.7, .35), S['cheiro'], .25); sfx.add(shh(.7, .35), S['cheiro'] + .45, .25)
# K1/K2: a cidade melada; a empresa melou
for k in range(3): sfx.add(squelch(.8), shot('K1') + .1 + k * .45, .3)
sfx.add(slide(600, 150, .9, .6), S['melou'] - .2, .25); sfx.add(splat(1.), S['melou'] - .05, .45); sfx.add(bloop(.7, 220), S['vez'], .3)
# Z1: lambida e comenta MELAÇO
sfx.add(lick(1.), fr(F['comenta'] + 4), .4); sfx.add(pop(1.), S['melaço3'] - .1, .4); sfx.add(sparkle(1.), S['melaço3'], .35)

sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
