# Auditoria técnica de animação: Acontecidos Desconhecidos

Data: 23/12/2026. Ponto de restauração: commit `48773bd` da `main`. Baseada na leitura do código e em quadros renderizados do `ep26-guerra-balde`. Documento só técnico, sem métricas.

## Como a fábrica funciona
- **Linguagem e motor:** JavaScript com three r160 em motor próprio (`kit/web/engine.js`). Os personagens são **desenhos 2D em canvas** (`toon.js`, `cast.js`) colados em cartões dentro de um cenário com profundidade. A estética é 2D, mas a câmera já tem paralaxe real.
- **Render:** `kit/tools/render.mjs` (Chromium, quadros JPEG) e montagem com ffmpeg.
- **Episódio:** cada pasta em `projetos/` leva uma cópia do kit e o seu `story.js` (tomadas, câmera e elenco) e `world.js` (cenário). Consequência boa: mudar o kit não altera episódio antigo.
- **Custo medido (contêiner de 4 núcleos, sem GPU):** cerca de 16 s por quadro em 1080×1920 com um processo.

## Diagnóstico
| Categoria | Situação atual | Limitação | Melhoria proposta | Prioridade |
|---|---|---|---|---|
| Personagens | Desenho em código com braços de duas partes e pernas curvas | Bom repertório de roupas e chapéus | Preservar o desenho | nenhuma |
| Expressões | 14 no kit, mais extras | **Troca seca:** a expressão muda de um quadro para o outro, porque olho e boca são tipos de desenho e não valores. Piscada sempre com os dois olhos | Transição por fechamento de olho, sobrancelhas e boca interpoladas; expressões que faltam | P0 |
| Movimentos | Balanço contínuo, passo e mola | Braços mudam de pose num salto; sem antecipação; os pés só sobem e descem | Poses com nome, transição com antecipação e acomodação, esticar e achatar | P0 |
| Câmeras | Chaves com curva, inclinação, tranco e desfoque | Rica, mas escrita à mão em números | Movimentos com nome (aproximar, varrer, revelar, acompanhar) | P1 |
| Iluminação | Sol, preenchimento e climas por tomada | Trocas de clima só no corte | Mistura gradual já possível com `mixLight` | P2 |
| Objetos | Cartões de efeito com mola de entrada | O brilho no objeto é refeito por episódio | Função de foco: entrada, brilho e leve pulso na palavra | P1 |
| Efeitos | Carimbo, estrelas, brilho, tudo em 2D | Poeira, fumaça e destroços sem versão pronta no kit | Efeitos desenhados à mão no mesmo traço | P1 |
| Áudio | −14 LUFS, música e efeitos por episódio | Nada a corrigir | Preservar | nenhuma |
| Renderização | 1080×1920, 30 fps, motion blur por subquadros | É a mais lenta por quadro | Medir antes de mexer | P2 |

**Achado principal:** câmera e profundidade já são boas. O que parece barato é a **atuação**: rosto e braços saltam de um desenho para outro.

## Plano
1. **P0 Atuação** (novo `kit/web/atuacao.js`, com um ponto de entrada opcional no rosto em `toon.js`): transições de expressão e de pose. Episódio que não usa fica igual. Risco baixo. Complexidade média.
2. **P1 Foco de objeto e efeitos 2D** no mesmo traço. Risco baixo.
3. **P1 Câmeras com nome** sobre `camFromKeys`. Risco baixo.

Nenhuma dependência nova. Não muda: traço, paleta, desenho dos personagens, cenários, publicação e episódios prontos.
