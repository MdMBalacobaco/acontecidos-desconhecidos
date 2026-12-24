"""HUD do EP25 (topo): ANO 2011 → JULHO 2012, contador de barris (9.571) e 17 presos. Gera work/hud.ass."""
import json
W = json.load(open("work/words.json")); SH = json.load(open("work/shots.json")); FPS = 30
S = {s[0]: (s[1] / FPS, s[2] / FPS) for s in SH["SHOTS"]}; F = {k: v / FPS for k, v in SH["F"].items()}
def ts(x): x = max(0, x); return f"{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}"
def col(h): h = h.lstrip("#"); return f"&H{h[4:6]}{h[2:4]}{h[0:2]}&"
ev = []
def text(t0, t1, x, y, s, size, c="#ffffff", an=5, layer=4):
    ev.append(f"Dialogue: {layer},{ts(t0)},{ts(t1)},Cap,,0,0,0,,{{\\an{an}\\pos({x},{y})\\fs{size}\\1c{col(c)}}}{s}")
def steps(a, b, dt=2 / FPS):
    t = a
    while t < b - 1e-6: yield t, min(b, t + dt); t += dt
AMBER = "#ffb020"
def tag(t0, t1, s, size=88, y=150):
    ev.append(f"Dialogue: 4,{ts(t0)},{ts(t1)},Cap,,0,0,0,,{{\\an5\\pos(540,{y})\\fs{size}\\1c{col(AMBER)}\\fscx125\\fscy125\\t(0,120,\\fscx100\\fscy100)}}{s}")
def counter(a0, a1, b, target, y=260, size=110, suf=""):
    for a, bb in steps(a0, b):
        k = min(1, (a - a0) / (a1 - a0)); n = round(target * k)
        text(a, bb, 540, y, f"{n:,}".replace(",", ".") + suf, size, AMBER if k >= 1 else "#ffffff")

tag(S["R"][0], S["I"][0] - 0.03, "QUEBEC, 2011")
tag(S["I"][0], S["V"][1] - 0.03, "JULHO 2012")
counter(F["faltavam"], F["b2"] + 0.3, S["N"][1] - 0.03, 9571, suf=" BARRIS")
counter(F["dezessete"] - 0.1, F["pessoas"] + 0.2, S["Pc"][1] - 0.03, 17, suf=" PRESOS")
open("work/hud.ass", "w", encoding="utf-8").write("\n".join(ev) + "\n")
print(f"work/hud.ass: {len(ev)} eventos")
