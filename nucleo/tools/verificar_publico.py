#!/usr/bin/env python3
"""Trava de privacidade para repositório público ("publico": true no canal.json).

  python3 nucleo/tools/verificar_publico.py

Falha (saída 1) se algum arquivo em metricas/ tiver dado que não pode ser público: campos do YouTube Analytics
(retenção, % assistida, tempo assistido, inscritos por vídeo, views de Shorts em 90 dias), texto de comentário ou
autor de comentário. Em repositório privado não faz nada. Roda no workflow "Núcleo" a cada push e PR.
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import canal as C  # noqa: E402

PROIBIDOS = {'averageViewPercentage', 'averageViewDuration', 'estimatedMinutesWatched', 'subscribersGained',
             'subscribersLost', 'shorts_views_90d', 'views_90d_por_tipo', 'horas_longos_12m', 'inscritos_90d',
             'pct_media', 'inscritos_ganhos', 'textos', 'texto', 'autor', 'sugestoes', 'comentaristas_recorrentes'}


def achados(obj, caminho=''):
    out = []
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in PROIBIDOS and v not in (None, [], 0, {}, ''):  # campo presente mas vazio não expõe nada
                out.append(f'{caminho}{k}')
            out += achados(v, f'{caminho}{k}.')
    elif isinstance(obj, list):
        for x in obj: out += achados(x, caminho)
    return out


def verificar(raiz):
    erros = []
    for d, _, fs in os.walk(os.path.join(raiz, 'metricas')):
        for f in fs:
            p = os.path.join(d, f); rel = os.path.relpath(p, raiz)
            if f.endswith('.json'):
                with open(p, encoding='utf-8') as h: dados = [json.load(h)]
            elif f.endswith('.jsonl'):
                with open(p, encoding='utf-8') as h: dados = [json.loads(l) for l in h if l.strip()]
            else:
                continue
            for x in dados:
                erros += [f'{rel}: {a}' for a in achados(x)]
    return sorted(set(erros))


def main():
    raiz = C.raiz_repo(os.getcwd()); cfg = C.carregar(os.path.join(raiz, 'canal.json'))
    if not cfg.get('publico'):
        print('[PASS] privacidade: repositório privado (nada a verificar)'); return 0
    erros = verificar(raiz)
    for e in erros: print(f'[FAIL] dado que não pode ser público: {e}')
    if not erros: print('[PASS] privacidade: metricas/ só tem dados públicos do YouTube')
    return 1 if erros else 0


if __name__ == '__main__':
    sys.exit(main())
