"""Portões de qualidade. Cada um devolve achados com código, gravidade, prova e conserto. Ferramenta que quebra vira BLOCKER: silêncio nunca conta como aprovado."""
import importlib.util, json, os, re, shutil, subprocess, sys, unicodedata
from . import contrato as C, loja

NUCLEO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEGREDO = re.compile(r'(?<![A-Za-z0-9/+_-])(AIza[\w-]{35}|ya29\.[\w.-]{20,}|1//0[\w-]{30,}|gh[pousr]_\w{30,}|EAA[A-Za-z0-9]{40,}|sk-[A-Za-z0-9_-]{24,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)|[?&](?:X-Amz-Signature|sig|signature|access_token)=[\w%.-]{12,}', re.I)
PRIVADO = re.compile(r'\b(retenç(?:ão|ao)|averageView\w+|estimatedMinutesWatched|subscribersGained|inscritos_ganhos|pct_media)\b|[\w.+-]+@[\w-]+\.(?:com|br|net|org)\b', re.I)


def ocultar(t): return SEGREDO.sub('[oculto]', t)


class Ficha:
    """Junta os achados de um portão."""
    def __init__(s, j, etapa): s.j, s.etapa, s.L = j, etapa, []
    def por(s, codigo, grave, passou, prova='', dica=''):
        s.L.append(dict(code=codigo, severity=grave, status='PASS' if passou else 'FAIL', stage=s.etapa, evidence=ocultar(str(prova))[:600], fix_hint='' if passou else dica, channel=s.j['channel'], episode=s.j['episode_id'], timestamp=loja.agora(), policy_version=C.POLITICA)); return passou
    def barra(s, c, p, prova='', dica=''): return s.por(c, 'BLOCKER', p, prova, dica)
    def avisa(s, c, p, prova='', dica=''): return s.por(c, 'WARNING', p, prova, dica)


def passar(nome, j, etapa, f, *a):
    """Roda um portão. Exceção, saída estranha ou portão que não olhou nada bloqueiam."""
    F = Ficha(j, etapa)
    try:
        f(F, *a)
        if not F.L: F.barra('QA_NAO_CONFERIU', False, f'o portão {nome} terminou sem conferir nada', 'veja o registro da etapa')
    except C.Erro as e: F.barra(e.codigo, False, str(e), e.dica)
    except (Exception, SystemExit) as e: F.barra('QA_QUEBROU', False, f'{nome}: {type(e).__name__}: {e}', 'conserte a ferramenta e rode de novo; enquanto isso, nada passa')
    return F.L


def barrados(L): return [x for x in L if x['severity'] == 'BLOCKER' and x['status'] != 'PASS']
def so_palavras(t): return re.sub(r'[^a-z0-9 ]', '', ''.join(c for c in unicodedata.normalize('NFKD', t.lower().replace('-', ' ')) if not unicodedata.combining(c))).split()


def _tool(n):
    s = importlib.util.spec_from_file_location('esteira_' + n, os.path.join(NUCLEO, 'tools', n + '.py')); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
def _rodar(a, **k): return subprocess.run(a, capture_output=True, text=True, timeout=k.pop('timeout', 300), **k)
def _py(raiz, py, ferr, *a): return _rodar([py, os.path.join(NUCLEO, 'tools', ferr), *a], cwd=raiz)


# --- antes de gastar qualquer coisa
def editorial(F, raiz, ep, plano):
    from editorial import decisoes as DC
    E = _tool('editorial'); C.ident(ep['roteiro'])
    try: p = E.achar_roteiro(raiz, ep['roteiro'])
    except SystemExit: raise C.Erro('ROTEIRO_NAO_EXISTE', f'não achei o roteiro {ep["roteiro"]}', dica='escreva o roteiro ou corrija o nome na ficha')
    r = json.load(open(p, encoding='utf-8')); falta = E.pendencias(raiz, r)
    for x in falta: m = re.match(r'([A-Z_]{6,}): (.*)', x); F.barra(m[1] if m else 'ROTEIRO_COM_PENDENCIA', False, m[2] if m else x, 'decida no painel ou com editorial.py decidir')
    F.barra('TEXTO_APROVADO', not falta, f'{ep["roteiro"]} versão {DC.sha_roteiro(r)[:12]}')
    a, v = so_palavras(' '.join(x['fala'] for x in r['linhas'])), so_palavras(' '.join(x.get('spoken_text', '') for x in plano['beats'])); dif = next((i for i, (x, y) in enumerate(zip(a, v)) if x != y), min(len(a), len(v)))
    F.barra('TEXTO_DA_VOZ', a == v, 'a voz diz o texto aprovado, palavra por palavra' if a == v else f'texto aprovado: …{" ".join(a[max(0, dif - 3):dif + 4])}… | plano da voz: …{" ".join(v[max(0, dif - 3):dif + 4])}…', 'refaça o plano de voz a partir do roteiro aprovado')
    return DC.sha_roteiro(r)


def disco_do_episodio(raiz, ep, cfg):
    """Um longo guarda pedaços, capítulos, montagem e final ao mesmo tempo: o mínimo cresce com a duração (longo.disco_mb_por_s, medido)."""
    m = cfg.get('disco_min_mb', 1500); p = os.path.join(raiz, ep.get('longo') or '-')
    if not os.path.isfile(p): return m
    with open(p, encoding='utf-8') as f: c = json.load(f)
    seg = sum((x['janela'][1] - x['janela'][0]) / 30 if x.get('janela') else x.get('duracao_alvo_s', 0) for x in c.get('chapters', [])); return max(m, round(seg * cfg.get('longo', {}).get('disco_mb_por_s', 34)))


def producao(F, raiz, ep, cfg, py, livre_mb=None):
    for x in cfg.get('ferramentas', ['ffmpeg', 'ffprobe', 'node']): F.barra('FERRAMENTA_FALTANDO', bool(shutil.which(x)), x, f'instale {x}')
    mods = cfg.get('modulos_python', []); r = _rodar([py, '-c', '\n'.join(f'import {m}' for m in mods) or 'pass']); F.barra('PYTHON_INCOMPLETO', r.returncode == 0, py if r.returncode == 0 else r.stderr.strip()[-160:], 'aponte ESTEIRA_PY para o Python que tem: ' + ', '.join(mods))
    if cfg.get('precisa_asr', True): p = os.environ.get('VOZ_ASR', ''); F.barra('SEM_RECONHECEDOR', os.path.isdir(p), p and 'modelo local encontrado' or 'VOZ_ASR vazio', 'aponte VOZ_ASR para a pasta do modelo de fala')
    mb = shutil.disk_usage(raiz).free // 2**20 if livre_mb is None else livre_mb; quer = disco_do_episodio(raiz, ep, cfg); F.barra('DISCO_CHEIO', mb >= quer, f'{mb} MB livres; preciso de {quer}', 'libere espaço; apagar .esteira/cache é seguro, só custa refazer')
    canal = json.load(open(os.path.join(raiz, 'canal.json'), encoding='utf-8')); fm = (canal.get('formatos') or {}).get(ep.get('formato')); F.barra('FORMATO_DESCONHECIDO', fm is not None or ep.get('formato') == 'legado_de_teste', ep.get('formato'), 'use um formato do canal.json')
    F.barra('CANAL_TROCADO', canal['canal'] == ep['canal'] == cfg['canal'], f"fábrica {canal['canal']}, episódio {ep['canal']}", 'o episódio foi posto na fábrica errada')
    r = _py(raiz, py, 'som.py', 'acervo'); m = re.search(r'(\d+) sons liberados', r.stdout); F.barra('ACERVO_DE_SOM', r.returncode == 0 and bool(m) and int(m[1]) > 0, r.stdout.strip().splitlines()[0] if r.stdout.strip() else r.stderr[-160:], 'rode som.py acervo e veja a ficha recusada')


def rascunho(F, raiz, projetos):
    """Encenação gerada do storyboard ajuda a escolher; não vira vídeo final. Barra antes da voz e da imagem, enquanto houver marca de rascunho ou peça provisória."""
    for pr in projetos:
        p = os.path.join(raiz, pr, 'direcao.json'); d = json.load(open(p, encoding='utf-8')) if os.path.isfile(p) else {}; falta = [x.get('nome', '?') if isinstance(x, dict) else str(x) for x in d.get('provisorios') or []]; c = os.path.join(raiz, pr, 'scene.js')
        cena = os.path.isfile(c) and bool(re.search(r'rascunho\.js', open(c, encoding='utf-8').read())); preso = d.get('status') == 'rascunho_tecnico' or d.get('promovivel') is False or bool(falta) or cena or '"?"' in json.dumps(d)
        F.barra('RASCUNHO_TECNICO', not preso, f'{pr}: ' + ('cena própria, sem peça provisória' if not preso else 'ainda é rascunho' + (f"; falta fazer: {', '.join(falta[:8])}" if falta else '') + ('; a cena é a genérica do rascunho' if cena else '') + ('; há campo com "?" para dirigir' if '"?"' in json.dumps(d) else '')), 'faça a cena de verdade com as peças que faltam e tire a marca de rascunho do direcao.json')


def licencas(F, raiz, py, usados):
    """usados: asset_ids que o episódio pede. Som sem ficha, com hash trocado ou proibido neste repositório não entra."""
    sys.path.insert(0, NUCLEO)
    from som import acervo as A
    ac = A.Acervo(raiz, os.path.exists(os.path.join(raiz, 'som', 'PUBLICO')))
    for u in usados: F.barra('LICENCA_DESCONHECIDA', u in ac.por_id, u if u in ac.por_id else f"{u}: {'; '.join(ac.recusados.get(u, ['sem ficha de licença']))}", 'troque por um som liberado ou complete a ficha')
    if not usados: F.por('LICENCA_DESCONHECIDA', 'INFO', True, 'este episódio não pede som por ficha')


# --- depois de cada etapa
def voz(F, relogio, plano, wav):
    R = json.load(open(relogio, encoding='utf-8')); f = R.get('fidelidade') or {}; F.barra('VOZ_INFIEL', f.get('wer', 1) <= .15, f"diferença entre texto e fala: {f.get('wer')}", 'ouça e gere outra')
    if f.get('nao_ouvidas') or f.get('a_mais'): F.avisa('VOZ_PARA_OUVIR', False, f"não ouvidas {f.get('nao_ouvidas')}, a mais {f.get('a_mais')}", 'o reconhecedor erra; confira de ouvido')
    n = len(so_palavras(' '.join(b.get('spoken_text', '') for b in plano['beats']))); k = len(so_palavras(' '.join(w['w'] for w in R['palavras']))); F.barra('RELOGIO_INCOMPLETO', n == k, f'{k} palavras com tempo, {n} no texto')
    t = [w['t0'] for w in R['palavras']]; F.barra('RELOGIO_FORA_DE_ORDEM', t == sorted(t) and R['palavras'][-1]['t1'] <= R['duracao'] + .05, f"{R['duracao']} s"); F.barra('VOZ_VAZIA', os.path.getsize(wav) > 48000, f'{os.path.getsize(wav)} bytes')


def sonda(p): 
    r = _rodar(['ffprobe', '-v', 'error', '-count_packets', '-show_streams', '-show_format', '-of', 'json', p]); C.exigir(r.returncode == 0 and r.stdout.strip(), 'ARQUIVO_ILEGIVEL', r.stderr.strip()[-200:] or p); return json.loads(r.stdout)


def imagem(F, video, fmt, quadros, py):
    s = next(x for x in sonda(video)['streams'] if x['codec_type'] == 'video'); q = C.FORMATOS[fmt]; F.barra('TAMANHO_DA_IMAGEM', (s['width'], s['height']) == (q['largura'], q['altura']), f"{s['width']}x{s['height']}, pedido {q['largura']}x{q['altura']}")
    F.barra('QUADROS_POR_SEGUNDO', s['r_frame_rate'] == f"{q['fps']}/1", s['r_frame_rate']); n = int(s['nb_read_packets']); F.barra('QUADROS_FALTANDO', abs(n - quadros) <= 1, f'{n} quadros na imagem, {quadros} na linha do tempo', 'a imagem é de outra versão da voz: renderize de novo')
    r = _rodar([py, os.path.join(NUCLEO, 'tools', 'quadros.py'), video]); F.barra('QUADRO_ESTRAGADO', r.returncode == 0 and '[PASS]' in r.stdout, (r.stdout or r.stderr).strip()[-240:], 'renderize o trecho de novo')


def master(F, video, fmt, dur):
    d = sonda(video); q = C.FORMATOS[fmt]; v = [x for x in d['streams'] if x['codec_type'] == 'video']; a = [x for x in d['streams'] if x['codec_type'] == 'audio']
    if not F.barra('FALTA_FAIXA', len(v) == 1 and len(a) == 1, f'{len(v)} imagem, {len(a)} áudio'): return
    v, a = v[0], a[0]; F.barra('CODEC', (v['codec_name'], v['pix_fmt'], a['codec_name'], a['sample_rate']) == ('h264', 'yuv420p', 'aac', '48000'), f"{v['codec_name']} {v['pix_fmt']} {a['codec_name']} {a['sample_rate']}"); F.barra('TAMANHO_DA_IMAGEM', (v['width'], v['height']) == (q['largura'], q['altura']), f"{v['width']}x{v['height']}")
    tv, ta = float(v['duration']), float(a['duration']); F.barra('SOM_E_IMAGEM_DESENCONTRADOS', abs(tv - ta) <= .1 and abs(float(v.get('start_time', 0)) - float(a.get('start_time', 0))) <= .05, f'imagem {tv:.2f} s, som {ta:.2f} s'); F.barra('DURACAO', abs(tv - dur) <= .15, f'{tv:.2f} s; a linha do tempo tem {dur:.2f} s', 'o arquivo foi cortado ou é de outra versão')
    r = _rodar(['ffmpeg', '-hide_banner', '-nostats', '-xerror', '-err_detect', 'explode', '-i', video, '-vf', 'blackdetect=d=0.15:pix_th=0.06', '-af', 'silencedetect=n=-50dB:d=2.5,ebur128=peak=true', '-f', 'null', '-']); F.barra('ARQUIVO_CORROMPIDO', r.returncode == 0, 'lido inteiro, sem erro' if not r.returncode else r.stderr.strip()[-200:], 'refaça a montagem')
    if r.returncode: return
    e = r.stderr; s = e[e.rindex('Summary:'):]; i, pk = float(re.search(r'I:\s+(-?[\d.]+|-inf) LUFS', s)[1]), float(re.search(r'Peak:\s+(-?[\d.]+|-inf) dBFS', s)[1])
    F.barra('VOLUME', -15.5 <= i <= -12.5, f'{i} LUFS; aceito de -15,5 a -12,5'); F.barra('PICO', pk <= -.9, f'{pk} dBTP; o teto é -1'); b = re.findall(r'black_start:([\d.]+)', e); F.barra('TELA_PRETA', all(float(x) > tv - .8 for x in b), f'preto em {b}' if b else 'nenhum trecho preto')
    z = [x for x in re.findall(r'silence_start: ([\d.]+)', e) if float(x) < tv - 3]; F.avisa('SILENCIO_LONGO', not z, f'silêncio a partir de {z}' if z else 'nenhum', 'confira se a pausa é intencional')
    with open(video, 'rb') as f: h = f.read(1 << 20)
    F.barra('INICIO_RAPIDO', b'moov' in h, 'o vídeo começa a tocar antes de baixar inteiro')


def legendas(F, raiz, py, fonte):
    r = _py(raiz, py, 'legendas.py', 'auditar', fonte); F.barra('LEGENDA_COM_DEFEITO', r.returncode == 0 and bool(r.stdout.strip()), r.stdout.strip()[-260:] or r.stderr[-200:], 'corrija a legenda e retome: a voz não é refeita')


def comando(F, raiz, cfg, argv):
    """Conferidor da própria fábrica. 0 passa, 1 reprova; qualquer outra saída é ferramenta quebrada."""
    r = _rodar(argv, cwd=raiz, timeout=cfg.get('tempo_max_s', 200)); t = (r.stdout + r.stderr).strip()[-300:]
    if r.returncode not in (0, 1): raise RuntimeError(f"{cfg['codigo']} saiu com {r.returncode}: {t}")
    F.por(cfg['codigo'], cfg.get('gravidade', 'BLOCKER'), r.returncode == 0, t, cfg.get('dica', ''))


def publicacao(F, raiz, ep, fmt, simulado, publico):
    p = ep.get('publicacao') or {}; t, d = p.get('titulo') or '', p.get('descricao') or ''; tags = p.get('hashtags') or []
    F.barra('TITULO', 0 < len(t) <= 100 and '<' not in t + d and '>' not in t + d, f'{len(t)} letras; o YouTube aceita até 100, sem < nem >'); F.barra('DESCRICAO', 0 < len(d.encode()) <= 5000, f'{len(d.encode())} bytes de 5000'); F.avisa('HASHTAGS', len(tags) <= 5, f'{len(tags)}')
    F.por('FORMATO_DE_PREVIA', 'WARNING' if simulado else 'BLOCKER', fmt in C.VAI_AO_AR, fmt, 'só a versão no tamanho final pode ir para o canal'); privacidade(F, json.dumps(p, ensure_ascii=False), publico)


def privacidade(F, texto, publico):
    m = SEGREDO.search(texto); F.barra('SEGREDO_NO_PACOTE', not m, 'achei algo com cara de chave ou link assinado' if m else 'nenhuma chave', 'tire e troque a chave: ela já apareceu')
    m = PRIVADO.search(texto); F.por('DADO_PRIVADO', 'BLOCKER' if publico else 'WARNING', not m, 'dado de análise ou contato no texto público' if m else 'nada de análise nem contato', 'tire do título, da descrição ou do arquivo')
