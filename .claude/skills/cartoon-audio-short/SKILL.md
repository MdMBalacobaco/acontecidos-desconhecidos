---
name: cartoon-audio-short
description: Faz um curta vertical de desenho (personagens 2D "cabeça de feijão" num mundo 3D colorido com contorno de tinta). Oferece 10 ideias verificadas, escreve o roteiro em pt-BR, gera a narração com o Gemini TTS (mesma chave/cota das outras 3 fábricas) e entrega o MP4 com trilha e efeitos a 50 % do nível da voz. Use para qualquer pedido de curta de desenho, história animada ou "vídeo no estilo do soldado/da dança".
---

# Curta de desenho: ideia → roteiro → narração → MP4 (fábrica `desenho-curto`)

Visual: personagens 2D desenhados em canvas (cartões com contorno ameixa) num mundo 3D de primitivas com texturas pintadas,
tinta preta nas bordas, profundidade de campo e câmeras deslizando. Saída 1080x1920, 30 fps, do tamanho exato da narração.
Música e efeitos sintetizados ficam a 50 % do nível da voz. Provado em **EP01 "A Cidade Que Não Conseguia Parar de Dançar"** (31 s, 11 tomadas).

## O que vem das outras 3 fábricas (não configure de novo)
| Item | Origem | Aqui |
|---|---|---|
| Narração Gemini TTS, 1 requisição por vídeo, cache por hash, teto diário, sem insistir após 429 | `fisica-sj/tools/tts_gemini.py` + `documentacao/COTA_GEMINI.md` | `tools/narrar.py` |
| Chave `GEMINI_API_KEY` | ambiente Default da nuvem (já existe) | nada a fazer |
| sherpa-onnx (Whisper/Kokoro) para conferir voz | `escolha-errada/tools/asr.py`, `setup.sh` | `tools/asr_palavras.py` (Parakeet v3, tempo por palavra, sem cota) |
| Sintetizador de instrumentos e efeitos | `fisica-sj/tools/synth.py` | `tools/synth.py` |
| QA (congelamento, preto, loudness, folha) | `fisica-sj/tools/qc.py`, `sobrevi-valdo/tools/qa_video.py` | `tools/finish.sh` |
| Publicador YouTube/Instagram | `fisica-sj/tools/publicar.py`, `sobrevi-valdo/PUBLICADOR` | reaproveitar quando o canal for criado |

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
- Texto na cena só se ler certo (não espelhado).
- **Ninguém some nem surge no meio de uma tomada.** Quem atrapalha a lente em algum momento fica fora da tomada inteira
  (`HIDE` por tomada no story.js). Gente nova entra correndo de fora do quadro, sobe num pulo ou nasce de um efeito.
  Rode `node ../../kit/tools/pop_check.mjs` antes do render: lista todo cartão que aparece/desaparece dentro de uma tomada.
- A voz não é editada depois de gerada. A imagem é que se ajusta a ela: reações 0–3 quadros antes da palavra.
- Música a 50 % do RMS com porta da voz (−6 dB); efeitos ≤ 50 %, picos ≤ 0,7 × pico da voz. Sempre `tools/mix.py`.
  Nada de ducking/compressão; só um ganho linear + limitador na mix final (`finish.sh`).
- Lista de tarefas visível; mandar folha de quadros-chave antes do render longo.

## Etapa 1 — Entrada
Pergunte (AskUserQuestion): "Por onde começamos?" → 10 ideias + roteiro (padrão) · já tenho roteiro · já tenho narração.
Idioma padrão pt-BR (~3 palavras/s faladas: 20 s ≈ 60, 30 s ≈ 90, 60 s ≈ 180 palavras). Duração padrão 25–35 s.

## Etapa 2 — 10 ideias (numeradas, uma resposta)
Título (5–8 palavras) · gancho (paradoxo dito como fato) · reviravolta (1 linha) · por que anima bem (2–3 momentos) ·
verdade ou lenda. Verifique tudo que for "verdade" com WebSearch; lenda é narrada como "diz a lenda". Misture épocas e temas.

## Etapa 3 — Roteiro
Gancho → cenário (quando, onde, detalhe concreto) → escalada em 2–4 batidas com 1 exagero → virada ("E o tratamento?") →
reviravolta seca nas últimas palavras. Números por extenso. Entregue em bloco copiável + plano visual + pedido de aprovação.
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
- Plano de tomadas: 1 tomada por frase; variar tamanhos (MCU gancho → aberto → plano médio → inserto → reação → movimento final).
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
