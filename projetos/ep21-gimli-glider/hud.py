"""HUD do EP21 (placar fixo no topo): barra de combustível, tanque 45 %, relógio de planeio e altímetro.
Gera work/hud.ass (eventos ASS), que o tools/legendas.py inclui via "hud_ass" no legendas.json."""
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
GREEN, AMBER, RED = '#3ac85a', '#ffb020', '#e83a2a'
def gauge_col(p): return lerpc(RED, AMBER, p / 0.5) if p < 0.5 else lerpc(AMBER, GREEN, (p - 0.5) / 0.5)
BX, BY, BW, BH = 290, 140, 500, 44
# 1) H1: combustível escorrendo até zero na palavra "combustível"; depois "0%" piscando
t_end = at('sessenta') - 0.07; t_c = at('combustível')
for a, b in steps(0, t_end):
    p = max(0.0, 0.28 * (1 - (a / (t_c + 0.35))))
    box(a, b, BX, BY, BW, BH, '#1b1b1f', layer=3, alpha='40'); box(a, b, BX, BY, BW * p, BH, gauge_col(p), bord=0, layer=4)
    if p <= 0 and int(a * 4) % 2 == 0: text(a, b, BX + BW + 80, BY + BH // 2, '0%', 64, RED)
text(0, t_end, 540, BY - 40, 'COMBUSTÍVEL', 46)
# 2) T: o tanque enche só até 45 %; marca de 100 % "PRECISAVA"
t0, t1 = at('o', at('quebrado')) - 0.07, at('os', at('necessário')) - 0.07; ta, tb = at('tanque'), at('metade') + 0.2
for a, b in steps(t0, t1):
    p = 0.45 * min(1, max(0, (a - ta) / (tb - ta)))
    box(a, b, BX, BY, BW, BH, '#1b1b1f', alpha='40'); box(a, b, BX, BY, BW * p, BH, lerpc(GREEN, AMBER, min(1, p / 0.45)), bord=0, layer=4)
    if a >= tb - 0.1: text(a, b, BX + BW * 0.45 + 70, BY + BH // 2, '45%', 60, AMBER)
box(t0, t1, BX + BW - 6, BY - 16, 8, BH + 32, '#ffffff', bord=2, layer=5); text(t0, t1, BX + BW - 2, BY + BH + 44, 'PRECISAVA', 34)
text(t0, t1, 540, BY - 40, 'TANQUE', 46)
# 3) A1→L: relógio de planeio 17:00 → 00:00 (comprimido) e altímetro 3.000 → 0 m
r0, r1 = at('dezessete') - 0.07, at('ninguém') - 0.07; tz = at('trem') + 0.1
for a, b in steps(r0, r1):
    k = min(1, (a - r0) / (tz - r0)); secs = round(17 * 60 * (1 - k)); alt = round(3000 * (1 - k) ** 1.4 / 10) * 10
    text(a, b, 300, 150, f'{secs // 60:02d}:{secs % 60:02d}', 84, RED if secs < 120 else '#ffffff')
    text(a, b, 790, 150, f'{alt:,}'.replace(',', '.') + ' m', 74, RED if alt < 500 else '#ffffff')
text(r0, r1, 300, 82, 'PLANEIO', 40, '#ffe27a'); text(r0, r1, 790, 82, 'ALTITUDE', 40, '#ffe27a')
open('work/hud.ass', 'w', encoding='utf-8').write('\n'.join(ev) + '\n')
print(f'work/hud.ass: {len(ev)} eventos')
