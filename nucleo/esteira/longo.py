"""Vídeo longo: capítulos com um relógio só. Não é outro editor: a esteira faz cada capítulo com as mesmas etapas dos curtos e este arquivo cuida
do que só existe no longo: contrato, hora global em quadros e amostras inteiras, som somado uma vez, emendas, capítulos no arquivo e conferência das fronteiras.

Contrato em esteira/longos/<episodio>.json. Usado pelo motor e, na linha de comando, pelos passos:
  python3 nucleo/esteira/longo.py som      <plano.json> <saida.wav>
  python3 nucleo/esteira/longo.py imagem   <plano.json> <saida.mp4>
  python3 nucleo/esteira/longo.py legendas <plano.json> <timeline_global.json>
  python3 nucleo/esteira/longo.py capitulos <plano.json> <video.mp4> <saida.mp4>
  python3 nucleo/esteira/longo.py fronteiras <plano.json> <imagem.mp4> <som.wav>      0 passa, 1 reprova"""
import json, os, subprocess, sys
from fractions import Fraction as F

SR = 48000
RAIZ_CAMPOS = ['episode_id', 'format', 'aspect_ratio', 'fps', 'resolution', 'channel_profile', 'script_revision', 'chapters', 'common_assets', 'voice_plan', 'caption_tracks', 'mix_profile', 'approvals', 'research_dossier']
CAP_CAMPOS = ['id', 'titulo', 'purpose', 'projeto', 'local_beats', 'shots', 'asset_manifest', 'continuity_in', 'continuity_out', 'transition_policy', 'qa']
TRANSICOES = ('corte', 'respiro', 'fim')
# derivados (ninguém escreve à mão): global_timeline, sound_events, render_chunks, assembly_manifest e, no capítulo, global_start_frame/sample, duration_frames, voice_segments, chunk_ids


def validar(c):
    """Lista de problemas do contrato. Vazia = pode planejar."""
    e = [f'falta {k}' for k in RAIZ_CAMPOS if k not in c]
    if e: return e
    if c['format'] != 'long': e.append('format tem de ser "long"')
    try:
        f = F(c['fps']); w, h = c['resolution']
        if f <= 0: e.append('fps inválido')
        a, b = map(int, c['aspect_ratio'].split(':'))
        if w * b != h * a: e.append(f'{w}x{h} não é {c["aspect_ratio"]}')
        if h > w: e.append('longo é deitado: não esticar nem cortar um vídeo em pé')
    except (ValueError, TypeError, ZeroDivisionError): e.append('fps, resolution ou aspect_ratio ilegível')
    caps = c['chapters']
    if len(caps) < 2: e.append('um longo tem pelo menos dois capítulos')
    ids = [x.get('id') for x in caps]
    if len(set(ids)) != len(ids): e.append('capítulo com id repetido')
    for i, x in enumerate(caps):
        n = x.get('id') or f'capítulo {i + 1}'; e += [f'{n}: falta {k}' for k in CAP_CAMPOS if k not in x]
        t = (x.get('transition_policy') or {}).get('tipo')
        if t not in TRANSICOES: e.append(f'{n}: transição desconhecida: {t}')
        if (t == 'fim') != (i == len(caps) - 1): e.append(f'{n}: só o último capítulo termina em "fim"')
        j = x.get('janela')
        if j is not None and not (len(j) == 2 and 0 <= j[0] < j[1]): e.append(f'{n}: janela inválida')
        if j is not None and not c.get('teste_tecnico'): e.append(f'{n}: trecho de capítulo só vale em teste_tecnico')
    e += continuidade(c); return e


def continuidade(c):
    """O que o capítulo seguinte espera encontrar tem de ser o que o anterior deixou, ou estar declarado como mudança."""
    e = []; L = c.get('chapters', [])
    for a, b in zip(L, L[1:]):
        fim, ini, muda = a.get('continuity_out') or {}, b.get('continuity_in') or {}, set((a.get('transition_policy') or {}).get('muda', []))
        e += [f'{a.get("id")} → {b.get("id")}: "{k}" termina em {fim.get(k, "nada declarado")!r} e o próximo espera {v!r}' for k, v in ini.items() if k not in muda and fim.get(k) != v]
    return e


def amostra(quadro, fps): return int(F(quadro) * SR / F(fps))          # sempre a partir do quadro global: arredonda uma vez, não acumula


def relogio(c, quadros):
    """Hora global de cada capítulo. quadros: {id: quadros do capítulo inteiro}. Devolve lista na ordem, com quadros e amostras inteiros."""
    o, q = [], 0
    for x in c['chapters']:
        a, b = x.get('janela') or (0, quadros[x['id']]); b = min(b, quadros[x['id']])
        if a >= b: raise ValueError(f"{x['id']}: janela {a} a {b} fora do capítulo ({quadros[x['id']]} quadros)")
        o.append(dict(id=x['id'], titulo=x['titulo'], projeto=x['projeto'], de=a, ate=b, inteiro=(a, b) == (0, quadros[x['id']]), global_start_frame=q, duration_frames=b - a, global_start_sample=amostra(q, c['fps']), global_end_sample=amostra(q + b - a, c['fps']), transicao=x['transition_policy'])); q += b - a
    return o


def _ler(p): return json.load(open(p, encoding='utf-8'))
def _wav(p):
    import numpy as np, soundfile as sf
    x, sr = sf.read(p, dtype='float64', always_2d=True)
    if sr != SR: raise SystemExit(f'{p} está em {sr} Hz; o relógio do longo é {SR} Hz')
    return np.repeat(x, 2, 1) if x.shape[1] == 1 else x[:, :2]


def somar(plano, saida):
    """Soma os capítulos na amostra certa. Nada é normalizado aqui: um ganho só, no master, para não apagar a diferença entre um capítulo calmo e um agitado."""
    import numpy as np, soundfile as sf
    C = plano['capitulos']; N = C[-1]['global_end_sample']; y = np.zeros((N, 2))
    for i, x in enumerate(C):
        m = _wav(x['mix']); a = amostra(x['de'], plano['fps']); n = x['global_end_sample'] - x['global_start_sample']; g = m[a:a + n + (SR if x['inteiro'] and i < len(C) - 1 else 0)].copy()   # capítulo inteiro: o rabo do último efeito passa por cima da emenda
        if a > 0: k = min(240, len(g)); g[:k] *= np.linspace(0, 1, k)[:, None]                      # trecho de teste: 5 ms para não estalar
        if not x['inteiro']: k = min(240, len(g)); g[-k:] *= np.linspace(1, 0, k)[:, None]
        s = x['global_start_sample']; g = g[:N - s]; y[s:s + len(g)] += g
    sf.write(saida, y.astype(np.float32), SR, subtype='FLOAT'); print(f'{N} amostras ({N / SR:.3f} s), {len(C)} capítulos, pico {np.abs(y).max():.3f}')


def _ff(*a):
    r = subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', *a], capture_output=True, text=True)
    if r.returncode: raise SystemExit(f'ffmpeg: {r.stderr.strip()[-300:]}')


def emendar(plano, saida):
    """Junta a imagem dos capítulos sem recomprimir."""
    l = saida + '.lista.txt'; open(l, 'w', encoding='utf-8').write(''.join("file '" + x['imagem'].replace("'", "'\\''") + "'\n" for x in plano['capitulos'])); _ff('-f', 'concat', '-safe', '0', '-i', l, '-map', '0:v:0', '-c', 'copy', '-an', saida); os.remove(l)


def linha_global(plano):
    """Falas e palavras de todos os capítulos na hora global. Em trecho de teste, só as falas que cabem inteiras."""
    f = float(F(plano['fps'])); L = []
    for x in plano['capitulos']:
        d = (x['global_start_frame'] - x['de']) / f; t = _ler(x['timeline'])
        for l in t['lines']:
            if l['start'] < x['de'] / f - 1e-6 or l['end'] > x['ate'] / f + 1e-6: continue
            m = lambda v: round(v + d, 4); L.append(dict(l, id=f"{x['id']}_{l['id']}", start=m(l['start']), end=m(l['end']), words=[dict(w, start=m(w['start']), end=m(w['end'])) for w in l['words']]))
    for a, b in zip(L, L[1:]):      # cada fala guarda uma sobrinha no fim; se ela entra na fala seguinte sem encostar em palavra, a legenda sai na hora da próxima
        if a['words'] and b['words'] and a['words'][-1]['end'] <= b['words'][0]['start'] < a['end']: a['end'] = b['words'][0]['start']
    return dict(duration=round(plano['quadros'] / f, 4), lines=L)


def _hora(s): s = int(s); return f'{s // 3600}:{s // 60 % 60:02d}:{s % 60:02d}' if s >= 3600 else f'{s // 60}:{s % 60:02d}'
def lista_de_capitulos(plano): return [f"{_hora(x['global_start_frame'] / float(F(plano['fps'])))} {x['titulo']}" for x in plano['capitulos']]


def marcar(plano, video, saida):
    """Capítulos dentro do MP4 (sem recomprimir) e a lista pronta para a descrição."""
    m = saida + '.meta.txt'; fg = lambda q: int(F(q) * 1000 / F(plano['fps'])); esc = lambda t: ''.join('\\' + c if c in '=;#\\\n' else c for c in t)
    open(m, 'w', encoding='utf-8').write(';FFMETADATA1\n' + ''.join(f"[CHAPTER]\nTIMEBASE=1/1000\nSTART={fg(x['global_start_frame'])}\nEND={fg(x['global_start_frame'] + x['duration_frames'])}\ntitle={esc(x['titulo'])}\n" for x in plano['capitulos']))
    _ff('-i', video, '-f', 'ffmetadata', '-i', m, '-map', '0', '-map_metadata', '1', '-map_chapters', '1', '-c', 'copy', '-movflags', '+faststart', saida); os.remove(m); open(os.path.join(os.path.dirname(saida), 'capitulos.txt'), 'w', encoding='utf-8').write('\n'.join(lista_de_capitulos(plano)) + '\n')


def _pts(video):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', video], capture_output=True, text=True, check=True); return sorted(float(x.strip().strip(',')) for x in r.stdout.split() if x.strip(',') not in ('', 'N/A'))


def fronteiras(plano, video, som):
    """[(código, passou, prova)]. Quadro repetido ou perdido, estalo na emenda, relógio de som e imagem, volume da voz entre capítulos."""
    import numpy as np
    f = float(F(plano['fps'])); p = _pts(video); d = np.diff(p); o = [('QUADROS_DO_LONGO', len(p) == plano['quadros'], f"{len(p)} na imagem, {plano['quadros']} no plano"), ('PASSO_DOS_QUADROS', bool(len(d)) and bool(np.all(np.abs(d - 1 / f) < 1e-3)), f'passo de {d.min():.5f} a {d.max():.5f} s; esperado {1 / f:.5f}')]
    y = _wav(som); N = plano['capitulos'][-1]['global_end_sample']; o.append(('SOM_TEM_O_TAMANHO_DA_IMAGEM', len(y) == N, f'{len(y)} amostras, esperado {N}')); mono = y.mean(1)
    for a, b in zip(plano['capitulos'], plano['capitulos'][1:]):
        n = f"{a['id']} → {b['id']}"; s = b['global_start_sample']; q = b['global_start_frame']; salto = float(np.abs(np.diff(mono[s - 2:s + 3])).max()) if 2 < s < len(mono) - 3 else 0.; perto = np.abs(np.diff(mono[max(0, s - SR // 10):s + SR // 10])); ref = float(np.percentile(perto, 99.5)) if len(perto) else 0.
        o.append(('ESTALO_NA_EMENDA', salto <= max(.02, 3 * ref), f'{n}: salto {salto:.4f}, normal do trecho {ref:.4f}'))
        w, h = 160, 90; r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{max(0, (q - 2) / f):.5f}', '-i', video, '-frames:v', '4', '-vf', f'scale={w}:{h},format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout; g = np.frombuffer(r, np.uint8).reshape(-1, h, w).astype(float); dif = [float(np.abs(x - z).mean()) for x, z in zip(g, g[1:])]
        o.append(('QUADRO_REPETIDO_NA_EMENDA', len(dif) >= 2 and dif[1] > .02, f'{n}: diferença entre o último e o primeiro quadro {dif[1] if len(dif) > 1 else 0:.2f} (0 = igual)'))
    v = []
    for x in plano['capitulos']:
        if not x.get('voz') or not os.path.isfile(x['voz']): continue
        z = _wav(x['voz']).mean(1)[amostra(x['de'], plano['fps']):amostra(x['ate'], plano['fps'])]; k = SR // 20; e = np.sqrt((z[:len(z) // k * k].reshape(-1, k) ** 2).mean(1)); e = e[e > .01]
        if len(e) > 10: v.append((x['id'], 20 * np.log10(np.sqrt((e ** 2).mean()))))
    if len(v) > 1: a, b = min(v, key=lambda t: t[1]), max(v, key=lambda t: t[1]); o.append(('VOZ_MUDA_DE_VOLUME', b[1] - a[1] <= 2.5, f'{a[0]} {a[1]:.1f} dB, {b[0]} {b[1]:.1f} dB; diferença {b[1] - a[1]:.1f} dB, aviso acima de 2,5'))
    return o


AVISO = {'VOZ_MUDA_DE_VOLUME'}


def main(a):
    if len(a) < 3: print(__doc__); return 2
    p = _ler(a[1])
    if a[0] == 'som': somar(p, a[2])
    elif a[0] == 'imagem': emendar(p, a[2])
    elif a[0] == 'legendas': json.dump(linha_global(p), open(a[2], 'w', encoding='utf-8'), ensure_ascii=False)
    elif a[0] == 'capitulos': marcar(p, a[2], a[3])
    elif a[0] == 'fronteiras':
        r = fronteiras(p, a[2], a[3])
        for c, ok, t in r: print(f"[{'PASS' if ok else 'WARNING' if c in AVISO else 'FAIL'}] {c}: {t}")
        return 0 if all(ok or c in AVISO for c, ok, _t in r) else 1
    else: print(__doc__); return 2
    return 0


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
