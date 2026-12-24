"""Estado em disco: banco SQLite (a verdade), cópia legível de cada job em JSON, travas com batida e registro de envios. Tudo em .esteira/, fora do git."""
import contextlib, json, os, socket, sqlite3, threading, time
from datetime import datetime, timezone
from . import contrato as C

ESQUEMA = """
CREATE TABLE IF NOT EXISTS jobs(job_id TEXT PRIMARY KEY, episode_id TEXT NOT NULL, state TEXT NOT NULL, dados TEXT NOT NULL, cancelar INTEGER DEFAULT 0, mudou TEXT);
CREATE UNIQUE INDEX IF NOT EXISTS um_job_vivo ON jobs(episode_id) WHERE state NOT IN ('CANCELLED','PUBLISHED');
CREATE TABLE IF NOT EXISTS historico(n INTEGER PRIMARY KEY, job_id TEXT, em TEXT, de TEXT, para TEXT, quem TEXT, motivo TEXT, dados TEXT);
CREATE TABLE IF NOT EXISTS travas(nome TEXT PRIMARY KEY, dono TEXT, pid INTEGER, inicio TEXT, maquina TEXT, desde REAL, batida REAL, ttl REAL);
CREATE TABLE IF NOT EXISTS aprovacoes(n INTEGER PRIMARY KEY, job_id TEXT, tipo TEXT, preso_a TEXT, por TEXT, prova TEXT, fixture INTEGER, em TEXT, valida INTEGER DEFAULT 1, motivo_queda TEXT);
CREATE TABLE IF NOT EXISTS envios(episode_id TEXT, plataforma TEXT, conta TEXT, sha TEXT, estado TEXT, chave TEXT, remoto TEXT, tentativas INTEGER DEFAULT 0, em TEXT, erro TEXT, simulado INTEGER, PRIMARY KEY(episode_id, plataforma, conta, sha, simulado));
CREATE TABLE IF NOT EXISTS avisos(chave TEXT PRIMARY KEY, em TEXT, canal TEXT, job_id TEXT, texto TEXT, visto INTEGER DEFAULT 0);
"""


def agora(): return datetime.now(timezone.utc).isoformat(timespec='seconds')


def gravar(p, dado):
    """Grava inteiro ou não grava: arquivo temporário na mesma pasta, fsync, troca de nome, fsync da pasta."""
    os.makedirs(os.path.dirname(p), exist_ok=True); tmp = f'{p}.{os.getpid()}.{threading.get_ident()}.tmp'
    try:
        with open(tmp, 'wb') as f: f.write(dado if isinstance(dado, bytes) else (json.dumps(dado, ensure_ascii=False, indent=1) + '\n').encode()); f.flush(); os.fsync(f.fileno())
        os.replace(tmp, p)
    finally:
        with contextlib.suppress(FileNotFoundError): os.remove(tmp)
    d = os.open(os.path.dirname(p), os.O_RDONLY)
    try: os.fsync(d)
    finally: os.close(d)


def _inicio(pid):
    """Hora em que o processo nasceu: diferencia um programa morto de outro que herdou o mesmo número."""
    try:
        with open(f'/proc/{pid}/stat') as f: s = f.read().rsplit(')', 1)[1].split()
        return None if s[0] == 'Z' else s[19]
    except OSError: return None


class Loja:
    def __init__(s, pasta):
        s.pasta = pasta; os.makedirs(pasta, exist_ok=True); s.db = os.path.join(pasta, 'esteira.db')
        with s.con() as c: c.executescript(ESQUEMA)

    @contextlib.contextmanager
    def con(s, escrever=True):
        c = sqlite3.connect(s.db, timeout=30, isolation_level=None); c.row_factory = sqlite3.Row
        try:
            c.execute('PRAGMA synchronous=FULL')
            if escrever: c.execute('BEGIN IMMEDIATE')
            yield c
            if c.in_transaction: c.execute('COMMIT')
        except BaseException:
            if c.in_transaction: c.execute('ROLLBACK')
            raise
        finally: c.close()

    # --- jobs
    def novo(s, j, motivo):
        e = C.validar_job(j); C.exigir(not e, 'JOB_INVALIDO', '; '.join(e))
        with s.con() as c:
            v = c.execute("SELECT job_id, state FROM jobs WHERE episode_id=? AND state NOT IN ('CANCELLED','PUBLISHED')", (j['episode_id'],)).fetchone()
            C.exigir(not v, 'JOB_DUPLICADO', f"já existe um job vivo deste episódio: {v and v['job_id']} ({v and v['state']})")
            c.execute('INSERT INTO jobs(job_id,episode_id,state,dados,mudou) VALUES(?,?,?,?,?)', (j['job_id'], j['episode_id'], j['state'], json.dumps(j, ensure_ascii=False), agora()))
            c.execute('INSERT INTO historico(job_id,em,de,para,quem,motivo) VALUES(?,?,?,?,?,?)', (j['job_id'], agora(), None, j['state'], 'esteira', motivo))
        s.espelhar(j)

    def ler(s, job_id):
        with s.con(False) as c: r = c.execute('SELECT * FROM jobs WHERE job_id=? OR (episode_id=? AND state NOT IN (\'CANCELLED\')) ORDER BY rowid DESC', (job_id, job_id)).fetchone() or c.execute('SELECT * FROM jobs WHERE episode_id=? ORDER BY rowid DESC', (job_id,)).fetchone()
        C.exigir(r, 'JOB_NAO_EXISTE', f'não achei o job {job_id}'); return json.loads(r['dados'])

    def todos(s):
        with s.con(False) as c: return [json.loads(r['dados']) for r in c.execute('SELECT dados FROM jobs ORDER BY rowid')]

    def mudar(s, j, para=None, quem='esteira', motivo='', dados=None):
        """Grava o job e, se houver, a mudança de estado e a linha do histórico, na mesma transação."""
        de = j['state']
        if para and para != de: C.transicao(de, para); j['state'] = para
        with s.con() as c:
            atual = c.execute('SELECT state FROM jobs WHERE job_id=?', (j['job_id'],)).fetchone()
            if not atual or atual['state'] != de: j['state'] = de; raise C.Erro('ESTADO_MUDOU', f"outro processo mudou o job para {atual and atual['state']}")
            c.execute('UPDATE jobs SET state=?, dados=?, mudou=? WHERE job_id=?', (j['state'], json.dumps(j, ensure_ascii=False), agora(), j['job_id']))
            if para or motivo: c.execute('INSERT INTO historico(job_id,em,de,para,quem,motivo,dados) VALUES(?,?,?,?,?,?,?)', (j['job_id'], agora(), de, j['state'], quem, motivo, json.dumps(dados, ensure_ascii=False) if dados else None))
        s.espelhar(j)

    def espelhar(s, j): gravar(os.path.join(s.pasta, 'jobs', j['job_id'], 'job.json'), j)

    def historico(s, job_id):
        with s.con(False) as c: return [dict(r) for r in c.execute('SELECT * FROM historico WHERE job_id=? ORDER BY n', (job_id,))]

    def pedir_cancelamento(s, job_id, v=1):
        with s.con() as c: c.execute('UPDATE jobs SET cancelar=? WHERE job_id=?', (v, job_id))

    def cancelado(s, job_id):
        with s.con(False) as c: r = c.execute('SELECT cancelar FROM jobs WHERE job_id=?', (job_id,)).fetchone(); return bool(r and r[0])

    # --- travas
    def viva(s, r):
        if r['maquina'] == socket.gethostname(): return _inicio(r['pid']) == r['inicio'] and r['inicio'] is not None and time.time() - r['batida'] < r['ttl'] * 4   # programa vivo mas mudo há 4 prazos: travou
        return time.time() - r['batida'] < r['ttl']

    def dono(s, nome):
        with s.con(False) as c: r = c.execute('SELECT * FROM travas WHERE nome=?', (nome,)).fetchone(); return dict(r, viva=s.viva(r)) if r else None

    def pegar(s, nome, dono, ttl=30):
        with s.con() as c:
            r = c.execute('SELECT * FROM travas WHERE nome=?', (nome,)).fetchone()
            if r and s.viva(r): return False
            t = time.time(); c.execute('INSERT OR REPLACE INTO travas VALUES(?,?,?,?,?,?,?,?)', (nome, dono, os.getpid(), _inicio(os.getpid()), socket.gethostname(), t, t, ttl)); return True

    def bater(s, nome, dono):
        with s.con() as c: return c.execute('UPDATE travas SET batida=? WHERE nome=? AND dono=?', (time.time(), nome, dono)).rowcount == 1

    def soltar(s, nome, dono):
        with s.con() as c: c.execute('DELETE FROM travas WHERE nome=? AND dono=?', (nome, dono))

    @contextlib.contextmanager
    def trava(s, nome, dono, ttl=30, esperar=0):
        fim = time.time() + esperar
        while not s.pegar(nome, dono, ttl):
            d = s.dono(nome)
            if time.time() >= fim: raise C.Erro('OCUPADO', f"{nome} está em uso por {d and d['dono']}", 'FAILED_RETRYABLE', 'espere terminar ou use cancelar')
            time.sleep(min(1, max(.05, fim - time.time())))
        parar = threading.Event(); perdeu = threading.Event()

        def bate():
            while not parar.wait(ttl / 3):
                try:
                    if not s.bater(nome, dono): perdeu.set(); return
                except sqlite3.Error: pass
        th = threading.Thread(target=bate, daemon=True); th.start()
        try: yield perdeu
        finally: parar.set(); th.join(5); s.soltar(nome, dono)

    # --- aprovações
    def aprovar(s, job_id, tipo, preso_a, por, prova, fixture=False):
        with s.con() as c: c.execute('INSERT INTO aprovacoes(job_id,tipo,preso_a,por,prova,fixture,em) VALUES(?,?,?,?,?,?,?)', (job_id, tipo, json.dumps(preso_a, sort_keys=True, ensure_ascii=False), por, prova, int(fixture), agora()))

    def aprovacoes(s, job_id):
        with s.con(False) as c: return [dict(r, preso_a=json.loads(r['preso_a'])) for r in c.execute('SELECT * FROM aprovacoes WHERE job_id=? ORDER BY n', (job_id,))]

    def derrubar(s, n, motivo):
        with s.con() as c: c.execute('UPDATE aprovacoes SET valida=0, motivo_queda=? WHERE n=? AND valida=1', (motivo, n))

    # --- avisos: um por motivo, sem repetir
    def avisar(s, chave, canal, job_id, texto):
        with s.con() as c: return c.execute('INSERT OR IGNORE INTO avisos(chave,em,canal,job_id,texto) VALUES(?,?,?,?,?)', (chave, agora(), canal, job_id, texto)).rowcount == 1

    def avisos(s, so_novos=True):
        with s.con(False) as c: return [dict(r) for r in c.execute('SELECT * FROM avisos' + (' WHERE visto=0' if so_novos else '') + ' ORDER BY em')]
    def ver_avisos(s):
        with s.con() as c: c.execute('UPDATE avisos SET visto=1')
