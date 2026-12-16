// world.js — EP20 "A escola dos professores robôs" (ficção, ideia de um seguidor).
// Sala de aula (x 0) · corredor à noite (x 100, ao longo de −z, parede no fim com porta escondida WORLD.door; disjuntor WORLD.lever)
// Depósito (x 200, alçapão WORLD.hatch) · porão com grades (x 300) · sala da diretora (x 400) · banheiro com espelho (x 500).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const base = { sunSize: 0, stars: 0, fogN: 30, fogF: 160 };
export const LIGHTS = {
  class: { ...base, sun: [10, 35, 30], sunCol: '#fff0d8', sunI: 1.5, hs: '#eef0e4', hg: '#6a5a48', hI: 1.25, top: '#9ab8d0', hor: '#e8e8d8',
    card: [1.02, 1.0, 0.97], sat: 1.06, gain: 1.03, lift: [0.0, 0.004, 0.01], warm: 0.25, torch: 1, expo: 1.0 },
  night: { ...base, sun: [-10, 30, 20], sunCol: '#9fb4e8', sunI: 0.55, hs: '#7a8ab8', hg: '#1c2030', hI: 0.75, top: '#141a2c', hor: '#1e2438', fogN: 8, fogF: 40,
    card: [0.86, 0.92, 1.08], sat: 0.95, gain: 1.0, lift: [0.0, 0.008, 0.03], warm: -0.2, torch: 1, expo: 1.05 },
  dark: { ...base, sun: [0, 30, 20], sunCol: '#d8b890', sunI: 0.5, hs: '#8a7a6a', hg: '#1c1814', hI: 0.7, top: '#16120e', hor: '#221c16', fogN: 8, fogF: 40,
    card: [1.0, 0.92, 0.84], sat: 0.98, gain: 1.0, lift: [0.01, 0.006, 0.0], warm: 0.3, torch: 1, expo: 1.05 },
  red: { ...base, sun: [0, 30, 20], sunCol: '#e88070', sunI: 0.6, hs: '#a06060', hg: '#1c1010', hI: 0.7, top: '#1a0e0e', hor: '#2a1414', fogN: 8, fogF: 40,
    card: [1.06, 0.86, 0.84], sat: 1.0, gain: 1.0, lift: [0.02, 0.0, 0.0], warm: 0.1, torch: 1, expo: 1.05 },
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

const wallTex = (base_, stripe) => { const [c, g] = P.cv(256, 256); g.fillStyle = base_; g.fillRect(0, 0, 256, 256); g.fillStyle = stripe; g.fillRect(0, 170, 256, 86);
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 170); g.lineTo(256, 170); g.stroke(); return c; };
const checker = (a, b) => { const [c, g] = P.cv(128, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 32, j * 32, 32, 32); } return c; };
const tileTex = (col) => { const [c, g] = P.cv(128, 128); g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 3;
  for (let x = 0; x <= 128; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(128, x); g.stroke(); } return c; };
const boardTex = () => { const [c, g] = P.cv(512, 256); g.fillStyle = '#2f4a3a'; g.fillRect(0, 0, 512, 256); g.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 30; i++) g.fillRect(rnd(i, 1) * 512, rnd(i, 2) * 256, 60, 8);
  g.fillStyle = '#f4f2ea'; g.font = 'bold 54px sans-serif'; g.textAlign = 'left'; g.fillText('2 + 2 = 4', 40, 90); g.fillText('7 × 8 = 56', 40, 170); g.font = 'bold 40px sans-serif'; g.fillText('HISTÓRIA', 330, 80); return c; };
const labelTex = (txt, bg = '#f4efe2', fg = '#241726', size = 64) => { const [c, g] = P.cv(512, 128); g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${size}px sans-serif`; g.fillText(txt, 256, 68); return c; };
const stoneTex = () => P.stone('#5a5248', 9);
const plane = (w, h, mat) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
const room = (G, w, d, floorMat, wallMat, h = 4.4) => { const fl = plane(w, d, floorMat); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; G.add(fl);
  const bw = tbox(w, h, 0.2, wallMat); bw.position.set(0, h / 2, -2.7); G.add(bw);
  for (const s of [-1, 1]) { const sw = tbox(0.2, h, d, wallMat); sw.position.set(s * w / 2, h / 2, -2.7 + d / 2); G.add(sw); } };

export const build = () => {
  // ================= sala de aula (x 0) =================
  const CL = new THREE.Group();
  room(CL, 12, 10, TM(P.planks('#a8805a', 5), [3, 3]), TM(wallTex('#cfe0c8', '#8aa88a'), [4, 1]));
  const bd = plane(3.4, 1.7, toon({ map: canvasTex(boardTex()) })); bd.position.set(0, 2.55, -2.58); CL.add(bd);
  const fr = tbox(3.6, 1.9, 0.06, M('#8a6a44')); fr.position.set(0, 2.55, -2.62); CL.add(fr);
  const tray = tbox(3.4, 0.06, 0.14, M('#8a6a44')); tray.position.set(0, 1.68, -2.5); CL.add(tray);
  const tdesk = tbox(1.8, 0.1, 0.8, M('#7a5a3a')); tdesk.position.set(1.7, 1.0, -1.7); CL.add(tdesk); const tdf = tbox(1.8, 0.9, 0.06, M('#6a4a2a')); tdf.position.set(1.7, 0.5, -1.3); CL.add(tdf);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = -2.4 + c * 2.4, z = 1.4 + r * 1.8; const top = tbox(1.1, 0.06, 0.7, M('#c9a46a')); top.position.set(x, 0.78, z); CL.add(top);
    for (const dx of [-0.48, 0.48]) for (const dz of [-0.28, 0.28]) { const lg = tbox(0.05, 0.78, 0.05, M('#5a5e64')); lg.position.set(x + dx, 0.39, z + dz); CL.add(lg); } }
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), M('#f4f2ea')); clock.position.set(-3.0, 3.5, -2.58); CL.add(clock);
  const crim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 24), M('#2b2c32')); crim.position.copy(clock.position); CL.add(crim);
  const hand = tbox(0.03, 0.22, 0.02, M('#241726')); hand.position.set(-3.0, 3.58, -2.55); CL.add(hand); WORLD.clockHand = hand;
  const win = plane(1.6, 1.4, M('#bfe0f4')); win.position.set(-4.0, 2.4, -2.58); CL.add(win);
  add(CL); lampAt(0, 3.8, 0.5, 0xfff0d8, 7, 10);

  // ================= corredor à noite (x 100) =================
  const CO = new THREE.Group(); CO.position.set(100, 0, 0);
  const cf = plane(3.6, 20, TM(checker('#9aa0a8', '#c8ccd2'), [2, 10])); cf.rotation.x = -Math.PI / 2; cf.position.set(0, 0.01, -5); CO.add(cf);
  const cwall = TM(wallTex('#b8c4c0', '#6a7a88'), [6, 1]);
  for (const s of [-1, 1]) { const w = tbox(0.2, 3.6, 20, cwall); w.position.set(s * 1.9, 1.8, -5); CO.add(w);
    for (let i = 0; i < 10; i++) { const lk = tbox(0.3, 1.8, 0.5, M(i % 2 ? '#4a6a9a' : '#5a7aaa')); lk.position.set(s * 1.65, 0.95, 3.4 - i * 0.55 - (i > 4 ? 3.5 : 0)); CO.add(lk);
      const ln = tbox(0.02, 0.4, 0.04, M('#2b2f3a')); ln.position.set(s * 1.49, 1.5, 3.4 - i * 0.55 - (i > 4 ? 3.5 : 0)); CO.add(ln); } }
  const ceil = plane(3.8, 20, M('#2a2e3a')); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.6, -5); CO.add(ceil);
  const endW = tbox(3.8, 3.6, 0.2, cwall); endW.position.set(0, 1.8, -14.1); CO.add(endW);
  // porta escondida (mesma cor da parede; abre girando)
  const DH = new THREE.Group(); DH.position.set(-0.55, 0, -13.98);
  const door = tbox(1.1, 2.2, 0.06, cwall); door.position.set(0.55, 1.1, 0); DH.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M('#8a8e96')); knob.position.set(0.98, 1.05, 0.05); DH.add(knob); CO.add(DH); WORLD.door = DH;
  const gap = plane(1.1, 2.2, M('#0a0a10')); gap.position.set(0, 1.1, -14.0); CO.add(gap);
  // disjuntor na parede esquerda
  const BX = new THREE.Group(); BX.position.set(-1.78, 1.5, -2.2); BX.rotation.y = Math.PI / 2;
  BX.add(tbox(0.7, 0.9, 0.12, M('#8a9098'))); const st = plane(0.5, 0.18, toon({ map: canvasTex(labelTex('ENERGIA', '#ffd04a', '#241726', 70)) })); st.position.set(0, 0.32, 0.07); BX.add(st);
  const LV = new THREE.Group(); LV.position.set(0, -0.05, 0.08); const lev = tbox(0.08, 0.4, 0.08, M('#c0302a')); lev.position.y = 0.18; LV.add(lev); BX.add(LV); WORLD.lever = LV;
  CO.add(BX);
  add(CO);
  WORLD.ceilL = [0, -4, -8, -12].map((z, i) => { const fx = plane(0.9, 0.3, M('#e8f0ff')); fx.rotation.x = Math.PI / 2; fx.position.set(100, 3.58, z); add(fx); return lampAt(100, 3.3, z, 0xb8c8ff, 4, 7); });

  // ================= depósito com alçapão (x 200) =================
  const DP = new THREE.Group(); DP.position.set(200, 0, 0);
  room(DP, 6, 7, TM(P.planks('#6a5a48', 4), [2, 2]), M('#8a8070'), 3.6);
  for (const x of [-1.0, 1.0]) for (let k = 0; k < 4; k++) { const sh = tbox(1.2, 0.05, 0.5, M('#7a6a54')); sh.position.set(x, 0.5 + k * 0.7, -2.3); DP.add(sh); }
  for (const x of [-1.55, -0.45, 0.45, 1.55]) { const po = tbox(0.06, 3.0, 0.06, M('#5a4a38')); po.position.set(x, 1.5, -2.3); DP.add(po); }
  const hole = plane(1.2, 1.0, M('#ffcc66')); hole.rotation.x = -Math.PI / 2; hole.position.set(0, 0.012, -0.6); DP.add(hole); WORLD.hole = hole;
  const HT = new THREE.Group(); HT.position.set(-0.6, 0.03, -0.6); const hatch = tbox(1.2, 0.05, 1.0, TM(P.planks('#7a6450', 3), [1, 1])); hatch.position.set(0.6, 0, 0); HT.add(hatch);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12), M('#3a3a40')); ring.rotation.x = Math.PI / 2; ring.position.set(1.0, 0.03, 0); HT.add(ring); DP.add(HT); WORLD.hatch = HT;
  add(DP); WORLD.holeLight = lampAt(200, 0.4, -0.6, 0xffc060, 0, 4); lampAt(200, 3.2, 0.5, 0xb8c8ff, 7, 9);

  // ================= porão (x 300) =================
  const PO = new THREE.Group(); PO.position.set(300, 0, 0);
  room(PO, 7, 7, TM(stoneTex(), [3, 3]), TM(stoneTex(), [4, 2]), 3.4);
  const bench = tbox(4.2, 0.1, 0.6, M('#5a4a38')); bench.position.set(0, 0.55, -1.9); PO.add(bench);
  for (let i = 0; i < 13; i++) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 8), M('#3a3c44')); bar.position.set(-3 + i * 0.5, 1.6, -0.6); PO.add(bar); }
  const rail = tbox(6.6, 0.08, 0.08, M('#3a3c44')); rail.position.set(0, 3.1, -0.6); PO.add(rail); const rail2 = rail.clone(); rail2.position.y = 0.15; PO.add(rail2);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), M('#ffe8a0', { emissive: '#ffd070' })); bulb.position.set(0, 3.0, -1.4); PO.add(bulb);
  add(PO); lampAt(300, 2.9, -1.4, 0xffd090, 9, 7);

  // ================= sala da diretora (x 400) =================
  const DI = new THREE.Group(); DI.position.set(400, 0, 0);
  room(DI, 8, 8, TM(P.planks('#5a3a2a', 4), [3, 3]), TM(wallTex('#6a3a3a', '#4a2828'), [3, 1]), 4);
  const dd = tbox(2.4, 0.1, 1.0, M('#3a2418')); dd.position.set(0, 1.0, -1.2); DI.add(dd); const ddf = tbox(2.4, 0.9, 0.06, M('#2a1810')); ddf.position.set(0, 0.5, -0.7); DI.add(ddf);
  const np = plane(1.0, 0.25, toon({ map: canvasTex(labelTex('DIRETORA', '#e8c45a', '#241726', 70)) })); np.position.set(0, 0.8, -0.66); DI.add(np);
  const pic = tbox(1.2, 1.5, 0.06, M('#c9a043')); pic.position.set(-2.2, 2.6, -2.55); DI.add(pic); const pin = plane(0.95, 1.25, M('#3a3e48')); pin.position.set(-2.2, 2.6, -2.5); DI.add(pin);
  add(DI); lampAt(400, 2.6, 0.6, 0xff6050, 6, 8);

  // ================= banheiro com espelho (x 500) =================
  const BA = new THREE.Group(); BA.position.set(500, 0, 0);
  room(BA, 7, 7, TM(checker('#8a96a4', '#b8c2cc'), [3, 3]), TM(tileTex('#cfe0e4'), [6, 3]), 3.6);
  const glassBack = plane(1.3, 1.8, M('#8a9cb0')); glassBack.position.set(0.7, 1.75, -2.585); BA.add(glassBack);
  for (const [w, h, x, y] of [[1.5, 0.1, 0.7, 2.7], [1.5, 0.1, 0.7, 0.8], [0.1, 2.0, -0.02, 1.75], [0.1, 2.0, 1.42, 1.75]]) { const b = tbox(w, h, 0.1, M('#c9cdd4')); b.position.set(x, y, -2.42); BA.add(b); }
  const sink = tbox(1.0, 0.2, 0.5, M('#f4f4f0')); sink.position.set(0.7, 0.85, -2.3); BA.add(sink);
  add(BA); lampAt(500, 3.2, 0.2, 0xd8e8ff, 6, 8);
  // o "vidro" do espelho fica um vão: o reflexo é um cartão logo atrás da moldura (story.js)
  WORLD.mirror = [500.7, 0.9, -2.55];
};

/** st: door 0..1, lever 0..1, hatch 0..1, lamps 0..1 (corredor), t */
export const worldAt = (f, st) => {
  WORLD.door.rotation.y = -1.3 * (st.door || 0);
  WORLD.lever.rotation.z = Math.PI * 0.85 * (st.lever || 0);
  WORLD.hatch.rotation.z = 1.9 * (st.hatch || 0); WORLD.holeLight.base = 6 * (st.hatch || 0); WORLD.hole.visible = (st.hatch || 0) > 0.02;
  for (const l of WORLD.ceilL) l.k = st.lamps ?? 1;
  WORLD.clockHand.rotation.z = -(st.t || 0) * 2;
};
