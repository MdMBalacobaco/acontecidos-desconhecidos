# Dados, confiança e aprendizado

## Níveis de confiança (por grupo: formato, variante, tema)
| n de vídeos maduros | Nível | Como usar |
|---|---|---|
| 1–2 | anedótica | só hipótese; nunca muda regra |
| 3–4 | muito baixa | vale repetir o teste |
| 5–9 | baixa (leitura inicial) | ajuste de proporções, nunca abandono definitivo |
| 10–19 | moderada | pode virar orientação, revisável |
| 20+ | razoável (ainda não é prova) | regra do canal, revisável com dados novos |

- **Sinal**: a mediana do grupo comparada com a faixa típica do próprio canal (quartis 1 e 3 dos vídeos maduros).
  Dentro da faixa = ruído, mesmo que a média pareça maior.
- Um vídeo isolado (ex.: EP04 da Fábrica de Escolhas) é evidência anedótica: inspira hipótese, não define estratégia.
- Correlação não é causa. Registre a hipótese antes de olhar o resultado e mude **uma variável por vez**.
- Vídeos com menos de 3 dias ficam fora das comparações (ainda estão ganhando views).

## Indicadores de diagnóstico já observados (dez/2026)
| Observação | n | Confiança | Uso |
|---|---|---|---|
| A maior perda de público fica entre ~5 e ~25 s, não na abertura | 17 Shorts, 4 canais | baixa | orienta rehook; testar |
| Mais palavras por segundo ↔ menor retenção aos 10 s (correlação negativa moderada) | 16 Shorts, canais misturados | baixa | o lint avisa; nunca bloqueia |
| Marcadores heurísticos do lint não previram retenção | 17 | baixa | o lint só bloqueia com tags |

Os valores exatos (coeficientes, curvas, medianas de retenção por canal) ficam só no `sfx-central`, em `analises/`,
porque o núcleo também é copiado para um repositório público.

## Separação de fontes
- Progresso no YPP: **só YouTube**, por canal. Inscritos e views do Instagram nunca entram nessa conta.
- Instagram, TikTok e Facebook têm análises próprias e não se somam aos números do YouTube.

## APRENDIZADOS.md (em cada fábrica)
Cada linha: data · aprendizado · evidência (vídeos, n, métrica) · nível de confiança · o que muda na prática.
Só entra o que alguém revisou a partir de `metricas/RELATORIO.md` (seção "Candidatos a aprendizado").
Aprendizado com confiança baixa ou menor fica marcado como provisório e é revisto a cada novo lote de dados.

## Repositório público (`"publico": true` no canal.json)
O que é gravado em `metricas/` num repositório público é visível para qualquer pessoa. Por isso:
- **Gravado:** só o que o próprio YouTube já mostra publicamente: título, data, duração, views, curtidas, número de
  comentários de cada vídeo e inscritos do canal; e a contagem de comentários por categoria (sugestão, pergunta...).
- **Nunca gravado:** dados do YouTube Analytics (retenção, % assistida, tempo assistido, inscritos ganhos por vídeo,
  views de Shorts em 90 dias), texto de comentários, nome, canal ou qualquer identificador (nem embaralhado) de quem comentou.
- Sem o Analytics, o relatório de um repositório público fica sempre **parcial**. **Regra do dono (21/12/2026):** dados de
  Analytics de qualquer canal nunca ficam em repositório público. Se o Analytics for habilitado para um canal de
  repositório público, os dados vão exclusivamente para um ambiente privado (ex.: o `sfx-central`), nunca para o repositório do canal.
- Documentos de repositório público trazem só conclusões qualitativas, sem números de retenção, % assistida ou
  inscritos por vídeo de nenhum canal.
