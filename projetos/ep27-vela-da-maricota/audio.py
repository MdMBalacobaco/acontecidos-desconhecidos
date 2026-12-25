"""EP27 — a vela da Maricota: noite de grilo, procissão que chega de longe, silêncio antes da gaveta. Regra do episódio: o grilo cala sempre que "eles" chegam perto.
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
SIL = (T['R3'] - .05, S['ela2'] - .04)
music = leito(DUR, [(0, .45), (T['H3'], .8), (T['S1'], .2), (T['S2'], .15), (T['P1'], .4), (T['P3'], .75), (T['P6'], .85), (T['I1'], .12), (T['I2'], .15), (T['R1'], .6), (S['esperando'], 1), (T['G1'], .7), (S['osso'], 1), (T['G4'], .9), (T['Z1'], .5), (T['Z3'], .8), (T['Z4'], .4), (DUR, .5)],
              calar=[SIL, (S['osso'] - .30, S['osso'])], pulso=[(T['P5'], T['I1'], 58), (T['R2'] + .1, SIL[0], 74)])
for a, z, g, sm in [(0, S['olhou'], .9, 0), (S['noite2'], S['pro1'], .9, 1), (T['Z1'], S['fila'], .5, 2), (T['Z4'], DUR, .75, 3)]: amb.add(grilos(z - a + .2, g, sm), a, .5, .25)
for a, z, g, sm in [(0, T['S1'], .8, 1), (T['P1'], T['I1'], 1., 5), (T['R1'], SIL[0], .8, 7), (T['Z1'], DUR, .8, 9)]: amb.add(vento(z - a, g, sm), a, .55, -.2)
music = music[:n] + .55 * np.pad(amb.stereo(), ((0, max(0, n - len(amb.stereo()))), (0, 0)))[:n]

# ---- H: a fresta ----
add(rangido(1.1, 1., 170), .06, .75, -.1); add(pano(.7), .55, .18, .5); add(pano(.7), 1.35, .18, -.5); add(coruja(.8), 2.45, .22, .6)
add(crescente(.9), S['olhou'] - .9, .3); add(golpe(1.), S['volta1'] - .05, .55); add(estocada(.9), S['volta1'] - .05, .34); add(janela(1.), S['volta1'] + .22, .45)
# ---- S/N: Mariana de dia ----
add(sino(1., 330, 2.6), T['S1'] + .03, .26, .3)
for i, k in enumerate(['sabia', 'cidade']): add(passo(1.), S[k], .3, .3 - .6 * i)
add(rangido(.6, .5, 200), S['vigiar'] - .05, .3); add(coruja(1.), S['noite2'] + .1, .26, -.5)
# ---- P: a procissão ----
add(sino(1., 196, 3.8), S['santa'] - .05, .42); add(coro(T['I1'] - S['veio1'], 1., sem=4), S['veio1'], .42, .1)
for k in range(9): add(passo(1.1), S['pro1'] + .1 + k * .62, .3, .25 * (-1) ** k)
add(sino(.8, 196, 3.), T['P2'] + .5, .26, .2); add(golpe(.8, 1.5), S['rosto'] - .06, .42); add(sussurros(1.3), S['nenhum'], .32)
for k in range(3): add(passo(1.6), S['veio2'] - .1 + k * .42, .5, .15)
add(pano(.9, .5), S['entregou'] - .12, .34); add(lampiao(.6), S['vela1'] - .02, .22)
add(sussurros(1.5, 1.), S['guarda'] - .1, .42, -.3); add(golpe(.7, 1.6), S['pego'] - .04, .4)
# ---- I: ela toda prosa ----
add(pano(.7), T['I1'] + .1, .22); add(gaveta(1., .5), S['confiava'] + .08, .55, .2)
# ---- R: a volta ----
add(vento(2.2, 1., 12, .8), T['R1'], .4); add(sino(1., 185, 3.6), S['voltou'] - .05, .36); add(coro(2.6, .8, ('G2', 'D3', 'A#3'), 6), T['R1'] + .2, .34)
add(baque(1., 80), S['parou'] - .04, .5); add(rangido(.9, 1., 120), S['jan3'] - .1, .42)
# silêncio: só ela respirando
add(respiro(1., .62), SIL[0] + .28, .34); add(respiro(.8, .3, True), SIL[0] + .84, .2)
# ---- G: a gaveta ----
add(gaveta(1., .95), S['abriu'] - .08, .75, .15); add(crescente(1.45, 1.), S['osso'] - 1.75, .36)
add(osso(1.), S['osso'] - .02, .62); add(golpe(1.2, 2.2), S['osso'] - .02, .7); add(estocada(1., 1.4), S['osso'], .36); add(coracao(1.), S['g0'] - .02, .36)
add(golpe(1., 1.8), S['gente'] - .03, .5); add(sopro(.8, .4), S['gente'] + .12, .35); add(pavio(1., .5), S['gente'] + .22, .3)
# ---- Z: a fila tem mais uma ----
add(sopro(1.), S['morreu'] - .06, .5); add(pavio(1.), S['morreu'] + .1, .32); add(coro(T['Z4'] - T['Z2'] + .4, .9, ('G2', 'D3', 'A#3'), 8), T['Z2'], .4); add(sino(.9, 185, 3.), S['fila'] - .04, .34)
for k in range(3): add(passo(1.2), T['Z2'] + .1 + k * .55, .34, .2 * (-1) ** k)
add(golpe(.8, 1.4), S['janelas'] - .04, .42); add(sussurros(1.2), S['janelas'], .32)
add(rangido(.5, .8, 210), S['cta'] - .04, .34, -.4); add(rangido(.45, .8, 240), S['fofoqueira'] + .16, .32, .4); add(sussurros(1.1, .8), S['rua'] - .1, .28, .4)
add(rangido(DUR - S['comenta'] - .05, 1., 170), S['comenta'] - .05, .5)

fit = lambda x: np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]; music, sx = fit(music), fit(sfx.stereo())
for x in (music, sx): j = int(.12 * SR); x[-j:] *= np.linspace(1, 0, j)[:, None]
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR); sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR); print('stems:', round(n / SR, 2), 's')
