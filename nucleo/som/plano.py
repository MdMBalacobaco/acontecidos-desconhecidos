"""Eventos → lista do que toca: escolhe o arquivo, resolve conflitos e calcula início, volume e lado. Nada aqui é sorteado: a semente vem do projeto + evento."""
import hashlib
import numpy as np
from . import tempo
from .contrato import VIVOS
from .tempo import SR

ORDEM = {'essential': 0, 'support': 1, 'ornament': 2}
VERSAO = '1.1'
PARENTES = {'person': {'person', 'man', 'woman'}}                    # pedir "pessoa" aceita homem ou mulher; o contrário, e bicho por bicho, nunca


def semente(*p): return int.from_bytes(hashlib.sha256('|'.join(map(str, p)).encode()).digest()[:8], 'big')


def fala_ativa(voz, passo=240):
    """Máscara de fala a cada 5 ms: energia de 50 ms acima de -22 dB da fala, com 60 ms de folga entre sílabas."""
    v = voz.mean(1) if voz.ndim > 1 else voz; n = len(v) // passo + 1
    e = np.sqrt(np.add.reduceat(np.concatenate([v.astype(np.float64) ** 2, np.zeros(n * passo - len(v))]), np.arange(0, n * passo, passo)) / passo)
    s = np.sqrt(np.convolve(e ** 2, np.ones(10) / 10, 'same')); forte = s[s > s.max() * .1]; ref = np.sqrt(np.mean(forte ** 2)) if len(forte) else 1e-9
    a = s > ref * 10 ** (-22 / 20); h = 12; k = np.convolve(a, np.ones(2 * h + 1), 'same') > 0
    return k & (np.convolve(~k, np.ones(2 * h + 1), 'same') < 2 * h + 1), float(ref)


def pontua(a, e):
    """Quanto a ficha combina com o evento. None = não serve. A ação é obrigatória; o material pesa mais que o resto."""
    if e['action'] not in a['acoes'] or a['familia'].startswith('musica'): return None
    if e.get('source_object') and (e['action'] in VIVOS or a.get('source_object')) and a.get('source_object') not in PARENTES.get(e['source_object'], {e['source_object']}): return None   # cachorro não aceita leão
    m, tem = e.get('material'), a.get('materiais') or []
    if m and tem and m not in tem: return None
    q = set(e.get('asset_query') or []); t = set(a.get('tags') or [])
    if q and not q <= t | set(tem) | set(a['acoes']): return None
    return (3 if m and m in tem else 0) + (2 if q else 0) - abs(e.get('intensity', 2) - a.get('intensidade', 2)) * .5


ESTADOS = ('matched', 'approximate', 'missing', 'blocked')


def estado(e, a, perfil):
    """(estado, por quê) da ficha escolhida: matched = ação, espécie e material batem; approximate = falta alguma certeza."""
    d = []
    if e['action'] in VIVOS and not e.get('source_object'): d.append('a cena não disse de quem é a voz')
    if e.get('source_object') and a.get('source_object') and a['source_object'] not in PARENTES.get(e['source_object'], {e['source_object']}): d.append(f'a cena pede {e["source_object"]} e o som é de {a["source_object"]}')
    if e.get('material') and e['material'] not in (a.get('materiais') or []): d.append(f'material {e["material"]} não consta na ficha')
    if not d: return 'matched', 'ação, origem e material conferem com a ficha'
    if f'{e["action"]}/{e.get("material")}' in perfil.get('aproximacoes_aceitas', []): return 'approximate', 'aceito por uma pessoa: ' + '; '.join(d)
    return 'approximate', '; '.join(d)


def sem_som(e, acervo, perfil):
    """Por que não há som: blocked = existe, mas a licença ou o canal não deixa; missing = não existe."""
    if e.get('asset_id'): b = [e['asset_id']] if e['asset_id'] in acervo.recusados or e['asset_id'] in acervo.por_id else []
    else: b = [a['asset_id'] for a in acervo.fichas if a.get('acoes') and a.get('familia') and pontua(a, e) is not None]
    if b: return 'blocked', f'há som, mas não pode ser usado: {b[0]} ({"; ".join(acervo.recusados.get(b[0], ["proibido neste canal ou de outra espécie"]))})'
    outros = sorted({a['source_object'] for a in acervo.ok if e['action'] in a['acoes'] and a.get('source_object')})
    return 'missing', f'nenhum som de {e.get("source_object") or e.get("material") or "qualquer"} para "{e["action"]}"' + (f'; só há de {", ".join(outros)}, que não serve' if e.get('source_object') and outros else '')


def escolher(e, fichas, perfil, proj, usados):
    """(ficha, motivo) ou (None, motivo). Entre iguais, gira pela semente e evita as últimas usadas no mesmo tipo de evento."""
    if e.get('asset_id'):
        a = next((x for x in fichas if x['asset_id'] == e['asset_id']), None)
        if a and e.get('source_object') and a.get('source_object') not in {None, *PARENTES.get(e['source_object'], {e['source_object']})}: return None, f'som fixado "{e["asset_id"]}" é de {a["source_object"]}, a cena pede {e["source_object"]}'
        return (a, 'fixado no evento') if a else (None, f'som fixado "{e["asset_id"]}" não está no acervo liberado')
    proib = set(perfil.get('proibidos', [])); c = [(pontua(a, e), a) for a in fichas if a['familia'] not in proib and not set(a.get('tags') or []) & proib]
    c = [(p, a) for p, a in c if p is not None]
    if not c: return None, f'nenhum som liberado para {e["action"]}/{e.get("material") or "qualquer"}'
    pref = (perfil.get('familias') or {}).get(f'{e["action"]}/{e.get("material")}') or (perfil.get('familias') or {}).get(e['action'])
    if pref: c = [(p, a) for p, a in c if a['asset_id'] in pref or a['familia'] in pref] or c
    top = max(p for p, _ in c); g = sorted((a for p, a in c if p >= top - .5), key=lambda a: a['asset_id'])
    k = (e['action'], e.get('material')); ult = usados.setdefault(k, []); n = min(perfil['repeticao']['sem_repetir'], len(g) - 1)
    livres = [a for a in g if a['asset_id'] not in (ult[-n:] if n else [])]; a = livres[semente(proj, e['event_id']) % len(livres)]
    ult.append(a['asset_id']); return a, f'{len(g)} opções para {k[0]}/{k[1] or "qualquer"}'


def planejar(ev, perfil, acervo, voz, palavras=None):
    """→ dict(itens, omitidos, faltas, versoes). voz: onda estéreo/mono a 48 kHz, já do tamanho do vídeo."""
    proj = ev['projeto']; N = tempo.segundos(ev['duracao_s']); ativa, ref = fala_ativa(voz); cenas = {c['id']: c for c in ev['cenas']}; D = perfil['densidade']
    fala = lambda a, b: bool(ativa[max(0, a // 240):max(a // 240 + 1, b // 240)].mean() > .35) if a < N else False
    L = [(tempo.ancora(e['anchor'], palavras) + tempo.ms(e.get('intentional_offset_ms', 0)), e) for e in ev['eventos']]
    omit, faltas, itens, usados, visto = [], [], [], {}, {}
    fora = lambda e, t, por: omit.append(dict(event_id=e['event_id'], t=round(t / SR, 3), priority=e['priority'], motivo=por))
    escolhidos = {}
    for t, e in sorted(L, key=lambda q: (q[0], q[1]['event_id'])):     # a escolha segue a ordem do tempo (senão a regra de não repetir falha)
        if not 0 <= t < N: faltas.append(dict(event_id=e['event_id'], motivo='fora do vídeo', critico=True)); continue
        k = (e.get('object_id'), e['action'], e.get('material'))
        if e.get('object_id') and k in visto and t - visto[k] < tempo.ms(80): fora(e, t, 'mesmo contato já soou há menos de 80 ms'); continue
        visto[k] = t; a, por = escolher(e, acervo.ok, perfil, proj, usados)
        if a is None:
            st, pq = sem_som(e, acervo, perfil); crit = e['priority'] == 'essential' and not e.get('optional')
            faltas.append(dict(event_id=e['event_id'], motivo=f'{por}. {pq}', critico=crit, estado=st, priority=e['priority'], t=round(t / SR, 3), pede=dict(action=e['action'], source_object=e.get('source_object'), material=e.get('material')))); continue
        escolhidos[e['event_id']] = (t, e, a, por)
    postos, grupos = [], set()                                        # passos do mesmo grupo contam como um som só na densidade
    for t, e, a, por in sorted(escolhidos.values(), key=lambda q: (ORDEM[q[1]['priority']], -q[1].get('intensity', 2), q[0], q[1]['event_id'])):
        s = fala(t, t + tempo.ms(250)); mudo = next((z for z in cenas[e['scene_id']].get('silencio', []) if z['ini'] <= t / SR < z['fim']), None)
        st, pq = estado(e, a, perfil); novo = e.get('group') not in grupos or e.get('group') is None
        if e['priority'] != 'essential':
            if mudo: fora(e, t, f'silêncio intencional: {mudo["motivo"]}'); continue
            if novo and sum(abs(t - u) < tempo.ms(D['juntos_ms']) for u in postos) >= D['max_juntos']: fora(e, t, 'sons demais no mesmo instante'); continue
            if novo and sum(abs(t - u) < tempo.segundos(D['janela_s']) / 2 for u in postos) >= (D['max_fala'] if s else D['max_vao']): fora(e, t, 'trecho já cheio; a fala vem antes'); continue
        if novo: postos.append(t); grupos.add(e.get('group'))
        r = np.random.default_rng(semente(proj, e['event_id'], 'v')); R = perfil['repeticao']
        fixo = 'rate' in e or a.get('sem_variar'); rate = e.get('rate', 1.0) if fixo else float(2 ** (r.uniform(-1, 1) * R['pitch_semitons'] / 12))
        I = str(e.get('intensity', 2)); db = perfil['nivel_db'][e['priority']] + perfil['nivel_intensidade_db'][I] + perfil['plano_db'][e.get('perspective', 'mid')] + e.get('gain_db', 0) + (0 if fixo else float(r.uniform(-1, 1)) * R['ganho_db'])
        longo = (e.get('duration_s') or 0) > 1.2                          # som comprido não leva o recuo fixo: ele abaixa só enquanto há fala
        if s and not longo: db += perfil['sob_fala_db'][e['priority']]
        db = float(np.clip(db, perfil['ganho_min_db'], perfil['ganho_max_db'])); x = (e.get('screen_position') or {}).get('x', .5)
        pan = float(np.clip((x - .5) * 2 * perfil['pan_max'], -perfil['pan_max'], perfil['pan_max']))
        at = round(a['ataque_s'] * SR / rate) if not e.get('duration_s') else 0
        itens.append(dict(event_id=e['event_id'], scene_id=e['scene_id'], bus=dict(foley='FOLEY', personagem='PERSONAGENS', destaque='DESTAQUES')[e['role']], asset_id=a['asset_id'], sha256=a['sha256'], contato=int(t), inicio=int(t - at), ataque_amostras=int(at),
                          rate=round(rate, 5), db=round(db, 2), pan=round(pan, 3), sob_fala=bool(s or longo), recuo_db=perfil['sob_fala_db'][e['priority']] - 2 if longo else 0, duracao_s=e.get('duration_s'), curva=e.get('curve'), priority=e['priority'], confidence=e.get('confidence', 'medium'), offset_ms=e.get('intentional_offset_ms', 0),
                          perspective=e.get('perspective', 'mid'), motivo=por, action=e['action'], material=e.get('material'), source_object=e.get('source_object'), estado=st, estado_porque=pq, side=e.get('side'), group=e.get('group')))
    itens.sort(key=lambda i: (i['contato'], i['event_id']))
    return dict(projeto=proj, duracao_amostras=N, sr=SR, itens=itens, omitidos=sorted(omit, key=lambda o: o['t']), faltas=faltas, voz_ref_db=round(20 * np.log10(ref), 2), versoes=dict(plano=VERSAO, perfil=perfil['versao']))


def cobertura(plano, perfil):
    """Quantos sons essenciais estão atendidos. Falta e aproximação não aceita NÃO contam, e aparecem pelo nome."""
    es = [i for i in plano['itens'] if i['priority'] == 'essential']; ok = [i for i in es if i['estado'] == 'matched' or i['estado_porque'].startswith('aceito por uma pessoa')]
    fa = [f for f in plano['faltas'] if f.get('priority') == 'essential']; por = {s: sum(i['estado'] == s for i in plano['itens']) + sum(f.get('estado') == s for f in plano['faltas']) for s in ESTADOS}
    return dict(essenciais=len(es) + len(fa), atendidos=len(ok), aproximados=[i['event_id'] for i in es if i not in ok], faltando=[f['event_id'] for f in fa], todos=por)


def paridade(plano):
    """Fábrica de Escolhas: compara os lados A e B (nº de sons, energia média, destaques). Só diagnóstico; a decisão é de quem ouve."""
    out = {}
    for l in 'AB':
        i = [x for x in plano['itens'] if x.get('side') == l]
        out[l] = dict(sons=len(i), essenciais=sum(x['priority'] == 'essential' for x in i), db_medio=round(float(np.mean([x['db'] for x in i])), 1) if i else None)
    a, b = out['A'], out['B']
    out['ok'] = bool(a['sons'] and b['sons'] and abs(a['sons'] - b['sons']) <= max(1, .34 * max(a['sons'], b['sons'])) and abs(a['db_medio'] - b['db_medio']) <= 2.5)
    return out
