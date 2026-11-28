"""Tempo de cada palavra/frase a partir da voz + roteiro (sem ASR).
Uso: python3 tools/timing.py <voz.wav> <script.txt> --out <dir>
1) mede energia a cada 10 ms -> trechos com voz e pausas (>= 120 ms)
2) fins de frase (. ? !) vão para pausas reais por programação dinâmica (posição esperada pelas sílabas no
   "tempo com voz" + bônus para pausas longas); 3) vírgulas/dois-pontos se encaixam numa pausa interna se houver;
4) dentro de cada trecho as palavras se repartem pelas sílabas sobre o tempo com voz.
Se houver faster-whisper instalado, usa os tempos por palavra dele (mais preciso).
Saída: words.json, phrases.json, timing.txt (tabela legível) e frames total (30 fps)."""
import sys, os, re, json, unicodedata
import numpy as np, soundfile as sf

args = [a for a in sys.argv[1:] if not a.startswith('--')]
out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else 'work'
args = [a for a in args if a != out]
wav, txt = args[0], args[1]
os.makedirs(out, exist_ok=True)
a, sr = sf.read(wav, dtype='float32')
if a.ndim > 1: a = a.mean(1)
T = len(a) / sr
text = open(txt).read().strip()

def syl(w):
    w = unicodedata.normalize('NFKD', w.lower()); w = ''.join(c for c in w if not unicodedata.combining(c))
    w = re.sub(r'[^a-z]', '', w)
    return max(1, len(re.findall(r'[aeiou]+', w))) if w else 0

words = []  # {w, syl, end: '' | ',' | '.'}
for tok in text.split():
    end = '.' if re.search(r'[.!?…]$', tok) else (',' if re.search(r'[,;:]$', tok) else '')
    words.append({'w': tok, 'syl': syl(tok), 'end': end})

# ---- energy / voiced mask ----
H = int(.01 * sr)
e = np.array([np.sqrt(np.mean(a[i:i + H] ** 2)) for i in range(0, len(a) - H, H)])
thr = max(.006, np.percentile(e, 70) * .12)
on = e > thr
k = 0
while k < len(on):  # close micro gaps < 50 ms
    if not on[k]:
        j = k
        while j < len(on) and not on[j]: j += 1
        if j - k < 5 and k > 0 and j < len(on): on[k:j] = True
        k = j
    else: k += 1
sil = []
k = 0
while k < len(on):
    if not on[k]:
        j = k
        while j < len(on) and not on[j]: j += 1
        if j - k >= 12 and k > 0 and j < len(on): sil.append((k * .01, j * .01))
        k = j
    else: k += 1
first = np.argmax(on) * .01; last = (len(on) - np.argmax(on[::-1])) * .01
vt = np.concatenate([[0], np.cumsum(on) * .01])  # voiced time at frame boundaries
def v2t(v):  # real time where voiced time reaches v
    i = int(np.searchsorted(vt, v, side='left')); return min(max(i, 0), len(vt) - 1) * .01
def t2v(t): return vt[min(int(t / .01), len(vt) - 1)]

use_asr = False
try:  # ASR local com tempos por palavra (tools/asr_palavras.py: Parakeet v3 via sherpa-onnx, sem cota)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import asr_palavras, difflib
    HW = asr_palavras.words(wav)
    def nz(x):
        x = unicodedata.normalize('NFKD', x.lower()); x = ''.join(c for c in x if not unicodedata.combining(c)); return re.sub(r'[^a-z0-9]', '', x)
    A = [nz(w['w']) for w in HW]; B = [nz(w['w']) for w in words]
    sm = difflib.SequenceMatcher(None, A, B, autojunk=False); hit = 0
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if j2 == j1: continue
        if op == 'equal':
            for k4 in range(j2 - j1): words[j1 + k4]['start'], words[j1 + k4]['end_t'] = HW[i1 + k4]['start'], HW[i1 + k4]['end']; hit += 1
        else:  # bloco diferente (ex.: "1518" x "mil quinhentos e dezoito"): reparte o tempo do bloco ouvido pelas sílabas
            t0 = HW[i1]['start'] if i2 > i1 else (HW[i1 - 1]['end'] if i1 > 0 else first)
            t1 = HW[i2 - 1]['end'] if i2 > i1 else (HW[i1]['start'] if i1 < len(HW) else last)
            ws = [max(1, words[j]['syl']) for j in range(j1, j2)]; acc = 0
            for j, wg in zip(range(j1, j2), ws):
                words[j]['start'] = t0 + (t1 - t0) * acc / sum(ws); acc += wg; words[j]['end_t'] = t0 + (t1 - t0) * acc / sum(ws)
    use_asr = hit >= .7 * len(words)
    print(f'ASR local: {hit}/{len(words)} palavras casadas com o roteiro')
except Exception as ex: print(f'ASR local indisponível ({ex}); usando pausas + sílabas')

if not use_asr:
    # ---- sentence ends -> silences (DP) ----
    ends = [i for i, w in enumerate(words) if w['end'] == '.'][:-1]
    cum = np.cumsum([w['syl'] for w in words]); tot = cum[-1]; V = t2v(last) - t2v(first)
    exp = [t2v(first) + cum[i] / tot * V for i in ends]  # expected voiced time of each sentence end
    C = len(sil); n = len(ends)
    if C < n: sys.exit(f'só {C} pausas para {n} fins de frase: confira a voz')
    sc = [t2v((s0 + s1) / 2) for s0, s1 in sil]; sd = [s1 - s0 for s0, s1 in sil]
    sig = V * .05; INF = 1e18
    cost = np.full((n, C), INF); back = np.zeros((n, C), int)
    for c in range(C): cost[0, c] = ((sc[c] - exp[0]) / sig) ** 2 - 4 * min(sd[c], .8)
    for i in range(1, n):
        for c in range(i, C):
            b = int(np.argmin(cost[i - 1, :c])); cost[i, c] = cost[i - 1, b] + ((sc[c] - exp[i]) / sig) ** 2 - 4 * min(sd[c], .8); back[i, c] = b
    c = int(np.argmin(cost[n - 1])); pick = [c]
    for i in range(n - 1, 0, -1): c = back[i, c]; pick.append(c)
    pick = pick[::-1]
    # spans of words between sentence-end silences
    bounds = [(0, first)]
    for i, p in zip(ends, pick): bounds.append((i + 1, sil[p][1]))
    spans = []
    for k2, (i0, t0) in enumerate(bounds):
        i1 = bounds[k2 + 1][0] if k2 + 1 < len(bounds) else len(words)
        t1 = sil[pick[k2]][0] if k2 < len(pick) else last
        spans.append((i0, i1, t0, t1))
    used = set(pick)
    for i0, i1, t0, t1 in spans:
        # sub-spans split at commas that have a real pause inside this sentence
        cuts = [(i0, t0)]
        inner = [q for q, (s0, s1) in enumerate(sil) if q not in used and s0 > t0 + .1 and s1 < t1 - .1]
        cw = [i for i in range(i0, i1 - 1) if words[i]['end'] == ',']
        for i in cw:
            v0, v1 = t2v(t0), t2v(t1); cs = np.cumsum([w['syl'] for w in words[i0:i1]])
            ev = v0 + cs[i - i0] / cs[-1] * (v1 - v0)
            best = min(inner, key=lambda q: abs(t2v(sum(sil[q]) / 2) - ev), default=None)
            if best is not None and abs(t2v(sum(sil[best]) / 2) - ev) < .35 * (v1 - v0):
                cuts.append((i + 1, sil[best][1])); inner.remove(best); used.add(best)
                cuts[-1] = (i + 1, sil[best][1]); words[i]['_pend'] = sil[best][0]
        cuts.sort()
        for k3, (j0, s0) in enumerate(cuts):
            j1 = cuts[k3 + 1][0] if k3 + 1 < len(cuts) else i1
            s1 = words[j1 - 1].get('_pend', t1) if k3 + 1 < len(cuts) else t1
            v0, v1 = t2v(s0), t2v(s1); ws = [max(1, words[j]['syl']) for j in range(j0, j1)]; acc = 0
            for j, wgt in zip(range(j0, j1), ws):
                words[j]['start'] = v2t(v0 + acc / sum(ws) * (v1 - v0) + 1e-4); acc += wgt
                words[j]['end_t'] = v2t(v0 + acc / sum(ws) * (v1 - v0))
            words[j1 - 1]['end_t'] = s1

FPS = 30
W = [{'w': w['w'], 'start': round(float(w['start']), 3), 'end': round(float(max(w['end_t'], w['start'] + .06)), 3),
      'f': int(round(w['start'] * FPS))} for w in words]
json.dump(W, open(os.path.join(out, 'words.json'), 'w'), ensure_ascii=False, indent=0)
P, cur = [], []
for w, ww in zip(W, words):
    cur.append(w)
    if ww['end']:
        P.append({'text': ' '.join(x['w'] for x in cur), 'start': cur[0]['start'], 'end': cur[-1]['end'],
                  'f0': cur[0]['f'], 'f1': int(round(cur[-1]['end'] * FPS)), 'stop': ww['end']}); cur = []
if cur: P.append({'text': ' '.join(x['w'] for x in cur), 'start': cur[0]['start'], 'end': cur[-1]['end'], 'f0': cur[0]['f'], 'f1': int(round(cur[-1]['end'] * FPS)), 'stop': ''})
N = int(round(T * FPS))
json.dump({'phrases': P, 'duration': round(T, 3), 'frames': N, 'method': 'asr' if use_asr else 'pausas+sílabas',
           'silences': [[round(s0, 2), round(s1, 2)] for s0, s1 in sil]}, open(os.path.join(out, 'phrases.json'), 'w'), ensure_ascii=False, indent=1)
with open(os.path.join(out, 'timing.txt'), 'w') as f:
    for p in P: f.write(f"{p['f0']:5d}-{p['f1']:5d}  {p['start']:6.2f}-{p['end']:6.2f}s  {p['text']}\n")
print(open(os.path.join(out, 'timing.txt')).read())
print(f'duração {T:.3f} s → {N} quadros a 30 fps · método: {"ASR" if use_asr else "pausas + sílabas"} · {len(sil)} pausas')
