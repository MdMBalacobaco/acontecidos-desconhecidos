#!/usr/bin/env python3
"""Relatório de desempenho do canal: formatos, experimentos, comentários e distância do YPP (só YouTube).

  python3 nucleo/tools/relatorio.py [--maturidade 3]     # grava metricas/RELATORIO.md e metricas/relatorio.json

Regras de leitura (nucleo/DADOS_E_CONFIANCA.md):
  - cada canal é comparado só com o próprio histórico; nada de Instagram nos números do YouTube;
  - vídeos com menos de --maturidade dias ficam fora (ainda estão ganhando views);
  - todo grupo traz n e nível de confiança; n < 5 nunca vira conclusão;
  - "sinal" compara a mediana do grupo com a faixa interquartil do canal: dentro da faixa = ruído.
"""
import argparse, datetime as dt, json, os, statistics as S, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import canal as C  # noqa: E402
import registro as R  # noqa: E402


def _ler_json(p):
    with open(p, encoding='utf-8') as f: return json.load(f)

NIVEIS = [(20, 'razoavel'), (10, 'moderada'), (5, 'baixa'), (3, 'muito_baixa'), (0, 'anedotica')]
ROTULO = {'razoavel': 'razoável (ainda não é prova)', 'moderada': 'moderada', 'baixa': 'baixa (leitura inicial)',
          'muito_baixa': 'muito baixa', 'anedotica': 'anedótica (não concluir)'}
SHORT_MAX_S = 180


def confianca(n):
    return next(nome for lim, nome in NIVEIS if n >= lim)


def _le(p):
    return _ler_json(p) if os.path.exists(p) else {}


def _mediana(xs):
    xs = [x for x in xs if x is not None]
    return S.median(xs) if xs else None


def _quartis(xs):
    xs = sorted(x for x in xs if x is not None)
    if len(xs) < 4: return None
    q = S.quantiles(xs, n=4); return q[0], q[2]


def _por_mil(v, campo):
    x = v.get(campo) if campo in v else (v.get('analytics') or {}).get(campo)
    return None if x is None or not v.get('views') else 1000 * x / v['views']


def grupo(vs, base_q):
    views = [v['views'] for v in vs]; med = _mediana(views); n = len(vs)
    sinal = 'sem base'
    if base_q and med is not None:
        sinal = 'acima da faixa do canal' if med > base_q[1] else 'abaixo da faixa do canal' if med < base_q[0] else 'dentro do ruído'
    return {'n': n, 'confianca': confianca(n), 'mediana_views': med,
            'curtidas_por_mil': _mediana([_por_mil(v, 'curtidas') for v in vs]),
            'comentarios_por_mil': _mediana([_por_mil(v, 'comentarios') for v in vs]),
            'inscritos_por_mil': _mediana([_por_mil(v, 'subscribersGained') for v in vs]),
            'pct_assistida': _mediana([(v.get('analytics') or {}).get('averageViewPercentage') for v in vs]),
            'sinal': sinal}


def ypp(canal_y, vids, regras, hoje):
    can = canal_y.get('canal', {}); an = can.get('analytics', {}) or {}
    ini90 = (hoje - dt.timedelta(days=90)).isoformat()
    recentes = [v for v in vids.values() if (v.get('publicado_em') or '')[:10] >= ini90]
    if an.get('shorts_views_90d') is not None:
        sv, fonte_sv = an['shorts_views_90d'], 'YouTube Analytics (views de Shorts nos últimos 90 dias)'
    else:
        sv = sum(v['views'] for v in recentes if (v.get('duracao_s') or 0) <= SHORT_MAX_S)
        fonte_sv = 'APROXIMAÇÃO: views totais dos Shorts publicados nos últimos 90 dias (o YPP conta views ocorridas no período)'
    horas = an.get('horas_longos_12m')
    # sem Analytics o número é aproximação feita só com views públicas: nome próprio, para nunca ser confundido com o dado do Analytics
    chave_sv = 'shorts_views_90d' if an.get('shorts_views_90d') is not None else 'shorts_views_90d_aprox'
    dados = {'inscritos': can.get('inscritos'), chave_sv: sv, 'fonte_shorts_views': fonte_sv,
             'horas_longos_12m': horas, 'uploads_publicos_90d': len(recentes)}
    niveis = {}
    for nome, lim in regras.get('niveis', {}).items():
        ins = dados['inscritos']; alt = lim['alternativas']
        rota = {'shorts_views_90d': sv / alt['shorts_views_90d'] if alt.get('shorts_views_90d') else None,
                'horas_longos_12m': (horas / alt['horas_longos_12m']) if horas is not None and alt.get('horas_longos_12m') else None}
        niveis[nome] = {'inscritos_pct': None if ins is None else min(1, ins / lim['inscritos']),
                        'rota_shorts_pct': rota['shorts_views_90d'], 'rota_longos_pct': rota['horas_longos_12m'],
                        'uploads_ok': ('uploads_publicos_90d' not in lim) or dados['uploads_publicos_90d'] >= lim['uploads_publicos_90d']}
    return {'dados': dados, 'niveis': niveis, 'conferido_em': regras.get('conferido_em')}


def completude(raiz, cfg, st):
    """Diz se o relatório pode ser lido como resultado: completo, parcial ou sem dados; e se a coleta já foi conferida no Studio."""
    faltando = []
    if not st or not st.get('leitura'):
        faltando.append('leitura do YouTube (escopo youtube.readonly): nenhum número coletado')
        estado = 'sem_dados'
    else:
        if st.get('analytics_omitido_publico'):
            faltando.append('YouTube Analytics (retenção, inscritos por vídeo, views de Shorts em 90 dias): não coletado em repositório público')
        elif not st.get('analytics'):
            faltando.append('YouTube Analytics (escopo yt-analytics.readonly): retenção, inscritos por vídeo e views de Shorts em 90 dias')
        if st.get('sem_par'):
            faltando.append(f'{len(st["sem_par"])} vídeo(s) publicado(s) sem par no YouTube ({", ".join(st["sem_par"][:6])}): preencher metricas/youtube_ids.json')
        estado = 'parcial' if faltando else 'completo'
    val = _le(os.path.join(raiz, 'metricas', 'validacao_coleta.json'))
    return {'estado': estado, 'faltando': faltando, 'conferido_com_studio': val.get('conferido_em')}


def montar(raiz, cfg, maturidade=3, hoje=None):
    hoje = hoje or dt.date.today()
    m = os.path.join(raiz, 'metricas'); y = os.path.join(m, 'youtube')
    canal_y = _le(os.path.join(y, 'canal.json')); vids = _le(os.path.join(y, 'videos.json')).get('videos', {})
    reg = R.ler(raiz); com = _le(os.path.join(y, 'comentarios_resumo.json'))
    regras = _le(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'ypp.json'))
    limite = (hoje - dt.timedelta(days=maturidade)).isoformat()
    maduros, novos = {}, []
    for yid, v in vids.items():
        if (v.get('publicado_em') or '9')[:10] > limite: novos.append(yid); continue
        r = reg['videos'].get(v.get('video') or '', {})
        maduros[yid] = dict(v, formato=r.get('formato', 'nao_registrado'), variante=r.get('variante'), experimento=r.get('experimento'))
    base_q = _quartis([v['views'] for v in maduros.values()])
    canal_g = grupo(list(maduros.values()), None)
    formatos = {}
    for nome in list(cfg['formatos']) + ['nao_registrado']:
        g = [v for v in maduros.values() if v['formato'] == nome]
        if g or nome in cfg['formatos']: formatos[nome] = dict(grupo(g, base_q), papel=cfg['formatos'].get(nome, {}).get('papel', '-'))
    exps = {}
    for eid, ex in reg['experimentos'].items():
        exps[eid] = dict(ex, grupos={var: grupo([v for v in maduros.values() if v['experimento'] == eid and v['variante'] == var], base_q)
                                     for var in ex['variantes']})
        exps[eid]['pronto'] = all(g['n'] >= ex.get('min_por_variante', 5) for g in exps[eid]['grupos'].values())
    comp = completude(raiz, cfg, canal_y.get('status', {}))
    candidatos = [] if comp['estado'] != 'completo' or not comp['conferido_com_studio'] else [f'formato {k}: {g["sinal"]} (n={g["n"]}, confiança {ROTULO[g["confianca"]]})'
                  for k, g in formatos.items() if k not in ('legado', 'nao_registrado') and g['n'] >= 5 and g['sinal'] in ('acima da faixa do canal', 'abaixo da faixa do canal')]
    return {'gerado_em': hoje.isoformat(), 'canal': cfg['nome'], 'status_coleta': canal_y.get('status', {}), 'completude': comp,
            'canal_geral': canal_g, 'faixa_views_canal': base_q, 'formatos': formatos, 'experimentos': exps,
            'videos_em_maturacao': len(novos), 'ypp': ypp(canal_y, vids, regras, hoje) if canal_y.get('canal') else None,
            'comentarios': com, 'candidatos_a_aprendizado': candidatos}


def _f(x, casas=1, pct=False):
    if x is None: return '—'
    return f'{x:.0%}' if pct else (f'{x:,.0f}'.replace(',', '.') if casas == 0 else f'{x:.{casas}f}'.replace('.', ','))


def markdown(r):
    L = [f'# Relatório de desempenho: {r["canal"]}', '', f'Gerado em {r["gerado_em"]}. Só dados do YouTube. '
         'Leia junto com `nucleo/DADOS_E_CONFIANCA.md`: n pequeno não é conclusão.', '']
    c = r.get('completude') or {}
    if c.get('estado') == 'sem_dados':
        L += ['> ⚠️ **SEM DADOS: este relatório não é resultado.** ' + '; '.join(c['faltando']) + '.', '']
    elif c.get('estado') == 'parcial':
        L += ['> ⚠️ **RELATÓRIO PARCIAL: não use para decidir formato nem estratégia.** Falta: ' + '; '.join(c['faltando']) + '.', '']
    if c.get('estado') != 'sem_dados' and not c.get('conferido_com_studio'):
        L += ['> ⚠️ **Coleta ainda não conferida com o YouTube Studio** (`nucleo/VALIDAR_COLETA.md`): todos os números são provisórios '
              'e nenhum candidato a aprendizado é listado até a conferência.', '']
    st = r['status_coleta']
    if not st: L += ['**Ainda não há coleta.** Rode o workflow "Métricas" (ou `nucleo/tools/coletar_youtube.py`).', '']
    else:
        L += [f'Coleta: {st.get("coletado_em", "?")} · leitura: {"sim" if st.get("leitura") else "NÃO"} · '
              f'analytics: {"sim" if st.get("analytics") else "NÃO"}'] + [f'- ⚠️ {a}' for a in st.get('avisos', [])] + ['']
    y = r['ypp']
    if y:
        d = y['dados']
        L += ['## Distância do YPP (só YouTube)', '', f'Limiares conferidos em {y["conferido_em"]}; confirme no Studio.', '',
              f'- Inscritos: **{_f(d["inscritos"], 0)}**', f'- Views de Shorts em 90 dias: **{_f(d.get("shorts_views_90d", d.get("shorts_views_90d_aprox")), 0)}** ({d["fonte_shorts_views"]})',
              f'- Horas de vídeos longos em 12 meses: **{_f(d["horas_longos_12m"])}**', f'- Uploads públicos em 90 dias: {d["uploads_publicos_90d"]}', '',
              '| Nível | Inscritos | Rota Shorts | Rota longos | Uploads |', '|---|---|---|---|---|']
        for n, v in y['niveis'].items():
            L.append(f'| {n} | {_f(v["inscritos_pct"], pct=True)} | {_f(v["rota_shorts_pct"], pct=True)} | {_f(v["rota_longos_pct"], pct=True)} | {"ok" if v["uploads_ok"] else "falta"} |')
        L.append('')
    g = r['canal_geral']; q = r['faixa_views_canal']
    L += ['## Canal (vídeos maduros)', '', f'n={g["n"]} · mediana de views {_f(g["mediana_views"], 0)} · faixa típica (Q1–Q3) '
          f'{_f(q[0], 0) if q else "—"} a {_f(q[1], 0) if q else "—"} · {r["videos_em_maturacao"]} vídeo(s) ainda amadurecendo', '',
          '## Formatos', '', '| Formato | Papel | n | Confiança | Mediana views | Curtidas/mil | Coment./mil | Inscritos/mil | % assistida | Sinal |',
          '|---|---|---|---|---|---|---|---|---|---|']
    for k, v in r['formatos'].items():
        L.append(f'| {k} | {v["papel"]} | {v["n"]} | {ROTULO[v["confianca"]]} | {_f(v["mediana_views"], 0)} | {_f(v["curtidas_por_mil"])} | '
                 f'{_f(v["comentarios_por_mil"])} | {_f(v["inscritos_por_mil"])} | {_f(v["pct_assistida"])} | {v["sinal"]} |')
    L += ['', '"legado" = vídeos anteriores ao núcleo (linha de base, fora da comparação). "nao_registrado" = sem formato no registro.', '']
    if r['experimentos']:
        L += ['## Experimentos', '']
        for eid, ex in r['experimentos'].items():
            L += [f'### {eid} [{ex["status"]}]{" · pronto para leitura inicial" if ex["pronto"] else ""}',
                  f'Hipótese: {ex["hipotese"]} · variável: {ex["variavel"]} · métrica: {ex["metrica"]}', '']
            for var, gg in ex['grupos'].items():
                L.append(f'- {var}: n={gg["n"]}, mediana {_f(gg["mediana_views"], 0)}, {ROTULO[gg["confianca"]]}, {gg["sinal"]}')
            L.append('')
    c = r['comentarios']; ind = (r.get('status_coleta') or {}).get('comentarios_indisponiveis')
    if ind:
        L += ['## Comentários', '', f'> ⚠️ **INDISPONÍVEIS em {ind["videos"]} vídeo(s)** ({ind["motivo"]}). Isto é uma falha de permissão da coleta, '
              '**não** ausência de comentários: nada abaixo sobre comentários vale como resultado.', '']
    if c:
        if not ind: L += ['## Comentários', '']
        L += ['Por categoria: ' + (', '.join(f'{k} {v}' for k, v in c.get('total_por_categoria', {}).items()) or ('nenhum coletado' if ind else 'nenhum')),
              f'Comentaristas recorrentes (2+ vídeos): {c.get("comentaristas_recorrentes", 0)} de {c.get("comentaristas_unicos", 0)}', '']
        if c.get('sugestoes'):
            L += ['Sugestões de pauta (mais curtidas primeiro):', ''] + [f'- "{s["texto"]}" ({s["curtidas"]} curtidas)' for s in c['sugestoes'][:10]] + ['']
    L += ['## Candidatos a aprendizado', '']
    L += [f'- {x}' for x in r['candidatos_a_aprendizado']] or ['- Nenhum ainda (é preciso n >= 5 por formato e sinal fora do ruído).']
    L += ['', 'Só entra em `APRENDIZADOS.md` o que for revisado por alguém, com o nível de confiança anotado.', '']
    return '\n'.join(L)


def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--maturidade', type=int, default=3)
    a = ap.parse_args(argv)
    raiz = C.raiz_repo(os.getcwd()); cfg = C.carregar(os.path.join(raiz, 'canal.json'))
    r = montar(raiz, cfg, a.maturidade)
    os.makedirs(os.path.join(raiz, 'metricas'), exist_ok=True)
    with open(os.path.join(raiz, 'metricas', 'relatorio.json'), 'w', encoding='utf-8') as f: json.dump(r, f, ensure_ascii=False, indent=1); f.write('\n')
    with open(os.path.join(raiz, 'metricas', 'RELATORIO.md'), 'w', encoding='utf-8') as f: f.write(markdown(r))
    print(f'relatório: {r["canal_geral"]["n"]} vídeos maduros, {len(r["experimentos"])} experimento(s) → metricas/RELATORIO.md')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
