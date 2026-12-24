"""Três textos separados: editorial (roteiro), legenda (o que se lê) e falado (o que a voz recebe).
Aqui nasce o falado: números, unidades e nomes viram grafia de fala SEM mudar a informação. A legenda nunca passa por aqui.
O léxico do canal fica em editorial/lexico.json: {"versao": 1, "termos": {"Dona Cocó": "Dona Cocó", "Modena": "Módena"}}."""
import re

UN = 'zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split()
DZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']
CT = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos']
FEM = {'um': 'uma', 'dois': 'duas'}
# unidade: (singular, plural, gênero)
UNIDADES = {'m/s²': ('metro por segundo ao quadrado', 'metros por segundo ao quadrado', 'm'), 'm/s2': ('metro por segundo ao quadrado', 'metros por segundo ao quadrado', 'm'),
            'km/h': ('quilômetro por hora', 'quilômetros por hora', 'm'), 'm/s': ('metro por segundo', 'metros por segundo', 'm'),
            '°C': ('grau Celsius', 'graus Celsius', 'm'), 'ºC': ('grau Celsius', 'graus Celsius', 'm'), '°': ('grau', 'graus', 'm'),
            'kWh': ('quilowatt-hora', 'quilowatts-hora', 'm'), 'kW': ('quilowatt', 'quilowatts', 'm'), 'mW': ('miliwatt', 'miliwatts', 'm'), 'W': ('watt', 'watts', 'm'),
            'kg': ('quilo', 'quilos', 'm'), 'mg': ('miligrama', 'miligramas', 'm'), 'g': ('grama', 'gramas', 'm'), 't': ('tonelada', 'toneladas', 'f'),
            'km': ('quilômetro', 'quilômetros', 'm'), 'cm': ('centímetro', 'centímetros', 'm'), 'mm': ('milímetro', 'milímetros', 'm'), 'm²': ('metro quadrado', 'metros quadrados', 'm'), 'm': ('metro', 'metros', 'm'),
            'ml': ('mililitro', 'mililitros', 'm'), 'L': ('litro', 'litros', 'm'), 'dB': ('decibel', 'decibéis', 'm'), 'Hz': ('hertz', 'hertz', 'm'), 'V': ('volt', 'volts', 'm'),
            'J': ('joule', 'joules', 'm'), 'min': ('minuto', 'minutos', 'm'), 's': ('segundo', 'segundos', 'm'), 'h': ('hora', 'horas', 'f'), '%': ('por cento', 'por cento', 'm')}
_U = '|'.join(re.escape(u) for u in sorted(UNIDADES, key=len, reverse=True))
MESES = 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split()


def _ate999(n, f):
    if n == 100: return 'cem'
    out = []
    if n >= 100: c = CT[n // 100]; out.append(c[:-2] + 'as' if f and n >= 200 else c); n %= 100
    if n >= 20:
        out.append(DZ[n // 10]); n %= 10
        if n: out.append(FEM.get(UN[n], UN[n]) if f else UN[n])
    elif n: out.append(FEM.get(UN[n], UN[n]) if f else UN[n])
    return ' e '.join(out)


def extenso(n, feminino=False):
    """Inteiro por extenso, em português do Brasil (até 999 trilhões)."""
    n = int(n)
    if n < 0: return 'menos ' + extenso(-n, feminino)
    if n == 0: return 'zero'
    if n >= 10 ** 15: raise ValueError('número grande demais: escreva por extenso no roteiro')
    partes, resto = [], n
    for v, s, p in ((10 ** 12, 'trilhão', 'trilhões'), (10 ** 9, 'bilhão', 'bilhões'), (10 ** 6, 'milhão', 'milhões'), (1000, 'mil', 'mil')):
        q, resto = divmod(resto, v)
        if q: partes.append((q * v, 'mil' if v == 1000 and q == 1 else f'{_ate999(q, feminino and v == 1000)} {s if q == 1 else p}'))
    if resto: partes.append((resto, _ate999(resto, feminino)))
    txt = partes[0][1]
    for i, (v, s) in enumerate(partes[1:], 1):
        ult = i == len(partes) - 1; txt += (' e ' if ult and (v < 100 or v % 100 == 0) and v < 1000 else (' e ' if ult and v >= 1000 else (' ' if partes[i - 1][0] < 10 ** 6 else ', '))) + s
    return txt


def _valor(s): return s.replace('.', '') if re.fullmatch(r'\d{1,3}(\.\d{3})+', s) else s


def _decimal(s, f=False):
    if ',' in s:
        a, b = s.split(','); z = len(b) - len(b.lstrip('0')); resto = b.lstrip('0')
        return extenso(_valor(a), f) + ' vírgula ' + ' '.join(['zero'] * z + ([extenso(resto)] if resto else []))
    return extenso(_valor(s), f)


def normalizar(texto, lexico=None):
    """Devolve (falado, trocas). trocas = [(como estava, como se fala)] para a revisão e para a legenda continuar igual."""
    trocas, t = [], texto
    termos = (lexico or {}).get('termos', {})
    guarda = {}

    def grava(de, para):
        if de != para: trocas.append((de, para))
        return para
    # termos do canal primeiro, protegidos com marcadores: nada mais mexe neles
    for i, k in enumerate(sorted(termos, key=len, reverse=True)):
        m = chr(0xE100 + i)
        novo = re.sub(rf'(?<!\w){re.escape(k)}(?!\w)', m, t)
        if novo != t: guarda[m] = grava(k, termos[k]); t = novo
    N = r'-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+(?:,\d+)?'
    sinal = lambda s: ('menos ' if s.startswith('-') else '', s.lstrip('-'))

    def data(m):
        d, me, a = int(m[1]), int(m[2]), m[3]
        if not (1 <= d <= 31 and 1 <= me <= 12): return m[0]
        return grava(m[0], f"{'primeiro' if d == 1 else extenso(d)} de {MESES[me - 1]}" + (f' de {extenso(a)}' if a else ''))
    t = re.sub(r'\b(\d{1,2})/(\d{1,2})(?:/(\d{4}))?\b', data, t)

    def hora(m):
        h, mi = int(m[1]), int(m[2] or 0)
        if h > 24 or mi > 59: return m[0]
        return grava(m[0], extenso(h, True) + (' hora' if h == 1 else ' horas') + (f" e {extenso(mi)}" if mi else ''))
    t = re.sub(r'\b(\d{1,2})[h:](\d{2})\b(?!\s*(?:km|m/s))', hora, t)

    def medida(m):
        s, n = sinal(m[1]); sg, pl, g = UNIDADES[m[2]]; um = n in ('1', '0') or re.match(r'[01],', n)
        return grava(m[0], f'{s}{_decimal(n, g == "f")} {sg if um and n != "0" or n == "0" else pl}')
    t = re.sub(rf'(?<![\w,.])({N})\s?({_U})(?![\w²])', medida, t)
    t = re.sub(r'(?<!\w)R\$\s?(\d[\d.]*)(?:,(\d{2}))?', lambda m: grava(m[0], extenso(_valor(m[1])) + (' real' if m[1] == '1' else ' reais') + (f' e {extenso(m[2])} centavos' if m[2] and m[2] != '00' else '')), t)

    def numero(m):
        s, n = sinal(m[1]); seg = re.match(r'\s+(\w+)', m.string[m.end():]); w = (seg[1].lower() if seg else '')
        fem = bool(re.search(r'(as|ões|ades|agens)$|^(noites|vezes|partes|mãos|mulheres|mães|redes|fontes|cores|flores)$', w)) and w not in ('dias', 'mapas', 'problemas', 'sistemas', 'planetas', 'gramas', 'bilhões', 'milhões', 'trilhões', 'aviões', 'corações', 'caminhões', 'balões', 'leões', 'tubarões')
        return grava(m[0], s + _decimal(n, fem))
    t = re.sub(rf'(?<![\w,.])({N})(?![\w]|[,.]\d)', numero, t)
    for m, v in guarda.items(): t = t.replace(m, v)
    return t, trocas


def residuos(falado):
    """O que ainda não tem leitura garantida: algarismo, sigla em caixa-alta ou símbolo."""
    return sorted(set(re.findall(r'\S*\d\S*|[°²%$/&@#]', falado)))
