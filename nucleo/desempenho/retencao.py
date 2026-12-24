"""Curva de retenção ligada às falas do vídeo que foi ao ar. Mostra onde caiu e as explicações possíveis; não diz que uma frase causou a queda."""
import json, os, re, statistics as S
from . import base as B

TOL_DUR = 2.0   # s: diferença aceita entre a linha do tempo e a duração publicada
AVISO = 'Coincidência no tempo não prova causa: a curva soma pessoas diferentes, não acompanha uma pessoa.'


def raiz_canal(canal):
    """Pasta do repositório do canal, procurada ao lado do sfx-central (ou FABRICAS)."""
    aqui = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); bases = [os.environ.get('FABRICAS') or os.path.dirname(aqui), aqui]
    for b in bases:
        for d, sub, _f in os.walk(b):
            if d[len(b):].count(os.sep) > 2: sub[:] = []; continue
            sub[:] = [s for s in sub if s not in ('node_modules', '.git')]; p = os.path.join(d, 'canal.json')
            if os.path.isfile(p) and json.load(open(p, encoding='utf-8')).get('canal') == canal: return d
    return None


def _srt(p):
    s = lambda x: sum(float(a) * b for a, b in zip(x.replace(',', '.').split(':'), (3600, 60, 1))); o = []
    for b in re.split(r'\n\s*\n', open(p, encoding='utf-8').read().strip()):
        l = b.split('\n')
        if len(l) >= 3: a, z = l[1].split(' --> '); o.append((s(a), s(z), ' '.join(l[2:])))
    return o


def falas(canal, interno, raiz=None):
    """[(início, fim, texto)] do material que foi ao ar, ou None. Cada fábrica guarda do seu jeito."""
    r = raiz or raiz_canal(canal)
    if not r: return None
    j = lambda *p: os.path.join(r, *p); lê = lambda p: json.load(open(p, encoding='utf-8'))
    if canal == 'fisica' and os.path.exists(j('projetos', interno, 'build', 'timeline.json')): return [(l['start'], l['end'], l['text']) for l in lê(j('projetos', interno, 'build', 'timeline.json'))['lines'] if l.get('text')]
    if canal == 'valdo' and os.path.exists(j('VALDO_FACTORY', 'PROJECTS', interno, 'VOICE', 'legendas.json')): return [(l['ini'], l['fim'], l['frase']) for l in lê(j('VALDO_FACTORY', 'PROJECTS', interno, 'VOICE', 'legendas.json'))['frases']]
    if canal == 'acontecidos' and os.path.exists(j('projetos', interno, 'work', 'timing.txt')):
        o = [re.match(r'\s*\d+-\s*\d+\s+([\d.]+)-\s*([\d.]+)s\s+(.+)', l) for l in open(j('projetos', interno, 'work', 'timing.txt'), encoding='utf-8')]; return _frases([(float(m[1]), float(m[2]), m[3].strip()) for m in o if m])
    if canal == 'escolha' and os.path.exists(j('output', interno + '.srt')):
        return _frases(_srt(j('output', interno + '.srt')))
    return None


def _frases(ps):
    """Junta pedaços de legenda até a pontuação final: a queda é lida por frase, não por meio segundo."""
    o = []; at = None
    for a, z, t in ps:
        at = (at[0], z, at[2] + ' ' + t) if at else (a, z, t)
        if re.search(r'[.!?]["”]?$', t) and not t.endswith('...'): o.append(at); at = None
    return o + ([at] if at else [])


def zonas(fs, dur):
    """Gancho = primeira fala; fecho = última. O meio é dividido pela posição e sai marcado como aproximado."""
    o = []
    for i, (a, z, t) in enumerate(fs):
        m = (a + z) / 2 / dur; o.append('gancho' if i == 0 else 'fecho' if i == len(fs) - 1 else 'premissa (aprox.)' if m < .25 else 'desenvolvimento (aprox.)' if m < .75 else 'desfecho (aprox.)')
    return o


def curva(con, pid):
    """A curva mais recente deste vídeo, em ordem. [] quando não existe: não se inventa."""
    x = con.execute('SELECT snapshot_id FROM RetentionPoint WHERE publication_id=? ORDER BY snapshot_id DESC LIMIT 1', (pid,)).fetchone()
    return B.linhas(con, 'SELECT t_seconds t, t_normalized n, audience_pct p, relative_pct r FROM RetentionPoint WHERE publication_id=? AND snapshot_id=? ORDER BY t_normalized', pid, x[0]) if x else []


def em(c, n):
    """Valor na posição n, entre dois pontos medidos. Fora do que foi medido: None."""
    if not c or n < c[0]['n'] - 1e-9 or n > c[-1]['n'] + 1e-9: return None
    for a, b in zip(c, c[1:]):
        if a['n'] <= n <= b['n']: return a['p'] + (b['p'] - a['p']) * ((n - a['n']) / (b['n'] - a['n']) if b['n'] > a['n'] else 0)
    return c[-1]['p']


def base_canal(con, canal, fora=None):
    """Mediana das curvas dos outros vídeos do canal, por posição. Com menos de 3 curvas não há base."""
    ps = [r[0] for r in con.execute('SELECT DISTINCT r.publication_id FROM RetentionPoint r JOIN Publication p USING(publication_id) WHERE p.channel_id=? AND p.destination_format="short"', (canal,)) if r[0] != fora]; cs = [curva(con, p) for p in ps]
    return ([dict(n=i / 100, p=S.median([em(c, i / 100) for c in cs if em(c, i / 100) is not None])) for i in range(100)] if len(cs) >= 3 else []), len(cs)


def trechos(c, fs, dur, base):
    """Por fala: quanto entrou, quanto saiu, quantos pontos perdeu por segundo e quanto a mais que o canal perde nessa altura do vídeo."""
    o = []
    for (a, z, t), zn in zip(fs, zonas(fs, dur)):
        p0, p1 = em(c, a / dur), em(c, min(z / dur, c[-1]['n'])); b0, b1 = em(base, a / dur), em(base, min(z / dur, .99)); d = max(z - a, dur / 100)
        o.append(dict(ini=a, fim=z, fala=t, zona=zn, entra=p0, sai=p1, queda=None if None in (p0, p1) else p0 - p1, por_s=None if None in (p0, p1) else (p0 - p1) / d, a_mais=None if None in (p0, p1, b0, b1) else ((p0 - p1) - (b0 - b1)) / d))
    return o


def hipoteses(t, prox):
    """Explicações possíveis para uma queda. Cada uma traz o teste que a separaria das outras."""
    n = len(re.findall(r'\w+', t['fala'])); r = n / max(.3, t['fim'] - t['ini']); o = []
    if t['zona'] == 'gancho': o.append(('quem deslizou logo no começo', 'normal em todo Short; comparar com a abertura de outro vídeo do mesmo assunto'))
    if r > 3.4: o.append((f'fala corrida ({r:.1f} palavras por segundo)'.replace('.', ','), 'mesmo tipo de vídeo com esta explicação em duas frases'))
    if t['fim'] - t['ini'] > 4.5: o.append((f'trecho longo sem virada ({t["fim"] - t["ini"]:.1f} s)'.replace('.', ','), 'próximo vídeo com uma recompensa no meio deste ponto'))
    if t['zona'] == 'fecho': o.append(('a pessoa entendeu que acabou', 'fecho sem pedido, ou com a última graça depois dele'))
    if re.search(r'\d|mil|milh|quilo|por cento|metro', t['fala'].lower()): o.append(('número ou conta difícil de acompanhar', 'mostrar a comparação antes de dizer o número'))
    if not o: o.append(('mudança de assunto ou de imagem neste ponto', 'rever a cena neste segundo e mudar só ela num vídeo parecido'))
    return o + [('acaso: um vídeo só, com poucas centenas de pessoas', 'ver se o mesmo tipo de trecho cai em outros vídeos')]


def analisar(con, pub):
    c = curva(con, pub['publication_id']); r = dict(publicacao=pub['publication_id'], titulo=pub['title'], duracao=pub['duration_s'], curva=c, trechos=[], motivo=None)
    if not c: r['motivo'] = 'sem curva exportada: não dá para dizer em que segundo as pessoas saem'; return r
    interno = (pub['episode_id'] or '/').split('/', 1)[1]; fs = interno and falas(pub['channel_id'], interno); base, n = base_canal(con, pub['channel_id'], pub['publication_id']); r.update(base=base, n_base=n)
    if not fs: r['motivo'] = 'curva disponível, mas sem a linha do tempo deste episódio'; return r
    dif = fs[-1][1] - pub['duration_s']
    if dif > TOL_DUR or dif < -TOL_DUR * 2.5: r['motivo'] = f'a linha do tempo guardada acaba em {fs[-1][1]:.1f} s e o vídeo publicado tem {pub["duration_s"]:.0f} s: pode ser outra versão, então não ligo queda a fala'; return r
    r['trechos'] = trechos(c, fs, pub['duration_s'], base); r['vinculo'] = f'por id interno e duração (diferença de {abs(dif):.1f} s)'; return r


def piores(r, k=3):
    t = [x for x in r['trechos'] if x['a_mais'] is not None and x['ini'] > 0.5 and x['queda'] > 0 and x['a_mais'] > 0]; return sorted(t, key=lambda x: -x['a_mais'] * (x['fim'] - x['ini']))[:k]


def padroes(con, canal):
    """O que se repete nas curvas do canal. Só com 3 curvas ou mais; sempre com o n."""
    ps = B.linhas(con, 'SELECT * FROM Publication WHERE channel_id=? AND destination_format="short" AND publication_id IN (SELECT publication_id FROM RetentionPoint)', canal); an = [analisar(con, p) for p in ps]
    if len(an) < 3: return dict(n=len(an), motivo='menos de 3 curvas: não dá para falar em padrão')
    seg = lambda s: [em(a['curva'], s / a['duracao']) / a['curva'][0]['p'] * 100 for a in an if a['duracao'] > s]; z = {}
    for a in an:
        for t in a['trechos']:
            if t['por_s'] is not None: z.setdefault(t['zona'], []).append(t['por_s'] / a['curva'][0]['p'] * 100)
    fim = [(a['trechos'][-1]['fala'], a['trechos'][-1]['entra'] - a['trechos'][-1]['sai']) for a in an if a['trechos'] and None not in (a['trechos'][-1]['entra'], a['trechos'][-1]['sai'])]
    return dict(n=len(an), restam={f'{s} s': S.median(seg(s)) for s in (3, 5, 10, 20)}, perda_por_s={k: (S.median(v), len(v)) for k, v in z.items()}, ultima_fala=fim, com_falas=sum(bool(a['trechos']) for a in an))


def padroes_texto(con, canal):
    r = padroes(con, canal)
    if r.get('motivo'): return f'{canal}: {r["motivo"]}'
    v = lambda x, c=0: f'{x:.{c}f}'.replace('.', ','); o = [f'{canal}: {r["n"]} curvas, {r["com_falas"]} ligadas às falas', '  de quem começou, restam: ' + ', '.join(f'{v(x)}% aos {s}' for s, x in r['restam'].items())]
    o += [f'  {k}: perde {v(x, 1)}% por segundo (mediana de {n} falas)' for k, (x, n) in r['perda_por_s'].items()]; o += [f'  última fala, -{v(q)} pontos: "{t[:80]}"' for t, q in r['ultima_fala']]; return '\n'.join(o + ['  ' + AVISO])


def achar(con, i):
    x = B.linhas(con, 'SELECT * FROM Publication WHERE publication_id=? OR episode_id=? OR remote_post_id=?', i, i, i)
    if not x: raise B.Recusado('NAO_ACHEI', f'nenhuma publicação "{i}"')
    return x


def episodio_texto(con, i):
    from . import metricas as M
    o = []
    for p in achar(con, i):
        o.append(f'{p["title"]}\n  {p["publication_id"]} · {p["published_at_utc"][:10]} · {M.f(p["duration_s"])} s')
        for m in ('views', 'engaged_views', 'continuaram_pct', 'pct_media', 'tempo_medio_s', 'inscritos', 'comentarios', 'compartilhamentos'):
            x = M.medida(con, p['publication_id'], m); o.append(f'  {m:20s} {M.f(x["valor"], 1)}  ({x.get("como") or x.get("motivo")})')
        r = analisar(con, p)
        if r['motivo']: o.append('  retenção: ' + r['motivo'])
        if r['trechos']:
            o.append(f'  falas ligadas {r["vinculo"]}; base de {r["n_base"]} outras curvas do canal')
            for t in r['trechos']: o.append(f'  {t["ini"]:5.1f}-{t["fim"]:5.1f}s {M.f(t["entra"]):>4s}% -> {M.f(t["sai"]):>4s}%  {t["zona"]:24s} {t["fala"][:70]}')
            for t in piores(r):
                o.append(f'  perdeu mais que o normal do canal em {t["ini"]:.0f} a {t["fim"]:.0f} s: "{t["fala"][:80]}"'); o += [f'     pode ser: {a}. Como testar: {b}.' for a, b in hipoteses(t, None)]
            o.append('  ' + AVISO)
    return '\n'.join(o)
