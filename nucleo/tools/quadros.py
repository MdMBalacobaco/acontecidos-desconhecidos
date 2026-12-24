#!/usr/bin/env python3
"""Procura quadro estragado no vídeo pronto: imagem repetida em faixas (navegador sobrecarregado) ou quadro vazio.
  python3 nucleo/tools/quadros.py <video.mp4> [outro.mp4 ...]      sai com 1 se achar
Achou faixas: renderize de novo com um navegador por processo, uma aba cada (no Valdo, sempre por scripts/render.mjs)."""
import subprocess, sys


def ver(mp4):
    import numpy as np
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp4, '-vf', 'scale=54:192:flags=area', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    q = np.frombuffer(r, np.uint8).reshape(-1, 192, 54).astype(np.int16)
    if not len(q): raise SystemExit(f'{mp4}: não consegui ler nenhum quadro')
    d = np.stack([abs(q[:, :-p] - q[:, p:]).mean((1, 2)) for p in range(50, 90)]); m, tip = d.min(0), np.median(d, 0)   # faixa repetida só bate num passo; borrão de transição bate em todos
    liso = q.std((1, 2)) < 3
    fim = len(q)   # escurecer no fim é acabamento, não defeito
    while fim > max(0, len(q) - 12) and liso[fim - 1]: fim -= 1
    return dict(quadros=len(q), faixas=[int(i) for i in np.where((m < 5) & (tip > 2.5 * m + 4))[0]], vazios=[int(i) for i in np.where(liso[:fim])[0]])


if __name__ == '__main__':
    if len(sys.argv) < 2: print(__doc__); sys.exit(2)
    ruim = 0
    for f in sys.argv[1:]:
        r = ver(f); mal = r['faixas'] or r['vazios']; ruim += bool(mal)
        print(f"[{'FAIL' if mal else 'PASS'}] {f}: {r['quadros']} quadros; em faixas {len(r['faixas'])} {r['faixas'][:8]}; vazios {len(r['vazios'])} {r['vazios'][:8]}")
    sys.exit(1 if ruim else 0)
