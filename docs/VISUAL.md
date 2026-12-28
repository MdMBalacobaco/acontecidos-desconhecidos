# Visual da fábrica: Acontecidos Desconhecidos

**Estado (23/12/2026):** direção HERO aprovada pelo dono. O perfil **H** entra **sozinho** em todo vídeo novo. Vídeo já feito não muda.
Quem decide: `kit/visual.json`. O que está em `legado` sai no visual antigo; o resto sai em H.

## O que acontece sem você fazer nada
- `kit/tools/render.mjs` lê `kit/visual.json` e liga `?perfil=H`: pintura em camadas, céu com nuvens, profundidade de ar, borrão sem rastro.
- `kit/tools/setup.sh` já copia `acabamento.js`, `paisagem.js`, `aderecos.js` e `tomadas.js` para o projeto novo.
- O render avisa no log: `visual: H` ou `visual: antigo`.

## Biblioteca (use antes de criar qualquer coisa)
| Arquivo (`kit/web/`) | Tem |
|---|---|
| `paisagem.js` | `montarAmbiente({ pai, tipo })`: campo, toscana, medieval, vila, cidade, neve, deserto; `corDoChao(tipo)`; `andar(t)`; `hastear(haste, 'bolonha'\|'modena')` troca o pano liso pela bandeira pintada |
| `acabamento.js` | pintura, `tufos`, tipos de superfície (`userData.tipo`) |
| `aderecos.js` | balde e objetos de mão |
| `atuacao.js`, `luz.js`, `tomadas.js` | rosto, corpo, enquadramento, foco, clima, planos |
| `noite.js` | `LUZES` (dia, entardecer, luar, assombro, lamparina, breu), `misturar`, `aplicarLuz`, `anoitece(grupo)`, `lua`, `nevoa`, `claroes` (vela e olho que acendem) |
| `lendas.js` | `encapuzado`, `lobo`, `vela`, `maoPedinte`, `olhosNaMoita`, `xaleSolto`, `bocaDormindo`, `folhas`; objetos de mão `velaMao`, `velaApagada`, `lampiao`, `xicara` |
| `roca.js` | casa colonial, igreja, `moitaViva` (balança), `arvoreTorta`, `estradaDeTerra`, `renque` (mata que fecha o horizonte), cômoda com gaveta, osso |
| `sertao.js` | sertão: `arvoreSeca` (galhos que se torcem e apontam), `casaDeTaipa`, `mandacaru`, `terraBatida`, `cova` (panela com bolsa de dinheiro), `corteDeTerra`, `rede`, `folheto` de cordel, `moedaDita`, `chapeuDePalha`, enxada na mão e solta; olho `fundo` e pose `tapa` (mão na boca) no personagem |
| `belem.js` | cidade antiga e assombração urbana: `taxi` (porta que abre, faróis, passageiros à janela), `facho`, `portaoDeCemiterio`, `tumulo`, `mangueira`, `paredeAzulejo`, `mesaPosta`, `relogio`, `quadro` (retrato que muda o olhar), `foto`, `marmore`, `brocheCarro` e `raio`, `celularCorrida`, `envelope`, `cartaDeRota`, `cinzel`, `flor`, `ruaDeDia`; cabelo curto `bob` no personagem |
| `recife.js` | lenda urbana e imprensa antiga: `perna` (a perna cabeluda; joelho, balanço e tamanho), `poste`, `varalDeFitas`, `pegada`, `papel`, `televisao`, `painelAcustico`, `letreiro`, `jornal`, `folhaVazia`, `carimbo`, `microfone`, `sombrinha` de frevo |
| `matinta.js` | vila amazônica: `casaDePalha`, `telhadoDePalha`, `tetoComFresta` (visto de baixo), `acaizeiro`, `cercaDeVara`, `portaDeTabua`; `ave` (asas, vulto ou de perto), `olhoNaFresta`, `fita` (assobio visível que se quebra), `caneca`, `pena`, `raminho`, `erva`, `sombraDePes` (pés ou garras na fresta da porta) |
| `casarao.js` | casarão e banheiro de escola antiga: `moca` (moça de véu, sem feição), `mao`, `espelho` (com vulto, vapor e mecha), `pia` (registro, jato e transbordo), `cabine`, `urna`, `vidroPorDentro`, `maosNaAgua`, `retrato` (esvazia), `papelDeParede`, `paredeDeBanheiro`, `castical`, `carteira`, `quadroNegro`, `labareda`, `vagao`, `caixaComprida`, `cama` (a colcha afunda com `afunda`) |
| `pisadeira.js` | peso no peito: `pisadeira` (de cócoras ou descendo a parede; `sil` faz a silhueta), `cabecaDela`, `garra`, `doTravesseiro` (o que se vê deitado), `camaDeCima` (cama, futon ou esteira vistas do teto, com gente e colcha que afunda), `olhoNoVao`, `poFino` |
| `medieval.js` | Itália medieval: `muralha` (portão com grade que cai), `casaPortico`, `torre` (com mirante), `poco`, `salaDePedra`, `pergaminho` (mapa), `ameias`, `paredeComArcos`, `aro` |

Som de noite e de susto: `tools/som_terror.py` (grilo, vento, sino, coro, rangido, uivo, rosnado, `leito` com silêncio, `assobio_longo`). Tomadas para o som: `node ../../kit/tools/tomadas.mjs`.

## Como usar numa cena nova
- No `build` da história: `montarAmbiente({ pai: scene, tipo: 'vila', x: 0, livre: (x, z) => Math.abs(x) > 3 })`; por quadro, `andar(f / 30)`.
- **Cena de medo:** escolha a luz por tomada (`misturar(LUZES.luar, LUZES.assombro, k)`), deixe um único ponto quente no quadro e guarde o silêncio para logo antes da revelação. Medo vem de olho, mão e sombra; sangue, não.
- Chão comprido precisa de `renque` no fundo: sem ele, o traço de tinta vira uma linha preta no horizonte.
- **A época manda no cenário:** torre só em `toscana` e `medieval`; `vila` de 1700 a 1930; `cidade` do século XX em diante.
- Chão grande com textura verde vira grama; pedra, areia e neve continuam o que são. Para forçar: `mesh.userData.tipo = 'pedra'`.

## Atuação e direção
Quem atua, como e com que câmera: `BIBLIA_ATUACAO.md`, na mesma pasta deste arquivo. Experimental.

## Manifesto de maturidade visual
1. Personagem, proporção e cor oficiais não mudam. O que evolui é acabamento, luz, cenário e atuação.
2. Uma direção de luz por cena. Sombra tem cor e direção, e pousa no chão.
3. Todo objeto protagonista tem material próprio e uma ação própria.
4. Antecipar, agir, assentar. Olhos antes da cabeça, cabeça antes do corpo.
5. O quadro tem um assunto. Fundo rico não compete com rosto, objeto da piada nem legenda.
6. Efeito que tapa o rosto está errado. Filtro global sobre as cores oficiais, também.
7. Visual serve à história: se o roteiro é fraco, luz bonita não salva.

## Registro de recursos
| Recurso | Implementado | Testado em cena fora do HERO | Aprovado pelo dono |
|---|---|---|---|
| Visual automático | sim | EP24 e EP26 (cópias) | pendente |
| Paisagem da estrada e da colina | sim | não (só piloto) | sim |
| `montarAmbiente` (7 ambientes) | sim | projeto novo criado do zero | pendente |
| Noite, lendas, roça e `som_terror.py` | sim | EP27 e EP28 | aprovado (votos de 25/12/2026) |
| Itália medieval (`medieval.js`) | sim | EP26 v2 | aprovado (voto de 25/12/2026) |

## Custo medido (máquina sem placa de vídeo, 1080x1920)
- Por quadro (p50): perfil B 7,4 s; H **6,8 s**. Memória por processo: 1,2 GB → 1,47 GB.

## Pendente e limites conhecidos
- Cena noturna: `noite.js`. Interior: quarto simples nos EP27 e EP28 e `salaDePedra` (`medieval.js`); não há palácio pronto na biblioteca.
- `pop_check.mjs` confere no mesmo visual do render e aceita `FAIXA=0-400` para rodar em partes.
- Mar, navio e ambiente tropical ainda não existem.

## Voltar atrás
- Tudo: `"perfil_padrao": null` em `kit/visual.json`. Um projeto: ponha a pasta em `legado`. Uma vez: `--perfil nenhum`.
- Etiquetas locais do git: antes `fase3-inicio`, depois `visual-v3.0`.
