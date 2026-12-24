"""Vídeo longo: contrato, relógio sem deriva, continuidade, capítulo que muda sozinho, interrupção e retomada, e o rascunho que não passa."""
import json, os, shutil, subprocess, sys, tempfile, unittest
from fractions import Fraction as Fr
from unittest import mock
N = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, N); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from esteira import contrato as C, longo as G, motor as M, portoes as P  # noqa: E402
import test_esteira as TE  # noqa: E402


def cap(i, ultimo=False, **k):
    return dict(dict(id=f'cap{i}', titulo=f'Parte {i}', purpose='p', projeto=f'c{i}', local_beats=['L'], shots=['s'], asset_manifest=['a'], continuity_in={} if i == 1 else dict(copo='na mesa'), continuity_out=dict(copo='na mesa'), transition_policy=dict(tipo='fim' if ultimo else 'corte'), qa=['q']), **k)
def contrato(n=2, **k):
    return dict(dict(episode_id='longo', format='long', aspect_ratio='16:9', fps='30/1', resolution=[1920, 1080], channel_profile=[], script_revision={}, chapters=[cap(i + 1, i == n - 1) for i in range(n)], common_assets=[], voice_plan={}, caption_tracks=[], mix_profile={}, approvals={}, research_dossier='d'), **k)


class Regras(unittest.TestCase):
    def tem(s, c, trecho): e = G.validar(c); s.assertTrue(any(trecho in x for x in e), e)
    def test_bom(s): s.assertEqual(G.validar(contrato(5)), [])
    def test_falta_campo(s): c = contrato(); del c['chapters']; s.tem(c, 'falta chapters'); c = contrato(); del c['chapters'][1]['qa']; s.tem(c, 'cap2: falta qa')
    def test_em_pe_nao(s): s.tem(contrato(resolution=[1080, 1920], aspect_ratio='9:16'), 'deitado'); s.tem(contrato(resolution=[1920, 1200]), 'não é 16:9')
    def test_um_so_ou_repetido(s): s.tem(contrato(1), 'dois capítulos'); c = contrato(); c['chapters'][1]['id'] = 'cap1'; s.tem(c, 'repetido')
    def test_transicao(s): c = contrato(3); c['chapters'][0]['transition_policy'] = dict(tipo='estrela girando'); s.tem(c, 'transição desconhecida'); c = contrato(3); c['chapters'][1]['transition_policy'] = dict(tipo='fim'); s.tem(c, 'só o último')
    def test_continuidade(s):
        c = contrato(); c['chapters'][1]['continuity_in'] = dict(copo='quebrado'); s.tem(c, "\"copo\" termina em 'na mesa' e o próximo espera 'quebrado'")
        c['chapters'][0]['transition_policy']['muda'] = ['copo']; s.assertEqual(G.validar(c), [])
    def test_trecho_so_em_teste(s): c = contrato(); c['chapters'][0]['janela'] = [0, 30]; s.tem(c, 'só vale em teste_tecnico'); s.assertEqual(G.validar(dict(c, teste_tecnico='t')), [])


class Relogio(unittest.TestCase):
    def test_dez_minutos_sem_deriva(s):
        """Dez minutos em 37 capítulos de tamanhos quebrados: a soma tem de cair na mesma amostra que a conta direta, sem buraco nem sobra."""
        for fps in ('30/1', '30000/1001'):
            q = [487 + (i * 131) % 53 for i in range(37)]; c = contrato(37, fps=fps); R = G.relogio(c, {f'cap{i + 1}': n for i, n in enumerate(q)}); T = sum(q); s.assertGreater(T / float(Fr(fps)), 600)
            s.assertEqual(R[-1]['global_end_sample'], int(Fr(T) * G.SR / Fr(fps)))
            for a, b in zip(R, R[1:]): s.assertEqual(a['global_end_sample'], b['global_start_sample']); s.assertEqual(a['global_start_frame'] + a['duration_frames'], b['global_start_frame'])
            for x in R: s.assertLess(abs(x['global_start_sample'] / G.SR - x['global_start_frame'] / float(Fr(fps))), 1 / G.SR + 1e-9)
    def test_ordem_e_do_contrato(s):
        """Capítulos que ficaram prontos fora de ordem entram na ordem do contrato."""
        c = contrato(3); s.assertEqual(G.relogio(c, dict(cap3=30, cap1=10, cap2=20)), G.relogio(c, dict(cap1=10, cap2=20, cap3=30))); s.assertEqual([x['global_start_frame'] for x in G.relogio(c, dict(cap3=30, cap1=10, cap2=20))], [0, 10, 30])
    def test_janela_fora(s): c = contrato(teste_tecnico='t'); c['chapters'][0]['janela'] = [50, 90]; s.assertRaises(ValueError, G.relogio, c, dict(cap1=40, cap2=40))
    def test_sobra_da_fala_nao_pisa_na_proxima(s):
        with tempfile.TemporaryDirectory() as d:
            w = lambda a, b: [dict(w='x', start=a, end=b)]
            for encosta in (True, False):      # a sobra (0,05 s) encosta: corta na próxima; palavra em cima de palavra: fica como está, e o portão barra
                A = dict(id='A', text='x', start=.1, end=1.1, words=w(.2, 1.05 if encosta else 1.08)); B = dict(id='B', text='x', start=1., end=2., words=w(1.05, 1.9))
                with open(d + '/t.json', 'w') as f: json.dump(dict(lines=[A, B], duration=2), f)
                L = G.linha_global(dict(fps='30/1', quadros=60, capitulos=[dict(id='c', de=0, ate=60, global_start_frame=0, timeline=d + '/t.json')]))['lines']; s.assertEqual(L[0]['end'], 1.05 if encosta else 1.1)
    def test_legenda_global(s):
        d = tempfile.mkdtemp(); s.addCleanup(shutil.rmtree, d); c = contrato(); R = G.relogio(c, dict(cap1=45, cap2=60))
        for x in R: x['timeline'] = f"{d}/{x['id']}.json"; json.dump(dict(lines=[dict(id='L', start=.5, end=1., text='oi', words=[dict(w='oi', start=.5, end=1.)])]), open(x['timeline'], 'w'))
        t = G.linha_global(dict(fps='30/1', quadros=105, capitulos=R)); s.assertEqual([(l['id'], l['start'], l['words'][0]['end']) for l in t['lines']], [('cap1_L', .5, 1.), ('cap2_L', 2., 2.5)]); s.assertEqual(G.lista_de_capitulos(dict(fps='30/1', capitulos=R)), ['0:00 Parte 1', '0:01 Parte 2'])


@unittest.skipUnless(TE.FF, 'sem ffmpeg')
class Emenda(unittest.TestCase):
    def setUp(s):
        import numpy as np, soundfile as sf
        s.d = tempfile.mkdtemp(); s.addCleanup(shutil.rmtree, s.d); R = G.relogio(contrato(), dict(cap1=30, cap2=45)); t = np.arange(3 * G.SR) / G.SR
        for x, cor, n in zip(R, ('red', 'blue'), (30, 45)):
            x['imagem'] = f"{s.d}/{x['id']}.mp4"; x['mix'] = f"{s.d}/{x['id']}.wav"; sf.write(x['mix'], (.2 * np.sin(2 * np.pi * 200 * t[:n * 1600])).astype('f4'), G.SR, subtype='FLOAT')
            subprocess.run(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', f'testsrc2=s=160x90:r=30,colorize=hue={200 if cor == "blue" else 0}', '-frames:v', str(n), '-pix_fmt', 'yuv420p', x['imagem']], check=True)
        s.p = dict(fps='30/1', quadros=75, capitulos=R); s.v, s.a = s.d + '/v.mp4', s.d + '/a.wav'
    def r(s): return {c: ok for c, ok, _ in G.fronteiras(s.p, s.v, s.a)}
    def test_boa(s): G.emendar(s.p, s.v); G.somar(s.p, s.a); r = s.r(); s.assertTrue(all(r.values()), G.fronteiras(s.p, s.v, s.a)); G.marcar(s.p, s.v, s.d + '/f.mp4'); q = subprocess.run(['ffprobe', '-v', 'error', '-show_chapters', '-of', 'json', s.d + '/f.mp4'], capture_output=True, text=True); s.assertEqual([c['tags']['title'] for c in json.loads(q.stdout)['chapters']], ['Parte 1', 'Parte 2'])
    def test_fora_de_ordem(s): G.emendar(dict(s.p, capitulos=s.p['capitulos'][:1]), s.v); G.somar(s.p, s.a); s.assertFalse(s.r()['QUADROS_DO_LONGO'])
    def test_som_curto(s): G.emendar(s.p, s.v); G.somar(dict(s.p, capitulos=s.p['capitulos'][:1]), s.a); s.assertFalse(s.r()['SOM_TEM_O_TAMANHO_DA_IMAGEM'])
    def test_quadro_repetido(s): c = s.p['capitulos']; c[1]['imagem'] = c[0]['imagem']; s.p['capitulos'][1].update(duration_frames=30); s.p['quadros'] = 60; G.emendar(s.p, s.v); G.somar(s.p, s.a); s.assertTrue(s.r()['QUADROS_DO_LONGO'])


class Fluxo(TE.Base):
    """Longo de brinquedo dentro da esteira."""
    def setUp(s):
        super().setUp(); f = lambda i, est, sai, *ent, **k: dict(id=i, estado=est, entradas=list(ent), comandos=[['{py}', 'f.py', i, sai, *ent]], saidas={i: sai}, **k)
        s.cfg['etapas'] = [f('voz', 'VOICE', '{projeto}/o/voz', '{projeto}/voz.txt'), f('imagem', 'RENDER', '{projeto}/o/imagem', '{projeto}/o/voz', '{projeto}/cena.txt', recurso='render')]
        s.cfg['longo'] = dict(quadros=dict(de='{projeto}/tempo.json', campo='duration'), arquivos=dict(imagem='{projeto}/o/imagem', timeline='{projeto}/tempo.json'), capitulo=['voz', 'imagem'], final=[f('montagem', 'MASTER', '{trab}/fim', '{trab}/longo.json', 'c1/o/imagem', 'c2/o/imagem')]); s.cfg['longo']['final'][0]['saidas'] = dict(master='{trab}/fim'); s.salva()
        for i in (1, 2): s.w(f'c{i}/voz.txt', f'fala {i}'); s.w(f'c{i}/cena.txt', f'cena {i}'); s.w(f'c{i}/tempo.json', dict(duration=1.0 * i, lines=[])); s.w(f'c{i}/direcao.json', {})
        s.cfg['derivados'] = dict(pasta_render=dict(de='camera', valores=dict(plano='{projeto_id}_camera'))); s.salva()                # como no Física: só o capítulo sabe o projeto
        ct = contrato(); [x.update(parametros=dict(camera='plano')) for x in ct['chapters']]; s.ct = ct; s.w('esteira/longos/longo.json', ct); f0 = json.load(open(s.r + '/esteira/episodios/ep.json')); f0 = {k: v for k, v in f0.items() if k not in ('projeto', 'voz_plano')}; s.w('esteira/episodios/longo.json', dict(f0, episode_id='longo', longo='esteira/longos/longo.json'))
        q = mock.patch.object(P, 'editorial', lambda F, *a: F.barra('TEXTO_APROVADO', True) and 'sha'); q.start()
    def roda(s): E = s.E(); return E, E.rodar('longo')
    def test_ordem_e_plano(s):
        E = s.E(); E.planejar('longo'); j = E.rodar('longo'); s.assertEqual(j['state'], 'AWAITING_FINAL_APPROVAL', j['error_code']); s.assertEqual(s.rodadas(), ['voz', 'voz', 'imagem', 'imagem', 'montagem'])
        p = json.load(open(os.path.join(E.pasta(j), 'longo.json'))); s.assertEqual([x['global_start_frame'] for x in p['capitulos']], [0, 30]); s.assertEqual(p['quadros'], 90)
    def test_so_o_capitulo_mexido(s):
        E = s.E(); E.planejar('longo'); E.rodar('longo'); s.rodadas(); s.w('c2/cena.txt', 'outra'); s.roda(); s.assertEqual(s.rodadas(), ['imagem', 'montagem'])
        s.w('c1/tempo.json', dict(duration=1.0, lines=[dict(id='x')])); s.roda(); s.assertEqual(s.rodadas(), ['montagem'])
    def test_disco_cresce_com_a_duracao(s):
        s.w('c.json', dict(chapters=[dict(duracao_alvo_s=300), dict(duracao_alvo_s=212)])); q = lambda ep, **k: P.disco_do_episodio(s.r, ep, dict(longo=dict(disco_mb_por_s=30), **k)); s.assertEqual(q({}), 1500); s.assertEqual(q(dict(longo='c.json')), 512 * 30)
        s.w('c.json', dict(chapters=[dict(janela=[0, 60])])); s.assertEqual(q(dict(longo='c.json')), 1500)
    def test_peca_comum_refaz_quem_usa(s):
        s.ct['common_assets'] = ['comum/kit.js', 'Cláudio']; s.ct['chapters'][1]['asset_manifest'] = ['comum/balde.js']; s.w('esteira/longos/longo.json', s.ct); E = s.E(); s.w('comum/kit.js', '1'); s.w('comum/balde.js', '1'); E.planejar('longo'); E.rodar('longo'); s.rodadas()
        s.w('comum/balde.js', '2'); s.roda(); s.assertEqual(s.rodadas(), ['imagem']); s.w('comum/kit.js', '2'); s.roda(); s.assertEqual(s.rodadas(), ['imagem', 'imagem'])      # o desenho saiu igual, então a montagem é reaproveitada
    def test_cai_no_capitulo_2_e_continua(s):
        E = s.E(); E.planejar('longo'); R = E.etapa; n = []
        def cai(e, *a):
            if e['id'] == 'imagem.c2' and not n: n.append(1); raise KeyboardInterrupt
            return R(e, *a)
        with mock.patch.object(E, 'etapa', cai), s.assertRaises(KeyboardInterrupt): E.rodar('longo')
        s.assertEqual(s.rodadas(), ['voz', 'voz', 'imagem']); s.assertEqual(E.loja.ler('longo')['state'], 'FAILED_RETRYABLE'); s.assertEqual(s.roda()[1]['state'], 'AWAITING_FINAL_APPROVAL'); s.assertEqual(s.rodadas(), ['imagem', 'montagem'])
    def test_teste_tecnico_nao_promove(s): s.w('esteira/longos/longo.json', dict(s.ct, teste_tecnico='prova')); E = s.E(); E.planejar('longo'); j = E.rodar('longo'); s.assertEqual((j['state'], j['error_code']), ('WAITING_HUMAN', 'TESTE_NAO_PROMOVE'))
    def test_contrato_ruim_para_antes(s): c = contrato(); c['chapters'][1]['continuity_in'] = dict(copo='sumiu'); s.w('esteira/longos/longo.json', c); s.cod('CONTRATO_DO_LONGO', s.E().planejar, 'longo')
    def test_rascunho_num_capitulo(s): s.w('c2/direcao.json', dict(status='rascunho_tecnico', provisorios=[dict(nome='balde')])); E = s.E(); E.planejar('longo'); j = E.rodar('longo'); s.assertEqual((j['state'], j['error_code']), ('BLOCKED', 'RASCUNHO_TECNICO')); s.assertEqual(s.rodadas(), [])


class Rascunho(TE.Base):
    def test_barra_antes_da_voz(s):
        E = s.E(); E.planejar('ep')
        for d, cena in ((dict(status='rascunho_tecnico'), ''), (dict(promovivel=False), ''), (dict(status='rascunho', beats=[dict(emocao='?')]), ''), (dict(provisorios=[dict(nome='balde')]), ''), ({}, "export { default } from 'fsj/rascunho.js';")):
            s.w('p/direcao.json', dict(d, camera='a')); s.w('p/scene.js', cena or 'export default 1')
            j = E.rodar('ep'); s.assertEqual((j['state'], j['error_code']), ('BLOCKED', 'RASCUNHO_TECNICO'), (d, cena)); s.assertEqual(s.rodadas(), [])
        s.w('p/direcao.json', dict(camera='a')); s.w('p/scene.js', 'export default 1'); s.assertEqual(s.E().rodar('ep')['state'], 'AWAITING_FINAL_APPROVAL')


del TE.Base
if __name__ == '__main__': unittest.main()
