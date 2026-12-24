"""Relógio da cena: casa o texto que a voz devia ler com o que o reconhecedor local ouviu e dá o tempo de cada palavra.
Tempo vindo de reconhecimento NÃO é garantia: cada palavra leva "conf" (alta: ouvida igual; media: parecida; baixa: calculada entre vizinhas)."""
import difflib, json, os, re, unicodedata
import numpy as np

MODELO = 'sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8'


def achar_modelo():
    raiz = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    for p in (os.environ.get('VOZ_ASR'), os.path.join(raiz, 'tools', 'models', MODELO), os.path.join(raiz, 'VALDO_FACTORY', 'tools', 'models', MODELO)):
        if p and os.path.exists(os.path.join(p, 'tokens.txt')): return p
    raise FileNotFoundError(f'modelo de reconhecimento ausente: baixe {MODELO} em tools/models ou aponte VOZ_ASR')


_rec = {}


def ouvir(path, modelo=None):
    """[{w, t0, t1}] do áudio inteiro, sem cota (Parakeet v3, CC-BY-4.0)."""
    import sherpa_onnx, soundfile as sf
    M = modelo or achar_modelo()
    if M not in _rec:
        _rec[M] = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f'{M}/encoder.int8.onnx', decoder=f'{M}/decoder.int8.onnx', joiner=f'{M}/joiner.int8.onnx',
                                                                tokens=f'{M}/tokens.txt', model_type='nemo_transducer', num_threads=min(4, os.cpu_count() or 1))
    rec = _rec[M]; a, sr = sf.read(path, dtype='float32'); a = a if a.ndim == 1 else a.mean(1)
    if sr != 16000: a = np.interp(np.arange(0, len(a), sr / 16000), np.arange(len(a)), a).astype(np.float32); sr = 16000
    out, pos = [], 0
    while pos < len(a):
        fim = min(len(a), pos + 25 * sr)
        if fim < len(a):
            seg = a[fim - 4 * sr:fim]; en = np.abs(seg[:len(seg) // 160 * 160]).reshape(-1, 160).mean(1); en = np.convolve(en, np.ones(9) / 9, 'same'); fim = fim - 4 * sr + int(np.argmin(en)) * 160
        s = rec.create_stream(); s.accept_waveform(sr, a[pos:fim]); rec.decode_stream(s); tk, ts = s.result.tokens, list(s.result.timestamps); cur = None
        for i, (t, st) in enumerate(zip(tk, ts)):
            st += pos / sr; novo = t[:1] in ('▁', ' ') or cur is None
            if novo:
                if cur: out.append(cur)
                cur = dict(w=t.lstrip('▁ '), t0=st, t1=st + .08)
            else: cur['w'] += t
            cur['t1'] = min(st + .32, ts[i + 1] + pos / sr if i + 1 < len(ts) else fim / sr)
        if cur: out.append(cur)
        pos = fim
    return [dict(w=x['w'], t0=round(x['t0'], 3), t1=round(x['t1'], 3)) for x in out if re.search(r'\w', x['w'])]


IGUAIS = {'pra': 'para', 'pro': 'parao', 'pros': 'paraos', 'pras': 'paraas', 'ta': 'esta', 'to': 'estou', 'ce': 'voce', 'ne': 'nao e'}   # o reconhecedor escreve a forma culta


def _n(w):
    w = re.sub(r'[^a-z0-9]', '', ''.join(c for c in unicodedata.normalize('NFKD', w.lower()) if not unicodedata.combining(c)))
    return IGUAIS.get(w, w)


def _abrir(ouvido):
    """Reconhecedor escreve algarismo; a fala tem palavras. Abre '1325' em 'mil trezentos e…' repartindo o tempo."""
    from . import lexico
    out = []
    for x in ouvido:
        t = lexico.normalizar(re.sub(r'(?<=\d)[.,](?=$)', '', x['w']))[0] if re.search(r'\d', x['w']) else x['w']
        ps = [p for p in re.split(r'[\s-]+', t) if _n(p)] or [x['w']]; d = (x['t1'] - x['t0']) / len(ps)
        out += [dict(w=p, t0=x['t0'] + i * d, t1=x['t0'] + (i + 1) * d) for i, p in enumerate(ps)]
    return out


def casar(esperado, ouvido, fim=None):
    """esperado: palavras da fala, na ordem. Devolve ([{w,t0,t1,conf}], relatorio). Tempos sempre crescentes e dentro do áudio."""
    O = _abrir(ouvido); n, m = len(esperado), len(O); E, H = [_n(w) for w in esperado], [_n(x['w']) for x in O]
    sim = lambda a, b: 1. if a == b else (difflib.SequenceMatcher(None, a, b).ratio() if a and b else 0.)
    D = np.zeros((n + 1, m + 1)); T = np.zeros((n + 1, m + 1), int); S = np.array([[sim(a, b) for b in H] for a in E]).reshape(n, m)
    D[1:, 0] = -.6 * np.arange(1, n + 1); D[0, 1:] = -.6 * np.arange(1, m + 1); T[1:, 0] = 1; T[0, 1:] = 2
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            s = S[i - 1, j - 1]; c = (D[i - 1, j - 1] + (2 * s - .9 if s >= .5 else -1.3), D[i - 1, j] - .6, D[i, j - 1] - .6); k = int(np.argmax(c)); D[i, j] = c[k]; T[i, j] = k
    par, i, j, extra = [None] * n, n, m, []
    while i or j:
        k = T[i, j]
        if i and j and k == 0:
            if S[i - 1, j - 1] >= .5: par[i - 1] = j - 1
            i -= 1; j -= 1
        elif i and (k == 1 or not j): i -= 1
        else: extra.append(j - 1); j -= 1
    W = [dict(w=w, t0=O[p]['t0'], t1=O[p]['t1'], conf='alta' if S[q, p] > .99 else 'media') if p is not None else dict(w=w, t0=None, t1=None, conf='baixa') for q, (w, p) in enumerate(zip(esperado, par))]
    fim = fim or (O[-1]['t1'] if O else 0.); q = 0
    while q < n:  # buracos: reparte o vão entre vizinhas pelo tamanho da palavra
        if W[q]['t0'] is not None: q += 1; continue
        r = q
        while r < n and W[r]['t0'] is None: r += 1
        a = W[q - 1]['t1'] if q else 0.; b = W[r]['t0'] if r < n else fim; b = max(b, a + .02 * (r - q)); tot = sum(len(E[x]) + 1 for x in range(q, r)); c = a
        for x in range(q, r): d = (b - a) * (len(E[x]) + 1) / tot; W[x].update(t0=c, t1=c + d); c += d
        q = r
    ult = 0.
    for x in W: x['t0'] = round(max(ult, x['t0']), 3); x['t1'] = round(max(x['t0'] + .02, min(x['t1'], fim)), 3); ult = x['t0'] + .001
    ref, hyp = [e for e in E if e], [h for h in H if h]
    return W, dict(wer=round(_dist(ref, hyp) / max(1, len(ref)), 4), cer=round(_dist(''.join(ref), ''.join(hyp)) / max(1, len(''.join(ref))), 4),
                   nao_ouvidas=[x['w'] for x in W if x['conf'] == 'baixa'], a_mais=[O[k]['w'] for k in sorted(extra)], trocadas=[(esperado[q], O[p]['w']) for q, p in enumerate(par) if p is not None and S[q, p] <= .99],
                   conf_alta_pct=round(100 * sum(x['conf'] == 'alta' for x in W) / max(1, n), 1))


def _dist(a, b):
    p = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        c = [i]
        for j, y in enumerate(b, 1): c.append(min(p[j] + 1, c[-1] + 1, p[j - 1] + (x != y)))
        p = c
    return p[-1]


def conferir(W, dur):
    """Erros do relógio: ordem, limites, duração. Vazio = pode ir para a cena."""
    e = []
    for a, b in zip(W, W[1:]):
        if b['t0'] < a['t0']: e.append(f"\"{b['w']}\" começa antes de \"{a['w']}\"")
    for x in W:
        if x['t0'] < 0 or x['t1'] > dur + .02: e.append(f"\"{x['w']}\" fora do áudio ({x['t0']}–{x['t1']} de {dur:.2f} s)")
        if x['t1'] <= x['t0']: e.append(f"\"{x['w']}\" com duração zero")
    return e
