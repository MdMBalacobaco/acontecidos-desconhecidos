"""EP01 — trilha original + efeitos sintetizados (sem samples). Só escreve STEMS: work/music.wav e work/sfx.wav.
Mixagem: python3 ../../tools/mix.py voice/voice.wav work/music.wav work/sfx.wav  (níveis travados em 50 % da voz).
Trilha: polca medieval em Ré (alaúde dedilhado + tambor + charamela). Cresce com a multidão, PARA em "Resultado",
fica um zumbido grave e volta com tudo em "banda"; acorde final em "vivo"."""
import sys, os, json, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *  # reaproveitado de fisica-sj/tools/synth.py

HERE = os.path.dirname(os.path.abspath(__file__))
WD = json.load(open(os.path.join(HERE, 'work', 'words.json')))
DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
FPS = 30
def at(w, n=0):
    hits = [x['f'] for x in WD if re.sub(r'[^a-zà-ú]', '', x['w'].lower()) == w]; return hits[min(n, len(hits) - 1)]
F = dict(foi=at('foi'), mulher=at('mulher'), saiu=at('saiu'), dancou=at('dançou'), por=at('por'), logo=at('logo'), dezenas=at('dezenas'), centenas=at('centenas'),
         gente=at('gente'), avental=at('avental'), touca=at('touca'), vassoura=at('vassoura'), os=at('os'), examinaram=at('examinaram'), veredito=at('veredito'),
         sangue=at('sangue'), demais=at('demais'), e4=at('e', 4), mais=at('mais'), danca2=at('dança'), a2=at('a', 2), musicos=at('músicos'), resultado=at('resultado'),
         banda=at('banda'), vivo=at('vivo'), parar1=at('e', 1), uma1=at('uma', 1))
S = {k: v / FPS for k, v in F.items()}
S3, S4, S6, S7, S8, S9, S10, S11 = [(x - d) / FPS for x, d in [(F['foi'], 2), (F['uma1'], 3), (F['gente'], 2), (F['os'], 2), (F['sangue'], 2), (F['e4'], 2), (F['a2'], 2), (F['resultado'], 2)]]

# ---------------- música ----------------
BPM = 138; B = 60 / BPM
mus = Track(DUR)
PROG = [('D3', ['D4', 'F#4', 'A4']), ('A2', ['C#4', 'E4', 'A4']), ('D3', ['D4', 'F#4', 'A4']), ('A2', ['C#4', 'E4', 'A4']),
        ('G2', ['D4', 'G4', 'B4']), ('D3', ['D4', 'F#4', 'A4']), ('A2', ['C#4', 'E4', 'G4']), ('D3', ['D4', 'F#4', 'A4'])]
MEL = ['A4', 'B4', 'A4', 'F#4', 'E4', 'F#4', 'G4', 'E4', 'A4', 'B4', 'A4', 'F#4', 'E4', 'C#5', 'D5', 'D5',
       'B4', 'C#5', 'D5', 'B4', 'A4', 'F#4', 'A4', 'D5', 'E5', 'D5', 'C#5', 'B4', 'A4', 'G4', 'F#4', 'D4']
def shawm(f, dur, vel=1.):  # charamela: dente-de-serra nasal com vibrato
    t = t_(dur); vib = 1 + .006 * np.sin(2 * np.pi * 5.5 * t) * np.clip(t * 4, 0, 1)
    ph = np.cumsum(2 * np.pi * f * vib / SR); x = np.zeros_like(t)
    for k in range(1, 14): x += np.sin(k * ph) / k ** 0.8
    x = bandpass(x, 500, 3200)
    return x * .35 * adsr(len(t), .02, .05, .85, .05) * vel
def layers(t):
    """intensidade por camada no instante t (s): lute, bass, drum, shawm, hats"""
    if t < S3: return dict(lute=1, bass=1, drum=1, shawm=1, hat=.6)
    if t < S['dancou'] - .1: return dict(lute=.55, bass=0, drum=0, shawm=0, hat=0)
    if t < S['dezenas']: return dict(lute=.8, bass=.6, drum=.6, shawm=0, hat=0)
    if t < S['centenas']: return dict(lute=1, bass=1, drum=.8, shawm=.7, hat=.3)
    if t < S8: return dict(lute=1, bass=1, drum=1, shawm=1, hat=.6)
    if t < S9: return dict(lute=.5, bass=.6, drum=.3, shawm=0, hat=0)     # inserto do frasco: só borbulha
    if t < S['mais'] - .05: return dict(lute=.6, bass=.6, drum=0, shawm=0, hat=0)
    if t < S['resultado'] - .1: return dict(lute=1, bass=1, drum=1, shawm=1, hat=.7 if t > S['musicos'] else .4)
    if t < S['banda'] - .15: return dict(lute=0, bass=0, drum=0, shawm=0, hat=0)
    return dict(lute=1.1, bass=1.1, drum=1.15, shawm=1.1, hat=.8)
END = S['vivo'] + .02
beat = 0; t = 0.0
while t < END:
    bar, b4 = beat // 4, beat % 4
    root, chord = PROG[bar % len(PROG)]; L = layers(t)
    if L['bass']: mus.add(bass(hz(root), B * .9, .9) * L['bass'], t, .55)
    if L['bass'] and b4 in (1, 3): mus.add(bass(hz(root) * 1.5, B * .8, .7) * L['bass'], t, .4)
    if L['lute'] and b4 in (1, 3):
        for k, n in enumerate(chord): mus.add(pluck(hz(n), B * 1.6, .6, .994) * L['lute'], t + k * .012, .26, pan=-.3)
    if L['lute'] and b4 in (0, 2) and L['bass'] == 0:  # alaúde sozinho: arpejo
        for k, n in enumerate(chord): mus.add(pluck(hz(n), B, .5, .993) * L['lute'], t + k * B / 3, .3, pan=-.3)
    if L['drum']:
        if b4 in (0, 2): mus.add(tom(95, .9) * L['drum'], t, .5)
        else: mus.add(snare(.5) * L['drum'], t, .25, pan=.2)
        mus.add(tom(140, .5) * L['drum'], t + B / 2, .22 * (b4 == 3), pan=.2)
    if L['hat']: mus.add(shaker(.8) * L['hat'], t + B / 2, .5, pan=.4)
    if L['shawm']:
        for half in (0, 1):
            n = MEL[(beat * 2 + half) % len(MEL)]
            mus.add(shawm(hz(n), B / 2 * .95, .9) * L['shawm'], t + half * B / 2, .3, pan=.25)
    beat += 1; t = beat * B
# acorde final em "vivo" + zumbido grave depois de "Resultado"
for n in ['D2', 'D3', 'A3', 'D4', 'F#4', 'A4']: mus.add(brass(hz(n), 1.6, 1.0), S['vivo'] - .02, .22)
mus.add(kick(1.0), S['vivo'] - .02, .7); mus.add(tom(80, 1), S['vivo'] - .02, .6)
dr = t_(S['banda'] - S['resultado'] + .4); drone = (np.sin(2 * np.pi * 73.4 * dr) + .5 * np.sin(2 * np.pi * 110 * dr)) * np.minimum(1, dr * 4) * np.minimum(1, (dr[-1] - dr) * 5)
music = reverb(mus.stereo(), .14, 1.4)
music = tape_stop(music, S['resultado'] - .1, .45)  # a música "desliga" em Resultado
# volta em "banda": a tape_stop zerou o resto; recria a partir da banda
re_mus = Track(DUR)
re_mus.add(drone * .5, S['resultado'], .5)
beat = int(np.ceil((S['banda'] - .15) / B)); t = S['banda'] - .15
while t < END:
    bar, b4 = beat // 4, beat % 4; root, chord = PROG[bar % len(PROG)]
    re_mus.add(bass(hz(root), B * .9, 1), t, .6); re_mus.add(tom(95, 1), t, .55)
    for k, n in enumerate(chord): re_mus.add(pluck(hz(n), B * 1.6, .6, .994), t + k * .012, .3, pan=-.3)
    for half in (0, 1): re_mus.add(shawm(hz(MEL[(beat * 2 + half) % len(MEL)]), B / 2 * .95, 1), t + half * B / 2, .32, pan=.25)
    beat += 1; t += B
for n in ['D2', 'D3', 'A3', 'D4', 'F#4', 'A4']: re_mus.add(brass(hz(n), 1.6, 1.0), S['vivo'] - .02, .22)
re_mus.add(kick(1.0), S['vivo'] - .02, .7)
music = music + reverb(re_mus.stereo(), .14, 1.4)
dr2 = np.arange(len(music)) / SR
music[:, :] *= np.minimum(1, dr2[:, None] * 30)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
fade = int(.35 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2

# ---------------- efeitos ----------------
sfx = Track(DUR)
def whoosh(dur=.5, f0=300, f1=2500, vel=1.):
    w = riser(dur, f0, f1); return w * np.hanning(len(w)) ** .5 * vel
def ting(f=2100, vel=1.): t = t_(1.0); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 5) * vel
def thunk(vel=1., f=160): t = t_(.3); return (np.sin(2 * np.pi * np.cumsum(f * (1 + np.exp(-t * 30))) / SR) * np.exp(-t * 18) + lowpass(RNG.uniform(-1, 1, len(t)), 1200) * np.exp(-t * 40) * .6) * vel
def creak(dur=.6, vel=1.):
    t = t_(dur); f = 180 + 60 * np.sin(2 * np.pi * 2.2 * t) + 25 * RNG.uniform(-1, 1, len(t)).cumsum() / 400
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (RNG.uniform(0, 1, len(t)) > .3)
    return bandpass(x.astype(float), 300, 2400) * np.hanning(len(t)) * .5 * vel
def pop(vel=1., f=900): t = t_(.12); return np.sin(2 * np.pi * np.cumsum(f * (1 + 2 * np.exp(-t * 60))) / SR) * np.exp(-t * 40) * vel
def boing(vel=1., f=220):
    t = t_(.6); ff = f * (1 + .35 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4)); return np.sin(2 * np.pi * np.cumsum(ff) / SR) * np.exp(-t * 4.5) * vel
def tap(vel=1.): t = t_(.08); return bandpass(RNG.uniform(-1, 1, len(t)), 200, 2200) * np.exp(-t * 60) * vel
def bubbles(dur, vel=1.):
    out = np.zeros(int(dur * SR))
    for i in range(int(dur * 14)):
        t0 = RNG.uniform(0, dur - .1); t = t_(.07); f = RNG.uniform(500, 1300) * (1 + 1.5 * t / .07)
        b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 50); i0 = int(t0 * SR); out[i0:i0 + len(b)] += b * (t0 / dur + .3)
    return out * vel
def swish(dur=.35, vel=1.): n = RNG.uniform(-1, 1, int(dur * SR)); return bandpass(n, 2500, 7000) * np.hanning(len(n)) * vel
def crowd(dur, vel=1.):  # murmúrio + palmas difusas
    n = lowpass(RNG.uniform(-1, 1, int(dur * SR)), 900); m = 1 + .3 * np.sin(2 * np.pi * .7 * t_(dur)) + .2 * np.sin(2 * np.pi * 1.9 * t_(dur))
    return bandpass(n, 180, 900) * m * vel
def cheer(dur=2.0, vel=1.): n = RNG.uniform(-1, 1, int(dur * SR)); env = np.minimum(1, t_(dur) * 6) * np.exp(-t_(dur) * 1.2); return bandpass(n, 400, 3500) * env * vel
def sting(vel=1.):
    x = np.zeros(int(1.2 * SR))
    for n2 in ['D3', 'A3', 'D4', 'F4']: y = brass(hz(n2), .9, 1.); x[:len(y)] += y
    return x * vel
def lowhit(vel=1.): return boom(vel)[:int(1.6 * SR)]

# multidão (só onde há gente)
for a, b, v in [(0, S3, .5), (S['dezenas'] / 1 - .2, S8, .45), (S9, S['resultado'], .5), (S['banda'] - .2, DUR, .6)]: sfx.add(crowd(b - a, v), a, .5)
sfx.add(whoosh(.7, 200, 3000), .9, .5)                                     # grua subindo
sfx.add(whoosh(.35, 600, 4000, .9), S3 - .2, .55); sfx.add(ting(1800, .8), S3, .35)     # flash: volta no tempo
sfx.add(creak(.7, 1), (F['mulher'] - 10) / FPS, .5)                      # porta range
for k in range(int((S['logo'] - S['dancou']) / .29)): sfx.add(tap(.8), S['dancou'] + k * .29, .45, pan=.1 * (-1) ** k)  # passos dela sozinha
for k in range(3): sfx.add(whoosh(.33, 300 + 300 * k, 2500 + 800 * k, .8), S['por'] - .05 + k * .33, .4)  # dias passando
sfx.add(ting(2600, .6), S['por'] + 1.0, .3)
for k in range(28): sfx.add(pop(.7, 700 + 25 * k), (F['dezenas'] - 14 + k * .7) / FPS, .28, pan=np.sin(k))       # dezenas
for k in range(50): sfx.add(pop(.5, 900 + 9 * k), (F['centenas'] - 10 + k * .5) / FPS, .18, pan=np.cos(k))    # centenas
sfx.add(whoosh(.9, 150, 2600), S['centenas'] - .1, .5)
sfx.add(whoosh(.3, 500, 3000, .7), S6 - .15, .4)
sfx.add(boing(.9, 180), S['avental'] - .03, .45); sfx.add(ting(2400, .8), S['touca'] - .03, .35)
for k in range(4): sfx.add(swish(.3, .9), S['vassoura'] - .05 + k * .42, .45, pan=.3)
sfx.add(whoosh(.3, 400, 2600, .7), S7 - .15, .4)
sfx.add(ting(3000, .7), S['examinaram'], .3)
sfx.add(thunk(1.0, 120), S['veredito'] - .02, .6)
sfx.add(bubbles(S['demais'] - S8 + .1, 1.0), S8, .55)
sfx.add(pop(1.0, 500), S['demais'] - .02, .9); sfx.add(thunk(.8, 90), S['demais'] - .02, .5)
sfx.add(sting(1.0), S['mais'] - .03, .5); sfx.add(boing(1.0, 260), S['danca2'] - .03, .45)
sfx.add(whoosh(.35, 300, 2000, .8), S10 - .15, .4)
# palco: peças pousando + martelos
build_f = lambda f: np.clip((f - (F['a2'] - 2 + 4)) / ((F['musicos'] - 2) - (F['a2'] - 2 + 4)), 0, 1) * .95
orders = [0] * 6 + [1 + i * .6 for i in range(7)] + [5.5, 6, 6.4, 6.8, 7.5, 7.5, 8, 8]
for o in orders:
    for f in range(F['a2'], F['musicos'] + 10):
        if build_f(f) * 10 - o >= .17: sfx.add(thunk(.7, 140 + 20 * (o % 3)), f / FPS, .3, pan=RNG.uniform(-.4, .4)); break
for i in (0, 1):
    for f in range(F['a2'] - 2, F['musicos'] + 10):
        if (f + i * 5) % 12 == 3: sfx.add(thunk(.6, 260), f / FPS, .25, pan=-.3 + .6 * i)
for i in range(3): sfx.add(boing(.8, 200 + 40 * i), (F['musicos'] - 6 + i * 3 + 5) / FPS, .35, pan=-.3 + .3 * i)
sfx.add(lowhit(1.0), S['resultado'] - .03, .7); sfx.add(whoosh(.4, 300, 3000, .8), S11 - .2, .4)
sfx.add(whoosh(1.2, 150, 2200), S11 + .2, .35)
sfx.add(cheer(2.2, 1.0), S['vivo'] - .05, .6); sfx.add(ting(1600, 1), S['vivo'] - .02, .3)
sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
os.makedirs(os.path.join(HERE, 'work'), exist_ok=True)
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
with open(os.path.join(HERE, 'work', 'cues.md'), 'w') as f:
    f.write('# Cues EP01\n' + '\n'.join(f'- {k}: quadro {v} ({v / FPS:.2f} s)' for k, v in F.items()) + '\n')
print('stems:', round(len(music) / SR, 2), 's')
