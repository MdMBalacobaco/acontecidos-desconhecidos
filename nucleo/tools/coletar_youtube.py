#!/usr/bin/env python3
"""Coleta diária de métricas do YouTube do canal (só leitura; nunca publica, edita nem apaga nada).

  python3 nucleo/tools/coletar_youtube.py [--saida metricas/youtube] [--sem-comentarios]

Credenciais: as mesmas do publicador. Lê `<prefixo>YT_CLIENT_ID/_SECRET/_REFRESH_TOKEN` do ambiente ou, no GitHub
Actions, o JSON de SEGREDOS (toJSON(secrets)), achando os nomes pelo canal.json/segredos_yt.py.

O que cada escopo libera (o token diz quais tem; nada é pedido além do que já foi autorizado):
  youtube.readonly          inscritos do canal, views/curtidas/comentários por vídeo, texto dos comentários
  yt-analytics.readonly     retenção média, tempo assistido, inscritos ganhos por vídeo, views de Shorts em 90 dias
Sem um escopo, a parte correspondente fica marcada como "indisponível" e a execução termina sem erro.
Sem youtube.readonly nada é gravado (estado=sem_leitura). Em repositório público (canal.json "publico": true) o Analytics
não é coletado nem gravado, e comentários ficam só como contagens.

Vídeos publicados à mão sem ID: metricas/youtube_ids.json = {"id interno": "id do YouTube"} tem prioridade.

Grava em <saida>/: canal.json, videos.json, historico.jsonl, comentarios/<id>.json.
Só dados do YouTube. Nada do Instagram entra aqui (e o progresso no YPP usa só estes números).
"""
import argparse, datetime as dt, hashlib, json, os, re, sys, unicodedata, urllib.error, urllib.parse, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import canal as C  # noqa: E402
import publicacao as P  # noqa: E402


def _ler_json(p):
    with open(p, encoding='utf-8') as f: return json.load(f)

URL = {'token': os.environ.get('NUCLEO_GOOGLE_TOKEN', 'https://oauth2.googleapis.com/token'),
       'tokeninfo': os.environ.get('NUCLEO_GOOGLE_TOKENINFO', 'https://oauth2.googleapis.com/tokeninfo'),
       'data': os.environ.get('NUCLEO_YT_DATA', 'https://www.googleapis.com/youtube/v3'),
       'analytics': os.environ.get('NUCLEO_YT_ANALYTICS', 'https://youtubeanalytics.googleapis.com/v2/reports')}
ESC_LEITURA = {'https://www.googleapis.com/auth/youtube.readonly', 'https://www.googleapis.com/auth/youtube',
               'https://www.googleapis.com/auth/youtube.force-ssl'}
ESC_ANALYTICS = {'https://www.googleapis.com/auth/yt-analytics.readonly'}


class ErroColeta(Exception):
    pass


def http(metodo, url, params=None, form=None, token=None):
    """Devolve (status, json). Erros HTTP voltam como status + corpo, para quem chamou decidir."""
    if params: url += ('&' if '?' in url else '?') + urllib.parse.urlencode(params)
    dados = urllib.parse.urlencode(form).encode() if form else None
    req = urllib.request.Request(url, data=dados, method=metodo)
    if token: req.add_header('Authorization', f'Bearer {token}')
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status, json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        try: corpo = json.loads(e.read() or b'{}')
        except ValueError: corpo = {}
        return e.code, corpo


def credenciais(cfg, raiz):
    yt = cfg.get('youtube', {}); pre = yt.get('prefixo_env', '')
    env = {k: os.environ.get(f'{pre}YT_{k.upper()}', '').strip() for k in ('client_id', 'client_secret', 'refresh_token')}
    if all(env.values()): return env
    seg = json.loads(os.environ.get('SEGREDOS') or '{}')
    nomes = {}
    sp = os.path.join(raiz, '.github', 'scripts', 'segredos_yt.py')
    if os.path.exists(sp) and seg:
        import importlib.util
        spec = importlib.util.spec_from_file_location('segredos_yt', sp); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        nomes, _ = m.detectar(seg, yt.get('dicas', []))
    if yt.get('segredo_refresh_token') in seg: nomes['refresh_token'] = yt['segredo_refresh_token']
    for k, n in (yt.get('segredos') or {}).items():
        if n in seg: nomes[k] = n
    cred = {k: env[k] or (seg.get(nomes.get(k), '') or '').strip() for k in env}
    faltam = [k for k, v in cred.items() if not v]
    if faltam: raise ErroColeta(f'credenciais do YouTube ausentes: {", ".join(faltam)} (segredos do repositório)')
    return cred


def token_de_acesso(cred):
    st, r = http('POST', URL['token'], form=dict(cred, grant_type='refresh_token'))
    if st != 200 or 'access_token' not in r:
        raise ErroColeta(f'não renovou o token do Google (HTTP {st}: {r.get("error", "")} {r.get("error_description", "")})'.strip())
    return r['access_token']


def escopos(tok):
    st, r = http('GET', URL['tokeninfo'], params={'access_token': tok})
    return set((r.get('scope') or '').split()) if st == 200 else set()


def _dur(iso):
    m = re.fullmatch(r'P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', iso or '')
    if not m: return None
    d, h, mi, s = (int(x or 0) for x in m.groups())
    return d * 86400 + h * 3600 + mi * 60 + s


def _norm(t):
    t = unicodedata.normalize('NFKD', t or '')
    return re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in t if not unicodedata.combining(c)).lower()).strip()


def dados_canal(tok):
    st, r = http('GET', URL['data'] + '/channels', params={'part': 'snippet,statistics,contentDetails', 'mine': 'true'}, token=tok)
    if st != 200 or not r.get('items'): raise ErroColeta(f'channels.list falhou (HTTP {st}: {json.dumps(r)[:200]})')
    it = r['items'][0]; s = it.get('statistics', {})
    return {'id': it['id'], 'titulo': it['snippet']['title'],
            'inscritos': None if s.get('hiddenSubscriberCount') else int(s.get('subscriberCount', 0)),
            'views_total': int(s.get('viewCount', 0)), 'videos': int(s.get('videoCount', 0)),
            'uploads': it['contentDetails']['relatedPlaylists']['uploads']}


def lista_uploads(tok, playlist):
    ids, pagina = [], None
    while True:
        p = {'part': 'contentDetails', 'playlistId': playlist, 'maxResults': 50}
        if pagina: p['pageToken'] = pagina
        st, r = http('GET', URL['data'] + '/playlistItems', params=p, token=tok)
        if st != 200: raise ErroColeta(f'playlistItems.list falhou (HTTP {st})')
        ids += [x['contentDetails']['videoId'] for x in r.get('items', [])]
        pagina = r.get('nextPageToken')
        if not pagina: return ids


def detalhes(tok, ids):
    out = {}
    for i in range(0, len(ids), 50):
        st, r = http('GET', URL['data'] + '/videos', params={'part': 'snippet,statistics,contentDetails', 'id': ','.join(ids[i:i + 50])}, token=tok)
        if st != 200: raise ErroColeta(f'videos.list falhou (HTTP {st})')
        for v in r.get('items', []):
            s = v.get('statistics', {})
            out[v['id']] = {'titulo': v['snippet']['title'], 'publicado_em': v['snippet']['publishedAt'],
                            'duracao_s': _dur(v['contentDetails'].get('duration')),
                            'views': int(s.get('viewCount', 0)), 'curtidas': int(s.get('likeCount', 0)) if 'likeCount' in s else None,
                            'comentarios': int(s.get('commentCount', 0)) if 'commentCount' in s else None}
    return out


def comentarios(tok, vid, publico):
    st, r = http('GET', URL['data'] + '/commentThreads', token=tok,
                 params={'part': 'snippet', 'videoId': vid, 'maxResults': 100, 'order': 'relevance', 'textFormat': 'plainText'})
    if st != 200:
        e = (r.get('error') or {}) if isinstance(r, dict) else {}
        motivo = ((e.get('errors') or [{}])[0].get('reason') or e.get('status') or '')
        return {'erro': f'HTTP {st}' + (f' ({motivo})' if motivo else '')}
    textos = []
    for x in r.get('items', []):
        s = x['snippet']['topLevelComment']['snippet']
        autor = (s.get('authorChannelId') or {}).get('value') or s.get('authorDisplayName', '')
        textos.append({'texto': s.get('textOriginal') or s.get('textDisplay', ''), 'curtidas': s.get('likeCount', 0),
                       'publicado': s.get('publishedAt', '')[:10], 'respostas': x['snippet'].get('totalReplyCount', 0),
                       # pseudônimo: só serve para contar quem comenta em mais de um vídeo; não identifica a pessoa
                       'autor': hashlib.sha256(('nucleo:' + autor).encode()).hexdigest()[:12]})
    if publico:  # repositório público: não republicar textos de terceiros
        import comentarios as K
        cont = {}
        for t in textos:
            for c in K.classificar(t['texto']): cont[c] = cont.get(c, 0) + 1
        return {'contagens': cont, 'n': len(textos)}
    return {'textos': textos, 'n': len(textos)}


def analytics(tok, hoje):
    """Relatórios do YouTube Analytics. Cada consulta falha sozinha sem derrubar as outras."""
    base = {'ids': 'channel==MINE'}; res = {'disponivel': True, 'erros': []}
    def q(**p):
        st, r = http('GET', URL['analytics'], params=dict(base, **p), token=tok)
        if st != 200:
            res['erros'].append(f'{p.get("metrics")}/{p.get("dimensions", "-")}: HTTP {st} {r.get("error", {}).get("message", "")[:120]}')
            return None
        cols = [c['name'] for c in r.get('columnHeaders', [])]
        return [dict(zip(cols, l)) for l in r.get('rows', [])]
    ini90 = (hoje - dt.timedelta(days=90)).isoformat(); ini365 = (hoje - dt.timedelta(days=365)).isoformat()
    por_video = q(startDate='2020-01-01', endDate=hoje.isoformat(), dimensions='video', sort='-views', maxResults=200,
                  metrics='views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,subscribersLost,shares,likes,comments')
    res['por_video'] = {r['video']: r for r in (por_video or [])}
    tipo90 = q(startDate=ini90, endDate=hoje.isoformat(), dimensions='creatorContentType', metrics='views,estimatedMinutesWatched')
    if tipo90 is not None:
        res['views_90d_por_tipo'] = {r['creatorContentType']: r['views'] for r in tipo90}
        res['shorts_views_90d'] = sum(r['views'] for r in tipo90 if str(r['creatorContentType']).upper() == 'SHORTS')
    tipo365 = q(startDate=ini365, endDate=hoje.isoformat(), dimensions='creatorContentType', metrics='estimatedMinutesWatched')
    if tipo365 is not None:
        res['horas_longos_12m'] = round(sum(r['estimatedMinutesWatched'] for r in tipo365
                                            if str(r['creatorContentType']).upper() not in ('SHORTS', 'STORY')) / 60, 1)
    ins = q(startDate=ini90, endDate=hoje.isoformat(), metrics='subscribersGained,subscribersLost')
    if ins: res['inscritos_90d'] = {'ganhos': ins[0]['subscribersGained'], 'perdidos': ins[0]['subscribersLost']}
    return res


def coletar(raiz, cfg, saida, com_comentarios=True, hoje=None):
    hoje = hoje or dt.date.today(); agora = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    tok = token_de_acesso(credenciais(cfg, raiz)); esc = escopos(tok)
    status = {'coletado_em': agora, 'escopos': sorted(esc), 'leitura': bool(esc & ESC_LEITURA), 'analytics': bool(esc & ESC_ANALYTICS), 'avisos': []}
    if not status['leitura']:
        # nada é gravado: sem leitura não há dado novo, e um arquivo só com o aviso viraria commit diário inútil
        status['avisos'].append('o token não tem youtube.readonly: reautorize o canal (nucleo/AUTORIZAR_GOOGLE.md)')
        return status
    if cfg.get('publico') and status['analytics']:
        # repositório público: retenção, tempo assistido e inscritos por vídeo são dados privados do canal
        status['analytics'] = False; status['analytics_omitido_publico'] = True
    os.makedirs(os.path.join(saida, 'comentarios'), exist_ok=True)
    can = dados_canal(tok); ids = lista_uploads(tok, can.pop('uploads')); vids = detalhes(tok, ids)
    internos = P.videos(cfg, raiz); por_id = {v['youtube_id']: v['id'] for v in internos if v.get('youtube_id')}
    por_titulo = {_norm(v['titulo']): v['id'] for v in internos if v.get('titulo')}
    manual = {y: v for v, y in _le(os.path.join(raiz, 'metricas', 'youtube_ids.json')).items() if not v.startswith('_') and y}
    for yid, v in vids.items():
        v['video'] = manual.get(yid) or por_id.get(yid) or por_titulo.get(_norm(v['titulo']))
        v['mapeado_por'] = 'manual' if yid in manual else 'id' if yid in por_id else ('titulo' if v['video'] else None)
    sem = sorted({v['id'] for v in internos if v['publicado_youtube']} - {v['video'] for v in vids.values() if v['video']})
    status['sem_par'] = sem
    if sem: status['avisos'].append(f'{len(sem)} vídeo(s) publicado(s) sem correspondência no YouTube: {", ".join(sem[:8])}'
                                    ' (preencha metricas/youtube_ids.json: {"id interno": "id do YouTube"})')
    if status['analytics']:
        an = analytics(tok, hoje)
        for yid, r in an.pop('por_video').items():
            if yid in vids: vids[yid]['analytics'] = {k: v for k, v in r.items() if k != 'video'}
        can['analytics'] = an
        status['avisos'] += an['erros']
    elif status.get('analytics_omitido_publico'):
        can['analytics'] = {'disponivel': False, 'motivo': 'repositório público'}
    else:
        can['analytics'] = {'disponivel': False}
        status['avisos'].append('sem yt-analytics.readonly: retenção e inscritos por vídeo indisponíveis (nucleo/AUTORIZAR_GOOGLE.md)')
    if com_comentarios:
        ant = _le(os.path.join(saida, 'videos.json')).get('videos', {}); falhas = {}
        for yid, v in vids.items():
            novo = (v['comentarios'] or 0) != (ant.get(yid, {}).get('comentarios') or 0)
            arq = os.path.join(saida, 'comentarios', f'{yid}.json')
            if os.path.exists(arq) and 'erro' in _le(arq): os.remove(arq)  # arquivo de erro de versão antiga: refazer
            if (v['comentarios'] or 0) > 0 and (novo or not os.path.exists(arq)):
                c = comentarios(tok, yid, cfg.get('publico', False))
                if 'erro' in c:  # erro não vira arquivo (senão pareceria "sem comentários") e é tentado de novo na próxima coleta
                    falhas[yid] = c['erro']; continue
                _grava(os.path.join(saida, 'comentarios', f'{yid}.json'), dict(youtube_id=yid, video=v['video'], coletado_em=agora, **c))
        if falhas:
            motivos = sorted(set(falhas.values()))
            status['comentarios_indisponiveis'] = {'videos': len(falhas), 'motivo': ', '.join(motivos)}
            status['avisos'].append(f'comentários INDISPONÍVEIS em {len(falhas)} vídeo(s): {", ".join(motivos)}. '
                                    'O token provavelmente não tem a permissão que o YouTube exige para listar comentários (nucleo/AUTORIZAR_GOOGLE.md).')
    _grava(os.path.join(saida, 'canal.json'), {'status': status, 'canal': can})
    _grava(os.path.join(saida, 'videos.json'), {'coletado_em': agora, 'videos': vids})
    hist_p = os.path.join(saida, 'historico.jsonl'); ultimo = {}
    if os.path.exists(hist_p):
        with open(hist_p, encoding='utf-8') as f:
            for l in f:
                if l.strip(): r = json.loads(l); ultimo[r['youtube_id']] = {k: v for k, v in r.items() if k not in ('data', 'youtube_id')}
    with open(hist_p, 'a', encoding='utf-8') as f:
        for yid, v in vids.items():
            an = v.get('analytics') or {}
            linha = {'views': v['views'], 'curtidas': v['curtidas'], 'comentarios': v['comentarios'],
                     'inscritos_ganhos': an.get('subscribersGained'), 'pct_media': an.get('averageViewPercentage')}
            if ultimo.get(yid) == linha: continue  # sem mudança desde a última linha: não repete
            f.write(json.dumps(dict({'data': hoje.isoformat(), 'youtube_id': yid}, **linha), ensure_ascii=False) + '\n')
    status.update(videos=len(vids), mapeados=sum(1 for v in vids.values() if v['video']), inscritos=can['inscritos'])
    return status


def _le(p):
    return _ler_json(p) if os.path.exists(p) else {}


def _grava(p, d):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, indent=1); f.write('\n')


def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--saida', default=os.path.join('metricas', 'youtube'))
    ap.add_argument('--sem-comentarios', action='store_true')
    a = ap.parse_args(argv)
    raiz = C.raiz_repo(os.getcwd()); cfg = C.carregar(os.path.join(raiz, 'canal.json'))
    try:
        st = coletar(raiz, cfg, os.path.join(raiz, a.saida), not a.sem_comentarios)
    except ErroColeta as e:
        print(f'::error::{e}' if os.environ.get('GITHUB_ACTIONS') else f'erro: {e}'); return 1
    for x in st['avisos']: print(f'::warning::{x}' if os.environ.get('GITHUB_ACTIONS') else f'aviso: {x}')
    estado = 'sem_leitura' if not st['leitura'] else ('completo' if st['analytics'] and not st.get('sem_par') else 'parcial')
    if os.environ.get('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf-8') as f: f.write(f'estado={estado}\n')
    print(f'estado da coleta: {estado}')
    print(f'escopos: leitura={st["leitura"]} analytics={st["analytics"]} · vídeos: {st.get("videos", 0)} '
          f'(mapeados: {st.get("mapeados", 0)}) · inscritos: {st.get("inscritos")}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
