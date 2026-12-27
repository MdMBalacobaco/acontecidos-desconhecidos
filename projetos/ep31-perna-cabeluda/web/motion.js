// motion.js — curvas, câmeras por chaves, tremores, piscadas, respiração. Tudo é função pura do quadro.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const seg = (f, a, b) => clamp((f - a) / (b - a));
export const smooth = (x) => x * x * (3 - 2 * x);
export const smoother = (x) => x * x * x * (x * (x * 6 - 15) + 10);
export const easeOut = (x) => 1 - (1 - x) ** 3;
export const easeIn = (x) => x * x * x;
export const backOut = (x, s = 1.7) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;
/** anticipation → overshoot → spring settle; x 0..1 over the action */
export const spring = (x, k = 8, d = 4) => (x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(k * x));
export const rnd = (seed, k = 0) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const q = (x, n = 1) => Math.round(x * n) / n; // quantize for card keys

const EASE = { smoother, out: easeOut, in: easeIn, linear: (x) => x, smooth };
const cr = (p0, p1, p2, p3, t) => { // Catmull-Rom
  const t2 = t * t, t3 = t2 * t;
  return p1.map((_, i) => 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3));
};
/** keys: [{f, pos, look, fov, roll, ease}] — eased glide key→key; `curve: true` on a key makes pos follow Catmull-Rom.
 *  kicks: [[frame, amp]] 7-frame flip-shake. Every hold should still move: give consecutive keys slightly different values. */
// Ritmo "suave" (opt-in: ?ritmo=suave ou render.mjs --ritmo suave). A curva padrão freia até zero em cada chave, também logo depois do corte; aqui a câmera
// entra andando, atravessa as chaves sem parar (cúbica monótona: nunca passa do ponto desenhado) e o tremor fica só nos impactos (intensidade ≥ 0,9).
const SUAVE = typeof location !== 'undefined' && new URLSearchParams(location.search).get('ritmo') === 'suave', IMPACTO = 0.9;
const passa = (fs, vs, f) => { // Fritsch–Carlson, com metade da velocidade média nas pontas
  const n = fs.length; if (n < 2) return vs[0]; const h = [], d = []; for (let i = 0; i < n - 1; i++) { h.push(Math.max(1e-6, fs[i + 1] - fs[i])); d.push((vs[i + 1] - vs[i]) / h[i]); }
  const m = vs.map((_, i) => (i === 0 ? d[0] / 2 : i === n - 1 ? d[n - 2] / 2 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])));
  let i = 0; while (i < n - 2 && f >= fs[i + 1]) i++; const u = clamp((f - fs[i]) / h[i]), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h[i] * m[i] + (3 * u2 - 2 * u3) * vs[i + 1] + (u3 - u2) * h[i] * m[i + 1];
};
export const camFromKeys = (keys, f, opts = {}) => {
  let i = 0;
  while (i < keys.length - 2 && f >= keys[i + 1].f) i++;
  const A = keys[i], B = keys[Math.min(i + 1, keys.length - 1)];
  const t = B === A ? 0 : (EASE[B.ease || 'smoother'])(seg(f, A.f, B.f));
  let pos = lerp3(A.pos, B.pos, t);
  if (B.curve) pos = cr((keys[i - 1] || A).pos, A.pos, B.pos, (keys[i + 2] || B).pos, t);
  const look = lerp3(A.look, B.look, t);
  let fov = lerp(A.fov ?? 40, B.fov ?? 40, t), roll = lerp(A.roll ?? 0, B.roll ?? 0, t);
  if (SUAVE) {
    const fs = keys.map((k) => k.f), por = (v) => passa(fs, keys.map(v), f);
    pos = [0, 1, 2].map((e) => por((k) => k.pos[e])); for (const e of [0, 1, 2]) look[e] = por((k) => k.look[e]); fov = por((k) => k.fov ?? 40); roll = por((k) => k.roll ?? 0);
  }
  for (const [kf, amp] of opts.kicks || []) {
    if (SUAVE && amp < IMPACTO) continue;
    const n = f - kf;
    if (n >= 0 && n < 7) { const s = (n % 2 ? -1 : 1) * amp * (1 - n / 7); roll += s * 1.2; pos = [pos[0] + s * 0.03, pos[1] + s * 0.04, pos[2]]; }
  }
  return { pos, look, fov, roll };
};
/** piscada: 0 aberto, 0.5 meio, 1 fechado; intervalos 0.5–2.3 s, 4 quadros */
export const blinkAt = (f, seed) => {
  let t = Math.floor(rnd(seed, 1) * 40);
  for (let k = 0; t < f + 5 && k < 400; k++) { const d = f - t; if (d >= 0 && d < 4) return d === 1 || d === 2 ? 1 : 0.5; t += 15 + Math.floor(rnd(seed, k + 2) * 54); }
  return 0;
};
/** respiração/peso: pequenas variações que nunca deixam o personagem congelado */
export const idle = (f, seed) => ({ tilt: 1.6 * Math.sin(f / 30 * 1.3 + seed), headTilt: 2.2 * Math.sin(f / 30 * 0.9 + seed * 2), bob: 0.006 * Math.sin(f / 30 * 2.6 + seed) });
/** caminhada: distância percorrida e fase do passo */
export const walk = (f, f0, speed = 1.2, cadence = 2) => { const t = Math.max(0, (f - f0) / 30); return { d: t * speed, phase: (t * cadence) % 1 }; };
