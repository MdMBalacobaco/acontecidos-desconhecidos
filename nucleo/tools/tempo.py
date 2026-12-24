#!/usr/bin/env python3
"""Cronômetro das etapas feitas por gente ou pelo Claude. Só existe registro quando alguém aperta iniciar: nada é medido escondido.
Rode na raiz da fábrica. Fica em .esteira/tempo.jsonl, só nesta máquina (não vai para o Git).

  python3 nucleo/tools/tempo.py iniciar <episodio> <etapa> [--quem claude|dono]
  python3 nucleo/tools/tempo.py esperar [motivo]         começou uma espera (máquina rodando, resposta de alguém)
  python3 nucleo/tools/tempo.py voltar                    acabou a espera
  python3 nucleo/tools/tempo.py parar [--nota "..."]
  python3 nucleo/tools/tempo.py resumo [--json]           por etapa: ativo e espera, separados; etapa sem registro aparece como "não medido"

Etapas: roteiro, revisao, storyboard, asset, direcao, ajustes, qa"""
import json, os, statistics as S, sys, time
ETAPAS = ['roteiro', 'revisao', 'storyboard', 'asset', 'direcao', 'ajustes', 'qa']


def caminho(raiz=None): return os.path.join(raiz or os.getcwd(), '.esteira', 'tempo.jsonl')
def ler(p): return [json.loads(l) for l in open(p, encoding='utf-8') if l.strip()] if os.path.exists(p) else []


def gravar(p, L):
    os.makedirs(os.path.dirname(p), exist_ok=True); t = p + '.tmp'
    with open(t, 'w', encoding='utf-8') as f: f.writelines(json.dumps(x, ensure_ascii=False) + '\n' for x in L)
    os.replace(t, p)


def aberto(L): return next((x for x in L if x.get('fim') is None), None)


def mudar(p, acao, agora=None, **k):
    L = ler(p); a = aberto(L); t = agora or time.time()
    if acao == 'iniciar':
        if a: raise ValueError(f"já há uma tarefa aberta: {a['etapa']} de {a['episodio']}. Use parar antes")
        if k['etapa'] not in ETAPAS: raise ValueError(f"etapa desconhecida: {k['etapa']}. Use uma destas: {', '.join(ETAPAS)}")
        if k.get('quem', 'claude') not in ('claude', 'dono'): raise ValueError('--quem é claude ou dono')
        a = dict(episodio=k['episodio'], etapa=k['etapa'], quem=k.get('quem', 'claude'), ini=t, fim=None, esperas=[], nota=''); L.append(a)
    else:
        if not a: raise ValueError('nenhuma tarefa aberta')
        e = a['esperas'][-1] if a['esperas'] and a['esperas'][-1][1] is None else None
        if acao == 'esperar':
            if e: raise ValueError('a espera já está contando')
            a['esperas'].append([t, None, k.get('motivo', '')])
        elif acao == 'voltar':
            if not e: raise ValueError('não havia espera aberta')
            e[1] = t
        elif acao == 'parar':
            if e: e[1] = t
            a['fim'] = t; a['nota'] = k.get('nota', '')
    gravar(p, L); return a


def contas(x):
    esp = sum(b - a for a, b, _m in x['esperas']); return max(0., x['fim'] - x['ini'] - esp), esp


def resumo(L):
    """Uma linha por etapa e por quem fez. Nada de preencher buraco: sem registro é None."""
    o = []
    for e in ETAPAS:
        for q in ('claude', 'dono'):
            c = [contas(x) for x in L if x['etapa'] == e and x['quem'] == q and x['fim']]
            o.append(dict(etapa=e, quem=q, n=len(c), ativo_min=round(S.median(a for a, _ in c) / 60, 1) if c else None, espera_min=round(S.median(b for _, b in c) / 60, 1) if c else None, faixa_min=[round(min(a for a, _ in c) / 60, 1), round(max(a for a, _ in c) / 60, 1)] if c else None))
    return o


def main(a):
    op = lambda n, d=None: a[a.index(n) + 1] if n in a and a.index(n) + 1 < len(a) else d
    if not a or a[0] not in ('iniciar', 'esperar', 'voltar', 'parar', 'resumo'): print(__doc__); return 2
    p = caminho()
    try:
        if a[0] == 'resumo':
            r = resumo(ler(p))
            if '--json' in a: print(json.dumps(r, ensure_ascii=False, indent=1)); return 0
            for x in r: print(f"{x['etapa']:<11}{x['quem']:<8}" + (f"{x['ativo_min']} min ativos, {x['espera_min']} de espera ({x['n']} medida{'s' if x['n'] > 1 else ''})" if x['n'] else 'não medido'))
            return 0
        if a[0] == 'iniciar':
            if len(a) < 3: print(__doc__); return 2
            x = mudar(p, 'iniciar', episodio=a[1], etapa=a[2], quem=op('--quem', 'claude'))
        else: x = mudar(p, a[0], motivo=a[1] if a[0] == 'esperar' and len(a) > 1 else '', nota=op('--nota', ''))
        print(f"{a[0]}: {x['etapa']} de {x['episodio']}" + (' · {:.1f} min ativos, {:.1f} de espera'.format(*(v / 60 for v in contas(x))) if x['fim'] else '')); return 0
    except ValueError as e: print('✗', e); return 1


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
