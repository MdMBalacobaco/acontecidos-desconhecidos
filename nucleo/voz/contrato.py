"""Contrato do plano de voz (schema_version 1). Direção NUNCA fica dentro de spoken_text: a voz lê o texto ao pé da letra."""
import re

FUNCOES = {'hook', 'setup', 'explanation', 'evidence', 'reaction', 'revelation', 'punchline', 'option', 'conclusion', 'cta'}
RITMOS = {'lento', 'natural', 'agil'}
RELACAO = {'complementar', 'reforco_util', 'redundancia_dispensavel', 'conflito'}
CAMPOS = {'id', 'purpose', 'spoken_text', 'caption_text', 'style', 'emotion', 'intensity', 'pace', 'emphasis', 'pause_before', 'pause_after', 'breath', 'pronunciation_hints',
          'visual_events', 'timing_anchor', 'audio_optional', 'visual_only', 'duration_s', 'av'}
AV = {'corte', 'idea', 'said', 'seen', 'gag', 'focus', 'relation', 'why', 'risk'}


def validar(p):
    """Lista de erros. Vazia = plano aceito."""
    e = []
    for k in ('schema_version', 'channel_id', 'script_id', 'voice_profile_id', 'beats'):
        if k not in p: e.append(f'falta {k}')
    if e: return e
    if p['schema_version'] != 1: e.append(f"schema_version {p['schema_version']} não é suportada")
    if not isinstance(p['beats'], list) or not p['beats']: return e + ['beats vazio']
    vistos = set()
    for b in p['beats']:
        i = b.get('id', '?')
        if i in vistos: e.append(f'{i}: id repetido')
        vistos.add(i)
        for k in set(b) - CAMPOS: e.append(f'{i}: campo desconhecido "{k}"')
        if b.get('purpose') not in FUNCOES: e.append(f"{i}: purpose \"{b.get('purpose')}\" inválido")
        if b.get('pace', 'natural') not in RITMOS: e.append(f"{i}: pace \"{b['pace']}\" inválido")
        t = b.get('spoken_text', '')
        if b.get('visual_only'):
            if t: e.append(f'{i}: visual_only não pode ter fala')
            if not b.get('duration_s', 0) > 0: e.append(f'{i}: visual_only precisa de duration_s')
            if not b.get('visual_events'): e.append(f'{i}: visual_only precisa dizer o que se vê (visual_events)')
        elif not t.strip(): e.append(f'{i}: sem spoken_text (ou marque visual_only)')
        if re.search(r'[<>\[\]{}*]|\((?:[^)]{0,30})\)', t): e.append(f'{i}: marcação ou direção dentro de spoken_text')
        for w in b.get('emphasis', []):
            if w.lower() not in t.lower(): e.append(f'{i}: ênfase em "{w}", que não está na fala')
        for k in ('pause_before', 'pause_after'):
            if b.get(k) not in (None, 'curta', 'longa'): e.append(f'{i}: {k} deve ser "curta" ou "longa"')
        av = b.get('av')
        if av is not None:
            for k in set(av) - AV: e.append(f'{i}: av.{k} desconhecido')
            if av.get('relation') not in RELACAO: e.append(f'{i}: av.relation inválida')
            if av.get('relation') == 'reforco_util' and not av.get('why'): e.append(f'{i}: reforço precisa de justificativa (av.why)')
    return e


def avisos(p):
    a = []; n = [b for b in p['beats'] if not b.get('visual_only')]
    dirigidos = [b for b in n if b.get('style')]
    if len(n) > 3 and len(dirigidos) == len(n): a.append('todas as falas têm direção: o motor fica melhor com direção só onde muda algo')
    if sum(1 for b in n if b.get('pause_after') or b.get('pause_before')) > len(n) * .6: a.append('pausa em mais de 60% das falas: vira cacoete')
    for b in n:
        if len(b.get('style', '')) > 90: a.append(f"{b['id']}: direção longa ({len(b['style'])} letras) aumenta a deriva da voz")
        if len(b.get('emphasis', [])) > 2: a.append(f"{b['id']}: mais de 2 ênfases anulam umas às outras")
    return a
