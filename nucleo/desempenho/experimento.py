"""Hipótese declarada antes, variantes em episódios diferentes, leitura cautelosa depois. Recomenda; não muda perfil, não aprova roteiro e não publica."""
import json, random, statistics as S
from . import base as B, metricas as M

OBRIGATORIO = ('id', 'canal', 'plataforma', 'formato', 'observacao', 'variavel', 'variantes', 'metrica', 'guardrails', 'janela', 'controlar', 'n_por_variante', 'criterio', 'confundidores', 'esperado', 'status')
STATUS = {'rascunho', 'proposto', 'aprovado_pelo_dono', 'em_andamento', 'encerrado'}
MIN_N = 6


def erros(p):
    o = [f'falta "{k}"' for k in OBRIGATORIO if p.get(k) in (None, '', [], {})]
    if o: return o
    if len(p['variantes']) != 2: o.append('duas variantes por vez: com mais, sobra comparação e falta vídeo')
    if p['status'] not in STATUS: o.append(f'status deve ser um de {sorted(STATUS)}')
    if p['n_por_variante'] < MIN_N: o.append(f'n_por_variante abaixo de {MIN_N} não separa ideia de acaso')
    if p['janela'] not in M.JANELAS: o.append('janela deve ser 24h, 72h ou 7d')
    if p['metrica'] not in M.RAZOES and p['metrica'] not in M.D.METRICAS.get(p['plataforma'], {}): o.append(f'métrica "{p["metrica"]}" não existe nesta plataforma')
    md = p.get('medidas')      # o que é principal e o que é apoio em cada plataforma, dito antes de chegar o primeiro número
    if md is not None:
        for pl, x in md.items():
            for k in [x.get('principal')] + list(x.get('apoio', [])):
                if k and k not in M.RAZOES and k not in M.D.METRICAS.get(pl, {}) and k not in x.get('a_mao', {}): o.append(f'medidas/{pl}: "{k}" não existe nesta plataforma nem está descrita como contagem à mão')
        if (md.get(p['plataforma']) or {}).get('principal') != p['metrica']: o.append('a medida principal da plataforma do teste tem de ser a métrica do plano')
    c = p.get('coorte')
    if c is not None and not (isinstance(c.get('duracao_s'), list) and len(c['duracao_s']) == 2 and c['duracao_s'][0] < c['duracao_s'][1]): o.append('coorte.duracao_s deve ser [mínimo, máximo] em segundos')
    if p['status'] == 'aprovado_pelo_dono' and not (p.get('autorizacao') or {}).get('prova'): o.append('aprovado_pelo_dono pede autorizacao com a prova do voto')
    if p.get('publicacoes') and len(set(sum(p['publicacoes'].values(), []))) != len(sum(p['publicacoes'].values(), [])): o.append('o mesmo vídeo aparece em duas variantes')
    return o


def atribuir(temas, variantes, semente):
    """Ordem equilibrada: em cada par de temas entra uma variante de cada, sorteada com semente anotada. Planejado, não A/B do mesmo vídeo."""
    r = random.Random(semente); o = []
    for i in range(0, len(temas), 2):
        v = list(variantes); r.shuffle(v); o += [dict(tema=t, variante=x, bloco=i // 2 + 1) for t, x in zip(temas[i:i + 2], v)]
    return o


def planejar(con, p):
    e = erros(p)
    if e: raise B.Recusado('PLANO_INCOMPLETO', '; '.join(e))
    a = con.execute('SELECT plan, status FROM Experiment WHERE experiment_id=?', (p['id'],)).fetchone()
    if a and a['status'] in ('em_andamento', 'encerrado') and {k: v for k, v in json.loads(a['plan']).items() if k not in ('publicacoes', 'status')} != {k: v for k, v in p.items() if k not in ('publicacoes', 'status')}:
        raise B.Recusado('PLANO_JA_COMECOU', 'a hipótese não muda depois que os resultados começaram a chegar; abra outro experimento')
    con.execute('INSERT INTO Experiment VALUES(?,?,?,NULL,?) ON CONFLICT(experiment_id) DO UPDATE SET plan=excluded.plan, status=excluded.status', (p['id'], p['canal'], json.dumps(p, ensure_ascii=False), p['status']))
    return f'plano "{p["id"]}" guardado: {p["n_por_variante"]} vídeos por variante, leitura em {p["janela"]}. Nada foi agendado.'


def listar(con): return '\n'.join(f'{x["experiment_id"]:34s} {x["channel"]:12s} {x["status"]}' for x in B.linhas(con, 'SELECT * FROM Experiment')) or 'nenhum experimento'


def _valor(con, pid, m, jan):
    if m in M.RAZOES:
        a, b, v, _r = M.RAZOES[m]; x, y = M.medida(con, pid, a, jan), M.medida(con, pid, b, jan)
        return M.razao(x['valor'], y['valor'], v)[0] if x.get('em') == y.get('em') else None
    return M.medida(con, pid, m, jan)['valor']


def comparar(a, b, minimo_util, n_min=MIN_N, semente=11):
    """b contra a. Devolve recomendação e motivo; amostra pequena, um vídeo só ou intervalo que cruza o zero nunca dão vencedor."""
    r = dict(n_a=len(a), n_b=len(b), mediana_a=S.median(a) if a else None, mediana_b=S.median(b) if b else None, diferenca=None, intervalo=None)
    if min(len(a), len(b)) < n_min: return dict(r, recomendacao='testar novamente', motivo=f'poucos vídeos ({len(a)} e {len(b)}; o plano pede {n_min} de cada)')
    d = r['diferenca'] = r['mediana_b'] - r['mediana_a']; g = random.Random(semente)
    xs = sorted(S.median(g.choices(b, k=len(b))) - S.median(g.choices(a, k=len(a))) for _ in range(2000)); r['intervalo'] = [xs[100], xs[1899]]
    sem = S.median(sorted(b)[:-1]) - S.median(a) if d > 0 else S.median(b) - S.median(sorted(a)[:-1])
    if d * sem <= 0: return dict(r, recomendacao='testar novamente', motivo='tirando o melhor vídeo, a diferença some: um caso só não decide')
    if xs[100] <= 0 <= xs[1899]: return dict(r, recomendacao='testar novamente', motivo='a diferença cabe no acaso (o intervalo de 90% passa por zero)')
    if abs(d) < minimo_util: return dict(r, recomendacao='ajustar', motivo=f'há diferença, mas menor que a útil para este canal ({minimo_util:.1f})')
    return dict(r, recomendacao='manter' if d > 0 else 'descontinuar', motivo='diferença maior que a útil e que não depende de um vídeo só; ainda assim é indício, não prova')


def avaliar(con, i):
    x = con.execute('SELECT * FROM Experiment WHERE experiment_id=?', (i,)).fetchone()
    if not x: raise B.Recusado('NAO_ACHEI', f'nenhum experimento "{i}"')
    p = json.loads(x['plan']); pubs = p.get('publicacoes') or {}; va, vb = [v['nome'] for v in p['variantes']]; val = {}; falta = {}
    fora, com = {}, {}; dur = (p.get('coorte') or {}).get('duracao_s'); exc = (p.get('coorte') or {}).get('excecoes', {})
    for v in (va, vb):
        ids = pubs.get(v, []); dentro = []; com[v] = []
        for q in ids:
            y = con.execute('SELECT channel_id, platform, duration_s FROM Publication WHERE publication_id=?', (q,)).fetchone()
            if not y or (y[0], y[1]) != (p['canal'], p['plataforma']): raise B.Recusado('PUBLICACAO_DE_FORA', f'{q} não é de {p["canal"]} no {p["plataforma"]}')
            z = _valor(con, q, p['metrica'], p['janela']); com[v].append(z)
            if q in exc: fora[q] = exc[q]
            elif dur and y[2] is None: fora[q] = 'duração desconhecida'
            elif dur and not dur[0] <= y[2] <= dur[1]: fora[q] = f'{y[2]:.0f} s, fora da faixa de {dur[0]} a {dur[1]} s'
            else: dentro.append(z)
        val[v] = [y for y in dentro if y is not None]; falta[v] = dentro.count(None)
    _c, r = M.quadro(con, p['canal'], p['plataforma'], p['janela']); q = r.get(p['metrica']) or {}; util = p.get('minimo_util') or ((q['q3'] - q['q1']) / 2 if q.get('q1') is not None else 0)
    o = comparar(val[va], val[vb], util, p['n_por_variante']); g = [k for k in p['guardrails'] if isinstance(k, dict) and k.get('quebrou')]
    if g: o.update(recomendacao='ajustar', motivo='um limite de qualidade foi quebrado: ' + ', '.join(k['nome'] for k in g) + '. Número bom não compensa')
    if fora: o['sensibilidade'] = dict(o_que='a mesma conta com os vídeos de fora da faixa; só para conferir, não decide', **{k: x for k, x in comparar([y for y in com[va] if y is not None], [y for y in com[vb] if y is not None], util, p['n_por_variante']).items() if k in ('n_a', 'n_b', 'diferenca', 'recomendacao')})
    if fora: o['fora_da_conta'] = fora
    if p.get('nao_confirma'): o['nao_confirma'] = p['nao_confirma']
    return dict(experimento=i, metrica=p['metrica'], janela=p['janela'], variantes=[va, vb], sem_dado=falta, minimo_util=util, **o, quem_decide='o dono; esta leitura não muda perfil, roteiro nem publicação')
