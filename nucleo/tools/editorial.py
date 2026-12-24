#!/usr/bin/env python3
"""Inteligência editorial da fábrica. Rode na raiz da fábrica. Guia: nucleo/EDITORIAL.md

  python3 nucleo/tools/editorial.py modo                       # sistema ativo (experimental, ativo ou anterior)
  python3 nucleo/tools/editorial.py briefing                   # bíblia + o que está gasto + aprendizados: ler ANTES de escrever
  python3 nucleo/tools/editorial.py ideias [-n 12] [--semente 7]   # sementes combinatórias longe do que já foi feito
  python3 nucleo/tools/editorial.py filtrar <premissas.json>   # premissas contra o histórico e entre si
  python3 nucleo/tools/editorial.py modelo                     # roteiro_editorial.json em branco para este canal
  python3 nucleo/tools/editorial.py conferir <roteiro_editorial.json> [--json]   # sai com 1 se houver FAIL
  python3 nucleo/tools/editorial.py comprimir <roteiro_editorial.json>   # o que cada fala entrega, o que cortar e a densidade narrativa
  python3 nucleo/tools/editorial.py diversidade [pasta] [-n 10]  # vícios dos últimos vídeos; com pasta, também do lote novo
  python3 nucleo/tools/editorial.py fontes <roteiro_editorial.json>      # reabre as páginas e procura os trechos citados (usa rede)
  python3 nucleo/tools/editorial.py pacote <saida> <a.json> [b.json ...] # pacote cego para o crítico + chave separada
  python3 nucleo/tools/editorial.py liberar <roteiro_editorial.json>     # portão antes da voz: fatos e contas validados um a um e texto aprovado
  python3 nucleo/tools/editorial.py exportar <roteiro_editorial.json> <saida>    # formato de produção da fábrica
  python3 nucleo/tools/editorial.py decisoes                   # o que o dono já decidiu, com a versão exata
  python3 nucleo/tools/editorial.py decidir <ideia|roteiro|amostra|perfil|serie|camera> <alvo> <decisão> --prova "..." [--versao N]   # registra; roteiro prende no hash do arquivo
  python3 nucleo/tools/editorial.py historico                  # vídeos lidos, sem conceito anotado e saturações

Fase 9 (a ideia antes do roteiro; tudo offline). O texto é escrito pelo Claude ou por você: estes comandos organizam, conferem e bloqueiam, não criam.
  python3 nucleo/tools/editorial.py auditar                    # perfil, acervo, banco e repetição: o estado da redação
  python3 nucleo/tools/editorial.py banco [--estado E] [--fila F] [-n N]   # ideias por nota, com risco e vizinhos
  python3 nucleo/tools/editorial.py parecidas <id>             # os 5 mais próximos e em que eixo colidem
  python3 nucleo/tools/editorial.py brief <id> [--criar]       # lê e confere o brief; --criar abre um em branco
  python3 nucleo/tools/editorial.py validar <id|arquivo> [--json] [--gravar]   # blocker / warning / info; --gravar guarda o relatório e o estado
  python3 nucleo/tools/editorial.py comparar <id> <id>         # dois roteiros do mesmo tema: medidas lado a lado, sem dizer quem ganhou
  python3 nucleo/tools/editorial.py mover <id> <estado> --por QUEM --motivo "..." [--prova "..."]   # approved só com voto do dono
  python3 nucleo/tools/editorial.py sequencia <plano.json>     # variedade de uma sequência planejada
  python3 nucleo/tools/editorial.py entregar <id> <pasta>      # voz.json, beats, dossiê e formato da fábrica, com ensaio; não gera voz nem vídeo [--previa: série desligada, sem arquivo de produção]
Também aceita: audit, ideas, validate, compare, export (com --channel, --count, --offline, --idea, --episode, --baseline, --candidate, --review).
"""
import glob, json, os, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI); sys.path.insert(0, os.path.dirname(AQUI))
import canal as C  # noqa: E402
from editorial import banco as B, brief as BR, decisoes as DC, dossie as DS, memoria as M, perfil as PF, ponte as PT, revisao as RV  # noqa: E402
from editorial import compressao, conceito as K, critico, diversidade as D, fatos, ideias as I, roteiro as R, texto as T  # noqa: E402


def ler(p):
    with open(p, encoding='utf-8') as f: return json.load(f)


def contexto():
    raiz = C.raiz_repo(os.getcwd()); cfg = C.carregar(os.path.join(raiz, 'canal.json')); p = os.path.join(raiz, 'editorial', 'biblia.json')
    if not os.path.exists(p): sys.exit('esta fábrica ainda não tem editorial/biblia.json')
    with open(p, encoding='utf-8') as f: txt = f.read()
    b = json.loads(txt); return raiz, cfg, b, R.marca(txt), K.historico(raiz, b)


def modo(raiz):
    p = os.path.join(raiz, 'editorial', 'ativacao.json')
    return ler(p) if os.path.exists(p) else {'modo': 'anterior'}


def desempenho(raiz, cfg):
    """Extremos do canal, só em repositório privado. Anedota, não regra."""
    p = os.path.join(raiz, 'metricas', 'youtube', 'videos.json')
    if cfg.get('publico') or not os.path.exists(p): return []
    vs = [v for v in ler(p).get('videos', {}).values() if v.get('video') and v.get('views', 0) > 200]
    if len(vs) < 8: return []
    vs.sort(key=lambda v: -v['views'])
    lin = lambda v: f'- {v["video"]}: {v["views"]} views, {1000 * v.get("curtidas", 0) / v["views"]:.0f} curtidas/mil, {1000 * v.get("comentarios", 0) / v["views"]:.1f} coment./mil · {v["titulo"][:60]}'
    return ['', '## Extremos do canal (YouTube; um vídeo é anedota, não regra)', 'Mais vistos:'] + [lin(v) for v in vs[:4]] + ['Menos vistos:'] + [lin(v) for v in vs[-4:]]


def briefing():
    raiz, cfg, b, m, h = contexto(); L = [f'# Briefing editorial: {cfg["nome"]}', '', f'Impressão da bíblia: `{m}` → copie para "biblia" no roteiro. Vídeos no histórico: {len(h)}.', '']
    for k, v in b.items():
        if k in ('ingredientes', 'fontes_historico', 'pesos_rubrica', 'ignorar_no_historico', '_LEIA', 'visual', 'blocos', 'diversidade') or not isinstance(v, (str, list, dict)): continue
        L += [f'## {k.replace("_", " ").capitalize()}']
        if isinstance(v, str): L.append(v)
        elif isinstance(v, list): L += [f'- {x}' if isinstance(x, str) else '- ' + ' · '.join(f'{a}: {c}' for a, c in x.items()) for x in v]
        else:
            for a, c in v.items(): L.append(f'- **{a}**: ' + (c if isinstance(c, str) else '; '.join(map(str, c)) if isinstance(c, list) else ' · '.join(f'{x}: {y}' for x, y in c.items())))
        L.append('')
    sat = K.saturados(h); L += ['## Gasto nos últimos 10 vídeos (evite ou inverta)']
    L += [f'- {k}: ' + ', '.join(f'{v} ({n}x)' for v, n in s) for k, s in sat.items() if s] or ['- nada saturado']
    L += ['', '## Frases feitas do canal (não reutilizar sem motivo)'] + [f'- "{g}" ({n} vídeos)' for g, n in K.bordoes(h, ignorar=b['visual']['elenco'])[:14]]
    ex = D.excessos(h[-10:], b['visual']['elenco'], (b.get('diversidade') or {}).get('esperado'))
    L += ['', '## Fórmulas em excesso nos últimos 10 (trocar por outra fórmula fixa não resolve)'] + ([f'- {D.NOMES[k]}: "{m}" em {n} de {t}' for k, m, n, t in ex] or ['- nenhuma'])
    L += ['', '## Últimas CTAs'] + [f'- {x["id"]}: {x["falas"][-1]}' for x in h[-5:]]
    L += ['', '## Pesos da rubrica', ', '.join(f'{k} {v}' for k, v in b['pesos_rubrica'].items())] + desempenho(raiz, cfg)
    p = os.path.join(raiz, 'APRENDIZADOS.md')
    if os.path.exists(p): L += ['', '## Aprendizados do canal'] + [l.rstrip() for l in open(p, encoding='utf-8') if l.startswith('| 20')]
    print('\n'.join(L)); return 0


def modelo():
    _, cfg, b, m, _h = contexto()
    ln = dict(fala='', funcao='gancho', liga='inicio', depende_de=[], recompensa='', contribui=[], emocao='', visual='', reacao='', continuidade='')
    r = dict(canal=cfg['canal'], id='', biblia=m, titulo='', formato='', tema='', promessa='', objetivo='compartilhamento', dur_alvo=42, conceito={k: '' for k in K.CAMPOS},
             gancho=dict(mecanismo='', imagem='', pergunta='', respondida_em=0, alternativas=[dict(texto='', mecanismo='', por_que_nao='')] * 2), linhas=[ln, {**ln, 'funcao': 'cta', 'liga': 'entao', 'depende_de': [1]}],
             payoff='', payoff_tipo='', cta=dict(forma='', tipo='', por_que=''), originalidade={}, papeis=[], humor=[dict(linha=0, mecanismo='', esperava='', recebeu='')], visual_novo=[],
             critica=[dict(passada=p, problema='', mudou='') for p in R.PASSADAS], ponto_mais_fraco='', rubrica={c: dict(nota=0, por_que='L1 ...') for c in R.CRITERIOS}, revisao_humana='pendente')
    if 'calculos' in b['blocos']: r.update(calculos=[dict(id='', expr='', unidade='1', entradas={'x': dict(valor='1 kg', fonte='')}, fala=dict(linha=0, valor=0))], dados=[], numeros_livres=[])
    if 'fatos' in b['blocos']: r.update(tem_vitima=False, fatos=[dict(afirmacao='', linhas=[], classe='fato', confianca='media', fontes=[dict(tipo='', ref='', url='', consulta=dict(em='', situacao='', trecho=''))], incerteza='', uso='', causa=None)])
    if 'dilema' in b['blocos']: r['dilema'] = dict(categoria='', a=dict(nome='', desejo=0, defesa='', preco=''), b=dict(nome='', desejo=0, defesa='', preco=''), reconsidera=0, criterios={})
    print(json.dumps(r, ensure_ascii=False, indent=1)); return 0


def conferir(p, js=False):
    raiz, cfg, b, m, h = contexto(); cp = os.path.join(os.path.dirname(os.path.abspath(p)), 'critica_independente.json')
    r = R.conferir(ler(p), b, cfg, h, m, ler(cp) if os.path.exists(cp) else None)
    if js: print(json.dumps(r, ensure_ascii=False, indent=1))
    else:
        for x in r['erros']: print(f'[FAIL] {x}')
        for x in r['avisos']: print(f'[WARN] {x}')
        for x in r['infos']: print(f'[INFO] {x}')
        md = r['medidas']; print(f'[INFO] ~{md.get("duracao_estimada")} s, {md.get("palavras")} palavras, causalidade {md.get("causal")}, densidade {(md.get("compressao") or {}).get("densidade")}, rubrica {md.get("rubrica")}, mais parecido: {(md.get("mais_parecido") or {}).get("id")}')
        print('[PASS] pronto para REVISÃO HUMANA (isto não aprova o roteiro)' if not r['erros'] else f'[BLOQUEADO] {len(r["erros"])} problema(s)')
    return 1 if r['erros'] else 0


def comprimir(p):
    raiz, cfg, b, _, h = contexto(); r = ler(p); wps = R.LINT.PRESET.get(cfg['canal'], 2.7); ex = b.get('tempo_sem_fala', 0); a = compressao.analisar(r, R.tempos(r, wps), ex)
    for x, l in zip(a['linhas'], r['linhas']):
        print(f'{x["linha"]:2d} {x["segundos"]:4.1f} s  {x["sugestao"]:8s} {", ".join(x["contribui"]) or "-":28s} {l["fala"]}' + (f'\n{"":18s}recusado: {"; ".join(x["recusadas"])}' if x['recusadas'] else ''))
    v = next((x for x in h if x['id'] == r.get('reescreve')), None); ref = len(R.LINT.words(v['texto'])) / wps + ex if v else None
    print(f'densidade {a["densidade"]} contribuições a cada 10 s ({a["contribuicoes"]:g} em ~{a["segundos"]:.0f} s); indicador experimental' + (f'; versão anterior ~{ref:.0f} s ({a["segundos"] / ref - 1:+.0%})' if ref else '')); return 0


def lote(pasta): return [D.de_roteiro(ler(p)) for p in sorted(glob.glob(os.path.join(pasta, '**', 'roteiro_editorial.json'), recursive=True))]


def diversidade(pasta, n):
    _, _, b, _, h = contexto(); el = b['visual']['elenco']; es = (b.get('diversidade') or {}).get('esperado'); mostra = lambda t, xs: print(t + ('\n' + '\n'.join('  ' + x for x in xs) if xs else ' nada')) 
    mostra(f'Excesso nos últimos {len(h[-n:])} vídeos:', [f'{D.NOMES[k]}: "{m}" em {q} de {t}' for k, m, q, t in D.excessos(h[-n:], el, es)])
    if pasta:
        novos = lote(pasta); mostra(f'Excesso no lote de {len(novos)}:', [f'{D.NOMES[k]}: "{m}" em {q} de {t}' for k, m, q, t in D.excessos(novos, el, es)])
        mostra('Fórmula nova (o lote usa muito, o histórico quase não usava):', [f'{D.NOMES[k]}: "{m}" em {q} de {t}, antes {a:.0%}' for k, m, q, t, a in D.formula_nova(novos, h[-20:], el, es)])
    return 0


def fontes(p):
    r = ler(p); cache, ruim = {}, 0
    for i, f in enumerate(r.get('fatos', []), 1):
        for x in f.get('fontes', []):
            c = x.get('consulta') or {}; u = x.get('url')
            if c.get('situacao') != 'lida' or not u: print(f'[INFO] fato {i}: {x.get("ref")}: {c.get("situacao") or "sem consulta"}'); continue
            if u not in cache:
                try: cache[u] = fatos.pagina(u)
                except Exception as e: cache[u] = e
            if isinstance(cache[u], Exception): print(f'[WARN] fato {i}: não consegui reabrir {u} ({type(cache[u]).__name__})'); continue
            ok = fatos.achar(c.get('trecho', ''), cache[u]); ruim += not ok; print(f'[{"PASS" if ok else "FAIL"}] fato {i}: trecho {"encontrado" if ok else "NÃO encontrado"} em {x.get("ref")}')
    return 1 if ruim else 0


def pacote(saida, arqs):
    """Versões do mesmo tema: mesmo "id" em pastas diferentes, mais o vídeo de "reescreve" se houver."""
    _, cfg, b, _, h = contexto(); T_ = {}
    for a in arqs:
        r = ler(a); t = T_.setdefault(r['id'], dict(tema=r['id'], canal=cfg['canal'], versoes={})); t['versoes'][os.path.relpath(a)] = [l['fala'] for l in r['linhas']]
        for v in h:
            if v['id'] == r.get('reescreve'): t['versoes'][v['id']] = v['falas']
    pac, ch = critico.pacote(list(T_.values()), {cfg['canal']: dict(promessa=b['promessa_editorial'], humor=b['humor_permitido'], evitar=b['humor_inadequado'])}, os.urandom(4).hex())
    for nome, d in (('', pac), ('.chave', ch)):
        with open(saida + nome + '.json', 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, indent=1)
    print(f'{saida}.json (vai para o crítico) e {saida}.chave.json (não vai)'); return 0


def exportar(p, saida):
    """Converte para o formato que cada fábrica já usa. Não gera voz nem cena."""
    r = ler(p); L = [dict(l, recompensa=', '.join(x for x in (l.get('recompensa'), 'rehook' if l.get('rehook') else '') if x)) for l in r['linhas']]; c = r['canal']; tom = lambda l: l.get('emocao', '')
    if c == 'valdo': d = dict(id=r['id'], status='proposto; aguardando aprovação do dono', titulo=r['titulo'], formato='remotion', formato_editorial=r['formato'], linhas=[dict(beat=l['funcao'], legenda=l['fala'], fala=l['fala'], tom=f'[{tom(l)}]', recompensa=l.get('recompensa', '')) for l in L])
    elif c == 'fisica': d = dict(titulo=r['titulo'], lang='pt-br', gap=.18, tail=.9, formato_editorial=r['formato'], lines=[dict(id=f'L{i:02d}', text=l['fala'], dir=tom(l)) for i, l in enumerate(L, 1)])
    elif c == 'escolha': d = dict(id=r['id'], title=r['titulo'], formato='v2', formato_editorial=r['formato'], beats=[dict(id=f'{l["funcao"]}{i}', text=l['fala'], recompensa=l.get('recompensa', '')) for i, l in enumerate(L, 1)])
    else: d = '\n'.join(l['fala'] + (f' {{{l["recompensa"]}}}' if l.get('recompensa') else '') for l in L) + '\n'
    with open(saida, 'w', encoding='utf-8') as f: f.write(d if isinstance(d, str) else json.dumps(d, ensure_ascii=False, indent=1) + '\n')
    print(f'gravado: {saida}'); return 0


def achar_roteiro(raiz, i):
    if os.path.exists(i): return i
    ps = [p for p in glob.glob(os.path.join(raiz, '**', i, 'roteiro_editorial.json'), recursive=True) if 'node_modules' not in p]
    if not ps: sys.exit(f'não achei roteiro "{i}"')
    return max(ps, key=lambda p: ('fase9' in p, p))   # a versão da Fase 9 tem preferência sobre a 4.1


def base_banco(raiz, fora=()):
    rec = DC.recusadas(DC.ler(raiz))   # recusada pelo dono continua na comparação: trocar o nome não a traz de volta
    return [B.como_video(x) for x in B.ler(raiz)['ideias'] if x['id'] not in fora and (x['id'] in rec or x['estado'] not in ('rejected', 'archived'))]


def auditar():
    raiz, cfg, b, _, h = contexto(); pf = PF.ler(raiz); er = PF.conferir(pf, raiz); bk = B.ler(raiz)['ideias']; print(f'{cfg["nome"]}: {len(h)} vídeos na memória, {len(bk)} ideias no banco, perfil {"ok" if not er else "com erro"}')
    for x in er: print('[FAIL] ' + x)
    est = {}
    for x in bk: est[x['estado']] = est.get(x['estado'], 0) + 1
    print('estados: ' + (', '.join(f'{k} {v}' for k, v in est.items()) or '-')); ruins = 0
    for x in bk:
        for s, c, m in B.conferir(x, cfg, pf.get('pesos'), bool(pf.get('series'))):
            if s == 'blocker': ruins += 1; print(f'[FAIL] {x["id"]}: {m}')
    par = [(x['id'], v['id'], v['motivo']) for i, x in enumerate(h) for v in M.comparar(x, h[max(0, i - 9):i], M.assinatura(b), 1, h) if v['sinal'] in ('duplicata', 'revisar')]
    print(f'pares publicados que hoje pediriam revisão (dentro de 10 vídeos): {len(par)}')
    for p in par[-8:]: print(f'  {p[0]} × {p[1]}: {p[2]}')
    diversidade(None, 10); return 1 if er or ruins else 0


def listar(est, fila, n):
    raiz, cfg, b, _, h = contexto(); pf = PF.ler(raiz); xs = [x for x in B.ler(raiz)['ideias'] if (not est or x['estado'] == est) and (not fila or x.get('fila') == fila)]
    for x in sorted(xs, key=lambda x: -(B.nota(x, pf.get('pesos')) or 0))[:n]:
        v = M.comparar(B.como_video(x), h, M.assinatura(b), 1); q = x['pesquisa']['situacao']
        print(f'{B.nota(x, pf.get("pesos")) or "--":>3}  {x["id"]:28s} {x["estado"]:16s} {x["fila"]:12s} pesquisa: {q:14s} {x["premissa"]}' + (f'\n     próximo: {v[0]["id"]} ({v[0]["motivo"]})' if v and v[0]['sinal'] != 'livre' else ''))
    return 0


def parecidas(i):
    raiz, _, b, _, h = contexto(); x = B.achar(B.ler(raiz), i); s, viz, m = M.julgar(B.como_video(x), h + base_banco(raiz, {i}), M.assinatura(b)); print(f'{i}: {s}' + (f' ({m})' if m else ''))
    for v in viz: print(f'  {v["sinal"]:9s} {v["id"]:28s} texto {v["texto"]:.2f}  trechos {v["trechos"]:.2f}  colide em: {", ".join(v["eixos"]) or "nada"}')
    return 1 if s in ('duplicata', 'revisar') else 0


def brief(i, criar):
    raiz, _, _, _, _ = contexto(); pf = PF.ler(raiz); p = BR.caminho(raiz, i)
    if criar:
        if os.path.exists(p): print(f'{p} já existe; não sobrescrevo'); return 1
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8') as f: json.dump(BR.modelo(B.achar(B.ler(raiz), i), pf), f, ensure_ascii=False, indent=1)
        print(f'brief em branco: {os.path.relpath(p, raiz)}'); return 0
    d = BR.ler(raiz, i); r = BR.conferir(d, pf); print(json.dumps(d, ensure_ascii=False, indent=1))
    for s, c, m in r: print(f'[{s}] {c}: {m}')
    return 1 if any(s == 'blocker' for s, _, _ in r) else 0


def validar(i, js=False, gravar=False):
    raiz, cfg, b, m, h = contexto(); pf = PF.ler(raiz); p = achar_roteiro(raiz, i); r = ler(p); bk = B.ler(raiz); ide = next((x for x in bk['ideias'] if x['id'] == r.get('ideia')), None)
    v = RV.revisar(r, b, cfg, pf, h, m, ide, base_banco(raiz, {r.get('ideia'), r['id']})); v['roteiro'] = os.path.relpath(p, raiz)
    if js: print(json.dumps(v, ensure_ascii=False, indent=1))
    else:
        for a in v['hard_failures'] + v['reviewer_findings']: print(f'[{a["severidade"]}] {a["codigo"]}{" " + a["beat"] if a["beat"] else ""}: {a["motivo"]}' + (f'\n     trecho: "{a["trecho"]}"' if a['trecho'] else '') + (f'\n     sugestão: {a["sugestao"]}' if a.get('sugestao') and a['severidade'] != 'info' else '') + (f'\n     exceção aceita: {a["excecao"]}' if a.get('excecao') else ''))
        e = v['evidence']; print(f'{v["decision"]}: {len(v["hard_failures"])} bloqueio(s); {e["palavras"]} palavras, entre {e["duracao_estimada_s"][0]:.0f} e {e["duracao_estimada_s"][1]:.0f} s' if e['duracao_estimada_s'] else v['decision']); print('Isto não é aprovação: quem aprova é o dono.')
    if gravar:
        with open(os.path.join(os.path.dirname(p), 'revisao_fase9.json'), 'w', encoding='utf-8') as f: json.dump(v, f, ensure_ascii=False, indent=1); f.write('\n')
        if ide: ide['auto_check_passed'] = v['decision'] == 'auto_check_passed'; B.gravar(raiz, bk)
    return 1 if v['hard_failures'] else 0


def comparar(x, y):
    raiz, cfg, b, m, h = contexto(); pf = PF.ler(raiz); vs = []
    for i in (x, y):
        r = ler(achar_roteiro(raiz, i)); v = RV.revisar(r, b, cfg, pf, h, m); ls = r['linhas']; n = sum(len(T.palavras(l['fala'])) for l in ls); vs.append(dict(roteiro=i, palavras=n, segundos='{:.0f} a {:.0f}'.format(*PF.duracao(n, pf['ritmo'], b.get('tempo_sem_fala', 0))), falas=len(ls), causalidade=v['evidence']['causalidade'], densidade=v['evidence']['densidade'], bloqueios=len(v['hard_failures']), avisos=sum(a['severidade'] == 'warning' for a in v['reviewer_findings']), fatos=len(r.get('fatos') or r.get('calculos') or []), abre=ls[0]['fala'], fecha=ls[-1]['fala']))
    for k in vs[0]: print(f'{k:12s} {str(vs[0][k]):58s} | {vs[1][k]}')
    print('Medida não decide qual é melhor: quem decide é o voto cego do dono.'); return 0


def mover(i, novo, por, motivo, prova):
    raiz, *_ = contexto(); bk = B.ler(raiz); d = DC.ler(raiz)
    try:
        x = B.achar(bk, i)
        if i in DC.recusadas(d) and novo not in ('rejected', 'archived') and not (por == 'dono' and prova): raise ValueError(f'"{i}" foi recusada pelo dono; só reabre com --por dono e --prova do novo voto')
        if novo == 'production_ready':
            f = pendencias(raiz, ler(achar_roteiro(raiz, i)))
            if f: raise ValueError(f'"{i}" não pode ir para produção:\n  ' + '\n  '.join(f))
        B.mover(x, novo, por, motivo, prova)
    except (ValueError, KeyError) as e: print(f'[FAIL] {e}'); return 1
    B.gravar(raiz, bk); print(f'{i}: {novo}'); return 0


def sequencia(p):
    raiz, *_ = contexto(); bk = B.ler(raiz); seq = [B.achar(bk, x['ideia'] if isinstance(x, dict) else x) for x in ler(p)['dias']]; av = B.portfolio(seq)
    for d, x in enumerate(seq, 1): print(f'{d:2d}. {x["id"]:28s} {x["familia"]:22s} {x["fila"]:12s} {x["afeto"]}')
    for a in av: print('[warning] ' + a)
    return 0


def serie_desligada(pf, r):
    """Série experimental só chega à produção com o voto do dono no perfil."""
    n = r.get('editorial_series'); s = ((pf or {}).get('series') or {}).get(n or '')
    if not n and r.get('content_type') not in ('folklore_or_urban_legend', 'original_horror_fiction'): return []
    if s and s.get('ativa') and (s.get('aprovacao_humana') or {}).get('prova'): return []
    return [f'a série "{n}" está desligada; só o voto do dono a liga (editorial/perfil.json, series.{n}.ativa e aprovacao_humana.prova)']


def pendencias(raiz, r):
    """Tudo que impede este roteiro de virar voz: fatos sem validação, série desligada e o voto do dono para a versão exata."""
    pf = PF.ler(raiz); f = DC.falta(DC.ler(raiz), r, pf=pf)   # quem diz se está aprovado é editorial/decisoes.json; o carimbo "revisao_humana" do arquivo sozinho não vale mais
    return R.liberar(dict(r, revisao_humana='aprovada')) + serie_desligada(pf, r) + [f'{c}: {m}' for c, m in f]


def decidir(tipo, alvo, decisao, prova, versao=None, em=None):
    """Registra o que o dono decidiu. Roteiro e amostra pegam o hash do arquivo de agora."""
    raiz, *_ = contexto(); d = DC.ler(raiz); h = None
    try:
        if tipo in DC.COM_HASH: r = ler(achar_roteiro(raiz, alvo)); h = DC.sha_roteiro(r)
        x = DC.registrar(d, tipo, alvo, decisao, prova, h, versao, em, **({'texto_sha256': DC.sha_texto(r)} if h else {}))
    except ValueError as e: print(f'[FAIL] {e}'); return 1
    DC.gravar(raiz, d); print(f'registrado: {tipo} {alvo} = {decisao}' + (f' ({h[:8]})' if h else '') + ' | o programa guarda a prova citada, não confirma quem digitou'); return 0


def decisoes_listar():
    raiz, *_ = contexto(); d = DC.ler(raiz)
    for x in d['decisoes']: print(f'{x["em"]}  {x["tipo"]:8s} {x["alvo"]:28s} {x["decisao"]:14s} {(x.get("sha256") or "")[:8]:8s} {x.get("versao") or ""}')
    return 0


def entregar(i, pasta, previa=False):
    raiz, cfg, b, m, h = contexto(); pf = PF.ler(raiz); p = achar_roteiro(raiz, i); r = ler(p); v = RV.revisar(r, b, cfg, pf, h, m); off = serie_desligada(pf, r)
    if v['hard_failures']: print(f'[BLOQUEADO] {len(v["hard_failures"])} bloqueio(s); rode "validar {i}"'); return 1
    if off and not previa: print('[BLOQUEADO] ' + off[0] + '. Para só ver o plano, use --previa'); return 1
    os.makedirs(pasta, exist_ok=True)
    def g(n, d):
        with open(os.path.join(pasta, n), 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, indent=1); f.write('\n')
    nao = [m for c, m in DC.falta(DC.ler(raiz), r, pf=pf) if c in ('ROTEIRO_RECUSADO', 'IDEIA_RECUSADA')]
    if nao and not previa: print('[BLOQUEADO] ' + nao[0] + '. Para só ver o plano, use --previa'); return 1
    off = off or nao; pv = PT.plano_de_voz(r); g('voz.json', pv); g('beats.json', PT.beats(r, (pf['ritmo']['lento'] + pf['ritmo']['rapido']) / 2)); g('dossie.json', DS.montar(r)); g('retorno.json', PT.retorno(r))
    if off: print('[PRÉVIA] ' + off[0] + '; sem arquivo de produção')
    else: exportar(p, os.path.join(pasta, 'producao' + ('.txt' if cfg['canal'] == 'acontecidos' else '.json')))
    sys.path.insert(0, os.path.dirname(AQUI)); from voz import contrato; er = contrato.validar(pv); print('[FAIL] ' + '; '.join(er) if er else '[PASS] voz.json aceito pelo contrato de voz (nenhuma chamada feita)')
    d = os.path.join(pasta, 'direcao_rascunho.json')
    if os.path.exists(d): os.remove(d)
    x = subprocess.run(['node', os.path.join(AQUI, 'direcao.cjs'), 'rascunho', p, d], capture_output=True, text=True, cwd=raiz); ok = x.returncode == 0
    if ok: j = ler(d); j.setdefault('camera', {})['modo'] = pf.get('camera_aprovada', 'desligado'); g('direcao_rascunho.json', j)
    print(f'[{"PASS" if ok else "WARN"}] direção: {(x.stdout or x.stderr).strip()[:160]}'); print('Não está aprovado nem pronto para voz: "revisao_humana" = ' + str(r.get('revisao_humana'))); return 1 if er else 0


def ingles(a):
    op = lambda n: a[a.index(n) + 1] if n in a else None; c = op('--channel')
    if c and c != contexto()[1]['canal']: sys.exit(f'esta pasta é da fábrica "{contexto()[1]["canal"]}"; entre na pasta da "{c}"')
    if a[0] == 'audit': return ['auditar']
    if a[0] == 'ideas': return ['banco', '-n', op('--count') or '15']
    if a[0] == 'brief' and '--idea' in a: return ['brief', op('--idea')]
    if a[0] == 'validate': return ['validar', op('--episode') or a[1]]
    if a[0] == 'compare': return ['comparar', op('--baseline'), op('--candidate')]
    if a[0] == 'export': return ['entregar', op('--review'), op('--out') or os.path.join('ideias', 'entrega', op('--review'))]
    return a


def main(a):
    if a: a = ingles(a)
    if a and a[0] == 'decisoes': return decisoes_listar()
    if a and a[0] == 'decidir':
        o = lambda n: a[a.index(n) + 1] if n in a else None
        return decidir(a[1], a[2], a[3], o('--prova'), o('--versao'), o('--em')) if len(a) > 3 else (print(__doc__), 2)[1]
    N = {'auditar': 0, 'banco': 0, 'parecidas': 1, 'brief': 1, 'validar': 1, 'comparar': 2, 'mover': 2, 'sequencia': 1, 'entregar': 2}
    if a and a[0] in N:
        if len(a) <= N[a[0]]: print(__doc__); return 2
        o = lambda n, d=None: a[a.index(n) + 1] if n in a else d
        return dict(auditar=lambda: auditar(), banco=lambda: listar(o('--estado'), o('--fila'), int(o('-n', 99))), parecidas=lambda: parecidas(a[1]), brief=lambda: brief(a[1], '--criar' in a), validar=lambda: validar(a[1], '--json' in a, '--gravar' in a),
                    comparar=lambda: comparar(a[1], a[2]), mover=lambda: mover(a[1], a[2], o('--por', 'claude'), o('--motivo', ''), o('--prova')), sequencia=lambda: sequencia(a[1]), entregar=lambda: entregar(a[1], a[2], '--previa' in a))[a[0]]()
    if not a or a[0] not in ('modo', 'briefing', 'ideias', 'filtrar', 'modelo', 'conferir', 'comprimir', 'diversidade', 'fontes', 'pacote', 'liberar', 'exportar', 'historico'): print(__doc__); return 2
    op = lambda n, d: type(d)(a[a.index(n) + 1]) if n in a else d
    if a[0] == 'modo': m = modo(C.raiz_repo(os.getcwd())); print(f'sistema editorial: {m["modo"]}' + (f' ({m["nota"]})' if m.get('nota') else '')); return 0
    if a[0] == 'briefing': return briefing()
    if a[0] == 'modelo': return modelo()
    if a[0] == 'conferir': return conferir(a[1], '--json' in a)
    if a[0] == 'comprimir': return comprimir(a[1])
    if a[0] == 'diversidade': return diversidade(a[1] if len(a) > 1 and a[1] != '-n' else None, op('-n', 10))
    if a[0] == 'fontes': return fontes(a[1])
    if a[0] == 'pacote': return pacote(a[1], a[2:])
    if a[0] == 'liberar':
        rz = C.raiz_repo(os.getcwd()); f = pendencias(rz, ler(achar_roteiro(rz, a[1])))
        for x in f: print(f'[FAIL] {x}')
        print('[PASS] pode gerar a narração' if not f else f'[BLOQUEADO] {len(f)} pendência(s) antes da narração'); return 1 if f else 0
    if a[0] == 'exportar': return exportar(a[1], a[2])
    raiz, cfg, b, m, h = contexto()
    if a[0] == 'ideias':
        for i, s in enumerate(I.gerar(b, h, op('-n', 12), op('--semente', 0) or None), 1):
            print(f'{i:2d}. {s["contextos"]} + {s["elementos"]} | regra: {s["restricoes"]} | consequência: {s["consequencias"]}\n    {s["operador"]}: {s["como"]} (desgaste {s["desgaste"]})')
        print('\nSementes, não ideias. Descarte as que não têm lógica interna; escreva 5+ premissas e rode "filtrar".'); return 0
    if a[0] == 'filtrar':
        rs = I.filtrar(ler(a[1])['premissas'], h, factual=b.get('acontecimentos_reais', False))
        for r in rs: print(f'[{dict(copia="FAIL", alerta="WARN", parecido="INFO", continuidade="INFO", ok="PASS")[r["nivel"]]}] {r["id"]}: {r["nivel"]}' + (f' com {r["contra"]}: {r["motivo"] or "texto próximo"}' + (f' | exceção: {r["excecao"]}' if r['excecao'] else '') if r['nivel'] != 'ok' else ''))
        return 1 if any(r['nivel'] == 'copia' for r in rs) else 0
    sem = [x['id'] for x in h if not x['conceito']]; print(f'{len(h)} vídeos; sem conceito anotado: {", ".join(sem) or "nenhum"}')
    for k, s in K.saturados(h).items(): print(f'  {k}: ' + (', '.join(f'{v} ({n}x)' for v, n in s) or '-'))
    diversidade(None, 10); print('  frases feitas: ' + '; '.join(f'"{g}" ({n})' for g, n in K.bordoes(h, ignorar=b['visual']['elenco'])[:12])); return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
