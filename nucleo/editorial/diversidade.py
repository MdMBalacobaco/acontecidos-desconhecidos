"""Vícios do conjunto: o que se repete entre VÍDEOS, não dentro de um. Não há lista de palavras proibidas: conta-se a
concentração na janela recente. Também compara o lote novo com o histórico, para não trocar uma fórmula por outra.

O que é forma (abertura, conectivo, tipo de gancho, CTA, personagem em cena) sai do texto. Mecanismo de humor, tipo de payoff e
papel do personagem saem da anotação: do roteiro editorial ou de "estilo" em editorial/conceitos.json.
"""
import collections, re
from . import texto as T

ARTIGOS = {'o', 'a', 'os', 'as', 'um', 'uma', 'e', 'no', 'na', 'em', 'de', 'do', 'da'}
CONECT = {'so que': 'virada', 'mas': 'virada', 'porem': 'virada', 'ai': 'sequencia', 'entao': 'sequencia', 'agora': 'sequencia', 'por isso': 'causa', 'porque': 'causa',
          'enquanto isso': 'paralelo', 'de repente': 'virada', 'ate que': 'virada', 'spoiler': 'aviso', 'pegadinha': 'aviso', 'resultado': 'aviso', 'ah esqueci': 'aviso'}
EIXOS = ('abertura', 'conectivo', 'gancho', 'humor', 'payoff', 'cta', 'personagem', 'estrutura')
NOMES = dict(abertura='abertura de frase', conectivo='conectivo', gancho='forma do gancho', humor='mecanismo de humor', payoff='tipo de payoff', cta='CTA', personagem='personagem', estrutura='estrutura')


def forma_gancho(f):
    n = T.norm(f)
    if re.search(r'\bou\b', n) and re.search(r'\?', f): return 'escolha entre dois'
    if re.match(r'quant[oa]s?\b', n): return 'quantos X para Y'
    if re.match(r'(e )?se\b', n): return 'se X acontecer'
    if '?' in T.frases(f)[0]: return 'pergunta'
    if re.match(r'(tem|minha?|meu|eu|seu|sua)\b', n): return 'situação em primeira ou segunda pessoa'
    return 'afirmação'


def forma_cta(falas, declarada=None):
    if declarada == 'sem_cta': return 'sem CTA'
    n = T.norm(falas[-1])
    if re.search(r'\bmanda\w* (pra|pro|para)\b', n): return 'manda pra quem'
    if re.search(r'\bmarca\b|\bmarque\b', n): return 'marca alguém'
    if re.search(r'conta nos coment', n): return 'conta nos comentários'
    if re.search(r'\bcomenta', n): return 'pergunta + comenta'
    if '?' in falas[-1]: return 'qual você escolhe' if 'qual voce escolhe' in n else 'pergunta'
    return 'implícito' if declarada == 'implicito' else 'sem CTA'


def marcas(v, elenco=()):
    """{eixo: conjunto de marcas} de um vídeo {id, falas, conceito, estilo}."""
    m = {k: set() for k in EIXOS}; est = v.get('estilo') or {}
    for f in v['falas']:
        for fr in T.frases(f):
            p = T.palavras(fr)
            if not p: continue
            m['abertura'].add(' '.join(p[:2]) if p[0] in ARTIGOS or len(p[0]) < 3 else p[0])
            ini = ' '.join(p[:3]) + ' '
            for c in CONECT:
                if ini.startswith(c + ' '): m['conectivo'].add(c)
        for par in re.split(r'[,.:;…!?]', T.norm(f)):
            for c in CONECT:
                if par.strip().startswith(c + ' '): m['conectivo'].add(c)
    m['gancho'].add(forma_gancho(v['falas'][0])); m['cta'].add(forma_cta(v['falas'], est.get('cta')))
    m['humor'] |= set(est.get('humor', [])); m['payoff'] |= {est['payoff']} if est.get('payoff') else set()
    t = f' {" ".join(T.palavras(" ".join(v["falas"])))} '
    for n in elenco:
        if f' {" ".join(T.palavras(n))} ' in t: m['personagem'].add(n)
    m['personagem'] |= set(est.get('papeis', []))
    if (v.get('conceito') or {}).get('estrutura'): m['estrutura'].add(v['conceito']['estrutura'])
    return m


def contar(videos, elenco=()):
    c = {k: collections.Counter() for k in EIXOS}; base = collections.Counter()
    for v in videos:
        for k, s in marcas(v, elenco).items():
            c[k].update(s); base[k] += bool(s)
    return c, base


LIMITE = dict(abertura=.4, conectivo=.5, gancho=.5, humor=.6, payoff=.4, cta=.5, personagem=.7, estrutura=.4)
LIMITE_PAPEL = .4


def excessos(videos, elenco=(), esperado=None, minimo=3):
    """O que passou do limite na janela: [(eixo, marca, n, total)]. 'esperado' (bíblia) tira o que é formato do canal."""
    c, base = contar(videos, elenco); esperado = esperado or {}; out = []
    for k in EIXOS:
        for m, n in c[k].most_common():
            teto = LIMITE_PAPEL if k == 'personagem' and ':' in m else LIMITE[k]   # "estagiário: falha" cansa antes de "estagiário"
            if n >= minimo and base[k] and n / base[k] > teto and m not in esperado.get(k, []): out.append((k, m, n, base[k]))
    return out


def formula_nova(lote, hist, elenco=(), esperado=None):
    """Marcas que o lote usa muito e o histórico quase não usava: o vício é do sistema, não do canal."""
    cl, bl = contar(lote, elenco); ch, bh = contar(hist, elenco); esperado = esperado or {}; out = []
    for k in EIXOS:
        for m, n in cl[k].most_common():
            a, b = n / (bl[k] or 1), ch[k][m] / bh[k] if bh[k] else None
            if n >= 3 and a >= .4 and b is not None and b < a / 2 and m not in esperado.get(k, []): out.append((k, m, n, bl[k], round(b, 2)))
    return out


def de_roteiro(r):
    """Roteiro editorial → vídeo comparável."""
    return dict(id=r['id'], falas=[l['fala'] for l in r['linhas']], conceito=r.get('conceito'),
                estilo=dict(humor=[h.get('mecanismo') for h in r.get('humor', []) if h.get('mecanismo')], payoff=r.get('payoff_tipo'), cta=(r.get('cta') or {}).get('forma'), papeis=r.get('papeis', [])))
