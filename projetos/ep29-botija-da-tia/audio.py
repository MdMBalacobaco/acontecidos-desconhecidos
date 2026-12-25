"""EP29 — a botija da tia: quarto com rede que range, terreiro com grilo, árvore que estala. Regra do episódio: o grilo cala quando ela está perto; antes de "era a tia" há meio segundo sem trilha.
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
SIL = (S['era2'] - .52, S['era2'] - .03)          # o silêncio do episódio: "não era mais o amigo" ... (nada) ... "era a tia"
music = leito(DUR, [(0, .8), (T['H1d'], 1), (T['H3'], .6), (T['C1'], .3), (T['R1'], .35), (T['R2'], .3), (T['T1'], .5), (T['T2'], .65), (T['E1'], .3), (T['E2'], .35), (T['P1'], .55), (T['P2'], .6), (T['G1'], .75), (T['G2'], .4), (T['B1'], .6), (T['B2'], 1), (T['V1'], .85), (T['V2'], .95), (T['V3'], 1), (T['S1'], 1), (T['S2'], .3), (T['F1'], .2), (T['Z1'], .6), (DUR, .9)],
              calar=[(S['bateu'] + .55, S['e3'] - .05), SIL], tom='F#1', pulso=[(.05, T['H1d'], 70), (T['G1'], S['nós'] - .1, 96), (T['V1'] + .1, SIL[0], 74), (T['S1'], T['S2'], 132)])
for a, z, g, sm in [(T['C1'], T['R1'], 1., 0), (T['T1'], T['T2'], .7, 1), (T['E1'], S['começou' if 'começou' in S else 'co1'], .9, 2), (T['P1'], T['G2'], .55, 3), (T['F1'], T['Z1'] - .1, .6, 4)]: amb.add(grilos(z - a, g, sm), a, .5, -.25)
for a, z, g, sm in [(0, T['C1'], .8, 1), (T['T1'], T['E1'], .8, 5), (T['B2'], SIL[0], 1.1, 7), (T['V3'], T['S2'], 1.1, 8), (T['Z1'], DUR, .9, 9)]: amb.add(vento(z - a, g, sm), a, .55, .2)
music = music[:n] + .55 * np.pad(amb.stereo(), ((0, max(0, n - len(amb.stereo()))), (0, 0)))[:n]

# ---- H: três sextas, três aparições ----
for i, k in enumerate(('H1a', 'H1b', 'H1c')): add(golpe(.55 + .2 * i, 1.0), T[k], .42, .1); add(rangido(.42, .8, 150 + 14 * i), T[k] + .04, .26, -.3)
add(crescente(.7), T['H1d'] - .7, .3); add(golpe(1.1, 1.8), T['H1d'], .6); add(estocada(.75), T['H1d'], .26); add(ronco(.8), .02, .2, -.3)
add(respiro(1., .5), S['vo1'] + .1, .3, -.2); add(rangido(.6, .8, 140), S['vo1'] + .3, .24, -.3); add(punhado(9, 1.4, 1., 2), S['entregar'] - .1, .3, -.15)
# ---- C/R: o sertão e a regra ----
add(coruja(1.), S['causo'] + .1, .28, .5); add(vento(1.2, 1., 12), T['R1'], .3); add(baque(1., 70), S['botija'] - .05, .4); add(punhado(6, .9, 1., 3), S['botija'] + .08, .28, .1)
for k, g in (('noite', .4), ('sozinho', .42), ('calado', .44)): add(folheto(1.2), S[k] - .16, g); add(baque(.6, 150), S[k] - .1, .2)
add(psiu(1.), S['calado'] + .4, .3)
# ---- T/E: a árvore, a vela e o amigo ----
add(sussurros(1.1, 1.), S['t2'] - .1, .3, -.3); add(estalos(.8, .8, 6), S['mostrou'] + .1, .26, .35); add(pavio(1.2), S['acesa'] - .08, .42, -.1); add(respiro(.9, .4), S['acesa'] + .18, .24, -.3)
for k in range(5): add(passo(1.), T['E1'] + .1 + k * .34, .3, .2 * (-1) ** k)
q0 = S['co1'] - .13; add(pano(1., .3), q0, .26, -.2); add(baque(1.1, 88), q0 + .38, .5); add(galho(1.1), q0 + .4, .36, .1); add(barro(.35), q0 + .46, .26, .2); add(galho(.6), q0 + .66, .24, .3); add(psiu(1.2), S['errado'] + .1, .34, -.2)
# ---- P/G/B: a botija ----
add(baque(.9, 64), S['p1'] - .06, .34); add(respiro(1., .7), S['p1'] + .3, .24, .2); add(punhado(8, 1., 1., 5), S['cheia'] - .1, .34)
add(rangido(.8, .5, 210), T['G1'] + .1, .16); add(golpe(.9, 1.1), S['nós'] - .05, .46); add(punhado(10, .8, 1.1, 7), S['nós'] + .05, .3); add(passo(1.6), S['enrica'] + .1, .4)
add(pano(.9, .25), S['bateu'] - .2, .24, .3); add(barro(1.25), S['bateu'] - .01, .72, .1); add(golpe(1., 1.6), S['bateu'], .5)
add(estalos(1.0, .8, 8), S['e3'] - .02, .34, .3); add(estalos(1.5, 1.2, 9), S['inteira'] - .1, .52, .15); add(rangido(1.3, 1., 74), S['co2'], .4, .3); add(uivo(.35, 1.6, 240), S['co2'], .14, .5); add(sopro(1.2), S['estalar'] - .06, .46, -.2); add(crescente(1.1, .9), S['estalar'] - 1.1, .28)
# ---- V: não era mais o amigo ----
add(respiro(1., .6), S['olhou'] - .1, .3, -.2); add(rangido(.5, .5, 120), S['não'], .16, .4); add(sussurros(1.2, 1.1), S['não'] - .1, .3, .4)
add(respiro(1., .4), SIL[0] + .06, .24, -.2)
add(golpe(1.3, 2.2), S['era2'] - .02, .72); add(estocada(1.15, 1.6), S['era2'], .42); add(uivo(.5, 1.2, 420), S['t3'], .14)
for k in range(7): add(passo(1.7), T['S1'] + .02 + k * .17, .42, .25 * (-1) ** k)
add(estalos(1.0, .8, 12), T['S1'], .28, .3); add(vento(1.4, 1., 15), S['quando'] - .1, .3); add(assobiof(.7, .8), S['sumido'] - .05, .2); add(baque(.9, 70), S['tudo'] - .05, .3)
# ---- F/Z ----
f0 = S['três'] - .4
for i in range(3): add(moeda(1.3, 2500 + 380 * i), f0 + i * .233 + .06, .42, -.25 + .25 * i)
add(assobiof(.7, .4), T['Z1'] - .22, .22); add(rangido(.5, .7, 130), S['você'], .22, .2); add(golpe(.7, 1.2), T['Z2'], .36); add(estalos(.7, .9, 14), DUR - .75, .36, .35); add(crescente(.7, .9), DUR - .72, .28)

fit = lambda x: np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]; music, sx = fit(music), fit(sfx.stereo())
for x in (music, sx): j = int(.05 * SR); x[-j:] *= np.linspace(1, 0, j)[:, None]
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR); sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR); print('stems:', round(n / SR, 2), 's')
