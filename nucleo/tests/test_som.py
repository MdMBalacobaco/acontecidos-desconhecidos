"""Direção sonora: contrato, relógio, escolha do arquivo, conflitos, mixagem, falhas e sincronia no MP4 final. Cria os próprios sons e vídeos; não usa rede."""
import copy, json, os, subprocess, sys, tempfile, unittest
from pathlib import Path
RAIZ = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(RAIZ))
try:
    import numpy as np, soundfile as sf
    from som import acervo as A, conferir as C, contrato, mesa, perfil as Pf, plano as Pl, tempo
    SR = tempo.SR
except ImportError: np = None
CLI = str(RAIZ / 'tools/som.py')


def ler(f): return json.loads(Path(f).read_text(encoding='utf-8'))
def grava(f, d): Path(f).write_text(json.dumps(d), encoding='utf-8')
def evento(i, quadro, **k): return dict(dict(event_id=f'e{i}', scene_id='c', source='animation_event', anchor=dict(type='frame', value=quadro, fps_num=30, fps_den=1), action='impact', material='wood', role='foley', priority='essential', intensity=2, confidence='high'), **k)
def eventos(L, dur=6., **c): return dict(schema_version=1, projeto='t/x', duracao_s=dur, cenas=[dict(dict(id='c', ini=0, fim=dur, ambiente='lab'), **c)], eventos=L)


def fabrica(d, **perfil):
    """Fábrica mínima: três impactos com ataque atrasado de propósito (20, 45 e 0 ms), um passo e um ambiente."""
    os.makedirs(d + '/som/arquivos', exist_ok=True); r = np.random.default_rng(1); fichas = []
    for n, at, acao, fam, cont in (('i1', .02, 'impact', 'contato.impacto', 0), ('i2', .045, 'impact', 'contato.impacto', 0), ('i3', 0., 'impact', 'contato.impacto', 0), ('passo', .01, 'footstep', 'contato.passos', 0), ('amb', 0., 'ambience', 'ambiente', 1)):
        if cont: x = r.standard_normal((SR * 2, 2)) * .05
        else: k = int(.25 * SR); x = np.concatenate([np.zeros((int(at * SR), 2)), (r.standard_normal((k, 1)) * np.exp(-np.arange(k) / 1800)[:, None]).repeat(2, 1) * .5])
        f = f'{d}/som/arquivos/{n}.wav'; sf.write(f, x.astype(np.float32), SR, subtype='PCM_24')
        import hashlib
        fichas.append(dict(asset_id=n, arquivo=f'som/arquivos/{n}.wav', familia=fam, acoes=[acao], materiais=['wood'] if not cont else [], tags=[], intensidade=2, sha256=hashlib.sha256(Path(f).read_bytes()).hexdigest(), ataque_s=at, energia_db=round(float(20 * np.log10(np.sqrt(np.mean(x ** 2)))), 2),
                           duracao_s=round(len(x) / SR, 3), continuo=bool(cont), licenca='CC0-1.0', licenca_url='u', pagina='p', uso_comercial=True, redistribuivel=True, origem='teste'))
    grava(d + '/som/acervo.json', dict(versao=1, sons=fichas)); grava(d + '/som/perfil.json', dict(dict(versao=1, canal='t', modo='eventos', ambientes=dict(lab=dict(camadas=[dict(asset_id='amb')]))), **perfil))


def voz(d, dur=6.):
    t = np.arange(int(dur * SR)) / SR; x = .2 * np.sin(2 * np.pi * 180 * t) * (np.sin(2 * np.pi * 2.2 * t) > 0) * ((t > .4) & (t < dur - 2)); sf.write(d + '/v.wav', x.astype(np.float32), SR); return d + '/v.wav'


def cli(*a): r = subprocess.run([sys.executable, CLI, *map(str, a)], capture_output=True, text=True); return r.returncode, r.stdout + r.stderr


@unittest.skipIf(np is None, 'sem numpy: testes de som não rodaram')
class Tempo(unittest.TestCase):
    def test_quadro_para_amostra(s):
        s.assertEqual(tempo.ancora(dict(type='frame', value=1, fps_num=30, fps_den=1)), 1600); s.assertEqual(tempo.ancora(dict(type='frame', value=17982, fps_num=30000, fps_den=1001)), round(17982 * 1001 * 48000 / 30000))
    def test_nove_minutos_sem_acumular_erro(s): s.assertEqual([tempo.ancora(dict(type='frame', value=f, fps_num=30, fps_den=1)) for f in (0, 16199)], [0, 16199 * 1600])


@unittest.skipIf(np is None, 'sem numpy')
class Contrato(unittest.TestCase):
    def test_recusa_com_recado(s):
        for muda, trecho in ((dict(priority='urgente'), 'priority'), (dict(intensity=9), 'intensity'), (dict(scene_id='z'), 'não existe'), (dict(inventado=1), 'desconhecido'), (dict(intentional_offset_ms=80), 'why')):
            s.assertTrue(any(trecho in e for e in contrato.validar(eventos([evento(1, 30, **muda)]))), muda)
        s.assertTrue(contrato.validar(eventos([evento(1, 1), evento(1, 2)]))); s.assertEqual(contrato.validar(eventos([evento(1, 30)])), [])


@unittest.skipIf(np is None, 'sem numpy')
class Plano(unittest.TestCase):
    @classmethod
    def setUpClass(c): c.t = tempfile.TemporaryDirectory(); fabrica(c.t.name); c.P = Pf.ler(c.t.name); c.ac = A.Acervo(c.t.name); c.v, _ = sf.read(voz(c.t.name), dtype='float32')
    @classmethod
    def tearDownClass(c): c.t.cleanup()
    def p(s, L, **k): return Pl.planejar(contrato.exigir(eventos(L, **k)), s.P, s.ac, s.v)
    def test_repete_igual(s): L = [evento(i, 20 * i + 5) for i in range(6)]; s.assertEqual(s.p(L), s.p(copy.deepcopy(L)))
    def test_nao_repete_o_mesmo_arquivo_em_seguida(s): a = [i['asset_id'] for i in s.p([evento(i, 25 * i + 5) for i in range(7)])['itens']]; s.assertTrue(all(x != y for x, y in zip(a, a[1:])), a)
    def test_ataque_cai_no_contato(s):
        for i in s.p([evento(i, 20 * i + 5) for i in range(6)])['itens']: s.assertEqual(i['inicio'] + i['ataque_amostras'], i['contato'])
    def test_contato_dobrado_soa_uma_vez(s): r = s.p([evento(1, 30, object_id='x'), evento(2, 31, object_id='x')]); s.assertEqual((len(r['itens']), len(r['omitidos'])), (1, 1))
    def test_silencio_so_deixa_o_essencial(s): r = s.p([evento(1, 160), evento(2, 165, priority='support')], silencio=[dict(ini=5, fim=6, motivo='punch')]); s.assertEqual([i['event_id'] for i in r['itens']], ['e1']); s.assertIn('punch', r['omitidos'][0]['motivo'])
    def test_trecho_cheio_corta_o_enfeite_nunca_o_essencial(s):
        r = s.p([evento(1, 30)] + [evento(i, 30 + i, priority='ornament') for i in range(2, 14)]); s.assertIn('e1', [i['event_id'] for i in r['itens']]); s.assertTrue(r['omitidos']); s.assertTrue(all(o['priority'] == 'ornament' for o in r['omitidos']))
    def test_sem_som_no_acervo_e_critico_so_no_essencial(s): r = s.p([evento(1, 30, material='glass'), evento(2, 60, material='glass', priority='support')]); s.assertEqual([f['critico'] for f in r['faltas']], [True, False])
    def test_lado_limitado(s): i = s.p([evento(1, 30, screen_position=dict(x=1., y=.5))])['itens'][0]; s.assertLessEqual(abs(i['pan']), .4)


@unittest.skipIf(np is None, 'sem numpy')
class Sentido(unittest.TestCase):
    """O som tem de ser da coisa certa: espécie, material, ação e licença. Falta aparece pelo nome e não conta como atendida."""
    def setUp(s):
        s.t = tempfile.TemporaryDirectory(); s.d = s.t.name; fabrica(s.d); s.v, _ = sf.read(voz(s.d), dtype='float32'); s.j = ler(s.d + '/som/acervo.json')
    def tearDown(s): s.t.cleanup()
    def bicho(s, quem, i=0, **k): s.j['sons'][i].update(dict(acoes=['growl'], materiais=['animal'], familia='personagem.animal', source_object=quem), **k); grava(s.d + '/som/acervo.json', s.j)
    def p(s, *L): return Pl.planejar(contrato.exigir(eventos(list(L))), Pf.ler(s.d), A.Acervo(s.d), s.v)
    def rosna(s, **k): return evento(1, 30, **dict(dict(action='growl', material='animal', source_object='dog'), **k))
    def test_leao_nao_vira_cachorro(s):
        s.bicho('lion'); r = s.p(s.rosna()); s.assertEqual(r['itens'], []); f = r['faltas'][0]; s.assertEqual((f['estado'], f['critico']), ('missing', True)); s.assertIn('lion', f['motivo']); s.assertIn('dog', f['motivo'])
    def test_leao_fixado_na_mao_tambem_nao(s): s.bicho('lion'); r = s.p(s.rosna(asset_id='i1')); s.assertEqual(r['itens'], []); s.assertEqual(r['faltas'][0]['estado'], 'blocked')
    def test_som_sem_especie_declarada_nao_serve(s): s.bicho(None); s.assertEqual(s.p(s.rosna())['itens'], [])
    def test_cachorro_serve(s): s.bicho('dog'); i = s.p(s.rosna())['itens'][0]; s.assertEqual((i['asset_id'], i['estado']), ('i1', 'matched'))
    def test_pessoa_aceita_homem_mas_homem_nao_aceita_mulher(s): s.bicho('man'); s.assertTrue(s.p(s.rosna(source_object='person'))['itens']); s.assertFalse(s.p(s.rosna(source_object='woman'))['itens'])
    def test_sem_dizer_quem_e_vira_aproximado(s):
        s.bicho('lion'); e = s.rosna(); e.pop('source_object'); r = s.p(e); s.assertEqual(r['itens'][0]['estado'], 'approximate'); c = Pl.cobertura(r, Pf.ler(s.d)); s.assertEqual((c['essenciais'], c['atendidos'], c['aproximados']), (1, 0, ['e1']))
    def test_aproximacao_so_conta_se_alguem_aceitou(s):
        s.bicho('lion'); e = s.rosna(); e.pop('source_object'); fabrica_j = s.j; grava(s.d + '/som/perfil.json', dict(modo='eventos', aproximacoes_aceitas=['growl/animal'])); P = Pf.ler(s.d); s.assertEqual(Pl.cobertura(Pl.planejar(eventos([e]), P, A.Acervo(s.d), s.v), P)['atendidos'], 1)
    def test_material_errado(s): r = s.p(evento(1, 30, material='ceramic')); s.assertEqual((r['itens'], r['faltas'][0]['estado']), ([], 'missing'))
    def test_acao_que_ninguem_gravou(s): r = s.p(evento(1, 30, action='teleport')); s.assertEqual((r['itens'], r['faltas'][0]['estado']), ([], 'missing'))
    def test_licenca_desconhecida_vira_bloqueado(s): s.bicho('dog', licenca='desconhecida'); r = s.p(s.rosna()); s.assertEqual((r['itens'], r['faltas'][0]['estado']), ([], 'blocked')); s.assertIn('licença', r['faltas'][0]['motivo'])
    def test_falta_opcional_continua_no_relatorio(s): s.bicho('lion'); r = s.p(s.rosna(optional=True)); s.assertFalse(r['faltas'][0]['critico']); s.assertEqual(Pl.cobertura(r, Pf.ler(s.d))['faltando'], ['e1'])


@unittest.skipIf(np is None, 'sem numpy')
class FolgaEMusica(unittest.TestCase):
    def setUp(s):
        s.t = tempfile.TemporaryDirectory(); s.d = s.t.name; fabrica(s.d); t = np.arange(SR * 6) / SR; x = np.where(t < 4, .97 * np.sin(2 * np.pi * 180 * t) * (np.sin(2 * np.pi * 2.2 * t) > 0), 0); sf.write(s.d + '/v.wav', x.astype(np.float32), SR)
        sf.write(s.d + '/som/arquivos/tom.wav', (.3 * np.sin(2 * np.pi * 700 * np.arange(SR * 9) / SR)).astype(np.float32), SR); j = ler(s.d + '/som/acervo.json'); j['sons'].append(dict(j['sons'][0], asset_id='tom', arquivo='som/arquivos/tom.wav', familia='musica', acoes=['music'], materiais=[], licenca='Mixkit-Music-Free', sha256=A.sha(s.d + '/som/arquivos/tom.wav'))); s.j = j; grava(s.d + '/som/acervo.json', j)
    def tearDown(s): s.t.cleanup()
    def roda(s, faixa=None, *mais, pasta='p', **perfil):
        P = ler(s.d + '/som/perfil.json'); P.update(perfil); grava(s.d + '/som/perfil.json', P); e = eventos([evento(1, 60)]); e.update(dict(musica=faixa) if faixa else {}); grava(s.d + '/e.json', e)
        return cli('mixar', '--raiz', s.d, '--eventos', s.d + '/e.json', '--voz', s.d + '/v.wav', '--pasta', s.d + '/' + pasta, *mais)
    def test_folga_da_voz_nao_muda_a_mix(s):
        s.assertEqual(s.roda()[0], 0); c, o = s.roda(pasta='q', folga_voz_dbtp=-3); s.assertEqual(c, 0, o); s.assertLess(20 * np.log10(np.abs(np.load(s.d + '/q/pistas/VOZ.npy')).max()), -2.9)
        a, b = (sf.read(s.d + f'/{p}/mix.wav')[0] for p in 'pq'); s.assertLess(20 * np.log10(np.abs(a - b).max() + 1e-9), -40)
    def test_canal_sem_permissao_nao_toca_musica(s): c, o = s.roda(dict(asset_id='tom')); s.assertEqual(c, 1); s.assertIn('não usa trilha', o); s.assertFalse(os.path.exists(s.d + '/p/mix.wav'))
    def test_musica_sem_licenca_bloqueia(s): s.j['sons'][-1]['licenca'] = 'desconhecida'; grava(s.d + '/som/acervo.json', s.j); c, o = s.roda(dict(asset_id='tom'), musica=dict(permitida=True)); s.assertEqual(c, 1); s.assertIn('licença', o)
    def test_musica_fica_abaixo_da_voz_e_sai_na_pausa(s):
        c, o = s.roda(dict(asset_id='tom', pausas=[dict(ini=4.4, fim=5.2, motivo='piada')]), musica=dict(permitida=True)); s.assertEqual(c, 0, o); m = np.load(s.d + '/p/pistas/TRILHA.npy')[:, 0]; v = np.load(s.d + '/p/pistas/VOZ.npy')[:, 0]; r = lambda x, a, b: float(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)))
        s.assertLess(20 * np.log10(r(m, .6, 3.6) / r(v, .6, 3.6)), -10); s.assertLess(r(m, 4.5, 5.1), r(m, .6, 3.6) * .02)
    def test_sem_musica_tira_so_a_musica(s): s.assertEqual(s.roda(dict(asset_id='tom'), '--sem-musica', musica=dict(permitida=True))[0], 0); s.assertEqual(float(np.abs(np.load(s.d + '/p/pistas/TRILHA.npy')).max()), 0.)
    def test_musica_nunca_entra_como_efeito(s): r = Pl.planejar(eventos([evento(1, 30, action='music', material=None)]), Pf.ler(s.d), A.Acervo(s.d), A.abrir(s.d + '/v.wav')); s.assertEqual(r['itens'], [])


@unittest.skipIf(np is None, 'sem numpy')
class Licenca(unittest.TestCase):
    def muda(s, d, **k): p = d + '/som/acervo.json'; j = ler(p); j['sons'][0].update(k); grava(p, j)
    def test_publico_recusa_o_que_nao_pode_redistribuir(s):
        with tempfile.TemporaryDirectory() as d: fabrica(d); s.muda(d, redistribuivel=False); s.assertNotIn('i1', A.Acervo(d, True).por_id); s.assertIn('i1', A.Acervo(d, False).por_id)
    def test_sem_licenca_ou_comercial_fica_fora(s):
        for k in (dict(licenca=None), dict(uso_comercial=False), dict(pagina=None)):
            with tempfile.TemporaryDirectory() as d: fabrica(d); s.muda(d, **k); s.assertNotIn('i1', A.Acervo(d, False).por_id, k)


@unittest.skipIf(np is None, 'sem numpy')
class Falhas(unittest.TestCase):
    """Nenhuma falha essencial pode virar um vídeo com cara de pronto."""
    def setUp(s): s.t = tempfile.TemporaryDirectory(); s.d = s.t.name; fabrica(s.d); voz(s.d)
    def tearDown(s): s.t.cleanup()
    def roda(s, L=None, bruto=None, **k):
        f = s.d + '/e.json'; Path(f).write_text(bruto if bruto is not None else json.dumps(eventos(L or [evento(1, 60)], **k))); return cli('mixar', '--raiz', s.d, '--eventos', f, '--voz', s.d + '/v.wav', '--pasta', s.d + '/p')
    def test_json_quebrado(s): c, o = s.roda(bruto='{'); s.assertEqual(c, 1); s.assertIn('JSON', o)
    def test_essencial_sem_som(s): c, o = s.roda([evento(1, 60, material='glass')]); s.assertEqual(c, 1); s.assertIn('e1', o); s.assertFalse(os.path.exists(s.d + '/p/mix.wav'))
    def test_sem_voz(s): os.remove(s.d + '/v.wav'); s.assertEqual(s.roda()[0], 1)
    def test_som_sumiu_do_disco(s): [os.remove(f'{s.d}/som/arquivos/i{i}.wav') for i in (1, 2, 3)]; c, o = s.roda(); s.assertEqual(c, 1, o); s.assertNotIn('Traceback', o)
    def test_som_trocado_no_disco(s): sf.write(s.d + '/som/arquivos/i1.wav', np.zeros(4800), SR); [os.remove(f'{s.d}/som/arquivos/i{i}.wav') for i in (2, 3)]; c, o = s.roda(); s.assertEqual(c, 1, o); s.assertNotIn('Traceback', o)
    def test_legado_nao_mexe(s): fabrica(s.d, modo='legado'); s.assertEqual(s.roda()[0], 3); s.assertFalse(os.path.exists(s.d + '/p/mix.wav'))
    def test_perfil_invalido(s): Path(s.d + '/som/perfil.json').write_text('{"modo": "x"}'); s.assertEqual(s.roda()[0], 1)


@unittest.skipIf(np is None, 'sem numpy')
class Mix(unittest.TestCase):
    """Vídeo com clarão no quadro do contato: o ataque tem de cair no mesmo quadro dentro do MP4 já codificado."""
    Q = [0, 45, 81, 118, 139, 163]
    @classmethod
    def setUpClass(c):
        c.t = tempfile.TemporaryDirectory(); d = c.d = c.t.name; fabrica(d); voz(d); grava(d + '/e.json', eventos([evento(i, q) for i, q in enumerate(c.Q)]))
        on = '+'.join(f'eq(n,{q})' for q in c.Q); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=black:s=64x112:r=30:d=6', '-vf', f"drawbox=color=white:t=fill:enable='{on}'", '-c:v', 'libx264', '-pix_fmt', 'yuv420p', d + '/m.mp4'], check=True)
        c.r = cli('mixar', '--raiz', d, '--eventos', d + '/e.json', '--voz', d + '/v.wav', '--video', d + '/m.mp4', '--saida', d + '/f.mp4', '--pasta', d + '/p')
    @classmethod
    def tearDownClass(c): c.t.cleanup()
    def test_saiu(s): s.assertEqual(s.r[0], 0, s.r[1])
    def test_imagem_nao_muda(s): s.assertEqual(C.md5_video(s.d + '/m.mp4'), C.md5_video(s.d + '/f.mp4'))
    def test_som_no_quadro_do_clarao(s):
        y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', s.d + '/f.mp4', '-vf', 'scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout, np.uint8); s.assertEqual([int(i) for i in np.flatnonzero(y > 128)], s.Q)
        P = Pf.ler(s.d); pl = ler(s.d + '/p/plano.json'); g = ler(s.d + '/p/relatorio_mix.json')['master']['ganho_db']; R = C.contatos(s.d + '/f.mp4', pl, P, A.Acervo(s.d), s.d + '/p/pistas', g)
        s.assertEqual(len(R), 6)
        for q, r in zip(s.Q, R): s.assertTrue(r['ok'], r); s.assertLess(abs(r['t_ataque'] - q / 30), 1 / 60, r)
    def test_conferir_acusa_atraso(s):
        a = s.d + '/atrasado.mp4'; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', s.d + '/f.mp4', '-c:v', 'copy', '-af', 'adelay=70:all=1', '-c:a', 'aac', a], check=True); g = ler(s.d + '/p/relatorio_mix.json')['master']['ganho_db']
        R = C.contatos(a, ler(s.d + '/p/plano.json'), Pf.ler(s.d), A.Acervo(s.d), s.d + '/p/pistas', g); s.assertFalse(any(r['ok'] for r in R))
    def test_volume_e_pico(s): m = mesa.medir(s.d + '/f.mp4'); s.assertLess(m['pico_dbtp'], -1.); s.assertAlmostEqual(m['lufs'], Pf.ler(s.d)['master']['lufs'], delta=1.)
    def test_pistas_somam_a_mix(s):
        g = ler(s.d + '/p/relatorio_mix.json')['master']; x, _ = sf.read(s.d + '/p/mix.wav'); y = np.concatenate(list(mesa.somar(s.d + '/p/pistas', len(x)))) * 10 ** (g['ganho_db'] / 20); s.assertGreater(float(np.corrcoef(x[:, 0], y[:, 0])[0, 1]), .98)
    def test_pico_do_aac_e_corrigido_sozinho(s):
        with tempfile.TemporaryDirectory() as d:
            fabrica(d, master=dict(lufs=-12, pico_dbtp=-1)); c, o = cli('mixar', '--raiz', d, '--eventos', s.d + '/e.json', '--voz', s.d + '/v.wav', '--video', s.d + '/m.mp4', '--saida', d + '/f.mp4', '--pasta', d + '/p'); s.assertEqual(c, 0, o)
            s.assertIn('folga_aac_db', ler(d + '/p/relatorio_mix.json')['master']); s.assertLessEqual(mesa.medir(d + '/f.mp4')['pico_dbtp'], -1.)
    def test_mono_nao_perde_volume(s): x = A.abrir(s.d + '/v.wav'); v, _ = sf.read(s.d + '/v.wav', dtype='float32'); s.assertEqual(x.shape[1], 2); s.assertAlmostEqual(float(np.abs(x).max()), float(np.abs(v).max()), places=5)
    def test_voz_nao_muda_com_os_efeitos(s):
        v, _ = sf.read(s.d + '/v.wav', dtype='float32'); m = np.load(s.d + '/p/pistas/VOZ.npy'); s.assertEqual(float(np.abs(m[:, 0] - v[:len(m)]).max()), 0.)
    def test_reaproveita_o_que_nao_mudou(s):
        e = ler(s.d + '/e.json'); e['eventos'][0]['intensity'] = 3; grava(s.d + '/e2.json', e); c, o = cli('mixar', '--raiz', s.d, '--eventos', s.d + '/e2.json', '--voz', s.d + '/v.wav', '--pasta', s.d + '/p2'); c, o = cli('mixar', '--raiz', s.d, '--eventos', s.d + '/e.json', '--voz', s.d + '/v.wav', '--pasta', s.d + '/p2')
        s.assertIn('refeitas: FOLEY', o); s.assertNotIn('AMBIENCIA', o)



class TrilhaAprovada(unittest.TestCase):
    """A trilha votada pelo dono entra no mixador antigo; sem voto ou sem arquivo, para com aviso."""
    def test_sem_aprovacao_nao_ha_trilha(s):
        import tempfile
        from som import mesa
        with tempfile.TemporaryDirectory() as d:
            os.makedirs(os.path.join(d, 'som'))
            with open(os.path.join(d, 'som', 'perfil.json'), 'w') as f: json.dump(dict(versao=1, canal='x', modo='legado'), f)
            with s.assertRaises(ValueError): mesa.trilha_aprovada(d, np.zeros((48000, 2), np.float32))


if __name__ == '__main__': unittest.main()
