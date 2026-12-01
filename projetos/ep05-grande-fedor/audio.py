"""EP05 — trilha leve e constante (music-hall vitoriano: tuba, clarinete de marimba, caixinha) + efeitos pontuais nas ações e piadas.
Só escreve STEMS; a mix fica com tools/mix.py (música −12 dB, efeitos −9 dB, picos ≤ 0,5 × voz).
Efeitos: moscas, ânsia, "pfff" no 'merda', fungada no 'nariz', plops do cano, quack, gole, termômetro subindo e estourando,
borbulhas da sopa, desmaio, vento do fedor, balde nas cortinas, carimbo do X, brilho da malícia, clac + mola do prendedor,
carimbo da lei + fanfarra, tijolos, acorde do miasma, descarga, brilho da cólera sumindo, ta-dá e piscadela final."""
import sys, os, json, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
WD = json.load(open(os.path.join(HERE, 'work', 'words.json'))); DUR = json.load(open(os.path.join(HERE, 'work', 'phrases.json')))['duration']
nrm = lambda w: re.sub(r'[^a-zà-ú]', '', w.lower())
def at(w, after=0):
    for x in WD:
        if nrm(x['w']) == w and x['f'] >= after: return x['f']
    raise SystemExit('palavra não achada: ' + w)
seq = [('quando',), ('merda',), ('chegou',), ('nariz', 'nariz0'), ('políticos', 'pol0'), ('quase', 'quase0'), ('soltavam',), ('barro',), ('direto',), ('tâmisa', 'tam0'), ('e', 'e_muita'), ('bebia',),
       ('água', 'agua0'), ('mesmo',), ('no', 'no_verao'), ('oito',), ('calor',), ('o', 'o_tam'), ('sopa',), ('esgoto', 'esg0'), ('e', 'e_cheiro'), ('insuportável',), ('e', 'e_parl'), ('parlamento',), ('beira',),
       ('encharcaram',), ('cortinas',), ('químico',), ('não',), ('adiantou',), ('deputado',), ('lenço',), ('os',), ('políticos', 'pol1'), ('sentiram',), ('problema',), ('na', 'na_pele'), ('pele',), ('quer',),
       ('nariz', 'nariz2'), ('aí',), ('lei',), ('dezoito',), ('dias',), ('construíram',), ('quilômetros',), ('esgoto', 'esg1'), ('detalhe',), ('cheiro', 'cheiro2'), ('achavam',), ('doença',), ('fedor',),
       ('estavam',), ('errados',), ('a', 'a_col'), ('suja',), ('mas',), ('cocô',), ('e', 'e_col'), ('sumindo',), ('jeito',), ('acertaram',), ('querer',), ('manda',), ('amigo',), ('banheiro',), ('tâmisa', 'tam2')]
F, cur = {}, 0
for s in seq: cur = at(s[0], cur); F[s[-1]] = cur; cur += 1
S = {k: v / 30 for k, v in F.items()}

# ---------------- trilha: music-hall saltitante (tuba oom-pah, marimba "clarinete", caixinha), volume constante ----------------
BPM = 124; B = 60 / BPM; mus = Track(DUR)
CH = [('G2', ['B4', 'D5', 'G5']), ('D2', ['A4', 'C5', 'F#5']), ('D2', ['A4', 'C5', 'F#5']), ('G2', ['B4', 'D5', 'G5']),
      ('C2', ['C5', 'E5', 'G5']), ('G2', ['B4', 'D5', 'G5']), ('D2', ['A4', 'C5', 'F#5']), ('G2', ['G4', 'B4', 'D5'])]
MEL = ['D5', 'B4', 'D5', 'G5', 'F#5', 'A5', 'F#5', 'D5', 'C5', 'A4', 'C5', 'F#5', 'G5', 'D5', 'B4', 'G4']
def tuba(f, dur, vel=1.):
    t = t_(dur); x = (np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t) + .25 * np.sin(6 * np.pi * f * t)) * np.minimum(1, t / .02) * np.exp(-t * 3.2)
    return lowpass(x, 900) * vel
beat, t = 0, 0.0
while t < DUR + 1:
    bar, b2 = beat // 2, beat % 2; root, chord = CH[bar % len(CH)]
    mus.add(tuba(hz(root) * (1 if b2 == 0 else 1.5), B * .8, .9), t, .5)
    for n_ in chord: mus.add(pluck(hz(n_), B * .4, .5), t + B / 2, .1, pan=-.2)
    mus.add(snare(.2), t + B / 2, .06, pan=.15); mus.add(hat(.4), t, .07, pan=.3)
    if beat % 2 == 0: mus.add(marimba(hz(MEL[(beat // 2) % len(MEL)]), B * .9, .7), t, .17, pan=.25)
    if beat % 4 == 3: mus.add(marimba(hz(MEL[(beat // 2 + 3) % len(MEL)]) * 2, B * .4, .5), t + B / 2, .08, pan=-.3)
    beat += 1; t = beat * B
music = reverb(mus.stereo(), .1, 1.0)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(.3 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2

# ---------------- efeitos ----------------
sfx = Track(DUR)
def slide(f0, f1, dur, vel=1.): t = t_(dur); f = f0 * (f1 / f0) ** (t / dur); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .05) * vel
def buzz(dur, vel=1.): t = t_(dur); f = 220 + 25 * np.sin(2 * np.pi * 3 * t) + 15 * np.sin(2 * np.pi * 7.3 * t); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)); return bandpass(x, 200, 3000) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.3 * t)) * np.minimum(1, t / .1) * np.minimum(1, (dur - t) / .1) * vel * .4
def gag(vel=1., f0=260): t = t_(.45); f = f0 * (1 - .45 * t / .45); x = saw(f, t, 14) * (1 + .6 * np.sin(2 * np.pi * 28 * t)); return bandpass(x, 300, 1800) * np.minimum(1, t / .03) * np.exp(-t * 3) * vel * .5
def raspberry(dur=.55, vel=1.): t = t_(dur); f = 95 + 20 * np.sin(2 * np.pi * 9 * t); x = saw(f, t, 30) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 31 * t))); return lowpass(x, 1500) * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .08) * vel * .6
def sniff(vel=1.): t = t_(.35); x = RNG.uniform(-1, 1, len(t)); return bandpass(x, 2500, 7000) * np.sin(np.pi * t / .35) ** 2 * vel * .7
def plop(vel=1.): t = t_(.18); f = 900 * np.exp(-t * 14) + 180; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18) * vel
def quack(vel=1., f0=520): t = t_(.22); f = f0 * (1 - .25 * t / .22); return bandpass(saw(f, t, 20), 600, 2600) * np.minimum(1, t / .01) * np.exp(-t * 7) * vel * .6
def gulp(vel=1.): t = t_(.2); f = 300 + 500 * t / .2; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .2) * vel
def pop_(vel=1.): t = t_(.12); return (bandpass(RNG.uniform(-1, 1, len(t)), 800, 5000) * np.exp(-t * 50) + np.sin(2 * np.pi * 300 * t) * np.exp(-t * 40)) * vel
def blip(f, vel=1.): t = t_(.08); return np.sin(2 * np.pi * np.cumsum(f * (1 + 2 * t / .08)) / SR) * np.sin(np.pi * t / .08) * vel
def thud(vel=1.): t = t_(.3); return (np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 20)) * t) * np.exp(-t * 14) + lowpass(RNG.uniform(-1, 1, len(t)), 600) * np.exp(-t * 25) * .5) * vel
def whoosh(dur=.5, vel=1., f1=600, f2=5000): t = t_(dur); x = bandpass(RNG.uniform(-1, 1, len(t)), f1, f2); return x * np.sin(np.pi * t / dur) ** 2 * vel
def splash_(vel=1.): t = t_(.5); return bandpass(RNG.uniform(-1, 1, len(t)), 700, 6000) * np.exp(-t * 7) * np.minimum(1, t / .01) * vel
def drip(vel=1.): t = t_(.1); f = 1200 + 1500 * t / .1; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * vel
def stamp(vel=1.): t = t_(.25); return (np.sin(2 * np.pi * 160 * t) * np.exp(-t * 30) + bandpass(RNG.uniform(-1, 1, len(t)), 400, 3000) * np.exp(-t * 50) * .7) * vel
def sparkle(vel=1.): t = t_(.6); return sum(np.sin(2 * np.pi * f * t) * np.exp(-(t - d) ** 2 / .002) for f, d in [(2640, .05), (3520, .15), (4400, .25)]) * vel
def clack(vel=1.): t = t_(.12); return (bandpass(RNG.uniform(-1, 1, len(t)), 1500, 6000) * np.exp(-t * 70) + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 60) * .5) * vel
def boing(vel=1.): t = t_(.6); f = 180 + 120 * np.sin(2 * np.pi * 11 * t) * np.exp(-t * 4); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) * vel
def fanfare(vel=1.):
    out = []
    for n_, d in [('G4', .12), ('B4', .12), ('D5', .12), ('G5', .4)]: out.append(brass(hz(n_), d, 1.))
    return np.concatenate(out) * vel
def ping(vel=1., f=2600): t = t_(.3); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 1.5 * t)) * np.exp(-t * 14) * vel
def evil(vel=1.): t = t_(1.0); return sum(saw(hz(n_), t, 10) for n_ in ['C3', 'D#3', 'F#3']) / 3 * lowpass(np.ones(len(t)), 900) * np.minimum(1, t / .05) * np.exp(-t * 2.5) * vel * .5
def flush(vel=1.): t = t_(1.1); x = bandpass(RNG.uniform(-1, 1, len(t)), 300, 2500) * (np.sin(np.pi * t / 1.1) ** 1.5); return (x + .3 * np.sin(2 * np.pi * np.cumsum(500 - 350 * t / 1.1) / SR) * np.sin(np.pi * t / 1.1)) * vel
def trombone(notes, vel=1.):
    out = []
    for n_, d in notes: t = t_(d); out.append(lowpass(saw(hz(n_), t, 12), 1400) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .06))
    return np.concatenate(out) * vel * .5
shot = lambda k: S[k] - 2 / 30
# H1: moscas + ânsia já no quadro 0
sfx.add(buzz(2.0, .9), 0.05, .22, pan=.3); sfx.add(gag(1., 280), .25, .35, pan=-.2); sfx.add(gag(.8, 220), 1.3, .3, pan=.25)
sfx.add(raspberry(.5, 1.), S['merda'] - .02, .35)
sfx.add(sniff(1.), S['chegou'] - .05, .4); sfx.add(gag(1., 250), S['nariz0'] + .05, .4)
# A1/A2: plops (mesma conta do story.js: cano i cai em soltavam-2 + 7i + 24n, espirra 12 quadros depois)
for i in range(4):
    fs = F['soltavam'] - 2 + i * 7
    while fs + 12 < F['direto'] - 2: sfx.add(plop(.9), (fs + 12) / 30, .32, pan=(i - 1.5) * .3); fs += 24
sfx.add(plop(1.), (F['direto'] + 14) / 30, .4); sfx.add(quack(1., 560), (F['direto'] + 8) / 30, .35, pan=.2); sfx.add(quack(.8, 600), (F['direto'] + 16) / 30, .3, pan=.25)
sfx.add(gulp(.9), S['bebia'] + .1, .3); sfx.add(gulp(.8), S['bebia'] + .35, .28); sfx.add(quack(1., 640), S['mesmo'], .35, pan=.3)
sfx.add(slide(300, 1600, max(.3, S['oito'] - S['no_verao']), .5), S['no_verao'], .2); sfx.add(pop_(1.), S['oito'] - .02, .45)
for k in range(12): sfx.add(blip(300 + 90 * (k % 5), .8), shot('o_tam') + .1 + k * .15, .22, pan=(-1) ** k * .3)
sfx.add(boing(.8), S['sopa'], .3)
sfx.add(buzz(1.6, .8), shot('e_cheiro'), .2, pan=-.2); sfx.add(thud(1.), S['insuportável'] + .3, .45)
sfx.add(whoosh(1.6, .8, 200, 1500), shot('e_parl') + .1, .3)
sfx.add(splash_(1.), S['encharcaram'] + .05, .4); [sfx.add(drip(.8), S['químico'] - .3 + k * .22, .25, pan=(-1) ** k * .4) for k in range(5)]
sfx.add(whoosh(.5, 1.), S['não'] - .05, .4); sfx.add(stamp(1.), S['adiantou'] - .02, .5); sfx.add(gag(.9, 240), S['adiantou'] + .25, .3)
sfx.add(buzz(1.8, .8), shot('deputado'), .2, pan=.2); sfx.add(sniff(.8), S['lenço'], .3)
sfx.add(gag(.8, 300), shot('os') + .2, .28, pan=-.3); sfx.add(gag(.8, 230), shot('os') + .9, .28, pan=.3)
sfx.add(sparkle(.8), S['pele'] - .03, .35)
sfx.add(clack(1.), S['nariz2'] - .08, .5); sfx.add(boing(.7), S['nariz2'] + .02, .3)
sfx.add(stamp(1.), S['aí'] - .05, .55); sfx.add(fanfare(.9), S['lei'], .3)
for k in range(5): sfx.add(whoosh(.25, .6, 1500, 7000), S['dezoito'] - .3 + k * .14, .15, pan=(-1) ** k * .5)
for k in range(5): sfx.add(ping(.7, 1800 + 200 * (k % 3)), shot('construíram') + .2 + k * .45, .2, pan=(-1) ** k * .3)
sfx.add(thud(.9), S['quilômetros'], .4)
sfx.add(buzz(2.0, .7), shot('detalhe'), .18, pan=-.25); sfx.add(sniff(.8), S['cheiro2'] - .1, .3)
sfx.add(evil(1.), S['doença'] - .05, .35)
sfx.add(stamp(1.), S['errados'] - .02, .55); sfx.add(slide(700, 150, .6, .6), S['errados'] + .08, .3)
for k in range(4): sfx.add(blip(900 + 200 * (k % 2), .7), S['a_col'] + .1 + k * .2, .2, pan=(-1) ** k * .3)
sfx.add(flush(1.), S['mas'] - .02, .45)
sfx.add(sparkle(.8), S['sumindo'], .3); sfx.add(quack(.8, 700), S['jeito'] - .1, .3, pan=.3)
sfx.add(trombone([('C4', .14), ('G4', .3)], .9), S['querer'] - .05, .35)
sfx.add(quack(1., 560), S['amigo'], .3, pan=.2); sfx.add(sparkle(.9), S['tam2'] - .02, .35)
sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
