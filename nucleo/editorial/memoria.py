"""Memória criativa: esta ideia já foi feita? Quatro leituras independentes, da mais dura à mais interpretativa.

  1. hash      a mesma premissa, só com pontuação, acento ou artigo diferente
  2. texto     radicais com peso (raro vale mais) e trechos de três palavras em comum
  3. etiquetas mesma situação + mesmo mecanismo + mesma consequência, ainda que nenhuma palavra se repita
  4. pessoa    o roteirista lê os 3 a 5 mais próximos e escreve o que evoluiu ("evolucao")

O resultado é um sinal de revisão, não um veredito. Personagem, bordão e assinatura do canal não contam como repetição: a lista sai da bíblia.
Os limites foram calibrados em pares reais das quatro fábricas (docs/fase9_dados/calibracao.json); mudou o catálogo, rode de novo.
"""
import hashlib
from . import conceito as K, texto as T

LIMITE_TEXTO, LIMITE_TEMA, LIMITE_TRECHO, LIMITE_CAMPO, LIMITE_ELEMENTO = .45, .30, .15, .65, .50
EVOLUCOES = {'novo_mecanismo', 'nova_informacao', 'nova_consequencia', 'nova_estrutura', 'continuidade'}
EIXOS = ('situacao', 'mecanismo', 'consequencia')


def normal(s, fora=()):
    """Palavras que contam, na ordem. O texto original nunca é alterado: isto só serve para comparar."""
    f = {w for x in fora for w in T.palavras(x)}
    return [T.radical(w) for w in T.palavras(s) if w not in T.STOP and w not in f and len(w) > 1]


def digital(s, fora=()):
    return hashlib.sha256(' '.join(normal(s, fora)).encode()).hexdigest()[:16]


def trechos(s, n=3, fora=()):
    w = normal(s, fora); return {tuple(w[i:i + n]) for i in range(len(w) - n + 1)}


def jaccard(a, b):
    return len(a & b) / len(a | b) if a and b else 0.0


def assinatura(biblia):
    """O que é do canal e pode voltar: elenco e recorrentes declarados na bíblia."""
    v = biblia.get('visual', {}).get('elenco', {}); return list(v) + list(biblia.get('assinatura', []))


def comparar(novo, base, fora=(), n=5, corpus=None):
    """novo e base: {id, texto, conceito}. Devolve os n mais próximos com o eixo que colide. Com menos de 8 textos não há como saber que palavra é rara: peso igual para todas."""
    c = corpus or base; peso = K.idf(c) if len(c) >= 8 else (lambda r: 1.0); h = digital(novo.get('texto', ''), fora); tn = trechos(novo.get('texto', ''), 3, fora); out = []
    for b in base:
        if b['id'] == novo.get('id'): continue
        t = round(K.sim_texto(' '.join(normal(novo.get('texto', ''), fora)), ' '.join(normal(b['texto'], fora)), peso), 2) if novo.get('texto') else 0.0
        j = round(jaccard(tn, trechos(b['texto'], 3, fora)), 2); ca, cb = novo.get('conceito') or {}, b.get('conceito') or {}
        campo = {k: round(K.sim_campo(ca.get(k, ''), cb.get(k, '')), 2) for k in K.CAMPOS} if ca and cb else {}
        eixos = [k for k in K.CAMPOS if campo.get(k, 0) >= (LIMITE_ELEMENTO if k == 'elemento' else LIMITE_CAMPO)]; tripla = all(k in eixos for k in EIXOS)
        if b.get('texto') and digital(b['texto'], fora) == h: sinal, por = 'duplicata', 'mesma premissa, palavra por palavra depois de tirar acento e artigo'
        elif t >= LIMITE_TEXTO or j >= LIMITE_TRECHO: sinal, por = 'revisar', f'texto muito próximo (radicais {t}, trechos {j})'
        elif tripla: sinal, por = 'revisar', 'mesma situação, mesmo mecanismo e mesma consequência com outras palavras'
        elif 'mecanismo' in eixos and ('elemento' in eixos or 'consequencia' in eixos or 'payoff' in eixos): sinal, por = 'revisar', 'mesmo motor e mesmo ' + next(k for k in ('elemento', 'payoff', 'consequencia') if k in eixos)
        elif t >= LIMITE_TEMA: sinal, por = 'atencao', f'mesmo tema (radicais {t})'
        elif 'mecanismo' in eixos: sinal, por = 'atencao', 'mesmo motor, assunto diferente'
        elif 'elemento' in eixos: sinal, por = 'atencao', 'mesmo objeto, motor diferente'
        else: sinal, por = 'livre', ''
        out.append(dict(id=b['id'], sinal=sinal, texto=t, trechos=j, eixos=eixos, motivo=por))
    ordem = dict(duplicata=0, revisar=1, atencao=2, livre=3)
    return sorted(out, key=lambda x: (ordem[x['sinal']], -len(x['eixos']), -max(x['texto'], x['trechos'])))[:n]


def julgar(novo, base, fora=(), n=5):
    """(situação, vizinhos, mensagem). Situação: livre | justificada | revisar | duplicata. Série declarada e evolução escrita liberam 'revisar', nunca 'duplicata' sem série."""
    viz = comparar(novo, base, fora, n)
    if not viz or viz[0]['sinal'] in ('livre', 'atencao'): return 'livre', viz, ''
    serie = set(novo.get('serie_de') or []); ev = novo.get('evolucao') or {}; graves = [v for v in viz if v['sinal'] in ('duplicata', 'revisar') and v['id'] not in serie]
    if not graves: return 'justificada', viz, 'continuação declarada em "serie_de"'
    pior = graves[0]
    if pior['sinal'] == 'duplicata': return 'duplicata', viz, f'igual a {pior["id"]}: {pior["motivo"]}'
    falta = [v['id'] for v in graves if not (isinstance(ev.get(v['id']), dict) and ev[v['id']].get('tipo') in EVOLUCOES and len(ev[v['id']].get('o_que') or '') >= 30)]
    if falta: return 'revisar', viz, f'parecida com {", ".join(falta)} ({pior["motivo"]}); diga em "evolucao" o que muda de verdade: {{"id": {{"tipo": "{"|".join(sorted(EVOLUCOES))}", "o_que": "..."}}}}'
    return 'justificada', viz, 'evolução declarada: ' + '; '.join(f'{v["id"]}: {ev[v["id"]]["tipo"]}' for v in graves)


def recorrencia(itens, janela=5, limite=3, campos=('mecanismo', 'payoff', 'estrutura')):
    """Sequência planejada ou publicada: aponta onde o mesmo motor aparece `limite` vezes dentro de `janela` vídeos seguidos."""
    out = []
    for k in campos:
        vals = [(i['id'], (i.get('conceito') or {}).get(k, '')) for i in itens]
        for i in range(len(vals)):
            jan = vals[i:i + janela]; iguais = [x for x, v in jan if v and K.sim_campo(v, vals[i][1]) > .7]
            if len(iguais) >= limite and not any(o['campo'] == k and set(iguais) <= set(o['ids']) for o in out): out.append(dict(campo=k, valor=vals[i][1], ids=iguais))
    return out
