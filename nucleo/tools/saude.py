#!/usr/bin/env python3
"""Saúde das fábricas em um comando. Só lê: não gera voz, não desenha, não usa rede, não grava nada.

  python3 nucleo/tools/saude.py [pasta da fábrica ...] [--backup <pasta do backup>] [--json]     sem pasta: a fábrica onde você está
  python3 nucleo/tools/saude.py perfis [pasta ...]      o que está ligado e desligado em cada canal, em JSON

Cada linha diz o que está errado e o que fazer. BLOQUEIO: não dá para produzir ou há risco para o que já foi aprovado. ATENÇÃO: dá para produzir, mas olhe.
Sai com 0 sem nada a fazer, 1 com bloqueio, 3 só com atenção."""
import json, os, re, shutil, sqlite3, subprocess, sys, time
from datetime import datetime, timezone
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, AQUI)
from esteira import contrato as C, portoes as P  # noqa: E402
VIVOS = ('PREFLIGHT', 'VOICE', 'TIMELINE', 'RENDER', 'MIX', 'CAPTIONS', 'MASTER', 'FINAL_QA')


def ler(p, d=None):
    try: return json.load(open(p, encoding='utf-8'))
    except (OSError, ValueError): return d
def rodar(raiz, *a):
    try: r = subprocess.run(a, cwd=raiz, capture_output=True, text=True, timeout=120); return r.returncode, (r.stdout + r.stderr).strip()
    except (OSError, subprocess.TimeoutExpired) as x: return 99, type(x).__name__
def git(raiz, *a): c, t = rodar(raiz, 'git', *a); return t if c == 0 else None


def banco(raiz):
    """Lê o banco da esteira sem criar nem travar nada."""
    p = os.path.join(raiz, '.esteira', 'esteira.db')
    if not os.path.exists(p): return []
    b = sqlite3.connect(f'file:{p}?mode=ro', uri=True); b.row_factory = sqlite3.Row
    try: return [json.loads(x['dados']) for x in b.execute('select dados from jobs')]
    finally: b.close()


def pacotes(raiz):
    """Pacote aprovado cujo vídeo sumiu ou mudou: [(nome, problema)]; e quantos estão certos."""
    base = os.path.join(raiz, '.esteira', 'pacotes'); ruim, bons = [], 0
    for n in sorted(os.listdir(base)) if os.path.isdir(base) else []:
        m = ler(os.path.join(base, n, 'pacote.json')) or ler(os.path.join(base, n, 'manifesto.json')); arq = (m or {}).get('arquivos')
        if not m: ruim.append((n, 'sem ficha legível')); continue
        for a in arq if isinstance(arq, list) else [dict(nome=k, sha256=v if isinstance(v, str) else v.get('sha256')) for k, v in (arq or {}).items()]:
            q = os.path.join(base, n, a['nome'])
            if not os.path.isfile(q): ruim.append((n, f"falta {a['nome']}"))
            elif a.get('sha256') and C.sha_arquivo(q) != a['sha256']: ruim.append((n, f"{a['nome']} mudou depois de aprovado"))
        bons += not any(x[0] == n for x in ruim)
    return ruim, bons


def fabrica(raiz, py=None, backup=None, livre_mb=None):
    """[(nível, assunto, o que é, o que fazer)]. nível: OK, ATENCAO, BLOQUEIO."""
    raiz = os.path.realpath(raiz); py = py or os.environ.get('ESTEIRA_PY') or sys.executable; o = []; por = lambda n, a, t, f='': o.append((n, a, t, f)); bom = lambda ok, a, t, ruim, f, n='BLOQUEIO': por('OK', a, t) if ok else por(n, a, ruim, f)
    canal, cfg = ler(os.path.join(raiz, 'canal.json')), ler(os.path.join(raiz, 'esteira.json'))
    if not canal or not cfg: por('BLOQUEIO', 'pasta', f'{raiz} não tem canal.json e esteira.json legíveis', 'confira o caminho da fábrica'); return None, o
    c, t = rodar(raiz, sys.executable, os.path.join(raiz, 'nucleo', 'tools', 'verificar_nucleo.py')); bom(c == 0, 'núcleo', t.splitlines()[-1] if t else '', t.splitlines()[-1] if t else 'não conferiu', 'não edite nucleo/ aqui: mude no sfx-central e rode sync/sincronizar.py')
    # ferramentas, Python, reconhecedor, disco e acervo: as mesmas conferências que a esteira faz antes de gastar
    F = P.Ficha(dict(channel=canal['canal'], episode_id='-', job_id='-', script_id='-'), 'saude'); fm = next(iter(canal.get('formatos') or {'legado_de_teste': 1}))
    antes, P.NUCLEO = P.NUCLEO, os.path.join(raiz, 'nucleo')          # as ferramentas da própria fábrica
    try: P.producao(F, raiz, dict(canal=canal['canal'], formato=fm), cfg, py, livre_mb); A = F.L
    except Exception as x: A = [dict(code='CONFERENCIA', status='FAIL', evidence=f'{type(x).__name__}: {x}', fix_hint='conserte a ferramenta e rode de novo')]
    finally: P.NUCLEO = antes
    [por('BLOQUEIO', x['code'], x['evidence'], x['fix_hint']) for x in A if x['status'] != 'PASS']; por('OK', 'ferramentas', f"{sum(x['status'] == 'PASS' for x in A)} de {len(A)} conferências de ferramentas, disco e sons passaram") if all(x['status'] == 'PASS' for x in A) else None
    # o que está aprovado e ligado
    v = ler(os.path.join(raiz, 'editorial', 'voz.json'), {}); p = (v.get('perfis') or {}).get(v.get('producao')) or {}; bom(bool(p.get('aprovado')), 'voz', f"perfil {v.get('producao')} aprovado, voz {p.get('voz')}, modelo {p.get('modelo')}", f"o perfil de voz em uso ({v.get('producao')}) não está aprovado", 'volte ao perfil aprovado em editorial/voz.json')
    q = ler(os.path.join(raiz, v.get('registro_cota', 'logs/cota_voz.json')), {}); m = p.get('modelo'); us, te = (q.get(datetime.now(timezone.utc).date().isoformat()) or {}).get(m, 0), (v.get('teto_diario') or {}).get(m); bom(te is None or us < te, 'cota de voz', f'{us} de {te} pedidos usados hoje nesta fábrica (contagem desta fábrica; o serviço não informa o saldo, e as fábricas usam a mesma chave)', f'{us} de {te} pedidos usados hoje', 'espere o dia virar; não troque de voz nem de conta', 'ATENCAO')
    pb = cfg.get('publicacao') or {}; bom(pb.get('ao_vivo') is False, 'publicação', 'desligada na esteira; só o publicador antigo publica', 'a esteira está com publicação ligada', 'volte publicacao.ao_vivo para false no esteira.json até você autorizar')
    ligadas = {k: x.get('aprovacao_humana') for k, x in (ler(os.path.join(raiz, 'editorial', 'perfil.json'), {}).get('series') or {}).items() if isinstance(x, dict) and x.get('ativa')}
    sem = [k for k, v in ligadas.items() if not (isinstance(v, dict) and v.get('por') == 'dono' and v.get('prova'))]
    bom(not sem, 'séries', f"ligada com voto do dono: {', '.join(ligadas)}" if ligadas else 'nenhuma série ligada', f"série ligada sem voto do dono: {', '.join(sem)}", 'registre o voto em aprovacao_humana (por e prova) ou desligue a série em editorial/perfil.json')
    c, t = rodar(raiz, sys.executable, os.path.join(raiz, 'nucleo', 'tools', 'verificar_publico.py')); bom(c == 0, 'privacidade', t.splitlines()[-1] if t else '', t.splitlines()[-1] if t else 'não conferiu', 'tire o arquivo do repositório antes de qualquer envio')
    # trabalho parado e material aprovado
    J = banco(raiz); L = {}
    for d in (sqlite3.connect(f"file:{raiz}/.esteira/esteira.db?mode=ro", uri=True),) if J else ():
        try: L = {n: x for n, x in d.execute('select nome, batida + ttl from travas')}
        except sqlite3.Error: L = {}
        finally: d.close()
    for j in J:
        e, n = j['state'], j['episode_id']
        if e in VIVOS and float(L.get(f'job:{n}') or 0) < time.time(): por('ATENCAO', 'trabalho parado', f'{n} parou no meio ({C.PT[e]})', f'python3 nucleo/tools/esteira.py retomar {n}')
        elif e in ('FAILED_RETRYABLE', 'FAILED_FINAL', 'BLOCKED'): por('ATENCAO', 'trabalho parado', f"{n}: {C.PT[e]} ({j.get('error_code')})", f'python3 nucleo/tools/esteira.py situacao {n}')
        elif e == 'AWAITING_FINAL_APPROVAL': por('ATENCAO', 'esperando você', f'{n}: assista e vote', f'python3 nucleo/tools/esteira.py situacao {n}')
    ruim, bons = pacotes(raiz); [por('BLOQUEIO', 'vídeo aprovado', f'{n}: {x}', 'não publique; recupere o arquivo do backup') for n, x in ruim]
    if bons: por('OK', 'vídeo aprovado', f'{bons} pacote(s) idêntico(s) ao que foi aprovado')
    # guarda do que só existe aqui
    sujo = git(raiz, 'status', '--porcelain'); n = len((sujo or '').splitlines()); bom(sujo is not None and not n, 'Git', f"ramo {git(raiz, 'branch', '--show-current')}, nada solto", f'{n} arquivo(s) sem commit' if sujo is not None else 'não é um repositório', 'faça commit ou descarte de propósito', 'ATENCAO')
    so = git(raiz, 'rev-list', '--count', 'HEAD', '--not', '--remotes'); so = int(so) if so and so.isdigit() else 0
    if so:
        b = (ler(os.path.join(backup, 'MANIFESTO.json'), {}).get('repositorios') or {}) if backup else {}; h = git(raiz, 'rev-parse', 'HEAD'); tem = any(x.get('commit') == h for x in b.values()); bom(tem, 'cópia de segurança', f'{so} commits só existem aqui e estão no backup', f'{so} commits só existem nesta máquina' + (' e o backup indicado não tem o último' if backup else '; nenhum backup foi indicado'), 'rode sync/backup.py criar e guarde fora daqui, ou autorize o envio ao GitHub', 'ATENCAO')
    return canal.get('nome', canal['canal']), o


def perfis(raiz):
    r = lambda *a: ler(os.path.join(raiz, *a), {}) or {}; c, e, v, p, a, s = r('canal.json'), r('esteira.json'), r('editorial', 'voz.json'), r('editorial', 'perfil.json'), r('editorial', 'ativacao.json'), r('som', 'perfil.json'); w = p.get('escrita') or {}; q = (v.get('perfis') or {}).get(v.get('producao')) or {}
    return dict(canal=c.get('canal'), nome=c.get('nome'), nucleo=open(os.path.join(raiz, 'nucleo', 'VERSAO'), encoding='utf-8').read().split()[0], editorial=dict(modo=a.get('modo'), escrita=w.get('padrao'), bloqueados=w.get('bloqueados', []), revisao_humana=w.get('revisao_humana', 'cada roteiro')), voz=dict(perfil=v.get('producao'), voz=q.get('voz'), modelo=q.get('modelo'), aprovado=bool(q.get('aprovado')), pedidos_por_dia=(v.get('teto_diario') or {}).get(q.get('modelo')), se_falhar=v.get('se_falhar')),
                som=dict(padrao=s.get('modo')), series={k: bool(x.get('ativa')) for k, x in (p.get('series') or {}).items() if isinstance(x, dict)}, desenho=dict(trabalhadores=e.get('trabalhadores'), pedaco=next((x.get('fatia') for x in e.get('etapas', []) if x.get('recurso') == 'render'), None)), video_longo='longo' in e, publicacao_pela_esteira=bool((e.get('publicacao') or {}).get('ao_vivo')))


def main(a):
    if a and a[0] in ('-h', '--help'): print(__doc__); return 2
    op = lambda n: a[a.index(n) + 1] if n in a and a.index(n) + 1 < len(a) else None; bk = op('--backup'); P_ = [x for x in a if not x.startswith('--') and x not in ('perfis', bk)] or [os.getcwd()]
    if 'perfis' in a[:1]: print(json.dumps([perfis(p) for p in P_], ensure_ascii=False, indent=1)); return 0
    T = [(p, *fabrica(p, backup=bk)) for p in P_]; n = lambda k: sum(x[0] == k for _, _, o in T for x in o)
    if '--json' in a: print(json.dumps([dict(pasta=p, nome=q, achados=[dict(zip(('nivel', 'assunto', 'o_que', 'fazer'), x)) for x in o]) for p, q, o in T], ensure_ascii=False, indent=1))
    else:
        for p, q, o in T:
            print(f'\n{q or p}'); [print(f"  [{ {'OK': 'OK', 'ATENCAO': 'ATENÇÃO', 'BLOQUEIO': 'BLOQUEIO'}[k]}] {s}: {t}" + (f'\n      → {f}' if f else '')) for k, s, t, f in sorted(o, key=lambda x: ('BLOQUEIO', 'ATENCAO', 'OK').index(x[0]))]
        print('\n' + (f"NÃO ESTÁ PRONTO: {n('BLOQUEIO')} bloqueio(s) e {n('ATENCAO')} aviso(s)." if n('BLOQUEIO') else f"Dá para produzir. {n('ATENCAO')} aviso(s) para olhar." if n('ATENCAO') else 'Tudo certo.'))
    return 1 if n('BLOQUEIO') else 3 if n('ATENCAO') else 0


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
