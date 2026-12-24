"""Mostrar em vez de narrar: o que a fala diz × o que a cena mostra. Aponta; quem decide é gente. Nenhum aviso obriga a cortar texto."""
import difflib, re, unicodedata

VAZIAS = set('a o as os um uma uns umas de do da dos das em no na nos nas e ou que com por pra para se ao mais mas como eu ele ela eles elas voce seu sua meu minha isso esse essa este esta foi era ser tem tinha so ja nem la'.split())
APONTA = re.compile(r'\b(veja|repare|observe|olha s[oó]|como voc[eê] pode ver|na tela|aqui vemos|nesta cena|neste momento)\b', re.I)
NUM = re.compile(r'\d|\b(?:dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|vinte|trinta|quarenta|cinquenta|sessenta|cem|cento|\w*(?:zent|cent|gent)[oa]s|mil|mil[eé]sim\w*|[mb]ilh[aãoõ]\w*)\b', re.I)


def radicais(t):
    t = unicodedata.normalize('NFKD', (t or '').lower()).encode('ascii', 'ignore').decode()
    return {w[:5] for w in re.findall(r'[a-z0-9]+', t) if w not in VAZIAS and len(w) > 2}


def conferir(p):
    """[(nível, beat, recado)]. FAIL só para contradição ou trecho mudo que esconde informação."""
    r = []; mudos = 0
    for b in p['beats']:
        i, av, t = b['id'], b.get('av'), b.get('spoken_text', '')
        if not av: r.append(('WARN', i, 'sem plano de áudio e imagem (av)')); continue
        rel, visto = av.get('relation'), av.get('seen', '')
        if rel == 'conflito': r.append(('FAIL', i, 'fala e imagem se contradizem: corrija uma das duas'))
        if rel == 'redundancia_dispensavel': r.append(('WARN', i, 'a cena já conta isto: corte, encurte ou diga algo novo'))
        if b.get('visual_only'):
            mudos += 1
            if not av.get('gag'): r.append(('WARN', i, 'trecho mudo sem preparação, ação e consequência descritas (av.gag)'))
            if NUM.search(visto + ' ' + av.get('gag', '')): r.append(('FAIL', i, 'número ou fato só na imagem: quem só ouve perde a informação'))
            if b.get('duration_s', 0) > 3.5: r.append(('WARN', i, f"{b['duration_s']} s sem fala: teste se a cena segura sozinha"))
            continue
        if not visto: r.append(('WARN', i, 'não diz o que se vê'))
        if APONTA.search(t): r.append(('WARN', i, 'a fala manda olhar: mostre e siga'))
        F, V = radicais(t), radicais(visto)
        if rel == 'complementar' and len(V) > 1 and len(F & V) / len(V) >= .6: r.append(('WARN', i, 'marcada como complementar, mas a cena repete as palavras da fala'))
        if b.get('purpose') in ('evidence', 'explanation') and NUM.search(visto) and not NUM.search(t): r.append(('WARN', i, 'o número aparece só na tela'))
    if mudos > 2: r.append(('WARN', '-', f'{mudos} trechos mudos: a narração é o que segura este canal; mais de 2 pede teste'))
    return r


CLASSES = ('essencial', 'contextual', 'complementar', 'redundante')
PROVA = ('quem', 'acao', 'objeto', 'consequencia')


def risco(antes, depois):
    """Antes de cortar uma frase que descreve ação: o que se perde? Só aponta; ninguém corta sozinho.
    No beat que assumiu a frase, av.corte = {classe, prova: {quem, acao, objeto, consequencia}} (o que a imagem mostra sem ambiguidade, no celular e sem som)."""
    r = []; B = {b['id']: b for b in depois['beats']}; prop = {b['id']: b.get('purpose') for b in antes['beats']}
    for q, i, s, _ in comparar(antes, depois)['linhas']:
        if q not in ('removido', 'transferido para a cena'): continue
        c = next((b['av']['corte'] for b in ([B[i]] if i in B else []) + depois['beats'] if b.get('av', {}).get('corte')), None) if i not in B or not B[i].get('av', {}).get('corte') else B[i]['av']['corte']
        if NUM.search(s) or prop.get(i) in ('evidence', 'option'): r.append(('FAIL', i, f'saiu da fala um número, fato ou condição da escolha: "{s}"')); continue
        if not c: r.append(('WARN', i, f'corte sem classificação (essencial, contextual, complementar ou redundante): "{s}"')); continue
        falta = [k for k in PROVA if not (c.get('prova') or {}).get(k)]
        if c.get('classe') not in CLASSES: r.append(('WARN', i, f"classe desconhecida: {c.get('classe')}"))
        elif c['classe'] in ('essencial', 'contextual') and falta: r.append(('FAIL', i, f"informação {c['classe']} sem prova visual de {', '.join(falta)}: mantenha uma frase breve. Saiu: \"{s}\""))
        elif c['classe'] == 'essencial': r.append(('WARN', i, f'essencial entregue só pela imagem: teste sem som com alguém que não leu o roteiro. Saiu: "{s}"'))
    return r


def comparar(antes, depois):
    """O que saiu, ficou, mudou ou entrou, frase por frase. 'transferido' = saiu da fala e a cena assumiu."""
    frases = lambda p: [(b['id'], s.strip()) for b in p['beats'] for s in re.split(r'(?<=[.!?…])\s+', b.get('spoken_text', '')) if s.strip()]
    A, D = frases(antes), frases(depois); usados, out = set(), []
    cenas = ' '.join(' '.join([str(b.get('av', {}).get('seen', '')), str(b.get('av', {}).get('gag', '')), str(b.get('visual_events', ''))]) for b in depois['beats'])
    for i, s in A:
        k = max((x for x in range(len(D)) if x not in usados), key=lambda x: difflib.SequenceMatcher(None, s.lower(), D[x][1].lower()).ratio(), default=None)
        q = difflib.SequenceMatcher(None, s.lower(), D[k][1].lower()).ratio() if k is not None else 0
        if q >= .97: usados.add(k); out.append(('mantido', i, s, D[k][1]))
        elif q >= .55: usados.add(k); out.append(('reescrito', i, s, D[k][1]))
        else: F = radicais(s); out.append(('transferido para a cena' if F and len(F & radicais(cenas)) / len(F) >= .3 else 'removido', i, s, ''))
    out += [('acrescentado', D[k][0], '', D[k][1]) for k in range(len(D)) if k not in usados]
    n = lambda p: sum(len(b.get('spoken_text', '').split()) for b in p['beats'])
    return dict(palavras=(n(antes), n(depois)), linhas=out)


def leituras(p):
    """As duas provas de compreensão: só o áudio e só a imagem. Entregue cada uma a alguém que não leu o roteiro."""
    return dict(so_audio=[b['spoken_text'] if b.get('spoken_text') else f"[{b.get('duration_s')} s sem fala]" for b in p['beats']], so_imagem=[b.get('av', {}).get('seen', '?') for b in p['beats']])
