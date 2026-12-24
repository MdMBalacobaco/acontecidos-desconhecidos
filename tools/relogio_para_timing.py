#!/usr/bin/env python3
"""Direção vocal (nucleo/voz) → work/words.json e work/phrases.json do Acontecidos. Experimental: não substitui tools/timing.py.
Uso: python3 tools/relogio_para_timing.py projetos/<x> <relogio.json>"""
import json, os, re, sys
p, R = sys.argv[1], json.load(open(sys.argv[2])); W = [dict(w=w['w'], start=w['t0'], end=w['t1'], f=round(w['t0'] * 30)) for w in R['palavras']]
P, a = [], 0
for i, w in enumerate(W):
    if re.search(r'[.!?…,;:]$', w['w']) or i == len(W) - 1:
        L = W[a:i + 1]; fim = W[i + 1]['start'] if i + 1 < len(W) else w['end']; P.append(dict(text=' '.join(x['w'] for x in L), start=L[0]['start'], end=fim, f0=L[0]['f'], f1=round(fim * 30), stop=w['w'][-1])); a = i + 1
os.makedirs(f'{p}/work', exist_ok=True); json.dump(W, open(f'{p}/work/words.json', 'w'), ensure_ascii=False, indent=1); json.dump(dict(phrases=P, frames=round(R['duracao'] * 30), duration=round(R['duracao'] * 30) / 30), open(f'{p}/work/phrases.json', 'w'), ensure_ascii=False, indent=1); print(p, len(W), 'palavras', round(R['duracao'] * 30), 'quadros')
