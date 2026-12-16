// world.js — EP18 "O homem que sobreviveu às duas bombas" (Tsutomu Yamaguchi, 1945–2010). Tom sério, sem humor.
// Rua de Hiroshima, ago/1945 (x 0, ao longo de −z) · vagão de trem (x 100, janela com paisagem correndo) · abrigo (x 200)
// Escritório em Nagasaki (x 300, janela grande ao fundo: WORLD.win acende no clarão) · arquivo/repartição (x 400) · memorial (x 500).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const base = { sunSize: 0, stars: 0, fogN: 30, fogF: 160 };
export const LIGHTS = {
  day: { ...base, sun: [20, 40, 25], sunCol: '#fff2dc', sunI: 1.6, hs: '#e8eef4', hg: '#6a5a48', hI: 1.2, top: '#7aa6d0', hor: '#dfe6e6', sunSize: 0.02,
    card: [1.02, 1.0, 0.97], sat: 1.0, gain: 1.03, lift: [0.0, 0.004, 0.01], warm: 0.2, torch: 0, expo: 1.0, fogN: 40, fogF: 220 },
  ash: { ...base, sun: [10, 30, 20], sunCol: '#e8c8a0', sunI: 1.0, hs: '#c8b8a8', hg: '#4a3a30', hI: 1.0, top: '#8a7a70', hor: '#c8b4a0',
    card: [1.0, 0.95, 0.9], sat: 0.8, gain: 1.0, lift: [0.01, 0.005, 0.0], warm: 0.25, torch: 0, expo: 1.0, fogN: 20, fogF: 140 },
  train: { ...base, sun: [30, 30, 10], sunCol: '#ffe8c8', sunI: 1.2, hs: '#e8e4d8', hg: '#5a4a38', hI: 1.1, top: '#9ab8d0', hor: '#e8e4d0',
    card: [1.02, 0.99, 0.95], sat: 0.95, gain: 1.0, lift: [0.0, 0.004, 0.01], warm: 0.3, torch: 1, expo: 1.0 },
  dark: { ...base, sun: [0, 30, 20], sunCol: '#d8b890', sunI: 0.45, hs: '#8a7a6a', hg: '#1c1814', hI: 0.65, top: '#16120e', hor: '#221c16', fogN: 8, fogF: 40,
    card: [1.0, 0.9, 0.8], sat: 0.9, gain: 1.0, lift: [0.01, 0.006, 0.0], warm: 0.35, torch: 1, expo: 1.05 },
  office: { ...base, sun: [-10, 35, 30], sunCol: '#fff4e0', sunI: 1.2, hs: '#eae6dc', hg: '#5a4a3a', hI: 1.15, top: '#a8c0d4', hor: '#e8e6dc',
    card: [1.02, 1.0, 0.96], sat: 0.95, gain: 1.02, lift: [0.0, 0.004, 0.01], warm: 0.2, torch: 1, expo: 1.0 },
  archive: { ...base, sun: [10, 35, 30], sunCol: '#ffe8c0', sunI: 0.9, hs: '#d8ccb8', hg: '#3a3028', hI: 1.0, top: '#6a5a48', hor: '#b8a890',
    card: [1.03, 0.98, 0.92], sat: 0.85, gain: 1.0, lift: [0.01, 0.006, 0.0], warm: 0.35, torch: 1, expo: 1.0 },
  dusk: { ...base, sun: [-20, 14, -30], sunCol: '#ffb880', sunI: 1.3, hs: '#f0c8a8', hg: '#4a3a40', hI: 1.0, top: '#5a6a9a', hor: '#f4c49a', sunSize: 0.04,
    card: [1.04, 0.96, 0.92], sat: 1.0, gain: 1.0, lift: [0.01, 0.0, 0.01], warm: 0.35, torch: 0, expo: 1.0, fogN: 30, fogF: 160 },
};
const lamps = [];
export const applyLight = (L, center = [0, 0]) => {
  setShadowCenter(center[0], center[1], 24);
  const d = new THREE.Vector3(...L.sun).normalize();
  sun.position.set(center[0] + d.x * 90, d.y * 90, center[1] + d.z * 90); sun.color.set(L.sunCol); sun.intensity = L.sunI;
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
const shojiTex = (paper = '#f2ead6', wood = '#6a4a30') => { const [c, g] = P.cv(256, 256); g.fillStyle = paper; g.fillRect(0, 0, 256, 256); g.strokeStyle = wood; g.lineWidth = 7;
  for (let x = 0; x <= 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y <= 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } return c; };
const plasterTex = (col) => { const [c, g] = P.cv(128, 128); g.fillStyle = col; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + 0.04 * rnd(i, 3)})`; g.fillRect(rnd(i, 1) * 128, rnd(i, 2) * 128, 10, 6); } return c; };
const landTex = () => { const [c, g] = P.cv(1024, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#a8c8e0'); gr.addColorStop(0.55, '#e8ecdc'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#7a9a8a'; g.beginPath(); g.moveTo(0, 150); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, 120 + 30 * Math.sin(x / 90) + 12 * Math.sin(x / 23)); g.lineTo(1024, 256); g.lineTo(0, 256); g.fill();
  g.fillStyle = '#6a9a4a'; g.fillRect(0, 175, 1024, 81); g.fillStyle = '#5a8a3a'; for (let x = 0; x < 1024; x += 40) g.fillRect(x, 175, 20, 81);
  for (let i = 0; i < 14; i++) { const x = (i * 73) % 1024; g.fillStyle = '#3a5a2a'; g.beginPath(); g.arc(x, 170, 16, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 20; i++) { g.fillStyle = '#5a4a3a'; g.fillRect((i * 51) % 1024, 228, 4, 28); } g.strokeStyle = '#3a3030'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 230); g.lineTo(1024, 232); g.stroke(); return c; };
const blueprint = () => { const [c, g] = P.cv(256, 192); g.fillStyle = '#3a5a9a'; g.fillRect(0, 0, 256, 192); g.strokeStyle = '#dfe8f4'; g.lineWidth = 3;
  g.strokeRect(30, 40, 196, 90); g.beginPath(); g.moveTo(30, 85); g.lineTo(226, 85); for (let x = 60; x < 226; x += 40) { g.moveTo(x, 40); g.lineTo(x, 130); } g.arc(128, 160, 18, 0, Math.PI * 2); g.stroke(); return c; };
const filesTex = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#5a4030'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { g.fillStyle = ['#c8b48a', '#b8a078', '#d8c8a0', '#a89070'][(i + r) % 4]; g.fillRect(6 + i * 20.5, 8 + r * 64, 17, 52 - 8 * rnd(i, r)); } return c; };

export const build = () => {
  // ================= rua de Hiroshima (x 0), ao longo de −z =================
  const HI = new THREE.Group();
  const road = plane(8, 90, TM(P.cobbles('#a89c88', 6), [2, 20])); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -30); HI.add(road);
  const gnd = plane(200, 200, M('#8a8a6a')); gnd.rotation.x = -Math.PI / 2; gnd.position.set(0, 0, -40); HI.add(gnd);
  const wood = TM(P.planks('#6a4a30', 4), [1, 1]), roofM = TM(P.tiles('#4a4e5a', 5), [2, 1]), shoji = TM(shojiTex(), [1, 1]), plaster = TM(plasterTex('#e8dcc4'), [2, 1]);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 4 - i * 8 - (s > 0 ? 3 : 0), w = 5 + 2 * rnd(i, s + 3), h = 3 + 1.2 * rnd(i, s + 7);
    const H = new THREE.Group(); H.position.set(s * (4 + w / 2), 0, z);
    const body = tbox(w, h, 6, i % 3 ? wood : plaster); body.position.y = h / 2; H.add(body);
    const front = plane(w * 0.8, h * 0.55, shoji); front.rotation.y = -s * Math.PI / 2; front.position.set(-s * (w / 2 + 0.02), h * 0.42, 0); H.add(front);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.9, 1.6, 4, 1), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(w / 5.2, 1, 6.6 / 5.2); roof.position.y = h + 0.8; H.add(roof);
    const eave = tbox(w + 0.8, 0.12, 6.8, M('#3a3c46')); eave.position.y = h + 0.02; H.add(eave);
    HI.add(H); }
  for (let i = 0; i < 9; i++) { const po = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 8), M('#4a3a2a')); po.position.set(3.6, 3, 2 - i * 9); HI.add(po);
    const cb = tbox(1.2, 0.08, 0.08, M('#4a3a2a')); cb.position.set(3.6, 5.6, 2 - i * 9); HI.add(cb); }
  for (const y of [5.6, 5.3]) { const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 80, 4), M('#241726')); wire.rotation.x = Math.PI / 2; wire.position.set(3.6, y, -34); HI.add(wire); }
  for (let i = 0; i < 6; i++) { const mt = new THREE.Mesh(new THREE.ConeGeometry(18 + 8 * rnd(i, 4), 14 + 8 * rnd(i, 5), 7), M('#7a8a9a')); mt.position.set(-60 + i * 25, 4, -110); HI.add(mt); }
  add(HI);

  // ================= vagão de trem (x 100) =================
  const TR = new THREE.Group(); TR.position.set(100, 0, 0);
  room(TR, 3.0, 8, TM(P.planks('#5a4030', 4), [1, 3]), TM(P.planks('#7a5a3a', 6), [2, 1]), 3.0);
  const ceil = plane(3.0, 8, M('#4a3828')); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.0, 1.3); TR.add(ceil);
  // janela grande à esquerda (x −1.48), com paisagem correndo (textura animada)
  const lt = canvasTex(landTex(), [1, 1]); lt.wrapS = THREE.RepeatWrapping; WORLD.land = lt;
  const view = plane(3.2, 1.3, toon({ map: lt, emissive: '#666666' })); view.rotation.y = Math.PI / 2; view.position.set(-1.38, 1.75, -0.2); TR.add(view);
  for (const z of [-1.8, -0.2, 1.4]) { const mu = tbox(0.08, 1.4, 0.1, M('#4a3020')); mu.position.set(-1.34, 1.75, z); TR.add(mu); }
  for (const z of [-1.6, 1.2]) { const seat = tbox(1.2, 0.45, 0.6, M('#6a3a2a')); seat.position.set(-0.6, 0.45, z); TR.add(seat); const back = tbox(1.2, 0.9, 0.12, M('#7a4a34')); back.position.set(-0.6, 1.1, z + (z < 0 ? -0.3 : 0.3)); TR.add(back); }
  add(TR); lampAt(100, 2.6, 0.4, 0xffe0b0, 5, 8);

  // ================= abrigo (x 200) =================
  const AB = new THREE.Group(); AB.position.set(200, 0, 0);
  room(AB, 6, 7, TM(P.stone('#4a4038', 7), [3, 3]), TM(P.stone('#5a4e42', 8), [4, 2]), 2.8);
  for (const x of [-2.0, 0, 2.0]) { const bm = tbox(0.2, 0.2, 7, M('#4a3420')); bm.position.set(x, 2.7, 0.8); AB.add(bm); const pst = tbox(0.18, 2.7, 0.18, M('#4a3420')); pst.position.set(x, 1.35, -2.4); AB.add(pst); }
  const mat = tbox(2.2, 0.1, 1.0, M('#8a7a5a')); mat.position.set(0.2, 0.06, -1.6); AB.add(mat);
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 8), M('#f4ecd8')); candle.position.set(1.4, 0.12, -1.8); AB.add(candle);
  add(AB); WORLD.candle = lampAt(201.4, 0.5, -1.6, 0xffa850, 6, 6);

  // ================= escritório em Nagasaki (x 300) =================
  const NG = new THREE.Group(); NG.position.set(300, 0, 0);
  room(NG, 9, 8, TM(P.planks('#8a6a48', 5), [3, 3]), TM(plasterTex('#e4dccb'), [3, 1]), 3.8);
  const win = plane(3.6, 1.8, M('#cfe2ee', { emissive: '#000000' })); win.position.set(0.4, 2.2, -2.58); NG.add(win); WORLD.win = win;
  for (const x of [-1.4, -0.2, 1.0, 2.2]) { const mu = tbox(0.07, 1.9, 0.08, M('#5a4030')); mu.position.set(x, 2.2, -2.54); NG.add(mu); }
  const sill = tbox(3.8, 0.08, 0.2, M('#5a4030')); sill.position.set(0.4, 1.28, -2.5); NG.add(sill);
  const dt = tbox(2.0, 0.08, 1.1, M('#7a5a3a')); dt.position.set(-1.8, 1.0, -1.2); dt.rotation.x = -0.15; NG.add(dt);
  const bp = plane(1.6, 0.9, toon({ map: canvasTex(blueprint()) })); bp.rotation.x = -Math.PI / 2 - 0.15; bp.position.set(-1.8, 1.06, -1.2); NG.add(bp);
  for (const x of [-2.6, -1.0]) { const lg = tbox(0.07, 1.0, 0.07, M('#4a3420')); lg.position.set(x, 0.5, -1.2); NG.add(lg); }
  const desk = tbox(1.8, 0.08, 0.9, M('#6a4a2a')); desk.position.set(1.9, 0.85, -1.4); NG.add(desk); const df = tbox(1.8, 0.8, 0.06, M('#5a3a20')); df.position.set(1.9, 0.42, -0.96); NG.add(df);
  const paper = []; for (let i = 0; i < 5; i++) { const pp = plane(0.3, 0.4, M('#f4efe2')); pp.rotation.x = -Math.PI / 2; pp.rotation.z = 0.3 * (rnd(i, 1) - 0.5); pp.position.set(1.5 + 0.18 * i, 0.9, -1.45 + 0.05 * i); NG.add(pp); paper.push(pp); }
  WORLD.papers = paper;
  add(NG); WORLD.winLight = lampAt(300.4, 2.2, -1.8, 0xfff4e0, 0, 12); lampAt(300, 3.4, 0.6, 0xfff0d8, 5, 9);

  // ================= repartição / arquivo (x 400) =================
  const AR = new THREE.Group(); AR.position.set(400, 0, 0);
  room(AR, 8, 8, TM(P.planks('#5a4030', 4), [3, 3]), TM(plasterTex('#c8bca0'), [3, 1]), 3.8);
  const files = TM(filesTex(), [1, 1]);
  for (const x of [-2.7, -1.3, 1.3, 2.7]) { const sh = tbox(1.3, 3.0, 0.5, files); sh.position.set(x, 1.5, -2.35); AR.add(sh); }
  const ad = tbox(2.2, 0.08, 1.0, M('#4a3020')); ad.position.set(0, 0.85, -1.0); AR.add(ad); const adf = tbox(2.2, 0.8, 0.06, M('#3a2418')); adf.position.set(0, 0.42, -0.52); AR.add(adf);
  const lampS = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 12, 1, true), M('#2f5a3a')); lampS.position.set(-0.7, 1.35, -1.2); AR.add(lampS);
  add(AR); lampAt(399.3, 1.4, -0.9, 0xffd890, 6, 6); lampAt(400, 3.3, 0.8, 0xffe8c0, 3, 9);

  // ================= memorial ao entardecer (x 500) =================
  const MM = new THREE.Group(); MM.position.set(500, 0, 0);
  const gr = plane(80, 80, TM(P.grass('#6a8a4a', 5), [10, 10])); gr.rotation.x = -Math.PI / 2; MM.add(gr);
  const path = plane(3, 40, TM(P.cobbles('#b8ac98', 5), [1, 10])); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, -10); MM.add(path);
  const stele = tbox(1.4, 2.2, 0.4, TM(P.stone('#8a8a84', 4), [1, 1])); stele.position.set(1.1, 1.1, -3.4); MM.add(stele);
  const sb = tbox(2.0, 0.3, 1.0, M('#7a7a74')); sb.position.set(1.1, 0.15, -3.4); MM.add(sb);
  for (let i = 0; i < 7; i++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), M(['#f4f0e8', '#e8c45a', '#d86a6a'][i % 3])); fl.position.set(0.5 + 0.12 * i, 0.36, -2.8); MM.add(fl); }
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, x = s * (5 + 4 * rnd(i, 2)), z = -4 - i * 3;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.4, 8), M('#4a3420')); tr.position.set(x, 1.2, z); MM.add(tr);
    const cr = new THREE.Mesh(new THREE.SphereGeometry(1.4 + 0.5 * rnd(i, 3), 10, 8), M('#3a6a3a')); cr.position.set(x, 3.0, z); MM.add(cr); }
  add(MM);
};

/** st: t, land (deslocamento da paisagem), win 0..1 (clarão na janela), candle 0..1 */
export const worldAt = (f, st) => {
  WORLD.land.offset.x = st.land || 0;
  WORLD.win.material.emissive?.setScalar?.(st.win || 0); WORLD.winLight.base = 30 * (st.win || 0);
  WORLD.candle.k = 0.85 + 0.15 * Math.sin((st.t || 0) * 13) * Math.sin((st.t || 0) * 5);
  WORLD.papers.forEach((pp, i) => { const k = st.blow || 0; pp.position.y = 0.9 + k * (0.6 + 0.4 * rnd(i, 7)); pp.position.z = -1.45 + 0.05 * i + k * (1.4 + rnd(i, 8)); pp.rotation.z = k * (3 + i); });
};
