# Desempenho do desenho: Acontecidos Desconhecidos

Medido em 24/12/2026 na nuvem: Intel Xeon 2,30 GHz, 4 núcleos, 16 GB, **sem placa de vídeo**. Outra máquina dá outro número.

## O gargalo

O navegador faz todo o desenho num processo só, preso a **um** núcleo. Duas abas no mesmo navegador dividiam esse núcleo, e os outros ficavam parados: 1,06 núcleo ocupado de 4.

## O que mudou

Cada trabalhador abre o próprio navegador. Cena, luz, câmera, resolução e borrão de movimento são os mesmos.

Trecho de 60 quadros do piloto de som (300 a 359), três repetições, mediana:

| Modo | Tempo | s por quadro | Memória |
|---|---|---|---|
| antes: 2 abas, 1 navegador | 254,5 s | 4,24 | 2,1 GB |
| 2 navegadores | 147,4 s | 2,46 | 2,2 GB |
| **3 navegadores (escolhido)** | **101,4 s** | **1,69** | **2,5 GB** |
| 4 navegadores | 91,3 s | 1,52 | 2,9 GB |

As 12 rodadas deram **os mesmos quadros, byte por byte**. Escolhi 3 para sobrar um núcleo para o som, a conferência e o sistema.

## Usar

```
node kit/tools/render.mjs <pasta dos quadros> 300-359 --workers 3
node kit/tools/render.mjs <pasta dos quadros> 300-359 --navegador compartilhado     # volta ao modo antigo
ESTEIRA_TRABALHADORES=1 python3 nucleo/tools/esteira.py rodar <ep>                  # máquina pequena
```

Em outra máquina, comece com 1, meça com `nucleo/tools/medir.py` e suba só se o tempo cair e sobrarem 4 GB de memória. A imagem final é a mesma; muda só o tempo.
