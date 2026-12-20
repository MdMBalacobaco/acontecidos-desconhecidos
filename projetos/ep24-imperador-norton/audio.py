"""EP24 — Imperador Norton: marimba ragtime em Dó (~108 bpm), baixo e escovinha; sóbria na morte e no funeral.
Só escreve STEMS; a mix fica com tools/mix.py."""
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

n = int((DUR + .05) * SR); BPM = 108; B = 60 / BPM
prog = [('C', 'E', 'G'), ('F', 'A', 'C'), ('G', 'B', 'D'), ('C', 'E', 'G')]; mono = np.zeros(n)
q0, q1 = shot('Dd'), shot('B')
for k in range(int(DUR / B) + 1):
    s0 = int(k * B * SR); ch = prog[(k // 4) % 4]; tt = k * B; soft = .4 if q0 <= tt < q1 else 1.
    if k % 2 == 0: b_ = bass(hz(ch[0] + '2'), B * .9, .8); mono[s0:s0 + len(b_)] += b_[:max(0, n - s0)] * .5 * soft
    nt = [ch[0] + '4', ch[2] + '4', ch[1] + '4', ch[2] + '4'][k % 4]; m = marimba(hz(nt), B * .8, .7); mono[s0:s0 + len(m)] += m[:max(0, n - s0)] * .5 * soft
    if not (q0 <= tt < q1): s_ = shaker(.25); mono[s0:s0 + len(s_)] += s_[:max(0, n - s0)] * .2
music = reverb(np.stack([mono, mono], 1), .25, 1.4)[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
# H1: placa FALIDO e coroa
sfx.add(stamp(.6), S['falido'] - .05, .25); sfx.add(whoosh(.4, .6), .1, .2); sfx.add(sparkle(.6), S['imp1'] - .05, .2); sfx.add(fanfare(.5), S['imp1'] - .1, .22)
# H2: sacos de arroz caem; quebrou
sfx.add(thud(.7), S['arroz'], .28); sfx.add(thud(.5), S['arroz'] + .18, .22); sfx.add(slide(500, 150, .5, .3), S['quebrou'], .18)
# L: carta
sfx.add(paper(.5), S['escreveu'], .16); sfx.add(stamp(.7), S['imp2'] - .03, .28)
# N: manchete
sfx.add(whoosh(.35, .8), S['jor2'] - .2, .24); sfx.add(pop(.5), S['publicou'], .18); sfx.add(squeak(.35), S['brincadeira'], .14)
# P: a cidade entra no jogo
sfx.add(applause(1.6, .5), S['cid1'] + .1, .2); sfx.add(sparkle(.4), S['jogo'], .16)
# T: títulos, 7%
sfx.add(kaching(.6), S['títulos'], .22); sfx.add(coin(.5), S['turistas'], .18); sfx.add(ping(.5, 2000), S['sete1'], .18); sfx.add(pop(.5), S['cento'], .16)
# C1: decreto aboliu o Congresso
sfx.add(whoosh(.4, .7), S['aboliu'] - .2, .22); sfx.add(stamp(.9), S['aboliu'] + .05, .3)
# C2: o Congresso nem liga
sfx.add(cricket(1.2, .35), S['nem'], .14); sfx.add(hmph(.5), S['ligou'], .16)
# J: prisão
sfx.add(copwhistle(.7, .7), S['gua1'] + .05, .24); sfx.add(clang(.6, 360), S['prendeu'], .22)
# S: a cidade protesta; soltura
sfx.add(applause(1.2, .45), S['protestou'], .18); sfx.add(clang(.5, 520), S['soltou'] - .05, .2); sfx.add(sparkle(.5), S['soltou'] + .1, .16)
# Pd: perdão
sfx.add(bell(.5, 988), S['perdoou'], .2); sfx.add(step(.4), S['gua2'] - .1, .14)
# M: ponte até Oakland; não saiu do papel
sfx.add(slide(300, 900, .6, .3), S['pediu1'] + .2, .16); sfx.add(pop(.5), S['oakland'], .16); sfx.add(trombone([('G3', .3), ('F#3', .3), ('F3', .3), ('E3', .8)], .5), S['não'], .22)
# Dd: sóbrio
sfx.add(wind(shot('Fu') - shot('Dd'), .35), shot('Dd'), .2); sfx.add(paper(.4), S['cinco'], .14)
# Fu: passos de gente em fila, sem piada
for k in range(8): sfx.add(step(.3), S['dez'] + .15 + k * .3, .1, pan=(.2 if k % 2 else -.2))
# B: abertura da ponte
sfx.add(fanfare(.5), S['abriram'] - .1, .24); sfx.add(engine(SE['B'] / 30 - S['pon2'], .3, 85), S['pon2'] - .3, .12); sfx.add(sparkle(.4), S['pediu2'], .16)
# Z: CTA
sfx.add(chime(.5), S['você'], .18)
sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
