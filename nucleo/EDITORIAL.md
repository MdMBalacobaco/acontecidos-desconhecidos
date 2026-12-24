# Camada editorial (núcleo 1.13.0)

Da ideia ao roteiro final. O código confere o que dá para conferir; quem escreve e quem aprova continuam sendo o roteirista e o dono.
Passar em tudo significa **"pronto para revisão humana"**, nunca "aprovado" nem "vai reter".

## Usar

```
python3 nucleo/tools/editorial.py modo                      # experimental | ativo | anterior
python3 nucleo/tools/editorial.py briefing                  # bíblia do canal + o que está gasto (leia ANTES de escrever)
python3 nucleo/tools/editorial.py ideias -n 12 --semente 7  # sementes combinatórias
python3 nucleo/tools/editorial.py filtrar premissas.json    # repetiu a ideia de algum vídeo?
python3 nucleo/tools/editorial.py modelo > roteiro_editorial.json
python3 nucleo/tools/editorial.py conferir roteiro_editorial.json
python3 nucleo/tools/editorial.py comprimir roteiro_editorial.json   # o que cada fala entrega; o que cortar ou juntar
python3 nucleo/tools/editorial.py diversidade [pasta] [-n 10]        # vícios nos últimos vídeos e no lote
python3 nucleo/tools/editorial.py fontes roteiro_editorial.json      # abre cada página e procura o trecho citado (usa a rede)
python3 nucleo/tools/editorial.py pacote <saida> a.json b.json       # versões sem identificação para o crítico; chave à parte
python3 nucleo/tools/editorial.py liberar roteiro_editorial.json     # portão antes da voz
python3 nucleo/tools/editorial.py exportar roteiro_editorial.json <saida>   # formato que a fábrica já usa
```

## Decisões do dono (1.11.0)

`editorial/decisoes.json` é a única lista de votos da fábrica. Cada linha tem data, tipo, alvo, decisão, prova e, para roteiro e amostra, o hash da versão exata.

```
python3 nucleo/tools/editorial.py decisoes                                                 # ver
python3 nucleo/tools/editorial.py decidir roteiro <id> aprovar --prova "frase do dono"     # registrar
```

| O dono disse | Vale para | Não vale para |
|---|---|---|
| quero (ideia) | escrever um roteiro | voz, imagem ou publicação |
| não quero (ideia) | arquivar; trocar o nome não reabre | |
| aprovar (roteiro) | aquela versão exata do texto | texto mudado, vídeo ou publicação |
| rejeitar (roteiro) | parar; mudar o texto não desfaz, só outro voto | |
| testar | continuar como candidato | produção |
| sem voto | nada: fica parado | |

- `liberar` e a esteira leem essa lista. Conferência automática verde nunca substitui o voto.
- O programa guarda a prova citada, mas não confirma quem digitou. Quem opera não vota pelo dono.
- Jeito de escrever novo só vira padrão com 4 ou mais, dados pelo dono, em ciência, identidade, viabilidade e progressão. Média não compensa.

## Antes do roteiro (1.10.0)

O texto continua sendo escrito pelo Claude, com você na conversa. Estes comandos só organizam, conferem e bloqueiam. Rode na raiz da fábrica.

| Passo | Comando | Sai |
|---|---|---|
| 1. Ver o que está gasto | `editorial.py auditar` | repetições dos últimos 10 vídeos e estado do banco |
| 2. Escolher a ideia | `editorial.py banco -n 10` | `ideias/banco.json` por nota, com risco e vizinhos |
| 3. Checar se já foi feita | `editorial.py parecidas <id>` | livre, atenção, revisar ou duplicata, e em que eixo |
| 4. Fechar o brief | `editorial.py brief <id> --criar` e depois `brief <id>` | três aberturas, duas estruturas, cadeia de causas |
| 5. Escrever e criticar | roteiro em `roteiros_propostos/…/roteiro_editorial.json` | até 3 ciclos, citando o trecho que mudou |
| 6. Conferir | `editorial.py validar <id> --gravar` | blocker, warning, info, com a fala e o motivo |
| 7. Esperar o voto | `editorial.py mover <id> approved --por dono --prova "…"` | só o dono aprova |
| 8. Entregar | `editorial.py entregar <id> <pasta>` | voz, beats, dossiê e formato da fábrica; não chama serviço |

- **Perfil** (`editorial/perfil.json`): estruturas, ritmo de fala medido, acervo que existe, eixos que não podem ficar abaixo de 3 e séries. Uma série com `ativa: false` não passa por `liberar` nem gera arquivo de produção.
- **Portões**: fato sem fonte lida, promessa sem entrega, cópia, cena cara sem plano B, escolha dominada e título com número que o vídeo não diz. Nota alta não compensa nenhum deles.
- **Exceção**: um aviso pode ser aceito com `"excecoes": {"codigo": "motivo com 20 letras ou mais"}`. Bloqueio não tem exceção.
- **Notas**: são do mesmo modelo que escreveu. Servem para ordenar e achar ponto fraco, não para dizer que ficou bom.

## Etapas

| Etapa | Entra | Sai | Quem faz | Aprova quando |
|---|---|---|---|---|
| Idea Engine | ingredientes da bíblia | sementes (contexto + elemento + regra + consequência + operador) | código | não aprova: é matéria-prima |
| Filtro de originalidade | premissas em 6 campos | cópia / alerta / parecido / continuidade / ok, com o tipo e o motivo | código | nenhuma cópia; alerta lido e, se for o caso, justificado |
| Adequação ao canal | bíblia | família, estrutura | roteirista | formato existe no `canal.json`; bíblia lida na versão atual |
| Planejador narrativo | premissa | linhas com `depende_de` | roteirista | 60%+ dos beats são "mas/então"; quase nada pode ser cortado |
| Hook Lab | premissa | 1 gancho + 2 descartados com motivo | roteirista | mecanismos diferentes; a pergunta do gancho tem resposta marcada |
| Roteiro | plano | falas + imagem + emoção | roteirista | dentro do tempo |
| Compressão | falas com `contribui` | falas a cortar ou juntar, densidade | roteirista + código | nenhuma fala sem contribuição; reescrita até 10% da duração da original, ou exceção explicada |
| Autocrítica | roteiro | 6 passadas registradas + ponto mais fraco | roteirista | pelo menos uma passada mudou algo; pode reprovar todas as versões |
| Crítico separado | só as falas, sob código, e a rubrica | notas, preferida, defeito de cada versão | outra pessoa ou outra sessão, sem as justificativas do autor | não aprova: pode preferir a antiga |
| Fato e lógica | blocos do canal | cálculo, fonte ou dilema conferido | código + roteirista | unidade, número falado, fonte e equilíbrio batem |
| Viabilidade visual | `visual_novo` | itens a construir | código | elenco fixo em cena, dentro do limite |
| Roteiro final | tudo | `roteiro_editorial.json` | dono | **revisão humana** |

Uma única escrita cobre as etapas do roteirista. Nenhum comando chama IA nem API.

## O que é de cada canal (`editorial/` na fábrica)

- `biblia.json`: identidade, personagens, regras, humor, clichês, pesos da rubrica, ingredientes. Mudou a bíblia, roteiro em aberto reprova até ser relido.
- `conceitos.json`: a ideia de cada vídeo em 6 campos. Vídeo novo: copie o `conceito` do roteiro.
- `ativacao.json`: `experimental` (vale junto do sistema anterior), `ativo` ou `anterior` (desliga a camada).
- Física: `calculos`. Acontecidos: `fatos`. Fábrica de Escolhas: `dilema`.

## Reprova e só avisa

Reprova: texto copiado de vídeo anterior, beats soltos, payoff cedo demais, número sem origem, unidade errada, lenda contada como fato, certeza apoiada só em
enciclopédia, dilema com opção dominante, tempo muito desigual entre as opções, fato sem fonte lida, CTA que serviria para qualquer vídeo, nota sem justificativa, acima do teto de tempo.
Avisa: ideia parecida (temática, conceito, mecanismo, estrutura ou payoff), repetição no contexto dos últimos vídeos, duração da reescrita, causa sem origem declarada, densidade, zonas de atenção, bordão do canal, humor pouco usado no canal, excesso de cenário novo. Zona de atenção é **hipótese**, não regra.

## Regras da 1.3.0

- **Semelhança é alerta.** Só texto quase idêntico bloqueia. Com motivo, declare a exceção em `originalidade`; continuação usa `serie_de`. No Acontecidos, dois fatos
  históricos diferentes não se anulam por serem da mesma categoria.
- **Densidade** = contribuições (no máximo duas por fala; contexto vale meia) ÷ segundos. Serve para comparar versões do mesmo tema. Não é meta: uma pausa boa derruba o número.
- **CTA é escolha**: `explicito`, `implicito`, `pergunta` ou `sem_cta`, com `por_que`. Se o payoff já encerra, não peça nada.
- **Fonte** precisa de `consulta`: data, situação (`lida`, `resultado_de_busca`, `inacessivel`) e trecho copiado. Só `lida` sustenta um fato. Sem ela, reformule ou tire.
- **Causa** (`porque`, `por isso`, `foi a gota`) precisa de `causa: "fonte"`; se for dedução nossa, `"inferencia"` e ressalva na fala.
- **Diversidade** compara com os últimos vídeos e aponta também a fórmula **nova**. Não existe lista de palavras proibidas, e trocar um bordão por outro aparece.

## Produção (1.4.0, camada ativa nas quatro fábricas)

- `liberar` bloqueia a voz enquanto faltar: texto aprovado (`revisao_humana: "aprovada"`) ou `validacao: {por, em, resultado}` em algum item de `fatos`, `dados` ou `calculos`.
  Aprovar o lote não valida os fatos: isso é feito um por um, perto da produção.
- Conta com `hipotese` é **estimativa teórica**. A fala diz "uns", "daria", "pela conta"; nunca "testamos" ou "ficou provado".
- `papeis` aceita "nome: função". A mesma função no mesmo personagem em mais de 40% da janela aparece em `diversidade`.
- A versão curta pode vencer, e nenhuma técnica desta página é obrigatória em todo vídeo.

## Limites

- `contribui` é declarado por quem escreve. O código só desmente o que dá para medir (progressão sem ninguém depender, humor sem registro, informação repetida).
- Crítico do mesmo modelo do autor divide gosto e pontos cegos com ele. Reduz a defesa do próprio texto; não vira opinião independente.

- Originalidade depende dos 6 campos escritos com honestidade. Um nome de mecanismo diferente engana o filtro.
- As notas são de quem escreveu. Servem para achar o ponto fraco, não para prever resultado.
- O código não sabe se uma piada tem graça.
- `fontes` confere que o trecho está na página, não que ele prova a afirmação.

## Voltar atrás

`editorial/ativacao.json` → `"modo": "anterior"`. O lint e o checklist de 13 pontos nunca foram removidos. Referências: [REFERENCIAS_EDITORIAL.md](REFERENCIAS_EDITORIAL.md).
