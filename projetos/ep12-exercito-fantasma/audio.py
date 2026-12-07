"""EP12 — exército fantasma: swing leve de big band (baixo andando, escovinha, metais em riff) + efeitos pontuais.
Só escreve STEMS; a mix fica com tools/mix.py (música −12 dB, efeitos −9 dB, picos ≤ 0,5 × voz).
Sem trecho de luto (o roteiro não fala de mortes): a trilha segue o vídeo todo, mais baixa no E2 ("salvaram vidas").
Efeitos: bomba de ar, tanque inflando (borracha esticando), susto do alemão, carimbo SECRETO, pincel, binóculo,
caminhão de alto-falantes (VRUUUM), rádio em código, tanques de verdade, pinos no mapa, panela de pressão, medalha e a cutucada final."""
import sys, os, json
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
F = json.load(open(os.path.join(HERE, 'work', 'shots.json')))['F']; SH = {s[0]: s[1] for s in json.load(open(os.path.join(HERE, 'work', 'shots.json')))['SHOTS']}
S = {k: v / 30 for k, v in F.items()}; shot = lambda k: SH[k] / 30; fr = lambda k: k / 30

# ---------------- trilha: swing (baixo andando, escovinha no tempo 2 e 4, metais em riff, clarinete) a 132 bpm ----------------
BPM = 132; B = 60 / BPM; SW = B * 2 / 3; mus = Track(DUR)
def clar(f, dur, vel=1.): t = t_(dur); ff = f * (1 + .005 * np.sin(2 * np.pi * 5.5 * t)); ph = 2 * np.pi * np.cumsum(ff) / SR; return (np.sin(ph) + .35 * np.sin(3 * ph) + .12 * np.sin(5 * ph)) * np.minimum(1, t / .03) * np.minimum(1, (dur - t) / .05) * vel * .6
CH = [('C', ['E3', 'G3', 'A3']), ('A', ['E3', 'G3', 'C#4']), ('D', ['F3', 'A3', 'C4']), ('G', ['F3', 'B3', 'D4'])] * 2
WALK = {'C': ['C2', 'E2', 'G2', 'A2'], 'A': ['A1', 'C#2', 'E2', 'G2'], 'D': ['D2', 'F2', 'A2', 'C3'], 'G': ['G1', 'B1', 'D2', 'F2']}
beat, t = 0, 0.0
while t < DUR + 1:
    bar = beat // 4; root, chord = CH[bar % len(CH)]; k = beat % 4
    mus.add(bass(hz(WALK[root][k]), B * .85, .9), t, .30, pan=-.1)
    mus.add(hat(.4), t, .05, pan=.3); mus.add(hat(.25), t + SW, .04, pan=.3)
    if k in (1, 3): mus.add(snare(.25), t, .05, pan=.1)
    if k == 0 or (k == 2 and bar % 2): [mus.add(brass(hz(nn), B * .35, .55), t + (SW if k == 2 else 0), .035, pan=.25) for nn in chord]
    beat += 1; t = beat * B
MEL = [('E5', 1), ('G5', .67), ('E5', .33), ('D5', 1), ('C5', 1), ('A4', .67), ('C5', .33), ('E5', 2), ('rest', 1),
       ('F5', 1), ('A5', .67), ('F5', .33), ('E5', 1), ('D5', 1), ('B4', .67), ('D5', .33), ('G5', 2), ('rest', 1)]
t, i = 0.0, 0
while t < DUR + 1:
    n_, d = MEL[i % len(MEL)]
    if n_ != 'rest': mus.add(clar(hz(n_), d * B * .9, 1.), t, .07, pan=-.2)
    t += d * B; i += 1
music = reverb(mus.stereo(), .12, 1.1)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
a0, a1 = int(shot('E2') * SR), int(shot('F1') * SR); env = np.ones(n); env[a0:a1] = .55
env[a0 - int(.2 * SR):a0] = np.linspace(1, .55, int(.2 * SR)); env[a1:a1 + int(.2 * SR)] = np.linspace(.55, 1, int(.2 * SR)); music *= env[:, None]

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


def pumpS(vel=1.): t = t_(.16); return bandpass(RNG.uniform(-1, 1, len(t)), 1800, 7000) * np.sin(np.pi * t / .16) ** 2 * vel * .8
def pumping(t0, t1, per, vel=1., pan=-.2):
    k = 0
    while t0 + k * per < t1: sfx.add(pumpS(vel), t0 + k * per, .3, pan=pan); k += 1
def inflateS(dur, vel=1.): t = t_(dur); f = 90 * (3.2 ** (t / dur)); x = lowpass(saw(f, t, 10), 1500) * (1 + .4 * np.sin(2 * np.pi * 17 * t)); return x * np.minimum(1, t / .08) * np.minimum(1, (dur - t) / .1) * vel * .5
def squeak(vel=1.): t = t_(.18); f = 1300 + 700 * np.sin(np.pi * t / .18); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .18) * vel * .6
def beep(vel=1., d=.08): t = t_(d); return np.sin(2 * np.pi * 1200 * t) * np.minimum(1, t / .005) * np.minimum(1, (d - t) / .005) * vel * .6
def static(dur, vel=1.): t = t_(dur); return bandpass(RNG.uniform(-1, 1, len(t)), 1000, 5000) * (.6 + .4 * (RNG.uniform(0, 1, len(t)) > .97)) * np.sin(np.pi * t / dur) * vel * .4

# H1: bomba, tanque enchendo, brilho em "borracha"
pumping(0, shot('H2'), 9 / 30, 1.)
sfx.add(inflateS(S['borracha'] + .25, 1.), 0, .35); sfx.add(squeak(.9), S['borracha'] - .05, .3); sfx.add(sparkle(1.), S['borracha'], .35)
# H2: o alemão de binóculo — susto em "nazistas"
sfx.add(whoosh(.3, .6, 800, 5000), shot('H2'), .2); sfx.add(slide(500, 1500, .25, .8), S['nazistas'] - .1, .35); sfx.add(boing(.6), S['nazistas'], .25)
# A1: a coluna marchando (Europa, 1944)
for k in range(int((shot('A2') - shot('A1')) / .25)): sfx.add(step(.7), shot('A1') + k * .25, .25, pan=-.3 + .05 * k)
# A2: soldados surgem, carimbo SECRETO, 1.100
for i in range(10): sfx.add(pop(.8), fr((F['uma'] - 2 if i < 3 else F['mil'] - 6) + i * 3), .25, pan=-.5 + .1 * i)
sfx.add(stamp(1.2), S['secreta'] - .05, .45)
# A3: não atirava (balança a cabeça) — enchia
for k in range(3): sfx.add(whoosh(.14, .5, 1500, 5000), S['não'] + k * .15, .15, pan=(-1) ** k * .4)
pumping(fr(F['enchia'] - 4), shot('B1'), 9 / 30, .9); sfx.add(inflateS(shot('B1') - S['enchia'] + .1, .8), S['enchia'] - .1, .3)
# B1: artistas — pincel, régua
for k in range(4): sfx.add(scratch(.6), S['pintores'] + k * .2, .2, pan=.2)
sfx.add(pop(.8), fr(F['designers'] - 4), .25); sfx.add(sparkle(.7), S['designers'] + .1, .25)
# B2: a fila inflando
pumping(shot('B2'), shot('B3'), 10 / 30, .8, pan=-.4); pumping(shot('B2') + .13, shot('B3'), 10 / 30, .6, pan=.4)
sfx.add(inflateS(shot('B3') - shot('B2'), .9), shot('B2'), .3); sfx.add(squeak(.8), S['borracha2'], .25)
# B3: pelo binóculo — de verdade (brilho)
sfx.add(whoosh(.5, .6, 300, 2500), shot('B3'), .25); sfx.add(sparkle(1.), S['verdade'] - .05, .35); sfx.add(ping(.6, 2200), S['verdade'], .2)
# B4: dois erguem o tanque — 40 kg
sfx.add(slide(200, 500, .4, .6), S['pesava'] - .1, .25); sfx.add(boing(.7), S['quarenta'], .3); sfx.add(pop(.8), S['quarenta'] - .05, .25)
# C1: alto-falantes — VRUUUM
sfx.add(engine(shot('C2') - shot('C1') + .2, 1., 70), shot('C1'), .4, pan=-.2); sfx.add(rumble(1.4, .8), S['motores'] - .1, .35)
# C2: rádio — mensagens falsas
sfx.add(static(shot('D1') - shot('C2'), .7), shot('C2'), .15, pan=.3)
for k, d in enumerate([.08, .08, .2, .08, .2, .2, .08]): sfx.add(beep(.9, d), S['mandavam'] + k * .14, .2, pan=.3)
sfx.add(pop(.8), fr(F['mandavam'] - 2), .25); sfx.add(stamp(1.1), S['falsas'] - .05, .45)
# D1: o inimigo olhando o exército fantasma
sfx.add(whoosh(.3, .5, 800, 4000), shot('D1'), .15); sfx.add(choir(['C4', 'D#4', 'G4'], 1.0, .9), S['fantasma'] - .05, .25)
# D2: o exército de verdade chega pelo outro lado
sfx.add(rumble(shot('D3') - shot('D2') + .3, 1.), shot('D2'), .4); sfx.add(engine(shot('D3') - shot('D2'), .7, 55), shot('D2'), .3, pan=.3)
for k in range(int((shot('D3') - shot('D2')) / .2)): sfx.add(step(.6), shot('D2') + k * .2, .2, pan=.3 - .03 * k)
# D3: "por outro lado" — o alemão vira tarde demais
sfx.add(whoosh(.25, .7, 600, 3000), S['lado'] - .15, .25); sfx.add(slide(600, 1700, .22, .8), S['lado'] - .05, .35); sfx.add(pop(.7), S['lado'], .2)
# E1: mais de 20 vezes (pinos no mapa)
for k in range(20): sfx.add(tick(.9), S['fizeram'] + k * (S['vezes'] - S['fizeram']) / 21, .3, pan=-.3 + .03 * k)
sfx.add(ping(.8, 1980), S['vinte'] - .05, .3)
# E2: 15 a 30 mil vidas — acorde quente, sem gag
sfx.add(choir(['C4', 'E4', 'G4', 'C5'], 1.8, .8), S['salvaram'] - .1, .25)
# F1: eles só precisavam encher…
pumping(shot('F1'), shot('F2'), 12 / 30, .9); sfx.add(squeak(.7), S['encher'], .25)
# F2: …o saco do inimigo. E encheram — panela de pressão e POP
sfx.add(kettle(S['encheram'] - shot('F2'), 1.), shot('F2') + .1, .35); sfx.add(bang_(.6), S['encheram'] - .03, .4); sfx.add(boing(.8), S['encheram'] + .05, .3)
# G1: segredo por mais de 40 anos (pasta, calendário)
sfx.add(paper(1.), shot('G1') + .02, .3); sfx.add(stamp(.9), S['segredo'] - .05, .35)
for k in range(8): sfx.add(paper(.5), S['segredo'] + .1 + k * (S['anos'] - S['segredo']) / 8, .2)
# G2: 2022, Medalha de Ouro do Congresso
sfx.add(fanfare(.8), S['medalha'] - .15, .3); sfx.add(sparkle(1.), S['ouro'] - .05, .35); sfx.add(applause(shot('Z1') - S['medalha'], .8), S['medalha'], .2)
# Z1: de volta à bomba — comenta BORRACHA (cutucada)
pumping(shot('Z1'), fr(F['borracha3'] - 2), 10 / 30, .9)
sfx.add(boing(1.), S['borracha3'] - .03, .4); sfx.add(squeak(.9), S['borracha3'], .3); sfx.add(pop(.9), fr(F['borracha3'] - 3), .3); sfx.add(sparkle(1.), S['borracha3'] + .05, .3)

sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
