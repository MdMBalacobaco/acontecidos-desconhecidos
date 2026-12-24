"""Dossiê de pesquisa. Não é um arquivo novo para preencher: é a leitura, em um formato só, do que o roteiro (ou a ideia) já registra em "fatos", "dados" e "calculos".

Cada afirmação sai com id, tipo, fontes, situação, ressalva obrigatória e as falas que ela sustenta. Um link sozinho não prova nada: sem trecho lido, a afirmação fica "nao_verificada".
"""
from . import fatos as F, texto as T

TIPO = dict(fato='fact', testemunho='fact', interpretacao='hypothesis', lenda='fiction', divergente='hypothesis')


def montar(r):
    fontes, idf, cl = [], {}, []
    def fonte(x):
        k = x.get('url') or x.get('ref') or ''
        if k not in idf:
            idf[k] = f'F{len(idf) + 1}'; c = x.get('consulta') or {}
            fontes.append(dict(id=idf[k], tipo=x.get('tipo'), titulo=x.get('ref'), url=x.get('url'), autor=x.get('autor'), consultada_em=c.get('em'), situacao=c.get('situacao') or 'sem consulta'))
        return idf[k]
    for i, f in enumerate(r.get('fatos') or [], 1):
        lid = F.lidas(f); falas = f.get('linhas', [])
        cl.append(dict(claim_id=f'C{i}', statement=f.get('afirmacao'), type=TIPO.get(f.get('classe'), 'hypothesis'), classe=f.get('classe'), source_ids=sorted({fonte(x) for x in f.get('fontes', [])}),
                       verification_status='verificada' if lid and f.get('classe') == 'fato' else 'com_ressalva' if lid else 'nao_verificada', confidence_rationale=f'{f.get("confianca")}: {len(lid)} fonte(s) lida(s)' + (f'; {f["incerteza"]}' if f.get('incerteza') else ''),
                       required_qualifier=f.get('classe') in ('lenda', 'divergente', 'testemunho', 'interpretacao') or f.get('causa') == 'inferencia', permitted_on_screen=bool(lid), narration_beat_ids=[f'L{k}' for k in falas]))
    for j, d in enumerate(r.get('dados') or [], 1):
        fs = d.get('fontes') or ([dict(tipo=d.get('tipo'), ref=d.get('fonte'), url=d.get('url'), consulta=d.get('consulta'))] if d.get('fonte') else []); lid = F.lidas(dict(fontes=fs))
        cl.append(dict(claim_id=f'D{j}', statement=d.get('afirmacao') or d.get('texto') or d.get('o_que'), type='fact', source_ids=sorted({fonte(x) for x in fs}), verification_status='verificada' if lid else 'referencia_sem_trecho', confidence_rationale='valor de referência', required_qualifier=False, permitted_on_screen=True, narration_beat_ids=[f'L{k}' for k in d.get('linhas', [])]))
    contas, hip = [], []
    for c in r.get('calculos') or []:
        e = c.get('entradas') or {}; contas.append(dict(id=c.get('id'), equacao=c.get('expr'), unidade=c.get('unidade'), entradas=e, sensibilidade=c.get('sensibilidade'), limite_do_modelo=c.get('limite')))
        hip += [f'{k} = {v.get("valor")} ({v.get("fonte")})' for k, v in e.items() if v.get('hipotese')]; k = (c.get('fala') or {}).get('linha')
        cl.append(dict(claim_id=f'K{c.get("id")}', statement=c.get('o_que') or c.get('expr'), type='estimate', source_ids=[], verification_status='calculada', confidence_rationale='estimativa: depende das hipóteses listadas' if any(v.get('hipotese') for v in e.values()) else 'conta com valores de referência', required_qualifier=True, permitted_on_screen=True, narration_beat_ids=[f'L{k}'] if k else []))
    return dict(id='dossie-' + str(r.get('id')), idea_id=r.get('ideia') or r.get('id'), scope=r.get('promessa') or r.get('premissa'), claims=cl, sources=fontes, counterevidence=[f['incerteza'] for f in r.get('fatos') or [] if f.get('incerteza')], assumptions=hip, calculations=contas,
                limitations=r.get('limites') or [], safety_flags=[x for x in r.get('riscos') or [] if x.get('tipo') == 'seguranca'], review_log=[dict(claim=c.get('id') or i, **c['validacao']) for i, c in enumerate((r.get('fatos') or []) + (r.get('dados') or []) + (r.get('calculos') or []), 1) if c.get('validacao')])


def abertas(d):
    """Afirmações que ainda não podem ir ao ar."""
    return [c for c in d['claims'] if c['verification_status'] == 'nao_verificada']


def ficcao(r, serie):
    """Lenda e conto: não se verifica o enredo, verifica-se a transparência. Devolve [(severidade, código, mensagem, linha)]."""
    o = []; t = r.get('content_type'); rot = r.get('rotulo') or {}; tx = T.norm(' '.join(l['fala'] for l in r['linhas'])); v = lambda k: T.norm(rot.get(k) or '')
    if t == 'factual_documentary': return o
    aceita = [T.norm(x) for x in serie['rotulos'].get(t, [])]
    for k in ('no_video', 'na_descricao'):
        if not any(a in v(k) for a in aceita): o.append(('blocker', 'rotulo', f'rotulo.{k} precisa dizer {" ou ".join(serie["rotulos"].get(t, []))}', None))
    for i, l in enumerate(r['linhas'], 1):
        f = T.norm(l['fala'])
        for x in serie['proibido_afirmar']:
            if T.norm(x) in f: o.append(('blocker', 'falsa_prova', f'"{x}" dá credibilidade de caso real a uma história {"inventada" if t == "original_horror_fiction" else "não comprovada"}', i))
        for x in serie['muletas']:
            if T.norm(x) in f: o.append(('warning', 'muleta', f'"{x}" é muleta do gênero', i))
    m = r.get('mecanica') or {}
    for k in serie['mecanica']:
        if len(m.get(k) or '') < 15: o.append(('blocker' if k in ('regra', 'revelacao') else 'warning', 'mecanica', f'mecanica.{k} vazia', None))
    if t == 'folklore_or_urban_legend' and not F.lidas(dict(fontes=[x for f in r.get('fatos') or [] for x in f.get('fontes', [])])): o.append(('blocker', 'tradicao', 'usa tradição popular sem nenhuma fonte cultural lida', None))
    if r.get('origem') == 'motivo_tradicional_com_enredo_original' and 'inspirado' not in v('na_descricao'): o.append(('blocker', 'tradicao', 'enredo nosso sobre motivo tradicional: a descrição precisa dizer "conto inspirado no folclore brasileiro"', None))
    return o
