# Esteira de produção (núcleo 1.13.0)

Leva um roteiro aprovado até o pacote pronto, com os mesmos programas que a fábrica já usava. Para sozinha quando precisa do dono, de cota ou de arquivo. **Não publica:** o envio real está desligado e não existe ligação com nenhuma plataforma.

## Usar (na raiz da fábrica)

```
export ESTEIRA_PY=/caminho/do/python      # precisa dos módulos listados em esteira.json
export VOZ_ASR=/caminho/do/modelo         # reconhecedor de fala local
python3 nucleo/tools/esteira.py planejar  <episodio> [--formato previa]
python3 nucleo/tools/esteira.py rodar     <episodio> [--gerar-voz] [--ate <etapa>]
python3 nucleo/tools/esteira.py situacao  [episodio]
python3 nucleo/tools/esteira.py retomar   <episodio>
python3 nucleo/tools/esteira.py cancelar  <episodio> --motivo "..."
python3 nucleo/tools/esteira.py conferir  <episodio>
python3 nucleo/tools/esteira.py aprovar video <episodio> --versao <12 letras> --prova "frase do dono"
python3 nucleo/tools/esteira.py aprovar publicacao <episodio> --destino youtube --quando 2026-12-26T16:00-03:00 --prova "frase do dono"
python3 nucleo/tools/esteira.py pacote    <episodio>
python3 nucleo/tools/esteira.py despachar <episodio> --simular
python3 nucleo/tools/esteira.py historico <episodio>
python3 nucleo/tools/esteira.py avisos | fila | painel <saida.html> [outra fábrica ...]
```

Saída: 0 pronto · 1 bloqueado · 2 uso errado · 3 esperando alguém · 4 dá para tentar de novo.

## Regras

- **Uma ficha por episódio:** `esteira/episodios/<id>.json` diz o roteiro, o plano de voz, o projeto e o texto público. As etapas da fábrica estão em `esteira.json`.
- **Nada roda antes da conferência inicial:** voto do texto, voz igual ao texto aprovado, licenças, disco, programas, formato e canal.
- **Voz nova só com `--gerar-voz`.** Sem cota, o episódio espera. Não há outra voz nem repetição automática.
- **Reaproveitar:** cada etapa tem uma chave feita do que entra nela. Mudou a legenda, refaz a legenda. Mudou a voz, refaz tudo que depende dela.
- **Queda no meio:** `retomar` continua do último pedaço pronto. O que existia na pasta e ia ser sobrescrito vai antes para `.esteira/anteriores`.
- **Dois votos diferentes:** aprovar o vídeo gera o pacote; autorizar a publicação escolhe conta e horário. Os dois ficam presos ao arquivo exato e caem se ele mudar.
- **Onde o render grava:** `derivados.pasta_render` em `esteira.json` diz a pasta para cada modo de câmera. No Física, câmera `plano` grava em `<id>_camera`.
- **Conferência que quebra conta como reprovada.**
- **Arquivo trazido de fora** (`adotar`) fica marcado como importado e passa pelos mesmos portões de imagem.
- **Estado:** `.esteira/`, fora do git. Apagar `.esteira/cache` só custa refazer. Apagar `.esteira/esteira.db` perde votos de vídeo e histórico: faça cópia antes.

## Fechar o desvio do publicador antigo

**Situação de hoje:** a rotina que publica todo dia não consulta os votos da esteira. Ela pega o próximo da fila antiga. Por isso nenhum episódio da esteira entra nessa fila. A guarda abaixo está escrita e testada com imitações, mas **desligada**: nenhum workflow e nenhum publicador a chama.

**Por que não basta copiar o registro:** a máquina do GitHub nasce vazia a cada execução, sem `.esteira/`. E `--por dono` é só um texto digitado: não prova quem digitou.

**Como ficaria ligada (`nucleo/esteira/guarda.py`):**

1. **Licença.** Um arquivo por vídeo e destino, com o hash completo do vídeo e dos textos, plataforma, conta e validade. Mudou um byte, a licença não vale.
2. **Prova de autoria.** Um verificador separado diz quem autorizou. Sem ele, a guarda recusa tudo, que é o padrão. Caminhos possíveis: um workflow manual que o dono dispara logado no GitHub e que grava o usuário que o próprio GitHub autenticou; ou uma assinatura com chave que nunca fica na máquina que publica.
3. **Livro de envios.** Antes de enviar, cria um registro exclusivo. Dois processos não começam o mesmo envio. No GitHub, criar uma referência git faz o mesmo papel, porque o servidor recusa a segunda. Essa versão remota **não foi escrita**.
4. **Conferir antes de repetir.** Se a máquina cair depois de enviar, o registro fica em dúvida. A próxima execução pergunta à plataforma. "Não sei" não libera novo envio.
5. **Onde guardar.** Licenças e livro ficam no `sfx-central`, que é privado. O Acontecidos é público e só receberia o resultado: pode ou não pode.

**Para ligar, na ordem:** o dono confirma as contas; escolhe a prova de autoria; a versão remota do livro é escrita e testada num repositório de teste; um canal roda uma semana só registrando o que a guarda teria feito; só então ela passa a bloquear. Cada passo pede autorização própria. Para voltar atrás, basta tirar `publicacao.guarda` da configuração.

## Rotina e capacidade

| Comando | Para quê |
|---|---|
| `python3 nucleo/tools/saude.py <pastas>` | começa o dia por aqui: bloqueios, avisos e o que fazer. Não gera nada, não usa rede |
| `python3 nucleo/tools/capacidade.py semana <semana.json>` | o que cabe na semana, em faixa; gargalo, fila e estoque |
| `python3 nucleo/tools/capacidade.py episodio direcao.json --s-por-quadro 0.8` | minutos de máquina e peças que faltam em um episódio |
| `python3 nucleo/tools/tempo.py iniciar <episodio> <etapa> --quem dono` | cronômetro do trabalho de gente; `esperar`, `voltar`, `parar`, `resumo` |
| `python3 nucleo/tools/medir.py -- <comando>` | tempo, processador, memória e disco de qualquer comando |

Lote só com voto em cada roteiro: a fila aceita apenas o que está aprovado, um por um. Etapa sem registro aparece como "não medido".

**Processos do desenho.** `trabalhadores` no `esteira.json` vale para a máquina da nuvem. Em outra máquina, use `ESTEIRA_TRABALHADORES=1` (ou 2) antes do comando e meça:
cada processo ocupa um núcleo e perto de 1 GB. A imagem não muda com o número, então o que já foi desenhado continua valendo.

## Vídeo longo

Contrato em `esteira/longos/<episodio>.json` e uma ficha em `esteira/episodios/` com `"longo"`. Os capítulos passam pelas mesmas etapas dos curtos; o fim junta tudo.

- Um relógio só: quadros inteiros e 48 kHz, contados do começo do vídeo. Nada acumula arredondamento.
- Mudou um capítulo, só ele é refeito, mais a montagem. Caiu no meio, `retomar` continua do último pedaço pronto.
- O que um capítulo deixa (`continuity_out`) tem de ser o que o próximo espera (`continuity_in`), ou estar em `transition_policy.muda`.
- O som é somado uma vez, com um ganho só no fim: capítulo calmo continua calmo.
- `FRONTEIRAS` confere estalo, quadro repetido, falta de quadro e volume da voz em cada emenda.
- Contrato com `teste_tecnico` prova a montagem e nunca chega à aprovação.

## Conta do canal

`esteira.json` sai com a conta "A CONFIRMAR". Enquanto estiver assim, `aprovar publicacao` recusa. O dono precisa confirmar o identificador do canal.

## Mexer na esteira

Fonte: `sfx-central/nucleo`. Testes: `nucleo/tests/test_esteira.py`, `test_longo.py` e `test_rotina.py`. Para voltar atrás, apague `esteira.json`, `esteira/` e `.esteira/`: nenhum programa antigo depende deles.
