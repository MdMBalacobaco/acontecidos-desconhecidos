"""Fase 9: banco, memória, dossiê, revisão e ponte. Casos ruins têm de parar; textos bons têm de passar."""
import copy, glob, json, os, sys, tempfile, unittest

AQUI = os.path.dirname(os.path.abspath(__file__)); NUCLEO = os.path.dirname(AQUI); RAIZ = os.path.dirname(NUCLEO)
sys.path.insert(0, os.path.join(NUCLEO, 'tools')); sys.path.insert(0, NUCLEO)
from editorial import banco as B, brief as BR, dossie as DS, memoria as M, perfil as PF, ponte as PT, revisao as RV  # noqa: E402

with open(os.path.join(AQUI, 'dados', 'redacao.json'), encoding='utf-8') as _f: DADOS = json.load(_f)


def rever(rot, hist=(), pf=None): return RV.revisar(rot, DADOS['biblia'], DADOS['canal'], pf or DADOS['perfil'], list(hist), rot['biblia'])
def codigos(v): return {a['codigo'] for a in v['hard_failures']}


class RoteiroBom(unittest.TestCase):
    def test_documental_passa(s): s.assertEqual(rever(DADOS['rot'])['hard_failures'], [])
    def test_conto_passa(s): s.assertEqual(rever(DADOS['conto'])['hard_failures'], [])
    def test_nunca_se_aprova_sozinho(s): s.assertEqual(rever(DADOS['rot'])['decision'], 'auto_check_passed')

    def test_achado_diz_onde_e_por_que(s):
        r = copy.deepcopy(DADOS['rot']); r['linhas'][3]['producao']['assets'].append('dragão de ouro')
        a = [x for x in rever(r)['hard_failures'] if x['codigo'] == 'asset'][0]; s.assertEqual(a['beat'], 'L4'); s.assertTrue(a['trecho'] and a['motivo'] and a['sugestao'])


class Adversarios(unittest.TestCase):
    def setUp(s): s.r = copy.deepcopy(DADOS['rot'])

    def test_gancho_sem_entrega(s): s.r['gancho']['entrega'] = 'o tesouro estava no porão'; s.assertIn('promessa', codigos(rever(s.r)))

    def test_gancho_de_outro_video(s):
        s.r['linhas'][0]['fala'] = 'Um crocodilo aprendeu xadrez.'; s.r['gancho']['pergunta'] = 'Quem ensinou xadrez ao crocodilo?'; s.assertIn('promessa', codigos(rever(s.r)))

    def test_palavras_trocadas_ainda_e_copia(s):
        t = ' '.join(l['fala'] for l in s.r['linhas']); troca = lambda x: x.replace('relógio', 'cronômetro').replace('clientes', 'fregueses').replace('mulher', 'senhora')
        outro = dict(id='antigo', texto=troca(t), falas=[troca(l['fala']) for l in s.r['linhas']], conceito=copy.deepcopy(s.r['conceito']))
        s.assertTrue({'duplicata', 'parecido'} & codigos(rever(s.r, [outro])))

    def test_impossivel_de_animar(s):
        for l in s.r['linhas'][:3]: l['producao'].update(complexidade='alta', plano_b='')
        s.assertIn('inviavel', codigos(rever(s.r)))

    def test_fato_sem_fonte(s): s.r['fatos'][0]['fontes'] = []; s.assertTrue(any('sem fonte' in a['motivo'] for a in rever(s.r)['hard_failures']))

    def test_fonte_citada_e_nao_lida(s):
        for x in s.r['fatos'][1]['fontes']: x['consulta'] = dict(situacao='inacessivel')
        s.assertTrue(any('lida de verdade' in a['motivo'] for a in rever(s.r)['hard_failures']))

    def test_testemunho_como_certeza(s): s.r['linhas'][9]['fala'] = 'Ruth só parou na Segunda Guerra. O Arnold morreu na cabeceira dela.'; s.assertTrue(any('como certo' in a['motivo'] for a in rever(s.r)['hard_failures']))

    def test_nota_alta_nao_compensa_fato(s):
        for v in s.r['rubrica'].values(): v['nota'] = 5
        s.r['fatos'] = []; s.assertEqual(rever(s.r)['decision'], 'needs_revision')

    def test_titulo_distorcido(s):
        e = s.r['embalagem']; e['titulos'][0]['texto'] = 'Os 900 clientes da hora'; s.assertIn('titulo', codigos(rever(s.r)))

    def test_eixo_chave_fraco(s): s.r['rubrica'][DADOS['perfil']['eixos_chave'][0]]['nota'] = 2; s.assertIn('eixo_chave', codigos(rever(s.r)))

    def test_comando_de_cena_na_fala(s): s.r['linhas'][2]['fala'] = '[câmera aproxima] Toda semana ela ia lá.'; s.assertIn('narracao_suja', codigos(rever(s.r)))

    def test_voz_que_descreve_a_gag(s):
        l = s.r['linhas'][6]; l.update(funcao='piada', fala='O homem escorrega na casca de banana.', visual='O homem escorrega numa casca de banana')
        s.assertIn('explica_gag', {a['codigo'] for a in rever(s.r)['reviewer_findings']})

    def test_escolha_dominada(s):
        d = lambda m: [a['severidade'] for a in RV.dominancia(dict(linhas=[], dilema=dict(matriz=m)))]
        s.assertEqual(d(dict(a=dict(a=5, b=2), b=dict(a=4, b=4), c=dict(a=3, b=1), e=dict(a=5, b=3))), ['blocker'])
        s.assertEqual(d(dict(a=dict(a=5, b=2), b=dict(a=2, b=5), c=dict(a=3, b=4), e=dict(a=4, b=3))), [])


class Conto(unittest.TestCase):
    def setUp(s): s.r = copy.deepcopy(DADOS['conto'])
    def test_rotulo_obrigatorio(s): s.r['rotulo']['na_descricao'] = 'Uma história do interior'; s.assertIn('rotulo', codigos(rever(s.r)))
    def test_nao_finge_caso_real(s): s.r['linhas'][4]['fala'] = 'Saiu no jornal da cidade, e ninguém explicou.'; s.assertIn('falsa_prova', codigos(rever(s.r)))
    def test_fora_da_serie_nao_entra(s): s.r['editorial_series'] = ''; s.assertIn('serie', codigos(rever(s.r)))
    def test_serie_ligada_sem_voto_reprova_o_perfil(s):
        p = copy.deepcopy(DADOS['perfil']); p['series']['historias_dos_antigos']['ativa'] = True; s.assertTrue(any('sem voto' in x for x in PF.conferir(p)))

    def test_enredo_nosso_sobre_lenda_diz_inspirado(s):
        s.r.update(origem='motivo_tradicional_com_enredo_original'); s.assertIn('tradicao', codigos(rever(s.r)))


class Memoria(unittest.TestCase):
    def test_continuacao_declarada_nao_e_copia(s):
        c = dict(situacao='em casa', elemento='pote', mecanismo='objeto-volta-sozinho', consequencia='fica sem pote', payoff='tampa nao serve', estrutura='tentativas')
        a = dict(id='a', texto='O pote voltou para a casa da mãe andando sozinho.', conceito=c); b = dict(id='b', texto='O pote da mãe voltou, e agora trouxe a vizinhança inteira de potes.', conceito=c)
        s.assertNotEqual(M.julgar(b, [a])[0], 'livre')
        s.assertNotEqual(M.julgar(dict(b, serie_de='a', evolucao='Agora os potes negociam em grupo e a mãe cobra aluguel.'), [a])[0], 'duplicata')


class Banco(unittest.TestCase):
    def ideia(s): return dict(id='x', estado='seed', pesquisa=dict(situacao='nao_se_aplica'))
    def test_claude_nao_aprova(s):
        i = dict(s.ideia(), estado='review_ready')
        with s.assertRaises(ValueError): B.mover(i, 'approved', 'claude', 'ficou muito bom')
        with s.assertRaises(ValueError): B.mover(i, 'approved', 'dono', 'ficou muito bom')
        s.assertEqual(B.mover(i, 'approved', 'dono', 'voto no formulário', 'voto.txt')['aprovacao_humana']['prova'], 'voto.txt')

    def test_review_ready_pede_conferencia(s):
        with s.assertRaises(ValueError): B.mover(dict(s.ideia(), estado='drafted'), 'review_ready', 'claude', 'já terminei tudo')

    def test_verified_pede_pesquisa(s):
        i = B.mover(s.ideia(), 'candidate', 'claude', 'ficha completa'); i['pesquisa']['situacao'] = 'pendente'
        with s.assertRaises(ValueError): B.mover(i, 'verified', 'claude', 'achei na internet')

    def test_promessa_generica_nao_e_premissa(s):
        o = B.conferir(dict(s.ideia(), premissa='Você não vai acreditar no que aconteceu com este homem', conceito={}), dict(formatos={}))
        s.assertTrue([x for x in o if x[0] == 'blocker'])


class Ponte(unittest.TestCase):
    def test_voz_sem_marcacao_e_na_ordem(s):
        p = PT.plano_de_voz(DADOS['rot']); s.assertEqual([b['spoken_text'] for b in p['beats'] if b.get('spoken_text')], [l['fala'] for l in DADOS['rot']['linhas']])
        s.assertFalse([b for b in p['beats'] if '[' in (b.get('spoken_text') or '')])

    def test_serie_desligada_para_na_porta(s):
        import importlib.util as U
        e = U.spec_from_file_location('ed_cli', os.path.join(NUCLEO, 'tools', 'editorial.py')); m = U.module_from_spec(e); e.loader.exec_module(m)
        s.assertTrue(m.serie_desligada(DADOS['perfil'], DADOS['conto'])); s.assertEqual(m.serie_desligada(DADOS['perfil'], DADOS['rot']), [])


@unittest.skipUnless(os.path.exists(os.path.join(RAIZ, 'canal.json')) and os.path.exists(os.path.join(RAIZ, 'ideias', 'banco.json')), 'só dentro de uma fábrica')
class Fabrica(unittest.TestCase):
    def setUp(s):
        with open(os.path.join(RAIZ, 'canal.json'), encoding='utf-8') as f: s.cfg = json.load(f)
        s.pf = PF.ler(RAIZ); s.b = B.ler(RAIZ)

    def test_perfil(s): s.assertEqual(PF.conferir(s.pf, RAIZ), [])

    def test_fichas(s):
        for i in s.b['ideias']:
            with s.subTest(i['id']): s.assertEqual([x for x in B.conferir(i, s.cfg, s.pf.get('pesos'), bool(s.pf.get('series'))) if x[0] == 'blocker'], [])

    def test_briefs(s):
        for f in glob.glob(os.path.join(RAIZ, 'ideias', 'briefs', '*.json')):
            with s.subTest(f), open(f, encoding='utf-8') as a: s.assertEqual([x for x in BR.conferir(json.load(a), s.pf) if x[0] == 'blocker'], [])


if __name__ == '__main__': unittest.main()
