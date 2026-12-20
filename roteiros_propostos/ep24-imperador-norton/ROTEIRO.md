# EP24 (proposto): o falido que virou imperador dos Estados Unidos

**Status:** RASCUNHO, AGUARDANDO APROVAÇÃO. Texto em `script.txt` (com tags) e `script_voz.txt` (para a voz). Sem voz, sem render, fora da fila.
**Duração alvo:** 40–50 s (113 palavras; o lint estima ~32 s a 3,4 palavras/s, mas a voz real do canal sai a ~2,7 palavras/s: EP19 teve 109 palavras em 40,5 s).
**Formato:** paradoxo no gancho, uma cidade que entra na brincadeira, três "ordens" que o mundo ignora e uma que vale 56 anos depois. A graça é a ironia dos fatos: o Congresso "nem ligou", o imperador perdoa o policial. Sem piada sobre a doença mental dele; a morte e a pobreza são ditas com respeito.
**Premissa e resposta:** promessa = "como um falido virou imperador"; resposta surpreendente = ninguém acreditou, mas a cidade topou, e a ponte que ele pediu foi construída depois.

## Auditoria com as skills (v1 → v2)
Nota informal (✓ = 1, ~ = 0,5, ✗ = 0), não oficial, não mede retenção real.

| Checklist | v1 | v2 | O que mudou |
|---|---|---|---|
| `virality`, 8 pontos do gancho (ponto 8 não bloqueia história) | 6,0 | 7,0 | Gancho ficou com o assunto na 1ª palavra ("Um falido…") e o paradoxo em 8 palavras |
| `storytelling-hooks`, pré-publicação (8) | 6,0 | 8,0 | Entrou o pivô emocional (a prisão e o perdão) e o bookend com a ponte; a carta virou o rehook |
| `roteiro-narrado` / lint (9 regras) | 7 PASS, 2 WARN | 8 PASS, 1 WARN justificado (R7) | Densidade de 116 → 110 palavras; rehook adiantado para ~4,7 s |

Diagnóstico `retention-audit` (riscos previstos, não medidos): a v1 tinha o rehook aos ~7,4 s (tarde: a voz real sai ~20% mais lenta que a do lint) e duas falas seguidas de contexto (arroz + carta). Na v2 a carta é o rehook e o contexto do arroz cabe em uma frase.

## Gancho (0–3 s) pelo checklist `virality`
| # | Ponto | Resultado |
|---|---|---|
| 1 | Quadro 0 em movimento | Sim: jornaleiros correm com a edição enquanto o homem de farda se coroa |
| 2 | Reconhecível na hora | Sim: bandeira americana, homem de uniforme azul com dragonas, chapéu de pena |
| 3 | Elemento principal ≥ 40% e em movimento | Sim: o imperador ocupa a metade do quadro e ergue a coroa |
| 4 | Algo extraordinário antes de 3 s | Sim: a multidão de terno faz reverência a um homem de roupa remendada |
| 5 | Frase-chave entre 1,2 e 1,6 s | A conferir no render: "IMPERADOR DOS EUA" entra palavra por palavra na fala "imperador" |
| 6 | 1ª palavra falada em ≤ 0,5 s e é o assunto | Sim: "Um falido…" |
| 7 | Funciona no mudo | Sim: coroa, multidão em reverência e faixa de texto |
| 8 | Fala da vida do espectador | Não bloqueia história; a CTA pergunta se o espectador teria obedecido |

Overlay do gancho (nunca repetir a fala): a voz diz "falido… imperador"; a tela mostra o HUD "ANO 1859" no topo e a faixa "IMPERADOR DOS EUA".

## Mapa de recompensas (tempos do lint)
| ~s | Unidade | Recompensa |
|---|---|---|
| 0,0 | Um falido se declarou imperador dos EUA | surpresa |
| 2,4 | Quebrou tentando dominar o arroz | dado |
| 4,7 | Em 1859, escreveu ao jornal: sou o imperador | rehook, escalada |
| 7,1 | O jornal publicou de brincadeira / A cidade entrou no jogo | dado, virada |
| 10,0 | Vendia títulos imperiais aos turistas, com juros de sete por cento | dado, surpresa |
| 12,4 | Aboliu o Congresso / O Congresso nem ligou | escalada, piada |
| 14,4 | Em 1867, um guarda o prendeu por loucura | escalada |
| 16,8 | A cidade protestou e a polícia o soltou | virada |
| 19,1 | O imperador perdoou o guarda | piada, callback |
| 20,6 | Pediu uma ponte até Oakland / Não saiu do papel | escalada, dado |
| 23,2 | Morreu pobre, com uns cinco dólares no bolso | virada |
| 25,6 | Dez mil pessoas foram ver o corpo | surpresa |
| 27,6 | Em 1936, abriram a ponte que ele pediu | callback, revelação |
| 30,0 | CTA: "Você teria obedecido ao imperador?" | pergunta |

Lint (`--canal acontecidos --timeline`): R1, R2 (rehook em ~4,7 s), R3, R4, R5b, R6, R6b e R6b passam; R8 avisa 113 palavras (limite 112, 1 palavra acima, aceito); R7 avisa ~32 s pela estimativa do lint. Justificativa do aviso mantido: voz real a ~2,7 palavras/s (EP19: 109 palavras em 40,5 s), então a duração real prevista é ~40 s.

## Plano visual e as técnicas do `docs/CHECKLIST_VISUAL_RETENCAO.md`
| ~s | Tomada | Técnicas |
|---|---|---|
| 0–2,4 | Quadro 0: o imperador se coroa numa praça de 1859, jornaleiros correm; HUD no topo "ANO 1859" | HUD contínuo (1), número grande/faixa na palavra (9) |
| 2,4–4,7 | Sacos de arroz desabam sobre ele; carimbo "FALIDO" | piada visual (6) |
| 4,7–7,1 | Carta em tela cheia sendo escrita: "EU, JOSHUA NORTON… IMPERADOR"; whip pan casada pelo azul do uniforme | documento em tela cheia (7), whip pan casada (8) |
| 7,1–10 | Manchete "NOVO IMPERADOR" em tela cheia; a cidade aplaude; dragonas brilham na palavra "jogo" | manchete (7), brilho (4) |
| 10–12,4 | A nota do imperador em tela cheia ("US$ 0,50 a US$ 10"), o garçom a recebe | número grande (9), brilho (4) |
| 12,4–14,4 | **Plano de cima** do Capitólio: o decreto cai e o carimbo "ABOLIDO" aparece; lá dentro, o Congresso segue discutindo | aéreo (12), piada visual (6) |
| 14,4–16,8 | Policial prende o imperador; câmera de mão; cor cinza | virada de clima (11) |
| 16,8–19,1 | Multidão com cartazes na porta da delegacia; a cor volta ao dourado quando solta | cor guiada (2) |
| 19,1–20,6 | O "PERDÃO IMPERIAL" em tela cheia; a polícia bate continência | documento (7), callback (6) |
| 20,6–23,2 | **Mapa aéreo** da baía: o traço da ponte entre São Francisco e Oakland; carimbo "NÃO SAIU DO PAPEL" | aéreo (12) |
| 23,2–25,6 | Quarto pobre, moedas "US$ 5" em tela, tom sóbrio e dessaturado | número grande (9), cor guiada (2) |
| 25,6–27,6 | Fila na rua; contador "10.000" sobe | HUD/contador (1), número grande (9) |
| 27,6–30 | **Aérea** da Bay Bridge em 1936; o HUD de ano salta de 1880 para 1936 | aéreo (12), HUD (1), callback do "ANO 1859" |
| 30–34 | CTA por cima do imperador na ponte, em continência, rimando com o quadro 0 | final em laço (10) |

Não aplicada: contagem regressiva (3, não há perigo) e cena de analogia (5, não há explicação técnica). Camadas de texto: legenda + no máximo 1 destaque; o HUD do ano fica fixo no topo. Nada parado > 2 s; `pop_check` antes do render.

## Fatos e fontes (conferidos em 20/12/2026)
| Frase | Fato | Fonte |
|---|---|---|
| Falido | Declarou falência em agosto de 1856 | Wikipedia, "Emperor Norton" (lida via API, seções de vida, reinado, prisão e morte) |
| Arroz | Em dezembro de 1852 tentou monopolizar o mercado de arroz e falhou; a cadeia de perdas levou à falência | Wikipedia |
| Carta ao jornal, 1859 | Em 17/09/1859 entregou à redação do San Francisco Evening Bulletin a carta em que se declarava "Emperor of these United States" | Wikipedia |
| Publicou de brincadeira | O jornal imprimiu a carta "for humorous effect" | Wikipedia |
| A cidade entrou no jogo | Refeições, passagem de balsa e trem de graça, ajuda com o aluguel; a polícia passou a bater continência; os moradores "enjoyed his imperial presence" | Wikipedia |
| Vendia títulos aos turistas | Vendia "Imperial bonds" a turistas com juros fictícios de 7%; o scrip tinha notas de US$ 0,50, 5 e 10 e virou souvenir | Wikipedia; FoundSF https://www.foundsf.org/Emperor_Norton (lida, 20/12) |
| Aboliu o Congresso | Decreto de 12/10/1859 aboliu o Congresso dos EUA; as ordens foram ignoradas pelo Exército e pelo Congresso | Wikipedia |
| Prisão, 1867 | O guarda auxiliar ("special", pago pelos moradores) Armand Barbier o prendeu; as fontes variam entre "loucura" e "vadiagem e loucura"; houve revolta e editoriais | Wikipedia; Emperor Norton Trust https://emperornortontrust.org/blog/2019/7/12/chief-crowley-releases-a-sword |
| A polícia o soltou | O chefe Patrick Crowley o soltou (SF Museum: pediu desculpas); Norton concedeu "Perdão Imperial" a Barbier; a polícia passou a bater continência (a relação de causa é provável, não documentada) | Wikipedia; SF Museum https://sfmuseum.org/hist1/norton.html (resultado de busca); Emperor Norton Trust |
| Ponte até Oakland | Pediu em decretos uma ponte suspensa ou túnel entre Oakland e São Francisco; a Bay Bridge abriu em 1936 | Wikipedia |
| Morreu pobre | Morreu em 08/01/1880; achados ~US$ 5 ou 6 em trocados e um soberano de ouro | Wikipedia |
| Dez mil pessoas | O Chronicle estimou cerca de 10 mil pessoas vendo o corpo antes do enterro; Find a Grave fala em quase 30 mil (número disputado) | Wikipedia; Emperor Norton Trust https://emperornortontrust.org/blog/2023/5/22/emperor-norton-funeral-cortege-not-two-miles-long (busca) |

**Corrigido em relação a lendas comuns (ficam fora do texto):** o "cortejo de três quilômetros" é lenda (o jornal relatou três carruagens e uns 30 presentes no enterro); os cães Bummer e Lazarus não eram dele; "ninguém o levava a sério" é exagero, mas a prisão de 1867 foi real. A versão da ponte diz só que ele **pediu** uma ponte; não afirma que a Bay Bridge saiu por causa dele.

## Pendências antes da voz
- [x] Segunda fonte (20/12): carta de 1859, decreto, arroz e a proposta da ponte confirmados no FoundSF; prisão, soltura, perdão e continência no SF Museum e no Emperor Norton Trust (só os resumos da busca; textos completos não lidos). Os 10 mil são estimativa do Chronicle, disputada; a fala fica sem "cerca de" porque o lint está no limite; **se preferir, troco por "Uns dez mil"**.
- [ ] Decidir se "Dez mil pessoas foram ver o corpo" fica (é o pico emocional; se sair, repor 1 dado e rodar o lint).
- [ ] Conferir no alinhamento real que o rehook cai entre 4,5 e 9 s.
- [ ] Voz: 1 chamada Gemini gratuita, só depois do "pode seguir".
