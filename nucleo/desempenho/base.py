"""Base privada de desempenho (SQLite). Recusa morar dentro de um repositório público."""
import json, os, sqlite3

ESQUEMA = '''
CREATE TABLE IF NOT EXISTS Source(source_sha TEXT PRIMARY KEY, name TEXT, kind TEXT, channel_id TEXT, platform TEXT, interval_start TEXT, interval_end TEXT, captured_at_utc TEXT, synthetic INTEGER DEFAULT 0, stored_path TEXT, args TEXT);
CREATE TABLE IF NOT EXISTS Episode(episode_id TEXT PRIMARY KEY, channel_id TEXT, internal_id TEXT, title TEXT, format TEXT, script_hash TEXT, profile_version TEXT, asset_revision TEXT, duration_s REAL, theme_family TEXT, hook_type TEXT, narrative_pattern TEXT, payoff_type TEXT, CTA_type TEXT, hypothesis_id TEXT, creation_cost TEXT, approval_state TEXT);
CREATE TABLE IF NOT EXISTS Publication(publication_id TEXT PRIMARY KEY, episode_id TEXT, channel_id TEXT, platform TEXT, verified_account_id TEXT, remote_post_id TEXT, title TEXT, published_at_utc TEXT, published_precision TEXT, timezone TEXT, duration_s REAL, destination_format TEXT, status TEXT, mapped_by TEXT, synthetic INTEGER DEFAULT 0, UNIQUE(platform, remote_post_id));
CREATE TABLE IF NOT EXISTS MetricSnapshot(snapshot_id INTEGER PRIMARY KEY, publication_id TEXT, captured_at_utc TEXT, age_hours REAL, interval_start TEXT, interval_end TEXT, metric_name TEXT, metric_value REAL, unit TEXT, metric_definition_id TEXT, dimension_scope TEXT, source_file_sha TEXT, source_row INTEGER, observation_type TEXT, quality_flag TEXT, version INTEGER DEFAULT 1, superseded_by INTEGER, synthetic INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS ms ON MetricSnapshot(publication_id, metric_name, observation_type);
CREATE TABLE IF NOT EXISTS RetentionPoint(publication_id TEXT, snapshot_id TEXT, t_seconds REAL, t_normalized REAL, audience_pct REAL, relative_pct REAL, denominator TEXT, curve_definition_id TEXT, evidence TEXT, PRIMARY KEY(publication_id, snapshot_id, t_normalized));
CREATE TABLE IF NOT EXISTS Experiment(experiment_id TEXT PRIMARY KEY, channel TEXT, plan TEXT, outcome TEXT, status TEXT);
CREATE TABLE IF NOT EXISTS Feedback(feedback_id TEXT PRIMARY KEY, episode_id TEXT, channel_id TEXT, votes TEXT, human_comment TEXT, diagnosis TEXT, action TEXT, reviewer TEXT, evidence_ids TEXT, decided_on TEXT);
CREATE TABLE IF NOT EXISTS Unresolved(source_sha TEXT, source_row INTEGER, code TEXT, reason TEXT, data TEXT, resolved TEXT, PRIMARY KEY(source_sha, source_row, code));
'''


class Recusado(Exception):
    """code: motivo curto e estável; a mensagem explica em português."""
    def __init__(self, code, msg): super().__init__(msg); self.code = code


def repo_publico(p):
    """Caminho do canal.json do repositório público que contém p, ou None."""
    d = os.path.abspath(p)
    while True:
        c = os.path.join(d, 'canal.json')
        if os.path.isfile(c):
            try: return c if json.load(open(c, encoding='utf-8')).get('publico') else None
            except ValueError: return c   # não deu para ler: trata como público
        if os.path.dirname(d) == d: return None
        d = os.path.dirname(d)


def pasta_padrao(aqui=None):
    """FABRICA_DADOS, ou <sfx-central>/privado/desempenho (repositório privado). Fora dele é preciso dizer onde."""
    if os.environ.get('FABRICA_DADOS'): return os.environ['FABRICA_DADOS']
    r = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(aqui or __file__))))
    if os.path.isdir(os.path.join(r, 'sync')) and not os.path.isfile(os.path.join(r, 'canal.json')): return os.path.join(r, 'privado', 'desempenho')
    raise Recusado('SEM_PASTA_PRIVADA', 'rode a partir do sfx-central ou defina FABRICA_DADOS com uma pasta privada')


def abrir(pasta):
    if repo_publico(pasta): raise Recusado('PASTA_PUBLICA', f'"{pasta}" fica num repositório público; dado de Analytics não pode morar ali')
    os.makedirs(pasta, exist_ok=True); con = sqlite3.connect(os.path.join(pasta, 'perf.sqlite')); con.row_factory = sqlite3.Row; con.executescript(ESQUEMA); return con


def linhas(con, q, *a): return [dict(r) for r in con.execute(q, a)]
