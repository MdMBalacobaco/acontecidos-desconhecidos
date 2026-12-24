# Bíblia de atuação: Acontecidos Desconhecidos

**Todo mundo leva o absurdo a sério, porque para eles era um dia comum.** Quem ri é o espectador.

| Personagem | Quer | Atua assim |
|---|---|---|
| Protagonista | manter a pose | gesto contido, e a pose racha num detalhe |
| Autoridade | parecer no comando | vira a cabeça devagar; é sempre a última a entender |
| Tropa, povo, fila | seguir o vizinho | a reação corre em onda, e um deles sempre reage errado |
| Testemunha | sair dali com a história | percebe primeiro |

## O que é documentado e o que é encenação
Cada beat declara `evidence`:
- **documentado**: a ação está numa fonte lida (`source` obrigatório).
- **reconstituicao**: o fato é real, o gesto é nosso.
- **piada**: não aconteceu e tem de ficar claro que não.

Gesto de pessoa anônima nunca é "documentado". Personagem histórico não recebe fala, arma ou reação específica sem fonte.

## Multidão
`multidao()` propaga a reação a partir de quem percebeu (`wave`, em metros por segundo). Nada de coro: varie rosto, atraso e pose, e deixe
alguém sem reagir. Quem não é assunto olha para o assunto.

## Atmosfera e suspense
Segure a revelação fora do quadro até a palavra. Antes dela, menos movimento. Transição muda de lugar **e** de tom.

## Como fazer
`kit/web/direcao.js` → `dirigir(plano, {...})`. Exemplos: `projetos/piloto-direcao` (EP26, com narração) e `projetos/piloto-panelas` (refeitório e rio,
tempo estimado). Teste, dentro da pasta do projeto: `node ../../kit/tools/conferir_direcao.mjs`.
Rascunho sem narração usa o tempo estimado sozinho.

## Quando não usar
Cena curta com um gesto só não precisa de plano. A cena escrita do jeito antigo continua saindo igual.
Voltar: `editorial/atuacao.json` → `"mode": "anterior"`. Guia geral: `nucleo/DIRECAO.md`.
