"""Testes do núcleo (só biblioteca padrão): python3 -m unittest discover -s nucleo/tests -v

Rodam no sfx-central e dentro de cada fábrica. Na fábrica, também validam o canal.json real.
"""
import contextlib, datetime as dt, io, json, os, shutil, subprocess, sys, tempfile, unittest

AQUI = os.path.dirname(os.path.abspath(__file__))
NUCLEO = os.path.dirname(AQUI)
TOOLS = os.path.join(NUCLEO, 'tools')
sys.path.insert(0, TOOLS)
import avaliacao as A  # noqa: E402
import canal as C  # noqa: E402
import coletar_youtube as Y  # noqa: E402
import comentarios as K  # noqa: E402
import registro as R  # noqa: E402
import relatorio as RE  # noqa: E402
import verificar_nucleo as V  # noqa: E402


def _ler_json(p):
    with open(p, encoding='utf-8') as f: return json.load(f)


CFG = _ler_json(os.path.join(AQUI, 'dados', 'canal_teste.json'))


def gravar(p, obj):
    with open(p, 'w', encoding='utf-8') as f:
        f.write(obj if isinstance(obj, str) else json.dumps(obj))


def repo_falso(cfg=CFG, estado=None, episodios=('ep01', 'ep02', 'ep03')):
    d = tempfile.mkdtemp()
    gravar(os.path.join(d, 'canal.json'), cfg)
    os.makedirs(os.path.join(d, 'pub'))
    gravar(os.path.join(d, 'pub', 'estado.json'),
           estado or {'ep01': {'youtube': {'id': 'AAAAAAAAAA1', 'quando': '2026-12-01T10:00:00-03:00'}},
                      'ep02': {'youtube': {'url': 'https://youtube.com/shorts/AAAAAAAAAA2', 'quando': '2026-12-02T10:00:00-03:00'}}})
    for e in episodios:
        os.makedirs(os.path.join(d, 'eps', e)); gravar(os.path.join(d, 'eps', e, 'episode.json'), '{}')
    return d


class Lint(unittest.TestCase):
    def rodar(self, texto, *extra):
        f = tempfile.NamedTemporaryFile('w', suffix='.txt', delete=False, encoding='utf-8'); f.write(texto); f.close()
        p = subprocess.run([sys.executable, '-I', os.path.join(TOOLS, 'lint_roteiro.py'), f.name, '--canal', 'escolha', *extra],
                           capture_output=True, text=True)
        return p.returncode, p.stdout

    def test_duracao_e_so_informativa_e_densidade_nunca_bloqueia(self):
        frase = 'Esta frase longa existe só para encher o roteiro de palavras demais sem nenhuma pausa. {dado}\n'
        rc, out = self.rodar('Você ganha um dragão ou um robô? {surpresa}\n' + frase * 12 + 'Qual você escolhe? Dragão ou robô?')
        self.assertIn('[INFO] R7 duração (informativa)', out)
        self.assertIn('R8 densidade (diagnóstico)', out)
        self.assertNotIn('[FAIL] R8', out); self.assertNotIn('[WARN] R7', out)

    def test_falha_de_estrutura_continua_bloqueando(self):
        rc, out = self.rodar('Você prefere voar ou ficar invisível? {surpresa}\n' + 'Explicação sem recompensa nenhuma aqui agora.\n' * 6 +
                             'Qual você escolhe?')
        self.assertEqual(rc, 1, out)


class Canal(unittest.TestCase):
    def test_canal_de_teste_valido(self):
        self.assertEqual(C.erros(CFG), [])

    def test_erros_de_configuracao(self):
        ruim = json.loads(json.dumps(CFG))
        ruim['formatos']['principal_a']['papel'] = 'experimental'; ruim['formatos']['exp_b']['proporcao_inicial'] = 0.9
        e = C.erros(ruim)
        self.assertTrue(any('nenhum formato principal' in x for x in e)); self.assertTrue(any('somam' in x for x in e))

    def test_formato_proibido_e_legado(self):
        self.assertFalse(C.formato_valido(CFG, 'duas_ruins')[0])
        self.assertFalse(C.formato_valido(CFG, 'legado')[0])
        self.assertTrue(C.formato_valido(CFG, 'legado', para_novo_video=False)[0])

    @unittest.skipUnless(os.path.exists(os.path.join(os.path.dirname(NUCLEO), 'canal.json')), 'fora de uma fábrica')
    def test_canal_json_real_da_fabrica(self):
        cfg = C.carregar(os.path.join(os.path.dirname(NUCLEO), 'canal.json'))
        self.assertEqual(C.erros(cfg), [])


class Registro(unittest.TestCase):
    def setUp(self): self.d = repo_falso()
    def tearDown(self): shutil.rmtree(self.d)

    def test_registra_e_rejeita(self):
        R.registrar_formato(self.d, CFG, 'ep03', 'principal_a')
        self.assertEqual(R.ler(self.d)['videos']['ep03']['formato'], 'principal_a')
        for args in [('ep03', 'duas_ruins'), ('ep03', 'legado'), ('ep03', 'nao_existe')]:
            with self.assertRaises(ValueError): R.registrar_formato(self.d, CFG, *args)
        with self.assertRaises(ValueError): R.registrar_formato(self.d, CFG, 'ep03', 'exp_b', variante='A')

    def test_experimento_e_verificacao(self):
        d = R.ler(self.d); d['experimentos']['gancho'] = {'variantes': ['A', 'B'], 'status': 'ativo', 'hipotese': 'h', 'variavel': 'v', 'metrica': 'm'}
        R.gravar(self.d, d)
        R.registrar_formato(self.d, CFG, 'ep03', 'exp_b', variante='B', experimento='gancho')
        with self.assertRaises(ValueError): R.registrar_formato(self.d, CFG, 'ep03', 'exp_b', variante='C', experimento='gancho')
        erros, avisos = R.verificar(self.d, CFG)
        self.assertEqual(erros, []); self.assertEqual(avisos, [])

    def test_publicado_manual_conta_como_publicado(self):
        import publicacao as P
        d = repo_falso(estado={'ep01': {'youtube': {'status': 'publicado_manual', 'url': None}}})
        self.assertTrue(next(v for v in P.videos(CFG, d) if v['id'] == 'ep01')['publicado_youtube']); shutil.rmtree(d)

    def test_formato_no_arquivo_do_episodio_e_conferido(self):
        d = repo_falso(); gravar(os.path.join(d, 'eps', 'ep03', 'episode.json'), {'titulo': 'T', 'formato': 'v2', 'fmt_nucleo': 'exp_b'})
        R.registrar_formato(d, CFG, 'ep03', 'principal_a')
        self.assertEqual(R.verificar(d, CFG)[0], [])  # sem campo_formato configurado, "formato" do episódio é ignorado
        cfg = json.loads(json.dumps(CFG)); cfg['publicacao']['lista']['campo_formato'] = 'fmt_nucleo'
        self.assertTrue(any('difere do registro' in e for e in R.verificar(d, cfg)[0])); shutil.rmtree(d)

    def test_pendente_sem_formato_vira_aviso(self):
        erros, avisos = R.verificar(self.d, CFG)
        self.assertEqual(erros, []); self.assertTrue(any('ep03' in a for a in avisos))


def avaliacao_boa():
    notas = {c: {'nota': 6, 'justificativa': f'Justificativa específica do critério {c} com detalhe suficiente.'}
             for c in C.CRITERIOS_BASE + [C.CRITERIO_ESPECIAL, 'equilibrio']}
    ideia = lambda i: {'id': i, 'titulo': i, 'formato': 'principal_a', 'notas': notas, 'riscos': 'pode ser confuso',
                       'diagnostico': 'Ideia com conflito claro entre duas vontades, mas o gancho visual ainda é genérico.'}
    return {'ideias': [ideia('a'), ideia('b')], 'escolhida': 'a', 'aprendizados_consultados': ['APRENDIZADOS.md'],
            'motivo': 'A tem identificação social mais forte e o B repete um dilema recente do canal.'}


class Avaliacao(unittest.TestCase):
    def test_ideia_completa_passa(self):
        erros, avisos, totais = A.checar_ideia(avaliacao_boa(), CFG)
        self.assertEqual(erros, []); self.assertEqual(len(totais), 2)

    def test_ideia_incompleta_e_inflada(self):
        av = avaliacao_boa(); del av['ideias'][1]
        del av['ideias'][0]['notas']['clareza']
        for x in av['ideias'][0]['notas'].values(): x['nota'] = 9
        erros, avisos, _ = A.checar_ideia(av, CFG)
        self.assertTrue(any('2 ideias' in e for e in erros)); self.assertTrue(any('clareza' in e for e in erros))
        self.assertTrue(any('inflada' in a for a in avisos))

    def test_alerta_de_criterio_extra(self):
        av = avaliacao_boa(); av['ideias'][0]['notas']['equilibrio']['nota'] = 2
        _, avisos, _ = A.checar_ideia(av, CFG)
        self.assertTrue(any('equilibrio' in a for a in avisos))

    def test_roteiro_com_falha_grave_bloqueia(self):
        av = A.modelo('roteiro', CFG); av['formato'] = 'principal_a'; av['diagnostico'] = 'x' * 90
        av['checklist']['final_entrega'] = {'estado': 'falha', 'comentario': 'o final não responde à pergunta do gancho'}
        erros, _ = A.checar_roteiro(av, CFG)
        self.assertTrue(any('FALHA GRAVE' in e for e in erros))
        av['checklist']['final_entrega'] = {'estado': 'ok'}
        self.assertEqual(A.checar_roteiro(av, CFG)[0], [])


class Comentarios(unittest.TestCase):
    def test_classificacao(self):
        casos = {'Faz um vídeo sobre a guerra do balde!': 'sugestao', 'Eu escolheria a geladeira': 'posicionamento',
                 '@joao olha isso kkkkk': 'marcacao', 'Isso não é bem assim, na verdade foi em 1920': 'discordancia',
                 'voz de IA chata': 'critica', 'Como ele sobreviveu?': 'pergunta', 'Quero mais vídeos!': 'quer_mais'}
        for t, cat in casos.items(): self.assertIn(cat, K.classificar(t), t)
        self.assertEqual(K.classificar('ok'), ['outros'])


class Coleta(unittest.TestCase):
    def setUp(self):
        self.d = repo_falso(); self.saida = os.path.join(self.d, 'metricas', 'youtube')
        self.env = dict(os.environ); os.environ.update({'TST_YT_CLIENT_ID': 'c', 'TST_YT_CLIENT_SECRET': 's', 'TST_YT_REFRESH_TOKEN': 'r'})
        self.orig = Y.http

    def tearDown(self):
        Y.http = self.orig; os.environ.clear(); os.environ.update(self.env); shutil.rmtree(self.d)

    def falso(self, escopos, token_ok=True):
        hoje = dt.date.today()
        def http(metodo, url, params=None, form=None, token=None):
            params = params or {}
            if url == Y.URL['token']: return (200, {'access_token': 'tok'}) if token_ok else (400, {'error': 'invalid_grant'})
            if url == Y.URL['tokeninfo']: return 200, {'scope': ' '.join(escopos)}
            if url.endswith('/channels'):
                return 200, {'items': [{'id': 'UC1', 'snippet': {'title': 'Canal'}, 'statistics': {'subscriberCount': '42', 'viewCount': '9000', 'videoCount': '3'},
                                        'contentDetails': {'relatedPlaylists': {'uploads': 'UU1'}}}]}
            if url.endswith('/playlistItems'):
                return 200, {'items': [{'contentDetails': {'videoId': v}} for v in ('AAAAAAAAAA1', 'AAAAAAAAAA2', 'AAAAAAAAAA3')]}
            if url.endswith('/videos'):
                pub = (hoje - dt.timedelta(days=10)).isoformat() + 'T12:00:00Z'
                return 200, {'items': [{'id': v, 'snippet': {'title': f'Vídeo {v[-1]}', 'publishedAt': pub}, 'contentDetails': {'duration': 'PT45S'},
                                        'statistics': {'viewCount': str(1000 * int(v[-1])), 'likeCount': '30', 'commentCount': '2'}} for v in params['id'].split(',')]}
            if url.endswith('/commentThreads'):
                return 200, {'items': [{'snippet': {'totalReplyCount': 0, 'topLevelComment': {'snippet': {'textOriginal': 'Faz um vídeo sobre pombos', 'likeCount': 3,
                                        'publishedAt': '2026-12-10T00:00:00Z', 'authorChannelId': {'value': 'UCx'}}}}}]}
            if url == Y.URL['analytics']:
                if params.get('dimensions') == 'video':
                    return 200, {'columnHeaders': [{'name': n} for n in ('video', 'views', 'subscribersGained', 'averageViewPercentage')],
                                 'rows': [['AAAAAAAAAA1', 1000, 4, 71.5]]}
                if params.get('dimensions') == 'creatorContentType':
                    return 200, {'columnHeaders': [{'name': 'creatorContentType'}, {'name': 'views'}, {'name': 'estimatedMinutesWatched'}],
                                 'rows': [['SHORTS', 5000, 900], ['VIDEO_ON_DEMAND', 100, 600]]}
                return 200, {'columnHeaders': [{'name': 'subscribersGained'}, {'name': 'subscribersLost'}], 'rows': [[30, 2]]}
            return 404, {}
        Y.http = http

    def test_sem_escopo_de_leitura_nao_quebra_nem_grava(self):
        self.falso(['https://www.googleapis.com/auth/youtube.upload'])
        st = Y.coletar(self.d, CFG, self.saida)
        self.assertFalse(st['leitura']); self.assertTrue(any('readonly' in a for a in st['avisos']))
        arquivos = [f for _, _, fs in os.walk(self.saida) for f in fs]
        self.assertEqual(arquivos, [])  # nada gravado = nada para commitar

    def test_historico_nao_repete_linha_sem_mudanca(self):
        self.falso(sorted(Y.ESC_LEITURA)[:1])
        def linhas():
            with open(os.path.join(self.saida, 'historico.jsonl'), encoding='utf-8') as f: return len([l for l in f if l.strip()])
        Y.coletar(self.d, CFG, self.saida); n1 = linhas()
        Y.coletar(self.d, CFG, self.saida)
        self.assertGreater(n1, 0); self.assertEqual(linhas(), n1)  # segunda coleta sem mudança não acrescenta nada

    def test_repositorio_publico_nao_grava_analytics(self):
        self.falso(sorted(Y.ESC_LEITURA)[:1] + sorted(Y.ESC_ANALYTICS))
        st = Y.coletar(self.d, dict(CFG, publico=True), self.saida)
        self.assertFalse(st['analytics']); self.assertTrue(st['analytics_omitido_publico'])
        tudo = ''
        for d, _, fs in os.walk(self.saida):
            for f in fs:
                with open(os.path.join(d, f), encoding='utf-8') as h: tudo += h.read()
        for proibido in ('subscribersGained', 'averageViewPercentage', 'shorts_views_90d', 'estimatedMinutesWatched', 'textos', 'autor'):
            self.assertNotIn(proibido, tudo)

    def test_coleta_completa_mapeia_e_grava(self):
        self.falso(sorted(Y.ESC_LEITURA)[:1] + sorted(Y.ESC_ANALYTICS))
        st = Y.coletar(self.d, CFG, self.saida)
        self.assertTrue(st['analytics']); self.assertEqual(st['inscritos'], 42); self.assertEqual(st['mapeados'], 2)
        vids = _ler_json(os.path.join(self.saida, 'videos.json'))['videos']
        self.assertEqual(vids['AAAAAAAAAA1']['video'], 'ep01'); self.assertEqual(vids['AAAAAAAAAA2']['video'], 'ep02')
        self.assertEqual(vids['AAAAAAAAAA1']['analytics']['subscribersGained'], 4)
        can = _ler_json(os.path.join(self.saida, 'canal.json'))['canal']
        self.assertEqual(can['analytics']['shorts_views_90d'], 5000)
        com = _ler_json(os.path.join(self.saida, 'comentarios', 'AAAAAAAAAA1.json'))
        self.assertIn('textos', com); self.assertNotIn('UCx', json.dumps(com))

    def test_mapeamento_manual_tem_prioridade_e_falta_vira_aviso(self):
        os.makedirs(os.path.join(self.d, 'metricas'), exist_ok=True)
        gravar(os.path.join(self.d, 'metricas', 'youtube_ids.json'), {'_LEIA': 'x', 'ep03': 'AAAAAAAAAA2'})
        self.falso(sorted(Y.ESC_LEITURA)[:1])
        st = Y.coletar(self.d, CFG, self.saida)
        vids = _ler_json(os.path.join(self.saida, 'videos.json'))['videos']
        self.assertEqual((vids['AAAAAAAAAA2']['video'], vids['AAAAAAAAAA2']['mapeado_por']), ('ep03', 'manual'))
        self.assertTrue(any('sem correspondência' in a and 'ep02' in a for a in st['avisos']))

    def test_erro_de_comentarios_nao_vira_zero_comentarios(self):
        self.falso(sorted(Y.ESC_LEITURA)[:1])
        ok = Y.http
        def http(metodo, url, params=None, form=None, token=None):
            if url.endswith('/commentThreads'): return 403, {'error': {'errors': [{'reason': 'insufficientPermissions'}]}}
            return ok(metodo, url, params, form, token)
        Y.http = http
        st = Y.coletar(self.d, CFG, self.saida)
        self.assertEqual(st['comentarios_indisponiveis']['videos'], 3)
        self.assertIn('HTTP 403 (insufficientPermissions)', st['comentarios_indisponiveis']['motivo'])
        self.assertTrue(any('INDISPONÍVEIS' in a for a in st['avisos']))
        self.assertEqual(os.listdir(os.path.join(self.saida, 'comentarios')), [])  # nenhum arquivo "vazio" que pareça sem comentários
        gravar(os.path.join(self.saida, 'comentarios', 'AAAAAAAAAA1.json'), {'youtube_id': 'AAAAAAAAAA1', 'erro': 'HTTP 403'})  # resto de versão antiga
        self.assertEqual(K.resumir(self.saida)['por_video'], {})  # arquivo de erro não conta como "sem comentários"
        Y.http = ok  # na coleta seguinte, com permissão, tenta de novo e grava
        Y.coletar(self.d, CFG, self.saida)
        self.assertEqual(len(os.listdir(os.path.join(self.saida, 'comentarios'))), 3)

    def test_repositorio_publico_guarda_so_contagens(self):
        self.falso(sorted(Y.ESC_LEITURA)[:1])
        Y.coletar(self.d, dict(CFG, publico=True), self.saida)
        com = _ler_json(os.path.join(self.saida, 'comentarios', 'AAAAAAAAAA1.json'))
        self.assertNotIn('textos', com); self.assertEqual(com['contagens'].get('sugestao'), 1)

    def test_token_invalido_e_erro(self):
        self.falso([], token_ok=False)
        with self.assertRaises(Y.ErroColeta): Y.coletar(self.d, CFG, self.saida)


class Relatorio(unittest.TestCase):
    def setUp(self):
        self.d = repo_falso(episodios=[f'ep{i:02d}' for i in range(1, 13)])
        hoje = dt.date.today(); vids = {}
        for i in range(1, 13):
            dias = 1 if i == 12 else 20
            vids[f'Y{i:010d}'] = {'video': f'ep{i:02d}', 'views': 1000 + 100 * i, 'curtidas': 20, 'comentarios': 2, 'duracao_s': 40,
                                  'publicado_em': (hoje - dt.timedelta(days=dias)).isoformat() + 'T00:00:00Z'}
        os.makedirs(os.path.join(self.d, 'metricas', 'youtube'))
        gravar(os.path.join(self.d, 'metricas', 'youtube', 'videos.json'), {'videos': vids})
        gravar(os.path.join(self.d, 'metricas', 'youtube', 'canal.json'),
               {'status': {'leitura': True, 'analytics': False}, 'canal': {'inscritos': 120, 'analytics': {'disponivel': False}},
                'instagram_seguidores': 99999})
        reg = {'videos': {f'ep{i:02d}': {'formato': 'principal_a' if i > 5 else 'legado'} for i in range(1, 13)}, 'experimentos': {}}
        gravar(os.path.join(self.d, 'metricas', 'registro.json'), reg)

    def tearDown(self): shutil.rmtree(self.d)

    def test_confianca_maturidade_e_ypp_so_youtube(self):
        r = RE.montar(self.d, CFG)
        self.assertEqual(r['videos_em_maturacao'], 1)
        f = r['formatos']['principal_a']
        self.assertEqual(f['n'], 6); self.assertEqual(f['confianca'], 'baixa')
        self.assertEqual(r['formatos']['legado']['n'], 5)
        y = r['ypp']['dados']
        self.assertEqual(y['inscritos'], 120)
        self.assertIn('APROXIMAÇÃO', y['fonte_shorts_views'])
        self.assertIsNone(y['horas_longos_12m'])
        self.assertIn('Distância do YPP', RE.markdown(r))

    def test_trava_de_privacidade_do_repositorio_publico(self):
        import verificar_publico as VP
        self.assertEqual(VP.verificar(self.d), [])  # relatório sem analytics nem textos
        RE_md = RE.montar(self.d, dict(CFG, publico=True))
        gravar(os.path.join(self.d, 'metricas', 'relatorio.json'), RE_md)
        self.assertEqual(VP.verificar(self.d), [])
        gravar(os.path.join(self.d, 'metricas', 'youtube', 'videos.json'),
               {'videos': {'X': {'views': 1, 'analytics': {'averageViewPercentage': 70}}}})
        self.assertTrue(any('averageViewPercentage' in e for e in VP.verificar(self.d)))

    def test_relatorio_parcial_e_sem_conferencia_nao_vira_resultado(self):
        r = RE.montar(self.d, CFG); md = RE.markdown(r)
        self.assertEqual(r['completude']['estado'], 'parcial'); self.assertIn('RELATÓRIO PARCIAL', md)
        self.assertIn('não conferida com o YouTube Studio', md); self.assertEqual(r['candidatos_a_aprendizado'], [])

    def test_relatorio_mostra_comentarios_indisponiveis(self):
        gravar(os.path.join(self.d, 'metricas', 'youtube', 'canal.json'),
               {'status': {'leitura': True, 'analytics': True, 'comentarios_indisponiveis': {'videos': 5, 'motivo': 'HTTP 403'}}, 'canal': {'inscritos': 1}})
        gravar(os.path.join(self.d, 'metricas', 'youtube', 'comentarios_resumo.json'), {'total_por_categoria': {}, 'por_video': {}, 'sugestoes': []})
        md = RE.markdown(RE.montar(self.d, CFG))
        self.assertIn('INDISPONÍVEIS em 5 vídeo(s)', md); self.assertIn('não** ausência de comentários', md); self.assertNotIn('Por categoria: nenhum\n', md)

    def test_relatorio_sem_leitura(self):
        gravar(os.path.join(self.d, 'metricas', 'youtube', 'canal.json'), {'status': {'leitura': False}})
        r = RE.montar(self.d, CFG)
        self.assertEqual(r['completude']['estado'], 'sem_dados'); self.assertIn('SEM DADOS', RE.markdown(r))

    def test_niveis_de_confianca(self):
        self.assertEqual([RE.confianca(n) for n in (1, 3, 5, 10, 20)], ['anedotica', 'muito_baixa', 'baixa', 'moderada', 'razoavel'])


class Manifesto(unittest.TestCase):
    def test_detecta_alteracao_falta_e_sobra(self):
        d = tempfile.mkdtemp(); gravar(os.path.join(d, 'a.py'), '1')
        esperado = V.hashes(d)
        gravar(os.path.join(d, 'a.py'), '2'); gravar(os.path.join(d, 'b.py'), 'x')
        dif = V.diferencas(dict(esperado, **{'c.py': '0'}), V.hashes(d))
        self.assertTrue(any(x.startswith('alterado: a.py') for x in dif)); self.assertTrue(any('faltando: c.py' in x for x in dif))
        self.assertTrue(any('a mais' in x and 'b.py' in x for x in dif)); shutil.rmtree(d)

    def test_fabrica_falsa_nucleo_e_workflows(self):
        d = tempfile.mkdtemp(); n = os.path.join(d, 'nucleo')
        shutil.copytree(NUCLEO, n, ignore=shutil.ignore_patterns('__pycache__', '*.pyc', 'MANIFEST.json'))
        os.makedirs(os.path.join(d, '.github', 'workflows')); wf = os.path.join(d, '.github', 'workflows', 'nucleo.yml')
        gravar(wf, 'name: x\n')
        wfd = tempfile.mkdtemp(); gravar(os.path.join(wfd, 'nucleo.yml'), 'name: x\n')
        gravar(os.path.join(n, 'MANIFEST.json'), {'versao': 't', 'commit': 't', 'arquivos': V.hashes(n), 'workflows': V.hashes(wfd)})
        rodar = lambda: subprocess.run([sys.executable, '-I', os.path.join(n, 'tools', 'verificar_nucleo.py')], capture_output=True, text=True)
        self.assertEqual(rodar().returncode, 0)
        gravar(wf, 'name: editado\n'); r = rodar()
        self.assertEqual(r.returncode, 1); self.assertIn('workflow alterado', r.stdout)
        gravar(wf, 'name: x\n'); gravar(os.path.join(n, 'VERSAO'), 'editado'); r = rodar()
        self.assertEqual(r.returncode, 1); self.assertIn('alterado: VERSAO', r.stdout)
        shutil.rmtree(d); shutil.rmtree(wfd)


if __name__ == '__main__':
    unittest.main()
