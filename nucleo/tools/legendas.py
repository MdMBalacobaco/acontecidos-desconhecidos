#!/usr/bin/env python3
"""Legendas: audita o que aparece na tela e exporta SRT/VTT como recurso extra. Não muda a legenda queimada, que é de cada canal.

  python3 nucleo/tools/legendas.py auditar <fonte> [--edl edl.json] [--json saida.json]
  python3 nucleo/tools/legendas.py exportar <fonte> <saida.srt|saida.vtt>

<fonte> (o formato é reconhecido sozinho): timeline.json da Escolhas ou do Física, roteiro .json do Valdo, legendas.ass do Acontecidos.
Bloqueia só o que é defeito certo: legenda sobreposta ou texto diferente da fala. O resto é aviso para uma pessoa decidir (referências de
leitura, não especificação de plataforma): mais de 17 letras por segundo (acima de 20, "muito rápida"), menos de 0,30 s na tela, número
separado da unidade, palavra de ligação sozinha. Com --edl, avisa quando a faixa da legenda cobre o rosto que é o assunto do plano.
O SRT/VTT agrupa por sentido: até duas linhas de 32 letras, frase inteira quando cabe, nunca parte número e unidade.
"""
import json, os, re, sys, unicodedata

UNID = r'(graus?|quilos?|gramas?|toneladas?|metros?|quil[oô]metros?|cent[ií]metros?|mil[ií]metros?|segundos?|minutos?|horas?|dias?|semanas?|meses|m[eê]s|anos?|litros?|watts?|quilowatts?|volts?|amperes?|joules?|calorias?|reais|real|d[oó]lares|milh[oõ]es|milh[aã]o|bilh[oõ]es|mil|vezes|vidas|barris|por|kg|km|cm|mm|kW|W|°C|%)'
NUM = r'(\d[\d.,]*|C?R?\$|um|uma|dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|quinze|vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa|cem|cento|duzentos|trezentos|quinhentos|mil|meia|meio)'
LIG = {'a', 'o', 'e', 'de', 'do', 'da', 'em', 'num', 'na', 'no', 'um', 'uma', 'com', 'para', 'por', 'sem', 'os', 'as', 'ao', 'se', 'que', 'ou', 'pra', 'dos', 'das'}
CPS_AVISO, CPS_ERRO, CURTO, LINHA = 17, 20, .30, 32


def nz(s): return re.sub(r'[^a-z0-9]', '', ''.join(c for c in unicodedata.normalize('NFKD', s.lower()) if not unicodedata.combining(c)))


def _blocos(palavras, max_p=3, max_l=None):
    out, cur = [], []
    for w in palavras:
        if cur and max_l and len(' '.join(x['w'] for x in cur + [w])) > max_l: out.append(cur); cur = []
        cur.append(w)
        if len(cur) >= max_p or re.search(r'[.!?:;,…]$', w['w']): out.append(cur); cur = []
    if cur: out.append(cur)
    return out


def _blocos_fisica(ws, m=14):
    """mesma regra do chunkLine em engine/fsj/overlay.js"""
    out, cur = [], []
    for i, w in enumerate(ws):
        cur.append(w); n = len(' '.join(x['w'] for x in cur)); prox = n + 1 + len(ws[i + 1]['w']) if i + 1 < len(ws) else 0
        if len(cur) >= 3 or n >= m or prox > m + 4 or re.search(r'[.,!?;:…]$', w['w']) or i == len(ws) - 1: out.append(cur); cur = []
    return out


def _ass(txt):
    """linhas .ass do estilo Cap: um evento por palavra dita; o bloco é o texto inteiro (as palavras por dizer estão invisíveis)."""
    seg = lambda h: (lambda a: int(a[0]) * 3600 + int(a[1]) * 60 + float(a[2]))(h.split(':'))
    B = []; ys = [y for y in re.findall(r',Cap,.*?\\pos\([\d.]+,([\d.]+)\)', txt)]; faixa = max((y for y in set(ys) if ys.count(y) > 4), key=float, default=None)   # contadores e carimbos usam o mesmo estilo em outra altura
    for l in txt.splitlines():
        if faixa and f',{faixa})' not in l: continue
        m = re.match(r'Dialogue: \d+,([\d:.]+),([\d:.]+),Cap,[^,]*,\d+,\d+,\d+,[^,]*,(.*)$', l)
        if not m: continue
        t = re.sub(r'\s+', ' ', re.sub(r'\{[^}]*\}', '', m[3]).replace('\\N', ' ')).strip(); a, b = seg(m[1]), seg(m[2])
        if B and B[-1]['texto'] == t and a - B[-1]['fim'] < .02: B[-1]['fim'] = b
        else: B.append({'texto': t, 'ini': a, 'fim': b})
    return B, None


def ler(p):
    """→ (blocos na tela [{texto, ini, fim}], palavras ditas [{w, t0, t1}] ou None)."""
    txt = open(p, encoding='utf-8').read()
    if p.endswith('.ass'):
        B, _ = _ass(txt); w = os.path.join(os.path.dirname(p), 'words.json')   # a tela troca número por extenso por algarismo: a fala serve ao SRT, não à comparação
        return B, ([dict(w=x['w'], t0=x['start'], t1=x['end'], so_srt=True) for x in json.load(open(w, encoding='utf-8'))] if os.path.exists(w) else None)
    d = json.loads(txt)
    if 'lines' in d:  # Física
        P = [dict(w=w['w'], t0=w['start'], t1=w['end']) for l in d['lines'] for w in l['words']]; B = []
        for l in d['lines']:
            G = _blocos_fisica([dict(w=w['w'], t0=w['start'], t1=w['end']) for w in l['words']])
            B += [dict(texto=' '.join(w['w'] for w in g), ini=g[0]['t0'], fim=G[i + 1][0]['t0'] if i + 1 < len(G) else l['end']) for i, g in enumerate(G)]
        return B, P
    if 'palavras' in d:  # Valdo
        P = [dict(w=w['p'], t0=w['de'], t1=w['ate']) for w in d['palavras']]; B = []
        for k, b in enumerate(d['beats']):
            G = _blocos([dict(w=w['p'], t0=w['de'], t1=w['ate']) for w in d['palavras'] if w['beat'] == k])
            B += [dict(texto=' '.join(w['w'] for w in g), ini=g[0]['t0'], fim=G[i + 1][0]['t0'] if i + 1 < len(G) else max(b['ate'], g[-1]['t1'])) for i, g in enumerate(G)]
        return B, P
    if 'beats' in d:  # Escolhas
        return ([dict(texto=c['text'], ini=c['start'], fim=c['end']) for b in d['beats'] for c in b.get('chunks', [])], [dict(w=w['w'], t0=w['start'], t1=w['end']) for b in d['beats'] for w in b['words']])
    raise SystemExit(f'formato de legenda desconhecido: {p}')


def auditar(B, P=None, edl=None, limite=.3):
    A = []; diz = lambda b, nivel, regra, m: A.append(dict(t=round(b['ini'], 2), texto=b['texto'], nivel=nivel, regra=regra, recado=m))
    for i, b in enumerate(B):
        d = b['fim'] - b['ini']; letras = len(re.sub(r'\s', '', b['texto'])); cps = letras / max(d, 1e-3); b['cps'] = round(cps, 1); prox = B[i + 1] if i + 1 < len(B) else None
        if cps > CPS_ERRO: diz(b, 'aviso', 'muito_rapida', f'{cps:.0f} letras por segundo')
        elif cps > CPS_AVISO: diz(b, 'aviso', 'rapida', f'{cps:.0f} letras por segundo')
        if d < CURTO: diz(b, 'aviso', 'curta', f'{d:.2f} s na tela')
        if prox and prox['ini'] < b['fim'] - .011: diz(b, 'erro', 'sobreposta', f'ainda na tela quando entra "{prox["texto"]}"')
        if prox and re.search(rf'(^|\s){NUM}$', b['texto'], re.I) and re.match(rf'{UNID}\b', prox['texto'], re.I) and not re.search(r'[.!?:;,…]$', b['texto']): diz(b, 'aviso', 'numero_partido', f'número separado de "{prox["texto"].split()[0]}"')
        if nz(b['texto']) in LIG: diz(b, 'aviso', 'ligacao_solta', 'palavra de ligação sozinha na tela')
        if edl:
            for e in edl:
                c = (e.get('caption_overlap') or 0) if e['t0'] < b['fim'] and e['t1'] > b['ini'] else 0
                if c > limite: diz(b, 'aviso', 'sobre_rosto', f'faixa da legenda cobre {c:.0%} do rosto em {e["id"]}'); break
    if P and not P[0].get('so_srt'):
        tela, dito = [nz(w) for b in B for w in b['texto'].split()], [nz(w['w']) for w in P]
        if tela != dito: k = next((i for i, (a, b) in enumerate(zip(tela, dito)) if a != b), min(len(tela), len(dito))); A.append(dict(t=0, texto='', nivel='erro', regra='texto_diferente', recado=f'a legenda difere da fala na palavra {k + 1}'))
    c = sorted(b['cps'] for b in B)
    return dict(blocos=len(B), cps_mediana=c[len(c) // 2], cps_max=c[-1], curta_min_s=round(min(b['fim'] - b['ini'] for b in B), 2), avisos=A, estado='blocked' if any(a['nivel'] == 'erro' for a in A) else 'ready_for_review')


def frases(B, P):
    """agrupa por sentido para arquivo externo: fecha no ponto; parte na vírgula ou no meio quando passa de duas linhas."""
    W = P or [dict(w=w, t0=b['ini'] + (b['fim'] - b['ini']) * k / len(b['texto'].split()), t1=b['ini'] + (b['fim'] - b['ini']) * (k + 1) / len(b['texto'].split())) for b in B for k, w in enumerate(b['texto'].split())]
    F, cur = [], []
    for w in W:
        cur.append(w)
        if re.search(r'[.!?…]$', w['w']): F.append(cur); cur = []
    if cur: F.append(cur)
    larg = lambda ws: len(' '.join(w['w'] for w in ws)); gruda = lambda a, b: bool(re.fullmatch(NUM, a, re.I) and re.match(rf'{UNID}\b|{NUM}\b', b, re.I)) or nz(a) in LIG

    def parte(ws, lim):
        if larg(ws) <= lim or len(ws) < 2: return [ws]
        meio = larg(ws) / 2; k = min(range(1, len(ws)), key=lambda i: abs(larg(ws[:i]) - meio) - (12 if re.search(r'[,;:]$', ws[i - 1]['w']) else 0) + (40 if gruda(ws[i - 1]['w'], ws[i]['w']) else 0))
        return parte(ws[:k], lim) + parte(ws[k:], lim)
    G = [g for f in F for g in parte(f, LINHA * 2 - 4)]; out = []
    for i, g in enumerate(G):
        fim = min(g[-1]['t1'] + .25, G[i + 1][0]['t0'] if i + 1 < len(G) else 1e9); ls = parte(g, LINHA) if larg(g) > LINHA else [g]
        if len(ls) > 2: ls = [g[:len(g) // 2], g[len(g) // 2:]]
        out.append(dict(ini=g[0]['t0'], fim=max(fim, g[-1]['t1']), linhas=[' '.join(w['w'] for w in l) for l in ls]))
    return out


def texto(F, vtt=False):
    h = lambda s: (lambda ms: f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d}{"." if vtt else ","}{ms % 1000:03d}')(round(s * 1000))
    return ('WEBVTT\n\n' if vtt else '') + '\n'.join(('' if vtt else f'{i + 1}\n') + f'{h(f["ini"])} --> {h(f["fim"])}\n' + '\n'.join(f['linhas']) + '\n' for i, f in enumerate(F))


def main(a):
    if len(a) < 2 or a[0] not in ('auditar', 'exportar'): print(__doc__); return 2
    B, P = ler(a[1])
    if a[0] == 'exportar': open(a[2], 'w', encoding='utf-8').write(texto(frases(B, P), a[2].endswith('.vtt'))); print(a[2]); return 0
    op = lambda n: a[a.index(n) + 1] if n in a else None; e = op('--edl'); r = auditar(B, P, json.load(open(e, encoding='utf-8'))['edl'] if e else None)
    if op('--json'): json.dump(dict(fonte=a[1], **r), open(op('--json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f"{r['blocos']} blocos · mediana {r['cps_mediana']} letras/s, máximo {r['cps_max']} · mais curto {r['curta_min_s']} s · {r['estado']}")
    for x in r['avisos']: print(f" [{x['nivel']}] {x['t']:.2f} s \"{x['texto']}\" · {x['regra']}: {x['recado']}")
    return 1 if r['estado'] == 'blocked' else 0


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
