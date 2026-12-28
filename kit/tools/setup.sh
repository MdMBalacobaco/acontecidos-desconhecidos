#!/usr/bin/env bash
# Cria um projeto novo a partir do kit:  bash kit/tools/setup.sh projetos/<slug>
# Copia motor (web/), three.js r160 (vendor/) e ferramentas; regenera web/toon.js. Sem rede.
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"; P="$1"; mkdir -p "$P/web" "$P/vendor" "$P/work" "$P/out"
for f in engine.js luz.js atuacao.js motion.js paint.js toonbase.js cast.js main.js index.html acabamento.js paisagem.js aderecos.js tomadas.js direcao.js noite.js roca.js lendas.js medieval.js sertao.js belem.js recife.js matinta.js casarao.js pisadeira.js; do cp -n "$KIT/web/$f" "$P/web/" 2>/dev/null || true; done
cp -n "$KIT/../nucleo/direcao/diretor.js" "$P/web/" 2>/dev/null || true   # núcleo da direção de animação (usado só por direcao.js)
cp -n "$KIT/../nucleo/direcao/camera.js" "$P/web/" 2>/dev/null || true    # câmera por intenção (usada só por camera_plano.js)
cp -f "$KIT/../editorial/atuacao.json" "$P/work/atuacao.json"   # planos de câmera e nomes que o plano de direção pode usar
cp -f "$KIT/vendor/three/three.module.js" "$P/vendor/"
[ -f "$P/web/toonbase.js" ] || node -e "const m=require('module'),fs=require('fs');fs.writeFileSync('$P/web/toonbase.js',m.stripTypeScriptTypes(fs.readFileSync('$KIT/vendor/toon.ts','utf8')))"
cp -n "$KIT/fonts/LuckiestGuy.ttf" "$P/web/" 2>/dev/null || true   # letras dentro da cena (moeda, letreiro, celular)
cat "$P/web/toonbase.js" "$P/web/cast.js" > "$P/web/toon.js"
echo "projeto pronto em $P (escreva web/world.js e web/story.js; copie de projetos/ep01-praga-danca como base)"
