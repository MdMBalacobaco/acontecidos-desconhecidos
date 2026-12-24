"""Texto em português sem dependências: normalização, radicais, campos semânticos e números por extenso."""
import json, os, re, unicodedata

DADOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dados')
STOP = set('''a o as os um uma uns umas de do da dos das em no na nos nas por para pra pro com sem sobre entre e ou mas que se como
mais menos muito muita ja ainda tambem so ate quando onde quem qual quais e sao foi era ser esta estao tem tinha ter ha vai vao voce
voces seu sua seus suas eu ele ela eles elas isso isto esse essa esses essas aquele aquela lhe me te mesmo mesma tudo nada algo num
numa dele dela deles delas ao aos pelo pela pelos pelas ai la aqui ali nem bem agora depois antes entao cada outro outra todo toda
todos todas coisa vez vezes faz fazer foram seria seriam pode voce'''.split())


def ler(nome):
    with open(os.path.join(DADOS, nome), encoding='utf-8') as f: return json.load(f)


def norm(s):
    s = unicodedata.normalize('NFD', (s or '').lower())
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn')


def palavras(s):
    return re.findall(r"[a-z0-9]+", norm(s))


def radical(w):
    """Radical grosseiro: tira plural e corta a flexão. Basta para comparar vídeos; não é análise morfológica."""
    if len(w) > 4 and w.endswith('oes'): w = w[:-3] + 'ao'
    elif len(w) > 3 and w.endswith('s'): w = w[:-1]
    if len(w) > 6: return w[:6]
    return w[:-1] if len(w) > 4 and w[-1] in 'aoe' else w


def radicais(s):
    return {radical(w) for w in palavras(s) if len(w) > 2 and w not in STOP}


_CAMPOS = None


def campos():
    """radical -> campos semânticos (dados/campos.json). É o substituto offline de um modelo semântico."""
    global _CAMPOS
    if _CAMPOS is None:
        _CAMPOS = {}
        for campo, termos in ler('campos.json')['campos'].items():
            for t in termos:
                for r in radicais(t): _CAMPOS.setdefault(r, set()).add(campo)
    return _CAMPOS


def expandir(s):
    """Radicais + campos semânticos ('baleia' e 'elefante' passam a ter #animal_enorme em comum)."""
    r = radicais((s or '').replace('-', ' ')); c = campos(); out = set(r)
    for x in r: out |= {'#' + k for k in c.get(x, ())}
    return out


def frases(s):
    s = (s or '').replace('...', '…')
    return [p.strip() for p in re.split(r'(?<=[.!?…])\s+(?=[A-ZÀ-Ú0-9"“¿¡])', s) if p.strip()]


def ngramas(s, n):
    w = palavras(s)
    return {' '.join(w[i:i + n]) for i in range(len(w) - n + 1)}


# ---------- números por extenso ----------
UNI = dict(zero=0, um=1, uma=1, dois=2, duas=2, tres=3, quatro=4, cinco=5, seis=6, meia=6, sete=7, oito=8, nove=9, dez=10, onze=11,
           doze=12, treze=13, quatorze=14, catorze=14, quinze=15, dezesseis=16, dezessete=17, dezoito=18, dezenove=19, vinte=20,
           trinta=30, quarenta=40, cinquenta=50, sessenta=60, setenta=70, oitenta=80, noventa=90, cem=100, cento=100, duzentos=200,
           duzentas=200, trezentos=300, trezentas=300, quatrocentos=400, quatrocentas=400, quinhentos=500, quinhentas=500,
           seiscentos=600, seiscentas=600, setecentos=700, setecentas=700, oitocentos=800, oitocentas=800, novecentos=900, novecentas=900)
del UNI['meia']
MAG = {'mil': 1e3, 'milhao': 1e6, 'milhoes': 1e6, 'bilhao': 1e9, 'bilhoes': 1e9, 'trilhao': 1e12, 'trilhoes': 1e12,
       'quatrilhao': 1e15, 'quatrilhoes': 1e15, 'quintilhao': 1e18, 'quintilhoes': 1e18}
FRAC = {'decimo': .1, 'centesimo': .01, 'milesimo': 1e-3, 'milionesimo': 1e-6, 'bilionesimo': 1e-9}
# palavra falada -> unidade (as chaves de fisica.UN, mais as que só a narração usa)
UNID = {'metro': 'm', 'centimetro': 'cm', 'milimetro': 'mm', 'quilometro': 'km', 'quilo': 'kg', 'quilograma': 'kg', 'grama': 'g', 'miligrama': 'mg', 'tonelada': 't',
        'litro': 'L', 'mililitro': 'mL', 'microlitro': 'uL', 'segundo': 's', 'milissegundo': 'ms', 'minuto': 'min', 'hora': 'h', 'dia': 'dia', 'semana': 'semana', 'mes': 'mes',
        'ano': 'ano', 'watt': 'W', 'miliwatt': 'mW', 'quilowatt': 'kW', 'joule': 'J', 'quilojoule': 'kJ', 'caloria': 'cal', 'quilocaloria': 'kcal', 'grau': 'dC', 'volt': 'V',
        'newton': 'N', 'pascal': 'Pa', 'hertz': 'Hz', 'ampere': 'A', 'centavo': 'centavo', 'real': 'real', 'reais': 'real', 'dolar': 'dolar', 'dolares': 'dolar', 'meses': 'mes', **{k: k for k in ('kg', 'km', 'cm', 'mm', 'mg', 'ml', 'kwh', 'wh', 'min')}, 'ml': 'mL', 'kwh': 'kWh', 'wh': 'Wh'}
_TOK = re.compile(r'\d+h\d{0,2}\b|\d{1,2}:\d{2}|\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?|[a-z]+|[^\sa-z0-9]')


def _grupo(w, i):
    """Número até 999 a partir de w[i]: (valor, próximo). O 'e' só continua para uma ordem menor: 'três e dez' são dois números."""
    if i >= len(w): return None, i
    if w[i][0].isdigit() and 'h' not in w[i] and ':' not in w[i]:
        t = w[i]; t = t.replace('.', '').replace(',', '.') if ',' in t or re.fullmatch(r'\d{1,3}(\.\d{3})+', t) else t
        return float(t), i + 1
    if w[i] not in UNI: return None, i
    v = UNI[w[i]]; lim = 100 if v >= 100 and v % 100 == 0 and w[i] != 'cem' else 10 if 20 <= v < 100 else 0; i += 1
    while lim and i + 1 < len(w) and w[i] == 'e' and w[i + 1] in UNI and 0 < UNI[w[i + 1]] < lim:
        x = UNI[w[i + 1]]; v += x; i += 2; lim = 10 if x >= 20 else 0
    return float(v), i


def _numero(w, i):
    """Número completo: milhares, 'vírgula', frações e 'meio milhão'. (valor, próximo) ou (None, i)."""
    ini = i
    if w[i] in ('meio', 'meia') and i + 1 < len(w) and (w[i + 1] in MAG or w[i + 1].rstrip('s') in UNID): v, i = .5, i + 1
    else: v, i = _grupo(w, i)
    if v is None and w[ini] not in MAG: return None, ini
    if v is not None and i + 1 < len(w) and w[i] == 'virgula':
        d, j = '', i + 1
        while j < len(w) and w[j] in UNI: d += str(UNI[w[j]]); j += 1
        if d: v, i = float(f'{v:g}.{d}'), j
    total, ultima = 0.0, float('inf')
    while i < len(w) and w[i] in MAG and MAG[w[i]] < ultima:
        ultima = MAG[w[i]]; total += (1 if v is None else v) * ultima; v = None; i += 1
        j = i + 1 if i < len(w) and w[i] == 'e' else i
        if j < len(w) and w[j] in ('meio', 'meia') and j > i and not (j + 1 < len(w) and w[j + 1].rstrip('s') in UNID): total += .5 * ultima; i = j + 1; break
        g, k = _grupo(w, j)
        if g is not None and g < ultima: v, i = g, k
        else: break
    v = total + (v or 0)
    if i < len(w) and w[i].rstrip('s') in FRAC: v *= FRAC[w[i].rstrip('s')]; i += 1
    return v, i


def medidas(s):
    """Tudo que a fala mede: [{valor, unidade, tipo: numero|medida|horario, trecho}]. Horário vale em minutos desde a meia-noite."""
    w = _TOK.findall(norm(s)); out, i = [], 0
    def nova(v, u, t, a, b): out.append(dict(valor=v, unidade=u, tipo=t, trecho=' '.join(w[a:b])))
    while i < len(w):
        ini = i; m = re.fullmatch(r'(\d{1,2})[h:](\d{0,2})', w[i])
        if m and int(m[1]) <= 24: nova(int(m[1]) * 60 + int(m[2] or 0), 'min_do_dia', 'horario', i, i + 1); i += 1; continue
        if w[i] == 'meia' and w[i + 1:i + 3] == ['-', 'noite'] or w[i:i + 2] == ['meia', 'noite']: i += 3 if w[i + 1] == '-' else 2; nova(0, 'min_do_dia', 'horario', ini, i); continue
        if w[i:i + 3] == ['meio', '-', 'dia'] or w[i:i + 2] == ['meio', 'dia']: i += 3 if w[i + 1] == '-' else 2; nova(720, 'min_do_dia', 'horario', ini, i); continue
        v, j = _numero(w, i)
        if v is None: i += 1; continue
        antes = w[ini - 1] if ini else ''
        # horário falado: "três e dez", "às duas e meia", "três horas e cinco"
        if v == int(v) and 1 <= v <= 24 and antes != 'entre':
            k = j + 1 if j < len(w) and w[j] in ('hora', 'horas') else j
            if k + 1 < len(w) and w[k] == 'e':
                mm, f = (30.0, k + 2) if w[k + 1] == 'meia' else _grupo(w, k + 1)
                pista = k > j or f < len(w) and (w[f] == ':' or w[f:f + 2] in (['da', 'manha'], ['da', 'tarde'], ['da', 'noite'], ['em', 'ponto']))
                if mm and 1 <= mm < 60 and w[k + 1] not in MAG and (pista or antes in ('as', 'sao', 'ate', 'das', 'pras')) and not (f < len(w) and w[f].rstrip('s') in UNID) and not (k > j and w[k + 1] == 'meia'):
                    nova(v * 60 + mm, 'min_do_dia', 'horario', ini, f); i = f; continue
            # hora cheia sem a palavra "horas": "das oito às dez", "às dez da manhã", "às dez" no fim da fala
            fim = j == len(w) or w[j:j + 2] in (['da', 'manha'], ['da', 'tarde'], ['da', 'noite'], ['em', 'ponto'])
            if antes == 'das' and w[j:j + 1] == ['as'] or antes == 'as' and (fim or out and out[-1]['tipo'] == 'horario' and ini > 1 and w[ini - 2] in out[-1]['trecho'].split()):
                if not (j < len(w) and w[j].rstrip('s') in UNID): nova(v * 60, 'min_do_dia', 'horario', ini, j); i = j; continue
            if j < len(w) and w[j] == 'horas' and antes in ('as', 'sao', 'ate', 'das'): nova(v * 60, 'min_do_dia', 'horario', ini, j + 1); i = j + 1; continue
        u, k = None, j + 1 if j < len(w) and w[j] == 'de' else j
        if w[j:j + 2] == ['por', 'cento'] or w[j:j + 1] == ['%']: u = '%'; j += 2 if w[j] == 'por' else 1
        elif w[j:j + 2] == ['e', 'meio'] or w[j:j + 2] == ['e', 'meia']: v += .5; j += 2; k = j
        elif w[j + 1:j + 3] in (['e', 'meio'], ['e', 'meia']) and w[j].isalpha() and not UNID.get(w[j].rstrip('s')): v += .5; j += 3; k = j   # 'uma pessoa e meia'
        if u is None and k < len(w):
            c = UNID.get(w[k]) or UNID.get(w[k][:-1] if w[k].endswith('s') else '')
            if c:
                u, j = c, k + 1
                if w[j:j + 2] in (['e', 'meio'], ['e', 'meia']): v += .5; j += 2
        nova(v, u, 'medida' if u else 'numero', ini, j); i = max(j, ini + 1)
    return out


def numeros(s):
    """[(valor, trecho)] das quantidades de uma fala. 'um' e 'uma' (mesmo com unidade) são artigos; horário não é quantidade."""
    return [(m['valor'], m['trecho']) for m in medidas(s) if m['tipo'] != 'horario' and not (m['valor'] == 1 and m['trecho'].split()[0] in ('um', 'uma'))]
