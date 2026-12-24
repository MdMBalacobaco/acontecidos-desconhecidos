"""Revisão editorial: junta todas as conferências em um relatório com severidade, trecho, motivo, evidência e sugestão.

  blocker   não segue (fato sem fonte, promessa não cumprida, cópia, unidade errada, asset impossível...). Não aceita exceção.
  warning   pede decisão. Aceita exceção escrita em "excecoes": {"codigo": "motivo com 20 letras ou mais"} e vira info.
  info      registro.
Nada aqui decide se é engraçado. As notas são do autor (o mesmo modelo que escreveu) e valem como autocrítica, não como julgamento independente.
"""
import re
from . import banco as B, dossie as DS, memoria as M, perfil as PF, roteiro as R, texto as T

VERSAO = '9.1'
COMANDO = re.compile(r'[\[\]{}<>#*]|\b(corta para|c[âa]mera|zoom|close|sfx|fade|trilha sobe|efeito sonoro|em off|narrador:)', re.I)
SEGUR = ('botar fogo', 'atear fogo', 'por fogo em', 'fosforo', 'isqueiro', 'gasolina', 'alcool', 'tomada', 'fio desencapado', 'veneno', 'remedio', 'comprimido', 'telhado', 'panela de pressao', 'botijao', 'micro-ondas', 'raio', 'afogar', 'soda caustica', 'agua sanitaria')
EXAGERO = ('nunca', 'ninguem', 'impossivel', 'sempre', 'todo mundo', 'o maior', 'o pior', 'chocante', 'inacreditavel', 'surreal', '100%', 'proibido', 'segredo')
SUGERE = {'gancho': 'reescreva a primeira frase ou mude a resposta', 'fato': 'leia uma fonte e copie o trecho, ponha ressalva na fala ou retire', 'física': 'refaça a conta ou a fala', 'dilema': 'dê um custo coerente ao lado forte ou um uso melhor ao fraco',
          'originalidade': 'mude o motor da ideia ou diga em "evolucao" o que é novo', 'zonas': 'mova ou corte', 'genérico': 'troque por um detalhe que só este vídeo tem', 'visual': 'reaproveite acervo', 'lint': 'veja a regra em AVALIACAO_ROTEIRO.md', 'causalidade': 'ligue ao que veio antes ou corte', 'duração': 'corte texto'}


def _codigo(x):
    c = x.split(':')[0].split(' ')[0].lower()
    return 'fato' if re.fullmatch(r'l\d+', c) else c


def _achado(sev, cod, msg, linhas=None, rot=None, sugere=None):
    k = None
    if linhas is None:
        m = re.search(r'\bL(\d+)', msg); k = int(m[1]) if m else None
    elif isinstance(linhas, int): k = linhas
    L = (rot or {}).get('linhas') or []; tre = L[k - 1]['fala'] if k and 1 <= k <= len(L) else None
    return dict(severidade=sev, codigo=cod, beat=f'L{k}' if k else None, trecho=tre, motivo=msg, sugestao=sugere or next((v for c, v in SUGERE.items() if msg.startswith(c)), None))


def promessa(rot):
    """O gancho entrega? A resposta tem de estar escrita na linha que diz responder, e gancho e resposta têm de falar da mesma coisa."""
    o = []; g = rot.get('gancho') or {}; L = rot['linhas']; k = g.get('respondida_em'); e = g.get('entrega') or ''
    if not isinstance(k, int) or not 1 <= k <= len(L): return [_achado('blocker', 'promessa', 'gancho: a pergunta aberta não aponta a linha que responde', None, rot)]
    if len(T.palavras(e)) < 2 or T.norm(e).strip(' .!?') not in T.norm(L[k - 1]['fala']): o.append(_achado('blocker', 'promessa', f'gancho: "entrega" deve copiar o trecho de L{k} que responde "{g.get("pergunta")}"; não achei', k, rot))
    meio = len(L) // 2   # quem responde pode estar em qualquer fala da segunda metade, não só na que leva o nome de payoff
    pag = T.expandir(' '.join(l['fala'] for i, l in enumerate(L) if i and (i >= meio or l.get('funcao') in ('payoff', 'virada', 'dado'))) + ' ' + L[k - 1]['fala'])
    if not (T.expandir(L[0]['fala']) | T.expandir(g.get('pergunta') or '')) & pag: o.append(_achado('blocker', 'promessa', 'gancho: nada do que ele levanta reaparece nas viradas, nos dados nem no desfecho; promete um vídeo e entrega outro', 1, rot))
    return o


def narracao(rot):
    o = []
    for i, l in enumerate(rot['linhas'], 1):
        m = COMANDO.search(l['fala'])
        if m: o.append(_achado('blocker', 'narracao_suja', f'a fala tem marcação ou comando de cena ("{m[0]}"); isso vai em "visual"', i, rot))
        a, b = T.radicais(l['fala']), T.radicais(l.get('visual', ''))
        if l.get('funcao') in ('piada', 'reacao') and len(a & b) >= 3 and len(a & b) / len(a) >= .5: o.append(_achado('warning', 'explica_gag', f'a voz descreve o que a imagem já mostra ({", ".join(sorted(a & b))})', i, rot, 'deixe a imagem fazer a piada ou diga só o que não se vê'))
    return o


def seguranca(rot, ideia=None):
    o = []; ris = (rot.get('riscos') or []) + ((ideia or {}).get('riscos') or [])
    for r in ris:
        if r.get('tipo') == 'seguranca' and len(r.get('tratamento') or '') < 20: o.append(_achado('blocker', 'seguranca', f'risco sem tratamento: {r.get("o_que")}', None, rot))
    if not any(r.get('tipo') == 'seguranca' for r in ris):
        for i, l in enumerate(rot['linhas'], 1):
            f = ' ' + T.norm(l['fala']) + ' '; a = [w for w in SEGUR if f' {w} ' in re.sub(r'[^\w -]', ' ', f)]
            if a: o.append(_achado('warning', 'seguranca', f'fala de {", ".join(a)}: alguém pode imitar? Registre em "riscos" com o tratamento', i, rot, 'mostre a consequência ridícula, tire do passo a passo ou deixe claro que é ficção'))
    return o


def producao(rot, pf, biblia):
    """Cada beat diz o que usa. Asset que não existe no acervo tem de estar em visual_novo; coisa cara pede plano B."""
    o = []; ac = pf['acervo']; novo = {T.norm(x) for x in rot.get('visual_novo', [])}; altos = 0
    for i, l in enumerate(rot['linhas'], 1):
        p = l.get('producao')
        if not p: o.append(_achado('warning', 'producao', 'sem ficha de produção (assets, complexidade, ação essencial)', i, rot)); continue
        for a in p.get('assets', []):
            if a in ac:
                if ac[a].get('estado') == 'bloqueado': o.append(_achado('blocker', 'asset', f'"{a}" está bloqueado: {ac[a].get("motivo")}', i, rot))
            elif T.norm(a) not in novo: o.append(_achado('blocker', 'asset', f'"{a}" não existe no acervo nem está em "visual_novo"', i, rot, 'use um item do acervo (perfil.json) ou liste como novo'))
        c = p.get('complexidade'); altos += c == 'alta'
        if c not in ('baixa', 'media', 'alta'): o.append(_achado('warning', 'producao', 'complexidade deve ser baixa, media ou alta', i, rot))
        if c == 'alta' and len(p.get('plano_b') or '') < 15: o.append(_achado('blocker', 'inviavel', 'cena cara sem alternativa: escreva "plano_b" que mantenha a ideia', i, rot))
        if len(p.get('essencial') or '') < 8: o.append(_achado('warning', 'producao', 'diga a ação que o público TEM de ver', i, rot))
    if altos > 2: o.append(_achado('blocker', 'inviavel', f'{altos} cenas de complexidade alta em um vídeo só; o canal publica todo dia', None, rot, 'troque de escala ou de foco'))
    return o


def dominancia(rot):
    """Escolhas: matriz por critério. Se um lado é igual ou melhor em tudo, não há dilema."""
    m = (rot.get('dilema') or {}).get('matriz')
    if rot.get('formato') == 'vantagem_com_restricao': return []
    if not m or len(m) < 4: return [_achado('blocker', 'dominancia', 'dilema: compare os dois lados em 4 critérios ou mais ("matriz")', None, rot)]
    d = [x['a'] - x['b'] for x in m.values()]
    if all(v >= 0 for v in d) or all(v <= 0 for v in d): return [_achado('blocker', 'dominancia', f'dilema: o lado {"A" if sum(d) > 0 else "B"} é igual ou melhor em tudo; ninguém hesita', None, rot)]
    return [_achado('warning', 'dominancia', f'dilema: soma {abs(sum(d))} pontos para um lado; confira se o outro ainda tenta alguém', None, rot)] if abs(sum(d)) > len(d) else []


def embalagem(rot):
    """Título, primeiro quadro, legenda e etiquetas prometem o que o vídeo entrega?"""
    o = []; e = rot.get('embalagem') or {}; ts = e.get('titulos') or []; corpo = ' '.join(l['fala'] for l in rot['linhas']); ex, tx = T.expandir(corpo), T.norm(corpo); nums = {v for v, _ in T.numeros(corpo)}
    if len(ts) < 3 or {t.get('enfoque') for t in ts} != {'pergunta', 'contraste', 'situacao'}: o.append(_achado('blocker', 'embalagem', 'três títulos: pergunta, contraste e situacao', None, rot))
    if e.get('escolhido') not in [t.get('texto') for t in ts]: o.append(_achado('blocker', 'embalagem', '"escolhido" deve ser um dos três títulos', None, rot))
    if len(e.get('por_que') or '') < 20: o.append(_achado('warning', 'embalagem', 'diga por que este título', None, rot))
    for t in ts:
        x = t.get('texto') or ''; f = T.norm(x); r = T.radicais(x)
        fora = [v for v, _ in T.numeros(x) if v >= 3 and v not in nums]
        if fora: o.append(_achado('blocker', 'titulo', f'o título "{x}" traz número que o vídeo não diz ({", ".join(f"{v:g}" for v in fora)})', None, rot))
        if r and len(T.expandir(x) & ex) == 0: o.append(_achado('blocker', 'titulo', f'o título "{x}" não fala de nada que está no vídeo', None, rot))
        h = [w for w in EXAGERO if re.search(rf'\b{re.escape(w)}\b', f) and w not in tx]
        if h: o.append(_achado('warning', 'titulo', f'o título "{x}" exagera ({", ".join(h)}) e o vídeo não sustenta', None, rot))
        if len(x) > 70: o.append(_achado('warning', 'titulo', f'"{x}" tem {len(x)} letras; passa de 70', None, rot))
    q = e.get('primeiro_quadro') or {}
    if any(len(q.get(k) or '') < 5 for k in ('quem', 'acao', 'foco')): o.append(_achado('blocker', 'embalagem', 'primeiro_quadro: diga quem, acao e foco', None, rot))
    lg = e.get('legenda') or ''
    if len(lg) < 30: o.append(_achado('warning', 'legenda', 'legenda de publicação vazia', None, rot))
    elif M.jaccard(M.trechos(lg), M.trechos(corpo)) > .25: o.append(_achado('warning', 'legenda', 'a legenda repete a narração; acrescente contexto', None, rot))
    if len(e.get('tags') or []) > 6: o.append(_achado('warning', 'tags', 'mais de 6 etiquetas', None, rot))
    return o


def notas(rot, pf):
    o = []; r = rot.get('rubrica') or {}; er = rot.get('rubrica_especial') or {}; chave = pf['eixos_chave']
    if not all(k in r for k in PF.EIXOS): return [_achado('blocker', 'rubrica', f'rubrica de 0 a 5 em {", ".join(PF.EIXOS)}', None, rot)], None
    for k in PF.EIXOS:
        n, p = r[k].get('nota'), r[k].get('por_que') or ''
        if not isinstance(n, int) or not 0 <= n <= 5: o.append(_achado('blocker', 'rubrica', f'{k}: nota inteira de 0 a 5', None, rot)); continue
        if n < 3 and k in chave: o.append(_achado('blocker', 'eixo_chave', f'{k} = {n}, abaixo de 3 em eixo que este canal não negocia: {p[:80]}', None, rot, 'reescreva ou descarte a ideia'))
        elif n < 3: o.append(_achado('warning', 'eixo', f'{k} = {n}: {p[:80]}', None, rot))
        if not re.search(r'\bL\d+', p): o.append(_achado('warning', 'rubrica', f'{k}: cite a linha', None, rot))
        if n == 5 and len(p) < 50: o.append(_achado('warning', 'rubrica', f'{k}: 5 pede demonstração', None, rot))
    for k in pf['rubrica_especial']:
        if not isinstance((er.get(k) or {}).get('nota'), int): o.append(_achado('warning', 'rubrica_especial', f'falta a nota de "{k}"', None, rot))
    return o, {k: r[k]['nota'] for k in PF.EIXOS}


def critica(rot):
    o = []; ps = rot.get('critica') or []; com = [p for p in ps if p.get('trecho')]
    if len(com) < 2: o.append(_achado('warning', 'critica', 'a crítica precisa citar pelo menos 2 trechos da versão anterior', None, rot))
    if (rot.get('ciclos') or 1) > 3: o.append(_achado('warning', 'ciclos', 'mais de 3 ciclos de reescrita', None, rot))
    return o


def revisar(rot, biblia, cfg, pf, hist, marca, ideia=None, base=None):
    """ReviewReport. `rot` é o roteiro_editorial.json; `ideia` a ficha do banco; `base` os vizinhos extras para comparar (banco)."""
    velho = R.conferir(dict(rot, rubrica=None), biblia, cfg, hist, marca, False, (pf['ritmo']['lento'] + pf['ritmo']['rapido']) / 2); A = []; proj = 'rubrica' in rot
    ps = sum(rot.get('pausas_s') or []) + biblia.get('tempo_sem_fala', 0); pal = velho['medidas'].get('palavras') or 0; dur = PF.duracao(pal, pf['ritmo'], ps) if pal else None; teto = cfg.get('duracao_max', 50)
    for x in velho['erros']:
        if x.startswith('duração') and dur and dur[0] <= teto * 1.04:   # a voz varia: só bloqueia se nem no ritmo mais rápido couber
            A.append(_achado('warning', 'duracao', f'duração: entre {dur[0]:.0f} e {dur[1]:.0f} s; pode passar de {teto} s no ritmo lento', None, rot, 'corte texto')); continue
        if x.startswith('nota: falta alguém') : continue
        A.append(_achado('blocker', _codigo(x), x, None, rot))
    for x in velho['avisos']: A.append(_achado('warning', _codigo(x), x, None, rot))
    for x in velho['infos']: A.append(_achado('info', _codigo(x), x, None, rot))
    if rot.get('linhas') and all(l.get('fala') for l in rot['linhas']):
        A += promessa(rot) + narracao(rot) + seguranca(rot, ideia) + producao(rot, pf, biblia) + embalagem(rot) + critica(rot)
        if 'dilema' in biblia.get('blocos', []): A += dominancia(rot)
        serie = (pf.get('series') or {}).get(rot.get('editorial_series') or '')
        if serie: A += [_achado(s, c, m, k, rot) for s, c, m, k in DS.ficcao(rot, serie)]
        elif rot.get('content_type') in ('folklore_or_urban_legend', 'original_horror_fiction'): A.append(_achado('blocker', 'serie', 'lenda ou conto só existe dentro de uma série do perfil', None, rot))
        ant = [h for h in hist if h['id'] not in (rot.get('id'), rot.get('reescreve'))] + list(base or [])
        sit, viz, msg = M.julgar(dict(id=rot['id'], texto=' '.join(l['fala'] for l in rot['linhas']), conceito=rot.get('conceito'), serie_de=rot.get('serie_de'), evolucao=rot.get('evolucao')), ant, M.assinatura(biblia))
        if sit == 'duplicata': A.append(_achado('blocker', 'duplicata', 'originalidade: ' + msg, None, rot))
        elif sit == 'revisar': A.append(_achado('blocker' if all(k in viz[0]['eixos'] for k in M.EIXOS) or viz[0]['texto'] >= M.LIMITE_TEXTO else 'warning', 'parecido', 'originalidade: ' + msg, None, rot))
        elif msg: A.append(_achado('info', 'parecido', msg, None, rot))
    else: viz = []
    n, eixos = notas(rot, pf); A += n; exc = rot.get('excecoes') or {}
    for a in A:
        if a['severidade'] == 'warning' and len(exc.get(a['codigo']) or '') >= 20: a.update(severidade='info', excecao=exc[a['codigo']])
    d = DS.montar(rot); bl = [a for a in A if a['severidade'] == 'blocker']
    return dict(candidate_id=rot.get('id'), schema_version=1, rubric_version=VERSAO, scores=eixos, scores_especiais={k: (v or {}).get('nota') for k, v in (rot.get('rubrica_especial') or {}).items()}, hard_failures=[a for a in bl], reviewer_findings=[a for a in A if a['severidade'] != 'blocker'],
                evidence=dict(palavras=pal, duracao_estimada_s=dur, pausas_s=ps, vizinhos=viz, causalidade=velho['medidas'].get('causal'), densidade=(velho['medidas'].get('compressao') or {}).get('densidade')), repair_actions=[a['sugestao'] for a in bl if a.get('sugestao')], pass_count=rot.get('ciclos') or 1,
                decision='auto_check_passed' if not bl else 'needs_revision', comparability_notes='notas dadas pelo mesmo modelo que escreveu; não é avaliação independente', source_access=dict(fontes=len(d['sources']), lidas=sum(1 for f in d['sources'] if f['situacao'] == 'lida'), abertas=[c['claim_id'] for c in DS.abertas(d)]), human_feedback=rot.get('voto_do_dono'))
