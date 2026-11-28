#!/usr/bin/env bash
# Restaura a fábrica num contêiner novo (Node 22.6+, Python 3, ffmpeg, Playwright/Chromium já presentes na nuvem).
set -euo pipefail
cd "$(dirname "$0")/.."
pip install -q numpy scipy pillow soundfile "sherpa-onnx==1.12.40"
mkdir -p tools/models && cd tools/models
M=sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8
[ -d "$M" ] || { curl -sL -o m.tar.bz2 "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$M.tar.bz2" && tar xjf m.tar.bz2 && rm m.tar.bz2; }
cd ../.. && node -e "require('playwright')" 2>/dev/null || npm i -g playwright
echo "pronto. Chave do Gemini: variável GEMINI_API_KEY (já existe no ambiente Default da nuvem)."
