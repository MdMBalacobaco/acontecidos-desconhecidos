"""EP26 v2 — Guerra do balde: mesma voz, som novo. Alaúde e tambor em Ré dórico; nas mortes só vento e uma nota; à noite, pizzicato na ponta do pé. Efeitos presos aos quadros de contato do story.js. Só escreve STEMS; a mix fica com tools/mix.py."""
import sys, os, json
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *
from som_terror import vento, passo, rangido, ronco, pano, baque, respiro, grilos, coruja, folhas
HERE = os.path.dirname(os.path.abspath(__file__))
DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
_sh = json.load(open(os.path.join(HERE, 'work', 'shots.json'))); F = _sh['F']; SH = {s[0]: s[1] for s in _sh['SHOTS']}; SE = {s[0]: s[2] for s in _sh['SHOTS']}
S = {k: v / 30 for k, v in F.items()}; shot = lambda k: SH[k] / 30
sfx = Track(DUR)
def click(vel=1.): t = t_(.05); return bandpass(RNG.uniform(-1, 1, len(t)), 2000, 9000) * np.exp(-t * 120) * vel
def whoosh(dur=.5, vel=1., f1=600, f2=5000): t = t_(dur); x = bandpass(RNG.uniform(-1, 1, len(t)), f1, f2); return x * np.sin(np.pi * t / dur) ** 2 * vel
def thud(vel=1.): t = t_(.3); return (np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 20)) * t) * np.exp(-t * 14) + lowpass(RNG.uniform(-1, 1, len(t)), 600) * np.exp(-t * 25) * .5) * vel
def boing(vel=1.): t = t_(.6); f = 180 + 120 * np.sin(2 * np.pi * 11 * t) * np.exp(-t * 4); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) * vel
def ping(vel=1., f=2600): t = t_(.4); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 10) * vel
def stamp(vel=1.): t = t_(.25); return (np.sin(2 * np.pi * 160 * t) * np.exp(-t * 30) + bandpass(RNG.uniform(-1, 1, len(t)), 400, 3000) * np.exp(-t * 50) * .7) * vel
def sparkle(vel=1.): t = t_(.6); return sum(np.sin(2 * np.pi * f * t) * np.exp(-(t - d) ** 2 / .002) for f, d in [(2640, .05), (3520, .15), (4400, .25)]) * vel
def coin(vel=1.): return ping(vel, 3200) + np.pad(ping(vel * .7, 4100), (int(.06 * SR), 0))[:int(.4 * SR)]
def kaching(vel=1.):
    t = t_(.15); rat = bandpass(RNG.uniform(-1, 1, len(t)), 3000, 9000) * (np.sin(2 * np.pi * 40 * t) > 0) * .5
    return np.concatenate([rat * vel, ping(vel, 2100) + ping(vel * .8, 2650)])
def bell(vel=1., f=880): t = t_(1.6); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 2), (2.4, .5, 3), (3.9, .3, 5)]) * vel
def fanfare(vel=1.):
    out = []
    for n_, d in [('G4', .12), ('C5', .12), ('E5', .12), ('G5', .45)]: out.append(brass(hz(n_), d, 1.))
    return np.concatenate(out) * vel
def trombone(notes, vel=1.):
    out = []
    for n_, d in notes: t = t_(d); out.append(lowpass(saw(hz(n_), t, 12), 1400) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .06))
    return np.concatenate(out) * vel * .5
def pop(vel=1.): t = t_(.06); return bandpass(RNG.uniform(-1, 1, len(t)), 1500, 6000) * np.exp(-t * 90) * vel + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 70) * vel * .5
def paper(vel=1.): t = t_(.3); return bandpass(RNG.uniform(-1, 1, len(t)), 2000, 8000) * (RNG.uniform(0, 1, len(t)) > .6) * np.sin(np.pi * t / .3) * vel
def copwhistle(dur=.8, vel=1.): t = t_(dur); f = 2900 + 260 * np.sign(np.sin(2 * np.pi * 26 * t)); return (np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * bandpass(RNG.uniform(-1, 1, len(t)), 2000, 6000)) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .05) * vel * .55
def clang(vel=1., f=420): t = t_(1.0); return (sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 4), (2.76, .6, 6), (5.4, .4, 9)]) + lowpass(RNG.uniform(-1, 1, len(t)), 3000) * np.exp(-t * 30) * .6) * vel * .7
def cricket(dur, vel=1.): t = t_(dur); g = (np.sin(2 * np.pi * 3.2 * t) > .3) * (np.sin(2 * np.pi * 60 * t) > 0); return np.sin(2 * np.pi * 4300 * t) * g * vel * .5
def applause(dur, vel=1.):
    t = t_(dur); x = np.zeros(len(t))
    for _ in range(int(dur * 90)): k = RNG.integers(0, len(t) - 800); x[k:k + 800] += bandpass(RNG.uniform(-1, 1, 800), 1000, 6000) * np.exp(-np.arange(800) / 120)
    return x * np.minimum(1, t / .2) * np.minimum(1, (dur - t) / .5) * vel * .5
def wind(dur, vel=1.): t = t_(dur); x = bandpass(RNG.uniform(-1, 1, len(t)), 300, 1500) * (.6 + .4 * np.sin(2 * np.pi * .4 * t)); return x * np.minimum(1, t / .4) * np.minimum(1, (dur - t) / .4) * vel
def engine(dur, vel=1., f0=95): t = t_(dur); f = f0 * (1 + .08 * np.sin(2 * np.pi * 1.3 * t)); return lowpass(saw(f, t, 12) * (1 + .3 * np.sin(2 * np.pi * 31 * t)), 1200) * np.minimum(1, t / .05) * np.minimum(1, (dur - t) / .1) * vel * .5
def step(vel=1.): t = t_(.12); return lowpass(RNG.uniform(-1, 1, len(t)), 500) * np.exp(-t * 35) * vel
def slide(f0, f1, dur, vel=1.): t = t_(dur); f = f0 * (f1 / f0) ** (t / dur); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .05) * vel
def hmph(vel=1.): t = t_(.25); return lowpass(saw(140 - 40 * t / .25, t, 10), 700) * np.sin(np.pi * t / .25) * vel * .6
def chime(vel=1.): return np.concatenate([bell(vel, 659)[:int(.45 * SR)], bell(vel, 523)[:int(1.2 * SR)]])
def squeak(vel=1.): t = t_(.18); f = 1300 + 700 * np.sin(np.pi * t / .18); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .18) * vel * .6
def march(dur, vel=1.):
    t = t_(dur); x = np.zeros(len(t))
    for k in range(int(dur / .3)): a = int(k * .3 * SR); s_ = step(.6 + .3 * (k % 2)); x[a:a + len(s_)] += s_[:max(0, len(x) - a)]
    return x * vel
def snore(vel=1.): t = t_(1.0); return lowpass(saw(90 + 30 * np.sin(np.pi * t), t, 8), 500) * np.sin(np.pi * t) ** 2 * vel * .5


def tonk(vel=1., f=210): t = t_(.5); return (sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 16), (2.3, .6, 24), (4.1, .35, 40)]) + bandpass(RNG.uniform(-1, 1, len(t)), 500, 3500) * np.exp(-t * 70) * .6) * vel   # madeira oca: a voz do balde
def alca(vel=1.): return ping(vel * .5, 1750)[:int(.22 * SR)] + np.pad(ping(vel * .35, 2230), (int(.05 * SR), 0))[:int(.22 * SR)]
def corrente(dur, vel=1., passo_=.045):
    x = np.zeros(int(dur * SR) + SR // 4); k = 0.
    while k < dur: s_ = ping(.5 + .5 * RNG.uniform(), 1500 + 1300 * RNG.uniform())[:int(.09 * SR)]; a = int(k * SR); x[a:a + len(s_)] += s_ * np.linspace(1, 0, len(s_)); k += passo_
    return x * vel * .5
def pena(dur, vel=1.): t = t_(dur); return bandpass(RNG.uniform(-1, 1, len(t)), 2600, 7500) * np.clip(np.sin(2 * np.pi * 5.2 * t + 1.5 * np.sin(2 * np.pi * 1.3 * t)), 0, 1) ** 2 * np.minimum(1, t / .05) * np.minimum(1, (dur - t) / .08) * vel
def oh(vel=1., f0=300, f1=420, dur=.5):   # espanto de gente, sem palavra
    t = t_(dur); x = sum(lowpass(saw(f0 * r * (f1 / f0) ** (t / dur), t, 10), 1500) for r in (1, 1.26, .79, 1.5)); return x * np.sin(np.pi * (t / dur) ** .5) * vel * .22
def torcida(dur, vel=1.): t = t_(dur); x = bandpass(RNG.uniform(-1, 1, len(t)), 350, 1900) * (.65 + .35 * np.sin(2 * np.pi * 2.9 * t)); return x * np.minimum(1, t / .2) * np.minimum(1, (dur - t) / .06) * vel
def camera_(vel=1.): return np.concatenate([click(vel), np.zeros(int(.04 * SR)), click(vel * .8)])
Q = lambda f: f / 30
n = int((DUR + .05) * SR); BPM = 100; B = 60 / BPM
prog = [('D', 'F', 'A'), ('C', 'E', 'G'), ('D', 'F', 'A'), ('A', 'C', 'E')]; mono = np.zeros(n)
def poe(x, s0): m = max(0, min(len(x), n - s0)); mono[s0:s0 + m] += x[:m]
q0, q1, b0, b1, p0, p1, r0, z0 = [shot(k) for k in ('S1', 'G1', 'B1', 'P1', 'P1', 'R1', 'R1', 'Z1')]
for k in range(int(DUR / B) + 1):
    s0 = int(k * B * SR); ch = prog[(k // 4) % 4]; tt = k * B; nt = [ch[0] + '4', ch[1] + '4', ch[2] + '4', ch[1] + '4'][k % 4]
    if q0 <= tt < q1:                                      # quem morreu: uma nota longa por compasso
        if k % 4 == 0: poe(pluck(hz('D3'), B * 3.6, .5) * .42, s0)
        continue
    if b0 <= tt < b1:                                      # ponta do pé: baixo curto e nota no contratempo
        poe(bass(hz(ch[0] + '2'), B * .32, .7) * .42, s0); poe(pluck(hz(nt), B * .3, .5) * .4, s0 + int(B * .5 * SR)); continue
    if k % 2 == 0: poe(bass(hz(ch[0] + '2'), B * 1.6, .7) * .4, s0)
    poe(pluck(hz(nt), B * .9, .6) * .55, s0)
    if k % 2 and not (p0 <= tt < p1): poe(pluck(hz(ch[2] + '4'), B * .45, .5) * .3, s0 + int(B * .5 * SR))
    if not (p0 <= tt < p1): poe(tom(110 if k % 2 == 0 else 150, .6) * (.4 if tt >= z0 else .3), s0)
music = reverb(np.stack([mono, mono], 1), .3, 1.6)[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]; fade = int(.12 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None]
A = lambda x, f, g, pan=0.: sfx.add(x, max(0, Q(f)), g)
def corre(f0, f1, g, cad=4.4, var=2):                      # pés correndo ou andando, um por apoio
    f, k = f0, 0
    while f < f1: A(passo(.8 + .3 * RNG.uniform()), f + var * .3 * RNG.uniform(), g * (.8 + .4 * (k % 2))); f += cad; k += 1
# abertura: marcha, apito da queda, balde na cabeça
corre(0, F['ba1'] - 6, .2, 9.4, 1); A(march(3.2, .35), 0, .12); A(slide(1500, 420, .42, .3), F['ba1'] - 13, .16); A(tonk(1.), F['ba1'], .36); A(alca(1.), F['ba1'] + 3, .16); A(boing(.5), F['ba1'] + 5, .15); A(sparkle(.4), F['ba1'] + 9, .12)
A(whoosh(.35, .5), SH['M'] - 4, .16); A(pano(.8, .5), SH['M'] + 6, .12); A(pop(.5), F['sete'], .14)
corre(210, F['ganhou'] - 4, .13, 5.2); A(alca(.8), 222, .1); A(fanfare(.6), F['ganhou'] - 3, .22); A(stamp(.8), F['ganhou'] + 1, .2); A(applause(.9, .4), F['ganhou'] + 5, .13)
# a fuga, a grade, o balde que espia
corre(SH['F1'], F['muralhas'] - 5, .19, 2.6); A(oh(.6, 420, 330, .7), SH['F1'] + 3, .12); [A(alca(.7), SH['F1'] + i * 7, .09) for i in range(1, 5)]
c = F['muralhas'] - 1; A(corrente(.28, .8), c - 9, .2); A(baque(1., 80), c, .36); A(clang(.7, 210), c, .2); A(corrente(.3, .4, .07), c + 3, .1); A(squeak(.45), c + 10, .13); [A(alca(.6), c + 13 + i * 4, .08) for i in range(3)]
# quem morreu: só o vento e o pano
A(vento(Q(SH['G1'] - SH['S1']), .5, 3, .1), SH['S1'], .2); A(pano(.5, .8), SH['S1'] + 14, .07)
# o mapa: exércitos de peça, o choque, o balde e o não
A(paper(.6), SH['G1'] + 1, .15); corre(SH['G1'] + 5, F['cinco'] - 2, .11, 3.6); A(clang(.7, 620), F['cinco'], .17); A(clang(.5, 830), F['cinco'] + 4, .1); A(baque(.6), F['cinco'], .16)
g = F['nem'] + 3; A(slide(900, 380, .2, .25), g - 6, .1); A(tonk(1., 150), g, .38); A(baque(1., 70), g, .26); A(alca(.9), g + 4, .12); A(oh(.5), g + 2, .1)
x = F['ba2'] + 1; A(whoosh(.13, .9, 1500, 7000), x, .17); A(whoosh(.13, .9, 1200, 6000), x + 4, .17); A(stamp(.5), x + 8, .14); A(whoosh(.35, .7), x + 10, .2); A(whoosh(.4, .4), SH['C1'] - 7, .12)
# o castelo: a bandeira desce, a outra sobe
t = F['tomado']; A(corrente(.45, .35, .05), t - 14, .1); A(pano(1., .45), t - 1, .22); A(fanfare(.6), t - 1, .22); A(oh(.5, 330, 520, .6), t + 4, .1); A(applause(.8, .3), t + 8, .1)
# o poço, de noite
N0, N1 = SH['B1'], SH['P1']; A(grilos(Q(N1 - N0) - .1, .5, 2), N0, .1); A(coruja(.6), N0 + 5, .09)
[A(rangido(.7, .5, 170), N0 + i, .1) for i in (3, 40, 76)]; A(pop(.5), F['dep1'] - 3, .12); A(ronco(.7, 1.1), SH['B2'] + 2, .13); A(ronco(.7, 1.0), SH['B2'] + 38, .13)
for i, f in enumerate(range(SH['B2'] + 6, F['tradição'] + 8, 13)): A(squeak(.3), f, .07); A(passo(.5), f, .08)
l = F['lev2'] + 2; A(rangido(.35, .8, 260), l - 7, .16); A(tonk(.8), l + 3, .24); A(alca(1.), l + 4, .14); A(whoosh(.3, .6), l + 5, .17); corre(l + 6, F['bolonhês'] + 5, .2, 3.4); A(ronco(.6, .5), F['bolonhês'], .1); A(hmph(.8), F['bolonhês'] + 7, .15); A(oh(.7, 260, 470, .45), F['bolonhês'] + 17, .16)
# trezentos anos: o relógio dispara, a teia estica
f, d, k = SH['P1'] + 3, 7., 0
while f < SH['P2'] - 5: A(click(.7 if k % 2 else .5), f, .13); f += d; d = max(1.6, d * .84); k += 1
A(slide(300, 900, 1.3, .12), SH['P1'] + 5, .06); A(whoosh(1.2, .4, 300, 2500), SH['P1'] + 8, .12); A(ping(.4, 2100), SH['P2'] - 3, .1)
A(respiro(.4, .6), SH['P2'] + 3, .07); i = F['poema'] - 5; A(sparkle(.4), i, .1); A(pena(Q(F['cômico'] - i) - .1, .6), i + 4, .12); [A(hmph(.5 + .1 * (k % 2)), F['cômico'] + 1 + k * 5, .12) for k in range(6)]; A(stamp(.4), F['cômico'] + 1, .1)
# hoje
A(rangido(.8, .4, 330), SH['R1'] + 2, .08); A(corrente(.3, .3, .08), SH['R1'] + 4, .08); A(pop(.7), F['réplica'] - 1, .17); A(tonk(.4, 300), F['réplica'], .12); A(camera_(1.), F['ba4'] + 2, .2)
A(whoosh(1.0, .6, 300, 3000), SH['R2'] + 1, .16); A(bell(.5, 523), F['torre'] + 1, .17); A(bell(.35, 392), F['torre'] + 20, .13)
# perdeu a batalha, o balde, a pose
b = F['batalha']; A(rangido(.3, .7, 210), b - 5, .13); A(whoosh(.35, .6), b - 2, .18); A(baque(1.), b + 6, .28); A(pano(.8, .4), b + 7, .14)
h = F['ba5']; corre(h - 16, h - 4, .13, 5); A(tonk(.9, 240), h + 1, .3); A(alca(1.), h + 2, .16); A(boing(.35), h + 3, .1); corre(h + 12, h + 28, .12, 3.6)
s = F['pose']; A(slide(700, 180, .3, .3), s - 8, .1); A(baque(.9, 85), s + 1, .26); A(trombone([('G3', .16), ('F#3', .16), ('F3', .16), ('E3', .42)], .5), s - 1, .2)
# cabo de guerra; o balde escapa, sobe assobiando e o apito da queda emenda no começo
z = SH['Z1']; v = F['conta'] + 6; A(torcida(Q(v - z), .5), z, .12); [A(rangido(.32, .7, 190 + 30 * (k % 2)), z + 3 + k * 11, .12) for k in range(5)]; [A(hmph(.7), z + 8 + k * 14, .1) for k in range(4)]; [A(alca(.7), z + 6 + k * 10, .08) for k in range(5)]
A(tonk(.7), v, .24); A(pop(1.), v, .2); A(slide(420, 1500, .5, .3), v + 1, .15); A(oh(.8, 280, 480, .55), v + 5, .16); A(slide(1600, 900, .5, .2), 1204, .08)
sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR); sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
