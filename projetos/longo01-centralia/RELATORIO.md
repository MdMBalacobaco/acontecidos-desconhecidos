# Longo 01, Centrália: relatório do piloto horizontal

Vídeo de 8:10 (489,9 s), 16:9, 1920×1080, 30 fps. **Não publicado e fora da fila do publicador.**

## 1. Arquivos (os 12 entregáveis)

| # | Entregável | Onde |
|---|---|---|
| 1 | Roteiro final (1.400 palavras, por capítulos e com duração) | `ROTEIRO.md` e `script.txt` |
| 2 | Fontes e referências (F1–F9, tabela de fatos com confiança e status, mitos) | `pesquisa/DOSSIE.md` |
| 3 | Relatório das skills | seção 3 abaixo |
| 4 | Mapa de retenção e justificativa do gancho | `ROTEIRO.md` (seções 1 e 2) |
| 5 | Storyboard (106 tomadas) e folhas de quadros | `STORYBOARD.md`, `stills/folha_1..3.jpg` |
| 6 | Títulos e conceitos de miniatura (3), descrição, capítulos, tags | `../../metadados/longo01_centralia_pacote.md`, `out/miniatura.jpg` |
| 7 | Vídeo final | `out/centralia-a-cidade-que-pega-fogo-ha-60-anos.mp4` |
| 8 | Legenda completa para o YouTube | `out/centralia-a-cidade-que-pega-fogo-ha-60-anos.srt` |
| 9 | QA e folha 16:9 | seção 5 abaixo, `out/qa_sheet.jpg` |

## 2. O que foi reaproveitado e o que é novo

**Reaproveitado sem mudança:** motor (`kit/web/engine.js`, `motion.js`, `paint.js`, `cast.js`, `toonbase.js`, `main.js`), elenco e rigs, `tools/narrar.py` (Gemini, voz Orus), `tools/timing.py` (alinhamento local), `tools/synth.py`, `tools/mix.py` (níveis travados: trilha −12 dB, efeitos ≤ −9 dB), fontes do canal, o mundo e o elenco do EP15 como ponto de partida.

**Novo, só para o perfil horizontal (os Shorts não usam nenhum destes arquivos):**
- `kit/web/tomadas.js`: camada declarativa de tomadas. Cada tomada é uma linha de dados (frase de início, cenário, câmera em órbita, profundidade de campo, elenco), e o corte cai 3 quadros antes da frase. O motor continua o mesmo.
- `kit/tools/render_h.mjs` e `render_h_multi.sh`: render 1920×1080 em blocos contíguos com aquecimento, gravação atômica, retomada que confere a integridade do JPEG e vários navegadores em paralelo.
- `tools/finish_h.py`: SRT completo, textos pontuais (manchete do gancho, capítulos, créditos de fonte, pergunta, assinatura), master com conferência de true peak, QA e folha 16:9.

## 3. Skills: o que foi usado e onde influiu

| Skill | Situação | Etapa | O que decidiu neste vídeo | Sobreposição com o que já existia |
|---|---|---|---|---|
| `virality` | instalada | gancho | Checklist de 8 pontos: quadro 0 já em movimento (morador pulando, coluna de fumaça antes de 1 s), primeira palavra "Essa" em 0,16 s, manchete palavra por palavra entre 0,1 e 2,6 s | regra do CLAUDE.md, igual |
| `storytelling-hooks` | instalada | gancho, roteiro | 3 ganchos comparados (G1 escolhido); final em laço ("uma coisa que você joga fora toda semana" abre em 0:29 e fecha em 8:00); 1 CTA ligado ao dilema | complementa a `virality` |
| `channel-formula` | instalada | premissa, título | Padrão de título dos vencedores (assunto concreto + consequência); regra "nunca" (pergunta genérica sem sujeito) evitada | usa o perfil provisório do canal |
| `retention-audit` | instalada | planejamento | Conclusão das curvas dos Shorts: a queda vem logo depois que o gancho se resolve. Aqui, nenhuma das 3 perguntas do gancho se fecha antes de 1:34, e o re-gancho fica em 4:25 (54%) | diagnóstico anterior reaplicado |
| `cartoon-audio-short` | instalada (do projeto) | produção | Mundo, elenco, regras de "ninguém surge no meio da tomada" e "nada parado > 2 s" (checadas com `pop_check`), mix | é a própria fábrica |
| `long-form-youtube` e `titles-and-thumbnails` (storytelling-skills) | **não instaladas**, lidas como referência | estrutura, pacote | Mudança de estímulo a cada 20–40 s, primeiros 30 s sem contexto histórico, miniatura que não repete o título | conflito com o "corte a cada 2–4 s" dos Shorts: venceu a regra do longo (tomada média de 4,6 s) |
| `research` (story-skills) | **não instalada**, referência | pesquisa | Tabela de fatos com fonte, nível de confiança (A/M/B) e status (verificado, disputado, estimativa) | nova capacidade |
| `motion-broll` (motion-graphics) | **não instalada**, referência | direção visual | Cada número dito aparece num papel do quadro de cortiça no mesmo segundo | adaptado ao motor atual, sem outro renderizador |
| `yt-chapters` e `yt-package` (youtube-agent-skill) | **não instaladas**, referência | pacote | Capítulos com 0:00 e mais de 10 s cada; título, miniatura e quadro 0 coerentes | metadados já existiam para Shorts |

Nenhuma skill foi instalada. As marcadas como referência foram só lidas, nos clones da auditoria anterior.

## 4. Custos e consumo

- **Dinheiro: US$ 0,00.** Faturamento não foi ativado; nenhuma API paga foi usada.
- **Gemini (faixa gratuita, conferida antes):** 3 chamadas de TTS (`gemini-3.8-flash-tts`, uma por bloco de ~3 min) e 1 chamada de conferência (`gemini-3.5-transcribe`), em 10/12 (dia do Pacífico). Nenhum erro 429.
- **Alinhamento e conferência do texto:** ASR local (sem cota).
- **Kokoro:** não usado.
- Render, trilha, efeitos e mix: tudo local.

## 5. Medições do render e QA

Tudo abaixo foi medido nesta produção (máquina de 4 CPUs, 15,7 GB, render por software SwiftShader).

**Render (14.698 quadros, 1920×1080)**

| Etapa | Configuração | Quadros | Tempo |
|---|---|---|---|
| Render completo, 1ª passada | 3 navegadores × 2 páginas | 11.840 | ~2 h 00 (~99 quadros/min); parou no limite de 2 h de tarefa em segundo plano |
| Retomada (`RESUME=1`, só os blocos que faltavam) | 3 × 2 | 2.858 | ~33 min |
| **Total do render completo** | | **14.698** | **~2 h 33 min** |
| Correção do valor US$ 3,3 mi (3 trechos) | 3 × 2 | 696 | 8 min 56 s |
| Correção das câmeras E02, G06 e G09 | 1 navegador × 3 páginas | 798 | 24 min 38 s (1,85 s/quadro) |
| Finalização (`finish_h.py`: SRT, textos, master, H.264, QA) | | | 8 min 20 s |

- **Memória:** pico de 9,6 GB usados de 15,7 GB; mínimo de 6,4 GB livres. Nenhuma falha de memória no render (o teste de colisão de câmera, que não faz parte do render, estourou e foi refeito em blocos com recarga de página).
- **Disco:** 2,44 GB de quadros JPEG. O MP4 tem 104,4 MB.
- **Retomada e emendas:** todos os 14.698 JPEG íntegros (FFD8/FFD9). Nos trechos re-renderizados, os quadros das pontas saíram idênticos aos originais e a diferença nas emendas ficou na faixa do movimento normal.

**QA final do MP4**
- H.264 1920×1080, 30 fps, 489,93 s (8:10); AAC.
- Loudness −14,1 LUFS; true peak −1,7 dBTP (limite −0,9); sem clipping.
- Congelamento > 2 s: 0. Trechos pretos: 0. Quadros pretos: 0. Silêncio > 1 s: nenhum.
- Teste de colisão de câmera nas 106 tomadas: a câmera atravessava a placa CENTRALIA no início do E02 e uma árvore no G06. As duas foram corrigidas e o teste refeito sem colisões. No E02, o rótulo "sem cor, sem cheiro" ficava fora do quadro e passou a aparecer.
- Folha 16:9 com 1 quadro a cada 10 s: `out/qa_sheet.jpg`.

**Comparação com os Shorts (perfil vertical)**
- Nenhum arquivo vertical foi alterado: `git diff` entre o commit anterior ao longo e o atual está vazio para motor, render vertical, `finish.sh`, `mix.py`, legendas, narração, EP15 e publicador. O longo só acrescentou arquivos.
- Regressão: os quadros 0–89 do EP15, renderizados de novo com o `render.mjs` vertical original, saíram idênticos byte a byte aos quadros de produção (90/90).
- Custo relativo: um Short de ~43 s tem ~1.290 quadros; o longo tem 11,4 vezes mais. Com 3 navegadores × 2 páginas, o render do longo levou ~2 h 33 min.

**Tempo total de produção:** de 11:25 a ~16:10 UTC de 10/12, ~4 h 45 min de relógio, incluindo pesquisa, roteiro, narração, mundo, 106 tomadas, render e duas rodadas de correção. Não está medido quanto disso foi trabalho de Claude e quanto foi espera de render.

**Não medido:** tokens de Claude por etapa (a sessão não expõe esse contador).

## 6. Pendências e limitações

- **"vivo" (5:09):** o ASR local ouviu "não teria saído" e não "vivo". Há energia depois de "saído", mas o teste foi inconclusivo. A legenda SRT segue o roteiro. Vale ouvir esse trecho antes de publicar.
- **O modelo de voz leu a instrução de estilo** no início do bloco 3 (~48 s). Cortei no silêncio antes de "Em 1983" (mesmo tipo de corte que o `narrar.py` faz), sem mexer em nenhuma palavra do texto.
- **Fatos disputados**, ditos como versão ou estimativa: a causa do fogo, a profundidade do buraco do Todd (o roteiro diz só "fundo") e a duração futura do fogo.
- **Render maior que 2 h:** tarefas em segundo plano param em 2 h; o render precisou de uma retomada. Para o próximo longo, dividir o render em duas tarefas desde o início.
- **Distribuição visual:** gráficos ocupam 18% do tempo de tela, abaixo dos 25% de referência; o corte da mina (26%) faz parte desse papel.
- **Publicador:** `enfileirar.py` e `publicar.py` são só para Shorts (limite de 95 MB, título com #shorts). O longo precisa de upload manual ou de um perfil novo no publicador, que eu não criei.
- **Fotografias históricas:** não usei, por falta de direitos garantidos. Documentos, manchetes e mapas foram redesenhados no estilo do canal.
