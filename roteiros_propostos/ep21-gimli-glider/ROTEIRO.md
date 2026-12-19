# EP21 (proposto): o planador de Gimli

**Status:** RASCUNHO, AGUARDANDO APROVAÇÃO. Texto em `script.txt` (com tags) e `script_voz.txt` (para a voz). Sem voz, sem render, fora da fila do publicador.
**Duração alvo:** 40–50 s (≈ 110 palavras; o lint estima ~32 s a 3,4 palavras/s, mas a voz real do canal sai a ~2,7 palavras/s, como no EP19: 109 palavras = 40,5 s).
**Formato:** erro absurdo, escalada e pouso improvável. Humor: a piada fecha na última palavra ("sem motor"); nenhuma piada com pessoas.
**Técnicas do `docs/CHECKLIST_VISUAL_RETENCAO.md`:** as 12 estão aplicadas (tabela abaixo).

## Gancho (0–3 s) pelo checklist `virality`
| # | Ponto | Resultado |
|---|---|---|
| 1 | Quadro 0 em movimento | Sim: o 767 já voando, motor engasgando, barra de combustível caindo |
| 2 | Reconhecível na hora | Sim: avião de passageiros e medidor de combustível |
| 3 | Elemento principal ≥ 40% e em movimento | Sim: avião em plano médio ocupando ~50% do quadro |
| 4 | Algo extraordinário antes de 3 s | Sim: o motor apaga e o altímetro marca 12.500 m |
| 5 | Frase-chave entre 1,2 e 1,6 s, palavra por palavra | A conferir no render: "SEM COMBUSTÍVEL" entra palavra por palavra |
| 6 | 1ª palavra falada em ≤ 0,5 s e é o assunto | **Parcial:** abre com "Um erro de conta"; o assunto (avião) vem na 5ª palavra. Aceitável por não ser bloqueio, mas dá para testar "Um avião ficou sem combustível por um erro de conta" |
| 7 | Funciona no mudo | Sim: medidor, altímetro e manchete contam o gancho |
| 8 | Fala da vida do espectador | Não (não bloqueia roteiro de história); a CTA traz o espectador |

## Mapa de recompensas (tempos do lint)
| ~s | Unidade | Recompensa |
|---|---|---|
| 0,0 | Erro de conta deixa avião sem combustível a 12.000 m | surpresa |
| 3,8 | 61 pessoas a bordo | dado |
| 5,6 | O erro: quilo por libra | rehook, dado |
| 7,4 | Menos da metade do tanque, e o medidor quebrado | escalada |
| 11,5 | Dois motores param; o manual não previa | escalada |
| 15,0 | O piloto também voava planador | virada |
| 17,1 | A pista virou circuito de corrida, com garotos de bicicleta | virada |
| 21,2 | O trem de pouso da frente não travou e ajudou a frear | revelação |
| 25,0 | 17 minutos depois, ninguém morreu; entrou na corrida sem motor | piada |
| 29,1 | CTA: "Qual foi o seu pior erro de conta?" | pergunta |

Lint (`--canal acontecidos --timeline`): R1, R2 (rehook em ~5,6 s), R3, R4, R5b, R6, R6b e R8 passam; R7 avisa duração de ~32 s pela estimativa do lint (ver nota de duração acima).

## Plano visual e as 12 técnicas
| ~s | Tomada | Técnicas |
|---|---|---|
| 0–3,8 | Quadro 0: 767 voando, motor engasga; barra de combustível no topo cai a zero; altímetro 12.500 m; manchete "SEM COMBUSTÍVEL" | HUD contínuo (1), número grande "12.500 m" na palavra (9), plano aéreo externo (12) |
| 3,8–5,6 | Cabine de passageiros; contador "61" pop | número grande (9) |
| 5,6–7,4 | **Padaria:** balança com "1 kg" e "2,2 lb"; o atendente pesa o pão na unidade errada; a balança brilha na palavra "libra" | cena de analogia (5), brilho na palavra (4); whip pan casada amarelo da balança → amarelo do painel (8) |
| 7,4–11,5 | Caminhão-tanque, medidor rachado com ponteiro tremendo; barra "45%" enche até menos da metade | HUD (1), número grande (9), cor passa de azul-dia para âmbar (2) |
| 11,5–15,0 | Cabine: luzes vermelhas, silêncio; manual de emergência com páginas em branco | virada de clima: vermelho de emergência (11) |
| 15,0–17,1 | Close no piloto, sorriso discreto; manche brilha na palavra "planador" | brilho no objeto (4), callback de expressão (6) |
| 17,1–21,2 | Aérea mergulhando sobre a pista: carros de corrida, motorhomes, dois garotos de bicicleta; altímetro cai 3.000→0 m | plano aéreo (12), contagem regressiva casada com a descida (3) |
| 21,2–25,0 | Toque: a roda da frente dobra, nariz raspa, faíscas e estrela no contato; altímetro zerado | brilho (4), whip pan casada por faísca → flash (8) |
| 25,0–29,1 | Manchete em tela cheia "O PLANADOR DE GIMLI" (apelido real; jornal é prop ilustrativo); gag: fiscal acena a bandeira quadriculada para o avião parado | manchete em tela cheia (7), piada visual (6) |
| 29,1–34 | CTA por cima da imagem final; mecânico com prancheta e etiqueta "1 kg = 2,2 lb" colada no tanque, rimando com a prancheta do quadro 0 | final em laço (10), callback (6) |

Camadas de texto: legenda + no máximo 1 destaque por vez (HUD fica fixo no topo). Nada parado > 2 s; ninguém surge ou some no meio de uma tomada (`pop_check`).

## Fatos e fontes (conferidos em 19/12/2026)
| Frase | Fato | Fonte |
|---|---|---|
| Erro de conta, sem combustível a doze mil metros | Voo Air Canada 143, 23/07/1983, Boeing 767; ficou sem combustível a 41.000 pés (~12.500 m) | https://en.wikipedia.org/wiki/Gimli_Glider (lida na íntegra); https://www.cbc.ca/archives/when-a-metric-mix-up-led-to-the-gimli-glider-emergency-1.4754039 (aparece na busca, não lida) |
| 61 pessoas a bordo | 61 passageiros e 8 tripulantes | Wikipedia (infobox) |
| Trocaram quilo por libra | A densidade do combustível foi usada em lb/L sem conversão para kg/L; carga de 22.300 lb em vez dos 49.170 lb necessários | Wikipedia, seção do acidente |
| Menos da metade do necessário | 22.300 lb ≈ 45% de 49.170 lb ("menos da metade") | Wikipedia |
| Medidor quebrado | Falha no sensor de quantidade de combustível (FQIS) | Wikipedia |
| Manual não previa dois motores parados | A lista de emergência não tinha seção para voar sem os dois motores | Wikipedia |
| Piloto também voava planador | O comandante Pearson era piloto experiente de planador | Wikipedia |
| Pista virou circuito, corrida e garotos de bicicleta | Antiga base da RCAF em Gimli, parte convertida em autódromo; corrida de carros em andamento; dois garotos de bicicleta perto do ponto de impacto | Wikipedia |
| Trem de pouso da frente não travou e ajudou a frear | A roda dianteira não travou, colapsou, o nariz raspou e aumentou o atrito | Wikipedia |
| Dezessete minutos, ninguém morreu | Parou 17 min após o fim do combustível; sem mortes e sem feridos graves | Wikipedia |
| Apelido "Gimli Glider" | Apelido real da aeronave | Wikipedia |

Fora do texto por não estar confirmado: horário do dia do pouso, diálogos exatos da cabine e número de feridos leves.

## Pendências antes da voz
- [ ] Decidir a ordem da abertura (ponto 6 do virality: avião na 1ª palavra) e rodar o lint de novo se mudar.
- [ ] Ler a página da CBC e a da FAA (só apareceram na busca) para uma 2ª fonte dos números de combustível.
- [ ] Conferir no alinhamento real que o rehook cai entre 4,5 e 9 s.
- [ ] Voz: 1 chamada Gemini gratuita, só depois do "pode seguir".
