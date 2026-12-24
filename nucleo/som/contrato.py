"""Contrato dos eventos sonoros. A cena diz O QUE aconteceu e QUANDO; quem escolhe o arquivo e o volume é o núcleo.

eventos.json = {schema_version, projeto, duracao_s, cenas: [...], eventos: [...]}
cena   = {id, ini, fim, ambiente, [nivel_ambiente], [reverb], [silencio: [{ini, fim, motivo}]]}   (tempos em segundos)
evento = {event_id, scene_id, source, anchor, action, material, role, priority, intensity, confidence, ...}
"""
VERSAO = 1
FONTES = ('animation_event', 'word', 'manual')
PAPEIS = ('foley', 'personagem', 'destaque')
PRIORIDADES = ('essential', 'support', 'ornament')           # a fala vem antes de todas; o ambiente fica entre support e ornament
CONFIANCA = ('high', 'medium', 'low')
PLANOS = ('near', 'mid', 'far')
OBRIG = ('event_id', 'scene_id', 'source', 'anchor', 'action', 'role', 'priority')
OPC = {'material': (str, type(None)), 'object_id': (str, type(None)), 'screen_position': (dict, type(None)), 'position_world': (list, type(None)), 'intensity': int, 'perspective': str,
       'asset_query': list, 'asset_id': str, 'intentional_offset_ms': (int, float), 'confidence': str, 'optional': bool, 'duration_s': (int, float), 'gain_db': (int, float), 'why': str, 'group': str, 'curve': list, 'rate': (int, float), 'side': str, 'source_object': str}
VIVOS = {'growl', 'bark', 'whine', 'cluck', 'panic', 'meow', 'pant', 'gasp', 'scream', 'laugh', 'shiver'}   # som de bicho ou gente: a espécie decide, não o nome da ação
OBRIG_CENA = ('id', 'ini', 'fim', 'ambiente')


class ErroContrato(ValueError):
    pass


def _ev(e, i, cenas, erros):
    n = e.get('event_id') or f'evento nº {i + 1}'
    f = [k for k in OBRIG if k not in e]
    if f: erros.append(f'{n}: falta {", ".join(f)}'); return
    for k, v in e.items():
        if k in OBRIG: continue
        if k not in OPC: erros.append(f'{n}: campo desconhecido "{k}"')
        elif not isinstance(v, OPC[k]) or (isinstance(v, bool) and OPC[k] is not bool): erros.append(f'{n}: "{k}" com tipo errado ({type(v).__name__})')
    for k, ok in (('source', FONTES), ('role', PAPEIS), ('priority', PRIORIDADES), ('confidence', CONFIANCA), ('perspective', PLANOS)):
        if k in e and e[k] not in ok: erros.append(f'{n}: {k} "{e[k]}" não existe; use {", ".join(ok)}')
    if e.get('intensity', 2) not in (1, 2, 3): erros.append(f'{n}: intensity vai de 1 a 3')
    if e['scene_id'] not in cenas: erros.append(f'{n}: cena "{e["scene_id"]}" não existe')
    a = e['anchor']
    if not isinstance(a, dict) or a.get('type') not in ('frame', 'seconds', 'word') or 'value' not in a: erros.append(f'{n}: anchor precisa de type (frame, seconds ou word) e value')
    elif a['type'] != 'word' and (not isinstance(a['value'], (int, float)) or a['value'] < 0): erros.append(f'{n}: anchor.value precisa ser um número ≥ 0')
    p = e.get('screen_position')
    if p and not all(isinstance(p.get(k), (int, float)) for k in 'xy'): erros.append(f'{n}: screen_position precisa de x e y (0 a 1)')
    if e.get('intentional_offset_ms') and not e.get('why'): erros.append(f'{n}: atraso intencional precisa de "why"')


def validar(d):
    """Lista de erros legíveis; vazia = pode seguir. Ausência de arquivo é outro caso (tratado por quem lê)."""
    er = []
    if d.get('schema_version') != VERSAO: er.append(f'schema_version {d.get("schema_version")} não é suportada (esperada {VERSAO})')
    if not isinstance(d.get('duracao_s'), (int, float)) or d.get('duracao_s', 0) <= 0: er.append('duracao_s ausente ou inválida')
    cenas = {}
    for i, c in enumerate(d.get('cenas') or []):
        f = [k for k in OBRIG_CENA if k not in c]
        if f: er.append(f'cena nº {i + 1}: falta {", ".join(f)}'); continue
        if c['id'] in cenas: er.append(f'cena repetida: {c["id"]}')
        if c['fim'] <= c['ini']: er.append(f'cena {c["id"]}: fim antes do início')
        for s in c.get('silencio', []):
            if not s.get('motivo'): er.append(f'cena {c["id"]}: silêncio intencional precisa de motivo')
        cenas[c['id']] = c
    if not cenas: er.append('nenhuma cena')
    ids = set()
    for i, e in enumerate(d.get('eventos') or []):
        _ev(e, i, cenas, er)
        if e.get('event_id') in ids: er.append(f'event_id repetido: {e["event_id"]}')
        ids.add(e.get('event_id'))
    m = d.get('musica')
    if m is not None:
        if not isinstance(m, dict) or not m.get('asset_id'): er.append('musica precisa de asset_id')
        else:
            for z in [*m.get('trechos', []), *m.get('pausas', [])]:
                if not (isinstance(z.get('ini'), (int, float)) and isinstance(z.get('fim'), (int, float)) and z['fim'] > z['ini']): er.append(f'musica: trecho com tempo inválido {z}')
            for z in m.get('pausas', []):
                if not z.get('motivo'): er.append('musica: pausa precisa de motivo')
    return er


def exigir(d):
    er = validar(d)
    if er: raise ErroContrato('eventos.json com problema:\n  - ' + '\n  - '.join(er))
    return d
