#!/usr/bin/env bash
# render_h_multi.sh — PERFIL HORIZONTAL: divide um intervalo de quadros entre B navegadores (processos) independentes,
# cada um com W páginas (render_h.mjs). Na Fase 1, 3 navegadores x 2 páginas foi o equilíbrio seguro de memória.
# Uso (na pasta do projeto): bash ../../kit/tools/render_h_multi.sh <saida_dir> <a> <b> [B=3] [W=2]    (RESUME=1 retoma)
set -uo pipefail
OUT="$1"; A="$2"; B_="$3"; NB="${4:-3}"; NW="${5:-2}"; HERE="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$OUT" logs
TOT=$((B_ - A + 1)); PER=$(( (TOT + NB - 1) / NB )); pids=()
for i in $(seq 0 $((NB - 1))); do
  s=$((A + i * PER)); e=$((s + PER - 1)); [ $e -gt $B_ ] && e=$B_; [ $s -gt $B_ ] && break
  node "$HERE/render_h.mjs" "$OUT" "$s-$e" --workers "$NW" > "logs/render_h_$i.log" 2>&1 & pids+=($!)
  echo "navegador $i: quadros $s-$e (pid $!)"
done
rc=0; for p in "${pids[@]}"; do wait "$p" || rc=1; done
echo "FIM render_h_multi (código $rc)"; exit $rc
