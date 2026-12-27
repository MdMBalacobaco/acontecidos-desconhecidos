"""EP31 — a perna cabeluda: pulos pesados na pedra, unhas no teto, rádio que apita, carimbo e um frevo original que nasce do medo. Silêncio: a folha vazia ("faltou notícia").
Só escreve STEMS (work/music.wav e work/sfx.wav); a mix fica com tools/mix.py. Os tempos vêm da voz (work/phrases.json e work/shots.json)."""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'tools'))
from synth import *
from som_terror import *
P = json.load(open(os.path.join(HERE, 'work', 'phrases.json'))); DUR = P['frames'] / 30; J = json.load(open(os.path.join(HERE, 'work', 'shots.json')))
S = {k: v / 30 for k, v in J['F'].items()}; T = {s[0]: s[1] / 30 for s in J['SHOTS']}; n = int((DUR + .05) * SR)
sfx = Track(DUR); amb = Track(DUR); fv = Track(DUR); add = lambda x, t, g=.3, pan=0.: sfx.add(x, t, g, pan)
pousos = lambda a, z, per, ini, fr=.86: [t for k in range(40) if a <= (t := a + (per * (k + fr) - ini) / 30) < z]      # quando a perna encosta no chão (mesmo ciclo do story.js)
def pisada(vel=1.): return somar([(baque(1.1, 74), 0), (passo(1.2), .01), (folhas(.12, .5), .02)]) * vel                # calcanhar pesado descalço
def unhas(vel=1.): return somar([(osso(.5), .0), (osso(.4), .035), (osso(.35), .065)]) * vel
def chiado(dur, vel=1.): t = t_(dur); return borda(bandpass(ruido(len(t)), 900, 4200) * (.5 + .5 * lento(len(t), 9, 21)) + fm(1900 + 900 * lento(len(t), 5, 22)) * .16, .04, .06) * vel * .5

# ---- trilha e ambiente ----
SIL = (S['no1'] + .30, S['ele2'] - .02)               # silêncio do episódio: a folha vazia
music = leito(DUR, [(0, .9), (S['só'], .7), (S['cabeluda'], .95), (T['B0'], .55), (T['B1'], .35), (T['B2'], .9), (T['B3'], .8), (T['C1'], .45), (T['C2'], .7), (T['D1'], .4), (T['D3'], .85), (T['E1'], .7), (S['rasteira'], 1.), (T['E3'], .9), (T['G1'], .45), (T['G4'], .6), (T['G5'], .8), (T['H1'], .75), (T['H3'], .95), (T['I1'], .55), (S['me2'], .5), (T['J1'], 0.), (S['e2'] - .1, 0.), (T['K1'] + .3, .75), (T['K2'], .9), (DUR, 1.)],
              calar=[SIL, (S['me2'] - .25, S['me2'] - .01)], tom='F1', pulso=[(0, S['só'], 96), (T['B2'], T['C1'], 92), (T['D3'], T['E3'], 88), (T['K1'], DUR - .2, 90)])
for a, z, g, sm in [(0, T['B1'], .7, 0), (T['B3'], T['C2'], .7, 1), (T['C3'], T['G1'], .7, 2), (T['I1'], T['J1'], .7, 3), (T['K1'], DUR, .7, 4)]: amb.add(grilos(z - a, g, sm), a, .5, -.25); amb.add(vento(z - a, .9, sm + 11), a, .5, .2)
amb.add(vento(T['I1'] - T['H1'], .5, 31), T['H1'], .4)

# ---- frevo original (compasso rápido, metais em pergunta e resposta) ----
bpm = 152; q = 60 / bpm; t0, t1 = T['J1'], T['K1'] + .02; mel = [('F4', .5), ('A4', .25), ('C5', .25), ('D5', .5), ('C5', .25), ('A4', .25), ('A#4', .5), ('G4', .25), ('A#4', .25), ('D5', .5), ('C5', .5), ('E5', .25), ('D5', .25), ('C5', .25), ('A#4', .25), ('A4', .25), ('G4', .25), ('F4', .5), ('C5', .25), ('D#5', .25), ('F5', .5), ('C5', .5), ('F5', 1.)]
t = t0; i = 0
while t < t1 - .06:
    nt, d = mel[i % len(mel)]; dur = d * q * .9
    if t + dur < t1 + .1: fv.add(brass(hz(nt), dur, .9), t, .30, -.15); fv.add(brass(hz(nt) * 2 ** (-5 / 12), dur, .7), t, .16, .25)
    t += d * q; i += 1
t, k = t0, 0
while t < t1 - .05:
    fv.add(snare(.55 if k % 4 else 1.), t, .24, .1)
    if k % 2 == 0: fv.add(snare(.4), t + q / 8, .16, .1)
    if k % 4 == 0: fv.add(kick(1.), t, .5); fv.add(bass(hz('F2' if (k // 8) % 2 == 0 else 'C2'), q * .45, 1.), t, .34)
    if k % 4 == 2: fv.add(hat(1., True), t, .16, -.3); fv.add(brass(hz('C3'), .09, .9), t, .16)
    t += q / 4 * 1.; k += 1
music = music[:n] + .55 * np.pad(amb.stereo(), ((0, max(0, n - len(amb.stereo()))), (0, 0)))[:n] + 1.15 * reverb(fv.stereo(), .16, 1.4)[:n]

# ---- 1: a rua ----
add(golpe(1., 1.5), 0, .42); add(respiro(.8, .3), 0, .2, -.3)
for t in pousos(0, T['A2'], 19, 9): add(pisada(1.), t, .52, -.1)
add(pisada(1.5), S['pe1'], .66, -.05); add(golpe(.9, 1.4), S['pe1'], .44); add(respiro(1., .45), S['pe1'] + .08, .28, .4); add(lampiao(1.), S['pe1'] + .04, .2, .4)
add(crescente(.9, .9), S['cabeluda'] - .95, .26); add(folhas(.55, 1.5), S['cabeluda'] - .02, .4); add(estocada(.6, 1.1), S['cabeluda'] + .06, .22); add(rangido(.5, .5, 240), S['cabeluda'] + .1, .16)
# ---- 2: a casa ----
add(baque(.9, 120), S['setenta'] - .2, .3, .1); add(baque(1., 92), S['setenta'] + .34, .4, .2); add(coruja(.7), T['B0'] + .1, .16, -.5)
for i, d in enumerate((.12, .42, .78, 1.05, 1.3)): add(talher(1., 2800 + 240 * i), T['B1'] + d, .26, .3 * (-1) ** i)
add(sussurros(.7, .8), S['contaram'], .2, -.4)
for t in [T['B2'] + .06] + pousos(T['B2'], T['B3'], 16, 4): add(pisada(.8), t, .42, -.5); add(unhas(1.), t + .03, .3, -.5)
add(crescente(.5, .8), S['parede'] - .5, .2); add(talher(1.6, 2300), S['parede'] + .06, .4, .1)
for i in range(5): add(rangido(.34, .7, 130 + 10 * (i % 2)), T['B3'] + .08 + i * .34, .26, .2 * (-1) ** i)
add(sopro(1.1), S['telhado'] + .14, .34, .1); add(golpe(.8, 1.), S['telhado'] + .2, .3)
# ---- 3: o jornal ----
for i in range(5): add(passo(1.), T['C1'] + .06 + i * .17, .22, -.1)
add(folheto(1.3), S['jornal'] - .12, .4, .1); add(respiro(.9, .4), S['jornal'] + .08, .22, -.4)
add(pano(1.2, .3), T['C2'], .32); add(baque(1.1, 100), T['C2'] + .3, .44); add(pano(1.3, .22), S['fantasma'] + .3, .36, .2); add(baque(.8, 82), S['fantasma'] + .5, .36, .2)
add(pisada(.7), S['policial'] + .12, .34, .5); add(respiro(.8, .35), S['policial'] + .16, .22, -.2)
# ---- 4: o padre ----
add(sino(1., 196, 2.6), T['D1'] + .02, .30, -.1); add(coro(T['E1'] - T['D1'], .8), T['D1'], .22)
for i in range(5): add(pano(.6, .12), S['garantiu'] - .1 + i * .4, .16, -.2)
add(pisada(.8), S['garantiu'] + .42, .36, .3); add(crescente(.5, .8), S['existia'] - .5, .22); add(estocada(.6, 1.), S['existia'] + .1, .22)
# ---- 5: a rasteira ----
for i in range(5): add(janela(.6), T['E1'] + .08 + i * .17, .28, .4 * (-1) ** i)
for t in pousos(T['E1'], T['E2'], 15, 6): add(pisada(.8), t, .34)
for i in range(3): add(passo(.6), T['E2'] + .1 + i * .3, .18, -.3)
add(sopro(1.5, .35), S['rasteira'] - .16, .5, .3); add(baque(1.3, 130), S['rasteira'] + .02, .62); add(assobiof(1., .6), S['rasteira'] + .1, .26, -.3); add(golpe(1.1, 1.3), S['rasteira'] + .84, .56, -.4)
for i in range(3): add(pisada(.6), T['E3'] + .28 + i * .5, .30, .3)
# ---- 6: o rádio ----
add(chiado(T['G2'] - T['G1'], 1.), T['G1'], .24); add(tique(2.4), T['G2'] + .02, .5, -.4); add(lampiao(1.2), T['G2'] + .04, .22, -.4)
for i in range(3): add(pisada(.5), T['G1'] + .35 + i * .38, .2, .4)
add(chiado(.3, .8), S['an2'] - .12, .22)
add(folheto(1.2), S['no1'] - .1, .36, .2); add(rangido(.3, .4, 210), S['faltou'], .14)
q2 = T['G3'] + .1
while q2 < T['H1'] - .05: add(tique(1.6 if SIL[0] < q2 < SIL[1] else 1.), q2, .34, .35); q2 += .5
add(crescente(.45, .8), S['inventou'] - .2, .24); add(golpe(.9, 1.3), S['inventou'] + .3, .4)
# ---- 7: a censura ----
add(baque(1., 58), T['H1'] + .03, .42); add(rangido(.6, .7, 96), T['H1'] + .2, .22, .2)
for w, g in [('no2', 1.), ('verdade', 1.)]: add(baque(1.2, 118), S[w] + 2 / 30, .58 * g, -.1); add(folheto(1.), S[w] + 2 / 30, .24)
add(baque(1.6, 84), S['cortava'] + 1 / 30, .8); add(golpe(1., 1.3), S['cortava'] + 1 / 30, .5); add(folheto(1.4), S['cortava'] + 1 / 30, .3)
for t in [T['H4'] + .03] + pousos(T['H4'], T['I1'], 15, 5): add(pisada(.7), t, .36, -.3 + .5 * (t - T['H4']))
add(psiu(.6), S['passava'] - .02, .12, -.2)
# ---- 8/9: o frevo ----
add(vento(T['J1'] - T['I1'], 1., 41), T['I1'], .3); add(baque(.8, 210), S['me2'] - 1 / 30, .4); add(pano(1.6, .24), S['me2'] - 1 / 30, .56); add(lampiao(1.2), S['me2'] + .05, .24)
add(crescente(.4, .8), T['J1'] - .42, .24); add(golpe(.8, 1.), T['J1'], .3)
for t in np.arange(T['J2'] + .1, T['K1'], 1 / 1.75): add(pisada(.7), t, .30)
for t in (S['carnaval'], S['frevo']): add(assobiof(.9, .3), t + .1, .18, .4)
# ---- 10: e você? ----
add(sopro(1.2, .7), T['K1'], .4); add(golpe(.9, 1.6), T['K1'] + .02, .4)
for i in range(4): add(pisada(.5), S['você'] + .19 + i * .42, .30, .1)
for t in pousos(T['K2'], DUR - .12, 17, 1): add(pisada(1.2), t, .56)
add(baque(.7, 240), S['cedo'] + .02, .34, .3); add(lampiao(1.3), S['cedo'] + .04, .24, .3); add(coracao(1.), S['cedo'] + .3, .5); add(crescente(.9, 1.), DUR - .92, .34)

fit = lambda x: np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]; music, sx = fit(music), fit(sfx.stereo())
for x in (music, sx): j = int(.05 * SR); x[-j:] *= np.linspace(1, 0, j)[:, None]
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR); sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR); print('stems:', round(n / SR, 2), 's')
