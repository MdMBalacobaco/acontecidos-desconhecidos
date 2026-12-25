#!/usr/bin/env bash
# Refaz só o áudio do MP4 pronto para fechar −14 LUFS com pico (inclusive o verdadeiro, já em AAC) abaixo de −0,9 dBFS. A imagem é copiada, sem recodificar.
# Uso (na pasta do projeto, depois do finish.sh): bash ../../tools/ajustar_pico.sh out/video.mp4 [work/mix.wav]
set -euo pipefail
V="$1"; MIX="${2:-work/mix.wav}"; T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
medir() { ffmpeg -hide_banner -nostats -i "$1" -vn -af ebur128=peak=true -f null - 2>&1 | awk '/^ +I:/{i=$2} /^ +Peak:/{p=$2} END{print i, p}'; }
read -r I _ <<< "$(medir "$MIX")"; G=$(python3 -c "print(round(-14.0-($I),2))"); LIM=0.79
for n in 1 2 3 4 5; do
  ffmpeg -y -hide_banner -loglevel error -i "$MIX" -af "volume=${G}dB,aresample=192000,alimiter=limit=${LIM}:attack=5:release=60:level=false,aresample=48000" -c:a aac -b:a 192k "$T/a.m4a"
  read -r L P <<< "$(medir "$T/a.m4a")"; echo "passada $n: ganho $G dB, limite $LIM → $L LUFS, pico verdadeiro $P dBFS"
  if python3 -c "import sys; sys.exit(0 if abs($L+14)<=.25 and $P<=-0.9 else 1)"; then OK=1; break; fi
  G=$(python3 -c "print(round($G+max(-1.5,min(1.5,-14.0-($L))),2))"); LIM=$(python3 -c "print(round($LIM*(10**((-1.1-($P))/20) if $P>-0.9 else 1),3))")
done
[ -n "${OK:-}" ] || { echo "ERRO: não fechou −14 LUFS com pico ≤ −0,9 dBFS; MP4 intacto"; exit 3; }
ffmpeg -y -hide_banner -loglevel error -i "$V" -i "$T/a.m4a" -map 0:v:0 -map 1:a:0 -c copy -shortest -movflags +faststart -map_metadata 0 "$T/v.mp4" && mv "$T/v.mp4" "$V"; echo "PRONTO: $V → $(medir "$V") (LUFS, pico)"
