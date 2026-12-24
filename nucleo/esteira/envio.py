"""Do pacote para fora. Desligado por padrão: aqui só existe envio simulado e um adaptador de teste que fala com esta máquina.
Regra de ouro: na dúvida se subiu, não repete; pergunta à plataforma (conciliar)."""
import contextlib, json, os, random, shutil, socket, time, urllib.error, urllib.request
from datetime import datetime
from urllib.parse import urlparse
from . import contrato as C, loja as L, portoes as P


class Passageiro(Exception):
    def __init__(s, m, espera=None): super().__init__(m); s.espera = espera
class Ambiguo(Exception): """Saiu daqui e não sei se chegou."""
class Definitivo(Exception): pass


@contextlib.contextmanager
def sem_rede():
    """Qualquer tentativa de conexão durante a simulação é erro, não aviso."""
    a, b, c = socket.socket.connect, socket.socket.connect_ex, socket.getaddrinfo
    def nao(*x, **k): raise C.Erro('REDE_NA_SIMULACAO', 'a simulação tentou usar a rede')
    socket.socket.connect = socket.socket.connect_ex = nao; socket.getaddrinfo = nao
    try: yield
    finally: socket.socket.connect, socket.socket.connect_ex, socket.getaddrinfo = a, b, c


class Adaptador:
    """Contrato de cada plataforma. validar e montar nunca usam rede; enviar, procurar e situacao usam."""
    nome = 'base'; so_teste = False
    def __init__(s, plataforma, conta): s.plataforma, s.conta = plataforma, conta
    def validar(s, pac): return [] if os.path.isfile(os.path.join(pac['pasta'], 'video.mp4')) else ['falta o vídeo no pacote']
    def montar(s, pac, chave):
        p = pac['publicacao']; return dict(plataforma=s.plataforma, conta=s.conta, chave=chave, titulo=p['titulo'], descricao=p['descricao'], hashtags=p.get('hashtags', []), video_sha256=pac['master'], bytes=os.path.getsize(os.path.join(pac['pasta'], 'video.mp4')), credencial='[não lida]')
    def quem_sou(s): raise C.Erro('SEM_ADAPTADOR_REAL', f'não há envio real ligado para {s.plataforma}', dica='o publicador atual continua sendo o único que publica')
    enviar = procurar = situacao = lambda s, *a: s.quem_sou()


class AdaptadorDeTeste(Adaptador):
    """Fala HTTP com um servidor falso nesta máquina. Recusa qualquer outro endereço."""
    nome = 'teste local'; so_teste = True
    def __init__(s, plataforma, conta, base, prazo=2):
        super().__init__(plataforma, conta); C.exigir(urlparse(base).hostname in ('127.0.0.1', 'localhost'), 'SO_LOCAL', 'o adaptador de teste só fala com esta máquina'); s.base, s.prazo = base.rstrip('/'), prazo
    def _ir(s, cam, dado=None, muda=False):
        q = urllib.request.Request(s.base + cam, data=None if dado is None else json.dumps(dado).encode(), headers={'Content-Type': 'application/json'})
        try:
            with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(q, timeout=s.prazo) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429: raise Passageiro('a plataforma pediu para esperar', float(e.headers.get('Retry-After') or 0) or None)
            if e.code >= 500: raise (Ambiguo if muda else Passageiro)(f'a plataforma respondeu {e.code}')
            raise Definitivo(f'a plataforma recusou: {e.code}')
        except urllib.error.URLError as e:
            if isinstance(e.reason, ConnectionRefusedError): raise Passageiro('não consegui conectar')          # nem saiu daqui: pode repetir
            raise (Ambiguo if muda else Passageiro)(str(e.reason))
        except (TimeoutError, ConnectionError, ValueError) as e: raise (Ambiguo if muda else Passageiro)(f'{type(e).__name__} no meio da conversa')
    def quem_sou(s): return s._ir(f'/{s.plataforma}/conta')['conta']
    def enviar(s, req): return s._ir(f'/{s.plataforma}/enviar', req, True)['id']
    def procurar(s, chave): return s._ir(f'/{s.plataforma}/procurar?chave={chave}')['id']
    def situacao(s, rid): return s._ir(f'/{s.plataforma}/situacao?id={rid}')['situacao']


# --- aprovação e pacote
def _master(E, j): return C.sha_arquivo(os.path.join(E.raiz, j['artifact_paths']['master']))
def _so_dono(por, prova): C.exigir(por == 'dono', 'SO_O_DONO', 'só o dono aprova; nota de modelo não é aprovação'); C.exigir(len((prova or '').strip()) >= 12, 'SEM_PROVA', 'cole a frase ou o voto do dono como prova')


def aprovar_video(E, job, versao, prova, por='dono', fixture=False):
    _so_dono(por, prova); j = E.loja.ler(job); C.exigir(j['state'] == 'AWAITING_FINAL_APPROVAL', 'FORA_DE_HORA', f"este job está {C.PT[j['state']]}"); m = _master(E, j)
    C.exigir(len(versao) >= 8 and m.startswith(versao), 'VERSAO_ERRADA', f'você aprovou {versao}; o arquivo de agora é {m[:12]}', dica='assista à versão atual'); f = E.ficha(j['episode_id'])
    C.exigir(C.sha(f.get('publicacao') or {}) == j['public_metadata_sha'], 'TEXTO_PUBLICO_MUDOU', 'título ou descrição mudaram depois da conferência', dica='rode de novo: só a conferência final é refeita')
    a = dict(master=m, metadados=j['public_metadata_sha'], roteiro=j['approved_script_sha'], **E.perfis()); E.loja.aprovar(j['job_id'], 'video', a, por, prova, fixture); j['approvals'].append(dict(tipo='video', preso_a=a, fixture=fixture, em=L.agora())); empacotar(E, j, f, m, fixture); return j


def empacotar(E, j, f, m, fixture):
    d = os.path.join(E.casa, 'pacotes', j['job_id']); t = d + '.montando'; shutil.rmtree(t, ignore_errors=True); os.makedirs(t); o = j['artifact_paths']; shutil.copyfile(os.path.join(E.raiz, o['master']), os.path.join(t, 'video.mp4'))
    if o.get('srt'): shutil.copyfile(os.path.join(E.raiz, o['srt']), os.path.join(t, 'legenda.srt'))
    if f.get('capa'): shutil.copyfile(C.dentro(E.raiz, f['capa']), os.path.join(t, 'capa' + os.path.splitext(f['capa'])[1]))
    L.gravar(os.path.join(t, 'publicacao.json'), f.get('publicacao') or {}); L.gravar(os.path.join(t, 'CONFERIR_ANTES_DE_PUBLICAR.txt'), ('[ ] Assisti ao vídeo inteiro com som, no celular\n[ ] Título e descrição estão certos\n[ ] O canal e a conta são estes: ' + ', '.join(f"{k} {x['conta']}" for k, x in (E.cfg.get('destinos') or {}).items()) + '\n' + ('\nEXEMPLO DE TESTE: a aprovação deste pacote é simulada. Não publicar.\n' if fixture else '') + ('\nPRÉVIA em 720x1280: serve para conferir, não para publicar.\n' if j['target_format'] == 'previa' else '')).encode())
    arq = {n: C.sha_arquivo(os.path.join(t, n)) for n in sorted(os.listdir(t))}; C.exigir(arq['video.mp4'] == m, 'COPIA_DIFERENTE', 'a cópia do pacote saiu diferente do aprovado'); txt = ''.join(open(os.path.join(t, n), encoding='utf-8').read() for n in arq if n.endswith(('.json', '.srt', '.txt')))
    b = P.barrados(P.passar('pacote', j, 'pacote', P.privacidade, txt, E.publico)); C.exigir(not b, b and b[0]['code'], b and b[0]['evidence'])
    L.gravar(os.path.join(t, 'manifesto.json'), dict(job_id=j['job_id'], episodio=j['episode_id'], canal=j['channel'], formato=j['target_format'], aprovacao_simulada=fixture, politica=C.POLITICA, arquivos=arq)); shutil.rmtree(d, ignore_errors=True); os.replace(t, d)
    j['artifact_paths']['pacote'] = os.path.relpath(d, E.raiz); E.loja.mudar(j, 'PACKAGE_READY', 'dono' if not fixture else 'fixture', 'vídeo aprovado e pacote montado'); E.loja.mudar(j, 'AWAITING_PUBLICATION_AUTHORIZATION', motivo='aprovar o vídeo não autoriza publicar'); E.loja.avisar(f"{j['job_id']}:autorizar:{m[:12]}", j['channel'], j['job_id'], f"{j['episode_id']}: pacote pronto. Falta você dizer onde e quando publicar.")


def abrir_pacote(E, j):
    C.exigir(j['artifact_paths'].get('pacote'), 'SEM_PACOTE', 'ainda não há pacote: ele nasce quando você aprova o vídeo'); d = C.dentro(E.raiz, j['artifact_paths']['pacote']); C.exigir(os.path.isfile(os.path.join(d, 'manifesto.json')), 'SEM_PACOTE', 'a pasta do pacote sumiu'); m = json.load(open(os.path.join(d, 'manifesto.json'), encoding='utf-8'))
    for n, h in m['arquivos'].items(): C.exigir(os.path.isfile(os.path.join(d, n)) and C.sha_arquivo(os.path.join(d, n)) == h, 'PACOTE_MUDOU', f'{n} não é mais o arquivo aprovado', dica='monte o pacote de novo e aprove de novo')
    p = json.load(open(os.path.join(d, 'publicacao.json'), encoding='utf-8')); return dict(pasta=d, master=m['arquivos']['video.mp4'], metadados=C.sha(p), publicacao=p, formato=m['formato'], fixture=m['aprovacao_simulada'])


def autorizar(E, job, destino, janela, prova, por='dono', fixture=False):
    _so_dono(por, prova); j = E.loja.ler(job); C.exigir(j['state'] in ('AWAITING_PUBLICATION_AUTHORIZATION', 'DISPATCH_READY'), 'FORA_DE_HORA', f"este job está {C.PT[j['state']]}"); x = (E.cfg.get('destinos') or {}).get(destino); C.exigir(x, 'DESTINO_DESCONHECIDO', f'{destino} não está em esteira.json'); C.exigir(x.get('conta') and x['conta'] != 'A CONFIRMAR', 'CONTA_NAO_CONFIRMADA', f'ninguém confirmou ainda qual é a conta de {destino} deste canal', estado='WAITING_HUMAN', dica=f'escreva o identificador do canal em esteira.json, destinos.{destino}.conta')
    pac = abrir_pacote(E, j); C.exigir(any(a['tipo'] == 'video' and a['valida'] and a['preso_a']['master'] == pac['master'] and a['preso_a']['metadados'] == pac['metadados'] for a in E.loja.aprovacoes(j['job_id'])), 'SEM_APROVACAO_DO_VIDEO', 'este arquivo não tem a sua aprovação')
    t = datetime.fromisoformat(janela); C.exigir(t.tzinfo is not None, 'HORA_SEM_FUSO', 'a hora precisa do fuso, por exemplo 2026-12-26T16:00-03:00')
    a = dict(master=pac['master'], metadados=pac['metadados'], plataforma=destino, conta=x['conta'], a_partir_de=t.isoformat()); E.loja.aprovar(j['job_id'], 'publicacao', a, por, prova, fixture); j['approvals'].append(dict(tipo='publicacao', preso_a=a, fixture=fixture, em=L.agora())); E.loja.mudar(j, 'DISPATCH_READY', 'dono' if not fixture else 'fixture', f'autorizado para {destino}'); return j


def autorizados(E, j, pac):
    """Última autorização válida por destino que ainda bate com o pacote e com a conta configurada."""
    d = {}
    for a in E.loja.aprovacoes(j['job_id']):
        if a['tipo'] == 'publicacao' and a['valida']: d[a['preso_a']['plataforma']] = a
    for n, a in d.items():
        p = a['preso_a']; C.exigir(p['master'] == pac['master'], 'HASH_DIFERENTE', f'a autorização de {n} é de outro arquivo'); C.exigir(p['metadados'] == pac['metadados'], 'TEXTO_PUBLICO_MUDOU', f'a autorização de {n} é de outro título ou descrição'); C.exigir((E.cfg['destinos'].get(n) or {}).get('conta') == p['conta'], 'CONTA_ERRADA', f"a autorização de {n} vale para {p['conta']}")
    C.exigir(d, 'SEM_AUTORIZACAO', 'nenhum destino autorizado', estado='WAITING_HUMAN'); return d


def despachar(E, job, simular=True, adaptadores=None, agora=None, tentativas=3, dormir=time.sleep):
    j = E.loja.ler(job); C.exigir(j['state'] in ('DISPATCH_READY', 'FAILED_RETRYABLE'), 'SEM_AUTORIZACAO', f"este job está {C.PT[j['state']]}; publicar pede vídeo aprovado e destino autorizado"); pac = abrir_pacote(E, j); d = autorizados(E, j, pac); f = E.ficha(j['episode_id'])
    b = P.barrados(P.passar('publicação', j, 'envio', P.publicacao, E.raiz, dict(f, publicacao=pac['publicacao']), pac['formato'], simular, E.publico)); C.exigir(not b, b and b[0]['code'], b and (b[0]['evidence'] or b[0]['code']), dica=b and b[0]['fix_hint'])
    pend = P.passar('editorial', j, 'envio', P.editorial, E.raiz, f, E.beats(f)); b = P.barrados(pend); C.exigir(not b, b and b[0]['code'], b and b[0]['evidence'])
    res = {}
    if simular:
        with sem_rede():
            for n, a in d.items():
                A = (adaptadores or {}).get(n) or Adaptador(n, a['preso_a']['conta']); er = A.validar(pac); ch = _chave(j, n, a); req = A.montar(pac, ch); C.exigir(not er, 'PACOTE_INVALIDO', '; '.join(er)); C.exigir(not P.SEGREDO.search(json.dumps(req)), 'SEGREDO_NO_PEDIDO', 'o pedido levaria uma chave'); _registrar(E, j, a, 'SIMULADO', ch, simulado=1); res[n] = dict(situacao='simulado: nada foi enviado', pedido=req)
        E.loja.mudar(j, motivo='envio simulado, sem rede: ' + ', '.join(res)); return j, res
    ad = adaptadores or {}; C.exigir((E.cfg.get('publicacao') or {}).get('ao_vivo') is True and j['publish_mode'] == 'ao_vivo', 'ENVIO_DESLIGADO', 'o envio real está desligado nesta fábrica', dica='o publicador atual continua cuidando das postagens')
    for n, a in d.items():
        A = ad.get(n); C.exigir(A, 'SEM_ADAPTADOR_REAL', f'não há envio real ligado para {n}'); C.exigir(A.so_teste or not (a['fixture'] or pac['fixture']), 'APROVACAO_SIMULADA', 'aprovação de teste não publica')
    if j['state'] == 'FAILED_RETRYABLE': E.loja.mudar(j, 'DISPATCH_READY', motivo='nova tentativa')
    t = agora or datetime.now().astimezone(); prontos = {n: a for n, a in d.items() if datetime.fromisoformat(a['preso_a']['a_partir_de']) <= t}; C.exigir(prontos, 'ANTES_DA_HORA', 'a janela autorizada ainda não chegou', estado='WAITING_HUMAN')
    with E.loja.trava(f"envio:{j['episode_id']}", f"{os.getpid()}:{random.random()}"):
        for n, a in prontos.items():
            x = _linha(E, j, a)
            C.exigir(not x or x['estado'] not in ('ENVIANDO', 'DUVIDA'), 'CONCILIAR_ANTES', f'{n}: não sei se o envio anterior subiu', estado='UNKNOWN_REMOTE_STATUS', dica='rode conciliar')
        E.loja.mudar(j, 'UPLOAD_PENDING', motivo='começando o envio')
        for n, a in prontos.items():
            x = _linha(E, j, a)
            if x and x['estado'] == 'CONFIRMADO': res[n] = dict(situacao='já tinha subido', id=x['remoto']); continue
            res[n] = _um(E, j, a, ad[n], pac, tentativas, dormir)
        return _fechar(E, j, d), res


def _um(E, j, a, A, pac, tentativas, dormir):
    ch = _chave(j, A.plataforma, a)
    for i in range(tentativas):
        try:
            c = A.quem_sou()
            if c != a['preso_a']['conta']: _registrar(E, j, a, 'FALHOU', ch, erro=f'conectado na conta errada: {c}'); return dict(situacao='conta errada', erro=c)
            _registrar(E, j, a, 'ENVIANDO', ch, soma=1); rid = A.enviar(A.montar(pac, ch)); _registrar(E, j, a, 'CONFIRMADO', ch, remoto=rid); return dict(situacao='confirmado', id=rid)
        except Passageiro as e:
            _registrar(E, j, a, 'TENTAR_DE_NOVO', ch, erro=str(e))
            if i == tentativas - 1: return dict(situacao='tentar depois', erro=str(e))
            dormir(e.espera or min(60, 2 ** i) * random.uniform(.5, 1))
        except Ambiguo as e: _registrar(E, j, a, 'DUVIDA', ch, erro=str(e)); return dict(situacao='não sei se subiu', erro=str(e))
        except Definitivo as e: _registrar(E, j, a, 'FALHOU', ch, erro=str(e)); return dict(situacao='recusado', erro=str(e))


def _chave(j, plataforma, a): return C.sha([j['episode_id'], plataforma, a['preso_a']['conta'], a['preso_a']['master']])[:24]
def _linha(E, j, a, simulado=0):
    with E.loja.con(False) as c: r = c.execute('SELECT * FROM envios WHERE episode_id=? AND plataforma=? AND conta=? AND sha=? AND simulado=?', (j['episode_id'], a['preso_a']['plataforma'], a['preso_a']['conta'], a['preso_a']['master'], simulado)).fetchone(); return dict(r) if r else None
def _registrar(E, j, a, estado, ch, remoto=None, erro=None, soma=0, simulado=0):
    p = a['preso_a']
    with E.loja.con() as c: c.execute('INSERT INTO envios VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO UPDATE SET estado=excluded.estado, remoto=COALESCE(excluded.remoto, remoto), tentativas=tentativas+excluded.tentativas, em=excluded.em, erro=excluded.erro', (j['episode_id'], p['plataforma'], p['conta'], p['master'], estado, ch, remoto, soma, L.agora(), erro and P.ocultar(erro), simulado))


def _fechar(E, j, d):
    S = {n: (_linha(E, j, a) or {}).get('estado') for n, a in d.items()}; v = set(S.values()); para = 'UNKNOWN_REMOTE_STATUS' if v & {'DUVIDA', 'ENVIANDO'} else 'UPLOAD_CONFIRMED' if v == {'CONFIRMADO'} else 'FAILED_FINAL' if v <= {'FALHOU', 'CONFIRMADO'} else 'FAILED_RETRYABLE'
    E.loja.mudar(j, para, motivo=', '.join(f'{n}: {x or "na fila"}' for n, x in S.items()))
    if para != 'UPLOAD_CONFIRMED': E.loja.avisar(f"{j['job_id']}:envio:{para}", j['channel'], j['job_id'], f"{j['episode_id']}: {C.PT[para]}")
    return j


def conciliar(E, job, adaptadores):
    """Pergunta à plataforma o que aconteceu com cada envio em dúvida. Achou: confirma. Não achou: volta para a fila, sem enviar."""
    j = E.loja.ler(job); C.exigir(j['state'] in ('UNKNOWN_REMOTE_STATUS', 'UPLOAD_PENDING', 'UPLOAD_CONFIRMED'), 'NADA_A_CONCILIAR', f"este job está {C.PT[j['state']]}"); pac = abrir_pacote(E, j); d = autorizados(E, j, pac); res = {}
    if j['state'] == 'UPLOAD_PENDING': E.loja.mudar(j, 'UNKNOWN_REMOTE_STATUS', motivo='o envio foi interrompido')
    for n, a in d.items():
        x = _linha(E, j, a); A = adaptadores.get(n); C.exigir(A, 'SEM_ADAPTADOR_REAL', f'não há como perguntar para {n}: confira no site da plataforma')
        if x and x['estado'] in ('ENVIANDO', 'DUVIDA'):
            try: rid = A.procurar(x['chave'])
            except (Passageiro, Ambiguo, Definitivo) as e: res[n] = f'continuo sem saber: {e}'; continue
            _registrar(E, j, a, 'CONFIRMADO' if rid else 'TENTAR_DE_NOVO', x['chave'], remoto=rid); res[n] = f'estava lá: {rid}' if rid else 'não subiu; pode enviar de novo'
        elif x: res[n] = x['estado'].lower()
    v = {(_linha(E, j, a) or {}).get('estado') for a in d.values()}
    if j['state'] == 'UNKNOWN_REMOTE_STATUS' and not v & {'ENVIANDO', 'DUVIDA'}: E.loja.mudar(j, 'UPLOAD_CONFIRMED' if v == {'CONFIRMADO'} else 'DISPATCH_READY', motivo='conciliado: ' + json.dumps(res, ensure_ascii=False))
    if j['state'] == 'UPLOAD_CONFIRMED' and all(adaptadores[n].situacao(_linha(E, j, a)['remoto']) == 'publicado' for n, a in d.items()): E.loja.mudar(j, 'PUBLISHED', motivo='a plataforma mostra como publicado')
    return j, res


def liberado_para_o_publicador(E, mp4, plataforma):
    """Pergunta que o publicador antigo poderá fazer quando o dono ligar o portão: este arquivo exato tem autorização para esta plataforma?"""
    h = C.sha_arquivo(mp4)
    for j in E.loja.todos():
        if j['state'] not in ('DISPATCH_READY', 'FAILED_RETRYABLE'): continue
        for a in E.loja.aprovacoes(j['job_id']):
            if a['tipo'] == 'publicacao' and a['valida'] and not a['fixture'] and a['preso_a']['master'] == h and a['preso_a']['plataforma'] == plataforma: return True, f"autorizado em {a['em']} para {a['preso_a']['conta']}"
    return False, 'este arquivo não tem autorização do dono na esteira'
