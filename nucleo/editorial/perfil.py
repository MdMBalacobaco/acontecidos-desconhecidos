"""Perfil editorial da fábrica (editorial/perfil.json): o que é só deste canal. O núcleo traz o mecanismo; gosto, estrutura, ritmo e acervo moram aqui.

A bíblia continua dona de promessa, regras do universo, humor e clichês. O perfil guarda o que a Fase 9 acrescenta: famílias de ideia, estruturas com nome,
eixos que não podem ficar abaixo de 3, rubrica especial, ritmo medido em narrações reais, acervo que existe no código e séries (desligadas até aprovação).
"""
import json, os

EIXOS = ('premissa', 'gancho', 'progressao', 'payoff', 'originalidade', 'falavel', 'identidade', 'integracao', 'viabilidade', 'valor_canal')
OBRIG = ('canal', 'familias', 'estruturas', 'eixos_chave', 'rubrica_especial', 'ritmo', 'acervo')


def ler(raiz):
    p = os.path.join(raiz, 'editorial', 'perfil.json')
    if not os.path.exists(p): raise FileNotFoundError('esta fábrica ainda não tem editorial/perfil.json')
    with open(p, encoding='utf-8') as f: return json.load(f)


def conferir(p, raiz=None):
    er = [f'perfil: falta "{k}"' for k in OBRIG if not p.get(k)]
    if er: return er
    if set(p['eixos_chave']) - set(EIXOS): er.append(f'perfil: eixo desconhecido {sorted(set(p["eixos_chave"]) - set(EIXOS))}')
    r = p['ritmo']
    if not 1.5 < r.get('lento', 0) < r.get('rapido', 0) < 4.5 or not r.get('prova'): er.append('perfil: ritmo pede lento < rapido (palavras por segundo) e a prova da medição')
    if len(p['estruturas']) < 2 or any(not e.get('id') or len(e.get('passos', [])) < 3 for e in p['estruturas']): er.append('perfil: pelo menos 2 estruturas, cada uma com id e 3 passos')
    if p.get('pesos') and sum(p['pesos'].values()) != 100: er.append(f'perfil: pesos somam {sum(p["pesos"].values())}, deveriam somar 100')
    for nome, s in (p.get('series') or {}).items():
        if s.get('ativa') and not (s.get('aprovacao_humana') or {}).get('prova'): er.append(f'perfil: a série "{nome}" está ativa sem voto do dono registrado')
    if raiz:   # o acervo promete só o que o código tem
        for nome, a in p['acervo'].items():
            arq = os.path.join(raiz, a['onde'])
            if not os.path.exists(arq): er.append(f'acervo "{nome}": {a["onde"]} não existe'); continue
            with open(arq, encoding='utf-8') as f:
                if a.get('simbolo') and a['simbolo'] not in f.read(): er.append(f'acervo "{nome}": "{a["simbolo"]}" não está em {a["onde"]}')
    return er


def duracao(palavras, ritmo, pausas=0.0):
    """(mínimo, máximo) em segundos. É um intervalo de propósito: a duração exata só existe depois da narração."""
    return round(palavras / ritmo['rapido'] + pausas, 0), round(palavras / ritmo['lento'] + pausas, 0)
