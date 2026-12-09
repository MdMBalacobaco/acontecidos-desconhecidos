"""EP13 — o país que cabe no mar: cantiga de marinheiro em 6/8 (sanfona, baixo, assobio) + efeitos pontuais.
Só escreve STEMS; a mix fica com tools/mix.py. Trecho "o fundador morreu" (D2) sem gag e com trilha mais baixa."""
import sys, os, json
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
F = json.load(open(os.path.join(HERE, 'work', 'shots.json')))['F']; SH = {s[0]: s[1] for s in json.load(open(os.path.join(HERE, 'work', 'shots.json')))['SHOTS']}
S = {k: v / 30 for k, v in F.items()}; shot = lambda k: SH[k] / 30; fr = lambda k: k / 30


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


def pumpS(vel=1.): t = t_(.16); return bandpass(RNG.uniform(-1, 1, len(t)), 1800, 7000) * np.sin(np.pi * t / .16) ** 2 * vel * .8
def pumping(t0, t1, per, vel=1., pan=-.2):
    k = 0
    while t0 + k * per < t1: sfx.add(pumpS(vel), t0 + k * per, .3, pan=pan); k += 1
def inflateS(dur, vel=1.): t = t_(dur); f = 90 * (3.2 ** (t / dur)); x = lowpass(saw(f, t, 10), 1500) * (1 + .4 * np.sin(2 * np.pi * 17 * t)); return x * np.minimum(1, t / .08) * np.minimum(1, (dur - t) / .1) * vel * .5
def squeak(vel=1.): t = t_(.18); f = 1300 + 700 * np.sin(np.pi * t / .18); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .18) * vel * .6
def beep(vel=1., d=.08): t = t_(d); return np.sin(2 * np.pi * 1200 * t) * np.minimum(1, t / .005) * np.minimum(1, (d - t) / .005) * vel * .6
def static(dur, vel=1.): t = t_(dur); return bandpass(RNG.uniform(-1, 1, len(t)), 1000, 5000) * (.6 + .4 * (RNG.uniform(0, 1, len(t)) > .97)) * np.sin(np.pi * t / dur) * vel * .4


# ---------------- trilha: cantiga de marinheiro (6/8, sanfona + baixo + bumbo leve) a 104 bpm de semínima pontuada ----------------
BPM = 104; B = 60 / BPM; E8 = B / 3; mus = Track(DUR)
def accord(f, dur, vel=1.):
    t = t_(dur); trem = 1 + .18 * np.sin(2 * np.pi * 6 * t)
    x = (saw(f, t, 10) + .6 * saw(f * 1.003, t, 10)) * trem
    return lowpass(x, 2200) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .04) * vel * .35
CH = [('D', ['F#3', 'A3', 'D4']), ('G', ['G3', 'B3', 'D4']), ('A', ['E3', 'A3', 'C#4']), ('D', ['F#3', 'A3', 'D4'])]
ROOT = {'D': 'D2', 'G': 'G1', 'A': 'A1'}; FIFTH = {'D': 'A2', 'G': 'D2', 'A': 'E2'}
bar, t = 0, 0.0
while t < DUR + 1:
    r, ch = CH[bar % 4]
    for half in range(2):
        tb = t + half * B
        mus.add(bass(hz(ROOT[r] if half == 0 else FIFTH[r]), B * .8, .9), tb, .30, pan=-.1)
        mus.add(snare(.15) if half else hat(.5), tb, .04 if half else .05, pan=.2)
        for k in (1, 2): [mus.add(accord(hz(nn), E8 * .8, .7), tb + k * E8, .045, pan=.25) for nn in ch]
    bar += 1; t = bar * 2 * B
MEL = [('A4', 2), ('D5', 1), ('D5', 2), ('E5', 1), ('F#5', 3), ('E5', 3), ('D5', 2), ('B4', 1), ('G4', 2), ('B4', 1), ('A4', 6),
       ('A4', 2), ('C#5', 1), ('E5', 2), ('C#5', 1), ('A4', 3), ('rest', 3), ('D5', 2), ('F#5', 1), ('E5', 2), ('C#5', 1), ('D5', 6)]
t, i = 0.0, 0
while t < DUR + 1:
    n_, d = MEL[i % len(MEL)]
    if n_ != 'rest': mus.add(whistle([(n_, d * E8 * .92)], 1.), t, .05, pan=-.2)
    t += d * E8; i += 1
music = reverb(mus.stereo(), .14, 1.2)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
# "o fundador morreu": trilha mais baixa e sem gag no trecho D2
a0, a1 = int(shot('D2') * SR), int(shot('D3') * SR); env = np.ones(n); env[a0:a1] = .55
env[a0 - int(.2 * SR):a0] = np.linspace(1, .55, int(.2 * SR)); env[a1:a1 + int(.2 * SR)] = np.linspace(.55, 1, int(.2 * SR)); music *= env[:, None]


def waves(dur, vel=1.): t = t_(dur); x = lowpass(RNG.uniform(-1, 1, len(t)), 900) * (.55 + .45 * np.sin(2 * np.pi * .35 * t) ** 2); return x * np.minimum(1, t / .3) * np.minimum(1, (dur - t) / .3) * vel
def gull(vel=1.): t = t_(.45); f = 1500 + 700 * np.sin(np.pi * t / .45) - 500 * t; return bandpass(saw(f, t, 6), 900, 4000) * np.sin(np.pi * t / .45) * vel * .5
def splash(vel=1.): t = t_(.8); return (bandpass(RNG.uniform(-1, 1, len(t)), 400, 6000) * np.exp(-t * 5) + np.sin(2 * np.pi * (140 - 80 * t) * t) * np.exp(-t * 12) * .7) * vel
def rope(dur, vel=1.): t = t_(dur); f = 700 + 500 * t / dur; return bandpass(saw(f, t, 6), 500, 3000) * (.5 + .5 * (np.sin(2 * np.pi * 9 * t) > 0)) * np.minimum(1, t / .05) * np.minimum(1, (dur - t) / .05) * vel * .3
def slidewhistle(f0, f1, dur, vel=1.): return slide(f0, f1, dur, vel) * .7

# H1: coroa cai na cabeça, bandeira e gaivotas; recuo da câmera em "cabe"
sfx.add(waves(DUR, .5), 0, .08, pan=.1)
sfx.add(slide(1800, 900, .3, .5), 0, .2); sfx.add(plate(.8, 2400), fr(F['príncipe'] + 3), .3); sfx.add(sparkle(1.), fr(F['príncipe'] + 3), .35)
sfx.add(whoosh(.6, .9, 300, 3000), S['cabe'] - .15, .3); sfx.add(gull(1.), S['mar'] - .2, .2, pan=.4)
# H2: "dá pra virar um" — piscadinha
sfx.add(ping(.7, 2600), S['um_v'] - .03, .25)
# A1: barco chegando na plataforma (Mar do Norte, 1967)
sfx.add(engine(shot('A1b') - shot('A1'), .7, 80), shot('A1'), .3, pan=-.2); sfx.add(gull(.8), S['major'], .2, pan=-.4)
# A1b: sobe a escada
for k in range(int((shot('A2') - shot('A1b')) / .3)): sfx.add(clang(.25, 900), shot('A1b') + .2 + k * .3, .12, pan=.3)
# A2: os piratas da rádio correm e TCHIBUM
for k in range(int((S['lá'] - S['piratas']) / .14)): sfx.add(step(.7), S['piratas'] + k * .14, .25, pan=.1 + .03 * k)
sfx.add(whoosh(.4, .7, 600, 4000), S['lá'] - .25, .2); sfx.add(splash(1.), fr(F['lá'] - 1), .4, pan=.3)
# A3/A4: a rádio que nunca transmitiu — chiado, plaquinha apagada, grilo
sfx.add(static(shot('B1') - shot('A3'), .6), shot('A3'), .15, pan=-.2)
for k in range(3): sfx.add(click(.8), S['nunca'] + k * .15, .3)
sfx.add(cricket(shot('B1') - S['nada'], 1.), S['nada'], .2, pan=.3)
# B1: a bandeira sobe — corda e fanfarra em "independência"
sfx.add(rope(S['independência'] - shot('B1') + .3, 1.), shot('B1') + .1, .3); sfx.add(fanfare(.9), S['independência'] - .1, .3)
# B1b: carimbo PRINCIPADO
sfx.add(stamp(1.2), S['principado'] - .05, .45)
# B2: brilho na bandeira
sfx.add(sparkle(1.), S['bandeira'] - .03, .35); sfx.add(flap(.8), S['bandeira'] + .2, .25)
# C1: a coroa cai no espectador
sfx.add(slide(1800, 900, .3, .5), fr(F['príncipe2'] - 9), .2); sfx.add(plate(.8, 2400), fr(F['príncipe2'] + 1), .3); sfx.add(sparkle(1.), fr(F['príncipe2'] + 1), .35)
# C2: o príncipe chega com a caixinha da TAXA; moeda jogada
for k in range(int((S['pagar'] - shot('C2')) / .25)): sfx.add(step(.6), shot('C2') + k * .25, .2, pan=.3 - .05 * k)
sfx.add(whoosh(.3, .5, 1500, 6000), fr(F['taxinha'] - 8), .15); sfx.add(kaching(1.), fr(F['taxinha'] + 1), .35)
# C3: nobreza de bolso — mini coroa pula do bolso; "literalmente" com apito
sfx.add(pop(1.), fr(F['bolso'] - 3), .35); sfx.add(sparkle(.6), S['bolso'], .2); sfx.add(slidewhistle(700, 1600, .35, 1.), S['literalmente'] - .05, .3)
# D1/D1b: quem é o príncipe hoje? discussão, "?"
sfx.add(whoosh(.3, .5, 800, 4000), shot('D1'), .15); sfx.add(slide(500, 900, .25, .6), S['hoje'] - .05, .25)
sfx.add(whoosh(.25, .5, 800, 4000), shot('D1b'), .15); sfx.add(boing(.6), S['pergunta'] - .05, .25)
# D2: o fundador morreu — sino suave, sem gag
sfx.add(bell(.5, 523), S['fundador'] - .05, .2)
# D3: as fontes não concordam (livros), a coroa pula em "herdou"
sfx.add(paper(1.), S['fontes'] - .05, .3); sfx.add(paper(.9), S['fontes'] + .1, .3, pan=.3)
for k in range(4): sfx.add(whoosh(.12, .4, 1500, 5000), S['concordam'] + k * .16, .12, pan=(-1) ** k * .5)
for k in range(3): sfx.add(plate(.4, 2200), S['herdou'] + k * .23, .15)
# E1: do alto, o menor país do mundo
sfx.add(whoosh(.8, .9, 300, 2500), shot('E1') - .1, .3); sfx.add(sparkle(1.), S['menor'] - .05, .3); sfx.add(gull(.8), S['menor'] + .6, .2, pan=-.3)
# E2: a plaquinha pisca e morre; piscadinha em "ar"
sfx.add(static(S['ar'] - shot('E2'), .7), shot('E2'), .15)
for k in range(4): sfx.add(click(.7), S['nunca2'] + k * .2, .25)
sfx.add(blergh(.6), S['ar'] - .15, .2); sfx.add(ping(.7, 2600), S['ar'], .25)
# Z1: volta ao começo (bandeira, coroa) — títulos em balão
sfx.add(whoosh(.4, .6, 400, 3000), shot('Z1'), .2)
for k in ('se', 'nobre', 'mentira', 'qual', 'título'): sfx.add(pop(1.), fr(F[k] - 2), .3)
sfx.add(sparkle(.8), S['título'], .3)

sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
