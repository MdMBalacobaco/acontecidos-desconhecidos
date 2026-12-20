"""HUD do EP24 (fixo no topo): ANO 1859 → 1867 → 1880 → 1936 e contador 10.000 (funeral).
Gera work/hud.ass, incluído pelo tools/legendas.py via "hud_ass" no legendas.json."""
import json
W = json.load(open('work/words.json')); SH = json.load(open('work/shots.json')); FPS = 30
S = {s[0]: (s[1] / FPS, s[2] / FPS) for s in SH['SHOTS']}; F = {k: v / FPS for k, v in SH['F'].items()}
def ts(x): x = max(0, x); return f'{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}'
def col(h): h = h.lstrip('#'); return f'&H{h[4:6]}{h[2:4]}{h[0:2]}&'
ev = []
def text(t0, t1, x, y, s, size, c='#ffffff', an=5, layer=4):
    ev.append(f'Dialogue: {layer},{ts(t0)},{ts(t1)},Cap,,0,0,0,,{{\\an{an}\\pos({x},{y})\\fs{size}\\1c{col(c)}}}{s}')
def steps(a, b, dt=2 / FPS):
    t = a
    while t < b - 1e-6: yield t, min(b, t + dt); t += dt
AMBER = '#ffb020'
# ANO: troca no corte de cada tomada de data; "pop" de 0,12 s no início
def ano(t0, t1, n):
    ev.append(f'Dialogue: 4,{ts(t0)},{ts(t1)},Cap,,0,0,0,,{{\\an5\\pos(540,150)\\fs88\\1c{col(AMBER)}\\fscx125\\fscy125\\t(0,120,\\fscx100\\fscy100)}}ANO {n}')
ano(S['L'][0] + 0.0, S['J'][0] - 0.03, 1859)
ano(S['J'][0], S['M'][0] - 0.03, 1867)
ano(S['Dd'][0], S['B'][0] - 0.03, 1880)
ano(S['B'][0], F['você'] - 0.15, 1936)
# 10.000 sobe de 0 a 10.000 entre "dez" e "pessoas"
a0, a1 = F['dez'], F['pessoas'] + 0.25
for a, b in steps(a0, S['B'][0] - 0.03):
    k = min(1, (a - a0) / (a1 - a0)); n = round(10000 * k / 100) * 100
    s = f'{n:,}'.replace(',', '.')
    text(a, b, 540, 260, s, 110, AMBER if k >= 1 else '#ffffff')
open('work/hud.ass', 'w', encoding='utf-8').write('\n'.join(ev) + '\n')
print(f'work/hud.ass: {len(ev)} eventos')
