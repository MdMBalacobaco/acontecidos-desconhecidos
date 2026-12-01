#!/bin/sh
# Reserva do Instagram: imprime um link temporário (assinado pelo GitHub) do mp4 guardado no ramo do vídeo.
# Uso: url_temporaria.sh <ramo> <arquivo>. Precisa de GH_TOKEN e GITHUB_REPOSITORY (já existem no Actions).
gh api -H "Accept: application/vnd.github.object" "repos/$GITHUB_REPOSITORY/contents/$2?ref=$1" --jq .download_url
