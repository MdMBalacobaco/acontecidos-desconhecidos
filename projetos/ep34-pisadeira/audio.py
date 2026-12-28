"""EP34 — a Pisadeira: unha na telha, pó caindo, molas que afundam, respiração presa. Silêncio: depois de "a voz não sai".
Só escreve STEMS (work/music.wav e work/sfx.wav); a mix fica com tools/mix.py. Os tempos vêm da voz (work/phrases.json e work/shots.json)."""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'tools'))
from synth import *
from som_terror import *
P = json.load(open(os.path.join(HERE, 'work', 'phrases.json'))); DUR = P['frames'] / 30; J = json.load(open(os.path.join(HERE, 'work', 'shots.json')))
S = {k: v / 30 for k, v in J['F'].items()}; T = {s[0]: s[1] / 30 for s in J['SHOTS']}; n = int((DUR + .05) * SR)
sfx = Track(DUR); amb = Track(DUR); eco = Track(DUR)
def add(x, t, g=.3, pan=0., sala=0.): sfx.add(x, t, g, pan); (eco.add(x, t + .02, g * sala, -pan) if sala else None)
def peso(t, k=1.): add(golpe(1.1 * k, 1.5), t, .52); add(molas(1.2 * k), t + .01, .56, 0, .2); add(baque(1.3 * k, 62), t, .5)
def preso(t, g=.34, pan=0.): add(respiro(1.3, .28), t, g, pan)          # ar que entra e para

# ---- trilha e ambiente ----
SIL = (S['sai'] + .34, T['F1'] - .03)
music = leito(DUR, [(0, 1.), (T['A2'], .85), (S['peito'], 1.), (T['B1'], .5), (S['pisadeira'], 1.), (T['C1'], .75), (T['C2'], .5), (T['D1'], .85), (T['D2'], .35), (T['D3'], .3), (T['E1'], .9), (T['E2'], 1.), (T['E3'], 1.), (T['F1'], .25), (T['F2'], .55), (T['G1'], .15), (T['G2'], .3), (S['nenhuma'], 1.), (T['H1'], .4), (T['H2'], .9), (T['I1'], .55), (S['sufoca'], .95), (T['I2'], .7), (S['demônio'], 1.), (T['J1'], .5), (S['peso'], 1.), (T['K1'], .4), (T['K2'], .3), (T['L1'], .4), (T['L2'], .85), (DUR, 1.)],
              calar=[SIL, (S['mundo'] + .42, T['J2'] - .02)], tom='D1', pulso=[(0, T['B1'], 76), (T['D1'], T['D2'], 80), (T['E1'], SIL[0], 88), (S['nenhuma'], T['H1'], 84), (T['I1'], T['J1'], 80), (S['peso'], T['K1'], 72), (T['L2'], DUR - .3, 86)])
for a, z, g, s in [(T['B1'], T['C2'], .8, 0), (T['K1'], T['L1'], .35, 2)]: amb.add(grilos(z - a, g, s), a, .5, -.25)
for a, z, g, s in [(0, T['B1'], .35, 1), (T['B1'], T['C2'], .9, 2), (T['C2'], T['F1'], .4, 3), (T['H1'], T['I1'], 1.2, 4), (T['J1'], T['K1'], .6, 5), (T['L1'], DUR, .35, 6)]: amb.add(vento(z - a, g, s + 11), a, .5, .2)
for a, z in ((T['C2'], T['D1']), (T['D3'], T['E2'] + .05), (T['H1'], S['senta2'])):          # quem dorme ronca
    for t in np.arange(a + .05, z - .3, 1.25): add(ronco(.9, .85), t, .20, -.3)

# ---- 1: no seu peito ----
add(golpe(1.2, 1.7), 0, .5); add(molas(1.), .02, .42); preso(S['acordou'] + .05); add(pano(.8, .4), S['conseguir'], .24, .3); add(crescente(.5, .8), S['mexer'] - .5, .24); add(estocada(.8, 1.1), S['mexer'], .26); add(rosnado(.8, .6, 70), S['mexer'] + .05, .22)
for i in range(4): add(unha(.35, .12, 700), T['A2'] + .35 + i * .16, .16, .3 - .2 * i)
add(crescente(.6, .8), S['peito'] - .62, .22); peso(S['peito'])
# ---- 2: Pisadeira ----
add(coruja(.8), T['B1'] + .25, .2, .5); add(folhas(.6, .6), S['paulo'], .16, -.5); add(crescente(.7, .9), S['pisadeira'] - .72, .28); add(osso(1.1), S['pisadeira'] - .16, .36); add(osso(.9), S['pisadeira'] - .06, .32); add(golpe(1.3, 1.8), S['pisadeira'], .62); add(estocada(.8, 1.2), S['pisadeira'] + .02, .26)
# ---- 3: unha na telha ----
add(unha(1.1, 1.1, 620), T['C1'] + .06, .36, -.2, .2); add(unha(1., .9, 760), S['unha'] - .05, .38, .2, .2)
for i in range(6): add(galho(.35), T['C1'] + .4 + i * .3, .12, .3 - .1 * i)
for i in range(4): add(passo(1.2), S['passa'] + i * .27, .3, -.5 + .35 * i, .2)
add(folhas(1.2, .5), S['passa'] + .1, .22); add(rangido(.5, .6, 120), S['telhado'], .22, .4)
# ---- 4: quem jantou ----
add(barro(.5), T['D1'] + .05, .26, .2); add(rangido(.35, .9, 150), T['D1'] + .04, .34, .2); add(estocada(.6, .9), T['D1'] + .3, .2)
add(talher(1.1, 1500), T['D2'] + .06, .34, .1); add(talher(.8, 1800), T['D2'] + .24, .22, .2); add(ronco(1.4, 1.), T['D3'] + .05, .36, -.3); add(ronco(1.3, 1.), S['barriga'] - .05, .34, -.3)
# ---- 5: desce, e senta ----
for i in range(5): add(unha(.8, .16, 520 + 50 * i), T['E1'] + .04 + i * .19, .28, .3 - .15 * i); add(osso(.6), T['E1'] + .1 + i * .19, .2, -.2 + .1 * i)
add(crescente(.45, .9), S['senta'] - .46, .28); peso(S['senta'], 1.25); add(rosnado(.7, .7, 62), S['senta'] + .25, .24); preso(S['senta'] + .16, .42, -.3)
for t in np.arange(T['E3'] + .1, S['sai'], .52): add(coracao(1.2), t, .36)
add(unha(.7, .5, 1100), S['pessoa'], .2, .5); add(estocada(.7, 1.3), S['gritar'], .26); add(respiro(1.5, .9), S['gritar'] + .05, .4); add(sopro(.5, .5), S['voz'], .16)
# ---- 6: a ciência ----
add(tique(1.4), T['F1'] + .02, .6, .5); preso(T['F1'] + .1, .5)
for i, t in enumerate(np.arange(T['F1'] + .5, T['F2'] - .3, .62)): add(respiro(1., .45, i % 2 == 1), t, .26, -.2)
add(tique(1.), S['acorda'], .3); add(rangido(.3, .5, 90), S['corpo'], .22); add(golpe(.7, 1.2), S['não2'], .32)
# ---- 7: não tem velha ----
add(respiro(1.2, .7, True), T['G1'] + .04, .4); ap = S['velha2'] + 6 / 30; add(tique(1.5), ap, .62, .5); add(molas(1.), ap + .1, .5, .3, .2); add(crescente(.5, .8), S['nenhuma'] - .42, .22); add(golpe(1.2, 1.6), S['nenhuma'] + .1, .56); add(rosnado(.9, .7, 66), S['nenhuma'] + .14, .28, .4)
# ---- 8: a bruxa velha ----
add(janela(.6), T['H1'] + .05, .2, .5); peso(S['senta2'], 1.05); preso(S['senta2'] + .14, .36, -.3); add(sussurros(.8, .7), S['quem2'], .2, .3)
# ---- 9: a sombra pula ----
add(pano(1.4, .5), S['espírito'] - .15, .4, .4); add(sopro(1.2, .5), S['espírito'] - .1, .3, .3); peso(S['sufoca'], .95); preso(S['sufoca'] + .12)
add(sopro(1.7, .5), T['I2'] + .02, .5, -.5); add(pano(1.5, .4), T['I2'] + .04, .42, -.4); peso(S['demônio'], 1.); preso(S['demônio'] + .12)
# ---- 10: um em cada canto ----
add(sopro(1., 1.2), T['J1'] + .05, .3); add(coro(max(.8, T['J2'] - T['J1'] - .5), .5), T['J1'] + .1, .16); add(crescente(.7, 1.), S['peso'] - .72, .3)
peso(S['peso'], 1.4)
for i in range(6): add(molas(.8), S['peso'] + .03 * i, .26, -.8 + .32 * i, .3)
for i in range(3): preso(S['peso'] + .2 + .05 * i, .24, -.6 + .6 * i)
# ---- 11: o remédio ----
add(lampiao(1.), T['K1'] + .06, .22, .3); add(passo(.9), T['K1'] + .2, .26, .4); add(rangido(.4, .6, 130), S['contou'], .2, .4); add(pano(.8, .3), S['remédio'], .2, .3)
add(pano(1.4, .55), S['virar'], .44); add(molas(.6), S['virar'] + .1, .28); add(sopro(1.7, .8), S['virar'] + .2, .46, .6); add(uivo(.25, 1.1, 240), S['virar'] + .25, .12, .7)
# ---- 12: de que lado? ----
add(respiro(1., .8), S['você'], .2); add(pano(1.2, .5), S['dormir'] - .1, .36); add(molas(.6), S['dormir'], .26)
fi = S['lado2'] + 2 / 30; add(crescente(.45, 1.), fi - .46, .3); add(golpe(1.4, 1.4), fi, .66); add(estocada(.8, 1.), fi + .02, .26); add(rosnado(.8, .6, 60), fi + .1, .26, .4); add(unha(.6, .3, 900), fi + .25, .24, .1)

fit = lambda x: np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]
W = fit(reverb(eco.stereo(), .5, 1.4)[:n]); am = fit(amb.stereo()); i0, i1 = int(SIL[0] * SR), int(SIL[1] * SR); r = int(.03 * SR); g = np.ones(n); g[i0:i1] = .08; g = np.convolve(g, np.ones(r) / r, 'same')
music, sx = fit(music) + .55 * am * g[:, None], fit(sfx.stereo()) + .5 * W
for x in (music, sx): j = int(.05 * SR); x[-j:] *= np.linspace(1, 0, j)[:, None]
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR); sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR); print('stems:', round(n / SR, 2), 's')
