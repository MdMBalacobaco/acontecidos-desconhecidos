# Avaliação de ideias (antes do roteiro)

Compare **duas ou mais** ideias. Dê nota de 0 a 10 com justificativa em cada critério, aponte riscos e escreva o
diagnóstico qualitativo. A soma serve só para comparar ideias entre si: **não é previsão de views** e nunca aprova
sozinha. Se uma ideia recebe 8+ em tudo, a avaliação provavelmente está inflada: aponte o ponto mais fraco.

| id | Critério | Pergunta |
|---|---|---|
| interrupcao | Interrupção | O tema para a rolagem no primeiro segundo (imagem + fala)? |
| curiosidade | Curiosidade | Existe uma pergunta que o espectador precisa responder? |
| identificacao | Identificação | O público se reconhece na situação? |
| originalidade | Originalidade | A abordagem tem algo diferente do que o canal e o nicho já fizeram? |
| clareza | Clareza | Dá para entender a ideia em 2 segundos? |
| retencao | Retenção | Há progressão suficiente (escalada, novas camadas) para sustentar o vídeo? |
| recompensa | Recompensa | O vídeo entrega algo satisfatório ao longo e no fim? |
| surpresa | Surpresa | Existe quebra de expectativa real? |
| compartilhamento | Compartilhamento | Alguém enviaria para outra pessoa? |
| discussao | Discussão | Há motivo real para comentar (escolher, discordar, prever)? |
| conversao | Conversão | Cria interesse pelo canal (série, personagem, próximo caso)? |
| identidade | Identidade | Fortalece a personalidade editorial da fábrica? |
| transmissao_social | **Transmissão social** | O espectador lembra de alguém? A piada funciona enviada sem explicação? Há cena ou frase que provoca marcação espontânea? |

Critérios extras de cada canal ficam em `canal.json` → `criterios_extras` (por exemplo, equilíbrio do dilema na
Fábrica de Escolhas). Alguns têm `alerta_abaixo_de`: abaixo dessa nota, a ferramenta avisa para reformular.

Arquivo: `ideias/avaliacoes/<data>_<assunto>.json` (modelo: `python3 nucleo/tools/avaliacao.py modelo ideia`).
Campos obrigatórios: `ideias[]` (id, titulo, formato do canal.json, notas, riscos, diagnostico), `escolhida`,
`motivo` e `aprendizados_consultados`. Conferência: `python3 nucleo/tools/avaliacao.py ideia <arquivo>`.
