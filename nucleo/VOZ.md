# Direção vocal

Padrão para vídeos novos desde a avaliação da Fase 6: mesma voz de cada canal, com direção por trecho. O caminho antigo continua guardado (veja Voltar atrás).

## Em uma linha
Roteiro → **plano de voz** (`voz.json`) → motor → conferência → **relógio** (`relogio.json`) → cena. A direção vai num campo próprio, **nunca dentro do texto**: o que está no texto é lido em voz alta.

## Passo a passo
Rode na raiz da fábrica.

| Quero | Comando |
|---|---|
| Ver o que está ligado e a cota de hoje | `python3 nucleo/tools/voz.py modo` |
| Conferir fala × cena antes de gastar voz | `voz.py mostrar <plano> [--antes <plano antigo>]` |
| Ver o texto falado e o pedido, sem chamar nada | `voz.py simular <plano>` |
| Gerar (usa o cache; senão gasta 1 pedido) | `voz.py gerar <plano>` |
| Medir fidelidade, volume, ritmo e tom | `voz.py conferir <plano> <voz.wav>` |
| Abrir os trechos mudos e criar o relógio | `voz.py montar <plano> <voz.wav> <pasta>` |
| Fazer à mão no AI Studio, sem API | `voz.py exportar <plano>` e `voz.py importar <plano> <voz.wav>` |
| Saber se o episódio pode ser mixado e publicado | `voz.py situacao <plano>` (saída 3 = não pode) |
| Ver episódios parados e quando tentar de novo | `voz.py pendentes` |
| Juntar uma narração longa feita em blocos | `voz.py juntar <saida.wav> <bloco1.wav> <bloco2.wav> ...` |
| Guardar a decisão de quem ouviu | `voz.py aprovar <plano>` ou `voz.py rejeitar <plano> motivo` |

## Plano de voz
Um item por trecho (`beats`): `id`, `purpose` (hook, setup, explanation, evidence, reaction, revelation, punchline, option, conclusion, cta), `spoken_text`, e só quando muda algo: `style` (inglês, até 90 letras), `emphasis` (até 2), `pace`, `pause_before`/`pause_after` (`curta` ou `longa`).
- **Trecho só de imagem:** `visual_only: true`, `duration_s` e `visual_events`. O silêncio é aberto num ponto que já era silêncio.
- **`av`:** `said`, `seen`, `gag` e `relation` (`complementar`, `reforco_util` com `why`, `redundancia_dispensavel`, `conflito`).
- **Três textos separados:** roteiro, legenda (como se lê) e fala (como se pronuncia). Números, unidades, datas e nomes do `editorial/lexico.json` mudam só a fala.

## Mostrar em vez de narrar
Corte da fala a ação que a cena mostra inteira. **Fica na fala:** fato, número, ressalva, a palavra que faz a piada e a pergunta final. No máximo 2 trechos mudos por vídeo curto, com teste antes. A ferramenta avisa; não obriga.
**Antes de cortar uma ação da fala,** classifique em `av.corte`: essencial, contextual, complementar ou redundante. Essencial ou contextual sem prova visual de quem, ação, objeto e consequência é barrado por `mostrar --antes`.
Prova: entregue `SÓ ÁUDIO` a uma pessoa e `SÓ IMAGEM` a outra. Se nenhuma entende, o corte foi demais.

## Direção que funcionou e que não funcionou
- **Curta e com exceção:** direção só onde a emoção muda. Direção em todas as falas puxou a voz para fora da identidade.
- **"Deadpan" e "low voice" derrubam o tom e o ritmo** (no teste do Valdo: 48 s e 116 Hz; corrigida, a mesma voz deu 38 s e 198 Hz). Prefira dizer o que ele quer: "confused", "caught off guard".
- **Confira o tom:** `editorial/voz.json` guarda a faixa medida nos episódios publicados. Fora dela aparece `[WARN]`: ouça antes de aceitar.

## Narração longa
O limite do motor dá cerca de 5 minutos por pedido (medido até 1 min 55 s). Para mais, gere em blocos com o mesmo perfil e use `juntar`: um ganho fixo por bloco (nunca por frase), pausa igual nas emendas e aviso se o tom mudar mais de 2 semitons entre blocos.

## Relógio
O áudio manda. O tempo vem do reconhecimento local (Parakeet), com confiança por palavra: `alta`, `media` ou `baixa`. Instante que não pode errar se prende a palavra `alta`. O reconhecedor marca o tempo em passos de 0,08 s: é o limite de precisão desta medida.

## Dinheiro, cota e falha
- **Só recurso gratuito.** O teto diário fica em `editorial/voz.json` e é preventivo: quem garante cobrança zero é a conta do Google sem faturamento ligado.
- **Cota gratuita do Google:** textos e áudios podem ser usados para melhorar o produto e revisados por pessoas. Não envie nada privado.
- **Acabou a cota do dia:** o episódio para na hora, sem repetir pedido. O motivo e o horário para tentar de novo ficam em `logs/voz_parada.json`. Ele não pode ser mixado nem publicado até a voz existir, e nenhuma outra voz entra no lugar.
- **Instabilidade do serviço:** até 3 tentativas, com espera de 20 e 40 s; cada uma conta na cota. Depois, para e avisa.
- **Pediu faturamento ou negou acesso:** para e avisa; nada é ativado.
- **Retomar:** rode `voz.py gerar` de novo. O que já está no cache não gasta cota.
- **Voz clonada:** só com autorização escrita da pessoa, registrada em `autorizacao` no perfil.

## Motores
| Motor | Situação | Licença ou preço | Observação |
|---|---|---|---|
| Gemini 3.8 Flash TTS | testado | cota gratuita | mesmas vozes do canal; direção por trecho; sem semente e sem marcas de tempo |
| Gemini 2.5 Flash Preview TTS | em produção | cota gratuita | a documentação oficial prevê desligamento a partir de 30/01/2027 |
| Kokoro | testado | Apache-2.0 | reserva rápida; sem direção |
| Piper | testado | licença por voz; motor GPL | o mais leve; sem direção |
| Qwen3-TTS | testado | Apache-2.0 | lento sem placa de vídeo; voz criada por descrição |
| Chatterbox | testado | MIT | lento sem placa de vídeo; inventou palavras em vários trechos; marca d'água não se remove |
| Azure Neural | **não testado** | F0 gratuito com conta | só o adaptador; precisa de credencial |
| Google Chirp 3 HD | **não testado** | exige faturamento | fora até haver autorização |

## Voltar atrás
`editorial/voz.json` → `"modo": "anterior"`. O script de narração da fábrica nunca foi alterado.

## Conferir a sincronia no vídeo pronto
`python3 nucleo/tools/sincronia.py <video.mp4> <voz/relogio.json> [--cortes 1.2,3.4] [--json saida.json]`
Ouve o mp4 de novo e procura as trocas de imagem; não confia no plano. Alvo: até 100–150 ms nos pontos de precisão.
O reconhecedor marca o tempo em passos de 80 ms: diferença menor que isso não é mensurável por aqui.

Antes de tudo, `python3 nucleo/tools/quadros.py <video.mp4>`: acusa quadro repetido em faixas ou vazio.
