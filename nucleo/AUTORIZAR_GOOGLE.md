# Autorizar a leitura de métricas no Google (uma vez por canal)

O publicador usa um *refresh token* do YouTube guardado nos segredos do GitHub. Para o núcleo ler métricas, esse
token precisa de mais permissões. O novo token **substitui** o atual, por isso ele precisa manter a permissão de
upload, senão a publicação diária para.

| Escopo | Para quê | Hoje |
|---|---|---|
| `https://www.googleapis.com/auth/youtube.upload` | publicar (já usado) | todos os canais |
| `https://www.googleapis.com/auth/youtube.readonly` | inscritos, views/curtidas/comentários por vídeo, textos dos comentários | Escolha e Física |
| `https://www.googleapis.com/auth/yt-analytics.readonly` | retenção, tempo assistido, inscritos por vídeo, views de Shorts em 90 dias | nenhum |

## Passo a passo (por canal, ~10 min, no seu computador)
1. Google Cloud Console → projeto do publicador → **APIs e serviços → Biblioteca** → ative **YouTube Analytics API**
   (a YouTube Data API v3 já está ativa).
2. **Google Auth Platform → Acesso a dados (Escopos)**: adicione `youtube.readonly` e `yt-analytics.readonly`
   (mantenha `youtube.upload`).
3. Abra o OAuth 2.0 Playground (developers.google.com/oauthplayground) → engrenagem → **Use your own OAuth
   credentials** → cole o Client ID e o Client Secret do publicador.
4. Em *Step 1*, digite os **três** escopos separados por espaço:
   `https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly`
   → **Authorize APIs** → entre **com a conta Google dona do canal** (e escolha o canal certo, se houver vários).
   Se aparecer "o Google não verificou este app", é o seu próprio app: **Avançado → continuar**.
5. *Step 2* → **Exchange authorization code for tokens** → copie o **Refresh token**.
6. GitHub → repositório da fábrica → **Settings → Secrets and variables → Actions** → edite o segredo do refresh
   token do YouTube desse canal (mesmo nome de hoje) e cole o novo valor.
7. Rode o workflow **Publicador** em modo simular e depois o workflow **Métricas** (aba Actions → Run workflow).
   O relatório mostra "leitura: sim · analytics: sim" quando deu certo.

| Fábrica | Segredo a substituir |
|---|---|
| Fábrica de Escolhas | o refresh token do YouTube com prefixo/dica FDE ou ESCOLHA |
| Física Sem Juízo | o refresh token do YouTube com prefixo/dica FSJ ou FISICA |
| Sobrevivaldo | `VALDO_YT_REFRESH_TOKEN` |
| Acontecidos Desconhecidos | `AD_YT_REFRESH_TOKEN` |

Cuidados: nunca cole o token em conversa, arquivo ou issue. Se a tela de consentimento do app estiver em modo
"Teste", tokens vencem em 7 dias; o publicador atual já funciona por mais tempo, então o app deve estar em produção.

## Comentários: por que podem aparecer como "indisponíveis"
Listar o texto dos comentários pela API exige, ao que tudo indica, um escopo mais amplo que `youtube.readonly`
(`youtube.force-ssl`, que também permite editar e apagar vídeos e comentários). O núcleo **não pede** esse escopo.
Sem ele, a coleta registra "comentários INDISPONÍVEIS (HTTP 403)" no relatório e no aviso do workflow, em vez de
mostrar "nenhum". O número de comentários por vídeo continua sendo coletado (vem do `readonly`).
Alternativa sem ampliar o token: uma chave de API só de leitura da YouTube Data API (comentários de vídeos públicos
não precisam de OAuth). Isso depende de decisão do dono.
