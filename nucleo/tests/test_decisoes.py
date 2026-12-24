"""Decisões do dono: o voto vale para a versão exata, recusa não se desfaz sozinha e perfil não se promove por média."""
import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from editorial import decisoes as D
PV = 'voto do dono, fixture de teste'


def rot(**k): return dict(dict(id='r1', canal='x', ideia='i1', titulo='T', linhas=[dict(fala='Uma fala.', visual='cena'), dict(fala='Outra.', visual='cena 2')], fatos=[dict(id='f1', afirmacao='água molha', validacao=dict(por='a', em='b'))]), **k)


class Decisoes(unittest.TestCase):
    def setUp(self): self.d = dict(versao=1, decisoes=[])
    def ap(self, r, dec='aprovar'): return D.registrar(self.d, 'roteiro', r['id'], dec, PV, D.sha_roteiro(r))
    def cod(self, r, **k): return [c for c, _ in D.falta(self.d, r, **k)]

    def test_sem_voto_nao_passa(self): self.assertEqual(self.cod(rot()), ['SEM_APROVACAO_DO_TEXTO'])
    def test_aprovado_passa(self): r = rot(); self.ap(r); self.assertEqual(self.cod(r), [])

    def test_aprovacao_nao_vale_para_outra_versao(self):
        r = rot(); self.ap(r)
        for q in (rot(linhas=[dict(fala='Uma fala!', visual='cena'), r['linhas'][1]]), rot(linhas=[dict(fala='Uma fala.', visual='outra cena'), r['linhas'][1]]), rot(fatos=[dict(id='f1', afirmacao='água seca')]), rot(titulo='Outro')): self.assertEqual(self.cod(q), ['APROVACAO_DE_OUTRA_VERSAO'])

    def test_carimbo_e_critica_nao_mudam_o_hash(self): self.assertEqual(D.sha_roteiro(rot()), D.sha_roteiro(rot(revisao_humana='aprovada', rubrica=dict(a=5), critica='x', fatos=[dict(id='f1', afirmacao='água molha')])))

    def test_recusado_continua_recusado_com_texto_novo(self):
        self.ap(rot(), 'rejeitar'); q = rot(linhas=[dict(fala='Tudo novo.', visual='v')]); self.assertEqual(self.cod(q), ['ROTEIRO_RECUSADO']); self.ap(q); self.assertEqual(self.cod(q), []); self.assertEqual(self.cod(rot()), ['ROTEIRO_RECUSADO'])

    def test_quero_e_testar_nao_aprovam_texto(self):
        D.registrar(self.d, 'ideia', 'i1', 'quero', PV); self.ap(rot(), 'testar'); self.assertEqual(self.cod(rot()), ['SEM_APROVACAO_DO_TEXTO'])

    def test_amostra_nao_libera_o_texto(self): r = rot(); D.registrar(self.d, 'amostra', 'r1', 'aprovar', PV, D.sha_roteiro(r)); self.assertEqual(self.cod(r), ['SEM_APROVACAO_DO_TEXTO'])
    def test_ideia_recusada_barra_roteiro_aprovado(self): r = rot(); self.ap(r); D.registrar(self.d, 'ideia', 'i1', 'nao_quero', PV); self.assertEqual(self.cod(r), ['IDEIA_RECUSADA'])
    def test_serie_desligada(self): r = rot(editorial_series='s'); self.ap(r); D.registrar(self.d, 'serie', 's', 'desligar', PV); self.assertEqual(self.cod(r), ['SERIE_DESLIGADA'])

    def test_perfil_bloqueado_so_passa_com_voto_do_roteiro(self):
        r = rot(perfil_escrita='novo'); pf = dict(escrita=dict(bloqueados=['novo'])); self.assertIn('PERFIL_BLOQUEADO', self.cod(r, pf=pf)); self.ap(r); self.assertEqual(self.cod(r, pf=pf), [])

    def test_so_o_dono_com_prova_e_hash(self):
        for a, k in ((('roteiro', 'r1', 'aprovar', PV), {}), (('roteiro', 'r1', 'aprovar', 'ok', 'a' * 64), {}), (('roteiro', 'r1', 'aprovar', PV, 'a' * 64), dict(por='claude')), (('ideia', 'i', 'aprovar', PV), {})):
            with self.assertRaises(ValueError): D.registrar(self.d, *a, **k)

    def test_promocao_nao_aceita_media(self):
        n = dict(ciencia=5, identidade=5, viabilidade=5, progressao=3); v = dict(por='dono', prova=PV, decisao='aprovar', notas=n)
        self.assertEqual(len(D.pode_promover(v)), 1); self.assertEqual(D.pode_promover(dict(v, notas=dict(n, progressao=4))), []); self.assertTrue(D.pode_promover(dict(v, por='claude'))); self.assertTrue(D.pode_promover(None))

    def test_grava_e_nao_repete(self):
        with tempfile.TemporaryDirectory() as t:
            os.makedirs(t + '/editorial'); D.registrar(self.d, 'ideia', 'i', 'quero', PV); D.registrar(self.d, 'ideia', 'i', 'quero', PV); D.gravar(t, self.d); self.assertEqual(len(D.ler(t)['decisoes']), 1); self.assertEqual(os.listdir(t + '/editorial'), ['decisoes.json'])


if __name__ == '__main__': unittest.main()
