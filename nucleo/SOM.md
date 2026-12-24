# Direção sonora (experimental)

O mixador de cada fábrica continua valendo. Esta camada só entra na produção quando `som/perfil.json` disser `"modo": "eventos"`, depois da aprovação de quem é dono do canal.

## Em uma linha
A cena diz **o que** aconteceu, **em que material** e **em que quadro** → o núcleo escolhe o arquivo, resolve conflitos e calcula volume e lado → pistas separadas → mixagem → conferência no MP4 final.

## Passo a passo
Rode na raiz da fábrica (precisa de numpy e ffmpeg).

| Fábrica | Onde declarar | Exportar os eventos |
|---|---|---|
| Física | `scene.js`, com `FSJ.som()` (`engine/fsj/som.js`) | `node engine/eventos_som.js <projeto>` |
| Escolhas | `<episódio>/som.json`, preso às palavras | `python3 engine/som_eventos.py <episódio>` |
| Valdo | `src/scenes/<cena>/som.ts` (`src/lib/som.ts`) | `node scripts/eventos-som.mjs <cena> <roteiro.json> <saida.json>` |
| Acontecidos | `web/som.js` (`kit/web/som.js`) | `node ../../kit/tools/eventos_som.mjs`, na pasta do projeto |

| Quero | Comando |
|---|---|
| Ver o plano sem mixar | `python3 nucleo/tools/som.py planejar --eventos E --voz V --pasta P` |
| Mixar e juntar ao vídeo pronto | `som.py mixar --eventos E --voz V [--trilha T] --video MUDO.mp4 --saida FINAL.mp4 --pasta P` |
| Conferir o arquivo final | `som.py conferir --eventos E --video FINAL.mp4 --pasta P` |
| Ver sons liberados e recusados | `som.py acervo` |

Mudou só o som? Rode `mixar` de novo: a imagem é copiada sem recodificar e só a pista alterada é refeita.

## O que é um bom evento
- **Contato, não ação:** marque o quadro em que a coisa encosta, não o quadro em que o movimento começa. O núcleo adianta o arquivo para o ataque cair ali.
- `priority`: `essential` (sem ele a cena parece quebrada; no máximo um terço dos eventos), `support`, `ornament`.
- `role`: `foley` (objeto), `personagem` (bicho, esforço), `destaque` (cartão, revelação).
- `duration_s` para som contínuo (motor, água, rolar). Líquido e motor nunca são `essential`: não têm ataque para conferir.
- `source_object`: quem faz o som (`dog`, `chicken`, `person`, `lion`…). Obrigatório para bicho e voz sem palavra: som de outra espécie, ou sem espécie declarada, é recusado mesmo quando fixado na mão.
- `object_id`: o mesmo contato marcado duas vezes em 80 ms soa uma vez só.
- `side` A ou B (Escolhas): o relatório compara quantidade e volume dos dois lados.
- `silencio: [[início, fim, motivo]]`: pausa de propósito. Sem motivo escrito, conta como vão acidental.

## Estado de cada escolha
| Estado | O que quer dizer | Conta como essencial atendido? |
|---|---|---|
| `matched` | ação, espécie e material conferem | sim |
| `approximate` | falta uma informação ou o material é parecido | só se estiver em `aproximacoes_aceitas` do perfil |
| `missing` | não existe som liberado; fica em silêncio | não; aparece no relatório pelo nome |
| `blocked` | existe, mas falta licença, hash ou permissão | não |

## Música (só no canal com `musica.permitida`)
A cena declara `musica: {asset_id, de_s, trechos, pausas, gags}`. O arquivo precisa ter licença guardada; o núcleo não cria, não repete em laço nem altera a música, só controla o volume: abaixo da fala, um pouco mais alta nos vãos, recuada nas piadas e fora nas `pausas` (com motivo escrito). `--sem-musica` mixa o mesmo episódio sem ela.

## Regras de direção
1. A fala vem antes. Som sobre palavra recua sozinho; se a palavra é o gancho ou a piada, tire o som dali.
2. **Trecho sem fala com ação na tela precisa de som.** Foi o que faltou na xícara do Física.
3. Um som por acontecimento. Corte, legenda e palavra não são acontecimento.
4. Não invente som para fenômeno que não faz som. Se a sonificação ajudar a explicar, a cena diz que é ilustração.
5. Só soa quebrado o que quebra na imagem.
6. Reconstituição histórica é ilustração: nunca apresente como gravação da época.

## O que barra a entrega (saída 1)
Falta som essencial · arquivo trocado ou sumido · eventos ou voz ausentes · imagem diferente da original · pico acima de −1 dBTP · volume fora do alvo · áudio e imagem com durações diferentes. O vídeo reprovado fica com `.reprovado.mp4` no nome. Falta de som de apoio só avisa.

## Acervo e licença
A fonte é `sfx-central/acervo`. Cada som tem ficha com origem, página, licença, autorização comercial, SHA-256 e ataque medido. `python3 acervo/catalogo.py --fabrica <canal>` leva à fábrica só o que ela usa.
- **CC0 e próprios:** podem ficar em qualquer repositório.
- **Mixkit:** pode no vídeo, **não** pode redistribuir o arquivo. Nunca entra no Acontecidos, que é público: lá existe `som/PUBLICO` e o núcleo recusa.
- **Sem ficha de licença:** não toca.
- `confidence` separa o que foi medido, deduzido do título e confirmado por escuta. `reviewer_status: ninguém ouviu` é literal.

## Limites
Os sons foram classificados por nome e medida, não por ouvido humano: `status` diz `nome+medida`. Correlação e volume mostram que o som está lá e na hora; se ele **combina**, só escutando.

## Folga da voz
`folga_voz_dbtp` (Valdo e Física: −3) baixa voz e trilha juntas dentro da conta, e o master devolve o volume. O resultado final não muda; só sobra margem na pista.

## Voltar atrás
`som/perfil.json` → `"modo": "legado"`. O mixador antigo não foi alterado; ganhou só a opção `--pistas`, desligada.

## Trilha aprovada no mixador antigo (1.10.0)

`som/perfil.json → musica.aprovada` guarda a faixa votada pelo dono (`asset_id`, `de_s`, `prova`). Hoje só o Física tem uma. Para usar no próximo episódio, ponha `"trilha": "aprovada"` no `mix.json`; `"trilhaGags": [segundos]` faz a música recuar na piada e `"silencios": [[ini, fim]]` abre pausas. Sem voto, sem licença ou sem o arquivo, o comando para com aviso: nunca troca por outra música. Sem a chave, a mixagem sai idêntica à de antes.
