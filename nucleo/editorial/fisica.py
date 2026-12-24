"""Conferência determinística de física: unidades, intervalos, sensibilidade e o número que a narração fala.

No roteiro:  "calculos": [{
  "id": "pulos", "expr": "bateria / (massa * g * altura)", "unidade": "1",
  "entradas": {"bateria": {"valor": "15.4 Wh", "fonte": "..."}, "massa": {"valor": "2.6 kg", "min": "2 kg", "max": "3 kg", "hipotese": true}, ...},
  "fala": {"linha": 4, "valor": "2000", "tolerancia": 0.15}, "limites": ["1000", "10000"]}]
Cada entrada precisa de "fonte" OU "hipotese": true (e hipótese aparece na narração ou nos metadados como estimativa).
"""
import ast, itertools, math, operator
from . import texto as T

BASE = ('m', 'kg', 's', 'A', 'K')
def _d(m=0, kg=0, s=0, A=0, K=0): return (m, kg, s, A, K)
UN = {'1': (1, _d()), 'm': (1, _d(1)), 'cm': (.01, _d(1)), 'mm': (1e-3, _d(1)), 'km': (1e3, _d(1)), 'm2': (1, _d(2)), 'cm2': (1e-4, _d(2)),
      'mm2': (1e-6, _d(2)), 'm3': (1, _d(3)), 'L': (1e-3, _d(3)), 'mL': (1e-6, _d(3)), 'kg': (1, _d(0, 1)), 'g': (1e-3, _d(0, 1)),
      'mg': (1e-6, _d(0, 1)), 't': (1e3, _d(0, 1)), 's': (1, _d(0, 0, 1)), 'ms': (1e-3, _d(0, 0, 1)), 'min': (60, _d(0, 0, 1)),
      'h': (3600, _d(0, 0, 1)), 'dia': (86400, _d(0, 0, 1)), 'ano': (31557600, _d(0, 0, 1)), 'A': (1, _d(0, 0, 0, 1)), 'mA': (1e-3, _d(0, 0, 0, 1)),
      'K': (1, _d(0, 0, 0, 0, 1)), 'dC': (1, _d(0, 0, 0, 0, 1)), 'N': (1, _d(1, 1, -2)), 'Pa': (1, _d(-1, 1, -2)), 'kPa': (1e3, _d(-1, 1, -2)),
      'J': (1, _d(2, 1, -2)), 'kJ': (1e3, _d(2, 1, -2)), 'MJ': (1e6, _d(2, 1, -2)), 'cal': (4.184, _d(2, 1, -2)), 'kcal': (4184, _d(2, 1, -2)),
      'Wh': (3600, _d(2, 1, -2)), 'kWh': (3.6e6, _d(2, 1, -2)), 'W': (1, _d(2, 1, -3)), 'mW': (1e-3, _d(2, 1, -3)), 'kW': (1e3, _d(2, 1, -3)),
      'V': (1, _d(2, 1, -3, -1)), 'C': (1, _d(0, 0, 1, 1)), 'Hz': (1, _d(0, 0, -1)), 'm/s': (1, _d(1, 0, -1)), 'km/h': (1 / 3.6, _d(1, 0, -1)),
      'm/s2': (1, _d(1, 0, -2)), 'kg/m3': (1, _d(-3, 1)), 'g/s': (1e-3, _d(0, 1, -1)), 'kg/s': (1, _d(0, 1, -1)), 'J/(kg.K)': (1, _d(2, 0, -2, 0, -1)),
      'J/kg': (1, _d(2, 0, -2)), 'L/min': (1e-3 / 60, _d(3, 0, -1)), 'uL': (1e-9, _d(3)), 'semana': (604800, _d(0, 0, 1)), 'mes': (2629800, _d(0, 0, 1)), 'W/(m2.K)': (1, _d(0, 1, -3, 0, -1)), 'W/m2': (1, _d(0, 1, -3)), 'kg/m2': (1, _d(-2, 1))}
CONST = {'g': '9.81 m/s2', 'pi': '3.14159265 1'}


class Erro(Exception): pass


class Q:
    """Quantidade com dimensão."""
    def __init__(self, v, d=_d()): self.v, self.d = float(v), tuple(d)
    def _same(self, o, op):
        if self.d != o.d: raise Erro(f'soma ou comparação de grandezas diferentes ({dim(self.d)} {op} {dim(o.d)})')
    def __add__(self, o): self._same(o, '+'); return Q(self.v + o.v, self.d)
    def __sub__(self, o): self._same(o, '-'); return Q(self.v - o.v, self.d)
    def __mul__(self, o): return Q(self.v * o.v, [a + b for a, b in zip(self.d, o.d)])
    def __truediv__(self, o):
        if o.v == 0: raise Erro('divisão por zero')
        return Q(self.v / o.v, [a - b for a, b in zip(self.d, o.d)])
    def __neg__(self): return Q(-self.v, self.d)
    def __pow__(self, o):
        if any(o.d): raise Erro('expoente com unidade')
        return Q(self.v ** o.v, [a * o.v for a in self.d])


def dim(d):
    return '·'.join(f'{b}{"" if e == 1 else f"^{e:g}"}' for b, e in zip(BASE, d) if e) or 'sem unidade'


def ler(s):
    if isinstance(s, (int, float)): return Q(s)
    p = str(s).split(None, 1); un = p[1].strip() if len(p) > 1 else '1'
    if un not in UN: raise Erro(f'unidade desconhecida "{un}"')
    f, d = UN[un]; return Q(float(p[0].replace(',', '.')) * f, d)


_OPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv, ast.Pow: operator.pow}


def calcular(expr, vals):
    """Avalia só + - * / ** ( ), raiz(), números e nomes. Nada de código arbitrário."""
    def r(n):
        if isinstance(n, ast.Expression): return r(n.body)
        if isinstance(n, ast.BinOp) and type(n.op) in _OPS: return _OPS[type(n.op)](r(n.left), r(n.right))
        if isinstance(n, ast.UnaryOp) and isinstance(n.op, ast.USub): return -r(n.operand)
        if isinstance(n, ast.Constant) and isinstance(n.value, (int, float)): return Q(n.value)
        if isinstance(n, ast.Name):
            if n.id in vals: return vals[n.id]
            if n.id in CONST: return ler(CONST[n.id])
            raise Erro(f'"{n.id}" não está nas entradas')
        if isinstance(n, ast.Call) and getattr(n.func, 'id', '') == 'raiz' and len(n.args) == 1: return r(n.args[0]) ** Q(.5)
        raise Erro('expressão não permitida')
    return r(ast.parse(expr, mode='eval'))


def conferir(c):
    """Devolve (resultado dict, erros, avisos) de um cálculo."""
    er, av, ent = [], [], c.get('entradas', {}); nome = c.get('id', '?')
    try:
        fator, d = UN[c.get('unidade', '1')]
        cen = {k: ler(e['valor']) for k, e in ent.items()}
        res = calcular(c['expr'], cen)
        if tuple(res.d) != tuple(float(x) for x in d) and tuple(res.d) != tuple(d):
            return {}, [f'{nome}: a conta dá {dim(res.d)}, mas a unidade declarada é {c.get("unidade")}'], av
        valor = res.v / fator
        faixas = {k: [ler(e[x]) for x in ('min', 'max') if x in e] for k, e in ent.items()}
        livres = [k for k in faixas if faixas[k]]
        todos = [calcular(c['expr'], {**cen, **dict(zip(livres, comb))}).v / fator for comb in itertools.product(*[faixas[k] for k in livres])] if livres else [valor]
        lo, hi = min(todos + [valor]), max(todos + [valor])
        sens = {}
        for k in livres:
            vs = [calcular(c['expr'], {**cen, k: x}).v / fator for x in faixas[k]]
            sens[k] = round((max(vs) - min(vs)) / abs(valor), 2) if valor else 0
    except (Erro, KeyError, ValueError, SyntaxError) as e:
        return {}, [f'{nome}: {e if isinstance(e, Erro) else "cálculo incompleto ou inválido (" + repr(e) + ")"}'], av
    for k, e in ent.items():
        if not e.get('fonte') and not e.get('hipotese'): er.append(f'{nome}: entrada "{k}" sem fonte e sem marcar "hipotese": true')
        if e.get('hipotese') and not faixas[k]: av.append(f'{nome}: hipótese "{k}" sem min/max; a sensibilidade fica escondida')
    if c.get('limites'):
        a, b = [float(x) for x in c['limites']]
        if not a <= valor <= b: er.append(f'{nome}: {valor:.4g} fora do limite plausível declarado ({a:g} a {b:g})')
    if hi and lo > 0 and hi / lo >= 3 and not c.get('intervalo_na_fala'):
        av.append(f'{nome}: o resultado varia {hi / lo:.1f}x dentro das hipóteses ({lo:.3g} a {hi:.3g}); diga "uns", "mais de" ou um intervalo')
    f = c.get('fala')
    if f:
        dito = float(f['valor']); tol = f.get('tolerancia', .12); err = abs(dito - valor) / abs(valor) if valor else 0
        if err > tol: er.append(f'{nome}: a narração diz {dito:g}, a conta dá {valor:.4g} ({err:.0%} de diferença)')
    return dict(id=nome, valor=valor, min=lo, max=hi, unidade=c.get('unidade', '1'), sensibilidade=sens, linha=(f or {}).get('linha')), er, av


def fala_bate(c, linhas):
    """O número declarado em "fala" é mesmo o que a narração diz? Compara com o texto da linha, inclusive a unidade quando as duas existem."""
    f = c.get('fala') or {}; k = f.get('linha'); nome = c.get('id', '?')
    if not k or not 1 <= k <= len(linhas): return [f'{nome}: "fala.linha" {k} não existe'] if k else []
    ms = T.medidas(linhas[k - 1]['fala']); alvo = float(f['valor'])
    perto = [m for m in ms if m['valor'] and abs(m['valor'] - alvo) <= .02 * abs(alvo)]
    if not perto: return [] if f.get('sem_numero') else [f'{nome}: declara {alvo:g} em L{k}, mas a fala diz {", ".join(format(m["valor"], "g") for m in ms) or "nenhum número"} (se a fala dá a conta sem o número, marque "sem_numero": true)']
    u = f.get('unidade')
    if u and all(m['unidade'] and m['unidade'] != u for m in perto): return [f'{nome}: em L{k} a unidade falada é {perto[0]["unidade"]}, não {u}']
    return []


def ordem_de_grandeza(v):
    return 0 if v == 0 else int(math.floor(math.log10(abs(v))))
