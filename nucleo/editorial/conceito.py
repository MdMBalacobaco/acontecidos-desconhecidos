"""Histórico editorial e alerta de originalidade.

Repetição que importa é a da IDEIA, não a da palavra: "baleia caindo do céu", "elefante caindo do céu" e "rinoceronte
caindo do céu" são o mesmo vídeo. Por isso cada vídeo tem um `conceito` com seis campos, comparados por radical +
campo semântico (dados/campos.json), e o texto entra só como apoio.
"""
import collections, glob, json, math, os
from . import texto as T

CAMPOS = ('situacao', 'elemento', 'mecanismo', 'consequencia', 'payoff', 'estrutura')
PESOS = dict(situacao=.15, elemento=.25, mecanismo=.30, consequencia=.10, payoff=.12, estrutura=.08)


def _ler(p):
    with open(p, encoding='utf-8') as f: return json.load(f)


def _falas(p, fonte):
    if p.endswith('.txt'):
        out = []
        for l in open(p, encoding='utf-8'):
            l = l.strip()
            if l and not l.startswith('#'): out.append(l.split('{')[0].strip())
        return out
    d = _ler(p)
    return [(x.get(fonte['campo']) or '').replace('*', '') for x in d.get(fonte['lista'], []) if x.get(fonte['campo'])]


def historico(raiz, biblia):
    """Vídeos do canal, do mais antigo ao mais novo: [{id, texto, falas, conceito}]. Lê os roteiros onde eles já moram."""
    anot = {}
    p = os.path.join(raiz, 'editorial', 'conceitos.json')
    estilo = {}
    if os.path.exists(p): d = _ler(p); anot = d['videos']; estilo = d.get('estilo', {})
    vistos, out = set(), []
    for fonte in biblia.get('fontes_historico', []):
        for a in sorted(glob.glob(os.path.join(raiz, fonte['glob']))):
            vid = os.path.relpath(a, raiz).split(os.sep)[fonte.get('pasta_id', -2)]
            if vid in vistos or vid in biblia.get('ignorar_no_historico', []): continue
            falas = [f for f in _falas(a, fonte) if f]
            if not falas: continue
            vistos.add(vid)
            c = anot.get(vid)
            if isinstance(c, list): c = dict(zip(CAMPOS, c))
            out.append(dict(id=vid, falas=falas, texto=' '.join(falas), conceito=c, estilo=estilo.get(vid)))
    return out


def idf(hist):
    df = collections.Counter()
    for h in hist: df.update(T.radicais(h['texto']))
    n = len(hist) or 1
    return lambda r: math.log((n + 1) / (df.get(r, 0) + 1)) + .1


def sim_texto(a, b, peso):
    ra, rb = T.radicais(a), T.radicais(b)
    num = sum(peso(r) ** 2 for r in ra & rb)
    den = math.sqrt(sum(peso(r) ** 2 for r in ra)) * math.sqrt(sum(peso(r) ** 2 for r in rb))
    return num / den if den else 0.0


def sim_campo(a, b):
    ea, eb = T.expandir(a), T.expandir(b)
    if not ea or not eb: return 0.0
    if a == b: return 1.0
    comum = ea & eb
    pal = {x for x in comum if x[0] != '#'}; cam = {x for x in comum if x[0] == '#'}
    menor = min(len([x for x in ea if x[0] != '#']), len([x for x in eb if x[0] != '#'])) or 1
    return min(1.0, len(pal) / menor + (.7 if cam else 0))


TIPOS = {'tematica': 'mesmo assunto ou situação', 'conceitual': 'mesma ideia com outra roupa', 'mecanismo_humoristico': 'mesmo motor da piada ou da história',
         'estrutura': 'mesmo desenho narrativo', 'payoff': 'mesmo tipo de final', 'continuidade': 'série declarada'}


def comparar(novo, hist, serie_de=None, factual=False):
    """Compara {texto, conceito} com o histórico: [{id, nivel, tipos, motivo, ...}] do mais ao menos próximo.

    Similaridade é ALERTA. Níveis: copia (o texto é o mesmo), alerta (decida e escreva por quê), parecido, continuidade, ok.
    factual=True (canal de fatos reais): dois acontecimentos distintos da mesma categoria são semelhança temática, não ideia repetida."""
    peso = idf(hist); out = []
    for h in hist:
        t = sim_texto(novo.get('texto', ''), h['texto'], peso) if novo.get('texto') else 0.0
        iguais, c = [], 0.0
        if novo.get('conceito') and h.get('conceito'):
            for k in CAMPOS:
                s = sim_campo(novo['conceito'].get(k, ''), h['conceito'].get(k, ''))
                c += PESOS[k] * s
                if s >= .65: iguais.append(k)
        mesma = 'mecanismo' in iguais and ('elemento' in iguais or 'consequencia' in iguais) or c >= .60
        if factual and mesma and t < .35: mesma = {'mecanismo', 'elemento', 'situacao'} <= set(iguais)
        tipos = [n for n, ok in (('conceitual', mesma or t >= .55), ('tematica', bool({'elemento', 'situacao'} & set(iguais)) or t >= .35), ('mecanismo_humoristico', 'mecanismo' in iguais),
                                 ('payoff', 'payoff' in iguais), ('estrutura', 'estrutura' in iguais)) if ok]
        nivel = 'copia' if t >= .80 else 'alerta' if 'conceitual' in tipos else 'parecido' if c >= .40 or t >= .35 or 'mecanismo_humoristico' in tipos else 'ok'
        if nivel in ('alerta', 'parecido') and serie_de and h['id'] in serie_de: nivel = 'continuidade'; tipos = ['continuidade'] + tipos
        motivo = '; '.join(f'{TIPOS[n]}' + (f' ("{novo["conceito"][k]}" e "{h["conceito"][k]}")' if (k := dict(tematica='elemento', mecanismo_humoristico='mecanismo', payoff='payoff', estrutura='estrutura').get(n)) and k in iguais else '') for n in tipos)
        out.append(dict(id=h['id'], texto=round(t, 2), conceito=round(c, 2), iguais=iguais, tipos=tipos, motivo=motivo, nivel=nivel))
    ordem = dict(copia=0, alerta=1, parecido=2, continuidade=3, ok=4)
    return sorted(out, key=lambda x: (ordem[x['nivel']], -max(x['conceito'], x['texto'])))


def saturados(hist, janela=10, minimo=3):
    """O que o canal vem repetindo nos últimos `janela` vídeos: {campo: [(valor, n)]}."""
    ult = [h for h in hist if h.get('conceito')][-janela:]; out = {}
    for k in ('elemento', 'mecanismo', 'payoff', 'estrutura', 'consequencia'):
        vals = [h['conceito'][k] for h in ult if h['conceito'].get(k)]; grupos = []
        for v in sorted(set(vals), key=lambda v: (-sum(sim_campo(v, x) > .7 for x in vals), v)):   # parecidos contam juntos
            if any(sim_campo(v, g) > .7 for g, _ in grupos): continue
            n = sum(sim_campo(v, x) > .7 for x in vals)   # só o tema em comum (.7) não basta
            if n >= minimo: grupos.append((v, n))
        out[k] = grupos
    return out


def bordoes(hist, minimo=3, n=(3, 6), ignorar=()):
    """Frases feitas do próprio canal: sequências de 3 a 6 palavras que aparecem em `minimo`+ vídeos, sem as contidas em outras."""
    fora = {w for x in ignorar for w in T.palavras(x)}; cont = collections.Counter()
    for h in hist:
        g = set()
        for f in h['falas']:
            for k in range(n[0], n[1] + 1): g |= T.ngramas(f, k)
        cont.update(g)
    bons = {g: c for g, c in cont.items() if c >= minimo and sum(1 for w in g.split() if w not in T.STOP and w not in fora and len(w) > 2) >= 1
            and not (len(g.split()) == 3 and all(w in T.STOP or w in T.UNI or w in T.MAG for w in g.split()))}
    fim = {g: c for g, c in bons.items() if not any(g != o and f' {g} ' in f' {o} ' and bons[o] >= c for o in bons)}
    return sorted(fim.items(), key=lambda x: (-x[1], -len(x[0])))


def bordoes_usados(texto, lista):
    p = f' {" ".join(T.palavras(texto))} '
    return [(g, c) for g, c in lista if f' {g} ' in p]
