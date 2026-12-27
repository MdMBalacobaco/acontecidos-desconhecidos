"""EP32 — a Matinta Perera: um assobio em dois tons que ronda a casa, asas de pano, palha, a fresta da porta e uma caneca. Silêncio: o assobio para ("parou na hora").
Só escreve STEMS (work/music.wav e work/sfx.wav); a mix fica com tools/mix.py. Os tempos vêm da voz (work/phrases.json e work/shots.json)."""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'tools'))
from synth import *
from som_terror import *
P = json.load(open(os.path.join(HERE, 'work', 'phrases.json'))); DUR = P['frames'] / 30; J = json.load(open(os.path.join(HERE, 'work', 'shots.json')))
S = {k: v / 30 for k, v in J['F'].items()}; T = {s[0]: s[1] / 30 for s in J['SHOTS']}; n = int((DUR + .05) * SR)
sfx = Track(DUR); amb = Track(DUR); eco = Track(DUR); add = lambda x, t, g=.3, pan=0.: sfx.add(x, t, g, pan)
def fio(t, g=.3, pan=0., dur=1.5, corta=None, **k):       # o assobio: seco na frente e com eco de quintal atrás
    x = assobio_longo(1., dur, **k)
    if corta: x = x[:int(corta * SR)]; x[-int(.012 * SR):] *= np.linspace(1, 0, int(.012 * SR))
    sfx.add(x, t, g, pan); (None if corta else eco.add(x, t + .03, g * .8, -pan))
def asa(vel=1.): return somar([(pano(1.2, .3), 0), (sopro(.6, .3), .04), (baque(.35, 70), .06)]) * vel
def garras(vel=1.): return somar([(osso(.7), 0), (osso(.55), .05), (osso(.6), .09), (rangido(.22, .5, 260), .04)]) * vel

# ---- trilha e ambiente ----
SIL = (S['parou'] + .02, S['hora'] - .03)               # silêncio do episódio: o assobio morre no meio
music = leito(DUR, [(0, .85), (T['A2'], .7), (S['matinta'] if 'matinta' in S else S['mt1'], 1.), (T['B1'], .5), (T['B2'], .8), (T['B3'], .45), (S['você'], .8), (T['C1'], .5), (T['C2'], .7), (T['C3'], .5), (T['D1'], .9), (T['D3'], .95), (T['E1'], .55), (T['E3'], .95), (T['F1'], .8), (T['F2'], .3), (T['F3'], .18), (T['G1'], .45), (T['G3'], .35), (T['G4'], .6), (T['H1'], .5), (T['H3'], .85), (T['I1'], .6), (T['I2'], .55), (T['J1'], .7), (T['J2'], 1.), (S['bz2'], .5), (T['K1'], .55), (T['K2'], .85), (DUR, 1.)],
              calar=[SIL, (S['bz2'] + .42, S['bz2'] + .8)], tom='F1', pulso=[(0, T['B1'], 72), (T['D3'], T['F2'], 80), (T['H2'], T['I2'], 92), (T['J1'], S['bz2'], 84), (T['K1'], DUR - .2, 88)])
for a, z, g, sm in [(0, T['A3'], .8, 0), (T['A3'], T['B3'], .55, 1), (T['C1'], S['parou'], .45, 2), (T['H3'], T['I1'], .8, 3), (T['K1'], DUR, .45, 4)]: amb.add(grilos(z - a, g, sm), a, .5, -.25); amb.add(vento(z - a, .9, sm + 11), a, .5, .2)
amb.add(vento(T['G4'] - T['F2'], .45, 31), T['F2'], .35); amb.add(vento(T['K1'] - T['I1'], .4, 37), T['I1'], .3)

# ---- 1: por cima da casa ----
add(golpe(1., 1.5), 0, .42); fio(.02, .30, -.3, 1.25)
for t in (0., .46, .92, 1.38): add(asa(1.), t, .42, -.3 + .4 * t)
add(sopro(1.4, .6), S['passou'] - .05, .4, -.4); add(folhas(.9, 1.4), S['cima'], .46, .1)
for t in (S['cima'] + .1, S['casa'] - .05): add(rangido(.4, .6, 130), t, .22, .2)
add(baque(.8, 82), S['casa'], .38); fio(T['A3'] + .02, .24, .5, 1.3, f0=1180); add(sussurros(.7, .9), S['nome'] - .1, .24, -.4)
add(golpe(1.2, 1.6), S['mt1'], .6); add(estocada(.8, 1.2), S['mt1'] + .03, .26); add(folhas(.7, 1.6), S['mt1'], .4); add(osso(.8), S['pr1'] + .22, .3)
# ---- 2: de noite, de dia ----
fio(T['B1'] + .1, .16, -.6, 1.4); add(pavio(1.2), S['contam'] + .12, .24, .4); add(coruja(.7), T['B1'] + .5, .14, .5)
for t in np.arange(T['B2'], T['B3'], .4): add(asa(1.1), t, .44, .5 - (t - T['B2']))
add(sopro(1.6, .6), S['voa'], .5); po = (J['F']['dia'] + 4) / 30
add(asa(1.2), T['B3'], .4); add(baque(1.3, 74), po, .6); add(folhas(.6, 1.2), po + .02, .32); add(galho(1.), po + .3, .3, -.2); add(respiro(1., .8), po + .55, .24, .2); add(golpe(.7, 1.3), S['você'] - .04, .36)
# ---- 3: o café prometido ----
fio(T['C1'], .2, -.6, 1.4); add(rangido(.4, .4, 170), S['descobrir'], .16); add(respiro(1., .35), S['qm1'], .24)
fio(T['C2'] + .1, .16, .6, 1.5); add(baque(.8, 120), S['amanhã'], .36); add(sopro(.8), S['amanhã'], .26)
for i, d in enumerate((.02, .3, .52)): add(talher(1.1, 2300 + 160 * i), T['C3'] + d, .3, .2)
for i in range(4): add(talher(1.3 - .25 * i, 2150), S['cf1'] + .03 + i * .13, .36, .2)
# ---- 4: o silêncio ----
add(estocada(.7, .9), S['gritou'], .24); add(asa(1.3), S['gritou'] + .02, .46); fio(T['D2'] - .55, .30, .2, 1.9, corta=S['parou'] + .01 - (T['D2'] - .55))
add(golpe(1.3, 1.6), S['hora'], .64); add(folhas(.8, 1.7), S['hora'], .46); add(rangido(.6, .8, 92), S['hora'] + .04, .34)
# ---- 5: a porta ----
for i in range(3): add(passo(1.), T['E1'] + .06 + i * .17, .3, .5 - .2 * i)
add(folhas(.3, .6), S['bater'] + .1, .18, .3); add(coracao(1.), S['porta'], .4); add(coracao(1.), S['porta'] + .55, .44); add(talher(.7, 2600), T['E2'] + .1, .16, -.2)
add(crescente(.6, .8), S['el2'] - .55, .26); add(garras(1.3), S['el2'] + .07, .6); add(estocada(.7, 1.), S['el2'] + .08, .22)
# ---- 6: a benzedeira ----
for k in (1, 7, 13): add(baque(1.3, 176), S['bateram'] + k / 30, .6, .3); add(rangido(.12, .3, 210), S['bateram'] + k / 30, .14, .3)
add(baque(1.2, 170), S['cedo'] + 2 / 30, .56, .3); add(rangido(.95, 1., 138), T['F2'] + .04, .36, .3); add(lampiao(1.), S['benzedeira'] + .1, .2)
for i in range(4): add(folhas(.24, .9), T['F3'] + .1 + i * .33, .26, .2)
add(lampiao(.9), S['inteira'], .18, .3)
# ---- 7: o segredo ----
add(talher(1.1, 2500), S['cf2'] - .02, .32, .2); add(sopro(.5, .7), S['ficou'], .16); add(respiro(.8, .5), S['quieta'], .2, -.2)
for i in range(6): add(passo(.9 - .1 * i), T['G3'] + .05 + i * .19, .24, .1 + .1 * i)
add(janela(1.), T['G4'] - .02, .46); add(respiro(1.1, .35), T['G4'] + .2, .28, -.4); add(sussurros(.6, .9), T['G4'] + .22, .22, .4); add(asa(.9), T['G4'] + .5, .34, .5)
# ---- 8: a febre ----
for t in np.arange(T['H1'] + .1, T['H3'], .82): add(coracao(.8), t, .30)
for t in (S['fi1'], S['ardia'] + .1, S['febre'] - .1): add(respiro(1., .55, True), t, .22, -.3)
add(rangido(.5, .5, 160), T['H1'] + .5, .16, -.3)
for i in range(7): add(passo(1.2), T['H3'] + .02 + i * .18, .34, -.2)
add(respiro(1.1, .4), T['H3'] + .3, .24, -.2); fio(S['qm3'] - .05, .14, .6, 1.2)
# ---- 9: comadre ----
add(baque(1., 150), T['I1'] + .02, .4, -.4); add(pano(1., .3), T['I1'] + .28, .26, -.2); add(pavio(.7), T['I1'] + .6, .14)
add(rangido(.3, .4, 220), S['tomou'], .14); add(respiro(1.1, .5), S['gole'] - .06, .34, .1); add(baque(.5, 210), S['gole'] + .34, .24); add(talher(.9, 2400), S['cf3'] + .3, .22, .1)
add(crescente(.8, .8), S['mt2'] - .8, .24); add(golpe(1.2, 1.7), S['mt2'], .56); add(asa(1.6), S['mt2'] + .04, .58); add(asa(1.4), S['pr2'] + .1, .5); add(estocada(.7, 1.3), S['pr2'], .22)
ap = (J['F']['bz2'] + 2) / 30; add(sopro(1.4, .4), ap - .04, .46); add(golpe(1.1, 1.6), ap, .5); add(sussurros(.6, .8), ap + .25, .2, .3)
# ---- 10: e na sua rua? ----
fio(T['K1'] + .06, .30, .2, 1.55)
for k in (0, 7, 14): add(baque(1.4, 172), S['aparecer'] + k / 30, .66, .1); add(rangido(.12, .3, 200), S['aparecer'] + k / 30, .14, .1)
add(rangido(.9, 1.1, 104), S['pedindo'] + .1, .4, .1); add(talher(1.2, 2350), S['cf4'] + .12, .34, .2); add(garras(1.), S['cf4'] + .04, .34); add(crescente(.8, 1.), DUR - .82, .34); add(asa(1.7), DUR - .42, .6)

W = 1.0 * reverb(eco.stereo(), .55, 2.2)[:n]; W = np.pad(W, ((0, max(0, n - len(W))), (0, 0))); i0, i1 = int(SIL[0] * SR), int(SIL[1] * SR); W[i0:i1] *= .0
fit = lambda x: np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]; am = fit(amb.stereo()); r = int(.03 * SR); g = np.ones(n); g[i0:i1] = .12; g = np.convolve(g, np.ones(r) / r, 'same')
music, sx = fit(music) + .55 * am * g[:, None], fit(sfx.stereo()) + .5 * W
for x in (music, sx): j = int(.05 * SR); x[-j:] *= np.linspace(1, 0, j)[:, None]
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR); sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR); print('stems:', round(n / SR, 2), 's')
