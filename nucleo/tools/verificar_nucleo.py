#!/usr/bin/env python3
"""Confere se a cópia do núcleo nesta fábrica é idêntica à publicada pelo sfx-central (MANIFEST.json).

  python3 nucleo/tools/verificar_nucleo.py                 # editou algo dentro de nucleo/? sai com 1
  python3 nucleo/tools/verificar_nucleo.py --contra <dir>  # compara também com uma cópia da fonte (cópia desatualizada?)

Mudanças no núcleo se fazem no sfx-central e chegam por PR de sincronização. O que é do canal fica em canal.json,
APRENDIZADOS.md e nos documentos da própria fábrica, nunca dentro de nucleo/.
"""
import hashlib, json, os, sys


def _ler_json(p):
    with open(p, encoding='utf-8') as f: return json.load(f)

AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # .../nucleo
IGNORAR = {'MANIFEST.json'}


def _sha(p):
    with open(p, 'rb') as f: return hashlib.sha256(f.read()).hexdigest()


def hashes(raiz):
    out = {}
    for d, dirs, fs in os.walk(raiz):
        dirs[:] = sorted(x for x in dirs if x != '__pycache__')
        for f in sorted(fs):
            if f in IGNORAR or f.endswith('.pyc'): continue
            p = os.path.join(d, f)
            out[os.path.relpath(p, raiz).replace(os.sep, '/')] = _sha(p)
    return out


def diferencas(esperado, atual):
    return ([f'alterado: {k}' for k in sorted(esperado) if k in atual and atual[k] != esperado[k]] +
            [f'faltando: {k}' for k in sorted(esperado) if k not in atual] +
            [f'a mais (não veio do sfx-central): {k}' for k in sorted(atual) if k not in esperado])


def main(argv):
    m = _ler_json(os.path.join(AQUI, 'MANIFEST.json'))
    dif = diferencas(m['arquivos'], hashes(AQUI))
    raiz = os.path.dirname(AQUI)
    for n, h in sorted((m.get('workflows') or {}).items()):
        p = os.path.join(raiz, '.github', 'workflows', n)
        if not os.path.exists(p): dif.append(f'workflow faltando: .github/workflows/{n}')
        elif _sha(p) != h: dif.append(f'workflow alterado: .github/workflows/{n}')
    if '--contra' in argv:
        fonte = argv[argv.index('--contra') + 1]
        d2 = diferencas(hashes(fonte), m['arquivos'])
        dif += [f'cópia desatualizada em relação à fonte: {x}' for x in d2]
    for x in dif: print(f'[FAIL] núcleo: {x}')
    if not dif: print(f'[PASS] núcleo {m["versao"]} ({m.get("commit", "?")[:7]}): {len(m["arquivos"])} arquivos idênticos à fonte')
    return 1 if dif else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
