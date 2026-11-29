"""EP02 — trilha original + efeitos sintetizados. Só escreve STEMS (work/music.wav, work/sfx.wav); mix: tools/mix.py.
Trilha: escala frígia dominante em Ré (D Eb F# G A Bb C): alaúde árabe (oud), darbuka (maqsum), ney; marcha persa com metais;
"trombone triste" no luto; suspense nos arqueiros; pausa + golpe em "Resultado"; fanfarra na vitória; mistério no escriba."""
import sys, os, json, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
WD = json.load(open(os.path.join(HERE, 'work', 'words.json'))); DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
norm = lambda w: re.sub(r'[^a-zà-ú]', '', w.lower())
def at(w, n=0): h = [x['f'] for x in WD if norm(x['w']) == w]; return h[min(n, len(h) - 1)] / 30
S = {w: at(w) for w in ['usando', 'exército', 'chega', 'porta', 'amavam', 'muito', 'múmia', 'quando', 'raspava', 'sobrancelhas', 'luto', 'rei', 'ponto', 'fraco', 'mandou',
                       'escudos', 'pôs', 'verdade', 'arqueiros', 'travaram', 'ninguém', 'atirar', 'resultado', 'caiu', 'pérsia', 'detalhe', 'escreveu', 'setecentos', 'persas',
                       'ou', 'fama', 'mexer', 'pata', 'comente', 'perderia', 'guerra']}
S.update(gatos0=at('gatos', 0), egito0=at('egito', 0), pelusio0=at('pelúsio', 0), so0=at('só', 0), so1=at('só', 1), gato0=at('gato', 0), gato2=at('gato', 2))
A = dict(A2=S['egito0'] - .07, A3=S['exército'] - .13, A4=S['so0'] - .07, A5=S['gato0'] - .07, A6=S['quando'] - .23, A7=S['rei'] - .2, A8=S['mandou'] - .07, A9=S['pôs'] - .43,
         A10=S['arqueiros'] - .2, A11=S['ninguém'] - .07, A12=S['resultado'] - .07, A13=S['so1'] - .07, A14=S['persas'] - .3, A15=S['ou'] - .07, A16=S['comente'] - .07)
SC = [0, 1, 4, 5, 7, 8, 10]
def nt(deg, octv=0): return hz(50 + SC[deg % 7] + 12 * (octv + deg // 7))
def oud(f, dur, vel=1.): x = pluck(f, dur, .38, .992) * vel; return lowpass(x, 3200) * 1.2
def doum(vel=1.): return tom(95, vel) * 1.1
def tek(vel=1.): t = t_(.09); return bandpass(RNG.uniform(-1, 1, len(t)), 1800, 7000) * np.exp(-t * 55) * vel
def ney(f, dur, vel=1.):
    t = t_(dur); vib = 1 + .008 * np.sin(2 * np.pi * 5 * t) * np.clip(t * 3, 0, 1); ph = np.cumsum(2 * np.pi * f * vib / SR)
    x = np.sin(ph) + .25 * np.sin(2 * ph) + .08 * np.sin(3 * ph) + bandpass(RNG.uniform(-1, 1, len(t)), f, f * 3) * .25
    return x * adsr(len(t), .08, .1, .85, .12) * .45 * vel
BPM = 120; B = 60 / BPM
mus = Track(DUR)
RIFF = [0, 1, 2, 1, 0, 4, 3, 2, 1, 0, 1, 2, 4, 2, 1, 0]
def oud_riff(t0, t1, octv=1, vel=1., step=B / 2):
    k = 0; t = t0
    while t < t1: mus.add(oud(nt(RIFF[k % 16], octv), step * 1.8, vel), t, .5, pan=-.25); k += 1; t += step
def maqsum(t0, t1, vel=1.):  # D T . T D . T .
    pat = [('d', 0), ('t', .5), ('t', 1.5), ('d', 2), ('t', 3)]; t = t0
    while t < t1:
        for kind, b in pat:
            tt = t + b * B
            if tt < t1: mus.add(doum(vel) if kind == 'd' else tek(vel), tt, .45 if kind == 'd' else .3, pan=.15)
        t += 4 * B
def march(t0, t1, vel=1.):
    t = t0; k = 0
    while t < t1:
        mus.add(kick(.9 * vel), t, .55); mus.add(tom(70, .7 * vel), t + B / 2, .35) if k % 2 else None
        mus.add(bass(nt(0, -1), B * .8, .9 * vel), t, .4); k += 1; t += B
def horn_call(t0, notes=(0, 4, 4, 7), vel=1.):
    for i, d in enumerate(notes): mus.add(brass(nt(d, 0), .38 if i < len(notes) - 1 else .9, vel), t0 + i * .2, .28)
def drone(t0, t1, vel=.5, notes=(0, 4)):
    d = t_(t1 - t0); x = sum(np.sin(2 * np.pi * nt(n, -1) * d) for n in notes) * np.minimum(1, d * 2) * np.minimum(1, (d[-1] - d) * 3)
    mus.add(lowpass(x, 600) * vel, t0, .5)

# gancho: oud brincalhão + darbuka leve
oud_riff(0.05, A['A2'], 1, .9); maqsum(0.05, A['A2'], .7)
# Egito / exército chega: marcha + chamada de corneta em "Pelúsio"
march(A['A2'], A['A4'] - .1, 1.0); horn_call(S['pelusio0'] - .1); drone(A['A2'], A['A4'] - .05, .35)
# amavam gatos: ternura (ney + oud suave)
for i, d in enumerate([4, 5, 4, 2, 1, 2, 0]): mus.add(ney(nt(d, 1), .55), A['A4'] + .05 + i * .4, .45)
oud_riff(A['A4'], A['A5'] - .05, 0, .5, B)
# múmias: mistério
drone(A['A5'] - .05, A['A6'], .6, (0, 1)); mus.add(ney(nt(1, 1), 1.2, .8), A['A5'] + .2, .4)
# luto das sobrancelhas: oud triste descendo + trombone triste no "luto"
for i, d in enumerate([4, 3, 2, 1, 0, 1, 0]): mus.add(oud(nt(d, 0), 1.0, .8), A['A6'] + .1 + i * .52, .5)
for i, (d, L) in enumerate([(2, .32), (1, .32), (0, .32), (-1, .9)]):
    f0 = nt(d % 7, -1 + (d < 0) * 0) if d >= 0 else nt(6, -2); y = brass(f0, L, 1.)
    if i == 3: y = y * (1 + .3 * np.sin(2 * np.pi * 6 * t_(len(y) / SR)))
    mus.add(y, S['luto'] - .05 + i * .3, .3)
# o rei planeja: pizzicato na ponta dos pés + golpe na ideia
for i in range(8): mus.add(pluck(nt([0, 2, 1, 3, 2, 4, 3, 5][i], 1), .25, .7, .99), A['A7'] + .1 + i * B / 2, .35, pan=(-1) ** i * .3)
mus.add(sting := sum(brass(nt(d, 0), .8, 1.) for d in (0, 4)), S['ponto'] - .03, .45)
# pintando escudos + gatos na frente das tropas
oud_riff(A['A8'], A['A10'] - .1, 1, .9); maqsum(A['A8'], A['A10'] - .1, .9); march(A['A9'], A['A10'] - .1, .7)
# arqueiros: suspense (trêmolo crescente), congela em "travaram"
tr = t_(A['A12'] - A['A10']); trem = np.sin(2 * np.pi * nt(4, 0) * tr) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * tr)) * np.linspace(.3, 1, len(tr))
mus.add(lowpass(trem + .6 * np.sin(2 * np.pi * nt(1, 0) * tr), 2000) * .45, A['A10'], .5)
mus.add(boom(.8)[:int(1.0 * SR)], S['travaram'] - .03, .45)
# Resultado: silêncio + golpe; portão cai; fanfarra persa em "Pérsia"
drone(S['resultado'] + .2, S['caiu'] - .05, .5, (0, 1))
march(S['caiu'] - .02, A['A13'] - .1, 1.1)
for i, ch in enumerate([(0, 4, 7), (0, 4, 7), (2, 5, 9), (0, 4, 7)]):
    for d in ch: mus.add(brass(nt(d, 0), .5 if i < 3 else 1.2, 1.), S['pérsia'] - .4 + i * .22, .18)
# escriba 700 anos depois: mistério
drone(A['A13'], A['A14'], .55, (0, 1)); mus.add(pad([nt(0, 0), nt(1, 0), nt(4, 0)], A['A14'] - A['A13'], 1400, .5, .5), A['A13'], .4)
for i, d in enumerate([4, 3, 1, 0]): mus.add(oud(nt(d, 1), 1.2, .6), A['A13'] + .3 + i * .8, .35)
# venceriam de qualquer jeito: marcha grande
march(A['A14'], A['A15'] - .05, 1.2); horn_call(A['A14'] + .4, (0, 4, 7, 7), 1.1)
# os gatos levaram a fama: fanfarra preguiçosa + oud
for d in (0, 4, 7): mus.add(brass(nt(d, 0), 1.4, 1.), S['fama'] - .05, .2)
oud_riff(A['A15'] + .1, A['A16'] - .1, 1, .8, B)
for d in (0, 4, 7, 11): mus.add(brass(nt(d % 7, d // 7), 1.0, .8), S['pata'] + .1, .16)
# CTA: oud brincalhão leve + floreio final
oud_riff(A['A16'] + .05, DUR - .6, 1, .7); maqsum(A['A16'] + .05, DUR - .8, .5)
for i, d in enumerate([0, 2, 4, 7]): mus.add(oud(nt(d % 7, 1 + d // 7), 1.4, .9), DUR - 1.1 + i * .07, .45)
music = reverb(mus.stereo(), .14, 1.4)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
# silêncio de 0,5 s em "Resultado" (corte seco da trilha)
i0, i1 = int((S['resultado'] - .08) * SR), int((S['resultado'] + .35) * SR); music[i0:i1] *= np.linspace(1, 0, i1 - i0)[:, None] ** 3
fade = int(.35 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2

# ---------------- efeitos ----------------
sfx = Track(DUR)
def meow(vel=1., f0=520, dur=.55, yawn=False):
    t = t_(dur); env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** .6
    f = f0 * (1 + (.55 if not yawn else .2) * np.sin(np.pi * np.clip(t / dur * 1.1, 0, 1)) - (.35 if yawn else 0) * t / dur)
    ph = np.cumsum(2 * np.pi * f / SR); x = sum(np.sin(k * ph) / k ** .8 for k in range(1, 9))
    fc = 900 + 900 * np.sin(np.pi * np.clip(t / dur, 0, 1)); y = np.zeros_like(x); blk = 512
    for i in range(0, len(x), blk): y[i:i + blk] = bandpass(x[max(0, i - 256):i + blk], fc[i] * .6, fc[i] * 1.8)[-len(x[i:i + blk]):]
    return y * env * vel
def purr(dur=1.5, vel=1.): t = t_(dur); n = lowpass(RNG.uniform(-1, 1, len(t)), 300); return n * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 24 * t))) * np.hanning(len(t)) * 2 * vel
def whoosh(dur=.5, f0=300, f1=2500, vel=1.): w = riser(dur, f0, f1); return w * np.hanning(len(w)) ** .5 * vel
def ting(f=2100, vel=1.): t = t_(1.0); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 5) * vel
def thunk(vel=1., f=160): t = t_(.3); return (np.sin(2 * np.pi * np.cumsum(f * (1 + np.exp(-t * 30))) / SR) * np.exp(-t * 18) + lowpass(RNG.uniform(-1, 1, len(t)), 1200) * np.exp(-t * 40) * .6) * vel
def tap(vel=1.): t = t_(.08); return bandpass(RNG.uniform(-1, 1, len(t)), 200, 2200) * np.exp(-t * 60) * vel
def scrape(dur=.35, vel=1.): t = t_(dur); n = bandpass(RNG.uniform(-1, 1, len(t)), 2500, 8000) * (0.6 + 0.4 * np.sin(2 * np.pi * 40 * t)); return n * np.hanning(len(t)) * vel
def swish(dur=.3, vel=1.): n = RNG.uniform(-1, 1, int(dur * SR)); return bandpass(n, 1500, 6000) * np.hanning(len(n)) * vel
def creak(dur=.6, vel=1.):
    t = t_(dur); f = 160 + 50 * np.sin(2 * np.pi * 2 * t); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (RNG.uniform(0, 1, len(t)) > .35)
    return bandpass(x.astype(float), 300, 2400) * np.hanning(len(t)) * .5 * vel
def cheer(dur=2.0, vel=1.): n = RNG.uniform(-1, 1, int(dur * SR)); env = np.minimum(1, t_(dur) * 6) * np.exp(-t_(dur) * 1.0); return bandpass(n, 400, 3500) * env * vel
def wind(dur, vel=1.): n = bandpass(RNG.uniform(-1, 1, int(dur * SR)), 250, 1200); m = .6 + .4 * np.sin(2 * np.pi * .25 * t_(dur)); return n * m * np.minimum(1, t_(dur) * 2) * vel
def flap(dur=.8, vel=1.): t = t_(dur); n = bandpass(RNG.uniform(-1, 1, len(t)), 400, 2000) * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * t)) ** 2; return n * np.hanning(len(t)) * vel
def pop(vel=1., f=900): t = t_(.12); return np.sin(2 * np.pi * np.cumsum(f * (1 + 2 * np.exp(-t * 60))) / SR) * np.exp(-t * 40) * vel

sfx.add(wind(DUR, .5), 0, .25)
sfx.add(meow(1., 480, .9, yawn=True), S['usando'] - .05, .7)                         # bocejo do gato no colo
sfx.add(whoosh(.8, 200, 2600), 1.6, .4)
sfx.add(whoosh(.35, 600, 4000, .9), A['A2'] - .2, .5); sfx.add(ting(1800, .7), A['A2'], .3)
for k in range(int((A['A4'] - A['A3']) / .25)): sfx.add(tap(.8), A['A3'] + k * .25, .4, pan=(-1) ** k * .2)   # passos do exército
sfx.add(purr(2.0, 1.), A['A4'] + .1, .6); sfx.add(meow(.8, 600, .45), S['muito'] - .05, .5)
for k in range(4): sfx.add(pop(.6, 900 + 120 * k), S['muito'] - .02 + k * .1, .3)
sfx.add(creak(.5, .5), A['A5'] + .1, .2); sfx.add(ting(1200, .6), S['múmia'] - .02, .25)
sfx.add(scrape(.3, 1.), S['raspava'] - .1, .55); sfx.add(scrape(.3, 1.), S['raspava'] + .25, .55)
sfx.add(meow(.8, 560, .45), A['A7'] + .5, .45); sfx.add(ting(2400, 1.), S['ponto'] - .03, .45)
for k in range(5): sfx.add(swish(.25, .9), S['mandou'] + .3 + k * .32, .35, pan=-.2 + .1 * k)
for k in range(int((A['A10'] - A['A9']) / .25)): sfx.add(tap(.8), A['A9'] + k * .25, .35, pan=(-1) ** k * .2)
for k, (f0, d) in enumerate([(520, .5), (640, .45), (450, .6)]): sfx.add(meow(.9, f0, d), A['A9'] + .3 + k * .55, .45, pan=(-1) ** k * .3)
sfx.add(meow(1.2, 600, .55), S['verdade'] - .05, .75)
for k in range(6): sfx.add(creak(.35, .5), A['A10'] + .2 + k * .18, .25, pan=-.4 + .15 * k)   # cordas dos arcos esticando
sfx.add(thunk(1., 110), S['travaram'] - .03, .6); sfx.add(ting(2600, .8), S['travaram'], .3)
sfx.add(purr(1.4, 1.), S['atirar'] - .05, .55)
sfx.add(boom(1.0)[:int(1.6 * SR)], S['resultado'] - .03, .7)
sfx.add(creak(1.2, 1.), S['caiu'] - .15, .6); sfx.add(thunk(1.2, 70), S['caiu'] + .5, .7)
sfx.add(flap(1.2, 1.), S['pérsia'] - .35, .5); sfx.add(cheer(2.0, .9), S['pérsia'] - .1, .5)
sfx.add(whoosh(.35, 500, 3000, .7), A['A13'] - .2, .4)
for k in range(6): sfx.add(scrape(.18, .4), A['A13'] + .4 + k * .4, .25)        # pena riscando o papiro
sfx.add(whoosh(1.2, 150, 2200), A['A14'], .4)
sfx.add(cheer(2.4, 1.), S['fama'] - .05, .6)
sfx.add(meow(.9, 420, .9, yawn=True), S['mexer'] - .05, .55); sfx.add(purr(1.0, .8), S['pata'], .4)
sfx.add(meow(1.2, 560, .5), S['gato2'] - .05, .8)
for k in range(5): sfx.add(meow(.7, 480 + 60 * k, .4), S['perderia'] + k * .17, .3, pan=-.5 + .25 * k)
sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
