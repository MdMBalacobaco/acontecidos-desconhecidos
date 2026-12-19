// world.js — EP21 "O planador de Gimli" (Boeing 767 sem combustível, Canadá, 1983). História real.
// Céu de cruzeiro com o avião (x 0) · cabine de passageiros (x 100) · padaria da analogia (x 200)
// Pátio com caminhão-tanque e outro avião (x 300) · cabine de comando (x 400) · antiga base aérea virada circuito (x 500).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const base = { sunSize: 0, stars: 0, fogN: 30, fogF: 160 };
export const LIGHTS = {
  high: { ...base, sun: [30, 50, 20], sunCol: '#fff6e0', sunI: 1.8, hs: '#f0f6ff', hg: '#7a8aa0', hI: 1.25, top: '#2a6ac8', hor: '#cfe4f6', sunSize: 0.03,
    card: [1.02, 1.0, 0.98], sat: 1.1, gain: 1.03, lift: [0.0, 0.004, 0.012], warm: 0.1, torch: 0, expo: 1.0, fogN: 120, fogF: 1100 },
  cabin: { ...base, sun: [-10, 35, 30], sunCol: '#fff4e0', sunI: 1.0, hs: '#eef0f4', hg: '#5a5a66', hI: 1.2, top: '#a8c4e0', hor: '#e6ecf2',
    card: [1.02, 1.0, 0.98], sat: 1.02, gain: 1.02, lift: [0.0, 0.004, 0.01], warm: 0.1, torch: 1, expo: 1.0 },
  bakery: { ...base, sun: [-10, 35, 30], sunCol: '#ffe8c8', sunI: 1.1, hs: '#f4e8d8', hg: '#6a4a30', hI: 1.15, top: '#e0c8a8', hor: '#f0e0c8',
    card: [1.04, 1.0, 0.94], sat: 1.06, gain: 1.03, lift: [0.01, 0.004, 0.0], warm: 0.35, torch: 1, expo: 1.0 },
  ramp: { ...base, sun: [25, 30, 30], sunCol: '#ffe6b8', sunI: 1.6, hs: '#f0ece0', hg: '#5a5040', hI: 1.15, top: '#5a90c8', hor: '#e8dcc0', sunSize: 0.02,
    card: [1.03, 1.0, 0.95], sat: 1.06, gain: 1.03, lift: [0.01, 0.004, 0.0], warm: 0.35, torch: 0, expo: 1.0, fogN: 50, fogF: 260 },
  red: { ...base, sun: [10, 30, 30], sunCol: '#ff8a7a', sunI: 0.55, hs: '#c86a6a', hg: '#2a1012', hI: 0.75, top: '#3a1a22', hor: '#6a2a30',
    card: [1.08, 0.86, 0.84], sat: 1.0, gain: 1.0, lift: [0.03, 0.0, 0.0], warm: 0.2, torch: 1, expo: 1.0 },
  dusk: { ...base, sun: [-40, 12, -30], sunCol: '#ffb070', sunI: 1.5, hs: '#ffd8b0', hg: '#4a4030', hI: 1.1, top: '#4a5a9a', hor: '#f4b888', sunSize: 0.05,
    card: [1.05, 0.98, 0.92], sat: 1.08, gain: 1.02, lift: [0.01, 0.0, 0.01], warm: 0.4, torch: 0, expo: 1.0, fogN: 60, fogF: 320 },
};
const lamps = [];
export const applyLight = (L, center = [0, 0]) => {
  setShadowCenter(center[0], center[1], 26);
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
const labelTex = (txt, bg = '#f4efe2', fg = '#241726', size = 64, w = 512) => { const [c, g] = P.cv(w, 128); g.fillStyle = bg; g.fillRect(0, 0, w, 128); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${size}px sans-serif`; g.fillText(txt, w / 2, 68); return c; };
// fuselagem branca com faixa e janelinhas (genérica, sem marca de companhia)
const hullTex = () => { const [c, g] = P.cv(1024, 256); g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#c9373a'; g.fillRect(0, 150, 1024, 22);
  g.fillStyle = '#2a4a8a'; g.fillRect(0, 176, 1024, 10); g.fillStyle = '#24303c'; for (let x = 30; x < 1000; x += 26) g.fillRect(x, 108, 12, 18); return c; };
const asphalt = (seed = 1) => { const [c, g] = P.cv(256, 256); g.fillStyle = '#5a5a5e'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd(i, seed) > 0.5 ? '255,255,255' : '0,0,0'},0.06)`; g.fillRect(rnd(i, seed + 1) * 256, rnd(i, seed + 2) * 256, 3, 3); } return c; };
const runwayTex = () => { const [c, g] = P.cv(256, 1024); g.drawImage(asphalt(3), 0, 0, 256, 1024); g.fillStyle = '#f4f2ea';
  for (let y = 0; y < 1024; y += 128) g.fillRect(122, y, 12, 70); g.fillRect(8, 0, 8, 1024); g.fillRect(240, 0, 8, 1024); return c; };
const fieldsTex = () => { const [c, g] = P.cv(512, 512); const cols = ['#7aa84e', '#9ab85a', '#c8b870', '#6a9a48', '#b0a060', '#88b060'];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = cols[(i * 3 + j * 5) % 6]; g.fillRect(i * 64, j * 64, 64, 64); }
  g.strokeStyle = 'rgba(60,50,30,0.25)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); } return c; };

/** Boeing 767 de primitivas, nariz para +x, 1 unidade ≈ 1 m (encurtado para caber no quadro vertical) */
const makePlane = () => {
  const A = new THREE.Group(), white = M('#f4f4f2'), grey = M('#b8bcc4'), dark = M('#3a3f48');
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 16, 20, 1, true), TM(hullTex(), [1, 1])); hull.rotation.z = Math.PI / 2; hull.position.y = 2.6; A.add(hull);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), white); nose.rotation.z = -Math.PI / 2; nose.scale.set(1, 1.7, 1); nose.position.set(8, 2.6, 0); A.add(nose);
  const cockpitWin = tbox(0.5, 0.35, 1.6, dark); cockpitWin.position.set(9.5, 3.35, 0); cockpitWin.rotation.z = -0.5; A.add(cockpitWin);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 0.35, 5, 20), white); tail.rotation.z = Math.PI / 2; tail.position.set(-10.5, 2.9, 0); A.add(tail);
  const fin = tbox(3.2, 4.2, 0.25, M('#2a4a8a')); fin.position.set(-11.4, 5.6, 0); fin.rotation.z = 0.35; A.add(fin);
  for (const s of [-1, 1]) { const w = tbox(4.2, 0.28, 13, grey); w.position.set(-0.5, 1.9, s * 7.6); w.rotation.y = s * 0.35; A.add(w);
    const st = tbox(1.8, 0.18, 4.2, grey); st.position.set(-11.6, 3.0, s * 2.6); st.rotation.y = s * 0.3; A.add(st);
    const en = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.75, 3.0, 16), M('#d8dce2')); en.rotation.z = Math.PI / 2; en.position.set(0.8, 0.95, s * 4.6); A.add(en);
    const intake = new THREE.Mesh(new THREE.CircleGeometry(0.72, 16), dark); intake.rotation.y = Math.PI / 2; intake.position.set(2.31, 0.95, s * 4.6); A.add(intake);
    const py = tbox(1.2, 0.6, 0.25, grey); py.position.set(0.6, 1.5, s * 4.6); A.add(py); }
  // trem de pouso: o da frente pode dobrar (A.userData.nose)
  const mainG = new THREE.Group(); for (const s of [-1, 1]) { const leg = tbox(0.25, 1.2, 0.25, dark); leg.position.set(-1, 0.6, s * 2.2); mainG.add(leg);
    for (const dz of [-0.3, 0.3]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 14), M('#22252a')); wh.rotation.x = Math.PI / 2; wh.position.set(-1, 0.5, s * 2.2 + dz); mainG.add(wh); } }
  A.add(mainG);
  const noseG = new THREE.Group(); noseG.position.set(6.5, 1.25, 0); const nl = tbox(0.2, 1.2, 0.2, dark); nl.position.y = -0.5; noseG.add(nl);
  const nw = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.4, 14), M('#22252a')); nw.rotation.x = Math.PI / 2; nw.position.y = -0.95; noseG.add(nw); A.add(noseG);
  A.userData = { mainG, noseG, gearOn: true };
  return A;
};
WORLD.setGear = (A, down, noseFold = 0) => { A.userData.mainG.visible = down; A.userData.noseG.visible = down; A.userData.noseG.rotation.z = noseFold * 1.4; };

export const build = () => {
  // ================= céu de cruzeiro (x 0): avião parado, o chão e as nuvens passam =================
  const AIR = new THREE.Group();
  const gnd = plane(3000, 3000, TM(fieldsTex(), [30, 30])); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -700; AIR.add(gnd); WORLD.airGround = gnd;
  WORLD.clouds = [];
  for (let i = 0; i < 26; i++) { const c = plane(40 + 30 * rnd(i, 1), 16 + 8 * rnd(i, 2), toon({ map: canvasTex(P.cloud(i + 1)), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide }));
    c.position.set(-200 + 400 * rnd(i, 3), -18 - 40 * rnd(i, 4), -160 + 320 * rnd(i, 5)); c.rotation.x = -Math.PI / 2; c.userData.x0 = c.position.x; c.userData.nd = 'hide'; AIR.add(c); WORLD.clouds.push(c); }
  const PA = makePlane(); AIR.add(PA); WORLD.planeAir = PA; WORLD.setGear(PA, false);
  add(AIR);

  // ================= cabine de passageiros (x 100) =================
  const CB = new THREE.Group(); CB.position.set(100, 0, 0);
  room(CB, 3.8, 10, TM(P.stripes('#3a4a6a', '#34445f', 10), [2, 4]), M('#e6e8ec'), 2.6);
  const ceil = plane(3.8, 10, M('#f2f2f4')); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 2.6, 2.3); CB.add(ceil);
  for (let r = 0; r < 6; r++) for (const sx of [-1.25, -0.7, 0.7, 1.25]) { const z = -2.0 + r * 1.05; const st = tbox(0.5, 0.5, 0.5, M('#2a3a6a')); st.position.set(sx, 0.45, z); CB.add(st);
    const bk = tbox(0.5, 0.55, 0.12, M('#2a3a6a')); bk.position.set(sx, 0.85, z - 0.25); CB.add(bk); const hr = tbox(0.36, 0.12, 0.14, M('#f4f4f2')); hr.position.set(sx, 1.15, z - 0.25); CB.add(hr); }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const w = plane(0.28, 0.36, M('#9ac8f0')); w.rotation.y = -s * Math.PI / 2; w.position.set(s * 1.78, 1.45, -2.2 + i * 1.0); CB.add(w); }
  add(CB); lampAt(100, 2.3, 1.0, 0xfff4e0, 4, 8);

  // ================= padaria da analogia (x 200) =================
  const PD = new THREE.Group(); PD.position.set(200, 0, 0);
  room(PD, 8, 8, TM(P.tiles('#c9a87a', 7), [3, 3]), TM(P.stripes('#f4e0c0', '#ead2a8', 8), [3, 1]), 3.6);
  const cnt = tbox(4.2, 1.0, 0.8, TM(P.planks('#9a6a3a', 6, true, 3), [2, 1])); cnt.position.set(0, 0.5, -1.2); PD.add(cnt);
  const top = tbox(4.4, 0.08, 0.95, M('#f0ead8')); top.position.set(0, 1.04, -1.2); PD.add(top);
  for (let i = 0; i < 4; i++) { const sh = tbox(3.6, 0.08, 0.45, M('#8a5a30')); sh.position.set(0, 1.4 + i * 0.5, -2.45); PD.add(sh);
    for (let j = 0; j < 7; j++) { const br = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.3, 4, 8), M(['#d89a50', '#c8843a', '#e0b070'][(i + j) % 3])); br.rotation.z = Math.PI / 2; br.position.set(-1.5 + j * 0.5, 1.56 + i * 0.5, -2.4); PD.add(br); } }
  const sg = plane(2.0, 0.5, toon({ map: canvasTex(labelTex('PADARIA', '#c9373a', '#f6f2e8', 72)) })); sg.position.set(0, 3.3, -2.55); PD.add(sg);
  add(PD); lampAt(200, 3.0, 0.6, 0xffe8c8, 5, 9);

  // ================= pátio com caminhão-tanque (x 300) =================
  const RP = new THREE.Group(); RP.position.set(300, 0, 0);
  const tar = plane(300, 300, TM(asphalt(1), [40, 40])); tar.rotation.x = -Math.PI / 2; RP.add(tar);
  const PR = makePlane(); PR.position.set(-3, 0, -9); PR.rotation.y = -0.5; RP.add(PR); WORLD.planeRamp = PR;
  const TR = new THREE.Group(); TR.position.set(1.2, 0, -2.4);
  const cab = tbox(1.6, 1.6, 1.9, M('#e8c45a')); cab.position.set(2.6, 1.3, 0); TR.add(cab); const ws = tbox(0.05, 0.6, 1.5, M('#5a7a9a')); ws.position.set(3.41, 1.7, 0); TR.add(ws);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 4.0, 20), M('#e4e6ea')); tank.rotation.z = Math.PI / 2; tank.position.set(-0.4, 1.5, 0); TR.add(tank);
  const chas = tbox(6.0, 0.3, 1.8, M('#3a3f48')); chas.position.set(0.4, 0.55, 0); TR.add(chas);
  for (const [x, z] of [[2.6, 0.9], [2.6, -0.9], [-1.4, 0.9], [-1.4, -0.9], [-0.4, 0.9], [-0.4, -0.9]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14), M('#22252a')); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.42, z); TR.add(wh); }
  const tl = plane(2.6, 0.55, toon({ map: canvasTex(labelTex('COMBUSTÍVEL', '#e4e6ea', '#c9373a', 64)) })); tl.position.set(-0.4, 1.55, 1.01); TR.add(tl);
  const hose = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.06, 6, 20, Math.PI * 0.8), M('#1b1b1f')); hose.position.set(-2.4, 1.2, -1.2); hose.rotation.set(0, 0.8, 0.3); TR.add(hose);
  RP.add(TR); WORLD.truck = TR;
  for (let i = 0; i < 6; i++) { const cn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 10), M('#ff7a2a')); cn.position.set(-4 + i * 1.6, 0.25, 1.8); RP.add(cn); }
  add(RP);

  // ================= cabine de comando (x 400) =================
  const CK = new THREE.Group(); CK.position.set(400, 0, 0);
  room(CK, 4.6, 6, TM(P.stripes('#3a3c44', '#33353c', 8), [2, 2]), M('#5a5e68'), 2.8);
  const panel = tbox(4.2, 1.1, 0.7, M('#2a2d34')); panel.position.set(0, 1.25, -1.9); panel.rotation.x = -0.35; CK.add(panel);
  WORLD.warn = [];
  for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), toon({ color: '#ff3a2a', emissive: new THREE.Color('#ff2a1a'), emissiveIntensity: 0 }));
    l.position.set(-1.6 + (i % 7) * 0.5, 1.45 + Math.floor(i / 7) * 0.22, -1.52); l.rotation.x = -0.35; CK.add(l); WORLD.warn.push(l); }
  for (const s of [-1, 1]) { const win = plane(1.8, 0.8, M('#8ab8e8')); win.position.set(s * 1.05, 2.25, -2.55); win.rotation.y = -s * 0.25; CK.add(win);
    const yk = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 14, Math.PI), M('#1b1b1f')); yk.position.set(s * 0.95, 1.15, -1.0); yk.rotation.z = Math.PI; CK.add(yk); }
  add(CK); WORLD.ckLamp = lampAt(400, 2.2, 0.4, 0xff4a3a, 4, 8); WORLD.ckLamp.k = 1;

  // ================= antiga base aérea, hoje circuito (x 500) =================
  const GM = new THREE.Group(); GM.position.set(1500, 0, 0);
  const gr = plane(1400, 1400, TM(P.grass('#6a9a48', 8), [80, 80])); gr.rotation.x = -Math.PI / 2; GM.add(gr);
  const rw = plane(16, 600, TM(runwayTex(), [1, 10])); rw.rotation.x = -Math.PI / 2; rw.position.set(0, 0.02, -200); GM.add(rw);
  // faixa de corrida separada por barreira (pneus empilhados), carros e trailers
  const bar = tbox(0.6, 0.7, 300, TM(P.stripes('#c9373a', '#f4f2ea', 30), [1, 10])); bar.position.set(8.6, 0.35, -120); GM.add(bar);
  const lane = plane(7, 300, TM(asphalt(5), [1, 40])); lane.rotation.x = -Math.PI / 2; lane.position.set(13, 0.02, -120); GM.add(lane);
  WORLD.cars = [];
  for (let i = 0; i < 8; i++) { const C = new THREE.Group(); const col = ['#c9373a', '#2a6ac8', '#e8c45a', '#2a9a5a', '#f4f4f2', '#8a3ac9', '#ff7a2a', '#22252a'][i];
    const b = tbox(1.9, 0.5, 4.0, M(col)); b.position.y = 0.45; C.add(b); const cb = tbox(1.4, 0.45, 1.6, M('#22252a')); cb.position.set(0, 0.9, -0.2); C.add(cb);
    for (const [x, z] of [[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.3], [0.95, -1.3]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.3, 12), M('#1b1b1f')); wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.34, z); C.add(wh); }
    C.userData.k = i; GM.add(C); WORLD.cars.push(C); }
  for (let i = 0; i < 9; i++) { const T = new THREE.Group(); T.position.set(22 + 4 * rnd(i, 2), 0, -20 - i * 14); const tb = tbox(2.6, 2.6, 7, M(['#f4f0e8', '#e8dcc8', '#dce8f0'][i % 3])); tb.position.y = 1.5; T.add(tb);
    const st = tbox(2.62, 0.4, 7.02, M(['#c9373a', '#2a6ac8', '#e8c45a'][i % 3])); st.position.y = 1.6; T.add(st); GM.add(T); }
  for (let i = 0; i < 30; i++) { const tr = new THREE.Mesh(new THREE.SphereGeometry(2 + 2 * rnd(i, 4), 9, 7), M('#3a7a3a')); tr.position.set((rnd(i, 5) > 0.5 ? 1 : -1) * (40 + 80 * rnd(i, 6)), 2, -20 - 400 * rnd(i, 7)); GM.add(tr); }
  const PG = makePlane(); PG.rotation.y = Math.PI / 2; GM.add(PG); WORLD.planeTrack = PG; // nariz para −z (pousa na direção da câmera do fundo)
  add(GM);
};

/** st: air {t} · track {px, pz, h, pitch, fold, gear} · warn 0..1 · cars t */
export const worldAt = (f, st) => {
  const t = st.t || 0;
  // céu: o chão e as nuvens passam por baixo (avião a ~800 km/h, escala reduzida)
  WORLD.airGround.position.x = -((t * 14) % 100);
  WORLD.clouds.forEach((c, i) => { c.position.x = ((c.userData.x0 - t * (30 + 8 * (i % 3)) + 200) % 400 + 400) % 400 - 200; });
  const P0 = WORLD.planeAir; P0.position.y = 0.15 * Math.sin(t * 1.3); P0.rotation.x = 0.02 * Math.sin(t * 0.9); P0.rotation.z = (st.airPitch || 0) + 0.015 * Math.sin(t * 1.1);
  const G = WORLD.planeTrack, tk = st.track || {};
  G.position.set(tk.px ?? 0, tk.h ?? 0, tk.pz ?? -60); G.rotation.set(0, Math.PI / 2, 0); G.rotateZ(tk.pitch || 0); G.rotateX(tk.roll || 0);
  WORLD.setGear(G, tk.gear ?? true, tk.fold || 0);
  WORLD.setGear(WORLD.planeRamp, true, 0);
  const w = st.warn || 0; WORLD.warn.forEach((l, i) => { l.material.emissiveIntensity = w * (0.6 + 0.6 * ((Math.floor(t * 4) + i) % 2)); });
  WORLD.ckLamp.k = 0.4 + 0.6 * w;
  // carros da corrida na faixa ao lado da pista
  const ct = st.carT ?? t; WORLD.cars.forEach((C, i) => { const z = ((ct * 30 + i * 15 + 7 * (i % 2)) % 120 + 120) % 120; C.position.set(12 + (i % 2) * 2.4, 0, 70 - z + (st.carsStop ? 0 : 0)); if (st.carsStop) C.position.z = -30 - i * 6; });
};
