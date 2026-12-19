"""HUD do EP22 (fixo no topo): contador de dias 1→129, vento 0→64 km/h, escala 12 m × 1.800 m e distância rastejada.
Gera work/hud.ass, incluído pelo tools/legendas.py via "hud_ass" no legendas.json."""
import json, re
W = json.load(open('work/words.json')); FPS = 30
norm = lambda w: re.sub(r'[^a-zà-ú]', '', w.lower())
def at(w, after=0.0):
    for x in W:
        if norm(x['w']) == w and x['start'] >= after: return x['start']
    raise SystemExit('palavra não achada: ' + w)
def ts(x): x = max(0, x); return f'{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}'
def col(h): h = h.lstrip('#'); return f'&H{h[4:6]}{h[2:4]}{h[0:2]}&'
def lerpc(a, b, k): a, b = [int(a[i:i + 2], 16) for i in (1, 3, 5)], [int(b[i:i + 2], 16) for i in (1, 3, 5)]; return '#' + ''.join(f'{round(x + (y - x) * k):02x}' for x, y in zip(a, b))
ev = []
def box(t0, t1, x, y, w, h, c, bord=5, layer=3, alpha='00'):
    if w < 1: return
    ev.append(f'Dialogue: {layer},{ts(t0)},{ts(t1)},Cap,,0,0,0,,{{\\an7\\pos({x},{y})\\bord{bord}\\shad0\\3c&H000000&\\1c{col(c)}\\1a&H{alpha}&\\p1}}m 0 0 l {w:.0f} 0 {w:.0f} {h} 0 {h}{{\\p0}}')
def text(t0, t1, x, y, s, size, c='#ffffff', an=5, layer=4):
    ev.append(f'Dialogue: {layer},{ts(t0)},{ts(t1)},Cap,,0,0,0,,{{\\an{an}\\pos({x},{y})\\fs{size}\\1c{col(c)}}}{s}')
def steps(a, b, dt=2 / FPS):
    t = a
    while t < b - 1e-6: yield t, min(b, t + dt); t += dt
BLUE, AMBER, RED = '#4aa0e8', '#ffb020', '#e83a2a'
# 1) H1: contador de dias corre 1 → 129 até "dias"
t0, t1, td = 0.0, at('os') - 0.07, at('dias')
for a, b in steps(t0, t1):
    n = max(1, round(1 + 128 * min(1, a / td) ** 1.6)); text(a, b, 540, 150, f'DIA {n}', 92, AMBER if n >= 129 else '#ffffff')
# 2) V: vento 0 → 64 km/h, barra azul → vermelha
v0, v1, va, vb = at('caiu') - 0.07, at('estreita') - 0.07, at('vento'), at('hora')
for a, b in steps(v0, v1):
    k = min(1, max(0, (a - va) / (vb - va))); kmh = round(64 * k)
    box(a, b, 290, 140, 500, 44, '#1b1b1f', alpha='40'); box(a, b, 290, 140, 500 * k, 44, lerpc(BLUE, RED, k), bord=0, layer=4)
    text(a, b, 540, 225, f'{kmh} km/h', 70, lerpc('#ffffff', RED, k))
text(v0, v1, 540, 100, 'VENTO', 46)
# 3) A: escala — 12 m de largura contra 1.800 m de comprimento (barra fina × barra cheia)
s0, s1, sa, sb = at('estreita') - 0.07, at('o', at('comprimento')) - 0.07, at('doze'), at('quase')
for a, b in steps(sa - 0.05, s1):
    k = min(1, (a - sa) / 0.4); box(a, b, 140, 150, max(2, 800 * 12 / 1800) * k + 1, 40, '#ffe27a', bord=4)
    text(a, b, 220, 120, '12 m', 52, '#ffe27a', an=4)
for a, b in steps(sb - 0.05, s1):
    k = min(1, (a - sb) / 0.6); box(a, b, 140, 220, 800 * k, 40, '#ffffff', bord=4)
    text(a, b, 140 + 800 * k - 10, 290, '1.800 m', 52, an=6)
# 4) R: distância rastejada 0 → 400+ m
r0, r1, ra, rb = at('rastejou') - 0.07, at('o', at('margem')) - 0.07, at('rastejou'), at('margem')
for a, b in steps(r0, r1):
    k = min(1, max(0, (a - ra) / (rb - ra))); m = round(400 * k / 10) * 10
    text(a, b, 540, 160, f'{m}{"+" if k >= 1 else ""} m', 100, AMBER if k >= 1 else '#ffffff')
text(r0, r1, 540, 80, 'RASTEJANDO', 44, '#ffe27a')
open('work/hud.ass', 'w', encoding='utf-8').write('\n'.join(ev) + '\n')
print(f'work/hud.ass: {len(ev)} eventos')
