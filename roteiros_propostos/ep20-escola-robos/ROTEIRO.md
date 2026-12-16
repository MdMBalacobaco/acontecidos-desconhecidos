# EP20 (proposto) — Caso do Seguidor: a escola onde os professores eram robôs

**Status:** RASCUNHO v2, AGUARDANDO APROVAÇÃO. Sem voz, sem render, fora da fila do publicador.
**Arquivos:** `script.txt` (com tags para o lint) e `script_voz.txt` (limpo, para a narração).
**Origem:** ideia de um comentário de seguidor. O @ **não** aparece (decisão de 16/12); o vídeo diz só "ideia de um seguidor".
**Tom:** um pouco macabro, sem exagero. Tensão por trilha e voz, sem sangue nem violência explícita. A única piada ("cinco, obrigado") é o alívio antes do final.
**Duração:** ~105 palavras, 32 s (a 3,4 palavras/s, ritmo medido do canal) a 37 s (a 2,9 palavras/s, ritmo da voz Orus). Com trechos sussurrados a fala fica mais lenta; esperar ~36–38 s.

## Texto (script_voz.txt)
1. Nessa escola, os professores eram robôs… e ninguém sabia.
2. Toda noite, eu ouvia gritos nos corredores.
3. Uma noite, segui o som e achei uma porta que não existia na planta.
4. Lá embaixo, os professores de verdade. Presos. Ainda vivos.
5. Quem dava aula era cópia, havia dois anos.
6. Perguntei ao robô de matemática quanto é dividir por zero.
7. Ele travou, soltou fumaça e respondeu: cinco, obrigado.
8. No dia seguinte, a escola viu os robôs se desligarem, um por um.
9. Só a diretora não. Foi a primeira trocada, e ninguém achou a verdadeira.
10. Ideia de um seguidor: a sua pode ser a próxima.
11. Que escola você inventaria? Conta nos comentários.

## O que mudou em relação ao rascunho v1
- Mais tensão: gritos "toda noite", porta que não está na planta, professores "presos, ainda vivos", a diretora que ninguém achou. Final com inquietação em vez de explicação.
- Tirei 20 palavras (de 126 para ~105) para ficar no orçamento do canal e dar espaço às pausas e ao sussurro.
- CTA trocada, como você pediu: crédito ao seguidor + pergunta ligada ao conteúdo ("Que escola você inventaria?") + "Conta nos comentários". A promessa "a sua pode ser a próxima" fica no crédito, sem dizer "o próximo vídeo" (ver pendências).
- Crédito e CTA em unidades separadas; a frase antes da CTA é uma virada (a diretora).

## Direção de voz (para `narracao.json`, campo `estilo`)
Voz Orus, `tempo` ~0,95 (um pouco mais lento que o padrão 0,97–1,1 para caber o sussurro). Estilo sugerido (texto para colar):

> Em português do Brasil, narrador de YouTube Shorts de mistério, voz grave e controlada, sem pausas longas entre as frases, começando a falar imediatamente. Tom de quem conta um segredo de escola. Fale em voz baixa, quase sussurrada, nas frases "Toda noite, eu ouvia gritos nos corredores", "Presos. Ainda vivos." e "Só a diretora não." Tom seco e sério em "Ele travou, soltou fumaça e respondeu: cinco, obrigado." Volte à voz firme e próxima na pergunta final.

- **Sussurro em 3 trechos curtos** (frases 2, 4 parcial e 9 parcial), nunca mais de ~2 s seguidos, e **nunca na CTA nem no gancho** (o gancho precisa ser inteligível no mudo e com som baixo no celular).
- **Risco conhecido:** o modelo às vezes lê a instrução de estilo em voz alta e nem sempre sussurra de verdade. Rodar `--simular` e ouvir antes de gerar. Se o sussurro sair artificial, trocar por "voz baixa e próxima do microfone" (sem pedir sussurro) e reforçar a tensão com a trilha.
- Não há como garantir o resultado sem ouvir; é a única parte do vídeo que depende de teste real.

## Trilha e efeitos (sintetizados no `audio.py`, mixados com `tools/mix.py`)
Regras do canal mantidas: música a −12 dB da voz, **sem paradas dramáticas** (bloqueio do `cartoon-audio-short`), efeitos ≤ 50% e picos ≤ 0,5 × pico da voz.
- **Trilha:** drone grave constante (nota longa em tom menor, com dois graus próximos para criar dissonância leve) e um pulso lento, perto de 50 batidas por minuto. Sem melodia alegre e sem stinger de comédia. Tensão por timbre, não por volume.
- **Efeitos pontuais:** porta rangendo (frase 3), correntes ou cadeira rangendo (frase 4), curto-circuito curto na fumaça (frase 7), zumbido que cai de tom ao "se desligarem" (frase 8). Na frase 9, o zumbido não volta: o silêncio do drone fica sozinho por ~1 s.
- Não usar risada, "boing" ou efeito cartoon cômico neste episódio (quebraria o clima). Se a piada precisar de ajuda, só o curto-circuito.

## Visual (detalhe, em uma linha)
Corredor escuro de luz fria, personagem "cabeça de feijão" espiando pela porta, sala subterrânea com cadeiras em fila e silhuetas, robôs com olhos que apagam. Selo "CASO DE SEGUIDOR · FICÇÃO" pequeno e fixo no topo, desde o primeiro frame.

## Marcação de ficção e metadados
- Selo na tela durante todo o vídeo; descrição: "História inventada a partir de uma ideia de um seguidor. Não é um caso real."
- Sem o @ do seguidor; sem fonte real (não há fato a checar).

## Mapa de recompensas (tempos estimados a 3,4 palavras/s)
| ~s | Unidade | Recompensa |
|---|---|---|
| 0 | Professores eram robôs e ninguém sabia | surpresa |
| 2,6 | Gritos toda noite | dado |
| 4,7 | Porta que não existia na planta | rehook |
| 8,8 | Os professores de verdade, presos, ainda vivos | revelação |
| 11,8 | Quem dava aula era cópia | virada |
| 14 | Dividir por zero | escalada |
| 17 | "Cinco, obrigado" | piada |
| 20 | Os robôs se desligam, um por um | virada |
| 24 | A diretora que ninguém achou | revelação |
| 28 | Crédito ao seguidor | callback |

## Lint
Tudo PASS, com um aviso: duração estimada de 32 s (abaixo de 34 s). Você aceitou ~38 s; a estimativa do lint usa o ritmo mais rápido do canal.

## Pendências antes da voz
- [ ] Você aprova o texto e o tom?
- [ ] A frase "a sua pode ser a próxima" cria uma expectativa: definir como as ideias serão escolhidas (mais comentada, melhor encaixe) e dizer na descrição.
- [ ] Ouvir o teste de voz (`--simular` e uma amostra) para decidir entre sussurro real ou voz baixa.
- [ ] Confirmar no alinhamento real que a frase 3 cai entre 4,5 e 9 s.
