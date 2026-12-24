"""Avaliador de dilemas da Fábrica de Escolhas: mede o que dá para medir e obriga a argumentar o resto.

"dilema": {"categoria": "...", "a": {"nome": "", "desejo": 0-5, "defesa": "argumento de quem escolhe A", "preco": "o que perde"}, "b": {...},
           "reconsidera": n da linha que faz a pessoa repensar o voto, "desequilibrio": "justificativa editorial, se um lado levar bem mais tempo",
           "criterios": {"equilibrio": n, "originalidade": n, "identificacao": n, "humor": n, "consequencias": n, "debate": n, "visual": n, "compartilhamento": n}}
"""
CATEGORIAS = {'superpoder_defeituoso', 'dilema_social', 'habilidade_absurda', 'consequencia_financeira', 'mundo_impossivel', 'escolha_temporal',
              'restricao_cotidiana', 'transformacao_fisica', 'animal_absurdo'}
CRIT = ('equilibrio', 'originalidade', 'identificacao', 'humor', 'consequencias', 'debate', 'visual', 'compartilhamento')


def conferir(rot):
    er, av = [], []; d = rot.get('dilema')
    if not d: return ['dilema: falta o bloco "dilema"'], av
    if d.get('categoria') not in CATEGORIAS: er.append(f'dilema: categoria deve ser uma de {sorted(CATEGORIAS)}')
    com_b = rot.get('formato') != 'vantagem_com_restricao'
    lados = [('a', d.get('a') or {}), ('b', d.get('b') or {})]
    for n, x in lados:
        for k in ('nome', 'defesa', 'preco'):
            if len((x.get(k) or '').strip()) < (3 if k == 'nome' else 20): er.append(f'dilema {n}: "{k}" vazio ou curto; sem argumento não há debate')
        if not isinstance(x.get('desejo'), int): er.append(f'dilema {n}: "desejo" de 0 a 5')
    da, db = [x.get('desejo') if isinstance(x.get('desejo'), int) else 0 for _, x in lados]
    if com_b:
        if min(da, db) < 3: er.append(f'dilema: opção pouco desejável (A={da}, B={db}); no formato principal as duas precisam dar vontade')
        if abs(da - db) >= 2: er.append(f'dilema DOMINADO (A={da}, B={db}): quase todo mundo escolhe a mesma; reformular')
        pal = {'a': 0, 'b': 0}
        for l in rot['linhas']:
            if l.get('lado') in pal: pal[l['lado']] += len(l['fala'].split())
        tot = sum(pal.values())
        if not tot: er.append('dilema: marque "lado": "a" ou "b" nas linhas que defendem cada opção')
        elif not .42 <= pal['a'] / tot <= .58 and .33 <= pal['a'] / tot <= .67 and not d.get('desequilibrio'): av.append(f'dilema: um lado leva mais tempo (A {pal["a"]} palavras, B {pal["b"]}); equilibre ou justifique em "desequilibrio"')
        elif not .33 <= pal['a'] / tot <= .67: er.append(f'dilema: tempo desigual (A {pal["a"]} palavras, B {pal["b"]}); o vídeo já escolheu pelo espectador')
        for n in ('a', 'b'):
            ls = [l for l in rot['linhas'] if l.get('lado') == n]; neg = [l for l in ls if l.get('funcao') in ('complicacao', 'virada')]
            if ls and not neg: av.append(f'dilema {n}: só tem vantagem na história; falta a consequência')
            elif ls and len(neg) == len(ls): av.append(f'dilema {n}: só tem problema na história; falta a vontade')
    r = d.get('reconsidera')
    if not isinstance(r, int) or not 2 <= r <= len(rot['linhas']): av.append('dilema: aponte em "reconsidera" a linha que faz a pessoa repensar a escolha')
    c = d.get('criterios', {})
    for k in CRIT:
        if not isinstance(c.get(k), int) or not 0 <= c[k] <= 5: er.append(f'dilema: critério "{k}" de 0 a 5')
        elif c[k] <= 1: er.append(f'dilema: {k} = {c[k]}; reprovado neste critério')
        elif c[k] == 2: av.append(f'dilema: {k} fraco (2)')
    return er, av
