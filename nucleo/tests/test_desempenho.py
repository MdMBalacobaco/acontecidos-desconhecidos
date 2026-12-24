"""Desempenho: tudo com dado SINTÉTICO, em pasta temporária. Nenhum número daqui é de vídeo real."""
import datetime as dt, json, os, shutil, sys, tempfile, unittest, zipfile

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from desempenho import base as B, definicoes as D, experimento as X, importar as I, metricas as M, painel as P, retencao as R  # noqa: E402

CAB = ','.join(I.MODELO)


def linha(id='v1', met='views', val='1000', pub='2026-12-01T12:00:00Z', em='2026-12-04T12:00:00Z', dur='40', obs='acumulado', canal='fisica', plat='youtube', ini='', fim='', fuso='UTC', sint='sim'):
    q = lambda x: f'"{x}"' if ',' in x else x
    return ','.join(map(q, [canal, plat, id, pub, fuso, dur, em, obs, ini, fim, met, val, sint]))


class Base(unittest.TestCase):
    def setUp(self): self.d = tempfile.mkdtemp(); self.dados = os.path.join(self.d, 'dados'); self.con = B.abrir(self.dados)
    def tearDown(self): self.con.close(); shutil.rmtree(self.d)
    def arq(self, nome, t, cod='utf-8'):
        p = os.path.join(self.d, nome)
        with open(p, 'wb') as f: f.write(t.encode(cod))
        return p
    def modelo(self, *ls, nome='a.csv', cab=CAB, **k): return I.importar(self.con, self.dados, self.arq(nome, '\n'.join([cab, *ls])), 'youtube', 'fisica', **{'sintetico': True, **k})
    def recusa(self, code, f, *a, **k):
        with self.assertRaises(B.Recusado) as e: f(*a, **k)
        self.assertEqual(e.exception.code, code)
    def v(self, met='views', j='vida', id='v1'): return M.medida(self.con, f'fisica/youtube/{id}', met, j)
    def studio(self, tabela, grafico='Data,Conteúdo,Visualizações\n2026-12-01,v1,5\n2026-12-08,v1,3', canal='fisica', nome='Conteudo x', **k):
        p = os.path.join(self.d, nome); os.makedirs(p, exist_ok=True)
        for n, t in (('Dados da tabela.csv', tabela), ('Dados do gráfico.csv', grafico)):
            with open(os.path.join(p, n), 'w') as f: f.write(t)
        return I.importar(self.con, self.dados, p, 'youtube', canal, **{'sintetico': True, **k})
    def curva(self, tit='T_tulo_de_teste__shorts', pts=None, dia='2026-12-01', nome=None):
        p = os.path.join(self.d, f'Reten__o_de_p_blico_{dia}_2026-12-08_{tit}.zip')
        with zipfile.ZipFile(p, 'w') as z: z.writestr('Todos.csv', 'Posição no vídeo (%),Retenção absoluta de público (%)\n' + '\n'.join(f'{a},{b}' for a, b in (pts or [(i, 120 - i) for i in range(100)])))
        return I.importar(self.con, self.dados, p, 'youtube', 'fisica', sintetico=True)


TAB = 'Conteúdo,Título do vídeo,Horário de publicação do vídeo,Duração,Visualizações,Inscritos\nTotal,,,,{t},\nv1,Título de teste #shorts,"Dec 1, 2026",{d},{v},{i}'


class Importacao(Base):
    def test_repetir_nao_duplica(self):
        a = self.modelo(linha()); b = self.modelo(linha()); self.assertEqual((a['novos'], b['novos']), (1, 0)); c = self.modelo(linha(), '# outra origem, mesmo dado', nome='b.csv'); self.assertEqual((c['novos'], c['iguais']), (0, 1))
        self.assertEqual(self.con.execute('SELECT COUNT(*) FROM MetricSnapshot').fetchone()[0], 1)
    def test_correcao_vira_versao(self):
        self.modelo(linha()); r = self.modelo(linha(val='1100'), nome='b.csv'); self.assertEqual(r['corrigidos'], 1); self.assertEqual(self.v()['valor'], 1100)
        self.assertEqual([x['version'] for x in B.linhas(self.con, 'SELECT version FROM MetricSnapshot ORDER BY 1')], [1, 2])
    def test_origem_guardada_com_hash(self):
        r = self.modelo(linha()); s = B.linhas(self.con, 'SELECT * FROM Source')[0]; self.assertEqual(s['source_sha'], r['fontes'][0]); self.assertEqual(I.sha(open(os.path.join(self.dados, s['stored_path']), 'rb').read()), s['source_sha'])
    def test_simulado_nao_grava(self):
        r = self.modelo(linha(), seco=True); self.assertEqual(r['novos'], 1); self.assertEqual(self.con.execute('SELECT COUNT(*) FROM Source').fetchone()[0], 0); self.assertFalse(os.path.exists(os.path.join(self.dados, 'fontes')))
    def test_decimal(self):
        self.assertEqual(I.numero('1.234,5', I.locale(['1.234,5'])), 1234.5); self.assertEqual(I.numero('1,234.5', I.locale(['1,234.5'])), 1234.5); self.assertIsNone(I.locale(['1.234'])); self.assertEqual(I.locale(['1.0769', '58.61']), 'int')
        self.assertEqual(I.locale(['1.234', '3,5']), 'br'); self.recusa('DECIMAL_MISTURADO', I.locale, ['3,5', '3.5']); self.recusa('DECIMAL_AMBIGUO', self.modelo, linha(val='1.234')); self.assertEqual(I.numero('0:01:07', 'int'), 67)
    def test_csv_brasileiro(self):
        ls = [CAB.replace(',', ';'), linha(val='X', met='pct_media').replace(',', ';').replace('X', '58,6'), linha(val='X').replace(',', ';').replace('X', '1.234')]
        p = self.arq('br.csv', '\n'.join(ls), 'cp1252'); I.importar(self.con, self.dados, p, 'youtube', 'fisica', sintetico=True); self.assertEqual((self.v()['valor'], self.v('pct_media')['valor']), (1234, 58.6))
    def test_vazio_nao_e_zero(self):
        r = self.modelo(linha(val=''), linha(met='inscritos', val='0')); self.assertEqual(r['nulos'], 1); self.assertEqual(self.v()['valor'], None); self.assertEqual(self.v()['motivo'], 'não coletado'); self.assertEqual(self.v('inscritos')['valor'], 0)
    def test_datas(self):
        self.assertEqual(I.data('Dec 6, 2026'), dt.date(2026, 12, 6)); self.assertEqual(I.data('6 de dez. de 2026'), dt.date(2026, 12, 6)); self.assertEqual(I.data('25/12/2026'), dt.date(2026, 12, 25)); self.recusa('DATA_AMBIGUA', I.data, '06/12/2026')
        r = self.modelo(linha(pub='2026-13-45')); self.assertEqual((r['pendentes'], r['novos']), (1, 0))
    def test_fuso(self): self.assertEqual(I.quando('2026-12-01T16:00:00', 'America/Sao_Paulo')[0].hour, 19); self.assertEqual(I.quando('2026-12-01')[1], 'dia')
    def test_coluna_ausente(self):
        self.recusa('COLUNA_AUSENTE', self.modelo, 'x', cab='canal,plataforma'); self.recusa('COLUNA_AUSENTE', self.studio, 'Título,Visualizações\na,1'); self.assertEqual(self.con.execute('SELECT COUNT(*) FROM Source').fetchone()[0], 0)
    def test_recusa_desfaz_tudo(self):
        self.recusa('METRICA_DESCONHECIDA', self.modelo, linha(), linha(met='carisma')); self.assertEqual(self.con.execute('SELECT COUNT(*) FROM Publication').fetchone()[0], 0); self.assertFalse(any(f for _d, _s, f in os.walk(os.path.join(self.dados, 'fontes'))))
    def test_studio(self):
        r = self.studio(TAB.format(t=2000, d=40, v=2000, i='')); self.assertEqual(self.v()['valor'], 2000); self.assertEqual(r['nulos'], 1); self.assertEqual(self.v('inscritos')['valor'], None)
        self.assertEqual(self.con.execute('SELECT COUNT(*) FROM Publication').fetchone()[0], 1)   # "Total" não é vídeo
    def test_linha_repetida(self): self.assertEqual(self.studio(TAB.format(t=1, d=40, v=2000, i=1) + '\nv1,De novo,"Dec 1, 2026",40,9,9')['pendentes'], 1); self.assertEqual(self.v()['valor'], 2000)
    def test_longo_fica_separado(self):
        self.studio(TAB.format(t=1, d=40, v=2000, i=1) + '\nv2,Longo,"Dec 1, 2026",487,30,0'); self.assertEqual([x['remote_post_id'] for x in M.publicacoes(self.con, 'fisica', 'youtube')], ['v1']); self.assertEqual(M.quadro(self.con, 'fisica', 'youtube')[1]['views']['n'], 1)
    def test_conta_errada(self):
        self.studio(TAB.format(t=1, d=40, v=2000, i=1)); self.recusa('CONTA_ERRADA', self.studio, TAB.format(t=1, d=40, v=2001, i=1), canal='valdo', nome='Conteudo y'); self.recusa('CONTA_ERRADA', self.modelo, linha(canal='valdo'))
        self.recusa('CONTA_NAO_CONFIRMADA', self.studio, TAB.format(t=1, d=40, v=1, i=1).replace('v1', 'v9'), nome='Conteudo z'); self.studio(TAB.format(t=1, d=40, v=1, i=1).replace('v1', 'v9'), nome='Conteudo z', conta_ok='conferi no Studio')
    def test_id_desconhecido_vai_para_fila(self):
        p = os.path.join(self.d, 'yt'); os.makedirs(p); json.dump(dict(coletado_em='2026-12-05T12:00:00+00:00', videos=dict(v1=dict(titulo='t', publicado_em='2026-12-01T12:00:00Z', duracao_s=40, views=10, curtidas=0, comentarios=None, video=None))), open(os.path.join(p, 'videos.json'), 'w'))
        open(os.path.join(p, 'historico.jsonl'), 'w').write(json.dumps(dict(data='2026-12-04', youtube_id='zz', views=3)) + '\n'); r = I.importar(self.con, self.dados, p, 'youtube', 'fisica', sintetico=True); self.assertEqual(r['pendentes'], 1); self.assertEqual(self.v('comentarios')['valor'], None); self.assertEqual(self.v('curtidas')['valor'], 0)
    def test_sintetico_nao_mistura(self):
        self.recusa('SINTETICO_SEM_MARCA', self.modelo, linha(), sintetico=False); self.modelo(linha()); self.recusa('SINTETICO_MISTURADO', self.modelo, linha(id='v2', sint='nao'), sintetico=False)
    def test_valor_impossivel(self): self.assertEqual(self.modelo(linha(met='continuaram_pct', val='130'), linha(met='pct_media', val='102'))['pendentes'], 1); self.assertEqual(self.v('pct_media')['valor'], 102)


class Definicoes(Base):
    def test_mudanca_de_regra(self):
        self.assertEqual(D.definicao('youtube', 'views', '2026-11-10', '2026-12-08'), ('youtube.views.misto-2026-08-27/2026-11-16-coexibicao', True)); self.assertFalse(D.definicao('youtube', 'views', '2026-12-01', '2026-12-08')[1])
        self.modelo(linha(pub='2026-11-01T12:00:00Z', em='2026-12-04T12:00:00Z')); self.assertIn('definicao_mudou', self.v()['flags'])
    def test_toda_metrica_tem_fonte(self):
        for p, ms in D.METRICAS.items():
            for k, x in ms.items(): self.assertTrue(x['fonte'].startswith('https://') and x['o_que'] and x['unidade'], (p, k))
    def test_plataformas_separadas(self):
        self.modelo(linha()); self.con.execute("INSERT INTO Publication(publication_id,channel_id,platform,remote_post_id,destination_format) VALUES('fisica/instagram/a','fisica','instagram','a','short')"); self.assertEqual(len(M.coorte(self.con, 'fisica', 'instagram')), 1); self.assertEqual(len(M.coorte(self.con, 'fisica', 'youtube')), 1)


class Contas(Base):
    def test_razao(self): self.assertEqual(M.razao(3, 1500, 1000), (2.0, None)); self.assertEqual(M.razao(3, 0), (None, 'denominador zero')); self.assertIsNone(M.razao(None, 10)[0]); self.assertIsNone(M.razao(1, None)[0]); self.assertEqual(M.razao(0, 10)[0], 0)
    def test_resumo_a_mao(self):
        r = M.resumo([1000, 1100, 1200, 1300, 24000, None]); self.assertEqual((r['n'], r['sem_dado'], r['mediana'], r['q1'], r['q3'], r['fora']), (5, 1, 1200, 1100, 1300, [24000])); self.assertEqual(M.ponderada([(1, 100), (1, 900), (None, 5)]), (.002, 2))
    def test_nao_soma_acumulado(self):
        self.modelo(linha(val='700', em='2026-12-02T12:00:00Z'), linha(val='1000')); self.assertEqual(self.v()['valor'], 1000); self.assertEqual(self.v(j='24h')['valor'], 700); self.assertEqual(self.v(j='72h')['valor'], 1000); self.assertEqual(self.v(j='7d')['valor'], None)
    def test_acumulado_que_diminuiu(self): self.modelo(linha(val='1000', em='2026-12-05T12:00:00Z'), linha(val='990', em='2026-12-06T12:00:00Z')); self.assertIn('acumulado_diminuiu', self.v()['flags']); self.assertEqual(self.v()['valor'], 990)
    def test_soma_de_dias(self):
        d = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']; ls = [linha(met='engaged_views', val=str(10 * (i + 1)), obs='dia', ini=x, fim=x, em=x + 'T23:00:00Z') for i, x in enumerate(d)]
        self.modelo(*ls[:3]); self.assertIsNone(self.v('engaged_views', '72h')['valor']); self.modelo(*ls, nome='b.csv'); self.assertEqual(self.v('engaged_views', '72h')['valor'], 100)
    def test_video_novo_fora(self): self.modelo(linha(em='2026-12-01T18:00:00Z')); self.assertIsNone(self.v()['valor'])
    def test_datas_diferentes_nao_dividem(self):
        self.modelo(linha(), linha(met='inscritos', val='3', em='2026-12-09T12:00:00Z')); self.assertIsNone(M.coorte(self.con, 'fisica', 'youtube')[0]['r']['inscritos_por_mil']['valor'])
    def test_associacao(self): c = [dict(a=i, b=i * i) for i in range(12)]; self.assertAlmostEqual(M.associacao(c, lambda x: x['a'], lambda x: x['b'])[0], 1); self.assertIsNone(M.associacao(c[:5], lambda x: x['a'], lambda x: x['b'])[0])


class Curvas(Base):
    def setUp(self):
        super().setUp(); self.studio(TAB.format(t=1, d=40, v=2000, i=1)); self.fal = R.falas
    def tearDown(self): R.falas = self.fal; super().tearDown()
    def ligar(self, fs): self.con.execute("UPDATE Publication SET episode_id='fisica/x'"); R.falas = lambda c, i: fs; return R.analisar(self.con, R.achar(self.con, 'fisica/youtube/v1')[0])
    def test_casa_por_titulo_e_data(self): self.assertEqual(self.curva()['pontos'], 100); self.assertEqual(self.curva()['pontos'], 0)
    def test_titulo_igual_data_outra(self): self.assertEqual(self.curva(dia='2026-12-05')['pendentes'], 1); self.assertEqual(self.con.execute('SELECT COUNT(*) FROM RetentionPoint').fetchone()[0], 0)
    def test_titulo_outro(self): self.assertEqual(self.curva('Outro_video')['pendentes'], 1)
    def test_ausente(self): r = self.ligar([(0, 3, 'a.'), (3, 39, 'b.')]); self.assertEqual((r['curva'], r['trechos']), ([], [])); self.assertIn('sem curva', r['motivo'])
    def test_parcial_nao_inventa(self): self.curva(pts=[(i, 100) for i in range(50)]); r = self.ligar([(0, 3, 'a.'), (30, 39, 'b.')]); self.assertIsNone(r['trechos'][1]['queda']); self.assertIsNone(R.em(r['curva'], .9))
    def test_ponto_fora(self): self.assertEqual(self.curva(pts=[(0, 100), (140, 3)])['pendentes'], 1)
    def test_duracao_diferente_nao_liga(self): self.curva(); r = self.ligar([(0, 3, 'a.'), (3, 52, 'b.')]); self.assertEqual(r['trechos'], []); self.assertIn('outra versão', r['motivo'])
    def test_conta_da_queda(self): self.curva(); r = self.ligar([(0, 4, 'a.'), (4, 39, 'b.')]); self.assertAlmostEqual(r['trechos'][0]['queda'], 10); self.assertAlmostEqual(r['trechos'][0]['por_s'], 2.5); self.assertEqual(R.piores(r), [])   # sem base do canal não há "pior que o normal"
    def test_laco_passa_de_100(self): self.curva(); self.assertEqual(R.curva(self.con, 'fisica/youtube/v1')[0]['p'], 120)


def plano(**k): return {**dict(id='t1', canal='fisica', plataforma='youtube', formato='x', observacao='o', variavel='v', variantes=[dict(nome='A', o_que='a'), dict(nome='B', o_que='b')], metrica='views', guardrails=['ciência'], janela='72h', controlar=['duração'], n_por_variante=6, criterio='c', confundidores=['z'], esperado='e', status='proposto'), **k}


class Experimentos(Base):
    def test_plano_incompleto(self): self.recusa('PLANO_INCOMPLETO', X.planejar, self.con, plano(metrica='')); self.recusa('PLANO_INCOMPLETO', X.planejar, self.con, plano(n_por_variante=2)); self.recusa('PLANO_INCOMPLETO', X.planejar, self.con, plano(metrica='carisma'))
    def test_poucos_dados(self): self.assertEqual(X.comparar([1, 2, 3], [100, 200, 300], 1)['recomendacao'], 'testar novamente')
    def test_viral_nao_decide(self): self.assertEqual(X.comparar([10, 11, 12, 13, 14, 15], [9, 10, 11, 14, 15, 900], 1)['recomendacao'], 'testar novamente')
    def test_diferenca_clara(self): a, b = [10, 11, 12, 13, 14, 15], [30, 31, 32, 33, 34, 35]; self.assertEqual(X.comparar(a, b, 5)['recomendacao'], 'manter'); self.assertEqual(X.comparar(b, a, 5)['recomendacao'], 'descontinuar'); self.assertEqual(X.comparar(a, b, 50)['recomendacao'], 'ajustar')
    def test_avaliar(self):
        ls = [linha(id=f'{v}{i}', val=str(b + i)) for v, b in (('a', 1000), ('b', 2000)) for i in range(6)]; self.modelo(*ls); pub = {k: [f'fisica/youtube/{k.lower()}{i}' for i in range(6)] for k in 'AB'}
        X.planejar(self.con, plano(publicacoes=pub, minimo_util=100)); r = X.avaliar(self.con, 't1'); self.assertEqual((r['recomendacao'], r['diferenca']), ('manter', 1000)); self.assertIn('o dono', r['quem_decide']); self.assertIsNone(self.con.execute('SELECT outcome FROM Experiment').fetchone()[0])
        X.planejar(self.con, plano(id='t2', publicacoes=pub, minimo_util=100, guardrails=[dict(nome='ciência', quebrou=True)])); self.assertEqual(X.avaliar(self.con, 't2')['recomendacao'], 'ajustar')
    def test_video_de_outro_canal(self): X.planejar(self.con, plano(publicacoes=dict(A=['valdo/youtube/x'], B=[]))); self.recusa('PUBLICACAO_DE_FORA', X.avaliar, self.con, 't1')
    def test_hipotese_nao_muda_depois(self): X.planejar(self.con, plano(status='em_andamento')); self.recusa('PLANO_JA_COMECOU', X.planejar, self.con, plano(status='em_andamento', metrica='pct_media'))
    def test_faixa_de_duracao_decidida_antes(self):
        """Vídeo fora da faixa não entra na conta principal; aparece só na de conferência."""
        ls = [linha(id=f'{v}{i}', val=str(b + i), dur='40') for v, b in (('a', 1000), ('b', 2000)) for i in range(6)] + [linha(id='longo', val='90000', dur='53.2')]; self.modelo(*ls); pub = {k: [f'fisica/youtube/{k.lower()}{i}' for i in range(6)] for k in 'AB'}; pub['A'].append('fisica/youtube/longo')
        X.planejar(self.con, plano(publicacoes=pub, minimo_util=100, coorte=dict(duracao_s=[37, 48]))); r = X.avaliar(self.con, 't1'); self.assertEqual((r['n_a'], r['diferenca'], r['sensibilidade']['n_a']), (6, 1000, 7)); self.assertIn('fora da faixa', r['fora_da_conta']['fisica/youtube/longo'])
        X.planejar(self.con, plano(id='t3', publicacoes=dict(pub, A=pub['A'][1:]), minimo_util=100, coorte=dict(duracao_s=[37, 48]))); self.assertEqual(X.avaliar(self.con, 't3')['recomendacao'], 'testar novamente')
        self.recusa('PLANO_INCOMPLETO', X.planejar, self.con, plano(coorte=dict(duracao_s=[48, 37])))
    def test_medidas_por_plataforma(self):
        ok = dict(youtube=dict(principal='views', apoio=['comentarios_por_mil', 'com_historia'], a_mao=dict(com_historia='x')), instagram=dict(principal='compart_por_mil')); X.planejar(self.con, plano(medidas=ok, nao_confirma=['envio']))
        self.recusa('PLANO_INCOMPLETO', X.planejar, self.con, plano(medidas=dict(youtube=dict(principal='curtidas')))); self.recusa('PLANO_INCOMPLETO', X.planejar, self.con, plano(medidas=dict(ok, instagram=dict(principal='inventada'))))
    def test_aprovado_precisa_de_prova(self): self.recusa('PLANO_INCOMPLETO', X.planejar, self.con, plano(status='aprovado_pelo_dono')); X.planejar(self.con, plano(status='aprovado_pelo_dono', autorizacao=dict(prova='FIXTURE')))
    def test_sorteio_equilibrado(self):
        a = X.atribuir(list('abcdefgh'), ['A', 'B'], 7); self.assertEqual(a, X.atribuir(list('abcdefgh'), ['A', 'B'], 7)); self.assertEqual([x['variante'] for x in a].count('A'), 4); self.assertTrue(all({a[i]['variante'], a[i + 1]['variante']} == {'A', 'B'} for i in range(0, 8, 2)))


class Apoio(Base):
    def test_modelo_importa_e_e_sintetico(self):
        p = self.arq('modelo.csv', I.modelo_csv()); self.recusa('SINTETICO_SEM_MARCA', I.importar, self.con, self.dados, p, 'youtube', 'exemplo'); r = I.importar(self.con, self.dados, p, 'youtube', 'exemplo', sintetico=True); self.assertEqual((r['novos'], r['nulos'], r['pendentes']), (5, 1, 0)); self.assertEqual(M.medida(self.con, 'exemplo/youtube/VIDEO_DE_EXEMPLO', 'pct_media', '72h')['valor'], 61.2)
    def test_dicionario_tem_tudo(self): t = D.dicionario(); self.assertTrue(all(f'`{k}`' in t for ms in D.METRICAS.values() for k in ms)); self.assertIn('2026-11-16', t)
    def test_voto_nao_vira_numero(self):
        r = os.path.join(self.d, 'fab'); os.makedirs(r + '/editorial')
        with open(r + '/canal.json', 'w') as f: json.dump(dict(canal='fisica'), f)
        with open(r + '/editorial/decisoes.json', 'w') as f: json.dump(dict(decisoes=[dict(em='2026-01-01', tipo='roteiro', alvo='x', decisao='aprovar', por='dono', prova='FIXTURE', notas=dict(humor=3))]), f)
        antes = I.sha(open(r + '/editorial/decisoes.json', 'rb').read())
        self.assertIn('1 decis', I.votos(self.con, r)); self.assertEqual(I.sha(open(r + '/editorial/decisoes.json', 'rb').read()), antes); self.assertIn('0 decis', I.votos(self.con, r)); self.assertEqual(self.con.execute('SELECT COUNT(*) FROM MetricSnapshot').fetchone()[0], 0)


class Privacidade(Base):
    def publico(self): p = os.path.join(self.d, 'repo'); os.makedirs(os.path.join(p, 'metricas', 'youtube')); json.dump(dict(canal='x', publico=True), open(os.path.join(p, 'canal.json'), 'w')); return p
    def test_base_em_repo_publico(self): self.recusa('PASTA_PUBLICA', B.abrir, os.path.join(self.publico(), "dados"))
    def test_painel_em_repo_publico(self): self.recusa('PASTA_PUBLICA', P.gravar, self.con, os.path.join(self.publico(), 'p.html'))
    def test_fonte_publica_com_analytics(self):
        p = os.path.join(self.publico(), 'metricas', 'youtube'); json.dump(dict(coletado_em='2026-12-05T12:00:00+00:00', videos=dict(v1=dict(titulo='t', publicado_em='2026-12-01T12:00:00Z', duracao_s=40, views=1, analytics=dict(averageViewPercentage=60)))), open(os.path.join(p, 'videos.json'), 'w')); self.recusa('FONTE_PUBLICA_COM_DADO_PRIVADO', I.importar, self.con, self.dados, p, 'youtube', 'fisica', sintetico=True)
    def test_painel_marca_sintetico_e_nao_chama_rede(self):
        self.modelo(linha()); p = os.path.join(self.d, 'p.html'); P.gravar(self.con, p); t = open(p, encoding='utf-8').read(); self.assertIn('"sintetico":true', t); self.assertNotIn('/*DADOS*/null', t)
        for x in ('fetch(', 'XMLHttpRequest', '<script src', '<link', 'innerHTML', '<form'): self.assertNotIn(x, t)
    def test_codigo_sem_dado_real(self):
        d = os.path.dirname(os.path.abspath(B.__file__)); fs = [f for f in os.listdir(d) if os.path.isfile(os.path.join(d, f))]; self.assertTrue(all(f.endswith(('.py', '.html')) for f in fs), fs)
    def test_trava_do_repositorio_publico(self):
        import importlib.util, subprocess
        s = importlib.util.spec_from_file_location('vp', os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools', 'verificar_publico.py')); V = importlib.util.module_from_spec(s); s.loader.exec_module(V)
        r = self.publico(); subprocess.run(['git', 'init', '-q', r], check=True); self.assertEqual(V.verificar(r), []); os.makedirs(r + '/x')
        for n, t in (('x/perf.sqlite', ''), ('x/Dados da tabela.csv', ''), ('x/qualquer.csv', 'Conteúdo,Inscritos\n'), ('x/PAINEL_DESEMPENHO.html', '')):
            with open(os.path.join(r, n), 'w') as f: f.write(t)
        with open(r + '/x/catalogo.csv', 'w') as f: f.write('arquivo,licenca\n')
        self.assertEqual(len(V.verificar(r)), 4)
    def test_nao_publica(self):
        d = os.path.dirname(os.path.abspath(B.__file__))
        for f in os.listdir(d):
            if f.endswith('.py'): t = open(os.path.join(d, f), encoding='utf-8').read(); [self.assertNotIn(x, t) for x in ('urllib', 'requests', 'http.client', 'subprocess', 'registrar(', 'perfil.json')]   # lê votos, nunca registra decisão


if __name__ == '__main__': unittest.main()
