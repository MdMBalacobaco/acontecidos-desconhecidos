#!/usr/bin/env python3
"""Confere se uma avaliação de ideias ou de roteiro está completa (não dá nota: quem avalia é a pessoa/Claude).

  python3 nucleo/tools/avaliacao.py ideia   <arquivo.json>     # 2+ ideias comparadas, 12 critérios + transmissão social
  python3 nucleo/tools/avaliacao.py roteiro <arquivo.json>     # checklist de 13 pontos; "falha" grave bloqueia
  python3 nucleo/tools/avaliacao.py modelo  ideia|roteiro      # imprime um modelo para preencher

As notas servem para comparar ideias e achar pontos fracos. Não são previsão de views e nunca aprovam sozinhas:
o diagnóstico qualitativo é obrigatório (ver nucleo/AVALIACAO_IDEIA.md e nucleo/AVALIACAO_ROTEIRO.md).
Saída 1 = avaliação incompleta ou com falha grave; avisos não bloqueiam.
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import canal as C  # noqa: E402


def _ler_json(p):
    with open(p, encoding='utf-8') as f: return json.load(f)

MIN_JUST = 25  # caracteres mínimos de uma justificativa
ROTEIRO = ['ideia_interessante', 'gancho_imediato', 'compreensivel', 'pergunta_mantem', 'narrativa_evolui',
           'recompensas', 'momento_memoravel', 'humor_ou_informacao', 'final_entrega', 'compartilhamento',
           'discussao', 'identidade', 'motivo_para_seguir']
ESTADOS = ('ok', 'fraco', 'falha')


def _criterios(cfg):
    return C.CRITERIOS_BASE + [C.CRITERIO_ESPECIAL] + [c['id'] for c in cfg.get('criterios_extras', [])]


def checar_ideia(av, cfg):
    erros, avisos = [], []
    ideias = av.get('ideias', [])
    if len(ideias) < 2 and not av.get('unica_justificada'):
        erros.append('compare ao menos 2 ideias (ou explique em "unica_justificada" por que só há uma)')
    ids = [i.get('id') for i in ideias]
    if len(set(ids)) != len(ids) or None in ids: erros.append('cada ideia precisa de um "id" único')
    crit = _criterios(cfg); totais = {}
    for i in ideias:
        n = i.get('id', '?')
        ok, motivo = C.formato_valido(cfg, i.get('formato', ''))
        if not ok: erros.append(f'{n}: {motivo}')
        notas = i.get('notas', {}); soma, todas = 0, []
        for c in crit:
            x = notas.get(c)
            if not isinstance(x, dict): erros.append(f'{n}: falta o critério {c}'); continue
            v = x.get('nota')
            if not isinstance(v, int) or not 0 <= v <= 10: erros.append(f'{n}/{c}: nota inteira de 0 a 10')
            else: soma += v; todas.append(v)
            if len((x.get('justificativa') or '').strip()) < MIN_JUST: erros.append(f'{n}/{c}: justificativa curta ou vazia')
        js = [(notas.get(c) or {}).get('justificativa', '').strip().lower() for c in crit]
        if len(js) - len(set(js)) >= 3: avisos.append(f'{n}: justificativas repetidas; avalie cada critério separadamente')
        if todas and min(todas) >= 8: avisos.append(f'{n}: todas as notas >= 8; nota inflada? aponte ao menos um ponto fraco')
        if len((i.get('diagnostico') or '').strip()) < 60: erros.append(f'{n}: falta o diagnóstico qualitativo (>= 60 caracteres)')
        if not (i.get('riscos') or '').strip(): erros.append(f'{n}: liste os riscos ou pontos fracos')
        for c in cfg.get('criterios_extras', []):
            lim = c.get('alerta_abaixo_de'); v = (notas.get(c['id']) or {}).get('nota')
            if isinstance(lim, int) and isinstance(v, int) and v < lim: avisos.append(f'{n}: {c["id"]} = {v} (< {lim}): {c.get("alerta", "reformular")}')
        totais[n] = soma
    esc = av.get('escolhida')
    if esc not in ids: erros.append('"escolhida" deve ser o id de uma das ideias')
    if len((av.get('motivo') or '').strip()) < 40: erros.append('explique em "motivo" por que a escolhida venceu (não só pela soma)')
    if not av.get('aprendizados_consultados'):
        avisos.append('não citou APRENDIZADOS.md/metricas/RELATORIO.md em "aprendizados_consultados"')
    return erros, avisos, totais


def checar_roteiro(av, cfg):
    erros, avisos = [], []
    itens = av.get('checklist', {})
    for k in ROTEIRO:
        x = itens.get(k)
        if not isinstance(x, dict) or x.get('estado') not in ESTADOS: erros.append(f'{k}: estado deve ser ok, fraco ou falha'); continue
        if x['estado'] != 'ok' and len((x.get('comentario') or '').strip()) < MIN_JUST:
            erros.append(f'{k}: explique o que está {x["estado"]} e como corrigir')
        if x['estado'] == 'falha': erros.append(f'{k}: FALHA GRAVE; corrigir o roteiro antes da voz/render')
        if x['estado'] == 'fraco': avisos.append(f'{k}: fraco ({x.get("comentario", "")[:80]})')
    ok, motivo = C.formato_valido(cfg, av.get('formato', ''))
    if not ok: erros.append(f'formato: {motivo}')
    if len((av.get('diagnostico') or '').strip()) < 80: erros.append('falta o diagnóstico qualitativo do roteiro (>= 80 caracteres)')
    if not av.get('lint'): avisos.append('cole o resultado do lint em "lint" (python3 tools/lint_roteiro.py ...)')
    return erros, avisos


def modelo(tipo, cfg):
    if tipo == 'ideia':
        n = {c: {'nota': 0, 'justificativa': ''} for c in _criterios(cfg)}
        return {'canal': cfg['canal'], 'data': '', 'aprendizados_consultados': ['APRENDIZADOS.md', 'metricas/RELATORIO.md'],
                'ideias': [{'id': 'a', 'titulo': '', 'formato': '', 'notas': n, 'riscos': '', 'diagnostico': ''},
                           {'id': 'b', 'titulo': '', 'formato': '', 'notas': n, 'riscos': '', 'diagnostico': ''}],
                'escolhida': '', 'motivo': ''}
    return {'canal': cfg['canal'], 'video': '', 'formato': '', 'lint': '',
            'checklist': {k: {'estado': 'ok', 'comentario': ''} for k in ROTEIRO}, 'diagnostico': ''}


def main(argv):
    if len(argv) < 2 or argv[0] not in ('ideia', 'roteiro', 'modelo'):
        print(__doc__); return 2
    raiz = C.raiz_repo(os.getcwd()); cfg = C.carregar(os.path.join(raiz, 'canal.json'))
    if argv[0] == 'modelo':
        print(json.dumps(modelo(argv[1], cfg), ensure_ascii=False, indent=1)); return 0
    av = _ler_json(argv[1])
    if argv[0] == 'ideia':
        erros, avisos, totais = checar_ideia(av, cfg)
        for n, s in sorted(totais.items(), key=lambda x: -x[1]):
            print(f'[INFO] {n}: soma {s} (comparação entre ideias; não é previsão)')
    else:
        erros, avisos = checar_roteiro(av, cfg)
    for x in avisos: print(f'[WARN] {x}')
    for x in erros: print(f'[FAIL] {x}')
    if not erros: print(f'[PASS] avaliação de {argv[0]} completa')
    return 1 if erros else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
