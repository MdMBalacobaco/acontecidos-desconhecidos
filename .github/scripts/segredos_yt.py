#!/usr/bin/env python3
"""Segredos do YouTube no GitHub Actions: acha os nomes sozinho e nunca grava valores.

Os segredos do repositório chegam em SEGREDOS (JSON, `toJSON(secrets)` no workflow). Os nomes podem variar
(ex.: YT_CLIENT_ID, CLIENT_ID_YOUTUBE, FSJ_YT_REFRESH_TOKEN, REFRESH_TOKEN_VALDO...): procuramos
  - refresh token : nome com REFRESH;
  - client id     : nome com CLIENT/CLIENTE e ID, sem SECRET;
  - client secret : nome com SECRET, sem REFRESH;
ignorando os do Instagram/Facebook (IG, INSTA, FB, META) e preferindo os que trazem a sigla do canal (--dicas) ou YT.

  python3 .github/scripts/segredos_yt.py exportar --prefixo FSJ_ --dicas FSJ,FISICA   # grava FSJ_YT_* em $GITHUB_ENV
  python3 .github/scripts/segredos_yt.py relatorio saida.log relatorio.md "título"      # copia o log tirando qualquer segredo
Também importável: detectar(seg, dicas) -> ({'client_id': nome, ...}, avisos).
"""
import json, os, re, sys

IGNORAR = {'IG', 'INSTA', 'INSTAGRAM', 'FB', 'FACEBOOK', 'META', 'GH', 'GITHUB', 'PAT', 'GEMINI', 'UPLOADPOST', 'TIKTOK', 'TT'}
YT = {'YT', 'YOUTUBE', 'GOOGLE', 'GOOGL', 'OAUTH', 'GCP'}


def _partes(nome):
    return [p for p in re.split(r'[^A-Z0-9]+', nome.upper()) if p]


def _tipo(nome):
    n = nome.upper(); ps = set(_partes(nome))
    if ps & IGNORAR or any(p.startswith('INSTA') for p in ps): return None
    if 'REFRESH' in n: return 'refresh_token'
    if 'SECRET' in n: return 'client_secret'
    if ('CLIENT' in n or 'CLIENTE' in n) and re.search(r'(^|[^A-Z])ID([^A-Z]|$)|IDCLIENT|CLIENTID', n): return 'client_id'
    return None


def detectar(seg, dicas=()):
    """Escolhe um nome por tipo. Empate entre candidatos igualmente bons = ambíguo (não chuta)."""
    dicas = [d.upper() for d in dicas if d]
    cand = {'client_id': [], 'client_secret': [], 'refresh_token': []}
    for nome, valor in seg.items():
        if not isinstance(valor, str) or not valor.strip(): continue
        t = _tipo(nome)
        if t: cand[t].append(nome)
    escolha, avisos = {}, []
    for t, nomes in cand.items():
        if not nomes: avisos.append(f'nenhum segredo parece ser o {t} do YouTube'); continue
        def nota(n):
            ps = _partes(n); u = n.upper()
            return (2 * any(d in ps or d in u for d in dicas)) + (1 if set(ps) & YT else 0)
        nomes = sorted(nomes, key=lambda n: (-nota(n), n))
        if len(nomes) > 1 and nota(nomes[0]) == nota(nomes[1]):
            avisos.append(f'{t}: mais de um candidato ({", ".join(nomes)}); deixe só um ou ponha a sigla do canal no nome')
            continue
        escolha[t] = nomes[0]
    return escolha, avisos


def _segredos():
    return json.loads(os.environ.get('SEGREDOS') or '{}')


def exportar(argv):
    import argparse
    ap = argparse.ArgumentParser(); ap.add_argument('--prefixo', default=''); ap.add_argument('--dicas', default='')
    a = ap.parse_args(argv)
    seg = _segredos(); esc, avisos = detectar(seg, a.dicas.split(','))
    destino = {'client_id': 'YT_CLIENT_ID', 'client_secret': 'YT_CLIENT_SECRET', 'refresh_token': 'YT_REFRESH_TOKEN'}
    linhas = []
    with open(os.environ.get('GITHUB_ENV', os.devnull), 'a') as f:
        for t, nome in esc.items():
            f.write(f'{a.prefixo}{destino[t]}={seg[nome].strip()}\n')
            linhas.append(f'YouTube {t}: usando o segredo "{nome}"')
    for x in linhas + [f'AVISO: {x}' for x in avisos]: print(x)
    print('segredos do repositório (só nomes):', ', '.join(sorted(k for k in seg if k.lower() != 'github_token')) or 'nenhum')
    return 0


def relatorio(argv):
    """Copia o log para um arquivo que vai para o git, trocando todo valor de segredo por ***."""
    log_p, saida, titulo = argv[0], argv[1], (argv[2] if len(argv) > 2 else 'Publicador')
    txt = open(log_p, encoding='utf-8', errors='replace').read() if os.path.exists(log_p) else '(sem log)'
    for v in sorted((v for v in _segredos().values() if isinstance(v, str) and len(v.strip()) >= 6), key=len, reverse=True):
        txt = txt.replace(v.strip(), '***')
    txt = re.sub(r'(ya29\.|1//|EAA|IGAA)[A-Za-z0-9._\-]{10,}', r'\1***', txt)  # tokens que a API devolveu (por garantia)
    txt = re.sub(r'::add-mask::\S+', '::add-mask::***', txt)
    from datetime import datetime, timezone, timedelta
    quando = datetime.now(timezone(timedelta(hours=-3))).strftime('%Y-%m-%d %H:%M (Brasília)')
    os.makedirs(os.path.dirname(saida) or '.', exist_ok=True)
    with open(saida, 'w', encoding='utf-8') as f:
        f.write(f'# {titulo}\n\n{quando} · evento: {os.environ.get("GITHUB_EVENT_NAME", "local")}'
                f' · execução: {os.environ.get("GITHUB_RUN_ID", "-")}\n\n```\n{txt.strip()}\n```\n')
    return 0


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    sys.exit({'exportar': exportar, 'relatorio': relatorio}.get(cmd, lambda _: print(__doc__) or 2)(sys.argv[2:]))
