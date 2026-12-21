#!/usr/bin/env python3
"""Classifica comentários do YouTube por intenção (regras simples e auditáveis; não é análise de sentimento).

  python3 nucleo/tools/comentarios.py [metricas/youtube]     # lê comentarios/*.json e grava comentarios_resumo.json

Categorias (um comentário pode ter várias): sugestao, pergunta, marcacao, posicionamento, discordancia,
critica, humor, elogio, quer_mais. Em repositório público (canal.json "publico": true) a coleta não guarda textos,
só contagens; este resumo então traz apenas números.
"""
import collections, glob, json, os, re, sys, unicodedata


def _ler_json(p):
    with open(p, encoding='utf-8') as f: return json.load(f)

REGRAS = {
    'sugestao': r'\b(faz(e)?|faça|fazer|faria)\b.{0,25}\b(video|episodio|sobre|um de|uma de)\b|proximo video|parte 2|continuac|'
                r'\bideia\b|podia(m)? fazer|poderia(m)? fazer|fala(r)? sobre|conta(r)? (a|o) (historia|caso)',
    'pergunta': r'\?',
    'marcacao': r'@\w{2,}',
    'posicionamento': r'\b(eu )?(escolho|escolheria|prefiro|preferia|ficaria com|fico com|vou de|iria de)\b|\bopcao (a|b|1|2)\b|'
                      r'\b(primeira|segunda)\b|\btime\b',
    'discordancia': r'\b(discordo|errad[oa]|nao e (bem )?assim|mentira|na verdade|isso nao|fake|nao faz sentido)\b',
    'critica': r'\b(chato|ruim|pessim|voz (de )?(robo|ia)|feito (por|com) ia|\bia\b|cringe|piorou|sem graca|repetitiv|enjoad)',
    'humor': r'k{3,}|(ha){2,}|(rs){2,}|😂|🤣|\bmorri\b|\bchorei de rir\b',
    'elogio': r'\b(top|incrivel|genial|muito bom|amei|adorei|perfeito|sensacional|brabo|melhor canal|parabens)\b|❤|👏|🔥',
    'quer_mais': r'\b(mais videos?|posta mais|quero mais|faz mais|cade o proximo|esperando o proximo|segue|seguindo|inscrit)',
}
RX = {k: re.compile(v, re.I) for k, v in REGRAS.items()}


def norm(t):
    t = unicodedata.normalize('NFKD', t or '')
    return ''.join(c for c in t if not unicodedata.combining(c)).lower()


def classificar(texto):
    n = norm(texto)
    cats = [k for k, rx in RX.items() if rx.search(n) or rx.search(texto or '')]
    if 'pergunta' in cats and 'sugestao' in cats and '?' not in (texto or ''): cats.remove('pergunta')
    return cats or ['outros']


def resumir(pasta):
    tot = collections.Counter(); por_video = {}; sugestoes = []; autores = collections.Counter()
    for f in sorted(glob.glob(os.path.join(pasta, 'comentarios', '*.json'))):
        d = _ler_json(f); vid = d.get('youtube_id') or os.path.basename(f)[:-5]
        if 'erro' in d: continue  # coleta que falhou não é "zero comentários"
        c = collections.Counter()
        if 'textos' in d:
            for x in d['textos']:
                cats = classificar(x.get('texto')); c.update(cats)
                if x.get('autor'): autores[x['autor']] += 1
                if 'sugestao' in cats: sugestoes.append({'youtube_id': vid, 'texto': x['texto'][:280], 'curtidas': x.get('curtidas', 0)})
        else:
            c.update(d.get('contagens', {}))
        por_video[vid] = dict(c); tot.update(c)
    rec = sum(1 for n in autores.values() if n >= 2)
    return {'total_por_categoria': dict(tot.most_common()), 'por_video': por_video,
            'sugestoes': sorted(sugestoes, key=lambda s: -s['curtidas'])[:30],
            'comentaristas_recorrentes': rec, 'comentaristas_unicos': len(autores)}


def main(argv):
    pasta = argv[0] if argv else os.path.join('metricas', 'youtube')
    r = resumir(pasta)
    with open(os.path.join(pasta, 'comentarios_resumo.json'), 'w', encoding='utf-8') as f:
        json.dump(r, f, ensure_ascii=False, indent=1); f.write('\n')
    print('comentários por categoria:', r['total_por_categoria'] or '(nenhum)')
    print(f'sugestões de pauta: {len(r["sugestoes"])} · comentaristas recorrentes: {r["comentaristas_recorrentes"]}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
