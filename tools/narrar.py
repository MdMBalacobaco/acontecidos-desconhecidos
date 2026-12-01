"""Narração Gemini TTS para a fábrica de desenhos (reaproveitada de fisica-sj/tools/tts_gemini.py).

Uso:  python3 tools/narrar.py projetos/<ep>              (1 requisição, fica em cache)
      python3 tools/narrar.py projetos/<ep> --simular    (mostra prompt e cota, NÃO chama a API)
      python3 tools/narrar.py --cota
Opções: --sem_conferencia · --forcar (ignora o teto diário do canal)

Regras de cota (documentacao/COTA_GEMINI.md do fisica-sj, valem para os 4 canais):
- 1 requisição de voz por vídeo, cache por hash (texto + voz + modelo + estilo): refazer imagem/som nunca gasta cota.
- Este canal usa por padrão o modelo gemini-3.8-flash-tts, que tem cota PRÓPRIA (não disputa com os outros 3 canais,
  que usam o gemini-2.5-flash-preview-tts). Reservas: gemini-3.1-flash-tts-preview, gemini-2.5-flash-preview-tts.
- Teto diário deste canal: 1 voz + 1 conferência (DESENHO_COTA_VOZ_DIA / DESENHO_COTA_CONFERENCIA_DIA).
- 429 de cota diária não é repetido: tenta o próximo modelo reserva uma vez; se acabar, para sem gastar.
- Chave: variável GEMINI_API_KEY (já existe no ambiente Default), /root/.fsj_gemini_key, ou segredo do proxy.
Saída: <ep>/voice/voice.wav (24 kHz mono, sem tratamento — a voz nunca é editada depois) + voice/conferencia.txt
"""
import sys, os, json, io, re, time, base64, hashlib, difflib, unicodedata, urllib.request, urllib.error
from datetime import datetime
from zoneinfo import ZoneInfo
import numpy as np, soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]; FLAGS = {a for a in sys.argv[1:] if a.startswith('--')}
LEDGER = os.path.join(ROOT, 'logs', 'cota_gemini.json')
BUDGET = {'tts': int(os.environ.get('DESENHO_COTA_VOZ_DIA', 1)), 'transcricao': int(os.environ.get('DESENHO_COTA_CONFERENCIA_DIA', 1))}
SR = 24000

def today(): return datetime.now(ZoneInfo('America/Los_Angeles')).strftime('%Y-%m-%d')
def ledger(): return json.load(open(LEDGER)) if os.path.exists(LEDGER) else {}
def used(kind): return sum(v for k, v in ledger().get(today(), {}).items() if k.startswith(kind + ':'))
def spend(kind, model):
    d = ledger(); day = d.setdefault(today(), {}); k = f'{kind}:{model}'; day[k] = day.get(k, 0) + 1
    d = {k2: d[k2] for k2 in sorted(d)[-10:]}
    os.makedirs(os.path.dirname(LEDGER), exist_ok=True); json.dump(d, open(LEDGER, 'w'), indent=1)
def show_quota():
    print(f'Cota Gemini do canal de desenho em {today()} (horário do Pacífico):')
    for k in BUDGET: print(f'  {k}: {used(k)}/{BUDGET[k]}')
if '--cota' in FLAGS: show_quota(); sys.exit(0)

proj = os.path.abspath(ARGS[0]); text = open(os.path.join(proj, 'script.txt')).read().strip()
cfgp = os.path.join(proj, 'narracao.json'); cfg = json.load(open(cfgp)) if os.path.exists(cfgp) else {}
VOICE = cfg.get('voz', 'Orus')
MODELS = cfg.get('modelos', ['gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'])
STYLE = cfg.get('estilo', 'Em português do Brasil, narrador de documentário caloroso e grave, contando um fato absurdo '
                'com seriedade total e um sorriso escondido na voz; tom único e constante do começo ao fim; '
                'ritmo ágil de vídeo curto; pausa natural e curta no fim de cada frase')
KEY = os.environ.get('GEMINI_API_KEY') or (open('/root/.fsj_gemini_key').read().strip() if os.path.exists('/root/.fsj_gemini_key') else 'chave-no-ambiente')
vdir = os.path.join(proj, 'voice'); cache = os.path.join(vdir, 'cache'); os.makedirs(cache, exist_ok=True)

class Quota(Exception): pass
def call(model, body, kind):
    if used(kind) >= BUDGET[kind] and '--forcar' not in FLAGS:
        raise Quota(f'teto diário do canal para {kind} atingido ({used(kind)}/{BUDGET[kind]}); use o cache, espere a virada ou --forcar')
    for k in range(3):
        req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
                                     data=json.dumps(body).encode(), headers={'Content-Type': 'application/json', 'x-goog-api-key': KEY})
        try:
            r = json.load(urllib.request.urlopen(req, timeout=400)); spend(kind, model); return r
        except urllib.error.HTTPError as e:
            msg = e.read()[:600].decode(errors='ignore')
            if e.code == 429:
                if 'PerDay' in msg or 'per day' in msg.lower() or k == 2: raise Quota(f'{model}: cota do Google esgotada (429)')
                print('  429 por minuto, nova tentativa em 60 s'); time.sleep(60); continue
            if e.code in (500, 502, 503, 504) and k < 2: time.sleep(20 * (k + 1)); continue
            if e.code == 404: raise Quota(f'{model}: modelo indisponível nesta chave (404)')
            raise RuntimeError(f'{e.code} {msg[:300]}')

def synth(prompt):
    body = {'contents': [{'parts': [{'text': prompt}]}], 'generationConfig': {'responseModalities': ['AUDIO'],
            'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': VOICE}}}}}
    last = None
    for m in MODELS:
        try:
            d = call(m, body, 'tts')['candidates'][0]['content']['parts'][0]['inlineData']; break
        except Quota as e:
            last = e; print(f'  {e}')
            if 'teto diário' in str(e): raise
    else: raise last
    raw = base64.b64decode(d['data'])
    if raw[:4] == b'RIFF': a, sr = sf.read(io.BytesIO(raw))
    else:
        sr = int(re.search(r'rate=(\d+)', d['mimeType']).group(1)) if 'rate=' in d['mimeType'] else 24000
        a = np.frombuffer(raw, '<i2').astype(np.float32) / 32768
    if a.ndim > 1: a = a.mean(1)
    if sr != SR: a = np.interp(np.arange(0, len(a), sr / SR), np.arange(len(a)), a)
    return a.astype(np.float32), m

def trim(a, thr=.01):
    w = int(.01 * SR); e = np.array([np.sqrt(np.mean(a[i:i + w] ** 2)) for i in range(0, max(1, len(a) - w), w)])
    idx = np.where(e > thr)[0]
    return a if not len(idx) else a[max(0, idx[0] * w - int(.04 * SR)): min(len(a), idx[-1] * w + w + int(.25 * SR))]

def norm(s):
    s = unicodedata.normalize('NFKD', s.lower()); s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-z ]', ' ', s).split()

prompt = f'{STYLE}. Leia em voz alta exatamente o texto abaixo, sem acrescentar nada:\n\n{text}'
h = hashlib.sha1(f'{VOICE}|{"|".join(MODELS)}|{prompt}'.encode()).hexdigest()[:16]
cf = os.path.join(cache, f'voz_{h}.wav')
if '--simular' in FLAGS:
    n = len(text.split())
    print(f'SIMULAÇÃO — nenhuma requisição.\nvoz {VOICE} · modelos {MODELS}\nem cache: {"SIM (custo 0)" if os.path.exists(cf) else "não (1 requisição de voz + 1 de conferência)"}'
          f'\n{n} palavras ≈ {n / 3.3:.0f} s\n\nPROMPT:\n{prompt}\n'); show_quota(); sys.exit(0)
try:
    if os.path.exists(cf): a, _ = sf.read(cf, dtype='float32'); model = open(cf + '.model').read(); print('voz em cache — 0 requisições')
    else:
        a, model = synth(prompt); a = trim(a); sf.write(cf, a, SR); open(cf + '.model', 'w').write(model)
except Quota as e: print(f'PARADO SEM GASTAR: {e}'); sys.exit(2)
# --- trava de segurança: alguns modelos (ex.: gemini-3.8-flash-tts) LEEM a instrução de estilo em voz alta.
# O ASR local (tools/asr_palavras.py, sem cota) acha onde o roteiro começa e corta o que vier antes.
sf.write(os.path.join(vdir, 'voice_bruta.wav'), a, SR)
try:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import asr_palavras
    HW = [w for w in asr_palavras.words(os.path.join(vdir, 'voice_bruta.wav')) if norm(re.sub(r'\d+', ' ', w['w']))]
    hn = [norm(re.sub(r'\d+', ' ', w['w']))[0] for w in HW]
    sn = norm(text)[:12]
    rat = lambda i: difflib.SequenceMatcher(None, hn[i:i + 12], sn).ratio()
    best = max(range(len(hn)), key=rat) if hn else 0
    for j in range(best, min(len(hn), best + 8)):  # encosta no primeiro termo do roteiro
        if hn[j] == sn[0] and rat(j) > .5: best = j; break
    if best > 0 and rat(best) > .5:
        cut = max(0, HW[best]['start'] - .06); a = a[int(cut * SR):]
        print(f'  AVISO: o modelo leu {cut:.1f} s de instrução antes do roteiro — cortado automaticamente')
        sf.write(os.path.join(vdir, 'voice_bruta.wav'), a, SR)
    heard_local = ' '.join(w['w'] for w in HW[best:])
    sc = difflib.SequenceMatcher(None, norm(text), norm(heard_local)).ratio()
    print(f'  conferência local (Parakeet): {sc:.2f}')
    open(os.path.join(vdir, 'conferencia_local.txt'), 'w').write(f'similaridade {sc:.3f}\n{heard_local}\n')
except Exception as e: print(f'  conferência local indisponível ({e}); confira a voz com tools/asr_palavras.py')
TEMPO = float(cfg.get('tempo', 1.0))  # acelera sem mudar o tom (rubberband), como o fisica-sj; faz parte da GERAÇÃO
if abs(TEMPO - 1) > .005:
    import subprocess
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', os.path.join(vdir, 'voice_bruta.wav'), '-af',
                    f'rubberband=tempo={TEMPO:.4f}:pitch=1:formant=preserved:pitchq=quality', '-ar', str(SR), os.path.join(vdir, 'voice.wav')], check=True)
    a, _ = sf.read(os.path.join(vdir, 'voice.wav'), dtype='float32')
else: sf.write(os.path.join(vdir, 'voice.wav'), a, SR)
PAUSA = float(cfg.get('pausa_max', 0))  # encurta silêncios longos entre frases (regra "sem pausas longas"); a fala não muda
if PAUSA > 0:
    j = int(.01 * SR); db = 20 * np.log10(np.sqrt(np.mean(a[:len(a) // j * j].reshape(-1, j) ** 2, 1)) + 1e-9)
    quiet = db < cfg.get('pausa_db', -38); keep = np.ones(len(a), bool); i = 0; cortado = 0.
    while i < len(quiet):
        if quiet[i]:
            k = i
            while k < len(quiet) and quiet[k]: k += 1
            if i > 0 and k < len(quiet) and (k - i) * .01 > PAUSA:  # só pausas no meio (início/fim intactos)
                meio = PAUSA / 2; a0 = int((i * .01 + meio) * SR); a1 = int((k * .01 - meio) * SR)
                keep[a0:a1] = False; cortado += (a1 - a0) / SR
            i = k
        else: i += 1
    a = a[keep]; sf.write(os.path.join(vdir, 'voice.wav'), a, SR)
    print(f'  pausas acima de {PAUSA:.2f} s encurtadas: −{cortado:.1f} s')
CAUDA = float(cfg.get('cauda', 0))  # silêncio no fim (assinatura/CTA visual); não altera a fala
if CAUDA > 0: a = np.concatenate([a, np.zeros(int(CAUDA * SR), np.float32)]); sf.write(os.path.join(vdir, 'voice.wav'), a, SR)
print(f'voz: {len(a) / SR:.2f} s · {VOICE} / {model} · tempo ×{TEMPO} · cauda {CAUDA:.1f} s')
tf = cf[:-4] + '_conferencia.txt'
if os.path.exists(tf): heard = open(tf).read()
elif '--sem_conferencia' in FLAGS: heard = None
else:
    buf = io.BytesIO(); sf.write(buf, a, SR, format='WAV')
    try:
        r = call('gemini-3.5-transcribe', {'contents': [{'parts': [{'inline_data': {'mime_type': 'audio/wav', 'data': base64.b64encode(buf.getvalue()).decode()}},
                                                                   {'text': 'Transcreva exatamente o que é falado, em português.'}]}]}, 'transcricao')
        heard = r['candidates'][0]['content']['parts'][0]['text'].strip(); open(tf, 'w').write(heard)
    except Exception as e: print(f'conferência pulada: {e}'); heard = None
if heard:
    sc = difflib.SequenceMatcher(None, norm(text), norm(heard)).ratio()
    open(os.path.join(vdir, 'conferencia.txt'), 'w').write(f'similaridade {sc:.3f}\n{heard}\n')
    print(f'conferência: {sc:.2f}  ouvido: {heard[:300]}')
json.dump({'voz': VOICE, 'modelo': model, 'tempo': TEMPO, 'duracao': round(len(a) / SR, 3)}, open(os.path.join(vdir, 'voice.json'), 'w'), indent=1)
show_quota()
