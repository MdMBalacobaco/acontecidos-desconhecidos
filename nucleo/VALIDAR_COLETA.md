# Validar a coleta com o YouTube Studio

A coleta só conta como validada depois de rodar com as **credenciais reais** do canal e de os números baterem com o
YouTube Studio. Até lá, todo `metricas/RELATORIO.md` sai com o aviso "coleta ainda não conferida" e não lista
candidatos a aprendizado.

## Antes de conferir
1. O canal foi reautorizado com os 3 escopos (`AUTORIZAR_GOOGLE.md`) e o segredo foi substituído.
2. `metricas/youtube_ids.json` tem o ID do YouTube de cada vídeo publicado à mão (ver abaixo).
3. Rode o workflow **Métricas** à mão (Actions → Métricas → Run workflow). O resumo da execução diz o estado:
   `completo`, `parcial` (falta Analytics ou há vídeo sem par) ou `sem_leitura`.

## O que conferir (no mesmo dia da coleta; o Studio atualiza com atraso de até 48 h)
| No relatório / `metricas/youtube/` | No YouTube Studio | Tolerância |
|---|---|---|
| Inscritos (`canal.json`) | Painel do canal → inscritos atuais | igual |
| Views de 3 vídeos (`videos.json`), um antigo, um médio, um recente | Conteúdo → coluna Visualizações | até ~2% (contagem atrasada) |
| % assistida média de 2 vídeos (`videos.json` → `analytics.averageViewPercentage`) | Vídeo → Análises → Engajamento → "Porcentagem média visualizada" | até ~2 pontos |
| Inscritos ganhos de 1 vídeo (`subscribersGained`) | Vídeo → Análises → Público → inscritos | igual ou ±1 |
| Views de Shorts em 90 dias (seção YPP) | Ganhar dinheiro / Análises → filtro Shorts, 90 dias | até ~2% |
| Vídeos sem par (aviso do relatório) | — | nenhum |

Repositório público (Acontecidos): só as 3 primeiras linhas (o Analytics não é gravado lá; ver `DADOS_E_CONFIANCA.md` → Repositório público).

## Registrar a conferência
Se tudo bater, crie `metricas/validacao_coleta.json` (é o que tira o aviso do relatório):
```json
{"conferido_em": "AAAA-MM-DD", "por": "nome de quem conferiu", "itens": ["inscritos", "views de 3 vídeos", "% assistida", "Shorts 90 dias"], "observacoes": ""}
```
Se algo não bater, **não** crie o arquivo: anote a diferença e abra uma correção no `sfx-central`.

## IDs de vídeos publicados à mão (`metricas/youtube_ids.json`)
Formato `{"id interno": "id do YouTube"}` (o trecho depois de `/shorts/`). Chaves que começam com `_` são notas.
Valor vazio = a coleta tenta casar pelo título e, se não achar, o vídeo aparece em "sem par" e o relatório fica PARCIAL.
Para achar o ID: Studio → Conteúdo → passe o mouse no vídeo → "Opções" → "Copiar link de compartilhamento".
