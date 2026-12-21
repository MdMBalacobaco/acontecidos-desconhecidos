#!/usr/bin/env python3
"""Atalho: o lint de roteiro agora vive no núcleo compartilhado (nucleo/tools/lint_roteiro.py).

Os comandos de antes continuam iguais; os argumentos são repassados sem mudança.
"""
import os, runpy, sys

aqui = os.path.dirname(os.path.abspath(__file__))
while not os.path.isdir(os.path.join(aqui, 'nucleo')) and os.path.dirname(aqui) != aqui:
    aqui = os.path.dirname(aqui)
alvo = os.path.join(aqui, 'nucleo', 'tools', 'lint_roteiro.py')
if not os.path.exists(alvo):
    sys.exit('nucleo/tools/lint_roteiro.py não encontrado: sincronize o núcleo (sfx-central/sync/sincronizar.py)')
sys.argv[0] = alvo
runpy.run_path(alvo, run_name='__main__')
