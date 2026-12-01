# DESENHO CURTO — 4ª fábrica de Shorts (desenho 2D em mundo 3D)

Canal: **Acontecidos Desconhecidos** (histórias reais e lendas pouco conhecidas).

Curtas verticais (1080×1920, 30 fps, H.264 + AAC, −14 LUFS) com personagens "cabeça de feijão" desenhados em canvas,
num mundo 3D colorido com contorno de tinta, profundidade de campo e câmeras deslizando. Narração Gemini TTS, trilha e
efeitos originais sintetizados a 50 % do nível da voz e legendas sincronizadas palavra por palavra
(branco com contorno preto; palavras-chave em amarelo). Tudo renderizado por código (three.js r160 + Chromium headless).

O passo a passo completo está na skill: [`.claude/skills/cartoon-audio-short/SKILL.md`](.claude/skills/cartoon-audio-short/SKILL.md).

## Reaproveitado das outras fábricas
- **Narração:** `tools/narrar.py` = `fisica-sj/tools/tts_gemini.py` enxuto (1 requisição por vídeo, cache, teto diário,
  sem insistir após 429). Mesma chave `GEMINI_API_KEY` do ambiente. Modelo próprio (`gemini-3.8-flash-tts`, voz Orus)
  para não consumir a cota dos outros 3 canais.
- **Conferência e tempos por palavra:** sherpa-onnx (o mesmo do `escolha-errada`) com o modelo Parakeet v3 — sem cota.
- **Sintetizador:** `tools/synth.py` copiado do `fisica-sj`.
- **QA:** congelamento, quadros pretos, loudness e folha de contato (`tools/finish.sh`), como no `fisica-sj/qc.py`.

## Estrutura
```
kit/web/        motor (engine.js, motion.js, paint.js, cast.js, toonbase.js, main.js, index.html)
kit/vendor/     three.js r160 (MIT) + toon.ts de mromidev/claude-animated-shorts (MIT)
kit/tools/      render.mjs, sheet.py, setup.sh, pop_check.mjs
kit/fonts/      Luckiest Guy, Lilita One (OFL, do escolha-errada)
tools/          narrar.py, asr_palavras.py, timing.py, legendas.py, synth.py, mix.py, finish.sh, instalar.sh
projetos/<ep>/  script.txt · narracao.json · legendas.json · voice/ · work/ (tempos, cues) · web/ (world.js, story.js) · audio.py · out/
```

## Restaurar num contêiner novo
```bash
bash tools/instalar.sh     # pacotes Python + modelo Parakeet (GitHub) ; Playwright/Chromium já vêm na nuvem
```

## Marca (projetos/_marca)
- **Foto de perfil:** `out/perfil_acontecidos_desconhecidos_1080.png` (e `_800`) — mascote explorador com lupa, "?" amarelo, fundo índigo; desenhado em `web/perfil.html` com o mesmo `person()` dos vídeos.
- **Banner YouTube 2560×1440:** `out/banner_acontecidos_desconhecidos.png/.jpg` — fundo 3D (`node ../../kit/tools/still.mjs out/banner_fundo.png 2560 1440`) + texto (`python3 marca.py`), tudo na faixa segura 1546×423.

## Episódios
| # | Título | Duração | Status |
|---|---|---|---|
| 01 | A Cidade Que Não Conseguia Parar de Dançar (Estrasburgo, 1518) — v2 | 31 s | entregue |
| 01 v3 | A mesma história com o porquê, o desfecho e a pergunta final (`projetos/ep01v3-praga-danca`) | 53 s | entregue |
| 02 | O Exército Que Venceu Com Gatos (Pelúsio, 525 a.C. — lenda) | 46 s | entregue |
| 03 | O micro-ondas e os dois dólares (Percy Spencer, 1945) | 39 s | entregue |
| 04 | A Guerra dos Emus (Austrália, 1932) — retenção + humor quinta série | 48 s | entregue |

## Publicação automática
GitHub Actions publica no YouTube todo dia às 17:07 (Brasília), um episódio por dia, a partir da fila `PUBLICADOR/fila/`
(EP01 v3 → EP02 → EP03). Passo a passo e modos em [`PUBLICADOR/LEIA-ME.md`](PUBLICADOR/LEIA-ME.md).

## Licenças
three.js (MIT) · toon.ts / técnica de mromidev/claude-animated-shorts (MIT, `kit/LICENSE_mromidev.txt`) ·
fontes Luckiest Guy e Lilita One (SIL OFL) ·
Parakeet TDT 0.6b v3 (CC-BY-4.0, NVIDIA) via sherpa-onnx (Apache-2.0) · voz Google Gemini TTS (termos da conta) ·
música e efeitos originais gerados por código.
