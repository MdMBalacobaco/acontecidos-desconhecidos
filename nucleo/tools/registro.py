#!/usr/bin/env python3
"""Registro de formatos, variantes e experimentos de cada vídeo (metricas/registro.json).

Cada vídeo novo recebe um formato do canal.json antes de ir para a fila. Os vídeos anteriores ao núcleo ficam
como "legado" e entram só na linha de base do canal, nunca na comparação entre formatos.

  python3 nucleo/tools/registro.py formato <video> <formato> [--variante V] [--experimento E] [--obs "..."]
  python3 nucleo/tools/registro.py legado-todos            # marca como legado os vídeos sem registro
  python3 nucleo/tools/registro.py experimento <id> --hipotese "..." --variavel "..." --variantes A,B --metrica "..."
  python3 nucleo/tools/registro.py encerrar <id> --conclusao "..." --confianca baixa
  python3 nucleo/tools/registro.py listar
  python3 nucleo/tools/registro.py verificar               # erros saem com 1; vídeos pendentes sem formato = aviso
"""
import argparse, datetime as dt, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import canal as C  # noqa: E402
import publicacao as P  # noqa: E402


def _ler_json(p):
    with open(p, encoding='utf-8') as f: return json.load(f)

CONFIANCAS = ('anedotica', 'muito_baixa', 'baixa', 'moderada', 'razoavel')


def caminho(raiz):
    return os.path.join(raiz, 'metricas', 'registro.json')


def ler(raiz):
    p = caminho(raiz)
    if not os.path.exists(p): return {'videos': {}, 'experimentos': {}}
    d = _ler_json(p); d.setdefault('videos', {}); d.setdefault('experimentos', {})
    return d


def gravar(raiz, d):
    p = caminho(raiz); os.makedirs(os.path.dirname(p), exist_ok=True)
    d['videos'] = dict(sorted(d['videos'].items()))
    with open(p, 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, indent=1); f.write('\n')


def registrar_formato(raiz, cfg, video, formato, variante=None, experimento=None, obs=None, classificacao='manual'):
    ok, motivo = C.formato_valido(cfg, formato, para_novo_video=(classificacao != 'legado'))
    if not ok: raise ValueError(motivo)
    d = ler(raiz)
    if experimento:
        ex = d['experimentos'].get(experimento)
        if not ex: raise ValueError(f'experimento "{experimento}" não existe (crie com: registro.py experimento ...)')
        if ex.get('status') == 'encerrado': raise ValueError(f'experimento "{experimento}" já foi encerrado')
        if variante not in ex['variantes']: raise ValueError(f'variante "{variante}" não está em {ex["variantes"]}')
    elif variante:
        raise ValueError('variante sem experimento: informe --experimento (uma variante sempre pertence a um teste)')
    d['videos'][video] = {k: v for k, v in dict(formato=formato, variante=variante, experimento=experimento, obs=obs,
                                                classificacao=classificacao, registrado_em=dt.date.today().isoformat()).items() if v}
    gravar(raiz, d)
    return d['videos'][video]


def verificar(raiz, cfg):
    d = ler(raiz); erros, avisos = [], []
    for v, r in d['videos'].items():
        ok, motivo = C.formato_valido(cfg, r.get('formato', ''), para_novo_video=False)
        if not ok: erros.append(f'{v}: {motivo}')
        ex = r.get('experimento')
        if ex and ex not in d['experimentos']: erros.append(f'{v}: experimento {ex} inexistente')
        elif ex and r.get('variante') not in d['experimentos'][ex]['variantes']: erros.append(f'{v}: variante fora do experimento {ex}')
    for eid, ex in d['experimentos'].items():
        if len(ex.get('variantes', [])) < 2: erros.append(f'experimento {eid}: precisa de 2 ou mais variantes')
        if ex.get('status') == 'encerrado' and ex.get('confianca') not in CONFIANCAS:
            erros.append(f'experimento {eid}: encerrado sem nível de confiança válido')
    for v in P.videos(cfg, raiz):
        r = d['videos'].get(v['id'])
        fila = v.get('formato')
        if r is None and not fila and not v['publicado_youtube']:
            avisos.append(f'{v["id"]}: ainda não publicado e sem formato registrado')
        if fila and r and r.get('formato') != fila: erros.append(f'{v["id"]}: formato na fila ({fila}) difere do registro ({r.get("formato")})')
    return erros, avisos


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    f = sub.add_parser('formato'); f.add_argument('video'); f.add_argument('formato')
    f.add_argument('--variante'); f.add_argument('--experimento'); f.add_argument('--obs')
    sub.add_parser('legado-todos'); sub.add_parser('listar'); sub.add_parser('verificar')
    e = sub.add_parser('experimento'); e.add_argument('id')
    for k in ('hipotese', 'variavel', 'variantes', 'metrica'): e.add_argument('--' + k, required=True)
    e.add_argument('--formato', help='restringe o teste a um formato'); e.add_argument('--min-por-variante', type=int, default=5)
    x = sub.add_parser('encerrar'); x.add_argument('id'); x.add_argument('--conclusao', required=True)
    x.add_argument('--confianca', required=True, choices=CONFIANCAS)
    a = ap.parse_args(argv)
    raiz = C.raiz_repo(os.getcwd()); cfg = C.carregar(os.path.join(raiz, 'canal.json'))
    try:
        if a.cmd == 'formato':
            r = registrar_formato(raiz, cfg, a.video, a.formato, a.variante, a.experimento, a.obs)
            print(f'registrado: {a.video} -> {r}')
        elif a.cmd == 'legado-todos':
            d = ler(raiz); n = 0
            for v in P.videos(cfg, raiz):
                if v['id'] not in d['videos'] and not v.get('formato'):
                    d['videos'][v['id']] = {'formato': 'legado', 'classificacao': 'legado', 'registrado_em': dt.date.today().isoformat()}; n += 1
            gravar(raiz, d); print(f'{n} vídeos marcados como legado')
        elif a.cmd == 'experimento':
            d = ler(raiz)
            if a.id in d['experimentos']: raise ValueError(f'experimento {a.id} já existe')
            vs = [v.strip() for v in a.variantes.split(',') if v.strip()]
            if len(vs) < 2: raise ValueError('informe 2 ou mais variantes')
            if a.formato:
                ok, motivo = C.formato_valido(cfg, a.formato)
                if not ok: raise ValueError(motivo)
            d['experimentos'][a.id] = dict(hipotese=a.hipotese, variavel=a.variavel, variantes=vs, metrica=a.metrica,
                                           formato=a.formato, min_por_variante=a.min_por_variante, status='ativo',
                                           inicio=dt.date.today().isoformat())
            gravar(raiz, d); print(f'experimento {a.id} criado: {vs}')
        elif a.cmd == 'encerrar':
            d = ler(raiz); ex = d['experimentos'].get(a.id)
            if not ex: raise ValueError(f'experimento {a.id} não existe')
            ex.update(status='encerrado', conclusao=a.conclusao, confianca=a.confianca, fim=dt.date.today().isoformat())
            gravar(raiz, d); print(f'experimento {a.id} encerrado (confiança: {a.confianca})')
        elif a.cmd == 'listar':
            d = ler(raiz)
            for v, r in d['videos'].items():
                print(f'{v:40} {r["formato"]:28} {r.get("variante") or "":10} {r.get("experimento") or ""}')
            for eid, ex in d['experimentos'].items():
                print(f'experimento {eid} [{ex["status"]}]: {ex["variavel"]} -> {ex["variantes"]}')
        else:
            erros, avisos = verificar(raiz, cfg)
            for x in avisos: print(f'[WARN] {x}')
            for x in erros: print(f'[FAIL] {x}')
            if not erros: print(f'[PASS] registro: {len(ler(raiz)["videos"])} vídeos, {len(avisos)} pendente(s) sem formato')
            return 1 if erros else 0
    except ValueError as ex:
        print(f'erro: {ex}', file=sys.stderr); return 1
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
