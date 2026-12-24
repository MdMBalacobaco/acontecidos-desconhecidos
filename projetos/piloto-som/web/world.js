// world.js — EP25 "O roubo do xarope de bordo" (Quebec, 2011–2012). História real.
// Pátio do galpão à noite (x 0) · interior do galpão com centenas de barris (x 300) · cabana dos ladrões (x 500)
// · tribunal (x 700) · lanchonete da polícia (x 900).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const base = { sunSize: 0, stars: 0, fogN: 40, fogF: 220 };
export const LIGHTS = {
  night: { ...base, sun: [20, 40, 30], sunCol: '#a8b8e0', sunI: 0.75, hs: '#9aa8c8', hg: '#2a2e3c', hI: 1.0, top: '#18203a', hor: '#3a4868', stars: 0.6,
    card: [0.95, 0.96, 1.03], sat: 0.85, gain: 1.0, lift: [0.0, 0.006, 0.026], warm: -0.1, torch: 1, expo: 1.05, fogN: 30, fogF: 170 },
  hall: { ...base, sun: [-10, 40, 20], sunCol: '#fff4dc', sunI: 1.0, hs: '#eef0f2', hg: '#5a5650', hI: 1.25, top: '#c8ccd0', hor: '#d8dadc',
    card: [1.02, 1.0, 0.97], sat: 1.02, gain: 1.03, lift: [0.004, 0.004, 0.008], warm: 0.08, torch: 1, expo: 1.0, fogN: 40, fogF: 140 },
  hallCold: { ...base, sun: [-10, 40, 20], sunCol: '#d8e4f4', sunI: 0.9, hs: '#d8e2ee', hg: '#4a5058', hI: 1.15, top: '#a8b4c4', hor: '#c0ccd8',
    card: [0.97, 0.99, 1.04], sat: 0.85, gain: 1.0, lift: [0.0, 0.006, 0.02], warm: -0.12, torch: 1, expo: 1.0, fogN: 40, fogF: 140 },
  cabin: { ...base, sun: [-14, 32, 30], sunCol: '#ffe0b0', sunI: 1.0, hs: '#efe0c8', hg: '#4a3a2a', hI: 1.1, top: '#a88a68', hor: '#d8c0a0',
    card: [1.04, 1.0, 0.93], sat: 1.08, gain: 1.02, lift: [0.012, 0.004, 0.0], warm: 0.34, torch: 1, expo: 1.0 },
  court: { ...base, sun: [-14, 32, 30], sunCol: '#fff0d8', sunI: 1.1, hs: '#efe8dc', hg: '#5a4a3a', hI: 1.15, top: '#c8b8a0', hor: '#e8dcc8',
    card: [1.03, 1.0, 0.95], sat: 1.0, gain: 1.02, lift: [0.008, 0.004, 0.0], warm: 0.22, torch: 1, expo: 1.0 },
  diner: { ...base, sun: [30, 38, 25], sunCol: '#ffe8c0', sunI: 1.6, hs: '#f8ecdc', hg: '#6a5a44', hI: 1.2, top: '#f0d8b8', hor: '#f8e8d0',
    card: [1.04, 1.0, 0.95], sat: 1.14, gain: 1.04, lift: [0.008, 0.004, 0.0], warm: 0.3, torch: 1, expo: 1.0 },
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
const room = (G, w, d, floorMat, wallMat, h = 4.0) => { const fl = plane(w, d, floorMat); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; G.add(fl);
  const bw = tbox(w, h, 0.2, wallMat); bw.position.set(0, h / 2, -2.7); G.add(bw);
  for (const s of [-1, 1]) { const sw = tbox(0.2, h, d, wallMat); sw.position.set(s * w / 2, h / 2, -2.7 + d / 2); G.add(sw); } };
const labelTex = (txt, bg = '#f4efe2', fg = '#241726', size = 64, w = 512) => { const [c, g] = P.cv(w, 128); g.fillStyle = bg; g.fillRect(0, 0, w, 128); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${size}px sans-serif`; g.fillText(txt, w / 2, 68); return c; };
const windowTex = (lit = '#9ac0d8') => { const [c, g] = P.cv(128, 192); g.fillStyle = '#3a2a20'; g.fillRect(0, 0, 128, 192); g.fillStyle = lit; g.fillRect(10, 10, 108, 172);
  g.strokeStyle = '#3a2a20'; g.lineWidth = 8; g.beginPath(); g.moveTo(64, 10); g.lineTo(64, 182); g.moveTo(10, 96); g.lineTo(118, 96); g.stroke(); return c; };
const corrTex = (col = '#8a96a2') => { const [c, g] = P.cv(256, 256); g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) { g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(x, 0, 6, 256); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 8, 0, 4, 256); } return c; };
const concreteTex = (col = '#8a8a86') => { const [c, g] = P.cv(256, 256); g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${0.04 + 0.05 * rnd(i, 2)})`; g.fillRect(rnd(i, 3) * 256, rnd(i, 4) * 256, 3, 3); }
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256); return c; };

// barris de metal brancos: uma geometria só (fusão manual), com cor por barril (branco → azul-água quando "vazio")
const BAR_R = 0.29, BAR_H = 0.88;
const barrelGeo = (() => { const g = new THREE.CylinderGeometry(BAR_R, BAR_R, BAR_H, 14, 1).toNonIndexed(); g.translate(0, BAR_H / 2, 0); return g; })();
const mergeBarrels = (spots) => { const n = barrelGeo.attributes.position.count, pos = new Float32Array(n * 3 * spots.length), nor = new Float32Array(n * 3 * spots.length), col = new Float32Array(n * 3 * spots.length);
  const bp = barrelGeo.attributes.position.array, bn = barrelGeo.attributes.normal.array;
  spots.forEach(([x, y, z], i) => { for (let j = 0; j < n; j++) { const o = (i * n + j) * 3; pos[o] = bp[j * 3] + x; pos[o + 1] = bp[j * 3 + 1] + y; pos[o + 2] = bp[j * 3 + 2] + z;
    nor[o] = bn[j * 3]; nor[o + 1] = bn[j * 3 + 1]; nor[o + 2] = bn[j * 3 + 2]; col[o] = col[o + 1] = col[o + 2] = 1; } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, M('#ffffff', { vertexColors: true })); m.castShadow = true; m.receiveShadow = true; m.userData.spots = spots; m.userData.n = n; return m; };
export const setBarrelColors = (mesh, fn) => { const c = mesh.geometry.attributes.color, n = mesh.userData.n, tmp = new THREE.Color();
  mesh.userData.spots.forEach((s, i) => { fn(i, s, tmp); for (let j = 0; j < n; j++) c.setXYZ(i * n + j, tmp.r, tmp.g, tmp.b); }); c.needsUpdate = true; };
const barrel = (col = '#eef0f2') => { const b = new THREE.Mesh(barrelGeo, M(col)); b.castShadow = true; b.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(BAR_R, 0.025, 6, 16), M('#b8c0c8')); rim.rotation.x = Math.PI / 2; rim.position.y = BAR_H - 0.02; b.add(rim); return b; };
export const BARREL = { R: BAR_R, H: BAR_H };

export const build = () => {
  // ================= pátio do galpão à noite (x 0) =================
  const Z = new THREE.Group();
  const gr = plane(140, 100, TM(concreteTex('#5e5e62'), [35, 25])); gr.rotation.x = -Math.PI / 2; Z.add(gr);
  const wh = tbox(30, 9, 14, TM(corrTex('#8a96a2'), [6, 2])); wh.position.set(0, 4.5, -16); Z.add(wh);
  const roof = tbox(31, 0.4, 15, M('#5a6470')); roof.position.set(0, 9.2, -16); Z.add(roof);
  const dock = tbox(6, 4.5, 0.2, M('#3a3e44')); dock.position.set(-4, 2.25, -8.9); Z.add(dock);
  const sgn = plane(10, 1.5, toon({ map: canvasTex(labelTex('RESERVA DE XAROPE', '#2a3a2a', '#f4e6b0', 60, 1024)) })); sgn.position.set(3, 6.8, -8.88); Z.add(sgn);
  for (const x of [-12, 12]) { const lp = tbox(0.14, 6, 0.14, M('#2b2730')); lp.position.set(x, 3, -6); Z.add(lp); const lb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), M('#ffe8a0', { emissive: '#ffe8a0' })); lb.position.set(x, 6.1, -6); Z.add(lb); lampAt(x, 5.6, -5.4, 0xffe0a0, 14, 16); }
  for (let i = 0; i < 18; i++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6.5, 7), M(['#1f3a2a', '#24442f'][i % 2])); tr.position.set(-40 + 4.6 * i, 3.2, -30 - 4 * rnd(i, 4)); Z.add(tr); }
  // caminhão (baú aberto atrás com barris)
  const TR = new THREE.Group(); const body = M('#c9373a'), dark = M('#1b1b1f');
  const box = tbox(4.6, 2.3, 2.3, M('#e8e4dc')); box.position.set(-0.6, 1.95, 0); TR.add(box);
  const cab = tbox(1.6, 1.9, 2.2, body); cab.position.set(2.6, 1.55, 0); TR.add(cab);
  const ws = plane(1.8, 0.8, M('#9ac0d8')); ws.rotation.y = Math.PI / 2; ws.position.set(3.41, 1.95, 0); TR.add(ws);
  for (const [x, z] of [[2.4, 1.15], [-1.8, 1.15], [2.4, -1.15], [-1.8, -1.15]]) { const w2 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 14), dark); w2.rotation.x = Math.PI / 2; w2.position.set(x, 0.45, z); TR.add(w2); }
  const tb = []; for (let i = 0; i < 6; i++) { const b = barrel(); b.position.set(-2.4 + (i % 3) * 0.62, 0.82, -0.55 + Math.floor(i / 3) * 1.1); TR.add(b); tb.push(b); }
  Z.add(TR); WORLD.truck = TR;
  const yb = barrel(); Z.add(yb); WORLD.yb = yb;
  add(Z); WORLD.yard = Z;

  // ================= interior do galpão (x 300) =================
  const H = new THREE.Group(); H.position.set(300, 0, 0);
  const fl = plane(40, 30, TM(concreteTex('#9a9892'), [10, 8])); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.01, -6); H.add(fl);
  const wallM = TM(corrTex('#b8c0c6'), [8, 2]);
  const bw = tbox(40, 9, 0.3, wallM); bw.position.set(0, 4.5, -18); H.add(bw);
  for (const s of [-1, 1]) { const sw = tbox(0.3, 9, 30, wallM); sw.position.set(s * 20, 4.5, -4); H.add(sw); }
  const spots = [];
  for (let r = 0; r < 12; r++) for (let c = 0; c < 26; c++) for (let l = 0; l < 2; l++) { if (r % 4 === 3) continue; const x = -12.6 + c * 0.66 + (r % 2) * 0.12, z = -16 + r * 0.7;
    spots.push([x, l * (BAR_H + 0.14) + 0.14, z]); }
  const bars = mergeBarrels(spots); H.add(bars); WORLD.bars = bars;
  for (let r = 0; r < 12; r++) { if (r % 4 === 3) continue; for (const l of [0, 1]) { const pal = tbox(17.4, 0.12, 0.66, M('#a87a48')); pal.position.set(-4.0, 0.06 + l * (BAR_H + 0.14), -16 + r * 0.7); H.add(pal); } }
  // pilha da frente (o inspetor sobe nela): 3 de altura
  const ST = new THREE.Group(); ST.position.set(0, 0, -1.6); const stack = [];
  for (let l = 0; l < 3; l++) for (let i = 0; i < 3; i++) { const b = barrel(); b.position.set(-0.62 + i * 0.62, l * (BAR_H + 0.12) + 0.12, 0); ST.add(b); stack.push(b);
    const pal = tbox(2.0, 0.12, 0.7, M('#a87a48')); if (i === 1) { pal.position.set(0, 0.06 + l * (BAR_H + 0.12), 0); ST.add(pal); } }
  H.add(ST); WORLD.stack = stack; WORLD.stackG = ST;
  // barril solto da frente (o do gancho final)
  const lone = barrel(); lone.position.set(1.6, 0, 0.4); H.add(lone); WORLD.lone = lone;
  // suporte de câmera vazio e sirene apagada na parede
  const brk = tbox(0.5, 0.12, 0.5, M('#3a3e44')); brk.position.set(-6, 4.2, -17.7); H.add(brk);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.2, 16), M('#c9373a')); bell.rotation.x = Math.PI / 2; bell.position.set(-2.6, 4.2, -17.75); H.add(bell); WORLD.bell = bell;
  add(H);
  for (const x of [-10, 0, 10]) lampAt(300 + x, 7.5, -4, 0xfff4dc, 9, 18);

  // ================= cabana dos ladrões (x 500) =================
  const C = new THREE.Group(); C.position.set(500, 0, 0);
  room(C, 9, 8, TM(P.planks('#7a5a3a', 6, true, 6), [3, 3]), TM(P.planks('#9a7448', 7, false, 4), [3, 2]), 3.6);
  const evap = tbox(2.6, 0.9, 1.0, M('#9aa4ac')); evap.position.set(-2.4, 0.45, -1.8); C.add(evap);
  const pipe = tbox(0.3, 2.4, 0.3, M('#6a7078')); pipe.position.set(-3.2, 2.1, -2.0); C.add(pipe);
  const wn = plane(1.6, 1.6, toon({ map: canvasTex(windowTex('#2a3250')) })); wn.position.set(1.8, 2.0, -2.58); C.add(wn);
  const cb = barrel(); cb.position.set(0.25, 0, -0.6); C.add(cb); WORLD.cabBarrel = cb;
  const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.36, 14), M('#d8a040')); bk.position.set(-0.55, 0.18, -0.1); C.add(bk); WORLD.syrBucket = bk;
  const hose = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 6, 18), M('#2f6a3a')); hose.rotation.x = Math.PI / 2; hose.position.set(1.5, 0.06, -0.8); C.add(hose);
  for (let i = 0; i < 3; i++) { const sb = barrel('#e2e4e6'); sb.position.set(2.6 + 0.62 * i, 0, -2.0); C.add(sb); }
  add(C); lampAt(500, 3.0, 0.4, 0xffd8a0, 6, 9);

  // ================= tribunal (x 700) =================
  const T = new THREE.Group(); T.position.set(700, 0, 0);
  room(T, 10, 9, TM(P.planks('#7a5a3a', 6, true, 15), [4, 3]), TM(P.stripes('#cfc2a2', '#c2b592', 12), [4, 1]), 4.4);
  const bench = tbox(3.2, 1.3, 1.0, M('#4a2e1a')); bench.position.set(0, 0.65, -1.9); T.add(bench);
  const plat = tbox(3.6, 0.3, 1.6, M('#5a3a22')); plat.position.set(0, 0.15, -2.0); T.add(plat);
  const crest = plane(1.4, 1.4, toon({ map: canvasTex(labelTex('⚖', '#2a3a5a', '#e8c45a', 96, 128)) })); crest.position.set(0, 3.2, -2.58); T.add(crest);
  const dock2 = tbox(1.6, 0.9, 0.2, M('#5a3a22')); dock2.position.set(1.8, 0.45, 0.6); T.add(dock2);
  add(T); lampAt(700, 3.8, 0.4, 0xfff0d8, 5, 12);

  // ================= lanchonete (x 900) =================
  const D = new THREE.Group(); D.position.set(900, 0, 0);
  room(D, 8, 8, TM(P.tiles('#e8e0d0', 4), [4, 4]), TM(P.stripes('#f4e6c8', '#e8d4a8', 10), [3, 1]), 3.4);
  const tab = tbox(1.8, 0.08, 1.1, M('#c9373a')); tab.position.set(0, 0.95, -0.6); D.add(tab);
  const leg = tbox(0.12, 0.92, 0.12, M('#3a3e44')); leg.position.set(0, 0.46, -0.6); D.add(leg);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 20), M('#ffffff')); plate.position.set(0.0, 1.0, -0.4); D.add(plate);
  WORLD.pancakes = []; for (let i = 0; i < 4; i++) { const pk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.06, 20), M('#d89a50')); pk.position.set(0.0, 1.05 + i * 0.065, -0.4); D.add(pk); WORLD.pancakes.push(pk); }
  const syr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.02, 20), M('#a8561a')); syr.position.set(0, 1.31, -0.4); syr.scale.set(0.01, 1, 0.01); D.add(syr); WORLD.syrTop = syr;
  const wd = plane(2.4, 1.4, toon({ map: canvasTex(windowTex('#bfe0f4')) })); wd.position.set(0, 2.0, -2.58); D.add(wd);
  const dsg = plane(3.0, 0.55, toon({ map: canvasTex(labelTex('CRÊPES & CAFÉ', '#2a3a5a', '#f4efe2', 64)) })); dsg.position.set(0, 3.05, -2.55); D.add(dsg);
  add(D); lampAt(900, 3.0, 0.6, 0xfff0d8, 5, 9);
};

export const worldAt = (f, st) => {
  const yb = st.yb || [0, -50, 0]; WORLD.yb.position.set(yb[0], 0, yb[1]); WORLD.yb.rotation.set(0, 0, yb[2] || 0);
  const tx = st.truckX ?? 0; WORLD.truck.position.set(tx, 0, st.truckZ ?? 0.5); WORLD.truck.visible = st.truck !== false;
  // pilha do inspetor: o barril de cima balança quando ele "quase cai"
  const wob = st.wobble || 0; const top = WORLD.stack[7];
  top.rotation.z = 0.12 * wob * Math.sin((st.t || 0) * 22); top.position.x = 0.0 + 0.03 * wob * Math.sin((st.t || 0) * 22);
  // cor dos barris: fração "vazia" (água) cresce em ondas a partir do fundo
  const k = st.empty ?? 0;
  if (WORLD._k !== k) { WORLD._k = k; const W = new THREE.Color('#eef0f2'), A = new THREE.Color('#7ab8e8');
    setBarrelColors(WORLD.bars, (i, s, c) => { const r = rnd(i, 9); c.copy(W).lerp(A, r < k ? 1 : 0); }); }
  WORLD.syrTop.scale.set(Math.max(0.01, st.syrup ?? 0), 1, Math.max(0.01, st.syrup ?? 0));
};
