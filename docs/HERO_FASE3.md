# HERO do Acontecidos Desconhecidos (Fase 3)
Perfil opcional `H`. Sem ele, nada muda. **Aguardando aprovação visual; não integrar antes.** Continua 2D toon.

## Por que a fase anterior mal aparecia
Avaliação visual, sem medida numérica: o fundo era de cones e retângulos provisórios, com bandeira e estrada lisas. Havia ainda uma faixa preta no horizonte: o traço desenhava o chão rasante como se fosse borda.

## O que mudou (`kit/web/paisagem.js`, `cast.js`/`toon.js`, `story.js` do piloto)
- **Profundidade:** céu, serra, cidade, colinas e árvores em camadas pintadas.
- **Bolonha e Modena:** torres de tijolo de um lado, torre branca do outro; estandartes presos ao mastro, com dobra sombreada. São desenhos livres, não reproduções heráldicas conferidas.
- **Chão:** estrada de pedra irregular, muro, mato alto e flores.
- **Elmos:** reflexo desenhado, faixa e rebites. Rostos e corpos iguais.
- **Movimento:** obturador de 0,5 para 0,28, com menos rastro no balde; faixa preta corrigida.
- A bandeira vermelha lisa, com as estrelas da pancada por cima, lembrava a da China. No HERO ela tem cruz e faixa branca.

## Referências consultadas (23/12/2026)
| Fonte | Acesso | O que foi usado |
|---|---|---|
| Valve, NPAR07 (Team Fortress 2), PDF | lido em texto | sombra que esfria enquanto a luz é quente; contorno de luz no lugar de linha interna; silhueta primeiro |
Não abertas nesta fase: Shader to RGB (Blender), three.js/examples e as páginas dos jogos citados no guia; delas não há nenhuma técnica atribuída aqui. Poly Haven e ambientCG responderam, mas nenhum arquivo externo foi baixado: as texturas são procedurais.

## Custo medido (quadros isolados a 1080x1920, sem GPU, SwiftShader em 4 núcleos)
| | Perfil B | HERO |
|---|---|---|
| Tempo por quadro, mediana | 7,4 s | 6,8 s (-8%, dentro da variação) |
| Memória no pico | 1201 MB | 1468 MB |

São 7 ou 8 quadros por perfil, com algumas tarefas curtas rodando ao mesmo tempo: serve para ordem de grandeza. O p95 variou demais para concluir algo.
Não foi medido no computador do dono do canal, onde há GPU.
