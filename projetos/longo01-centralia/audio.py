"""LONGO01 — Centrália (8 min, 16:9): trilha por capítulo + efeitos pontuais. Só escreve STEMS; a mix fica com tools/mix.py.
Mesmo sintetizador dos Shorts (tools/synth.py). Nenhum arquivo gravado de terceiros foi usado (todos os sons são sintetizados aqui).
Trilha: tema de mistério em Lá menor que muda de roupa a cada capítulo, para não cansar em 8 minutos.
No trecho do Todd (re-gancho e quintal) a trilha vira só um pad baixo, sem percussão; volta no capítulo do dinheiro."""
import sys, os, json, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from synth import *

HERE = os.path.dirname(os.path.abspath(__file__))
PH = json.load(open(os.path.join(HERE, 'work', 'phrases.json'))); DUR = PH['duration']; P = PH['phrases']
SHOT = {}
for l in open(os.path.join(HERE, 'work', 'storyboard.txt'), encoding='utf-8'):
    m = re.match(r'\s*([\d.]+)s\s+(\w+)\s+(\w+)', l)
    if m: SHOT[m.group(2)] = (float(m.group(1)), m.group(3))
IDS = list(SHOT); END = {k: (SHOT[IDS[i + 1]][0] if i + 1 < len(IDS) else DUR) for i, k in enumerate(IDS)}
sh = lambda k: SHOT[k][0]; ph = lambda n: P[n]['start']; pf = lambda n, df=0: (P[n]['f0'] + df) / 30

# ---------------- trilha ----------------
BPM = 84; B = 60 / BPM; mus = Track(DUR)
CAP = [  # (início em s, estilo)
    (0, 'tensao'), (sh('B01'), 'cidade'), (sh('C01'), 'escuro'), (sh('D01'), 'planos'), (sh('E01'), 'tensao'),
    (sh('E08'), 'todd'), (sh('E16'), 'escuro'), (sh('F01'), 'planos'), (sh('G03'), 'vazio'), (sh('H01'), 'tensao'), (DUR + 1, None)]
PROG = [('A', ['A3', 'C4', 'E4']), ('F', ['F3', 'A3', 'C4']), ('C', ['G3', 'C4', 'E4']), ('E', ['G#3', 'B3', 'E4'])]
PROG_M = [('C', ['G3', 'C4', 'E4']), ('G', ['G3', 'B3', 'D4']), ('A', ['A3', 'C4', 'E4']), ('F', ['F3', 'A3', 'C4'])]
ROOT = {'A': 'A1', 'F': 'F1', 'C': 'C2', 'E': 'E2', 'G': 'G1'}
MOTIF = ['E5', 'C5', 'B4', 'A4', 'B4', 'C5', 'B4', 'G#4']
def estilo(t):
    for i in range(len(CAP) - 1):
        if CAP[i][0] <= t < CAP[i + 1][0]: return CAP[i][1]
    return 'tensao'
bar = 0; t = 0.0
while t < DUR + 1:
    st = estilo(t); prog = PROG_M if st == 'cidade' else PROG; r, ch = prog[bar % 4]
    if st == 'todd':   # só pad, bem baixo
        mus.add(pad([hz(n) for n in ch], 4 * B + .5, 900, 1.2, 1.2), t, .10)
    else:
        for k in range(4):
            tb = t + k * B
            if st in ('tensao', 'escuro', 'planos'): mus.add(bass(hz(ROOT[r]), B * .7, .8), tb, .26 if st != 'escuro' else .2, pan=-.1)
            if st == 'cidade': mus.add(bass(hz(ROOT[r]), B * .8, .7), tb, .22, pan=-.1)
            if st == 'vazio' and k == 0: mus.add(bass(hz(ROOT[r]), 4 * B, .5), tb, .18)
            if st in ('tensao', 'planos'): mus.add(hat(.3), tb + B / 2, .03, pan=.3)
            if st == 'planos' and k % 2: mus.add(snare(.12), tb, .03, pan=.1)
            if st == 'cidade':
                for j in range(2): mus.add(pluck(hz(ch[(k * 2 + j) % 3]) * 2, .5, .6), tb + j * B / 2, .06, pan=.25)
            if st in ('tensao', 'escuro', 'vazio'):
                mus.add(marimba(hz(MOTIF[(bar * 4 + k) % 8]), B * 1.2, .5), tb, .045 if st != 'vazio' else .035, pan=.2)
        if st in ('escuro', 'vazio', 'tensao'): mus.add(pad([hz(n) for n in ch], 4 * B + .4, 1200, .8, 1.0), t, .05)
    bar += 1; t = bar * 4 * B
music = reverb(mus.stereo(), .15, 1.4)
n = int((DUR + .05) * SR); music = music[:n]
if len(music) < n: music = np.pad(music, ((0, n - len(music)), (0, 0)))
music[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))[:, None]
fade = int(1.2 * SR); music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
# perigo do Todd (o chão abre → a medição): trilha some de vez; volta em rampa
a0, a1 = int(sh('E10') * SR), int(sh('E15') * SR); env = np.ones(n)
env[a0:a1] = .0; r0 = int(.6 * SR); env[a0 - r0:a0] = np.linspace(1, 0, r0); env[a1:a1 + 3 * r0] = np.linspace(0, 1, 3 * r0)
music *= env[:, None]

# ---------------- efeitos (sintetizados) ----------------
sfx = Track(DUR)
def whoosh(dur=.5, vel=1., f1=600, f2=5000): t = t_(dur); return bandpass(RNG.uniform(-1, 1, len(t)), f1, f2) * np.sin(np.pi * t / dur) ** 2 * vel
def crackle(dur, vel=1.):
    t = t_(dur); x = lowpass(RNG.uniform(-1, 1, len(t)), 900) * .4
    for _ in range(int(dur * 22)): k = RNG.integers(0, max(1, len(t) - 400)); x[k:k + 400] += bandpass(RNG.uniform(-1, 1, 400), 1500, 7000)[:len(x[k:k + 400])] * np.exp(-np.arange(len(x[k:k + 400])) / 60)
    return x * np.minimum(1, t / .3) * np.minimum(1, (dur - t) / .3) * vel
def rumble(dur, vel=1.): t = t_(dur); x = lowpass(RNG.uniform(-1, 1, len(t)), 260) * (1 + .5 * np.sin(2 * np.pi * 7 * t)); return x * np.sin(np.pi * t / dur) * vel * 1.4
def wind(dur, vel=1.): t = t_(dur); x = bandpass(RNG.uniform(-1, 1, len(t)), 300, 1500) * (.6 + .4 * np.sin(2 * np.pi * .3 * t)); return x * np.minimum(1, t / .6) * np.minimum(1, (dur - t) / .6) * vel
def hiss(dur, vel=1.): t = t_(dur); return bandpass(RNG.uniform(-1, 1, len(t)), 3000, 9000) * np.minimum(1, t / .05) * np.minimum(1, (dur - t) / .15) * vel * .6
def stamp(vel=1.): t = t_(.25); return (np.sin(2 * np.pi * 160 * t) * np.exp(-t * 30) + bandpass(RNG.uniform(-1, 1, len(t)), 400, 3000) * np.exp(-t * 50) * .7) * vel
def thud(vel=1.): t = t_(.3); return (np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 20)) * t) * np.exp(-t * 14) + lowpass(RNG.uniform(-1, 1, len(t)), 600) * np.exp(-t * 25) * .5) * vel
def paper(vel=1.): t = t_(.3); return bandpass(RNG.uniform(-1, 1, len(t)), 2000, 8000) * (RNG.uniform(0, 1, len(t)) > .6) * np.sin(np.pi * t / .3) * vel
def pin(vel=1.): t = t_(.08); return (bandpass(RNG.uniform(-1, 1, len(t)), 1500, 6000) * np.exp(-t * 80) + np.sin(2 * np.pi * 700 * t) * np.exp(-t * 60) * .4) * vel
def tick(vel=1.): t = t_(.03); return bandpass(RNG.uniform(-1, 1, len(t)), 3000, 9000) * np.exp(-t * 200) * vel
def ping(vel=1., f=2600): t = t_(.4); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 10) * vel
def kaching(vel=1.):
    t = t_(.15); rat = bandpass(RNG.uniform(-1, 1, len(t)), 3000, 9000) * (np.sin(2 * np.pi * 40 * t) > 0) * .5
    return np.concatenate([rat * vel, ping(vel, 2100) + ping(vel * .8, 2650)])
def ouch(vel=1., f0=900): t = t_(.18); f = f0 * (1 + .6 * np.sin(np.pi * t / .18)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .18) * vel * .5
def crunch(vel=1.): t = t_(.5); return bandpass(RNG.uniform(-1, 1, len(t)), 300, 4000) * (RNG.uniform(0, 1, len(t)) > .5) * np.exp(-t * 6) * vel
def beep(vel=1., d=.08, f=1200): t = t_(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / .005) * np.minimum(1, (d - t) / .005) * vel * .6
def static(dur, vel=1.): t = t_(dur); return bandpass(RNG.uniform(-1, 1, len(t)), 1000, 5000) * np.sin(np.pi * t / dur) * vel * .4
def engine(dur, vel=1., f0=70): t = t_(dur); f = f0 * (1 + .08 * np.sin(2 * np.pi * 1.3 * t)); return lowpass(saw(f, t, 12) * (1 + .3 * np.sin(2 * np.pi * 31 * t)), 900) * np.minimum(1, t / .2) * np.minimum(1, (dur - t) / .3) * vel * .5
def step(vel=1.): t = t_(.12); return lowpass(RNG.uniform(-1, 1, len(t)), 500) * np.exp(-t * 35) * vel
def splash(vel=1.): t = t_(.7); return lowpass(RNG.uniform(-1, 1, len(t)), 2500) * np.exp(-t * 5) * vel

# camada de ambiente por cenário + transição suave quando o cenário muda
prev = None
for k in IDS:
    t0, setn = SHOT[k]; t1 = END[k]; d = t1 - t0
    if prev is not None and setn != prev: sfx.add(whoosh(.45, .5, 400, 3500), t0 - .25, .18)
    if setn == 'mina': sfx.add(crackle(d, .5), t0, .12); sfx.add(rumble(d, .3), t0, .1)
    elif setn == 'quadro': sfx.add(paper(.7), t0 + .05, .2); sfx.add(pin(.8), t0 + .2, .18)
    elif setn in ('rua', 'estrada'): sfx.add(wind(d, .5), t0, .08)
    elif setn == 'aterro': sfx.add(wind(d, .4), t0, .07)
    elif setn == 'quintal': sfx.add(wind(d, .45), t0, .07)
    prev = setn

# pontuais (presos às frases/tomadas)
for k in range(int(sh('A02') / .22)): sfx.add(ouch(.45, 800 + 200 * (k % 2)), .05 + k * .22, .12)    # pé quente no gancho
sfx.add(rumble(1.6, 1.), 29 / 30 - .3, .35); sfx.add(whoosh(.9, 1., 200, 2500), 29 / 30 - .1, .3)     # coluna de fumaça
sfx.add(engine(END['A05'] - sh('A05'), .8), sh('A05'), .25); sfx.add(splash(.8), sh('A06') + .1, .25)
sfx.add(kaching(1.), sh('A08') + .2, .3); sfx.add(crackle(END['A11'] - sh('A11'), 1.), sh('A11'), .22)
sfx.add(thud(.8), sh('A12') + .3, .25)                                                              # saco de lixo na calçada
sfx.add(crunch(.7), sh('B07') + .3, .25)                                                            # antracito
sfx.add(whoosh(.8, .7, 200, 2000), sh('B12') + .2, .2); sfx.add(ping(.5, 1760), sh('B13') + .4, .18)  # comida + ar / faísca
sfx.add(whoosh(.4, .8, 300, 3000), sh('C05') + .2, .25); sfx.add(crackle(END['C05'] - sh('C05'), 1.), sh('C05') + .2, .3)
sfx.add(stamp(1.), pf(66), .35)                                                                     # LENDA
sfx.add(splash(.9), sh('C10') + .3, .25); sfx.add(hiss(1.4, .8), sh('C10') + .5, .25)
sfx.add(thud(1.), sh('C12') + .05, .4); sfx.add(stamp(1.), pf(80, 10), .35)                         # NÃO ESTAVA · FECHADA
for k in range(8): sfx.add(tick(.7), sh('D02') + .6 + k * .09, .25)                                  # US$ 30 mil
sfx.add(engine(END['D05'] - sh('D04'), .8), sh('D04'), .22)
sfx.add(stamp(1.1), pf(97), .4)                                                                     # PLANO A ✗
sfx.add(splash(.7), sh('D07') + .4, .22); sfx.add(wind(END['D08'] - sh('D08'), .9), sh('D08'), .18)  # furos / inverno
sfx.add(paper(1.), sh('D09') + .3, .25)
sfx.add(stamp(1.1), pf(112, 15), .4)                                                                # PLANO C ✗
for k in range(8): sfx.add(tick(.7), sh('D12') + 1 + k * .5, .2)
sfx.add(thud(1.), sh('D16') + .05, .4); sfx.add(crackle(END['D16'] - sh('D16'), 1.), sh('D16'), .3)  # NÃO ESTAVA
for k in range(6): sfx.add(tick(.7), sh('E01') + .5 + k * .12, .22)                                  # termômetro sobe
sfx.add(hiss(1.0, .6), sh('E02') + .3, .18)
for k in range(5): sfx.add(step(.6), sh('E03') + k * .3, .2, pan=.3)
sfx.add(hiss(.8, .7), sh('E05') + .1, .22); sfx.add(ping(.6, 1500), sh('E06') + .6, .22)
sfx.add(hiss(END['E09'] - sh('E09'), .6), sh('E09'), .18)                                           # vapor no quintal
sfx.add(crunch(1.), sh('E10') + 1.2, .45); sfx.add(rumble(1.2, 1.), sh('E10') + 1.1, .4)             # o chão abre
sfx.add(hiss(END['E11'] - sh('E11'), .8), sh('E11'), .2)
sfx.add(whoosh(.6, .8, 300, 2500), sh('E13') + 1.0, .25)                                            # o primo puxa
for k in range(4): sfx.add(beep(.8, .08, 1500), sh('E14') + 1 + k * .25, .22)                       # medidor de CO
sfx.add(static(END['E16'] - sh('E16'), .7), sh('E16'), .12)
sfx.add(paper(1.), sh('F01') + .3, .22)
for k in range(12): sfx.add(tick(.7), sh('F02') + 2.2 + k * .2, .2)
sfx.add(kaching(1.), sh('F02') + 4.8, .3); sfx.add(kaching(.9), sh('F04') + .6, .28); sfx.add(stamp(.9), sh('F04') + 1.4, .3)
for k in range(3): sfx.add(pin(.9), pf(177, k * 8), .25)                                            # placas VENDIDA
for k in range(5): sfx.add(thud(.9), sh('F07') + .4 + k * .6, .3); sfx.add(rumble(.6, .5), sh('F07') + .4 + k * .6, .15)
sfx.add(stamp(1.1), pf(190, 10), .4)                                                                # DESAPROPRIADA
sfx.add(thud(.8), sh('F11') + 1.2, .3)                                                              # martelo do juiz
sfx.add(stamp(1.), sh('F12') + 1.0, .35)                                                            # CEP cancelado
sfx.add(paper(.8), sh('G01') + .3, .2)
for k in range(6): sfx.add(tick(.6), sh('G02') + .6 + k * .3, .18)
sfx.add(hiss(END['G05'] - sh('G05'), .5), sh('G05'), .15)
for k in range(3): sfx.add(thud(.7), sh('G07') + .3 + k * .5, .22)                                  # enterraram a estrada
for k in range(4): sfx.add(beep(.6, .08, 1300), sh('G10') + 1.2 + k * .3, .18)
for k in range(10): sfx.add(tick(.5), sh('G11') + .4 + k * .15, .16)
sfx.add(thud(.9), sh('H06') + .3, .3)                                                               # o saco de lixo de novo

sx = sfx.stereo()[:n]
if len(sx) < n: sx = np.pad(sx, ((0, n - len(sx)), (0, 0)))
sf.write(os.path.join(HERE, 'work', 'music.wav'), music.astype(np.float32), SR)
sf.write(os.path.join(HERE, 'work', 'sfx.wav'), sx.astype(np.float32), SR)
print('stems:', round(len(music) / SR, 2), 's')
