---
name: cartoon-audio-short
description: Faz um curta vertical de desenho (personagens 2D "cabeça de feijão" num mundo 3D colorido com contorno de tinta). Oferece 10 ideias verificadas, escreve o roteiro em pt-BR, gera a narração com o Gemini TTS (mesma chave/cota das outras 3 fábricas) e entrega o MP4 com trilha e efeitos a 50 % do nível da voz. Use para qualquer pedido de curta de desenho, história animada ou "vídeo no estilo do soldado/da dança".
---

# Curta de desenho: ideia → roteiro → narração → MP4 (fábrica `desenho-curto`, canal Acontecidos Desconhecidos)

> **Regras comuns das 4 fábricas:** `docs/REGRAS_COMUNS.md`. Em caso de conflito com este guia, vale o arquivo comum. Variar o CTA entre vídeos seguidos: não repetir "Manda pro amigo que…" em dois vídeos seguidos.

Visual: personagens 2D desenhados em canvas (cartões com contorno ameixa) num mundo 3D de primitivas com texturas pintadas,
tinta preta nas bordas, profundidade de campo e câmeras deslizando. Saída 1080x1920, 30 fps, do tamanho exato da narração.
Música e efeitos sintetizados ficam a 50 % do nível da voz. Provado em **EP01 "A Cidade Que Não Conseguia Parar de Dançar"** (31 s, 11 tomadas; v3 de 40–60 s em produção).

## O que vem das outras 3 fábricas (não configure de novo)
| Item | Origem | Aqui |
|---|---|---|
| Narração Gemini TTS, 1 requisição por vídeo, cache por hash, teto diário, sem insistir após 429 | `fisica-sj/tools/tts_gemini.py` + `documentacao/COTA_GEMINI.md` | `tools/narrar.py` |
| Chave `GEMINI_API_KEY` | ambiente Default da nuvem (já existe) | nada a fazer |
| sherpa-onnx (Whisper/Kokoro) para conferir voz | `escolha-errada/tools/asr.py`, `setup.sh` | `tools/asr_palavras.py` (Parakeet v3, tempo por palavra, sem cota) |
| Sintetizador de instrumentos e efeitos | `fisica-sj/tools/synth.py` | `tools/synth.py` |
| QA (congelamento, preto, loudness, folha) | `fisica-sj/tools/qc.py`, `sobrevi-valdo/tools/qa_video.py` | `tools/finish.sh` |
| Publicador YouTube/Instagram (GitHub Actions) | `sobrevi-valdo/PUBLICADOR` | `PUBLICADOR/` (fila: `enfileirar.py projetos/<ep> metadados/<ep>_descricoes_plataformas.md --data AAAA-MM-DD`) |

**Cota Gemini (4 canais):** este canal usa o modelo `gemini-3.8-flash-tts`, que tem cota própria e não disputa com os
outros 3 (eles usam `gemini-2.5-flash-preview-tts`). Teto do canal: 1 voz/dia (`DESENHO_COTA_VOZ_DIA`). Sempre rode
`--simular` antes e só gere depois do roteiro aprovado. **Atenção:** o 3.8 às vezes LÊ a instrução de estilo em voz alta;
o `narrar.py` detecta com o ASR local e corta sozinho (aviso "o modelo leu X s de instrução").

## Regras
- Histórias, personagens e tomadas sempre originais. Nada de pessoas vivas reais nem mascotes/logos.
- **Legendas SEMPRE**, sincronizadas palavra por palavra com a narração (`tools/legendas.py`, queimadas pelo `finish.sh`):
  fonte Luckiest Guy (reaproveitada do `escolha-errada`, `kit/fonts/`), MAIÚSCULAS, branco com contorno preto grosso
  (como o traço dos personagens) e **amarelo com contorno preto nas palavras-chave**. Blocos de até 3 palavras/14 letras,
  cada palavra aparece quando é dita, com um "pop". Por episódio, `legendas.json`: `destaques` (1 por frase, no máximo),
  `trocas` (ex.: "mil quinhentos e dezoito" → "1518"), `juntar` (expressões que não podem ser partidas).
- **Assinatura do canal "Acontecidos Desconhecidos"** nos ~2 s finais, no alto (y≈330): ACONTECIDOS em branco,
  DESCONHECIDOS em amarelo, mesmo contorno das legendas (`assinatura` no legendas.json). Narração com `cauda` ≈1,2 s.
- Texto na cena só se ler certo (não espelhado).
- **Ninguém some nem surge no meio de uma tomada.** Quem atrapalha a lente em algum momento fica fora da tomada inteira
  (`HIDE` por tomada no story.js). Gente nova entra correndo de fora do quadro, sobe num pulo ou nasce de um efeito.
  Rode `node ../../kit/tools/pop_check.mjs` antes do render: lista todo cartão que aparece/desaparece dentro de uma tomada.
- A voz não é editada depois de gerada. A imagem é que se ajusta a ela: reações 0–3 quadros antes da palavra.
- Música a 50 % do RMS com porta da voz (−6 dB); efeitos ≤ 50 %, picos ≤ 0,7 × pico da voz. Sempre `tools/mix.py`.
  Nada de ducking/compressão; só um ganho linear + limitador na mix final (`finish.sh`).
- Lista de tarefas visível; mandar folha de quadros-chave antes do render longo.

## Padrão de produção (instruções do canal, valem para todo vídeo a partir do EP03)
- **Roteiro:** frases curtas de leitura oral rápida, sem preâmbulo histórico. Cada bloco de 3–5 s avança causa → consequência até uma virada clara.
- **Gancho (≈4 s):** conflito, ironia ou paradoxo explícito que entrega a premissa sem rodeio (o canal pode escolher o texto; respeite).
- **Narração:** ritmo firme e natural, sem pausas longas entre frases (estilo em `narracao.json`; `tempo` 1,1–1,15 se a voz sair lenta).
  Variação de tom só em tensão, ironia e revelação.
- **Animação:** movimento contínuo de personagens, objetos e expressões; nada parado por mais de 2 s; troca de expressão a cada fala
  (use `alive()` no story.js do EP03: respiração, peso, cabeça, piscadas). `pop_check.mjs` agora reprova cartão parado > 2 s.
- **Câmera e edição:** corte a cada ~2–4 s preso à mudança de ideia; aproximar para reação/detalhe; trocar de ângulo em fala nova.
  Proibido zoom lento contínuo sobre quadro parado para esticar duração; nada de plano de transição sem função.
- **Efeitos:** pontuais e discretos, só em ações e viradas (impacto, transição, reação). Mix: efeitos −9 dB, picos ≤ 0,5 × pico da voz.
- **Trilha:** instrumental leve e constante, sem paradas dramáticas, a **−12 dB** da voz (`tools/mix.py` já usa esses padrões).
- **Legendas:** 2 a 4 palavras por bloco (`max_palavras`), sem palavra solta quando couber, fora da área central de rostos/ação (altura ≈1500).
- **CTA:** colado ao fechamento, pergunta específica ligada ao dilema do vídeo.
- **CTA por palavra-chave (regra 4 do virality):** "Comenta GUERRA: fontes fixadas." Só vale se a palavra entregar algo real e já publicado (fontes no comentário fixado); nunca promessa de DM que não existe.
- **Encerramento:** cortar logo após a ideia/CTA (`cauda` ≈0,2 s); a assinatura entra por cima da pergunta, sem tela vazia no fim.

## Retenção (a partir do EP04 — o público saía nos 3 primeiros segundos)
Diagnóstico dos EP01–03: o quadro 0 era um personagem calmo em plano médio (sem conflito visível, ninguém entende sem som);
o gancho entregava o desfecho inteiro ("…e receber dois dólares", "…usando gatos") sem deixar pergunta aberta; e entre
3 e 6 s vinha uma linha de data/lugar sobre um plano aberto vazio (muralha, fachada) — o ponto exato de abandono.
O miolo era uma lista de fatos ("Detalhe: …") em vez de alguém tentando algo e falhando.
- **Quadro 0 = ação no meio do conflito** (já se mexendo, com o elemento absurdo na tela) + **manchete** no alto por ~2,5 s
  (`manchete` no legendas.json): o conflito legível sem som, 2–4 palavras.
- **Gancho = conflito + pergunta em aberto.** Diga o absurdo, esconda o COMO. Nunca abrir com "Imagine", "Diz a lenda que"
  ou data. Ideal ≤ 2,5 s, 1ª palavra já forte e visual.
- **Data e lugar não são falados no começo:** viram selo na tela ("AUSTRÁLIA, 1932") sobre uma tomada com ação.
- **Protagonista com objetivo + tentativas que escalam e falham** (regra de três: plano A, plano B, volta reforçada).
  Cada bloco termina numa virada; corte tudo que não empurra a história (curiosidade solta vai para a descrição).
- **Re-gancho na metade** (≈40–50 %): uma frase curta que reabre a pergunta ("Voltaram.", "Plano B:").
- **Placar visual** quando houver tentativas (carimbo "PLANO A ✗"), um elemento por vez.
- **Final em laço:** a última imagem rima com o quadro 0, para o replay parecer continuação.
- Planos abertos vazios só por ≤ 1 s e sempre com algo entrando em quadro.

## Humor e interação (a partir do EP04 — "não tem motivo pra comentar nem mandar pra ninguém")
Mesmo padrão do Sobrevi-Valdo (`VALDO_FACTORY/docs/DIRETRIZES_EDITORIAIS.md`):
- **Humor quinta série / duplo sentido leve** em todo vídeo: um trocadilho-âncora no GANCHO ("não deu conta de vinte mil
  'passarinhos'"), retomado 2–4 vezes ao longo da história ("bem na hora H", "com o rabo entre as pernas") e fechado no CTA.
- Na palavra da piada: personagem com **olhar malicioso** + zoom curto no rosto; na voz, tom maroto esticando a palavra
  (indicar no `estilo` do narracao.json quais palavras).
- **Limites:** nada de palavrão, nada sexual explícito, nenhuma piada com grupo de pessoas. A piada nunca troca o fato:
  o dado histórico continua dito com clareza (números disputados com "pelas contas de…").
- **CTA de compartilhamento com callback** da piada ("Manda pro amigo que também não dá conta de um passarinho"): é o
  motivo para enviar o vídeo. Substitui a pergunta quando a piada for forte; os dois juntos, nunca.
- Legenda: a palavra da piada em amarelo (`destaques`) e entre aspas quando o duplo sentido depender disso.

## Etapa 1 — Entrada
Pergunte (AskUserQuestion): "Por onde começamos?" → 10 ideias + roteiro (padrão) · já tenho roteiro · já tenho narração.
Idioma padrão pt-BR (~2,9 palavras/s com a voz Orus: 40 s ≈ 115, 50 s ≈ 145 palavras). **Duração padrão 40–50 s (teto 50 s)**,
padrão comum das 4 fábricas (`docs/REGRAS_COMUNS.md`). O tempo extra só entra se trouxer informação nova (o porquê, o desfecho), nunca para esticar.

## Etapa 2 — 10 ideias (numeradas, uma resposta)
Título (5–8 palavras) · gancho (paradoxo dito como fato) · reviravolta (1 linha) · por que anima bem (2–3 momentos) ·
verdade ou lenda. Verifique tudo que for "verdade" com WebSearch; lenda é narrada como "diz a lenda". Misture épocas e temas.

## Etapa 3 — Roteiro
1. **Gancho (0–2 s):** o fato absurdo dito como fato, SEM data ou nome na primeira frase (data falada custa ~1,5 s).
   Nada de "Imagine…" ou "Isso parece inventado, mas…": é enrolação antes do fato.
2. **Contexto mínimo:** onde e quando, numa frase.
3. **Escalada:** 2–4 batidas, cada uma maior, com 1 exagero visual (piada nos objetos).
4. **Por quê:** a explicação real; se for disputada, "uma das hipóteses é…", "relatos da época falam em…".
5. **Reviravolta:** curta e irônica; depois dela só cabe um desfecho de 1–2 frases (de preferência com uma 2ª ironia).
6. **CTA:** UMA pergunta ligada à história OU uma palavra-chave de comentário que entrega algo já publicado, ≤ 2 s, depois da reviravolta, por cima da imagem final (sem tela final, sem
   "curte e segue"). Ex.: "E você: entrava na dança ou fugia da praça?"
Precisão: números e mortes disputados nunca viram fato; exagero cômico só quando for obviamente piada.
Narração de quem conta um caso, não de enciclopédia: frases curtas, pausa ("…") antes das revelações.
Números por extenso. Entregue em bloco copiável + plano visual + pedido de aprovação.
Grave em `projetos/<slug>/script.txt`.

## Etapa 4 — Produção (sem parar depois do "aprovado")
```bash
bash kit/tools/setup.sh projetos/<slug>                         # copia motor, three r160, toon.js
python3 tools/narrar.py projetos/<slug> --simular               # sem cota
python3 tools/narrar.py projetos/<slug>                         # 1 requisição → voice/voice.wav (+ corte automático)
cd projetos/<slug>
python3 ../../tools/timing.py voice/voice.wav script.txt --out work   # tempo por palavra (ASR local)
# escreva web/world.js e web/story.js (copie de projetos/ep01-praga-danca)
node ../../kit/tools/render.mjs stills/a "5,40,..." --scale 0.5 && python3 ../../kit/tools/sheet.py stills/a out/folha_quadros.jpg 7
node ../../kit/tools/render.mjs frames "0-<N-1>" --workers 3     # ~3,6 s/quadro com 3 processos; RESUME=1 retoma
python3 audio.py && python3 ../../tools/mix.py voice/voice.wav work/music.wav work/sfx.wav
node ../../kit/tools/pop_check.mjs                               # ninguém pode sumir/surgir dentro de uma tomada
bash ../../tools/finish.sh "Título"                               # legendas + −14 LUFS, H.264 CRF 17, QA + out/qa_sheet.jpg
```
- Plano de tomadas: 1 tomada por frase, mudança de estímulo a cada 2–3 s; closes de reação (susto, cansaço) entre os planos abertos; variar tamanhos (MCU gancho → aberto → plano médio → inserto → reação → movimento final).
  Flash branco de 6 quadros em salto de tempo. Reviravolta: música para, golpe grave, avanço com rotação.
- Mundo (`world.js`): primitivas + `paint.js` (enxaimel, telhas, paralelepípedos, arenito, tábuas, listras), `tbox` com
  densidade constante, névoa = cor do horizonte, partes montáveis com mola (`worldAt`).
- Elenco (`kit/web/cast.js` sobre o `toon.ts` do mromidev, MIT): `person(p, figurino, {arms, legs, expr, prop, instr})`,
  `dancePose(t, seed, k)`, figurinos de época (camponês, mulher, padeiro, médico, músico, carpinteiro), objetos
  (vassoura, lupa, frasco, martelo, tocha) e instrumentos (alaúde, tambor, charamela). Recompile: `cat toonbase.js cast.js > toon.js`.
- Movimento (`motion.js`): `camFromKeys` com smootherstep, chutes de 7 quadros, `blinkAt`, `idle`, `spring`, `backOut`.
  Figurante entre a lente e o assunto some sozinho (`blocks()` no story.js).
- Armadilhas: quadro vertical estreito (largura ≈ 0,56 × altura) — enquadre grupos apertados; personagem dentro da caixa
  da casa some; fumaça/explosão: comece `fxBurst` em t≥0,5 (senão vira "ovo branco").

## Kit
`kit/web`: engine.js (toon, tinta, DOF 48 amostras, cartões com cache de textura), motion.js, paint.js, cast.js,
toonbase.js (toon.ts sem tipos), main.js, index.html · `kit/vendor`: three.js r160 (MIT) + toon.ts original (MIT) ·
`kit/tools`: render.mjs (Playwright + SwiftShader), sheet.py, setup.sh, pop_check.mjs · `kit/fonts`: Luckiest Guy, Lilita One (OFL) ·
`tools/`: narrar.py, asr_palavras.py, timing.py, legendas.py, synth.py, mix.py, finish.sh, instalar.sh.
