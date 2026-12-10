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

(preenchido ao fim do render)

## 6. Pendências e limitações

- **"vivo" (5:09):** o ASR local ouviu "não teria saído" e não "vivo". Há energia depois de "saído", mas o teste foi inconclusivo. A legenda SRT segue o roteiro. Vale ouvir esse trecho antes de publicar.
- **O modelo de voz leu a instrução de estilo** no início do bloco 3 (~48 s). Cortei no silêncio antes de "Em 1983" (mesmo tipo de corte que o `narrar.py` faz), sem mexer em nenhuma palavra do texto.
- **Fatos disputados**, ditos como versão ou estimativa: a causa do fogo, a profundidade do buraco do Todd (o roteiro diz só "fundo") e a duração futura do fogo.
- **Distribuição visual:** gráficos ocupam 18% do tempo de tela, abaixo dos 25% de referência; o corte da mina (26%) faz parte desse papel.
- **Publicador:** `enfileirar.py` e `publicar.py` são só para Shorts (limite de 95 MB, título com #shorts). O longo precisa de upload manual ou de um perfil novo no publicador, que eu não criei.
- **Fotografias históricas:** não usei, por falta de direitos garantidos. Documentos, manchetes e mapas foram redesenhados no estilo do canal.
