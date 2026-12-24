"""O que cada métrica quer dizer, segundo a fonte oficial, com a data em que foi lida. Views de plataformas diferentes não são a mesma coisa."""
import datetime as dt

CONSULTA = '2026-12-24'
YT = 'https://developers.google.com/youtube/analytics/metrics'
YTH = 'https://developers.google.com/youtube/analytics/revision_history'
YTS = 'https://support.google.com/youtube/answer/9314415'
IG = 'https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights'
TT = 'https://developers.tiktok.com/doc/tiktok-api-v2-video-object'
FB = 'https://developers.facebook.com/docs/graph-api/reference/video/video_insights/'
# (nome, unidade, denominador natural, o que é, fonte, situação da definição)
_ = lambda nome, un, den, oque, fonte, sit='oficial': dict(nome=nome, unidade=un, denominador=den, o_que=oque, fonte=fonte, situacao=sit)
METRICAS = {
 'youtube': {
  'views': _('Visualizações', 'eventos', None, 'vezes que o vídeo começou a tocar, replays inclusive; a regra mudou em 31/03/2025, 27/08/2026 e 16/11/2026', YTH),
  'engaged_views': _('Visualizações intencionais', 'eventos', None, 'passou do primeiro quadro ou a pessoa tocou para ver; não inclui coexibição; é a base da monetização de Shorts', YT),
  'continuaram_pct': _('Continuaram assistindo (%)', '%', 'exibições no feed', 'rótulo do Studio: parte que ficou em vez de deslizar', YTS, 'rótulo do Studio; não achado na documentação consultada'),
  'tempo_medio_s': _('Duração média da visualização', 's', 'visualizações intencionais', 'tempo médio de quem ficou; a API exclui os replays em laço desde 13/12/2021', YT),
  'pct_media': _('Porcentagem visualizada média (%)', '%', 'duração do vídeo', 'média assistida; não é taxa de conclusão', YT),
  'horas': _('Tempo de exibição', 'h', None, 'horas somadas', YT),
  'inscritos': _('Inscritos', 'pessoas', None, 'inscritos ligados ao vídeo; pela API, por vídeo, só a página de exibição', YT),
  'inscritos_perdidos': _('Inscritos perdidos', 'pessoas', None, 'cancelamentos ligados ao vídeo', YT),
  'impressoes_miniatura': _('Impressões de miniaturas', 'eventos', None, 'vezes que a miniatura apareceu; o feed de Shorts não usa miniatura', YTS, 'rótulo do Studio; não achado na documentação consultada'),
  'ctr_pct': _('Taxa de cliques na miniatura (%)', '%', 'impressões de miniaturas', 'cliques sobre impressões de miniatura', YTS, 'rótulo do Studio; não achado na documentação consultada'),
  'espectadores_unicos': _('Espectadores únicos', 'pessoas (estimativa)', None, 'pessoas estimadas que assistiram', YTS, 'rótulo do Studio; não achado na documentação consultada'),
  'alcance_unico': _('Alcance único', 'pessoas (estimativa)', None, 'pessoas estimadas a quem o vídeo chegou', YTS, 'rótulo do Studio; não achado na documentação consultada'),
  'novos_espectadores': _('Novos espectadores', 'pessoas (estimativa)', None, 'primeira vez no canal', YTS, 'rótulo do Studio; não achado na documentação consultada'),
  'recorrentes': _('Espectadores recorrentes', 'pessoas (estimativa)', None, 'já tinham visto o canal', YTS, 'rótulo do Studio; não achado na documentação consultada'),
  'views_por_espectador': _('Média de visualizações por espectador', 'razão', 'espectadores únicos', 'quantas vezes cada pessoa viu', YTS, 'rótulo do Studio; não achado na documentação consultada'),
  'curtidas': _('Marcações "Gostei"', 'eventos', None, 'curtidas', YT),
  'comentarios': _('Comentários', 'eventos', None, 'comentários', YT),
  'compartilhamentos': _('Compartilhamentos', 'eventos', None, 'usos do botão Compartilhar; no Shorts a API tem vindo quase sempre 0: confirmar no Studio', YT)},
 'instagram': {
  'views': _('Views', 'eventos', None, 'vezes que o Reel tocou no Instagram', IG),
  'views_ig_fb': _('Views (IG+FB)', 'eventos', None, 'Instagram e Facebook somados pela própria Meta', IG),
  'alcance': _('Viewers', 'pessoas (estimativa)', None, 'pessoas que viram ao menos uma vez', IG),
  'interacoes': _('Content interactions', 'eventos', None, 'curtidas, salvos, comentários e compartilhamentos, menos os desfeitos', IG),
  'curtidas': _('Likes', 'eventos', None, 'curtidas', IG), 'comentarios': _('Comments', 'eventos', None, 'comentários', IG),
  'compartilhamentos': _('Shares', 'eventos', None, 'compartilhamentos do Reel', IG), 'salvamentos': _('Saves', 'eventos', None, 'vezes salvo', IG),
  'reposts': _('Reposts', 'eventos', None, 'republicações', IG),
  'inscritos': _('Follows', 'pessoas', None, 'seguidores ligados ao Reel segundo a tela da Meta', IG, 'a API não oferece esta métrica para Reels; veio de tabela pronta, sem conferência'),
  'tempo_medio_s': _('Tempo médio assistido', 's', 'reproduções', 'ig_reels_avg_watch_time', IG),
  'pulou_pct': _('Taxa de pular (%)', '%', 'reproduções', 'reels_skip_rate, estimada e em desenvolvimento', IG)},
 'tiktok': {
  'views': _('Views', 'eventos', None, 'view_count', TT), 'curtidas': _('Likes', 'eventos', None, 'like_count', TT), 'comentarios': _('Comments', 'eventos', None, 'comment_count', TT),
  'compartilhamentos': _('Shares', 'eventos', None, 'share_count', TT),
  'tempo_medio_s': _('Tempo médio', 's', 'views', 'só no TikTok Studio; a API pública de vídeo não tem', TT, 'depende de exportação'), 'pct_media': _('Média assistida (%)', '%', 'duração', 'só no TikTok Studio', TT, 'depende de exportação')},
 'facebook': {
  'views': _('Reproduções sem replay', 'eventos', None, 'blue_reels_play_count: começou a tocar, replays fora', FB), 'views_com_replay': _('Reproduções com replay', 'eventos', None, 'fb_reels_total_plays', FB),
  'alcance': _('Pessoas alcançadas', 'pessoas (estimativa)', None, 'post_impressions_unique', FB), 'tempo_medio_s': _('Tempo médio', 's', 'reproduções', 'post_video_avg_time_watched, replays inclusive', FB),
  'inscritos': _('Seguidores', 'pessoas', None, 'post_video_followers', FB)}}
VERSOES = {('youtube', 'views'): [('0001-01-01', 'antes-2025-03-31'), ('2025-03-31', '2025-03-31'), ('2026-08-27', '2026-08-27'), ('2026-11-16', '2026-11-16-coexibicao')],
           ('youtube', 'horas'): [('0001-01-01', 'anterior'), ('2026-11-16', '2026-11-16-coexibicao')]}
CURVA = {'youtube': ('youtube.retencao_absoluta.v1', 'audienceWatchRatio: público no ponto sobre as visualizações; passa de 100% quando um trecho é revisto ou o vídeo repete em laço')}


def dia(x): return x.date() if isinstance(x, dt.datetime) else x if isinstance(x, dt.date) else dt.date.fromisoformat(str(x)[:10])


def definicao(plataforma, metrica, ini, fim):
    """(id, mudou). Se a regra mudou no meio do intervalo, o id diz "misto": não se compara com um período inteiro."""
    vs = VERSOES.get((plataforma, metrica))
    if not vs: return f'{plataforma}.{metrica}.v1', False
    ach = lambda d: [v for q, v in vs if q <= d.isoformat()][-1]
    a, b = ach(dia(ini)), ach(dia(fim)); return (f'{plataforma}.{metrica}.{b}', False) if a == b else (f'{plataforma}.{metrica}.misto-{a}/{b}', True)


def dicionario():
    """DICIONARIO_METRICAS.md sai daqui: o documento nunca diz uma coisa e o código outra."""
    n = dict(youtube='YouTube', instagram='Instagram', tiktok='TikTok', facebook='Facebook'); o = ['# Dicionário de métricas', '', f'Gerado por `perf.py dicionario`. Páginas oficiais lidas em {CONSULTA}. Números de plataformas diferentes não se somam nem se comparam: cada uma conta visualização do seu jeito.', '']
    for p, ms in METRICAS.items():
        o += [f'## {n.get(p, p)}', '', '| Campo | Nome | Unidade | Dividido por | O que é | Situação |', '|---|---|---|---|---|---|']
        o += [f"| `{k}` | {x['nome']} | {x['unidade']} | {x['denominador'] or '-'} | {x['o_que']} ([fonte]({x['fonte']})) | {x['situacao']} |" for k, x in ms.items()] + ['']
    o += ['## Quando a regra mudou', '', '| Plataforma | Métrica | A partir de | Versão |', '|---|---|---|---|'] + [f'| {n.get(p, p)} | `{m}` | {d if d > "0001-01-01" else "início"} | {v} |' for (p, m), vs in VERSOES.items() for d, v in vs]
    o += ['', 'Um número cujo período atravessa uma dessas datas fica marcado como "definição mudou" e não serve para comparar com outro período.', '', '## Curva de retenção', ''] + [f'- {n.get(p, p)}: `{i}`: {t}' for p, (i, t) in CURVA.items()]
    return '\n'.join(o + ['', '## Contas feitas aqui', '', '- "Por mil": número dividido pelas visualizações da mesma data, vezes mil. Sem um dos dois, ou com zero visualizações, fica vazio.', '- Vazio não é zero. Vazio quer dizer que ninguém coletou.', '- Janelas: 24 h (tolerância de 6 h), 72 h (12 h), 7 dias (24 h). Fora disso, vazio.', '- Seguidores por vídeo só quando a plataforma diz. O crescimento diário da conta nunca é repartido entre vídeos.'])
