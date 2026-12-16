"""EP16 — o gato prefeito: marchinha leve de ukulele (dedilhado, baixo, escovinha) + efeitos pontuais (miados, carimbos, patinhas, festa).
Só escreve STEMS; a mix fica com tools/mix.py. No re-gancho ("aqui vai o detalhe", C1b–C2) a trilha fica mais baixa."""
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


def creak(vel=1., dur=.9):
    t = t_(dur); f = 180 + 90 * np.sin(2 * np.pi * 1.3 * t) + 40 * np.sin(2 * np.pi * 7 * t)
    x = saw(f, t, 8) * (1 + .7 * (np.sin(2 * np.pi * 31 * t) > .6)); return bandpass(x, 300, 2400) * np.sin(np.pi * t / dur) ** 1.3 * vel * .45
def chain(vel=1., dur=.8):
    out = np.zeros(int(dur * SR))
    for k in range(9): c = clang(.25 + .2 * RNG.uniform(), 900 + 900 * RNG.uniform())[:int(.25 * SR)]; s0 = int((k * .08 + .02 * RNG.uniform()) * SR); out[s0:s0 + len(c)] += c[:len(out) - s0]
    return out * vel
def zap(vel=1., dur=.35): t = t_(dur); x = bandpass(RNG.uniform(-1, 1, len(t)), 1500, 8000) * (RNG.uniform(0, 1, len(t)) > .7) + .4 * np.sin(2 * np.pi * 120 * t) * (np.sin(2 * np.pi * 60 * t) > 0); return x * np.exp(-t * 6) * vel
def powerdown(vel=1., dur=1.2): t = t_(dur); f = 220 * (0.25 ** (t / dur)); x = saw(f, t, 10); return lowpass(x, 1200) * np.minimum(1, t / .03) * (1 - t / dur) ** 1.5 * vel * .5
def hum(dur, vel=1., f0=120): t = t_(dur); x = saw(f0, t, 6) + .5 * np.sin(2 * np.pi * f0 * 2 * t); return lowpass(x, 700) * np.minimum(1, t / .1) * np.minimum(1, (dur - t) / .1) * vel * .3
def whisperS(vel=1., dur=.6): t = t_(dur); return bandpass(RNG.uniform(-1, 1, len(t)), 2500, 7000) * np.sin(np.pi * t / dur) ** 2 * (.6 + .4 * np.sin(2 * np.pi * 9 * t)) * vel * .6
def scream_(vel=1., dur=1.0, f0=700):
    t = t_(dur); f = f0 * (1 + .15 * np.sin(2 * np.pi * 5.5 * t)) * (1 - .25 * t / dur); x = saw(f, t, 10) + .5 * saw(f * 1.5, t, 10)
    return bandpass(x, 600, 3500) * np.sin(np.pi * t / dur) ** .8 * vel * .25
def lowhit(vel=1.): t = t_(1.2); return (np.sin(2 * np.pi * (55 + 30 * np.exp(-t * 6)) * t) * np.exp(-t * 3) + lowpass(RNG.uniform(-1, 1, len(t)), 300) * np.exp(-t * 10) * .4) * vel

# ---------------- trilha: drone grave em Lá menor, com segunda menor por cima e pulso lento (~50 bpm), sem melodia ----------------
n = int((DUR + .05) * SR); t = np.arange(n) / SR
drone = sum(a * np.sin(2 * np.pi * hz(nt) * t + ph) for nt, a, ph in [('A1', 1., 0), ('E2', .55, .4), ('A2', .35, 1.1)]) + .12 * np.sin(2 * np.pi * hz('A#2') * t) * (.5 + .5 * np.sin(2 * np.pi * .07 * t))
drone *= .55 + .45 * np.clip((t - 6) / 8, 0, 1)   # mais discreto nos primeiros ~12 s (depois da piada, a tensão cresce)
pulse = np.zeros(n); B = 60 / 50
for k in range(int(DUR / B) + 1):
    s0 = int(k * B * SR); b_ = bass(hz('A1'), .5, .9); pulse[s0:s0 + len(b_)] += b_[:max(0, n - s0)] * .5
mono = lowpass(drone * .5 + pulse, 1800)
music = reverb(np.stack([mono, mono], 1), .3, 1.6)[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2

# H1: giz no quadro e antena do robô
for k in range(int(shot('H2') / .22)): sfx.add(scratch(.35), .05 + k * .22, .12, pan=.2)
sfx.add(beep(.6, .06), S['robôs'] - .05, .2); sfx.add(beep(.5, .06), S['robôs'] + .1, .18)
# H2: olhar fixo — zumbido do robô
sfx.add(hum(shot('A1') - shot('H2'), .7), shot('H2'), .15); sfx.add(tick(.8), S['piscava'], .25)
# A1: corredor à noite — grito distante e lâmpada zumbindo
sfx.add(hum(shot('A2') - shot('A1'), .5, 100), shot('A1'), .15); sfx.add(scream_(.9, 1.2), S['gritava'] - .05, .25)
# A2: mão levantada
sfx.add(whoosh(.3, .5), S['perguntei'] - .05, .15); sfx.add(scratch(.6), S['dividir'] - .05, .2)
# A3: curto-circuito, fumaça, "cinco, obrigado" (o único alívio; sem efeito cômico)
sfx.add(zap(1.), S['travou'] - .03, .4); sfx.add(zap(.7), S['travou'] + .4, .3); sfx.add(hiss(1.2, .7), S['fumaça'] - .1, .25); sfx.add(beep(.7, .1), S['cinco'] - .03, .25)
# B1: passos no corredor, grito
for k in range(int((shot('B2') - shot('B1')) / .42)): sfx.add(step(.5), shot('B1') + .1 + k * .42, .2, pan=(-.2 if k % 2 else .2))
sfx.add(scream_(.6, .9, 620), S['segui'] + .3, .18)
# B2: porta rangendo
sfx.add(creak(1., 1.1), S['porta'] - .1, .4); sfx.add(paper(.5), S['planta'], .15)
# B3/B4: depósito vazio; alívio; gritos do chão
sfx.add(wind(shot('B4') - shot('B3') + 1, .4), shot('B3'), .12); sfx.add(lowhit(.8), S['gritos2'] - .05, .35); sfx.add(scream_(1., 1.4, 520), S['gritos2'], .3); sfx.add(rumble(1.0, .6), S['chão'] - .1, .2)
# C1: tampa abrindo; C1b: correntes
sfx.add(creak(.9, .7), S['tampa'] - .15, .35); sfx.add(thud(.7), S['tampa'] + .45, .25); sfx.add(chain(.9), S['vi'] + .1, .3); sfx.add(chain(.7), S['vivos'], .25)
# C2: sussurro
sfx.add(whisperS(.8), S['sussurrou'], .2); sfx.add(whisperS(.9, .4), S['corre'] - .02, .22)
# D1: corrida, alavanca, estalo, zumbido cai
for k in range(int((S['desliguei'] - shot('D1')) / .25)): sfx.add(step(.6), shot('D1') + .05 + k * .25, .22)
sfx.add(clang(.9, 300), S['desliguei'] - .03, .4); sfx.add(zap(1.), S['desliguei'], .35); sfx.add(powerdown(1., 1.4), S['desliguei'] + .05, .35)
# D1b: robôs se apagando, um por um
for i in range(3): sfx.add(powerdown(.8, .7), S['apagaram'] - .12 + i * .3, .3); sfx.add(beep(.5, .05), S['apagaram'] - .15 + i * .3, .15)
# D2: a diretora não apaga — zumbido continua
sfx.add(hum(shot('E1') - shot('D2'), .8, 90), shot('D2'), .2); sfx.add(beep(.6, .08), S['sorriu'] - .05, .2)
# E1/E2: espelho — golpe grave na revelação
sfx.add(lowhit(1.), S['piscava2'] - .05, .4); sfx.add(beep(.7, .2), S['piscava2'] + .1, .22)
# Z1: volta à sala — giz
for k in range(int((DUR - shot('Z1')) / .22)): sfx.add(scratch(.3), shot('Z1') + .05 + k * .22, .1, pan=.2)

sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
