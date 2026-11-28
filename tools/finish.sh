#!/usr/bin/env bash
# Finaliza: um ganho linear até −14 LUFS + limitador −1 dBFS na mix inteira, H.264 CRF 17 + AAC, QA.
# Uso (na pasta do projeto): bash ../../tools/finish.sh "Título" [frames] [work/mix.wav]
# Legendas SEMPRE ligadas (work/words.json + legendas.json do episódio → work/legendas.ass, queimadas com libass).
# Para um vídeo sem legenda: SEM_LEGENDA=1 bash ../../tools/finish.sh "Título"
set -euo pipefail
TITLE="${1:-video}"; FR="${2:-frames}"; MIX="${3:-work/mix.wav}"; mkdir -p out
SLUG=$(python3 -c "import sys,unicodedata,re; t=unicodedata.normalize('NFKD',sys.argv[1]).encode('ascii','ignore').decode().lower(); print(re.sub(r'[^a-z0-9]+','-',t).strip('-'))" "$TITLE")
I=$(ffmpeg -hide_banner -nostats -i "$MIX" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
G=$(python3 -c "print(round(-14.0 - ($I), 2))")
echo "loudness da mix: $I LUFS → ganho linear $G dB + limitador −1 dBFS"
ffmpeg -y -hide_banner -loglevel error -i "$MIX" -af "volume=${G}dB,alimiter=limit=0.891:attack=5:release=50:level=false" -ar 48000 work/master.wav
N=$(ls "$FR"/f*.jpg | wc -l)
HERE="$(cd "$(dirname "$0")" && pwd)"; VF="null"
if [ -z "${SEM_LEGENDA:-}" ]; then
  python3 "$HERE/legendas.py" work/words.json "$( [ -f legendas.json ] && echo legendas.json || echo - )" work/legendas.ass > work/legendas.log && head -1 work/legendas.log
  VF="ass=work/legendas.ass:fontsdir=$HERE/../kit/fonts"
fi
ffmpeg -y -hide_banner -loglevel error -framerate 30 -i "$FR/f%04d.jpg" -i work/master.wav -map 0:v:0 -map 1:a:0 -vf "$VF" \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -movflags +faststart -c:a aac -b:a 192k -shortest \
  -metadata title="$TITLE" "out/$SLUG.mp4"
echo "== QA =="
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration -of compact "out/$SLUG.mp4"
ffmpeg -hide_banner -nostats -i "out/$SLUG.mp4" -vf "freezedetect=n=0.002:d=0.4,blackdetect=d=0.05:pix_th=0.06" -af ebur128=peak=true -f null - 2>&1 \
  | grep -E "freeze_start|freeze_duration|black_start|^\s+(I|LRA|Peak):" || true
python3 - "$FR" <<'PY'
import glob, numpy as np
from PIL import Image
pretos = [f for f in sorted(glob.glob(__import__('sys').argv[1] + '/f*.jpg')) if np.asarray(Image.open(f).reduce(8)).mean() < 8]
if pretos: print('ERRO QA: quadros pretos:', ', '.join(p[-9:-4] for p in pretos[:20]), f'({len(pretos)} no total)'); raise SystemExit(3)
print('QA quadro a quadro: nenhum quadro preto')
PY
python3 - "$FR" <<'PY'
import sys, glob
from PIL import Image
fs = sorted(glob.glob(sys.argv[1] + '/f*.jpg'))[::30]; cols = 8; w = 160; h = int(w * 16 / 9)
S = Image.new('RGB', (cols * w, ((len(fs) + cols - 1) // cols) * h))
for i, f in enumerate(fs): S.paste(Image.open(f).resize((w, h)), ((i % cols) * w, (i // cols) * h))
S.save('out/qa_sheet.jpg', quality=85); print('out/qa_sheet.jpg', len(fs), 'quadros (1 por segundo)')
PY
echo "PRONTO: out/$SLUG.mp4 ($N quadros)"
