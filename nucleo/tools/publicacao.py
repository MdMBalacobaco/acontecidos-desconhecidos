#!/usr/bin/env python3
"""Lê o que cada publicador já grava, sem alterá-lo: quais vídeos existem, quais saíram no YouTube e com que ID.

Dois tipos (canal.json -> "publicacao"):
  estado_json : um estado.json {video: {"youtube": {"id": ...}}} + a lista de vídeos
                (lista.tipo = "dir" -> subpastas de lista.caminho que têm lista.arquivo;
                 lista.tipo = "config" -> chave lista.chave do json lista.caminho)
  fila_dir    : uma pasta de itens json da fila (campo "origem"; "publicado.youtube.id"/"link")

  python3 nucleo/tools/publicacao.py            # lista vídeo, publicado no YouTube, ID
"""
import glob, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import canal as C  # noqa: E402

RE_ID = re.compile(r'(?:shorts/|v=|youtu\.be/)([A-Za-z0-9_-]{11})')


def _id_de(link):
    m = RE_ID.search(link or '')
    return m.group(1) if m else None


def videos(cfg, raiz):
    """[{id, titulo, publicado_youtube, youtube_id, data, formato, variante}] na ordem conhecida."""
    pub = cfg['publicacao']; out = {}
    if pub['tipo'] == 'estado_json':
        est_p = os.path.join(raiz, pub['caminho'])
        est = json.load(open(est_p, encoding='utf-8')) if os.path.exists(est_p) else {}
        lista = pub.get('lista', {})
        ids = []
        if lista.get('tipo') == 'dir':
            base = os.path.join(raiz, lista['caminho'])
            if os.path.isdir(base):
                ids = sorted(d for d in os.listdir(base) if os.path.isfile(os.path.join(base, d, lista.get('arquivo', ''))))
        elif lista.get('tipo') == 'config':
            ids = list(json.load(open(os.path.join(raiz, lista['caminho']), encoding='utf-8')).get(lista['chave'], []))
        for v in ids + [k for k in est if k not in ids]:
            yt = (est.get(v) or {}).get('youtube') or {}
            feito = bool(yt.get('id') or yt.get('url') or yt.get('manual') or str(yt.get('status') or '').startswith(('publicado', 'ok')))
            ep = os.path.join(raiz, lista['caminho'], v, lista.get('arquivo', '')) if lista.get('tipo') == 'dir' else ''
            meta = json.load(open(ep, encoding='utf-8')) if ep and os.path.isfile(ep) else {}
            out[v] = dict(id=v, titulo=meta.get('titulo') or meta.get('title'), publicado_youtube=feito,
                          youtube_id=yt.get('id') or _id_de(yt.get('url')), data=(yt.get('quando') or '')[:10] or None,
                          formato=meta.get(lista['campo_formato']) if lista.get('campo_formato') else None,
                          variante=meta.get(lista['campo_variante']) if lista.get('campo_variante') else None)
    else:
        for f in sorted(glob.glob(os.path.join(raiz, pub['caminho'], '*.json'))):
            it = json.load(open(f, encoding='utf-8'))
            v = it.get('origem') or os.path.splitext(os.path.basename(f))[0]
            yt = (it.get('publicado') or {}).get('youtube') or {}
            out[v] = dict(id=v, titulo=it.get('titulo'), publicado_youtube=yt.get('status') == 'ok',
                          youtube_id=yt.get('id') or _id_de(yt.get('link')), data=(yt.get('em') or it.get('data') or '')[:10] or None,
                          formato=it.get('formato'), variante=it.get('variante'))
    return list(out.values())


def main():
    raiz = C.raiz_repo(os.getcwd()); cfg = C.carregar(os.path.join(raiz, 'canal.json'))
    vs = videos(cfg, raiz)
    for v in vs:
        print(f'{v["id"]:40} {"publicado" if v["publicado_youtube"] else "pendente ":9} {v["youtube_id"] or "-":12} {v["data"] or ""}')
    print(f'{len(vs)} vídeos, {sum(v["publicado_youtube"] for v in vs)} no YouTube, '
          f'{sum(1 for v in vs if v["youtube_id"])} com ID conhecido')
    return 0


if __name__ == '__main__':
    sys.exit(main())
