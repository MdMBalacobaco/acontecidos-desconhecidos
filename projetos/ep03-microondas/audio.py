"""EP03 — trilha leve e constante + efeitos pontuais (regras novas). Só escreve STEMS; mix: tools/mix.py (música −12 dB, efeitos −9 dB).
Trilha: swing leve anos 1940 em Fá (piano elétrico nos contratempos, contrabaixo andando, chimbal suave), volume constante do início ao fim.
Efeitos só em ações e viradas: ding, moedas, gotejar do doce, pipoca, ovo, ding do forno, baque da máquina, sininho da escola, carimbo, notas."""
import sys, os, json, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
WD = json.load(open(os.path.join(HERE, 'work', 'words.json'))); DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
norm = lambda w: re.sub(r'[^a-zà-ú]', '', w.lower())
def at(w, n=0): h = [x['f'] for x in WD if norm(x['w']) == w]; return h[min(n, len(h) - 1)] / 30
S = {w: at(w) for w in ['bilhões', 'estados', 'derreteu', 'estourou', 'explodiu', 'forno', 'pesava', 'quilos', 'detalhe', 'patente', 'recebeu', 'você', 'aprendeu']}
S.update(dois0=at('dois', 0), dois2=at('dois', 2))

# ---------------- trilha: swing leve, constante ----------------
BPM = 112; B = 60 / BPM; mus = Track(DUR)
CH = [('F2', ['A3', 'C4', 'E4']), ('D2', ['F3', 'A3', 'C4']), ('G2', ['Bb3', 'D4', 'F4']), ('C2', ['Bb3', 'E4', 'G4'])]
WALK = {'F2': ['F2', 'A2', 'C3', 'D3'], 'D2': ['D2', 'F2', 'A2', 'C3'], 'G2': ['G2', 'Bb2', 'D3', 'E3'], 'C2': ['C2', 'E2', 'G2', 'Bb2']}
beat, t = 0, 0.0
while t < DUR + 1:
    bar, b4 = beat // 4, beat % 4; root, chord = CH[bar % 4]
    mus.add(bass(hz(WALK[root][b4]), B * .9, .75, drive=1.2), t, .5)
    sw = B * 2 / 3                                   # colcheia "suingada"
    if b4 in (1, 3):
        for n in chord: mus.add(epiano(hz(n), B * .6, .55), t + sw, .18, pan=-.15)
    mus.add(hat(.5), t, .18, pan=.3); mus.add(hat(.35), t + sw, .14, pan=.3)
    if b4 in (1, 3): mus.add(snare(.18), t, .08, pan=.1)
    beat += 1; t = beat * B
music = reverb(mus.stereo(), .12, 1.2)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.05 * SR)] *= np.linspace(0, 1, int(.05 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2

# ---------------- efeitos pontuais ----------------
sfx = Track(DUR)
def ding(f=1760, vel=1.): t = t_(1.2); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * f * 2.01 * t)) * np.exp(-t * 3.5) * vel
def coin(vel=1.): t = t_(.5); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(3200, 9), (4100, 12), (5300, 15)]) * vel * .5
def drip(vel=1.): t = t_(.15); f = 900 * (1 + 1.2 * np.exp(-t * 40)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * vel
def pop(vel=1., f=900): t = t_(.1); return np.sin(2 * np.pi * np.cumsum(f * (1 + 2 * np.exp(-t * 60))) / SR) * np.exp(-t * 45) * vel + bandpass(RNG.uniform(-1, 1, len(t)), 1500, 6000) * np.exp(-t * 80) * .4 * vel
def splat(vel=1.): t = t_(.35); n = lowpass(RNG.uniform(-1, 1, len(t)), 1800) * np.exp(-t * 14); return (n + np.sin(2 * np.pi * 140 * t) * np.exp(-t * 20) * .6) * vel
def thump(vel=1.): t = t_(.6); f = 55 + 80 * np.exp(-t * 18); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6) + lowpass(RNG.uniform(-1, 1, len(t)), 500) * np.exp(-t * 12) * .5) * vel
def stamp(vel=1.): t = t_(.25); return (np.sin(2 * np.pi * 180 * t) * np.exp(-t * 30) + bandpass(RNG.uniform(-1, 1, len(t)), 400, 3000) * np.exp(-t * 50) * .7) * vel
def rustle(dur=.4, vel=1.): nn = bandpass(RNG.uniform(-1, 1, int(dur * SR)), 2000, 7000); return nn * np.hanning(len(nn)) * vel
def bell(vel=1.): t = t_(1.5); return sum(a * np.sin(2 * np.pi * 880 * r * t) * np.exp(-t * (2 + r)) for r, a in [(1, 1), (2.4, .4), (3, .25)]) * vel
sfx.add(ding(1760, .9), 0.15, .45)                                   # o micro-ondas apita no gancho
sfx.add(coin(1.), S['dois0'] - .02, .5); sfx.add(coin(.7), S['dois0'] + .12, .35)
for k in range(3): sfx.add(drip(.8), S['derreteu'] + .15 + k * .32, .35)
for k in range(14): sfx.add(pop(.9, 700 + 60 * (k % 6)), S['estourou'] - .03 + k * .06 + .02 * np.sin(k), .35, pan=np.sin(k) * .5)
sfx.add(splat(1.), S['explodiu'] - .02, .6)
sfx.add(ding(1568, 1.), S['forno'] - .02, .45)
sfx.add(thump(1.), S['quilos'] - .03, .7)
sfx.add(bell(.8), S['detalhe'] - .05, .35)
sfx.add(stamp(1.), S['patente'] - .03, .6)
sfx.add(rustle(.45, 1.), S['recebeu'] + .1, .4); sfx.add(coin(.8), S['dois2'] - .02, .45)
sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
