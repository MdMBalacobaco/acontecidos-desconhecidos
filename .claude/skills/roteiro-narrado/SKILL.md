---
name: roteiro-narrado
description: Use ao escrever, revisar ou aprovar o roteiro NARRADO de um vídeo do canal Acontecidos Desconhecidos (Shorts). Aplica o mapa de recompensas, o rehook de 5 a 8 s, a referência de densidade, o lint e a avaliação de roteiro do núcleo antes de gerar a voz. Não use para direção visual ou render.
---

# Roteiro narrado (Acontecidos Desconhecidos)

A narração segura o espectador; o visual acompanha. Leia `docs/ROTEIRO_NARRACAO.md` e siga na ordem:

0. Antes da pauta: leia `ESTRATEGIA_CANAL.md` e `APRENDIZADOS.md`, compare 2+ ideias (`python3 nucleo/tools/avaliacao.py ideia <arquivo>`, ver `nucleo/AVALIACAO_IDEIA.md`) e escolha o **formato** do `canal.json`.
1. Escreva a promessa e a resposta surpreendente em uma frase cada.
2. Faça o mapa de recompensas (tempo estimado → tipo: piada, virada, dado, pergunta, escalada, callback, revelação, surpresa). Buracos > 7 s: crie a recompensa antes do texto.
3. Garanta o rehook entre 5 e 8 s com informação nova (tag `rehook`).
4. Piada na última palavra da fala; no máximo 2 frases seguidas só explicando.
5. Referência de densidade: ≈125 palavras para 36–44 s. É **diagnóstico** (confiança baixa), não limite: se a história pedir mais, justifique.
6. Uma CTA, em pergunta ligada ao conteúdo, depois de uma virada.
7. Rode `python3 tools/lint_roteiro.py <roteiro> --canal acontecidos --timeline`. FAIL = reescrever. WARN mantido = justificar por escrito.
8. Preencha o checklist de 13 pontos (`avaliacao_roteiro.json` ao lado do roteiro) e rode `python3 nucleo/tools/avaliacao.py roteiro <arquivo>`. Falha grave = volta ao roteiro.
9. Só então gerar a voz. Ao enfileirar, registre o formato (ver `nucleo/LEIA-ME.md`).

As skills `storytelling-hooks`, `retention-audit` e `channel-formula` (em `.claude/skills/`) são apoio: gancho, diagnóstico de curva e fórmula do canal. A regra deste canal prevalece quando houver conflito.
