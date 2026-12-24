"""Estados, transições e formato do job. Só dados e validação: nada aqui lê ou grava arquivo do canal."""
import hashlib, json, os, re

SCHEMA, POLITICA = 1, '2026-12-24'
CAMINHO = ['IDEA_INTERESTED', 'BRIEF_READY', 'SCRIPT_CANDIDATE', 'SCRIPT_QA', 'AWAITING_SCRIPT_APPROVAL', 'SCRIPT_APPROVED', 'PRODUCTION_PLAN', 'PREFLIGHT', 'VOICE', 'TIMELINE', 'RENDER', 'MIX', 'CAPTIONS',
           'MASTER', 'FINAL_QA', 'AWAITING_FINAL_APPROVAL', 'PACKAGE_READY', 'AWAITING_PUBLICATION_AUTHORIZATION', 'DISPATCH_READY', 'UPLOAD_PENDING', 'UPLOAD_CONFIRMED', 'PUBLISHED']
PARADAS = ['BLOCKED', 'WAITING_QUOTA', 'WAITING_ASSET', 'WAITING_HUMAN', 'FAILED_RETRYABLE', 'FAILED_FINAL', 'UNKNOWN_REMOTE_STATUS', 'CANCELLED']
TRABALHO = ['PREFLIGHT', 'VOICE', 'TIMELINE', 'RENDER', 'MIX', 'CAPTIONS', 'MASTER', 'FINAL_QA']
FINAIS = {'PUBLISHED', 'CANCELLED'}
PT = dict(zip(CAMINHO + PARADAS, ['ideia que você quis', 'brief pronto', 'roteiro escrito', 'conferindo o roteiro', 'esperando você aprovar o texto', 'texto aprovado', 'planejado', 'conferindo antes de começar', 'voz', 'linha do tempo', 'imagem', 'som',
    'legendas', 'montando o arquivo', 'conferência final', 'esperando você ver o vídeo', 'pacote pronto', 'esperando você autorizar a publicação', 'autorizado, na vez de enviar', 'enviando', 'plataforma confirmou', 'publicado',
    'bloqueado', 'esperando cota de voz', 'falta um arquivo', 'esperando você', 'falhou, dá para tentar de novo', 'falhou', 'não sei se subiu: conferir antes de repetir', 'cancelado']))

# de → para. O que não está aqui é recusado. Paradas voltam só pela conferência inicial, que refaz as perguntas todas.
T = {a: {b} for a, b in zip(CAMINHO, CAMINHO[1:])}
for e in TRABALHO: T[e] |= {'BLOCKED', 'WAITING_QUOTA', 'WAITING_ASSET', 'WAITING_HUMAN', 'FAILED_RETRYABLE', 'FAILED_FINAL', 'CANCELLED', 'PREFLIGHT'}
for e in ('PRODUCTION_PLAN', 'AWAITING_FINAL_APPROVAL', 'PACKAGE_READY', 'AWAITING_PUBLICATION_AUTHORIZATION', 'DISPATCH_READY'): T[e] |= {'CANCELLED', 'BLOCKED', 'PREFLIGHT'}
for e in ('BLOCKED', 'WAITING_QUOTA', 'WAITING_ASSET', 'WAITING_HUMAN', 'FAILED_RETRYABLE', 'FAILED_FINAL'): T[e] = {'PREFLIGHT', 'CANCELLED', 'BLOCKED'}
T['UPLOAD_PENDING'] = {'UPLOAD_CONFIRMED', 'UNKNOWN_REMOTE_STATUS', 'FAILED_RETRYABLE', 'FAILED_FINAL'}
T['UNKNOWN_REMOTE_STATUS'] = {'UPLOAD_CONFIRMED', 'DISPATCH_READY'}          # nunca volta direto a enviar: a conciliação decide
T['FAILED_RETRYABLE'] = T['FAILED_RETRYABLE'] | {'DISPATCH_READY'}
T['PUBLISHED'], T['CANCELLED'] = set(), set()

CAMPOS = ['job_id', 'episode_id', 'channel', 'schema_version', 'source_revision', 'approved_script_sha', 'channel_profile_sha', 'rendering_profile_sha', 'voice_profile_sha', 'input_artifact_hashes', 'target_format', 'stages', 'current_stage',
          'state', 'created_at', 'started_at', 'completed_at', 'attempt', 'lock_owner', 'heartbeat', 'stage_output_manifest', 'approvals', 'quota_snapshot', 'artifact_paths', 'public_metadata_sha', 'error_code', 'resume_token', 'dry_run', 'publish_mode']
FORMATOS = {'publicacao': dict(largura=1080, altura=1920, fps=30), 'previa': dict(largura=720, altura=1280, fps=30),
            'longo': dict(largura=1920, altura=1080, fps=30, base=1920), 'longo_previa': dict(largura=1280, altura=720, fps=30, base=1920)}      # base: largura do projeto em escala 1
VAI_AO_AR = {'publicacao', 'longo'}
ID = re.compile(r'^[a-z0-9][a-z0-9._-]{1,79}$', re.I)


class Erro(Exception):
    """Erro com código estável, para a tela e para os testes."""
    def __init__(s, codigo, texto, estado='BLOCKED', dica=''): super().__init__(texto); s.codigo, s.estado, s.dica = codigo, estado, dica


def exigir(c, codigo, texto, **k):
    if not c: raise Erro(codigo, texto, **k)


def transicao(de, para): exigir(para in T.get(de, ()), 'TRANSICAO_PROIBIDA', f'não existe passagem de {de} para {para}')
def ident(x): exigir(isinstance(x, str) and ID.match(x) and '..' not in x, 'NOME_INVALIDO', f'nome recusado: {x!r}'); return x
def sha(dado): return hashlib.sha256(dado if isinstance(dado, bytes) else json.dumps(dado, ensure_ascii=False, sort_keys=True).encode()).hexdigest()


def sha_arquivo(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()


def dentro(raiz, rel):
    """Caminho dentro da fábrica, já resolvido. Recusa '..', caminho absoluto de fora e atalho (symlink) que escapa."""
    exigir(isinstance(rel, str) and rel and '\0' not in rel, 'CAMINHO_INVALIDO', f'caminho recusado: {rel!r}')
    base = os.path.realpath(raiz); p = os.path.realpath(os.path.join(base, rel))
    exigir(p == base or p.startswith(base + os.sep), 'CAMINHO_FORA_DA_FABRICA', f'{rel} aponta para fora da fábrica'); return p


def validar_job(j):
    e = [f'falta {c}' for c in CAMPOS if c not in j]
    if j.get('schema_version') != SCHEMA: e.append(f"versão {j.get('schema_version')} do formato não é a {SCHEMA}")
    if j.get('state') not in T: e.append(f"estado desconhecido: {j.get('state')}")
    if j.get('target_format') not in FORMATOS: e.append(f"formato desconhecido: {j.get('target_format')}")
    if j.get('publish_mode') not in ('desligado', 'simulado', 'ao_vivo'): e.append(f"modo de publicação desconhecido: {j.get('publish_mode')}")
    for k in ('job_id', 'episode_id', 'channel'):
        if not isinstance(j.get(k), str) or not ID.match(j[k]): e.append(f'{k} inválido')
    return e
