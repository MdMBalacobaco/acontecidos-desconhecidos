# Publicador automático — Acontecidos Desconhecidos

Mesmo publicador do `sobrevi-valdo` (só biblioteca padrão do Python), rodando no **GitHub Actions**
(`.github/workflows/publicar.yml`), todo dia às **16:00 de Brasília** (reservas às 16:25 e 16:50, caso o GitHub pule o horário). Publica no máximo 1 vídeo por dia em cada plataforma:
o item mais antigo de `fila/` com data ≤ hoje ainda pendente nela. O resultado (ids, links, erros) é gravado no próprio item.

## Segredos (Settings → Secrets and variables → Actions; nunca no repositório nem no chat)
- YouTube: o client ID, o client secret e o refresh token do canal. Os nomes são achados sozinhos
  (`.github/scripts/segredos_yt.py`): CLIENT_ID / CLIENT_SECRET / REFRESH, preferindo os que têm AD ou ACONTECIDOS no nome.
  O refresh token deve ter os escopos `https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly` (os 3 escopos: publicar, ler métricas e ler retenção; passo a passo em `nucleo/AUTORIZAR_GOOGLE.md`).
- Instagram (desligado por enquanto em `canais.json`): `AD_IG_TOKEN`.

## Modos
- **Verificação** (não publica): todo push que mexe no publicador, o "Run workflow" com *simular* marcado e o horário
  agendado enquanto `canais.json` tiver `"automatico": false`. Confere as chaves e mostra o que sairia.
- **Publicação:** horário agendado com `"automatico": true`, ou "Run workflow" com *simular* desmarcado.
- O relatório de cada execução (sem nenhum valor de segredo) fica em `PUBLICADOR/relatorio_actions.md`.

## Pôr um episódio na fila
```bash
python3 PUBLICADOR/enfileirar.py projetos/ep03-microondas metadados/ep03_descricoes_plataformas.md --data 2026-12-04
git add PUBLICADOR/fila && git commit -m "fila: EP03" && git push -q origin main
```
O mp4 (o mais recente de `projetos/<ep>/out/`) vai para o ramo `video/<data>_acontecidos_<ep>`, apagado depois de publicado.

## Testes (API falsa, nenhuma conta real é tocada)
`python3 PUBLICADOR/teste/testar.py`
