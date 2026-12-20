"""HUD do EP23 (fixo no topo): "RISADAS: 0" nas cenas do amigo; vira "RISADAS: 1" quando ele volta.
Gera work/hud.ass, incluído pelo tools/legendas.py via "hud_ass" no legendas.json."""
import json
SH = json.load(open('work/shots.json')); FPS = 30
S = {s[0]: (s[1] / FPS, min(s[2], 99000) / FPS) for s in SH['SHOTS']}; F = {k: v / FPS for k, v in SH['F'].items()}
def ts(x): x = max(0, x); return f'{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}'
def col(h): h = h.lstrip('#'); return f'&H{h[4:6]}{h[2:4]}{h[0:2]}&'
ev = []
def hud(t0, t1, n, c, pop=False):
    p = '\\fscx130\\fscy130\\t(0,140,\\fscx100\\fscy100)' if pop else ''
    ev.append(f'Dialogue: 4,{ts(t0)},{ts(t1)},Cap,,0,0,0,,{{\\an5\\pos(540,150)\\fs80\\1c{col(c)}{p}}}RISADAS: {n}')
hud(S['R'][0], S['M'][0] - 0.03, 0, '#ff6a5a', True)
hud(S['J'][0], S['Fi'][0] - 0.03, 0, '#ff6a5a', True)
hud(F['voltado'] - 0.1, S['Z'][0] - 0.03, 1, '#ffd23a', True)
open('work/hud.ass', 'w', encoding='utf-8').write('\n'.join(ev) + '\n')
print(f'work/hud.ass: {len(ev)} eventos')
