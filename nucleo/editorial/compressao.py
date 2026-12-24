"""Compressão editorial: o que cada fala entrega e quanto tempo ela custa.

Cada linha declara "contribui": lista de até 2 entre CONTRIB. O código confere o que dá para conferir (declarar não basta) e
sugere manter, combinar ou cortar. DENSIDADE = contribuições confirmadas por 10 s de fala. É indicador EXPERIMENTAL: serve para
comparar versões do mesmo tema, não para comparar canais, não prevê retenção e não reprova ninguém.
"""
from . import texto as T

CONTRIB = {'informacao': 1, 'progressao': 1, 'humor': 1, 'personagem': 1, 'expectativa': 1, 'payoff': 1, 'contexto': .5}


def novidade(L, i):
    """Fração dos radicais da linha que ainda não apareceram no roteiro."""
    r = T.radicais(L[i]['fala']); antes = T.radicais(' '.join(l['fala'] for l in L[:i]))
    return len(r - antes) / len(r) if r else 0.0


def confirmar(rot, i, nov):
    """(contribuições que se sustentam, [motivo das recusadas]) da linha de índice i."""
    L = rot['linhas']; l = L[i]; n = i + 1; ok, fora = [], []
    usada = any(n in x.get('depende_de', []) for x in L[i + 1:])
    prova = {'humor': (any(h.get('linha') == n for h in rot.get('humor', [])) or l.get('funcao') == 'piada', 'não está registrado em "humor"'),
             'progressao': (bool(l.get('depende_de')) and (usada or l.get('funcao') in ('payoff', 'cta') or n >= len(L) - 1), 'nada depois depende da linha'),
             'payoff': (l.get('funcao') in ('payoff', 'reacao'), 'a linha não é payoff'),
             'expectativa': (usada or bool(l.get('rehook')) or '?' in l['fala'], 'nada depois responde à linha'),
             'informacao': (nov >= .4, 'quase tudo já foi dito antes')}
    for c in l.get('contribui', []):
        if c not in CONTRIB: fora.append(f'{c}: não existe'); continue
        p, motivo = prova.get(c, (True, ''))
        ok.append(c) if p else fora.append(f'{c}: {motivo}')
    return sorted(ok, key=lambda c: -CONTRIB[c])[:2], fora


def analisar(rot, tempos, extra=0.0):
    L = rot['linhas']; out = []
    for i, l in enumerate(L):
        nov = novidade(L, i); ok, fora = confirmar(rot, i, nov); s = round(tempos[i][1] - tempos[i][0], 1)
        if not ok: v = 'cortar'
        elif ok == ['contexto'] and s > 4 or nov < .25 and not {'humor', 'payoff'} & set(ok) and l.get('funcao') != 'cta': v = 'combinar'
        else: v = 'manter'
        out.append(dict(linha=i + 1, segundos=s, contribui=ok, recusadas=fora, novidade=round(nov, 2), sugestao=v))
    total = tempos[-1][1] + extra
    return dict(linhas=out, segundos=round(total, 1), contribuicoes=sum(CONTRIB[c] for x in out for c in x['contribui']),
                densidade=round(10 * sum(CONTRIB[c] for x in out for c in x['contribui']) / total, 2) if total else 0.0)


def conferir(rot, tempos, ref=None, extra=0.0):
    """ref = duração estimada (s) da versão que está sendo reescrita. Só avisa."""
    if not any(l.get('contribui') for l in rot['linhas']): return ['compressão: nenhuma linha declara "contribui"; a etapa de compressão não foi feita'], {}
    a = analisar(rot, tempos, extra); av = []
    for x in a['linhas']:
        if x['sugestao'] != 'manter': av.append(f'compressão: L{x["linha"]} ({x["segundos"]:.0f} s) → {x["sugestao"]}' + (f' [{"; ".join(x["recusadas"])}]' if x['recusadas'] else ''))
    if ref:
        a['referencia'] = ref; dif = a['segundos'] / ref - 1; a['diferenca'] = round(dif, 2)
        if abs(dif) > .10 and not rot.get('excecao_duracao'): av.append(f'compressão: {a["segundos"]:.0f} s contra {ref:.0f} s da versão anterior ({dif:+.0%}); passe de 10% só com "excecao_duracao" explicando o ganho')
    return av, a
