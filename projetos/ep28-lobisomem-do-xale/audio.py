"""EP28 — o lobisomem do xale: estrada de terra, moita que mexe, bote, e um quarto com ronco. Regra do episódio: o grilo cala antes do bicho; o ronco do marido tem o mesmo timbre do rosnado.
Só escreve STEMS (work/music.wav e work/sfx.wav); a mix fica com tools/mix.py."""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'tools'))
from synth import *
from som_terror import *
P = json.load(open(os.path.join(HERE, 'work', 'phrases.json'))); DUR = P['frames'] / 30; J = json.load(open(os.path.join(HERE, 'work', 'shots.json')))
S = {k: v / 30 for k, v in J['F'].items()}; T = {s[0]: s[1] / 30 for s in J['SHOTS']}; n = int((DUR + .05) * SR)
sfx = Track(DUR); amb = Track(DUR); add = lambda x, t, g=.3, pan=0.: sfx.add(x, t, g, pan)

# ---- trilha e ambiente ----
SIL = (S['h3'] + .42, S['era'] - .04)
music = leito(DUR, [(0, .95), (T['H3'], .8), (T['C1'], .3), (T['C3'], .45), (T['C5'], .7), (T['C6'], 1), (T['A2'], 1), (T['A3'], .6), (T['A4'], .3), (T['A5'], .35), (T['R1'], .15), (T['R2'], .55), (T['R3'], .85), (T['R4'], 1), (T['Z1'], .6), (DUR, .95)],
              calar=[(S['entrou'] + .42, S['quem'] - .02), SIL], tom='G1', pulso=[(T['C4'] + .4, S['entrou'] + .4, 62), (T['A1'], T['A3'], 104), (T['R2'] + .2, SIL[0], 70)])
for a, z, g, sm in [(T['C1'], T['C4'] + .7, 1., 0), (T['A4'], T['R1'], .85, 1), (T['Z1'], S['deixe'], .75, 2)]: amb.add(grilos(z - a, g, sm), a, .5, -.25)
for a, z, g, sm in [(0, T['C1'], .8, 1), (T['C3'], T['A4'], 1., 5), (T['Z1'], DUR, .9, 9)]: amb.add(vento(z - a, g, sm), a, .55, .2)
music = music[:n] + .55 * np.pad(amb.stereo(), ((0, max(0, n - len(amb.stereo()))), (0, 0)))[:n]

# ---- H: o bote ----
add(folhas(.8, 1.2), 0, .5, .4); add(bote(1.1), S['pulou'] - .42, .62, .2); add(golpe(1., 1.6), S['pulou'] - .05, .5); add(estocada(.8), S['nela'] - .05, .28)
add(pano(1., .45), S['salvou'] - .05, .34, -.2); add(rasgo(1.1), S['x1'] + .02, .5); add(rosnado(1., 1.), S['vermelho'] - .1, .42)
# ---- C: a estrada ----
add(coruja(1.), T['C1'] + .1, .3, .5); add(uivo(.7, 2.), S['sertão'] - .1, .2, -.6)
for k in range(int((T['C3'] - T['C2']) / .36)): add(passo(1.1), T['C2'] + .08 + k * .36, .32, .22 * (-1) ** k)
for t0 in (T['C2'] + .3, T['C2'] + 1.4, T['C3'] + .2): add(lampiao(.8), t0, .18, .1)
add(respiro(.9, .7), S['h1'] - .1, .24); add(folhas(.5, .8), S['m2'] - .1, .34, .4); add(galho(.7), S['rapidinho'], .3, .4)
add(folhas(.75, 1.3), S['entrou'] - .1, .55, .1); add(pano(.5, .3), S['entrou'] + .25, .2)
add(rosnado(1.1, .9, 50, .35), S['quem'] - .02, .46); add(folhas(.7, 1.4), S['foi1'] - .1, .55); add(crescente(.8), S['b2'] - .82, .3); add(bote(1.2, 1.), S['b2'] - .1, .68); add(golpe(1.1, 1.8), S['b2'] - .04, .6); add(estocada(.9), S['b2'], .32)
# ---- A: o xale e a árvore ----
add(pano(1.1, .4), S['sacudiu'] - .04, .4, -.2); add(pano(1., .4), S['x2'], .34); add(rasgo(1.1, .3), S['goela'] - .06, .5); add(rosnado(.8, 1.1, 64), S['goela'] + .05, .5, .2)
for k in range(5): add(passo(1.6), S['correu'] - .05 + k * .19, .46, -.1)
for k in range(3): add(galho(.8), S['trepou'] + .05 + k * .24, .3, -.3)
add(folhas(.9, 1.1), S['trepou'], .36, -.3); add(rosnado(1., .9), S['árvore'] - .1, .42, .3)
add(vento(1.6, 1., 14, .9), T['A3'], .4); add(coruja(.8), T['A3'] + .42, .24, .5)
add(folhas(.6, 1.), S['aí'] - .05, .4, .3); add(assobiof(.8, .8), S['h2'] - .05, .2, .2); add(rangido(.7, .7, 130), S['cima'] - .1, .26, -.4)
# ---- R: o quarto ----
for t0 in (T['R1'] + .15, T['R1'] + 1.35, S['boca'] - .06, S['chegando'] - .5): add(ronco(1.), t0, .42, -.1); add(assobiof(.6, .5), t0 + 1.05, .14, -.1)
for k in range(3): add(rangido(.32, .7, 140 + 12 * k), T['R2'] + .1 + k * .45, .3, .25)
add(lampiao(.8), T['R2'] + .5, .18, .3); add(respiro(1., .6), S['perto'] - .05, .28); add(golpe(.8, 1.4), S['presa'] - .04, .4); add(estocada(.55), S['presa'], .2)
add(respiro(.9, .5), SIL[0] + .22, .3)                      # silêncio: a respiração dela
add(golpe(1.2, 2.2), S['vermelha'] - .03, .7); add(estocada(1.1, 1.5), S['vermelha'] - .01, .4); add(rosnado(.95, 1.2, 46, .1), S['vermelha'] + .28, .55)
# ---- Z: a moita outra vez ----
add(folhas(.8, .9), S['conhece'] + .2, .3, .3); add(uivo(1., 1.9), S['lobisomem'] - .06, .34, .4); add(rosnado(1., .8, 50, .3), S['deixe'] - .05, .36, .3); add(folhas(.7, 1.3), DUR - .75, .5, .3); add(crescente(.7, .9), DUR - .72, .28)

fit = lambda x: np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]; music, sx = fit(music), fit(sfx.stereo())
for x in (music, sx): j = int(.05 * SR); x[-j:] *= np.linspace(1, 0, j)[:, None]
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR); sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR); print('stems:', round(n / SR, 2), 's')
