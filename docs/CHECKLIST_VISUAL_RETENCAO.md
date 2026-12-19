# Checklist visual de retenção (v1, 19/12/2026)

Origem: `docs/ANALISE_REFERENCIA_FERROVIA.md` (técnicas observadas em um Short de 4,9 mi de views). São **sugestões de direção visual para roteiros novos**, usadas no storyboard junto com `docs/ROTEIRO_NARRACAO.md`. Não alteram `docs/REGRAS_COMUNS.md` (40–50 s, uma CTA, nada parado > 2 s, `pop_check`). Não reeditar episódios publicados. Nenhuma técnica é obrigatória: use as que servem à história, sem empilhar todas.

## Por roteiro: escolha 2 a 4 e anote no plano de tomadas
1. **Placar contínuo (HUD).** Quando houver número que muda (temperatura, distância, placar, contagem), mantenha-o na tela por vários cortes, no alto. Custo: baixo (cartão no topo).
2. **Cor guiada pelo dado.** A luz e a névoa da cena acompanham a variável (frio→quente, dia→entardecer). Custo: médio (chaves de LIGHT por tomada).
3. **Contagem regressiva casada com o perigo.** "43… 30… 17… 4 m" enquanto a ameaça se aproxima, antes da virada. Custo: baixo.
4. **Brilho no objeto na palavra.** O objeto-chave brilha exatamente quando é dito (emissão em 3–6 quadros). Custo: baixo.
5. **Cena de analogia do cotidiano.** Para a explicação, trocar para uma cena doméstica de ~3 s com ação clara (o pote que não abre). Casa com a regra "explicação termina em recompensa".
6. **Piada visual no ponto máximo + callback.** Um gag visual na hora mais extrema (o ovo frito no trilho) e um callback de expressão no fim (o sorriso do começo). Respeita os limites de humor do arquivo comum.
7. **Manchete/documento em tela cheia repetindo a frase narrada.** Já temos manchete; vale usar o jornal ou documento cheio quando a história tiver um apelido ou lema.
8. **Transição por whip pan casada por cor ou forma.** Hoje só temos o "chute" de câmera. Borrão direcional é **a testar** num protótipo de 1 tomada (pós-processamento só nos quadros de transição; não usar subquadros acumulados sem medir o custo de render).
9. **Número grande na palavra.** "12 METROS" no topo, amarelo com brilho, no instante da palavra. Contador animado (36→50) quando o valor sobe.
10. **Final em laço.** O último quadro rima com o quadro 0 (ex.: o trem pequeno ao fundo).
11. **Virada de clima.** Mudar a paleta no ponto da virada (diurno→entardecer).
12. **Plano aéreo ou de cima** pelo menos uma vez por vídeo, para quebrar o nível dos olhos.

## Antes do render, confira
- [ ] Cada elemento gráfico cai na palavra que ele ilustra (±3 quadros)?
- [ ] Nenhum elemento grande tapa o personagem ou a reação principal?
- [ ] Poucas camadas de texto ao mesmo tempo (legenda + no máximo 1 destaque)?
- [ ] Há algo novo na tela a cada 0,5–1 s (movimento, legenda, elemento) e um corte a cada ~2–4 s?
- [ ] O HUD, se usado, aparece em mais de um corte e some junto com a cena?
- [ ] Os planos longos (> 1,5 s) têm algo se mexendo no quadro?
