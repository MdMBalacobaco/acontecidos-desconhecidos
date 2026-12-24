"""Cache por etapa. A chave é o que entrou de verdade (conteúdo dos arquivos, parte do JSON, comando e versão): mudou só a legenda, a voz continua valendo."""
import glob, json, os, shutil, tempfile
from . import contrato as C, loja

_memo = {}


def sha_rapido(p):
    st = os.stat(p); k = (p, st.st_size, st.st_mtime_ns, st.st_ino)
    if k not in _memo: _memo[k] = C.sha_arquivo(p)
    return _memo[k]


def entradas(raiz, padroes):
    """{nome: sha}. 'arquivo.json#a.b' pega só aquele pedaço; '!padrão' tira; '?padrão' não é obrigatório."""
    fora = [p[1:] for p in padroes if p.startswith('!')]; tirar = {x for f in fora for x in glob.glob(os.path.join(raiz, f), recursive=True)}; out, faltam = {}, []
    for p in padroes:
        if p.startswith('!'): continue
        opc = p.startswith('?'); q = p[1:] if opc else p; arq, _, campo = q.partition('#'); C.dentro(raiz, arq.split('*')[0] or '.')
        ach = [x for x in sorted(glob.glob(os.path.join(raiz, arq), recursive=True)) if os.path.isfile(x) and x not in tirar and '/node_modules/' not in x and '/__pycache__/' not in x]
        if not ach:
            if not opc: faltam.append(q)
            continue
        for x in ach:
            C.dentro(raiz, os.path.relpath(x, raiz)); rel = os.path.relpath(x, raiz)
            if campo:
                d = json.load(open(x, encoding='utf-8'))
                if campo.startswith('-'): d = {k: v for k, v in d.items() if k not in campo[1:].split(',')}      # '#-a,b': tudo menos a e b
                else:
                    for k in campo.split('.'): d = d.get(k) if isinstance(d, dict) else None
                out[f'{rel}#{campo}'] = C.sha(d)
            else: out[rel] = sha_rapido(x)
    C.exigir(not faltam, 'FALTA_ARQUIVO', 'não achei: ' + ', '.join(faltam), estado='WAITING_ASSET'); return out


def chave(etapa, comando, ent, versao): return C.sha(dict(etapa=etapa, comando=comando, entradas=ent, versao=versao))[:32]


class Cache:
    def __init__(s, pasta): s.pasta = pasta
    def onde(s, etapa, k): return os.path.join(s.pasta, C.ident(etapa), k)

    def pegar(s, etapa, k):
        """Manifesto, se o que está guardado confere byte a byte. Estragado vai para a quarentena e a etapa roda de novo."""
        d = s.onde(etapa, k); m = os.path.join(d, 'manifesto.json')
        if not os.path.exists(m): return None
        try:
            man = json.load(open(m, encoding='utf-8'))
            for f in man['arquivos']:
                p = os.path.join(d, 'arquivos', f['nome'])
                if os.path.getsize(p) != f['bytes'] or C.sha_arquivo(p) != f['sha256']: raise ValueError(f"{f['nome']} mudou depois de guardado")
            return man
        except (OSError, ValueError, KeyError) as e:
            q = os.path.join(s.pasta, '_quarentena', f'{etapa}_{k}_{os.getpid()}'); os.makedirs(os.path.dirname(q), exist_ok=True); shutil.rmtree(q, ignore_errors=True); os.replace(d, q); loja.gravar(os.path.join(q, 'motivo.txt'), str(e).encode()); return None

    def guardar(s, etapa, k, arquivos, extra=None):
        """arquivos: {nome: caminho}. Monta numa pasta ao lado e troca o nome: nunca existe cache pela metade."""
        d = s.onde(etapa, k); os.makedirs(os.path.dirname(d), exist_ok=True); tmp = tempfile.mkdtemp(prefix='.montando_', dir=os.path.dirname(d)); L = []
        try:
            for n, p in sorted(arquivos.items()):
                q = os.path.join(tmp, 'arquivos', n); os.makedirs(os.path.dirname(q), exist_ok=True); shutil.copyfile(p, q); L.append(dict(nome=n, bytes=os.path.getsize(q), sha256=C.sha_arquivo(q)))
            man = dict(etapa=etapa, chave=k, criado=loja.agora(), arquivos=L, **(extra or {})); loja.gravar(os.path.join(tmp, 'manifesto.json'), man)
            if os.path.exists(d): shutil.rmtree(d)
            os.replace(tmp, d); return man
        finally: shutil.rmtree(tmp, ignore_errors=True)

    def repor(s, etapa, k, man, destinos, anteriores):
        """Põe as saídas de volta onde as ferramentas da fábrica procuram. Arquivo diferente que já estava lá é guardado antes."""
        for f in man['arquivos']:
            p = destinos.get(f['nome'])
            if not p: continue
            if os.path.exists(p):
                if os.path.getsize(p) == f['bytes'] and sha_rapido(p) == f['sha256']: continue
                preservar(p, anteriores)
            os.makedirs(os.path.dirname(p), exist_ok=True); tmp = f'{p}.{os.getpid()}.tmp'; shutil.copyfile(os.path.join(s.onde(etapa, k), 'arquivos', f['nome']), tmp); os.replace(tmp, p)


def preservar(p, pasta):
    """Guarda uma cópia de quem vai ser sobrescrito, com o próprio hash no nome. Não repete cópia igual."""
    q = os.path.join(pasta, f'{sha_rapido(p)[:12]}_{os.path.basename(p)}')
    if not os.path.exists(q): os.makedirs(pasta, exist_ok=True); shutil.copy2(p, q + '.tmp'); os.replace(q + '.tmp', q)
    return q
