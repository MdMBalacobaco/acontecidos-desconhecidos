"""O motor: planeja, roda etapa por etapa, guarda o que ficou pronto, para quando precisa de alguém e continua de onde parou."""
import ctypes, glob, json, os, random, re, shutil, signal, subprocess, sys, threading, time, uuid
from . import VERSAO, contrato as C, loja as L, cache as K, longo as G, portoes as P

NUCLEO = P.NUCLEO
PASSAGEIRO = re.compile(r'ECONNRESET|ETIMEDOUT|EAI_AGAIN|socket hang up|HTTP (?:429|502|503|504)|Resource temporarily unavailable|contexto WebGL perdido', re.I)
SEGREDO_ENV = re.compile(r'TOKEN|SECRET|PASSWORD|REFRESH|API_?KEY|CREDENTIAL', re.I)


def ler_json(p, codigo='FALTA_ARQUIVO'):
    try: return json.load(open(p, encoding='utf-8'))
    except FileNotFoundError: raise C.Erro(codigo, f'não achei {p}', 'WAITING_ASSET')
    except ValueError as e: raise C.Erro('JSON_INVALIDO', f'{p}: {e}')


class Esteira:
    def __init__(s, raiz, py=None, comum=None):
        s.raiz = os.path.realpath(raiz); s.cfg = ler_json(os.path.join(s.raiz, 'esteira.json'), 'SEM_CONFIGURACAO'); s.casa = os.path.join(s.raiz, '.esteira'); s.loja = L.Loja(s.casa); s.cache = K.Cache(os.path.join(s.casa, 'cache'))
        s.py = py or os.environ.get('ESTEIRA_PY') or sys.executable; s.comum = L.Loja(comum or os.environ.get('ESTEIRA_COMUM') or os.path.expanduser('~/.esteira_comum'))     # travas que valem para as quatro fábricas na mesma máquina
        s.publico = bool(ler_json(os.path.join(s.raiz, 'canal.json')).get('publico'))

    # --- episódio e contexto
    def ficha(s, ep):
        C.ident(ep); p = C.dentro(s.raiz, f'esteira/episodios/{ep}.json'); f = ler_json(p, 'EPISODIO_SEM_FICHA')
        for k in ('episode_id', 'canal', 'roteiro') + (('longo',) if 'longo' in f else ('voz_plano', 'projeto')): C.exigir(isinstance(f.get(k), str) and f[k], 'FICHA_INCOMPLETA', f'falta {k} em esteira/episodios/{ep}.json')
        C.exigir(f['episode_id'] == ep, 'FICHA_INCOMPLETA', 'episode_id diferente do nome do arquivo'); [C.dentro(s.raiz, f[k]) for k in ('voz_plano', 'projeto', 'longo') if k in f]; return f

    # --- vídeo longo: os capítulos passam pelas mesmas etapas dos curtos, um relógio só junta tudo (longo.py)
    def contrato(s, f):
        c = ler_json(C.dentro(s.raiz, f['longo']), 'SEM_CONTRATO_DO_LONGO'); e = G.validar(c); C.exigir(not e, 'CONTRATO_DO_LONGO', '; '.join(e[:6])); C.exigir(c['episode_id'] == f['episode_id'], 'CONTRATO_DO_LONGO', 'o contrato é de outro episódio'); [C.ident(x['id']) for x in c['chapters']]; return c

    def passos(s, f, v):
        """[(etapa, contexto)] na ordem. Curto: as etapas do esteira.json. Longo: cada etapa em todos os capítulos (a voz inteira primeiro, para a cota parar cedo) e, no fim, a montagem."""
        if 'longo' not in f: return [(e, v) for e in s.cfg['etapas']]
        g = s.cfg.get('longo'); C.exigir(g, 'SEM_LONGO', 'esta fábrica não tem a parte "longo" no esteira.json'); c = s.contrato(f); por = {e['id']: e for e in s.cfg['etapas']}; o = []
        for n in g['capitulo']:
            for x in c['chapters']:
                if n in (x.get('aproveita') or {}): continue
                b = dict(por[n], **(g.get('troca') or {}).get(n, {})); b.update(id=f"{n}.{x['projeto'].split('/')[-1]}", _pre=x['id'] + '.', saidas={f"{x['id']}.{k}": p for k, p in b.get('saidas', {}).items()}); b['entradas'] = [*b.get('entradas', []), *([p for p in [*c['common_assets'], *x['asset_manifest']] if '/' in p] if b.get('recurso') == 'render' else [])]      # peça comum que muda refaz o desenho
                o.append((b, s.contexto_cap(f, x, v)))
        return o + [(dict(e, _plano=True), v) for e in g['final']]

    def contexto_cap(s, f, x, v):
        w = dict(v, projeto=x['projeto'], projeto_id=x['projeto'].split('/')[-1], capitulo=x['id'], trab=os.path.join(v['trab'], 'cap_' + C.ident(x['id'])), _quadros=s.cfg['longo']['quadros'], **{k: str(y) for k, y in (x.get('parametros') or {}).items()})
        if x.get('voz_plano'): w['voz_plano'] = x['voz_plano']
        if x.get('janela'): w['_janela'] = x['janela']
        for n, r in (s.cfg.get('derivados') or {}).items(): C.exigir(w.get(r['de']) in r['valores'], 'CONFIG', f'{n}: o capítulo {x["id"]} diz {r["de"]}={w.get(r["de"])!r}'); w[n] = s.por(r['valores'][w[r['de']]], w)
        return w

    def plano_longo(s, j, f, v):
        """A hora global sai do tamanho real de cada capítulo. Nada disto é escrito à mão."""
        c = s.contrato(f); W = {x['id']: s.contexto_cap(f, x, v) for x in c['chapters']}; R = G.relogio(c, {i: s.quadros(w) for i, w in W.items()}); P_ = s.cfg['longo']['arquivos']
        for x in R: x.update({n: os.path.join(s.raiz, s.por(p, W[x['id']])) for n, p in P_.items()}); x['conteudo'] = {n: C.sha_arquivo(x[n]) for n in ('timeline', 'voz') if x.get(n) and os.path.isfile(x[n])}      # palavra trocada sem mudar a duração também refaz as legendas
        d = dict(episodio=f['episode_id'], fps=c['fps'], sr=G.SR, quadros=sum(x['duration_frames'] for x in R), capitulos=R, contrato_sha=C.sha(c)); L.gravar(os.path.join(v['trab'], 'longo.json'), d); return d

    def beats(s, f):
        if 'longo' not in f: return ler_json(C.dentro(s.raiz, f['voz_plano']))
        return dict(beats=[b for x in s.contrato(f)['chapters'] if x.get('voz_plano') for b in ler_json(C.dentro(s.raiz, x['voz_plano']))['beats']])

    def projetos(s, f): return [x['projeto'] for x in s.contrato(f)['chapters']] if 'longo' in f else [f['projeto']]

    def pasta(s, j): return os.path.join(s.casa, 'jobs', j['job_id'])
    def contexto(s, j, f):
        v = {k: str(x) for k, x in f.items() if isinstance(x, (str, int, float))}; v.update({k: str(x) for k, x in (f.get('parametros') or {}).items()}); q = C.FORMATOS[j['target_format']]
        for n, r in ({} if 'longo' in f else s.cfg.get('derivados') or {}).items():   # no longo cada capítulo resolve o seu; ex.: a pasta onde o renderizador grava muda com o modo da câmera
            C.exigir(v.get(r['de']) in r['valores'], 'CONFIG', f'{n}: a ficha diz {r["de"]}={v.get(r["de"])!r} e o esteira.json só conhece {", ".join(r["valores"])}'); v[n] = s.por(r['valores'][v[r['de']]], v)
        return dict(v, trab=s.pasta(j), formato_alvo=j['target_format'], py=s.py, nucleo=NUCLEO, raiz=s.raiz, escala=str(q['largura'] / q.get('base', 1080)), trabalhadores=s.trabalhadores())

    def trabalhadores(s):
        """Quantos navegadores desenham ao mesmo tempo. ESTEIRA_TRABALHADORES vale só para esta máquina e ganha do esteira.json; a imagem é a mesma, por isso não entra na chave do cache."""
        n = os.environ.get('ESTEIRA_TRABALHADORES') or str(s.cfg.get('trabalhadores', 2)); C.exigir(n.isdigit() and 1 <= int(n) <= 16, 'CONFIG', f'trabalhadores tem de ser um número de 1 a 16, veio {n!r}'); return n

    @staticmethod
    def por(x, v):
        def t(m): C.exigir(m[1] in v, 'CONFIG', f'esteira.json usa {{{m[1]}}} e a ficha não tem esse campo'); return v[m[1]]
        return re.sub(r'\{([a-z_0-9]+)\}', t, x) if isinstance(x, str) else [Esteira.por(y, v) for y in x] if isinstance(x, list) else {Esteira.por(k, v): Esteira.por(y, v) for k, y in x.items()} if isinstance(x, dict) else x

    def perfis(s):
        g = lambda *a: C.sha({p: K.sha_rapido(os.path.join(s.raiz, p)) for p in a if os.path.exists(os.path.join(s.raiz, p))})
        return dict(channel_profile_sha=g('canal.json', 'editorial/perfil.json'), rendering_profile_sha=C.sha([s.cfg.get('etapas'), g('visual.json', 'kit/visual.json', 'som/perfil.json')]), voice_profile_sha=g('editorial/voz.json'))

    # --- planejar
    def planejar(s, ep, formato='publicacao', modo='desligado'):
        f = s.ficha(ep); formato = {'publicacao': 'longo', 'previa': 'longo_previa'}.get(formato, formato) if 'longo' in f else formato; C.exigir(formato in C.FORMATOS and formato.startswith('longo') == ('longo' in f), 'FORMATO', f'formato que não serve para este episódio: {formato}'); r = subprocess.run(['git', '-C', s.raiz, 'rev-parse', 'HEAD'], capture_output=True, text=True)
        j = dict.fromkeys(C.CAMPOS); j.update(job_id=f'{ep}-{time.strftime("%Y%m%d%H%M%S", time.gmtime())}-{uuid.uuid4().hex[:4]}', episode_id=ep, channel=f['canal'], schema_version=C.SCHEMA, source_revision=r.stdout.strip() or None, input_artifact_hashes={}, target_format=formato,
            stages=[], state='PRODUCTION_PLAN', created_at=L.agora(), attempt=0, stage_output_manifest={}, approvals=[], artifact_paths={}, resume_token=uuid.uuid4().hex, dry_run=modo != 'ao_vivo', publish_mode=modo, **s.perfis()); j['stages'] = [dict(id=e['id'], state=e['estado'], status='falta') for e, _v in s.passos(f, s.contexto(j, f))]
        s.loja.novo(j, 'planejado'); return j

    def previsao(s, j):
        """O que será reaproveitado e o que vai rodar, sem rodar nada."""
        f = s.ficha(j['episode_id']); v = s.contexto(j, f); out = []; sujo = set()
        for e, v in s.passos(f, v):
            if e.get('_plano') and sujo: out.append((e['id'], 'espera os capítulos')); continue
            if set(e.get('depende', [])) & sujo: out.append((e['id'], 'depende de etapa que vai mudar')); sujo.add(e['id']); continue
            try: k = s.chave(e, v); tem = os.path.exists(os.path.join(s.cache.onde(e['id'], k), 'manifesto.json')); out.append((e['id'], 'pronto no cache' if tem else 'vai rodar'))
            except C.Erro as x: tem = False; out.append((e['id'], 'vai rodar' + ('' if sujo else f' ({x.codigo}: {x})')))
            if not tem: sujo.add(e['id'])
        return out

    # --- chave e execução de uma etapa
    def chave(s, e, v):
        ent = K.entradas(s.raiz, s.por(e.get('entradas', []), v)); cmds = [[x for x in c] for c in s.por(e.get('comandos', []), dict(v, **{x: '{' + x + '}' for x in ('trab', 'raiz', 'py', 'nucleo', 'f0', 'f1', 'f1x', 's0', 's1', 'parte', 'nome', 'trabalhadores', 'total', 'ultimo')}))]
        tr = os.path.relpath(v['trab'], s.raiz); s._ent = ent = {n.replace(tr, '{trab}'): h for n, h in ent.items()}; return K.chave(e['id'], cmds, ent, [e.get('versao', 1), C.SCHEMA] + ([v['formato_alvo']] if e['estado'] == 'RENDER' or 'imagem' in e.get('saidas', {}) else []))

    def ambiente(s, e, erro):
        a = {k: x for k, x in os.environ.items() if not SEGREDO_ENV.search(k) or (e.get('gasta_cota') and s.gerar_voz)}; a.update(ESTEIRA_ERRO=erro, ESTEIRA_CHAVE=s._chave, PYTHONDONTWRITEBYTECODE='1', **{k: str(x).replace('{trabalhadores}', s.trabalhadores()) for k, x in e.get('ambiente', {}).items()})
        a['PATH'] = os.path.dirname(s.py) + os.pathsep + a.get('PATH', '') if os.sep in s.py else a.get('PATH', ''); return a

    def executar(s, argv, e, j, perdeu, prazo):
        """Um programa, sem shell. Morre junto com a esteira, com o cancelamento e com o prazo."""
        reg = os.path.join(s.pasta(j), 'registros', f"{e['id']}.log"); os.makedirs(os.path.dirname(reg), exist_ok=True); erro = os.path.join(s.pasta(j), f".erro_{e['id']}.json")
        if os.path.exists(erro): os.remove(erro)
        def nasce():
            try: ctypes.CDLL(None).prctl(1, signal.SIGKILL)       # Linux: se a esteira morrer, o filho morre
            except Exception: pass
        cwd = C.dentro(s.raiz, s._pasta_cmd or '.')
        with open(reg, 'a', encoding='utf-8') as f: f.write(f'\n$ {" ".join(argv)}\n'); ini = f.tell()
        with open(reg, 'ab') as f:
            try: p = subprocess.Popen(argv, cwd=cwd, stdout=f, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, env=s.ambiente(e, erro), start_new_session=True, preexec_fn=nasce)
            except FileNotFoundError: raise C.Erro('FERRAMENTA_FALTANDO', f'não achei o programa {argv[0]}')
            motivo = None
            while p.poll() is None:
                if s.loja.cancelado(j['job_id']): motivo = C.Erro('CANCELADO', 'cancelado por pedido', 'CANCELLED')
                elif perdeu.is_set(): motivo = C.Erro('TRAVA_PERDIDA', 'outra esteira assumiu este job', 'FAILED_RETRYABLE')
                elif time.time() > prazo: motivo = C.Erro('DEMOROU_DEMAIS', f"{e['id']} passou de {e.get('tempo_max_s', 3600)} s", 'FAILED_RETRYABLE')
                if motivo: break
                try: p.wait(.15)
                except subprocess.TimeoutExpired: pass
            if motivo:
                for sig in (signal.SIGTERM, signal.SIGKILL):
                    try: os.killpg(p.pid, sig)
                    except ProcessLookupError: break
                    try: p.wait(3)
                    except subprocess.TimeoutExpired: continue
                p.wait(); raise motivo
        with open(reg, encoding='utf-8', errors='replace') as f: f.seek(ini); saiu = f.read()[-4000:]
        if P.SEGREDO.search(saiu): t = open(reg, encoding='utf-8', errors='replace').read(); L.gravar(reg, P.ocultar(t).encode())
        if p.returncode == 0: return
        if os.path.exists(erro): x = json.load(open(erro, encoding='utf-8')); raise C.Erro(x['codigo'], x['texto'], x['estado'], x.get('dica', ''))
        fim = ' | '.join(x for x in P.ocultar(saiu).strip().splitlines()[-3:])[-300:]
        if p.returncode == 75 or PASSAGEIRO.search(saiu): raise C.Erro('PASSAGEIRO', fim, 'FAILED_RETRYABLE')
        raise C.Erro('COMANDO_FALHOU', f"{e['id']} saiu com {p.returncode}: {fim}", 'FAILED_FINAL', f'leia {os.path.relpath(reg, s.raiz)}')

    def insistir(s, argv, e, j, perdeu, prazo):
        n = int(e.get('tentativas', 1))
        for i in range(n):
            try: return s.executar(argv, e, j, perdeu, prazo)
            except C.Erro as x:
                if x.codigo != 'PASSAGEIRO' or i == n - 1: raise
                w = min(e.get('espera_max_s', 60), e.get('espera_s', 2) * 2 ** i) * random.uniform(.5, 1); s.loja.mudar(j, motivo=f"{e['id']}: falha passageira, tentativa {i + 2} de {n} em {w:.1f} s")
                if time.time() + w > prazo: raise
                time.sleep(w)

    def quadros(s, v):
        q = s.por(v.get('_quadros') or s.cfg['quadros'], v); x = ler_json(os.path.join(s.raiz, q['de']))
        for k in q['campo'].split('.'): x = x[int(k)] if isinstance(x, list) else x[k]
        return int(x) if q.get('unidade') == 'quadros' else {'cima': lambda y: int(-(-y // 1)), 'perto': round, 'baixo': int}[q.get('arredonda', 'perto')](round(x * 30, 4))

    def faixa(s, v): N = s.quadros(v); a, b = v.get('_janela') or (0, N); return a, min(b, N)     # trecho só existe em teste de longo

    def etapa(s, e, j, f, v, perdeu):
        s._pasta_cmd = s.por(e.get('pasta', '.'), v); k = s.chave(e, v); ent = s._ent; dest = {n: C.dentro(s.raiz, p) for n, p in s.por(e.get('saidas', {}), v).items()}; velhos = os.path.join(s.casa, 'anteriores', C.ident(j['episode_id'])); t0 = time.time()
        man = s.cache.pegar(e['id'], k); reuso = man is not None
        if man is None:
            for p in dest.values():
                if os.path.isfile(p): K.preservar(p, velhos)
                os.makedirs(os.path.dirname(p), exist_ok=True)
            if e.get('usa_total'): n = s.quadros(v); v = dict(v, total=str(n), ultimo=str(n - 1))
            prazo = time.time() + e.get('tempo_max_s', 3600); mais = ['--gerar'] if e.get('gasta_cota') and s.gerar_voz else []; s._chave = k; roda = lambda v: [s.insistir(a + mais, e, j, perdeu, prazo) for a in s.por(e['comandos'], v)]
            if e.get('manual'): raise C.Erro('FALTA_ARQUIVO', e['manual'], 'WAITING_ASSET')
            if e.get('fatia'): s.fatiar(e, j, v, k, dest, roda)
            else: roda(v)
            for n, p in dest.items(): C.exigir(os.path.isfile(p) and os.path.getsize(p) > 0, 'SAIDA_NAO_APARECEU', f"{e['id']} terminou sem gerar {os.path.relpath(p, s.raiz)}", estado='FAILED_FINAL')
            C.exigir(s.chave(e, v) == k, 'ENTRADA_MUDOU_NO_MEIO', f"um arquivo de entrada de {e['id']} mudou enquanto rodava", estado='FAILED_RETRYABLE', dica='rode de novo')
            man = s.cache.guardar(e['id'], k, dest, dict(origem='feito aqui', episodio=j['episode_id'], entradas=ent, segundos=round(time.time() - t0, 1), esteira=VERSAO))
        s.cache.repor(e['id'], k, man, dest, velhos); return k, man, reuso, round(time.time() - t0, 2)

    def fatiar(s, e, j, v, k, dest, roda):
        """Imagem em pedaços: cada pedaço pronto fica guardado; se cair no meio, só o pedaço aberto é refeito."""
        A0, N = s.faixa(v); T = int(e['fatia']); alvo = next(iter(dest.values())); part = []
        for i, a in enumerate(range(A0, N, T)):
            b = min(N, a + T) - 1; kp = C.sha([k, a, b])[:32]; m = s.cache.pegar(e['id'] + '_parte', kp)
            if m is None:
                nome = f"est_{j['episode_id']}_{v.get('capitulo', '')}{a}"; tmp = os.path.join(s.pasta(j), 'partes', f'{i:03d}.mp4'); os.makedirs(os.path.dirname(tmp), exist_ok=True); vv = dict(v, f0=str(a), f1=str(b), f1x=str(b + 1), s0=repr(a / 30), s1=repr((b + 1) / 30), parte=tmp, nome=nome)
                roda(vv); org = C.dentro(s.raiz, s.por(e['parte_em'], vv)) if e.get('parte_em') else tmp; C.exigir(os.path.isfile(org), 'SAIDA_NAO_APARECEU', f'pedaço {i} não apareceu', estado='FAILED_FINAL')
                m = s.cache.guardar(e['id'] + '_parte', kp, {'parte.mp4': org}, dict(quadros=[a, b])); s.loja.mudar(j, motivo=f'{e["id"]}: quadros {a} a {b} prontos de {N}')
            part.append(os.path.join(s.cache.onde(e['id'] + '_parte', kp), 'arquivos', 'parte.mp4'))
        lista = os.path.join(s.pasta(j), 'partes', 'lista.txt'); L.gravar(lista, ''.join("file '" + p.replace("'", "'\\''") + "'\n" for p in part).encode()); tmp = alvo + '.parte.mp4'
        r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-map', '0:v:0', '-c', 'copy', '-an', tmp], capture_output=True, text=True); C.exigir(r.returncode == 0, 'EMENDA_FALHOU', r.stderr[-200:], estado='FAILED_FINAL'); os.replace(tmp, alvo)

    def adotar(s, job, etapa, arquivos, prova):
        """Usa um arquivo que já existe como resultado da etapa. Fica marcado como importado, com a prova; os portões olham igual."""
        j = s.loja.ler(job); f = s.ficha(j['episode_id']); e, v = next(((e, w) for e, w in s.passos(f, s.contexto(j, f)) if e['id'] == etapa), (None, None)); C.exigir(e, 'ETAPA_NAO_EXISTE', etapa); C.exigir(len(prova.strip()) >= 12, 'SEM_PROVA', 'diga de onde o arquivo veio'); s._pasta_cmd = '.'; k = s.chave(e, v); quer = s.por(e['saidas'], v)
        C.exigir(set(arquivos) == set(quer), 'ARQUIVOS_ERRADOS', f'esta etapa entrega: {", ".join(quer)}')
        for p in arquivos.values(): C.exigir(os.path.isfile(p), 'FALTA_ARQUIVO', p)
        s.cache.guardar(etapa, k, arquivos, dict(origem='importado', prova=prova, episodio=j['episode_id'], entradas=s._ent)); s.loja.mudar(j, motivo=f'{etapa}: arquivo importado ({prova})'); return k

    # --- rodar
    def rodar(s, job, gerar_voz=False, ate=None, livre_mb=None):
        s.gerar_voz = gerar_voz; j = s.loja.ler(job); C.exigir(j['state'] not in C.FINAIS, 'JOB_ENCERRADO', f"este job está {C.PT[j['state']]}"); C.exigir(j['state'] not in ('UPLOAD_PENDING', 'UNKNOWN_REMOTE_STATUS', 'UPLOAD_CONFIRMED'), 'ENVIO_EM_CURSO', 'o vídeo já saiu ou pode ter saído: use conciliar')
        dono = f"{j['job_id']}:{uuid.uuid4().hex[:6]}"
        with s.loja.trava(f"job:{j['episode_id']}", dono, s.cfg.get('ttl_s', 30)) as perdeu:
            j = s.loja.ler(job); s.loja.pedir_cancelamento(j['job_id'], 0)
            if j['state'] in C.TRABALHO[1:]: s.loja.mudar(j, 'FAILED_RETRYABLE', motivo='a execução anterior foi interrompida')
            j.update(lock_owner=dono, heartbeat=L.agora(), attempt=(j['attempt'] or 0) + 1, started_at=j['started_at'] or L.agora(), error_code=None)
            try: return s._rodar(j, perdeu, ate, livre_mb)
            except C.Erro as x: return s.parar(j, x)
            except BaseException as x:
                if j['state'] in C.TRABALHO: s.parar(j, C.Erro('INTERROMPIDO' if isinstance(x, KeyboardInterrupt) else 'ERRO_INTERNO', f'{type(x).__name__}: {x}', 'FAILED_RETRYABLE'))
                raise

    def parar(s, j, x):
        j.update(error_code=x.codigo, lock_owner=None, current_stage=j.get('current_stage')); est = x.estado if x.estado in C.T.get(j['state'], ()) else 'BLOCKED'; s.loja.mudar(j, est, motivo=f'{x.codigo}: {x}', dados=dict(dica=x.dica, achados=getattr(x, 'achados', None)))
        s.loja.avisar(f"{j['job_id']}:{j['current_stage']}:{x.codigo}", j['channel'], j['job_id'], f"{j['episode_id']}: {C.PT[est]}. {x}" + (f' {x.dica}.' if x.dica else '')); return j

    def conferir(s, j, etapa, achados):
        """Guarda os achados e para no primeiro que barra."""
        p = os.path.join(s.pasta(j), 'portoes.json'); d = [x for x in (json.load(open(p, encoding='utf-8')) if os.path.exists(p) else []) if x['stage'] != etapa]; L.gravar(p, d + achados); b = sorted(P.barrados(achados), key=lambda x: x['code'] not in ('ROTEIRO_RECUSADO', 'SERIE_DESLIGADA', 'IDEIA_RECUSADA'))      # a decisão do dono aparece antes de qualquer pendência técnica
        if b: x = C.Erro(b[0]['code'], b[0]['evidence'] or b[0]['code'], 'WAITING_HUMAN' if b[0]['code'] == 'SEM_APROVACAO_DO_TEXTO' else 'BLOCKED', b[0]['fix_hint']); x.achados = list(dict.fromkeys(y['code'] for y in b)); raise x

    def _rodar(s, j, perdeu, ate, livre_mb):
        s.loja.mudar(j, 'PREFLIGHT', motivo='conferência inicial'); f = s.ficha(j['episode_id']); v = s.contexto(j, f); plano = s.beats(f); j['current_stage'] = 'preflight'; g = {}
        teste = 'longo' in f and s.contrato(f).get('teste_tecnico')
        def ed(F):
            if teste: g['sha'] = None; F.avisa('TESTE_TECNICO', False, str(teste), 'serve para provar a montagem; nunca vira vídeo para aprovar')
            else: g['sha'] = P.editorial(F, s.raiz, f, plano)
        A = P.passar('editorial', j, 'preflight', ed) + P.passar('produção', j, 'preflight', P.producao, s.raiz, f, s.cfg, s.py, livre_mb) + P.passar('rascunho', j, 'preflight', P.rascunho, s.raiz, s.projetos(f)) + P.passar('licenças', j, 'preflight', P.licencas, s.raiz, s.py, f.get('sons') or []) + P.passar('privacidade', j, 'preflight', P.privacidade, json.dumps(f, ensure_ascii=False), s.publico)
        s.conferir(j, 'preflight', A); j.update(approved_script_sha=g['sha'], quota_snapshot=s.cota(), **s.perfis())
        for e, v in s.passos(f, v):
            if e.get('_plano'): s.plano_longo(j, f, v)
            C.exigir(not s.loja.cancelado(j['job_id']), 'CANCELADO', 'cancelado por pedido', estado='CANCELLED'); C.exigir(not perdeu.is_set(), 'TRAVA_PERDIDA', 'outra esteira assumiu este job', estado='FAILED_RETRYABLE')
            j['current_stage'] = e['id']; st = next((x for x in j['stages'] if x['id'] == e['id']), None)
            if st is None: j['stages'].append(st := dict(id=e['id'], state=e['estado']))
            s.andar(j, e['estado'])
            if e.get('recurso') and s.cache.pegar(e['id'], s.chave(e, v)) is None:
                with s.comum.trava(f"recurso:{e['recurso']}", j['lock_owner'], s.cfg.get('ttl_s', 30), esperar=s.cfg.get('espera_recurso_s', 0)) as p2: k, man, re_, seg = s.etapa(e, j, f, v, p2)
            else: k, man, re_, seg = s.etapa(e, j, f, v, perdeu)
            st.update(status='reaproveitado' if re_ else 'feito', key=k, seconds=seg, origin=man.get('origem')); j['stage_output_manifest'][e['id']] = [dict(name=a['nome'], sha256=a['sha256'], bytes=a['bytes']) for a in man['arquivos']]; j['input_artifact_hashes'].update(man.get('entradas') or {}); j['heartbeat'] = L.agora()
            j['artifact_paths'].update({n: os.path.relpath(C.dentro(s.raiz, p), s.raiz) for n, p in s.por(e.get('saidas', {}), v).items()}); s.loja.mudar(j, motivo=f"{e['id']}: {st['status']} em {seg} s"); s.conferir(j, e['id'], s.portao(e, j, f, v, plano))
            if ate == e['id']: s.parar(j, C.Erro('PAROU_ONDE_PEDIDO', f"parei depois de {e['id']}", 'WAITING_HUMAN')); return j
        s.andar(j, 'FINAL_QA'); j['current_stage'] = 'final'; v = s.contexto(j, f); s.conferir(j, 'final', s.final(j, f, v)); C.exigir(not teste, 'TESTE_NAO_PROMOVE', 'montagem conferida; é material de teste e não segue para aprovação', estado='WAITING_HUMAN'); mid = C.sha_arquivo(os.path.join(s.raiz, j['artifact_paths']['master'])); j['public_metadata_sha'] = C.sha(f.get('publicacao') or {})
        j.update(lock_owner=None, completed_at=L.agora()); s.loja.mudar(j, 'AWAITING_FINAL_APPROVAL', motivo=f'pronto para você ver (arquivo {mid[:12]})'); s.loja.avisar(f"{j['job_id']}:ver:{mid[:12]}", j['channel'], j['job_id'], f"{j['episode_id']}: o vídeo está pronto para você assistir."); s.queda(j, mid); return j

    def andar(s, j, para):
        """Anda pelos estados do meio sem pular nenhum."""
        i, k = C.CAMINHO.index(j['state']), C.CAMINHO.index(para)
        for e in C.CAMINHO[i + 1:k + 1]: s.loja.mudar(j, e)

    def queda(s, j, mid):
        for a in s.loja.aprovacoes(j['job_id']):
            if a['valida'] and a['preso_a'].get('master', mid) != mid: s.loja.derrubar(a['n'], 'o vídeo mudou depois desta aprovação')

    def portao(s, e, j, f, v, plano):
        F = []; o = j['artifact_paths']; a = lambda n: os.path.join(s.raiz, o[e.get('_pre', '') + n])
        for g in e.get('portoes', []):
            if g == 'voz': F += P.passar('voz', j, e['id'], P.voz, a('relogio'), plano, a('voz'))
            elif g == 'imagem': F += P.passar('imagem', j, e['id'], P.imagem, a('imagem'), j['target_format'], (lambda ab: ab[1] - ab[0])(s.faixa(v)) if not e.get('_plano') else s.plano_longo(j, f, v)['quadros'], s.py)
            elif g == 'legendas': F += P.passar('legendas', j, e['id'], P.legendas, s.raiz, s.py, os.path.join(s.raiz, s.por(e['fonte'], v)))
            elif isinstance(g, dict): F += P.passar(g['codigo'], j, e['id'], P.comando, os.path.join(s.raiz, s.por(g.get('pasta', '.'), v)), g, s.por(g['comando'], v))
            else: F.append(dict(P.passar(str(g), j, e['id'], lambda F: None)[0], evidence=f'portão desconhecido na configuração: {g}'))
        return F

    def final(s, j, f, v):
        a = j['artifact_paths']; n = s.plano_longo(j, f, v)['quadros'] if 'longo' in f else s.quadros(v)
        return P.passar('arquivo final', j, 'final', P.master, os.path.join(s.raiz, a['master']), j['target_format'], n / 30) + P.passar('publicação', j, 'final', P.publicacao, s.raiz, f, j['target_format'], True, s.publico)

    def qa(s, job):
        """Refaz as conferências no que já existe. Não roda etapa, não muda o estado."""
        j = s.loja.ler(job); f = s.ficha(j['episode_id']); v = s.contexto(j, f); plano = s.beats(f); A = P.passar('editorial', j, 'preflight', P.editorial, s.raiz, f, plano) + P.passar('produção', j, 'preflight', P.producao, s.raiz, f, s.cfg, s.py) + P.passar('rascunho', j, 'preflight', P.rascunho, s.raiz, s.projetos(f))
        for e, w in s.passos(f, v):
            if e['id'] in (j['stage_output_manifest'] or {}): A += s.portao(e, j, f, w, plano)
        return A + (s.final(j, f, v) if 'master' in j['artifact_paths'] else [])

    def cota(s):
        from voz import oficina as O
        try: cfg, _ = O.carregar(s.raiz); o = O.Orcamento(os.path.join(s.raiz, cfg.get('registro_cota', 'logs/cota_voz.json')), cfg.get('teto_diario', {})); return dict(origem='contagem local; o serviço não informa o saldo', dia=o.hoje(), usado={m: [o.usado(m), t] for m, t in o.tetos.items()})
        except Exception as x: return dict(origem='desconhecida', erro=type(x).__name__)

    def cancelar(s, job, motivo):
        j = s.loja.ler(job); C.exigir(j['state'] not in ('UPLOAD_PENDING', 'UNKNOWN_REMOTE_STATUS', 'UPLOAD_CONFIRMED', 'PUBLISHED'), 'TARDE_PARA_CANCELAR', 'o vídeo já saiu ou pode ter saído: cancelar aqui não apaga nada na plataforma')
        if j['state'] == 'CANCELLED': return j
        s.loja.pedir_cancelamento(j['job_id']); d = s.loja.dono(f"job:{j['episode_id']}")
        if d and d['viva']:
            for _ in range(100):
                time.sleep(.1); j = s.loja.ler(j['job_id'])
                if j['state'] == 'CANCELLED': return j
            raise C.Erro('CANCELAMENTO_PEDIDO', 'pedido registrado; a etapa ainda está fechando')
        if j['state'] in C.T and 'CANCELLED' in C.T[j['state']]: s.loja.mudar(j, 'CANCELLED', 'dono', motivo)
        return j
