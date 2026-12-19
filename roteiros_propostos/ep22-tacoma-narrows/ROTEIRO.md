# EP22 (proposto): a ponte que durou 129 dias

**Status:** RASCUNHO, AGUARDANDO APROVAÇÃO. Texto em `script.txt` (com tags) e `script_voz.txt` (para a voz). Sem voz, sem render, fora da fila do publicador.
**Duração alvo:** 40–50 s (111 palavras; o lint estima ~32 s a 3,4 palavras/s, mas a voz real do canal sai a ~2,7 palavras/s: EP19 teve 109 palavras em 40,5 s).
**Formato:** número que contradiz a expectativa, mistério do "como", analogia cotidiana e virada com ironia. A piada fecha na última palavra ("junto"). A morte do cachorro é dita com respeito, sem piada.
**Técnicas do `docs/CHECKLIST_VISUAL_RETENCAO.md`:** as 12 estão aplicadas (tabela abaixo).

## Auditoria com as skills (v1 → v2)
Nota informal, montada por mim a partir das três checklists (✓ = 1, ~ = 0,5, ✗ = 0). Não é nota oficial das skills e **não mede retenção real**, que só aparece depois da publicação.

| Checklist | v1 | v2 | O que mudou |
|---|---|---|---|
| `virality`, 8 pontos do gancho | 6,5 | 6,5 | Gancho mantido (já abria com o assunto e o número). Ponto 5 segue "a conferir no render"; ponto 8 não se aplica |
| `storytelling-hooks`, pré-publicação (8) | 7,0 | 8,0 | Entrou uma pessoa com objetivo e obstáculo (o motorista que tenta salvar o cachorro), o que dá o espelho emocional que faltava; o fecho "cento e vinte e nove dias… zero" faz bookend com o gancho |
| `roteiro-narrado` / lint (9 regras) | 8 | 8 | R7 segue como aviso só pela estimativa do lint (ver nota de duração) |
| **Total (de 25)** | **21,5** | **22,5** | |

Diagnóstico `retention-audit` (riscos previstos, não medidos): na v1 havia três falas seguidas de explicação técnica (de ~8 a ~20 s) antes de qualquer pessoa na história, e o pico emocional (o cachorro) só chegava aos ~20 s. Na v2 a pessoa entra aos ~15 s, o cachorro vira o gancho dela, e o seguro fecha com o número do começo. `channel-formula`: a ironia em uma palavra ("zero") e a CTA em pergunta seguem a fórmula do canal.

## Gancho (0–3 s) pelo checklist `virality`
| # | Ponto | Resultado |
|---|---|---|
| 1 | Quadro 0 em movimento | Sim: um carro atravessa e a pista da ponte sobe e desce |
| 2 | Reconhecível na hora | Sim: ponte, carro, fita de inauguração |
| 3 | Elemento principal ≥ 40% e em movimento | Sim: a pista ondulando ocupa a metade inferior do quadro |
| 4 | Algo extraordinário antes de 3 s | Sim: o contador de dias dispara até 129 e a pista ondula |
| 5 | Frase-chave entre 1,2 e 1,6 s, palavra por palavra | A conferir no render: "129 DIAS" aparece grande na palavra "cento e vinte e nove" |
| 6 | 1ª palavra falada em ≤ 0,5 s e é o assunto | Sim: "Uma ponte nova…" |
| 7 | Funciona no mudo | Sim: o contador e a pista ondulando contam o gancho |
| 8 | Fala da vida do espectador | Não (não bloqueia roteiro de história); a CTA pergunta se ele atravessaria |

Overlay do gancho (nunca repetir a fala): a fala diz "durou cento e vinte e nove dias"; o texto na tela mostra o contador subindo e o termômetro de vento.

## Mapa de recompensas (tempos do lint)
| ~s | Unidade | Recompensa |
|---|---|---|
| 0,0 | Ponte nova durou 129 dias | surpresa |
| 2,9 | Operários chamavam de Gertie Galopante | dado |
| 5,0 | Caiu com vento de ~60 km/h | rehook, dado |
| 7,9 | 12 m de largura, quase 2 km de comprimento | dado |
| 10,9 | O vento não balançou a pista: torceu, como numa bandeira | analogia, escalada |
| 13,8 | Um lado descia, o outro subia | escalada |
| 15,6 | Um motorista tentou salvar o cachorro e foi jogado no chão | escalada |
| 18,8 | Rastejou mais de 400 m até a margem | dado |
| 21,2 | O cachorro, Tubby, foi a única morte | dado |
| 23,2 | O corretor embolsou o dinheiro de um dos seguros | virada |
| 26,5 | "A ponte durou 129 dias. Esse seguro, zero." | callback, piada |
| 30,0 | CTA: "Você atravessaria uma ponte que balança?" | pergunta |

Lint (`--canal acontecidos --timeline`): R1, R2 (rehook em ~5,0 s), R3, R4, R5b, R6, R6b e R8 (111 palavras) passam; R7 avisa duração de ~33 s pela estimativa do lint. Justificativa do aviso mantido: o lint usa 3,4 palavras/s e a voz real do canal sai a ~2,7/s (EP19: 109 palavras = 40,5 s); 111 palavras devem dar ~41 s.

## Plano visual e as 12 técnicas
| ~s | Tomada | Técnicas |
|---|---|---|
| 0–2,9 | Quadro 0: carro atravessa a ponte e a pista sobe e desce; contador de dias no topo roda 1→129 | HUD contínuo: contador (1), número grande "129 DIAS" na palavra (9) |
| 2,9–5,0 | Operários apontam a pista ondulando; placa "GERTIE GALOPANTE" em pop; a pista brilha na onda | brilho no objeto (4) |
| 5,0–7,9 | Termômetro de vento no topo: ponteiro 0→64 km/h; céu azul vira cinza | cor guiada pelo dado (2), número grande "64 km/h" (9), virada de clima (11) |
| 7,9–10,9 | **Aérea** mostrando o tamanho; boneco ao lado com "12 m" contra "1.800 m" | plano aéreo (12), número grande (9) |
| 10,9–13,8 | **Varal no quintal:** a bandeira treme cada vez mais; whip pan casada pelo amarelo da faixa da pista → amarelo da bandeira; brilho na pista na palavra "torceu" | cena de analogia (5), brilho (4), whip pan casada (8) |
| 13,8–15,6 | Câmera baixa de frente: a pista torce, lado esquerdo desce e direito sobe; contagem "RASGA EM 3, 2, 1" | contagem regressiva (3) |
| 15,6–18,8 | Motorista cambaleia tentando voltar ao carro e é jogado no chão; câmera de mão | virada de clima (11) |
| 18,8–21,2 | Aérea acompanha o motorista rastejando; HUD de distância sobe até "400+ m" | plano aéreo (12), HUD (1), número grande (9) |
| 21,2–23,2 | Carro abandonado na pista, o cachorro na janela; câmera de cima; tom sóbrio, vermelho dessaturado, sem piada | cor guiada (2) |
| 23,2–26,5 | Apólice de seguro em tela cheia com carimbo; corretor de terno enfia as notas no bolso | documento em tela cheia (7), piada visual (6) |
| 26,5–30 | Contador "129" reaparece; aérea: a ponte cai no estreito e a apólice despenca ao lado; "ZERO" grande na palavra | callback (6), número grande (9), aéreo (12) |
| 30–34 | CTA por cima de: carro atravessando a ponte nova de 1950, firme e pesada, rimando com o quadro 0 | final em laço (10) |

Camadas de texto: legenda + no máximo 1 destaque; o contador, o termômetro e o HUD de distância ficam fixos no topo e somem com a tomada. Nada parado > 2 s; `pop_check` antes do render.

## Fatos e fontes (conferidos em 19/12/2026)
| Frase | Fato | Fonte |
|---|---|---|
| 129 dias | Inaugurada em 01/07/1940, caiu em 07/11/1940 (129 dias, conta feita) | https://en.wikipedia.org/wiki/Tacoma_Narrows_Bridge_(1940) (lida na íntegra); https://www.wsdot.wa.gov/TNBHistory/Collapse.htm (aparece na busca, não lida) |
| Gertie Galopante | Operários batizaram a ponte de "Galloping Gertie" já na obra | Wikipedia |
| Vento de uns 60 km/h | 40 mph ≈ 64 km/h; as fontes variam de 38 a 42 mph | Wikipedia; WSDOT (38 mph às 7h30, busca); EBSCO (42 mph, busca) |
| 12 m de largura, quase 2 km | 39 pés (~11,9 m) de largura, 5.939 pés (~1.810 m) de comprimento | Wikipedia |
| A pista torceu, um lado descia e o outro subia | Modo de vibração torcional por flutter aeroelástico, amplitude crescente até rasgar | Wikipedia; APS: https://www.aps.org/apsnews/2016/11/collapse-of-tacoma-narrows-bridge (busca, não lida) |
| Bandeira (analogia) | Flutter é o fenômeno aeroelástico que faz uma bandeira tremer; a comparação é **analogia**, não afirmação histórica | Wikipedia (flutter aeroelástico) |
| Motorista tentou salvar o cachorro e foi jogado no chão | Leonard Coatsworth voltou ao carro para pegar o cachorro, mas foi jogado antes de alcançá-lo (relato dele) | Wikipedia (citação de Coatsworth) |
| Rastejou mais de 400 m até a margem | "Cerca de 500 jardas ou mais" (≈ 457 m), de quatro quase todo o tempo, até as torres | Wikipedia (citação de Coatsworth) |
| O cachorro, Tubby, foi a única morte | Morreu um cocker spaniel chamado Tubby, que ficou no carro; houve feridos entre quem fugia ou tentou resgatá-lo | Wikipedia |
| Corretor embolsou o dinheiro de um seguro | O agente embolsou fraudulentamente os prêmios de um seguro de US$ 800 mil; o estado não pôde cobrar uma das apólices; o corretor foi processado por furto | Wikipedia |
| Ponte nova de 1950 mais firme | A ponte substituta (1950) usou treliça mais profunda e pesada | Wikipedia |

Corrigido em relação a uma versão anterior da ideia: **não** foi "ressonância"; o texto diz "torceu" (flutter). Fora do texto por não estar confirmado: valor total das apólices recebidas e quantos carros havia na ponte.

## Pendências antes da voz
- [ ] Decidir se o trecho do cachorro fica (é o pico emocional, mas é triste); se sair, repor 1 dado no lugar e rodar o lint.
- [ ] Ler a página da WSDOT e a da APS (só apareceram na busca) para uma 2ª fonte da velocidade do vento.
- [ ] Conferir no alinhamento real que o rehook cai entre 4,5 e 9 s.
- [ ] Voz: 1 chamada Gemini gratuita, só depois do "pode seguir".
