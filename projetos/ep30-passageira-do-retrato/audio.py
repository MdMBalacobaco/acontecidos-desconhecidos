"""EP30 — a moça do táxi: motor antigo, porta que bate, almoço de talheres, cinzel, e a chamada de corrida que fecha o laço. Silêncio: enquanto o quepe cai.
Só escreve STEMS (work/music.wav e work/sfx.wav); a mix fica com tools/mix.py. Os tempos vêm da voz (work/phrases.json e work/shots.json)."""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'tools'))
from synth import *
from som_terror import *
P = json.load(open(os.path.join(HERE, 'work', 'phrases.json'))); DUR = P['frames'] / 30; J = json.load(open(os.path.join(HERE, 'work', 'shots.json')))
S = {k: v / 30 for k, v in J['F'].items()}; T = {s[0]: s[1] / 30 for s in J['SHOTS']}; n = int((DUR + .05) * SR)
sfx = Track(DUR); amb = Track(DUR); add = lambda x, t, g=.3, pan=0.: sfx.add(x, t, g, pan)

# ---- trilha e ambiente ----
SIL = (S['silêncio'] + .15, S['mesa'] - .02)          # silêncio do episódio: o quepe caindo
DIA = [('D1', 'H1'), ('I1', 'I3')]
music = leito(DUR, [(0, .75), (T['A3'], .85), (T['B1'], .5), (T['B2'], .95), (T['C1'], .3), (T['D1'], .12), (T['E1'], .1), (T['G1'], .3), (T['G3'], .75), (T['H1'], .6), (T['H2'], .7), (T['I1'], .05), (T['I2'], .05), (S['passeio'], .4), (S['tx2'], .95), (T['J1'], .5), (T['J2'], .35), (T['J3'], .3), (T['K1'], .7), (T['K2'], .75), (T['L1'], .95), (T['M1'], .5), (T['M2'], .95), (DUR, .85)],
              calar=[SIL, (S['pai1'] + .12, S['pai1'] + .5)], tom='G1', pulso=[(T['B2'], T['C1'], 88), (S['ali'], SIL[0], 80), (T['K1'], T['L1'], 76)])
for a, z, g, sm in [(0, T['B2'], .8, 0), (T['C1'], T['D1'], .9, 1), (T['J1'], T['J2'], .7, 2), (T['K1'], T['M2'], .7, 3)]: amb.add(grilos(z - a, g, sm), a, .5, -.25)
for a, z, g, sm in [(0, T['D1'], .7, 1), (T['H2'], T['I1'], .8, 4), (T['J1'], T['J2'], .7, 5), (T['K1'], DUR, .8, 7)]: amb.add(vento(z - a, g, sm), a, .5, .2)
music = music[:n] + .55 * np.pad(amb.stereo(), ((0, max(0, n - len(amb.stereo()))), (0, 0)))[:n]

# ---- A/B: a passageira ----
add(motor(T['A2'] + .3, 1., (40, 26)), 0, .4, -.35); add(golpe(.9, 1.4), 0, .4); add(crescente(.5), max(0, S['tx1'] - .5), .2); add(rangido(.6, .8, 170), T['A2'] + .06, .3, -.2); add(passo(1.), T['A2'] + .3, .26, -.2)
add(porta_carro(1.), T['A3'] + .12, .5, -.15); add(motor(T['B2'] - T['A3'] - .1, .8, (26, 38), 7), T['A3'] + .2, .3); add(coruja(.8), S['cemitério'] + .1, .22, .5); add(sussurros(.9, .9), S['ma1'], .22, -.3)
add(porta_carro(1.5), S['pai1'] + .06, .74, -.2); add(golpe(1., 1.6), S['pai1'] + .06, .5); add(respiro(1., .5), S['pai1'] + .55, .3, .25)
# ---- C/D/E: Belém e o almoço ----
add(motor(T['D1'] - T['C1'], 1., (24, 36), 9), T['C1'], .34, .1); add(sopro(.8), S['belém'] - .1, .24)
add(batida_porta(1.2), T['D1'] + .04, .5, -.4)
for i, d in enumerate((.10, .34, .52, .80)): add(talher(1., 2900 + 260 * i), T['D2'] + d * (S['família'] - T['D2']) / .9, .34, .3 * (-1) ** i)
add(talher(1.4, 2500), S['família'] + .05, .44, .2); add(rangido(.4, .6, 190), S['só1' if 'só1' in S else 'so1'] + .15, .2, .1)
for i in range(4): add(pano(.8, .16), S['arte'] + .05 + i * .14, .24, .3 * (-1) ** i)
# ---- G/H: o retrato ----
add(pano(1., .3), S['apontar'] - .12, .3, -.2); add(crescente(.8, .9), S['foi'] - .8, .26); add(baque(1., 84), T['G3'] + .2, .36, .1); add(golpe(1., 1.8), S['ali'], .5); add(estocada(.7, 1.2), S['ali'], .24); add(rangido(.5, .5, 220), S['ali'] + .3, .18, .3)
add(baque(1.1, 120), S['mesa'], .56, -.1); add(talher(1.1, 2200), S['mesa'] + .08, .34)
q = T['H2']
while q < T['I1'] - .1: add(tique(1.2), q, .34, .3); q += .5
for i in range(5): add(sopro(.6), S['cinco'] - .2 + i * .133, .26, -.3 + .1 * i)
# ---- I: o presente ----
add(motor(T['I3'] - T['I1'], .7, (34, 40), 11), T['I1'], .26); add(assobiof(.6, .5), S['viva'], .16, -.2); add(punhado(6, .5, .7, 4), S['aniversário'] + .05, .2)
add(crescente(.7, 1.), S['tx2'] - .7, .3); add(golpe(1., 1.7), S['tx2'], .5); add(motor(T['J1'] - S['tx2'], .8, (30, 22), 13), S['tx2'], .24)
# ---- J/K/L: o mármore e o broche ----
add(sopro(.9), T['J1'], .24); add(sino(.7, 196, 2.6), S['túmulo'] - .05, .22, .2)
k = T['J2'] + .1
while k < T['J3'] - .05: add(cinzelada(1. + .15 * np.sin(k * 7)), k, .36, .2); k += 1 / (.11 * 30)
add(folheto(1.2), T['J3'] + .05, .36, -.2); add(baque(.6, 140), T['J3'] + .3, .24); add(moeda(.8, 1900), S['itália'], .24, .3)
add(sussurros(1.2, 1.), S['voltou'], .24, -.3); add(moeda(1.2, 3300), S['b1'], .36, .15); add(folheto(1.2), T['K2'] + .1, .36, -.3); add(baque(.8, 74), S['b2'] - .04, .34); add(baque(.8, 70), S['nenhum'] - .02, .3)
add(crescente(.8, 1.), S['carro'] - .8, .3); add(golpe(1.2, 1.8), S['carro'], .6); add(estocada(.8, 1.3), S['carro'], .28); add(motor(.9, .9, (18, 34), 15), S['carro'] + .05, .34)
# ---- M: a corrida ----
q = T['M1'] + .02
while q < DUR - .35: add(toque_app(1.), q, .4, .15); add(vibra(.42, 1.), q, .34, .1); q += .8
add(golpe(1., 1.5), T['M2'] + .33, .5); add(respiro(1., .5), T['M2'] + .2, .26, .3); add(crescente(.6, .8), DUR - .6, .24)

fit = lambda x: np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]; music, sx = fit(music), fit(sfx.stereo())
for x in (music, sx): j = int(.05 * SR); x[-j:] *= np.linspace(1, 0, j)[:, None]
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR); sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR); print('stems:', round(n / SR, 2), 's')
