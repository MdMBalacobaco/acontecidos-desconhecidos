"""Ponte entre o roteiro editorial e o que as fábricas já usam: voz.json (contrato de voz) e o pedido de direção. Não gera voz, imagem nem horário final.

O roteiro planeja a intenção. Quem decide câmera, tempo exato, animação e som é o motor aprovado, na hora da produção.
"""
from . import texto as T

FUNC = dict(gancho='hook', contexto='setup', regra='explanation', complicacao='revelation', escalada='explanation', virada='revelation', dado='evidence', piada='punchline', reacao='reaction', payoff='conclusion', cta='cta')


def plano_de_voz(rot):
    """voz.json válido. A fala vai limpa; direção curta só onde o roteiro pediu ("voz"); beat mudo ("silencio_s") vira visual_only."""
    bs = []
    for i, l in enumerate(rot['linhas'], 1):
        b = dict(id=f'L{i:02d}', purpose='option' if l.get('lado') else FUNC[l['funcao']], spoken_text=l['fala']); v = l.get('voz') or {}
        for a, k in (('jeito', 'style'), ('enfase', 'emphasis'), ('pausa_antes', 'pause_before'), ('pausa', 'pause_after')):
            if v.get(a): b[k] = v[a]
        bs.append(b); s = l.get('depois_em_silencio')
        if s: bs.append(dict(id=f'L{i:02d}S', purpose='reaction', visual_only=True, duration_s=s['segundos'], visual_events=[s['ve']]))
    return dict(schema_version=1, channel_id=rot['canal'], script_id=rot['id'], voice_profile_id='dirigida', beats=bs)


def beats(rot, wps):
    """ScriptBeat: o que cada fala muda, mostra e usa. Tempo é duração esperada, nunca horário."""
    out = []; L = rot['linhas']; g = rot.get('gancho') or {}
    for i, l in enumerate(L, 1):
        p = l.get('producao') or {}; n = len(T.palavras(l['fala']))
        out.append(dict(id=f'L{i:02d}', objetivo=l['funcao'], narracao=l['fala'], visivel=l.get('visual'), som=p.get('som'), claims=[f'C{k}' for k, f in enumerate(rot.get('fatos') or [], 1) if i in f.get('linhas', [])] + [f'K{c["id"]}' for c in rot.get('calculos') or [] if (c.get('fala') or {}).get('linha') == i],
                        prepara=[f'L{d:02d}' for d in l.get('depende_de', [])], responde='gancho' if g.get('respondida_em') == i else None, reacao=l.get('reacao'), duracao_esperada_s=round(n / wps, 1), essencial=p.get('essencial'), opcional=p.get('opcional'), assets=p.get('assets', []), plano=p.get('plano'), complexidade=p.get('complexidade'), plano_b=p.get('plano_b'), incerteza=p.get('incerteza')))
    return out


def retorno(rot):
    """Ficha em branco para o voto e, na Fase 11, para o resultado. Sem número privado aqui."""
    return dict(episode_id=rot['id'], hypothesis_id=rot.get('ideia') or rot['id'], format=rot['formato'], content_type=rot.get('content_type', 'factual_documentary' if rot.get('fatos') else None), chosen_hook_type=(rot.get('gancho') or {}).get('mecanismo'), payoff_type=rot.get('payoff_tipo'), human_vote=None, observations='')
