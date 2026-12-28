"""Legendas sincronizadas com a voz (palavra por palavra), no estilo dos personagens.
Uso: python3 tools/legendas.py work/words.json legendas.json work/legendas.ass
- Branco com contorno preto grosso (como o traço dos personagens); palavras-chave em amarelo com contorno preto.
- Blocos de até 3 palavras / ~14 letras, quebrando na pontuação. Cada palavra aparece quando é dita, com um "pop".
  As palavras ainda não ditas ficam invisíveis mas ocupam lugar, então o bloco não pula de posição.
legendas.json do episódio: {"destaques": ["sangue quente", ...], "trocas": {"mil quinhentos e dezoito": "1518"},
                            "fonte": "Luckiest Guy", "tamanho": 92, "altura": 1400}
"""
import sys, json, re, unicodedata, os

words_p, cfg_p, out_p = sys.argv[1:4]
W = json.load(open(words_p)); cfg = json.load(open(cfg_p)) if cfg_p != '-' else {}
FONT, SIZE, Y = cfg.get('fonte', 'Luckiest Guy'), cfg.get('tamanho', 92), cfg.get('altura', 1400)
LEAD = cfg.get('antecipa', 0.05)  # mostra a palavra um tiquinho antes do som (sincronia percebida)
def nz(s):
    s = unicodedata.normalize('NFKD', s.lower()); return re.sub(r'[^a-z0-9]', '', ''.join(c for c in s if not unicodedata.combining(c)))

# 1) tokens com tempo; aplica trocas de exibição (ex.: número por extenso → algarismos)
toks = [{'w': w['w'], 'n': nz(w['w']), 's': w['start'], 'e': w['end']} for w in W]
for src, dst in cfg.get('trocas', {}).items():
    seq = [nz(x) for x in src.split()]; i = 0
    while i <= len(toks) - len(seq):
        if [t['n'] for t in toks[i:i + len(seq)]] == seq:
            punct = re.sub(r'^.*?([,.;:!?…]*)$', r'\1', toks[i + len(seq) - 1]['w'])
            toks[i:i + len(seq)] = [{'w': dst + punct, 'n': nz(dst), 's': toks[i]['s'], 'e': toks[i + len(seq) - 1]['e']}]
        i += 1
# 2) destaques (frases de 1+ palavras)
for pi, ph in enumerate(cfg.get('destaques', [])):
    occ = None
    if '#' in ph: ph, occ = ph.split('#'); occ = int(occ)   # "gato#2" = só a 3ª ocorrência
    seq = [nz(x) for x in ph.split()]; seen = -1
    for i in range(len(toks) - len(seq) + 1):
        if [t['n'] for t in toks[i:i + len(seq)]] == seq:
            seen += 1
            if occ is not None and seen != occ: continue
            for t in toks[i:i + len(seq)]: t['key'] = True; t['ph'] = (pi, i) if len(seq) > 1 else None
# expressões que não devem ser partidas, mas sem destaque (ex.: "todo mundo")
for pj, ph in enumerate(cfg.get('juntar', [])):
    seq = [nz(x) for x in ph.split()]
    for i in range(len(toks) - len(seq) + 1):
        if [t['n'] for t in toks[i:i + len(seq)]] == seq:
            for t in toks[i:i + len(seq)]: t['ph'] = ('j', pj, i)
# 3) blocos
LIG = {'a', 'o', 'e', 'de', 'do', 'da', 'em', 'num', 'na', 'no', 'um', 'uma', 'com', 'para', 'por', 'sem', 'os', 'as', 'ao', 'se', 'que'}
MAXL = cfg.get('max_letras', 15)
chunks, cur = [], []
for t in toks:
    vis = (re.sub(r'[,;:…]+$', '', t['w']) if re.search(r'\w\.\w', t['w']) else re.sub(r'[,.;:…]+$', '', t['w'])).upper()  # mantém o ponto de abreviações (a.C.)  # some vírgula/ponto; ? e ! ficam
    w = {**t, 'vis': vis}
    if cur and (len(cur) >= cfg.get('max_palavras', 4) or len(' '.join(c['vis'] for c in cur + [w])) > MAXL):
        carry = []
        # não termina bloco em palavra de ligação nem parte uma expressão-chave ao meio
        while len(cur) > 1 and (cur[-1]['n'] in LIG or (cur[-1].get('ph') and cur[-1].get('ph') == w.get('ph'))):
            carry.insert(0, cur.pop())
        chunks.append(cur); cur = carry
    cur.append(w)
    if re.search(r'[,.;:!?…]$', t['w']): chunks.append(cur); cur = []
if cur: chunks.append(cur)
# blocos de uma palavra só: junta com o vizinho quando couber (2 a 4 palavras por vez), sem atravessar fim de frase
MAXW = cfg.get('max_palavras', 4); i = 0; SOZ = {nz(x) for x in cfg.get('sozinhas', [])}   # opcional: palavra que nunca se junta à vizinha
soz = lambda c: len(c) == 1 and c[0]['n'] in SOZ
fim = lambda c: re.search(r'[.!?…]$', c[-1]['w']) is not None
L = lambda c: len(' '.join(w['vis'] for w in c))
while i < len(chunks):
    ch = chunks[i]
    if len(ch) == 1 and len(chunks) > 1 and not soz(ch):
        if i > 0 and not soz(chunks[i - 1]) and not fim(chunks[i - 1]) and len(chunks[i - 1]) < MAXW and L(chunks[i - 1] + ch) <= MAXL + 2: chunks[i - 1:i + 1] = [chunks[i - 1] + ch]; continue
        if i + 1 < len(chunks) and not soz(chunks[i + 1]) and not fim(ch) and len(chunks[i + 1]) < MAXW and L(ch + chunks[i + 1]) <= MAXL + 2: chunks[i:i + 2] = [ch + chunks[i + 1]]; continue
    i += 1

def ts(x):
    x = max(0, x); h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60
    return f'{h}:{m:02d}:{s:05.2f}'
WHITE, YEL, BLACK = '&H00FFFFFF&', '&H004AD8FF&', '&H00000000&'  # ASS = &HAABBGGRR
ev = []
for ci, ch in enumerate(chunks):
    end_chunk = chunks[ci + 1][0]['s'] - LEAD if ci + 1 < len(chunks) else ch[-1]['e'] + 0.6
    end_chunk = min(end_chunk, ch[-1]['e'] + 0.9)
    for k, wk in enumerate(ch):
        a = wk['s'] - LEAD; b = ch[k + 1]['s'] - LEAD if k + 1 < len(ch) else end_chunk
        if b <= a + 0.02: continue
        parts = []
        for j, w in enumerate(ch):
            col = YEL if w.get('key') else WHITE
            if j < k: parts.append(f'{{\\1c{col}\\alpha&H00&\\fscx100\\fscy100}}{w["vis"]}')
            elif j == k: parts.append(f'{{\\1c{col}\\alpha&H00&\\fscx118\\fscy118\\t(0,110,\\fscx100\\fscy100)}}{w["vis"]}')
            else: parts.append(f'{{\\alpha&HFF&\\fscx100\\fscy100}}{w["vis"]}')
        ev.append(f'Dialogue: 0,{ts(a)},{ts(b)},Cap,,0,0,0,,{{\\an5\\pos(540,{Y})}}' + ' '.join(parts))
head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{FONT},{SIZE},{WHITE},{WHITE},{BLACK},&H64000000&,0,0,0,0,100,100,2,0,1,{round(SIZE * 0.09)},3,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
# assinatura do canal no fim (ex.: "ACONTECIDOS" branco + "DESCONHECIDOS" amarelo), acima da área das legendas
sig = cfg.get('assinatura')
if sig:
    t1 = W[-1]['end'] + sig.get('cauda', 1.2); t0 = max(0, t1 - sig.get('duracao', 2.2)); sz = sig.get('tamanho', 72); y = sig.get('y', 330)
    cores = {'branco': WHITE, 'amarelo': YEL}
    for i, (txt, cor) in enumerate(sig['linhas']):
        ev.append(f'Dialogue: 1,{ts(t0 + 0.12 * i)},{ts(t1 + 0.5)},Cap,,0,0,0,,{{\\an5\\pos(540,{y + i * int(sz * 1.05)})\\fs{sz}\\1c{cores.get(cor, WHITE)}'
                  f'\\fscx130\\fscy130\\t(0,160,\\fscx100\\fscy100)\\fad(120,0)}}{txt}')
# selos/manchete: textos curtos por cima da cena (ex.: manchete do gancho, "PLANO A", "NÃO", anos), presos a palavras ou a tempos
CORES = {'branco': WHITE, 'amarelo': YEL, 'vermelho': '&H003A37C9&'}
def tempo_palavra(ph):
    occ = 0
    if '#' in ph: ph, occ = ph.split('#'); occ = int(occ)
    hits = [w for w in W if nz(w['w']) == nz(ph)]
    if not hits: raise SystemExit(f'selo: palavra não achada: {ph}')
    return hits[min(occ, len(hits) - 1)]['start']
for sl in cfg.get('selos', []):
    a = sl['t0'] if 't0' in sl else tempo_palavra(sl['palavra']) - sl.get('antes', 0.05)
    b = tempo_palavra(sl['ate']) - sl.get('ate_antes', 0.1) if 'ate' in sl else a + sl.get('dur', 1.5)
    sz = sl.get('tam', 80); rot = sl.get('rot', 0)
    ev.append(f'Dialogue: 2,{ts(a)},{ts(b)},Cap,,0,0,0,,{{\\an5\\pos({sl.get("x", 540)},{sl.get("y", 300)})\\fs{sz}\\frz{rot}\\1c{CORES.get(sl.get("cor"), WHITE)}'
              f'\\fscx135\\fscy135\\t(0,140,\\fscx100\\fscy100)}}{sl["texto"]}')
# HUD opcional do episódio (placar, contadores, barras): arquivo de eventos ASS gerado pelo hud.py do projeto.
# Episódios sem "hud_ass" no legendas.json não mudam.
if cfg.get('hud_ass'):
    hp = os.path.join(os.path.dirname(os.path.abspath(cfg_p)), cfg['hud_ass'])
    ev += [l.rstrip('\n') for l in open(hp, encoding='utf-8') if l.startswith('Dialogue:')]
open(out_p, 'w').write(head + '\n'.join(ev) + '\n')
print(f'{out_p}: {len(chunks)} blocos, {len(ev)} eventos, {sum(1 for t in toks if t.get("key"))} palavras em destaque')
for ch in chunks: print(f"  {ch[0]['s']:6.2f}s  " + ' '.join(('*' + w['vis'] + '*') if w.get('key') else w['vis'] for w in ch))
