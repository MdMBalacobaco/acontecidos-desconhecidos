"""Tempos por palavra offline (sherpa-onnx + NeMo Parakeet TDT 0.6b v3, multilíngue com português).
Uso: python3 tools/asr_palavras.py voz.wav saida.json      → [{"w","start","end"}...]
Modelo em tools/models/ (baixe com tools/setup.sh). Não gasta cota nenhuma."""
import sys, os, json, numpy as np, soundfile as sf, sherpa_onnx
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models', 'sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8')
def words(path):
    rec = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f'{M}/encoder.int8.onnx', decoder=f'{M}/decoder.int8.onnx',
        joiner=f'{M}/joiner.int8.onnx', tokens=f'{M}/tokens.txt', model_type='nemo_transducer', num_threads=4)
    a, sr = sf.read(path, dtype='float32')
    if a.ndim > 1: a = a.mean(1)
    if sr != 16000: a = np.interp(np.arange(0, len(a), sr / 16000), np.arange(len(a)), a).astype(np.float32); sr = 16000
    out, CH = [], 25 * sr  # blocos de 25 s cortados em silêncio, para o modelo não perder precisão
    pos = 0
    while pos < len(a):
        end = min(len(a), pos + CH)
        if end < len(a):
            w = 160; seg = a[end - 4 * sr:end]; e = np.array([np.abs(seg[i:i + w]).mean() for i in range(0, len(seg) - w, w)])
            end = end - 4 * sr + int(np.argmin(e)) * w
        s = rec.create_stream(); s.accept_waveform(sr, a[pos:end]); rec.decode_stream(s); r = s.result
        toks, ts = r.tokens, list(r.timestamps); cur = None
        for i, (t, st) in enumerate(zip(toks, ts)):
            st += pos / sr
            if t.startswith('▁') or t.startswith(' ') or cur is None:
                if cur: out.append(cur)
                cur = {'w': t.lstrip('▁ '), 'start': st, 'end': st + .08}
            else: cur['w'] += t
            cur['end'] = (ts[i + 1] + pos / sr) if i + 1 < len(ts) else end / sr
        if cur: out.append(cur)
        pos = end
    for w in out: w['start'] = round(w['start'], 3); w['end'] = round(min(w['end'], w['start'] + 1.2), 3)
    return [w for w in out if w['w']]
if __name__ == '__main__':
    W = words(sys.argv[1]); json.dump(W, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    print(' '.join(f"{w['w']}@{w['start']:.2f}" for w in W))
