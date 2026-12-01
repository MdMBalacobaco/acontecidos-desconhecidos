#!/usr/bin/env python3
"""Integração com git real (remoto local): enfileirar.py -> clone limpo (como no Actions) -> publicar.py baixa só o ramo
do vídeo e publica na API falsa -> ramo apagado. Uso: python3 PUBLICADOR/teste/testar_git.py"""
import json, os, shutil, subprocess, sys, tempfile, datetime as dt

AQUI = os.path.dirname(os.path.abspath(__file__)); PUBDIR = os.path.dirname(AQUI); sys.path.insert(0, AQUI)
import api_falsa as A

falhas = []
def checar(c, m): print('  ok  ' if c else '  FALHOU', m); c or falhas.append(m)
def sh(*a, cwd=None, env=None):
    r = subprocess.run(a, cwd=cwd, env=env, capture_output=True, text=True)
    if r.returncode: print(r.stdout, r.stderr); raise SystemExit(f'falhou: {a}')
    return r.stdout

tmp = tempfile.mkdtemp(); remoto = os.path.join(tmp, 'remoto.git'); fab = os.path.join(tmp, 'fabrica'); act = os.path.join(tmp, 'actions')
sh('git', 'init', '-q', '--bare', '-b', 'main', remoto)
sh('git', 'init', '-q', '-b', 'main', fab)
for k, v in (('user.name', 't'), ('user.email', 't@t')): sh('git', 'config', k, v, cwd=fab)
shutil.copytree(PUBDIR, os.path.join(fab, 'PUBLICADOR'), ignore=shutil.ignore_patterns('__pycache__', 'fila'))
os.makedirs(os.path.join(fab, 'PUBLICADOR', 'fila')); open(os.path.join(fab, 'PUBLICADOR', 'fila', '.gitkeep'), 'w').close()
proj = os.path.join(fab, 'F', 'PROJECTS', 'VIDEO_09'); os.makedirs(os.path.join(proj, 'PUBLICACAO')); os.makedirs(os.path.join(fab, 'F', 'FINAL_VIDEOS'))
json.dump({'titulo': 'Teste #shorts', 'descricao': 'd', 'hashtags': ['#a']}, open(os.path.join(proj, 'PUBLICACAO', 'publicacao.json'), 'w'))
conteudo = os.urandom(2_000_000)
open(os.path.join(fab, 'F', 'FINAL_VIDEOS', 'VIDEO_09_teste.mp4'), 'wb').write(conteudo)
open(os.path.join(fab, '.gitignore'), 'w').write('*.mp4\n')
sh('git', 'add', '.', cwd=fab); sh('git', 'commit', '-qm', 'base', cwd=fab)
sh('git', 'remote', 'add', 'origin', remoto, cwd=fab); sh('git', 'push', '-q', '-u', 'origin', 'main', cwd=fab)

hoje = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=3)).date().isoformat()
print('== enfileirar')
out = sh(sys.executable, 'PUBLICADOR/enfileirar.py', 'F/PROJECTS/VIDEO_09', '--data', hoje, cwd=fab)
ramo = f'video/{hoje}_valdo_VIDEO_09'
refs = sh('git', 'ls-remote', remoto)
checar(f'refs/heads/{ramo}' in refs, 'ramo do vídeo enviado ao remoto')
arvore = sh('git', 'ls-tree', '-r', '--name-only', ramo, cwd=fab).split()
checar(arvore == [f'{hoje}_valdo_VIDEO_09.mp4'], 'ramo do vídeo tem só o mp4')
checar(sh('git', 'status', '--porcelain', cwd=fab).strip() == '', 'pasta de trabalho da fábrica intacta')
checar(subprocess.run([sys.executable, 'PUBLICADOR/enfileirar.py', 'F/PROJECTS/VIDEO_09', '--data', hoje, '--sem-push'], cwd=fab, capture_output=True).returncode != 0,
       'não enfileira o mesmo vídeo duas vezes')

print('== publicar (clone limpo, como no Actions)')
sh('git', 'clone', '-q', '--depth=1', remoto, act)
checar(not any(f.endswith('.mp4') for _, _, fs in os.walk(act) for f in fs), 'clone do main não traz nenhum mp4')
srv = A.iniciar(); B = f'http://127.0.0.1:{srv.server_port}'
env = {**os.environ, 'SEGREDOS': json.dumps({'YT_CLIENT_ID': 'c', 'YT_CLIENT_SECRET': 's', 'VALDO_YT_REFRESH_TOKEN': 'rt-bom', 'VALDO_IG_TOKEN': 'ig-bom'}),
       'PUB_GOOGLE_TOKEN': B + '/token', 'PUB_YT_UPLOAD': B + '/upload/youtube/v3/videos', 'PUB_IG_GRAPH': B, 'PUB_ESPERA': '0.01'}
vids = os.path.join(tmp, 'videos'); os.makedirs(vids); prontos = os.path.join(tmp, 'prontos.txt')
r = subprocess.run([sys.executable, 'PUBLICADOR/publicar.py', '--videos', vids, '--publicados', prontos], cwd=act, env=env, capture_output=True, text=True)
print(r.stdout[-600:], r.stderr[-600:])
checar(r.returncode == 0, 'publicador terminou sem erro')
baixado = os.path.join(vids, f'{hoje}_valdo_VIDEO_09.mp4')
checar(os.path.isfile(baixado) and open(baixado, 'rb').read() == conteudo, 'mp4 baixado do ramo é idêntico ao original')
checar(len(A.REG['yt_videos']) == 1 and len(A.REG['ig_publicados']) == 1, 'publicado 1x no YouTube e 1x no Instagram')
item = json.load(open(os.path.join(act, 'PUBLICADOR', 'fila', f'{hoje}_valdo_VIDEO_09.json')))
checar(item['publicado']['youtube']['status'] == 'ok' and item['publicado']['instagram']['status'] == 'ok', 'estado gravado no item da fila')
checar(open(prontos).read().split() == [ramo], 'ramo marcado para apagar')
sh('git', 'push', '-q', 'origin', '--delete', ramo, cwd=act)
checar(f'refs/heads/{ramo}' not in sh('git', 'ls-remote', remoto), 'ramo apagado no remoto (passo do workflow)')

print(f'\n{"tudo ok" if not falhas else str(len(falhas)) + " falha(s)"}'); shutil.rmtree(tmp)
sys.exit(1 if falhas else 0)
