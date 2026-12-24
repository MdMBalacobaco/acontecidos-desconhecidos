"""Câmera, montagem e legendas. Rode: python3 -m unittest nucleo.tests.test_camera   (os de câmera precisam do node)"""
import json, os, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import legendas as L  # noqa: E402


def falas(s, passo=.4): return [dict(w=w, t0=i * passo, t1=(i + 1) * passo) for i, w in enumerate(s.split())]
def blocos(P, n=3): return [dict(texto=' '.join(w['w'] for w in P[i:i + n]), ini=P[i]['t0'], fim=P[min(len(P), i + n) - 1]['t1']) for i in range(0, len(P), n)]
def regras(r): return {a['regra'] for a in r['avisos']}


class Camera(unittest.TestCase):
    @unittest.skipUnless(shutil.which('node'), 'node não instalado: testes de câmera não rodaram')
    def test_camera(self):
        r = subprocess.run(['node', str(Path(__file__).with_name('camera.test.cjs'))], capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class Legendas(unittest.TestCase):
    def test_boa_passa(self):
        P = falas('Ana abriu a porta e correu muito.', .5); self.assertEqual(L.auditar(blocos(P), P)['estado'], 'ready_for_review')

    def test_texto_diferente_bloqueia(self):
        P = falas('Ana abriu a porta.'); B = blocos(P); B[0]['texto'] = 'Ana fechou a'; self.assertEqual(L.auditar(B, P)['estado'], 'blocked')

    def test_sobreposta_bloqueia(self):
        B = blocos(falas('Ana abriu a porta e correu.')); B[0]['fim'] += .3; r = L.auditar(B); self.assertIn('sobreposta', regras(r)); self.assertEqual(r['estado'], 'blocked')

    def test_rapida_curta_e_numero_partido_avisam_sem_bloquear(self):
        r = L.auditar([dict(texto='com trinta', ini=0, fim=.2), dict(texto='graus de extraordinariamente', ini=.2, fim=1)]); self.assertLessEqual({'muito_rapida', 'curta', 'numero_partido'}, regras(r)); self.assertEqual(r['estado'], 'ready_for_review')

    def test_srt_acentos_ordem_e_unidade_junta(self):
        P = falas('A ação do pão é rápida e simples demais para caber numa linha só, então são quatrocentos e noventa e cinco graus. Fim.'); F = L.frases(blocos(P), P)
        self.assertEqual(' '.join(l for f in F for l in f['linhas']), ' '.join(w['w'] for w in P)); self.assertTrue(all(len(f['linhas']) <= 2 and f['fim'] > f['ini'] for f in F)); self.assertTrue(all(a['fim'] <= b['ini'] + 1e-6 for a, b in zip(F, F[1:])))
        self.assertTrue(any('cinco graus.' in l for f in F for l in f['linhas'])); self.assertRegex(L.texto(F), r'^1\n00:00:00,000 --> '); self.assertRegex(L.texto(F, True), r'^WEBVTT\n\n00:00:00\.000 --> ')

    def test_ass_ignora_contador_em_outra_altura(self):
        l = lambda a, b, y, t: f'Dialogue: 0,0:00:{a:05.2f},0:00:{b:05.2f},Cap,,0,0,0,,{{\\an5\\pos(540,{y})}}{t}'
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, 'x.ass'); open(p, 'w', encoding='utf-8').write('\n'.join([l(i, i + 1, 1500, f'BLOCO {i}') for i in range(6)] + [l(2 + i * .07, 2.07 + i * .07, 260, f'{i} BARRIS') for i in range(9)]))
            B, _ = L.ler(p); self.assertEqual([b['texto'] for b in B], [f'BLOCO {i}' for i in range(6)])

    def test_formatos_das_fabricas(self):
        W = [dict(w='Oi,', start=0, end=.5), dict(w='gente.', start=.5, end=1)]
        casos = [dict(lines=[dict(words=W, end=1)]), dict(beats=[dict(de=0, ate=1)], palavras=[dict(p=w['w'], de=w['start'], ate=w['end'], beat=0) for w in W]), dict(beats=[dict(words=W, chunks=[dict(text='Oi,', start=0, end=.5), dict(text='gente.', start=.5, end=1)])])]
        with tempfile.TemporaryDirectory() as d:
            for i, c in enumerate(casos):
                p = os.path.join(d, f'{i}.json'); json.dump(c, open(p, 'w')); B, P = L.ler(p); self.assertEqual([b['texto'] for b in B], ['Oi,', 'gente.']); self.assertEqual(L.auditar(B, P)['estado'], 'ready_for_review')


if __name__ == '__main__': unittest.main()
