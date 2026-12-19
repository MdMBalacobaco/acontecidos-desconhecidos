"""EP21 — o planador de Gimli: marimba tensa em Lá menor (~112 bpm) com baixo e escovinha; vira maior na virada do planador.
Só escreve STEMS; a mix fica com tools/mix.py."""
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


def hiss(dur, vel=1.): t = t_(dur); return bandpass(RNG.uniform(-1, 1, len(t)), 3000, 9000) * np.minimum(1, t / .05) * np.minimum(1, (dur - t) / .1) * vel * .6
def ouch(vel=1., f0=900): t = t_(.18); f = f0 * (1 + .6 * np.sin(np.pi * t / .18)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .18) * vel * .5
def wind(dur, vel=1.): t = t_(dur); x = bandpass(RNG.uniform(-1, 1, len(t)), 300, 1500) * (.6 + .4 * np.sin(2 * np.pi * .4 * t)); return x * np.minimum(1, t / .4) * np.minimum(1, (dur - t) / .4) * vel
def hmph(vel=1.): t = t_(.25); return lowpass(saw(140 - 40 * t / .25, t, 10), 700) * np.sin(np.pi * t / .25) * vel * .6


def buzz(dur, vel=1.): t = t_(dur); x = saw(180 + 25 * np.sin(2 * np.pi * 31 * t), t, 8) * (.6 + .4 * np.sin(2 * np.pi * 13 * t)); return bandpass(x, 300, 3000) * np.minimum(1, t / .1) * np.minimum(1, (dur - t) / .2) * vel * .25
def rise_(dur=.8, vel=1.): t = t_(dur); return np.sin(2 * np.pi * np.cumsum(200 + 900 * (t / dur) ** 2) / SR) * np.minimum(1, t / .05) * (1 - t / dur) * vel * .3
def sadtrb(vel=1.): return trombone([('G3', .3), ('F#3', .3), ('F3', .3), ('E3', .8)], vel)
def scrape(dur, vel=1.): t = t_(dur); x = bandpass(RNG.uniform(-1, 1, len(t)), 1500, 7000) * (.7 + .3 * np.sin(2 * np.pi * 47 * t)); return x * np.minimum(1, t / .03) * np.minimum(1, (dur - t) / .3) * vel * .7
def alarm(vel=1.): t = t_(.22); return np.sign(np.sin(2 * np.pi * 880 * t)) * .3 * np.minimum(1, t / .01) * np.minimum(1, (.22 - t) / .02) * vel

# ---------------- trilha: marimba em Lá menor, tensa e leve; vira Dó maior a partir de "planador" ----------------
n = int((DUR + .05) * SR); t = np.arange(n) / SR
B = 60 / 112; minor = [('A', 'C', 'E'), ('F', 'A', 'C'), ('D', 'F', 'A'), ('E', 'G#', 'B')]; major = [('C', 'E', 'G'), ('G', 'B', 'D'), ('A', 'C', 'E'), ('F', 'A', 'C')]
tv = S['planador']; mono = np.zeros(n)
for k in range(int(DUR / B) + 1):
    s0 = int(k * B * SR); prog = major if k * B >= tv else minor; ch = prog[(k // 4) % 4]
    if k % 2 == 0: b_ = bass(hz(ch[0] + '2'), B * .9, .8); mono[s0:s0 + len(b_)] += b_[:max(0, n - s0)] * .5
    nt = [ch[0] + '4', ch[2] + '4', ch[1] + '4', ch[2] + '4'][k % 4]; m = marimba(hz(nt), B * .8, .7); mono[s0:s0 + len(m)] += m[:max(0, n - s0)] * .5
    s_ = shaker(.25); mono[s0:s0 + len(s_)] += s_[:max(0, n - s0)] * .2
music = reverb(np.stack([mono, mono], 1), .2, 1.2)[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2

# H1: turbinas em cruzeiro; o motor engasga e apaga
sfx.add(engine(S['combustível'] + .2, .5, 120), 0, .2)
for k in range(3): sfx.add(bang_(.35), S['combustível'] - .05 + k * .22, .2, pan=.3)
sfx.add(slide(320, 70, 1.2, .5), S['combustível'] + .4, .15); sfx.add(stamp(.6), S['conta'], .25)
# H2: sinal de cabine + 61
sfx.add(chime(.5), S['sessenta'] - .05, .2); sfx.add(pop(.6), S['sessenta'], .2)
# P1: balança da padaria; a libra brilha; whip pan
sfx.add(squeak(.5), S['quilo'], .2); sfx.add(sparkle(.7), S['libra'], .22); sfx.add(whoosh(.35, .9), shot('P2') - .2, .3)
# P2: vidro do medidor racha
sfx.add(crunch(.9), S['quebrado'] - .02, .3); sfx.add(crunch(.6), S['quebrado'] + .08, .2)
# T: bomba de combustível enche e trava em 45 %
pumping(S['tanque'], S['metade'] + .2, .18, .6); sfx.add(clang(.5, 300), S['metade'] + .2, .22); sfx.add(beep(.6, .15), S['necessário'], .2)
# C: motores param; alarme; páginas do manual
sfx.add(slide(260, 50, 1.4, .6), S['pararam'] - .1, .25)
k = 0
while S['pararam'] + .2 + k * .45 < shot('G') + .9: sfx.add(alarm(.5), S['pararam'] + .2 + k * .45, .14); k += 1
for k in range(6): sfx.add(paper(.4), S['manual'] + k * .06, .14)
sfx.add(boing(.45), S['previa'], .18)
# G: a virada — o piloto planador
sfx.add(sparkle(.8), S['planador'] - .05, .25); sfx.add(rise_(.8, .6), S['planador'] - .4, .18)
# A1→L: vento do planeio e o relógio
sfx.add(wind(shot('L') - shot('A1') + .5, .5), shot('A1'), .25)
tk = shot('A1')
while tk < S['trem']: sfx.add(tick(.5), tk, .12); tk += .25
# A2: carros passando e a campainha dos garotos
for k, tt in enumerate([shot('A2') + .05, S['carros'] - .1, S['carros'] + .35]): sfx.add(engine(.7, .5, 150 + 30 * k) * np.linspace(1, 0, int(.7 * SR)), tt, .22, pan=(.6 if k % 2 else -.6))
sfx.add(bikebell(.6), S['garotos'], .2)
# L: toque, nariz no chão, faíscas e frenagem
sfx.add(thud(.9), S['trem'], .3); sfx.add(bang_(.6), S['travou'], .3); sfx.add(scrape(S['frear'] + .6 - S['travou'], .8), S['travou'] + .05, .3); sfx.add(rumble(1.2, .6), S['travou'], .25)
# N1: manchete
sfx.add(whoosh(.4, .7), shot('N1'), .25); sfx.add(stamp(.7), S['ninguém'] + .1, .25)
# N2: bandeira da corrida, aplauso e "sem motor"
sfx.add(flap(.6), S['corrida2'] - .1, .2); sfx.add(flap(.6), S['corrida2'] + .2, .2); sfx.add(applause(1.4, .45), S['entrou'], .2); sfx.add(boing(.6), S['motor'], .22)
# Z: CTA
sfx.add(chime(.5), S['qual'], .18)

sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
