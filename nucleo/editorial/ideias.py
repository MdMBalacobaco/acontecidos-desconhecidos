"""Motor de ideias: IDEIA = CONTEXTO + ELEMENTO INESPERADO + RESTRIÇÃO + CONSEQUÊNCIA, passada por um operador.

Gera SEMENTES, não ideias prontas: o motor garante variedade e foge do que o canal já fez; quem escreve descobre se a
combinação tem uma lógica interna. Semente sem lógica se joga fora. Os ingredientes são da bíblia de cada canal.
"""
import random
from . import conceito as K, texto as T

OPERADORES = {
 'inversao': 'troque quem manda, quem sofre ou quem ensina',
 'literalizacao': 'leve uma expressão ou regra ao pé da letra',
 'mudanca_de_escala': 'faça caber no bolso ou não caber na cidade; use a mesma lógica',
 'analogia': 'trate o elemento como se fosse outra coisa bem conhecida (um cachorro, um chefe, uma fila)',
 'contradicao': 'dê ao elemento duas exigências que não cabem juntas',
 'atraso_ou_antecipacao': 'mude QUANDO a coisa acontece, não o que acontece',
 'regra_social': 'aplique uma etiqueta brasileira a algo que não tem etiqueta',
 'solucao_pior': 'a solução resolve e cria o problema seguinte',
 'consequencia_logica': 'aceite a premissa e pergunte o que aconteceria na terça-feira'}


def gerar(biblia, hist, n=12, semente=None):
    ing = biblia['ingredientes']; rnd = random.Random(semente); usados = {}
    for h in hist[-20:]:
        for r in T.expandir(h['texto']):
            if r[0] == '#': usados[r] = usados.get(r, 0) + 1
    cand = []
    for _ in range(max(400, n * 40)):
        s = {k: rnd.choice(ing[k]) for k in ('contextos', 'elementos', 'restricoes', 'consequencias')}; s['operador'] = rnd.choice(list(OPERADORES))
        campos = {x for x in T.expandir(s['elementos'] + ' ' + s['contextos']) if x[0] == '#'}
        s['desgaste'] = round(sum(usados.get(c, 0) for c in campos) / (len(hist[-20:]) or 1), 2)
        s['_t'] = T.radicais(' '.join(s[k] for k in ('contextos', 'elementos', 'restricoes', 'consequencias')))
        cand.append(s)
    cand.sort(key=lambda s: s['desgaste']); cand = cand[:len(cand) // 2]; rnd.shuffle(cand)
    esc = []
    while cand and len(esc) < n:   # guloso: sempre a semente mais distante das já escolhidas
        def dist(s): return min([1 - len(s['_t'] & e['_t']) / (len(s['_t'] | e['_t']) or 1) - .25 * (s['operador'] == e['operador']) - .3 * (s['elementos'] == e['elementos']) for e in esc] or [1])
        m = max(cand, key=dist); cand.remove(m); esc.append(m)
    for e in esc: e.pop('_t'); e['como'] = OPERADORES[e['operador']]
    return esc


def filtrar(premissas, hist, serie=None, factual=False):
    """Premissas já escritas ({id, texto, conceito}) contra o histórico e entre si."""
    out, base = [], list(hist)
    for p in premissas:
        r = K.comparar(p, base, (p.get('serie_de') or serie or []), factual)
        pior = r[0] if r else dict(nivel='ok')
        out.append(dict(id=p['id'], nivel=pior['nivel'], contra=pior.get('id'), iguais=pior.get('iguais', []), tipos=pior.get('tipos', []), motivo=pior.get('motivo', ''), excecao=(p.get('originalidade') or {}).get(pior.get('id'), ''), conceito=pior.get('conceito'), texto=pior.get('texto')))
        base.append(dict(id=p['id'], texto=p.get('texto', ''), falas=[p.get('texto', '')], conceito=p.get('conceito')))
    return out
