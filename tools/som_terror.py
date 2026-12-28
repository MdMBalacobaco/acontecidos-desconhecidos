"""Sons de noite, lenda e susto, todos sintetizados aqui (sem sample de terceiros). Usado a partir do EP27.
Cada função devolve um vetor mono a 48 kHz. Leito: `leito()` faz a trilha de tensão com buracos de silêncio (`calar`)."""
import numpy as np
from scipy import signal
from synth import SR, RNG, t_, hz, lowpass, highpass, bandpass, saw, reverb

ruido = lambda n: RNG.uniform(-1, 1, n)
def borda(x, a=.03, r=.08):
    n = len(x); e = np.ones(n); i, j = min(n, int(a * SR)), min(n, int(r * SR))
    if i: e[:i] *= np.linspace(0, 1, i)
    if j: e[n - j:] *= np.linspace(1, 0, j)
    return x * e
def fm(f): return np.sin(2 * np.pi * np.cumsum(f) / SR)
def lento(n, hz_, sem=0):          # curva aleatória suave 0..1
    r = np.random.default_rng(sem); k = max(4, int(n / SR * hz_) + 4); return np.clip(np.interp(np.linspace(0, k - 1, n), np.arange(k), signal.savgol_filter(r.uniform(0, 1, k), 3, 1)), 0, 1)

# ---------- ambiente ----------
def grilos(dur, vel=1., sem=0):
    t = t_(dur); x = np.zeros(len(t)); r = np.random.default_rng(sem)
    for f, per, v in [(4150, .62, .5), (4620, .81, .32), (3780, 1.13, .22)]:
        fase = (t + r.uniform(0, per)) % per; x += np.sin(2 * np.pi * f * t) * (.5 + .5 * np.sin(2 * np.pi * 34 * t)) ** 2 * np.clip(fase / .04, 0, 1) * np.clip((.26 - fase) / .06, 0, 1) * v
    return borda(x, .4, .25) * vel * .4
def vento(dur, vel=1., sem=1, assobio=.35):
    n = int(dur * SR); g = lento(n, .7, sem); x = lowpass(ruido(n), 420) * (.35 + .9 * g); f = 380 + 260 * lento(n, .5, sem + 9)
    return borda(x * 2.2 + fm(f) * lento(n, 3, sem + 4) * g * .10 * assobio / .35, .5, .5) * vel * .6
def coruja(vel=1.):
    out = np.zeros(int(1.7 * SR))
    for t0, d, f0 in [(0, .22, 395), (.42, .16, 395), (.68, .75, 380)]:
        t = t_(d); x = (fm(f0 * (1 + .03 * np.sin(np.pi * t / d))) + .18 * np.sin(4 * np.pi * f0 * t)) * np.sin(np.pi * t / d) ** .7; i = int(t0 * SR); out[i:i + len(x)] += x
    return out * vel * .5
def folhas(dur=.8, vel=1.):
    t = t_(dur); n = len(t); x = bandpass(ruido(n), 1400, 7500) * (lento(n, 38, int(RNG.integers(1e6))) > .56) * np.sin(np.pi * t / dur) ** .6; return lowpass(x, 7000) * vel * .9
def galho(vel=1.): t = t_(.16); return (bandpass(ruido(len(t)), 700, 5200) * np.exp(-t * 55) + np.sin(2 * np.pi * 210 * t) * np.exp(-t * 42) * .6) * vel
# ---------- igreja, casa e objetos ----------
def sino(vel=1., f=262, dur=3.4):
    t = t_(dur); return sum(a * np.sin(2 * np.pi * f * r * t + r) * np.exp(-t * d) for r, a, d in [(.5, .6, .8), (1, 1, 1.1), (1.19, .6, 1.5), (1.5, .35, 1.9), (2.01, .45, 2.4), (2.74, .22, 3.6), (4.1, .12, 6)]) * np.minimum(1, t / .003) * vel * .4
def rangido(dur=.9, vel=1., f0=150):
    t = t_(dur); n = len(t); g = 18 + 46 * lento(n, 4, int(RNG.integers(1e6))); pulso = (np.cumsum(g) / SR) % 1; x = np.exp(-pulso * 16) * (.6 + .4 * ruido(n))
    return borda(sum(bandpass(x, f0 * k * .9, f0 * k * 1.15) for k in (2.1, 4.7, 8.3, 13)), .04, .12) * np.sin(np.pi * t / dur) ** .5 * vel * 1.8
def gaveta(vel=1., dur=.7):
    t = t_(dur); x = bandpass(ruido(len(t)), 180, 1500) * (.5 + .5 * np.sin(2 * np.pi * 21 * t) ** 2) * np.sin(np.pi * np.minimum(1, t / dur)) ** .5; b = baque(.9, 150); i = int((dur - .12) * SR); x[i:] += b[:len(x) - i] * .9; return x * vel
def janela(vel=1.): return somar([(rangido(.5, .6, 190), 0), (baque(1., 170), .34), (galho(.5), .35)]) * vel
def baque(vel=1., f=95): t = t_(.42); return (np.sin(2 * np.pi * f * (.62 + .5 * np.exp(-t * 26)) * t) * np.exp(-t * 13) + lowpass(ruido(len(t)), 700) * np.exp(-t * 30) * .5) * vel
def sopro(vel=1., dur=.55): t = t_(dur); return bandpass(ruido(len(t)), 500, 3800) * np.minimum(1, t / .05) * np.exp(-t * 6) * vel * 1.2
def pavio(vel=1., dur=.6): t = t_(dur); x = highpass(ruido(len(t)), 3200) * np.exp(-t * 5) + bandpass(ruido(len(t)), 900, 2600) * (RNG.uniform(0, 1, len(t)) > .994) * 9 * np.exp(-t * 4); return borda(x, .02, .1) * vel * .5
def osso(vel=1.):                   # toque seco e oco
    t = t_(.3); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) * a for f, d, a in [(640, 34, 1), (1130, 46, .6), (1870, 60, .4)]) * vel + bandpass(ruido(len(t)), 2000, 7000) * np.exp(-t * 130) * .5 * vel
def lampiao(vel=1.): t = t_(.45); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(1480, 13), (2230, 17), (3390, 24)]) * vel * .22
def passo(vel=1., terra=True): t = t_(.16); return (lowpass(ruido(len(t)), 420) * np.exp(-t * 30) * 1.3 + (bandpass(ruido(len(t)), 900, 3600) * np.exp(-t * 45) * .35 if terra else 0)) * vel
def pano(vel=1., dur=.4): t = t_(dur); return bandpass(ruido(len(t)), 350, 2600) * np.sin(np.pi * t / dur) ** 2 * (.7 + .3 * np.sin(2 * np.pi * 13 * t)) * vel
def rasgo(vel=1., dur=.38): t = t_(dur); n = len(t); return bandpass(ruido(n), 900, 6500) * ((np.cumsum(60 + 170 * t / dur) / SR) % 1 < .45) * np.minimum(1, t / .02) * np.exp(-t * 3) * vel
# ---------- gente e bicho ----------
def respiro(vel=1., dur=.8, sai=False): t = t_(dur); x = bandpass(ruido(len(t)), 700 if sai else 1200, 3200 if sai else 5200); return x * np.sin(np.pi * (t / dur) ** (.6 if sai else 1.5)) ** 1.5 * vel * .7
def coracao(vel=1.): return somar([(baque(1., 62), 0), (baque(.75, 54), .22)]) * vel
def coro(dur, vel=1., notas=('A2', 'E3', 'C4'), sem=2):  # vozes distantes de procissão, sem letra
    t = t_(dur); r = np.random.default_rng(sem); x = np.zeros(len(t))
    for k, nt in enumerate(notas):
        for d in (-7, 0, 6): x += saw(hz(nt) * 2 ** (d / 1200) * (1 + .004 * np.sin(2 * np.pi * r.uniform(4, 5.6) * t + r.uniform(0, 6))), t, 14)
    return borda(bandpass(x, 330, 620) + .5 * bandpass(x, 850, 1150), .7, .6) * vel * .16
def sussurros(dur, vel=1., sem=3):
    n = int(dur * SR); out = np.zeros(n)
    for k in range(4): out += bandpass(ruido(n), 1500 + 500 * k, 3400 + 900 * k) * np.clip(lento(n, 7.5, sem + k) * 2 - .95, 0, 1)
    return borda(out, .25, .25) * vel * .9
def rosnado(dur=1., vel=1., f0=58, sobe=.2):
    t = t_(dur); n = len(t); f = f0 * (1 + sobe * t / dur + .05 * lento(n, 18, 7)); x = saw(f, t, 26) * (.55 + .45 * np.sin(2 * np.pi * 27 * t + 2 * lento(n, 9, 8))) + bandpass(ruido(n), 200, 1300) * .5
    return np.tanh(borda(lowpass(bandpass(x, 90, 1500), 1300), .07, .2) * 1.7) * vel * .75
def bote(vel=1., dur=.85):          # rugido curto do salto
    t = t_(dur); n = len(t); f = 120 * (1 + 1.2 * np.exp(-((t - .13) / .12) ** 2)) * (1 - .35 * t / dur); x = saw(f, t, 30) * (.6 + .4 * np.sin(2 * np.pi * 41 * t)) + ruido(n) * .55
    return np.tanh((bandpass(x, 260, 900) + .7 * bandpass(x, 1100, 2700)) * np.minimum(1, t / .035) * np.exp(-t * 2.6) * 2.4) * vel * .8
def uivo(vel=1., dur=2.2, f0=330):
    t = t_(dur); u = t / dur; f = f0 * (1 + .75 * np.clip(u / .28, 0, 1) ** .7 - .35 * np.clip((u - .62) / .38, 0, 1) ** 1.4) * (1 + .008 * np.sin(2 * np.pi * 5.2 * t)); x = fm(f) + .42 * fm(2 * f) + .16 * fm(3 * f) + .05 * ruido(len(t))
    return borda(x, .18, .55) * vel * .42
def ronco(vel=1., dur=1.1): t = t_(dur); f = 52 + 16 * t / dur; return borda(bandpass(saw(f, t, 24) * (.4 + .6 * np.sin(2 * np.pi * 23 * t) ** 2) + ruido(len(t)) * .35, 130, 950), .2, .25) * np.sin(np.pi * t / dur) ** .7 * vel * .7
def assobiof(vel=1., dur=.7): t = t_(dur); return (fm(620 - 170 * t / dur) * .3 + bandpass(ruido(len(t)), 900, 2600) * .5) * np.sin(np.pi * t / dur) * vel * .5
# ---------- susto e tensão ----------
def golpe(vel=1., dur=1.9): t = t_(dur); return np.tanh((np.sin(2 * np.pi * np.cumsum(38 + 70 * np.exp(-t * 11)) / SR) * np.exp(-t * 2.4) + lowpass(ruido(len(t)), 500) * np.exp(-t * 9) * .7) * 1.4) * vel
def estocada(vel=1., dur=1.1, notas=('E5', 'F5', 'B5', 'C6')):  # arcos dissonantes
    t = t_(dur); x = sum(saw(hz(nt) * (1 + .006 * np.sin(2 * np.pi * 6.3 * t + i)), t, 9) for i, nt in enumerate(notas)); return bandpass(x, 600, 5200) * np.minimum(1, t / .008) * np.exp(-t * 3.6) * vel * .3
def crescente(dur=1.4, vel=1.): t = t_(dur); u = t / dur; n = len(t); return (bandpass(ruido(n), 300, 2400) * .5 + sum(fm(hz(nt) * (1 + .06 * u)) for nt in ('A3', 'A#3', 'E4')) * .16) * u ** 2.6 * np.minimum(1, (1 - u) / .015) * vel
def somar(L):
    n = max(int(t0 * SR) + len(x) for x, t0 in L); out = np.zeros(n)
    for x, t0 in L: i = int(t0 * SR); out[i:i + len(x)] += x
    return out

def leito(dur, tensao, calar=(), tom='A1', pulso=None):
    """Trilha: grave contínuo + segunda menor que aparece com a tensão + arco agudo distante. tensao=[(t, 0..1)], calar=[(t0, t1)] zera a trilha com queda rápida.
    pulso=[(t0, t1, bpm)]: coração por baixo."""
    n = int((dur + .05) * SR); t = np.arange(n) / SR; k = np.interp(t, *zip(*tensao)); b = hz(tom)
    x = sum(a * np.sin(2 * np.pi * b * r * t * (1 + .0006 * np.sin(2 * np.pi * .11 * r * t))) for r, a in [(1, 1.), (1.4983, .5), (2, .42), (3, .12)]) * (.5 + .35 * k)
    x += np.sin(2 * np.pi * b * 2 * 2 ** (1 / 12) * t) * .34 * k ** 1.5 * (.6 + .4 * np.sin(2 * np.pi * .13 * t)); x += lowpass(ruido(n), 170) * .5 * k
    alto = sum(np.sin(2 * np.pi * b * r * t + 3 * np.sin(2 * np.pi * 4.7 * t) * .02) for r in (12, 12 * 2 ** (1 / 12), 16.95)); x += alto * .035 * np.clip(k - .35, 0, 1) * (.5 + .5 * np.sin(2 * np.pi * .21 * t)) ** 2
    for t0, t1, bpm in (pulso or []):
        p = t0
        while p < t1: c = coracao(.9); i = int(p * SR); x[i:i + len(c)] += c[:max(0, n - i)]; p += 60 / bpm
    g = np.ones(n)
    for a, z in calar: g *= 1 - np.clip((t - a) / .10, 0, 1) * np.clip((z - t) / .02, 0, 1)
    x *= g; st = reverb(np.stack([x, x], 1), .22, 1.8)[:n]; st *= (.06 + .94 * g)[:, None]
    i, j = int(.03 * SR), int(.22 * SR); st[:i] *= np.linspace(0, 1, i)[:, None]; st[-j:] *= np.linspace(1, 0, j)[:, None] ** 2; return st

# ---------- botija (EP29) ----------
def moeda(vel=1., f=2900):           # moeda batendo: parciais metálicos curtos
    t = t_(.5); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1., 11), (1.51, .6, 15), (2.37, .4, 20), (3.1, .2, 28)]) * np.minimum(1, t / .001) * vel * .22
def punhado(n=7, dur=.6, vel=1., sem=1):  # várias moedas caindo
    r = np.random.default_rng(sem); return somar([(moeda(.5 + .5 * r.uniform(), r.uniform(2300, 3900)), float(x)) for x in np.sort(r.uniform(0, dur, n))]) * vel
def barro(vel=1.):                   # enxada na panela: choque metálico seco + ronco oco do barro
    t = t_(.9); x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in [(212, 1., 9), (431, .6, 12), (668, .35, 16), (1740, .5, 26), (2510, .35, 34)]); return (x + highpass(ruido(len(t)), 1800) * np.exp(-t * 60) * .8) * vel * .6
def estalos(dur=1.6, vel=1., sem=4, acelera=1.):   # madeira grossa se torcendo, estalo por estalo
    r = np.random.default_rng(sem); L, t0 = [], 0.
    while t0 < dur: L.append((galho(.5 + .7 * r.uniform()) if r.uniform() < .7 else baque(.55, 120 + 80 * r.uniform()), t0)); t0 += r.uniform(.05, .22) * (1 - .5 * acelera * t0 / dur)
    L.append((rangido(dur, .8, 82), 0.)); return somar(L) * vel
def folheto(vel=1.): t = t_(.18); return highpass(ruido(len(t)), 1500) * np.exp(-t * 26) * np.minimum(1, t / .004) * vel * .6
def psiu(vel=1.): t = t_(.42); return highpass(ruido(len(t)), 3400) * np.sin(np.pi * t / .42) ** .8 * vel * .5

# ---------- moça do táxi (EP30) ----------
def motor(dur, vel=1., giro=(26, 34), sem=5):   # motor antigo: pulsos graves com batida irregular; giro = (início, fim) em Hz
    t = t_(dur); n = len(t); f = np.linspace(giro[0], giro[1], n) * (1 + .03 * lento(n, 3, sem)); ph = np.cumsum(f) / SR; x = np.exp(-(ph % 1) * 7) * (.8 + .2 * np.sin(2 * np.pi * ph / 4)); return borda(lowpass(x - x.mean(), 420) + .25 * bandpass(ruido(n), 200, 900) * np.exp(-(ph % 1) * 5), .06, .12) * vel * .6
def porta_carro(vel=1.): t = t_(.5); return (baque(1., 92)[:len(t)] if len(baque(1., 92)) >= len(t) else np.pad(baque(1., 92), (0, len(t) - len(baque(1., 92))))) * vel + (bandpass(ruido(len(t)), 900, 3600) * np.exp(-t * 60) * .7 + np.sin(2 * np.pi * 310 * t) * np.exp(-t * 30) * .25) * vel
def batida_porta(vel=1.): return somar([(baque(.9, 190), 0), (baque(1., 180), .17), (baque(.85, 195), .34)]) * vel
def talher(vel=1., f=3300): t = t_(.35); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1., 26), (1.72, .5, 34), (2.6, .3, 46)]) * vel * .18
def tique(vel=1.): t = t_(.05); return (bandpass(ruido(len(t)), 1800, 5200) * np.exp(-t * 180) + np.sin(2 * np.pi * 1200 * t) * np.exp(-t * 140) * .5) * vel * .5
def cinzelada(vel=1.): t = t_(.3); return (np.sin(2 * np.pi * 2350 * t) * np.exp(-t * 34) * .5 + highpass(ruido(len(t)), 2400) * np.exp(-t * 90)) * vel * .55
def toque_app(vel=1.):                            # chamada de corrida: três notas de sino digital, sem melodia conhecida
    L = []; 
    for i, nt in enumerate(('E5', 'B5', 'G#5')): t = t_(.32); L.append((sum(a * np.sin(2 * np.pi * hz(nt) * r * t) for r, a in [(1, 1.), (2, .35), (3, .12)]) * np.exp(-t * 9) * np.minimum(1, t / .004), i * .13))
    return somar(L) * vel * .24
def vibra(dur=.4, vel=1.): t = t_(dur); return borda(np.sign(np.sin(2 * np.pi * 155 * t)) * .3 + np.sin(2 * np.pi * 78 * t) * .6, .01, .03) * vel * .35
def assobio_longo(vel=1., dur=1.5, f0=1050, f1=1980):   # assobio de gente (ou de bicho) no escuro: sobe num fio, treme no agudo e despenca
    t = t_(dur); u = t / dur; f = np.interp(u, [0, .16, .42, .62, .80, 1.], [f0, f0 * 1.04, f1, f1 * 1.03, f1 * .86, f0 * .74]) * (1 + .011 * np.sin(2 * np.pi * 6.1 * t) * np.clip(u * 3 - .8, 0, 1))
    x = fm(f) * .62 + fm(f * 2.004) * .07; a = np.minimum(1, t / .07) * np.interp(u, [0, .2, .3, .45, .8, 1.], [.75, .6, .8, 1., .8, 0.])
    return borda((x + bandpass(ruido(len(t)), 1400, 5200) * .16) * a, .02, .12) * vel * .6

# ---------- Loira do Banheiro (EP33) e Pisadeira (EP34) ----------
def pingo(vel=1., f=900): t = t_(.28); return (np.sin(2 * np.pi * np.cumsum(f * (1 + 1.1 * np.minimum(1, t / .035))) / SR) * np.exp(-t * 26) * np.minimum(1, t / .002) + bandpass(ruido(len(t)), 2000, 6000) * np.exp(-t * 160) * .35) * vel * .8
def agua(dur, vel=1., forca=1., sem=6): n = int(dur * SR); m = lento(n, 7, sem); x = bandpass(ruido(n), 700, 6500) * .45 + lowpass(ruido(n), 520) * .8 * forca; return borda(x * (.72 + .28 * m), .06, .10) * vel * .6   # torneira aberta caindo na louça
def torneira(vel=1., dur=.35): t = t_(dur); f = 760 + 420 * t / dur + 60 * np.sin(2 * np.pi * 17 * t); return borda((np.sin(2 * np.pi * np.cumsum(f) / SR) * .5 + np.sin(2 * np.pi * np.cumsum(f * 2.76) / SR) * .25) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 13 * t))), .01, .06) * vel * .5   # registro velho girando
def unha(vel=1., dur=.7, f0=1500): t = t_(dur); f = f0 * (1 + .25 * t / dur) + 90 * lento(len(t), 24, 8); return borda(np.sin(2 * np.pi * np.cumsum(f) / SR) * (.35 + .65 * lento(len(t), 38, 9)) + bandpass(ruido(len(t)), 2200, 6000) * .3, .02, .1) * vel * .45   # unha arrastando no vidro ou na telha
def fogo(dur, vel=1., sem=7):
    n = int(dur * SR); x = lowpass(ruido(n), 300) * (.7 + .5 * lento(n, 3, sem)); r = np.random.default_rng(sem)
    for i in r.integers(0, max(1, n - 900), int(dur * 22)): x[i:i + 900] += np.exp(-np.arange(900) / 90) * r.uniform(-1, 1, 900) * r.uniform(.4, 1.4)
    return borda(x, .1, .12) * vel * .8
def molas(vel=1.): return somar([(rangido(.42, .9, 96), 0), (talher(.35, 1250), .05), (talher(.25, 1610), .13), (baque(.8, 66), .03), (rangido(.3, .5, 140), .3)]) * vel   # colchão afundando
