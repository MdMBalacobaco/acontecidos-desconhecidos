#!/usr/bin/env python3
"""Mede a sincronia no VÍDEO PRONTO, sem confiar no plano: ouve o áudio do mp4 de novo e procura os cortes na imagem.
  python3 nucleo/tools/sincronia.py <video.mp4> <relogio.json> [--cortes 1.2,3.4,...] [--json saida.json]
Voz: diferença entre o começo de cada palavra no relógio e no mp4 (o reconhecedor anda de 0,08 em 0,08 s: é o piso desta medida).
Corte: diferença entre o corte previsto e a troca de imagem mais próxima."""
import json, os, subprocess, sys, tempfile

AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, AQUI)


def cortes_da_imagem(mp4, fps=30):
    import numpy as np
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp4, '-vf', f'fps={fps},scale=36:64', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    q = np.frombuffer(r, np.uint8).reshape(-1, 64 * 36 * 3).astype(np.int16); return np.abs(np.diff(q, axis=0)).mean(1), len(q)


def medir(mp4, rel, cortes=(), fps=30):
    from voz import alinhar
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp4, '-ac', '1', '-ar', '16000', d + '/a.wav'], check=True); ouv = alinhar.ouvir(d + '/a.wav')
    W, _ = alinhar.casar([w['w'] for w in rel['palavras']], ouv, rel['duracao']); e = sorted(abs(a['t0'] - b['t0']) for a, b in zip(W, rel['palavras']) if a['conf'] == b['conf'] == 'alta'); n = len(e)
    out = dict(palavras_medidas=n, palavras_total=len(W), voz_mediana_ms=round(1000 * e[n // 2]), voz_p95_ms=round(1000 * e[min(n - 1, int(n * .95))]), voz_max_ms=round(1000 * e[-1]))
    if cortes:
        D, tot = cortes_da_imagem(mp4, fps); c = []
        for t in cortes:
            k = round(t * fps); lo, hi = max(1, k - 8), min(len(D), k + 9); j = lo + int(D[lo - 1:hi - 1].argmax()) if hi > lo else k; base = float(sorted(D[lo - 1:hi - 1])[(hi - lo) // 2])
            c.append(dict(previsto=round(t, 3), achado=round(j / fps, 3), erro_ms=round(1000 * (j / fps - t)), nitido=bool(D[j - 1] > 3 * base + 2)))
        nt = [abs(x['erro_ms']) for x in c if x['nitido']]; out.update(cortes=c, cortes_nitidos=len(nt), corte_max_ms=max(nt) if nt else None, quadros=tot)
    return out


if __name__ == '__main__':
    a = sys.argv[1:]; op = lambda n: a[a.index(n) + 1] if n in a else None
    if len(a) < 2: print(__doc__); sys.exit(2)
    r = medir(a[0], json.load(open(a[1])), [float(x) for x in (op('--cortes') or '').split(',') if x])
    if op('--json'): json.dump(r, open(op('--json'), 'w'), ensure_ascii=False, indent=1)
    print(json.dumps({k: v for k, v in r.items() if k != 'cortes'}, ensure_ascii=False)); [print('  corte', x) for x in r.get('cortes', []) if not x['nitido'] or abs(x['erro_ms']) > 67]
