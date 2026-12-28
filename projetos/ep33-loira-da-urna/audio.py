"""EP33 — a Loira do Banheiro: registro que gira sozinho, água, unha no vidro, fogo e três batidas. Silêncio: depois de "água".
Só escreve STEMS (work/music.wav e work/sfx.wav); a mix fica com tools/mix.py. Os tempos vêm da voz (work/phrases.json e work/shots.json)."""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'tools'))
from synth import *
from som_terror import *
P = json.load(open(os.path.join(HERE, 'work', 'phrases.json'))); DUR = P['frames'] / 30; J = json.load(open(os.path.join(HERE, 'work', 'shots.json')))
S = {k: v / 30 for k, v in J['F'].items()}; T = {s[0]: s[1] / 30 for s in J['SHOTS']}; n = int((DUR + .05) * SR)
sfx = Track(DUR); amb = Track(DUR); eco = Track(DUR)
def add(x, t, g=.3, pan=0., sala=0.):                     # sala = quanto vai para o eco de azulejo
    sfx.add(x, t, g, pan); (eco.add(x, t + .02, g * sala, -pan) if sala else None)
AZ = .7

# ---- trilha e ambiente ----
SIL = (S['água'] + .48, T['F1'] - .03)
music = leito(DUR, [(0, .9), (T['A2'], .7), (T['A3'], 1.), (T['B1'], .5), (T['B2'], .7), (T['B3'], .6), (T['C1'], .45), (T['C2'], .75), (T['D1'], .4), (T['D2'], .75), (T['E1'], .8), (T['E2'], 1.), (T['E3'], .9), (T['F1'], .9), (T['F2'], .4), (T['G1'], .3), (T['G2'], .9), (T['G3'], .5), (T['H1'], .55), (T['H2'], .35), (T['I1'], .85), (T['I3'], 1.), (T['J1'], .6), (T['J2'], .9), (T['K1'], .5), (T['K2'], .9), (DUR, 1.)],
              calar=[SIL], tom='E1', pulso=[(0, T['B1'], 70), (T['E1'], SIL[0], 78), (T['I1'], T['J1'], 84), (T['K1'], DUR - .3, 80)])
for a, z, g, s in [(T['B3'], T['C1'], .9, 0), (T['D1'], T['D2'], .4, 3), (T['F1'], T['G1'], .5, 1), (T['G2'], T['H1'], .8, 2), (T['K1'], DUR, .35, 4)]: amb.add(vento(z - a, g, s + 11), a, .5, .2)
for a, z, s in [(0, T['B1'], 1), (T['H2'], T['I2'], 2), (T['J1'], DUR, 3)]:
    for i, t in enumerate(np.arange(a + .3, z - .2, .93)): amb.add(pingo(.8, 820 + 130 * (i % 3)), t, .30, .5 - .25 * (i % 4)); eco.add(pingo(.8, 820), t + .02, .16)

# ---- 1: o espelho ----
add(golpe(1., 1.5), 0, .42); add(torneira(1.1, .42), .02, .44, 0, AZ); add(agua(T['A2'] - .12, 1., .8), .12, .40, 0, .25)
add(agua(T['B1'] - T['A2'], .7, .9, 8), T['A2'], .26); add(rangido(1.1, .9, 116), T['A2'] + .02, .34, .4, .5); add(sussurros(.8, .8), S['existido'] - .1, .22, -.5)
add(crescente(.8, .8), S['era'] - .8, .26); add(golpe(1.2, 1.7), S['era'], .58); add(sopro(1.4, .5), S['era'] - .05, .34); add(pavio(1.), S['era'] + .08, .24)
# ---- 2: o retrato e o caixão ----
add(pavio(.8), T['B1'] + .1, .18, -.3); add(respiro(1., .6), S['guaratinguetá'] + .1, .2)
for i in range(4): add(passo(1.), T['B2'] + .04 + i * .21, .34, -.2 + .15 * i, .3)
add(pano(1.2, .5), S['fugiu'], .3); add(sopro(.8, .7), S['paris'], .2, .5)
add(rangido(.5, .9, 84), T['B3'] + .02, .36, .2); add(batida_porta(.0), T['B3'], 0); add(baque(1.5, 66), S['caixão'], .72); add(galho(1.), S['caixão'] + .02, .30); add(golpe(.9, 1.4), S['caixão'], .4)
# ---- 3: a urna ----
add(pano(.9, .5), S['colocou'], .2, .3); add(talher(1., 2700), S['urna'], .26, .1, .4); add(talher(.8, 3400), S['vidro'] + .02, .24, -.1, .4); add(respiro(1., .7), S['dentro'] - .05, .24, .4); add(unha(.35, .5, 1300), S['casa2'], .16, .3)
# ---- 4: não deixou ----
add(rangido(.7, 1., 104), T['D1'] + .02, .38, 0, .4); add(baque(.9, 120), S['túmulo'], .2); add(pavio(1.1), S['ficou'], .28, -.4); add(sopro(.9, .4), S['ficou'] - .05, .3)
add(golpe(1.1, 1.6), S['não'], .56); add(estocada(.6, 1.), S['não'] + .03, .2); add(pano(1.3, .35), S['não'] - .06, .3)
# ---- 5: pedia água ----
add(respiro(1.1, .9, True), T['E1'] + .12, .26, -.2, .3); add(respiro(1.1, .8), S['contam'] + .15, .22, .2, .3)
for c, p in ((S['tentava'] + .03, -.4), (S['sair'] + .03, .4)): add(baque(1.4, 150), c, .64, p, .5); add(talher(1.1, 1900), c + .01, .34, p, .5)
add(unha(1., .85), S['sair'] + .2, .30, .3, .5); add(golpe(1., 1.4), S['tentava'], .4); add(estocada(.7, 1.1), S['sair'] + .05, .2)
add(respiro(1.2, .55, True), S['pedia'], .30, 0, .4); add(sussurros(.5, 1.), S['água'] - .08, .26, 0, .5); add(pingo(1.2, 760), S['água'] + .56, .5, 0, .9)
# ---- 6: os pesadelos ----
add(respiro(1.5, .5), S['mãe2'] - .04, .5); add(golpe(.9, 1.3), S['mãe2'], .46); add(molas(.8), S['mãe2'] + .06, .34); add(rangido(1., .9, 92), T['F2'] + .05, .38, .3, .3); add(baque(1., 80), T['G1'] - .06, .4)
# ---- 7: a escola e o fogo ----
for i in range(5): add(baque(.9, 190 - 9 * i), T['G1'] + .02 + i * .11, .32, -.5 + .25 * i)
add(sino(.5, 620, 1.2), S['escola2'], .16, .3); add(fogo(T['G3'] - T['G2'], 1.2), T['G2'], .62); add(sopro(1.6, .6), S['fogo'] - .08, .5); add(golpe(1.1, 1.6), S['fogo'], .5); add(estalos(1., 1., 4), S['fogo'] + .1, .34, .3)
add(estalos(1.3, .7, 9), T['G3'] + .05, .3, -.3); add(baque(1.1, 74), S['descobriu'], .4, .3)
# ---- 8: a torneira ----
add(rangido(.9, .8, 128), T['H1'] + .05, .3, .5, .6); add(respiro(.9, .4), S['juravam'], .24, -.4)
for i in range(3): add(pingo(1.3, 700 + 60 * i), T['H2'] + (i * 17 + 15) / 30, .56, 0, .9)
add(torneira(1.2, .7), T['H3'] + .05, .46, 0, AZ); add(agua(T['I1'] - T['H3'] - .3, 1.1, .8, 12), T['H3'] + .3, .46, 0, .3); add(crescente(.6, .7), T['I1'] - .6, .2)
# ---- 9: a sede ----
add(golpe(1.1, 1.6), T['I1'], .46); add(agua(T['J1'] - T['I1'] - .15, 1.2, 1.4, 14), T['I1'], .44, 0, .25)
for t in np.arange(S['morreu'], T['I2'] - .1, .17): add(pingo(.9, 600 + 500 * (t * 7.3 % 1)), t, .24, 1.2 * (t * 3.1 % 1) - .6, .4)
add(unha(.5, .5, 1200), S['raiva'], .18, -.3); add(estocada(.5, .9), S['raiva'], .18); add(respiro(1.4, .4), S['sede'], .36)
add(baque(.7, 210), S['não2'], .24); add(torneira(1., .3), S['beber'] - .02, .34, 0, AZ); add(respiro(1.3, .6, True), S['beber'] + .1, .3)
# ---- 10: loira, nunca foi ----
add(respiro(1.2, .8, True), T['J1'] + .04, .34, 0, .4); add(unha(.6, .55, 980), T['J2'] + .03, .28, 0, .4); add(crescente(.7, .7), S['nunca'] - .68, .22); add(golpe(1.2, 1.7), S['nunca'], .56); add(estocada(.7, 1.1), S['nunca'] + .03, .2); add(pano(1.2, .5), S['nunca'], .26)
# ---- 11: três batidas ----
add(rangido(1., 1., 110), T['K1'] + .05, .38, 0, .6); add(baque(1., 180), S['escola4'] + 8 / 30, .4, 0, .6)
for c in (S['fazia'] + .1, S['ela4'] + 2 / 30, S['aparecer'] + .1): add(baque(1.5, 168), c, .72, 0, .8); add(talher(.6, 900), c, .16, 0, .5)
add(rangido(.8, 1.2, 98), S['aparecer'] + .32, .44, 0, .6); add(golpe(1.3, 1.2), DUR - .52, .6); add(sopro(1.3, .4), DUR - .46, .36); add(sussurros(.4, 1.), DUR - .45, .24)

fit = lambda x: np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]
W = fit(reverb(eco.stereo(), .6, 1.7)[:n]); am = fit(amb.stereo()); i0, i1 = int(SIL[0] * SR), int(SIL[1] * SR); r = int(.03 * SR); g = np.ones(n); g[i0:i1] = .1; g = np.convolve(g, np.ones(r) / r, 'same')
music, sx = fit(music) + .55 * am * g[:, None], fit(sfx.stereo()) + .55 * W
for x in (music, sx): j = int(.05 * SR); x[-j:] *= np.linspace(1, 0, j)[:, None]
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR); sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR); print('stems:', round(n / SR, 2), 's')
