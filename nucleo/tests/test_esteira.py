"""Esteira: uma fábrica de brinquedo, com ferramentas de verdade (ffmpeg quando há), servidor falso local e nenhuma rede externa."""
import http.server, json, os, shutil, signal, subprocess, sys, tempfile, threading, time, unittest
from datetime import datetime, timedelta, timezone
from unittest import mock
N = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, N)
from editorial import decisoes as DC  # noqa: E402
from esteira import agenda, cache as K, contrato as C, envio as S, guarda as G, loja as L, motor as M, painel, portoes as P  # noqa: E402
FALAS = ['Você abre a geladeira.', 'Ela abre você.']
PF = 'FIXTURE de teste automático, não é voto'
FF = bool(shutil.which('ffmpeg'))
# ferramenta de brinquedo: junta as entradas na saída e conta quantas vezes rodou
FERR = '''import os,sys,time
nome,saida,*ent=sys.argv[1:]
open("rodadas.txt","a").write(nome+"\\n")
f="falha_"+nome
if os.path.exists(f):
    m=open(f).read().split("|"); n=int(m[1])
    if n: open(f,"w").write(m[0]+"|"+str(n-1)+"|"+m[2]); print(m[2]); sys.exit(int(m[0]))
if os.path.exists("lento_"+nome): open("comecou","w").write(str(os.getpid())); time.sleep(float(open("lento_"+nome).read()))
os.makedirs(os.path.dirname(saida) or ".",exist_ok=True)
open(saida,"w").write(nome+":"+"|".join(open(e).read() for e in ent))
'''


class Base(unittest.TestCase):
    def setUp(s):
        s.r = os.path.realpath(tempfile.mkdtemp(prefix='esteira_')); s.addCleanup(shutil.rmtree, s.r, True); w = s.w
        w('canal.json', dict(canal='fisica', nome='Brinquedo', publico=False, formatos={'f': {}})); w('f.py', FERR); w('p/voz.json', dict(channel_id='fisica', beats=[dict(id=f'L{i}', spoken_text=t) for i, t in enumerate(FALAS)]))
        s.rot = dict(id='rot', canal='fisica', linhas=[dict(id=f'L{i}', fala=t) for i, t in enumerate(FALAS)], fatos=[], dados=[], calculos=[]); w('roteiros_propostos/rot/roteiro_editorial.json', s.rot); w('p/direcao.json', dict(camera='a', nota='x')); w('p/leg.json', dict(cor='branca')); w('p/som.txt', 'plim')
        w('editorial/perfil.json', dict(canal='fisica', escrita={}, series={})); w('p/relogio.json', dict(duracao=1.0)); w('esteira/episodios/ep.json', dict(episode_id='ep', canal='fisica', formato='f', roteiro='rot', voz_plano='p/voz.json', projeto='p', publicacao=dict(titulo='Um título', descricao='Uma descrição.', hashtags=['#a'])))
        f = lambda i, est, sai, *ent, **k: dict(id=i, estado=est, entradas=list(ent), comandos=[['{py}', 'f.py', i, sai, *[e.split('#')[0] for e in ent]]], saidas={i: sai}, **k)
        s.cfg = dict(canal='fisica', modulos_python=[], precisa_asr=False, ferramentas=[], disco_min_mb=1, ttl_s=2, quadros=dict(de='p/relogio.json', campo='duracao'), destinos=dict(youtube=dict(conta='C1'), tiktok=dict(conta='C2')), publicacao=dict(ao_vivo=False),
                     etapas=[f('voz', 'VOICE', 'o/voz', 'p/voz.json'), f('tempo', 'TIMELINE', 'o/tempo', 'o/voz'), f('imagem', 'RENDER', 'o/imagem', 'o/tempo', 'p/direcao.json#camera', recurso='render'), f('som', 'MIX', 'o/som', 'o/voz', 'o/tempo', 'p/som.txt'), f('legendas', 'CAPTIONS', 'o/leg', 'o/tempo', 'p/leg.json'), f('master', 'MASTER', 'o/final', 'o/imagem', 'o/som')]); s.salva()
        w('som/acervo.json', dict(versao=1, sons=[]))
        s.voto('aprovar'); s.pp = [mock.patch.object(M.Esteira, 'final', lambda *a: [dict(code='OK', severity='BLOCKER', status='PASS', stage='final', evidence='', fix_hint='')]), mock.patch.object(P, '_py', lambda *a: subprocess.CompletedProcess(a, 0, '3 sons liberados, 0 recusados', ''))]
        [p.start() for p in s.pp]; s.addCleanup(mock.patch.stopall)
    def w(s, p, d): p = os.path.join(s.r, p); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf-8').write(d if isinstance(d, str) else json.dumps(d, ensure_ascii=False))
    def salva(s): s.w('esteira.json', s.cfg)
    def voto(s, d, **k): D = DC.ler(s.r); DC.registrar(D, 'roteiro', 'rot', d, PF, sha256=DC.sha_roteiro(s.rot), **k); os.makedirs(s.r + '/editorial', exist_ok=True); DC.gravar(s.r, D)
    def E(s): return M.Esteira(s.r, comum=os.path.join(s.r, 'comum'))
    def rodadas(s, zera=True):
        p = s.r + '/rodadas.txt'; x = open(p).read().split() if os.path.exists(p) else []
        if zera and x: os.remove(p)
        return x
    def pronto(s): E = s.E(); E.planejar('ep'); return E, E.rodar('ep')
    def cod(s, c, f, *a, **k):
        with s.assertRaises(C.Erro) as x: f(*a, **k)
        s.assertEqual(x.exception.codigo, c); return x.exception


class Contrato(Base):
    def test_tabela(s):
        for a in C.CAMINHO + C.PARADAS: s.assertIn(a, C.T); s.assertIn(a, C.PT)
        for a, b in (('PRODUCTION_PLAN', 'RENDER'), ('FINAL_QA', 'PACKAGE_READY'), ('PACKAGE_READY', 'DISPATCH_READY'), ('UNKNOWN_REMOTE_STATUS', 'UPLOAD_PENDING'), ('CANCELLED', 'PREFLIGHT'), ('BLOCKED', 'RENDER'), ('SCRIPT_CANDIDATE', 'SCRIPT_APPROVED')): s.cod('TRANSICAO_PROIBIDA', C.transicao, a, b)
    def test_job(s): E = s.E(); j = E.planejar('ep'); s.assertEqual(C.validar_job(j), []); s.assertEqual(set(C.CAMPOS), set(j)); s.assertTrue(C.validar_job(dict(j, state='X', schema_version=9))); s.assertTrue(j['dry_run'])
    def test_caminhos(s):
        os.symlink('/etc', s.r + '/fora')
        for p in ('../x', '/etc/passwd', 'fora/passwd', ''): s.assertRaises(C.Erro, C.dentro, s.r, p)
        s.cod('NOME_INVALIDO', s.E().planejar, '../ep'); f = json.load(open(s.r + '/esteira/episodios/ep.json')); s.w('esteira/episodios/ep.json', dict(f, projeto='../../x')); s.cod('CAMINHO_FORA_DA_FABRICA', s.E().planejar, 'ep')
    def test_duplicado(s): E = s.E(); E.planejar('ep'); s.cod('JOB_DUPLICADO', E.planejar, 'ep')
    def test_trabalhadores(s):
        """A máquina manda no número; ele não muda a chave, porque a imagem é a mesma."""
        s.cfg['trabalhadores'] = 3; s.cfg['etapas'][2]['comandos'][0].append('p/leg.json'); s.cfg['etapas'][2]['ambiente'] = dict(N='{trabalhadores}'); s.salva(); E = s.E(); s.assertEqual(E.trabalhadores(), '3'); E._chave = ''; s.assertEqual(E.ambiente(s.cfg['etapas'][2], 'x')['N'], '3'); E, j = s.pronto(); s.rodadas()
        with mock.patch.dict(os.environ, ESTEIRA_TRABALHADORES='1'): s.assertEqual(E.trabalhadores(), '1'); E.rodar('ep'); s.assertEqual(s.rodadas(), [])
        with mock.patch.dict(os.environ, ESTEIRA_TRABALHADORES='muitos'): s.cod('CONFIG', E.trabalhadores)
    def test_sem_shell(s): s.w('p/som.txt', '$(touch invadiu); `touch invadiu`'); s.pronto(); s.assertFalse(os.path.exists(s.r + '/invadiu'))


class Fluxo(Base):
    def test_tudo_e_cache(s):
        E, j = s.pronto(); s.assertEqual(j['state'], 'AWAITING_FINAL_APPROVAL'); s.assertEqual(s.rodadas(), ['voz', 'tempo', 'imagem', 'som', 'legendas', 'master']); E.rodar('ep'); s.assertEqual(s.rodadas(), [])
        h = [x['para'] for x in E.loja.historico(j['job_id'])]; s.assertLess(h.index('RENDER'), h.index('MIX')); s.assertIn('FINAL_QA', h)
    def test_invalidacao_minima(s):
        E, j = s.pronto(); s.rodadas()
        for arq, novo, quer in (('p/leg.json', dict(cor='amarela'), ['legendas']), ('p/direcao.json', dict(camera='a', nota='outra'), []), ('p/direcao.json', dict(camera='b', nota='outra'), ['imagem', 'master']), ('p/som.txt', 'bum', ['som', 'master'])): s.w(arq, novo); E.rodar('ep'); s.assertEqual(s.rodadas(), quer, arq)
        f = json.load(open(s.r + '/esteira/episodios/ep.json')); f['publicacao']['descricao'] = 'Outra.'; s.w('esteira/episodios/ep.json', f); E.rodar('ep'); s.assertEqual(s.rodadas(), [])
        v = json.load(open(s.r + '/p/voz.json')); v['beats'][0]['direcao'] = 'sussurro'; s.w('p/voz.json', v); E.rodar('ep'); s.assertEqual(s.rodadas(), ['voz', 'tempo', 'imagem', 'som', 'legendas', 'master'])
    def test_volta_atras_usa_cache(s): E, j = s.pronto(); s.w('p/som.txt', 'bum'); E.rodar('ep'); s.rodadas(); s.w('p/som.txt', 'plim'); E.rodar('ep'); s.assertEqual(s.rodadas(), []); s.assertIn('plim', open(s.r + '/o/final').read())
    def test_cache_estragado(s):
        E, j = s.pronto(); s.rodadas(); k = next(x for x in j['stages'] if x['id'] == 'som')['key']; open(s.r + f'/.esteira/cache/som/{k}/arquivos/som', 'w').write('lixo'); os.remove(s.r + '/o/som'); E.rodar('ep'); s.assertEqual(s.rodadas(), ['som']); s.assertTrue(os.listdir(s.r + '/.esteira/cache/_quarentena'))
    def test_edicao_a_mao_preservada(s): E, j = s.pronto(); open(s.r + '/o/som', 'w').write('meu ajuste'); E.rodar('ep'); g = s.r + '/.esteira/anteriores/ep'; s.assertIn('meu ajuste', [open(os.path.join(g, x)).read() for x in os.listdir(g)])
    def test_passageira_repete_definitiva_nao(s):
        s.cfg['etapas'][3].update(tentativas=3, espera_s=.01); s.salva(); s.w('falha_som', '75|2|ECONNRESET'); E, j = s.pronto(); s.assertEqual(j['state'], 'AWAITING_FINAL_APPROVAL'); s.assertEqual(s.rodadas().count('som'), 3)
        s.w('p/som.txt', 'z'); s.w('falha_som', '1|9|erro de verdade'); j = E.rodar('ep'); s.assertEqual((j['state'], j['error_code']), ('FAILED_FINAL', 'COMANDO_FALHOU')); s.assertEqual(s.rodadas().count('som'), 1)
        s.w('falha_som', '75|9|HTTP 503'); j = E.rodar('ep'); s.assertEqual(j['state'], 'FAILED_RETRYABLE'); s.assertEqual(s.rodadas().count('som'), 3)
        os.remove(s.r + '/falha_som'); j = E.rodar('ep'); s.assertEqual(j['state'], 'AWAITING_FINAL_APPROVAL'); s.assertEqual(s.rodadas(), ['som', 'master'])
    def test_demorou(s): s.cfg['etapas'][3]['tempo_max_s'] = .4; s.salva(); s.w('lento_som', '20'); t = time.time(); E, j = s.pronto(); s.assertEqual(j['error_code'], 'DEMOROU_DEMAIS'); s.assertLess(time.time() - t, 8)
    def test_saida_vazia(s): s.cfg['etapas'][3]['saidas'] = {'som': 'o/outro'}; s.salva(); E, j = s.pronto(); s.assertEqual(j['error_code'], 'SAIDA_NAO_APARECEU')
    def test_falta_arquivo(s): os.remove(s.r + '/p/som.txt'); E, j = s.pronto(); s.assertEqual((j['state'], j['error_code']), ('WAITING_ASSET', 'FALTA_ARQUIVO')); s.w('p/som.txt', 'chegou'); s.rodadas(); j = E.rodar('ep'); s.assertEqual(j['state'], 'AWAITING_FINAL_APPROVAL'); s.assertEqual(s.rodadas(), ['som', 'legendas', 'master'])
    def test_disco_cheio(s): E = s.E(); E.planejar('ep'); j = E.rodar('ep', livre_mb=0); s.assertEqual(j['error_code'], 'DISCO_CHEIO'); s.assertEqual(s.rodadas(), [])
    def test_disco_enche_no_meio(s):
        E = s.E(); E.planejar('ep')
        with mock.patch.object(K.shutil, 'copyfile', side_effect=OSError(28, 'No space left on device')), s.assertRaises(OSError): E.rodar('ep')
        s.assertEqual(E.loja.ler('ep')['state'], 'FAILED_RETRYABLE'); s.assertFalse([x for _, d, _ in os.walk(s.r + '/.esteira/cache') for x in d if x.startswith('.montando')]); s.assertEqual(E.rodar('ep')['state'], 'AWAITING_FINAL_APPROVAL')
    def test_ferramenta_faltando(s): s.cfg['ferramentas'] = ['programa_que_nao_existe']; s.salva(); E, j = s.pronto(); s.assertEqual(j['error_code'], 'FERRAMENTA_FALTANDO')
    def test_segredo_nao_vai_ao_registro(s):
        s.w('p/som.txt', 'x'); s.w('falha_som', '1|1|token ghp_' + 'a' * 36)
        with mock.patch.dict(os.environ, {'MEU_TOKEN': 'nao_pode'}): E, j = s.pronto(); s.assertNotIn('MEU_TOKEN', E.ambiente({}, 'x'))
        tudo = open(s.r + f"/.esteira/jobs/{j['job_id']}/registros/som.log").read() + json.dumps(E.loja.historico(j['job_id'])); s.assertNotIn('ghp_aaaa', tudo); s.assertIn('[oculto]', tudo)
    def test_importado_fica_marcado(s): E = s.E(); j = E.planejar('ep'); E.gerar_voz = False; s.w('minha', 'voz pronta'); E.adotar('ep', 'voz', {'voz': s.r + '/minha'}, 'gravação aprovada em maio'); s.cod('SEM_PROVA', E.adotar, 'ep', 'voz', {'voz': s.r + '/minha'}, 'x'); j = E.rodar('ep'); s.assertEqual(j['stages'][0]['origin'], 'importado'); s.assertNotIn('voz', s.rodadas())


class Voz(Base):
    def test_sem_cota_para_e_avisa(s):
        s.w('cota.py', 'import json,os,sys;json.dump(dict(codigo="SEM_COTA_DE_VOZ",texto="limite de hoje usado",estado="WAITING_QUOTA",dica="retome amanhã"),open(os.environ["ESTEIRA_ERRO"],"w"));sys.exit(10)'); bom = s.cfg['etapas'][0]['comandos']; s.cfg['etapas'][0].update(comandos=[['{py}', 'cota.py']], tentativas=5); s.salva()
        E, j = s.pronto(); s.assertEqual((j['state'], j['error_code']), ('WAITING_QUOTA', 'SEM_COTA_DE_VOZ')); s.assertEqual(s.rodadas(), []); s.assertEqual(len(E.loja.avisos()), 1); s.assertFalse([x for x in E.loja.historico(j['job_id']) if 'tentativa' in x['motivo']]); s.cfg['etapas'][0]['comandos'] = bom; s.salva(); s.assertEqual(s.E().rodar('ep')['state'], 'AWAITING_FINAL_APPROVAL')
    def passo(s, sit, *a, cfg=None):
        from esteira import passos; from voz import oficina as O; plano = s.r + '/p/voz.json'; v = json.load(open(plano)); v.setdefault('voice_profile_id', 'boa'); s.w('p/voz.json', v); cfg = cfg or dict(modo='dirigida', perfis=dict(boa=dict(aprovado=True, modelo='m'), outra=dict(aprovado=False)), teto_diario=dict(m=0)); d = os.getcwd(); os.chdir(s.r); s.addCleanup(os.chdir, d)
        with mock.patch.object(O, 'carregar', lambda r: (cfg, {})), mock.patch.object(O, 'situacao', lambda *k: sit), mock.patch.object(passos.subprocess, 'run', side_effect=AssertionError('chamou o serviço')), mock.patch.dict(os.environ, ESTEIRA_ERRO=s.r + '/erro.json'), mock.patch('builtins.print'), s.assertRaises(SystemExit) as x: passos.voz([plano, 'o', *a])
        s.assertEqual(x.exception.code, 10); e = json.load(open(s.r + '/erro.json')); return e['codigo'], e['estado']
    def test_cota_registrada(s): s.assertEqual(s.passo((False, 'PARADO por cota até 04:00')), ('SEM_COTA_DE_VOZ', 'WAITING_QUOTA'))
    def test_teto_local(s): s.assertEqual(s.passo((False, 'nova'), '--gerar'), ('SEM_COTA_DE_VOZ', 'WAITING_QUOTA'))
    def test_voz_nova_pede_licenca(s): s.assertEqual(s.passo((False, 'nova')), ('VOZ_NOVA', 'WAITING_HUMAN'))
    def test_voz_nao_aprovada(s): v = json.load(open(s.r + '/p/voz.json')); v['voice_profile_id'] = 'outra'; s.w('p/voz.json', v); s.assertEqual(s.passo((True, 'ok')), ('VOZ_NAO_APROVADA', 'BLOCKED'))


@unittest.skipUnless(FF, 'sem ffmpeg')
class Pedacos(Base):
    def test_cai_no_meio_e_continua(s):
        s.w('r.py', 'import os,subprocess,sys\na,b,p=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]\nopen("pedacos.txt","a").write(f"{a} ")\nif a==20 and os.path.exists("falha"): sys.exit(1)\nsubprocess.run(["ffmpeg","-y","-v","error","-f","lavfi","-i","testsrc2=s=64x64:r=30","-vf",f"trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS","-frames:v",str(b-a),"-pix_fmt","yuv420p",p],check=True)')
        s.cfg['etapas'][2].update(fatia=10, comandos=[['{py}', 'r.py', '{f0}', '{f1x}', '{parte}']], saidas={'imagem': 'o/imagem.mp4'}); s.cfg['etapas'][5].update(entradas=['o/som'], comandos=[['{py}', 'f.py', 'master', 'o/final', 'o/som']]); s.salva(); s.w('falha', '1')
        E, j = s.pronto(); s.assertEqual(j['state'], 'FAILED_FINAL'); s.assertEqual(open(s.r + '/pedacos.txt').read().split(), ['0', '10', '20']); os.remove(s.r + '/falha'); os.remove(s.r + '/pedacos.txt'); j = E.rodar('ep'); s.assertEqual(j['state'], 'AWAITING_FINAL_APPROVAL'); s.assertEqual(open(s.r + '/pedacos.txt').read().split(), ['20']); s.assertEqual(int(P.sonda(s.r + '/o/imagem.mp4')['streams'][0]['nb_read_packets']), 30)

    def test_renderizador_grava_noutra_pasta(s):
        """1º episódio real: com câmera nova o renderizador grava em <projeto>_camera e a esteira procurava em <projeto>."""
        s.w('r.py', 'import os,subprocess,sys\na,b,m=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]\nd="r/x"+("_camera" if m=="plano" else ""); os.makedirs(d,exist_ok=True)\nsubprocess.run(["ffmpeg","-y","-v","error","-f","lavfi","-i","testsrc2=s=64x64:r=30","-vf",f"trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS","-frames:v",str(b-a),"-pix_fmt","yuv420p",d+"/v.mp4"],check=True)')
        f = json.load(open(s.r + '/esteira/episodios/ep.json')); f['parametros'] = dict(f.get('parametros') or {}, camera='plano'); s.w('esteira/episodios/ep.json', f)
        s.cfg['derivados'] = dict(onde=dict(de='camera', valores=dict(plano='x_camera', legado='x'))); s.cfg['etapas'][2].update(fatia=10, comandos=[['{py}', 'r.py', '{f0}', '{f1x}', '{camera}']], parte_em='r/{onde}/v.mp4', saidas={'imagem': 'o/imagem.mp4'}); s.cfg['etapas'][5].update(entradas=['o/som'], comandos=[['{py}', 'f.py', 'master', 'o/final', 'o/som']]); s.salva()
        E, j = s.pronto(); s.assertEqual(j['state'], 'AWAITING_FINAL_APPROVAL', j.get('error_code')); s.assertEqual(int(P.sonda(s.r + '/o/imagem.mp4')['streams'][0]['nb_read_packets']), 30)
        f['parametros']['camera'] = 'inventada'; s.w('esteira/episodios/ep.json', f)
        s.cod('CONFIG', s.E().contexto, j, f)


class Portoes(Base):
    def para(s, cod, est=None): E, j = s.pronto(); s.assertEqual(j['error_code'], cod, E.loja.historico(j['job_id'])[-1]['motivo']); s.assertEqual(s.rodadas(), []); est and s.assertEqual(j['state'], est); return E, j
    def test_recusado(s): s.voto('rejeitar'); s.para('ROTEIRO_RECUSADO', 'BLOCKED')
    def test_recusa_vem_primeiro(s): s.rot['dados'] = [dict(id='d', afirmacao='um dado sem conferir')]; s.w('roteiros_propostos/rot/roteiro_editorial.json', s.rot); s.voto('rejeitar'); s.para('ROTEIRO_RECUSADO', 'BLOCKED')
    def test_sem_voto(s): s.voto('revogar'); s.para('SEM_APROVACAO_DO_TEXTO', 'WAITING_HUMAN')
    def test_texto_mudou(s): s.rot['linhas'][0]['fala'] = 'Você abre o forno.'; s.w('roteiros_propostos/rot/roteiro_editorial.json', s.rot); s.para('APROVACAO_DE_OUTRA_VERSAO')
    def test_voz_diz_outra_coisa(s): v = json.load(open(s.r + '/p/voz.json')); v['beats'][1]['spoken_text'] = 'Ela fecha você.'; s.w('p/voz.json', v); s.para('TEXTO_DA_VOZ')
    def test_ideia_recusada(s): s.rot['ideia'] = 'i'; s.w('roteiros_propostos/rot/roteiro_editorial.json', s.rot); s.voto('aprovar'); D = DC.ler(s.r); DC.registrar(D, 'ideia', 'i', 'nao_quero', PF); DC.gravar(s.r, D); s.para('IDEIA_RECUSADA')
    def test_perfil_bloqueado(s): s.rot['perfil_escrita'] = 'direto'; s.w('roteiros_propostos/rot/roteiro_editorial.json', s.rot); s.w('editorial/perfil.json', dict(canal='fisica', escrita=dict(bloqueados=['direto']))); s.voto('revogar'); E, j = s.pronto(); s.assertIn(j['state'], ('BLOCKED', 'WAITING_HUMAN')); s.assertEqual(s.rodadas(), []); s.assertIn('PERFIL_BLOQUEADO', open(s.r + f"/.esteira/jobs/{j['job_id']}/portoes.json").read())
    def test_serie_desligada(s): s.rot.update(content_type='original_horror_fiction', editorial_series='contos'); s.w('roteiros_propostos/rot/roteiro_editorial.json', s.rot); s.voto('aprovar'); s.w('editorial/perfil.json', dict(canal='fisica', series=dict(contos=dict(ativa=False)))); E, j = s.pronto(); s.assertEqual(j['state'], 'BLOCKED'); s.assertIn('série', E.loja.historico(j['job_id'])[-1]['motivo']); s.assertEqual(s.rodadas(), [])
    def test_canal_trocado(s): s.cfg['canal'] = 'valdo'; s.salva(); s.para('CANAL_TROCADO')
    def test_som_sem_licenca(s): f = json.load(open(s.r + '/esteira/episodios/ep.json')); s.w('esteira/episodios/ep.json', dict(f, sons=['desconhecido/x'])); E, j = s.pronto(); s.assertEqual(j['state'], 'BLOCKED'); s.assertEqual(s.rodadas(), [])
    def test_som_com_licenca(s):   # achado no 1º episódio real: som com ficha válida era recusado
        k = dict(licenca='CC0-1.0', uso_comercial=True, licenca_url='u', pagina='p'); from som import acervo as A
        s.w('som/acervo.json', dict(versao=1, sons=[{**{c: 'x' for c in A.FICHA}, **k, 'asset_id': 'a/bom', 'redistribuivel': True}, {**{c: 'x' for c in A.FICHA}, **k, 'asset_id': 'a/ruim', 'licenca': 'sei la'}]))
        F = P.passar('l', dict(channel='c', episode_id='e'), 'x', P.licencas, s.r, sys.executable, ['a/bom', 'a/ruim', 'a/nada']); s.assertEqual([x['status'] for x in F], ['PASS', 'FAIL', 'FAIL'])
    def test_quebrou_nao_passa(s):
        j = dict(channel='c', episode_id='e')
        for f in (lambda F: 1 / 0, lambda F: sys.exit(0), lambda F: None): b = P.barrados(P.passar('x', j, 'e', f)); s.assertEqual(len(b), 1)
        for k in ('code', 'severity', 'stage', 'evidence', 'fix_hint', 'channel', 'episode', 'timestamp', 'status', 'policy_version'): s.assertIn(k, b[0])
    def test_enquadramento_da_fabrica(s):
        s.w('conf.py', 'import sys;print("rosto cortado");sys.exit(int(open("rc").read()))'); s.cfg['etapas'][1]['portoes'] = [dict(codigo='ENQUADRAMENTO', comando=['{py}', 'conf.py'], dica='corrija o plano')]; s.salva()
        for rc, cod in (('1', 'ENQUADRAMENTO'), ('7', 'QA_QUEBROU')): s.w('rc', rc); E = s.E(); j = E.planejar('ep') if not E.loja.todos() else 0; j = E.rodar('ep'); s.assertEqual(j['error_code'], cod); s.assertNotIn('imagem', s.rodadas())
        s.w('rc', '0'); s.assertEqual(E.rodar('ep')['state'], 'AWAITING_FINAL_APPROVAL')
    def test_privado(s):
        F = lambda t, pub: P.barrados(P.passar('p', dict(channel='c', episode_id='e'), 'x', P.privacidade, t, pub)); s.assertTrue(F('retenção de 80%', True)); s.assertFalse(F('retenção de 80%', False)); s.assertTrue(F('fale com fulano@exemplo.com', True)); s.assertTrue(F('AIza' + 'b' * 35, False)); s.assertFalse(F('Roubaram 3 mil toneladas', True))
        s.assertTrue(F('https://x.y/v.mp4?X-Amz-Signature=' + 'c' * 40, False))
    def test_avisos_sem_repetir(s): s.voto('rejeitar'); E, j = s.pronto(); E.rodar('ep'); E.rodar('ep'); s.assertEqual(len(E.loja.avisos()), 1)


@unittest.skipUnless(FF, 'sem ffmpeg')
class Arquivo(unittest.TestCase):
    @classmethod
    def setUpClass(c):
        c.d = tempfile.mkdtemp(); c.ok = c.d + '/ok.mp4'; c.faz(c.ok)
    @classmethod
    def faz(c, p, t=3, ta=3, tam='720x1280', vol='-14', x=()): subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'lavfi', '-i', f'testsrc2=s={tam}:r=30:d={t}', '-f', 'lavfi', '-i', f'anoisesrc=r=48000:d={ta}:c=pink,loudnorm=I={vol}:TP=-2', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', *x, p], check=True)
    @classmethod
    def tearDownClass(c): shutil.rmtree(c.d)
    def cods(s, p, dur=3, fmt='previa'): return {x['code'] for x in P.barrados(P.passar('m', dict(channel='c', episode_id='e'), 'final', P.master, p, fmt, dur))}
    def test_bom(s): s.assertEqual(s.cods(s.ok), set())
    def test_cortado(s): p = s.d + '/c.mp4'; b = open(s.ok, 'rb').read(); open(p, 'wb').write(b[:len(b) * 6 // 10]); s.assertTrue(s.cods(p)); open(p, 'wb').write(b[:500]); s.assertEqual(s.cods(p), {'ARQUIVO_ILEGIVEL'})
    def test_desencontro(s): p = s.d + '/d.mp4'; s.faz(p, 3, 2); s.assertIn('SOM_E_IMAGEM_DESENCONTRADOS', s.cods(p))
    def test_duracao(s): s.assertIn('DURACAO', s.cods(s.ok, 4))
    def test_tamanho(s): s.assertIn('TAMANHO_DA_IMAGEM', s.cods(s.ok, fmt='publicacao'))
    def test_baixo(s): p = s.d + '/b.mp4'; s.faz(p, vol='-30'); s.assertIn('VOLUME', s.cods(p))


class Travas(Base):
    def test_dois_ao_mesmo_tempo(s):
        E = s.E(); j = E.planejar('ep')
        with E.loja.trava('job:ep', 'outro', 5): s.cod('OCUPADO', E.rodar, 'ep')
        s.assertEqual(E.rodar('ep')['state'], 'AWAITING_FINAL_APPROVAL')
    def test_recurso_entre_fabricas(s):
        E = s.E(); E.planejar('ep')
        with L.Loja(s.r + '/comum').trava('recurso:render', 'outra fábrica', 5): j = E.rodar('ep'); s.assertEqual((j['state'], j['error_code']), ('FAILED_RETRYABLE', 'OCUPADO'))
        s.rodadas(); E.rodar('ep'); s.assertEqual(s.rodadas(), ['imagem', 'som', 'legendas', 'master'])
    def test_trava_de_morto(s):
        l = L.Loja(s.r + '/l'); p = subprocess.run([sys.executable, '-c', f'import sys;sys.path.insert(0,{N!r})\nfrom esteira import loja\nprint(loja.Loja({s.r + "/l"!r}).pegar("x","morto",999))'], capture_output=True, text=True); s.assertIn('True', p.stdout); s.assertFalse(l.dono('x')['viva']); s.assertTrue(l.pegar('x', 'eu')); s.assertFalse(l.pegar('x', 'outro'))
    def test_batida(s):
        l = L.Loja(s.r + '/l')
        with l.trava('x', 'eu', .3): time.sleep(1.5); s.assertTrue(l.dono('x')['viva'])
        s.assertIsNone(l.dono('x'))
    def _comecou(s):
        for _ in range(100):
            if os.path.exists(s.r + '/comecou') and open(s.r + '/comecou').read(): return int(open(s.r + '/comecou').read())
            time.sleep(.1)
        s.fail('a etapa não começou')
    def test_queda_e_retomada(s):
        E = s.E(); E.planejar('ep'); s.w('lento_tempo', '30'); cod = "import sys;sys.path[:0]=[%r,%r]\nimport test_esteira as T\nfrom unittest import mock\nmock.patch.object(T.P,'_py',lambda *a:T.subprocess.CompletedProcess(a,0,'3 sons liberados','')).start()\nT.M.Esteira(%r,comum=%r).rodar('ep')" % (N, os.path.dirname(os.path.abspath(__file__)), s.r, s.r + '/comum')
        p = subprocess.Popen([sys.executable, '-c', cod]); filho = s._comecou(); p.send_signal(signal.SIGKILL); p.wait(); time.sleep(.5); s.assertIsNone(L._inicio(filho), 'o filho sobreviveu'); s.assertEqual(E.loja.ler('ep')['state'], 'TIMELINE'); os.remove(s.r + '/lento_tempo'); s.rodadas(); j = E.rodar('ep'); s.assertEqual(j['state'], 'AWAITING_FINAL_APPROVAL'); s.assertNotIn('voz', s.rodadas())
    def test_cancelar_no_meio(s):
        E = s.E(); E.planejar('ep'); s.w('lento_tempo', '30'); t = threading.Thread(target=lambda: s.E().rodar('ep')); t.start(); filho = s._comecou(); j = E.cancelar('ep', 'mudei de ideia'); t.join(10); s.assertEqual(j['state'], 'CANCELLED'); s.assertIsNone(L._inicio(filho)); s.cod('JOB_ENCERRADO', E.rodar, 'ep'); os.remove(s.r + '/lento_tempo'); E.planejar('ep'); s.rodadas(); E.rodar('ep'); s.assertNotIn('voz', s.rodadas())
    def test_gravacao_atomica(s):
        p = s.r + '/a.json'; L.gravar(p, dict(a=1))
        with mock.patch.object(L.os, 'replace', side_effect=OSError), s.assertRaises(OSError): L.gravar(p, dict(a=2))
        s.assertEqual(json.load(open(p)), dict(a=1)); s.assertFalse([x for x in os.listdir(s.r) if x.endswith('.tmp')])


class Servidor(http.server.BaseHTTPRequestHandler):
    """Plataforma de mentira. modo por plataforma: ok, 429, 503, some (aceita e não responde), perde (não aceita e não responde), 400."""
    def log_message(s, *a): pass
    def _r(s, c, d, **h):
        s.send_response(c); [s.send_header(k.replace('_', '-'), v) for k, v in h.items()]; s.end_headers(); s.wfile.write(json.dumps(d).encode())
    def do_GET(s):
        X = s.server.X; p, _, q = s.path.partition('?'); _, pl, op = p.split('/'); v = q.split('=')[-1]
        if op == 'conta': return s._r(200, dict(conta=X['conta'].get(pl)))
        if op == 'procurar': return s._r(200, dict(id=next((i for i, r in X['videos'].items() if r['chave'] == v), None)))
        s._r(200, dict(situacao='publicado' if v in X['videos'] else 'falhou'))
    def do_POST(s):
        X = s.server.X; pl = s.path.split('/')[1]; r = json.loads(s.rfile.read(int(s.headers['Content-Length']))); m = X['modo'].get(pl, ['ok']); m = m.pop(0) if len(m) > 1 else m[0]; X['posts'].append(pl)
        if m == '429': return s._r(429, {}, Retry_After='0.01')
        if m in ('503', '400'): return s._r(int(m), {})
        if m != 'perde': X['videos'][f"{pl}{len(X['videos'])}"] = r
        if m in ('some', 'perde'): time.sleep(.7); return
        s._r(200, dict(id=list(X['videos'])[-1]))


class Envio(Base):
    def setUp(s):
        super().setUp(); s.srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Servidor); s.srv.X = s.X = dict(conta=dict(youtube='C1', tiktok='C2'), modo={}, posts=[], videos={}); threading.Thread(target=s.srv.serve_forever, daemon=True).start(); s.addCleanup(s.srv.server_close); s.addCleanup(s.srv.shutdown); b = f'http://127.0.0.1:{s.srv.server_port}'
        s.ad = {p: S.AdaptadorDeTeste(p, c, b, .3) for p, c in (('youtube', 'C1'), ('tiktok', 'C2'))}; s.ja = (datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat()
    def ate(s, vivo=True, dest=('youtube',), quando=None):
        s.cfg['publicacao']['ao_vivo'] = vivo; s.salva(); E = s.E(); E.planejar('ep', modo='ao_vivo' if vivo else 'simulado'); j = E.rodar('ep'); S.aprovar_video(E, 'ep', C.sha_arquivo(s.r + '/o/final')[:12], PF, fixture=True)
        for d in dest: S.autorizar(E, 'ep', d, quando or s.ja, PF, fixture=True)
        return E
    def vai(s, E, **k): return S.despachar(E, 'ep', simular=False, adaptadores=s.ad, dormir=lambda t: None, **k)
    def test_confirma_uma_vez(s): E = s.ate(); j, r = s.vai(E); s.assertEqual(j['state'], 'UPLOAD_CONFIRMED'); s.cod('SEM_AUTORIZACAO', s.vai, E); s.cod('ENVIO_EM_CURSO', E.rodar, 'ep'); s.cod('TARDE_PARA_CANCELAR', E.cancelar, 'ep', 'x'); s.assertEqual(s.X['posts'], ['youtube']); j, r = S.conciliar(E, 'ep', s.ad); s.assertEqual(j['state'], 'PUBLISHED')
    def test_espera_e_repete(s): s.X['modo']['youtube'] = ['429', '429', 'ok']; j, r = s.vai(s.ate()); s.assertEqual(j['state'], 'UPLOAD_CONFIRMED'); s.assertEqual(len(s.X['videos']), 1)
    def test_subiu_e_nao_respondeu(s):
        s.X['modo']['youtube'] = ['some']; E = s.ate(); j, r = s.vai(E); s.assertEqual(j['state'], 'UNKNOWN_REMOTE_STATUS'); s.assertRaises(C.Erro, s.vai, E); s.assertEqual(len(s.X['posts']), 1); j, r = S.conciliar(E, 'ep', s.ad); s.assertIn(j['state'], ('UPLOAD_CONFIRMED', 'PUBLISHED')); s.assertEqual(len(s.X['videos']), 1)
    def test_nao_subiu_e_nao_respondeu(s): s.X['modo']['youtube'] = ['perde', 'ok']; E = s.ate(); j, r = s.vai(E); s.assertEqual(j['state'], 'UNKNOWN_REMOTE_STATUS'); j, r = S.conciliar(E, 'ep', s.ad); s.assertEqual(j['state'], 'DISPATCH_READY'); j, r = s.vai(E); s.assertEqual(j['state'], 'UPLOAD_CONFIRMED'); s.assertEqual(len(s.X['videos']), 1)
    def test_503_e_duvida(s): s.X['modo']['youtube'] = ['503']; j, r = s.vai(s.ate()); s.assertEqual(j['state'], 'UNKNOWN_REMOTE_STATUS'); s.assertEqual(len(s.X['posts']), 1)
    def test_destinos_independentes(s): s.X['modo']['tiktok'] = ['429', '429', '429', 'ok']; E = s.ate(dest=('youtube', 'tiktok')); j, r = s.vai(E); s.assertEqual(j['state'], 'FAILED_RETRYABLE'); j, r = s.vai(E); s.assertEqual(j['state'], 'UPLOAD_CONFIRMED'); s.assertEqual(s.X['posts'].count('youtube'), 1); s.assertEqual(len(s.X['videos']), 2)
    def test_queda_no_envio(s):
        E = s.ate()
        with mock.patch.object(S.AdaptadorDeTeste, 'enviar', side_effect=KeyboardInterrupt), s.assertRaises(KeyboardInterrupt): s.vai(E)
        s.assertEqual(E.loja.ler('ep')['state'], 'UPLOAD_PENDING'); s.assertRaises(C.Erro, s.vai, E); j, r = S.conciliar(E, 'ep', s.ad); s.assertEqual(j['state'], 'DISPATCH_READY')
    def test_conta_errada(s): s.X['conta']['youtube'] = 'OUTRA'; j, r = s.vai(s.ate()); s.assertEqual(j['state'], 'FAILED_FINAL'); s.assertEqual(s.X['posts'], [])
    def test_conta_da_config_mudou(s): E = s.ate(); s.cfg['destinos']['youtube']['conta'] = 'C9'; s.salva(); s.cod('CONTA_ERRADA', S.despachar, s.E(), 'ep')
    def test_sem_autorizacao(s): E, j = s.pronto(); s.cod('SEM_AUTORIZACAO', S.despachar, E, 'ep'); s.cod('FORA_DE_HORA', S.autorizar, E, 'ep', 'youtube', s.ja, PF); S.aprovar_video(E, 'ep', C.sha_arquivo(s.r + '/o/final')[:12], PF, fixture=True); s.cod('SEM_AUTORIZACAO', S.despachar, E, 'ep')
    def test_so_dono_com_prova(s): E, j = s.pronto(); v = C.sha_arquivo(s.r + '/o/final')[:12]; s.cod('SO_O_DONO', S.aprovar_video, E, 'ep', v, PF, por='claude'); s.cod('SEM_PROVA', S.aprovar_video, E, 'ep', v, 'ok'); s.cod('VERSAO_ERRADA', S.aprovar_video, E, 'ep', 'f' * 12, PF); s.cod('VERSAO_ERRADA', S.aprovar_video, E, 'ep', '', PF)
    def test_desligado_por_padrao(s): E = s.ate(vivo=False); s.cod('ENVIO_DESLIGADO', s.vai, E); s.assertEqual(s.X['posts'], [])
    def test_fixture_nao_publica_de_verdade(s):
        class Real(S.Adaptador): pass
        E = s.ate(); s.cod('APROVACAO_SIMULADA', S.despachar, E, 'ep', simular=False, adaptadores=dict(youtube=Real('youtube', 'C1')))
    def test_simulado_sem_rede(s):
        E = s.ate(vivo=False); j, r = S.despachar(E, 'ep'); s.assertEqual(j['state'], 'DISPATCH_READY'); s.assertEqual(s.X['posts'], [])
        class Fofoqueiro(S.Adaptador):
            def montar(s, p, c): return dict(c=S.urllib.request.urlopen('http://127.0.0.1:1/'))
        s.cod('REDE_NA_SIMULACAO', S.despachar, E, 'ep', adaptadores=dict(youtube=Fofoqueiro('youtube', 'C1')))
    def test_so_local(s): s.cod('SO_LOCAL', S.AdaptadorDeTeste, 'youtube', 'C1', 'https://youtube.googleapis.com'); s.cod('SEM_ADAPTADOR_REAL', S.Adaptador('youtube', 'C1').enviar, {})
    def test_pacote_mexido(s): E = s.ate(); j = E.loja.ler('ep'); open(os.path.join(s.r, j['artifact_paths']['pacote'], 'video.mp4'), 'a').write('x'); s.cod('PACOTE_MUDOU', s.vai, E); s.assertEqual(s.X['posts'], [])
    def test_antes_da_hora(s): s.cod('ANTES_DA_HORA', s.vai, s.ate(quando=(datetime.now(timezone.utc) + timedelta(days=1)).isoformat())); s.assertEqual(s.X['posts'], [])
    def test_conta_nao_confirmada(s): s.cfg['destinos']['youtube']['conta'] = 'A CONFIRMAR'; s.salva(); s.cod('CONTA_NAO_CONFIRMADA', s.ate)
    def test_fila_mostra_hora_autorizada(s):
        s.ate(vivo=False, quando='2027-01-05T16:00-03:00'); o = subprocess.run([sys.executable, os.path.join(N, 'tools', 'esteira.py'), 'fila'], cwd=s.r, capture_output=True, text=True).stdout; s.assertIn('ep: autorizado para youtube a partir de 2027-01-05T16:00', o); s.assertIn('0 pacote(s)', o)
    def test_hora_sem_fuso(s): E, j = s.pronto(); S.aprovar_video(E, 'ep', C.sha_arquivo(s.r + '/o/final')[:12], PF, fixture=True); s.cod('HORA_SEM_FUSO', S.autorizar, E, 'ep', 'youtube', '2026-12-26T16:00', PF)
    def test_video_mudou_derruba(s): E, j = s.pronto(); S.aprovar_video(E, 'ep', C.sha_arquivo(s.r + '/o/final')[:12], PF, fixture=True); s.w('p/som.txt', 'novo'); j = E.rodar('ep'); s.assertEqual(j['state'], 'AWAITING_FINAL_APPROVAL'); s.assertFalse(any(a['valida'] for a in E.loja.aprovacoes(j['job_id'])))
    def test_descricao_mudou(s): E, j = s.pronto(); f = json.load(open(s.r + '/esteira/episodios/ep.json')); f['publicacao']['titulo'] = 'Outro'; s.w('esteira/episodios/ep.json', f); v = C.sha_arquivo(s.r + '/o/final')[:12]; s.cod('TEXTO_PUBLICO_MUDOU', S.aprovar_video, E, 'ep', v, PF); s.rodadas(); E.rodar('ep'); s.assertEqual(s.rodadas(), []); S.aprovar_video(E, 'ep', v, PF, fixture=True)
    def test_recusa_depois_de_pronto(s): E = s.ate(); s.voto('rejeitar', versao=2); s.cod('ROTEIRO_RECUSADO', s.vai, E); s.assertEqual(s.X['posts'], [])
    def test_portao_do_publicador_antigo(s):
        E = s.ate(); ok, m = S.liberado_para_o_publicador(E, s.r + '/o/final', 'youtube'); s.assertFalse(ok)                      # fixture não libera
        with E.loja.con() as c: c.execute('UPDATE aprovacoes SET fixture=0')
        s.assertTrue(S.liberado_para_o_publicador(E, s.r + '/o/final', 'youtube')[0]); s.assertFalse(S.liberado_para_o_publicador(E, s.r + '/o/final', 'tiktok')[0]); s.assertFalse(S.liberado_para_o_publicador(E, s.r + '/o/som', 'youtube')[0])


class Trilha(unittest.TestCase):
    """Achado no primeiro episódio real: a etapa de som procurava musica.py mesmo com a trilha aprovada."""
    def rodar(s, audio, musica=None):
        with tempfile.TemporaryDirectory() as d:
            with open(d + '/audio.json', 'w') as f: json.dump(audio, f)
            if musica is not None:
                with open(d + '/musica.py', 'w') as f: f.write(musica)
            r = subprocess.run([sys.executable, os.path.join(N, 'esteira', 'passos.py'), 'trilha', d + '/audio.json', d + '/musica.py'], env=dict(os.environ, ESTEIRA_ERRO=d + '/erro.json'), capture_output=True, text=True)
            return r.returncode, json.load(open(d + '/erro.json'))['codigo'] if os.path.exists(d + '/erro.json') else None
    def test_aprovada_nao_compoe(s): s.assertEqual(s.rodar(dict(trilha='aprovada')), (0, None)); s.assertEqual(s.rodar(dict(trilha='aprovada'), 'raise SystemExit(9)'), (0, None))
    def test_sem_trilha_e_sem_arquivo_explica(s): s.assertEqual(s.rodar({}), (10, 'TRILHA_FALTANDO'))
    def test_sem_trilha_declarado(s): s.assertEqual(s.rodar({'trilha': 'nenhuma'})[0], 0)
    def test_antiga_continua(s): s.assertEqual(s.rodar({}, 'pass'), (0, None)); s.assertEqual(s.rodar({}, 'raise SystemExit(3)')[0], 3)


class GuardaDoPublicador(Envio):
    """A guarda futura do publicador antigo, com licença, livro e plataforma falsos. Herda a preparação de Envio, não os testes dela."""
    def setUp(s): super().setUp(); s.livro = G.LivroLocal(s.r + '/livro'); s.on = dict(publicacao=dict(guarda='ligada')); s.dono = lambda lic: 'dono (prova de teste)'; s.agora = datetime.now(timezone.utc)
    def lic(s, **k): E = s.ate(); l = G.licenca(E, 'ep', 'youtube'); s.assertTrue(l['teste']); s.meta = json.load(open(s.r + '/esteira/episodios/ep.json'))['publicacao']; return dict(l, teste=False, **k)
    def pede(s, l, cfg=None, dono=None, **k): a = dict(mp4=s.r + '/o/final', metadados=s.meta, plataforma='youtube', conta='C1', agora=s.agora); return G.Guarda(cfg or s.on, s.livro, dono or s.dono).antes(**{**a, **k}, lic=l)
    def test_libera_uma_vez_so(s):
        l = s.lic(); i = s.pede(l); s.assertEqual(len(i), 64); s.cod('CONCILIAR_ANTES', s.pede, l); G.Guarda(s.on, s.livro).depois(i, 'yt1'); s.cod('JA_SUBIU', s.pede, l)
    def test_caiu_no_meio(s):
        l = s.lic(); i = s.pede(l); g = G.Guarda(s.on, s.livro); s.assertEqual(g.conciliar(i, lambda x: None), 'ENVIANDO'); s.cod('CONCILIAR_ANTES', s.pede, l); s.assertEqual(g.conciliar(i, lambda x: False), 'NAO_SUBIU'); s.assertEqual(s.pede(l), i); s.assertEqual(g.conciliar(i, lambda x: 'yt9'), 'CONFIRMADO'); s.cod('JA_SUBIU', s.pede, l)
    def test_dois_ao_mesmo_tempo_so_um_comeca(s):
        l = s.lic(); r = []; f = lambda: r.append(s.livro.abrir(l['id'], {})); T = [threading.Thread(target=f) for _ in range(8)]; [x.start() for x in T]; [x.join() for x in T]; s.assertEqual(r.count(True), 1)
    def test_recusas(s):
        l = s.lic(); open(s.r + '/outro.mp4', 'w').write('x'); d = lambda **k: dict(l, **k)
        for cod, lic, k in (('SEM_LICENCA', None, {}), ('SEM_LICENCA', d(conta=''), {}), ('HASH_DIFERENTE', l, dict(mp4=s.r + '/outro.mp4')), ('HASH_DIFERENTE', d(master=l['master'][:12]), {}), ('TEXTO_PUBLICO_MUDOU', l, dict(metadados=dict(titulo='Outro'))), ('OUTRO_DESTINO', l, dict(plataforma='tiktok')), ('CONTA_ERRADA', l, dict(conta='C9')),
                            ('LICENCA_ALTERADA', d(episodio='outro'), {}), ('ANTES_DA_HORA', l, dict(agora=s.agora - timedelta(days=1))), ('LICENCA_VENCIDA', l, dict(agora=s.agora + timedelta(days=9))), ('APROVACAO_SIMULADA', d(teste=True), {}), ('AUTORIA_NAO_PROVADA', l, dict(dono=G.sem_verificador))): s.cod(cod, s.pede, lic, **k)
        s.assertEqual(os.listdir(s.r + '/livro'), [])
    def test_desligada_por_padrao(s): l = s.lic(); s.cod('GUARDA_DESLIGADA', s.pede, l, cfg=dict(publicacao=dict(ao_vivo=False))); s.cod('NOME_INVALIDO', s.livro.ler, '../x')
    def test_ninguem_usa_ainda(s):
        """Nas fábricas: nem workflow nem publicador chamam a guarda, e a configuração não a liga."""
        raiz = os.path.dirname(N); fs = [os.path.join(d, f) for b in ('.github', 'PUBLICADOR', 'publicar', 'publicacao') for d, _s, F in os.walk(os.path.join(raiz, b)) for f in F if f.endswith(('.py', '.yml', '.sh', '.json'))] + [p for p in [os.path.join(raiz, 'tools', 'publicar.py')] if os.path.isfile(p)]
        for p in fs:
            with open(p, encoding='utf-8') as f: t = f.read()
            s.assertNotIn('esteira.guarda', t, p); s.assertNotIn('import guarda', t, p)
        if os.path.isfile(os.path.join(raiz, 'esteira.json')):
            with open(os.path.join(raiz, 'esteira.json'), encoding='utf-8') as f: c = json.load(f)
            s.assertNotEqual((c.get('publicacao') or {}).get('guarda'), 'ligada')


for _n in [n for n in dir(Envio) if n.startswith('test_')]: setattr(GuardaDoPublicador, _n, None)


class AgendaEPainel(Base):
    def test_fila_diaria(s):
        d = datetime(2026, 12, 26, 12, tzinfo=timezone.utc); q = agenda.fila(dict(a=dict(horas=['16:00'], prontos=list('123')), b=dict(horas=['16:00'], prontos=[]), c=dict(horas=['09:00', '16:00'], por_dia=2, prontos=list('12'), ocupadas=[datetime(2026, 12, 26, 19, tzinfo=timezone.utc)])), d)
        s.assertEqual([x['local'][:16] for x in q['a']], ['2026-12-26T16:00', '2026-12-27T16:00', '2026-12-28T16:00']); s.assertEqual(q['a'][0]['utc'][:16], '2026-12-26T19:00'); s.assertEqual(q['b'], []); s.assertEqual([x['local'][:16] for x in q['c']], ['2026-12-27T09:00', '2026-12-27T16:00'])
    def test_painel(s): E, j = s.pronto(); f = s.r + '/p.html'; s.assertEqual(painel.gerar([s.r], f), 1); t = open(f, encoding='utf-8').read(); s.assertIn('APROVAR O VÍDEO', t); s.assertNotIn('localStorage', t); s.assertNotIn('http', t.replace('http-equiv', '')); s.assertIn(C.sha_arquivo(s.r + '/o/final')[:12], t)
    def test_cli(s):
        r = lambda *a, **k: subprocess.run([sys.executable, os.path.join(N, 'tools', 'esteira.py'), *a], cwd=s.r, capture_output=True, text=True, env=dict({k: v for k, v in os.environ.items() if k != 'ESTEIRA_TESTE'}, ESTEIRA_COMUM=s.r + '/comum', **k))
        s.assertEqual(r().returncode, 2); s.assertEqual(r('plan', 'ep').returncode, 0); s.assertEqual(r('status').returncode, 0); s.assertEqual(r('aprovar', 'video', 'ep', '--fixture', '--prova', PF).returncode, 2); s.assertEqual(r('planejar', 'nada').returncode, 3); s.assertEqual(r('dispatch', 'ep').returncode, 1); s.assertEqual(r('cancel', 'ep').returncode, 0); s.assertEqual(r('portao', 'f.py', 'youtube').returncode, 1); s.assertNotIn('Traceback', r('package', 'ep').stderr); s.assertEqual(r('rodar').returncode, 2)


if __name__ == '__main__': unittest.main()
