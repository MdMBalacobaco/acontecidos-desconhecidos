"""Direção vocal: contrato, normalização, adaptadores simulados, cache, cota, falhas, relógio e mostrar × narrar. Não usa rede nem cota."""
import copy, io, json, os, sys, tempfile, unittest, wave
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from voz import contrato, lexico, mostrar, motores, oficina as O  # noqa: E402

try:
    import numpy as np
    from voz import alinhar, relogio
except ImportError: np = None


def plano(*beats): return dict(schema_version=1, channel_id='t', script_id='s', voice_profile_id='p', beats=[dict(id=f'b{i}', purpose='setup', **b) for i, b in enumerate(beats, 1)])


def onda(s=1., taxa=24000):
    b = io.BytesIO()
    with wave.open(b, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(taxa); w.writeframes(b'\1\0' * int(s * taxa))
    return b.getvalue()



def _precisa(caso, modulo):
    """biblioteca de áudio só existe no ambiente de voz: sem ela o teste é pulado, não quebra"""
    try: return __import__(modulo)
    except ImportError: caso.skipTest(f'{modulo} não instalado')


class Falso(motores.Gemini38):
    def __init__(s, *passos): s.passos, s.n = list(passos), 0
    def gerar(s, corpo, perfil):
        s.n += 1; x = s.passos.pop(0) if s.passos else onda()
        if isinstance(x, Exception): raise x
        return x, {}


P = dict(motor='gemini-3.8', modelo='m', voz='Charon', idioma='pt-BR')


class Contrato(unittest.TestCase):
    def test_aceita_e_recusa(s):
        s.assertEqual(contrato.validar(plano(dict(spoken_text='Oi.'))), [])
        for ruim in (dict(spoken_text='[rindo] Oi.'), dict(spoken_text='(sussurrando) Oi.'), dict(spoken_text=''), dict(spoken_text='Oi.', tom='x'), dict(spoken_text='Oi.', emphasis=['tchau']),
                     dict(visual_only=True, duration_s=1), dict(visual_only=True, duration_s=1, visual_events=['x'], spoken_text='Oi.'), dict(spoken_text='Oi.', av=dict(relation='reforco_util'))):
            s.assertTrue(contrato.validar(plano(ruim)), ruim)

    def test_id_repetido(s):
        p = plano(dict(spoken_text='Oi.'), dict(spoken_text='Tchau.')); p['beats'][1]['id'] = 'b1'; s.assertTrue(contrato.validar(p))


class Normaliza(unittest.TestCase):
    def test_leitura(s):
        for a, b in {'25 °C': 'vinte e cinco graus Celsius', '-5 °C': 'menos cinco graus Celsius', '1.325': 'mil trezentos e vinte e cinco', '0,001 W': 'zero vírgula zero zero um watt', '32.000 soldados': 'trinta e dois mil soldados',
                     '200 pessoas': 'duzentas pessoas', '15/11': 'quinze de novembro', '14h30': 'quatorze horas e trinta', '9,8 m/s²': 'nove vírgula oito metros por segundo ao quadrado', '50%': 'cinquenta por cento'}.items():
            s.assertEqual(lexico.normalizar(a)[0], b, a)

    def test_lexico_e_trocas(s):
        t, q = lexico.normalizar('Modena tinha 7 mil.', {'termos': {'Modena': 'Módena'}}); s.assertEqual(t, 'Módena tinha sete mil.'); s.assertIn(('Modena', 'Módena'), q)

    def test_simbolo_sem_leitura_para(s):
        with s.assertRaises(ValueError): O.preparar(plano(dict(spoken_text='A #1 é boa.')), {})


class Adaptadores(unittest.TestCase):
    def test_direcao_fora_do_texto(s):
        p = O.preparar(plano(dict(spoken_text='Tentei bonjour.', style='dry', emphasis=['bonjour'], pause_after='curta')), {}); c, _ = motores.Gemini38().pedido(p, dict(P, enfase='caps')); q = c['contents'][0]['parts'][0]
        s.assertNotIn('dry', q['text']); s.assertIn('dry', q['speech_metadata']['style']); s.assertIn('BONJOUR', q['text']); s.assertIn('<short pause>', q['text'])

    def test_motor_sem_direcao_avisa(s):
        c, av = motores.Kokoro().pedido(O.preparar(plano(dict(spoken_text='Oi.', style='dry')), {}), {}); s.assertTrue(av); s.assertEqual(c['trechos'][0]['estilo'], '')

    def test_azure_escapa_e_nao_chama_sem_chave(s):
        c, _ = motores.Azure().pedido(O.preparar(plano(dict(spoken_text='Pai e filho.')), {}), dict(voz='pt-BR-AntonioNeural')); s.assertIn('<voice name="pt-BR-AntonioNeural">', c['ssml'])
        a = {k: os.environ.pop(k, None) for k in ('AZURE_SPEECH_KEY', 'AZURE_SPEECH_REGION')}
        try:
            with s.assertRaises(motores.Definitivo): motores.Azure().gerar(c, {})
        finally: os.environ.update({k: v for k, v in a.items() if v})


class Oficina(unittest.TestCase):
    def setUp(s): s.t = tempfile.TemporaryDirectory(); s.c = s.t.name + '/c'; s.pl = plano(dict(spoken_text='Oi.')); s.orc = O.Orcamento(s.t.name + '/q.json', {'m': 3})
    def tearDown(s): s.t.cleanup()
    def g(s, m, pl=None, pf=P, **k): return O.gerar(pl or s.pl, pf, {}, s.c, s.orc, motor=m, dormir=lambda x: None, **k)

    def test_cache_nao_gasta(s):
        m = Falso(); s.assertFalse(s.g(m)['cache']); s.assertTrue(s.g(m)['cache']); s.assertEqual((m.n, s.orc.usado('m')), (1, 1))

    def test_mudou_direcao_ou_voz_muda_chave(s):
        k = lambda pl, pf=P: s.g(Falso(), pl, pf, simular=True)['chave']; q = copy.deepcopy(s.pl); q['beats'][0]['style'] = 'dry'
        s.assertEqual(len({k(s.pl), k(q), k(s.pl, dict(P, voz='Puck'))}), 3); s.assertEqual(k(s.pl), k(s.pl, dict(P, python='/x', aprovado=True)))

    def test_cache_corrompido_refaz(s):
        m = Falso(); w = s.g(m)['wav']; Path(w).write_bytes(b'x'); s.assertFalse(s.g(m)['cache']); s.assertEqual(m.n, 2)

    def test_tentativas_contam_na_cota_e_tem_limite(s):
        m = Falso(*[motores.Passageiro('500')] * 5)
        with s.assertRaises(motores.Passageiro): s.g(m)
        s.assertEqual((m.n, s.orc.usado('m')), (3, 3))
        with s.assertRaises(motores.SemCota): s.g(Falso())

    def test_erro_definitivo_e_cota_nao_repetem(s):
        for e in (motores.Definitivo('403'), motores.SemCota('dia')):
            m = Falso(e)
            with s.assertRaises(type(e)): s.g(m)
            s.assertEqual(m.n, 1)
        s.assertFalse(os.path.exists(s.c) and [x for x in os.listdir(s.c) if x.endswith('.wav')])

    def test_simular_nao_chama(s): m = Falso(); s.assertTrue(s.g(m, simular=True)['simulado']); s.assertEqual((m.n, s.orc.usado('m')), (0, 0))

    def test_rejeitado_sai_do_cache(s):
        m = Falso(); r = s.g(m); O.separar(r, s.c, False, 'grave demais'); s.assertFalse(s.g(m)['cache'])

    def test_sem_segredo_no_manifesto(s):
        os.environ['GEMINI_API_KEY'] = 'segredo-xyz'
        try: r = s.g(Falso()); s.assertNotIn('segredo-xyz', Path(r['wav'][:-4] + '.json').read_text())
        finally: os.environ.pop('GEMINI_API_KEY')


class Parada(unittest.TestCase):
    """Acabou a cota ou o serviço caiu: para, avisa, preserva o cache, bloqueia o episódio e retoma sem gastar o que já existe."""
    def setUp(s):
        s.t = tempfile.TemporaryDirectory(); s.r = s.t.name; s.par = s.r + '/logs/voz_parada.json'; s.pl = plano(dict(spoken_text='Oi.')); s.cfg = dict(modo='ativa', cache='c', perfis={'p': dict(P, aprovado=True)})
    def tearDown(s): s.t.cleanup()
    def g(s, m): return O.gerar(s.pl, s.cfg['perfis']['p'], {}, s.r + '/c', None, motor=m, dormir=lambda x: None)

    def test_ciclo_completo(s):
        s.assertFalse(O.situacao(s.pl, s.cfg, {}, s.r)[0])                                   # sem voz: não segue
        with s.assertRaises(motores.SemCota) as e: s.g(Falso(motores.SemCota('cota diária')))
        p = O.parar(s.par, s.pl, P, str(e.exception), 'cota'); s.assertTrue(p['tentar_depois_de']); ok, rec = O.situacao(s.pl, s.cfg, {}, s.r)
        s.assertFalse(ok); s.assertIn('Nenhuma outra voz', rec); s.assertEqual(p['voz'], 'Charon')
        s.g(Falso()); s.assertFalse(O.situacao(s.pl, s.cfg, {}, s.r)[0])                      # parada aberta ainda bloqueia
        O.retomar(s.par, 's'); s.assertTrue(O.situacao(s.pl, s.cfg, {}, s.r)[0]); m = Falso(); s.assertTrue(s.g(m)['cache']); s.assertEqual(m.n, 0)
        s.pl['beats'][0]['spoken_text'] = 'Outro.'; s.assertFalse(O.situacao(s.pl, s.cfg, {}, s.r)[0])   # texto mudou: a voz antiga não serve

    def test_perfil_nao_aprovado_nao_segue(s): s.cfg['perfis']['p'].pop('aprovado'); s.g(Falso()); s.assertFalse(O.situacao(s.pl, s.cfg, {}, s.r)[0])

    def test_aprovar_nao_invalida_cache(s): s.assertEqual(O.chave(P, {}), O.chave(dict(P, aprovado=True, aprovacao='x', nota='y'), {}))

    def test_erros_http(s):
        import io as _io, urllib.error, urllib.request
        def resp(cod, corpo):
            def f(*a, **k): raise urllib.error.HTTPError('u', cod, '', {}, _io.BytesIO(corpo.encode()))
            return f
        o = urllib.request.urlopen
        try:
            for cod, corpo, tipo in ((429, '"quotaId": "GenerateRequestsPerDayPerProject"', motores.SemCota), (429, 'PerMinute', motores.Passageiro), (503, '', motores.Passageiro), (403, 'billing required', motores.Bloqueado), (400, 'texto', motores.Definitivo)):
                urllib.request.urlopen = resp(cod, corpo)
                with s.assertRaises(tipo) as e: motores.Gemini38().gerar({}, P)
                s.assertIs(type(e.exception), tipo)
            urllib.request.urlopen = lambda *a, **k: (_ for _ in ()).throw(TimeoutError('tempo'))
            with s.assertRaises(motores.Passageiro): motores.Gemini38().gerar({}, P)
        finally: urllib.request.urlopen = o

    def test_manifesto_completo(s):
        m = s.g(Falso())['manifesto']
        for k in ('sha256', 'sha256_texto', 'taxa', 'duracao_s', 'versoes', 'perfil', 'pedido', 'gerado'): s.assertTrue(m[k], k)

    def test_casos_ambiguos_vao_para_o_ouvido(s):
        r = O.rever(dict(trocadas=[('bordo', 'bordô')], a_mais=['playful'], medidas=dict(maior_pausa=2.))); s.assertEqual(len(r), 3)


class RiscoDeCorte(unittest.TestCase):
    A = plano(dict(spoken_text='Ele abriu a porta. O chinelo voou.'))
    def d(s, **c): p = plano(dict(spoken_text='E era o meu.')); p['beats'][0]['av'] = dict(relation='complementar', seen='porta', **({'corte': c} if c else {})); return [x[0] for x in mostrar.risco(s.A, p)]
    def test_sem_classe_avisa(s): s.assertEqual(set(s.d()), {'WARN'})
    def test_essencial_sem_prova_barra(s): s.assertIn('FAIL', s.d(classe='essencial', prova=dict(quem='Valdo')))
    def test_redundante_passa(s): s.assertEqual(s.d(classe='redundante'), [])
    def test_fato_nunca_sai_da_fala(s):
        a = plano(dict(spoken_text='Pesava trinta quilos.'), dict(spoken_text='Fim.')); p = plano(dict(spoken_text='Fim.', av=dict(relation='complementar', seen='x', corte=dict(classe='redundante')))); s.assertIn('FAIL', [x[0] for x in mostrar.risco(a, p)])


@unittest.skipIf(np is None, 'sem numpy: testes de relógio não rodaram')
class Relogio(unittest.TestCase):
    R = dict(duracao=4., palavras=[dict(w='Oi', beat='a', t0=0., t1=.5, conf='alta'), dict(w='grito.', beat='a', t0=.5, t1=1., conf='alta'), dict(w='Grito', beat='c', t0=3., t1=3.5, conf='media')], beats=[dict(id='a', t0=0., t1=1.), dict(id='b', t0=1., t1=3.), dict(id='c', t0=3., t1=3.5)])

    def test_eventos(s):
        e = relogio.eventos(dict(x=dict(at='grito', plus=.1), y=dict(after='x', plus=.2), z=dict(at='grito', n=2), g=dict(beat='b', u=.5)), s.R)
        s.assertEqual([e[k]['t'] for k in 'xyzg'], [.6, .8, 3., 2.]); s.assertEqual(e['z']['conf'], 'media')

    def test_eventos_ruins(s):
        for d in (dict(x=dict(at='nada')), dict(x=dict(after='y'), y=dict(after='x')), dict(x=dict(at='grito', plus=9))):
            with s.assertRaises(ValueError): relogio.eventos(d, s.R)

    def test_ordem_monotona(s):
        s.assertEqual(alinhar.conferir(s.R['palavras'], 4.), []); s.assertTrue(alinhar.conferir(list(reversed(s.R['palavras'])), 4.)); s.assertTrue(alinhar.conferir(s.R['palavras'], 3.))

    def test_montar_abre_silencio_e_desloca(s):
        try: import soundfile
        except ImportError: s.skipTest('sem soundfile')
        sr = 24000; a = np.zeros(2 * sr, np.float32); t = np.arange(sr // 2) / sr; a[2400:2400 + sr // 2] = a[30000:30000 + sr // 2] = .3 * np.sin(2 * np.pi * 200 * t)
        with tempfile.TemporaryDirectory() as d:
            soundfile.write(d + '/a.wav', a, sr); p = plano(dict(spoken_text='Um.'), dict(visual_only=True, duration_s=1.5, visual_events=['x']), dict(spoken_text='Dois.'))
            W = [dict(w='Um.', beat='b1', t0=.1, t1=.6, conf='alta'), dict(w='Dois.', beat='b3', t0=1.25, t1=1.75, conf='alta')]; m = relogio.montar(p, d + '/a.wav', W, d + '/o.wav'); y, _ = soundfile.read(d + '/o.wav')
            w = m['palavras'][1]; s.assertAlmostEqual(w['t0'], 1.25 + 1.5, delta=.02); i = int(w['t0'] * sr); s.assertLess(abs(y[i - 1200:i - 240]).max(), .01); s.assertGreater(abs(y[i + 480:i + 2400]).max(), .2)
            b = {x['id']: x for x in m['beats']}['b2']; s.assertAlmostEqual(b['t1'] - b['t0'], 1.5, delta=.01); s.assertLess(abs(y[int(b['t0'] * sr) + 240:int(b['t1'] * sr) - 240]).max(), .01)


@unittest.skipIf(np is None, 'sem numpy')
class Longa(unittest.TestCase):
    def test_iguala_volume_e_avisa_deriva(s):
        soundfile = _precisa(s, 'soundfile'); from voz import longa, medir; sr = 24000; t = np.arange(4 * sr) / sr
        with tempfile.TemporaryDirectory() as d:
            for i, (hz, g) in enumerate(((120, .1), (120, .16), (170, .1)), 1): soundfile.write(f'{d}/{i}.wav', np.concatenate([np.zeros(sr // 2), g * np.sign(np.sin(2 * np.pi * hz * t)), np.zeros(sr)]), sr)
            r = longa.juntar([f'{d}/{i}.wav' for i in (1, 2, 3)], d + '/o.wav'); y, _ = soundfile.read(d + '/o.wav')
            s.assertEqual(len(r['emendas']), 2); s.assertTrue(any('bloco 3' in x for x in r['avisos'])); e = [np.sqrt(np.mean(y[int((a + 1) * sr):int((a + 2) * sr)] ** 2)) for a in (0, r['emendas'][0])]
            s.assertLess(abs(20 * np.log10(e[0] / e[1])), .5); k = int(r['emendas'][0] * sr); s.assertEqual(float(np.abs(y[k - 1000:k + 1000]).max()), 0.)


class Desligar(unittest.TestCase):
    def test_modo_anterior_nao_gera(s):
        import subprocess
        with tempfile.TemporaryDirectory() as d:
            os.makedirs(d + '/editorial'); Path(d + '/editorial/voz.json').write_text(json.dumps(dict(modo='anterior', producao='atual', perfis={}))); Path(d + '/p.json').write_text(json.dumps(plano(dict(spoken_text='Oi.'))))
            r = subprocess.run([sys.executable, str(Path(__file__).resolve().parent.parent / 'tools/voz.py'), 'gerar', d + '/p.json'], env=dict(os.environ, VOZ_RAIZ=d), capture_output=True, text=True); s.assertEqual(r.returncode, 1); s.assertIn('desligada', r.stdout)


class Mostrar(unittest.TestCase):
    def test_avisos(s):
        n = lambda b: [x[0] for x in mostrar.conferir(plano(b))]
        s.assertEqual(n(dict(spoken_text='E o chinelo era meu.', av=dict(relation='complementar', seen='ele com a marca da sola no rosto'))), [])
        s.assertEqual(n(dict(spoken_text='A galinha derruba a xícara.', av=dict(relation='complementar', seen='galinha derruba xícara'))), ['WARN'])
        s.assertEqual(n(dict(spoken_text='x.', av=dict(relation='conflito', seen='y'))), ['FAIL'])
        s.assertIn('FAIL', n(dict(visual_only=True, duration_s=2, visual_events=['x'], av=dict(relation='complementar', seen='placa com seiscentas mil pessoas', gag='x'))))

    def test_comparar(s):
        a = plano(dict(spoken_text='Oi. A galinha derrubou a xícara. Sumiu isto.')); d = plano(dict(spoken_text='Oi.'), dict(visual_only=True, duration_s=2, visual_events=['galinha derruba a xícara'], av=dict(relation='complementar', seen='galinha e xícara')))
        s.assertEqual([x[0] for x in mostrar.comparar(a, d)['linhas']], ['mantido', 'transferido para a cena', 'removido'])


RAIZ_NUCLEO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class TesteSincronia(unittest.TestCase):
    def test_acha_o_corte_na_imagem(self):
        import shutil, subprocess, sys, tempfile
        try: import numpy  # noqa: F401
        except ImportError: self.skipTest('sem numpy')
        if not shutil.which('ffmpeg'): self.skipTest('sem ffmpeg')
        sys.path.insert(0, os.path.join(RAIZ_NUCLEO, 'tools')); import sincronia
        with tempfile.TemporaryDirectory() as d:
            v = d + '/v.mp4'; subprocess.run(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'color=red:s=72x128:r=30:d=1', '-f', 'lavfi', '-i', 'color=blue:s=72x128:r=30:d=1', '-filter_complex', '[0][1]concat=n=2', '-pix_fmt', 'yuv420p', v], check=True)
            D, n = sincronia.cortes_da_imagem(v); self.assertEqual(n, 60); self.assertEqual(int(D.argmax()) + 1, 30)


class TesteQuadros(unittest.TestCase):
    def test_acha_faixas_e_quadro_vazio(self):
        import shutil, subprocess, sys, tempfile
        try: import numpy  # noqa: F401
        except ImportError: self.skipTest('sem numpy')
        if not shutil.which('ffmpeg'): self.skipTest('sem ffmpeg')
        sys.path.insert(0, os.path.join(RAIZ_NUCLEO, 'tools')); import quadros
        with tempfile.TemporaryDirectory() as d:
            a = 'testsrc2=s=216x384:r=10:d=1'; v = d + '/v.mp4'
            subprocess.run(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', a, '-f', 'lavfi', '-i', a, '-f', 'lavfi', '-i', 'color=black:s=216x384:r=10:d=0.3', '-filter_complex', '[0]split[a][b];[1]crop=216:128:0:0,split=3[x][y][z];[x][y][z]vstack=3[f];[2]split[p][u];[a][f][p][b][u]concat=n=5', '-pix_fmt', 'yuv420p', v], check=True)
            r = quadros.ver(v); self.assertEqual(r['faixas'], list(range(10, 20))); self.assertEqual(r['vazios'], [20, 21, 22])


if __name__ == '__main__': unittest.main()
