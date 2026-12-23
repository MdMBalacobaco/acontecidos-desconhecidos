// world.js — EP26 "A guerra do balde" (Modena × Bolonha, Zappolino, 1325). História real.
// Estrada de Bolonha (x 0) · colina de Modena (x 200) · muralhas de Bolonha (x 400) · mapa (x 600) · castelo de Monteveglio (x 800)
// · poço de Bolonha (x 1000) · estúdio do poeta (x 1200) · praça e torre de Modena (x 1400).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const base = { sunSize: 0, stars: 0, fogN: 40, fogF: 220 };
export const LIGHTS = {
  day: { ...base, sun: [30, 38, 25], sunCol: '#ffe8c0', sunI: 1.75, hs: '#f4ecdc', hg: '#6a5a44', hI: 1.2, top: '#5a98d8', hor: '#f0e2c8', sunSize: 0.02,
    card: [1.03, 1.0, 0.96], sat: 1.12, gain: 1.03, lift: [0.004, 0.004, 0.008], warm: 0.22, torch: 0, expo: 1.0, fogN: 60, fogF: 320 },
  gold: { ...base, sun: [-40, 22, 20], sunCol: '#ffd89a', sunI: 1.9, hs: '#f6e6c8', hg: '#6a5238', hI: 1.15, top: '#e89a58', hor: '#f8dcae', sunSize: 0.05,
    card: [1.05, 1.0, 0.93], sat: 1.15, gain: 1.04, lift: [0.01, 0.004, 0.0], warm: 0.38, torch: 0, expo: 1.0, fogN: 60, fogF: 320 },
  dusk: { ...base, sun: [-40, 10, 20], sunCol: '#c8a0a0', sunI: 0.9, hs: '#a8a0b0', hg: '#3a3038', hI: 1.0, top: '#4a4a6a', hor: '#b89a98', sunSize: 0.04,
    card: [0.96, 0.95, 0.99], sat: 0.6, gain: 0.97, lift: [0.004, 0.004, 0.016], warm: -0.05, torch: 0, expo: 1.0, fogN: 20, fogF: 140 },
  study: { ...base, sun: [-14, 32, 30], sunCol: '#fff0d8', sunI: 1.0, hs: '#efe0c8', hg: '#4a3a2a', hI: 1.1, top: '#a88a68', hor: '#d8c0a0',
    card: [1.04, 1.0, 0.93], sat: 1.06, gain: 1.02, lift: [0.012, 0.004, 0.0], warm: 0.34, torch: 1, expo: 1.0 },
  map: { ...base, sun: [10, 40, 25], sunCol: '#fff4e0', sunI: 1.3, hs: '#f4ecdc', hg: '#6a5a44', hI: 1.2, top: '#c8b090', hor: '#e8d8b8',
    card: [1.03, 1.0, 0.96], sat: 1.05, gain: 1.03, lift: [0.008, 0.004, 0.0], warm: 0.25, torch: 0, expo: 1.0 },
};
const lamps = [];
const cA = new THREE.Color(), cB = new THREE.Color();
const mixc = (a, b, k) => '#' + cA.set(a).lerp(cB.set(b), k).getHexString();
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
const labelTex = (txt, bg = '#f4efe2', fg = '#241726', size = 64, w = 512) => { const [c, g] = P.cv(w, 128); g.fillStyle = bg; g.fillRect(0, 0, w, 128); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${size}px sans-serif`; g.fillText(txt, w / 2, 68); return c; };
const brickTex = (col = '#b8603a', seed = 1) => { const [c, g] = P.cv(256, 256); g.fillStyle = '#8a5a40'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) for (let k = -1; k < 9; k++) { const x = k * 32 + (r % 2) * 16, v = rnd(r * 13 + k, seed); g.fillStyle = `hsl(${16 + 8 * v}, ${45 + 10 * v}%, ${40 + 10 * v}%)`; g.fillRect(x + 1, r * 16 + 1, 30, 14); }
  return c; };
const mapTex = () => { const [c, g] = P.cv(1024, 1024); g.fillStyle = '#e8d8b0'; g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = '#c8d8a0'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(rnd(i, 3) * 1024, rnd(i, 4) * 1024, 40, 24, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#7aaac8'; g.lineWidth = 14; g.beginPath(); g.moveTo(480, 0); g.bezierCurveTo(520, 300, 440, 600, 520, 1024); g.stroke(); // rio Panaro (esquemático)
  g.strokeStyle = '#241726'; g.lineWidth = 8; g.strokeRect(14, 14, 996, 996);
  const city = (x, y, col, name) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, 50, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#241726'; g.stroke();
    g.fillStyle = '#241726'; g.textAlign = 'center'; g.font = 'bold 64px sans-serif'; g.fillText(name, x, y + 120); };
  city(250, 380, '#e8c45a', 'MODENA'); city(800, 640, '#c9373a', 'BOLONHA');
  g.fillStyle = '#6a5a7a'; g.fillRect(560, 470, 50, 50); g.fillStyle = '#241726'; g.font = 'bold 42px sans-serif'; g.fillText('MONTEVEGLIO', 590, 450);
  return c; };

const crenels = (G, w, y, z, mat, step = 1.2, x0 = 0) => { for (let x = -w / 2 + step / 2; x < w / 2; x += step * 2) { const c = tbox(step, 0.9, 1.4, mat); c.position.set(x0 + x, y + 0.45, z); G.add(c); } };
const tower = (G, x, z, w, h, mat, roofCol = '#9a3a2a') => { const t = tbox(w, h, w, mat); t.position.set(x, h / 2, z); G.add(t);
  const r = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, w * 1.1, 4), M(roofCol)); r.rotation.y = Math.PI / 4; r.position.set(x, h + w * 0.55, z); G.add(r); return t; };
const flagMesh = (col) => { const g = new THREE.Group(); const pole = tbox(0.08, 3, 0.08, M('#4a3a2a')); pole.position.y = 1.5; g.add(pole);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9, 8, 1), M(col, { side: THREE.DoubleSide })); fl.position.set(0.72, 2.5, 0); g.add(fl); g.userData.fl = fl; g.userData.base = fl.geometry.attributes.position.array.slice(); return g; };
const waveFlag = (g, t, k = 1) => { const a = g.userData.fl.geometry.attributes.position, b = g.userData.base;
  for (let i = 0; i < a.count; i++) { const x = b[i * 3]; a.setZ(i, k * 0.12 * Math.sin(t * 6 - x * 3) * (x + 0.7)); } a.needsUpdate = true; };
const bucketMesh = () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.36, 16, 1, true), M('#8a5a30', { side: THREE.DoubleSide })); b.position.y = 0.18; g.add(b);
  const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 16), M('#6a4422')); bot.position.y = 0.015; g.add(bot);
  for (const y of [0.08, 0.28]) { const r = new THREE.Mesh(new THREE.TorusGeometry(y < 0.2 ? 0.215 : 0.25, 0.018, 6, 18), M('#3a3a40')); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); }
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.015, 6, 18, Math.PI), M('#3a3a40')); h.position.y = 0.36; g.add(h); return g; };

export const build = () => {
  const grassM = TM(P.grass('#7aa060', 4), [40, 40]);
  // ================= estrada de Bolonha (x 0) =================
  const R0 = new THREE.Group();
  const g0 = plane(200, 200, grassM); g0.rotation.x = -Math.PI / 2; R0.add(g0);
  const road = plane(6, 200, TM(P.cobbles('#c8b090', 7), [3, 100])); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, 0); R0.add(road);
  for (let i = 0; i < 26; i++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5.5, 7), M(['#2f6a3a', '#3a7a42'][i % 2])); const s = i % 2 ? 1 : -1; tr.position.set(s * (8 + 10 * rnd(i, 2)), 2.75, -6 - 7 * i); R0.add(tr); }
  for (let i = 0; i < 6; i++) { const hl = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 10), M('#8ab070')); hl.scale.set(1.6, 0.35, 1); hl.position.set(-60 + 24 * i, -2, -90); R0.add(hl); }
  WORLD.flagB = flagMesh('#c9373a'); WORLD.flagB.position.set(-1.6, 0, -4.5); WORLD.flagB.scale.setScalar(1.3); R0.add(WORLD.flagB);
  add(R0);
  // ================= colina de Modena (x 200) =================
  const R1 = new THREE.Group(); R1.position.set(200, 0, 0);
  const g1 = plane(200, 200, grassM); g1.rotation.x = -Math.PI / 2; R1.add(g1);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), M('#8ab070')); hill.scale.set(1.4, 0.2, 1); hill.position.set(0, -0.2, -8); R1.add(hill);
  for (let i = 0; i < 14; i++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4.8, 7), M(['#2f6a3a', '#3a7a42'][i % 2])); tr.position.set(-26 + 4 * i, 2.4, -22 - 4 * rnd(i, 3)); R1.add(tr); }
  WORLD.flagM = flagMesh('#e8c45a'); WORLD.flagM.position.set(1.6, 1.6, -8.2); WORLD.flagM.scale.setScalar(1.2); R1.add(WORLD.flagM);
  // campo de batalha ao entardecer (estandarte caído, elmos)
  WORLD.helms = []; for (let i = 0; i < 7; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M('#8a949c')); h.position.set(-3 + i * 1.1, 0.02, 3 + 1.2 * rnd(i, 7)); R1.add(h); }
  const fb = tbox(2.6, 0.06, 0.06, M('#4a3a2a')); fb.position.set(-0.6, 0.05, 4.4); fb.rotation.y = 0.4; R1.add(fb);
  const cloth = plane(1.3, 0.8, M('#c9373a', { side: THREE.DoubleSide })); cloth.rotation.x = -Math.PI / 2; cloth.rotation.z = 0.4; cloth.position.set(0.2, 0.04, 4.0); R1.add(cloth);
  add(R1);
  // ================= muralhas de Bolonha (x 400) =================
  const W = new THREE.Group(); W.position.set(400, 0, 0);
  const g2 = plane(200, 200, grassM); g2.rotation.x = -Math.PI / 2; W.add(g2);
  const road2 = plane(5, 40, TM(P.cobbles('#c8b090', 7), [3, 20])); road2.rotation.x = -Math.PI / 2; road2.position.set(0, 0.01, 6); W.add(road2);
  const bm = TM(brickTex('#b8603a', 2), [8, 2]);
  for (const s of [-1, 1]) { const wl = tbox(22, 6, 2, bm); wl.position.set(s * 13.5, 3, -6); W.add(wl); crenels(W, 22, 6, -6, bm, 1.2, s * 13.5); }
  const gateT = tbox(5, 9, 3, bm); gateT.position.set(0, 4.5, -6); W.add(gateT);
  const arch = tbox(2.8, 3.8, 3.2, M('#2a1e18')); arch.position.set(0, 1.9, -6); W.add(arch);
  const door = tbox(2.8, 3.8, 0.25, TM(P.planks('#6a4428', 5, true, 3), [1, 1])); door.position.set(0, 1.9, -4.4); W.add(door); WORLD.gate = door;
  tower(W, -9, -6.5, 3, 11, bm); tower(W, 9, -6.5, 3, 11, bm);
  for (let i = 0; i < 6; i++) { const tw = tbox(1.6, 14 + 6 * rnd(i, 5), 1.6, bm); tw.position.set(-14 + 5.6 * i, (14 + 6 * rnd(i, 5)) / 2, -22); W.add(tw); }
  add(W);
  // ================= mapa (x 600) =================
  const Mp = new THREE.Group(); Mp.position.set(600, 0, 0);
  const tbl = tbox(16, 0.4, 16, TM(P.planks('#6a4428', 8, true, 9), [4, 4])); tbl.position.set(0, -0.2, 0); Mp.add(tbl);
  const mp = plane(12, 12, toon({ map: canvasTex(mapTex()) })); mp.rotation.x = -Math.PI / 2; mp.position.y = 0.02; Mp.add(mp);
  add(Mp);
  // ================= castelo de Monteveglio (x 800) =================
  const C = new THREE.Group(); C.position.set(800, 0, 0);
  const g3 = plane(200, 200, grassM); g3.rotation.x = -Math.PI / 2; C.add(g3);
  const ch = new THREE.Mesh(new THREE.SphereGeometry(12, 24, 12), M('#8ab070')); ch.scale.set(1, 0.45, 1); ch.position.set(0, -1.5, -12); C.add(ch);
  const sm = TM(P.stone('#c8b89a', 12), [3, 3]);
  const keep = tbox(7, 5, 6, sm); keep.position.set(0, 6.0, -12); C.add(keep); crenels(C, 7, 8.5, -9.4, sm, 0.9);
  const ct = tbox(2.4, 10, 2.4, sm); ct.position.set(2.6, 8.5, -11); C.add(ct); crenels(C, 2.4, 13.5, -9.9, sm, 0.5, 2.6);
  WORLD.flagC = flagMesh('#c9373a'); WORLD.flagC.position.set(2.6, 13.5, -11); WORLD.flagC.scale.setScalar(1.4); C.add(WORLD.flagC);
  const csg = plane(5.2, 0.9, toon({ map: canvasTex(labelTex('MONTEVEGLIO', '#2a2a3a', '#f4e6b0', 60)) })); csg.position.set(-0.6, 4.6, -8.9); C.add(csg);
  add(C);
  // ================= poço de Bolonha (x 1000) =================
  const Wl = new THREE.Group(); Wl.position.set(1000, 0, 0);
  const g4 = plane(60, 60, TM(P.cobbles('#b9a48a', 3), [30, 30])); g4.rotation.x = -Math.PI / 2; Wl.add(g4);
  const well = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.95, 1.0, 20, 1, true), TM(P.stone('#a89a88', 5), [3, 1], { side: THREE.DoubleSide })); well.position.set(0, 0.5, -1.2); Wl.add(well);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.88, 20), M('#1b1512')); hole.rotation.x = -Math.PI / 2; hole.position.set(0, 0.6, -1.2); Wl.add(hole);
  for (const s of [-1, 1]) { const po = tbox(0.14, 2.4, 0.14, M('#6a4428')); po.position.set(s * 0.95, 1.2, -1.2); Wl.add(po); }
  const beam = tbox(2.2, 0.14, 0.14, M('#6a4428')); beam.position.set(0, 2.35, -1.2); Wl.add(beam);
  const wroof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.9, 4), TM(P.tiles('#b5523b', 4), [2, 2])); wroof.rotation.y = Math.PI / 4; wroof.position.set(0, 2.85, -1.2); Wl.add(wroof);
  const rope = tbox(0.03, 1, 0.03, M('#c8a878')); rope.position.set(0, 1.85, -1.2); Wl.add(rope); WORLD.rope = rope;
  const wb = bucketMesh(); wb.position.set(0, 1.0, -1.2); Wl.add(wb); WORLD.wellBucket = wb;
  for (let i = 0; i < 5; i++) { const h = 6 + 3 * rnd(i, 3), hs = tbox(5, h, 4, TM(brickTex('#c8703a', 10 + i), [2, 2])); hs.position.set(-11 + 5.4 * i, h / 2, -9); Wl.add(hs);
    const rf = tbox(5.4, 0.4, 4.6, M('#9a3a2a')); rf.position.set(-11 + 5.4 * i, h + 0.2, -9); Wl.add(rf); }
  add(Wl);
  // ================= estúdio do poeta (x 1200) =================
  const S = new THREE.Group(); S.position.set(1200, 0, 0);
  const sf = plane(8, 8, TM(P.planks('#7a5a3a', 6, true, 6), [3, 3])); sf.rotation.x = -Math.PI / 2; sf.position.set(0, 0.01, 1.3); S.add(sf);
  const swm = TM(P.stone('#d8c8a8', 14), [3, 2]);
  const bw = tbox(8, 3.8, 0.2, swm); bw.position.set(0, 1.9, -2.7); S.add(bw); for (const s of [-1, 1]) { const sw = tbox(0.2, 3.8, 8, swm); sw.position.set(s * 4, 1.9, 1.3); S.add(sw); }
  const desk = tbox(2.2, 0.85, 1.0, M('#5a3a22')); desk.position.set(0.3, 0.42, -1.4); S.add(desk);
  const cand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.25, 8), M('#f2e8c8')); cand.position.set(1.1, 0.98, -1.5); S.add(cand);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M('#ffd860', { emissive: '#ffb020' })); flame.position.set(1.1, 1.14, -1.5); S.add(flame);
  for (let i = 0; i < 5; i++) { const bk = tbox(0.18, 0.5, 0.36, M(['#7a2430', '#2f4a6a', '#3d5f3a', '#8a6a3a', '#5d3a6a'][i])); bk.position.set(-2.8 + 0.22 * i, 1.85, -2.45); S.add(bk); }
  const shelf = tbox(1.6, 0.08, 0.5, M('#5a3a22')); shelf.position.set(-2.4, 1.58, -2.4); S.add(shelf);
  add(S); lampAt(1201.1, 1.4, -1.2, 0xffc870, 5, 6);
  // ================= praça e torre de Modena (x 1400) =================
  const Mo = new THREE.Group(); Mo.position.set(1400, 0, 0);
  const g5 = plane(80, 80, TM(P.cobbles('#c8b89a', 5), [40, 40])); g5.rotation.x = -Math.PI / 2; Mo.add(g5);
  const marb = TM(P.stone('#e8e0d0', 15), [2, 8]);
  const tw = tbox(4, 34, 4, marb); tw.position.set(0, 17, -10); Mo.add(tw);
  for (let i = 1; i < 6; i++) { const cor = tbox(4.3, 0.35, 4.3, M('#d8ccb8')); cor.position.set(0, i * 6, -10); Mo.add(cor); }
  const oct = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.1, 5, 8), M('#ece4d6')); oct.position.set(0, 36.5, -10); Mo.add(oct);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.8, 12, 8), M('#e4dccc')); spire.position.set(0, 45, -10); Mo.add(spire);
  const tb2 = bucketMesh(); tb2.scale.setScalar(2.2); tb2.position.set(0, 26.5, -7.75); Mo.add(tb2); WORLD.towerBucket = tb2;
  const ch2 = tbox(0.05, 1.2, 0.05, M('#3a3a40')); ch2.position.set(0, 28.3, -7.75); Mo.add(ch2);
  const duomo = tbox(12, 11, 8, TM(P.stone('#e0d4c0', 16), [4, 3])); duomo.position.set(-11, 5.5, -11); Mo.add(duomo);
  const dr = new THREE.Mesh(new THREE.ConeGeometry(8.6, 4, 4), M('#b5523b')); dr.rotation.y = Math.PI / 4; dr.scale.set(1, 1, 0.65); dr.position.set(-11, 13, -11); Mo.add(dr);
  for (let i = 0; i < 4; i++) { const h = 8 + 3 * rnd(i, 6), hs = tbox(5, h, 5, TM(brickTex('#d8904a', 20 + i), [2, 2])); hs.position.set(6 + 5.4 * i, h / 2, -10); Mo.add(hs); }
  add(Mo);
};

export const worldAt = (f, st) => {
  const t = st.t || 0;
  for (const k of ['flagB', 'flagM', 'flagC']) waveFlag(WORLD[k], t, 1);
  const gk = Math.max(0.01, st.gate ?? 0); WORLD.gate.scale.y = gk; WORLD.gate.position.y = 3.8 - 1.9 * gk;
  WORLD.flagC.children[1].material.color.set(st.flagC || '#c9373a');
  const wb = st.wellBucket ?? [0, 1.0, -1.2]; WORLD.wellBucket.visible = st.wellBucketOn !== false; WORLD.wellBucket.position.set(...wb); WORLD.rope.scale.y = Math.max(0.05, 2.35 - wb[1] - 0.36);
  WORLD.rope.position.y = 2.35 - WORLD.rope.scale.y / 2;
  WORLD.towerBucket.rotation.z = 0.06 * Math.sin(t * 1.4);
};
