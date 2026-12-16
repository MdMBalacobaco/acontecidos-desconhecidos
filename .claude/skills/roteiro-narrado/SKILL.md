---
name: roteiro-narrado
description: Use ao escrever, revisar ou aprovar o roteiro NARRADO de um vídeo do canal Acontecidos Desconhecidos (Shorts). Aplica o mapa de recompensas, o rehook de 5 a 8 s, o orçamento de palavras e o lint de roteiro antes de gerar a voz. Não use para direção visual ou render.
---

# Roteiro narrado (Acontecidos Desconhecidos)

A narração segura o espectador; o visual acompanha. Leia `docs/ROTEIRO_NARRACAO.md` e siga na ordem:

1. Escreva a promessa e a resposta surpreendente em uma frase cada.
2. Faça o mapa de recompensas (tempo estimado → tipo: piada, virada, dado, pergunta, escalada, callback, revelação, surpresa). Buracos > 7 s: crie a recompensa antes do texto.
3. Garanta o rehook entre 5 e 8 s com informação nova (tag `rehook`).
4. Piada na última palavra da fala; no máximo 2 frases seguidas só explicando.
5. Respeite o orçamento (até 125 palavras, 36–44 s).
6. Uma CTA, em pergunta ligada ao conteúdo, depois de uma virada.
7. Rode `python3 tools/lint_roteiro.py <roteiro> --canal acontecidos --timeline`. FAIL = reescrever. WARN mantido = justificar por escrito.
8. Só então gerar a voz.

As skills `storytelling-hooks`, `retention-audit` e `channel-formula` (em `.claude/skills/`) são apoio: gancho, diagnóstico de curva e fórmula do canal. A regra deste canal prevalece quando houver conflito.
