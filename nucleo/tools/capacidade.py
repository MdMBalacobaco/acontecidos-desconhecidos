#!/usr/bin/env python3
"""Quanto cabe na semana. Faz conta com o que foi medido; o que ninguém mediu aparece como "não medido" e nunca vira promessa.

  python3 nucleo/tools/capacidade.py medido                              o que esta fábrica já registrou: segundos por etapa da esteira e tempo de gente
  python3 nucleo/tools/capacidade.py episodio <direcao.json|segundos> --s-por-quadro 0.8 [--trabalhadores 3]    esforço de um episódio
  python3 nucleo/tools/capacidade.py semana <semana.json> [--json]       projeção, faixa, gargalo, fila, estoque e folga

A semana.json diz: horas de máquina por dia, pedidos de voz por dia, disco livre e, por canal, a medida do desenho (menor, mediana, maior), o que já está aprovado
e o estoque. Modelo comentado: sfx-central/privado/rotina/semana.json. Guia: nucleo/ESTEIRA.md, parte "Rotina e capacidade"."""
import glob, json, os, statistics as S, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import tempo as T  # noqa: E402
CENARIOS = ('conservador', 'tipico', 'otimista'); FPS = 30
ALVO = dict(roteiros=[3, 5], masters=[1, 2])


def medido(raiz):
    """Segundos por etapa, do cache da esteira (só o que foi feito aqui; importado não conta), e tempo de gente do cronômetro."""
    e = {}
    for p in glob.glob(os.path.join(raiz, '.esteira', 'cache', '*', '*', 'manifesto.json')):
        d = json.load(open(p, encoding='utf-8'))
        if d.get('origem') == 'feito aqui' and d.get('segundos') is not None: e.setdefault(d['etapa'].split('.')[0], []).append(d['segundos'])
    return dict(etapas={k: dict(n=len(v), mediana_s=round(S.median(v), 1), maior_s=max(v)) for k, v in sorted(e.items())}, gente=T.resumo(T.ler(T.caminho(raiz))))


def por_cenario(m, c):
    """Medida [menor, mediana, maior] → o número daquele cenário. Uma medida só vale para os três."""
    m = m if isinstance(m, list) else [m] * 3; return m[{'conservador': 2, 'tipico': 1, 'otimista': 0}[c]]


def maquina_s(canal, seg, c, folga=.25):
    """Segundos de máquina de um vídeo. O conservador leva a folga: uma parte refeita, máquina mais lenta."""
    s = seg * FPS * por_cenario(canal['s_por_quadro'], c) + canal.get('resto_s', 60); return s * (1 + folga) if c == 'conservador' else s


def gasto(canal, x, c, cfg):
    seg = x.get('segundos') or canal['segundos']; v = x.get('voz') if x.get('voz') is not None else {'conservador': 2, 'tipico': 1, 'otimista': 1}[c]
    return dict(maquina_h=maquina_s(canal, seg, c, cfg.get('folga', .25)) / 3600, voz=0 if x.get('tem_voz') else v, disco_mb=seg * canal.get('mb_por_s', 4))


def ordem(cfg):
    """Fila: primeiro o que ficou no meio, depois o canal com menos vídeo pronto, um de cada por vez. Só entra o que o dono aprovou, um por um."""
    pronto = {k: c.get('masters', 0) for k, c in cfg['canais'].items()}; L = [dict(x, canal=x['canal']) for x in cfg.get('trabalhos', []) if x.get('aprovado')]; o = []
    while L:
        x = min(L, key=lambda x: (not x.get('no_meio'), pronto[x['canal']], cfg['canais'][x['canal']].get('prioridade', 9), x.get('ordem', 9), x['id'])); L.remove(x); pronto[x['canal']] += 1; o.append(x)
    return o


def encaixar(cfg, fila, c):
    """Vai pondo na semana até acabar máquina, voz ou disco. Devolve o que coube, o que ficou e por quê."""
    m = cfg['maquina']; tem = dict(maquina_h=m['horas_por_dia'] * m.get('dias', 7), voz=cfg['voz']['pedidos_por_dia'] * cfg['voz'].get('dias', 7), disco_mb=max(0, m.get('disco_livre_mb', 1e9) - m.get('disco_reserva_mb', 1500))); usa = dict.fromkeys(tem, 0.); sim, nao = [], []
    for x in fila:
        g = gasto(cfg['canais'][x['canal']], x, c, cfg); falta = [k for k in tem if usa[k] + g[k] > tem[k] + 1e-9]
        if falta: nao.append(dict(id=x['id'], canal=x['canal'], falta=falta)); continue
        for k in tem: usa[k] += g[k]
        sim.append(dict(id=x['id'], canal=x['canal'], **{k: round(v, 2) for k, v in g.items()}))
    return dict(cabe=sim, fica=nao, usa={k: round(v, 2) for k, v in usa.items()}, tem=tem, ocupacao={k: round(usa[k] / tem[k], 3) if tem[k] else None for k in tem})


def teto(cfg, c):
    """Quantos vídeos a máquina e a voz aguentariam se roteiro e cena não faltassem, um de cada canal por rodada. Serve para achar o gargalo, não para prometer."""
    r = encaixar(cfg, [dict(id=f'{k}#{i}', canal=k) for i in range(60) for k in cfg['canais']], c); n = {k: sum(x['canal'] == k for x in r['cabe']) for k in cfg['canais']}; return dict(total=len(r['cabe']), por_canal=n, segura=sorted({f for x in r['fica'] for f in x['falta']}))


def longo(cfg, c, sobra_h):
    """O longo só usa a máquina que sobra dos curtos, capítulo por capítulo."""
    L = cfg.get('longo')
    if not L: return None
    h = maquina_s(L, L['segundos'], c, cfg.get('folga', .25)) / 3600; usa = max(0., min(sobra_h, cfg['maquina']['horas_por_dia'] * cfg['maquina'].get('dias', 7) * L.get('fatia', .5))); return dict(maquina_h=round(h, 1), horas_por_semana=round(usa, 1), semanas=round(h / usa, 1) if usa > 0 else None, pedidos_de_voz=L.get('voz', len(L.get('capitulos', [])) or 6) * (2 if c == 'conservador' else 1))


def semana(cfg):
    e = [f'falta {k}' for k in ('maquina', 'voz', 'canais') if k not in cfg]
    if not e: e = [f'{x["id"]}: canal desconhecido' for x in cfg.get('trabalhos', []) if x['canal'] not in cfg['canais']] + [f'{k}: sem medida do desenho; meça antes de projetar' for k, c in cfg['canais'].items() if not c.get('s_por_quadro')] + ([] if cfg['maquina'].get('horas_por_dia', 0) > 0 else ['horas_por_dia tem de ser maior que zero'])
    if e: raise ValueError('; '.join(e))
    f = ordem(cfg); o = dict(fila=[x['id'] for x in f], sem_aprovacao=[x['id'] for x in cfg.get('trabalhos', []) if not x.get('aprovado')], cenarios={})
    for c in CENARIOS: r = encaixar(cfg, f, c); r['teto'] = teto(cfg, c); r['longo'] = longo(cfg, c, r['tem']['maquina_h'] - r['usa']['maquina_h']); o['cenarios'][c] = r
    n = {k: sum(x['canal'] == k for x in o['cenarios']['conservador']['cabe']) for k in cfg['canais']}; o['estoque'] = {k: dict(masters=c.get('masters', 0) + n[k], roteiros=c.get('roteiros_aprovados', 0) - n[k], falta_roteiro=max(0, ALVO['roteiros'][0] - (c.get('roteiros_aprovados', 0) - n[k])), falta_master=max(0, ALVO['masters'][0] - c.get('masters', 0) - n[k])) for k, c in cfg['canais'].items()}
    g = cfg.get('gente') or {}; o['nao_medido'] = [k for k in T.ETAPAS if g.get(k) is None]; C = o['cenarios']['conservador']
    o['gargalo'] = ', '.join(sorted({f for x in C['fica'] for f in x['falta']})) if C['fica'] else 'aprovado' if len(C['cabe']) < C['teto']['total'] else ', '.join(C['teto']['segura']); return o


NOME = dict(maquina_h='máquina', voz='pedidos de voz', disco_mb='disco', aprovado='roteiro aprovado e cena montada: a máquina aguenta mais do que há para fazer')


def texto(cfg, o):
    C = o['cenarios']; L = ['# Semana', '', f"Máquina: {cfg['maquina']['horas_por_dia']} h por dia, {cfg['maquina'].get('dias', 7)} dias. Voz: {cfg['voz']['pedidos_por_dia']} pedidos por dia, somados os canais.", '', '| | conservador | típico | otimista |', '|---|---|---|---|']
    linha = lambda t, f: L.append(f'| {t} | ' + ' | '.join(str(f(C[c])) for c in CENARIOS) + ' |')
    linha('vídeos com roteiro aprovado que cabem', lambda r: len(r['cabe'])); linha('horas de máquina deles', lambda r: f"{r['usa']['maquina_h']:.1f} de {r['tem']['maquina_h']:g}"); linha('pedidos de voz deles', lambda r: f"{r['usa']['voz']:g} de {r['tem']['voz']:g}"); linha('teto só de máquina e voz (não é promessa)', lambda r: r['teto']['total'])
    if C['tipico']['longo']: linha('longo: horas de máquina', lambda r: r['longo']['maquina_h']); linha('longo: semanas usando a sobra', lambda r: r['longo']['semanas'] or 'não cabe')
    L += ['', 'Gargalo: ' + ', '.join(NOME.get(x, x) for x in o['gargalo'].split(', ')) + '.', '', 'Fila: ' + (', '.join(o['fila']) or 'vazia: nada aprovado para produzir') + '.']
    if o['sem_aprovacao']: L.append('Fora da fila até você aprovar, um por um: ' + ', '.join(o['sem_aprovacao']) + '.')
    L += ['', '| canal | vídeos prontos no fim da semana | roteiros aprovados que sobram | falta para o mínimo |', '|---|---|---|---|'] + [f"| {k} | {e['masters']} | {e['roteiros']} | {e['falta_roteiro']} roteiros, {e['falta_master']} vídeos |" for k, e in o['estoque'].items()]
    if o['nao_medido']: L += ['', f"Não medido: tempo de gente em {', '.join(o['nao_medido'])}. Por isso não há número de vídeos por dia aqui: o que cabe na máquina não diz o que cabe no seu dia."]
    return '\n'.join(L)


def main(a):
    op = lambda n, d=None: a[a.index(n) + 1] if n in a and a.index(n) + 1 < len(a) else d
    if not a or a[0] not in ('medido', 'episodio', 'semana') or (a[0] != 'medido' and len(a) < 2): print(__doc__); return 2
    if a[0] == 'medido': print(json.dumps(medido(os.getcwd()), ensure_ascii=False, indent=1)); return 0
    try:
        if a[0] == 'episodio':
            q = op('--s-por-quadro')
            if not q: print('sem medida do desenho não há estimativa: passe --s-por-quadro com o número medido nesta máquina'); return 1
            if a[1].replace('.', '', 1).isdigit(): seg, info = float(a[1]), ''
            else:
                d = json.load(open(a[1], encoding='utf-8')); seg = (d.get('estimativa') or {}).get('segundos') or sum(len(b['text'].split()) / 2.35 + b.get('tail', .25) for b in d['beats']); p = d.get('provisorios') or []; info = f"; {sum(len(b.get('camera') or []) for b in d['beats'])} planos, {len({b['scene'] for b in d['beats']})} cenários, {len(p)} peças por fazer" + (': ' + ', '.join(x['nome'] for x in p) if p else '')
            c = dict(s_por_quadro=[float(x) for x in q.split(',')] if ',' in q else float(q)); m = [maquina_s(c, seg, k) / 60 for k in ('otimista', 'tipico', 'conservador')]; print(f"{seg:.0f} s de vídeo, {round(seg * FPS)} quadros: {m[0]:.0f} a {m[2]:.0f} min de máquina (típico {m[1]:.0f}){info}. Tempo de gente: veja tempo.py resumo; sem registro, não medido."); return 0
        cfg = json.load(open(a[1], encoding='utf-8')); o = semana(cfg)
    except (ValueError, KeyError) as x: print(f'não dá para projetar: {x}'); return 1
    print(json.dumps(o, ensure_ascii=False, indent=1) if '--json' in a else texto(cfg, o)); return 0


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
