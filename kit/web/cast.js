
// ===================== cast.js — elenco da fábrica de desenhos (concatenado depois de toonbase.js) =====================
// Usa o mesmo escopo do toon.ts (Pen, headBlob, blobPts, faceFront, hatOn...). Gere toon.js com:
//   cat toonbase.js cast.js > toon.js
// person(p, outfit, opts): corpo de frente com braços e pernas livres (ângulos), roupas de época, chapéus e objetos.

// ---- expressões extras ----
Object.assign(FACE, {
  dance: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  frantic: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "grin" },
  tired: { eye: ["lid", "lid"], brow: [-3, 3], mouth: "wave" },
  proud: { eye: ["dot", "dot"], brow: [-2, -3], mouth: "smirk" },
  think: { eye: ["small", "small"], brow: [-5, 0], mouth: "o" },
  eureka: { eye: ["shock", "shock"], brow: [-8, -7], mouth: "smileWide" },
  squint: { eye: ["slit", "slit"], brow: [4, -1], mouth: "frown" },
  snore: { eye: ["dash", "dash"], brow: [0, 0], mouth: "o" },
  stubborn: { eye: ["lid", "lid"], brow: [5, -3], mouth: "frown" },
});

// ---- figurinos de 1518 ----
export const PEASANT = (v = 0) => {
  const tunics = ["#c0583e", "#4f7bb0", "#6f8f3e", "#b8873a", "#8a5a9a", "#3f8a86", "#c46b8a", "#7a6a4a"];
  const o = { jacket: tunics[v % 8], pants: ["#5b4a3a", "#4a4f5e", "#6a5a44"][v % 3], boots: "#4a3426", skin: SKINS[v % 4], belt: "#5a3b22" };
  if (v % 5 === 2) o.hat = "straw";
  else if (v % 5 === 4) o.hat = "hood", o.hood = ["#9a3b33", "#3d5f8a", "#5d7a3a"][v % 3];
  else o.hat = "hair", o.hair = ["#5a3b2a", "#2b211b", "#a86a35", "#d9b46a"][v % 4];
  if (v % 7 === 3) o.beard = o.hair || "#5a3b2a";
  return o;
};
export const WOMAN = (v = 0) => {
  const dresses = ["#3f6fb5", "#b5453f", "#5d7a3a", "#a8682f", "#7b5ac9", "#2f6a6a", "#c2577a", "#8a6a3a"];
  const o = { jacket: shade(dresses[v % 8], 0.92), dress: dresses[v % 8], pants: "#4a3a33", boots: "#4a3426", skin: SKINS[(v + 1) % 4] };
  if (v % 3 === 0) o.hat = "coif"; else if (v % 3 === 1) o.hat = "kerchief", o.kerchief = ["#e8c45a", "#e86e78", "#9fd4ff"][v % 3];
  else o.hat = "hair", o.hair = ["#5a3b2a", "#a86a35", "#2b211b"][v % 3];
  if (v % 4 === 1) o.apron = "#f1ece0";
  return o;
};
export const HEROINE = { jacket: "#e8c45a", dress: "#d9483b", pants: "#4a3a33", boots: "#5a3b2a", skin: SKIN, hat: "kerchief", kerchief: "#f4efe2", apron: "#f6f0e0" };
export const BAKER = { jacket: "#e9e2d2", pants: "#6a5a44", boots: "#4a3426", skin: SKINS[1], hat: "baker", apron: "#ffffff", belt: null, build: "stout" };
export const COIF_LADY = { jacket: "#7b5ac9", dress: "#6a4fb8", pants: "#4a3a33", boots: "#4a3426", skin: SKINS[2], hat: "coif" };
export const SWEEPER = { jacket: "#4f7bb0", pants: "#5b4a3a", boots: "#4a3426", skin: SKINS[0], hat: "hair", hair: "#a86a35", belt: "#5a3b22" };
export const DOCTOR = (v = 0) => ({ jacket: "#3b3550", dress: "#36314a", robe: true, pants: "#2b2730", boots: "#1d1b22", skin: SKINS[v ? 2 : 0],
  hat: "beret", beret: v ? "#7a2430" : "#1d1b22", collar: "#f4efe2", beard: v ? null : "#8a8a8e", moustache: v ? "#3a2a20" : undefined, build: v ? "adult" : "stout" });
export const MUSICIAN = (v = 0) => ({ jacket: ["#c9373a", "#2f6a9a", "#d9a441"][v % 3], pants: ["#e8c45a", "#c9373a", "#2f6a9a"][v % 3], boots: "#4a3426",
  skin: SKINS[(v + 2) % 4], hat: "feather", beret: ["#2f2a3a", "#7a2430", "#3d5f3a"][v % 3], feather: ["#f4efe2", "#e8c45a", "#e86e78"][v % 3], belt: "#3a2a1a", sleeves: ["#e8c45a", "#f4efe2", "#c9373a"][v % 3] });
export const CARPENTER = (v = 0) => ({ jacket: ["#8a6a3a", "#5d7a3a"][v % 2], pants: "#4a3f35", boots: "#4a3426", skin: SKINS[(v + 3) % 4], hat: v ? "straw" : "hood", hood: "#a8682f", apron: "#c9a67a", belt: "#5a3b22" });

// ---- chapéus de época (desenhados sobre a cabeça) ----
const hat1518 = (p, o, hp, H, cx, hc, light, seed, facing) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot, R = (pts) => rotPts(pts, a, cx, hc), deg = (a * 180) / Math.PI;
  const cap = (cutK, col, scale = 1.04, scallop = false) => { // tampa que segue o contorno da cabeça até a altura cut
    const cut = crown + cutK * HH, n = hp.length, keep = (x, y) => y < cut;
    const st = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(st), ...hp.slice(0, st)].filter(([x, y]) => keep(x, y)).map(([x, y]) => [cx + (x - cx) * scale, hc + (y - hc) * scale]);
    if (arc.length < 3) return null;
    if (scallop) { const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0]; for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]); }
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(arc, null, ow); return cut;
  };
  if (o.hat === "coif") { // touca branca de pano: cobre o alto e as laterais, com laço no queixo
    const cut = cap(0.46, "#f6f2e8", 1.07);
    p.stroke([[cx - 0.98 * H.a, hc + 0.05 * H.b], [cx - 0.75 * H.a, hc + 0.72 * H.b]], 9 * u, INK);
    p.stroke([[cx - 0.98 * H.a, hc + 0.05 * H.b], [cx - 0.75 * H.a, hc + 0.72 * H.b]], 6.5 * u, "#f6f2e8");
    p.stroke([[cx + 0.98 * H.a, hc + 0.05 * H.b], [cx + 0.75 * H.a, hc + 0.72 * H.b]], 9 * u, INK);
    p.stroke([[cx + 0.98 * H.a, hc + 0.05 * H.b], [cx + 0.75 * H.a, hc + 0.72 * H.b]], 6.5 * u, "#f6f2e8");
    if (cut) p.arc(cx, cut - 2 * u, 0.86 * H.a, 5 * u, 200, 340, 1.4 * u);
  } else if (o.hat === "kerchief") { // lenço amarrado
    cap(0.34, o.kerchief, 1.05);
    const k = facing >= 0 ? 1 : -1;
    p.poly(R([[cx - k * 0.9 * H.a, crown + 0.3 * HH], [cx - k * 1.25 * H.a, crown + 0.42 * HH], [cx - k * 1.05 * H.a, crown + 0.2 * HH]]), o.kerchief, ow * 0.8);
  } else if (o.hat === "straw") { // chapéu de palha de aba larga
    const yb = crown + 0.2 * HH;
    const body = R([[cx - 0.62 * H.a, yb], [cx - 0.5 * H.a, yb - 0.28 * HH], [cx + 0.5 * H.a, yb - 0.28 * HH], [cx + 0.62 * H.a, yb]]);
    p.shadedFill(body, "#e2c070", "#b8913f", light, H.a, 0.4); p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 2 * u]])[0];
    p.ell(bx, by, 1.45 * H.a, 0.075 * HH, "#d9b45a", ow, 0, 360, deg);
    p.clip(body, () => p.band(R([[cx - H.a, yb - 0.06 * HH], [cx + H.a, yb - 0.06 * HH]]), "#9a3b33", 0.06 * HH, 0.8 * u));
  } else if (o.hat === "hood") { // capuz medieval
    const cut = cap(0.4, o.hood, 1.1);
    if (cut) p.poly(R([[cx + 0.55 * H.a, crown + 0.05 * HH], [cx + 1.15 * H.a, crown - 0.12 * HH], [cx + 0.9 * H.a, crown + 0.2 * HH]]), o.hood, ow * 0.8);
  } else if (o.hat === "beret" || o.hat === "feather") { // barrete achatado (médicos, músicos)
    const yb = crown + 0.17 * HH, col = o.beret;
    const pts = R(ellPts(cx + 6 * u * (facing || 0), yb - 0.07 * HH, 1.22 * H.a, 0.2 * HH, 180, 360).concat([[cx + 1.05 * H.a, yb + 0.02 * HH], [cx - 1.05 * H.a, yb + 0.02 * HH]]));
    p.shadedFill(pts, col, mul(col, SH_FELT), light, H.a, 0.4); p.poly(pts, null, ow);
    p.band(R([[cx - 0.98 * H.a, yb + 0.01 * HH], [cx + 0.98 * H.a, yb + 0.01 * HH]]), shade(col, 0.75), 0.05 * HH, 1.2 * u, "round");
    if (o.hat === "feather") {
      const f0 = R([[cx + 0.55 * H.a, yb - 0.16 * HH]])[0], f1 = R([[cx + 1.35 * H.a, yb - 0.62 * HH]])[0];
      p.line(curve(f0, [f0[0] + 0.5 * H.a, f0[1] - 0.2 * HH], f1), o.feather, 7 * u);
    }
  } else if (o.hat === "baker") { // gorro de padeiro de pano
    const yb = crown + 0.2 * HH;
    const pts = R([[cx - 0.8 * H.a, yb], [cx - 1.0 * H.a, yb - 0.3 * HH], [cx - 0.7 * H.a, yb - 0.55 * HH], [cx, yb - 0.62 * HH], [cx + 0.7 * H.a, yb - 0.55 * HH], [cx + 1.0 * H.a, yb - 0.3 * HH], [cx + 0.8 * H.a, yb]]);
    p.shadedFill(pts, "#fbf8f0", "#d8d2c4", light, H.a, 0.4); p.poly(pts, null, ow);
    p.band(R([[cx - 0.82 * H.a, yb - 0.02 * HH], [cx + 0.82 * H.a, yb - 0.02 * HH]]), "#efe9dc", 0.08 * HH, 1.2 * u, "round");
  } else hatOn(p, o, hp, H, cx, hc, light, seed, facing, false);
};

// ---- objetos de mão ----
const PROP = {
  broom(p, h, u, ang) { // vassoura: cabo de h para baixo/lado, palha no fim
    const a = rad(ang), d = [Math.sin(a), Math.cos(a)], L = 330 * u / 2.36;
    const t0 = [h[0] - d[0] * 0.35 * L, h[1] - d[1] * 0.35 * L], t1 = [h[0] + d[0] * L, h[1] + d[1] * L];
    p.band([t0, t1], "#9a6a3a", 4.5 * u, 1.4 * u, "round");
    const n = [-d[1], d[0]], w = 22 * u, l = 48 * u;
    p.poly([[t1[0] + n[0] * 6 * u, t1[1] + n[1] * 6 * u], [t1[0] - n[0] * 6 * u, t1[1] - n[1] * 6 * u],
      [t1[0] + d[0] * l - n[0] * w, t1[1] + d[1] * l - n[1] * w], [t1[0] + d[0] * l + n[0] * w, t1[1] + d[1] * l + n[1] * w]], "#e2c070", 2.4 * u);
    for (const k of [-0.5, 0, 0.5]) p.stroke([[t1[0] + d[0] * 12 * u + n[0] * k * 8 * u, t1[1] + d[1] * 12 * u + n[1] * k * 8 * u], [t1[0] + d[0] * l + n[0] * k * w, t1[1] + d[1] * l + n[1] * k * w]], 1.4 * u, "#a8823a");
    p.band([[t1[0] + n[0] * 8 * u + d[0] * 8 * u, t1[1] + n[1] * 8 * u + d[1] * 8 * u], [t1[0] - n[0] * 8 * u + d[0] * 8 * u, t1[1] - n[1] * 8 * u + d[1] * 8 * u]], "#9a3b33", 3.5 * u, 1 * u);
  },
  magnifier(p, h, u, ang) {
    const a = rad(ang), d = [Math.sin(a), -Math.cos(a)], c = [h[0] + d[0] * 46 * u, h[1] + d[1] * 46 * u];
    p.band([h, [h[0] + d[0] * 26 * u, h[1] + d[1] * 26 * u]], "#6a4326", 5 * u, 1.4 * u, "round");
    p.ell(c[0], c[1], 22 * u, 22 * u, "rgba(200,235,255,0.55)", 0);
    p.ell(c[0], c[1], 22 * u, 22 * u, null, 6 * u); p.ell(c[0], c[1], 22 * u, 22 * u, null, 0);
    p.arc(c[0] - 6 * u, c[1] - 6 * u, 11 * u, 11 * u, 200, 260, 2.4 * u, "#ffffff");
  },
  flask(p, h, u, ang, heat = 0) { // frasco de vidro com "sangue"
    const c = [h[0], h[1] - 26 * u];
    p.ell(c[0], c[1], 20 * u, 18 * u, "rgba(215,240,255,0.6)", 0);
    p.clip(ellPts(c[0], c[1], 20 * u, 18 * u), () => { p.poly([[c[0] - 30 * u, c[1] - 2 * u + 2 * u * Math.sin(heat * 20)], [c[0] + 30 * u, c[1] - 2 * u - 2 * u * Math.sin(heat * 20)], [c[0] + 30 * u, c[1] + 30 * u], [c[0] - 30 * u, c[1] + 30 * u]], "#c8202c", 0);
      if (heat > 0) for (let i = 0; i < 4; i++) p.ell(c[0] - 10 * u + 7 * u * i, c[1] + 6 * u - ((heat * 9 + i * 0.37) % 1) * 14 * u, 2.6 * u, 2.6 * u, "#ff8a8a", 0); });
    p.poly([[c[0] - 5 * u, c[1] - 17 * u], [c[0] - 5 * u, c[1] - 36 * u], [c[0] + 5 * u, c[1] - 36 * u], [c[0] + 5 * u, c[1] - 17 * u]], "rgba(215,240,255,0.6)", 0);
    p.ell(c[0], c[1], 20 * u, 18 * u, null, 3.2 * u, -58, 238);
    p.stroke([[c[0] - 6 * u, c[1] - 16 * u], [c[0] - 6 * u, c[1] - 37 * u]], 3.2 * u); p.stroke([[c[0] + 6 * u, c[1] - 16 * u], [c[0] + 6 * u, c[1] - 37 * u]], 3.2 * u);
    p.arc(c[0] - 7 * u, c[1] - 5 * u, 9 * u, 9 * u, 190, 250, 2.2 * u, "#ffffff");
    p.dot(h[0], h[1], 5.5 * u);
  },
  hammer(p, h, u, ang) {
    const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]);
    p.band(R2([[h[0], h[1] + 12 * u], [h[0], h[1] - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
    p.poly(R2([[h[0] - 12 * u, h[1] - 58 * u], [h[0] + 20 * u, h[1] - 58 * u], [h[0] + 20 * u, h[1] - 42 * u], [h[0] - 12 * u, h[1] - 42 * u]]), "#7d848c", 2.2 * u);
  },
  torch(p, h, u, ang, t = 0) {
    const top = [h[0] + 6 * u, h[1] - 62 * u];
    p.band([[h[0] - 2 * u, h[1] + 14 * u], top], "#7a4b2a", 5 * u, 1.4 * u, "round");
    const fl = (s, col) => { const pts = []; for (let i = 0; i <= 16; i++) { const k = i / 16, ang2 = Math.PI * 2 * k; const r = s * (1 - 0.55 * Math.max(0, -Math.sin(ang2))); pts.push([top[0] + r * Math.cos(ang2) * 0.8 + Math.sin(t * 9 + k * 6) * 2 * u, top[1] - 8 * u + r * Math.sin(ang2) * (Math.sin(ang2) < 0 ? 2.2 : 0.9)]); } p.poly(pts, col, 0); };
    fl(16 * u, "#ff8a2a"); fl(10 * u, "#ffd84a");
  },
};

// ---- instrumentos (presos ao corpo; os braços são posados para alcançá-los) ----
const INSTR = {
  lute(p, tc, T, u, HH, t) { // alaúde: corpo de pera no quadril direito, braço até a mão esquerda
    const bx = tc[0] + 0.3 * T.a, by = tc[1] + 0.25 * HH, ang = rad(-38);
    const n0 = [bx - 14 * u, by - 10 * u], n1 = [bx - 14 * u + Math.cos(ang + Math.PI) * 120 * u, by - 10 * u + Math.sin(ang + Math.PI) * 120 * u];
    p.band([n0, n1], "#7a4b2a", 9 * u, 1.6 * u, "round");
    p.poly(rotPts([[n1[0] - 8 * u, n1[1] - 6 * u], [n1[0] - 22 * u, n1[1] + 10 * u], [n1[0] - 10 * u, n1[1] + 14 * u], [n1[0] + 4 * u, n1[1] + 2 * u]], 0, 0, 0), "#5a3420", 2 * u);
    const body = ellPts(bx, by, 40 * u, 32 * u, 0, 360, -38);
    p.gradFill(body, "#d89a4a", "#9a6326", rad(-120)); p.poly(body, null, 3.4 * u);
    p.ell(bx - 6 * u, by - 4 * u, 8 * u, 8 * u, "#3a2214", 2 * u);
    for (const k of [-2, 0, 2]) p.stroke([[n1[0] + k * u, n1[1] + k * u], [bx + 22 * u + k * u, by + 16 * u + k * u]], 0.9 * u, "#f4efe2");
    return { left: lerp2(n0, n1, 0.78), right: [bx + 8 * u + 5 * u * Math.sin(t * 22), by + 8 * u] };
  },
  drum(p, tc, T, u, HH, t) { // tambor na barriga
    const cx = tc[0], cy = tc[1] + 0.32 * HH, rx = 0.95 * T.a, ry = 0.12 * HH, h = 0.34 * HH;
    p.poly(rrect(cx - rx, cy - h / 2, cx + rx, cy + h / 2, 6 * u), "#f1ece0", 3.4 * u);
    p.line([[cx - rx + 8 * u, cy - h / 2 + 6 * u], [cx - rx / 2, cy + h / 2 - 6 * u], [cx, cy - h / 2 + 6 * u], [cx + rx / 2, cy + h / 2 - 6 * u], [cx + rx - 8 * u, cy - h / 2 + 6 * u]], INK, 2.5 * u, false);
    p.poly(rrect(cx - rx - 3 * u, cy + h / 2 - 7 * u, cx + rx + 3 * u, cy + h / 2 + 5 * u, 5 * u), "#c9373a", 3 * u);
    p.ell(cx, cy - h / 2, rx, ry, "#f7f3ea", 3.4 * u);
    p.poly(rrect(cx - rx - 3 * u, cy - h / 2 - 2 * u, cx + rx + 3 * u, cy - h / 2 + 8 * u, 5 * u), "#c9373a", 3 * u);
    const s = Math.sin(t * 26);
    return { left: [cx - 0.5 * rx, cy - h / 2 - 18 * u - 22 * u * Math.max(0, s)], right: [cx + 0.5 * rx, cy - h / 2 - 18 * u - 22 * u * Math.max(0, -s)], hitY: cy - h / 2 };
  },
  flute(p, tc, T, u, HH, t, mouthP) { // charamela: da boca para baixo à direita
    const m = mouthP, e = [m[0] + 70 * u, m[1] + 0.95 * HH];
    p.band([m, e], "#8a5a34", 7 * u, 1.6 * u, "round");
    p.poly([[e[0] - 10 * u, e[1] - 4 * u], [e[0] + 14 * u, e[1] + 22 * u], [e[0] + 26 * u, e[1] + 2 * u]], "#d8a95a", 2.4 * u);
    for (let i = 0; i < 4; i++) p.dot(m[0] + (i + 2) * 0.14 * (e[0] - m[0]), m[1] + (i + 2) * 0.14 * (e[1] - m[1]), 2.2 * u);
    const wig = 3 * u * Math.sin(t * 18);
    return { left: lerp2(m, e, 0.32 + 0.01 * wig), right: lerp2(m, e, 0.62) };
  },
};

/** corpo de frente com poses livres.
 *  arms: [{a, e, front}] por lado [esq, dir]: a = ângulo do ombro (0 = pendurado, 90 = para o lado, 180 = para cima),
 *        e = dobra do cotovelo (+ = sobe), em graus; front = desenhar à frente do tronco.
 *  legs: {l, r} 0..1 = quanto cada joelho sobe (dança), crouch 0..1, spread
 *  prop: {kind, side, ang, heat} na mão; instr: "lute" | "drum" | "flute"; t = tempo (s) para animar objetos */
export const person = (p, o, opts = {}) => {
  const { expr = "neutral", look = 0, blink = 0, light = DEF_LIGHT, facing = 0, seed = 1, arms = [{ a: 8, e: 6 }, { a: 8, e: 6 }],
    legs = {}, tilt = 0, headTilt = 0, prop = null, instr = null, t = 0, sweat = 0, skirtSwish = 0 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, lid = lidOf(blink), two = Math.PI * 2;
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975;
  const thick = thickAngle(light), ow = 5 * u;
  const crouch = legs.crouch || 0, legLen = Bd.legs * HH;
  const torsoBot = sole - legLen * (1 - 0.12 * crouch), chin = torsoBot - Bd.torso * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const legCol = mix(o.pants, INK, 0.55), footCol = o.boots, legW = 5.8 * u, footW = 7.5 * u;
  const longSkirt = !!o.dress;
  // ---- pernas ----
  p.rot = null;
  for (const side of [-1, 1]) {
    const k = clamp(side < 0 ? legs.l || 0 : legs.r || 0, 0, 1), sp = legs.spread || 0;
    const hx = 300 + side * 15 * u, fx = 300 + side * (22 + 10 * sp + 14 * k) * u;
    const fy = sole - 4 * u - k * 0.5 * legLen;
    const kn = [hx + side * (6 + 30 * k + 6 * crouch) * u, (hipY + fy) / 2 - k * 0.18 * legLen];
    if (longSkirt && k < 0.05) { p.stroke([[fx, sole - 0.4 * HH], [fx, sole - 4 * u]], legW, legCol); }
    else p.stroke(curve([hx, hipY], kn, [fx, fy]), legW, legCol);
    footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u - k * 6 * u], footW, footCol);
  }
  // ---- tronco gira em torno do quadril ----
  const A = tilt;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const T = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const shoulder = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const armCol = mix(o.sleeves || o.jacket, INK, 0.45), Lu = 0.47 * HH, Lf = 0.45 * HH;
  const armPts = (side, A0) => {
    const S = shoulder(side), a = rad(A0.a), d = [side * Math.sin(a), Math.cos(a)], E = [S[0] + d[0] * Lu, S[1] + d[1] * Lu];
    const a2 = rad(A0.a + (A0.e || 0)), d2 = [side * Math.sin(a2), Math.cos(a2)];
    return [S, E, [E[0] + d2[0] * Lf, E[1] + d2[1] * Lf]];
  };
  // instrumentos definem onde as mãos vão (IK simples de dois ossos até o alvo)
  let instrHands = null;
  const reach = (side, target) => { const S = shoulder(side), dx = target[0] - S[0], dy = target[1] - S[1], dd = clamp(Math.hypot(dx, dy), 1, Lu + Lf - 1);
    const A1 = Math.acos(clamp((Lu * Lu + dd * dd - Lf * Lf) / (2 * Lu * dd), -1, 1)), base = Math.atan2(dy, dx), k = base + side * A1;
    const E = [S[0] + Lu * Math.cos(k), S[1] + Lu * Math.sin(k)]; return [S, E, target]; };
  const drawArm = (pts) => { p.stroke(curve(pts[0], pts[1], pts[2]), 5.2 * u, armCol); p.dot(pts[2][0], pts[2][1], 5.5 * u); };
  const armList = [-1, 1].map((side, i) => ({ side, pts: armPts(side, arms[i]), front: !!arms[i].front }));
  for (const a of armList) if (!a.front && !instr) drawArm(a.pts);
  // ---- roupa ----
  const skirt = () => {
    const D = { a: 0.5 * W * 1.0, b: 0.5 * ((sole - 0.36 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.38, asym: 0.03 * facing, rot: rad(skirtSwish), noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.36 * HH - D.b, D);
    p.gradFill(dp, o.dress, mul(o.dress, SH_CLOTH), light);
    if (o.apron) p.clip(dp, () => p.poly(rrect(300 - 0.3 * W, torsoBot - 0.05 * HH, 300 + 0.3 * W, sole - 0.45 * HH, 12 * u), o.apron, 0));
    if (o.robe) p.clip(dp, () => p.band([[300, chin], [300, sole]], shade(o.dress, 0.75), 2.2 * u, 0));
    p.inkRing(dp, ow, thick);
    if (o.apron) p.poly(rrect(300 - 0.3 * W, torsoBot - 0.05 * HH, 300 + 0.3 * W, sole - 0.45 * HH, 12 * u), null, 2.4 * u);
  };
  if (longSkirt) skirt();
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.apron && !longSkirt) p.poly(rrect(tcx - 0.62 * T.a, chin + 0.2 * HH, tcx + 0.62 * T.a, torsoBot + 0.3 * HH, 10 * u), o.apron, 2.4 * u);
    
    if (o.belt) p.band([[tcx - 1.2 * T.a, torsoBot - 0.18 * HH], [tcx + 1.2 * T.a, torsoBot - 0.18 * HH]], o.belt, 0.07 * HH, 1.4 * u);
    if (o.robe) p.band([[tcx, chin], [tcx, torsoBot + 0.2 * HH]], shade(o.jacket, 0.7), 2.2 * u, 0);
    if (o.sleeves) for (const s of [-1, 1]) p.ell(tcx + s * 0.8 * T.a, chin + 0.2 * HH, 0.3 * T.a, 0.22 * HH, o.sleeves, 0);
  });
  p.inkRing(tp, ow, thick);
  if (o.collar) p.poly(ellPts(tcx, chin + 0.03 * HH, 0.62 * T.a, 0.07 * HH, 0, 180), o.collar, 2.4 * u);
  // instrumento + braços que o tocam
  if (instr) {
    const mouthP = [300 + 8 * u * facing, hc + 0.2 * W + 2 * u];
    instrHands = INSTR[instr](p, [tcx, chin + 0.2 * HH], T, u, HH, t, mouthP);
    for (const a of armList) drawArm(reach(a.side, a.side < 0 ? instrHands.left : instrHands.right));
    if (instr === "drum") for (const [side, hd] of [[-1, instrHands.left], [1, instrHands.right]]) p.band([hd, [hd[0] - side * 18 * u, hd[1] - 30 * u]], "#d8b07a", 3 * u, 1.2 * u, "round");
  }
  for (const a of armList) if (a.front && !instr) drawArm(a.pts);
  if (prop) {
    const hand = armList[prop.side > 0 ? 1 : 0].pts[2];
    PROP[prop.kind](p, hand, u, prop.ang || 0, prop.heat ?? t);
  }
  // ---- cabeça (gira com o tronco + inclinação própria) ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  if (o.hat === "hood") { const hb = blobPts(300, hc + 0.1 * H.b, { ...H, a: H.a * 1.22, b: H.b * 1.18, asym: 0, seed: H.seed + 3 }); p.shadedFill(hb, o.hood, mul(o.hood, SH_CLOTH), light, H.a * 1.2); p.inkRing(hb, ow * 0.85, thick); }
  if (o.hat === "coif") { const hb = blobPts(300, hc + 0.06 * H.b, { ...H, a: H.a * 1.1, b: H.b * 1.1, asym: 0, seed: H.seed + 3 }); p.shadedFill(hb, "#f6f2e8", "#d9d3c6", light, H.a * 1.1); p.inkRing(hb, ow * 0.85, thick); }
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (o.beard) { const bp = blobPts(300 + 6 * u * facing, hc + 0.62 * H.b, { a: 0.62 * H.a, b: 0.48 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.2, asym: 0, rot: 0, noise: 0.01, seed: seed + 4 }); p.shadedFill(bp, o.beard, mul(o.beard, SH_FELT), light, H.a * 0.6); p.inkRing(bp, ow * 0.8, thick); }
  hat1518(p, o, hp, H, 300, hc, light, seed, facing);
  const brim = o.hat === "straw" || o.hat === "beret" || o.hat === "feather" || o.hat === "baker";
  faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
  if (sweat > 0) for (let i = 0; i < 3; i++) {
    const ph = (t * 1.6 + i / 3) % 1, x = 300 + (i - 1) * 0.9 * H.a + (i - 1) * 10 * u, y = hc - 0.6 * H.b + ph * 0.9 * H.b;
    p.ell(x, y, 3.2 * u, 4.6 * u, "#9fd4ff", 2 * u);
  }
  p.rot = null;
  return { hc, chin, hipY, u, HH, W };
};

/** pose de dança procedural (determinística por quadro): devolve opts parciais para person() + pulo vertical (m) */
export const dancePose = (t, seed, k = 1, style = 0) => {
  const r = (n) => rnd(seed, n), sp = 1.6 + 0.9 * r(1), ph = r(2) * 6.283, w = t * sp * 6.283 + ph;
  const st = (style + Math.floor(r(3) * 4)) % 4;
  const s = Math.sin(w), c = Math.cos(w), s2 = Math.sin(2 * w);
  let arms, legs, tilt;
  if (st === 0) { arms = [{ a: 150 + 25 * s, e: 10 }, { a: 150 - 25 * s, e: 10 }]; legs = { l: Math.max(0, s) * 0.8, r: Math.max(0, -s) * 0.8 }; tilt = 7 * s; }
  else if (st === 1) { arms = [{ a: 95 + 45 * s, e: 55 }, { a: 40 - 30 * s, e: -40 }]; legs = { l: Math.max(0, -s) * 0.7, r: Math.max(0, s) * 0.6, spread: 0.3 }; tilt = -9 * s; }
  else if (st === 2) { arms = [{ a: 170, e: 0 }, { a: 120 + 40 * c, e: 30 }]; legs = { l: Math.max(0, s2) * 0.5, r: Math.max(0, -s2) * 0.5 }; tilt = 5 * c; }
  else { arms = [{ a: 60 + 50 * Math.max(0, s), e: 80 }, { a: 60 + 50 * Math.max(0, -s), e: 80 }]; legs = { l: Math.max(0, s) * 0.9, r: Math.max(0, -s) * 0.9, crouch: 0.3 }; tilt = 10 * s; }
  const scale = (A) => ({ a: 8 + (A.a - 8) * k, e: 6 + (A.e - 6) * k });
  return { arms: arms.map(scale), legs: { l: (legs.l || 0) * k, r: (legs.r || 0) * k, spread: legs.spread || 0, crouch: (legs.crouch || 0) * k },
    tilt: tilt * k, headTilt: -0.6 * tilt * k, skirtSwish: 3 * s * k, hop: 0.07 * k * Math.abs(Math.sin(w)), phase: (w / 6.283) % 1 };
};
export const PROPS = PROP;
/** cartão de inserto: mão segurando o frasco em close (600x1000), heat 0..1, pop 0..1 (rolha voando) */
export const flaskInsert = (p, heat, t, pop) => {
  const u = 6.2, h = [300, 760];
  p.stroke(curve([120, 1000], [180, 880], [h[0] - 10, h[1] + 10]), 5.2 * u, mix("#36314a", INK, 0.45));
  p.dot(h[0], h[1], 5.5 * u);
  PROP.flask(p, h, u, 0, heat > 0 ? t : 0);
  if (pop <= 0) { p.poly(rrect(h[0] - 7 * u, h[1] - 26 * u - 46 * u, h[0] + 7 * u, h[1] - 26 * u - 34 * u, 2 * u), "#a8744a", 2.4 * u); }
  else { const y = h[1] - 72 * u - pop * 420, x = h[0] + pop * 140; p.poly(rotPts(rrect(x - 7 * u, y, x + 7 * u, y + 12 * u, 2 * u), pop * 8, x, y + 6 * u), "#a8744a", 2.4 * u); }
  for (let i = 0; i < 4; i++) { const ph = (t * 0.9 + i / 4) % 1; if (heat * 4 < i) continue; const r = (10 + 26 * ph) * (pop > 0 ? 1.5 : 1);
    p.ell(h[0] + Math.sin(ph * 9 + i) * 30, h[1] - 300 - ph * 420, r, r * 0.8, `rgba(255,255,255,${(0.85 * (1 - ph)).toFixed(3)})`, 0); }
};
