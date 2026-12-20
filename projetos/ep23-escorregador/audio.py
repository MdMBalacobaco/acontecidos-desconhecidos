"""EP23 — Escorregador: marimba em Lá menor (~100 bpm), mais grave e rarefeita na cidade-marionete e no subsolo; Dó maior depois do corte.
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

def swoosh_slide(dur=1.0, vel=1.): t = t_(dur); f = 900 * (0.4 ** (t / dur)); return (bandpass(RNG.uniform(-1, 1, len(t)), 500, 4000) * .6 + np.sin(2 * np.pi * np.cumsum(f) / SR) * .3) * np.sin(np.pi * t / dur) * vel
def gulp(vel=1.): t = t_(.35); f = 260 * (0.35 ** (t / .35)); return lowpass(np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 + .5 * np.sin(2 * np.pi * 18 * t)), 900) * np.sin(np.pi * t / .35) * vel
def snip(vel=1.): t = t_(.09); return (bandpass(RNG.uniform(-1, 1, len(t)), 3000, 10000) * np.exp(-t * 60) + np.sin(2 * np.pi * 3200 * t) * np.exp(-t * 80) * .5) * vel
def twang(vel=1., f0=330): t = t_(.8); return (saw(f0 * (1 - .15 * t), t, 6) * np.exp(-t * 6)) * vel * .35
def shimmer(dur, vel=1.): t = t_(dur); x = sum(np.sin(2 * np.pi * f * t + i) * (.5 + .5 * np.sin(2 * np.pi * (.7 + i * .3) * t)) for i, f in enumerate((1760, 2217, 2637, 3520))) / 4; return x * np.minimum(1, t / .2) * np.minimum(1, (dur - t) / .3) * vel * .4
def drone(dur, vel=1., f0=55): t = t_(dur); x = lowpass(saw(f0, t, 10) + saw(f0 * 1.5, t, 10) * .5, 400) * (.7 + .3 * np.sin(2 * np.pi * .3 * t)); return x * np.minimum(1, t / .4) * np.minimum(1, (dur - t) / .4) * vel * .5

n = int((DUR + .05) * SR); BPM = 100; B = 60 / BPM
minor = [('A', 'C', 'E'), ('F', 'A', 'C'), ('C', 'E', 'G'), ('G', 'B', 'D')]; major = [('C', 'E', 'G'), ('F', 'A', 'C'), ('G', 'B', 'D'), ('C', 'E', 'G')]
mono = np.zeros(n); e0, e1 = shot('Fo'), shot('W')
for k in range(int(DUR / B) + 1):
    s0 = int(k * B * SR); tt = k * B; eerie = e0 <= tt < e1; prog = major if tt >= e1 else minor; ch = prog[(k // 4) % 4]
    if k % 2 == 0: b_ = bass(hz(ch[0] + '2'), B * .9, .8); mono[s0:s0 + len(b_)] += b_[:max(0, n - s0)] * (.55 if eerie else .5)
    if eerie and k % 2: continue
    oct_ = '3' if eerie else '4'; nt = [ch[0] + oct_, ch[2] + oct_, ch[1] + oct_, ch[2] + oct_][k % 4]; m = marimba(hz(nt), B * .8, .7); mono[s0:s0 + len(m)] += m[:max(0, n - s0)] * (.35 if eerie else .5)
    if not eerie: s_ = shaker(.25); mono[s0:s0 + len(s_)] += s_[:max(0, n - s0)] * .2
music = reverb(np.stack([mono, mono], 1), .3, 1.6)[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
# H1: descida no amarelo, brilho, presente; whip para o vermelho; o tubo engole
sfx.add(swoosh_slide(1.6, .6), 0, .22); sfx.add(sparkle(.5), S['am1'], .18); sfx.add(pop(.6), S['des1'] - .05, .2); sfx.add(fanfare(.45), S['des1'], .2)
sfx.add(whoosh(.35, .8), S['ver1'] - .1, .26); sfx.add(gulp(.9), S['ninguém'] + .15, .3); sfx.add(boing(.35), S['vol1'] + .1, .14)
# Q: passos na escada, placa
for k in range(5): sfx.add(step(.35), shot('Q') + .2 + k * .45, .12, pan=(.2 if k % 2 else -.2))
sfx.add(stamp(.5), S['doze'] - .05, .2)
# A: o amigo desce, aterrissa, sorri
sfx.add(swoosh_slide(.9, .6), S['desceu'], .22); sfx.add(thud(.4), S['desceu'] + .85, .16); sfx.add(sparkle(.5), S['vol2'], .18)
# R: risada do narrador, silêncio do amigo
sfx.add(pop(.4), S['riu'] - .2, .14); sfx.add(cricket(1.2, .35), S['pia1'], .14)
# Fo: fios brilhando
sfx.add(shimmer(shot('M') - S['fio1'], .7), S['fio1'], .2); sfx.add(twang(.5, 220), S['costas'], .16)
# M: marionetes, revelação do prefeito
for k in range(6): sfx.add(click(.4), shot('M') + .2 + k * .4, .12)
sfx.add(drone(shot('I') - S['marionete'], .5), S['marionete'], .2); sfx.add(twang(.6, 165), S['pre1'], .2)
# I: isca
sfx.add(ping(.5, 2400), S['isca'], .18); sfx.add(slide(800, 300, .4, .3), S['isca'] + .2, .12)
# V: escolhi o vermelho, mergulho
sfx.add(stamp(.4), S['escolhi'], .14); sfx.add(whoosh(.6, .9, 300, 3000), S['ver2'], .28); sfx.add(gulp(.8), S['ver2'] + .3, .24)
# S: aterrissa no subsolo, recebe os fios
sfx.add(thud(.8), shot('S') + .25, .28); sfx.add(drone(shot('C') - shot('S'), .45, 49), shot('S'), .2); sfx.add(twang(.5, 196), S['deu'] + .1, .18)
# C: a cidade nas mãos
sfx.add(shimmer(shot('T') - shot('C'), .6), shot('C'), .18); sfx.add(rise_(.8, .5) if 'rise_' in globals() else slide(200, 900, .8, .3), S['inteira'], .14)
# T: tesoura, corte
sfx.add(paper(.4), S['mochila'] - .1, .14); for_ = [sfx.add(snip(.4), S['tesoura'] + .2 + k * .18, .14) for k in range(3)]
sfx.add(snip(1.0), S['cortei'], .32); sfx.add(twang(.7, 392), S['cortei'] + .03, .22); sfx.add(sparkle(.6), S['cortei'] + .1, .2)
# W: a cidade acorda, o prefeito preso
sfx.add(applause(1.6, .5), S['acordou'] + .1, .2); sfx.add(copwhistle(.6, .6), S['pre3'] - .2, .2); sfx.add(stamp(.9), S['preso'] - .03, .3)
# J: a piada
for w in ('poste', 'grávida', 'bambu'): sfx.add(pop(.45), S[w], .16)
# O: revira os olhos
sfx.add(slide(400, 1200, .5, .25), S['revirou'] + .1, .14); sfx.add(hmph(.5), S['velha'], .16)
# Fi: risadas e brilho
sfx.add(sparkle(.6), S['voltado'], .2); sfx.add(fanfare(.35), S['voltado'] + .2, .16)
# Z: CTA
sfx.add(swoosh_slide(1.0, .35), shot('Z') + .2, .12); sfx.add(chime(.5), S['desceria'], .18)
sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
