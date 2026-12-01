"""EP04 — trilha leve e constante (marchinha cômica de banda militar) + efeitos pontuais nas ações e piadas.
Só escreve STEMS; a mix fica com tools/mix.py (música −12 dB, efeitos −9 dB, picos ≤ 0,5 × voz).
Efeitos: rajada (fumacinha), apito de deslize nos "passarinhos", freada, sino do telefone, grilo do exército de 3,
clac + mola da arma travada, trombone triste (hora H, rabo entre as pernas), carimbo dos planos, vupt do emu,
passarinhos de tontura, pancada do "Voltaram", caixas, ricochetes, passos de tanque, carimbo NÃO, canário e brilho da piscadela."""
import sys, os, json, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
WD = json.load(open(os.path.join(HERE, 'work', 'words.json'))); DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
norm = lambda w: re.sub(r'[^a-zà-ú]', '', w.lower())
def at(w, n=0): h = [x['f'] for x in WD if norm(x['w']) == w]; return h[min(n, len(h) - 1)] / 30
S = {w: at(w) for w in ['metros', 'fazendeiros', 'soldados', 'metralhadoras', 'primeira', 'travou', 'plano', 'caminhão', 'só', 'zigue' if False else 'cinquenta', 'muita', 'resultado',
                        'uma', 'rabo', 'pernas', 'voltaram', 'balas', 'tiros', 'elogiou', 'aguentavam', 'tanque', 'guerra', 'chamaram', 'vezes', 'nunca', 'grande']}
S.update(pass0=at('passarinhos', 0), pass3=at('passarinho', 1), mais0=at('mais', 0), h=[x['f'] for x in WD if re.match(r'^H\.?$', x['w'])][0] / 30)

# ---------------- trilha: marchinha de banda (tuba, caixa leve, glockenspiel), volume constante ----------------
BPM = 118; B = 60 / BPM; mus = Track(DUR)
CH = [('F2', ['A4', 'C5', 'F5']), ('C2', ['G4', 'C5', 'E5']), ('C2', ['G4', 'Bb4', 'E5']), ('F2', ['A4', 'C5', 'F5']),
      ('Bb1', ['Bb4', 'D5', 'F5']), ('F2', ['A4', 'C5', 'F5']), ('C2', ['G4', 'Bb4', 'E5']), ('F2', ['F4', 'A4', 'C5'])]
MEL = ['C5', 'A4', 'C5', 'F5', 'E5', 'G5', 'E5', 'C5', 'Bb4', 'G4', 'Bb4', 'E5', 'F5', 'C5', 'A4', 'F4']
def tuba(f, dur, vel=1.):
    t = t_(dur); x = (np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t) + .25 * np.sin(6 * np.pi * f * t)) * np.minimum(1, t / .02) * np.exp(-t * 3.2)
    return lowpass(x, 900) * vel
beat, t = 0, 0.0
while t < DUR + 1:
    bar, b2 = beat // 2, beat % 2; root, chord = CH[bar % len(CH)]
    mus.add(tuba(hz(root) * (1 if b2 == 0 else 1.5), B * .8, .9), t, .5)                      # oom (tônica) - pah (quinta)
    for n in chord: mus.add(epiano(hz(n), B * .35, .5), t + B / 2, .12, pan=-.2)            # contratempo
    mus.add(snare(.22), t + B / 2, .07, pan=.15); mus.add(hat(.4), t, .08, pan=.3)
    if beat % 2 == 0: mus.add(marimba(hz(MEL[(beat // 2) % len(MEL)]) * 2, B * .9, .7), t, .16, pan=.25)   # glockenspiel
    beat += 1; t = beat * B
music = reverb(mus.stereo(), .1, 1.0)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2

# ---------------- efeitos ----------------
sfx = Track(DUR)
def rat(vel=1.): t = t_(.07); return (bandpass(RNG.uniform(-1, 1, len(t)), 300, 3000) * np.exp(-t * 60) + np.sin(2 * np.pi * 120 * t) * np.exp(-t * 50) * .6) * vel
def slide(f0, f1, dur, vel=1.): t = t_(dur); f = f0 * (f1 / f0) ** (t / dur); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .05) * vel
def skid(vel=1.): t = t_(.45); return bandpass(RNG.uniform(-1, 1, len(t)), 1800, 4200) * np.exp(-t * 5) * vel
def bell_ring(dur=.9, vel=1.): t = t_(dur); return sum(np.sin(2 * np.pi * f * t) for f in (1500, 2240, 3010)) / 3 * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 18 * t))) * np.exp(-t * 1.5) * vel
def cricket(vel=1.): t = t_(.6); return np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 30 * t) > 0) * (t % .3 < .18) * vel * .5
def clack(vel=1.): t = t_(.12); return (bandpass(RNG.uniform(-1, 1, len(t)), 1500, 6000) * np.exp(-t * 70) + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 60) * .5) * vel
def boing(vel=1.): t = t_(.6); f = 180 + 120 * np.sin(2 * np.pi * 11 * t) * np.exp(-t * 4); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) * vel
def trombone(notes, vel=1.):
    out = []
    for i, (n_, d) in enumerate(notes):
        t = t_(d); f = hz(n_) * (1 + .02 * np.sin(2 * np.pi * 6 * t) * (t > d * .5)); out.append(lowpass(saw(f, t, 12), 1400) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .06))
    return np.concatenate(out) * vel * .5
def stamp(vel=1.): t = t_(.25); return (np.sin(2 * np.pi * 160 * t) * np.exp(-t * 30) + bandpass(RNG.uniform(-1, 1, len(t)), 400, 3000) * np.exp(-t * 50) * .7) * vel
def whoosh(dur=.5, vel=1.): t = t_(dur); x = bandpass(RNG.uniform(-1, 1, len(t)), 600, 5000); return x * np.sin(np.pi * t / dur) ** 2 * vel
def tweet(vel=1.): t = t_(.12); f = 3200 + 1400 * np.sin(2 * np.pi * 14 * t); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .12) * vel
def thud(vel=1.): t = t_(.3); return (np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 20)) * t) * np.exp(-t * 14) + lowpass(RNG.uniform(-1, 1, len(t)), 600) * np.exp(-t * 25) * .5) * vel
def ping(vel=1., f=2600): t = t_(.35); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 1.5 * t)) * np.exp(-t * 12) * vel
def sparkle(vel=1.): t = t_(.6); return sum(np.sin(2 * np.pi * f * t) * np.exp(-(t - d) ** 2 / .002) for f, d in [(2640, .05), (3520, .15), (4400, .25)]) * vel
# rajada do quadro 0 (já em ação)
for k in range(14): sfx.add(rat(.7 + .3 * (k % 2)), .12 + k * .09, .32, pan=-.2)
sfx.add(slide(500, 1400, .5, .7), S['pass0'] - .05, .3); sfx.add(skid(.8), S['pass0'] - .5, .35)
sfx.add(slide(400, 1300, .7, .6), S['metros'] - .5, .25)
sfx.add(bell_ring(1.1, .8), S['fazendeiros'] - .1, .3, pan=.2)
sfx.add(cricket(.8), S['soldados'] + .2, .3, pan=.3)
sfx.add(stamp(.9), S['primeira'], .45)
sfx.add(clack(1.), S['travou'] - .02, .55); sfx.add(boing(.8), S['travou'] + .1, .35)
sfx.add(trombone([('C4', .22), ('B3', .22), ('Bb3', .22), ('A3', .6)], .9), S['h'] - .1, .4)
sfx.add(stamp(.9), S['plano'], .45)
sfx.add(whoosh(.55, 1.), S['cinquenta'] - .1, .4, pan=.3)
for k in range(10): sfx.add(rat(.7), S['muita'] + k * .1, .28, pan=-.25)
for k in range(4): sfx.add(tweet(.8), S['resultado'] + .1 + k * .16, .3, pan=(-1) ** k * .3)
sfx.add(trombone([('G3', .25), ('F#3', .25), ('F3', .25), ('E3', .7)], .9), S['rabo'] - .1, .4)
sfx.add(boom(1.), S['voltaram'] - .03, .6)
for k in range(5): sfx.add(thud(.8), S['voltaram'] + .8 + k * .3, .35)
sfx.add(ping(.8, 1760), S['tiros'], .25)
sfx.add(sparkle(.7), S['elogiou'] + .1, .3)
for k in range(6): sfx.add(ping(.7, 2400 + 300 * (k % 3)), S['aguentavam'] + k * .27, .3, pan=(-1) ** k * .4)
sfx.add(thud(1.), S['tanque'] - .02, .55); sfx.add(thud(.8), S['guerra'] - .02, .45)
for k, tt in enumerate([S['chamaram'], S['mais0'], S['vezes']]): sfx.add(bell_ring(.4, .7), tt - .05, .28, pan=.2)
sfx.add(stamp(1.), S['nunca'] - .03, .55)
for k in range(3): sfx.add(tweet(.9), S['pass3'] - .4 + k * .14, .3, pan=.3)
sfx.add(slide(900, 1800, .25, .5), S['pass3'] + .05, .2)
sfx.add(sparkle(.8), S['grande'] - .02, .3)
sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
