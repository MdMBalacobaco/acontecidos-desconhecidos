# Auditoria visual, Fase 2: Acontecidos Desconhecidos (Cinematic Illustrated Toon)

Situação: **teste controlado, desligado por padrão**. Nada aqui muda um vídeo até um perfil ser aprovado e ligado na cena.
Limite do método: a avaliação foi feita por quadros parados e folhas de comparação, não assistindo ao vídeo em movimento.

## Git e volta
Branch local `melhoria/shaders`, saída de `melhoria/cinematografia`; ponto de restauração `fase2-inicio`.
Voltar tudo: `git checkout melhoria/cinematografia` (ou a etiqueta `fase2-inicio`). Desligar sem voltar: não passar o perfil.

## Matriz
| Recurso | Arquivo responsável | Estado atual | Problema | Solução | Impacto visual | Custo | Complexidade | Prioridade | Risco de descaracterizar |
|---|---|---|---|---|---|---|---|---|---|
| Borrão de movimento | kit/web/acabamento.js (`quadro`) | mal configurado | cópias visíveis e **dois rostos misturados** no mesmo quadro | um desenho só por quadro; amostras conforme o que se move na tela | alto | menor na média | média | **alta** | nenhum |
| Balde | kit/web/aderecos.js | incompleto | marrom chapado, alça reta | veio, aduelas, aros de ferro, boca com espessura | alto | nenhum | baixa | alta | baixo |
| Chegada do balde na cabeça | projetos/piloto-cinema/web/story.js | mal configurado | pulava de lugar na batida | acompanha a cabeça em 9 quadros | médio | nenhum | baixa | alta | nenhum |
| Sombra do cenário | kit/web/acabamento.js | incompleto | 2 tons | 4 tons em camadas, sombra colorida | médio | baixo | média | média | baixo |
| Grama, colinas e árvores | kit/web/acabamento.js | incompleto | cor chapada; árvore era um cone | manchas de pincel, tufos e copa em camadas | médio | baixo | média | alta | baixo |
| Céu | kit/web/acabamento.js | incompleto | só degradê | nuvens de base reta, paradas | médio | baixo | média | média | baixo |
| Profundidade de ar | kit/web/acabamento.js | incompleto | fundo com a força da frente | distância clareia e azula | médio | muito baixo | baixa | média | baixo |
| Figuras | kit/web/acabamento.js | existente e satisfatório | nenhum relevante | grão leve de papel; desenho intacto | baixo | muito baixo | baixa | baixa | baixo |
| Multidão | projetos | incompleto | variação pequena entre soldados | fase posterior | médio | médio | média | média | baixo |

## Fluxo de cor
three r160, sem tone mapping, conta em linear e uma única conversão para sRGB no fim. Mantido assim: as cores pintadas chegam à tela como foram escolhidas.

## Medidas
- Sem perfil: quadros 12, 103, 107 e 122 **idênticos byte a byte** ao código anterior.
- Causa do rastro, confirmada nos quadros: a quantidade de amostras dependia só da câmera, e cada amostra redesenhava o personagem. Na troca de expressão, dois rostos eram somados.
- Tempo do B em relação ao atual: **-18%** em 7 quadros com a máquina livre (47,0 s → 38,7 s). Planos parados ficam bem mais baratos; o balde em queda fica mais caro (9,9 s → 17,6 s no pior quadro).
- Cor (atual → B): vermelho 29,8° → 29,8°, pele 74,2° → 74,3°. A grama distante perde saturação de propósito (44,3 → 39,2).

## Perfis
- **A**: só a correção do borrão e do balde que pulava, mais sombra levemente colorida.
- **B (recomendado)**: A mais cenário pintado, balde detalhado, nuvens e ar.
- **C (experimental)**: grão mais forte no rosto; pouco ganho sobre o B.

## Como ver
Em `projetos/piloto-cinema`: `node ../../kit/tools/render.mjs saida "60,107,122" --scale .5 --perfil B`.

## Fica para depois da aprovação
Multidão variada, presets de luz, cenários históricos e vídeo-piloto de validação.
