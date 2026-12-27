// Gerado de mromidev/claude-animated-shorts templates/bridge/toon.ts (MIT) com module.stripTypeScriptTypes
// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
                                   
const SH_SKIN     = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH     = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT     = [0.62, 0.62, 0.7];

                                              
                      
                                                                                                                             
                                                                                                                                
                
  
                           

const rad = (d        ) => (d * Math.PI) / 180;
const clamp = (x        , a        , b        ) => Math.max(a, Math.min(b, x));
export const mul = (c        , m    ) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v        , k        ) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c        , k        ) => mul(c, [k, k, k]);
export const mix = (a        , b        , t        ) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s        ) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed        , k        ) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts      , a        , cx        , cy        )       =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q    , a        , c    )     => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a    , b    , t        )     => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a    , k    , b    , n = 10)       => {
  const c     = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out       = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN         = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER         = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID         = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT         = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra                  = {})         => {
  const o         = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0)         => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o         = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g                          ;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot                  = null;
  constructor(g                          ) { this.g = g; }
  P(x        , y        )     {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts      , close         ) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts      , fill               , ol         ) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx        , cy        , rx        , ry        , fill               , ol         , a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts      , fill        , w        , ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts      , w        , fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx        , cy        , rx        , ry        , a0        , a1        , w        , fill = INK) {
    const pts       = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx        , cy        , r        , fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts      , fn            ) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts      , base        , shadow        , light        , R        , shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts      , base        , shadow        , light        , flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts      , w0        , thick        , k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out       = [], inn       = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r      ) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts      , fill        , w        , rim        , cap                = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx        , cy        , rx        , ry        , a0 = 0, a1 = 360, rot = 0, n = 48)       => {
  const r = rad(rot), pts       = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0        , y0        , x1        , y1        , r        , n = 8)       => {
  const pts       = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p     , a    , b    , wa        , wb        , col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
                                                                                                                                             

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx        , cy        , B      , n = 72)       => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts       = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed        , a = 118, facing = 0)       => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (Math.abs(facing) < 1 ? facing + (1 - Math.abs(facing)) * (rnd(seed, 6) < 0.5 ? -1 : 1) : facing),   // virada parcial (direcao.js); em 0 e ±1 é igual ao de antes
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light        ) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
                                                                                                                                
                                                 
                                                                                                               
                                                                                                                            
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE                                                                             = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  wink: { eye: ["happy", "dot"], brow: [-2, -5], mouth: "smirk" },
  sad: { eye: ["lid", "lid"], brow: [-3, 3], mouth: "frown" },
};
const halfLid = (k      )       => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k      , lid        )       =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b                              ) => (Array.isArray(b) ? b : b === true ? 1 : Number(b) || 0);
/** `expr` pode ser o nome de sempre ou um objeto { eye, brow, mouth, k (largura da boca), lid, suor } montado por atuacao.js */
const faceOf = (expr) => (typeof expr === "string" ? FACE[expr] : expr);
const lidDe = (lid, i) => (Array.isArray(lid) ? lid[i] : lid);
export const ROSTOS = FACE;

const eye = (p     , kind      , x        , ey        , u        , side        , look        , skin        ) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "fundo": p.ell(x, ey, 9.5 * u, 12.5 * u, INK, 0); p.dot(lx, ey + 1.5 * u, 2.7 * u, "#e6f7ff"); break; // olho fundo de assombração (sertao.js)
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s       = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p     , mx        , y        , rx        , ry        , u        , tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p     , kind        , mx        , my        , u        , k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s       = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p     , cx        , cy        , W        , expr      , facing        , look        , lid        , brim         ,
  skin        , moustache         , stout = false) => {
  const u = W / 100, F = faceOf(expr), fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const ie = (facing ? side === Math.sign(facing) : side > 0) ? 1 : 0, kind = eyeKind(F.eye[ie], Math.max(lidDe(lid, ie), F.lid || 0));
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else if (!globalThis.__noBrows) taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u); // sem sobrancelhas: opts.noBrows
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u, F.k ?? 1);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous" || F.suor) p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p     , hx        , hy        , W        , expr      , lid        , brim         , skin        , moustache         , stout = false) => {
  const u = W / 100, F = faceOf(expr), ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], Math.max(lidDe(lid, 1), F.lid || 0));
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62 * (F.k ?? 1));
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous" || F.suor) p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p     , o        , H      , cx        , hc        , light        , thick        , ow        , side         ) => {
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p     , o        , hp      , H      , cx        , hc        , light        , seed        , facing        , side         ) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts      ) => rotPts(pts, a, cx, hc);
  const sag = (yb        , wb        )       => {
    const base       = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
    const keep = (x        , y        ) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03]      );
    if (arc.length < 3) return;
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap  : o.hair ;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

// ---------------- bodies ----------------
                                
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
                                                                    

const BUILD                                                                        = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

                         
                                                                                                                                            
                                                               
                                                                                      
                                                     
  

const footStroke = (p     , a    , b    , w        , col        ) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

export const bodyFront = (p     , o        , opts           ) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h     = [300 + side * 15 * u, hipY], k     = [300 + side * 36 * u, hipY + 0.2 * HH], f     = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs                 = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]]         ) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k     = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const T       = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side        )     => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side        , fwd        )               => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0     = [300 + 47 * u, torsoBot + 0.12 * HH], R1     = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
                                                   
  const arms        = [];
  if (mode === "sit") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const drawArm = (a     ) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u); };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0     = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D       = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress , mul(o.dress , SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw       = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt , 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
  }
  // in front of the body: hands holding props
  for (const a of arms) if (a.front) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts      ) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
  p.rot = null;
};

                        
                                                                                                                                    
                                                                                                                         
                                                 
                                                                                                     
                          
  

/** two-bone leg, knee bending forward (+x) */
const ik = (hip    , ank    , l1        , l2        )     => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p     , o        , opts          ) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H       = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
                                                        
  const legs         = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph        ) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]]         )
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]]         ) {
      const knee     = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip     = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u]      ) : ik(hip, L.ank, l1, l2);
    const hp0     = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T       = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S     = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang        )               => {
    const e     = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0     = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1     = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near              , far                     ;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN     = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg     = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt , 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (!o.dress) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol); p.dot(near[2][0], near[2][1], 5.5 * u);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p     , o        , kick        , expr      , light = DEF_LIGHT, blink         = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p     , kind        , col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p     , t        , col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p     , t        ) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts       = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p     , t        ) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p     , t        ) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts       = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p     , t        ) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p     , t        ) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p     ) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]]                                          ) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p     , seed        ) => {
  const blobs                             = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p     , col        ) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p     , col        ) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]]         ) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p     ) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p     ) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p     , col        ) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]]         ) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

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
  disgust: { eye: ["squeeze", "lid"], brow: [4, -2], mouth: "teeth" },
  amazed: { eye: ["shock", "shock"], brow: [-8, -7], mouth: "O" },
  sheepish: { eye: ["happy", "happy"], brow: [-3, 3], mouth: "wave" },
  suspicious: { eye: ["slit", "lid"], brow: [5, -4], mouth: "dash" },
  deadpan: { eye: ["lid", "lid"], brow: [1, 1], mouth: "dash" },
  hopeful: { eye: ["dot", "dot"], brow: [-5, 2], mouth: "smile" },
  malicia: { eye: ["lid", "lid"], brow: [-8, 4], mouth: "smirk" },
  embarrassed: { eye: ["small", "small"], brow: [-4, 3], mouth: "wave" },
  confident: { eye: ["lid", "lid"], brow: [2, 2], mouth: "smirk" },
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
  } else if (o.hat === "bob") { // risca de lado e onda sobre a testa
    const at = (x, y) => [cx + x * H.a, hc + y * H.b], onda = (P) => p.poly(R(P.map(([x, y]) => at(x, y))), o.hair, ow * 0.8);
    const cc = (P) => { const q = []; for (let i = 0; i < P.length - 1; i++) { const A = P[Math.max(0, i - 1)], B = P[i], C = P[i + 1], D = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < 6; j++) { const t = j / 6, m = (k) => 0.5 * (2 * B[k] + (C[k] - A[k]) * t + (2 * A[k] - 5 * B[k] + 4 * C[k] - D[k]) * t * t + (3 * B[k] - A[k] - 3 * C[k] + D[k]) * t * t * t); q.push([m(0), m(1)]); } } q.push(P[P.length - 1]); return q; };
    onda(cc([[-0.34, -1.04], [0.2, -1.12], [0.72, -0.9], [1.08, -0.36], [1.14, 0.2], [1.0, 0.44], [0.9, 0.1], [0.72, -0.26], [0.3, -0.44], [-0.1, -0.62], [-0.34, -1.04]]));
    onda(cc([[-0.3, -1.04], [-0.72, -0.9], [-1.08, -0.36], [-1.14, 0.2], [-1.0, 0.44], [-0.92, 0.06], [-0.74, -0.34], [-0.44, -0.66], [-0.3, -1.04]]));
    for (const q of [[[0.0, -0.94], [0.5, -0.74], [0.9, -0.26]], [[-0.5, -0.86], [-0.84, -0.5], [-0.98, -0.02]]]) p.stroke(R(cc(q.map(([x, y]) => at(x, y)))), 1.8 * u, mix(o.hair, "#ffffff", 0.28));
  } else if (o.hat === "wig") { // peruca egípcia preta (franja na frente; as laterais são desenhadas atrás da cabeça)
    const cut = cap(0.4, o.wig || "#1b1512", 1.06, false);
    if (cut) for (let i = -3; i <= 3; i++) p.stroke([[cx + i * 0.26 * H.a, cut - 0.12 * HH], [cx + i * 0.26 * H.a, cut - 2 * u]], 1.4 * u, "#3a2e28");
  } else if (o.hat === "tiara") { // gorro persa alto, de feltro
    const yb = crown + 0.24 * HH, ht = 0.62 * HH, w0 = 0.86 * H.a, col = o.tiara || "#a8682f";
    const pts = R([[cx - w0, yb], [cx - w0 * 0.95, yb - ht * 0.8], [cx - w0 * 0.6, yb - ht], [cx + w0 * 0.6, yb - ht], [cx + w0 * 0.95, yb - ht * 0.8], [cx + w0, yb]]);
    p.shadedFill(pts, col, mul(col, SH_FELT), light, H.a, 0.4); p.poly(pts, null, ow);
    for (const k of [-0.45, 0, 0.45]) p.stroke(R([[cx + k * w0, yb - 2 * u], [cx + k * w0 * 0.8, yb - ht + 4 * u]]), 1.4 * u, shade(col, 0.7));
    p.band(R([[cx - w0, yb - 0.05 * HH], [cx + w0, yb - 0.05 * HH]]), shade(col, 0.75), 0.06 * HH, 1.2 * u);
  } else if (o.hat === "crownP") { // coroa persa dourada com ameias
    const yb = crown + 0.22 * HH, ht = 0.42 * HH, w0 = 0.84 * H.a, gold = "#e8b53a", pts = [];
    pts.push([cx - w0, yb]); const n = 5;
    for (let i = 0; i <= n; i++) { const x0 = cx - w0 + (2 * w0 * i) / n; pts.push([x0, yb - ht]); if (i < n) { const x1 = x0 + w0 / n; pts.push([x1 - 6 * u, yb - ht]); pts.push([x1 - 6 * u, yb - ht * 0.78]); pts.push([x1 + 6 * u, yb - ht * 0.78]); pts.push([x1 + 6 * u, yb - ht]); } }
    pts.push([cx + w0, yb]);
    const rp = R(pts); p.shadedFill(rp, gold, "#b8862a", light, H.a, 0.4); p.poly(rp, null, ow);
    for (const k of [-0.5, 0, 0.5]) { const [jx, jy] = R([[cx + k * w0, yb - ht * 0.4]])[0]; p.ell(jx, jy, 5 * u, 6 * u, k ? "#2f6a9a" : "#c9373a", 1.6 * u); }
  } else if (o.hat === "crownK") { // coroa real europeia (EP13): veludo vermelho, aro dourado, 5 pontas com pérolas
    const yb = crown + 0.2 * HH, ht = 0.5 * HH, w0 = 0.8 * H.a, gold = "#e8b53a";
    const vel = R([[cx - w0 * 0.8, yb - ht * 0.3], [cx - w0 * 0.62, yb - ht * 0.92], [cx, yb - ht * 1.08], [cx + w0 * 0.62, yb - ht * 0.92], [cx + w0 * 0.8, yb - ht * 0.3]]);
    p.shadedFill(vel, "#c0302a", "#8a1c26", light, H.a, 0.4); p.poly(vel, null, ow);
    const pts = [[cx - w0, yb]], n = 4;
    for (let i = 0; i <= n; i++) { const x0 = cx - w0 + (2 * w0 * i) / n; pts.push([x0, yb - ht]); if (i < n) pts.push([x0 + w0 / n, yb - ht * 0.42]); }
    pts.push([cx + w0, yb]);
    const rp = R(pts); p.shadedFill(rp, gold, "#b8862a", light, H.a, 0.4); p.poly(rp, null, ow);
    for (let i = 0; i <= n; i++) { const [jx, jy] = R([[cx - w0 + (2 * w0 * i) / n, yb - ht - 5 * u]])[0]; p.ell(jx, jy, 6.5 * u, 6.5 * u, "#f6f2e8", 1.6 * u); }
    p.band(R([[cx - w0, yb - 0.07 * HH], [cx + w0, yb - 0.07 * HH]]), "#d9a02a", 0.09 * HH, 1.2 * u);
    for (const k of [-0.5, 0, 0.5]) { const [jx, jy] = R([[cx + k * w0, yb - 0.07 * HH]])[0]; p.ell(jx, jy, 5 * u, 6 * u, k ? "#2f6a9a" : "#c9373a", 1.6 * u); }
  } else if (o.hat === "slouch" || o.hat === "bush") { // chapéu australiano de aba larga (slouch: aba esquerda dobrada para cima, com insígnia)
    const yb = crown + 0.22 * HH, col = o.hatCol || (o.hat === "slouch" ? "#9a8452" : "#8a6a42"), dk = shade(col, 0.72);
    const body = R([[cx - 0.66 * H.a, yb], [cx - 0.58 * H.a, yb - 0.36 * HH], [cx - 0.2 * H.a, yb - 0.42 * HH], [cx, yb - 0.34 * HH], [cx + 0.2 * H.a, yb - 0.42 * HH], [cx + 0.58 * H.a, yb - 0.36 * HH], [cx + 0.66 * H.a, yb]]);
    if (o.hat === "slouch") { const up = R([[cx - 0.62 * H.a, yb + 2 * u], [cx - 1.42 * H.a, yb - 0.06 * HH], [cx - 1.3 * H.a, yb - 0.42 * HH], [cx - 0.62 * H.a, yb - 0.3 * HH]]);
      p.shadedFill(up, col, dk, light, H.a, 0.4); p.poly(up, null, ow); const [bx, by] = R([[cx - 0.98 * H.a, yb - 0.2 * HH]])[0]; p.ell(bx, by, 7 * u, 7 * u, "#d9b45a", 1.8 * u); }
    p.shadedFill(body, col, dk, light, H.a, 0.4); p.poly(body, null, ow);
    p.clip(body, () => p.band(R([[cx - H.a, yb - 0.07 * HH], [cx + H.a, yb - 0.07 * HH]]), o.hatBand || "#4a3a26", 0.08 * HH, 0.8 * u));
    const [bx, by] = R([[o.hat === "slouch" ? cx + 0.35 * H.a : cx, yb + 2 * u]])[0];
    p.ell(bx, by, (o.hat === "slouch" ? 1.05 : 1.5) * H.a, 0.08 * HH, shade(col, 0.9), ow, 0, 360, deg);
  } else if (o.hat === "peaked") { // quepe de oficial: copa, faixa colorida, pala preta
    const yb = crown + 0.24 * HH, col = o.hatCol || "#8a7a4a", band = o.hatBand || "#4a3a26";
    const top = R(ellPts(cx, yb - 0.3 * HH, 1.12 * H.a, 0.17 * HH, 0, 360));
    const wall = R([[cx - 0.86 * H.a, yb], [cx - 1.0 * H.a, yb - 0.3 * HH], [cx + 1.0 * H.a, yb - 0.3 * HH], [cx + 0.86 * H.a, yb]]);
    p.shadedFill(wall, col, shade(col, 0.75), light, H.a, 0.4); p.poly(wall, null, ow);
    p.shadedFill(top, col, shade(col, 0.8), light, H.a, 0.4); p.poly(top, null, ow);
    p.band(R([[cx - 0.9 * H.a, yb - 0.07 * HH], [cx + 0.9 * H.a, yb - 0.07 * HH]]), band, 0.1 * HH, 1.2 * u);
    const [bx, by] = R([[cx, yb - 0.17 * HH]])[0]; p.ell(bx, by, 6 * u, 6 * u, "#e8b53a", 1.6 * u);
    p.poly(R(ellPts(cx + 6 * u * (facing || 0), yb + 1 * u, 0.92 * H.a, 0.12 * HH, 0, 180)), "#1b1512", ow * 0.8);
  } else if (o.hat === "kepi") { // quepe americano de 1859: copa baixa e inclinada, pala preta
    const yb = crown + 0.22 * HH, ht = 0.36 * HH, col = o.hatCol || "#24305a";
    const wall = R([[cx - 0.88 * H.a, yb], [cx - 0.76 * H.a, yb - ht], [cx + 0.7 * H.a, yb - ht * 0.8], [cx + 0.88 * H.a, yb]]);
    p.shadedFill(wall, col, shade(col, 0.72), light, H.a, 0.4); p.poly(wall, null, ow);
    p.clip(wall, () => p.band(R([[cx - H.a, yb - 0.05 * HH], [cx + H.a, yb - 0.05 * HH]]), shade(col, 0.7), 0.06 * HH, 0.8 * u));
    const [bx, by] = R([[cx, yb - 0.19 * HH]])[0]; p.ell(bx, by, 8 * u, 5 * u, "#e8b53a", 1.6 * u);
    p.poly(R(ellPts(cx + 6 * u * (facing || 0), yb + 1 * u, 0.9 * H.a, 0.11 * HH, 0, 180)), "#1b1512", ow * 0.8);
  } else if (o.hat === "bicorne") { // chapéu de almirante (bicorne de lado a lado), com galão dourado
    const yb = crown + 0.22 * HH, w0 = 1.55 * H.a, ht = 0.5 * HH;
    const pts = R([...ellPts(cx, yb, w0, ht, 180, 360), [cx + w0 * 0.92, yb + 0.05 * HH], [cx - w0 * 0.92, yb + 0.05 * HH]]);
    p.shadedFill(pts, "#23212a", "#121116", light, w0, 0.4); p.poly(pts, null, ow);
    p.clip(pts, () => p.line(R(ellPts(cx, yb + 2 * u, w0 - 5 * u, ht - 5 * u, 182, 358)), "#e8b53a", 3 * u, false));
    const [kx, ky] = R([[cx + 0.45 * H.a, yb - 0.24 * HH]])[0]; p.ell(kx, ky, 12 * u, 12 * u, "#1b1512", 2 * u); p.ell(kx, ky, 6 * u, 6 * u, "#e8b53a", 0);
  } else if (o.hat === "pickel") { // capacete prussiano com ponta dourada
    const yb = crown + 0.26 * HH, col = "#1f1d26";
    const dome = R([...ellPts(cx, yb, 0.98 * H.a, 0.44 * HH, 180, 360)]);
    p.shadedFill(dome, col, "#0f0e12", light, H.a, 0.4); p.poly(dome, null, ow);
    p.poly(R([[cx - 8 * u, yb - 0.42 * HH], [cx, yb - 0.8 * HH], [cx + 8 * u, yb - 0.42 * HH]]), "#e8b53a", 2.2 * u);
    const [ex, ey] = R([[cx, yb - 0.2 * HH]])[0]; p.ell(ex, ey, 15 * u, 17 * u, "#e8b53a", 2 * u); p.dot(ex, ey, 4.5 * u, "#a8762a");
    p.poly(R(ellPts(cx + 6 * u * (facing || 0), yb + 1 * u, 0.92 * H.a, 0.1 * HH, 0, 180)), "#1b1512", ow * 0.8);
  } else if (o.hat === "bowler") { // chapéu-coco de 1925: copa redonda e aba curta virada
    const yb = crown + 0.26 * HH, col = o.hatCol || "#2b2730";
    const dome = R([...ellPts(cx, yb, 0.86 * H.a, 0.5 * HH, 180, 360)]);
    p.shadedFill(dome, col, shade(col, 0.6), light, H.a, 0.4); p.poly(dome, null, ow);
    p.clip(dome, () => p.band(R([[cx - H.a, yb - 0.08 * HH], [cx + H.a, yb - 0.08 * HH]]), o.hatBand || "#4a3a34", 0.09 * HH, 0.6 * u));
    p.ell(...R([[cx, yb + 0.01 * HH]])[0], 1.12 * H.a, 0.07 * HH, shade(col, 0.8), ow, 0, 360, deg);
  } else if (o.hat === "helmet") { // capacete de 1944
    const yb = crown + 0.32 * HH, col = o.hatCol || "#5d6a3a";
    const dome = R([...ellPts(cx, yb, 1.12 * H.a, 0.52 * HH, 180, 360), [cx + 1.2 * H.a, yb + 0.04 * HH], [cx - 1.2 * H.a, yb + 0.04 * HH]]);
    p.shadedFill(dome, col, shade(col, 0.68), light, H.a, 0.4);
    if (o.elmo) p.clip(dome, () => { const L = Math.sign(light || 1) * -1;   // elmo de aço: reflexo desenhado, faixa da borda e rebites
      p.poly(R(ellPts(cx - L * 0.50 * H.a, yb - 0.02 * HH, 0.86 * H.a, 0.62 * HH, 0, 360)), shade(col, 0.80), 0);
      p.poly(R(ellPts(cx + L * 0.16 * H.a, yb - 0.02 * HH, 0.92 * H.a, 0.46 * HH, 0, 360)), col, 0);
      p.poly(R([...ellPts(cx + L * 0.40 * H.a, yb - 0.10 * HH, 0.46 * H.a, 0.33 * HH, 0, 360)]), "#c6d2dc", 0); p.poly(R(ellPts(cx + L * 0.50 * H.a, yb - 0.27 * HH, 0.17 * H.a, 0.10 * HH, 0, 360)), "#ffffff", 0);
      p.poly(R([[cx - 1.3 * H.a, yb - 0.09 * HH], [cx + 1.3 * H.a, yb - 0.09 * HH], [cx + 1.3 * H.a, yb + 0.05 * HH], [cx - 1.3 * H.a, yb + 0.05 * HH]]), shade(col, 0.72), 0); for (let i = -3; i <= 3; i++) if (Math.abs(i) > 1) p.ell(...R([[cx + i * 0.32 * H.a, yb - 0.02 * HH]])[0], 2.6 * u, 2.6 * u, "#dfe6ea", 0); });
    p.poly(dome, null, ow);
    for (const sx of [-1, 1]) p.stroke(R([[cx + sx * 1.0 * H.a, yb + 0.04 * HH], [cx + sx * 0.85 * H.a, hc + 0.8 * H.b]]), 2.2 * u, "#4a3a26");
  } else if (o.hat === "nurse") { // touca de enfermeira com cruz vermelha
    cap(0.3, o.hair || "#7a4b2a", 1.04, true);
    const yb = crown + 0.14 * HH, pts = R([[cx - 0.6 * H.a, yb], [cx - 0.48 * H.a, yb - 0.22 * HH], [cx + 0.48 * H.a, yb - 0.22 * HH], [cx + 0.6 * H.a, yb]]);
    p.poly(pts, "#ffffff", ow * 0.8); const [rx, ry] = R([[cx, yb - 0.11 * HH]])[0];
    p.stroke([[rx - 7 * u, ry], [rx + 7 * u, ry]], 3.4 * u, "#c9373a"); p.stroke([[rx, ry - 7 * u], [rx, ry + 7 * u]], 3.4 * u, "#c9373a");
  } else if (o.hat === "turban") { // turbante enrolado (Zanzibar, 1896): faixas diagonais, faixa colorida e joia
    const col = o.turban || "#f4efe2", yb = crown + 0.3 * HH;
    const dome = R([...ellPts(cx, yb - 0.06 * HH, 1.16 * H.a, 0.52 * HH, 180, 360), [cx + 1.1 * H.a, yb + 0.05 * HH], [cx - 1.1 * H.a, yb + 0.05 * HH]]);
    p.shadedFill(dome, col, mul(col, SH_FELT), light, H.a, 0.4); p.poly(dome, null, ow);
    p.clip(dome, () => { for (let i = 0; i < 4; i++) p.stroke(R([[cx - 1.2 * H.a, yb - (0.02 + 0.13 * i) * HH], [cx + 1.2 * H.a, yb - (0.2 + 0.13 * i) * HH]]), 1.8 * u, shade(col, 0.7)); });
    if (o.turbanBand) p.band(R([[cx - 1.08 * H.a, yb - 0.01 * HH], [cx + 1.08 * H.a, yb - 0.01 * HH]]), o.turbanBand, 0.07 * HH, 1.2 * u, "round");
    if (o.jewel) { const [jx, jy] = R([[cx + 5 * u * (facing || 0), yb - 0.2 * HH]])[0]; p.ell(jx, jy, 7 * u, 8 * u, o.jewel, 1.6 * u); p.dot(jx - 1.5 * u, jy - 2.5 * u, 2.2 * u, "#ffffff"); }
  } else if (o.hat === "sailor") { // boné redondo de marinheiro (Marinha britânica, 1896): copa branca e faixa preta
    const yb = crown + 0.22 * HH, col = o.hatCol || "#f6f6f2";
    const wall = R([[cx - 0.9 * H.a, yb], [cx - 0.98 * H.a, yb - 0.17 * HH], [cx + 0.98 * H.a, yb - 0.17 * HH], [cx + 0.9 * H.a, yb]]);
    p.poly(wall, "#1b1d28", ow);
    p.band(R([[cx - 0.5 * H.a, yb - 0.085 * HH], [cx + 0.5 * H.a, yb - 0.085 * HH]]), "#e8b53a", 0.018 * HH, 0);
    const top = R(ellPts(cx, yb - 0.19 * HH, 1.22 * H.a, 0.13 * HH, 0, 360));
    p.shadedFill(top, col, shade(col, 0.8), light, H.a, 0.4); p.poly(top, null, ow);
  } else if (o.hat === "bandage") { // atadura na testa com esparadrapo
    cap(0.3, o.hair || "#5a3b2a", 1.04, true);
    const yb = crown + 0.3 * HH; p.band(R([[cx - 1.02 * H.a, yb], [cx + 1.02 * H.a, yb - 0.04 * HH]]), "#f6f6f2", 0.11 * HH, 1.4 * u, "round");
    const [bx, by] = R([[cx + 0.42 * H.a, yb - 0.03 * HH]])[0]; p.stroke([[bx - 7 * u, by - 7 * u], [bx + 7 * u, by + 7 * u]], 2.4 * u, "#c9373a"); p.stroke([[bx + 7 * u, by - 7 * u], [bx - 7 * u, by + 7 * u]], 2.4 * u, "#c9373a");
  } else if (o.hat === "stahl") { // capacete alemão de 1944 (sem insígnias): domo fundo com aba saliente atrás
    const yb = crown + 0.34 * HH, col = o.hatCol || "#5a6250";
    const dome = R([...ellPts(cx, yb, 1.1 * H.a, 0.56 * HH, 180, 360), [cx + 1.16 * H.a, yb + 0.06 * HH], [cx + 1.34 * H.a, yb + 0.28 * HH], [cx + 0.96 * H.a, yb + 0.16 * HH], [cx - 0.96 * H.a, yb + 0.16 * HH], [cx - 1.34 * H.a, yb + 0.28 * HH], [cx - 1.16 * H.a, yb + 0.06 * HH]]);
    p.shadedFill(dome, col, shade(col, 0.66), light, H.a, 0.4); p.poly(dome, null, ow);
    p.stroke(R([[cx - 1.0 * H.a, yb + 0.02 * HH], [cx + 1.0 * H.a, yb + 0.02 * HH]]), 1.4 * u, shade(col, 0.6));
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
  const hkSide = opts.hanky ? (opts.hanky.side ?? 1) : 0;
  for (const a of armList) if (!a.front && !instr && a.side !== hkSide && !(opts.tapa && (opts.tapa.lados || [1]).includes(a.side))) drawArm(a.pts);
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
  if (o.cross) p.clip(tp, () => { for (const s of [-1, 1]) p.band([[tcx - s * 0.8 * T.a, chin + 0.02 * HH], [tcx + s * 0.9 * T.a, torsoBot - 0.05 * HH]], o.cross, 0.08 * HH, 1.3 * u);
    p.ell(tcx, chin + 0.36 * HH, 7 * u, 7 * u, "#d9d6cf", 1.6 * u); });
  if (o.sash) p.clip(tp, () => p.band([[tcx - 0.95 * T.a, chin + 0.02 * HH], [tcx + 1.0 * T.a, torsoBot - 0.02 * HH]], o.sash, 0.1 * HH, 1.3 * u));
  if (o.buttons2) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.dot(tcx + s * 0.22 * T.a, chin + 0.22 * HH + i * 0.16 * HH, 2.6 * u, o.buttons2);
  if (o.collar) p.poly(ellPts(tcx, chin + 0.03 * HH, 0.62 * T.a, 0.07 * HH, 0, 180), o.collar, 2.4 * u);
  if (o.xale) { // xale de lã sobre os ombros, com franja (lendas da roça)
    const xp = [[tcx - 1.16 * T.a, chin + 0.16 * HH], [tcx - 0.55 * T.a, chin - 0.03 * HH], [tcx + 0.55 * T.a, chin - 0.03 * HH], [tcx + 1.16 * T.a, chin + 0.16 * HH], [tcx + 1.02 * T.a, chin + 0.44 * HH], [tcx + 0.1 * T.a, chin + 0.78 * HH], [tcx - 0.1 * T.a, chin + 0.78 * HH], [tcx - 1.02 * T.a, chin + 0.44 * HH]];
    for (let i = 0; i <= 14; i++) { const k = i / 14, x = tcx + (k - 0.5) * 2.0 * T.a, y = chin + (0.44 + 0.34 * (1 - Math.abs(2 * k - 1))) * HH; p.stroke([[x, y - 4 * u], [x + 1.5 * u * Math.sin(t * 3 + i), y + 9 * u]], 2.6 * u, shade(o.xale, 0.7)); }
    p.gradFill(xp, o.xale, mul(o.xale, SH_CLOTH), light); p.clip(xp, () => { for (let i = 0; i < 4; i++) p.stroke([[tcx - 1.2 * T.a, chin + (0.2 + 0.13 * i) * HH], [tcx, chin + (0.42 + 0.13 * i) * HH], [tcx + 1.2 * T.a, chin + (0.2 + 0.13 * i) * HH]], 2 * u, i % 2 ? shade(o.xale, 0.72) : "#f0a08a"); }); p.poly(xp, null, ow * 0.8); }
  if (o.epaul) for (const s of [-1, 1]) { const [sx, sy] = shoulder(s); p.ell(sx - s * 3 * u, sy - 3 * u, 15 * u, 7 * u, o.epaul, 2 * u);
    for (let i = -2; i <= 2; i++) p.stroke([[sx - s * 3 * u + i * 5 * u, sy + 3 * u], [sx - s * 3 * u + i * 5 * u, sy + 12 * u]], 2.4 * u, o.epaul); }
  if (o.bow) { const by = chin + 0.07 * HH; for (const s of [-1, 1]) p.poly([[tcx, by], [tcx + s * 13 * u, by - 8 * u], [tcx + s * 13 * u, by + 8 * u]], o.bow, 1.8 * u); p.ell(tcx, by, 4 * u, 4 * u, o.bow, 1.6 * u); }
  if (o.vest) { const vp = [[tcx - 0.62 * T.a, chin + 0.1 * HH], [tcx + 0.62 * T.a, chin + 0.1 * HH], [tcx + 0.95 * T.a, torsoBot - 0.05 * HH], [tcx - 0.95 * T.a, torsoBot - 0.05 * HH]];
    p.clip(tp, () => { p.gradFill(vp, o.vest, mul(o.vest, SH_CLOTH), light); p.poly(vp, null, 2 * u); for (let i = 0; i < 3; i++) p.dot(tcx + 0.18 * T.a, chin + 0.3 * HH + i * 0.18 * HH, 2.4 * u, "#e8d9b0"); }); }
  if (o.labcoat) p.clip(tp, () => { for (const sx of [-1, 1]) p.poly([[tcx + sx * 0.12 * T.a, chin + 0.05 * HH], [tcx + sx * 0.55 * T.a, chin + 0.08 * HH], [tcx + sx * 0.2 * T.a, chin + 0.55 * HH]], shade(o.jacket, 0.92), 2 * u);
    p.stroke([[tcx, chin + 0.5 * HH], [tcx, torsoBot + 0.2 * HH]], 1.6 * u, shade(o.jacket, 0.7)); p.poly(rrect(tcx + 0.35 * T.a, chin + 0.42 * HH, tcx + 0.75 * T.a, chin + 0.62 * HH, 2 * u), shade(o.jacket, 0.95), 1.6 * u); });
  if (o.tie) { const ty = chin + 0.04 * HH; p.poly([[tcx - 5 * u, ty], [tcx + 5 * u, ty], [tcx + 3 * u, ty + 7 * u], [tcx + 8 * u, ty + 0.62 * HH], [tcx, ty + 0.7 * HH], [tcx - 8 * u, ty + 0.62 * HH], [tcx - 3 * u, ty + 7 * u]], o.tie, 2 * u); }
  if (o.kilt) { // saiote egípcio (schenti) de linho branco, com pregas
    const y0 = torsoBot - 0.16 * HH, y1 = torsoBot + 0.36 * HH, kp = [[tcx - 0.98 * T.a, y0], [tcx + 0.98 * T.a, y0], [tcx + 1.18 * T.a, y1], [tcx - 1.18 * T.a, y1]];
    p.gradFill(kp, o.kilt, mul(o.kilt, SH_CLOTH), light); p.poly(kp, null, ow * 0.8);
    for (let i = 1; i < 5; i++) p.stroke([[tcx - 0.98 * T.a + i * 0.39 * T.a, y0 + 4 * u], [tcx - 1.18 * T.a + i * 0.47 * T.a, y1 - 3 * u]], 1.2 * u, shade(o.kilt, 0.75));
    p.band([[tcx - 1.0 * T.a, y0], [tcx + 1.0 * T.a, y0]], o.kiltBelt || "#d9a441", 0.06 * HH, 1.2 * u);
  }
  if (o.usekh) o.usekh.forEach((col, i) => { const r0 = 0.74 - 0.15 * i; p.poly(ellPts(tcx, chin + 0.02 * HH, r0 * T.a * 1.05, (0.3 - 0.07 * i) * HH, 0, 180), col, 1.8 * u); });
  // instrumento + braços que o tocam
  if (instr) {
    const mouthP = [300 + 8 * u * facing, hc + 0.2 * W + 2 * u];
    instrHands = INSTR[instr](p, [tcx, chin + 0.2 * HH], T, u, HH, t, mouthP);
    for (const a of armList) drawArm(reach(a.side, a.side < 0 ? instrHands.left : instrHands.right));
    if (instr === "drum") for (const [side, hd] of [[-1, instrHands.left], [1, instrHands.right]]) p.band([hd, [hd[0] - side * 18 * u, hd[1] - 30 * u]], "#d8b07a", 3 * u, 1.2 * u, "round");
  }
  for (const a of armList) if (a.front && !instr && a.side !== hkSide && !(opts.tapa && (opts.tapa.lados || [1]).includes(a.side))) drawArm(a.pts);
  if (prop) {
    const hand = armList[prop.side > 0 ? 1 : 0].pts[2];
    PROP[prop.kind](p, hand, u, prop.ang || 0, prop.heat ?? t);
  }
  // ---- cabeça (gira com o tronco + inclinação própria) ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  if (o.hat === "hood") { const hb = blobPts(300, hc + 0.1 * H.b, { ...H, a: H.a * 1.22, b: H.b * 1.18, asym: 0, seed: H.seed + 3 }); p.shadedFill(hb, o.hood, mul(o.hood, SH_CLOTH), light, H.a * 1.2); p.inkRing(hb, ow * 0.85, thick); }
  if (o.hat === "bob") { const bp = blobPts(300, hc + 0.16 * H.b, { ...H, a: H.a * 1.15, b: H.b * 1.0, asym: 0, egg: 0.14, seed: H.seed + 3 }); p.shadedFill(bp, o.hair, mul(o.hair, SH_FELT), light, H.a * 1.2); p.inkRing(bp, ow * 0.85, thick); }   // cabelo curto de 1930 (belem.js): volume atrás da cabeça
  if (o.hat === "wig") p.poly(rrect(300 - 1.16 * H.a, hc - 0.9 * H.b, 300 + 1.16 * H.a, hc + 0.78 * H.b, 22 * u), o.wig || "#1b1512", ow * 0.85);
  if (o.hat === "coif") { const hb = blobPts(300, hc + 0.06 * H.b, { ...H, a: H.a * 1.1, b: H.b * 1.1, asym: 0, seed: H.seed + 3 }); p.shadedFill(hb, "#f6f2e8", "#d9d3c6", light, H.a * 1.1); p.inkRing(hb, ow * 0.85, thick); }
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  if (opts.green) p.poly(hp, `rgba(110,170,50,${0.45 * opts.green})`, 0);
  p.inkRing(hp, ow, thick);
  if (o.beard) { const bp = blobPts(300 + 6 * u * facing, hc + 0.62 * H.b, { a: 0.62 * H.a, b: 0.48 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.2, asym: 0, rot: 0, noise: 0.01, seed: seed + 4 }); p.shadedFill(bp, o.beard, mul(o.beard, SH_FELT), light, H.a * 0.6); p.inkRing(bp, ow * 0.8, thick); }
  if (o.beardLong) { // barba persa comprida e cacheada
    const bp = blobPts(300 + 4 * u * facing, hc + 0.95 * H.b, { a: 0.6 * H.a, b: 0.72 * H.b, nTop: 2.6, nBot: 2.0, egg: -0.25, asym: 0, rot: 0, noise: 0.012, seed: seed + 4 });
    p.shadedFill(bp, o.beardLong, mul(o.beardLong, SH_FELT), light, H.a * 0.6); p.inkRing(bp, ow * 0.8, thick);
    for (let r = 0; r < 3; r++) for (let c = -2; c <= 2; c++) p.arc(300 + c * 0.2 * H.a, hc + (0.6 + 0.28 * r) * H.b, 5 * u, 4 * u, 20, 200, 1.6 * u, shade(o.beardLong, 0.6));
  }
  hat1518(p, o, hp, H, 300, hc, light, seed, facing);
  const brim = o.hat === "straw" || o.hat === "beret" || o.hat === "feather" || o.hat === "baker" || o.hat === "tiara" || o.hat === "crownP" || o.hat === "crownK" || o.hat === "slouch" || o.hat === "bush" || o.hat === "peaked" || o.hat === "kepi" || o.hat === "bicorne" || o.hat === "pickel" || o.hat === "helmet" || o.hat === "bowler";
  if (opts.goo) { const k = opts.goo; // ovo estourado: clara + gema escorrendo pelo rosto
    p.clip(hp, () => { const gp = []; for (let i = 0; i <= 24; i++) { const a2 = Math.PI * i / 24; gp.push([300 + 1.15 * H.a * Math.cos(a2 + Math.PI), hc - 0.2 * H.b + (0.25 + 0.55 * k + 0.2 * Math.sin(i * 1.7) * k) * H.b * (i % 2 ? 1.25 : 1)]); }
      p.poly([[300 - 1.2 * H.a, hc - 1.2 * H.b], [300 + 1.2 * H.a, hc - 1.2 * H.b], ...gp.reverse()], "rgba(255,248,220,0.82)", 0);
      p.ell(300 + 0.25 * H.a, hc - 0.35 * H.b + 0.2 * k * H.b, 0.32 * H.a, 0.28 * H.b, "#ffc42a", 3 * u); p.ell(300 + 0.18 * H.a, hc - 0.42 * H.b + 0.2 * k * H.b, 0.08 * H.a, 0.06 * H.b, "#fff3b0", 0); });
    for (let i = 0; i < 3; i++) p.ell(300 + (i - 1) * 0.6 * H.a, hc + (0.6 + 0.3 * k + 0.1 * i) * H.b, 4 * u, 6 * u, "#fff3d0", 1.6 * u); }
  globalThis.__noBrows = !!opts.noBrows;
  faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
  globalThis.__noBrows = false;
  if (o.glasses) for (const sx of [-1, 1]) { p.ell(300 + 7 * u * facing + sx * 13 * u, hc, 11 * u, 9 * u, null, 2.6 * u); if (sx > 0) p.stroke([[300 + 7 * u * facing - 2 * u, hc - 2 * u], [300 + 7 * u * facing + 2 * u, hc - 2 * u]], 2.2 * u); }
  if (opts.tear) p.ell(300 + 22 * u, hc + 12 * u + (opts.tear % 1) * 14 * u, 3 * u, 4.4 * u, "#9fd4ff", 1.8 * u);
  if (opts.sobre) { const r0 = p.rot; p.rot = A ? [rad(A), 300, hipY] : null; for (const a of armList) if (opts.sobre.includes(a.side)) drawArm(a.pts); p.rot = r0; }   // mão que chega ao rosto passa na frente dele (direcao.js)
  if (opts.pin) noseClip(p, 300 + 7 * u * facing, hc + 9 * u, u, opts.pin);
  if (opts.tapa) { // mão(s) tapando a própria boca, por cima do rosto: tapa = { lados: [-1, 1], k 0..1 } (o braço de sempre desse lado deve ficar escondido atrás)
    const kk = opts.tapa.k ?? 1; for (const side of opts.tapa.lados || [1]) { const alvo = [300 + 7 * u * facing + side * (4 + 40 * (1 - kk)) * u, hc + (21 + 46 * (1 - kk)) * u], S = [300 + side * 0.85 * T.a, chin + 0.12 * HH], E = [300 + side * (0.85 * T.a + 0.30 * HH), chin + 0.16 * HH];
      p.stroke(curve(S, E, alvo), 5.2 * u, armCol); p.ell(alvo[0], alvo[1], 10.5 * u, 7 * u, skin, 3 * u); for (const j of [-1, 0, 1]) p.stroke([[alvo[0] - side * 9 * u, alvo[1] + j * 3.2 * u], [alvo[0] - side * 1 * u, alvo[1] + j * 3.6 * u]], 1.7 * u); } }
  if (opts.hanky) { // mão com lenço apertando o nariz (desenhada por cima do rosto)
    const hk = opts.hanky, side = hk.side ?? 1, k = hk.k ?? 1, nose = [300 + 7 * u * facing + side * 4 * u, hc + (12 + 30 * (1 - k)) * u + 0.5 * HH * (1 - k)];
    const pts = reach(side, nose); p.stroke(curve(pts[0], pts[1], pts[2]), 5.2 * u, armCol);
    hanky(p, nose[0], nose[1], u, t, hk.flap ?? 1); }
  if (sweat > 0) for (let i = 0; i < 3; i++) {
    const ph = (t * 1.6 + i / 3) % 1, x = 300 + (i - 1) * 0.9 * H.a + (i - 1) * 10 * u, y = hc - 0.6 * H.b + ph * 0.9 * H.b;
    p.ell(x, y, 3.2 * u, 4.6 * u, "#9fd4ff", 2 * u);
  }
  p.rot = null;
  return { hc, chin, hipY, u, HH, W, ombros: [shoulder(-1), shoulder(1)], Lu, Lf };   // ombros e braço: medida para o IK de direcao.js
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

// ===================== EP02: Egito x Pérsia (525 a.C.) =====================
const SKN = ["#c99067", "#b87a50", "#d9a275", "#a86a45"];
export const EGYPTIAN = (v = 0) => ({ jacket: SKN[v % 4], pants: SKN[v % 4], boots: "#7a4b2a", skin: SKN[v % 4], hat: "wig", wig: "#1b1512",
  kilt: "#f4efe2", usekh: [["#2f6a9a", "#d9a441", "#c9373a"][v % 3], "#3f9a8a", "#d9a441"], belt: null });
export const EGY_WOMAN = (v = 0) => ({ jacket: "#f4efe2", dress: "#f4efe2", pants: SKN[(v + 1) % 4], boots: "#7a4b2a", skin: SKN[(v + 1) % 4], hat: "wig", wig: "#1b1512",
  usekh: ["#2f6a9a", "#d9a441", "#3f9a8a"] });
export const EGY_KID = (v = 0) => ({ ...EGYPTIAN(v), build: "kid", usekh: null });
export const ARCHER = (v = 0) => ({ ...EGYPTIAN(v), usekh: null, kiltBelt: "#7a4b2a", jacket: ["#c9a67a", "#b8956a"][v % 2] });
export const PERSIAN = (v = 0) => ({ jacket: ["#7a2430", "#2f4a6a", "#5d3a6a", "#3d5f3a"][v % 4], dress: ["#8a2c3a", "#34507a", "#6a427a", "#456a42"][v % 4], pants: "#3a3030",
  boots: "#3a2a20", skin: ["#d9a275", "#c99067", "#e0b088"][v % 3], hat: "tiara", tiara: ["#e8d6b0", "#c9a67a", "#a8682f"][v % 3], beardLong: "#2b211b", belt: "#d9a441", sleeves: null });
export const CAMBYSES = { jacket: "#6a2a8a", dress: "#7a3298", pants: "#3a3030", boots: "#3a2a20", skin: "#d9a275", hat: "crownP", beardLong: "#1b1512", belt: "#e8b53a", collar: "#e8b53a" };
export const SCRIBE = { jacket: "#f1ead8", dress: "#efe6d0", robe: true, pants: "#c9b89a", boots: "#7a4b2a", skin: "#e0b088", hat: "hair", hair: "#d9d6cf", beard: "#e4e1da" };

Object.assign(PROP, {
  bow(p, h, u, ang = 0, draw = 0) { // arco curvo vertical na mão; draw 0..1 = puxar a corda (flecha encaixada)
    const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]), L = 120 * u, bend = 34 * u;
    const top = [h[0] + 10 * u, h[1] - L], bot = [h[0] + 10 * u, h[1] + L], mid = [h[0] - bend, h[1]];
    p.line(R2(curve(top, mid, bot, 16)), "#8a5a34", 7 * u);
    const pull = [h[0] + 10 * u + draw * 60 * u, h[1]];
    p.stroke(R2([top, pull, bot]), 1.4 * u, "#f4efe2");
    if (draw > 0.05 || ang !== 0) { p.band(R2([[pull[0], pull[1]], [h[0] - bend - 30 * u, h[1]]]), "#c9a67a", 2.4 * u, 1 * u, "round");
      p.poly(R2([[h[0] - bend - 30 * u, h[1] - 6 * u], [h[0] - bend - 44 * u, h[1]], [h[0] - bend - 30 * u, h[1] + 6 * u]]), "#8d949c", 1.4 * u); }
    p.dot(h[0], h[1], 5.5 * u);
  },
  spear(p, h, u, ang = 0) { const a = rad(ang), d = [Math.sin(a), -Math.cos(a)], t = [h[0] + d[0] * 210 * u, h[1] + d[1] * 210 * u], b = [h[0] - d[0] * 120 * u, h[1] - d[1] * 120 * u];
    p.band([b, t], "#8a5a34", 4.5 * u, 1.3 * u, "round"); const n = [-d[1], d[0]];
    p.poly([[t[0] + n[0] * 7 * u, t[1] + n[1] * 7 * u], [t[0] + d[0] * 30 * u, t[1] + d[1] * 30 * u], [t[0] - n[0] * 7 * u, t[1] - n[1] * 7 * u]], "#c8902a", 1.8 * u); },
  shield(p, h, u, ang = 0, paint = 1) { // escudo persa de vime (spara) com a deusa-gata pintada (paint 0..1 = quanto já foi pintado)
    const w = 62 * u, hh = 88 * u, c = [h[0], h[1] - 18 * u];
    const box = rotPts(rrect(c[0] - w, c[1] - hh, c[0] + w, c[1] + hh, 16 * u), rad(ang), c[0], c[1]);
    p.poly(box, "#c9a46a", 3.4 * u);
    p.clip(box, () => { for (let i = -6; i <= 6; i++) p.stroke([[c[0] - w, c[1] + i * 15 * u], [c[0] + w, c[1] + i * 15 * u + 4 * u]], 1.2 * u, "#a88446"); });
    catFace(p, c[0], c[1] - 4 * u, 1.05 * u, paint, "#2b211b", "#e8b53a");
    p.dot(h[0], h[1] + 30 * u, 5.5 * u);
  },
  razor(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]);
    p.band(R2([[h[0], h[1] + 10 * u], [h[0], h[1] - 18 * u]]), "#7a4b2a", 5 * u, 1.3 * u, "round");
    p.poly(R2([[h[0] - 4 * u, h[1] - 18 * u], [h[0] + 16 * u, h[1] - 34 * u], [h[0] + 18 * u, h[1] - 22 * u], [h[0] + 3 * u, h[1] - 14 * u]]), "#d0a040", 1.8 * u);
    p.dot(h[0], h[1], 5.5 * u); },
  brush(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]);
    p.band(R2([[h[0], h[1] + 14 * u], [h[0], h[1] - 40 * u]]), "#b8873a", 3.4 * u, 1.2 * u, "round");
    p.poly(R2([[h[0] - 4 * u, h[1] - 40 * u], [h[0], h[1] - 56 * u], [h[0] + 4 * u, h[1] - 40 * u]]), "#e8b53a", 1.4 * u); p.dot(h[0], h[1], 5.5 * u); },
  scroll(p, h, u, ang = 0, prog = 1) { // papiro aberto; prog = quantas linhas já foram escritas
    const c = [h[0] - 30 * u, h[1] - 6 * u], w = 70 * u, hh = 42 * u;
    p.poly(rrect(c[0] - w, c[1] - hh, c[0] + w, c[1] + hh, 4 * u), "#efe0b0", 2.4 * u);
    for (const sx of [-1, 1]) p.poly(rrect(c[0] + sx * w - 7 * u, c[1] - hh - 6 * u, c[0] + sx * w + 7 * u, c[1] + hh + 6 * u, 6 * u), "#d9c48a", 2.2 * u);
    const n = Math.floor(6 * prog); for (let i = 0; i < n; i++) { const L = i === n - 1 ? (6 * prog - i) : 1; p.stroke([[c[0] - w + 12 * u, c[1] - hh + 12 * u + i * 12 * u], [c[0] - w + 12 * u + L * (2 * w - 24 * u) * (0.7 + 0.3 * ((i * 7) % 3) / 2), c[1] - hh + 12 * u + i * 12 * u]], 2 * u, "#5a3a26"); }
    p.dot(h[0], h[1], 5.5 * u); },
  quill(p, h, u, ang = -30) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]);
    p.poly(R2([[h[0], h[1]], [h[0] - 8 * u, h[1] - 50 * u], [h[0] + 2 * u, h[1] - 70 * u], [h[0] + 8 * u, h[1] - 44 * u]]), "#f4efe2", 1.6 * u); p.dot(h[0], h[1], 5.5 * u); },
  fan(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]);
    p.band(R2([[h[0], h[1] + 10 * u], [h[0], h[1] - 90 * u]]), "#7a4b2a", 4 * u, 1.2 * u, "round");
    const c = [h[0], h[1] - 120 * u]; const pts = []; for (let i = 0; i <= 14; i++) { const t = Math.PI * (0.05 + 0.9 * i / 14); pts.push([c[0] + 55 * u * Math.cos(t), c[1] - 45 * u * Math.sin(t) + 30 * u]); }
    p.poly(R2([...pts, [c[0], c[1] + 34 * u]]), "#5f9a42", 2.4 * u); for (let i = 1; i < 7; i++) p.stroke(R2([[c[0], c[1] + 30 * u], pts[i * 2]]), 1.2 * u, "#3f7a3a"); },
});

/** cara de gato estilizada (a deusa-gata dos escudos); paint 0..1 revela os traços em ordem */
const catFace = (p, x, y, s, paint = 1, ink = "#2b211b", fill = "#e8b53a") => {
  const U = s * 100, steps = [
    () => p.poly([[x - 40 * s, y - 20 * s], [x - 34 * s, y - 62 * s], [x - 12 * s, y - 36 * s]], fill, 3 * s, ink),
    () => p.poly([[x + 40 * s, y - 20 * s], [x + 34 * s, y - 62 * s], [x + 12 * s, y - 36 * s]], fill, 3 * s),
    () => p.ell(x, y, 42 * s, 36 * s, fill, 3.4 * s),
    () => { p.ell(x - 15 * s, y - 4 * s, 7 * s, 9 * s, "#2f6a9a", 2 * s); p.ell(x + 15 * s, y - 4 * s, 7 * s, 9 * s, "#2f6a9a", 2 * s); },
    () => { p.poly([[x - 5 * s, y + 10 * s], [x + 5 * s, y + 10 * s], [x, y + 16 * s]], "#c9373a", 1.6 * s); },
    () => { for (const sx of [-1, 1]) for (const k of [-1, 0, 1]) p.stroke([[x + sx * 14 * s, y + 16 * s], [x + sx * 44 * s, y + 12 * s + k * 7 * s]], 1.6 * s, ink); },
  ];
  const n = Math.floor(paint * steps.length + 1e-6); for (let i = 0; i < n; i++) steps[i]();
};

/** gato de desenho num cartão 600x1000 (patas em y=975). o: {fur, stripe, belly, eye}; opts: {pose, eyes, tail, look, crown, mummy, laurel, blink}
 *  pose: sit | lick | yawn | meow | loaf (deitado, para o trono) */
export const CAT_FURS = [{ fur: "#e8963a", stripe: "#b8602a", belly: "#f6e2c2" }, { fur: "#8d8a86", stripe: "#5a5654", belly: "#e4e1da" }, { fur: "#2b2730", stripe: null, belly: "#4a4450" },
  { fur: "#f1e4c4", stripe: "#d9b47a", belly: "#ffffff" }, { fur: "#c9a46a", stripe: "#8a6a3a", belly: "#efe0b0" }, { fur: "#f4efe2", stripe: "#e8963a", belly: "#ffffff" }];
export const cat = (p, o, opts = {}) => {
  const { pose = "sit", eyes = "open", tail = 0, look = 0, crown = false, mummy = false, laurel = false, blink = 0 } = opts;
  const fur = mummy ? "#e8d9b0" : o.fur, light = rad(-120), thick = thickAngle(light), ow = 12;
  const loaf = pose === "loaf";
  // cauda (atrás)
  const tw = Math.sin(tail * 6.283) * 40;
  if (!mummy) {
    const t0 = loaf ? [470, 860] : [400, 900], t1 = loaf ? [560 + tw * 0.3, 760] : [520 + tw, 700], t2 = loaf ? [520 + tw, 640] : [470 + tw * 1.4, 520];
    p.stroke(curve(t0, t1, t2, 18), 46, INK); p.stroke(curve(t0, t1, t2, 18), 30, fur);
  }
  // corpo
  const B = loaf ? { a: 230, b: 120, nTop: 2.2, nBot: 2.4, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 3 } : { a: 165, b: 215, nTop: 2.0, nBot: 2.6, egg: 0.28, asym: 0, rot: 0, noise: 0.006, seed: 3 };
  const bc = loaf ? [330, 845] : [300, 740], bp = blobPts(bc[0], bc[1], B);
  p.shadedFill(bp, fur, shade(fur, 0.82), light, B.a); p.inkRing(bp, ow, thick);
  if (!mummy && o.belly) p.clip(bp, () => p.ell(loaf ? 300 : 300, loaf ? 930 : 800, loaf ? 160 : 90, loaf ? 50 : 150, o.belly, 0));
  if (!mummy && o.stripe) p.clip(bp, () => { for (const k of [-1, 1]) for (let i = 0; i < 3; i++) p.stroke([[bc[0] + k * (B.a - 10), bc[1] - 80 + i * 60], [bc[0] + k * (B.a - 70), bc[1] - 60 + i * 60]], 16, o.stripe); });
  // patas da frente
  if (!loaf) for (const sx of [-1, 1]) { if (pose === "lick" && sx > 0) continue; p.ell(300 + sx * 62, 948, 46, 30, mummy ? fur : (o.belly || fur), 10); }
  else for (const sx of [0, 1]) p.ell(130 + sx * 70, 935, 44, 26, o.belly || fur, 10);
  // cabeça
  const hc = loaf ? [150, 700] : [300 + look * 18, 420], ha = 170, hb = 145;
  for (const sx of [-1, 1]) { // orelhas
    const e0 = [hc[0] + sx * 140, hc[1] - 40], e1 = [hc[0] + sx * 125, hc[1] - 205], e2 = [hc[0] + sx * 40, hc[1] - 120];
    p.poly([e0, e1, e2], fur, ow); if (!mummy) p.poly([[e0[0] - sx * 18, e0[1] - 30], [e1[0] - sx * 10, e1[1] + 40], [e2[0] + sx * 10, e2[1] + 10]], "#f0a3b0", 0);
  }
  const H = { a: ha, b: hb, nTop: 2.1, nBot: 2.3, egg: -0.08, asym: 0, rot: rad(look * 4), noise: 0.006, seed: 7 }, hp = blobPts(hc[0], hc[1], H);
  p.shadedFill(hp, fur, shade(fur, 0.85), light, ha); p.inkRing(hp, ow, thick);
  if (!mummy && o.stripe) p.clip(hp, () => { for (const k of [-1, 0, 1]) p.stroke([[hc[0] + k * 40, hc[1] - hb], [hc[0] + k * 34, hc[1] - hb + 60]], 18, o.stripe); });
  if (!mummy && o.belly) p.clip(hp, () => p.ell(hc[0], hc[1] + 80, 95, 70, o.belly, 0));
  if (mummy) { // ataduras + olhos pintados
    for (const [pts, cl] of [[bp, 0], [hp, 1]]) p.clip(pts, () => { for (let i = -8; i <= 8; i++) p.stroke([[0, 300 + i * 60 + cl * 10], [600, 360 + i * 60 + cl * 10]], 5, "#b8a476"); });
    for (const sx of [-1, 1]) { p.ell(hc[0] + sx * 55, hc[1] - 5, 24, 18, "#ffffff", 6); p.dot(hc[0] + sx * 55, hc[1] - 3, 9); }
    p.stroke([[hc[0] - 30, hc[1] + 55], [hc[0] + 30, hc[1] + 55]], 6, "#7a6a44");
    return;
  }
  // olhos
  const ey = hc[1] - 10, lx = look * 10, closed = blink >= 1;
  for (const sx of [-1, 1]) {
    const x = hc[0] + sx * 60;
    if (closed || eyes === "happy") p.arc(x, ey + 8, 30, 20, 200, 340, 9);
    else if (eyes === "lid") { p.ell(x, ey, 32, 36, "#d8f070", 8); p.ell(x + lx, ey + 4, 9, 26, INK, 0); p.poly([[x - 36, ey - 2], [x + 36, ey - 2], [x + 36, ey - 40], [x - 36, ey - 40]], fur, 0); p.stroke([[x - 34, ey - 2], [x + 34, ey - 2]], 9); }
    else if (eyes === "shock") { p.ell(x, ey, 38, 42, "#ffffff", 8); p.dot(x + lx, ey + 4, 10); }
    else { p.ell(x, ey, 32, 38, "#d8f070", 8); p.ell(x + lx, ey + 4, 11, 30, INK, 0); p.dot(x + lx + 8, ey - 12, 6, "#ffffff"); }
  }
  // nariz + boca
  const nx = hc[0], ny = hc[1] + 48;
  p.poly([[nx - 16, ny - 8], [nx + 16, ny - 8], [nx, ny + 8]], "#e86e8a", 6);
  if (pose === "yawn") { p.ell(nx, ny + 62, 52, 58, "#7a1e2c", 8); p.ell(nx, ny + 92, 30, 20, "#e86e78", 0); for (const sx of [-1, 1]) p.poly([[nx + sx * 34, ny + 14], [nx + sx * 26, ny + 34], [nx + sx * 18, ny + 14]], "#ffffff", 3); }
  else if (pose === "meow") { p.ell(nx, ny + 36, 24, 26, "#7a1e2c", 7); p.ell(nx, ny + 48, 14, 9, "#e86e78", 0); }
  else { p.arc(nx - 16, ny + 14, 16, 14, 10, 170, 7); p.arc(nx + 16, ny + 14, 16, 14, 10, 170, 7); }
  if (pose === "lick") { p.ell(nx + 8, ny + 40, 12, 16, "#e86e78", 5); p.ell(hc[0] + 60, hc[1] + 120, 46, 40, o.belly || fur, 10); }
  for (const sx of [-1, 1]) for (const k of [-1, 0, 1]) p.stroke([[nx + sx * 40, ny + 10 + k * 6], [nx + sx * 140, ny - 4 + k * 22]], 4, INK);
  if (crown) { const cy2 = hc[1] - hb - 10, pts = [[hc[0] - 80, cy2 + 30], [hc[0] - 90, cy2 - 50], [hc[0] - 45, cy2 - 10], [hc[0], cy2 - 70], [hc[0] + 45, cy2 - 10], [hc[0] + 90, cy2 - 50], [hc[0] + 80, cy2 + 30]];
    p.poly(pts, "#e8b53a", 9); for (const k of [-1, 0, 1]) p.dot(hc[0] + k * 45, cy2 + 8, 9, k ? "#2f6a9a" : "#c9373a"); }
  if (laurel) for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) { const a = rad(200 + sx * 0 + i * 16), x = hc[0] + sx * (120 + i * 6), y = hc[1] - hb + 10 + i * 22; p.ell(x, y, 18, 10, "#5f9a42", 4, 0, 360, sx * (30 + i * 12)); }
};

// ===================== EP03: laboratório, 1945 =====================
export const PERCY = { jacket: "#f4efe2", vest: "#6a5a4a", tie: "#7a2430", pants: "#4a4440", boots: "#2b211b", skin: SKINS[0], hat: "hair", hair: "#8a7a6a", collar: "#ffffff" };
export const LABMATE = (v = 0) => ({ jacket: "#f6f6f2", labcoat: true, tie: ["#2f4a6a", "#3d5f3a", "#7a5a2a"][v % 3], pants: ["#3a3a44", "#4a4038", "#2b2f3a"][v % 3], boots: "#2b211b",
  skin: SKINS[(v + 1) % 4], hat: "hair", hair: ["#2b211b", "#a86a35", "#5a3b2a"][v % 3], glasses: v % 2 === 0 });
export const BOSS = { jacket: "#2b2f3a", vest: "#1f222a", tie: "#c9373a", pants: "#2b2f3a", boots: "#1b1512", skin: SKINS[1], hat: "hair", hair: "#d9d6cf", moustache: "#d9d6cf", build: "stout", collar: "#ffffff" };
export const KID_PERCY = { jacket: "#8a6a4a", pants: "#4a4f5e", boots: "#3a2a20", skin: SKINS[0], hat: "cap", cap: "#5a6a7a", build: "kid", belt: "#3a2a20" };
Object.assign(PROP, {
  bills(p, h, u, ang = 0, t = 0) { // duas notas de dólar abanando na mão
    for (let i = 0; i < 2; i++) { const a = rad(ang - 18 + i * 22 + 6 * Math.sin(t * 9 + i)), R2 = (pts) => rotPts(pts, a, h[0], h[1]);
      const b = R2(rrect(h[0] - 10 * u, h[1] - 52 * u, h[0] + 16 * u, h[1] - 2 * u, 3 * u)); p.poly(b, "#a8c98a", 2.4 * u);
      p.clip(b, () => { const [cx, cy] = R2([[h[0] + 3 * u, h[1] - 27 * u]])[0]; p.ell(cx, cy, 7 * u, 9 * u, "#7aa060", 1.4 * u); p.stroke(R2([[h[0] - 6 * u, h[1] - 46 * u], [h[0] + 12 * u, h[1] - 46 * u]]), 1.2 * u, "#5a8048"); }); }
    p.dot(h[0], h[1], 5.5 * u); },
  bag(p, h, u, ang = 0) { const c = [h[0], h[1] - 20 * u]; p.poly([[c[0] - 22 * u, c[1] - 30 * u], [c[0] + 22 * u, c[1] - 30 * u], [c[0] + 26 * u, c[1] + 24 * u], [c[0] - 26 * u, c[1] + 24 * u]], "#d9b47a", 2.6 * u);
    p.stroke([[c[0] - 20 * u, c[1] - 30 * u], [c[0] - 14 * u, c[1] - 24 * u], [c[0] - 6 * u, c[1] - 31 * u], [c[0] + 4 * u, c[1] - 24 * u], [c[0] + 14 * u, c[1] - 31 * u]], 2 * u, "#8a6a3a");
    for (let i = 0; i < 5; i++) p.dot(c[0] - 12 * u + i * 6 * u, c[1] - 34 * u - (i % 2) * 3 * u, 3 * u, "#f0c040"); p.dot(h[0], h[1], 5.5 * u); },
  egg(p, h, u) { p.ell(h[0], h[1] - 16 * u, 11 * u, 14 * u, "#fbf6ea", 2.4 * u); p.dot(h[0], h[1], 5.5 * u); },
  book(p, h, u, ang = 0, t = 0) { const c = [h[0] - 4 * u, h[1] - 18 * u]; for (const sx of [-1, 1]) p.poly([[c[0], c[1] - 20 * u], [c[0] + sx * 34 * u, c[1] - 24 * u - 3 * u * Math.sin(t * 3)], [c[0] + sx * 34 * u, c[1] + 16 * u], [c[0], c[1] + 20 * u]], "#f4efe2", 2.2 * u);
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) p.stroke([[c[0] + sx * 6 * u, c[1] - 12 * u + i * 8 * u], [c[0] + sx * 28 * u, c[1] - 14 * u + i * 8 * u]], 1.2 * u, "#6a6a7a");
    p.ell(c[0] + 18 * u, c[1] - 2 * u, 6 * u, 6 * u, null, 1.4 * u); p.dot(h[0], h[1], 5.5 * u); },
  stamp(p, h, u, ang = 0) { p.poly(rrect(h[0] - 14 * u, h[1] - 8 * u, h[0] + 14 * u, h[1] + 4 * u, 2 * u), "#7a2430", 2 * u); p.band([[h[0], h[1] - 8 * u], [h[0], h[1] - 34 * u]], "#5a3a26", 7 * u, 1.6 * u, "round");
    p.ell(h[0], h[1] - 38 * u, 9 * u, 7 * u, "#5a3a26", 2 * u); },
  screwdriver(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]); p.band(R2([[h[0], h[1] + 10 * u], [h[0], h[1] - 14 * u]]), "#c9373a", 6 * u, 1.4 * u, "round");
    p.band(R2([[h[0], h[1] - 14 * u], [h[0], h[1] - 44 * u]]), "#c9ccd2", 2.2 * u, 1 * u); p.dot(h[0], h[1], 5.5 * u); },
});
/** inserto: bolso da camisa com o doce derretendo (k 0..1), escorrendo */
export const pocketInsert = (p, k, t) => {
  p.poly([[0, 0], [600, 0], [600, 1000], [0, 1000]], "#f4efe2", 0);
  p.poly(rrect(150, 380, 450, 760, 18), "#efe8d8", 10); p.stroke([[150, 470], [450, 470]], 8, "#d9d0bc");
  const melt = Math.min(1, k * 1.2), top = 300 + melt * 120;
  p.clip(rrect(150, 200, 450, 760, 18), () => { p.poly([[200, top], [400, top - 10], [400, 700], [200, 700]], "#6a3a22", 9); p.poly([[210, top + 8], [390, top], [380, top + 60], [220, top + 66]], "#c9373a", 0); });
  for (let i = 0; i < 3; i++) { const L = melt * (120 + i * 60) + 10 * Math.sin(t * 4 + i); if (L > 6) { const x = 220 + i * 70; p.line([[x, 740], [x + 4, 760 + L]], "#5a2e1a", 26); p.ell(x + 4, 768 + L, 18, 20, "#5a2e1a", 8); } }
  p.stroke([[150, 380], [450, 380]], 10);
};
/** pipoca voando (cartão de efeito 300x500), estoura de grão a flor */
export const popcorn = (p, k, seed = 1) => {
  if (k < 0.35) { p.ell(150, 300, 26, 20, "#f0c040", 8); return; }
  const blobs = [[0, 0, 44], [40, 14, 34], [-38, 18, 32], [10, -36, 32], [-14, 38, 28], [30, -20, 26]];
  for (const [dx, dy, r] of blobs) p.ell(150 + dx + 4 * Math.sin(seed + dx), 300 + dy, r, r * 0.92, "#fffaf0", 8);
  for (const [dx, dy, r] of blobs) p.ell(150 + dx + 4 * Math.sin(seed + dx), 300 + dy, r - 4, (r - 4) * 0.92, "#fffaf0", 0);
  p.ell(150 + 12, 300 + 26, 14, 9, "#f0c040", 0);
};

// ===================== EP04: Guerra dos Emus, Austrália 1932 =====================
const lerpE = (a, b, t) => a + (b - a) * t;
export const DIGGER = (v = 0) => ({ jacket: ["#9a8a5a", "#8f8052", "#a39262"][v % 3], pants: "#8a7a50", boots: "#4a3426", skin: SKINS[v % 4], hat: "slouch", belt: "#6a5434",
  moustache: v === 2 ? "#5a3b2a" : null });
export const MAJOR = { jacket: "#8a7a4a", pants: "#7a6a40", boots: "#3a2a1c", skin: SKINS[0], hat: "peaked", hatBand: "#2f4a6a", belt: "#5a3b22", moustache: "#7a4b2a", collar: "#d9cfb0", tie: "#6a5a3a" };
export const GENERAL = { jacket: "#7a6a44", pants: "#6a5a3a", boots: "#2b211b", skin: SKINS[2], hat: "peaked", hatBand: "#c9373a", belt: "#5a3b22", moustache: "#e4e1da", build: "stout", collar: "#d9cfb0", tie: "#c9373a" };
export const FARMER = (v = 0) => ({ jacket: ["#b8553b", "#4f7bb0", "#d9a441"][v % 3], pants: ["#4a4f5e", "#6a5a44", "#3a4a3a"][v % 3], boots: "#5a3b2a", skin: SKINS[(v + 1) % 4], hat: "bush",
  hatCol: ["#8a6a42", "#6a5434", "#a8824a"][v % 3], belt: "#5a3b22", beard: v === 1 ? "#8a6a4a" : null });

Object.assign(PROP, {
  lewis(p, h, u, ang) { // metralhadora Lewis: cano com camisa de resfriamento, carregador de prato em cima, coronha
    const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]), L = 120 * u;
    p.band(R2([[h[0] - 34 * u, h[1] + 6 * u], [h[0] - 4 * u, h[1] - 2 * u]]), "#7a4b2a", 9 * u, 1.6 * u, "round");
    p.poly(R2([[h[0] - 6 * u, h[1] - 9 * u], [h[0] + 70 * u, h[1] - 9 * u], [h[0] + 70 * u, h[1] + 7 * u], [h[0] - 6 * u, h[1] + 7 * u]]), "#4a4f55", 2.2 * u);
    for (let i = 0; i < 6; i++) p.stroke(R2([[h[0] + (10 + i * 10) * u, h[1] - 9 * u], [h[0] + (10 + i * 10) * u, h[1] + 7 * u]]), 1.2 * u, "#2b2f34");
    p.band(R2([[h[0] + 70 * u, h[1] - 1 * u], [h[0] + L, h[1] - 1 * u]]), "#3a3e44", 4 * u, 1.2 * u);
    const [cx, cy] = R2([[h[0] + 14 * u, h[1] - 14 * u]])[0]; p.ell(cx, cy, 24 * u, 6 * u, "#2b2f34", 2 * u, 0, 360, ang); p.ell(cx, cy - 2 * u, 8 * u, 3 * u, "#5a5f66", 0, 0, 360, ang);
  },
  earpiece(p, h, u) { p.band([[h[0], h[1] + 8 * u], [h[0], h[1] - 18 * u]], "#1b1512", 6 * u, 1.4 * u, "round"); p.ell(h[0], h[1] - 22 * u, 9 * u, 6 * u, "#1b1512", 1.6 * u); },
  notepad(p, h, u) { p.poly(rrect(h[0] - 22 * u, h[1] - 34 * u, h[0] + 20 * u, h[1] + 6 * u, 3 * u), "#f4efe2", 2 * u); for (let i = 0; i < 4; i++) p.stroke([[h[0] - 14 * u, h[1] - 24 * u + i * 7 * u], [h[0] + 12 * u, h[1] - 24 * u + i * 7 * u]], 1.2 * u, "#8a8a9a"); },
  ruler(p, h, u, ang) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]); p.poly(R2([[h[0] - 6 * u, h[1] + 10 * u], [h[0] + 6 * u, h[1] + 10 * u], [h[0] + 6 * u, h[1] - 150 * u], [h[0] - 6 * u, h[1] - 150 * u]]), "#e8c45a", 2 * u);
    for (let i = 0; i < 16; i++) p.stroke(R2([[h[0] - 6 * u, h[1] - i * 10 * u], [h[0] - (i % 5 ? 1 : -2) * u, h[1] - i * 10 * u]]), 1.2 * u, "#5a3b22"); },
  stampR(p, h, u) { p.poly(rrect(h[0] - 14 * u, h[1] - 6 * u, h[0] + 14 * u, h[1] + 6 * u, 2 * u), "#c9373a", 2 * u); p.band([[h[0], h[1] - 6 * u], [h[0], h[1] - 30 * u]], "#7a4b2a", 6 * u, 1.4 * u, "round"); p.ell(h[0], h[1] - 34 * u, 9 * u, 8 * u, "#7a4b2a", 2 * u); },
});

/** emu de desenho (cartão 600x1000, pés em y≈975, bico para +x). opts:
 *  pose 'stand'|'run'|'sit', phase (0..1 ciclo da corrida), neck (0 em pé .. 1 esticado para a frente), look (-1..1),
 *  eyes 'open'|'lid'|'malicia'|'shock'|'wink'|'dizzy'|'happy'|'smug', blink, brow (sobe a "sobrancelha" de penas, 0..1),
 *  beak 'closed'|'open'|'smirk', wing (0..1 aceno da asinha), helmet, hop (pulinho), feathersOff */
export const EMU_COLS = [{ body: "#5a4a3e", tip: "#8a7663", neck: "#7d8aa0" }, { body: "#4e4036", tip: "#7a6857", neck: "#8592a8" }, { body: "#66533f", tip: "#94806a", neck: "#7484a0" }];
export const emu = (p, o, opts = {}) => {
  const { pose = "stand", phase = 0, neck = 0, look = 0, eyes = "open", blink = 0, brow = 0, beak = "closed", wing = 0, helmet = false, t = 0, dazed = 0 } = opts;
  const light = rad(-120), thick = thickAngle(light), ow = 11, col = o || EMU_COLS[0];
  const run = pose === "run", sit = pose === "sit";
  p.g.save(); p.g.translate(300, 975); p.g.scale(0.86, 0.86); p.g.translate(-360, -975); // cabe no cartão 600x1000 (cauda à esquerda, bico à direita)
  const bob = run ? 18 * Math.abs(Math.sin(phase * Math.PI * 2)) : 0;
  const bc = [262, sit ? 760 : 470 - bob], B = { a: 190, b: 138, nTop: 2.1, nBot: 2.4, egg: -0.12, asym: 0.05, rot: rad(run ? -8 : -4), noise: 0.02, seed: 5 };
  // ---- pernas (atrás do corpo) ----
  if (!sit) for (const side of [-1, 1]) {
    const ph = phase + (side > 0 ? 0.5 : 0), sw = run ? Math.sin(ph * Math.PI * 2) : 0, lift = run ? Math.max(0, Math.cos(ph * Math.PI * 2)) : 0;
    const hip = [bc[0] + 30 + side * 14, bc[1] + 90], foot = [hip[0] + sw * 120, 965 - lift * 70], knee = [(hip[0] + foot[0]) / 2 - 46 + sw * 20, (hip[1] + foot[1]) / 2 + 10 - lift * 30];
    const legCol = side > 0 ? "#8a7a66" : "#6e604f";
    p.stroke(curve(hip, [hip[0] + 10, hip[1] + 60], knee), 34, INK); p.stroke(curve(hip, [hip[0] + 10, hip[1] + 60], knee), 22, legCol);
    p.stroke([knee, foot], 26, INK); p.stroke([knee, foot], 15, legCol);
    for (const k of [-1, 0, 1]) { const toe = [foot[0] + 34 + k * 6, foot[1] + 4 + k * 9]; p.stroke([foot, toe], 16, INK); p.stroke([foot, toe], 7, legCol); }
  }
  // ---- corpo de penas desgrenhadas ----
  const bp = blobPts(bc[0], bc[1], B).map(([x, y], i) => { const k = 1 + 0.05 * Math.sin(i * 2.7) + (y > bc[1] + 40 ? 0.05 * (i % 2) : 0); return [bc[0] + (x - bc[0]) * k, bc[1] + (y - bc[1]) * k]; });
  p.shadedFill(bp, col.body, shade(col.body, 0.72), light, B.a); p.inkRing(bp, ow, thick);
  p.clip(bp, () => { for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) { const x = bc[0] - 170 + c * 48 + (r % 2) * 24, y = bc[1] - 110 + r * 42;
    p.stroke([[x - 16, y - 10], [x, y + 12], [x + 16, y - 10]], 5, r < 2 ? col.tip : shade(col.tip, 0.85)); } });
  // franja de penas embaixo e cauda caída
  for (let i = 0; i < 9; i++) { const x = bc[0] - 150 + i * 36, y = bc[1] + 118 - Math.abs(i - 4) * 6; p.poly([[x - 18, y - 16], [x + 4, y + 34 + (i % 2) * 10], [x + 20, y - 14]], col.body, 5); }
  const tl = [bc[0] - 180, bc[1] + 10]; p.poly([[tl[0] + 20, tl[1] - 40], [tl[0] - 46, tl[1] + 40 + bob * 0.5], [tl[0] - 10, tl[1] + 30], [tl[0] - 30, tl[1] + 80], [tl[0] + 30, tl[1] + 50]], col.body, 7);
  // asinha
  const wa = rad(-20 - 70 * wing), wp = [bc[0] + 40, bc[1] - 20];
  p.poly([[wp[0] - 10, wp[1]], [wp[0] + Math.cos(wa) * 90, wp[1] + Math.sin(wa) * 90 - 10], [wp[0] + Math.cos(wa) * 80 + 14, wp[1] + Math.sin(wa) * 80 + 18], [wp[0] + 16, wp[1] + 24]], shade(col.body, 0.9), 7);
  // ---- pescoço ----
  const n0 = [bc[0] + 140, bc[1] - 70], hc = run || neck > 0 ? [lerpE(452, 540, Math.max(neck, run ? 0.75 : 0)), lerpE(170, 300, Math.max(neck, run ? 0.75 : 0)) - bob] : [452 + look * 10, 170 + (sit ? 290 : 0)];
  const nm = [lerpE(n0[0], hc[0], 0.5) - 30, lerpE(n0[1], hc[1], 0.55)];
  p.stroke(curve(n0, nm, [hc[0] - 10, hc[1] + 40]), 78, INK); p.stroke(curve(n0, nm, [hc[0] - 10, hc[1] + 40]), 60, col.neck);
  for (let i = 0; i < 7; i++) { const k = i / 7, q2 = curve(n0, nm, [hc[0] - 10, hc[1] + 40], 7)[i] || n0; p.dot(q2[0] - 8 + 10 * Math.sin(i * 3), q2[1], 5, shade(col.body, 1.1)); }
  // ---- cabeça (3/4, olhos grandes de desenho) ----
  const H = { a: 96, b: 80, nTop: 2.2, nBot: 2.2, egg: 0.05, asym: 0, rot: rad(look * 6), noise: 0.01, seed: 9 }, hp = blobPts(hc[0], hc[1], H);
  p.shadedFill(hp, col.neck, shade(col.neck, 0.8), light, H.a); p.inkRing(hp, ow * 0.9, thick);
  p.clip(hp, () => { for (let i = 0; i < 8; i++) p.stroke([[hc[0] - 84 + i * 24, hc[1] - 96], [hc[0] - 76 + i * 24, hc[1] - 52]], 11, col.body); });
  // bico
  const bx = hc[0] + 78, by = hc[1] + 26;
  if (beak === "open") { p.poly([[bx - 20, by - 16], [bx + 80, by - 4], [bx - 12, by + 6]], "#3a3530", 7); p.poly([[bx - 14, by + 16], [bx + 64, by + 28], [bx - 8, by + 44]], "#3a3530", 7); p.poly([[bx - 8, by + 6], [bx + 54, by + 12], [bx - 6, by + 20]], "#7a1e2c", 0); }
  else { p.poly([[bx - 20, by - 18], [bx + 84, by + 2], [bx + 78, by + 14], [bx - 16, by + 26]], "#3a3530", 7); p.stroke(beak === "smirk" ? [[bx - 12, by + 8], [bx + 40, by + 12], [bx + 66, by - 4]] : [[bx - 12, by + 6], [bx + 74, by + 8]], 5, "#1b1512"); }
  // olhos
  const lid = lidOf(blink), ex = [hc[0] - 14, hc[0] + 44], ey = hc[1] - 12, lx = look * 7;
  ex.forEach((x, i) => {
    const r = i ? 1 : 0.82, kind = eyes === "malicia" ? (i ? "raised" : "lid") : eyes === "wink" ? (i ? "open" : "happy") : eyes;
    if (lid >= 0.95 || kind === "happy") { p.arc(x, ey + 8, 22 * r, 16, 200, 340, 7); return; }
    if (kind === "dizzy") { for (let k = 0; k < 3; k++) p.arc(x, ey, (6 + k * 5) * r, (6 + k * 5) * r, k * 90 + t * 400, k * 90 + 250 + t * 400, 3.5); return; }
    const big = (kind === "shock" ? 1.25 : 1) * 1.35;
    p.ell(x, ey, 18 * r * big, 22 * r * big, "#ffffff", 5);
    p.dot(x + lx + 4, ey + 4, (kind === "shock" ? 8 : 11) * r);
    if (kind !== "shock") p.dot(x + lx + 8, ey - 2, 3.6 * r, "#ffffff");
    if (kind === "lid" || kind === "smug" || lid > 0.3) { const ly = ey - 30 * r + (kind === "lid" || kind === "smug" ? 25 : 54 * lid) * r; p.clip(ellPts(x, ey, 25 * r, 31 * r), () => p.poly([[x - 30, ey - 40], [x + 30, ey - 40], [x + 30, ly], [x - 30, ly]], col.neck, 0)); p.stroke([[x - 24 * r, ly], [x + 24 * r, ly]], 6); }
  });
  // "sobrancelhas" de penas
  ex.forEach((x, i) => { const r = i ? 1 : 0.82, up = (eyes === "malicia" ? (i ? 1 : -0.3) : eyes === "shock" ? 1 : eyes === "smug" ? -0.2 : 0) * 1 + brow * (i ? 1 : 0.4);
    const y = ey - 40 * r - 16 * up, tiltB = eyes === "malicia" && !i ? 8 : eyes === "smug" ? -4 : 0;
    p.stroke([[x - 22 * r, y + tiltB], [x + 22 * r, y - tiltB - 4 * up]], 13, INK); p.stroke([[x - 22 * r, y + tiltB], [x + 22 * r, y - tiltB - 4 * up]], 6, col.body); });
  if (dazed > 0) for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; p.dot(hc[0] + Math.cos(a) * 70, hc[1] - 80 + Math.sin(a) * 18, 9, "#ffd84a"); }
  if (helmet) { const hy = hc[1] - 62; p.ell(hc[0] + 6, hy + 8, 124, 26, "#6a7458", 8); p.ell(hc[0] + 6, hy - 6, 78, 46, "#7a8466", 8, 180, 360); }
  p.g.restore();
};


// ===================== EP05: O Grande Fedor, Londres 1858 =====================
Object.assign(FACE, {
  gag: { eye: ["squeeze", "squeeze"], brow: [4, -3], mouth: "wave" },
  sniff: { eye: ["small", "small"], brow: [-6, -2], mouth: "o" },
  smug: { eye: ["lid", "lid"], brow: [-2, -4], mouth: "smirk" },
});
/** lenço branco com rendinha, amassado na mão (x,y = nariz) */
const hanky = (p, x, y, u, t = 0, flap = 1) => {
  const w = 24 * u, h = 15 * u, f = 4 * u * Math.sin(t * 9) * flap;
  const pts = [[x - w, y - h + 2 * u], [x - 6 * u, y - h - 3 * u], [x + w, y - h + 1 * u], [x + w + 3 * u, y + 2 * u], [x + w - 4 * u, y + h], [x + 4 * u, y + h + 3 * u], [x - w + 2 * u, y + h - 2 * u], [x - w - 3 * u, y]];
  p.poly(pts, "#fbf8f0", 2.6 * u);
  p.poly([[x - 6 * u, y + h], [x + 8 * u, y + h + 2 * u], [x + 2 * u + f, y + h + 26 * u], [x - 10 * u + f, y + h + 18 * u]], "#f4efe6", 2.2 * u);
  for (let i = 0; i < 5; i++) p.dot(x - 8 * u + f * 0.8 + i * 3 * u, y + h + 20 * u + (i % 2) * 2 * u, 1.3 * u, "#c9c2b4");
  p.stroke([[x - 10 * u, y - 4 * u], [x + 12 * u, y - 2 * u]], 1.2 * u, "#d9d2c4");
  p.dot(x + w - 2 * u, y + 2 * u, 5.5 * u);
};
/** prendedor de roupa de madeira no nariz */
const noseClip = (p, x, y, u, k = 1) => {
  const s = Math.min(1, k), dy = (1 - s) * -40 * u;
  for (const sx of [-1, 1]) p.poly(rotPts([[x + sx * 2 * u, y - 16 * u + dy], [x + sx * 9 * u, y - 16 * u + dy], [x + sx * 7 * u, y + 22 * u + dy], [x + sx * 3 * u, y + 22 * u + dy]], sx * 0.08, x, y), "#d9a861", 2.2 * u);
  p.band([[x - 9 * u, y + 2 * u + dy], [x + 9 * u, y + 2 * u + dy]], "#a8adb4", 2.6 * u, 1 * u);
};
export const MP = (v = 0) => ({ jacket: ["#2b2730", "#3a3440", "#2f3a4a", "#4a3a34", "#33302a"][v % 5], vest: ["#7a2430", "#5a5040", "#8a7a5a", "#2f4a3a", "#6a4a7a"][v % 5],
  tie: "#1b1512", collar: "#ffffff", pants: ["#5a5660", "#4a4650", "#6a6470"][v % 3], boots: "#1b1512", skin: SKINS[v % 4], hat: "tophat",
  moustache: v % 3 === 0 ? "#5a3b2a" : v % 3 === 2 ? "#d9d6cf" : null, beard: v % 4 === 1 ? "#8a6a4a" : null, build: v % 2 ? "stout" : "adult" });
export const ENGINEER = { jacket: "#2b2730", vest: "#6a5a4a", tie: "#7a2430", collar: "#ffffff", pants: "#4a4650", boots: "#1b1512", skin: SKINS[0], hat: "tophat", moustache: "#2b211b", build: "stout" };
export const NAVVY = (v = 0) => ({ jacket: ["#d9c8a0", "#a8b0b8", "#c9b89a"][v % 3], vest: ["#5a4a3a", "#4a4440", null][v % 3], pants: ["#5a4a3a", "#4a4f5e", "#6a5a44"][v % 3], boots: "#3a2a20",
  skin: SKINS[(v + 1) % 4], hat: "cap", cap: ["#4a4440", "#5a4a3a", "#3a4048"][v % 3], belt: "#3a2a20", moustache: v === 1 ? "#5a3b2a" : null });
export const WATERMAN = { jacket: "#6a7a5a", pants: "#4a4038", boots: "#3a2a20", skin: SKINS[1], hat: "cap", cap: "#3a3a40", apron: "#d9cfb0", belt: "#5a3b22", beard: "#8a7a6a" };
export const LADY = (v = 0) => ({ jacket: ["#7a5ac9", "#c9606a", "#4f7bb0"][v % 3], dress: ["#6a4fb8", "#b8505a", "#3f6aa0"][v % 3], pants: "#4a3a33", boots: "#3a2a20", skin: SKINS[(v + 2) % 4], hat: "kerchief", kerchief: ["#f4efe2", "#e8c45a", "#f6f0e0"][v % 3] });
Object.assign(PROP, {
  bucket(p, h, u, ang = 0, t = 0) { const c = [h[0], h[1] + 30 * u]; p.stroke(curve([c[0] - 24 * u, c[1] - 14 * u], [c[0], c[1] - 46 * u], [c[0] + 24 * u, c[1] - 14 * u]), 2 * u, "#5a5e64");
    p.poly([[c[0] - 26 * u, c[1] - 14 * u], [c[0] + 26 * u, c[1] - 14 * u], [c[0] + 20 * u, c[1] + 30 * u], [c[0] - 20 * u, c[1] + 30 * u]], "#8a6a42", 2.6 * u);
    p.ell(c[0], c[1] - 14 * u, 26 * u, 6 * u, "#7a8a5a", 2.2 * u); p.band([[c[0] - 24 * u, c[1] + 4 * u], [c[0] + 24 * u, c[1] + 4 * u]], "#5a5e64", 2.4 * u, 0.8 * u); p.dot(h[0], h[1], 5.5 * u); },
  mug(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]); p.poly(R2([[h[0] - 12 * u, h[1] - 28 * u], [h[0] + 12 * u, h[1] - 28 * u], [h[0] + 11 * u, h[1] + 4 * u], [h[0] - 11 * u, h[1] + 4 * u]]), "#c9ccd2", 2.2 * u);
    p.poly(R2([[h[0] - 10 * u, h[1] - 27 * u], [h[0] + 10 * u, h[1] - 27 * u], [h[0] + 10 * u, h[1] - 22 * u], [h[0] - 10 * u, h[1] - 22 * u]]), "#8a8a5a", 0); p.dot(h[0], h[1], 5.5 * u); },
  shovel(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]); p.band(R2([[h[0], h[1] - 40 * u], [h[0], h[1] + 110 * u]]), "#8a5a34", 4.5 * u, 1.3 * u, "round");
    p.poly(R2([[h[0] - 16 * u, h[1] + 110 * u], [h[0] + 16 * u, h[1] + 110 * u], [h[0] + 13 * u, h[1] + 148 * u], [h[0], h[1] + 156 * u], [h[0] - 13 * u, h[1] + 148 * u]]), "#7d848c", 2.2 * u); p.dot(h[0], h[1], 5.5 * u); },
  brick(p, h, u) { p.poly(rrect(h[0] - 20 * u, h[1] - 22 * u, h[0] + 20 * u, h[1] - 4 * u, 2 * u), "#b5523b", 2.2 * u); p.dot(h[0], h[1], 5.5 * u); },
  plan(p, h, u, ang = 0) { const c = [h[0] - 20 * u, h[1] - 20 * u]; p.poly(rrect(c[0] - 40 * u, c[1] - 28 * u, c[0] + 40 * u, c[1] + 28 * u, 3 * u), "#dfe9f4", 2.2 * u);
    p.stroke([[c[0] - 30 * u, c[1]], [c[0] + 30 * u, c[1]]], 3 * u, "#2f6a9a"); for (const k of [-20, 0, 20]) p.stroke([[c[0] + k * u, c[1]], [c[0] + k * u, c[1] + 18 * u]], 2 * u, "#2f6a9a"); p.dot(h[0], h[1], 5.5 * u); },
  lawpaper(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]); p.poly(R2(rrect(h[0] - 26 * u, h[1] - 70 * u, h[0] + 26 * u, h[1] + 2 * u, 3 * u)), "#f4efe2", 2.2 * u);
    for (let i = 0; i < 5; i++) p.stroke(R2([[h[0] - 18 * u, h[1] - 58 * u + i * 9 * u], [h[0] + 18 * u, h[1] - 58 * u + i * 9 * u]]), 1.4 * u, "#8a8a9a");
    const [sx, sy] = R2([[h[0] + 12 * u, h[1] - 12 * u]])[0]; p.ell(sx, sy, 8 * u, 8 * u, "#c9373a", 1.6 * u); p.dot(h[0], h[1], 5.5 * u); },
});

/** pato de desenho (cartão 600x1000, base em y=975, bico para +x). opts: eyes 'open'|'shock'|'lid'|'malicia'|'wink'|'happy'|'gag',
 *  beak 'closed'|'open'|'smirk', pin (prendedor no bico 0..1), feet (em pé, com patas), wing 0..1, green 0..1, look, blink, t */
export const duck = (p, opts = {}) => {
  const { eyes = "open", beak = "closed", pin = 0, feet = false, wing = 0, green = 0, look = 0, blink = 0, t = 0, tilt = 0 } = opts;
  const light = rad(-120), thick = thickAngle(light), ow = 10, body = "#f6f2e4", sh = "#d9d0b8", org = "#f0962a";
  p.g.save(); p.g.translate(300, 975); p.g.rotate(rad(tilt)); p.g.translate(-300, -975);
  const by = feet ? 800 : 900;
  if (feet) for (const sx of [-1, 1]) { const fx = 300 + sx * 50; p.stroke([[fx, by + 70], [fx, 960]], 14, INK); p.stroke([[fx, by + 70], [fx, 960]], 7, org);
    p.poly([[fx - 30, 975], [fx + 46, 975], [fx + 8, 952]], org, 6); }
  const B = { a: 175, b: 108, nTop: 2.2, nBot: 2.6, egg: -0.1, asym: 0, rot: rad(-6), noise: 0.01, seed: 3 }, bp = blobPts(285, by, B);
  p.poly([[130, by - 30], [70, by - 110], [150, by - 50]], body, ow);  // rabinho
  p.shadedFill(bp, body, sh, light, B.a); p.inkRing(bp, ow, thick);
  p.ell(250 - 10 * wing, by - 5 - 40 * wing, 105, 48, sh, 7, 0, 360, -12 - 45 * wing); p.arc(230, by + 5, 60, 20, 20, 160, 4, "#b8ae96");
  // pescoço e cabeça
  const hc = [395 + 6 * look, by - 225]; p.stroke(curve([360, by - 60], [385, by - 120], [hc[0] - 5, hc[1] + 50]), 96, INK); p.stroke(curve([360, by - 60], [385, by - 120], [hc[0] - 5, hc[1] + 50]), 78, body);
  const H = { a: 90, b: 84, nTop: 2.2, nBot: 2.2, egg: 0.05, asym: 0, rot: 0, noise: 0.01, seed: 7 }, hp = blobPts(hc[0], hc[1], H);
  p.shadedFill(hp, body, sh, light, H.a); if (green) p.poly(hp, `rgba(110,170,50,${0.5 * green})`, 0); p.inkRing(hp, ow * 0.9, thick);
  // bico
  const bx = hc[0] + 70, byk = hc[1] + 22;
  if (beak === "open") { p.poly([[bx - 20, byk - 22], [bx + 82, byk - 8], [bx - 10, byk + 4]], org, 7); p.poly([[bx - 14, byk + 14], [bx + 62, byk + 24], [bx - 10, byk + 40]], org, 7); p.poly([[bx - 8, byk + 4], [bx + 50, byk + 12], [bx - 8, byk + 16]], "#7a1e2c", 0); }
  else { p.poly([[bx - 22, byk - 24], [bx + 70, byk - 14], [bx + 88, byk + 4], [bx + 60, byk + 26], [bx - 18, byk + 28]], org, 7); p.stroke(beak === "smirk" ? [[bx - 10, byk + 6], [bx + 40, byk + 10], [bx + 70, byk - 6]] : [[bx - 10, byk + 4], [bx + 80, byk + 6]], 5, "#a8561a"); }
  if (pin) noseClip(p, bx + 30, byk - 8, 2.2, pin);
  // olhos
  const lid = lidOf(blink), ex = [hc[0] - 12, hc[0] + 40], ey = hc[1] - 14, lx = look * 7;
  ex.forEach((x, i) => { const r = i ? 1 : 0.85, kind = eyes === "malicia" ? (i ? "raised" : "lid") : eyes === "wink" ? (i ? "open" : "happy") : eyes;
    if (lid >= 0.95 || kind === "happy") { p.arc(x, ey + 8, 20 * r, 14, 200, 340, 7); return; }
    if (kind === "gag") { p.stroke([[x - 16 * r, ey - 12], [x + 12 * r, ey], [x - 16 * r, ey + 12]], 7); return; }
    const big = kind === "shock" ? 1.3 : 1.15; p.ell(x, ey, 18 * r * big, 22 * r * big, "#ffffff", 5);
    p.dot(x + lx + 3, ey + 4, (kind === "shock" ? 7 : 10) * r); if (kind !== "shock") p.dot(x + lx + 7, ey - 2, 3.4 * r, "#ffffff");
    if (kind === "lid" || lid > 0.3) { const ly = ey - 28 * r + (kind === "lid" ? 24 : 50 * lid) * r; p.clip(ellPts(x, ey, 23 * r, 28 * r), () => p.poly([[x - 30, ey - 40], [x + 30, ey - 40], [x + 30, ly], [x - 30, ly]], body, 0)); p.stroke([[x - 22 * r, ly], [x + 22 * r, ly]], 6); } });
  ex.forEach((x, i) => { const r = i ? 1 : 0.85, up = eyes === "malicia" ? (i ? 1 : -0.4) : eyes === "shock" ? 1 : eyes === "gag" ? -0.6 : 0;
    p.stroke([[x - 18 * r, ey - 38 * r - 14 * up + (eyes === "malicia" && !i ? 6 : 0)], [x + 18 * r, ey - 40 * r - 18 * up]], 7, INK); });
  p.g.restore();
};

/** micróbio da cólera (cartão 300x500 de efeito, centro em 150,280). opts: col, mood 'grin'|'evil'|'shock'|'bye'|'sad', t, wave */
export const microbe = (p, opts = {}) => {
  const { col = "#7ac84a", mood = "grin", t = 0, wave = 0 } = opts, cx = 150, cy = 280;
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, w = 0.25 * Math.sin(t * 8 + i); p.stroke([[cx + 82 * Math.cos(a), cy + 92 * Math.sin(a)], [cx + 118 * Math.cos(a + w), cy + 128 * Math.sin(a + w)]], 6, INK); }
  p.stroke(curve([cx - 60, cy + 70], [cx - 110, cy + 150 + 20 * Math.sin(t * 6)], [cx - 40, cy + 200]), 9, INK); // flagelo
  p.ell(cx, cy, 90, 100, col, 8);
  for (const [dx, dy, r] of [[-40, 40, 12], [30, 55, 9], [45, -55, 8]]) p.ell(cx + dx, cy + dy, r, r, shade(col, 0.8), 0);
  const ey = cy - 20;
  for (const sx of [-1, 1]) { const x = cx + sx * 30;
    if (mood === "bye") { p.arc(x, ey + 6, 16, 12, 200, 340, 6); continue; }
    if (mood === "x") { p.stroke([[x - 14, ey - 14], [x + 14, ey + 14]], 8); p.stroke([[x + 14, ey - 14], [x - 14, ey + 14]], 8); continue; }
    p.ell(x, ey, 18, 22, "#ffffff", 5); p.dot(x + 4, ey + 4, mood === "shock" ? 6 : 9);
    if (mood === "evil") p.stroke([[x - 20 * sx, ey - 30], [x + 18 * sx, ey - 18]], 8);
    if (mood === "sad") p.stroke([[x - 18 * sx, ey - 20], [x + 16 * sx, ey - 32]], 7); }
  if (mood === "shock") p.ell(cx, cy + 40, 16, 20, "#3a1020", 5);
  else if (mood === "sad") p.arc(cx, cy + 56, 26, 14, 200, 340, 6);
  else if (mood === "x") { p.stroke([[cx - 26, cy + 40], [cx - 10, cy + 32], [cx + 6, cy + 42], [cx + 24, cy + 34]], 6); p.ell(cx + 10, cy + 52, 8, 12, "#e86a7a", 3); }
  else { p.arc(cx, cy + 22, 36, 26, 20, 160, 6); if (mood === "evil" || mood === "grin") for (const sx of [-1, 1]) p.poly([[cx + sx * 12, cy + 44], [cx + sx * 20, cy + 46], [cx + sx * 16, cy + 58]], "#ffffff", 3); }
  if (wave) { const a = rad(-60 + 40 * Math.sin(t * 12)); p.stroke([[cx + 84, cy - 10], [cx + 84 + 60 * Math.cos(a), cy - 10 + 60 * Math.sin(a)]], 9, INK); p.dot(cx + 84 + 64 * Math.cos(a), cy - 10 + 64 * Math.sin(a), 14, col); }
};

/** nuvem de fedor verde (cartão 300x500, centro 150,300). opts: k (tamanho 0..1), face 'none'|'evil'|'grin'|'x', t, alpha */
export const stink = (p, opts = {}) => {
  const { k = 1, face = "none", t = 0, alpha = 0.85 } = opts, cx = 150, cy = 300, s = 0.4 + 0.6 * k;
  const blobs = [[0, 0, 92], [-70, 30, 66], [72, 26, 70], [-30, -60, 64], [42, -54, 60], [8, 60, 62]];
  for (const [dx, dy, r] of blobs) p.ell(cx + dx * s + 5 * Math.sin(t * 3 + dx), cy + dy * s + 5 * Math.cos(t * 2.4 + dy), r * s + 9, r * s + 9, `rgba(60,80,30,${alpha * 0.9})`, 0);
  for (const [dx, dy, r] of blobs) p.ell(cx + dx * s + 5 * Math.sin(t * 3 + dx), cy + dy * s + 5 * Math.cos(t * 2.4 + dy), r * s, r * s, `rgba(150,190,70,${alpha})`, 0);
  for (const [dx, dy, r] of blobs.slice(0, 3)) p.ell(cx + dx * s - 18 * s, cy + dy * s - 22 * s, r * s * 0.35, r * s * 0.25, `rgba(205,230,140,${alpha * 0.8})`, 0);
  // linhas de cheiro
  for (let i = 0; i < 3; i++) { const x = cx - 50 + i * 50, ph = (t * 1.2 + i * 0.3) % 1; const pts = []; for (let j = 0; j < 8; j++) pts.push([x + 12 * Math.sin(j * 1.2 + t * 6 + i), cy - 120 * s - j * 14 - ph * 30]); p.stroke(pts, 6, `rgba(90,120,40,${alpha * (1 - ph)})`); }
  if (face === "none") return;
  const ey = cy - 10 * s;
  for (const sx of [-1, 1]) { const x = cx + sx * 34 * s;
    if (face === "x") { p.stroke([[x - 14, ey - 14], [x + 14, ey + 14]], 7); p.stroke([[x + 14, ey - 14], [x - 14, ey + 14]], 7); continue; }
    p.ell(x, ey, 16 * s, 18 * s, "#f4f8e0", 5); p.dot(x + 3, ey + 3, 7 * s);
    if (face === "evil") p.stroke([[x - 20 * sx * s, ey - 26 * s], [x + 18 * sx * s, ey - 12 * s]], 8); }
  if (face === "x") p.arc(cx, cy + 50 * s, 26 * s, 14 * s, 200, 340, 6);
  else { p.arc(cx, cy + 24 * s, 40 * s, 30 * s, 15, 165, 7); for (const sx of [-1, 1]) p.poly([[cx + sx * 10 * s, cy + 50 * s], [cx + sx * 22 * s, cy + 50 * s], [cx + sx * 16 * s, cy + 64 * s]], "#ffffff", 3); }
};
/** mosca (cartão 300x500 de efeito) */
export const fly = (p, t = 0) => { const w = Math.sin(t * 60) > 0 ? 1 : 0.4; p.ell(130, 250, 40, 60 * w, "rgba(220,235,255,0.8)", 4, 0, 360, -30); p.ell(170, 250, 40, 60 * w, "rgba(220,235,255,0.8)", 4, 0, 360, 30); p.ell(150, 300, 36, 46, "#2b2f34", 5); p.ell(150, 262, 24, 22, "#2b2f34", 4); p.dot(140, 258, 7, "#c9373a"); p.dot(160, 258, 7, "#c9373a"); };

// ===================== EP06 (Guerra do Porco, 1859) e EP07 (penicilina, 1928) =====================
export const CUTLAR = { jacket: "#c0503a", pants: "#5a4a3a", boots: "#4a3426", skin: SKINS[1], hat: "straw", beard: "#7a4b2a", belt: "#4a3426" };
export const GRIFFIN = { jacket: "#3d5f3a", vest: "#d9c8a0", tie: "#7a2430", collar: "#ffffff", pants: "#5a5660", boots: "#1b1512", skin: SKINS[0], hat: "tophat", moustache: "#a8703a", beard: "#a8703a", build: "stout" };
export const BLUECOAT = (v = 0) => ({ jacket: ["#2f4a7a", "#34507f", "#2a4472"][v % 3], pants: "#7a9ac0", boots: INK, skin: SKINS[v % 4], hat: "kepi", hatCol: "#22305a", belt: "#1b1512",
  buttons2: "#e8c45a", moustache: v % 3 === 1 ? "#5a3b2a" : v % 5 === 3 ? "#a8703a" : null });
export const REDCOAT = (v = 0) => ({ jacket: ["#c0302a", "#b82c28", "#c83a30"][v % 3], pants: "#2b2f3a", boots: INK, skin: SKINS[(v + 1) % 4], hat: "shako", cross: "#f4efe2",
  moustache: v % 3 === 2 ? "#7a4b2a" : v % 4 === 1 ? "#d9b07a" : null });
export const PICKETT = { ...BLUECOAT(0), moustache: "#7a4b2a", beard: "#7a4b2a", epaul: "#e8b53a", sash: "#c9373a", build: "adult" };
export const BAYNES = { jacket: "#1f2a4a", pants: "#f1ece0", boots: INK, skin: SKINS[2], hat: "bicorne", epaul: "#e8b53a", buttons2: "#e8c45a", moustache: "#e4e1da", beard: "#e4e1da", build: "stout", collar: "#e8b53a" };
export const KAISER = { jacket: "#2a3550", pants: "#1b1d28", boots: INK, skin: SKINS[0], hat: "pickel", epaul: "#e8b53a", sash: "#e8b53a", buttons2: "#e8c45a", moustache: "#eeebe4", beard: "#eeebe4", build: "stout", collar: "#c9373a" };
export const FLEMING = { jacket: "#f6f6f2", labcoat: true, bow: "#2f4a6a", pants: "#4a4650", boots: "#2b211b", skin: SKINS[0], hat: "hair", hair: "#a8a098", glasses: true, collar: "#ffffff" };
export const FLEMING_BEACH = { jacket: "#4f9bd0", pants: "#f1ece0", boots: "#8a5a34", skin: SKINS[0], hat: "straw", glasses: true, collar: "#f6f6f2", sash: null, buttons2: "#ffffff" };
export const FLEMING_TUX = { jacket: "#1b1d24", vest: "#f6f6f2", bow: "#1b1d24", collar: "#ffffff", pants: "#1b1d24", boots: INK, skin: SKINS[0], hat: "hair", hair: "#a8a098", glasses: true };
export const TUX = (v = 0) => ({ jacket: "#1b1d24", vest: "#f6f6f2", bow: "#1b1d24", collar: "#ffffff", pants: "#1b1d24", boots: INK, skin: SKINS[(v + 2) % 4], hat: "hair", hair: ["#5a3b2a", "#2b211b"][v % 2],
  moustache: v % 2 ? null : "#5a3b2a" });
export const NURSE = (v = 0) => ({ jacket: "#f6f6f2", dress: ["#7a9ac0", "#9ab0c8"][v % 2], apron: "#ffffff", pants: "#4a3a33", boots: "#2b211b", skin: SKINS[(v + 1) % 4], hat: "nurse", hair: ["#7a4b2a", "#2b211b"][v % 2] });
export const PATIENT = { jacket: "#e4ecf4", pants: "#e4ecf4", boots: "#e4ecf4", skin: SKINS[1], hat: "hair", hair: "#5a3b2a", collar: "#ffffff" };
export const GI = (v = 0) => ({ jacket: ["#6a7448", "#5f6a42", "#727c4e"][v % 3], pants: "#5a6040", boots: "#3a2a1c", skin: SKINS[v % 4], hat: "helmet", belt: "#7a7650", moustache: v % 4 === 2 ? "#5a3b2a" : null });
export const MARY = { jacket: "#d9a441", dress: "#4f7bb0", apron: "#f6f0e0", pants: "#4a3a33", boots: "#3a2a20", skin: SKINS[2], hat: "kerchief", kerchief: "#c9373a" };
export const VENDOR = { jacket: "#f1ece0", apron: "#ffffff", pants: "#4a4f5e", boots: "#3a2a20", skin: SKINS[3], hat: "cap", cap: "#c9373a", moustache: "#2b211b", build: "stout" };

Object.assign(PROP, {
  musket(p, h, u, ang = 0) { const a = rad(ang), d = [Math.sin(a), -Math.cos(a)], n = [-d[1], d[0]], P2 = (k, s = 0) => [h[0] + (d[0] * k + n[0] * s) * u, h[1] + (d[1] * k + n[1] * s) * u];
    p.band([P2(10), P2(170)], "#7d848c", 3.4 * u, 1.3 * u, "round");
    p.poly([P2(-70, -9), P2(-70, 10), P2(-28, 6), P2(120, 4), P2(120, -3), P2(-28, -4)], "#8a5a34", 2.2 * u);
    p.band([P2(162, 0), P2(190, 0)], "#c9ccd2", 1.6 * u, 0.8 * u); p.dot(h[0], h[1], 5.5 * u); },
  telescope(p, h, u, ang = 0) { const a = rad(ang), d = [Math.sin(a), -Math.cos(a)], P2 = (k) => [h[0] + d[0] * k * u, h[1] + d[1] * k * u];
    p.band([P2(-30), P2(40)], "#c9a043", 7 * u, 1.6 * u); p.band([P2(40), P2(95)], "#e2bc5a", 5.5 * u, 1.4 * u); p.dot(h[0], h[1], 5.5 * u); },
  gavel(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]);
    p.band(R2([[h[0], h[1] + 14 * u], [h[0], h[1] - 52 * u]]), "#8a5a34", 4.5 * u, 1.4 * u, "round");
    p.poly(R2(rrect(h[0] - 24 * u, h[1] - 70 * u, h[0] + 24 * u, h[1] - 48 * u, 6 * u)), "#6a4326", 2.4 * u); p.dot(h[0], h[1], 5.5 * u); },
  money(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]); p.poly(R2(rrect(h[0] - 30 * u, h[1] - 34 * u, h[0] + 30 * u, h[1] - 4 * u, 3 * u)), "#9ac88a", 2.2 * u);
    const [cx, cy] = R2([[h[0], h[1] - 19 * u]])[0]; p.ell(cx, cy, 9 * u, 9 * u, "#6a9a5a", 1.4 * u); p.dot(h[0], h[1], 5.5 * u); },
  potato(p, h, u) { p.ell(h[0], h[1] - 14 * u, 17 * u, 13 * u, "#c9a060", 2.2 * u, 0, 360, -20); for (const [dx, dy] of [[-6, -18], [5, -10], [8, -20]]) p.dot(h[0] + dx * u, h[1] + dy * u, 1.6 * u, "#8a6a3a"); p.dot(h[0], h[1], 5.5 * u); },
  suitcase(p, h, u) { p.stroke(curve([h[0] - 12 * u, h[1] + 8 * u], [h[0], h[1] - 4 * u], [h[0] + 12 * u, h[1] + 8 * u]), 3.2 * u, "#5a3b22");
    p.poly(rrect(h[0] - 46 * u, h[1] + 8 * u, h[0] + 46 * u, h[1] + 66 * u, 7 * u), "#a8682f", 2.6 * u); p.band([[h[0] - 46 * u, h[1] + 30 * u], [h[0] + 46 * u, h[1] + 30 * u]], "#7a4b2a", 3 * u, 1 * u);
    p.ell(h[0] + 22 * u, h[1] + 46 * u, 10 * u, 8 * u, "#e8c45a", 1.4 * u); p.ell(h[0] - 20 * u, h[1] + 50 * u, 9 * u, 9 * u, "#c9373a", 1.4 * u); p.dot(h[0], h[1], 5.5 * u); },
  petri(p, h, u, ang = 0) { const c = [h[0] + 4 * u, h[1] - 10 * u]; p.ell(c[0], c[1], 30 * u, 12 * u, "rgba(215,240,255,0.7)", 2.2 * u); p.ell(c[0], c[1] - 2 * u, 24 * u, 8 * u, "#e8d88a", 0);
    p.ell(c[0] - 6 * u, c[1] - 3 * u, 9 * u, 4 * u, "#5a9a6a", 1.2 * u); p.dot(h[0], h[1], 5.5 * u); },
  jar(p, h, u, ang = 0, lvl = 0.7) { const c = [h[0], h[1] - 30 * u], G = rrect(c[0] - 18 * u, c[1] - 30 * u, c[0] + 18 * u, c[1] + 26 * u, 6 * u);
    p.poly(G, "rgba(215,240,255,0.6)", 0); p.clip(G, () => p.poly([[c[0] - 20 * u, c[1] + 26 * u - 56 * u * lvl], [c[0] + 20 * u, c[1] + 26 * u - 56 * u * lvl], [c[0] + 20 * u, c[1] + 30 * u], [c[0] - 20 * u, c[1] + 30 * u]], "#f2d43a", 0));
    p.poly(G, null, 2.6 * u); p.poly(rrect(c[0] - 14 * u, c[1] - 38 * u, c[0] + 14 * u, c[1] - 28 * u, 2 * u), "#8a8f96", 2 * u); p.dot(h[0], h[1], 5.5 * u); },
  medal(p, h, u) { p.poly([[h[0] - 10 * u, h[1] - 4 * u], [h[0] + 10 * u, h[1] - 4 * u], [h[0] + 6 * u, h[1] + 26 * u], [h[0] - 6 * u, h[1] + 26 * u]], "#2f6a9a", 1.8 * u);
    p.ell(h[0], h[1] + 42 * u, 20 * u, 20 * u, "#e8b53a", 2.4 * u); p.ell(h[0], h[1] + 42 * u, 12 * u, 12 * u, null, 1.4 * u); p.dot(h[0], h[1], 5.5 * u); },
  syringe(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]); p.poly(R2(rrect(h[0] - 7 * u, h[1] - 60 * u, h[0] + 7 * u, h[1] - 8 * u, 2 * u)), "rgba(215,240,255,0.8)", 2 * u);
    p.poly(R2(rrect(h[0] - 5 * u, h[1] - 40 * u, h[0] + 5 * u, h[1] - 10 * u, 1 * u)), "#f2d43a", 0); p.stroke(R2([[h[0], h[1] - 60 * u], [h[0], h[1] - 82 * u]]), 1.4 * u, "#8a8f96"); p.dot(h[0], h[1], 5.5 * u); },
});

/** olhos de bicho em 3/4 (pato/porco): kinds open|shock|lid|malicia|wink|happy|gag|x */
const critterEyes = (p, ex, ey, eyes, look, blink, body, scale = 1) => {
  const lid = lidOf(blink), lx = look * 7;
  ex.forEach((x, i) => { const r = (i ? 1 : 0.85) * scale, kind = eyes === "malicia" ? (i ? "raised" : "lid") : eyes === "wink" ? (i ? "open" : "happy") : eyes;
    if (lid >= 0.95 || kind === "happy") { p.arc(x, ey + 8 * scale, 20 * r, 14 * scale, 200, 340, 7); return; }
    if (kind === "x") { p.stroke([[x - 14 * r, ey - 14 * r], [x + 14 * r, ey + 14 * r]], 7); p.stroke([[x + 14 * r, ey - 14 * r], [x - 14 * r, ey + 14 * r]], 7); return; }
    if (kind === "gag") { p.stroke([[x - 16 * r, ey - 12], [x + 12 * r, ey], [x - 16 * r, ey + 12]], 7); return; }
    const big = kind === "shock" ? 1.3 : 1.15; p.ell(x, ey, 18 * r * big, 22 * r * big, "#ffffff", 5);
    p.dot(x + lx + 3, ey + 4, (kind === "shock" ? 7 : 10) * r); if (kind !== "shock") p.dot(x + lx + 7, ey - 2, 3.4 * r, "#ffffff");
    if (kind === "lid" || lid > 0.3) { const ly = ey - 28 * r + (kind === "lid" ? 24 : 50 * lid) * r; p.clip(ellPts(x, ey, 23 * r, 28 * r), () => p.poly([[x - 30, ey - 40], [x + 30, ey - 40], [x + 30, ly], [x - 30, ly]], body, 0)); p.stroke([[x - 22 * r, ly], [x + 22 * r, ly]], 6); } });
  ex.forEach((x, i) => { const r = (i ? 1 : 0.85) * scale, up = eyes === "malicia" ? (i ? 1 : -0.4) : eyes === "shock" ? 1 : eyes === "gag" ? -0.6 : 0;
    if (eyes === "x") return; p.stroke([[x - 18 * r, ey - 38 * r - 14 * up + (eyes === "malicia" && !i ? 6 : 0)], [x + 18 * r, ey - 40 * r - 18 * up]], 7, INK); });
};

/** porco de desenho (cartão 600x1000, base em y=975, focinho para +x).
 *  opts: eyes (ver critterEyes), mouth 'closed'|'smirk'|'open'|'chew', potato 0..1 (batata na boca), angel 0..1 (auréola + asas), wing 0..1,
 *  walk (fase das patas ou null), look, blink, t, tilt, mud */
export const pig = (p, opts = {}) => {
  const { eyes = "open", mouth = "closed", potato = 0, angel = 0, wing = 0, look = 0, blink = 0, t = 0, tilt = 0, walk = null, mud = 1, chew = 0 } = opts;
  const light = rad(-120), thick = thickAngle(light), ow = 10, body = angel ? mix("#f6a8b6", "#fff4f6", 0.35 * angel) : "#f6a8b6", sh = "#d98494", snoutC = "#f08ca0", hoof = "#6a3a40";
  p.g.save(); p.g.translate(300, 975); p.g.rotate(rad(tilt)); p.g.translate(-300, -975);
  const by = 790;
  const wingAt = (dx, k) => { const wx = 290 + dx, wy = by - 100, col = k < 1 ? "#e4ecf6" : "#ffffff";
    for (let i = 0; i < 4; i++) { const ang = 218 + 19 * i - 30 * wing, L = (190 - 28 * i) * k * angel, a = rad(ang);
      p.ell(wx + Math.cos(a) * L * 0.5, wy + Math.sin(a) * L * 0.5, L * 0.55, 30 * k * angel, col, 7, 0, 360, ang); } };
  if (angel > 0) wingAt(-50, 0.8);
  [[175, 0, true], [235, 0.5, false], [380, 0.5, true], [440, 0, false]].forEach(([x, ph, far]) => {
    const w = walk == null ? 0 : Math.sin((walk + ph) * 6.283), top = [x, by + 50], foot = [x + 22 * w, 958 - (walk == null ? 0 : Math.max(0, w) * 16)];
    p.stroke([top, foot], 48, INK); p.stroke([top, foot], 34, far ? sh : body); p.poly(rrect(foot[0] - 20, foot[1] - 12, foot[0] + 20, foot[1] + 14, 6), hoof, 5); });
  { const pts = []; for (let i = 0; i <= 26; i++) { const a = (i / 26) * Math.PI * 3.4 + 0.4 * Math.sin(t * 5), r = 30 - 0.85 * i; pts.push([98 - 1.6 * i + r * Math.cos(a), by - 30 - 1.2 * i + r * Math.sin(a)]); }
    p.stroke(pts, 16, INK); p.stroke(pts, 8, body); }
  const B = { a: 200, b: 132, nTop: 2.2, nBot: 2.4, egg: 0.06, asym: 0, rot: rad(-3), noise: 0.01, seed: 5 }, bp = blobPts(295, by, B);
  p.shadedFill(bp, body, sh, light, B.a);
  if (mud && !angel) p.clip(bp, () => { p.ell(190, by + 80, 64, 36, "rgba(120,80,50,0.5)", 0); p.ell(340, by + 105, 46, 24, "rgba(120,80,50,0.45)", 0); p.ell(250, by - 70, 26, 14, "rgba(120,80,50,0.35)", 0); });
  p.inkRing(bp, ow, thick);
  if (angel > 0) wingAt(10, 1);
  const hc = [458 + 5 * look, by - 100], H = { a: 112, b: 102, nTop: 2.2, nBot: 2.3, egg: -0.05, asym: 0, rot: 0, noise: 0.01, seed: 9 }, hp = blobPts(hc[0], hc[1], H);
  for (const [ex, k, fl] of [[-62, 0.85, -1], [24, 1, 1]]) { const tip = [hc[0] + ex + 10 + 18 * fl, hc[1] - 160 * k + 10 * Math.sin(t * 4 + ex)];
    p.poly([[hc[0] + ex - 32 * k, hc[1] - 62], tip, [hc[0] + ex + 44 * k, hc[1] - 72]], sh, 7); p.poly([[hc[0] + ex - 12 * k, hc[1] - 72], [tip[0], tip[1] + 34], [hc[0] + ex + 26 * k, hc[1] - 78]], "#e88c9c", 0); }
  p.shadedFill(hp, body, sh, light, H.a); p.inkRing(hp, ow * 0.9, thick);
  p.ell(hc[0] - 44, hc[1] + 38, 22, 13, "rgba(240,110,130,0.5)", 0);
  const sx = hc[0] + 92, sy = hc[1] + 18; p.ell(sx, sy, 42, 36, snoutC, 7); p.ell(sx - 13, sy, 8, 12, "#9a4050", 0); p.ell(sx + 15, sy, 8, 12, "#9a4050", 0);
  const mx = sx - 24, my = sy + 56 + 4 * Math.sin(chew * 6.283);
  if (mouth === "open" || mouth === "chew") p.ell(mx, my, 26, mouth === "open" ? 20 : 10 + 6 * Math.abs(Math.sin(chew * 6.283)), "#7a1e2c", 6);
  else if (mouth === "smirk") p.stroke([[mx - 34, my - 4], [mx, my + 4], [mx + 30, my - 14]], 7);
  else p.arc(mx, my - 10, 26, 14, 20, 160, 7);
  if (potato > 0) { const k = potato, px = mx + 18, py = my + 6; p.ell(px, py, 46 * k, 34 * k, "#c9a060", 7, 0, 360, -15); p.ell(px - 14 * k, py - 10 * k, 12 * k, 7 * k, "#e2c488", 0);
    for (const [dx, dy] of [[-18, 8], [12, -8], [20, 14]]) p.dot(px + dx * k, py + dy * k, 3.5 * k, "#8a6a3a");
    if (chew) for (let i = 0; i < 3; i++) { const ph = (chew * 2 + i / 3) % 1; p.ell(px + 30 + 40 * ph + i * 8, py + 10 + 60 * ph * ph, 7, 6, "#e2c488", 3); } }
  critterEyes(p, [hc[0] - 20, hc[0] + 38], hc[1] - 22, eyes, look, blink, body);
  if (angel > 0) { const hy = hc[1] - 178 + 6 * Math.sin(t * 3); p.ell(hc[0] - 4, hy, 78, 20, null, 18); p.arc(hc[0] - 4, hy, 78, 20, 0, 360, 9, "#ffd84a"); }
  p.g.restore();
};

/** mofo com cara (penicillium), espaço 300x500, centro 150,280. opts: mood 'grin'|'malicia'|'wink'|'proud'|'shock'|'sleep', t, k (tamanho 0..1), halo */
export const mold = (p, opts = {}) => {
  const { mood = "grin", t = 0, k = 1, halo = 0 } = opts, cx = 150, cy = 290, s = 0.35 + 0.65 * k;
  const ring = []; for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, r = (96 + 10 * Math.sin(i * 2.3 + t * 2)) * s; ring.push([cx + r * Math.cos(a), cy + r * 0.92 * Math.sin(a)]); }
  for (const [x, y] of ring) p.ell(x, y, 24 * s, 24 * s, "#f4f6ec", 5);
  for (const [x, y] of ring) p.ell(x, y, 18 * s, 18 * s, "#f4f6ec", 0);
  p.ell(cx, cy, 92 * s, 86 * s, "#5fa86a", 0); p.ell(cx - 18 * s, cy - 20 * s, 54 * s, 44 * s, "#78c07e", 0);
  for (let i = 0; i < 9; i++) p.dot(cx + 70 * s * Math.cos(i * 2.4), cy + 60 * s * Math.sin(i * 2.4), 5 * s, i % 2 ? "#3f7a4a" : "#a8d8a0");
  if (halo) { p.ell(cx, cy - 130 * s, 60 * s, 14 * s, null, 14); p.arc(cx, cy - 130 * s, 60 * s, 14 * s, 0, 360, 7, "#ffd84a"); }
  if (mood === "sleep") { for (const sx of [-1, 1]) p.arc(cx + sx * 30 * s, cy - 14 * s, 16 * s, 8 * s, 20, 160, 6); p.arc(cx, cy + 34 * s, 14 * s, 10 * s, 0, 360, 5); return; }
  const ey = cy - 18 * s;
  for (const sx of [-1, 1]) { const x = cx + sx * 32 * s, kind = mood === "wink" && sx < 0 ? "happy" : mood === "malicia" ? (sx < 0 ? "lid" : "open") : mood;
    if (kind === "happy") { p.arc(x, ey + 6 * s, 16 * s, 12 * s, 200, 340, 6); continue; }
    p.ell(x, ey, 17 * s, 21 * s, "#ffffff", 5); p.dot(x + 4 * s, ey + 4 * s, (mood === "shock" ? 6 : 9) * s);
    if (kind === "lid") { p.clip(ellPts(x, ey, 19 * s, 23 * s), () => p.poly([[x - 30 * s, ey - 30 * s], [x + 30 * s, ey - 30 * s], [x + 30 * s, ey - 2 * s], [x - 30 * s, ey - 2 * s]], "#5fa86a", 0)); p.stroke([[x - 19 * s, ey - 2 * s], [x + 19 * s, ey - 2 * s]], 5); }
    const up = mood === "malicia" ? (sx < 0 ? -0.5 : 1) : mood === "shock" ? 1 : mood === "proud" ? 0.3 : 0;
    p.stroke([[x - 16 * s, ey - 34 * s - 10 * up * s], [x + 16 * s, ey - 36 * s - 14 * up * s]], 6); }
  if (mood === "shock") p.ell(cx, cy + 40 * s, 14 * s, 18 * s, "#3a1020", 5);
  else { p.stroke([[cx - 32 * s, cy + 26 * s], [cx, cy + 40 * s], [cx + 34 * s, cy + 18 * s]], 7); if (mood === "grin" || mood === "wink") p.poly([[cx - 6 * s, cy + 36 * s], [cx + 8 * s, cy + 36 * s], [cx + 1 * s, cy + 48 * s]], "#ffffff", 3); }
};

// ===================== EP08 (Kentucky, 1876) e EP09 (Paris, 1925) =====================
export const KY_WIFE = { jacket: "#8a5a7a", dress: "#5d7aa8", apron: "#f6f0e0", pants: "#4a3a33", boots: "#3a2a20", skin: SKINS[0], hat: "kerchief", kerchief: "#e8c45a" };
export const NEIGHBOR = (v = 0) => v % 2 ? { jacket: "#4f7bb0", pants: "#6a5a44", boots: "#4a3426", skin: SKINS[2], hat: "cap", cap: "#6a5a44", moustache: "#2b211b", belt: "#4a3426" }
  : { jacket: "#c0503a", pants: "#5a4a3a", boots: "#4a3426", skin: SKINS[1], hat: "straw", beard: "#7a4b2a", belt: "#4a3426" };
export const SCI_ALGA = { jacket: "#3a3440", vest: "#8a7a5a", tie: "#7a2430", collar: "#ffffff", pants: "#4a4650", boots: "#1b1512", skin: SKINS[0], hat: "tophat", beard: "#e4e1da", moustache: "#e4e1da", build: "stout" };
export const SCI_MICRO = { jacket: "#4a3a34", vest: "#d9c8a0", bow: "#2f4a6a", collar: "#ffffff", pants: "#3a3a44", boots: "#1b1512", skin: SKINS[1], hat: "hair", hair: "#2b211b", moustache: "#2b211b", glasses: true };
export const LUSTIG = { jacket: "#2b2730", vest: "#7a2430", tie: "#e8c45a", collar: "#ffffff", pants: "#2b2730", boots: INK, skin: SKINS[0], hat: "tophat", moustache: "#1b1512" };
export const DEALER = (v = 0) => ({ jacket: ["#4a6a8a", "#6a5a3a", "#5a6a4a", "#7a4a3a", "#4a4a5a"][v % 5], pants: ["#3a4a5a", "#4a4030", "#3f4a38", "#4a3a30", "#3a3a44"][v % 5],
  boots: "#3a2a20", skin: SKINS[v % 4], hat: v % 2 ? "cap" : "bowler", cap: "#4a4440", hatCol: ["#3a3430", "#4a3a2a", "#2b2730"][v % 3], moustache: v % 3 === 0 ? "#4a3a2a" : null, belt: "#3a2a20", build: v === 1 ? "stout" : "adult" });
export const POISSON = { jacket: "#6a4a34", vest: "#d9c8a0", tie: "#2f4a6a", collar: "#ffffff", pants: "#5a4a3a", boots: "#2b211b", skin: SKINS[1], hat: "bowler", hatCol: "#4a3a2a", moustache: "#3a2a1a", build: "stout" };
export const POISSON_HOME = { ...POISSON, jacket: "#8a7a6a", vest: null, hat: "hair", hair: "#3a2a1a" };
export const GENDARME = (v = 0) => ({ jacket: "#22305a", pants: "#1f2a4a", boots: INK, skin: SKINS[(v + 1) % 4], hat: "kepi", hatCol: "#1f2a4a", buttons2: "#e8c45a", moustache: "#2b211b", belt: "#1b1512" });
export const CONVICT = { jacket: "#7a9ac0", pants: "#5a6a8a", boots: "#2b211b", skin: SKINS[0], hat: "hair", hair: "#1b1512", moustache: "#1b1512", collar: "#9ab4d0" };

/** pedaço de carne (espaço 300x500, centro 150,300); seed muda o formato */
export const meatChunk = (p, seed = 1, s = 1) => {
  const B = { a: 60 * s, b: 44 * s, nTop: 2.1, nBot: 2.3, egg: 0.1, asym: 0.2, rot: rad(-20 + 40 * rnd(seed, 1)), noise: 0.09, seed: seed * 7 }, bp = blobPts(150, 300, B);
  p.shadedFill(bp, "#c9474a", "#9a2e34", rad(-120), B.a); p.clip(bp, () => { p.ell(150 - 18 * s, 300 - 14 * s, 26 * s, 12 * s, "#e07a74", 0, 0, 360, -20);
    p.stroke([[110 * s + 150 * (1 - s), 330], [150, 300 + 6 * s], [196, 280]], 7 * s, "#f6e6d8"); }); p.inkRing(bp, 6, thickAngle(rad(-120)));
};
/** urubu pousado (espaço 300x500, pés em y≈470). mood cool|shock|sick|wink|happy|malicia; shades 0/1; flap 0..1 (asas abertas); thin 0..1; sick 0..1; vomit 0..1 */
export const vulture = (p, o = {}) => {
  const { mood = "cool", shades = 0, flap = 0, thin = 0, sick = 0, t = 0, look = 0.3, blink = 0, vomit = 0, puff = 0 } = o;
  const black = "#2b2630", sh = "#17131b", head = mix("#e8887a", "#8ac46a", sick), bx = 150, by = 330, bw = 84 * (1 - 0.32 * thin) * (1 + 0.12 * puff), bh = 112 * (1 - 0.15 * thin) * (1 + 0.1 * puff);
  for (const sx of [-1, 1]) { const fx2 = bx + sx * 26; p.stroke([[bx + sx * 22, by + bh - 14], [fx2, 466]], 10, "#c9a07a"); p.stroke([[fx2, 466], [fx2 + sx * 20, 474]], 8, "#c9a07a"); p.stroke([[fx2, 466], [fx2 - sx * 14, 476]], 8, "#c9a07a"); }
  p.poly([[bx - 28, by + bh - 24], [bx + 28, by + bh - 24], [bx + 18, by + bh + 34], [bx - 18, by + bh + 34]], sh, 6);
  if (flap > 0) for (const sx of [-1, 1]) { const L = 170 * flap, s0 = [bx + sx * 30, by - 46], pts = [s0, [bx + sx * (30 + L * 0.45), by - 46 - L * 0.62 + 14 * Math.sin(t * 9)]];
    for (let i = 0; i < 5; i++) { const a = rad(-48 + i * 16 + 8 * Math.sin(t * 9)), r = L * (1 - 0.06 * i), x = s0[0] + sx * r * Math.cos(a), y = s0[1] + r * Math.sin(a);
      pts.push([x, y], [s0[0] + sx * r * 0.86 * Math.cos(a + rad(7)), s0[1] + r * 0.86 * Math.sin(a + rad(7))]); }
    pts.push([bx + sx * 34, by + 40]); p.poly(sx < 0 ? pts : pts.slice().reverse(), black, 7); }
  const B = { a: bw, b: bh, nTop: 2.2, nBot: 2.4, egg: 0.12, asym: 0, rot: 0, noise: 0.015, seed: 31 }, bp = blobPts(bx, by, B);
  p.shadedFill(bp, black, sh, rad(-120), B.a); p.inkRing(bp, 7, thickAngle(rad(-120)));
  if (flap < 0.3) for (const sx of [-1, 1]) { p.ell(bx + sx * bw * 0.62, by + 18, bw * 0.42, bh * 0.78, "#221e27", 6, 0, 360, sx * 8); for (let i = 0; i < 3; i++) p.arc(bx + sx * bw * 0.62, by + 40 + i * 24, bw * 0.3, 14, 20, 160, 3, "#4a4450"); }
  const ny = by - bh + 6; for (let i = 0; i < 9; i++) { const a = rad(180 + i * 22.5); p.ell(bx + 46 * Math.cos(a), ny + 18 * Math.sin(a) + 8, 20, 16, "#e8e2d6", 5); }
  for (let i = 0; i < 9; i++) { const a = rad(180 + i * 22.5); p.ell(bx + 46 * Math.cos(a), ny + 18 * Math.sin(a) + 8, 15, 12, "#e8e2d6", 0); }
  const hx = bx + 12 + 4 * look, hy = ny - 52;
  p.stroke([[bx + 4, ny], [hx - 4, hy + 20]], 26, INK); p.stroke([[bx + 4, ny], [hx - 4, hy + 20]], 16, head);
  p.ell(hx, hy, 44 * (1 + 0.15 * puff), 38, head, 6);
  if (sick > 0.3) { p.ell(hx - 26, hy + 12, 18 * sick, 14 * sick, mix(head, "#5a9a4a", 0.4), 4); p.ell(hx + 26, hy + 14, 16 * sick, 13 * sick, mix(head, "#5a9a4a", 0.4), 4); }
  for (let i = 0; i < 3; i++) p.arc(hx - 16, hy - 26 + i * 7, 10, 3, 200, 340, 2.5, mul(head, 0.75));
  const open = vomit > 0 || mood === "shock";
  p.poly([[hx + 30, hy - 6], [hx + 66, hy - 2], [hx + 74, hy + 16], [hx + 64, hy + 10], [hx + 34, hy + (open ? 4 : 10)]], "#efe2c4", 5);
  if (open) p.poly([[hx + 32, hy + 12], [hx + 62, hy + 16 + 14 * Math.max(vomit, 0.6)], [hx + 30, hy + 22]], "#efe2c4", 5);
  const eyes = mood === "cool" ? "lid" : mood === "sick" ? "gag" : mood;
  critterEyes(p, [hx - 8, hx + 18], hy - 6, eyes, look, blink, head, 0.62);
  if (shades) { for (const x of [hx - 8, hx + 18]) p.poly(rrect(x - 15, hy - 18, x + 15, hy + 4, 7), "#141218", 4); p.stroke([[hx + 3, hy - 10], [hx + 7, hy - 10]], 4); p.stroke([[hx - 23, hy - 12], [hx - 40, hy - 16]], 4);
    p.stroke([[hx - 16, hy - 13], [hx - 8, hy - 13]], 3, "rgba(255,255,255,0.7)"); p.stroke([[hx + 10, hy - 13], [hx + 18, hy - 13]], 3, "rgba(255,255,255,0.7)"); }
  if (vomit > 0) { const ox = hx + 66, oy = hy + 22; for (let i = 0; i < 7; i++) { const ph = (vomit * 1.6 + i / 7) % 1, x = ox + 20 + 70 * ph + 12 * Math.sin(i * 2), y = oy + 10 + 330 * ph * ph + 40 * ph;
    if (y > 500) continue; p.g.save(); p.g.translate(x, y); p.g.scale(0.3, 0.3); p.g.translate(-150, -300); meatChunk(p, i + 3); p.g.restore(); } }
};
/** urubu voando visto de baixo (espaço 300x500, centro 150,250) */
export const vultureFly = (p, o = {}) => {
  const { flap = 0, t = 0, wink = 0 } = o, cx = 150, cy = 250, w = Math.sin(t * 6 + flap * 6.283) * 0.25;
  for (const sx of [-1, 1]) { const pts = [[cx + sx * 20, cy - 16]]; for (let i = 0; i < 5; i++) { const x = cx + sx * (70 + 18 * i), y = cy - 26 - 40 * w + i * 9; pts.push([x, y - 8], [x + sx * 6, y + 14]); }
    pts.push([cx + sx * 30, cy + 26]); p.poly(sx < 0 ? pts : pts.slice().reverse(), "#2b2630", 6); }
  p.ell(cx, cy + 8, 30, 48, "#2b2630", 6); p.poly([[cx - 16, cy + 46], [cx + 16, cy + 46], [cx + 10, cy + 84], [cx - 10, cy + 84]], "#17131b", 5);
  p.ell(cx, cy - 46, 16, 15, "#e8887a", 5); p.poly([[cx - 6, cy - 34], [cx + 6, cy - 34], [cx, cy - 20]], "#efe2c4", 4);
  if (wink) { p.arc(cx - 6, cy - 48, 5, 4, 200, 340, 3); p.dot(cx + 6, cy - 48, 3); }
};
/** galinha (espaço 300x500, pés em 470) */
export const chicken = (p, o = {}) => {
  const { mood = "open", run = null, t = 0, look = 0, flap = 0 } = o, cx = 150, cy = 360;
  for (const [sx, ph] of [[-1, 0], [1, 0.5]]) { const w = run == null ? 0 : Math.sin((run + ph) * 6.283) * 16; p.stroke([[cx + sx * 16, cy + 50], [cx + sx * 16 + w, 466]], 7, "#e8a83a"); p.stroke([[cx + sx * 16 + w, 466], [cx + sx * 16 + w + 16, 470]], 6, "#e8a83a"); }
  p.poly([[cx - 70, cy - 10], [cx - 96, cy - 50], [cx - 70, cy - 30], [cx - 92, cy - 70], [cx - 56, cy - 34]], "#f4f0e6", 5);
  p.ell(cx, cy, 72, 60, "#f4f0e6", 6); p.ell(cx - 6, cy + 4, 40, 28 + 16 * flap, "#e4dccc", 5, 0, 360, -10 - 40 * flap);
  const hx = cx + 52, hy = cy - 66; p.ell(hx, hy, 30, 30, "#f4f0e6", 5);
  for (let i = 0; i < 3; i++) p.ell(hx - 12 + i * 11, hy - 30, 9, 12, "#d9483b", 4);
  p.poly([[hx + 22, hy - 2], [hx + 46, hy + 6], [hx + 22, hy + 12]], "#e8a83a", 4); p.ell(hx + 16, hy + 22, 6, 10, "#d9483b", 3);
  critterEyes(p, [hx - 2, hx + 12], hy - 4, mood, look, 0, "#f4f0e6", 0.42);
};
/** ovelha (balão de pensamento; espaço 300x500, centro 150,300). mood open|angry */
export const sheep = (p, o = {}) => { const { mood = "open", t = 0 } = o, cx = 150, cy = 300;
  for (const sx of [-1, 1]) p.stroke([[cx + sx * 40, cy + 50], [cx + sx * 40, cy + 110]], 12, INK);
  for (let i = 0; i < 10; i++) { const a = i * 0.63; p.ell(cx + 70 * Math.cos(a), cy + 46 * Math.sin(a), 34, 30, "#ffffff", 6); } p.ell(cx, cy, 72, 50, "#ffffff", 0);
  const hx = cx + 76, hy = cy - 34; p.ell(hx, hy, 32, 40, "#3a3440", 6); p.ell(hx - 26, hy - 20, 16, 8, "#3a3440", 5, 0, 360, -30);
  for (const sx of [-1, 1]) { p.ell(hx + sx * 12, hy - 6, 9, 11, "#ffffff", 3); p.dot(hx + sx * 12 + 2, hy - 4, 5); if (mood === "angry") p.stroke([[hx + sx * 20, hy - 24], [hx + sx * 4, hy - 16]], 5, "#ffffff"); }
  if (mood === "angry") p.stroke([[hx - 10, hy + 22], [hx + 10, hy + 22]], 4, "#ffffff"); else p.arc(hx, hy + 18, 10, 6, 20, 160, 4, "#ffffff");
  for (let i = 0; i < 6; i++) p.ell(cx - 30 + i * 18, cy - 46 + 6 * Math.sin(i + t * 4), 16, 14, "#ffffff", 4); };
/** veado (balão de pensamento; espaço 300x500, centro 150,300) */
export const deer = (p, o = {}) => { const { t = 0 } = o, cx = 140, cy = 310, fur = "#b8763a";
  for (const x of [-46, -20, 26, 50]) p.stroke([[cx + x, cy + 30], [cx + x, cy + 120]], 11, fur), p.dot(cx + x, cy + 122, 7, INK);
  p.ell(cx, cy, 80, 46, fur, 6); for (let i = 0; i < 5; i++) p.dot(cx - 40 + i * 18, cy - 14 + 8 * (i % 2), 6, "#f4e8d0");
  p.poly([[cx + 50, cy - 20], [cx + 70, cy - 90], [cx + 96, cy - 84], [cx + 80, cy - 10]], fur, 6);
  const hx = cx + 92, hy = cy - 104; p.ell(hx, hy, 26, 24, fur, 6); p.poly([[hx + 16, hy - 6], [hx + 54, hy + 8], [hx + 50, hy + 22], [hx + 14, hy + 16]], fur, 5); p.dot(hx + 52, hy + 12, 6, INK);
  for (const sx of [-1, 1]) { p.stroke([[hx - 4 + sx * 6, hy - 20], [hx - 8 + sx * 20, hy - 60], [hx - 4 + sx * 34, hy - 82]], 6, "#e8d8b8"); p.stroke([[hx - 8 + sx * 20, hy - 60], [hx + sx * 8, hy - 80]], 5, "#e8d8b8"); }
  p.ell(hx + 4, hy - 6, 7, 9, "#ffffff", 3); p.dot(hx + 6, hy - 4, 4); };
/** pulmão com cara (espaço 300x500, centro 150,300) */
export const lung = (p, o = {}) => { const { t = 0, eyes = "x" } = o, cx = 150, cy = 310, col = "#f0a0a8";
  p.band([[cx, cy - 150], [cx, cy - 60]], "#e8c0c4", 18, 5); p.stroke([[cx, cy - 60], [cx - 40, cy - 30]], 12, "#e8c0c4"); p.stroke([[cx, cy - 60], [cx + 40, cy - 30]], 12, "#e8c0c4");
  for (const sx of [-1, 1]) p.ell(cx + sx * 60, cy + 20 + 3 * Math.sin(t * 3), 58, 92 * (1 + 0.04 * Math.sin(t * 3)), col, 7, 0, 360, sx * 8);
  critterEyes(p, [cx - 60, cx + 60], cy, eyes, 0, 0, col, 0.7); p.ell(cx, cy + 70, 16, 10, "#7a1e2c", 4); p.ell(cx + 4, cy + 78, 8, 6, "#e86e78", 0); };

Object.assign(PROP, {
  meat(p, h, u) { p.g.save(); p.g.translate(h[0], h[1] - 16 * u); p.g.scale(0.36 * u, 0.36 * u); p.g.translate(-150, -300); meatChunk(p, 2); p.g.restore(); p.dot(h[0], h[1], 5.5 * u); },
  plate(p, h, u) { p.ell(h[0], h[1] - 6 * u, 44 * u, 12 * u, "#f4f6f8", 2.4 * u); p.ell(h[0], h[1] - 8 * u, 28 * u, 7 * u, null, 1.2 * u); p.dot(h[0], h[1], 5.5 * u); },
  alga(p, h, u, ang = 0, t = 0) { const pts = []; for (let i = 0; i < 12; i++) pts.push([h[0] + 8 * u * Math.sin(i * 0.9 + t * 4), h[1] - i * 7 * u]); p.stroke(pts, 7 * u, INK); p.stroke(pts, 4.4 * u, "#5aa04a");
    for (let i = 2; i < 12; i += 3) p.ell(pts[i][0] + 7 * u, pts[i][1], 6 * u, 3 * u, "#7ac06a", 1.2 * u, 0, 360, 30); p.dot(h[0], h[1], 5.5 * u); },
  newspaper(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]); p.poly(R2(rrect(h[0] - 54 * u, h[1] - 70 * u, h[0] + 54 * u, h[1] + 4 * u, 2 * u)), "#efe8d6", 2.4 * u);
    p.stroke(R2([[h[0], h[1] - 70 * u], [h[0], h[1] + 4 * u]]), 1.4 * u, "#b8ae98"); p.poly(R2(rrect(h[0] - 48 * u, h[1] - 64 * u, h[0] - 6 * u, h[1] - 52 * u, 1 * u)), "#3a3440", 0);
    for (let i = 0; i < 5; i++) { p.stroke(R2([[h[0] - 48 * u, h[1] - 44 * u + i * 8 * u], [h[0] - 8 * u, h[1] - 44 * u + i * 8 * u]]), 1.6 * u, "#8a8478"); p.stroke(R2([[h[0] + 8 * u, h[1] - 60 * u + i * 9 * u], [h[0] + 48 * u, h[1] - 60 * u + i * 9 * u]]), 1.6 * u, "#8a8478"); }
    p.dot(h[0], h[1], 5.5 * u); },
  envelope(p, h, u) { p.poly(rrect(h[0] - 26 * u, h[1] - 36 * u, h[0] + 26 * u, h[1] - 4 * u, 2 * u), "#e8dcc0", 2.2 * u); p.stroke([[h[0] - 26 * u, h[1] - 36 * u], [h[0], h[1] - 18 * u], [h[0] + 26 * u, h[1] - 36 * u]], 1.6 * u);
    p.ell(h[0], h[1] - 18 * u, 5 * u, 5 * u, "#c9373a", 1 * u); p.dot(h[0], h[1], 5.5 * u); },
});

// ---- EP09: Torre Eiffel 1925 ----
Object.assign(FACE, { wink: { eye: ["dot", "happy"], brow: [-2, -6], mouth: "smirk" } });
const txt = (p, s, x, y, size, col = INK, font = "bold", stroke = 0) => { const g = p.g; g.save(); g.font = `${font} ${size}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  if (stroke) { g.lineWidth = stroke; g.strokeStyle = INK; g.lineJoin = "round"; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); g.restore(); };
export const drawText = txt;
/** placa de madeira "VENDE-SE" pendurada num prego (espaço 300x500, centro 150,300) */
export const forSale = (p, o = {}) => { const { label = "VENDE-SE", sway = 0, sub = "", stake = 0, again = 0 } = o; p.g.save(); p.g.translate(150, stake ? 500 : 170); p.g.rotate(rad(sway)); p.g.translate(-150, stake ? -500 : -170);
  if (stake) p.band([[150, 300], [150, 520]], "#8a5a34", 26, 5); else { p.stroke([[150, 170], [52, 250]], 5, "#5a3b22"); p.stroke([[150, 170], [248, 250]], 5, "#5a3b22"); }
  p.poly(rrect(22, 240, 278, 370, 10), "#d9a865", 7); for (let i = 0; i < 3; i++) p.stroke([[36, 270 + i * 36], [264, 268 + i * 36]], 2.5, "rgba(122,75,42,0.45)");
  txt(p, label, 150, sub ? 290 : 306, label.length > 6 ? 42 : 50, "#c0302a"); if (sub) txt(p, sub, 150, 340, 30, INK);
  if (!stake) p.dot(150, 170, 9, "#8a8f96"); p.dot(46, 256, 6, "#8a8f96"); p.dot(254, 256, 6, "#8a8f96");
  if (again > 0) { p.g.save(); p.g.translate(150, 312); p.g.rotate(-0.22); p.g.scale(again, again); p.poly(rrect(-140, -30, 140, 30, 6), "#c0302a", 6); txt(p, "DE NOVO!", 0, 2, 40, "#ffffff"); p.g.restore(); }
  p.g.restore(); };
/** telefone de castiçal de 1925 em cima da mesa (base em y≈470). off 0..1 = fone fora do gancho */
export const phone1925 = (p, o = {}) => { const { off = 0, ring = 0, t = 0 } = o, sh = ring ? 4 * Math.sin(t * 60) : 0;
  p.g.save(); p.g.translate(sh, 0);
  p.ell(150, 462, 70, 18, "#1b1512", 6); p.poly([[96, 462], [204, 462], [190, 430], [110, 430]], "#2b2730", 6); p.ell(150, 430, 40, 10, "#3a3540", 5);
  p.band([[150, 430], [150, 220]], "#2b2730", 18, 4); p.poly([[150, 208], [206, 176], [214, 214], [150, 232]], "#2b2730", 6); p.ell(210, 195, 12, 22, "#1b1512", 5);
  p.stroke([[150, 300], [186, 300], [186, 280]], 7, "#8a8f96");
  if (off < 1) { p.g.save(); p.g.translate(0, -off * 60); p.band([[192, 270], [192, 350]], "#1b1512", 13, 3, "round"); p.ell(192, 360, 18, 12, "#1b1512", 4); p.g.restore(); }
  p.stroke(curve([150, 455], [240, 470], [270, 420]), 4, "#1b1512"); p.g.restore();
  if (ring) for (let i = 0; i < 3; i++) p.arc(150, 200, 60 + i * 22, 50 + i * 20, 200, 340, 5); };
/** torre Eiffel em miniatura (base 150,470, topo y≈70). crush 0..1 vira sucata */
export const towerIcon = (p, o = {}) => { const { crush = 0, col = "#8a5a3a" } = o, k = 1 - 0.75 * crush, Y = (y) => 470 - (470 - y) * k;
  if (crush > 0.5) { for (let i = 0; i < 9; i++) { const x = 70 + 160 * rnd(i, 3), y = 470 - 50 * rnd(i, 4); p.g.save(); p.g.translate(x, y); p.g.rotate(rnd(i, 5) * 3); p.poly(rrect(-40, -6, 40, 6, 2), i % 2 ? col : "#a86a3a", 4); p.g.restore(); } return; }
  const L = [[60, 470], [110, 380], [128, 300], [140, 200], [146, 110], [150, 70]], pts = L.map(([x, y]) => [x, Y(y)]), R = pts.map(([x, y]) => [300 - x, y]).reverse();
  p.poly([...pts, ...R], col, 6); p.ell(150, Y(470), 52, Y(430) - Y(470) + 28, "#cfe2f2", 5, 180, 360);
  for (const y of [380, 300]) p.stroke([[pts[1][0] - (y === 300 ? -14 : 8), Y(y)], [300 - pts[1][0] + (y === 300 ? -14 : 8), Y(y)]], 7);
  for (let i = 0; i < 6; i++) { const y0 = Y(380 - i * 50), y1 = Y(330 - i * 50); p.stroke([[136 - 2 * i, y0], [164 + 2 * i, y1]], 2.5, "rgba(36,23,38,0.6)"); p.stroke([[164 + 2 * i, y0], [136 - 2 * i, y1]], 2.5, "rgba(36,23,38,0.6)"); }
  p.stroke([[150, Y(70)], [150, Y(40)]], 5); };
/** contrato de venda (folha de papel, espaço 300x500) */
export const contract = (p, o = {}) => { const { seal = 1 } = o;
  p.poly(rrect(36, 70, 264, 480, 6), "#f4efe2", 6); txt(p, "CONTRATO", 150, 112, 34, INK); txt(p, "TORRE EIFFEL", 150, 148, 22, "#7a2430");
  p.g.save(); p.g.translate(150, 250); p.g.scale(0.32, 0.32); p.g.translate(-150, -270); towerIcon(p, {}); p.g.restore();
  for (let i = 0; i < 4; i++) p.stroke([[60, 350 + i * 18], [240 - 30 * (i % 2), 350 + i * 18]], 3, "rgba(36,23,38,0.4)");
  p.stroke(curve([70, 452], [110, 420], [130, 456]), 3); p.stroke(curve([130, 456], [150, 430], [170, 452]), 3);
  if (seal) { p.ell(214, 440, 30 * seal, 30 * seal, "#c0302a", 4); txt(p, "OK", 214, 440, 20 * seal, "#f4efe2"); } };
/** papel "oficial" com carimbo (espaço 300x500). k 0..1 = carimbo batido */
export const govPaper = (p, o = {}) => { const { k = 0 } = o;
  p.poly(rrect(40, 80, 260, 470, 6), "#f4efe2", 6); p.ell(150, 130, 26, 26, "#2f4a8a", 4); p.poly([[138, 120], [162, 120], [150, 144]], "#f4efe2", 0);
  txt(p, "GOVERNO", 150, 182, 30, INK); txt(p, "DA FRANÇA", 150, 212, 22, INK);
  for (let i = 0; i < 6; i++) p.stroke([[66, 250 + i * 22], [234 - 40 * (i % 3 === 2), 250 + i * 22]], 3, "rgba(36,23,38,0.4)");
  if (k > 0) { p.g.save(); p.g.translate(160, 410); p.g.rotate(-0.2); p.g.globalAlpha = Math.min(1, k * 1.5); p.g.scale(1 + 0.4 * (1 - k), 1 + 0.4 * (1 - k));
    p.poly(rrect(-78, -30, 78, 30, 8), null, 6); p.g.strokeStyle = "#c0302a"; p.g.lineWidth = 6; p.g.strokeRect(-74, -26, 148, 52); txt(p, "OFICIAL", 0, 2, 34, "#c0302a"); p.g.restore(); } };
/** lâmpada da ideia (centro 150,280) */
export const bulb = (p, o = {}) => { const { on = 1 } = o;
  if (on) for (let i = 0; i < 8; i++) { const a = rad(-90 + (i - 3.5) * 26); p.stroke([[150 + 100 * Math.cos(a), 270 + 100 * Math.sin(a)], [150 + 132 * Math.cos(a), 270 + 132 * Math.sin(a)]], 8, "#ffe27a"); }
  p.ell(150, 260, 62, 66, on ? "#ffe27a" : "#e8e4d8", 7); p.poly(rrect(122, 318, 178, 364, 6), "#8a8f96", 6); p.stroke([[124, 334], [176, 334]], 4); p.stroke([[124, 348], [176, 348]], 4);
  p.stroke(curve([132, 300], [150, 250], [168, 300]), 4, "#c9a043"); p.arc(128, 232, 22, 26, 200, 260, 6, "rgba(255,255,255,0.8)"); };
/** bigorna (centro 150,300, base em ~400) */
export const anvil = (p) => { p.poly([[70, 230], [250, 230], [236, 262], [196, 270], [190, 330], [228, 360], [228, 396], [72, 396], [72, 360], [110, 330], [104, 270], [40, 256]], "#3a3a44", 7);
  p.stroke([[80, 240], [240, 240]], 4, "#6a6a78"); txt(p, "FERRO", 150, 376, 26, "#cfcfd8"); };
/** algemas (centro 150,300). k 0..1 fecha */
export const cuffs = (p, o = {}) => { const { k = 1 } = o; for (const sx of [-1, 1]) { const x = 150 + sx * 70; p.ell(x, 300, 46, 46, null, 12); p.ell(x, 300, 46, 46, null, 0);
    p.g.save(); p.g.strokeStyle = "#b8bcc6"; p.g.lineWidth = 9; p.g.beginPath(); p.g.arc(x, 300, 46, rad(200 - 140 * (1 - k)), rad(520 - 140 * (1 - k))); p.g.stroke(); p.g.restore(); }
  p.stroke([[118, 300], [182, 300]], 8, INK); for (let i = 0; i < 3; i++) p.ell(130 + i * 20, 300, 10, 6, "#b8bcc6", 4); };
/** prensa de dinheiro falso (base 470). t anima os rolos */
export const press = (p, o = {}) => { const { t = 0 } = o;
  p.poly(rrect(50, 220, 250, 470, 10), "#5a6a7a", 7); p.poly(rrect(70, 250, 230, 330, 8), "#3a4450", 5);
  for (const x of [110, 190]) { p.ell(x, 290, 30, 30, "#8a8f96", 5); const a = t * 6; p.stroke([[x + 22 * Math.cos(a), 290 + 22 * Math.sin(a)], [x - 22 * Math.cos(a), 290 - 22 * Math.sin(a)]], 5); }
  p.poly([[40, 360], [260, 360], [260, 380], [40, 380]], "#3a4450", 5); p.ell(150, 420, 18, 18, "#c0302a", 5); txt(p, "$", 150, 160, 70, "#5fa86a", "bold", 8); };
/** nota de dinheiro voando (centro 150,300) */
export const bill = (p, o = {}) => { const { usd = 0 } = o; p.poly(rrect(60, 250, 240, 350, 8), usd ? "#9ac88a" : "#e8c8a0", 6); p.ell(150, 300, 30, 30, null, 4); txt(p, usd ? "$" : "F", 150, 302, 40, INK); };
/** anzol com uma torrezinha de isca (linha descendo do topo; anzol em 150,330) */
export const hook = (p, o = {}) => { const { t = 0 } = o; p.stroke([[150, -20], [150, 270]], 3, "#e8e4d8");
  p.stroke(curve([150, 270], [150, 380], [110, 360]), 9, "#8a8f96"); p.stroke([[110, 360], [118, 340]], 8, "#8a8f96");
  p.g.save(); p.g.translate(150, 300 + 4 * Math.sin(t * 5)); p.g.scale(0.3, 0.3); p.g.translate(-150, -470); towerIcon(p, { col: "#c9a043" }); p.g.restore(); };
/** sinal de tinta para "psiu!" (balão pequeno, texto) */
export const whisper = (p, o = {}) => { const { label = "psiu!" } = o; p.poly(rrect(40, 220, 260, 340, 40), "#ffffff", 6); p.poly([[90, 330], [70, 390], [130, 336]], "#ffffff", 6); p.poly([[92, 326], [128, 326], [80, 370]], "#ffffff", 0);
  txt(p, label, 150, 282, 56, INK); };
Object.assign(PROP, {
  whistle(p, h, u) { p.poly(rrect(h[0] - 4 * u, h[1] - 14 * u, h[0] + 20 * u, h[1] - 2 * u, 5 * u), "#c9ccd4", 2 * u); p.ell(h[0] + 14 * u, h[1] - 2 * u, 9 * u, 9 * u, "#c9ccd4", 2 * u); },
  hammer(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]); p.band(R2([[h[0], h[1] + 16 * u], [h[0], h[1] - 52 * u]]), "#a8682f", 7 * u, 1.8 * u, "round");
    p.poly(R2(rrect(h[0] - 18 * u, h[1] - 66 * u, h[0] + 20 * u, h[1] - 48 * u, 3 * u)), "#5a5a66", 2.2 * u); },
  sign(p, h, u) { p.poly(rrect(h[0] - 50 * u, h[1] - 60 * u, h[0] + 50 * u, h[1] - 10 * u, 4 * u), "#d9a865", 2.4 * u);
    const g = p.g; g.save(); g.font = `bold ${15 * u}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#c0302a"; g.fillText("VENDE-SE", h[0], h[1] - 35 * u); g.restore(); },
});

// ---- EP10: guerra de 38 minutos (Zanzibar, 1896) + o motoboy da sua pizza ----
export const MOTOBOY = { jacket: "#c9373a", pants: "#2b2f3a", boots: "#1b1512", skin: SKINS[2], hat: "helmet", hatCol: "#e8b53a", collar: "#2b2f3a" };
export const KHALID = { jacket: "#f1ece0", dress: "#ebe3d0", robe: true, pants: "#3a3030", boots: "#5a3b22", skin: "#b07a52", hat: "turban", turban: "#f4efe2", turbanBand: "#c9373a", jewel: "#3aa860", moustache: "#1b1512", sash: "#c9373a", belt: "#d9a441" };
export const HAMOUD = { jacket: "#2a3550", dress: "#2f3a5a", robe: true, pants: "#3a3030", boots: "#5a3b22", skin: "#a8724c", hat: "turban", turban: "#f6f6f2", turbanBand: "#e8b53a", jewel: "#c9373a", beardLong: "#d9d6cf", sash: "#e8b53a", build: "stout" };
export const ADMIRAL = { jacket: "#1f2a4a", pants: "#1b1d28", boots: INK, skin: SKINS[0], hat: "peaked", hatCol: "#1f2a4a", hatBand: "#1b1512", buttons2: "#e8c45a", epaul: "#e8b53a", beard: "#e4e1da", moustache: "#e4e1da", build: "stout", collar: "#ffffff" };
export const SAILOR = (v = 0) => ({ jacket: "#22305a", pants: "#22305a", boots: INK, skin: SKINS[v % 4], hat: v === 9 ? "bandage" : "sailor", hair: "#5a3b2a", collar: "#f6f6f2", tie: "#1b1512" });
export const CONSUL = { jacket: "#2b2730", vest: "#5a5040", tie: "#1b1d24", collar: "#ffffff", pants: "#3a3640", boots: INK, skin: SKINS[1], hat: "bowler", moustache: "#5a3b2a", build: "stout" };
export const ASKARI = (v = 0) => ({ jacket: ["#f1ece0", "#e8dcc0", "#efe6d0"][v % 3], dress: ["#ebe3d0", "#e0d4b8", "#e8dfca"][v % 3], robe: true, pants: "#3a3030", boots: "#5a3b22",
  skin: ["#a8724c", "#8a5a3a", "#b07a52", "#7a4e32"][v % 4], hat: "turban", turban: ["#c9373a", "#f4efe2", "#2f4a6a"][v % 3], belt: "#5a3b22", moustache: v % 2 ? "#1b1512" : null });
Object.assign(PROP, {
  pizza(p, h, u) { const x0 = h[0] - 48 * u, x1 = h[0] + 48 * u, y1 = h[1] - 2 * u, y0 = y1 - 16 * u;
    p.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], "#e2c48e", 2.4 * u); p.poly([[x0 + 8 * u, y0 - 12 * u], [x1 - 8 * u, y0 - 12 * u], [x1, y0], [x0, y0]], "#f3e2bc", 2.4 * u);
    txt(p, "PIZZA", h[0], y0 + 8.5 * u, 12 * u, "#c9373a"); },
});
// ---- EP11: onda de melaço (Boston, 1919) ----
export const JOGGER = { jacket: "#3a8ad0", pants: "#2b2f3a", boots: "#f4f4f0", skin: SKINS[3], hat: "cap", cap: "#c9373a", collar: "#f4f4f0" };
export const JUDGE = { jacket: "#1b1d24", dress: "#1b1d24", robe: true, collar: "#ffffff", pants: "#1b1d24", boots: INK, skin: SKINS[0], hat: "hair", hair: "#c9c6bf", glasses: true, moustache: "#c9c6bf", build: "stout" };
export const PAINTER = (v = 0) => ({ jacket: ["#d9c8a0", "#a8b0b8"][v % 2], pants: ["#5a4a3a", "#4a4f5e"][v % 2], boots: "#3a2a20", skin: SKINS[(v + 1) % 4], hat: "cap", cap: ["#4a4f5e", "#7a4a2a"][v % 2], apron: "#8a5a2a", belt: "#5a3b22" });
export const BOSTONIAN = (v = 0) => v % 2 ? LADY(v) : { jacket: ["#4a4038", "#3a4a5a", "#5a4a3a"][v % 3], vest: "#2b2730", pants: "#3a3640", boots: INK, skin: SKINS[v % 4], hat: "bowler", hatCol: ["#2b2730", "#4a3a30"][v % 2], moustache: v % 4 === 0 ? "#5a3b2a" : null };

// ---- EP12: exército fantasma (1944) ----
export const GERMAN = (v = 0) => ({ jacket: ["#7a8088", "#727a82", "#808890"][v % 3], pants: "#5a6068", boots: "#1b1512", skin: SKINS[(v + 1) % 4], hat: "stahl", hatCol: "#4e5458", belt: "#2b2730", collar: "#4a5058", moustache: v % 3 === 1 ? "#5a3b2a" : null });
export const ARTIST_GI = (v = 0) => ({ ...GI(v), hat: "beret", beret: ["#2b2730", "#7a2430"][v % 2], apron: "#d9cfb0" });
export const VETERAN = { jacket: "#2f3a5a", vest: "#24305a", tie: "#c9373a", collar: "#ffffff", pants: "#2b2f3a", boots: INK, skin: SKINS[0], hat: "hair", hair: "#eeebe4", glasses: true, moustache: "#eeebe4" };
Object.assign(PROP, {
  binoc(p, h, u) { for (const dx of [-11, 11]) { p.poly(rrect(h[0] + dx * u - 9 * u, h[1] - 34 * u, h[0] + dx * u + 9 * u, h[1] - 2 * u, 3 * u), "#2b2c32", 2.2 * u); p.ell(h[0] + dx * u, h[1] - 34 * u, 9 * u, 4 * u, "#8ab0d0", 2 * u); } },
  pump(p, h, u) { p.stroke([[h[0] - 22 * u, h[1] - 4 * u], [h[0] + 22 * u, h[1] - 4 * u]], 7 * u, "#2b2730"); p.stroke([[h[0], h[1] - 4 * u], [h[0], h[1] + 46 * u]], 4 * u, "#8a8f96");
    p.poly(rrect(h[0] - 10 * u, h[1] + 40 * u, h[0] + 10 * u, h[1] + 130 * u, 4 * u), "#3a7a3a", 2.4 * u); p.stroke([[h[0] + 10 * u, h[1] + 110 * u], [h[0] + 50 * u, h[1] + 140 * u]], 4 * u, "#1b1512"); },
});

// ===================== EP13 (Sealand, 1967), EP14 (Hans, Berlim), EP15 (Centralia) =====================
export const ROY = { jacket: "#2f3a4a", pants: "#3a3a44", boots: INK, skin: SKINS[0], hat: "cap", cap: "#2b2f3a", moustache: "#6a4a2a", collar: "#d9cfb0", belt: "#2b2730" };
export const ROY_KING = { ...ROY, hat: "crownK" };
export const DJ = (v = 0) => ({ jacket: ["#d9a441", "#c46b8a"][v % 2], pants: ["#3a4a6a", "#5a4a3a"][v % 2], boots: "#3a2a20", skin: SKINS[(v + 1) % 4], hat: "hair", hair: ["#5a3b2a", "#2b211b"][v % 2], beard: v % 2 ? null : "#5a3b2a", collar: "#f4efe2" });
export const VIEWER = (v = 0) => ({ jacket: ["#3a8ad0", "#5aa05a"][v % 2], pants: "#2b2f3a", boots: "#f4f4f0", skin: SKINS[(v + 2) % 4], hat: "hair", hair: ["#2b211b", "#a86a35"][v % 2], collar: "#f4f4f0" });
export const VIEWER_KING = (v = 0) => ({ ...VIEWER(v), hat: "crownK" });
export const OSTEN = { jacket: "#2b2730", vest: "#4a4038", collar: "#ffffff", pants: "#2b2730", boots: INK, skin: SKINS[0], hat: "bowler", hatCol: "#1b1512", beard: "#eeebe4", moustache: "#eeebe4", build: "stout" };
export const SAVANT = (v = 0) => ({ jacket: ["#2b2730", "#3a3440", "#4a4038"][v % 3], vest: ["#d9c8a0", "#8a7a5a", "#7a2430"][v % 3], collar: "#ffffff", tie: "#2b2730", pants: ["#2b2730", "#3a3a44", "#4a4038"][v % 3],
  boots: INK, skin: SKINS[v % 4], hat: "tophat", moustache: ["#5a3b2a", "#e4e1da", "#2b211b"][v % 3], beard: v % 3 === 1 ? "#e4e1da" : null });
export const PFUNGST = { jacket: "#5a4a3a", vest: "#8a7a5a", bow: "#2f4a6a", collar: "#ffffff", pants: "#4a4038", boots: INK, skin: SKINS[1], hat: "hair", hair: "#2b211b", glasses: true, moustache: "#2b211b" };
export const STUDENT = { jacket: "#e8c45a", pants: "#3a4a6a", boots: "#f4f4f0", skin: SKINS[2], hat: "hair", hair: "#2b211b", collar: "#ffffff" };
export const TEACHER = { jacket: "#5a6a7a", tie: "#7a2430", collar: "#ffffff", pants: "#3a3a44", boots: INK, skin: SKINS[3], hat: "hair", hair: "#9a9a9a", glasses: true, moustache: "#9a9a9a" };
export const TOWN = (v = 0) => v % 3 === 2 ? { jacket: ["#8a5a7a", "#c9606a"][v % 2], dress: ["#5d7aa8", "#7a5ac9"][v % 2], pants: "#4a3a33", boots: "#3a2a20", skin: SKINS[(v + 1) % 4], hat: "hair", hair: ["#a86a35", "#2b211b"][v % 2] }
  : { jacket: ["#7a4a2a", "#4f7bb0", "#6a7a44", "#c0503a", "#8a6a9a"][v % 5], pants: ["#3a4a6a", "#4a4038", "#3a3a44"][v % 3], boots: "#3a2a20", skin: SKINS[v % 4],
      hat: v % 2 ? "cap" : "hair", cap: ["#c9373a", "#2f4a6a"][v % 2], hair: ["#5a3b2a", "#2b211b", "#d9b46a"][v % 3], moustache: v % 4 === 1 ? "#5a3b2a" : null };
export const FIREMAN = (v = 0) => ({ jacket: "#2b2730", pants: "#2b2730", boots: INK, skin: SKINS[(v + 1) % 4], hat: "helmet", hatCol: "#c9373a", belt: "#e8c45a", collar: "#e8c45a", moustache: v % 2 ? "#5a3b2a" : null });
export const OFFICIAL = { jacket: "#3a4a5a", tie: "#7a2430", collar: "#ffffff", pants: "#3a3a44", boots: INK, skin: SKINS[0], hat: "hair", hair: "#5a3b2a", glasses: true };
export const GRANNY = { jacket: "#8a5a7a", dress: "#5d7aa8", apron: "#f6f0e0", pants: "#4a3a33", boots: "#3a2a20", skin: SKINS[0], hat: "hair", hair: "#e4e1da", glasses: true };
Object.assign(PROP, {
  mic(p, h, u) { p.band([[h[0], h[1] + 10 * u], [h[0], h[1] - 30 * u]], "#2b2c32", 6 * u, 1.4 * u, "round"); p.ell(h[0], h[1] - 40 * u, 13 * u, 16 * u, "#8a8f96", 2 * u);
    for (let i = -1; i <= 1; i++) p.stroke([[h[0] - 10 * u, h[1] - 40 * u + i * 6 * u], [h[0] + 10 * u, h[1] - 40 * u + i * 6 * u]], 1.2 * u, "#4a4e56"); },
  flagS(p, h, u, ang = 0, t = 0) { p.stroke([[h[0], h[1] + 20 * u], [h[0], h[1] - 120 * u]], 4 * u, "#5a3b22");
    const w = (x, y) => [x, y + 5 * u * Math.sin(t * 6 + x * 0.05)], x0 = h[0] + 2 * u, y0 = h[1] - 118 * u, W2 = 80 * u, H2 = 52 * u;
    p.poly([w(x0, y0), w(x0 + W2, y0), w(x0, y0 + H2)], "#c9302a", 2 * u); p.poly([w(x0 + W2, y0), w(x0 + W2, y0 + H2), w(x0, y0 + H2)], "#1b1512", 2 * u);
    p.band([w(x0 + 4 * u, y0 + H2 - 4 * u), w(x0 + W2 - 4 * u, y0 + 4 * u)], "#ffffff", 12 * u, 0); },
  pencil(p, h, u, ang = 0) { const a = rad(ang), R2 = (pts) => rotPts(pts, a, h[0], h[1]); p.poly(R2([[h[0] - 4 * u, h[1] + 10 * u], [h[0] + 4 * u, h[1] + 10 * u], [h[0] + 4 * u, h[1] - 44 * u], [h[0] - 4 * u, h[1] - 44 * u]]), "#e8c45a", 1.6 * u);
    p.poly(R2([[h[0] - 4 * u, h[1] + 10 * u], [h[0] + 4 * u, h[1] + 10 * u], [h[0], h[1] + 22 * u]]), "#e8c8a0", 1.4 * u); },
  hose(p, h, u, ang = 0, t = 0) { p.stroke(curve([h[0] - 40 * u, h[1] + 80 * u], [h[0] - 10 * u, h[1] + 30 * u], [h[0], h[1]]), 9 * u, "#3a3a44");
    p.poly(rrect(h[0] - 6 * u, h[1] - 30 * u, h[0] + 6 * u, h[1] + 2 * u, 3 * u), "#c9ccd4", 1.8 * u);
    for (let i = 0; i < 5; i++) { const ph = (t * 2.2 + i / 5) % 1; p.ell(h[0] + 10 * u + 60 * ph * u, h[1] - 36 * u - 40 * ph * u + 70 * ph * ph * u, (5 + 6 * ph) * u, (4 + 4 * ph) * u, "rgba(150,200,240,0.9)", 1.2 * u); } },
  cardQ(p, h, u) { p.poly(rrect(h[0] - 30 * u, h[1] - 70 * u, h[0] + 30 * u, h[1] - 4 * u, 4 * u), "#f4efe2", 2.2 * u); txt(p, "?", h[0], h[1] - 36 * u, 44 * u, "#c0302a"); },
  cardBlank(p, h, u) { p.poly(rrect(h[0] - 30 * u, h[1] - 70 * u, h[0] + 30 * u, h[1] - 4 * u, 4 * u), "#f4efe2", 2.2 * u); },
  coin(p, h, u) { p.ell(h[0], h[1] - 16 * u, 15 * u, 15 * u, "#e8b53a", 2.2 * u); p.ell(h[0], h[1] - 16 * u, 9 * u, 9 * u, "#f2cf5a", 0); txt(p, "$", h[0], h[1] - 15 * u, 14 * u, "#8a6a1a"); },
  box(p, h, u) { p.poly(rrect(h[0] - 34 * u, h[1] - 50 * u, h[0] + 34 * u, h[1] + 4 * u, 4 * u), "#7a2430", 2.4 * u); p.poly(rrect(h[0] - 14 * u, h[1] - 48 * u, h[0] + 14 * u, h[1] - 42 * u, 2 * u), "#1b1512", 0);
    txt(p, "TAXA", h[0], h[1] - 22 * u, 14 * u, "#e8c45a"); },
  carrot(p, h, u) { p.poly([[h[0] - 8 * u, h[1] - 50 * u], [h[0] + 8 * u, h[1] - 50 * u], [h[0], h[1] + 8 * u]], "#e8782a", 2 * u); for (const dx of [-6, 0, 6]) p.stroke([[h[0], h[1] - 50 * u], [h[0] + dx * u, h[1] - 70 * u]], 3 * u, "#4a8a34"); },
});

/** cavalo de desenho (cartão 600x1000, base y=975, cabeça para +x).
 *  opts: eyes (critterEyes), mouth 'closed'|'smile'|'smirk'|'open'|'chew', look, blink, t, tilt (graus), tap 0..1 (pata dianteira levantada),
 *  head (graus, inclina a cabeça), glasses 0/1 (óculos escuros), cap 0/1 (capelo), carrot 0..1 (cenoura na boca), chew (fase), sweat 0/1, walk (fase) */
export const horse = (p, opts = {}) => {
  const { eyes = "open", mouth = "closed", look = 0, blink = 0, t = 0, tilt = 0, tap = 0, head = 0, glasses = 0, cap = 0, carrot = 0, chew = 0, sweat = 0, walk = null } = opts;
  const light = rad(-120), thick = thickAngle(light), ow = 9, body = "#8a5634", sh = "#64391f", mane = "#2b1a12", muz = "#c9a07a", hoof = "#2b2730";
  p.g.save(); p.g.translate(300, 975); p.g.rotate(rad(tilt)); p.g.translate(-300, -975);
  const by = 660;
  { const sw = 16 * Math.sin(t * 3); const pts = curve([108, by - 50], [58 + sw, by + 50], [74 + 1.5 * sw, by + 210]); p.stroke(pts, 50, INK); p.stroke(pts, 34, mane); }
  [[150, 0, true, false], [218, 0.5, false, false], [392, 0.5, true, true], [452, 0, false, true]].forEach(([x, ph, far, front]) => {
    const w = walk == null ? 0 : Math.sin((walk + ph) * 6.283), lift = front && !far ? tap : 0;
    const top = [x, by + 50], foot = [x + 18 * w + 46 * lift, 952 - (walk == null ? 0 : Math.max(0, w) * 22) - 150 * lift], knee = [x + 8 * w + 74 * lift, (top[1] + 952) / 2 - 70 * lift];
    const pts = curve(top, knee, foot); p.stroke(pts, 46, INK); p.stroke(pts, 32, far ? sh : body);
    p.poly(rrect(foot[0] - 22, foot[1] - 8, foot[0] + 22, foot[1] + 20, 5), hoof, 5); });
  const th = rad(-38 + head), rot = (dx, dy) => [dx * Math.cos(th) - dy * Math.sin(th), dx * Math.sin(th) + dy * Math.cos(th)];
  const hc = [500 + 5 * look, 400 + 4 * Math.sin(t * 2)], at = (dx, dy) => { const [rx, ry] = rot(dx, dy); return [hc[0] + rx, hc[1] + ry]; };
  const nk = curve([410, by - 10], [462, 530], [hc[0] - 26, hc[1] + 36]); p.stroke(nk, 156, INK); p.stroke(nk, 138, body);
  for (let i = 0; i < nk.length - 1; i += 2) { const [x, y] = nk[i], [x2, y2] = nk[i + 1], dx = x2 - x, dy = y2 - y, L = Math.hypot(dx, dy) || 1;
    if (y < by - 60) p.ell(x + (dy / L) * 62, y - (dx / L) * 62, 26, 34, mane, 5, 0, 360, -30); }
  const B = { a: 200, b: 112, nTop: 2.3, nBot: 2.2, egg: 0.04, asym: 0, rot: rad(-2), noise: 0.01, seed: 7 }, bp = blobPts(290, by, B);
  p.shadedFill(bp, body, sh, light, B.a); p.inkRing(bp, ow, thick);
  p.clip(bp, () => { const nk2 = curve([410, by - 10], [440, by - 60], [462, by - 120]); p.stroke(nk2, 138, body); });
  for (const [ex, k] of [[-44, 0.85], [-8, 1]]) { const b0 = at(ex - 20, -96), b1 = at(ex + 16, -100), tip = at(ex - 6 + 4 * Math.sin(t * 4 + ex), -170 * k);
    p.poly([b0, tip, b1], body, 7); p.poly([at(ex - 10, -102), at(ex - 6, -150 * k), at(ex + 6, -104)], sh, 0); }
  const H = { a: 70, b: 118, nTop: 2.2, nBot: 2.0, egg: 0.12, asym: 0, rot: th, noise: 0.01, seed: 11 }, hp = blobPts(hc[0], hc[1], H);
  p.shadedFill(hp, body, sh, light, H.a); p.inkRing(hp, ow * 0.9, thick);
  p.clip(hp, () => { const [bx, by2] = at(6, 10); p.ell(bx, by2, 13, 70, "#f4efe2", 0, 0, 360, -38 + head); });
  const m = at(0, 82); p.ell(m[0], m[1], 56, 46, muz, 6, 0, 360, -38 + head); const nn = at(26, 88); p.ell(nn[0], nn[1], 8, 12, "#5a3a2a", 0, 0, 360, -38 + head);
  const mo = at(-8, 122 + 4 * Math.sin(chew * 6.283));
  if (mouth === "open") p.ell(mo[0], mo[1], 20, 14, "#7a1e2c", 5);
  else if (mouth === "chew") p.ell(mo[0], mo[1], 18, 7 + 5 * Math.abs(Math.sin(chew * 6.283)), "#7a1e2c", 5);
  else if (mouth === "smirk") p.stroke([at(-28, 118), at(-4, 124), at(18, 112)], 6);
  else if (mouth === "smile") p.arc(mo[0], mo[1] - 10, 22, 12, 20, 160, 6);
  else p.stroke([at(-24, 120), at(14, 122)], 6);
  if (carrot > 0) { const c0 = mo, k = carrot; for (const dy of [-12, 0, 12]) p.stroke([[c0[0] - 6, c0[1]], [c0[0] - 30 * k, c0[1] - 16 + dy]], 6, "#4a8a34");
    p.poly([[c0[0] - 4, c0[1] - 12], [c0[0] + 86 * k, c0[1] + 22 * k], [c0[0] - 4, c0[1] + 12]], "#e8782a", 5); }
  const e = at(-20, -36); critterEyes(p, [e[0] - 22, e[0] + 22], e[1], eyes, look, blink, body, 0.9);
  for (let i = 0; i < 4; i++) { const f0 = at(-34 + i * 10, -112); p.ell(f0[0], f0[1] + 10, 18, 26, mane, 4, 0, 360, -20 + 15 * i); }
  if (glasses) { for (const dx of [-22, 22]) p.poly(rrect(e[0] + dx - 24, e[1] - 16, e[0] + dx + 24, e[1] + 18, 10), "#1b1d22", 4); p.stroke([[e[0] - 2, e[1] - 6], [e[0] + 2, e[1] - 6]], 5);
    p.ell(e[0] - 30, e[1] - 6, 6, 4, "rgba(255,255,255,0.7)", 0); p.ell(e[0] + 14, e[1] - 6, 6, 4, "rgba(255,255,255,0.7)", 0); }
  if (cap) { const c = at(-22, -128); p.poly([[c[0] - 60, c[1] - 6], [c[0], c[1] - 30], [c[0] + 60, c[1] - 6], [c[0], c[1] + 18]], "#1b1d22", 5); p.poly(rrect(c[0] - 26, c[1] - 2, c[0] + 26, c[1] + 26, 4), "#1b1d22", 5);
    p.stroke([[c[0], c[1] - 6], [c[0] + 40, c[1] + 4], [c[0] + 44, c[1] + 40]], 4, "#e8c45a"); p.ell(c[0] + 44, c[1] + 46, 6, 9, "#e8c45a", 2); }
  if (sweat) for (let i = 0; i < 3; i++) { const ph = (t * 1.6 + i / 3) % 1, s0 = at(-70 - 10 * i, -60 + 30 * i); p.poly([[s0[0], s0[1] - 18 + 30 * ph], [s0[0] - 8, s0[1] + 30 * ph], [s0[0] + 8, s0[1] + 30 * ph]], "#9fd4ff", 3); }
  p.g.restore();
};
