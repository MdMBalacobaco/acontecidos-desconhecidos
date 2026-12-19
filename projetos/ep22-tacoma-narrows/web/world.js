// world.js — EP22 "Gertie Galopante" (ponte de Tacoma Narrows, 1940). História real.
// Ponte pênsil sobre o estreito (x 0): tabuleiro em segmentos que ondulam, torcem e caem (WORLD.seg) · ponte de 1950 = mesma ponte com treliça funda (WORLD.truss)
// Quintal com varal e bandeira (x 300) · escritório do corretor de seguros (x 500).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const base = { sunSize: 0, stars: 0, fogN: 30, fogF: 160 };
export const LIGHTS = {
  day: { ...base, sun: [30, 45, 25], sunCol: '#fff2d8', sunI: 1.7, hs: '#eef4f8', hg: '#4a5a40', hI: 1.2, top: '#4a8ad0', hor: '#d4e6f0', sunSize: 0.02,
    card: [1.02, 1.0, 0.97], sat: 1.08, gain: 1.03, lift: [0.0, 0.004, 0.01], warm: 0.15, torch: 0, expo: 1.0, fogN: 80, fogF: 520 },
  storm: { ...base, sun: [10, 40, 25], sunCol: '#c8ccd4', sunI: 0.9, hs: '#b8c0c8', hg: '#3a4048', hI: 1.05, top: '#5a626e', hor: '#a8b0b8', sunSize: 0,
    card: [0.97, 0.98, 1.0], sat: 0.82, gain: 0.98, lift: [0.0, 0.004, 0.014], warm: -0.05, torch: 0, expo: 1.0, fogN: 50, fogF: 360 },
  sober: { ...base, sun: [10, 40, 25], sunCol: '#b8bcc4', sunI: 0.8, hs: '#a8aeb8', hg: '#3a3e44', hI: 1.0, top: '#5a606a', hor: '#9aa2aa', sunSize: 0,
    card: [0.95, 0.95, 0.97], sat: 0.55, gain: 0.96, lift: [0.0, 0.004, 0.012], warm: -0.1, torch: 0, expo: 1.0, fogN: 40, fogF: 300 },
  office: { ...base, sun: [-10, 35, 30], sunCol: '#fff0d8', sunI: 1.1, hs: '#efe8dc', hg: '#5a4a3a', hI: 1.15, top: '#c8b8a0', hor: '#e8dcc8',
    card: [1.03, 1.0, 0.95], sat: 1.05, gain: 1.02, lift: [0.01, 0.004, 0.0], warm: 0.3, torch: 1, expo: 1.0 },
  calm: { ...base, sun: [40, 50, 30], sunCol: '#fff6e0', sunI: 1.8, hs: '#f0f6fa', hg: '#4a6a40', hI: 1.25, top: '#3a86d8', hor: '#d8eaf4', sunSize: 0.03,
    card: [1.02, 1.0, 0.97], sat: 1.12, gain: 1.04, lift: [0.0, 0.004, 0.01], warm: 0.2, torch: 0, expo: 1.0, fogN: 90, fogF: 560 },
};
const lamps = [];
const cA = new THREE.Color(), cB = new THREE.Color();
const mixc = (a, b, k) => '#' + cA.set(a).lerp(cB.set(b), k).getHexString();
/** mistura duas luzes (virada de clima dentro da tomada) */
export const mixLight = (A, B, k) => { const o = {}; for (const key in A) { const a = A[key], b = B[key];
  o[key] = typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : typeof a === 'string' ? mixc(a, b, k) : a; } return o; };
export const applyLight = (L, center = [0, 0]) => {
  setShadowCenter(center[0], center[1], 40);
  const d = new THREE.Vector3(...L.sun).normalize();
  sun.position.set(center[0] + d.x * 120, d.y * 120, center[1] + d.z * 120); sun.color.set(L.sunCol); sun.intensity = L.sunI;
  hemi.color.set(L.hs); hemi.groundColor.set(L.hg); hemi.intensity = L.hI;
  const u = sky.material.uniforms; u.top.value.set(L.top); u.hor.value.set(L.hor); u.sunDir.value.copy(d); u.sunCol.value.set(L.sunCol); u.sunSize.value = L.sunSize; u.stars.value = L.stars;
  scene.fog.color.set(L.hor); scene.fog.near = L.fogN; scene.fog.far = L.fogF; post.fogCol.set(L.hor);
  cardTint.setRGB(...L.card); post.sat = L.sat; post.gain = L.gain; post.lift.setRGB(...L.lift); post.warm = L.warm; post.exposure = L.expo;
  for (const l of lamps) l.light.intensity = l.base * L.torch * (l.k ?? 1);
};
const lampAt = (x, y, z, col = 0xfff0d0, b = 10, dist = 9) => { const l = new THREE.PointLight(col, 0, dist, 1.6); l.position.set(x, y, z); scene.add(l); const o = { light: l, base: b }; lamps.push(o); return o; };
const plane = (w, h, mat) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
const room = (G, w, d, floorMat, wallMat, h = 4.0) => { const fl = plane(w, d, floorMat); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; G.add(fl);
  const bw = tbox(w, h, 0.2, wallMat); bw.position.set(0, h / 2, -2.7); G.add(bw);
  for (const s of [-1, 1]) { const sw = tbox(0.2, h, d, wallMat); sw.position.set(s * w / 2, h / 2, -2.7 + d / 2); G.add(sw); } };
const labelTex = (txt, bg = '#f4efe2', fg = '#241726', size = 64, w = 512) => { const [c, g] = P.cv(w, 128); g.fillStyle = bg; g.fillRect(0, 0, w, 128); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${size}px sans-serif`; g.fillText(txt, w / 2, 68); return c; };
const roadTex = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#5e5e62'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${rnd(i, 1) > 0.5 ? '255,255,255' : '0,0,0'},0.06)`; g.fillRect(rnd(i, 2) * 256, rnd(i, 3) * 256, 3, 3); }
  g.fillStyle = '#f2c53a'; g.fillRect(0, 122, 150, 12); g.fillStyle = '#e8e4da'; g.fillRect(0, 4, 256, 8); g.fillRect(0, 244, 256, 8); return c; };
const waterTex = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#3a6a8a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 3;
  for (let i = 0; i < 40; i++) { const x = rnd(i, 4) * 256, y = rnd(i, 5) * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 5, x + 22, y); g.stroke(); } return c; };

// geometria da ponte (unidades ≈ 10 m na horizontal; o vão é encurtado para caber no quadro)
export const SPAN = 60, SIDE = 100, DECKW = 3.2, TOWER_H = 16;
export const cableY = (x) => { const a = Math.abs(x); return a <= SPAN ? 2.2 + (TOWER_H - 2.2) * (a / SPAN) ** 2 : TOWER_H - (TOWER_H - 1.2) * ((a - SPAN) / (SIDE - SPAN)); };

export const build = () => {
  // ================= estreito e ponte (x 0) =================
  const B = new THREE.Group();
  const water = plane(1600, 1600, TM(waterTex(), [120, 120])); water.rotation.x = -Math.PI / 2; water.position.y = -18; B.add(water); WORLD.water = water;
  for (const s of [-1, 1]) { // margens com morros e pinheiros
    const bank = tbox(1400, 22, 2400, TM(P.grass('#5a8a42', 9 + s), [140, 240])); bank.position.set(s * (SIDE + 700), -11.45, 0); B.add(bank);
    for (let i = 0; i < 60; i++) { const x = s * (SIDE + 8 + 140 * rnd(i, s + 7)), z = -160 + 320 * rnd(i, s + 9); if (Math.abs(z) < 6) continue;
      const tr = new THREE.Mesh(new THREE.ConeGeometry(1.6 + rnd(i, 3), 6 + 3 * rnd(i, 4), 7), M(['#2f6a3a', '#3a7a42', '#2a5a34'][i % 3])); tr.position.set(x, 2.6 + 1.5 * rnd(i, 4), z); B.add(tr); }
    const hill = new THREE.Mesh(new THREE.SphereGeometry(90, 16, 10), M('#4a7a3e')); hill.position.set(s * (SIDE + 200), -30, -200); hill.scale.y = 0.6; B.add(hill);
    const ap = tbox(30, 0.4, DECKW, TM(roadTex(), [10, 1])); ap.position.set(s * (SIDE + 15), -0.2, 0); B.add(ap); }
  // torres
  WORLD.towers = [];
  for (const s of [-1, 1]) { const T = new THREE.Group(); T.position.set(s * SPAN, 0, 0);
    for (const z of [-DECKW / 2 - 0.4, DECKW / 2 + 0.4]) { const leg = tbox(1.0, TOWER_H + 18.5, 1.0, M('#6a8a7a')); leg.position.set(0, (TOWER_H - 18) / 2 + 0.25, z); T.add(leg); }
    for (const y of [TOWER_H, TOWER_H - 6, -1.2]) { const cb = tbox(0.8, 0.9, DECKW + 1.8, M('#6a8a7a')); cb.position.set(0, y, 0); T.add(cb); }
    B.add(T); WORLD.towers.push(T); }
  // cabos principais (estáticos)
  for (const z of [-DECKW / 2 - 0.1, DECKW / 2 + 0.1]) for (let x = -SIDE; x < SIDE; x += 2) {
    const y0 = cableY(x), y1 = cableY(x + 2), len = Math.hypot(2, y1 - y0); const c = tbox(len, 0.18, 0.18, M('#3a4048')); c.position.set(x + 1, (y0 + y1) / 2, z); c.rotation.z = Math.atan2(y1 - y0, 2); B.add(c); }
  // tabuleiro em segmentos
  WORLD.seg = []; const N = 100, dx = (2 * SIDE) / N, road = TM(roadTex(), [1, 1]), girder = M('#5a7a6a'), rail = M('#d8d8d0'), truss = M('#7a8a90');
  for (let i = 0; i < N; i++) { const x = -SIDE + dx * (i + 0.5); const G = new THREE.Group(); G.position.set(x, 0, 0);
    const d = tbox(dx + 0.02, 0.18, DECKW, road); d.position.y = -0.09; G.add(d);
    for (const z of [-DECKW / 2, DECKW / 2]) { const gd = tbox(dx + 0.02, 0.5, 0.18, girder); gd.position.set(0, -0.3, z); G.add(gd);
      const rl = tbox(dx + 0.02, 0.08, 0.06, rail); rl.position.set(0, 0.55, z * 0.97); G.add(rl); const po = tbox(0.06, 0.55, 0.06, rail); po.position.set(0, 0.28, z * 0.97); G.add(po); }
    const tr = new THREE.Group(); for (const z of [-DECKW / 2, DECKW / 2]) { const t1 = tbox(dx + 0.02, 0.14, 0.14, truss); t1.position.set(0, -2.2, z); tr.add(t1);
      const dg = tbox(0.12, 2.4, 0.12, truss); dg.position.set(0, -1.15, z); dg.rotation.z = i % 2 ? 0.6 : -0.6; tr.add(dg); }
    const bt = tbox(dx + 0.02, 0.12, DECKW, truss); bt.position.y = -2.2; tr.add(bt); tr.visible = false; G.add(tr);
    const hang = []; if (Math.abs(x) < SIDE - 1) for (const z of [-DECKW / 2 - 0.1, DECKW / 2 + 0.1]) { const h = tbox(0.05, 1, 0.05, M('#3a4048')); h.position.set(x, 0, z); B.add(h); hang.push(h); }
    B.add(G); WORLD.seg.push({ G, x, tr, hang }); }
  // carro de 1940 (sedã escuro, para-lamas redondos)
  const CAR = new THREE.Group(), body = M('#3a2a2a'), dark = M('#1b1b1f');
  const lo = tbox(2.6, 0.5, 1.2, body); lo.position.y = 0.55; CAR.add(lo);
  const cab = tbox(1.3, 0.55, 1.1, body); cab.position.set(-0.15, 1.05, 0); CAR.add(cab);
  for (const z of [-0.56, 0.56]) { const w = plane(1.0, 0.36, M('#8ab0c8')); w.position.set(-0.15, 1.08, z * 1.0 + (z > 0 ? 0.005 : -0.005)); if (z < 0) w.rotation.y = Math.PI; CAR.add(w); }
  for (const [x, z] of [[0.85, 0.62], [-0.85, 0.62], [0.85, -0.62], [-0.85, -0.62]]) { const fe = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), body); fe.position.set(x, 0.45, z); fe.scale.set(1.3, 0.9, 0.5); CAR.add(fe);
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12), dark); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.28, z); CAR.add(wh); }
  const grill = tbox(0.05, 0.4, 0.5, M('#c8c8c0')); grill.position.set(1.31, 0.6, 0); CAR.add(grill);
  B.add(CAR); WORLD.car = CAR; WORLD.carBody = body;
  add(B); WORLD.bridge = B;

  // ================= quintal com varal (x 300) =================
  const Q = new THREE.Group(); Q.position.set(300, 0, 0);
  const gr = plane(80, 80, TM(P.grass('#6a9a48', 4), [12, 12])); gr.rotation.x = -Math.PI / 2; Q.add(gr);
  for (const x of [-2.2, 2.2]) { const p = tbox(0.12, 2.6, 0.12, M('#8a6a48')); p.position.set(x, 1.3, -1.5); Q.add(p); }
  const line = tbox(4.4, 0.03, 0.03, M('#e8e4da')); line.position.set(0, 2.5, -1.5); Q.add(line);
  const fence = tbox(20, 1.2, 0.1, TM(P.planks('#c8a070', 10, true, 4), [8, 1])); fence.position.set(0, 0.6, -5); Q.add(fence);
  const house = tbox(6, 4, 4, TM(P.planks('#e8e0d0', 8, false, 5), [3, 2])); house.position.set(-6, 2, -8); Q.add(house);
  for (let i = 0; i < 8; i++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5, 7), M('#2f6a3a')); tr.position.set(-10 + i * 3, 2.5, -10 - 2 * rnd(i, 3)); Q.add(tr); }
  add(Q);

  // ================= escritório do corretor (x 500) =================
  const O = new THREE.Group(); O.position.set(500, 0, 0);
  room(O, 8, 8, TM(P.planks('#8a6a48', 6, true, 6), [3, 3]), TM(P.stripes('#d8c8a8', '#ccbc98', 10), [3, 1]), 3.6);
  const desk = tbox(2.8, 0.9, 1.1, M('#6a4428')); desk.position.set(0, 0.45, -1.2); O.add(desk);
  const top = tbox(3.0, 0.08, 1.2, M('#4a2e1a')); top.position.set(0, 0.94, -1.2); O.add(top);
  const safe = tbox(1.0, 1.3, 0.9, M('#3a4048')); safe.position.set(2.6, 0.65, -2.0); O.add(safe);
  const sg = plane(2.4, 0.55, toon({ map: canvasTex(labelTex('SEGUROS', '#2a4a3a', '#e8c45a', 76)) })); sg.position.set(0, 3.0, -2.55); O.add(sg);
  add(O); lampAt(500, 3.0, 0.6, 0xfff0d8, 5, 9);
};

/** Estado da ponte no instante t (s).
 *  st.gallop 0..1 (onda vertical que corre), st.twist 0..1 (torção com nó no meio), st.fall 0..1 (o vão central despenca), st.y1950 (ponte nova) */
export const deckAt = (x, t, st) => {
  const a = Math.abs(x), main = a <= SPAN, env = main ? Math.sin(Math.PI * (x + SPAN) / (2 * SPAN)) : 0;
  const gal = (st.gallop || 0) * (main ? 0.9 * Math.sin(Math.PI * 2 * (x + SPAN) / (2 * SPAN) * 1.5 - t * 2.4) * env : 0);
  const tw = (st.twist || 0) * (main ? 0.55 * Math.sin(Math.PI * 2 * (x + SPAN) / (2 * SPAN)) * Math.sin(t * 3.2) : 0);
  return { y: gal, roll: tw };
};
export const worldAt = (f, st) => {
  const t = st.t || 0, fall = st.fall || 0;
  WORLD.water.position.x = -((t * 0.6) % 13);
  for (const S of WORLD.seg) { const d = deckAt(S.x, t, st); let y = d.y, roll = d.roll, rz = 0;
    // queda: segmentos do meio despencam em ordem a partir do centro
    const a = Math.abs(S.x), lim = 44;
    if (fall > 0 && a < lim) { const start = (a / lim) * 0.45, k = Math.max(0, Math.min(1, (fall - start) / 0.4)); const g = k * k;
      y -= 26 * g; roll += (S.x > 0 ? 1 : -1) * 1.4 * g + 0.6 * Math.sin(S.x) * g; rz = 0.5 * Math.sin(S.x * 3) * g; S.G.visible = y > -19; } else S.G.visible = true;
    S.G.position.y = y; S.G.rotation.set(roll, 0, rz);
    S.tr.visible = !!st.y1950;
      for (const h of S.hang) { const zz = h.position.z, top = cableY(S.x), bot = y - zz * Math.sin(roll);
      if (fall > 0 && a < lim && y < -1) { h.visible = false; continue; } h.visible = true; const len = Math.max(0.05, top - bot); h.scale.y = len; h.position.y = bot + len / 2; }
  }
};

/** põe o carro no tabuleiro: x ao longo da ponte, z na faixa; acompanha a altura e a torção */
export const placeCar = (x, z, t, st, color) => { const d = deckAt(x, t, st), C = WORLD.car; C.visible = true;
  C.position.set(x, d.y - z * Math.sin(d.roll), z * Math.cos(d.roll)); C.rotation.set(d.roll, 0, 0); if (color) WORLD.carBody.color.set(color); };
