"""Testes da camada editorial (só biblioteca padrão). Dentro de uma fábrica, valida também a bíblia real."""
import json, os, sys, unittest

AQUI = os.path.dirname(os.path.abspath(__file__)); NUCLEO = os.path.dirname(AQUI); RAIZ = os.path.dirname(NUCLEO)
sys.path.insert(0, os.path.join(NUCLEO, 'tools')); sys.path.insert(0, NUCLEO)   # o pacote 'editorial' vem antes de tools/editorial.py
from editorial import compressao, conceito as K, critico, dilema, diversidade as D, fatos, fisica, ideias, roteiro as R, texto as T  # noqa: E402


def cam(s, e, m, c, p, t): return dict(zip(K.CAMPOS, (s, e, m, c, p, t)))


HIST = [dict(id='V1', texto='Uma baleia caiu do céu em cima da casa.', falas=['Uma baleia caiu do céu em cima da casa.'],
             conceito=cam('em casa', 'baleia', 'coisa-gigante-cai-do-ceu', 'esmaga a casa', 'vizinho reclama', 'tentativas')),
        dict(id='V2', texto='A porta só abre em francês.', falas=['A porta só abre em francês.'],
             conceito=cam('chegar em casa', 'porta falante', 'objeto-exige-e-negocia', 'fica fora', 'pato vira dono', 'tentativas'))]


def linhas():   # história mínima, com causa e payoff
    f = [('Seu café esfriou. Dá pra esquentar no grito?', 'gancho', 'inicio', []), ('O vizinho já começou a gritar bem alto.', 'complicacao', 'entao', [1]),
         ('Só que a xícara nem percebeu.', 'virada', 'mas', [2]), ('Então chamaram a rua inteira.', 'escalada', 'entao', [3]),
         ('A rua ficou rouca e o café, gelado.', 'payoff', 'mas', [1, 4]), ('Você gritaria ou tomaria frio?', 'cta', 'entao', [5])]
    return [dict(fala=a, funcao=b, liga=c, depende_de=d, recompensa='virada', emocao='x', visual=f'cena {i}') for i, (a, b, c, d) in enumerate(f)]


class Originalidade(unittest.TestCase):
    def nivel(self, c, texto='texto sem relação nenhuma', serie=None):
        return K.comparar(dict(texto=texto, conceito=c), HIST, serie)[0]

    def test_trocar_o_bicho_nao_engana(self):
        for bicho in ('elefante', 'rinoceronte'):
            x = self.nivel(cam('no quintal de casa', bicho, 'coisa-gigante-cai-do-ceu', 'esmaga a casa', 'sindico multa', 'tentativas'))
            self.assertEqual((x['id'], x['nivel']), ('V1', 'alerta'), bicho); self.assertIn('conceitual', x['tipos']); self.assertTrue(x['motivo'])

    def test_ideia_diferente_passa(self):
        x = self.nivel(cam('almoco na sogra', 'voz atrasada', 'bomba-relogio-de-uma-frase', 'falta luz', 'o elogio chega atras', 'contagem'))
        self.assertEqual(x['nivel'], 'ok')

    def test_serie_declarada_nao_bloqueia(self):
        x = self.nivel(cam('em casa', 'elefante', 'coisa-gigante-cai-do-ceu', 'esmaga a casa', 'vizinho reclama', 'tentativas'), serie='V1')
        self.assertEqual(x['nivel'], 'continuidade')

    def test_acontecimentos_distintos_nao_sao_a_mesma_ideia(self):
        h = [dict(id='E1', texto='Um rinoceronte ganhou a eleição em São Paulo.', falas=[], conceito=cam('eleicao em sao paulo', 'rinoceronte', 'animal-vira-autoridade', 'votos anulados', 'recado', 'cronologia'))]
        n = dict(texto='Uma cidade do Alasca elegeu um gato prefeito.', conceito=cam('vila no alasca', 'gato', 'animal-vira-autoridade', 'votos anulados', 'turismo', 'placar'))
        self.assertEqual(K.comparar(n, h)[0]['nivel'], 'alerta'); self.assertEqual(K.comparar(n, h, factual=True)[0]['nivel'], 'parecido')

    def test_so_copia_bloqueia(self):
        self.assertEqual(self.nivel(None, 'Uma baleia caiu do céu em cima da casa.')['nivel'], 'copia')

    def test_bordao_ignora_nome_de_personagem(self):
        h = [dict(id=str(i), falas=['e a dona coco saiu', 'fique muito calmo agora']) for i in range(4)]
        g = [x for x, _ in K.bordoes(h, ignorar=['Dona Cocó'])]
        self.assertTrue(any('calmo' in x for x in g)); self.assertFalse(any(x == 'a dona coco' for x in g))

    def test_ideias_sao_reproduziveis(self):
        b = dict(ingredientes=dict(contextos=['a', 'b'], elementos=['c', 'd'], restricoes=['e', 'f'], consequencias=['g', 'h']))
        self.assertEqual(ideias.gerar(b, [], 3, 7), ideias.gerar(b, [], 3, 7))


class Causalidade(unittest.TestCase):
    def test_historia_ligada_passa(self):
        er, _, m = R.causalidade(dict(linhas=linhas())); self.assertEqual(er, []); self.assertEqual(m['causal'], 1.0)

    def test_lista_solta_reprova(self):
        L = linhas()
        for l in L[1:5]: l['depende_de'] = []; l['liga'] = 'e'
        self.assertTrue(any('não nascem' in e for e in R.causalidade(dict(linhas=L))[0]))


class Fisica(unittest.TestCase):
    def calc(self, **k):
        c = dict(id='pulo', expr='m*g*h', unidade='J', entradas=dict(m=dict(valor='2.6 kg', fonte='x'), h=dict(valor='1 m', fonte='x')), fala=dict(linha=1, valor=25)); c.update(k); return fisica.conferir(c)

    def test_certo(self): self.assertEqual(self.calc()[1], [])
    def test_unidade_errada(self): self.assertTrue(self.calc(unidade='W')[1])
    def test_numero_falado_errado(self): self.assertTrue(self.calc(fala=dict(linha=1, valor=250))[1])


LIDA = dict(tipo='museu', ref='M', url='http://m', consulta=dict(em='2026-12-23', situacao='lida', trecho='the ship was disguised as an island'))


class Fatos(unittest.TestCase):
    def rot(self, fala, **k):
        f = dict(afirmacao='x', linhas=[1], classe='fato', confianca='alta', fontes=[LIDA], incerteza='há versões'); f.update(k)
        return fatos.conferir(dict(linhas=[dict(fala=fala, funcao='dado')], fatos=[f]))[0]

    def test_fato_com_museu(self): self.assertEqual(self.rot('O navio virou ilha.'), [])
    def test_lenda_sem_ressalva(self): self.assertTrue(self.rot('O navio virou ilha.', classe='lenda', confianca='baixa'))
    def test_lenda_com_ressalva(self): self.assertEqual(self.rot('Diz a lenda que o navio virou ilha.', classe='lenda', confianca='baixa'), [])
    def test_enciclopedia_nao_da_certeza(self): self.assertTrue(self.rot('O navio virou ilha.', fontes=[dict(tipo='enciclopedia', ref='W', url='http://w')]))
    def test_url_sem_leitura_reprova(self):
        for s in (None, dict(situacao='resultado_de_busca', trecho='x' * 40), dict(situacao='lida', trecho='')):
            self.assertTrue(self.rot('O navio virou ilha.', fontes=[dict(tipo='museu', ref='M', url='http://m', consulta=s)]), s)
    def test_fonte_forte_precisa_ser_a_lida(self):
        enc = dict(LIDA, tipo='enciclopedia'); self.assertTrue(self.rot('O navio virou ilha.', fontes=[enc, dict(tipo='museu', ref='M', url='u')]))
    def test_causa_inferida_precisa_de_ressalva(self):
        self.assertTrue(self.rot('A cidade acabou por causa do almoço.', causa='inferencia')); self.assertEqual(self.rot('A cidade acabou por causa do almoço.', causa='fonte'), [])
    def test_trecho_na_pagina(self):
        p = 'The city [ 3 ] was sold, in 1945, for $250,000.'; self.assertTrue(fatos.achar('was sold in 1945 ... 250,000', p)); self.assertFalse(fatos.achar('was burned in 1945', p))
    def test_numero_sem_fonte(self):
        er, _ = fatos.conferir(dict(linhas=[dict(fala='Foram trezentos barris.', funcao='dado')], fatos=[dict(afirmacao='y', linhas=[], classe='fato', confianca='alta', fontes=[dict(tipo='museu', ref='M', url='u')])]))
        self.assertTrue(any('número' in e for e in er))


class Dilema(unittest.TestCase):
    def test_dominado_reprova(self):
        lado = lambda n, d: dict(nome=n, desejo=d, defesa='um argumento longo o bastante', preco='um preço longo o bastante')
        crit = {k: 4 for k in dilema.CRIT}
        rot = lambda a, b: dict(formato='dilema_duas_boas', linhas=[dict(fala='um dois três', lado='a'), dict(fala='um dois três', lado='b')], dilema=dict(categoria='dilema_social', a=lado('ouro', a), b=lado('pedra', b), criterios=crit))
        self.assertTrue(any('DOMINADO' in e for e in dilema.conferir(rot(5, 3))[0])); self.assertEqual(dilema.conferir(rot(5, 4))[0], [])


class Biblia(unittest.TestCase):
    def test_biblia_mudou_roteiro_reprova(self):
        cfg = dict(canal='x', formatos={'f': {}}); r = dict(canal='x', biblia=R.marca('antiga'), formato='f', linhas=linhas())
        self.assertTrue(any('bíblia' in e for e in R.esquema(r, {}, cfg, R.marca('nova'))[0]))

    def test_rubrica_exige_citar_linha(self):
        b = dict(pesos_rubrica={c: 1 for c in R.CRITERIOS}); r = {c: dict(nota=5, por_que='ficou muito bom mesmo, de verdade') for c in R.CRITERIOS}
        self.assertTrue(R.rubrica(dict(rubrica=r), b)[0])

    @unittest.skipUnless(os.path.exists(os.path.join(RAIZ, 'editorial', 'biblia.json')), 'só dentro de uma fábrica')
    def test_biblia_real(self):
        with open(os.path.join(RAIZ, 'editorial', 'biblia.json'), encoding='utf-8') as f: b = json.load(f)
        for k in ('promessa_editorial', 'personalidade', 'regras_do_universo', 'linguagem_do_narrador', 'humor_permitido', 'humor_inadequado', 'estruturas', 'cliches', 'pesos_rubrica', 'fontes_historico', 'ingredientes'):
            self.assertTrue(b.get(k), k)
        self.assertEqual(set(b['pesos_rubrica']), set(R.CRITERIOS))
        from pathlib import Path
        h = K.historico(Path(RAIZ), b); self.assertGreater(len(h), 10); self.assertTrue(all(x.get('conceito') for x in h[:5]))


class Texto(unittest.TestCase):
    def test_numeros(self):
        for s, v in (('cinquenta e cinco mil', 55000), ('meio milhão', 5e5), ('trezentos mil patos', 300000), ('mil novecentos e quatro', 1904), ('duzentos e três milhões', 203e6), ('três milhões e meio', 3.5e6),
                     ('dois mil e doze', 2012), ('um milésimo de watt', .001), ('três vírgula cinco', 3.5), ('uma pessoa e meia', 1.5), ('5.150 quilos', 5150), ('cinco quintilhões', 5e18)):
            self.assertEqual([round(n, 6) for n, _ in T.numeros(s)], [v], s)

    def test_dois_numeros_e_horario(self):
        self.assertEqual([n for n, _ in T.numeros('entre três e dez metros')], [3, 10]); self.assertEqual(T.numeros('Você tem até três e dez.'), [])
        for s, v in (('Você tem até três e dez.', 190), ('Três e cinco: chega a frase.', 185), ('às duas e meia', 150), ('3h10', 190), ('meia-noite', 0)):
            m = T.medidas(s); self.assertEqual([(x['tipo'], x['valor']) for x in m], [('horario', v)], s)

    def test_intervalo_de_horario(self):
        for s, v in (('aberto das oito às dez', [480, 600]), ('chegou às dez', [600]), ('às dez da manhã ela saiu', [600]), ('deu às dez pessoas', [])):
            self.assertEqual([x['valor'] for x in T.medidas(s) if x['tipo'] == 'horario'], v, s)

    def test_unidades(self):
        for s, v, u in (('Dois microlitros e meio', 2.5, 'uL'), ('um ano e meio', 1.5, 'ano'), ('uma hora e meia', 1.5, 'h'), ('quarenta e um graus', 41, 'dC'), ('dez por cento', 10, '%'), ('meia hora', .5, 'h'), ('3,5 kg', 3.5, 'kg')):
            m = T.medidas(s); self.assertEqual([(x['valor'], x['unidade']) for x in m], [(v, u)], s)


class Compressao(unittest.TestCase):
    def test_declarar_nao_basta(self):
        L = linhas(); L[2]['contribui'] = ['humor']; L[1]['contribui'] = ['progressao']; r = dict(linhas=L, humor=[])
        a = compressao.analisar(r, R.tempos(r, 3)); self.assertEqual(a['linhas'][2]['sugestao'], 'cortar'); self.assertEqual(a['linhas'][1]['contribui'], ['progressao'])

    def test_duracao_avisa_e_aceita_excecao(self):
        L = linhas()
        for l in L: l['contribui'] = ['personagem']
        r = dict(linhas=L); t = R.tempos(r, 3)
        self.assertTrue(any('10%' in x for x in compressao.conferir(r, t, 5)[0])); r['excecao_duracao'] = 'a conta não cabe em menos'; self.assertFalse(any('10%' in x for x in compressao.conferir(r, t, 5)[0]))


class Diversidade(unittest.TestCase):
    def v(self, i, f, **e): return dict(id=str(i), falas=f, conceito=None, estilo=e)

    def test_acha_vicio_e_respeita_formato(self):
        vs = [self.v(i, [f'Tema {i} ou tema {i + 1}?', 'Só que deu errado.', 'Manda pra quem erra.']) for i in range(5)]
        ex = {(k, m) for k, m, _, _ in D.excessos(vs)}; self.assertTrue({('cta', 'manda pra quem'), ('conectivo', 'so que'), ('gancho', 'escolha entre dois')} <= ex)
        self.assertNotIn(('gancho', 'escolha entre dois'), {(k, m) for k, m, _, _ in D.excessos(vs, esperado=dict(gancho=['escolha entre dois']))})

    def test_uso_isolado_nao_e_vicio(self):
        vs = [self.v(i, [f'{w} caiu.', 'Só que voltou.' if i == 0 else f'{w} voltou.']) for i, w in enumerate(('Lago', 'Navio', 'Trem', 'Barco', 'Carro'))]
        self.assertFalse([x for x in D.excessos(vs) if x[1] == 'so que'])

    def test_troca_de_formula(self):
        velho = [self.v(i, ['Um gato caiu.', 'Comenta aí.']) for i in range(6)]; novo = [self.v(i, ['Um gato caiu.', 'Manda pra quem caiu.']) for i in range(4)]
        self.assertIn('manda pra quem', [m for k, m, *_ in D.formula_nova(novo, velho)])


class Cta(unittest.TestCase):
    def c(self, fala, **k):
        L = linhas(); L = L if fala is None else L[:-1] + [dict(L[-1], fala=fala)]
        if fala is None: L = L[:-1]
        return R.cta(dict(linhas=L, objetivo='compartilhamento', cta=dict(dict(tipo='compartilhamento', por_que='a história já fez lembrar de alguém'), **k)), [])[0]

    def test_quatro_formas(self):
        self.assertEqual(self.c(None, forma='sem_cta'), []); self.assertEqual(self.c('Você gritaria com o café?', forma='pergunta'), [])
        self.assertEqual(self.c('Manda pra quem grita com o café.', forma='explicito'), []); self.assertEqual(self.c('Tem alguém gritando com um café agora.', forma='implicito'), [])

    def test_forma_errada(self):
        self.assertTrue(self.c('Você gritaria com o café?', forma='sem_cta')); self.assertTrue(self.c('Manda pra quem grita com o café.', forma='implicito')); self.assertTrue(self.c(None, forma='sem_cta', por_que='x'))


class Critico(unittest.TestCase):
    def test_pacote_nao_revela_a_versao(self):
        pac, ch = critico.pacote([dict(tema='cafe-antigo', canal='fisica', versoes=dict(A=['oi'], C=['olá']))], dict(fisica={}), 1)
        s = json.dumps(pac); self.assertNotIn('cafe-antigo', s); self.assertNotIn('"A"', s); self.assertEqual(sorted(v['versao'] for v in ch.values()), ['A', 'C'])

    def test_critico_pode_preferir_a_antiga(self):
        self.assertTrue(any('preferiu outra' in x for x in R.independente(dict(versao='C', votos=[dict(versao='A'), dict(versao='A')]))[0]))



class Producao(unittest.TestCase):
    def rot(self, fala='Dá uns dez quilos.', **x):
        return dict(revisao_humana='aprovada', linhas=[dict(fala=fala)], calculos=[dict(id='c', expr='a', entradas=dict(a=dict(valor='1 kg', hipotese=True)), fala=dict(linha=1, valor=10), **x)])

    def test_sem_validacao_individual_nao_libera(self):
        self.assertTrue(any('sem validação individual' in f for f in R.liberar(self.rot())))
        self.assertEqual(R.liberar(self.rot(validacao=dict(por='x', em='2026-12-23', resultado='confere'))), [])

    def test_estimativa_nao_vira_experimento(self):
        ok = dict(por='x', em='2026-12-23', resultado='confere')
        self.assertTrue(any('estimativa teórica' in f for f in R.liberar(self.rot('Testamos: dez quilos.', validacao=ok))))

    def test_lote_aprovado_nao_basta(self):
        r = self.rot(validacao=dict(por='x', em='2026-12-23', resultado='confere')); r['revisao_humana'] = 'pendente'
        self.assertEqual(len(R.liberar(r)), 1)

    def test_molde_de_papel_aparece_cedo(self):
        v = [dict(id=str(i), falas=['Oi.'], conceito=None, estilo=dict(papeis=['Dona Cocó: resolve'] if i < 3 else ['Dona Cocó: atrapalha'])) for i in range(6)]
        self.assertIn(('personagem', 'Dona Cocó: resolve', 3, 6), D.excessos(v, []))


if __name__ == '__main__': unittest.main()
