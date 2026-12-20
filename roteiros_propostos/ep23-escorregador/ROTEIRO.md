# EP23 (proposto): o escorregador vermelho (história de um inscrito)

**Status:** RASCUNHO, AGUARDANDO APROVAÇÃO. Texto em `script.txt` (com tags) e `script_voz.txt` (para a voz). O texto original do inscrito está em `original_inscrito.txt`. Sem voz, sem render, fora da fila.
**Duração alvo:** 40–50 s (121 palavras; o lint estima ~32 s a 3,4 palavras/s, mas a voz real do canal sai a ~2,7 palavras/s: EP19 teve 109 palavras em 40,5 s).
**Formato:** ficção em primeira pessoa, com crédito ao inscrito. Pessoa real: nenhuma. A graça vem de um fio só, a piada do narrador, que abre a história (ele "nunca mais riu") e fecha no fim ("essa é velha").
**Premissa e resposta:** promessa = "o que acontece com quem desce no escorregador vermelho?"; resposta surpreendente = o vermelho leva a quem controla as marionetes do prefeito, e o narrador decide soltar os fios.

## v3 (20/12): texto reescrito pelo inscrito + cortes meus
O inscrito mandou uma versão nova (`v2_inscrito.txt`, 178 palavras, ~63 s na voz real: acima do teto de 50 s; lint: 5 avisos). Mantive os ganchos dele ("voltou sorrindo… nunca mais riu", a tesoura da mochila, "Boa escolha", "essa é velha", "Finalmente, ele tinha voltado", a piada do poste/grávida/bambu) e cortei para 121 palavras (~43 s). Cortes: "Podia controlar todo mundo", "E soltei todos", "após minha denúncia", o crédito falado (vira texto na tela) e a frase longa da revelação dos fios. Erros de português corrigidos: "cai" → "caí" (e a frase saiu), "denuncia" → "denúncia".

## O que mudei no texto do inscrito (v1)
| Original | Problema | Versão nova |
|---|---|---|
| Abre com "neste mundo, ao completar 12 anos…" | Primeira palavra não é o assunto; a regra (escolher um escorregador) só aparece depois | Abre com o assunto e o paradoxo: "Escorregador amarelo: realiza um desejo. Vermelho: ninguém voltou." |
| 133 palavras num único período, sem pausa | Lint: R1 FAIL, R2/R3/R5/R6/R8 avisos; nenhuma voz respira | 17 unidades curtas, cada uma com uma recompensa |
| "Meu amigo nunca mais ria das minhas piadas" só como detalhe | Era a melhor ideia do texto e ficava solta | Vira o fio de humor: aparece aos ~7 s, e o fecho é o callback ("essa é velha. Voltou ao normal.") |
| "manequins… marionetes, controlada pelo prefeito" | Duas palavras para a mesma coisa; a revelação ficava longa | "Vi fios brilhando nas costas dele" (revelação visual) e "O desejo era a isca" (a conta do desejo) |
| "O filho do prefeito tava lá anos… sua vez de comandar" | Confuso: quem é o filho e por que passa os fios | Mantive a ideia, mais simples: o filho do prefeito, que controlava as marionetes, me entrega os fios: "sua vez de comandar" |
| Final: prefeito expulso e preso | Mantido (é a recompensa que o espectador espera) | Entra em uma frase de 8 palavras, seguida do callback da piada |
| Sem CTA | Pedido do canal: uma pergunta ligada ao conteúdo, depois da virada | "Em qual escorregador você desceria? Conta nos comentários." |

Crédito ao inscrito: **não está na fala** (para caber no orçamento de palavras). Entra como texto na tela no fim ("IDEIA DE UM INSCRITO") e no comentário fixado. **Pendência: confirmar com o dono do canal o nome ou @ a citar, se ele quiser.**

## Auditoria com as skills (original → v2)
Nota informal, montada por mim a partir das checklists (✓ = 1, ~ = 0,5, ✗ = 0). Não é nota oficial das skills e **não mede retenção real**.

| Checklist | Original | v2 |
|---|---|---|
| `virality`, 8 pontos do gancho (ponto 8 não bloqueia ficção) | 3,5 | 7,0 |
| `storytelling-hooks`, pré-publicação (8) | 4,5 | 7,5 |
| `roteiro-narrado` / lint (9 regras) | 1 PASS, 1 FAIL, 5 WARN, 2 PASS | 8 PASS, 1 WARN justificado (R7) |

Diagnóstico `retention-audit` (riscos previstos, não medidos): no original, o espectador só sabia a regra do mundo depois de 15 palavras, a pessoa (o amigo) entrava no meio de uma frase, e nada separava a revelação dos fios da virada do vermelho. Na v2 o paradoxo vem em 2,4 s, o amigo entra aos ~4,7 s (rehook), a revelação cai em duas batidas e a piada do início volta no fim (bookend).

## Gancho (0–3 s) pelo checklist `virality`
| # | Ponto | Resultado |
|---|---|---|
| 1 | Quadro 0 em movimento | Sim: crianças descem dois escorregadores gigantes; o amarelo brilha |
| 2 | Reconhecível na hora | Sim: escorregador de parque, dois tubos, uma criança descendo |
| 3 | Elemento principal ≥ 40% e em movimento | Sim: os dois escorregadores ocupam a metade do quadro |
| 4 | Algo extraordinário antes de 3 s | Sim: uma criança desce no vermelho e a boca do tubo a engole com um clarão |
| 5 | Frase-chave entre 1,2 e 1,6 s | A conferir no render: "VERMELHO = NUNCA VOLTOU" aparece palavra por palavra na fala "Vermelho" |
| 6 | 1ª palavra falada em ≤ 0,5 s e é o assunto | Sim: "Escorregador…" |
| 7 | Funciona no mudo | Sim: duas rampas, uma brilha, a outra engole; o texto reforça |
| 8 | Fala da vida do espectador | Não bloqueia ficção; a CTA devolve a escolha ao espectador |

Overlay do gancho (nunca repetir a fala): a voz diz as regras; a tela mostra "12 ANOS" em contagem no topo e a criança sumindo no tubo.

## Mapa de recompensas (tempos do lint)
| ~s | Unidade | Recompensa |
|---|---|---|
| 0,0 | Amarelo: desejo. Vermelho: ninguém voltou | surpresa |
| 2,4 | Nesta cidade, todo mundo escolhe aos doze anos | dado |
| 4,7 | Meu melhor amigo desceu no amarelo e voltou diferente | rehook, pergunta |
| 7,4 | Nunca mais riu das minhas piadas | escalada |
| 9,1 | De madrugada, vi fios brilhando nas costas dele | revelação |
| 11,5 | Todo amarelo era marionete do prefeito | revelação |
| 13,2 | O desejo era a isca | piada |
| 14,7 | Aos doze anos, escolhi o vermelho | virada |
| 16,5 | O filho do prefeito me entregou os fios | virada |
| 20,0 | Eu tinha a cidade inteira na mão / Soltei | escalada, virada |
| 22,4 | Todo mundo acordou / O prefeito foi expulso e preso | dado, virada |
| 25,6 | Contei a piada de novo / essa é velha / Voltou ao normal | escalada, piada, callback |
| 30,0 | CTA: "Em qual escorregador você desceria?" | pergunta |

Lint (`--canal acontecidos --timeline`): R1, R2, R3, R4, R5b, R6, R6b e R8 (110 palavras) passam; R7 avisa ~32 s pela estimativa do lint. Justificativa do aviso mantido: o lint usa 3,4 palavras/s e a voz real sai a ~2,7/s (EP19: 109 palavras em 40,5 s), então a duração real prevista é ~40 s.

## Plano visual e as técnicas do `docs/CHECKLIST_VISUAL_RETENCAO.md`
| ~s | Tomada | Técnicas |
|---|---|---|
| 0–2,4 | Quadro 0: duas rampas gigantes; criança desce no vermelho e é engolida; o amarelo brilha na palavra | brilho no objeto (4), número grande "12 ANOS" (9) |
| 2,4–4,7 | Fila de crianças no alto da rampa, um cartaz "12 ANOS"; HUD fixo no topo "RISADAS DO AMIGO: 0" aparece aqui | HUD contínuo (1) |
| 4,7–7,4 | Amigo desce no amarelo, levanta sem sorriso; a cena passa de quente para cinza | cor guiada pelo dado (2) |
| 7,4–9,1 | Narrador conta a piada; o amigo olha em frente; balão "HA?" vazio | piada visual (6) |
| 9,1–11,5 | **Plano de cima** do quarto de madrugada: fios brilhando nas costas dele | plano aéreo (12), brilho (4) |
| 11,5–13,2 | Fila de amarelos com fios até a janela da prefeitura; placa "PREFEITURA" em documento cheio | documento em tela cheia (7) |
| 13,2–14,7 | Anzol com uma estrela dourada de isca, os fios presos nele | gag visual (6) |
| 14,7–16,5 | Narrador entra no tubo vermelho; **whip pan casada pelo vermelho** para a sala subterrânea; paleta fica vermelha | whip pan casada (8), virada de clima (11) |
| 16,5–20 | O filho do prefeito, de olheiras, entrega o novelo de fios | gag (6) |
| 20–22,4 | **Plano de cima**: a cidade vira maquete com fios; a tesoura corta; "SOLTEI" grande; a luz volta | aéreo (12), número/palavra grande (9), cor guiada (2) |
| 22,4–25,6 | Prefeito sai de caminhão com carimbo "EXPULSO E PRESO" em tela cheia | documento (7) |
| 25,6–30 | Reencontro: o narrador conta a piada; o amigo revira os olhos; o HUD de risadas continua em 0 | callback de expressão (6), HUD (1) |
| 30–34 | CTA por cima de dois escorregadores, crianças descendo sem fios; texto "IDEIA DE UM INSCRITO" | final em laço (10) |

Não aplicadas: contagem regressiva (3, não há perigo contável) e cena de analogia (5, não há explicação técnica). Camadas de texto: legenda + no máximo 1 destaque; o HUD fica fixo no topo. Nada parado > 2 s; `pop_check` antes do render.

## Fatos e fontes
Ficção. Nenhum fato real, pessoa real ou marca. Não precisa de fonte; precisa só do crédito ao inscrito.

## Pendências antes da voz
- [ ] Aprovar o texto (e dizer se quer manter o fecho "Voltou ao normal" ou outro).
- [ ] Confirmar o nome do inscrito, se for citar.
- [ ] Conferir no alinhamento real que o rehook cai entre 4,5 e 9 s.
- [ ] Voz: 1 chamada Gemini gratuita, só depois do "pode seguir".
