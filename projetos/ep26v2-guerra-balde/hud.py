"""HUD do EP26 v2 (topo): 32.000 × 7.000, ANO 1325, tradição, o ano que corre até 1622 e HOJE. Gera work/hud.ass."""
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

counter(F["trinta"], F["soldados"] + 0.2, S["M"][0] - 0.03, 32000, y=150, suf=" SOLDADOS", size=96)
counter(F["sete"] - 0.15, F["sete"] + 0.35, S["W"][0] - 0.03, 7000, y=150, suf=" SOLDADOS", size=96)
tag(S["G1"][0], S["B1"][0] - 0.03, "ANO 1325")
tag(S["B1"][0], S["P1"][0] - 0.03, "DIZ A TRADIÇÃO...", size=76)
# o ano corre de 1325 a 1622 enquanto a poeira cobre o balde
t0, t1 = S["P1"][0], S["P1"][1] - 0.15
for a, bb in steps(t0, t1):
    k = min(1, max(0, (a - t0 - .15) / (t1 - t0 - .3))); k = k * k * (3 - 2 * k); text(a, bb, 540, 150, f"ANO {1325 + round(297 * k)}", 88, "#ffffff")
tag(t1, S["R1"][0] - 0.03, "ANO 1622")
tag(S["R1"][0], S["L1"][0] - 0.03, "HOJE")
open("work/hud.ass", "w", encoding="utf-8").write("\n".join(ev) + "\n")
print(f"work/hud.ass: {len(ev)} eventos")
