#!/bin/bash
# conferência rápida: bash web_stills.sh nome "quadros" [escala] [colunas]
rm -rf stills/$1; node ../../kit/tools/render.mjs stills/$1 "$2" --scale ${3:-0.3} --workers 3 2>&1 | grep -iv "^quadro" | tail -6; python3 ../../kit/tools/sheet.py stills/$1 stills/$1.jpg ${4:-8}
