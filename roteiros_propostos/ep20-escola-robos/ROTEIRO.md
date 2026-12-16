# EP20 (proposto) — Caso do Seguidor: a escola onde os professores eram robôs

**Status:** APROVADO pelo dono em 16/12/2026 (texto da frase 4 à 15 atualizado). Voz e render ainda não feitos. Sem voz, sem render, fora da fila do publicador.
**Arquivos:** `script.txt` (com tags para o lint) e `script_voz.txt` (limpo, para a narração).
**Origem:** ideia de um comentário de seguidor. O @ **não** aparece; o vídeo diz só "ideia de um seguidor".
**Tom:** um pouco macabro, sem exagero. Tensão por trilha e voz, sem sangue nem violência explícita. A única piada ("cinco, obrigado") é o alívio no meio da tensão.
**Duração:** 139 palavras. ~41 s a 3,4 palavras/s (ritmo medido do canal) e ~48 s a 2,9 palavras/s (voz Orus real, com sussurros mais lentos). O teto do canal é 50 s: se a amostra de voz passar disso, cortar a frase 4 ou a 6 (ver "Cortes de reserva").

## Texto (script_voz.txt)

1. Nessa escola, os professores eram robôs… e ninguém sabia.
2. O primeiro sinal: o professor de história nunca piscava.
3. E toda noite, alguém gritava nos corredores.
4. Perguntei ao professor de matemática quanto é dividir por zero.
5. Ele travou, soltou fumaça e disse: cinco, obrigado.
6. Um dia, segui os gritos até um corredor que acabava numa parede.
7. Na parede, uma porta fora da planta, um depósito vazio.
8. Respirei aliviado, até os gritos recomeçarem, do chão.
9. Levantei uma tampa e vi os professores de verdade, presos e vivos. {revelação}
10. Um deles sussurrou: corre, ela sabe que você está aqui.
11. Corri até o disjuntor e o desliguei. Os robôs se apagaram, um por um.
12. Só a diretora não. Ela sorriu: eu sabia que você conseguiria.
13. Olhei para o lado, havia um espelho, e percebi: eu também não piscava. {revelação}
14. Ideia de um seguidor: a sua pode ser a próxima.
15. Qual história você quer ver? Conta nos comentários.

Direção: na frase 13, "eu também não piscava" é dita baixo, como um sussurro (a marcação "(sussurrando)" não vai para a voz).

## O que mudou em relação à v2 (e por quê)
Sua crítica estava certa: na v2 os professores de verdade apareciam na 4ª frase (~9 s), a história era uma linha reta e acabava em poucos segundos. Agora:

- **A revelação central foi empurrada de ~9 s para ~21–25 s.** Antes dela há uma investigação em 3 degraus: sinal estranho (o professor que não pisca) → gritos → corredor sem saída → porta secreta.
- **Falso alívio.** A porta leva a um depósito vazio ("Respirei aliviado"), o espectador relaxa e os gritos recomeçam, agora vindo do chão. Só então aparece a tampa.
- **Reviravolta em dois golpes.** Primeiro, a perseguição ("ela sabe que você está aqui") e a diretora que não desliga ("eu sabia que você viria"). Depois, o golpe final: o narrador percebe que **ele também não piscava**. Foi plantado na frase 2 e cobrado na 13. Quem assiste até o fim entende que o narrador já tinha sido trocado.
- **A piada ficou no meio, não no fim.** "Cinco, obrigado" (frase 5, ~12 s) alivia os 10 s iniciais, e logo em seguida a história escurece. Serve também de mecanismo de humor por incongruência (o robô trava, mas responde com educação).
- **Gancho e rehook mantidos.** Gancho de 9 palavras em até ~2,6 s; rehook ("E toda noite, alguém gritava nos corredores") aos ~5,3 s, dentro da janela crítica de 5 a 10 s, que é onde os 17 vídeos medidos perdem público.
- **Rehook a cada ~4 s.** Maior intervalo sem recompensa: 4,4 s (limite do lint: 7 s).
- **CTA mantida:** crédito ao seguidor + pergunta ligada ao conteúdo ("Que escola você inventaria?") + "Conta nos comentários". A promessa "a sua pode ser a próxima" fica no crédito, sem dizer "o próximo vídeo" (ver pendências).

## Mapa de recompensas (tempos estimados a 3,4 palavras/s; a voz real vai ficar ~15% mais lenta)
| ~s | Unidade | Recompensa |
|---|---|---|
| 0 | Professores eram robôs e ninguém sabia | surpresa |
| 2,6 | O professor de história nunca piscava | dado (plantio) |
| 5,3 | Toda noite, alguém gritava | rehook |
| 7,4 | Dividir por zero | escalada |
| 10,3 | "Cinco, obrigado" | piada |
| 12,6 | O corredor acabava numa parede | escalada |
| 15 | Porta fora da planta, depósito vazio | virada (falso alívio) |
| 18 | Os gritos recomeçam, vindo do chão | virada |
| 21 | Os professores de verdade, presos e vivos | revelação |
| 24 | "Corre, ela sabe que você está aqui" | virada |
| 27–29 | O disjuntor, os robôs se desligam | escalada |
| 32 | A diretora sorri: "eu sabia que você viria" | virada |
| 34 | Ele também não piscava | revelação final (colheita do plantio) |
| 37 | Ideia de um seguidor | callback |

## Direção de voz (para `narracao.json`, campo `estilo`)
Voz Orus, `tempo` ~0,95 (um pouco mais lento que o padrão 0,97–1,1 para caber o sussurro). Estilo sugerido (texto para colar):

> Em português do Brasil, narrador de YouTube Shorts de mistério, voz grave e controlada, sem pausas longas entre as frases, começando a falar imediatamente. Tom de quem conta um segredo de escola. Fale em voz baixa, quase sussurrada, nas frases "E toda noite, alguém gritava nos corredores", "Levantei uma tampa e vi os professores de verdade, presos e vivos" e "Só a diretora não." Em "corre, ela sabe que você está aqui", sussurre como o personagem. Tom seco e sério em "Ele travou, soltou fumaça e disse: cinco, obrigado." Em "No espelho, percebi: fazia horas que eu não piscava", baixe o tom, devagar, como quem acabou de entender. Volte à voz firme e próxima na pergunta final.

- **Sussurro em 4 trechos curtos** (frases 3, 9, 10 e 12 parcial), nunca mais de ~3 s seguidos, e **nunca no gancho nem na CTA** (o gancho precisa ser inteligível no mudo e com som baixo no celular).
- **Risco conhecido:** o modelo às vezes lê a instrução de estilo em voz alta e nem sempre sussurra de verdade. Rodar `--simular` e ouvir antes de gerar. Se o sussurro sair artificial, trocar por "voz baixa e próxima do microfone" (sem pedir sussurro) e reforçar a tensão com a trilha.
- Não dá para garantir o resultado sem ouvir. É a única parte do vídeo que depende de teste real.

## Trilha e efeitos (sintetizados no `audio.py`, mixados com `tools/mix.py`)
Regras do canal mantidas: música a −12 dB da voz, **sem paradas dramáticas** (bloqueio do `cartoon-audio-short`), efeitos ≤ 50% e picos ≤ 0,5 × pico da voz.
- **Trilha:** drone grave constante (nota longa em tom menor, com dois graus próximos para criar dissonância leve) e um pulso lento, perto de 50 batidas por minuto. Sem melodia alegre e sem stinger de comédia. Tensão por timbre, não por volume. Nos primeiros ~12 s o drone fica mais discreto, para o início ficar leve e a tensão crescer depois da piada.
- **Efeitos pontuais:** curto-circuito curto na fumaça (frase 5), porta rangendo (frase 7), correntes ou cadeira rangendo (frase 9), zumbido que cai de tom ao "se desligarem" (frase 11). Na frase 12, o zumbido não volta: só o drone, sem parada.
- Não usar risada, "boing" ou efeito cartoon cômico neste episódio (quebraria o clima). Se a piada precisar de ajuda, só o curto-circuito.

## Visual (detalhe, em uma linha)
Corredor escuro de luz fria, personagem "cabeça de feijão" espiando pela porta, sala subterrânea com cadeiras em fila e silhuetas, robôs com olhos que apagam, e na frase 13 o personagem diante do espelho com os olhos abertos sem piscar. Selo "CASO DE SEGUIDOR · FICÇÃO" pequeno e fixo no topo, desde o primeiro frame.

## Marcação de ficção e metadados
- Selo na tela durante todo o vídeo; descrição: "História inventada a partir de uma ideia de um seguidor. Não é um caso real."
- Sem o @ do seguidor; sem fonte real (não há fato a checar).

## Cortes de reserva (se a voz passar de 50 s)
1. Cortar a frase 6 ("Segui os gritos: o corredor acabava numa parede") e ligar a frase 5 direto à 7 (−8 palavras, ~3 s).
2. Cortar a frase 4 e o início da 5, mas isso tira a piada; só em último caso.
Depois de qualquer corte, rodar o lint de novo.

## Lint
```
python3 -I tools/lint_roteiro.py roteiros_propostos/ep20-escola-robos/script.txt --canal acontecidos --dur-alvo 50 --min 40 --max 55
```
Resultado: R1, R2, R3, R4, R5b, R6, R6b, R7 e R8 em PASS (139 palavras para ~50 s, 2,80 palavras/s, limite 140). O lint mede estrutura e densidade; ele não mede se a reviravolta funciona. Isso só se saberá ouvindo a voz e, depois, pela curva de retenção.

## Pendências antes da voz
- [ ] Você aprova o texto, a reviravolta e o tom?
- [ ] A frase "a sua pode ser a próxima" cria uma expectativa: definir como as ideias serão escolhidas (mais comentada, melhor encaixe) e dizer na descrição.
- [ ] Ouvir o teste de voz (`--simular` e uma amostra) para decidir entre sussurro real ou voz baixa, e para confirmar a duração real (limite 50 s).
- [ ] Confirmar no alinhamento real que a frase 3 cai entre 4,5 e 9 s.
