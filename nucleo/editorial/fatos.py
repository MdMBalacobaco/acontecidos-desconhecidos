"""Registro de afirmações históricas: cada fato da narração tem fonte, classe e confiança compatíveis.

"fatos": [{"afirmacao": "...", "linhas": [3], "classe": "fato|testemunho|interpretacao|lenda|divergente",
           "confianca": "alta|media|baixa", "fontes": [{"tipo": "primaria|museu|academica|orgao_publico|imprensa|enciclopedia", "ref": "título", "url": "..."}],
           "incerteza": "o que as fontes discordam ou não sabem", "uso": "como entrou no texto", "causa": "fonte|inferencia"}]
Cada fonte leva "consulta": {"em": "AAAA-MM-DD", "situacao": "lida|resultado_de_busca|inacessivel", "trecho": "frase copiada da página que sustenta a afirmação"}.
Endereço registrado não é fonte consultada: só "lida" com trecho sustenta "fato". "editorial.py fontes" reabre as páginas e procura os trechos.
"""
import re
from . import texto as T

FORTES = {'primaria', 'museu', 'academica', 'orgao_publico', 'imprensa'}
CLASSES = {'fato', 'testemunho', 'interpretacao', 'lenda', 'divergente'}
RESSALVA = ('diz a lenda', 'dizem', 'segundo', 'conta a historia', 'contam que', 'conta se', 'contou que', 'contou depois', 'relatos', 'relato', 'cerca de', 'uns ', 'umas ', 'quase', 'mais ou menos',
            'provavelmente', 'talvez', 'suspeita', 'parece', 'pelas contas', 'algumas fontes', 'nunca cravou', 'ninguem sabe', 'ate onde se sabe', 'por volta', 'mais de')


CAUSAL = re.compile(r'\b(por causa d\w+|porque|por isso|gracas a|foi (?:isso|o que)|culpa d\w+|perdeu .{0,20} pr[ao]|acabou por|tao \w+ que|e foi assim)\b')


def lidas(f):
    return [x for x in f.get('fontes', []) if (x.get('consulta') or {}).get('situacao') == 'lida' and len((x['consulta'].get('trecho') or '')) >= 20]


def conferir(rot):
    er, av = [], []; L = rot['linhas']; fatos = rot.get('fatos', [])
    if not fatos: return ['fatos: roteiro histórico sem registro de afirmações'], av
    cob = set()
    for i, f in enumerate(fatos, 1):
        n = f'fato {i}'; tipos = {x.get('tipo') for x in f.get('fontes', [])}
        if f.get('classe') not in CLASSES: er.append(f'{n}: classe deve ser uma de {sorted(CLASSES)}')
        if f.get('confianca') not in ('alta', 'media', 'baixa'): er.append(f'{n}: confiança alta, media ou baixa')
        if not f.get('fontes'): er.append(f'{n}: sem fonte ("{f.get("afirmacao", "")[:50]}")')
        for x in f.get('fontes', []):
            if not x.get('url') and not x.get('ref'): er.append(f'{n}: fonte sem url nem referência')
        boas = lidas(f)
        if f.get('fontes') and not boas: er.append(f'{n}: nenhuma fonte foi lida de verdade ("consulta.situacao": "lida" com "trecho"); reformule, retire ou consulte ("{f.get("afirmacao", "")[:50]}")')
        elif f.get('confianca') == 'alta' and tipos & FORTES and not {x.get('tipo') for x in boas} & FORTES: er.append(f'{n}: a fonte forte não foi lida; confiança "alta" não se sustenta')
        if f.get('confianca') == 'alta' and not tipos & FORTES: er.append(f'{n}: confiança "alta" só com enciclopédia; use "media" ou ache fonte primária, museu, órgão público, academia ou imprensa')
        for k in f.get('linhas', []):
            cob.add(k)
            if not 1 <= k <= len(L): er.append(f'{n}: linha {k} não existe'); continue
            fala = T.norm(L[k - 1]['fala'])
            if f.get('causa') == 'inferencia' and not any(r in fala for r in RESSALVA): er.append(f'{n}: L{k} apresenta como causa uma inferência nossa; diga que é interpretação ou conte os fatos sem ligar um ao outro')
            if f.get('classe') in ('lenda', 'divergente', 'testemunho') and not any(r in fala for r in RESSALVA):
                er.append(f'{n}: L{k} afirma como certo algo classificado como {f["classe"]}; ponha a ressalva na fala')
        if f.get('confianca') == 'baixa' and f.get('classe') == 'fato': er.append(f'{n}: confiança baixa não pode ser "fato"')
        if f.get('classe') == 'divergente' and not f.get('incerteza'): er.append(f'{n}: diga em que as fontes divergem')
    com_causa = {k for f in fatos if f.get('causa') for k in f.get('linhas', [])}
    for k, l in enumerate(L, 1):
        m = CAUSAL.search(T.norm(l['fala']))
        if m and k not in com_causa: av.append(f'L{k}: "{m[0]}" afirma causa; registre no fato "causa": "fonte" (a fonte diz) ou "inferencia" (nós concluímos)')
    for k, l in enumerate(L, 1):
        if l.get('funcao') in ('cta', 'reacao', 'piada') or k in cob: continue
        if T.numeros(l['fala']): er.append(f'L{k}: tem número e nenhum fato registrado cobre a linha')
        else: av.append(f'L{k}: nenhum fato registrado cobre a linha (marque funcao "piada" ou "reacao" se não afirma nada)')
    return er, av


def pagina(url, limite=25):
    """Texto corrido de uma página pública (html ou pdf). Só leitura; usada por "editorial.py fontes", nunca pelos testes."""
    import html, shutil, subprocess, urllib.request
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; conferencia-de-fontes)'}), timeout=limite) as r: b = r.read(12_000_000)
    if b[:4] == b'%PDF':
        if not shutil.which('pdftotext'): raise OSError('pdftotext ausente')
        t = subprocess.run(['pdftotext', '-', '-'], input=b, capture_output=True, timeout=60).stdout.decode('utf-8', 'ignore')
    else:
        t = re.sub(r'(?is)<(script|style|noscript)\b.*?</\1>', ' ', b.decode('utf-8', 'ignore')); t = html.unescape(re.sub(r'<[^>]+>', ' ', t))
    return t


def achar(trecho, texto):
    """O trecho está na página? Ignora notas [1], pontuação e espaços; '...' separa pedaços."""
    limpo = lambda s: ' '.join(T.palavras(re.sub(r'\[\s*\w{1,3}\s*\]', ' ', s)))
    t = limpo(texto); return all(limpo(p) in t for p in re.split(r'\.\.\.|…', trecho) if limpo(p))
