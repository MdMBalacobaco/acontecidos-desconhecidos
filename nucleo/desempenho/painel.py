"""Painel offline num HTML só: nenhum pedido à rede, nenhum botão que produza ou publique. É um retrato; para atualizar, rode de novo."""
import datetime as dt, json, os
from . import base as B, definicoes as D, metricas as M, retencao as R

NOMES = dict(fisica='Física Sem Juízo', valdo='Sobrevivaldo', acontecidos='Acontecidos Desconhecidos', escolha='Fábrica de Escolhas')


def dados(con, pasta):
    o = dict(gerado=dt.datetime.now(dt.timezone.utc).strftime('%d/%m/%Y %H:%M UTC'), sintetico=bool(con.execute('SELECT COALESCE(MAX(synthetic),0) FROM Source').fetchone()[0]), grupos=[], metricas={}, consulta=D.CONSULTA)
    pares = [(x['c'], x['p']) for x in B.linhas(con, 'SELECT DISTINCT channel_id c, platform p FROM Publication ORDER BY platform DESC, channel_id')]
    for c, p in pares:
        g = dict(canal=c, nome=NOMES.get(c, c), plataforma=p, janelas={}, curvas=[])
        for j in ('vida', '7d', '72h', '24h'):
            v, r = M.quadro(con, c, p, j)
            g['janelas'][j] = dict(gargalo=M.gargalo(v, r, p), videos=[dict(id=x['publication_id'], t=x['title'], em=x['published_at_utc'][:10], d=x['duration_s'], fx=x['faixa'], m={**{k: y['valor'] for k, y in x['m'].items()}, **{k: y['valor'] for k, y in x['r'].items()}}, como=x['m']['views'].get('como') or x['m']['views'].get('motivo')) for x in v])
        for x in B.linhas(con, 'SELECT * FROM Publication WHERE channel_id=? AND platform=? AND publication_id IN (SELECT publication_id FROM RetentionPoint) ORDER BY published_at_utc', c, p):
            a = R.analisar(con, x); g['curvas'].append(dict(id=x['publication_id'], t=x['title'], d=x['duration_s'], c=[[round(k['n'] * 100, 1), k['p']] for k in a['curva']], b=[[round(k['n'] * 100, 1), round(k['p'], 1)] for k in a.get('base') or []], motivo=a['motivo'],
                               falas=[[round(t['ini'], 1), round(t['fim'], 1), t['fala'], t['zona'], t['entra'], t['sai']] for t in a['trechos']], piores=[dict(ini=t['ini'], fim=t['fim'], fala=t['fala'], q=t['queda'], h=R.hipoteses(t, None)) for t in R.piores(a)]))
        o['grupos'].append(g); o['metricas'].setdefault(p, {k: dict(n=v['nome'], u=v['unidade'], q=v['o_que'], s=v['situacao'], f=v['fonte']) for k, v in D.METRICAS[p].items()} | {k: dict(n=r[3][0].upper() + r[3][1:], u='taxa', q=f'{D.METRICAS[p][r[0]]["nome"]} ÷ {D.METRICAS[p][r[1]]["nome"]} × {r[2]}', s='conta nossa', f='') for k, r in M.RAZOES.items() if r[0] in D.METRICAS[p] and r[1] in D.METRICAS[p]})
    o['cobertura'] = [x for x in M.cobertura(con) if x['videos_com_dado'] or x['metrica'] == 'curva_de_retencao']
    o['experimentos'] = [dict(id=x['experiment_id'], canal=x['channel'], status=x['status'], p=json.loads(x['plan'])) for x in B.linhas(con, 'SELECT * FROM Experiment')]
    for n in ('executivo', 'producao'):   # escritos por gente ou pela esteira; o painel só mostra
        f = os.path.join(pasta, n + '.json'); o[n] = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else None
    return o


def gravar(con, arquivo, pasta=None):
    if B.repo_publico(os.path.dirname(os.path.abspath(arquivo))): raise B.Recusado('PASTA_PUBLICA', 'o painel tem dado privado; grave fora do repositório público')
    pasta = pasta or os.path.dirname(con.execute('PRAGMA database_list').fetchone()[2]); m = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'painel.html'), encoding='utf-8').read()
    j = json.dumps(dados(con, pasta), ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    with open(arquivo, 'w', encoding='utf-8') as f: f.write(m.replace('/*DADOS*/null', j))
