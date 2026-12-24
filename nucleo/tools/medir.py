#!/usr/bin/env python3
"""Mede um comando sem mexer nele: tempo de parede, CPU, pico de memória do processo e dos filhos, disco escrito, núcleos ocupados.

  python3 nucleo/tools/medir.py [--saida medidas.jsonl] [--rotulo nome] [--quadros N] -- <comando> [argumentos]

A memória é a soma do que cada processo ocupa sozinho mais a parte dividida (PSS), lida a cada meio segundo: pico entre leituras pode escapar.
GPU: não há como medir aqui sem placa; o campo sai "sem placa", nunca zero. Saída do comando: preservada. Código de saída: o do comando."""
import json, os, subprocess, sys, threading, time


def filhos(pid):
    o, fila = [], [pid]
    while fila:
        p = fila.pop(); o.append(p)
        try:
            for t in os.listdir(f'/proc/{p}/task'):
                with open(f'/proc/{p}/task/{t}/children') as f: fila += [int(x) for x in f.read().split()]
        except OSError: pass
    return o


def pss(pid):
    try:
        with open(f'/proc/{pid}/smaps_rollup') as f:
            for l in f:
                if l.startswith('Pss:'): return int(l.split()[1]) / 1024
    except OSError: pass
    return 0.0


def cpu(pid):
    try:
        with open(f'/proc/{pid}/stat') as f: c = f.read().rsplit(')', 1)[1].split()
        return (int(c[11]) + int(c[12]) + 0.0) / os.sysconf('SC_CLK_TCK')
    except OSError: return 0.0


def escrito(pid):
    try:
        with open(f'/proc/{pid}/io') as f: return int(next(l for l in f if l.startswith('write_bytes')).split()[1])
    except (OSError, StopIteration): return 0


def medir(cmd, rotulo='', quadros=None, passo=.5, **k):
    t0 = time.time(); p = subprocess.Popen(cmd, **k); pico = 0.0; cpus, disco, vivo = {}, {}, [True]

    def olhar():
        nonlocal pico
        while vivo[0]:
            ps = filhos(p.pid); pico = max(pico, sum(pss(x) for x in ps))
            for x in ps: cpus[x] = max(cpus.get(x, 0), cpu(x)); disco[x] = max(disco.get(x, 0), escrito(x))
            time.sleep(passo)
    th = threading.Thread(target=olhar, daemon=True); th.start(); rc = p.wait(); vivo[0] = False; th.join(2); dt = time.time() - t0; c = sum(cpus.values())
    o = dict(rotulo=rotulo, parede_s=round(dt, 2), cpu_s=round(c, 1), nucleos_ocupados=round(c / dt, 2) if dt else None, pico_mb=round(pico), disco_mb=round(sum(disco.values()) / 1e6, 1), placa_de_video='sem placa' if not os.path.exists('/dev/dri') else 'não medida', saida=rc)
    if quadros: o.update(quadros=quadros, s_por_quadro=round(dt / quadros, 3))
    return o


def main(a):
    if '--' not in a: print(__doc__); return 2
    i = a.index('--'); op, cmd = a[:i], a[i + 1:]; g = lambda n: op[op.index(n) + 1] if n in op else None
    if not cmd: print(__doc__); return 2
    r = medir(cmd, g('--rotulo') or '', int(g('--quadros')) if g('--quadros') else None); print(json.dumps(r, ensure_ascii=False), file=sys.stderr)
    if g('--saida'):
        with open(g('--saida'), 'a') as f: f.write(json.dumps(r, ensure_ascii=False) + '\n')
    return r['saida']


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
