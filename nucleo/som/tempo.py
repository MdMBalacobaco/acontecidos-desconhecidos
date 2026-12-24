"""Relógio único em amostras inteiras. Quadro e segundo viram amostra UMA vez, na fronteira, por fração exata."""
from fractions import Fraction
SR = 48000


def quadro(n, num=30, den=1):
    """Quadro n (pode ser fração de quadro) a num/den quadros por segundo → amostra. 30 fps = 1.600 amostras por quadro."""
    if num <= 0 or den <= 0: raise ValueError('fps inválido')
    return round(Fraction(str(n)) * den * SR / num)


def segundos(t): return round(Fraction(str(t)) * SR)


def ms(x): return round(Fraction(str(x)) * SR / 1000)


def ancora(a, palavras=None):
    """anchor do evento → amostra. frame | seconds | word (precisa do relógio da voz)."""
    k, v = a['type'], a['value']
    if k == 'frame': return quadro(v, a.get('fps_num', 30), a.get('fps_den', 1))
    if k == 'seconds': return segundos(v)
    if k == 'word':
        n, w = 0, _norm(v)
        for p in palavras or []:
            if _norm(p['w']) == w:
                n += 1
                if n == a.get('n', 1): return segundos(p['t1' if a.get('edge') == 'end' else 't0'])
        raise ValueError(f'palavra "{v}" (ocorrência {a.get("n", 1)}) não está no relógio da voz')
    raise ValueError(f'tipo de âncora desconhecido: {k}')


def _norm(s):
    import re, unicodedata
    return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode())
