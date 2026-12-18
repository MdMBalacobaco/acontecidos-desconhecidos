# Origem desta skill

Cópia fixa (sem atualização automática) da skill `watch` do repositório
https://github.com/taoufik123-collab/claude-watch, commit `7711231e4c47e5d4e06bcf5326c4abf5b70ab4a9`
(fork de https://github.com/bradautomates/claude-video, licença MIT, © 2026 Bradley Bonanno; ver `LICENSE` e `AUTHORS.md`).

Auditada em 18/12/2026 antes de entrar aqui: os scripts só chamam `yt-dlp` e `ffmpeg`/`ffprobe` e, se
`GROQ_API_KEY` ou `OPENAI_API_KEY` existir, enviam o áudio para a API de transcrição correspondente.
Não foram copiados: o hook `SessionStart`, o manifesto de plugin, o workflow de release e os testes.

Uso aqui: analisar vídeos de referência (gancho dos 10 primeiros segundos, ritmo de cortes, transcrição) para
alimentar o `roteiro-narrado`. Não substitui o ReelVision, que não lê YouTube; esta skill lê, via yt-dlp.
Ignorar o passo do Obsidian (4.4 e 4.5): não há vault nestes ambientes.
Pré-requisitos: `ffmpeg`, `yt-dlp` e acesso de rede ao site do vídeo.
