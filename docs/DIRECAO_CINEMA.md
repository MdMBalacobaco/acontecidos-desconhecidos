# Direção de cinema no desenho 2D (23/12/2026, opt-in)

O traço, o elenco, as cores e os cenários **não mudam**. Episódio pronto tem cópia própria do kit e não é afetado. Exemplo completo: `projetos/piloto-cinema` (os 6,8 s iniciais do EP26, mesmo texto; rode `bash kit/tools/setup.sh projetos/piloto-cinema` antes, para copiar o three.js; `projetos/piloto-rostos` é a folha de expressões).

## Atuação (`kit/web/atuacao.js`)
| Função | Uso |
|---|---|
| `rosto([[0,'orgulho'],[91,'curiosidade',5],[99,'surpresa',3]], f)` | vai em `expr`. Troca animada: pálpebra fecha, boca encolhe, sobrancelha passa do ponto. 3 quadros = susto, 7 = normal, 14 = lento |
| `corpo([[0,'marcha'],[91,'olharCima',9],[103,'encolher',5]], f)` | braços, tronco e cabeça com antecipação; a cabeça chega depois do tronco |
| `piscar(f, semente)` | piscada com um olho 1 quadro atrás do outro, às vezes dupla |
| `amassar(f, f0, 0.2)` | achatar e esticar no impacto: espalhe em `placeCard` (`sx`, `sy`) |
| `cair(f, f0, f1, altura, chao)` | queda com peso e quique |
| `topoCabeca(opts, {...})` | prende chapéu, balde ou estrela na cabeça, mesmo inclinada |
| `enq([x,y,z], 'busto', { yaw, alt, fov, f })` | chave de câmera pelo tamanho do plano: extremo, close, busto, medio, inteiro, conjunto, geral |
| `foco(a, b, k)` | troca de foco entre dois pontos |
| `destaque`, `choque`, `poeira`, `rastro` | efeitos no mesmo traço (somam-se a `fxPuff`, `fxBurst`, `fxStars`, `fxRing`) |

Rostos: neutro, felicidade, tristeza, medo, panico, surpresa, confusao, desconfianca, raiva, frustracao, deboche, empolgacao, desespero, curiosidade, alivio, espanto, riso, tonto, orgulho, cansaco (e todos os nomes antigos).

## Luz (`kit/web/luz.js`)
Depois de `cast()` e `endCards()`, com a câmera já posicionada:
```js
luzCinema(f, { sol: L.sun, clima: 'dia', nuvens: 0.6 });                                         // externa
luzCinema(f, { sol: L.sun, clima: 'interior', janela: { centro: [SX, 1.4, -1], tam: [3, 2.6] } }); // interna
```
Climas: `dia`, `tarde`, `interior`, `noite`, `suspense`, `luto` (mortes: sóbrio, sem raios fortes). Sol **atrás** do elenco (z negativo) dá contraluz e sombras vindo para a lente. Pano e bandeira em contraluz escurecem: some `emissive` da própria cor (~0,42) para manter a cor original. `semLuz()` para mapa e documento.

## Regras
- Uma reação por acontecimento, em cadeia: quem está perto reage primeiro, a tropa 3 a 9 quadros depois.
- O objeto citado aparece na palavra (±3 quadros) e ganha `destaque` ou plano próprio.
- Nada de efeito em cena de morte. Nada de efeito por cima do rosto.
- Prévia: `--scale 0.35` em quadros soltos · produção: `--scale 1 --workers 3` · máquina apertada: `--workers 1`.
