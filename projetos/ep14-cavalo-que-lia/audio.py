"""EP14 — o cavalo que fazia conta: polca de coreto (tuba, caixa, clarinete) + efeitos pontuais (cascos, aplausos, carimbo, grilo, DING).
Só escreve STEMS; a mix fica com tools/mix.py. No trecho em que o cavalo trava (B3–B4), a trilha cai pela metade."""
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


# ---------------- trilha: polca de coreto (2/4, tuba, caixa, clarinete) a 112 bpm ----------------
BPM = 112; B = 60 / BPM; mus = Track(DUR)
def clar(f, dur, vel=1.): t = t_(dur); ff = f * (1 + .005 * np.sin(2 * np.pi * 5.5 * t)); ph = 2 * np.pi * np.cumsum(ff) / SR; return (np.sin(ph) + .35 * np.sin(3 * ph) + .12 * np.sin(5 * ph)) * np.minimum(1, t / .03) * np.minimum(1, (dur - t) / .05) * vel * .6
CH = [('F', ['A3', 'C4', 'F4']), ('C', ['G3', 'C4', 'E4']), ('C', ['G3', 'A#3', 'E4']), ('F', ['A3', 'C4', 'F4'])]
ROOT = {'F': ('F1', 'C2'), 'C': ('C2', 'G1')}
beat, t = 0, 0.0
while t < DUR + 1:
    bar = beat // 2; r, ch = CH[bar % 4]; k = beat % 2
    mus.add(brass(hz(ROOT[r][k]), B * .45, .9), t, .16, pan=-.1)
    [mus.add(brass(hz(nn), B * .22, .5), t + B / 2, .03, pan=.25) for nn in ch]
    mus.add(hat(.4), t + B / 2, .04, pan=.3)
    if k == 1: mus.add(snare(.2), t, .04, pan=.1)
    beat += 1; t = beat * B
MEL = [('C5', .5), ('A4', .5), ('C5', .5), ('F5', .5), ('E5', .5), ('D5', .5), ('C5', 1), ('A#4', .5), ('G4', .5), ('A#4', .5), ('E5', .5), ('D5', .5), ('C5', .5), ('A#4', 1),
       ('A4', .5), ('C5', .5), ('F5', .5), ('A5', .5), ('G5', .5), ('E5', .5), ('C5', 1), ('D5', .5), ('E5', .5), ('F5', 1), ('rest', 1)]
t, i = 0.0, 0
while t < DUR + 1:
    n_, d = MEL[i % len(MEL)]
    if n_ != 'rest': mus.add(clar(hz(n_), d * B * .9, 1.), t, .065, pan=-.2)
    t += d * B; i += 1
music = reverb(mus.stereo(), .12, 1.1)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
# B3/B4 (o cavalo trava): a trilha cai pela metade
a0, a1 = int(shot('B3') * SR), int(shot('C1') * SR); env = np.ones(n); env[a0:a1] = .5
env[a0 - int(.15 * SR):a0] = np.linspace(1, .5, int(.15 * SR)); env[a1:a1 + int(.2 * SR)] = np.linspace(.5, 1, int(.2 * SR)); music *= env[:, None]

def clop(vel=1.): t = t_(.09); return (bandpass(RNG.uniform(-1, 1, len(t)), 800, 3500) * np.exp(-t * 70) + np.sin(2 * np.pi * 420 * t) * np.exp(-t * 60) * .6) * vel
def neigh(vel=1.): t = t_(.8); f = 600 + 400 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 2) - 300 * t; return bandpass(saw(f, t, 8), 400, 3500) * np.sin(np.pi * t / .8) * vel * .5
def taps(a, per, cnt, vel=1.):
    for j in range(1, cnt + 1): sfx.add(clop(vel), fr(a + per * j), .5, pan=.15)
def ding(vel=1.): return bell(vel, 1760)[:int(.9 * SR)]
def quill(dur, vel=1.): t = t_(dur); return bandpass(RNG.uniform(-1, 1, len(t)), 3000, 9000) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 7 * t))) * np.minimum(1, t / .05) * np.minimum(1, (dur - t) / .05) * vel * .5
def schoolbell(dur=.8, vel=1.): t = t_(dur); return (np.sin(2 * np.pi * 2100 * t) * (np.sin(2 * np.pi * 28 * t) > 0)) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .1) * vel * .4

# H1: pata batendo (5 batidas), o "5" explode em luz em "cabeça"
taps(-4, 10, 5, 1.)
for j in range(1, 5): sfx.add(pop(.6), fr(-4 + 10 * j), .25)
sfx.add(whoosh(.3, .7, 800, 5000), S['cabeça'] - .25, .2); sfx.add(bang_(.35), S['cabeça'] - .1, .3); sfx.add(sparkle(1.), S['cabeça'] - .05, .4); sfx.add(fanfare(.6), S['cabeça'], .25)
# H2: "ou não fazia" — olhar malicioso
sfx.add(slide(500, 1300, .25, .7), S['não'] - .08, .3); sfx.add(ping(.6, 2600), S['fazia2'], .2)
# A1: pátio — burburinho
sfx.add(applause(shot('A1b') - shot('A1') + .4, .5), shot('A1'), .15); sfx.add(neigh(.8), shot('A1') + .05, .2, pan=-.2)
# A1b: batidas e aplausos em "divisões"
taps(F['batia'] - 4, 9, 5, 1.); sfx.add(sparkle(.9), S['divisões'] - .05, .35); sfx.add(applause(shot('A2') - S['divisões'] + .3, 1.), S['divisões'], .3)
# A2: a comissão anota
for k in range(4): sfx.add(quill(.25, .8), S['comissão'] + .3 + k * .45, .25, pan=.3)
sfx.add(ping(.5, 1980), S['ano'], .2)
# A3: carimbo SEM TRUQUE
sfx.add(stamp(1.2), S['sem'] - .05, .45); sfx.add(applause(.9, .6), S['nenhum'], .2)
# B1: entra o psicólogo (passos) — susto do cavalo em "Pfungst"
for k in range(int((S['oskar'] - shot('B1')) / .28)): sfx.add(step(.7), shot('B1') + k * .28, .25, pan=.3 - .05 * k)
sfx.add(slide(800, 1800, .22, .8), S['pfungst'] - .05, .3); sfx.add(drip(.6), S['pfungst'] + .2, .2)
# B2: "teste simples" — ideia
sfx.add(ping(.9, 2400), S['simples'] - .03, .3); sfx.add(sparkle(.8), S['simples'], .3)
# B2b: cartão em branco, "?"
sfx.add(paper(1.), S['quem'] - .05, .3); sfx.add(boing(.6), S['soubesse'] - .05, .25)
# B3: duas batidas inseguras e TRAVA (grilo)
taps(F['resultado'] - 2, 16, 2, .7); sfx.add(trombone([('A#3', .18), ('A3', .18), ('G#3', .5)], .8), S['travava'] - .05, .25); sfx.add(cricket(shot('B4') - S['travava'], 1.), S['travava'] + .1, .2, pan=.3)
# B4: pata no alto, "?"
sfx.add(boing(.6), shot('B4') + .05, .25); sfx.add(slide(900, 500, .3, .5), S['bater'] - .05, .2)
# C1: batidas até a pessoa se inclinar — DING
taps(F['ele'] - 2, 9, 4, 1.); sfx.add(ding(.9), S['inclinar'], .35)
# C2: seta "olha o corpo"
sfx.add(whoosh(.3, .7, 800, 5000), S['corpo'] - .15, .25); sfx.add(pop(.9), S['corpo'] - .05, .3); sfx.add(slide(400, 1000, .3, .6), S['entregava'], .25)
# D1: capelo; X vermelho em "matemática"
sfx.add(sparkle(.7), S['gênio'] - .05, .25); sfx.add(stamp(1.), S['matemática'] - .05, .4); sfx.add(trombone([('D4', .12), ('C#4', .3)], .7), S['matemática'] + .15, .2)
# D2: óculos escuros; tira os óculos em "cara"
sfx.add(coolchord(.8), shot('D2') + .05, .25); sfx.add(whoosh(.2, .7, 1500, 6000), S['cara'] - .12, .25); sfx.add(slide(500, 1300, .25, .7), S['cara'], .3)
# E1: pena escrevendo; livro sai em "publicou"
sfx.add(quill(S['publicou'] - shot('E1'), 1.), shot('E1') + .05, .35); sfx.add(thud(.9), S['publicou'] - .03, .35); sfx.add(sparkle(.8), S['publicou'] + .05, .3)
# E2/E3: fama — aplausos e brilho em "Clever Hans"
sfx.add(applause(shot('F1') - shot('E2'), .8), shot('E2'), .2); sfx.add(fanfare(.8), S['clever'] - .15, .3); sfx.add(sparkle(1.), S['hans2'], .3); sfx.add(neigh(.7), S['hans2'] + .3, .15)
# F1: os números caem em "contar"
for k in range(3): sfx.add(slide(1400 - 200 * k, 300, .45, .6), S['contar'] - .05 + k * .1, .2, pan=-.3 + .3 * k)
sfx.add(thud(.6), S['contar'] + .55, .25)
# F2: "sabia ler você" — zoom
sfx.add(whoosh(.25, .7, 500, 4000), shot('F2'), .2); sfx.add(ping(.8, 2600), S['você'] - .03, .3)
# F3: cenouras voando, mastigação
for k in range(6): sfx.add(whoosh(.18, .4, 1500, 5000), fr(F['gente2'] + k * 5), .12, pan=-.4 + .15 * k)
sfx.add(coin(.8), S['rende'] - .03, .3)
for k in range(int((shot('Z1') - S['rende']) / .2)): sfx.add(chew(.8), S['rende'] + .05 + k * .2, .2)
# Z1: sala de aula — lápis, batidas do Hans (laço), olhar malicioso em "cara"
sfx.add(schoolbell(.6, .8), shot('Z1'), .15)
k0 = F['manda'] + 4
for j in range(1, int((len(music) / SR * 30 - k0) / 10) + 1): sfx.add(clop(.8), fr(k0 + 10 * j), .4, pan=.1)
sfx.add(slide(500, 1300, .25, .7), S['cara2'] - .05, .3); sfx.add(ping(.7, 2600), S['professor'], .25)

sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
