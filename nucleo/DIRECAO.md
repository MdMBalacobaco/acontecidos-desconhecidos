# Direção de cena (Fase 5, experimental)

Transforma o roteiro em **quem faz o quê, quando, olhando para onde e com que câmera**. Não desenha nada: cada fábrica
continua com a própria engine, os próprios personagens e o próprio jeito de atuar.

```
roteiro_editorial.json ──► direcao.json (plano, escrito por beat) ──► diretor.js (tempo, prioridade, estado)
                                 ▲                                          │ "no instante t, fulano faz X com força k"
        editorial/atuacao.json ──┘                                          ▼
        (bíblia de atuação do canal)                         adaptador da fábrica ──► rig, rosto, câmera que já existiam
```

| Parte | Onde | Faz |
|---|---|---|
| Diretor | `nucleo/direcao/diretor.js` | tempo, canais, curvas, olhar, piscada, reação em cadeia, IK de dois ossos, contas de câmera |
| Plano | `nucleo/direcao/plano.js` | rascunho a partir do roteiro e conferência |
| Ferramenta | `node nucleo/tools/direcao.cjs modo\|rascunho\|conferir\|ficha` | uso no terminal |
| Bíblia | `editorial/atuacao.json` (fábrica) | personagens, emoções, ações, planos de câmera e o interruptor |
| Adaptador | Escolha `engine/lib/h/direcao.js` · Física `engine/fsj/direcao.js` · Valdo `src/direcao/diretorValdo.ts` · Acontecidos `kit/web/direcao.js` | traduz para o rig |

## Passo a passo
1. `rascunho <roteiro_editorial.json> direcao.json`. O rascunho nasce com `?` e **não passa** na conferência: falta dirigir.
2. Preencha cada beat. Pergunta que manda em tudo: *o que esta pessoa quer agora, e o que muda quando ela percebe?*
3. `conferir direcao.json --roteiro ... [--palavras ...]`. FAIL bloqueia; WARN é para ler e decidir.
4. Escreva a cena com o adaptador e rode o teste de contato da fábrica (mão no objeto, salto de junta, cabeça na área segura).
5. **Olhe a sequência de quadros.** Plano coerente não é cena boa.
6. Chegou a narração final: passe `--palavras`. Os gestos presos a palavras andam sozinhos. **Confira de novo:** a ordem de dois fatos muito
   próximos pode inverter entre o tempo estimado e o real (aconteceu no piloto da porta). Guarde os tempos ao lado do plano, em `palavras.json`.

## Do storyboard ao rascunho

`node nucleo/tools/cena.cjs montar <storyboard.json> --saida <pasta>` transforma um storyboard aprovado em `direcao.json`. O texto vem do roteiro pelo número da fala; o storyboard não pode mudar palavra.

- `cena.cjs acoes` lista as ações compostas (entrar, pegar, apontar, demonstrar, reagir, comparar, revelar, transição, largar) com o que cada uma precisa, onde cai na fala e o plano B.
- `cena.cjs conjuntos` lista cenários e objetos que a fábrica já tem (`editorial/conjuntos.json`). O que não existe vira peça provisória, com nome.
- Qualquer campo em `ajuste` manda no que a receita gerou. Se o `direcao.json` foi mexido à mão, a ferramenta não grava por cima.
- `cena.cjs pronto <pasta do projeto>` diz o que falta. Enquanto for rascunho, tiver campo com `?` ou peça provisória, **a esteira recusa antes da voz**.
- Ver em movimento, com caixas cinza no lugar das peças: só no Física por enquanto (`engine/fsj/rascunho.js`). Nas outras, a saída é o plano e a lista do que falta.

O rascunho economiza montagem; não dirige sozinho. Pausa, olhar e piada continuam sendo escolha de quem monta.

## O beat
| Campo | Para quê |
|---|---|
| `text`, `line`, `scene` | trecho falado; troca de `scene` corta gesto e câmera |
| `narrative_intent` | o que o espectador entende sem ouvir |
| `subject`, `secondary` | de quem é o momento e quem mais está vivo no quadro |
| `emotion` | `initial` → `final`, `turn` = palavra em que muda |
| `faces` | trocas de rosto fora da virada (`who`, `exp`, `at`) |
| `action`, `secondary_actions` | `do`, `object`, `hand`, `at`, `plus`, `dur`, `curve`, `priority`, `protect` |
| `reactions` | `to` (o fato) e `cast` com papel: percebe, resolve, surpreso, complica, atrasado, ignora |
| `look_at` | alvo e hora; o olho vai antes da cabeça |
| `camera` | `shot`, `target`, `move`, `why` (sem motivo, não mexe) |
| `effect` | `do` e `explains` (na Física, obrigatório) |
| `continuity` | `start` e `changes` (`from` → `to`), conferidos beat a beat |
| `evidence` | no Acontecidos: documentado (com `source`), reconstituicao ou piada |

`at` é um número (segundos desde o começo do beat), uma palavra ou `["palavra", 2]` para a segunda vez que ela aparece.
Com `protect`, a duração não estica (contato, impacto, revelação, pausa cômica); sem ela, acompanha a fala em até 35%.

## Regras de atuação
- **Intenção → preparo → ação → reação → recuperação.** Só o que importa recebe o arco completo; gesto pequeno é pequeno.
- **Olho, cabeça, corpo, mão.** O olho sai 50 a 120 ms antes da cabeça.
- **Quem não fala não mexe a boca.** Vive por olhar, piscada, peso e reação.
- **Reação tem ordem.** Alguém percebe primeiro; ninguém reage em coro e ninguém congela.
- **Contato é contrato.** Mão que segura está no objeto em todos os quadros; objeto só muda de dono em `pegar`/`soltar`.
- **Câmera serve à leitura.** Fixa é uma escolha válida. No corte ela recomeça; não desliza entre cenas.
- **Tudo é função do tempo.** Qualquer quadro pode ser renderizado sozinho, em qualquer ordem.
- Nenhum recurso é obrigatório em todo vídeo.

## Texto na tela

`nucleo/direcao/legivel.js`, sem engine e sem desenho.

- **Cabe na placa:** `LEGIVEL.cabe(medir, texto, {larg, max, min})` escolhe o tamanho medindo com a fonte de verdade. Se nem no mínimo couber, `coube` vem falso: encurte o texto, não a letra.
- **Muda na hora certa:** `LEGIVEL.estado(t, tEvento, tFala)` só vira o rótulo depois que a coisa aconteceu **e** a palavra foi dita.
- **Área livre:** `LEGIVEL.dentro(caixa)` confere a caixa já girada contra a parte da tela sem botões do aplicativo.
- **Conferir tudo:** `LEGIVEL.conferir(itens)` lista o que saiu da placa, da área ou da hora.

Vale para episódio novo. Vídeo aprovado não é refeito por isso.

## Contas usadas
- Distância: `d = (h/2) / tan(FOVv/2)`; vale a maior entre altura e largura.
- Suavização sem depender de FPS: `alpha = 1 - exp(-dt/tau)`, com tau de 0,12 a 0,30 s, calculada desde o corte (`seguir`).
- Braço: lei dos cossenos, com lado do cotovelo fixo; alvo fora do alcance volta como "não alcança", não estica o osso.

## De onde vêm os princípios
**Páginas lidas nesta fase:** MDN, *KeyframeEffect.composite* (animação que soma em vez de substituir); Remotion, *spring* e *flickering*
(quadro calculado só pelo tempo); Wikipedia, *Twelve basic principles of animation*. **Código lido:** o sistema de animação do Three.js
instalado nas fábricas.
**Não lidos:** o manual do Three.js (404), o manual do Blender (403), Pixar in a Box (a página exige navegador com verificação) e o site de
Ed Hooks (404). Os livros *The Illusion of Life*, *Animator's Survival Kit* e *Acting for Animators* **não foram consultados**: o que se usa
deles (antecipação, peso, pose clara, intenção antes do gesto) é conhecimento geral da área, sem citação.

## Ligar, desligar, voltar
`editorial/atuacao.json` → `"mode"`: `experimental` (hoje), `ligado` ou `anterior`. É a chave que diz à fábrica se cena nova usa plano de direção.
Cena sem `direcao.json` sai exatamente como antes. Voltar tudo: tag `fase5-inicio`.

## O que isto não garante
Não mede graça, emoção nem retenção. A conferência pega erro de coerência; quem aprova a cena é gente, olhando o vídeo.
