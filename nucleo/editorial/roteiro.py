"""Conferência do roteiro editorial (roteiro_editorial.json). Contrato completo em nucleo/EDITORIAL.md.

O que sai daqui: FAIL bloqueia, WARN pede decisão, INFO informa. Passar não quer dizer que o roteiro é bom nem que vai
reter: quer dizer que ele não tem os defeitos que dá para medir. A aprovação é sempre humana.
"""
import hashlib, os, re, sys
from . import compressao, conceito as K, dilema, diversidade, fatos, fisica, texto as T

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools'))
import lint_roteiro as LINT  # noqa: E402

FUNCOES = {'gancho', 'contexto', 'regra', 'complicacao', 'escalada', 'virada', 'dado', 'piada', 'reacao', 'payoff', 'cta'}
LIGAS = {'inicio', 'mas', 'entao', 'enquanto', 'e'}
CRITERIOS = ('originalidade', 'clareza', 'hook', 'progressao', 'identidade', 'naturalidade', 'visual', 'payoff', 'compartilhamento', 'conversao')
PASSADAS = ('estrutura', 'clareza', 'causalidade', 'humor', 'naturalidade', 'fecho')
OBJETIVOS = ('retencao', 'compartilhamento', 'comentario', 'conversao')


def marca(biblia_txt):
    """Impressão digital da bíblia: o roteiro guarda a que consultou. Bíblia mudou, roteiro precisa reler."""
    return hashlib.sha256(biblia_txt.encode('utf-8')).hexdigest()[:10]


def tempos(rot, wps):
    t, out = 0.0, []
    for l in rot['linhas']:
        d = len(LINT.words(l['fala'])) / wps; out.append((round(t, 1), round(t + d, 1))); t += d
    return out


def esquema(rot, biblia, cfg, marca_atual):
    er, av = [], []; L = rot.get('linhas') or []
    for k in ('titulo', 'formato', 'tema', 'promessa', 'objetivo', 'conceito', 'gancho', 'payoff', 'cta', 'critica'):
        if not rot.get(k): er.append(f'esquema: falta "{k}"')
    if rot.get('canal') != cfg['canal']: er.append(f'esquema: roteiro do canal "{rot.get("canal")}" na fábrica "{cfg["canal"]}"')
    if rot.get('biblia') != marca_atual: er.append(f'esquema: escrito com a bíblia "{rot.get("biblia")}", a atual é "{marca_atual}"; rode "editorial.py briefing" e revise')
    if rot.get('objetivo') not in OBJETIVOS: er.append(f'esquema: objetivo deve ser um de {OBJETIVOS}')
    if rot.get('formato') in cfg.get('formatos_proibidos', {}): er.append(f'esquema: formato proibido "{rot["formato"]}"')
    elif rot.get('formato') not in cfg['formatos'] or rot.get('formato') == 'legado': er.append(f'esquema: formato "{rot.get("formato")}" não existe no canal.json')
    for c in K.CAMPOS:
        if not (rot.get('conceito') or {}).get(c): er.append(f'esquema: conceito.{c} vazio')
    for i, l in enumerate(L, 1):
        for k in ('fala', 'funcao', 'liga', 'emocao', 'visual', 'recompensa'):
            if k == 'recompensa' and l.get('funcao') in ('cta', 'contexto', 'gancho'): continue
            if not l.get(k): er.append(f'L{i}: falta "{k}"')
        if l.get('funcao') and l['funcao'] not in FUNCOES: er.append(f'L{i}: funcao "{l["funcao"]}" inválida')
        if l.get('liga') and l['liga'] not in LIGAS: er.append(f'L{i}: liga "{l["liga"]}" inválida')
        if any(not isinstance(d, int) or not 1 <= d < i for d in l.get('depende_de', [])): er.append(f'L{i}: depende_de só aponta para linhas anteriores')
    if len(L) < 5: er.append('esquema: menos de 5 linhas')
    return er, av


def causalidade(rot):
    """Teste do 'e daí': cada beat nasce de outro (mas/então) e serve a algum outro. O que ninguém usa pode ser cortado."""
    er, av = [], []; L = rot['linhas']; n = len(L)
    usados = {d for l in L for d in l.get('depende_de', [])}
    soltos = [i for i, l in enumerate(L, 1) if i > 1 and l.get('funcao') != 'cta' and not l.get('depende_de')]
    orfaos = [i for i, l in enumerate(L, 1) if i > 1 and l.get('funcao') not in ('payoff', 'cta') and i not in usados]
    es = [i for i, l in enumerate(L, 1) if l.get('liga') == 'e']
    meio = [l for l in L[1:] if l.get('funcao') != 'cta']
    causal = sum(1 for l in meio if l.get('liga') in ('mas', 'entao') and l.get('depende_de')) / (len(meio) or 1)
    if len(soltos) > 1: er.append(f'causalidade: linhas {soltos} não nascem de nada anterior ("e depois...")')
    elif soltos: av.append(f'causalidade: L{soltos[0]} não nasce de nada anterior')
    if len(orfaos) > max(1, round(n * .25)): er.append(f'causalidade: linhas {orfaos} podem ser cortadas sem a história mudar')
    elif orfaos: av.append(f'causalidade: L{orfaos} podem ser cortadas sem a história mudar; a piada compensa?')
    if causal < .6: er.append(f'causalidade: só {causal:.0%} dos beats são "mas" ou "então" (mínimo 60%)')
    pay = [i for i, l in enumerate(L, 1) if l.get('funcao') == 'payoff']
    if not pay: er.append('causalidade: nenhum beat de payoff')
    else:
        # profundidade: quantos passos ligados existem até o payoff
        def prof(i): return 1 + max([prof(d) for d in L[i - 1].get('depende_de', [])] or [0])
        p = max(prof(i) for i in pay)
        if p < 4: av.append(f'causalidade: o payoff depende de uma cadeia de só {p} passos; pode parecer gratuito')
        origem = set()
        def sobe(i):
            for d in L[i - 1].get('depende_de', []):
                if d not in origem: origem.add(d); sobe(d)
        for i in pay: sobe(i)
        if not any(d <= max(3, n // 3) for d in origem): av.append('causalidade: o payoff não usa nada do primeiro terço')
    return er, av, dict(causal=round(causal, 2), soltos=soltos, orfaos=orfaos)


def zonas(rot, wps):
    """Zonas de atenção: hipótese de trabalho (curvas de poucos vídeos), por isso quase tudo é aviso."""
    er, av = [], []; L = rot['linhas']; tp = tempos(rot, wps); total = tp[-1][1]
    ctx = sum(b - a for l, (a, b) in zip(L, tp) if l.get('funcao') == 'contexto')
    if ctx > 9: av.append(f'zonas: {ctx:.0f} s de contexto; dilua nas ações')
    ultimo = 0.0
    for i, (l, (a, b)) in enumerate(zip(L, tp), 1):
        if l.get('recompensa') or l.get('funcao') == 'gancho':
            if b - ultimo > 9 and i > 1: av.append(f'zonas: {b - ultimo:.0f} s até a recompensa de L{i}')
            ultimo = b
    pay = [i for i, l in enumerate(L) if l.get('funcao') == 'payoff']
    if pay:
        fim = total - tp[pay[-1]][1]; pos = tp[pay[-1]][0] / total
        if fim > 7: av.append(f'zonas: {fim:.0f} s depois do payoff; o vídeo já acabou para quem assiste')
        if pos < .55: er.append(f'zonas: payoff em {pos:.0%} do vídeo; entregue cedo demais')
        dist = T.radicais(L[pay[-1]]['fala']) ; cedo = T.radicais(' '.join(l['fala'] for l in L[:max(2, len(L) // 4)]))
        if dist and len(dist & cedo) / len(dist) > .6: av.append('zonas: o começo já conta quase todo o payoff')
    for i in range(1, len(L)):
        a, b = T.radicais(L[i - 1]['fala']), T.radicais(L[i]['fala'])
        if a and b and len(a & b) / min(len(a), len(b)) >= .6 and len(b) > 2 and L[i].get('recompensa') not in ('virada', 'callback'):
            av.append(f'zonas: L{i + 1} repete L{i} com outras palavras')
    rec = [l.get('recompensa') for l in L]
    for i in range(2, len(rec)):
        if rec[i] and rec[i] == rec[i - 1] == rec[i - 2]: av.append(f'zonas: três recompensas iguais seguidas ({rec[i]}) até L{i + 1}'); break
    return er, av, dict(total=total, payoff_em=round(tp[pay[-1]][0], 1) if pay else None)


def gancho(rot, wps):
    er, av = [], []; g = rot.get('gancho') or {}; lib = T.ler('ganchos.json'); L = rot['linhas']
    alt = g.get('alternativas', []); mec = {a.get('mecanismo') for a in alt} | {g.get('mecanismo')}
    if g.get('mecanismo') not in lib['mecanismos']: er.append(f'gancho: mecanismo deve ser um de {sorted(lib["mecanismos"])}')
    if len(alt) < 2: er.append('gancho: registre ao menos 2 alternativas descartadas, com o motivo')
    elif len(mec) < 3: av.append('gancho: as alternativas usam quase o mesmo mecanismo')
    for a in alt:
        if len((a.get('por_que_nao') or '')) < 15: er.append(f'gancho: diga por que descartou "{(a.get("texto") or "")[:40]}"')
    if len(g.get('imagem') or '') < 20: er.append('gancho: descreva a primeira imagem junto da primeira frase')
    if len(g.get('pergunta') or '') < 8: er.append('gancho: escreva a pergunta que fica na cabeça de quem assiste')
    r = g.get('respondida_em')
    if not isinstance(r, int) or not 1 <= r <= len(L): er.append('gancho: "respondida_em" = número da linha que responde a pergunta')
    elif tempos(rot, wps)[r - 1][0] < .5 * tempos(rot, wps)[-1][1]: av.append(f'gancho: a pergunta é respondida já em L{r}; falta uma pergunta nova para segurar o resto')
    p = T.norm(L[0]['fala'])
    for x in lib['gastas']:
        if T.norm(x) in p: av.append(f'gancho: abre com expressão gasta ("{x}")')
    return er, av


def humor(rot, cfg):
    er, av = [], []; lib = T.ler('humor.json')['mecanismos']; H = rot.get('humor', []); seq = []
    if not H: av.append('humor: nenhum momento de humor registrado')
    for h in H:
        m = h.get('mecanismo')
        if m not in lib: er.append(f'humor: mecanismo "{m}" não está na biblioteca'); continue
        ad = lib[m]['adequacao'].get(cfg['canal'], 2); seq.append(m)
        if ad == 0: er.append(f'humor: "{m}" não cabe neste canal')
        elif ad == 1: av.append(f'humor: "{m}" é raro neste canal (L{h.get("linha")})')
        if not (h.get('esperava') and h.get('recebeu')): er.append(f'humor L{h.get("linha")}: diga o que o espectador esperava e o que recebeu')
    if len(seq) >= 3 and len(set(seq)) == 1: er.append('humor: a mesma mecânica em todas as piadas')
    if seq.count('regra_de_tres') > 1: av.append('humor: mais de uma regra de três; é cacoete de texto automático')
    if rot.get('tem_vitima') and any(h.get('mecanismo') in ('exagero', 'duplo_sentido', 'incongruencia') for h in H): er.append('humor: história com vítima só aceita ironia dos fatos')
    return er, av


def generico(rot, hist, biblia):
    """Texto que serviria para qualquer vídeo. Contextual: conta acúmulo, não proíbe palavra."""
    av = []; lib = T.ler('generico.json'); L = rot['linhas']; pontos = []
    for i, l in enumerate(L, 1):
        f = T.norm(l['fala']).strip()
        for fr in [T.norm(x) for x in T.frases(l['fala'])]:
            for m in lib['moldes']:
                if re.search(m['re'], fr): pontos.append((i, m['nome']))
        for a in lib['abstratas']:
            if T.norm(a) in f: pontos.append((i, a))
    if len(pontos) >= 2: av.append('genérico: ' + '; '.join(f'L{i} {n}' for i, n in pontos))
    ini = [T.palavras(l['fala'])[:1] for l in L]
    for x in {tuple(i) for i in ini if i}:
        if sum(1 for i in ini if tuple(i) == x) >= max(4, len(L) // 2): av.append(f'genérico: linhas demais começam com "{x[0]}"')
    b = K.bordoes_usados(' '.join(l['fala'] for l in L), K.bordoes(hist, ignorar=biblia.get('visual', {}).get('elenco', {})))
    if b: av.append('bordão do canal reaproveitado: ' + '; '.join(f'"{g}" (em {c} vídeos)' for g, c in b[:4]))
    return [], av


def cta(rot, hist):
    er, av = [], []; lib = T.ler('cta.json'); c = rot.get('cta') or {}; L = rot['linhas']; ls = [l['fala'] for l in L if l.get('funcao') == 'cta']
    fm = c.get('forma')
    if fm not in lib['formas']: return [f'cta: "forma" deve ser uma de {sorted(lib["formas"])}'], av
    if len(c.get('por_que') or '') < 25: er.append('cta: explique em "por_que" a escolha da forma, pelo objetivo do vídeo e pela força do payoff')
    if fm == 'sem_cta':
        if ls: er.append('cta: "sem_cta", mas há linha com funcao "cta"')
        if rot.get('objetivo') == 'comentario': av.append('cta: objetivo "comentario" sem pergunta nenhuma; confirme o objetivo')
        return er, av
    if c.get('tipo') not in lib['tipos']: return [f'cta: tipo deve ser um de {sorted(lib["tipos"])}'], av
    if rot.get('objetivo') not in lib['tipos'][c['tipo']]['serve_para']: av.append(f'cta: "{c["tipo"]}" não serve ao objetivo "{rot.get("objetivo")}" ({", ".join(k for k, v in lib["tipos"].items() if rot.get("objetivo") in v["serve_para"])})')
    if len(ls) != 1: er.append(f'cta: {len(ls)} linhas com funcao "cta" (precisa de 1)'); return er, av
    f = T.norm(ls[0]); corpo = T.expandir(' '.join(l['fala'] for l in L if l.get('funcao') != 'cta'))
    for g in lib['genericas']:
        if T.norm(g) in f: av.append(f'cta: expressão genérica "{g}"')
    if not (T.expandir(ls[0]) & corpo):   # pergunta curta pode retomar a história sem repetir palavra ("Em qual você abre?"): vale se a linha disser de onde nasce
        dep = next(l for l in L if l.get('funcao') == 'cta').get('depende_de')
        (av if dep and fm == 'pergunta' else er).append('cta: não repete nada da história; confira se não serviria para qualquer vídeo')
    pede = bool(LINT.CTA.search(ls[0])); perg = '?' in ls[0]
    if fm == 'pergunta' and not perg: er.append('cta: forma "pergunta" sem pergunta')
    if fm == 'explicito' and not pede: er.append('cta: forma "explicito" sem pedido (manda, marca, comenta, segue...)')
    if fm == 'implicito' and (pede or perg): er.append('cta: forma "implicito" não pede nem pergunta; a frase só dá vontade')
    for h in hist[-5:]:
        if h['falas'] and T.norm(h['falas'][-1]) == f: er.append(f'cta: idêntica à de {h["id"]}')
    return er, av


def visual(rot, biblia):
    er, av = [], []; v = biblia.get('visual', {}); novos = rot.get('visual_novo', []); lim = v.get('max_novos', 3)
    if 'visual_novo' not in rot: er.append('visual: liste em "visual_novo" o que precisa ser construído (ou [])')
    if len(novos) > lim: av.append(f'visual: {len(novos)} itens a construir (referência {lim}): {", ".join(novos)}')
    falado = T.norm(' '.join(l.get('visual', '') + ' ' + (l.get('reacao') or '') for l in rot['linhas']))
    for nome, exig in v.get('elenco', {}).items():
        if exig == 'sempre' and T.norm(nome) not in falado: er.append(f'visual: {nome} não aparece em nenhuma cena')
    vis = [T.radicais(l.get('visual', '')) for l in rot['linhas']]
    par = [i + 1 for i in range(1, len(vis)) if vis[i] and vis[i] == vis[i - 1]]
    if par: av.append(f'visual: linhas {par} repetem a imagem anterior')
    if any(not (l.get('continuidade') or i == 0) for i, l in enumerate(rot['linhas'])) and v.get('exige_continuidade'): av.append('visual: há linhas sem "continuidade"')
    return er, av


def rubrica(rot, biblia):
    er, av = [], []; R = rot.get('rubrica') or {}; pesos = biblia['pesos_rubrica']; s = p = 0
    for c in CRITERIOS:
        x = R.get(c) or {}; n = x.get('nota'); j = x.get('por_que') or ''
        if not isinstance(n, int) or not 0 <= n <= 5: er.append(f'rubrica: {c} de 0 a 5'); continue
        if len(j) < 25 or not re.search(r'\bL\d+', j): er.append(f'rubrica {c}: justifique citando a linha (ex.: "L4 ...")')
        s += n * pesos[c]; p += pesos[c]
        if n <= 2: av.append(f'rubrica: {c} = {n} ({j[:70]})')
    ns = [(R.get(c) or {}).get('nota') for c in CRITERIOS]
    if all(isinstance(n, int) and n >= 4 for n in ns): av.append('rubrica: nenhuma nota abaixo de 4; releia procurando o ponto mais fraco')
    media = round(s / p, 2) if p else 0
    if p and media < 3.2: er.append(f'rubrica: média ponderada {media} (mínimo 3,2); reescreva ou descarte a ideia')
    return er, av, media


def critica(rot):
    er, av = [], []; C = rot.get('critica') or []; feitas = {c.get('passada') for c in C}
    falta = [p for p in PASSADAS if p not in feitas]
    if falta: er.append(f'crítica: faltam as passadas {falta}')
    if C and not any(c.get('mudou') for c in C): er.append('crítica: nenhuma passada mudou nada; isso não é revisão')
    if any(c.get('nota_ajustada') for c in C): av.append('crítica: nota ajustada depois do parecer independente; explique')
    if not rot.get('ponto_mais_fraco'): er.append('crítica: diga o ponto mais fraco do roteiro final')
    return er, av


def independente(par):
    """Parecer do crítico separado (critica_independente.json). Só avisa: a decisão é humana, e o crítico pode preferir a versão antiga."""
    if not par: return ['crítica independente: ainda não há parecer de outro leitor (editorial.py pacote)'], []
    vs = [v['versao'] for v in par.get('votos', [])]; eu = par.get('versao'); av = []
    if vs and vs.count(eu) * 2 < len(vs): av.append(f'crítica independente: preferiu outra versão ({", ".join(vs)}); leia os motivos antes de seguir')
    return av, [f'crítica independente: votos {", ".join(vs)}']


def conferir(rot, biblia, cfg, hist, marca_atual, parecer=None, ritmo=None):
    """Roda tudo. Devolve dict com erros, avisos, informações e medidas."""
    wps = ritmo or LINT.PRESET.get(cfg['canal'], 2.7); er, av = esquema(rot, biblia, cfg, marca_atual); med, inf = {}, []
    if any('fala' in e or 'menos de 5' in e for e in er) or not rot.get('linhas'): return dict(erros=er, avisos=av, infos=inf, medidas=med)
    e, a, m = causalidade(rot); er += e; av += a; med.update(m)
    e, a, m = zonas(rot, wps); er += e; av += a; med.update(m)
    for f in (lambda: gancho(rot, wps), lambda: humor(rot, cfg), lambda: generico(rot, hist, biblia), lambda: cta(rot, hist), lambda: visual(rot, biblia), lambda: critica(rot)):
        e, a = f(); er += e; av += a
    if rot.get('rubrica'): e, a, med['rubrica'] = rubrica(rot, biblia); er += e; av += a
    elif not parecer: er.append('nota: falta alguém avaliar; leve ao crítico separado (editorial.py pacote) ou, na falta dele, faça a autoavaliação em "rubrica"')
    texto = ' '.join(l['fala'] for l in rot['linhas']); ant = [h for h in hist if h['id'] != rot.get('reescreve') and h['id'] != rot.get('id')]
    sim = K.comparar(dict(texto=texto, conceito=rot.get('conceito')), ant, rot.get('serie_de'), biblia.get('acontecimentos_reais', False))
    med['mais_parecido'] = sim[0] if sim else None
    for s in sim[:3]:
        if s['nivel'] == 'ok': continue
        m = f'originalidade: {", ".join(s["tipos"])} em relação a {s["id"]}: {s["motivo"] or "texto próximo"}'; ex = (rot.get('originalidade') or {}).get(s['id'])
        if s['nivel'] == 'copia': er.append(m + '; o texto é praticamente o mesmo')
        elif s['nivel'] == 'continuidade' or ex: inf.append(m + (f' | exceção: {ex}' if ex else ' | série declarada'))
        elif s['nivel'] == 'alerta': av.append(m + '; mude a ideia ou registre em "originalidade" por que vale repetir')
        else: inf.append(m)
    sat = K.saturados(ant)
    for k in ('mecanismo', 'payoff', 'elemento'):
        for v, n in sat.get(k, []):
            if K.sim_campo((rot.get('conceito') or {}).get(k, ''), v) > .7: av.append(f'originalidade: {k} "{v}" já apareceu em {n} dos últimos 10 vídeos')
    if 'calculos' in biblia.get('blocos', []):
        if not rot.get('calculos'): er.append('física: falta o bloco "calculos"')
        cob = {(c.get('fala') or {}).get('linha') for c in rot.get('calculos', [])} | {k for d in rot.get('dados', []) for k in d.get('linhas', [])} | set(rot.get('numeros_livres', []))
        med['calculos'] = []
        for c in rot.get('calculos', []):
            r, e, a = fisica.conferir(c); a = a + fisica.fala_bate(c, rot['linhas']); er += ['física ' + x for x in e]; av += ['física ' + x for x in a]; med['calculos'].append(r)
        for i, l in enumerate(rot['linhas'], 1):
            if i not in cob and l.get('funcao') != 'cta' and any(v >= 3 for v, _ in T.numeros(l['fala'])): er.append(f'física: L{i} fala um número sem cálculo, dado com fonte ou "numeros_livres"')
    if 'fatos' in biblia.get('blocos', []) and rot.get('formato') != 'caso_seguidor_ficcao' and rot.get('content_type') not in ('original_horror_fiction', 'folklore_or_urban_legend'):   # conto e lenda: quem confere é dossie.ficcao
        e, a = fatos.conferir(rot); er += e; av += a
    if 'dilema' in biblia.get('blocos', []):
        e, a = dilema.conferir(rot); er += e; av += a
    # lint do sistema anterior continua valendo por cima
    pares = [(l['fala'], LINT.parse_tags(l.get('recompensa', '')) | ({'rehook'} if l.get('rehook') else set())) for l in rot['linhas']]
    rows, total = LINT.analyse(pares, wps)
    class A: dur_alvo = float(rot.get('dur_alvo', cfg['lint'].get('dur_alvo', 42))); min = 38; max = 50
    for regra, nivel, msg in LINT.lint(rows, total, A):
        if regra.startswith('R6') and nivel == 'WARN': continue   # a CTA já foi avaliada por forma e tipo em cta()
        if nivel == 'FAIL': er.append(f'lint {regra}: {msg}')
        elif nivel == 'WARN': av.append(f'lint {regra}: {msg}')
    total += biblia.get('tempo_sem_fala', 0)   # ex.: contagem de 3 s da Fábrica de Escolhas
    med.update(duracao_estimada=total, palavras=sum(r['words'] for r in rows), palavras_por_segundo=wps)
    teto = cfg.get('duracao_max', 50)
    if total > teto * 1.04: er.append(f'duração: ~{total:.0f} s estimados, acima do teto de {teto} s; corte texto')
    elif total > teto: av.append(f'duração: ~{total:.0f} s estimados, no limite do teto de {teto} s')
    ref = None
    v = next((h for h in hist if h['id'] == rot.get('reescreve')), None)
    if v: ref = len(LINT.words(v['texto'])) / wps + biblia.get('tempo_sem_fala', 0)
    a, med['compressao'] = compressao.conferir(rot, tempos(rot, wps), ref, biblia.get('tempo_sem_fala', 0)); av += a
    jan = ant[-9:] + [diversidade.de_roteiro(rot)]; el = biblia.get('visual', {}).get('elenco', {}); meu = diversidade.marcas(jan[-1], el)
    for eixo, mc, n, t in diversidade.excessos(jan, el, (biblia.get('diversidade') or {}).get('esperado')):
        if mc in meu[eixo]: av.append(f'diversidade: {diversidade.NOMES[eixo]} "{mc}" em {n} dos últimos {t} vídeos, contando este')
    if parecer is not False: a, x = independente(parecer); av += a; inf += x
    if total < 38 and not (ref and ref < 40): av.append(f'duração: ~{total:.0f} s estimados, abaixo da faixa de 40 a 50 s')
    return dict(erros=er, avisos=av, infos=inf, medidas=med)


PROVA = re.compile(r'\b(ficou provado|foi provado|comprovad\w+|testamos|medimos|a experiencia mostrou|o teste mostrou|na pratica deu)\b')


def liberar(rot):
    """Portão antes da narração: cada fato ou conta validado um por um, e o texto aprovado por uma pessoa. Devolve a lista do que falta.
    Bloco com "validacao": {"por": "...", "em": "AAAA-MM-DD", "resultado": "confere" | "reformular"} em cada item de fatos, dados e calculos."""
    falta = []
    if rot.get('revisao_humana') != 'aprovada': falta.append('o dono ainda não aprovou este texto ("revisao_humana": "aprovada")')
    for bloco in ('fatos', 'dados', 'calculos'):
        for i, x in enumerate(rot.get(bloco) or [], 1):
            nome = f'{bloco}[{x.get("id") or i}]'; v = x.get('validacao') or {}
            if not (v.get('por') and v.get('em')): falta.append(f'{nome}: sem validação individual ({(x.get("afirmacao") or x.get("expr") or "")[:60]})')
            elif v.get('resultado') != 'confere': falta.append(f'{nome}: validação terminou em "{v.get("resultado")}"')
            if bloco == 'calculos' and any(e.get('hipotese') for e in (x.get('entradas') or {}).values()):
                k = (x.get('fala') or {}).get('linha'); f = rot['linhas'][k - 1]['fala'] if k and k <= len(rot['linhas']) else ''
                if PROVA.search(T.norm(f)): falta.append(f'{nome}: é estimativa teórica (tem hipótese), mas a L{k} fala como resultado comprovado')
    return falta
