"""EP25 — Xarope de bordo: pizzicato de "golpe" em Lá menor (~112 bpm), baixo andando e escovinha. Só escreve STEMS; a mix fica com tools/mix.py."""
import sys, os, json
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *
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
def glug(dur, vel=1.):
    t = t_(dur); x = np.zeros(len(t))
    for k in range(int(dur * 9)): a = int((k / 9 + .02 * RNG.uniform()) * SR); tt = t_(.09); b = np.sin(2 * np.pi * (300 + 260 * tt / .09) * tt) * np.exp(-tt * 30); x[a:a + len(b)] += b[:max(0, len(x) - a)]
    return x * vel
def hiss(dur, vel=1.): t = t_(dur); return bandpass(RNG.uniform(-1, 1, len(t)), 2500, 8000) * np.minimum(1, t / .05) * np.minimum(1, (dur - t) / .1) * vel * .5
def roll(dur, vel=1.): t = t_(dur); return lowpass(RNG.uniform(-1, 1, len(t)), 260) * (1 + .5 * np.sin(2 * np.pi * 7 * t)) * np.minimum(1, t / .1) * np.minimum(1, (dur - t) / .2) * vel * 1.4
def knock(vel=1.): t = t_(.18); return (np.sin(2 * np.pi * 180 * t) * np.exp(-t * 28) + bandpass(RNG.uniform(-1, 1, len(t)), 300, 1800) * np.exp(-t * 60) * .6) * vel

n = int((DUR + .05) * SR); BPM = 112; B = 60 / BPM
prog = [('A', 'C', 'E'), ('F', 'A', 'C'), ('E', 'G#', 'B'), ('A', 'C', 'E')]; mono = np.zeros(n)
for k in range(int(DUR / B) + 1):
    s0 = int(k * B * SR); ch = prog[(k // 4) % 4]
    b_ = bass(hz(ch[[0, 2, 1, 2][k % 4]] + '2'), B * .8, .8); mono[s0:s0 + len(b_)] += b_[:max(0, n - s0)] * .45
    if k % 2 == 1 or k % 8 == 0: nt = [ch[0] + '4', ch[2] + '4', ch[1] + '5', ch[2] + '4'][k % 4]; m = pluck(hz(nt), B * .5, .7); mono[s0:s0 + len(m)] += m[:max(0, n - s0)] * .55
    s_ = shaker(.2); mono[s0 + int(B * SR / 2):s0 + int(B * SR / 2) + len(s_)] += s_[:max(0, n - s0 - int(B * SR / 2))] * .15
music = reverb(np.stack([mono, mono], 1), .22, 1.2)[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
# H1: barril rolando, caminhão, carimbo 3.000 t
sfx.add(roll(shot('R') - .1, .7), 0.0, .26); sfx.add(engine(shot('R') + .8, .45, 70), .1, .16); sfx.add(stamp(.8), S['toneladas'] - .03, .28)
# R: reserva
sfx.add(whoosh(.4, .6), shot('R') - .15, .2); sfx.add(ping(.5, 2200), S['reserva'], .16)
# G: sem câmera, sem alarme
sfx.add(click(.7), S['câmera'] - .05, .2); sfx.add(stamp(.6), S['câmera'] + .15, .22); sfx.add(stamp(.6), S['alarme'] + .15, .22); sfx.add(cricket(.9, .3), S['alarme'] + .3, .1)
# W: tiram o xarope e enchem de água
sfx.add(glug(1.3, .6), S['tiravam'], .22); sfx.add(hiss(1.2, .7), S['enchiam'], .2); sfx.add(pop(.5), S['água'], .16)
# D: xarope diet
sfx.add(sparkle(.6), S['diet'] - .05, .2); sfx.add(squeak(.4), S['diet'] + .2, .14)
# Bk: devolvem os barris; 1x por ano
sfx.add(roll(1.6, .5), S['devolviam'], .2); sfx.add(pop(.6), S['vez'] - .1, .18)
# I: o inspetor sobe e quase cai
for k in range(3): sfx.add(step(.5), S['subiu'] + k * .22, .16)
sfx.add(slide(700, 260, .45, .35), S['q1'] - .05, .16); sfx.add(boing(.5), S['caiu'], .18)
# V: toc toc — vazio
sfx.add(knock(.8), shot('V') + .05, .26); sfx.add(knock(.8), shot('V') + .3, .26); sfx.add(stamp(.9), S['v1'] - .03, .3); sfx.add(thud(.5), S['v1'], .2)
# N: quase 10 mil barris; C$ 18,7 milhões
sfx.add(riser(1.2) * .35, S['faltavam'], .14); sfx.add(kaching(.7), S['dezoito'], .26); sfx.add(coin(.5), S['dólares'], .18)
# Pc: polícia
sfx.add(copwhistle(.8, .7), S['p1'] - .05, .24); sfx.add(clang(.5, 400), S['prendeu'], .2)
# J: martelo, 8 anos, multa
sfx.add(thud(.8), S['oito'] - .03, .3); sfx.add(thud(.7), S['oito'] + .22, .26); sfx.add(stamp(.6), S['anos'], .2); sfx.add(kaching(.5), S['multa'], .2)
# Dv: doce vitória
sfx.add(glug(1.0, .5), S['doce'], .18); sfx.add(sparkle(.6), S['p2'] - .05, .18)
# Z: CTA (bate no barril)
sfx.add(knock(.7), S['você'] + .1, .22); sfx.add(knock(.7), S['você'] + .35, .22); sfx.add(chime(.5), S['br2'], .16)
sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
