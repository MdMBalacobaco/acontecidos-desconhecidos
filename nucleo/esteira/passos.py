#!/usr/bin/env python3
"""Passos da esteira que não tinham ferramenta própria. Rodam como programa separado, na raiz da fábrica, e explicam a recusa em um JSON.
  passos.py voz <plano.json> <pasta> [--gerar]            usa a voz guardada; só fala com o serviço se --gerar vier junto
  passos.py tratar <voz.wav> <saida.wav> "<filtro>"        tratamento de voz da própria fábrica, em 48 kHz
  passos.py reduzir <video.mp4> <publicacao|previa>       só mexe na prévia
  passos.py copiar <de> <para> · passos.py hud <legendas.ass> <tudo.ass>
  passos.py trilha <audio.json> <musica.py>                com a trilha aprovada não há música a compor; sem ela, roda a do episódio
  passos.py master <mudo.mp4> <mix.wav> <saida.mp4> <pronto|loudnorm|ganho>     volume final e áudio dentro do vídeo; a imagem é copiada
  passos.py quadros <pasta> <inventario.json> <total> -- <comando do render…>      retoma quadro a quadro; cena mudou, a pasta antiga vai para o lado
  passos.py queimar <pasta de quadros> <arquivo.ass|-> <pasta de fontes> <saida.mp4>
Saída: 0 pronto · 10 recusa explicada em $ESTEIRA_ERRO · 75 falha passageira."""
import json, os, re, subprocess, sys
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, AQUI)


def recusar(codigo, texto, estado='BLOCKED', dica=''):
    p = os.environ.get('ESTEIRA_ERRO'); print(f'✗ {codigo}: {texto}')
    if p: open(p, 'w', encoding='utf-8').write(json.dumps(dict(codigo=codigo, texto=texto, estado=estado, dica=dica), ensure_ascii=False))
    sys.exit(10)


def voz(a):
    from voz import oficina as O
    raiz = os.getcwd(); cfg, lex = O.carregar(raiz); plano = json.load(open(a[0], encoding='utf-8')); os.makedirs(a[1], exist_ok=True)
    if not cfg or cfg.get('modo') == 'anterior': recusar('VOZ_DESLIGADA', 'a direção vocal desta fábrica está desligada')
    perfil = cfg['perfis'].get(plano.get('voice_profile_id'))
    if not perfil or not perfil.get('aprovado'): recusar('VOZ_NAO_APROVADA', f"o perfil {plano.get('voice_profile_id')} não é uma voz aprovada deste canal", dica='use o perfil aprovado; a esteira nunca troca de voz')
    cache = os.path.join(raiz, cfg.get('cache', 'vozes_cache')); ok, rec = O.situacao(plano, cfg, lex, raiz)
    if not ok:
        if rec.startswith('PARADO por cota'): recusar('SEM_COTA_DE_VOZ', rec, 'WAITING_QUOTA', 'nada foi trocado; retome depois da hora indicada')
        if rec.startswith('PARADO'): recusar('VOZ_PARADA', rec, 'WAITING_HUMAN')
        if '--gerar' not in a: recusar('VOZ_NOVA', 'este texto ainda não tem voz; gerar gasta 1 pedido da cota gratuita', 'WAITING_HUMAN', 'rode de novo com --gerar-voz para permitir')
        m = perfil.get('modelo'); orc = O.Orcamento(os.path.join(raiz, cfg.get('registro_cota', 'logs/cota_voz.json')), cfg.get('teto_diario', {}))
        if m in orc.tetos and orc.usado(m) >= orc.tetos[m]: recusar('SEM_COTA_DE_VOZ', f'o limite de hoje ({orc.tetos[m]} pedidos) já foi usado', 'WAITING_QUOTA', 'a conta vira à meia-noite da Califórnia')
        r = subprocess.run([sys.executable, os.path.join(AQUI, 'tools', 'voz.py'), 'gerar', a[0]])
        if r.returncode == 3: recusar('SEM_COTA_DE_VOZ', O.situacao(plano, cfg, lex, raiz)[1], 'WAITING_QUOTA')
        if r.returncode: recusar('VOZ_INFIEL', 'a voz gerada não bate com o texto ou tem defeito', 'WAITING_HUMAN', 'ouça, rejeite com voz.py rejeitar e gere outra')
    wav = os.path.join(cache, O.gerar(plano, perfil, lex, cache, simular=True)['chave'] + '.wav')
    try: r = subprocess.run([sys.executable, os.path.join(AQUI, 'tools', 'voz.py'), 'montar', a[0], wav, a[1]], capture_output=True, text=True)
    except OSError as e: recusar('FERRAMENTA_FALTANDO', str(e))
    print(r.stdout[-800:], r.stderr[-800:])
    if r.returncode: recusar('RELOGIO_FALHOU', (r.stderr.strip().splitlines() or ['o montador da voz parou'])[-1], dica='confira VOZ_ASR (pasta do reconhecedor de fala)')


def _ff(*a):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', *a], capture_output=True, text=True)
    if r.returncode: recusar('FFMPEG', r.stderr.strip()[-300:], 'FAILED_FINAL')
    return r.stderr


def medir(p):
    e = _ff('-i', p, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'); e = e[e.rindex('Summary:'):]
    return float(re.search(r'I:\s+(-?[\d.]+|-inf) LUFS', e)[1]), float(re.search(r'Peak:\s+(-?[\d.]+|-inf) dBFS', e)[1])


def tratar(a): _ff('-i', a[0], '-af', a[2], '-ar', '48000', '-c:a', 'pcm_s16le', '-bitexact', a[1])
def reduzir(a):
    if a[1] == 'previa': _ff('-i', a[0], '-vf', 'scale=720:1280:flags=lanczos', '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', a[0] + '.r.mp4'); os.replace(a[0] + '.r.mp4', a[0])
def copiar(a): __import__('shutil').copyfile(a[0], a[1])



def trilha(a):
    with open(a[0], encoding='utf-8') as f: q = json.load(f).get('trilha'); ap = q == 'aprovada'
    if q == 'nenhuma': print('sem trilha, por escolha declarada no audio.json'); return
    if ap: print('trilha aprovada do canal: nada a compor'); return
    if not os.path.exists(a[1]): recusar('TRILHA_FALTANDO', f'o episódio não usa a trilha aprovada e não tem {os.path.basename(a[1])}', dica='ponha "trilha": "aprovada" no audio.json, ou "nenhuma" para ficar sem música')
    r = subprocess.run([sys.executable, a[1]]); r.returncode and sys.exit(r.returncode)


def hud(a):
    """Legenda + placares do episódio (hud.py, quando existe), na pasta do projeto."""
    if os.path.exists('hud.py'): r = subprocess.run([sys.executable, 'hud.py']); r.returncode and sys.exit(r.returncode)
    open(a[1], 'w', encoding='utf-8').write(open(a[0], encoding='utf-8').read() + (open('work/hud.ass', encoding='utf-8').read() if os.path.exists('hud.py') else ''))


def master(a):
    video, mix, saida, modo = a[:4]; folga = 0.; tmp = saida + '.parte.mp4'
    for _ in range(4):
        if modo == 'pronto': f = f'volume={-folga:.2f}dB'
        elif modo == 'ganho': f = f'volume={-14 - medir(mix)[0]:.2f}dB,alimiter=limit={10 ** ((-1 - folga) / 20):.4f}:attack=5:release=50:level=false'
        elif modo == 'loudnorm':
            alvo = f'I=-14:TP={-1.5 - folga:.2f}:LRA=11'; e = _ff('-i', mix, '-af', f'loudnorm={alvo}:print_format=json', '-f', 'null', '-'); j = json.loads(e[e.rindex('{'):e.rindex('}') + 1])
            f = f"loudnorm={alvo}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
        else: recusar('CONFIG', f'jeito de masterizar desconhecido: {modo}')
        _ff('-i', video, '-i', mix, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-af', f + ',aresample=48000', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-map_metadata', '-1', '-fflags', '+bitexact', '-movflags', '+faststart', '-shortest', tmp)
        i, pk = medir(tmp); print(f'{i} LUFS, pico {pk} dBTP, folga {folga:.2f} dB')
        if pk <= -1: break
        folga += pk + 1.2
    os.replace(tmp, saida)


def _inteiro(p):
    with open(p, 'rb') as f: f.seek(0, 2); n = f.tell(); f.seek(max(0, n - 2)); return n > 500 and f.read() == b'\xff\xd9'


def quadros(a):
    from esteira import contrato as C, loja as L
    d, inv, total = a[0], a[1], int(a[2]); cmd = a[a.index('--') + 1:]; k = os.environ.get('ESTEIRA_CHAVE', ''); marca = os.path.join(d, '.chave')
    if os.path.isdir(d) and os.listdir(d) and (not os.path.exists(marca) or open(marca).read() != k): os.replace(d, f'{d.rstrip("/")}_antes_{int(__import__("time").time())}')     # nunca mistura quadro de duas versões
    os.makedirs(d, exist_ok=True); open(marca, 'w').write(k); F = lambda: sorted(x for x in os.listdir(d) if re.fullmatch(r'f\d+\.jpg', x))
    for x in F():
        if not _inteiro(os.path.join(d, x)): os.remove(os.path.join(d, x))        # quadro cortado no meio de uma queda
    r = subprocess.run(cmd, env=dict(os.environ, RESUME='1')) if len(F()) < total else None; L_ = F()
    if r is not None and r.returncode: sys.exit(r.returncode)
    if len(L_) != total: recusar('QUADROS_FALTANDO', f'{len(L_)} de {total} quadros', 'FAILED_RETRYABLE')
    L.gravar(inv, dict(quadros=total, sha256={x: C.sha_arquivo(os.path.join(d, x)) for x in L_}))


def queimar(a):
    q, ass, fontes, saida = a[:4]; vf = [] if ass == '-' else ['-vf', f'ass={ass}:fontsdir={fontes}']
    _ff('-framerate', '30', '-i', os.path.join(q, 'f%04d.jpg'), *vf, '-an', '-c:v', 'libx264', '-preset', os.environ.get('ESTEIRA_PRESET', 'slow'), '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', saida + '.parte.mp4'); os.replace(saida + '.parte.mp4', saida)


if __name__ == '__main__':
    if len(sys.argv) < 4 or sys.argv[1] not in ('voz', 'tratar', 'reduzir', 'copiar', 'hud', 'trilha', 'master', 'quadros', 'queimar'): print(__doc__); sys.exit(2)
    globals()[sys.argv[1]](sys.argv[2:])
