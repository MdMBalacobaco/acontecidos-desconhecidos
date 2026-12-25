#!/usr/bin/env python3
"""Encurta só os silêncios de uma narração já gerada (a fala não é cortada) e, se pedido, muda o andamento sem mudar o tom. Não gasta cota.
Uso: python3 tools/ajustar_pausas.py <voz.wav> <relogio.json> <ajuste.json> <saida.wav>
ajuste.json: {"tempo": 1.05, "pausa_max": 0.28, "guardar": {"b14": 0.5}}   guardar = pausa máxima DEPOIS do último som do trecho"""
import json, subprocess, sys
import numpy as np, soundfile as sf
src, rel, cfg, out = sys.argv[1:5]; a, sr = sf.read(src, dtype='float32'); C = json.load(open(cfg)); W = json.load(open(rel))['palavras']
fim = {}
for w in W: fim[w['beat']] = w['t1']
ini = {}
for w in W: ini.setdefault(w['beat'], w['t0'])
ordem = list(ini); j = int(.01 * sr); db = 20 * np.log10(np.sqrt(np.mean(a[:len(a) // j * j].reshape(-1, j) ** 2, 1)) + 1e-9)
q = db < C.get('pausa_db', -40); keep = np.ones(len(a), bool); i = 0; cortado = 0.
while i < len(q):
    if not q[i]: i += 1; continue
    k = i
    while k < len(q) and q[k]: k += 1
    t0, t1 = i * .01, k * .01; lim = C['pausa_max']
    for n, b in enumerate(ordem):                       # a pausa que contém (ou encosta em) a virada para o próximo trecho pode ter limite próprio
        v = ini[ordem[n + 1]] if n + 1 < len(ordem) else 1e9
        if b in C.get('guardar', {}) and t0 - .15 <= v <= t1 + .15: lim = C['guardar'][b]
    if i > 0 and k < len(q) and t1 - t0 > lim:
        m = lim / 2; p0, p1 = int((t0 + m) * sr), int((t1 - m) * sr); keep[p0:p1] = False; cortado += (p1 - p0) / sr
        n = min(int(.012 * sr), int(m * sr))            # emenda com esmaecimento curto: sem estalo
        a[p0 - n:p0] *= np.linspace(1, 0, n); a[p1:p1 + n] *= np.linspace(0, 1, n)
    i = k
b = a[keep]; T = float(C.get('tempo', 1)); sf.write(out, b, sr)
if abs(T - 1) > .005:
    tmp = out + '.tmp.wav'; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', out, '-af', f'rubberband=tempo={T}:pitch=1:formant=preserved:pitchq=quality', '-ar', str(sr), tmp], check=True)
    import os; os.replace(tmp, out)
print(f'{len(a) / sr:.2f} s → {sf.info(out).duration:.2f} s (silêncio cortado: {cortado:.2f} s; andamento ×{T})')
