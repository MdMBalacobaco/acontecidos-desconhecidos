"""EP01 v3 — trilha original + efeitos sintetizados (sem samples). Só escreve STEMS: work/music.wav e work/sfx.wav.
Mixagem: python3 ../../tools/mix.py voice/voice.wav work/music.wav work/sfx.wav  (níveis travados em 50 % da voz).
Trilha: polca medieval em Ré. Cresce com a multidão; vira mistério na hipótese; PARA em "Resultado"; volta com a banda;
para de novo em "parou"; depois de "proibiu a música" fica em silêncio (a piada); o alaúde provoca na pergunta final."""
import sys, os, json, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *  # reaproveitado de fisica-sj/tools/synth.py

HERE = os.path.dirname(os.path.abspath(__file__))
WD = json.load(open(os.path.join(HERE, 'work', 'words.json')))
DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
FPS = 30
norm = lambda w: re.sub(r'[^a-zà-ú]', '', w.lower())
def at(w, n=0):
    hits = [x['f'] for x in WD if norm(x['w']) == w]; return hits[min(n, len(hits) - 1)] / FPS
S = {w: at(w) for w in ['dançar', 'estrasburgo', 'tudo', 'mulher', 'dançou', 'por', 'dezenas', 'relatos', 'centenas', 'gente', 'avental', 'touca', 'vassoura',
                       'alguns', 'cair', 'cansaço', 'causa', 'fome', 'medo', 'juntos', 'mas', 'médicos', 'certeza', 'sangue', 'demais', 'mais', 'palco', 'músicos',
                       'resultado', 'banda', 'vivo', 'só', 'parou', 'proibiu', 'música', 'levou', 'santuário', 'entrava', 'fugia', 'praça']}
S.update(e0=at('e', 0), uma2=at('uma', 2), ate1=at('até', 1), e4=at('e', 4), a3=at('a', 3), a6=at('a', 6), e7=at('e', 7), danca0=at('dança', 0))
cut = lambda t: t - 2 / FPS
S3, S5, S6, SF, H1, H2, H3, H4, S7, S8, S9, S10, S11, S12, S13, S14, S15 = map(cut, [S['estrasburgo'], S['uma2'], S['gente'], S['alguns'], S['ate1'], S['fome'], S['medo'],
    S['juntos'], S['mas'], S['sangue'], S['e4'], S['a3'], S['resultado'], S['só'], S['a6'], S['levou'], S['e7']])

BPM = 138; B = 60 / BPM
PROG = [('D3', ['D4', 'F#4', 'A4']), ('A2', ['C#4', 'E4', 'A4']), ('D3', ['D4', 'F#4', 'A4']), ('A2', ['C#4', 'E4', 'A4']),
        ('G2', ['D4', 'G4', 'B4']), ('D3', ['D4', 'F#4', 'A4']), ('A2', ['C#4', 'E4', 'G4']), ('D3', ['D4', 'F#4', 'A4'])]
MEL = ['A4', 'B4', 'A4', 'F#4', 'E4', 'F#4', 'G4', 'E4', 'A4', 'B4', 'A4', 'F#4', 'E4', 'C#5', 'D5', 'D5',
       'B4', 'C#5', 'D5', 'B4', 'A4', 'F#4', 'A4', 'D5', 'E5', 'D5', 'C#5', 'B4', 'A4', 'G4', 'F#4', 'D4']
def shawm(f, dur, vel=1.):
    t = t_(dur); vib = 1 + .006 * np.sin(2 * np.pi * 5.5 * t) * np.clip(t * 4, 0, 1)
    ph = np.cumsum(2 * np.pi * f * vib / SR); x = np.zeros_like(t)
    for k in range(1, 14): x += np.sin(k * ph) / k ** 0.8
    return bandpass(x, 500, 3200) * .35 * adsr(len(t), .02, .05, .85, .05) * vel

def polka(t0, t1, layers):
    """polca de t0 a t1 com camadas em função do tempo"""
    tr = Track(DUR); beat = int(np.ceil(t0 / B)); t = beat * B
    while t < t1:
        bar, b4 = beat // 4, beat % 4; root, chord = PROG[bar % len(PROG)]; L = layers(t)
        if L.get('bass'): tr.add(bass(hz(root), B * .9, .9) * L['bass'], t, .55)
        if L.get('bass') and b4 in (1, 3): tr.add(bass(hz(root) * 1.5, B * .8, .7) * L['bass'], t, .4)
        if L.get('lute') and b4 in (1, 3):
            for k, n in enumerate(chord): tr.add(pluck(hz(n), B * 1.6, .6, .994) * L['lute'], t + k * .012, .26, pan=-.3)
        if L.get('lute') and b4 in (0, 2) and not L.get('bass'):
            for k, n in enumerate(chord): tr.add(pluck(hz(n), B, .5, .993) * L['lute'], t + k * B / 3, .3, pan=-.3)
        if L.get('drum'):
            if b4 in (0, 2): tr.add(tom(95, .9) * L['drum'], t, .5)
            else: tr.add(snare(.5) * L['drum'], t, .25, pan=.2)
        if L.get('hat'): tr.add(shaker(.8) * L['hat'], t + B / 2, .5, pan=.4)
        if L.get('shawm'):
            for half in (0, 1): tr.add(shawm(hz(MEL[(beat * 2 + half) % len(MEL)]), B / 2 * .95, .9) * L['shawm'], t + half * B / 2, .3, pan=.25)
        beat += 1; t = beat * B
    return reverb(tr.stereo(), .14, 1.4)

def layersA(t):
    if t < S3: return dict(lute=1, bass=1, drum=1, shawm=1, hat=.6)
    if t < S['dançou'] - .1: return dict(lute=.55)
    if t < S['dezenas']: return dict(lute=.8, bass=.6, drum=.6)
    if t < S['centenas']: return dict(lute=1, bass=1, drum=.8, shawm=.7, hat=.3)
    if t < H1: return dict(lute=1, bass=1, drum=1, shawm=1, hat=.6)
    if t < S7: return {}                                   # hipótese: só a atmosfera misteriosa
    if t < S8: return dict(lute=.7, bass=.7)
    if t < S['mais'] - .05: return dict(lute=.5, bass=.6)
    return dict(lute=1, bass=1, drum=1, shawm=1, hat=.7 if t > S['músicos'] else .4)
A = polka(0, S['resultado'] + .5, layersA)
A = tape_stop(A, S['resultado'] - .1, .45)                 # a música "desliga" em Resultado
Bt = polka(S['banda'] - .15, S['parou'] + .6, lambda t: dict(lute=1.1, bass=1.1, drum=1.15, shawm=1.1, hat=.8))
Bt = tape_stop(Bt, S['parou'] - .08, .5)                   # e desliga de novo em "parou"
extra = Track(DUR)
for n in ['D2', 'D3', 'A3', 'D4', 'F#4', 'A4']: extra.add(brass(hz(n), 1.4, 1.0), S['vivo'] - .02, .2)   # acorde em "vivo"
extra.add(kick(1.0), S['vivo'] - .02, .7)
dr = t_(S['banda'] - S['resultado'] + .3); drone = (np.sin(2 * np.pi * 73.4 * dr) + .5 * np.sin(2 * np.pi * 110 * dr)) * np.minimum(1, dr * 4) * np.minimum(1, (dr[-1] - dr) * 5)
extra.add(drone * .5, S['resultado'], .5)
# mistério (hipótese): pad em Ré menor + dedilhado lento
myst = pad([hz('D3'), hz('F3'), hz('A3')], S7 - H1 + .6, cutoff=1200, att=.5, rel=.6)
extra.add(myst, H1 - .05, .5)
for k, n in enumerate(['D4', 'F4', 'A4', 'C5', 'A4', 'F4', 'E4', 'D4', 'A3', 'D4']):
    extra.add(pluck(hz(n), 1.2, .4, .996), H1 + .1 + k * (S7 - H1 - .4) / 10, .28, pan=-.2)
# pergunta final: o alaúde volta provocando (sem bateria) e fecha com um floreio
for k, n in enumerate(['A4', 'B4', 'A4', 'F#4', 'E4', 'F#4', 'G4', 'E4', 'D4']):
    extra.add(pluck(hz(n), .5, .6, .994), S['entrava'] - .05 + k * B / 2, .32, pan=-.2)
for k, n in enumerate(['D4', 'F#4', 'A4', 'D5']): extra.add(pluck(hz(n), 1.2, .7, .995), S['praça'] + .55 + k * .07, .34)
music = A + Bt + reverb(extra.stereo(), .14, 1.4)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.35 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2

# ---------------- efeitos ----------------
sfx = Track(DUR)
def whoosh(dur=.5, f0=300, f1=2500, vel=1.): w = riser(dur, f0, f1); return w * np.hanning(len(w)) ** .5 * vel
def ting(f=2100, vel=1.): t = t_(1.0); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 5) * vel
def thunk(vel=1., f=160): t = t_(.3); return (np.sin(2 * np.pi * np.cumsum(f * (1 + np.exp(-t * 30))) / SR) * np.exp(-t * 18) + lowpass(RNG.uniform(-1, 1, len(t)), 1200) * np.exp(-t * 40) * .6) * vel
def creak(dur=.6, vel=1.):
    t = t_(dur); f = 180 + 60 * np.sin(2 * np.pi * 2.2 * t) + 25 * RNG.uniform(-1, 1, len(t)).cumsum() / 400
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (RNG.uniform(0, 1, len(t)) > .3)
    return bandpass(x.astype(float), 300, 2400) * np.hanning(len(t)) * .5 * vel
def pop(vel=1., f=900): t = t_(.12); return np.sin(2 * np.pi * np.cumsum(f * (1 + 2 * np.exp(-t * 60))) / SR) * np.exp(-t * 40) * vel
def boing(vel=1., f=220): t = t_(.6); ff = f * (1 + .35 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4)); return np.sin(2 * np.pi * np.cumsum(ff) / SR) * np.exp(-t * 4.5) * vel
def tap(vel=1.): t = t_(.08); return bandpass(RNG.uniform(-1, 1, len(t)), 200, 2200) * np.exp(-t * 60) * vel
def bubbles(dur, vel=1.):
    out = np.zeros(int(dur * SR))
    for i in range(int(dur * 14)):
        t0 = RNG.uniform(0, dur - .1); t = t_(.07); f = RNG.uniform(500, 1300) * (1 + 1.5 * t / .07)
        b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 50); i0 = int(t0 * SR); out[i0:i0 + len(b)] += b * (t0 / dur + .3)
    return out * vel
def swish(dur=.35, vel=1.): nn = RNG.uniform(-1, 1, int(dur * SR)); return bandpass(nn, 2500, 7000) * np.hanning(len(nn)) * vel
def crowd(dur, vel=1.):
    nn = lowpass(RNG.uniform(-1, 1, int(dur * SR)), 900); m = 1 + .3 * np.sin(2 * np.pi * .7 * t_(dur)) + .2 * np.sin(2 * np.pi * 1.9 * t_(dur))
    return bandpass(nn, 180, 900) * m * vel
def cheer(dur=2.0, vel=1.): nn = RNG.uniform(-1, 1, int(dur * SR)); env = np.minimum(1, t_(dur) * 6) * np.exp(-t_(dur) * 1.2); return bandpass(nn, 400, 3500) * env * vel
def sting(vel=1.):
    x = np.zeros(int(1.2 * SR))
    for n2 in ['D3', 'A3', 'D4', 'F4']: y = brass(hz(n2), .9, 1.); x[:len(y)] += y
    return x * vel
def slide_whistle(dur=.45, f0=1400, f1=300, vel=1.): t = t_(dur); f = np.geomspace(f0, f1, len(t)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.hanning(len(t)) ** .3 * vel
def growl(dur=.6, vel=1.): t = t_(dur); nn = lowpass(RNG.uniform(-1, 1, len(t)), 160) * (1 + .8 * np.sin(2 * np.pi * 7 * t)); return nn * np.hanning(len(t)) * 3 * vel
def wind(dur, vel=1.): nn = bandpass(RNG.uniform(-1, 1, int(dur * SR)), 300, 1400); m = .6 + .4 * np.sin(2 * np.pi * .3 * t_(dur)); return nn * m * np.minimum(1, t_(dur) * 2) * vel
def sigh(vel=1.): t = t_(1.0); nn = bandpass(RNG.uniform(-1, 1, len(t)), 300, 1800); return nn * np.exp(-t * 2.2) * np.minimum(1, t * 10) * vel
def bell(vel=1.):
    t = t_(2.0); x = np.zeros_like(t)
    for r, a in [(1, 1), (2.4, .5), (3.0, .35), (4.5, .2)]: x += a * np.sin(2 * np.pi * 330 * r * t) * np.exp(-t * (1.2 + r * .6))
    return x * vel

for a, b, v in [(0, S3, .5), (S['dezenas'] - .3, H1, .45), (H4, H4 + 2, .35), (S7, S11, .45), (S['banda'] - .2, S['parou'], .6)]: sfx.add(crowd(b - a, v), a, .5)
sfx.add(whoosh(.7, 200, 3000), .5, .5)
sfx.add(whoosh(.35, 600, 4000, .9), S3 - .2, .55); sfx.add(ting(1800, .8), S3, .35)
sfx.add(creak(.7, 1), S['mulher'] - .3, .5)
for k in range(int((S5 - S['dançou']) / .29)): sfx.add(tap(.8), S['dançou'] + k * .29, .45, pan=.1 * (-1) ** k)
for k in range(3): sfx.add(whoosh(.33, 300 + 300 * k, 2500 + 800 * k, .8), S['por'] - .05 + k * .33, .4)
for k in range(60): sfx.add(tap(.6), S['dezenas'] - .5 + k * (S['centenas'] - S['dezenas'] + 1.0) / 60, .22, pan=np.sin(k))   # gente chegando correndo
sfx.add(whoosh(.9, 150, 2600), S['centenas'] - .1, .5)
sfx.add(whoosh(.3, 500, 3000, .7), S6 - .15, .4)
sfx.add(boing(.9, 180), S['avental'] - .03, .45); sfx.add(ting(2400, .8), S['touca'] - .03, .35)
for k in range(4): sfx.add(swish(.3, .9), S['vassoura'] - .05 + k * .42, .45, pan=.3)
sfx.add(slide_whistle(.4), S['cair'] - .15, .4); sfx.add(thunk(1.0, 90), S['cair'] + .22, .7)
for k in range(4): sfx.add(ting(2600 + 300 * k, .5), S['cair'] + .35 + k * .18, .2, pan=.4 * (-1) ** k)
sfx.add(whoosh(.4, 300, 1800, .7), H1 - .2, .35)
sfx.add(boing(.7, 300), S['causa'] - .1, .3); sfx.add(boing(.7, 340), S['causa'] + .03, .3)
sfx.add(growl(.7, 1), S['fome'] - .02, .7)
sfx.add(lowhit := boom(1.0)[:int(1.4 * SR)], S['medo'] - .03, .55)
sfx.add(whoosh(1.2, 150, 2200), H4, .4)
sfx.add(whoosh(.3, 400, 2600, .7), S7 - .15, .4); sfx.add(ting(3000, .7), S['médicos'], .3); sfx.add(thunk(1.0, 120), S['certeza'] - .02, .6)
sfx.add(bubbles(S['demais'] - S8 + .1, 1.0), S8, .55); sfx.add(pop(1.0, 500), S['demais'] - .02, .9); sfx.add(thunk(.8, 90), S['demais'] - .02, .5)
sfx.add(sting(1.0), S['mais'] - .03, .5); sfx.add(boing(1.0, 260), S['danca0'] - .03, .45)
sfx.add(whoosh(.35, 300, 2000, .8), S10 - .15, .4)
build_f = lambda f: np.clip((f - (S10 * FPS + 4)) / ((S['músicos'] * FPS - 2) - (S10 * FPS + 4)), 0, 1) * .95
for o in [0] * 6 + [1 + i * .6 for i in range(7)] + [5.5, 6, 6.4, 6.8, 7.5, 7.5, 8, 8]:
    for f in range(int(S10 * FPS), int(S['músicos'] * FPS) + 10):
        if build_f(f) * 10 - o >= .17: sfx.add(thunk(.7, 140 + 20 * (o % 3)), f / FPS, .3, pan=RNG.uniform(-.4, .4)); break
for i in (0, 1):
    for f in range(int(S10 * FPS), int(S['músicos'] * FPS) - 8):
        if (f + i * 5) % 12 == 3: sfx.add(thunk(.6, 260), f / FPS, .25, pan=-.3 + .6 * i)
for i in range(3): sfx.add(boing(.8, 200 + 40 * i), S['músicos'] + (-6 + i * 3 + 5) / FPS, .35, pan=-.3 + .3 * i)
sfx.add(boom(1.0)[:int(1.6 * SR)], S['resultado'] - .03, .7); sfx.add(whoosh(.4, 300, 3000, .8), S11 - .2, .4); sfx.add(whoosh(1.2, 150, 2200), S11 + .2, .35)
sfx.add(cheer(2.2, 1.0), S['vivo'] - .05, .6); sfx.add(ting(1600, 1), S['vivo'] - .02, .3)
sfx.add(sigh(1.0), S['parou'], .6); sfx.add(wind(S15 - S['parou'], 1), S['parou'], .35)
for k in range(3): sfx.add(thunk(1.0, 300), S['proibiu'] + (-8 + 9 * (k + .3)) / FPS, .55)   # martelo pregando a placa
sfx.add(sigh(.8), S['música'] + .1, .4)
sfx.add(whoosh(.4, 300, 2000, .7), S14 - .2, .35); sfx.add(creak(S15 - S14, .6), S14, .3)
for k in range(3): sfx.add(bell(1.0), S['santuário'] - .03 + k * .55, .45)
sfx.add(pop(.8, 700), S['fugia'] - .05, .4)
sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
with open(os.path.join(HERE, 'work', 'cues.md'), 'w') as f: f.write('# Cues EP01 v3\n' + '\n'.join(f'- {k}: {v:.2f} s' for k, v in sorted(S.items(), key=lambda x: x[1])) + '\n')
print('stems:', round(len(music) / SR, 2), 's')
