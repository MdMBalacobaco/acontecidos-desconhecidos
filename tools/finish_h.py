"""PERFIL HORIZONTAL (vídeo longo 16:9) — finalização. Não substitui o tools/finish.sh dos Shorts (que segue intacto).
Uso (na pasta do projeto): python3 ../../tools/finish_h.py "Título" [--frames frames] [--mix work/mix.wav] [--crf 20]
Faz, nesta ordem:
  1. legenda completa para o YouTube (out/<slug>.srt): texto do roteiro (work/phrases.json), tempos da voz, números em algarismos;
  2. textos pontuais queimados no vídeo (destaques_h.json → work/destaques.ass): manchete do gancho palavra por palavra,
     capítulos, créditos de fonte, pergunta final e assinatura. Sem legenda permanente palavra por palavra;
  3. master: um ganho linear até −14 LUFS + limitador; master com true peak ≤ −1,5 dBTP (margem para o AAC), confere no MP4 final o teto de −0,9 dBTP;
  4. H.264 1920×1080 30 fps + AAC 192k; 5. QA: preto, congelamento, loudness, true peak, folha 16:9 (1 quadro a cada 10 s)."""
import sys, os, re, json, glob, subprocess, unicodedata
import numpy as np
from PIL import Image

def arg(k, d): return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
TITLE = sys.argv[1]; FR = arg('--frames', 'frames'); MIX = arg('--mix', 'work/mix.wav'); CRF = arg('--crf', '20')
HERE = os.path.dirname(os.path.abspath(__file__)); FONTS = os.path.join(HERE, '..', 'kit', 'fonts')
os.makedirs('out', exist_ok=True)
SLUG = re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', TITLE).encode('ascii', 'ignore').decode().lower()).strip('-')
run = lambda c: subprocess.run(c, check=True, capture_output=True, text=True)

# ---------- 1. SRT ----------
PH = json.load(open('work/phrases.json')); P = PH['phrases']
cfg = json.load(open('destaques_h.json', encoding='utf-8')) if os.path.exists('destaques_h.json') else {}
TROCAS = sorted(cfg.get('srt_trocas', {}).items(), key=lambda kv: -len(kv[0]))
def troca(s):
    for a, b in TROCAS: s = re.sub(r'(?<!\w)' + re.escape(a) + r'(?!\w)', b, s, flags=re.I)
    return s
def ts(t): t = max(0, t); h, r = divmod(int(round(t * 1000)), 3600000); m, r = divmod(r, 60000); s, ms = divmod(r, 1000); return f'{h:02}:{m:02}:{s:02},{ms:03}'
def quebra(txt, lim=42):
    ws, ls, cur = txt.split(), [], ''
    for w in ws:
        if cur and len(cur) + 1 + len(w) > lim: ls.append(cur); cur = w
        else: cur = (cur + ' ' + w).strip()
    if cur: ls.append(cur)
    return ls
cues = []
# junta frases curtas seguidas (mesma respiração) até ~84 caracteres e ≤ 6 s
grp = []
def fecha():
    if not grp: return
    txt = troca(' '.join(p['text'] for p in grp)); ls = quebra(txt); t0, t1 = grp[0]['start'], grp[-1]['end']
    blocos = [ls[i:i + 2] for i in range(0, len(ls), 2)]; tot = sum(len(' '.join(b)) for b in blocos); acc = t0
    for b in blocos:
        d = (t1 - t0) * len(' '.join(b)) / tot; cues.append([acc, acc + d, '\n'.join(b)]); acc += d
    grp.clear()
for p in P:
    cur = ' '.join(g['text'] for g in grp)
    if grp and (len(cur) + len(p['text']) > 84 or p['end'] - grp[0]['start'] > 6 or p['start'] - grp[-1]['end'] > .6
                or (cur.rstrip()[-1:] in '.?!…' and len(cur) >= 22)): fecha()
    grp.append(p)
fecha()
for i in range(len(cues) - 1): cues[i][1] = min(cues[i][1] + .25, cues[i + 1][0] - .02)   # fica um tiquinho na tela
srt = '\n'.join(f'{i + 1}\n{ts(a)} --> {ts(b)}\n{t}\n' for i, (a, b, t) in enumerate(cues))
open(f'out/{SLUG}.srt', 'w', encoding='utf-8').write(srt)
print(f'SRT: {len(cues)} blocos → out/{SLUG}.srt')

# ---------- 2. destaques (ASS) ----------
def at(t): h, r = divmod(t, 3600); m, s = divmod(r, 60); return f'{int(h)}:{int(m):02}:{s:05.2f}'
ST = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Manchete,Luckiest Guy,104,&H00FFFFFF,&H00FFFFFF,&H00261726,&H64000000,0,0,0,0,100,100,2,0,1,8,3,8,60,60,70,1
Style: Capitulo,Lilita One,50,&H00FFFFFF,&H00FFFFFF,&H00261726,&H78000000,0,0,0,0,100,100,1,0,1,5,2,1,70,70,64,1
Style: Fonte,Lilita One,34,&H00FFFFFF,&H00FFFFFF,&H50261726,&H50261726,0,0,0,0,100,100,0,0,3,10,0,9,50,50,46,1
Style: Pergunta,Luckiest Guy,72,&H00FFFFFF,&H00FFFFFF,&H00261726,&H64000000,0,0,0,0,100,100,1,0,1,7,3,8,80,80,70,1
Style: Assinatura,Luckiest Guy,56,&H00FFFFFF,&H00FFFFFF,&H00261726,&H64000000,0,0,0,0,100,100,1,0,1,6,2,3,60,60,50,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
Y = r'{\c&H3AE2FF&}'; WH = r'{\c&HFFFFFF&}'
ev = []
W = json.load(open('work/words.json'))
m = cfg.get('manchete')  # palavras do gancho, uma a uma, sincronizadas com a voz
if m:
    pal = m['texto'].split(); amarelas = set(m.get('amarelo', [])); t_fim = m['ate']
    w0 = [w for w in W if w['start'] < t_fim][:len(pal)]
    for i, w in enumerate(w0):
        a = max(0, w['start'] - .05); b = w0[i + 1]['start'] - .05 if i + 1 < len(w0) else t_fim
        txt = ' '.join(((Y if p in amarelas else WH) + (r'{\alpha&H00&}' if j <= i else r'{\alpha&HFF&}') + p) for j, p in enumerate(pal))
        pop = r'{\fscx118\fscy118\t(0,120,\fscx100\fscy100)}' if i == 0 else ''
        ev.append(f'Dialogue: 2,{at(a)},{at(b)},Manchete,,0,0,0,,{pop}{txt}')
for c in cfg.get('capitulos', []):
    a, b = c['t'], c['t'] + c.get('dur', 3.5)
    ev.append(f'Dialogue: 1,{at(a)},{at(b)},Capitulo,,0,0,0,,{{\\fad(250,400)\\move(40,1016,70,1016)\\an1}}{Y}{c["n"]}  {WH}{c["titulo"]}')
for f in cfg.get('fontes', []):
    ev.append(f'Dialogue: 1,{at(f["t"])},{at(f["t"] + f.get("dur", 4.5))},Fonte,,0,0,0,,{{\\fad(300,400)}}{f["texto"]}')
q = cfg.get('pergunta')
if q:
    nz = lambda x: re.sub(r'[^a-z0-9]', '', ''.join(c for c in unicodedata.normalize('NFKD', x.lower()) if not unicodedata.combining(c)))
    pal = q['texto'].split(); cand = [w for w in W if w['start'] >= q['t'] - .1]; ws, j0 = [], 0
    for p_ in pal:
        j = next(j for j in range(j0, len(cand)) if nz(cand[j]['w']) == nz(p_)); ws.append(cand[j]); j0 = j + 1
    for i, w in enumerate(ws):
        a = max(0, w['start'] - .05); b = ws[i + 1]['start'] - .05 if i + 1 < len(ws) else PH['duration'] + .5
        txt = ' '.join(((Y if p.strip('…?,').upper() in q.get('amarelo', []) else WH) + (r'{\alpha&H00&}' if j <= i else r'{\alpha&HFF&}') + p) for j, p in enumerate(pal))
        ev.append(f'Dialogue: 2,{at(a)},{at(b)},Pergunta,,0,0,0,,{txt}')
if cfg.get('assinatura'):
    a = PH['duration'] - cfg['assinatura']
    ev.append(f'Dialogue: 3,{at(a)},{at(PH["duration"] + 1)},Assinatura,,0,0,0,,{{\\fad(300,0)}}{WH}ACONTECIDOS\\N{Y}DESCONHECIDOS')
open('work/destaques.ass', 'w', encoding='utf-8').write(ST + '\n'.join(ev) + '\n')
print(f'destaques: {len(ev)} eventos → work/destaques.ass')

if '--so-textos' in sys.argv: raise SystemExit(0)
# ---------- 3. master ----------
def medir(path):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1]); tp = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', o)[-1]); return I, tp
I0, _ = medir(MIX); ganho = -14.0 - I0; teto = 0.85
for it in range(4):
    run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', MIX, '-af', f'volume={ganho:.2f}dB,alimiter=limit={teto}:attack=5:release=50:level=false', '-ar', '48000', 'work/master.wav'])
    I, tp = medir('work/master.wav'); print(f'master: ganho {ganho:+.2f} dB, teto {teto} → {I:.1f} LUFS, true peak {tp:.1f} dBTP')
    if tp > -1.5: teto *= 10 ** ((-1.6 - tp) / 20); continue   # margem: o AAC sobe o true peak ~0,1–0,5 dB; o teto final é −0,9 dBTP
    if abs(I + 14) > .3: ganho += -14 - I; continue
    break

# ---------- 4. vídeo ----------
N = len(glob.glob(f'{FR}/f*.jpg'))
vf = f"ass=work/destaques.ass:fontsdir={FONTS}"
run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-framerate', '30', '-i', f'{FR}/f%04d.jpg', '-i', 'work/master.wav', '-map', '0:v:0', '-map', '1:a:0', '-vf', vf,
     '-c:v', 'libx264', '-preset', 'medium', '-crf', CRF, '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '192k', '-shortest',
     '-metadata', f'title={TITLE}', f'out/{SLUG}.mp4'])

# ---------- 5. QA ----------
out = f'out/{SLUG}.mp4'; print('== QA ==')
print(run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,duration', '-of', 'compact', out]).stdout.strip())
o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', out, '-vf', 'freezedetect=n=0.002:d=2,blackdetect=d=0.05:pix_th=0.06', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
fz = re.findall(r'freeze_start: ([\d.]+)', o); bk = re.findall(r'black_start:([\d.]+)', o)
print(f'congelamento > 2 s: {len(fz)} {fz[:10]} · trechos pretos: {len(bk)} {bk[:10]}')
print('loudness final:', re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1], 'LUFS · true peak:', re.findall(r'Peak:\s+(-?[\d.]+) dBFS', o)[-1], 'dBTP')
fs = sorted(glob.glob(f'{FR}/f*.jpg'), key=lambda x: int(re.sub(r'\D', '', os.path.basename(x))))
pretos = [f for f in fs if np.asarray(Image.open(f).reduce(8)).mean() < 8]
print('quadros pretos:', len(pretos), [os.path.basename(p) for p in pretos[:10]])
amostra = fs[::300]; cols, w = 6, 320; h = w * 9 // 16
S = Image.new('RGB', (cols * w, ((len(amostra) + cols - 1) // cols) * h))
for i, f in enumerate(amostra): S.paste(Image.open(f).resize((w, h)), ((i % cols) * w, (i // cols) * h))
S.save('out/qa_sheet.jpg', quality=85)
print(f'out/qa_sheet.jpg ({len(amostra)} quadros, 1 a cada 10 s) · {N} quadros · {os.path.getsize(out) / 1e6:.1f} MB')
print(f'PRONTO: {out}')
