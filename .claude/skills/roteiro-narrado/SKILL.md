---
name: roteiro-narrado
description: Use ao escrever, revisar ou aprovar o roteiro NARRADO de um vídeo do canal Acontecidos Desconhecidos (Shorts). Aplica o mapa de recompensas, o rehook de 5 a 8 s, a referência de densidade, o lint e a avaliação de roteiro do núcleo antes de gerar a voz. Não use para direção visual ou render.
---

# Roteiro narrado (Acontecidos Desconhecidos)

## Camada editorial (ativa)

Rode `python3 nucleo/tools/editorial.py modo`. Se responder `anterior`, pule esta seção. Se `experimental` ou `ativo`, faça **antes** dos passos abaixo (guia: `nucleo/EDITORIAL.md`):

a. `editorial.py briefing`: leia a bíblia do canal e o que está gasto.
b. `editorial.py ideias` só como semente; escreva 5+ premissas e rode `filtrar`. Pode descartar todas.
c. Escreva 2+ versões realmente diferentes (outro mecanismo, não outra palavra) e siga com a melhor, ou com nenhuma.
d. Grave `roteiros_propostos/<id>/roteiro_editorial.json` (`editorial.py modelo`). Neste canal: bloco `fatos` (fonte, classe e confiança por afirmação; ressalva na própria fala).
e. `editorial.py conferir`: reprovou, reescreva a história; nunca ajuste a marcação só para passar.
   Depois `comprimir` (o que sai sem falta?) e `diversidade <pasta do lote>` (vício novo?). `editorial.py fontes` confirma que cada trecho citado está na página. Semelhança é alerta: leia o motivo antes de descartar.
   Com duas versões ou mais, `pacote` e um crítico que não viu as justificativas; ele pode preferir a antiga. CTA só se o final pedir.
f. Leia em voz alta e mostre ao dono. Nada de voz antes da aprovação.
g. Aprovado: valide cada fato e cada conta um por um (`validacao`), rode `editorial.py liberar` e, com PASS, `editorial.py exportar` gera o roteiro no formato da fábrica; acrescente o conceito em `editorial/conceitos.json`.

A narração segura o espectador; o visual acompanha. Leia `docs/ROTEIRO_NARRACAO.md` e siga na ordem:

0. Antes da pauta: leia `ESTRATEGIA_CANAL.md` e `APRENDIZADOS.md`, compare 2+ ideias (`python3 nucleo/tools/avaliacao.py ideia <arquivo>`, ver `nucleo/AVALIACAO_IDEIA.md`) e escolha o **formato** do `canal.json`.
1. Escreva a promessa e a resposta surpreendente em uma frase cada.
2. Faça o mapa de recompensas (tempo estimado → tipo: piada, virada, dado, pergunta, escalada, callback, revelação, surpresa). Buracos > 7 s: crie a recompensa antes do texto.
3. Garanta o rehook entre 5 e 8 s com informação nova (tag `rehook`).
4. Piada na última palavra da fala; no máximo 2 frases seguidas só explicando.
5. Referência de densidade: ≈125 palavras para 36–44 s. É **diagnóstico** (confiança baixa), não limite: se a história pedir mais, justifique.
6. CTA opcional (no máximo uma): explícita, implícita, pergunta contextual ou encerramento no payoff. Escolha pelo objetivo e pela força do final.
7. Rode `python3 tools/lint_roteiro.py <roteiro> --canal acontecidos --timeline`. FAIL = reescrever. WARN mantido = justificar por escrito.
8. Preencha o checklist de 13 pontos (`avaliacao_roteiro.json` ao lado do roteiro) e rode `python3 nucleo/tools/avaliacao.py roteiro <arquivo>`. Falha grave = volta ao roteiro.
9. Só então gerar a voz. Ao enfileirar, registre o formato (ver `nucleo/LEIA-ME.md`).

As skills `storytelling-hooks`, `retention-audit` e `channel-formula` (em `.claude/skills/`) são apoio: gancho, diagnóstico de curva e fórmula do canal. A regra deste canal prevalece quando houver conflito.

## Depois do texto aprovado: direção (experimental)
`node nucleo/tools/direcao.cjs rascunho <roteiro_editorial.json> <saida>` transforma as falas em beats para dirigir. A atuação de cada personagem está em `docs/BIBLIA_ATUACAO.md`.
