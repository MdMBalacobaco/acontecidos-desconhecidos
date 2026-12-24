"""Banco de ideias da fábrica (ideias/banco.json): uma ficha por ideia, com nota, risco, estado e quem decidiu.

É o único lugar onde ideia nasce e muda de estado. Vídeo produzido continua vivendo onde sempre viveu (biblia.fontes_historico); o banco só aponta para ele.
`auto_check_passed` quer dizer "passou nas conferências". `approved` só existe com voto do dono registrado. Um nunca vira o outro.
"""
import datetime, json, os
from . import conceito as K, memoria as M

ESTADOS = {   # estado: para onde pode ir
 'seed': {'candidate', 'rejected', 'archived'},
 'candidate': {'research_pending', 'verified', 'rejected', 'archived', 'blocked'},
 'research_pending': {'verified', 'blocked', 'rejected', 'archived'},
 'verified': {'brief_ready', 'rejected', 'archived', 'research_pending'},
 'brief_ready': {'drafted', 'rejected', 'archived'},
 'drafted': {'needs_revision', 'blocked', 'review_ready', 'rejected', 'archived'},
 'needs_revision': {'drafted', 'blocked', 'rejected', 'archived'},
 'blocked': {'research_pending', 'needs_revision', 'rejected', 'archived'},
 'review_ready': {'approved', 'needs_revision', 'rejected', 'archived'},
 'approved': {'production_ready', 'needs_revision', 'archived'},
 'production_ready': {'published', 'needs_revision', 'archived'},
 'published': {'archived'}, 'rejected': {'archived', 'candidate'}, 'archived': {'candidate'}}
NOTAS = dict(curiosidade='premissa específica que dá vontade de saber', abertura='força do primeiro quadro', narrativa='causa, avanço e recompensa', originalidade='diferente do que o canal já fez',
             identidade='só poderia ser deste canal', viabilidade='dá para animar com o que existe', valor='o que a pessoa leva: riso, ciência, história ou decisão')
PESOS = dict(curiosidade=15, abertura=15, narrativa=20, originalidade=15, identidade=15, viabilidade=10, valor=10)
PESQUISA = {'nao_se_aplica', 'pendente', 'verificada', 'parcial', 'inviavel'}
TIPOS = {'factual_documentary', 'folklore_or_urban_legend', 'original_horror_fiction'}
FILAS = {'familiar', 'experimental', 'serie'}
TEXTO = dict(premissa=40, promessa=20, primeiro_quadro=30, lacuna=15, payoff_texto=20, situacao_publico=20, motivo_compartilhar=20, angulo=15)
VAGAS = ('voce sabia', 'curiosidade sobre', 'tudo sobre', 'fatos sobre', 'coisas que voce', 'voce nao vai acreditar')


def caminho(raiz): return os.path.join(raiz, 'ideias', 'banco.json')


def ler(raiz):
    p = caminho(raiz)
    if not os.path.exists(p): return dict(versao=1, ideias=[])
    with open(p, encoding='utf-8') as f: return json.load(f)


def gravar(raiz, b):
    p = caminho(raiz); os.makedirs(os.path.dirname(p), exist_ok=True); tmp = p + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f: json.dump(b, f, ensure_ascii=False, indent=1); f.write('\n')
    os.replace(tmp, p)


def achar(b, i):
    x = next((x for x in b['ideias'] if x['id'] == i), None)
    if not x: raise KeyError(f'ideia "{i}" não está no banco')
    return x


def nota(ideia, pesos=None):
    """0 a 100, inteira: serve para ordenar dentro do canal, não mede chance de sucesso. None se faltar critério."""
    p = pesos or PESOS; n = ideia.get('notas') or {}
    if any(not isinstance(n.get(k), int) for k in p): return None
    return round(sum(n[k] * v for k, v in p.items()) * 100 / (5 * sum(p.values())))


def conferir(ideia, cfg, pesos=None, tipos=False):
    """[(severidade, código, mensagem)] de uma ficha. Fato e segurança são portão: não descontam ponto, param."""
    o = []; n = ideia.get('notas') or {}; add = lambda s, c, m: o.append((s, c, m)); from . import texto as T
    if ideia.get('estado') not in ESTADOS: add('blocker', 'estado', f'estado "{ideia.get("estado")}" não existe')
    for k, m in TEXTO.items():
        if len((ideia.get(k) or '').strip()) < m: add('blocker' if k in ('premissa', 'primeiro_quadro', 'payoff_texto') else 'warning', k, f'"{k}" vazio ou curto demais (mínimo {m} letras)')
    p = T.norm(ideia.get('premissa', ''))
    if any(v in p for v in VAGAS): add('blocker', 'premissa', 'isto é um assunto com promessa genérica, não uma premissa: diga o que acontece e com quem')
    if ideia.get('assunto') and T.norm(ideia['assunto']) == p: add('blocker', 'premissa', 'a premissa repete o assunto')
    for k in K.CAMPOS:
        if not (ideia.get('conceito') or {}).get(k): add('blocker', 'conceito', f'etiqueta "{k}" vazia: sem ela a memória não enxerga repetição')
    if ideia.get('formato') not in cfg['formatos'] or ideia.get('formato') in cfg.get('formatos_proibidos', {}): add('blocker', 'formato', f'formato "{ideia.get("formato")}" não vale neste canal')
    if ideia.get('fila') not in FILAS: add('warning', 'fila', f'fila deve ser uma de {sorted(FILAS)}')
    if ideia.get('fila') == 'experimental' and len(ideia.get('hipotese') or '') < 25: add('warning', 'hipotese', 'ideia experimental precisa dizer o que quer descobrir')
    j = ideia.get('justificativa') or {}; pq = ideia.get('por_que') or {}
    for k in (pesos or PESOS):
        x = n.get(k)
        if not isinstance(x, int) or not 0 <= x <= 5: add('blocker', 'nota', f'{k}: nota inteira de 0 a 5')
        elif (x == 5 or x <= 2) and len(pq.get(k) or '') < 25: add('warning', 'nota', f'{k} = {x}: nota extrema pede motivo concreto em "por_que"')
    for k in ('forte', 'fraco', 'incerteza'):
        if len(j.get(k) or '') < 15: add('warning', 'justificativa', f'"justificativa.{k}" vazia')
    if n and all(n.get(k, 0) >= 4 for k in (pesos or PESOS)): add('warning', 'nota', 'nenhuma nota abaixo de 4: releia procurando o ponto fraco')
    q = ideia.get('pesquisa') or {}
    if q.get('situacao') not in PESQUISA: add('blocker', 'pesquisa', f'pesquisa.situacao deve ser uma de {sorted(PESQUISA)}')
    if q.get('situacao') == 'pendente' and ideia.get('estado') not in ('seed', 'candidate', 'research_pending', 'blocked', 'rejected', 'archived'): add('blocker', 'pesquisa', 'pesquisa pendente não passa deste ponto')
    if q.get('situacao') == 'inviavel' and ideia.get('estado') not in ('blocked', 'rejected', 'archived'): add('blocker', 'pesquisa', 'sem base para afirmar: bloqueie ou troque de tema')
    if any(r.get('tipo') == 'seguranca' and not r.get('tratamento') for r in ideia.get('riscos', [])): add('blocker', 'seguranca', 'risco de segurança sem tratamento escrito')
    if tipos and ideia.get('content_type') not in TIPOS: add('blocker', 'content_type', f'diga se é {" | ".join(sorted(TIPOS))}')
    if ideia.get('estado') in ('approved', 'production_ready', 'published') and not (ideia.get('aprovacao_humana') or {}).get('por') == 'dono': add('blocker', 'aprovacao', 'estado de aprovado sem voto do dono registrado')
    return o


def mover(ideia, novo, por, motivo, prova=None, em=None):
    """Muda o estado e deixa rastro. Levanta ValueError quando a passagem não é permitida."""
    de = ideia['estado']; em = em or datetime.date.today().isoformat()
    if novo not in ESTADOS: raise ValueError(f'estado "{novo}" não existe')
    if novo not in ESTADOS[de]: raise ValueError(f'{ideia["id"]}: de "{de}" só vai para {sorted(ESTADOS[de])}')
    if len(motivo or '') < 8: raise ValueError('diga o motivo')
    if novo == 'verified' and (ideia.get('pesquisa') or {}).get('situacao') not in ('verificada', 'nao_se_aplica'): raise ValueError(f'{ideia["id"]}: "verified" pede pesquisa.situacao = verificada ou nao_se_aplica')
    if novo == 'review_ready' and not ideia.get('auto_check_passed'): raise ValueError(f'{ideia["id"]}: rode "validar" antes; review_ready pede conferência sem bloqueio')
    if novo == 'approved':
        if por != 'dono' or not prova: raise ValueError('"approved" é voto do dono: por="dono" e a prova do voto (mensagem, formulário). Conferência automática não aprova')
        ideia['aprovacao_humana'] = dict(por='dono', em=em, prova=prova)
    if novo == 'production_ready' and not ideia.get('aprovacao_humana'): raise ValueError('falta a aprovação do dono')
    if novo == 'published' and not prova: raise ValueError('"published" pede o endereço ou o registro da publicação')
    ideia['estado'] = novo; ideia['atualizado_em'] = em; ideia.setdefault('decisoes', []).append(dict(em=em, de=de, para=novo, por=por, motivo=motivo, **({'prova': prova} if prova else {})))
    return ideia


def como_video(i):
    """Ideia no formato que a memória compara."""
    return dict(id=i['id'], texto=' '.join(filter(None, (i.get('premissa'), i.get('payoff_texto')))), conceito=i.get('conceito'), serie_de=i.get('serie_de'), evolucao=i.get('evolucao'))


def portfolio(seq):
    """Sequência planejada (fichas na ordem): o que ficou repetido, desequilibrado ou previsível. Só sinaliza."""
    av = []; n = len(seq) or 1
    for r in M.recorrencia(seq): av.append(f'{r["campo"]} "{r["valor"]}" em {len(r["ids"])} de 5 seguidos: {", ".join(r["ids"])}')
    for k, nome, lim in (('familia', 'família', 3), ('gancho_tipo', 'tipo de gancho', 3), ('afeto', 'afeto', 4), ('complexidade', 'complexidade "alta"', 2)):
        ini = 0
        for i in range(1, len(seq) + 1):
            if i == len(seq) or seq[i].get(k) != seq[ini].get(k):
                if i - ini >= lim and seq[ini].get(k) and (k != 'complexidade' or seq[ini][k] == 'alta'): av.append(f'{i - ini} seguidos com {nome} "{seq[ini][k]}" a partir do dia {ini + 1}')
                ini = i
    ex = sum(1 for i in seq if i.get('fila') == 'experimental') / n
    if n >= 8 and not .10 <= ex <= .40: av.append(f'{ex:.0%} de ideias experimentais; o ponto de partida é 20% a 30%')
    pend = [i['id'] for i in seq if (i.get('pesquisa') or {}).get('situacao') in ('pendente', 'parcial')]
    if pend: av.append(f'pesquisa a fazer antes de escrever: {", ".join(pend)}')
    return av
