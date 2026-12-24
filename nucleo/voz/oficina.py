"""Do plano ao áudio aprovado: cache por conteúdo, orçamento, tentativas contadas, manifesto e conferência. Só recurso gratuito."""
import copy, difflib, hashlib, json, os, shutil, time, wave
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from . import contrato, lexico, motores   # medir e alinhar (numpy, soundfile) só quando há áudio para conferir

VERSAO = 1


def _ler(p):
    with open(p, encoding='utf-8') as f: return json.load(f)


def _bytes(p):
    with open(p, 'rb') as f: return f.read()


def carregar(raiz):
    """(config de vozes, léxico) da fábrica: editorial/voz.json e editorial/lexico.json."""
    l = lambda n: _ler(p) if os.path.exists(p := os.path.join(raiz, 'editorial', n)) else {}
    return l('voz.json'), l('lexico.json')


def preparar(plano, lex):
    e = contrato.validar(plano)
    if e: raise ValueError('plano recusado: ' + '; '.join(e))
    p = copy.deepcopy(plano)
    for b in p['beats']:
        if b.get('visual_only'): continue
        l = {'termos': {**lex.get('termos', {}), **b.get('pronunciation_hints', {})}}
        b['falado'], b['trocas'] = lexico.normalizar(b['spoken_text'], l); r = lexico.residuos(b['falado'])
        if r: raise ValueError(f"{b['id']}: sem leitura garantida para {r}; escreva por extenso ou ponha no léxico")
    return p


def chave(perfil, corpo):
    ref = perfil.get('referencia'); h = hashlib.sha256(_bytes(os.path.expandvars(ref))).hexdigest() if ref else ''
    k = {x: v for x, v in perfil.items() if x not in ('python', 'threads', 'nota', 'autorizacao', 'aprovado', 'aprovacao', 'identidade')}
    return hashlib.sha256(json.dumps([VERSAO, k, corpo, h], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:20]


class Orcamento:
    """Teto preventivo por dia e por modelo (a cota do Google zera à meia-noite do Pacífico). Teto daqui não é garantia de cobrança zero: isso quem dá é a conta sem faturamento."""
    def __init__(s, path, tetos): s.path, s.tetos = path, tetos
    def hoje(s): return datetime.now(ZoneInfo('America/Los_Angeles')).strftime('%Y-%m-%d')
    def ler(s): return _ler(s.path) if os.path.exists(s.path) else {}
    def usado(s, m): return s.ler().get(s.hoje(), {}).get(m, 0)
    def reservar(s, m):
        t = s.tetos.get(m, 0)
        if s.usado(m) >= t: raise motores.SemCota(f'teto diário da fábrica para {m}: {t}')
        d = s.ler(); d.setdefault(s.hoje(), {}); d[s.hoje()][m] = d[s.hoje()].get(m, 0) + 1; d = {k: d[k] for k in sorted(d)[-14:]}; _json(s.path, d)


def parar(path, plano, perfil, motivo, tipo, h=''):
    """Registra a parada do episódio (logs/voz_parada.json): o que houve, quando dá para retomar e com que comando. É o alerta; nada é trocado."""
    d = _ler(path) if os.path.exists(path) else {}; z = ZoneInfo('America/Los_Angeles'); a = datetime.now(z)
    volta = (a.replace(hour=0, minute=5, second=0, microsecond=0) + timedelta(days=1)).astimezone(ZoneInfo('America/Sao_Paulo')).isoformat(timespec='minutes') if tipo == 'cota' else None
    d[plano['script_id']] = dict(situacao='parado', tipo=tipo, motivo=motivo, perfil=plano.get('voice_profile_id'), voz=perfil.get('voz'), modelo=perfil.get('modelo'), chave=h, desde=datetime.now().isoformat(timespec='seconds'), tentar_depois_de=volta); _json(path, d); return d[plano['script_id']]


def retomar(path, script_id):
    if os.path.exists(path) and script_id in (d := _ler(path)): d.pop(script_id); _json(path, d)


def situacao(plano, cfg, lex, raiz):
    """(pode_seguir, recado). O episódio só segue com o áudio DESTE texto e DESTA voz no cache, conferido e sem parada aberta."""
    par = os.path.join(raiz, cfg.get('registro_parada', 'logs/voz_parada.json')); s = _ler(par).get(plano['script_id']) if os.path.exists(par) else None
    if s: return False, f"PARADO por {s['tipo']}: {s['motivo']}. " + (f"Tentar depois de {s['tentar_depois_de']} (horário de Brasília). " if s.get('tentar_depois_de') else '') + 'Nenhuma outra voz foi usada; o episódio não pode ser mixado nem publicado.'
    perfil = cfg['perfis'][plano['voice_profile_id']]
    if not perfil.get('aprovado'): return False, f"o perfil {plano['voice_profile_id']} ainda não foi aprovado"
    r = gerar(plano, perfil, lex, os.path.join(raiz, cfg.get('cache', 'vozes_cache')), simular=True)
    return (True, 'voz pronta e íntegra no cache') if r['em_cache'] else (False, 'ainda não existe voz para este texto com esta configuração')


def _json(p, d):
    os.makedirs(os.path.dirname(os.path.abspath(p)), exist_ok=True); t = p + '.tmp'
    with open(t, 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, indent=1)
    os.replace(t, p)


def duracao(wav):
    with wave.open(wav) as w: return w.getnframes() / w.getframerate()


def valido(wav, man):
    """O arquivo do cache ainda é o que foi guardado e ainda abre?"""
    try:
        b = _bytes(wav); m = _ler(man)
        return len(b) == m['bytes'] and hashlib.sha256(b).hexdigest() == m['sha256'] and duracao(wav) > .3
    except Exception: return False


def gerar(plano, perfil, lex, cache, orc=None, simular=False, tentativas=3, motor=None, dormir=time.sleep):
    """Devolve dict(wav, manifesto, cache, avisos). Aprovados e rejeitados ficam em pastas separadas."""
    p = preparar(plano, lex); M = motor or motores.MOTORES[perfil['motor']](); corpo, av = M.pedido(p, perfil); h = chave(perfil, corpo)
    wav, man = os.path.join(cache, f'{h}.wav'), os.path.join(cache, f'{h}.json'); av = contrato.avisos(plano) + av; letras = sum(len(b.get('falado', '')) for b in p['beats'])
    if simular: return dict(simulado=True, chave=h, em_cache=valido(wav, man), pedido=corpo, letras=letras, avisos=av, capacidades=M.cap)
    if valido(wav, man): return dict(wav=wav, manifesto=_ler(man), cache=True, avisos=av)
    for k in range(tentativas):
        if orc and not M.cap['local']: orc.reservar(perfil['modelo'])
        t = time.time()
        try: raw, info = M.gerar(corpo, perfil); break
        except motores.Passageiro as e:
            if k == tentativas - 1: raise
            av.append(f'tentativa {k + 1} falhou ({e})'); dormir(20 * (k + 1))
    os.makedirs(cache, exist_ok=True); tmp = wav + '.tmp'
    with open(tmp, 'wb') as f: f.write(raw)
    os.replace(tmp, wav)
    tx = '\n'.join(b.get('falado', '') for b in p['beats'])
    with wave.open(wav) as w: sr = w.getframerate()
    m = dict(manifesto_versao=2, chave=h, sha256_texto=hashlib.sha256(tx.encode()).hexdigest(), taxa=sr, duracao_s=round(duracao(wav), 3), versoes=dict(oficina=VERSAO, adaptador=getattr(M, 'versao', 1), lexico=lexico.VERSAO if hasattr(lexico, 'VERSAO') else 1), alinhamento=None, perfil={k: v for k, v in perfil.items() if k != 'python'}, script_id=plano['script_id'], canal=plano['channel_id'], pedido=corpo, letras=letras, bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest(),
             parede_s=round(time.time() - t, 1), gerado=datetime.now().isoformat(timespec='seconds'), motor=info, avisos=av)
    _json(man, m); return dict(wav=wav, manifesto=m, cache=False, avisos=av)


def palavras_do_plano(plano):
    """Palavras como estão na legenda, na ordem, com o beat de cada uma."""
    return [(w, b['id']) for b in plano['beats'] if not b.get('visual_only') for w in b['spoken_text'].split() if any(c.isalnum() for c in w)]


def conferir(plano, lex, wav, ouvido=None):
    """Fidelidade ao texto + relógio por palavra de LEGENDA (uma palavra da legenda pode virar várias faladas)."""
    from . import alinhar, medir
    p = preparar(plano, lex); dur = duracao(wav); esp, dono = [], []
    for b in p['beats']:
        if b.get('visual_only'): continue
        i = 0; ws = [w for w in b['spoken_text'].split() if any(c.isalnum() for c in w)]
        # alinha legenda → falado: trechos iguais casam um a um; trocas do léxico repartem
        F = [w for w in b['falado'].split() if any(c.isalnum() for c in w)]; n = alinhar._n; g = [[] for _ in ws]
        for op, a0, a1, b0, b1 in difflib.SequenceMatcher(None, [n(w) for w in ws], [n(w) for w in F], autojunk=False).get_opcodes():
            if op == 'equal':
                for x in range(a1 - a0): g[a0 + x].append(b0 + x)
            elif a1 > a0:
                for y in range(b0, b1): g[a0 + min(a1 - a0 - 1, (y - b0) * (a1 - a0) // max(1, b1 - b0))].append(y)
            elif g and b1 > b0: g[max(0, a0 - 1)] += list(range(b0, b1))
        base = len(esp); esp += F; dono += [(b['id'], w, [base + y for y in ys]) for w, ys in zip(ws, g)]
    W, r = alinhar.casar(esp, ouvido if ouvido is not None else alinhar.ouvir(wav), dur); rel = []
    for bid, w, ys in dono:
        q = [W[y] for y in ys]
        rel.append(dict(w=w, beat=bid, t0=q[0]['t0'], t1=q[-1]['t1'], conf=min((x['conf'] for x in q), key=['baixa', 'media', 'alta'].index)) if q else dict(w=w, beat=bid, t0=rel[-1]['t1'] if rel else 0., t1=(rel[-1]['t1'] if rel else 0.) + .02, conf='baixa'))
    r['erros_relogio'] = alinhar.conferir(rel, dur); r['medidas'] = medir.medir(wav, len(esp)); return rel, r


def rever(r):
    """Casos ambíguos: o reconhecedor pode ter errado, não a voz. Ficam para ouvido humano, com o motivo."""
    out = [f'"{a}" foi ouvida como "{b}": confirme se é a voz ou o reconhecedor' for a, b in (x[:2] for x in r.get('trocadas', []) if isinstance(x, (list, tuple)) and len(x) >= 2)]
    ing = {'curious', 'talking', 'confused', 'calm', 'warm', 'playful', 'excited', 'pause', 'brisk', 'pace', 'slower', 'deliberate', 'style', 'firm', 'softly', 'dry'}
    d = [w for w in r.get('a_mais', []) if w.lower().strip('.,') in ing]
    if d: out.append(f'a direção pode ter sido falada em voz alta: {d}')
    if r['medidas'].get('maior_pausa', 0) > 1.6: out.append(f"pausa de {r['medidas']['maior_pausa']} s: confirme se é de propósito")
    return out


def anotar_alinhamento(wav, r, relogio=None):
    """Guarda no manifesto do áudio o resultado da conferência e onde ficou o relógio."""
    man = wav[:-4] + '.json'
    if os.path.exists(man): m = _ler(man); m['alinhamento'] = dict(wer=r['wer'], cer=r['cer'], conf_alta_pct=r['conf_alta_pct'], medidas=r['medidas'], rever=r.get('rever', []), relogio=relogio, conferido=datetime.now().isoformat(timespec='seconds')); _json(man, m)


def separar(res, cache, aprovado, motivo=''):
    """Move o áudio para aprovados/ ou rejeitados/. Rejeitado não volta do cache."""
    d = os.path.join(cache, 'aprovados' if aprovado else 'rejeitados'); os.makedirs(d, exist_ok=True)
    for x in (res['wav'], res['wav'][:-4] + '.json'): (shutil.copy2 if aprovado else shutil.move)(x, os.path.join(d, os.path.basename(x)))
    m = os.path.join(d, os.path.basename(res['wav'])[:-4] + '.json'); j = _ler(m); j['decisao'] = dict(aprovado=aprovado, motivo=motivo); _json(m, j); return d
