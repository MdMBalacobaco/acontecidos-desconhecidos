"""EP09 — trilha de golpista: valsa-musette de acordeão (Paris, 1925) + efeitos pontuais.
Só escreve STEMS; a mix fica com tools/mix.py (música −12 dB, efeitos −9 dB, picos ≤ 0,5 × voz).
A trilha some na cena 8 ("E a polícia? Nada." — o comprador em casa) e volta na bigorna.
Efeitos: marteladas, moedas, ferrugem e parafuso, papel, lâmpada, carimbo, contagem, "psiu", sucata, anzol, mala, apito do trem,
telefone (tira do gancho / desliga), bigorna, apito de polícia, passos correndo, algemas, prensa, grade e brilho final."""
import sys, os, json, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
WD = json.load(open(os.path.join(HERE, 'work', 'words.json'))); DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
F = json.load(open(os.path.join(HERE, 'work', 'shots.json')))['F']; SH = {s[0]: s[1] for s in json.load(open(os.path.join(HERE, 'work', 'shots.json')))['SHOTS']}
S = {k: v / 30 for k, v in F.items()}; shot = lambda k: SH[k] / 30; fr = lambda k: k / 30
rnd = lambda a, b: ((np.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1)

# ---------------- trilha: valsa-musette (acordeão + baixo/acorde "um-pa-pa"), volume constante ----------------
BPM = 168; B = 60 / BPM; mus = Track(DUR)
def accordion(f, dur, vel=1.):
    t = t_(dur); trem = 1 + .25 * np.sin(2 * np.pi * 5.5 * t)
    x = sum(2 * ((np.cumsum(np.full(len(t), f * d)) / SR) % 1) - 1 for d in (1, 1.004, .997)) / 3
    return lowpass(bandpass(x, 250, 5000), 2800) * trem * np.minimum(1, t / .03) * np.minimum(1, (dur - t) / .05) * vel * .7
CH = [('A2', ['A3', 'C4', 'E4']), ('E2', ['G#3', 'B3', 'E4']), ('E2', ['G#3', 'B3', 'D4']), ('A2', ['A3', 'C4', 'E4']),
      ('D3', ['D4', 'F4', 'A4']), ('A2', ['A3', 'C4', 'E4']), ('E2', ['G#3', 'B3', 'D4']), ('A2', ['A3', 'C4', 'E4'])]
MEL = [('E5', 1), ('D#5', .5), ('E5', .5), ('C5', 1), ('B4', 1), ('A4', 1), ('G#4', 1), ('B4', 2), ('E4', 1), ('D5', 1), ('C5', .5), ('B4', .5), ('A4', 1),
       ('C5', 1), ('E5', 1), ('A5', 2), ('G#5', 1), ('F5', 1), ('E5', .5), ('D5', .5), ('C5', 1), ('B4', 1), ('E5', 1), ('A4', 3)]
beat, t = 0, 0.0
while t < DUR + 1:
    bar = beat // 3; root, chord = CH[bar % len(CH)]
    if beat % 3 == 0: mus.add(pluck(hz(root), B * .8, .4), t, .26, pan=-.15)
    else:
        for nn in chord: mus.add(accordion(hz(nn), B * .45, .6), t, .045, pan=.25)
    beat += 1; t = beat * B
t, i = 0.0, 0
while t < DUR + 1:
    n_, d = MEL[i % len(MEL)]; mus.add(accordion(hz(n_), d * B * .9, 1.), t, .085, pan=-.1); t += d * B; i += 1
music = reverb(mus.stereo(), .14, 1.2)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
a0, a1 = int((S['e_pol'] - .1) * SR), int((S['ferrou'] - .12) * SR); env = np.ones(n)
env[a0 - int(.1 * SR):a0] = np.linspace(1, 0, int(.1 * SR)); env[a0:a1] = 0; env[a1:a1 + int(.2 * SR)] = np.linspace(0, 1, int(.2 * SR)); music *= env[:, None]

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

# H1: marteladas, a mala com dinheiro, "de novo"
for h in (2, 10, 18): sfx.add(thud(.9), fr(h), .4, pan=-.3); sfx.add(click(.6), fr(h), .25, pan=-.3)
sfx.add(whistle([('G5', .18), ('E5', .18), ('C6', .3)], .8), .05, .12, pan=-.2)
sfx.add(kaching(1.), S['vendeu'] + .45, .35, pan=.2)
sfx.add(stamp(1.), S['novo'] - .18, .45, pan=-.2); sfx.add(sparkle(.9), S['novo'], .3)
# A1/A2: ferrugem, parafuso, conta
sfx.add(scratch(.8), S['enferrujando'] - .1, .3); sfx.add(slide(1600, 700, .5, .5), S['enferrujando'] + .2, .15)
sfx.add(plate(.9, 2100), S['enferrujando'] + .73, .35); sfx.add(plate(.5, 2300), S['enferrujando'] + .95, .25)
sfx.add(whoosh(.6, .8, 1500, 7000), shot('A2') + .05, .25)
sfx.add(kaching(1.), S['fortuna'] - .05, .4); sfx.add(bang_(.6), S['fortuna'] - .05, .25)
# B0/B1/B2/B3: jornal, ideia, carimbo, suíte chique, cinco donos
sfx.add(whoosh(.3, .7, 2000, 8000), S['jornal'] - .28, .25); sfx.add(bell(.7, 1760), S['ideia'] - .05, .3)
sfx.add(whoosh(.25, .6, 800, 4000), S['governo'] - .35, .2); sfx.add(stamp(1.2), S['governo'] - .07, .5)
sfx.add(harp(['C5', 'E5', 'G5', 'C6', 'E6'], .05, .7), S['alugou'] - .05, .25); sfx.add(sparkle(1.), S['chique'] - .1, .3)
for i in range(5): sfx.add(pop(.9), fr(F['cinco'] - 10 + i * 4), .3, pan=-.4 + .2 * i); sfx.add(ping(.6, [1320, 1480, 1660, 1760, 1980][i]), fr(F['cinco'] - 6 + i * 4), .18, pan=-.4 + .2 * i)
# C1/C1b/C2: "psiu", a torre vira sucata, mordeu a isca
sfx.add(shh(1., .55), S['segredo'] - .1, .3)
sfx.add(bloop(.7, 500), shot('C1b') + .05, .25); sfx.add(crunch(1.), S['ferrovelho2'] - .07, .4); sfx.add(clang(.6, 380), S['ferrovelho2'], .25)
sfx.add(whoosh(.4, .6, 1200, 5000), S['mordeu'] - .2, .2); sfx.add(click(1.), S['isca'] - .03, .4); sfx.add(slide(400, 1200, .25, .6), S['isca'] + .13, .25)
# C3/C4: a mala e a propina
sfx.add(thud(.7), S['torre3'] + .05, .3, pan=.2); sfx.add(coin(.9), S['torre3'] + .15, .3, pan=.2)
sfx.add(whoosh(.25, .6, 2000, 8000), S['propina'] - .1, .2); sfx.add(sparkle(.8), S['funcionário'] - .1, .25)
# D0: trem partindo, notas voando
sfx.add(trainwhistle(.9, 1.), shot('D0') + .05, .3)
for k in range(int((shot('D1') - shot('D0') - .2) / .28)): sfx.add(chug(.8), shot('D0') + .2 + k * .28 * (1 - .02 * k), .25, pan=.2)
for k in range(5): sfx.add(whoosh(.2, .4, 2500, 8000), shot('D0') + .4 + k * .23, .1, pan=-.3)
# D1: a cena 8 — sem trilha; susto, telefone, a vergonha, desliga
sfx.add(ping(.8, 1600), fr(F['e_pol'] + 5), .3); sfx.add(slide(700, 1500, .2, .5), fr(F['e_pol'] + 5), .15)
sfx.add(click(1.), fr(F['polícia'] + 8), .45); sfx.add(plate(.4, 900), fr(F['polícia'] + 9), .2)
sfx.add(bloop(.6, 450), fr(F['ficou'] - 2), .2)
for k in range(3): sfx.add(boing(.3), S['ficou'] + .2 + k * .3, .08)
sfx.add(slide(800, 250, .7, .6), S['vergonha'] - .1, .2)
sfx.add(click(1.), fr(F['denunciou'] + 4), .5); sfx.add(thud(.6), fr(F['denunciou'] + 5), .35); sfx.add(plate(.6, 1100), fr(F['denunciou'] + 5), .25)
# D3: a bigorna
sfx.add(slide(1800, 400, .5, .7), S['ferrou'] - .65, .25); sfx.add(clang(1.2, 300), fr(F['ferrou'] - 4), .5); sfx.add(thud(1.), fr(F['ferrou'] - 4), .4)
sfx.add(sparkle(.7), S['ferrou'] + .1, .2)
# E1: volta assobiando e martela de novo
for k in range(5): sfx.add(step(.6), shot('E1') + .1 + k * .26, .25, pan=.3)
sfx.add(whistle([('E5', .2), ('G5', .2), ('A5', .2), ('G5', .2), ('E5', .4)], .8), shot('E1') + .15, .12, pan=.2)
for h in (0, 8, 16): sfx.add(thud(.9), fr(F['tentou'] + h), .4, pan=-.3)
sfx.add(stamp(1.), S['novo2'] - .1, .45, pan=-.2); sfx.add(sparkle(.9), S['novo2'], .3)
# E2/E3: apito da polícia e fuga
sfx.add(copwhistle(.9, 1.), S['chamou2'] - .05, .4, pan=-.2); sfx.add(slide(600, 2400, .2, .8), S['polícia2'] - .08, .3, pan=.3)
sfx.add(copwhistle(.7, .9), shot('E3') + .1, .3, pan=.3)
for k in range(int((shot('F1') - shot('E3')) / .12)): sfx.add(step(.8), shot('E3') + k * .12, .25, pan=-.6 + 1.2 * k * .12 / (shot('F1') - shot('E3')))
sfx.add(whoosh(.5, .8, 600, 5000), shot('E3') + .1, .2)
# F1/F2: algemas, prensa, "falso"
sfx.add(cock(1.2), S['preso'] - .05, .5)
for k in range(int((shot('F3') - shot('F1')) / .45)): sfx.add(chug(.6), shot('F1') + k * .45, .15); sfx.add(click(.5), shot('F1') + .2 + k * .45, .12)
sfx.add(stamp(1.1), S['falso2'] - .08, .45)
# F3/Z1: Alcatraz e a placa nas grades
sfx.add(clang(1.1, 220), shot('F3') + .05, .45); sfx.add(thud(.8), shot('F3') + .05, .35)
sfx.add(trombone([('A#3', .3), ('A3', .3), ('G#3', .3), ('G3', .8)], .8), S['alcatraz'] + .25, .25)
sfx.add(pop(.9), S['china'] - .08, .35); sfx.add(plate(.7, 1700), S['china'] - .04, .3); sfx.add(sparkle(1.), S['china'] + .02, .35)

sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
