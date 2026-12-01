"""Servidor HTTP falso que imita os endpoints usados pelo publicador (OAuth do Google, envio retomável do YouTube,
API do Instagram e rupload). Comportamentos de falha controlados por variáveis do objeto FALHAS."""
import json, threading, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

FALHAS = {'yt_quebra_envio': 0, 'yt_trava_privado': False, 'ig_rupload_falha': False, 'ig_erro_proc': False,
          'ig_publish_500_mas_publicou': False, 'ig_rupload_500': 0}
REG = {'yt_videos': [], 'ig_publicados': [], 'ig_por_url': 0, 'chamadas': []}
_estado = {'seq': 0, 'yt_sessoes': {}, 'ig': {}}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def _resp(self, code, obj=None, cab=None):
        corpo = json.dumps(obj).encode() if obj is not None else b''
        self.send_response(code)
        for k, v in (cab or {}).items(): self.send_header(k, v)
        self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(corpo))); self.end_headers()
        self.wfile.write(corpo)

    def _corpo(self):
        n = int(self.headers.get('Content-Length') or 0)
        return self.rfile.read(n) if n else b''

    def _q(self):
        u = urllib.parse.urlparse(self.path); return u.path, dict(urllib.parse.parse_qsl(u.query))

    def do_POST(self):
        p, q = self._q(); REG['chamadas'].append(('POST', p))
        if p == '/token':
            f = dict(urllib.parse.parse_qsl(self._corpo().decode()))
            if f.get('refresh_token') != 'rt-bom': return self._resp(400, {'error': 'invalid_grant'})
            return self._resp(200, {'access_token': 'at-123', 'expires_in': 3599})
        if p == '/upload/youtube/v3/videos':
            meta = json.loads(self._corpo()); _estado['seq'] += 1; sid = str(_estado['seq'])
            _estado['yt_sessoes'][sid] = {'meta': meta, 'tam': int(self.headers['X-Upload-Content-Length']), 'rec': 0}
            return self._resp(200, {}, {'Location': f'http://127.0.0.1:{self.server.server_port}/sessao/{sid}'})
        if p.startswith('/v24.0/') and p.endswith('/media'):
            f = dict(urllib.parse.parse_qsl(self._corpo().decode()))
            _estado['seq'] += 1; cid = f'c{_estado["seq"]}'
            if f.get('upload_type') == 'resumable':
                if FALHAS['ig_rupload_falha']: return self._resp(400, {'error': {'message': 'resumable não suportado'}})
                _estado['ig'][cid] = {'f': f, 'bytes': 0, 'consultas': 0, 'pub': False}
                return self._resp(200, {'id': cid, 'uri': f'http://127.0.0.1:{self.server.server_port}/ig-api-upload/v24.0/{cid}'})
            assert f.get('video_url', '').startswith('https://'), f
            REG['ig_por_url'] += 1; _estado['ig'][cid] = {'f': f, 'bytes': 1, 'consultas': 0, 'pub': False}
            return self._resp(200, {'id': cid})
        if p.startswith('/ig-api-upload/'):
            cid = p.rsplit('/', 1)[1]; b = self._corpo()
            if FALHAS['ig_rupload_500'] > 0:
                FALHAS['ig_rupload_500'] -= 1; return self._resp(503, {'error': 'tente de novo'})
            assert self.headers['Authorization'] == 'OAuth ig-bom' and self.headers['offset'] == '0'
            assert int(self.headers['file_size']) == len(b), (self.headers['file_size'], len(b))
            _estado['ig'][cid]['bytes'] = len(b); return self._resp(200, {'success': True, 'message': 'Upload successful.'})
        if p.endswith('/media_publish'):
            f = dict(urllib.parse.parse_qsl(self._corpo().decode())); c = _estado['ig'][f['creation_id']]
            c['pub'] = True; REG['ig_publicados'].append(c['f']['caption'])
            if FALHAS['ig_publish_500_mas_publicou']: return self._resp(500, {'error': 'interno'})
            return self._resp(200, {'id': 'm' + f['creation_id']})
        self._resp(404, {'erro': p})

    def do_PUT(self):
        p, _ = self._q(); REG['chamadas'].append(('PUT', p))
        sid = p.rsplit('/', 1)[1]; s = _estado['yt_sessoes'][sid]
        cr = self.headers.get('Content-Range', '')
        if cr.startswith('bytes */'):  # consulta de progresso
            self._corpo()
            if s['rec'] >= s['tam']: return self._resp(200, self._video(sid))
            return self._resp(308, None, {'Range': f"bytes=0-{s['rec'] - 1}"} if s['rec'] else {})
        b = self._corpo(); ini = int(cr.split(' ')[1].split('-')[0]) if cr else 0
        assert ini == s['rec'], (ini, s['rec'])
        if FALHAS['yt_quebra_envio'] > 0:  # recebe metade e "cai"
            FALHAS['yt_quebra_envio'] -= 1; s['rec'] = ini + len(b) // 2; return self._resp(503, {'error': 'backendError'})
        s['rec'] = ini + len(b); assert s['rec'] == s['tam']
        REG['yt_videos'].append(s['meta']); return self._resp(200, self._video(sid))

    def _video(self, sid):
        st = dict(_estado['yt_sessoes'][sid]['meta']['status'])
        if FALHAS['yt_trava_privado']: st['privacyStatus'] = 'private'
        return {'id': f'yt{sid}', 'status': st}

    def do_GET(self):
        p, q = self._q(); REG['chamadas'].append(('GET', p))
        if p == '/v24.0/me':
            if q.get('access_token') != 'ig-bom': return self._resp(401, {'error': 'token'})
            return self._resp(200, {'user_id': '17841', 'username': 'valdo'})
        if p == '/refresh_access_token': return self._resp(200, {'access_token': 'ig-novo', 'token_type': 'bearer', 'expires_in': 5184000})
        if p == '/v24.0/17841/media': return self._resp(200, {'data': [{'id': 'm-ultimo'}]})
        cid = p.rsplit('/', 1)[1]
        if cid in _estado['ig']:
            c = _estado['ig'][cid]
            if c['pub']: return self._resp(200, {'status_code': 'PUBLISHED'})
            if FALHAS['ig_erro_proc']: return self._resp(200, {'status_code': 'ERROR', 'status': 'Error: formato'})
            c['consultas'] += 1
            return self._resp(200, {'status_code': 'FINISHED' if c['consultas'] >= 2 and c['bytes'] else 'IN_PROGRESS'})
        if cid.startswith('m'): return self._resp(200, {'permalink': f'https://www.instagram.com/reel/{cid}/'})
        self._resp(404, {'erro': p})


def iniciar():
    srv = ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv
