#!/usr/bin/env python3
"""Testes de ponta a ponta do publicador contra a API falsa (nenhuma conta real é tocada).
Uso: python3 PUBLICADOR/teste/testar.py"""
import datetime as dt, json, os, shutil, subprocess, sys, tempfile

AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import api_falsa as A

PUB = os.path.join(AQUI, '..', 'publicar.py')
srv = A.iniciar(); BASE = f'http://127.0.0.1:{srv.server_port}'
HOJE = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=3)).date()
d = lambda n: (HOJE + dt.timedelta(days=n)).isoformat()
SEG_OK = {'YT_CLIENT_ID': 'cid', 'YT_CLIENT_SECRET': 'csec', 'VALDO_YT_REFRESH_TOKEN': 'rt-bom', 'VALDO_IG_TOKEN': 'ig-bom'}
CANAIS = {'canais': {'valdo': {'youtube': {'segredo_refresh_token': 'VALDO_YT_REFRESH_TOKEN', 'categoria': '23', 'privacidade': 'public', 'dicas': ['VALDO', 'SOBREVI']},
                               'instagram': {'segredo_token': 'VALDO_IG_TOKEN', 'versao_api': 'v24.0'}}}}
ok_total, falhas = 0, []


def checar(cond, msg):
    global ok_total
    if cond: ok_total += 1; print('  ok  ', msg)
    else: falhas.append(msg); print('  FALHOU', msg)


def cenario(nome, itens, seg=SEG_OK, args=(), env_extra=None, falhas_api=None, preparar=None):
    print(f'\n== {nome}')
    tmp = tempfile.mkdtemp(); fila = os.path.join(tmp, 'fila'); vids = os.path.join(tmp, 'videos'); os.makedirs(fila); os.makedirs(vids)
    with open(os.path.join(tmp, 'canais.json'), 'w') as f: json.dump(CANAIS, f)
    for i, it in enumerate(itens):
        with open(os.path.join(fila, f'{i:02d}.json'), 'w') as f: json.dump(it, f)
        with open(os.path.join(vids, it['video']), 'wb') as f: f.write(os.urandom(300_000 + i))
    if preparar: preparar(tmp)
    A.FALHAS.update({'yt_quebra_envio': 0, 'yt_trava_privado': False, 'ig_rupload_falha': False, 'ig_erro_proc': False,
                     'ig_publish_500_mas_publicou': False, 'ig_rupload_500': 0, **(falhas_api or {})})
    for k in ('yt_videos', 'ig_publicados', 'chamadas'): A.REG[k].clear()
    A.REG['ig_por_url'] = 0
    env = {**os.environ, 'SEGREDOS': json.dumps(seg), 'PUB_GOOGLE_TOKEN': BASE + '/token', 'PUB_YT_UPLOAD': BASE + '/upload/youtube/v3/videos',
           'PUB_IG_GRAPH': BASE, 'PUB_ESPERA': '0.01', **(env_extra or {})}
    env.pop('GITHUB_STEP_SUMMARY', None); env.pop('GITHUB_ACTIONS', None)
    r = subprocess.run([sys.executable, PUB, '--videos', vids, '--fila', fila, '--canais', os.path.join(tmp, 'canais.json'),
                        '--publicados', os.path.join(tmp, 'prontos.txt'), *args], env=env, capture_output=True, text=True, timeout=120)
    saida = r.stdout + r.stderr
    estado = [json.load(open(os.path.join(fila, f'{i:02d}.json'))) for i in range(len(itens))]
    prontos = open(os.path.join(tmp, 'prontos.txt')).read().split() if os.path.exists(os.path.join(tmp, 'prontos.txt')) else []
    return r.returncode, saida, estado, prontos, tmp


def item(data, video, **kw):
    return {'canal': 'valdo', 'data': data, 'video': video, 'titulo': 'Valdo e o pato #shorts', 'descricao': 'Descrição.',
            'hashtags': ['#valdo', 'humor'], **kw}


pub = lambda e, p: e.get('publicado', {}).get(p, {})

# 1. simulação: não chama API nem muda a fila
cod, out, est, _, _ = cenario('simulação', [item(d(0), 'a.mp4')], args=['--simular'])
checar(cod == 0 and 'publicaria' in out and out.count('credenciais OK') == 2 and '@valdo' in out, 'simulação confere credenciais e lista o que publicaria')
checar(all(c in (('POST', '/token'), ('GET', '/v24.0/me')) for c in A.REG['chamadas']) and 'publicado' not in est[0], 'simulação só faz consultas de leitura e não altera a fila')
cod, out, est, _, _ = cenario('simulação com token ruim', [item(d(0), 'a.mp4')], args=['--simular'], seg={'YT_CLIENT_ID': 'c', 'YT_CLIENT_SECRET': 's', 'VALDO_YT_REFRESH_TOKEN': 'rt-bom', 'VALDO_IG_TOKEN': 'ig-ruim'})
checar(cod != 0 and 'ERRO nas credenciais' in out and 'publicado' not in est[0], 'simulação acusa token do Instagram inválido (execução fica vermelha)')

# 2. sem credenciais: fica aguardando, sem erro
cod, out, est, _, _ = cenario('sem credenciais', [item(d(0), 'a.mp4')], seg={})
checar(cod == 0 and out.count('aguardando credenciais') == 2 and not A.REG['chamadas'], 'sem credenciais: aguarda, não falha, não chama API')

# 3. sucesso completo, 1 por dia, data futura respeitada
cod, out, est, prontos, tmp = cenario('publicação normal', [item(d(-1), 'a.mp4'), item(d(0), 'b.mp4'), item(d(1), 'c.mp4')])
checar(cod == 0, 'código de saída 0')
checar(pub(est[0], 'youtube').get('status') == 'ok' and pub(est[0], 'instagram').get('status') == 'ok', 'publica o item mais antigo nas 2 plataformas')
checar('publicado' not in est[1] and 'publicado' not in est[2], 'só 1 por dia por plataforma; o de amanhã fica')
m = A.REG['yt_videos'][0]
checar(m['snippet']['title'] == 'Valdo e o pato #shorts' and m['status']['privacyStatus'] == 'public' and m['status']['selfDeclaredMadeForKids'] is False, 'metadados do YouTube corretos')
checar('#valdo #humor' in m['snippet']['description'] and m['snippet']['tags'] == ['valdo', 'humor'], 'hashtags na descrição e nas tags do YouTube')
leg = A.REG['ig_publicados'][0]
checar(leg.startswith('Valdo e o pato\n') and '#shorts' not in leg and leg.endswith('#valdo #humor'), 'legenda do Instagram sem #shorts e com hashtags')
checar(pub(est[0], 'youtube')['link'] == 'https://youtube.com/shorts/yt1' and 'instagram.com/reel' in pub(est[0], 'instagram')['link'], 'links gravados na fila')
checar(prontos == ['a.mp4'], 'vídeo publicado nas 2 plataformas marcado para apagar o ramo')

# 4. segunda execução no mesmo dia: não publica de novo
def mesma_fila(tmp_dest):
    for n in ('00', '01', '02'): shutil.copy(os.path.join(tmp, 'fila', f'{n}.json'), os.path.join(tmp_dest, 'fila', f'{n}.json'))
cod, out, est, _, _ = cenario('mesmo dia, de novo', [item(d(-1), 'a.mp4'), item(d(0), 'b.mp4'), item(d(1), 'c.mp4')], preparar=mesma_fila)
checar(cod == 0 and out.count('já publicou hoje') == 2 and not A.REG['yt_videos'] and not A.REG['ig_publicados'], 'limite de 1 por dia respeitado em nova execução')

# 5. envio do YouTube cai no meio: retoma do byte certo
cod, out, est, _, _ = cenario('YouTube cai no meio do envio', [item(d(0), 'a.mp4')], falhas_api={'yt_quebra_envio': 1})
checar(cod == 0 and pub(est[0], 'youtube').get('status') == 'ok' and 'retomando do byte' in out, 'envio retomável do YouTube funciona')
checar(len(A.REG['yt_videos']) == 1, 'sem vídeo duplicado no YouTube')

# 6. projeto sem auditoria: YouTube força privado -> aviso claro
cod, out, est, _, _ = cenario('YouTube trava em privado', [item(d(0), 'a.mp4')], falhas_api={'yt_trava_privado': True})
checar(pub(est[0], 'youtube').get('privacidade') == 'private' and 'auditoria' in pub(est[0], 'youtube').get('aviso', ''), 'avisa quando o YouTube deixa o vídeo privado')

# 7. Instagram: envio direto falha -> erro registrado, YouTube segue; nova execução tenta só o Instagram
cod, out, est, prontos, tmp7 = cenario('Instagram falha', [item(d(0), 'a.mp4')], falhas_api={'ig_rupload_falha': True})
checar(cod == 1 and pub(est[0], 'youtube').get('status') == 'ok' and pub(est[0], 'instagram').get('status') == 'erro', 'falha do Instagram não impede o YouTube e sai com erro')
checar(pub(est[0], 'instagram').get('tentativas') == 1 and prontos == [], 'erro registrado; ramo do vídeo continua')
def fila7(tmp_dest): shutil.copy(os.path.join(tmp7, 'fila', '00.json'), os.path.join(tmp_dest, 'fila', '00.json'))
cod, out, est, prontos, _ = cenario('Instagram, nova tentativa', [item(d(0), 'a.mp4')], preparar=fila7)
checar(cod == 0 and not A.REG['yt_videos'] and len(A.REG['ig_publicados']) == 1 and pub(est[0], 'instagram').get('status') == 'ok', 'nova tentativa publica só no Instagram (sem repetir o YouTube)')
checar(prontos == ['a.mp4'], 'agora o ramo do vídeo pode ser apagado')

# 8. reserva por link temporário quando o envio direto não é aceito
cmd = os.path.join(tempfile.mkdtemp(), 'url.sh'); open(cmd, 'w').write('#!/bin/sh\necho "https://exemplo.invalid/$2?token=x"\n'); os.chmod(cmd, 0o755)
cod, out, est, _, _ = cenario('Instagram por link temporário', [item(d(0), 'a.mp4')], falhas_api={'ig_rupload_falha': True}, env_extra={'PUB_URL_TEMPORARIA_CMD': cmd})
checar(cod == 0 and A.REG['ig_por_url'] == 1 and pub(est[0], 'instagram').get('modo') == 'link temporário', 'reserva por link temporário funciona')

# 9. rupload com 503 uma vez: nova tentativa automática
cod, out, est, _, _ = cenario('rupload 503', [item(d(0), 'a.mp4')], falhas_api={'ig_rupload_500': 1})
checar(cod == 0 and pub(est[0], 'instagram').get('status') == 'ok' and 'tentativa 1 falhou' in out, 'falha temporária no envio ao Instagram é repetida')

# 10. Instagram recusa o vídeo no processamento
cod, out, est, _, _ = cenario('Instagram recusa', [item(d(0), 'a.mp4')], falhas_api={'ig_erro_proc': True})
checar(cod == 1 and 'ERROR' in pub(est[0], 'instagram').get('ultimo_erro', ''), 'recusa no processamento vira erro registrado')

# 11. publish devolve 500 mas publicou: não duplica
cod, out, est, _, _ = cenario('publish 500 mas publicou', [item(d(0), 'a.mp4')], falhas_api={'ig_publish_500_mas_publicou': True})
checar(cod == 0 and len(A.REG['ig_publicados']) == 1 and pub(est[0], 'instagram').get('id') == 'm-ultimo', 'detecta que já publicou e não duplica')

# 12. validação: título longo e vídeo ausente
longo = item(d(0), 'a.mp4', titulo='x' * 101)
cod, out, est, _, _ = cenario('validação', [longo], preparar=lambda t: os.remove(os.path.join(t, 'videos', 'a.mp4')))
checar(cod == 1 and 'máx. 100' in out and 'vídeo não encontrado' in out and not A.REG['chamadas'], 'valida título e arquivo antes de chamar a API')

# 13. refresh token inválido
cod, out, est, _, _ = cenario('refresh token inválido', [item(d(0), 'a.mp4')], seg={**SEG_OK, 'VALDO_YT_REFRESH_TOKEN': 'rt-ruim'})
checar(cod == 1 and 'invalid_grant' in pub(est[0], 'youtube').get('ultimo_erro', '') and pub(est[0], 'instagram').get('status') == 'ok', 'token do Google inválido vira erro claro; Instagram segue')

# 14. renovação do token do Instagram
saida_tok = os.path.join(tempfile.mkdtemp(), 'tok.json')
cod, out, est, _, _ = cenario('renovar token Instagram', [item(d(1), 'a.mp4')], args=['--renovar-instagram', saida_tok])
checar(json.load(open(saida_tok)) == {'VALDO_IG_TOKEN': 'ig-novo'} and 'token renovado' in out, 'token do Instagram renovado e entregue para gravar no segredo')

# 15. segredos com outros nomes (ex.: CLIENT_ID, CLIENT_SECRET, REFRESH_TOKEN_VALDO): acha sozinho
seg_outros = {'CLIENT_ID': 'cid', 'CLIENT_SECRET': 'csec', 'REFRESH_TOKEN_VALDO': 'rt-bom', 'VALDO_IG_TOKEN': 'ig-bom', 'GH_PAT_SEGREDOS': 'x' * 8}
cod, out, est, _, _ = cenario('segredos com outros nomes', [item(d(0), 'a.mp4')], seg=seg_outros)
checar(cod == 0 and pub(est[0], 'youtube').get('status') == 'ok', 'acha client id/secret/refresh token por nome e publica')
cod, out, est, _, _ = cenario('segredos ambíguos', [item(d(0), 'a.mp4')], seg={'CLIENT_ID': 'cid', 'CLIENT_SECRET': 'csec', 'REFRESH_TOKEN_A': 'rt-bom', 'REFRESH_TOKEN_B': 'rt-bom', 'VALDO_IG_TOKEN': 'ig-bom'},
                              env_extra={'PUB_YT_CANAL': BASE + '/nada'}, args=['--simular'])
checar('aguardando credenciais' in out and 'youtube' in out, 'dois refresh tokens sem a sigla do canal: não chuta, avisa')

print(f'\n{ok_total} verificações ok, {len(falhas)} falha(s)')
sys.exit(1 if falhas else 0)
