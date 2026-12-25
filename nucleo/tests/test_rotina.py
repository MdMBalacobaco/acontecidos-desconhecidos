"""Cronômetro de etapas, conta da semana e ações compostas. Números inventados; nenhum dado real de canal."""
import json, os, shutil, sqlite3, subprocess, sys, tempfile, unittest
from unittest import mock
N = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(N, 'tools'))
import capacidade as K, saude as H, tempo as T  # noqa: E402


def cfg(**k):
    c = lambda p, **x: dict(dict(s_por_quadro=[.8, 1., 1.2], resto_s=60, segundos=60, mb_por_s=1, prioridade=p, masters=0, roteiros_aprovados=2), **x)
    return dict(dict(maquina=dict(horas_por_dia=4, dias=7, disco_livre_mb=9000), voz=dict(pedidos_por_dia=4), canais=dict(a=c(1), b=c(2)), trabalhos=[dict(id=f'{x}{i}', canal=x, aprovado=True) for x in 'ab' for i in (1, 2)]), **k)


class Cronometro(unittest.TestCase):
    def setUp(s): s.p = os.path.join(tempfile.mkdtemp(), '.esteira', 'tempo.jsonl')
    def test_espera_nao_conta(s):
        T.mudar(s.p, 'iniciar', 0.1, episodio='e', etapa='qa', quem='dono'); T.mudar(s.p, 'esperar', 60.1, motivo='render'); T.mudar(s.p, 'voltar', 360.1); T.mudar(s.p, 'parar', 420.1); s.assertEqual([round(x) for x in T.contas(T.ler(s.p)[0])], [120, 300])
    def test_uma_por_vez_e_nome_certo(s):
        s.assertRaises(ValueError, T.mudar, s.p, 'iniciar', episodio='e', etapa='cafezinho'); T.mudar(s.p, 'iniciar', episodio='e', etapa='roteiro'); s.assertRaises(ValueError, T.mudar, s.p, 'iniciar', episodio='e', etapa='qa'); s.assertRaises(ValueError, T.mudar, s.p, 'voltar')
    def test_sem_registro_e_nao_medido(s): s.assertNotIn(0, [x.get('ativo_min') for x in T.resumo([])])


class Semana(unittest.TestCase):
    def test_conta_na_mao(s): s.assertAlmostEqual(K.maquina_s(cfg()['canais']['a'], 60, 'tipico'), 1860); s.assertAlmostEqual(K.maquina_s(cfg()['canais']['a'], 60, 'conservador'), (60 * 30 * 1.2 + 60) * 1.25)
    def test_faixa_na_ordem(s): o = K.semana(cfg())['cenarios']; h = [o[c]['usa']['maquina_h'] for c in K.CENARIOS]; s.assertEqual(h, sorted(h, reverse=True)); t = [o[c]['teto']['total'] for c in K.CENARIOS]; s.assertEqual(t, sorted(t))
    def test_alterna_canais(s): s.assertEqual(K.semana(cfg())['fila'], ['a1', 'b1', 'a2', 'b2'])
    def test_o_que_ficou_no_meio_vem_antes(s): c = cfg(); c['trabalhos'][3]['no_meio'] = True; s.assertEqual(K.semana(c)['fila'][0], 'b2')
    def test_quem_tem_estoque_espera(s): c = cfg(); c['canais']['a']['masters'] = 2; s.assertEqual(K.semana(c)['fila'], ['b1', 'b2', 'a1', 'a2'])
    def test_sem_voto_fica_fora(s): c = cfg(); c['trabalhos'][0]['aprovado'] = False; o = K.semana(c); s.assertNotIn('a1', o['fila']); s.assertEqual(o['sem_aprovacao'], ['a1'])
    def test_gargalo_voz(s): c = cfg(voz=dict(pedidos_por_dia=1, dias=2)); o = K.semana(c); s.assertEqual(o['gargalo'], 'voz'); s.assertEqual(len(o['cenarios']['conservador']['cabe']), 1)
    def test_gargalo_maquina_e_disco(s): c = cfg(); c['maquina']['horas_por_dia'] = .2; s.assertEqual(K.semana(c)['gargalo'], 'maquina_h'); c = cfg(); c['maquina']['disco_livre_mb'] = 1600; s.assertEqual(K.semana(c)['gargalo'], 'disco_mb')
    def test_gargalo_e_o_que_nao_foi_aprovado(s): s.assertEqual(K.semana(cfg())['gargalo'], 'aprovado')
    def test_voz_pronta_nao_gasta(s): c = cfg(); [x.update(tem_voz=True) for x in c['trabalhos']]; s.assertEqual(K.semana(c)['cenarios']['conservador']['usa']['voz'], 0)
    def test_sem_medida_nao_projeta(s): c = cfg(); c['canais']['a']['s_por_quadro'] = None; s.assertRaisesRegex(ValueError, 'sem medida', K.semana, c)
    def test_longo_so_com_a_sobra(s):
        c = cfg(longo=dict(s_por_quadro=2, segundos=540, voz=6, fatia=.5)); o = K.semana(c)['cenarios']['tipico']['longo']; s.assertAlmostEqual(o['maquina_h'], (540 * 30 * 2 + 60) / 3600, 1); c['maquina']['horas_por_dia'] = .001; s.assertIsNone(K.longo(c, 'tipico', 0)['semanas'])
    def test_texto_confessa(s): c = cfg(); t = K.texto(c, K.semana(c)); s.assertIn('Não medido: tempo de gente', t); s.assertIn('não é promessa', t)


class Receitas(unittest.TestCase):
    def js(s, cod): r = subprocess.run(['node', '-e', f"const R=require({json.dumps(os.path.join(N, 'direcao', 'receitas.js'))});" + cod], capture_output=True, text=True); s.assertEqual(r.returncode, 0, r.stderr[-400:]); return json.loads(r.stdout)
    def test_ficha_completa(s): s.assertEqual(s.js("console.log(JSON.stringify(Object.entries(R.RECEITAS).flatMap(([n,r])=>['para','precisa','contato','dur','variacoes','ancora','plano_b','custo','monta'].filter(k=>r[k]==null).map(k=>n+'.'+k))))"), [])
    def test_gestos_existem_na_fabrica(s):
        p = os.path.join(os.path.dirname(N), 'editorial', 'atuacao.json')
        if not os.path.exists(p): s.skipTest('só nas fábricas')
        at = json.load(open(p, encoding='utf-8')); canal = json.load(open(os.path.join(os.path.dirname(N), 'canal.json'), encoding='utf-8'))['canal']; o = s.js(f"console.log(JSON.stringify(R.FALA_DO_CANAL.{canal}))"); s.assertIn(o.pop('comparar'), at['shots'])   # comparar é enquadramento; o resto é gesto
        s.assertEqual([v for v in o.values() if v and v not in at['actions']], [])
    def test_texto_vem_do_roteiro(s):
        o = s.js("const rot={id:'r',linhas:[{fala:'Um.'},{fala:'Dois.'}]},at={actions:{},emotions:{}},sb={canal:'fisica',roteiro:'r',elenco:['c'],conjuntos:{x:{falta:'sala'}},objetos:{copo:{falta:'copo'}},quadros:[{fala:1,cena:'x',quem:'c',mostra:'m',intencao:'i',camera:[{shot:'medio',target:['copo'],why:'w'}]}]};let r;try{r=R.montar(sb,rot,at,{})}catch(e){r={erros:[String(e)]}};console.log(JSON.stringify({e:r.erros,p:(r.provisorios||[]).map(p=>p.nome),i:r.plano?R.impede(r.plano):null}))")
        s.assertTrue(any('falas sem quadro: 2' in x for x in o['e']), o); s.assertEqual(set(o['p']), {'x', 'copo'}); s.assertTrue(any('rascunho' in x for x in o['i']))

    def test_pronto_aceita_pasta(s):   # achado ao conferir o manual: dizer a pasta quebrava o programa
        d = tempfile.mkdtemp(); s.addCleanup(shutil.rmtree, d, True); f = lambda x: subprocess.run(['node', os.path.join(N, 'tools', 'cena.cjs'), 'pronto', x], capture_output=True, text=True).returncode
        s.assertEqual(f(d), 2); json.dump(dict(status='rascunho_tecnico', objetos={}, planos=[]), open(d + '/direcao.json', 'w')); s.assertEqual((f(d), f(d + '/direcao.json')), (1, 1))
        json.dump(dict(status='rascunho', beats=[dict(emocao='?')]), open(d + '/direcao.json', 'w')); s.assertEqual(f(d), 1); json.dump(dict(beats=[dict(emocao='curioso')]), open(d + '/direcao.json', 'w')); s.assertEqual(f(d), 0)


class Saude(unittest.TestCase):
    """Fábrica de mentira: um defeito por vez tem de aparecer com o que fazer."""
    def setUp(s):
        s.r = os.path.realpath(tempfile.mkdtemp()); s.addCleanup(shutil.rmtree, s.r, True); w = s.w
        w('canal.json', dict(canal='fisica', nome='Brinquedo', formatos=dict(f={}))); w('esteira.json', dict(canal='fisica', publicacao=dict(ao_vivo=False), etapas=[])); w('nucleo/VERSAO', '9.9.9 x'); [w(f'nucleo/tools/{n}.py', 'print("[PASS] certo")') for n in ('verificar_nucleo', 'verificar_publico')]
        w('editorial/voz.json', dict(producao='p', perfis=dict(p=dict(aprovado=True, voz='V', modelo='m')), teto_diario=dict(m=2))); w('editorial/perfil.json', {}); w('.gitignore', '.esteira/\nlogs/\n__pycache__/\n')
        [subprocess.run(['git', '-C', s.r, '-c', 'user.name=t', '-c', 'user.email=t@t', *a], check=True, capture_output=True) for a in (['init', '-q'], ['add', '-A'], ['commit', '-qm', 'x'])]; s.sha = subprocess.run(['git', '-C', s.r, 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()
        q = mock.patch.object(H.P, 'producao', lambda F, *a, **k: F.barra('FERRAMENTA_FALTANDO', True, 'ok')); q.start(); s.addCleanup(q.stop); w('bk/MANIFESTO.json', dict(repositorios=dict(x=dict(commit=s.sha))), fora=True)
    def w(s, p, d, fora=False):
        if fora and not hasattr(s, 'b'): s.b = tempfile.mkdtemp(); s.addCleanup(shutil.rmtree, s.b, True)
        p = os.path.join(s.b if fora else s.r, p); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf-8').write(d if isinstance(d, str) else json.dumps(d))
    def o(s): return [(n, a) for n, a, _t, _f in H.fabrica(s.r, backup=s.b + '/bk')[1] if n != 'OK']
    def test_tudo_certo(s): s.assertEqual(s.o(), [])
    def test_todo_problema_diz_o_que_fazer(s): s.w('nucleo/tools/verificar_nucleo.py', 'print("[FAIL] mudou"); raise SystemExit(1)'); L = H.fabrica(s.r)[1]; s.assertTrue(all(f for n, _a, _t, f in L if n != 'OK')); s.assertIn(('BLOQUEIO', 'núcleo'), s.o())
    def test_publicacao_ligada(s): s.w('esteira.json', dict(canal='fisica', publicacao=dict(ao_vivo=True), etapas=[])); s.assertIn(('BLOQUEIO', 'publicação'), s.o())
    def test_voz_e_serie(s): s.w('editorial/voz.json', dict(producao='z', perfis={})); s.w('editorial/perfil.json', dict(series=dict(contos=dict(ativa=True)))); s.assertTrue({('BLOQUEIO', 'voz'), ('BLOQUEIO', 'séries')} <= set(s.o()))
    def test_serie_ligada_so_com_voto_do_dono(s):
        ligar = lambda v: s.w('editorial/perfil.json', dict(series=dict(contos=dict(ativa=True, aprovacao_humana=v))))
        ligar(dict(por='dono', em='2026-12-25', prova='mensagem do dono')); s.assertEqual([x for x in s.o() if x[1] == 'séries'], [])
        for ruim in (None, {}, 'sim', dict(por='dono'), dict(por='dono', prova=''), dict(por='claude', prova='achei bom')): ligar(ruim); s.assertIn(('BLOQUEIO', 'séries'), s.o(), ruim)
    def test_cota_do_dia(s): s.w('logs/cota_voz.json', {H.datetime.now(H.timezone.utc).date().isoformat(): dict(m=2)}); s.assertEqual(s.o(), [('ATENCAO', 'cota de voz')])
    def test_pacote_mudou(s):
        d = '.esteira/pacotes/j/'; s.w(d + 'video.mp4', 'a'); s.w(d + 'manifesto.json', dict(arquivos={'video.mp4': H.C.sha_arquivo(s.r + '/' + d + 'video.mp4')})); s.assertEqual(s.o(), []); s.w(d + 'video.mp4', 'b'); s.assertEqual(s.o(), [('BLOQUEIO', 'vídeo aprovado')]); os.remove(s.r + '/' + d + 'video.mp4'); s.assertEqual(s.o(), [('BLOQUEIO', 'vídeo aprovado')])
    def test_trabalho_parado(s):
        os.makedirs(s.r + '/.esteira'); b = sqlite3.connect(s.r + '/.esteira/esteira.db'); b.execute('create table jobs(dados)'); b.execute('create table travas(nome, batida, ttl)'); b.execute('insert into jobs values(?)', (json.dumps(dict(state='RENDER', episode_id='e')),)); b.commit(); s.assertEqual(s.o(), [('ATENCAO', 'trabalho parado')])
        b.execute("insert into travas values('job:e', 9e12, 30)"); b.commit(); b.close(); s.assertEqual(s.o(), [])
    def test_backup_velho_avisa(s): s.w('bk/MANIFESTO.json', dict(repositorios=dict(x=dict(commit='outro'))), fora=True); s.assertEqual(s.o(), [('ATENCAO', 'cópia de segurança')])
    def test_nao_escreve_nada(s): a = sorted((d, tuple(f)) for d, _, f in os.walk(s.r)); H.fabrica(s.r); s.assertEqual(a, sorted((d, tuple(f)) for d, _, f in os.walk(s.r)))
    def test_pasta_errada(s): s.assertEqual(H.fabrica(s.b)[1][0][0], 'BLOQUEIO')


if __name__ == '__main__': unittest.main()
