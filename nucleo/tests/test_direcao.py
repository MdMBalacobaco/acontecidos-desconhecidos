"""Roda os testes de direção de cena (JavaScript) junto com os outros. Sem node instalado, são pulados com aviso."""
import shutil, subprocess, unittest
from pathlib import Path


class Direcao(unittest.TestCase):
    @unittest.skipUnless(shutil.which('node'), 'node não instalado: testes de direção não rodaram')
    def test_direcao(self):
        r = subprocess.run(['node', str(Path(__file__).with_name('direcao.test.cjs'))], capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    @unittest.skipUnless(shutil.which('node'), 'node não instalado: testes de texto na tela não rodaram')
    def test_texto_na_tela(self):
        r = subprocess.run(['node', str(Path(__file__).with_name('legivel.test.cjs'))], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


if __name__ == '__main__':
    unittest.main()
