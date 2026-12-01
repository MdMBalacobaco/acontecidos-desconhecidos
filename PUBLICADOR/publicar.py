#!/usr/bin/env python3
"""Publicador automático de Shorts/Reels: YouTube (Data API v3) e Instagram (API com login do Instagram).

Roda todo dia no GitHub Actions (.github/workflows/publicar.yml). Para cada canal de canais.json e cada plataforma,
publica no máximo UM vídeo por dia: o item mais antigo da fila (fila/*.json) com data <= hoje (horário de Brasília)
ainda pendente nessa plataforma. O estado (ids, links, erros) é gravado de volta no próprio item da fila.

Só biblioteca padrão do Python. Credenciais chegam pela variável SEGREDOS (JSON com os segredos do repositório).
Uso: python3 publicar.py --videos <pasta com os mp4> [--simular] [--renovar-instagram <arquivo de saída>]
"""
import argparse, datetime as dt, glob, json, os, subprocess, sys, time, urllib.error, urllib.parse, urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
URL = {  # sobrescrevíveis por variável de ambiente (usado pelos testes com servidor falso)
    'google_token': os.environ.get('PUB_GOOGLE_TOKEN', 'https://oauth2.googleapis.com/token'),
    'yt_upload': os.environ.get('PUB_YT_UPLOAD', 'https://www.googleapis.com/upload/youtube/v3/videos'),
    'ig_graph': os.environ.get('PUB_IG_GRAPH', 'https://graph.instagram.com'),
    'yt_canal': os.environ.get('PUB_YT_CANAL', 'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true'),
}
ESPERA = float(os.environ.get('PUB_ESPERA', '10'))  # segundos entre consultas de processamento do Instagram


class ErroAPI(Exception):
    def __init__(self, msg, status=None, temporario=False):
        super().__init__(msg); self.status = status; self.temporario = temporario


def log(*a):
    print(*a, flush=True)


def mascarar(valor):
    if valor and os.environ.get('GITHUB_ACTIONS'):
        print(f'::add-mask::{valor}', flush=True)


def http(metodo, url, *, form=None, json_=None, cab=None, corpo=None, tentativas=3, aceitar=(), timeout=900):
    """Requisição com nova tentativa para falhas temporárias (rede, 429, 5xx). Nunca imprime a query (pode ter token).
    Devolve (status, cabeçalhos, corpo decodificado). Status listados em `aceitar` voltam sem exceção."""
    cab = dict(cab or {})
    if form is not None:
        corpo = urllib.parse.urlencode(form).encode(); cab.setdefault('Content-Type', 'application/x-www-form-urlencoded')
    elif json_ is not None:
        corpo = json.dumps(json_).encode(); cab.setdefault('Content-Type', 'application/json; charset=UTF-8')
    alvo, pos = url.split('?')[0], cab.pop('_pos', 0)
    for t in range(1, tentativas + 1):
        if hasattr(corpo, 'seek'): corpo.seek(pos)  # arquivo: recomeça do mesmo ponto a cada tentativa
        req = urllib.request.Request(url, data=corpo, method=metodo, headers=cab)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, dict(r.headers), _decod(r.read())
        except urllib.error.HTTPError as e:
            txt = e.read().decode('utf-8', 'replace')[:800]
            if e.code in aceitar: return e.code, dict(e.headers), _decod(txt.encode())
            temp = e.code == 429 or e.code >= 500
            if not temp or t == tentativas: raise ErroAPI(f'{metodo} {alvo} -> HTTP {e.code}: {txt}', e.code, temp)
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as e:
            if t == tentativas: raise ErroAPI(f'{metodo} {alvo} -> falha de rede: {e}', None, True)
        log(f'    tentativa {t} falhou ({metodo} {alvo}); nova tentativa em {5 * t}s')
        time.sleep(5 * t)


def _decod(b):
    try: return json.loads(b.decode('utf-8'))
    except Exception: return b.decode('utf-8', 'replace')


# ---------------------------------------------------------------- fila

def hoje_brasilia():
    try:
        from zoneinfo import ZoneInfo
        return dt.datetime.now(ZoneInfo('America/Sao_Paulo')).date()
    except Exception:
        return (dt.datetime.utcnow() - dt.timedelta(hours=3)).date()


def carregar_fila(pasta):
    itens = []
    for p in sorted(glob.glob(os.path.join(pasta, '*.json'))):
        with open(p, encoding='utf-8') as f: it = json.load(f)
        it['_arquivo'] = p; itens.append(it)
    return itens


def salvar_item(it):
    dados = {k: v for k, v in it.items() if not k.startswith('_')}
    with open(it['_arquivo'], 'w', encoding='utf-8') as f:
        json.dump(dados, f, ensure_ascii=False, indent=1); f.write('\n')


def estado(it, plat):
    return it.setdefault('publicado', {}).setdefault(plat, {})


def data_brasilia(iso):
    return (dt.datetime.fromisoformat(iso).astimezone(dt.timezone.utc) - dt.timedelta(hours=3)).date()


def publicados_hoje(itens, canal, plat, hoje):
    return sum(1 for i in itens if i['canal'] == canal and estado(i, plat).get('status') == 'ok' and estado(i, plat).get('em')
               and data_brasilia(estado(i, plat)['em']) == hoje)


def escolher(itens, canal, plat, hoje):
    """Item mais antigo do canal, com data <= hoje, ainda não publicado nessa plataforma."""
    cand = [i for i in itens if i['canal'] == canal and plat in i.get('plataformas', ['youtube', 'instagram'])
            and dt.date.fromisoformat(i['data']) <= hoje and estado(i, plat).get('status') != 'ok']
    return min(cand, key=lambda i: (i['data'], i['_arquivo']), default=None)


def hashtags_txt(it):
    return ' '.join(h if h.startswith('#') else '#' + h for h in it.get('hashtags', []))


def textos_youtube(it):
    yt = it.get('youtube', {})
    titulo = yt.get('titulo', it['titulo']).strip()
    desc = yt.get('descricao', (it.get('descricao', '').strip() + '\n\n' + hashtags_txt(it)).strip())
    return titulo, desc


def legenda_instagram(it):
    ig = it.get('instagram', {})
    if 'legenda' in ig: return ig['legenda']
    titulo = it['titulo'].replace('#shorts', '').replace('#Shorts', '').strip()
    return f"{titulo}\n\n{it.get('descricao', '').strip()}\n\n{hashtags_txt(it)}".strip()


def obter_video(it, pasta_videos):
    """Baixa só o mp4 deste item, do seu ramo próprio (video/...), se ainda não estiver na pasta."""
    destino = os.path.join(pasta_videos, it.get('video', ''))
    if os.path.isfile(destino) or not it.get('ramo'): return
    try:
        subprocess.run(['git', 'fetch', '-q', '--depth=1', 'origin', f"refs/heads/{it['ramo']}"], check=True, capture_output=True, timeout=600)
        with open(destino + '.parcial', 'wb') as f:
            subprocess.run(['git', 'cat-file', 'blob', f"FETCH_HEAD:{it['video']}"], stdout=f, check=True, timeout=600)
        os.replace(destino + '.parcial', destino)
    except Exception as e:
        log(f"    não consegui baixar {it['video']} do ramo {it['ramo']}: {getattr(e, 'stderr', '') or e}")


def validar(it, pasta_videos):
    erros = []
    for k in ('canal', 'data', 'video', 'titulo'):
        if not it.get(k): erros.append(f'campo obrigatório ausente: {k}')
    try: dt.date.fromisoformat(it.get('data', ''))
    except ValueError: erros.append(f"data inválida: {it.get('data')!r} (use AAAA-MM-DD)")
    if it.get('titulo'):
        t, d = textos_youtube(it)
        if len(t) > 100: erros.append(f'título do YouTube com {len(t)} caracteres (máx. 100)')
        if '<' in t + d or '>' in t + d: erros.append('YouTube não aceita < ou > no título/descrição')
        if len(d.encode('utf-8')) > 5000: erros.append('descrição do YouTube passa de 5000 bytes')
        leg = legenda_instagram(it)
        if len(leg) > 2200: erros.append(f'legenda do Instagram com {len(leg)} caracteres (máx. 2200)')
        if leg.count('#') > 30: erros.append('legenda do Instagram com mais de 30 hashtags')
    if it.get('video') and not os.path.isfile(os.path.join(pasta_videos, it['video'])):
        erros.append(f"vídeo não encontrado: {it['video']} (ramo {it.get('ramo', '?')})")
    return erros


# ---------------------------------------------------------------- YouTube

def yt_nomes(cfg, seg):
    """Nomes dos segredos do YouTube: os de canais.json; se algum não existir no repositório, procura pelo nome
    (CLIENT_ID / CLIENT_SECRET / REFRESH, preferindo a sigla do canal) com .github/scripts/segredos_yt.py."""
    nomes = {'client_id': cfg.get('segredo_client_id', 'YT_CLIENT_ID'), 'client_secret': cfg.get('segredo_client_secret', 'YT_CLIENT_SECRET'),
             'refresh_token': cfg.get('segredo_refresh_token', 'YT_REFRESH_TOKEN')}
    if all(seg.get(n) for n in nomes.values()): return nomes
    sys.path.insert(0, os.path.join(AQUI, '..', '.github', 'scripts'))
    from segredos_yt import detectar
    achados, _ = detectar(seg, cfg.get('dicas', []))
    return {t: (n if seg.get(n) else achados.get(t, n)) for t, n in nomes.items()}


def yt_token(cfg, seg):
    n = yt_nomes(cfg, seg)
    cid, csec, rt = (seg.get(n[k], '').strip() for k in ('client_id', 'client_secret', 'refresh_token'))
    _, _, r = http('POST', URL['google_token'], form={'client_id': cid, 'client_secret': csec, 'refresh_token': rt, 'grant_type': 'refresh_token'})
    if not isinstance(r, dict) or 'access_token' not in r: raise ErroAPI(f'token do Google sem access_token: {str(r)[:200]}')
    mascarar(r['access_token']); return r['access_token']


def yt_publicar(it, cfg, seg, pasta_videos):
    token = yt_token(cfg, seg)
    caminho = os.path.join(pasta_videos, it['video']); tam = os.path.getsize(caminho)
    titulo, desc = textos_youtube(it)
    priv = it.get('youtube', {}).get('privacidade', cfg.get('privacidade', 'public'))
    meta = {'snippet': {'title': titulo, 'description': desc, 'tags': [h.lstrip('#') for h in it.get('hashtags', [])][:30],
                        'categoryId': str(cfg.get('categoria', '23')), 'defaultLanguage': cfg.get('idioma', 'pt-BR'),
                        'defaultAudioLanguage': cfg.get('idioma', 'pt-BR')},
            'status': {'privacyStatus': priv, 'selfDeclaredMadeForKids': bool(cfg.get('feito_para_criancas', False)), 'embeddable': True}}
    auth = {'Authorization': f'Bearer {token}'}
    _, h, _ = http('POST', URL['yt_upload'] + '?uploadType=resumable&part=snippet,status', json_=meta,
                   cab={**auth, 'X-Upload-Content-Length': str(tam), 'X-Upload-Content-Type': 'video/mp4'})
    sessao = h.get('Location') or h.get('location')
    if not sessao: raise ErroAPI('YouTube não devolveu a URL da sessão de envio')
    inicio, video = 0, None
    for t in range(1, 6):  # envio retomável: se cair no meio, pergunta ao YouTube quanto já chegou e continua dali
        try:
            with open(caminho, 'rb') as f:
                f.seek(inicio)
                cab = {**auth, 'Content-Type': 'video/mp4', 'Content-Length': str(tam - inicio), '_pos': inicio}
                if inicio: cab['Content-Range'] = f'bytes {inicio}-{tam - 1}/{tam}'
                _, _, video = http('PUT', sessao, corpo=f, cab=cab, tentativas=1)
            break
        except ErroAPI as e:
            if not e.temporario or t == 5: raise
            st, h2, r2 = http('PUT', sessao, cab={**auth, 'Content-Length': '0', 'Content-Range': f'bytes */{tam}'}, corpo=b'', aceitar=(308,))
            if st in (200, 201): video = r2; break
            rng = h2.get('Range') or h2.get('range')
            inicio = int(rng.split('-')[1]) + 1 if rng else 0
            log(f'    envio interrompido; retomando do byte {inicio}'); time.sleep(5 * t)
    if not isinstance(video, dict) or 'id' not in video: raise ErroAPI(f'resposta inesperada do YouTube: {str(video)[:300]}')
    final = video.get('status', {}).get('privacyStatus', priv)
    r = {'status': 'ok', 'id': video['id'], 'link': f"https://youtube.com/shorts/{video['id']}", 'privacidade': final}
    if final != priv:
        r['aviso'] = (f'pedido "{priv}", mas o YouTube deixou "{final}". Projeto do Google Cloud sem auditoria: '
                      'torne público no YouTube Studio e peça a auditoria (ver PUBLICADOR/LEIA-ME.md).')
    return r


# ---------------------------------------------------------------- Instagram

def ig_fb(cfg, seg):
    """Token de Página do Facebook (EAA…) usa graph.facebook.com; o do login do Instagram (IGAA…), graph.instagram.com."""
    cfg['_fb'] = (seg.get(cfg['segredo_token']) or '').strip().startswith('EAA')
    return cfg['_fb']


def ig_url(cfg, caminho):
    host = 'https://graph.facebook.com' if cfg.get('_fb') else URL['ig_graph']
    return f"{host}/{cfg.get('versao_api', 'v24.0')}/{caminho}"


def ig_eu(cfg, token, tentativas=None):
    """Conta do Instagram do token: {'user_id', 'username', 'account_type'}."""
    kw = {'tentativas': tentativas} if tentativas else {}
    if cfg.get('_fb'):  # token de Página: a conta é o Instagram profissional ligado à Página
        _, _, pg = http('GET', ig_url(cfg, 'me') + '?' + urllib.parse.urlencode({'fields': 'name,instagram_business_account{id,username}', 'access_token': token}), **kw)
        iga = pg.get('instagram_business_account')
        if not iga: raise ErroAPI(f"o token não é de uma Página com Instagram profissional ligado (me = {pg.get('name')}); use o access_token da Página que sai do me/accounts")
        return {'user_id': iga['id'], 'username': iga.get('username'), 'account_type': 'BUSINESS'}
    _, _, eu = http('GET', ig_url(cfg, 'me') + '?' + urllib.parse.urlencode({'fields': 'user_id,username,account_type', 'access_token': token}), **kw)
    return eu


def ig_publicar(it, cfg, seg, pasta_videos, url_publica=None):
    token = seg.get(cfg['segredo_token'])
    eu = ig_eu(cfg, token)
    uid = str(eu.get('user_id') or eu.get('id'))
    caminho = os.path.join(pasta_videos, it['video']); tam = os.path.getsize(caminho)
    base = {'media_type': 'REELS', 'caption': legenda_instagram(it), 'access_token': token,
            'share_to_feed': 'true' if cfg.get('compartilhar_no_feed', True) else 'false'}
    try:  # 1) envio direto do arquivo (não precisa de link público)
        _, _, c = http('POST', ig_url(cfg, f'{uid}/media'), form={**base, 'upload_type': 'resumable'})
        cid = c['id']
        destino = c.get('uri') or f"https://rupload.facebook.com/ig-api-upload/{cfg.get('versao_api', 'v24.0')}/{cid}"
        with open(caminho, 'rb') as f:
            _, _, up = http('POST', destino, corpo=f, cab={'Authorization': f'OAuth {token}', 'offset': '0', 'file_size': str(tam),
                                                            'Content-Length': str(tam), 'Content-Type': 'application/octet-stream'})
        if isinstance(up, dict) and up.get('success') is False: raise ErroAPI(f'envio ao Instagram recusado: {up}')
        modo = 'envio direto'
    except ErroAPI as e:
        if not url_publica: raise
        log(f'    envio direto ao Instagram falhou ({e}); tentando pelo link temporário')
        _, _, c = http('POST', ig_url(cfg, f'{uid}/media'), form={**base, 'video_url': url_publica()})
        cid = c['id']; modo = 'link temporário'
    for _ in range(int(900 / max(ESPERA, 0.01))):  # processamento do Reel (até ~15 min)
        _, _, s = http('GET', ig_url(cfg, cid) + '?' + urllib.parse.urlencode({'fields': 'status_code,status', 'access_token': token}))
        sc = s.get('status_code')
        if sc == 'FINISHED': break
        if sc in ('ERROR', 'EXPIRED'): raise ErroAPI(f"Instagram recusou o vídeo ({sc}): {s.get('status')}")
        time.sleep(ESPERA)
    else:
        raise ErroAPI('Instagram não terminou de processar o vídeo em 15 min', temporario=True)
    try:
        _, _, p = http('POST', ig_url(cfg, f'{uid}/media_publish'), form={'creation_id': cid, 'access_token': token}, tentativas=1)
        mid = p['id']
    except ErroAPI:  # resposta perdida? confere se o contêiner já foi publicado antes de considerar erro (evita post duplicado)
        _, _, s = http('GET', ig_url(cfg, cid) + '?' + urllib.parse.urlencode({'fields': 'status_code', 'access_token': token}))
        if s.get('status_code') != 'PUBLISHED': raise
        _, _, ult = http('GET', ig_url(cfg, f'{uid}/media') + '?' + urllib.parse.urlencode({'fields': 'id', 'limit': 1, 'access_token': token}))
        mid = ult['data'][0]['id']
    _, _, m = http('GET', ig_url(cfg, mid) + '?' + urllib.parse.urlencode({'fields': 'permalink', 'access_token': token}))
    return {'status': 'ok', 'id': mid, 'link': m.get('permalink', ''), 'modo': modo}


def ig_renovar(cfg, seg):
    _, _, r = http('GET', f"{URL['ig_graph']}/refresh_access_token?" + urllib.parse.urlencode(
        {'grant_type': 'ig_refresh_token', 'access_token': seg.get(cfg['segredo_token'])}))
    mascarar(r['access_token']); return r['access_token'], int(r.get('expires_in', 0))


# ---------------------------------------------------------------- principal

def verificar(plat, cfg, seg):
    """Só leitura: YouTube troca o refresh token por um token de acesso; Instagram consulta a própria conta."""
    if plat == 'youtube':
        tok = yt_token(cfg, seg); usados = ', '.join(f'{k}={v}' for k, v in yt_nomes(cfg, seg).items())
        try:  # o nome do canal só aparece se o token também tiver o escopo de leitura; o de envio basta para publicar
            _, _, r = http('GET', URL['yt_canal'], cab={'Authorization': f'Bearer {tok}'}, tentativas=1)
            canal = (r.get('items') or [{}])[0].get('snippet', {}).get('title')
        except ErroAPI:
            canal = None
        return f'refresh token válido' + (f', canal "{canal}"' if canal else '') + f' · segredos: {usados}'
    eu = ig_eu(cfg, seg.get(cfg['segredo_token']), tentativas=2)
    tipo = eu.get('account_type') or '?'
    if tipo not in ('BUSINESS', 'MEDIA_CREATOR', '?'): raise ErroAPI(f'@{eu.get("username")} é conta {tipo}: precisa ser Profissional (Criador ou Empresa)')
    return f'@{eu.get("username")}, conta {tipo}'


def credenciais_ok(plat, cfg, seg):
    if plat == 'youtube':
        nomes = list(yt_nomes(cfg, seg).values())
    else:
        nomes = [cfg['segredo_token']]
    faltam = [n for n in nomes if not seg.get(n)]
    return faltam


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--videos', required=True, help='pasta onde os mp4 do dia são baixados')
    ap.add_argument('--fila', default=os.path.join(AQUI, 'fila'))
    ap.add_argument('--canais', default=os.path.join(AQUI, 'canais.json'))
    ap.add_argument('--simular', action='store_true', help='não publica nem altera a fila; só confere as credenciais (consultas de leitura)')
    ap.add_argument('--hoje', help='AAAA-MM-DD (testes)')
    ap.add_argument('--turno', choices=['noite', 'meio-dia'], default='noite',
                    help='meio-dia: só publica o PRIMEIRO post dos dias com "por_dia" >= 2 (o resto sai no horário da noite)')
    ap.add_argument('--renovar-instagram', metavar='ARQ', help='renova os tokens do Instagram e grava {segredo: token} em ARQ')
    ap.add_argument('--publicados', metavar='ARQ', help='grava aqui os ramos de vídeos já publicados em todas as plataformas')
    a = ap.parse_args()

    seg = json.loads(os.environ.get('SEGREDOS') or '{}')
    with open(a.canais, encoding='utf-8') as f: canais = json.load(f)['canais']
    for canal, cc in canais.items():  # token do Instagram com outro nome (ex.: SOBREVIVALDO_IG_ACCESS_TOKEN): acha pelo nome
        ig = cc.get('instagram') or {}
        if ig.get('segredo_token') and not seg.get(ig['segredo_token']):
            cand = sorted(n for n in seg if seg.get(n) and 'IG' in n.upper().split('_') and 'TOKEN' in n.upper())
            pref = [n for n in cand if canal.upper() in n.upper()] or (cand if len(cand) == 1 else [])
            if pref:
                log(f"{canal}/instagram: segredo {ig['segredo_token']} não existe; usando {pref[0]}")
                ig['segredo_token'] = pref[0]
        if ig.get('segredo_token'): ig_fb(ig, seg)
    hoje = dt.date.fromisoformat(a.hoje) if a.hoje else hoje_brasilia()
    itens = carregar_fila(a.fila)
    log(f'Publicador · hoje {hoje} (Brasília) · {len(itens)} item(ns) na fila' + (' · SIMULAÇÃO' if a.simular else ''))
    resumo, falhas = [], 0
    publicaveis = {'youtube': yt_publicar, 'instagram': ig_publicar}

    for canal, cc in canais.items():
        for plat, fn in publicaveis.items():
            cfg = cc.get(plat)
            if not cfg or not cfg.get('ativo', True): continue
            def sem_item(msg):  # na simulação, confere as credenciais mesmo sem vídeo para hoje
                nonlocal_falhas = 0
                if a.simular and not credenciais_ok(plat, cfg, seg):
                    try: msg += f' · credenciais OK ({verificar(plat, cfg, seg)})'
                    except ErroAPI as e: msg += f' · ERRO nas credenciais: {e}'; nonlocal_falhas = 1
                elif a.simular: msg += f' · faltam credenciais ({", ".join(credenciais_ok(plat, cfg, seg))})'
                resumo.append(f'{canal}/{plat}: {msg}'); return nonlocal_falhas
            limite = int((cfg.get('por_dia') or {}).get(str(hoje), cfg.get('max_por_dia', 1)))  # ex.: recuperar atraso
            feitos = publicados_hoje(itens, canal, plat, hoje)
            if a.turno == 'meio-dia' and (limite < 2 or feitos):  # meio-dia: só o 1º post dos dias de 2 ou mais
                resumo.append(f'{canal}/{plat}: turno do meio-dia sem post (hoje: {limite} por dia, {feitos} já publicado(s))'); continue
            if feitos >= limite:
                falhas += sem_item(f'já publicou hoje (limite de {limite} por dia)'); continue
            for vez in range(1 if a.turno == 'meio-dia' else limite - feitos):
                if vez: time.sleep(60)  # um respiro entre dois posts no mesmo dia
                it = escolher(itens, canal, plat, hoje)
                if not it:
                    if vez == 0: falhas += sem_item('nada para hoje')
                    break
                nome = os.path.basename(it['_arquivo'])
                if not a.simular: obter_video(it, a.videos)
                erros = validar(it, a.videos) if not a.simular else [e for e in validar(it, a.videos) if 'vídeo não encontrado' not in e]
                if erros:
                    falhas += 1; resumo.append(f'{canal}/{plat}: ERRO em {nome}: ' + '; '.join(erros)); break
                faltam = credenciais_ok(plat, cfg, seg)
                if faltam:
                    resumo.append(f'{canal}/{plat}: {nome} aguardando credenciais ({", ".join(faltam)})'); break
                if a.simular:  # simulação confere as credenciais com consultas que não publicam nada
                    try:
                        ok = verificar(plat, cfg, seg)
                        resumo.append(f'{canal}/{plat}: credenciais OK ({ok}) · publicaria {nome} ({it["video"]})')
                    except ErroAPI as e:
                        falhas += 1; resumo.append(f'{canal}/{plat}: ERRO nas credenciais: {e} · {nome} não sairia')
                    break
                log(f'{canal}/{plat}: publicando {nome}…')
                st = estado(it, plat)
                try:
                    url_pub = None
                    if plat == 'instagram' and os.environ.get('PUB_URL_TEMPORARIA_CMD'):
                        url_pub = lambda: subprocess.run([os.environ['PUB_URL_TEMPORARIA_CMD'], it.get('ramo', ''), it['video']], capture_output=True, text=True, check=True).stdout.strip()
                    r = fn(it, cfg, seg, a.videos, url_pub) if plat == 'instagram' else fn(it, cfg, seg, a.videos)
                    st.clear(); st.update(r); st['em'] = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
                    resumo.append(f"{canal}/{plat}: OK {nome} -> {r['link']}" + (f" · AVISO: {r['aviso']}" if r.get('aviso') else ''))
                except Exception as e:  # registra e segue para o próximo; o item é tentado de novo na próxima execução
                    falhas += 1
                    st['status'] = 'erro'; st['tentativas'] = st.get('tentativas', 0) + 1
                    st['ultimo_erro'] = str(e)[:600]; st['em'] = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
                    resumo.append(f'{canal}/{plat}: ERRO em {nome}: {e}')
                salvar_item(it)  # grava a cada plataforma: se o job cair depois, não republica
                if st.get('status') != 'ok': break  # deu erro: tenta de novo só na próxima execução

    if a.publicados:  # ramos de vídeos que já saíram em todas as plataformas ativas do canal: podem ser apagados
        prontos = []
        for it in carregar_fila(a.fila):
            cc = canais.get(it['canal'], {})
            plats = [p for p in it.get('plataformas', ['youtube', 'instagram']) if cc.get(p, {}).get('ativo', True) and cc.get(p)]
            if plats and all(it.get('publicado', {}).get(p, {}).get('status') == 'ok' for p in plats): prontos.append(it.get('ramo') or it['video'])
        with open(a.publicados, 'w') as f: f.write('\n'.join(sorted(set(prontos))) + ('\n' if prontos else ''))

    if a.renovar_instagram and not a.simular:
        novos = {}
        for canal, cc in canais.items():
            cfg = cc.get('instagram')
            if cfg and cfg.get('ativo', True) and seg.get(cfg['segredo_token']):
                if cfg.get('_fb'): continue  # token de Página (de token de usuário estendido) não expira: nada a renovar
                try:
                    tok, exp = ig_renovar(cfg, seg); novos[cfg['segredo_token']] = tok
                    resumo.append(f'{canal}/instagram: token renovado (vale ~{exp // 86400} dias)')
                except Exception as e:
                    resumo.append(f'{canal}/instagram: não consegui renovar o token: {e}')
        with open(a.renovar_instagram, 'w') as f: json.dump(novos, f)

    log('\nResumo:\n' + '\n'.join('  ' + r for r in resumo))
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f: f.write('### Publicador\n' + '\n'.join(f'- {r}' for r in resumo) + '\n')
    return 1 if falhas else 0


if __name__ == '__main__':
    sys.exit(main())
