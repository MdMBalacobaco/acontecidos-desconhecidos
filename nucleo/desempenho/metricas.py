"""Contas com denominador à vista. Dado que falta continua faltando: nunca vira zero."""
import csv, datetime as dt, io, statistics as S
from . import base as B, definicoes as D

JANELAS = {'24h': (24, 6), '72h': (72, 12), '7d': (168, 24)}   # idade alvo e tolerância, em horas
DURACAO = ((0, 40, 'até 40 s'), (40, 50, '40 a 50 s'), (50, 9999, 'mais de 50 s'))
RAZOES = {  # nome: (numerador, denominador, vezes, rótulo)
    'inscritos_por_mil': ('inscritos', 'views', 1000, 'inscritos por mil visualizações'), 'curtidas_por_mil': ('curtidas', 'views', 1000, 'curtidas por mil visualizações'),
    'comentarios_por_mil': ('comentarios', 'views', 1000, 'comentários por mil visualizações'), 'compart_por_mil': ('compartilhamentos', 'views', 1000, 'compartilhamentos por mil visualizações'),
    'salvos_por_mil': ('salvamentos', 'views', 1000, 'salvamentos por mil visualizações'), 'intencional_pct': ('engaged_views', 'views', 100, 'visualizações intencionais a cada cem visualizações')}


def razao(num, den, vezes=1):
    """(valor, motivo). Falta de dado ou denominador zero devolve None, com o motivo."""
    if num is None: return None, 'numerador não informado'
    if den is None: return None, 'denominador não informado'
    if den == 0: return None, 'denominador zero'
    return vezes * num / den, None


def resumo(xs):
    """N elegível, N sem dado, mediana, quartis e quem foge muito (1,5 IQR). Mediana porque um viral não pode falar pelo canal."""
    v = sorted(x for x in xs if x is not None); r = dict(n=len(v), sem_dado=len(xs) - len(v), mediana=None, q1=None, q3=None, minimo=None, maximo=None, fora=[])
    if not v: return r
    r.update(mediana=S.median(v), minimo=v[0], maximo=v[-1])
    if len(v) >= 4:
        r['q1'], _m, r['q3'] = S.quantiles(v, n=4, method='inclusive'); i = r['q3'] - r['q1']; r['fora'] = [x for x in v if x < r['q1'] - 1.5 * i or x > r['q3'] + 1.5 * i]
    return r


def ponderada(pares):
    """Soma dos numeradores sobre soma dos denominadores: responde "no total", não "no vídeo típico"."""
    p = [(a, b) for a, b in pares if a is not None and b]; d = sum(b for _a, b in p); return (sum(a for a, _b in p) / d if d else None), len(p)


def publicacoes(con, canal, plat, formato='short'):
    return B.linhas(con, 'SELECT * FROM Publication WHERE channel_id=? AND platform=? AND (destination_format=? OR destination_format IS NULL) ORDER BY published_at_utc', canal, plat, formato)


def medida(con, pid, met, janela='vida'):
    """{'valor', 'como', 'definicao', 'idade_h'} ou {'valor': None, 'motivo'}. Nunca soma retratos acumulados nem inventa ponto no meio."""
    todos = B.linhas(con, 'SELECT * FROM MetricSnapshot WHERE publication_id=? AND metric_name=? AND superseded_by IS NULL', pid, met)
    if not todos: return dict(valor=None, motivo='não coletado')
    ret = lambda x, como: dict(valor=x['metric_value'], como=como, definicao=x['metric_definition_id'], idade_h=x['age_hours'], flags=x['quality_flag'], em=x['captured_at_utc'][:10], fonte=x['source_file_sha'])
    if janela == 'vida':
        ok = [x for x in todos if x['observation_type'] in ('acumulado', 'periodo') and 'vida_parcial' not in (x['quality_flag'] or '') and (x['age_hours'] or 0) >= 72 - 12]
        if not ok: return dict(valor=None, motivo='só há retrato de vídeo novo demais ou de parte da vida')
        x = max(ok, key=lambda x: x['captured_at_utc']); return ret(x, f'até {x["captured_at_utc"][:10]}, com {x["age_hours"] / 24:.0f} dias')
    alvo, tol = JANELAS[janela]
    ac = [x for x in todos if x['observation_type'] in ('acumulado', 'periodo') and 'vida_parcial' not in (x['quality_flag'] or '') and x['age_hours'] is not None and abs(x['age_hours'] - alvo) <= tol]
    if ac: x = min(ac, key=lambda x: abs(x['age_hours'] - alvo)); return ret(x, f'retrato com {x["age_hours"]:.0f} h')
    p = con.execute('SELECT published_at_utc FROM Publication WHERE publication_id=?', (pid,)).fetchone()[0]; d0 = D.dia(p); n = alvo // 24
    di = {D.dia(x['interval_start']): x for x in todos if x['observation_type'] == 'dia'}; quer = [d0 + dt.timedelta(days=i) for i in range(n + 1)]
    if di and all(d in di for d in quer) and len({di[d]['metric_definition_id'] for d in quer}) == 1:
        return dict(valor=sum(di[d]['metric_value'] for d in quer), como=f'soma do dia da postagem e dos {n} dias seguintes (dia de calendário, não hora exata)', definicao=di[d0]['metric_definition_id'], idade_h=alvo, flags='calendario', em=quer[-1].isoformat(), fonte=di[d0]['source_file_sha'])
    return dict(valor=None, motivo=f'nenhum retrato com {alvo} h (tolerância de {tol} h)')


def coorte(con, canal, plat, janela='vida', formato='short', faixa=None):
    """Um registro por vídeo, com as razões. Vídeos cuja definição de views é outra ficam marcados, não misturados."""
    o = []
    for p in publicacoes(con, canal, plat, formato):
        fx = next((r for a, b, r in DURACAO if p['duration_s'] is not None and a < p['duration_s'] <= b), None)
        if faixa and fx != faixa: continue
        m = {k: medida(con, p['publication_id'], k, janela) for k in D.METRICAS[plat]}; x = dict(p, faixa=fx, m=m, r={})
        for k, (a, b, v, _r) in RAZOES.items():
            if a in m and b in m:
                va, mo = razao(m[a]['valor'], m[b]['valor'], v)
                if va is not None and m[a].get('em') != m[b].get('em'): va, mo = None, 'numerador e denominador de datas diferentes'
                x['r'][k] = dict(valor=va, motivo=mo)
        o.append(x)
    return o


def principal(plat): return 'views'


def quadro(con, canal, plat, janela='vida'):
    c = coorte(con, canal, plat, janela); r = {k: resumo([x['m'][k]['valor'] for x in c]) for k in D.METRICAS[plat]}; r.update({k: resumo([x['r'][k]['valor'] for x in c if k in x['r']]) for k in RAZOES}); return c, r


def gargalo(c, r, plat):
    """Qual etapa olhar primeiro. É leitura do conjunto, com o motivo; não é nota nem comparação com outros canais."""
    o = []; v = r['views']
    if v['n'] >= 8 and v['q1'] is not None and v['mediana']:
        esp = (v['q3'] - v['q1']) / v['mediana']
        if esp < .35: o.append(('alcance', f'metade dos vídeos fica entre {v["q1"]:.0f} e {v["q3"]:.0f} visualizações (n={v["n"]}): quase nenhum passa da primeira leva de distribuição', 'pode ser o tamanho do canal, e não o conteúdo; só vídeo que escapa da faixa informa alguma coisa'))
    s = r.get('continuaram_pct')
    if s and s['n'] >= 4: o.append(('gancho', f'no vídeo típico {s["mediana"]:.0f}% ficaram em vez de deslizar (n={s["n"]})', 'depende também de quem recebeu o vídeo; o Studio não separa isso aqui'))
    p = r.get('pct_media')
    if p and p['n'] >= 4: o.append(('retenção', f'o vídeo típico segura {p["mediana"]:.0f}% da duração (n={p["n"]})', 'vídeo mais curto sobe esta conta sozinho: comparar só dentro da mesma faixa de duração'))
    i = r.get('inscritos_por_mil')
    if i and i['n'] >= 4: o.append(('conversão', f'{f(i["mediana"], 1)} inscritos por mil visualizações no vídeo típico (n={i["n"]})', 'são poucos inscritos por vídeo: um a mais ou a menos muda muito a taxa'))
    return o


def associacao(c, a, b, minimo=10):
    """Correlação de postos (Spearman) dentro do mesmo canal, só como pista. Abaixo de `minimo`, None."""
    ps = [(x, y) for x, y in ((a(v), b(v)) for v in c) if x is not None and y is not None]
    if len(ps) < minimo: return None, len(ps)
    def postos(xs):
        o = sorted(range(len(xs)), key=lambda i: xs[i]); r = [0.0] * len(xs); i = 0
        while i < len(o):
            j = i
            while j + 1 < len(o) and xs[o[j + 1]] == xs[o[i]]: j += 1
            for k in range(i, j + 1): r[o[k]] = (i + j) / 2
            i = j + 1
        return r
    x, y = postos([p[0] for p in ps]), postos([p[1] for p in ps]); return (None if len(set(x)) < 2 or len(set(y)) < 2 else S.correlation(x, y)), len(ps)


def cobertura(con):
    o = []
    for g in B.linhas(con, 'SELECT p.channel_id c, p.platform pl, COUNT(DISTINCT p.publication_id) pubs, SUM(p.destination_format="longo") longos FROM Publication p GROUP BY 1,2 ORDER BY 1,2'):
        for m in D.METRICAS[g['pl']]:
            q = B.linhas(con, 'SELECT s.observation_type t, COUNT(DISTINCT s.publication_id) n, MIN(s.captured_at_utc) a, MAX(s.captured_at_utc) b, SUM(s.metric_value=0) zeros, SUM(s.quality_flag LIKE "%vida_parcial%") parc FROM MetricSnapshot s JOIN Publication p USING(publication_id) WHERE p.channel_id=? AND p.platform=? AND s.metric_name=? AND s.superseded_by IS NULL GROUP BY 1', g['c'], g['pl'], m)
            for t in q or [dict(t='—', n=0, a=None, b=None, zeros=0, parc=0)]:
                o.append(dict(canal=g['c'], plataforma=g['pl'], metrica=m, nome=D.METRICAS[g['pl']][m]['nome'], observacao=t['t'], videos_com_dado=t['n'], videos_no_canal=g['pubs'], sem_dado=g['pubs'] - t['n'], zeros_reais=t['zeros'] or 0, vida_parcial=t['parc'] or 0, de=(t['a'] or '')[:10], ate=(t['b'] or '')[:10]))
        n = con.execute('SELECT COUNT(DISTINCT r.publication_id) FROM RetentionPoint r JOIN Publication p USING(publication_id) WHERE p.channel_id=? AND p.platform=?', (g['c'], g['pl'])).fetchone()[0]
        o.append(dict(canal=g['c'], plataforma=g['pl'], metrica='curva_de_retencao', nome='Retenção de público', observacao='curva', videos_com_dado=n, videos_no_canal=g['pubs'], sem_dado=g['pubs'] - n, zeros_reais=0, vida_parcial=0, de='', ate=''))
    return o


def cobertura_csv(con):
    c = cobertura(con); f = io.StringIO(); w = csv.DictWriter(f, list(c[0]) if c else ['canal']); w.writeheader(); w.writerows(c); return f.getvalue()


def cobertura_texto(con):
    o = []; ult = None
    for x in cobertura(con):
        k = (x['canal'], x['plataforma'])
        if k != ult: o.append(f'\n{x["canal"]} · {x["plataforma"]} · {x["videos_no_canal"]} publicações'); ult = k
        o.append(f'  {x["nome"][:38]:38s} {x["observacao"]:10s} com dado {x["videos_com_dado"]:3d}  sem {x["sem_dado"]:3d}  zeros reais {x["zeros_reais"]:3d}  {x["de"]} {x["ate"]}')
    p = con.execute('SELECT COUNT(*) FROM Unresolved WHERE resolved IS NULL').fetchone()[0]; return '\n'.join(o) + f'\n\npendências sem resolver: {p}'


def f(x, c=0): return 'sem dado' if x is None else f'{x:,.{c}f}'.replace(',', ' ').replace('.', ',')


def diagnostico_texto(con, canal, plat, janela):
    if janela != 'vida' and janela not in JANELAS: raise B.Recusado('JANELA', f'use vida ou {", ".join(JANELAS)}')
    c, r = quadro(con, canal, plat, janela); o = [f'{canal} · {plat} · janela {janela} · {len(c)} Shorts/Reels (vídeo longo fica fora)']
    for k, x in r.items():
        if x['n']: o.append(f'  {(D.METRICAS[plat].get(k) or {}).get("nome") or RAZOES[k][3]:44s} mediana {f(x["mediana"], 1):>9s}  meio {f(x["q1"], 1)} a {f(x["q3"], 1)}  n={x["n"]} sem dado={x["sem_dado"]}' + (f'  fora da faixa: {len(x["fora"])}' if x['fora'] else ''))
    for et, oq, alt in gargalo(c, r, plat): o.append(f'- {et}: {oq}. Outra explicação: {alt}.')
    if not any(x['n'] for x in r.values()): o.append('  Nenhum vídeo tem retrato nesta janela. Veja "perf.py cobertura".')
    return '\n'.join(o)
