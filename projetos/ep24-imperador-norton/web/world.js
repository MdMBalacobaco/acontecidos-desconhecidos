// world.js — EP24 "O imperador dos Estados Unidos" (Joshua Norton, São Francisco, 1859–1880). História real.
// Praça de 1859 (x 0) · redação do jornal (x 300) · delegacia e rua (x 500) · quarto pobre (x 700) · Capitólio por fora (x 800) e plenário (x 1000)
// · mapa da baía (x 1200) · ponte suspensa de 1936 (x 1600).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const base = { sunSize: 0, stars: 0, fogN: 40, fogF: 220 };
export const LIGHTS = {
  day: { ...base, sun: [30, 38, 25], sunCol: '#ffe8c0', sunI: 1.75, hs: '#f4ecdc', hg: '#6a5a44', hI: 1.2, top: '#5a98d8', hor: '#f0e2c8', sunSize: 0.02,
    card: [1.03, 1.0, 0.96], sat: 1.1, gain: 1.03, lift: [0.004, 0.004, 0.008], warm: 0.22, torch: 0, expo: 1.0, fogN: 60, fogF: 320 },
  office: { ...base, sun: [-14, 32, 30], sunCol: '#fff0d8', sunI: 1.1, hs: '#efe8dc', hg: '#5a4a3a', hI: 1.15, top: '#c8b8a0', hor: '#e8dcc8',
    card: [1.03, 1.0, 0.95], sat: 1.05, gain: 1.02, lift: [0.01, 0.004, 0.0], warm: 0.3, torch: 1, expo: 1.0 },
  grey: { ...base, sun: [10, 40, 25], sunCol: '#b8bcc4', sunI: 0.8, hs: '#a8aeb8', hg: '#3a3e44', hI: 1.0, top: '#5a606a', hor: '#9aa2aa', sunSize: 0,
    card: [0.95, 0.96, 0.99], sat: 0.6, gain: 0.96, lift: [0.0, 0.004, 0.012], warm: -0.1, torch: 0, expo: 1.0, fogN: 36, fogF: 220 },
  gold: { ...base, sun: [-40, 22, 20], sunCol: '#ffd89a', sunI: 1.9, hs: '#f6e6c8', hg: '#6a5238', hI: 1.15, top: '#e89a58', hor: '#f8dcae', sunSize: 0.05,
    card: [1.05, 1.0, 0.93], sat: 1.15, gain: 1.04, lift: [0.01, 0.004, 0.0], warm: 0.38, torch: 0, expo: 1.0, fogN: 60, fogF: 320 },
  night: { ...base, sun: [10, 40, 25], sunCol: '#9aa8c8', sunI: 0.5, hs: '#8a94b0', hg: '#2a2e3c', hI: 0.9, top: '#2a3250', hor: '#5a6480', sunSize: 0,
    card: [0.92, 0.94, 1.02], sat: 0.55, gain: 0.95, lift: [0.0, 0.004, 0.02], warm: -0.15, torch: 1, expo: 1.0, fogN: 24, fogF: 160 },
  calm: { ...base, sun: [40, 50, 30], sunCol: '#fff6e0', sunI: 1.8, hs: '#f0f6fa', hg: '#4a6a40', hI: 1.25, top: '#3a86d8', hor: '#d8eaf4', sunSize: 0.03,
    card: [1.02, 1.0, 0.97], sat: 1.12, gain: 1.04, lift: [0.0, 0.004, 0.01], warm: 0.2, torch: 0, expo: 1.0, fogN: 90, fogF: 560 },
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
const waterTex = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#3a6a8a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 3;
  for (let i = 0; i < 40; i++) { const x = rnd(i, 4) * 256, y = rnd(i, 5) * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 5, x + 22, y); g.stroke(); } return c; };
const mapTex = () => { const [c, g] = P.cv(1024, 640); g.fillStyle = '#e8d8b0'; g.fillRect(0, 0, 1024, 640); // pergaminho
  g.fillStyle = '#7aaac8'; g.beginPath(); g.moveTo(250, 0); g.bezierCurveTo(330, 160, 330, 300, 420, 400); g.bezierCurveTo(500, 500, 640, 540, 700, 640); g.lineTo(1024, 640); g.lineTo(1024, 0); g.closePath(); g.fill(); // baía
  g.fillStyle = '#9ab870'; g.beginPath(); g.moveTo(0, 0); g.lineTo(250, 0); g.bezierCurveTo(330, 160, 330, 300, 420, 400); g.bezierCurveTo(500, 500, 640, 540, 700, 640); g.lineTo(0, 640); g.closePath(); g.fill(); // lado de SF
  g.fillStyle = '#b8a070'; g.beginPath(); g.moveTo(1024, 90); g.bezierCurveTo(880, 120, 800, 220, 780, 330); g.lineTo(1024, 330); g.closePath(); g.fill(); // lado de Oakland
  g.strokeStyle = '#241726'; g.lineWidth = 8; g.strokeRect(14, 14, 996, 612);
  g.fillStyle = '#241726'; g.textAlign = 'center'; g.font = 'bold 54px sans-serif'; g.fillText('S. FRANCISCO', 260, 480); g.fillText('OAKLAND', 840, 300);
  g.font = 'bold 54px sans-serif'; g.fillStyle = '#2a5a7a'; g.fillText('BAÍA', 560, 120); return c; };
const dashTex = () => { const [c, g] = P.cv(512, 64); g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, 512, 64); g.fillStyle = '#c9373a'; for (let i = 0; i < 16; i++) g.fillRect(i * 32 + 4, 22, 22, 20); return c; };

export const build = () => {
  // ================= praça de 1859 (x 0) =================
  const Z = new THREE.Group();
  const gr = plane(120, 90, TM(P.cobbles('#b9a48a', 3), [60, 45])); gr.rotation.x = -Math.PI / 2; Z.add(gr);
  const row = [[-18, '#b8553f', 7, 8], [-9, '#e3d2a8', 6, 7], [0, '#6a8aa8', 8, 9.5], [10, '#d8a860', 6, 6.5], [19, '#a86a58', 7, 8.5]];
  row.forEach(([x, col, w, h], i) => { const b = tbox(w, h, 5, TM(P.planks(col, 8, false, 10 + i), [3, 3])); b.position.set(x, h / 2, -14); Z.add(b);
    for (let k = 0; k < Math.floor(w / 2.4); k++) for (let r = 0; r < Math.floor(h / 3.2); r++) { const wn = plane(1.2, 1.8, toon({ map: canvasTex(windowTex(i % 2 ? '#9ac0d8' : '#e8d49a')) })); wn.position.set(x - w / 2 + 1.5 + k * 2.4, 2.2 + r * 3.2, -11.45); Z.add(wn); }
    const aw = tbox(w * 0.7, 0.25, 1.4, M(['#c9373a', '#2f6a3a', '#3a5a8a'][i % 3])); aw.position.set(x, 1.7, -11.0); aw.rotation.x = 0.35; Z.add(aw); });
  const plat = tbox(3.2, 0.5, 2.2, TM(P.planks('#a87a48', 5, true, 7), [2, 1])); plat.position.set(0, 0.25, -2.0); Z.add(plat); WORLD.plat = plat;
  const pole = tbox(0.14, 7.5, 0.14, M('#6a4a30')); pole.position.set(-8, 3.75, -7); Z.add(pole);
  const kiosk = tbox(2.6, 2.2, 1.4, TM(P.planks('#c8a068', 6, true, 3), [2, 1])); kiosk.position.set(8.5, 1.1, -6); Z.add(kiosk);
  const kaw = tbox(3.0, 0.2, 1.8, TM(P.stripes('#c9373a', '#f4efe2', 8), [3, 1])); kaw.position.set(8.5, 2.5, -5.6); kaw.rotation.x = 0.3; Z.add(kaw);
  for (const x of [-12, 12]) { const lp = tbox(0.12, 4.2, 0.12, M('#2b2730')); lp.position.set(x, 2.1, -7.5); Z.add(lp); const lb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), M('#ffe8a0', { emissive: '#ffe8a0' })); lb.position.set(x, 4.3, -7.5); Z.add(lb); }
  for (let i = 0; i < 14; i++) { const cr = tbox(0.8, 0.7, 0.8, TM(P.planks('#b88a58', 3, true, 20 + i), [1, 1])); cr.position.set(-16 + i * 2.4, 0.35, 8 + 1.5 * rnd(i, 5)); Z.add(cr); }
  // sacos de arroz (caem sobre o Norton na tomada do arroz)
  WORLD.sacks = []; const sackM = M('#e8dcc0');
  for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), sackM); s.scale.set(1, 0.85, 0.75); s.visible = false; Z.add(s); WORLD.sacks.push(s); }
  add(Z); WORLD.plaza = Z;

  // ================= redação do jornal (x 300) =================
  const O = new THREE.Group(); O.position.set(300, 0, 0);
  room(O, 8, 8, TM(P.planks('#8a6a48', 6, true, 6), [3, 3]), TM(P.stripes('#d8c8a8', '#ccbc98', 10), [3, 1]), 3.6);
  const desk = tbox(2.8, 0.9, 1.1, M('#6a4428')); desk.position.set(0, 0.45, -1.4); O.add(desk);
  const top = tbox(3.0, 0.08, 1.2, M('#4a2e1a')); top.position.set(0, 0.94, -1.4); O.add(top);
  const wn = plane(2.0, 2.0, toon({ map: canvasTex(windowTex('#f6e6b8')) })); wn.position.set(-2.4, 1.9, -2.58); O.add(wn);
  for (const x of [2.6, 3.4]) { const sh = tbox(0.7, 2.4, 0.5, TM(P.planks('#7a5232', 5, true, 9), [1, 2])); sh.position.set(x, 1.2, -2.35); O.add(sh); }
  const sg = plane(2.8, 0.55, toon({ map: canvasTex(labelTex('SF BULLETIN', '#2a2a3a', '#e8c45a', 70)) })); sg.position.set(0, 3.05, -2.55); O.add(sg);
  add(O); lampAt(300, 3.0, 0.6, 0xfff0d8, 5, 9);

  // ================= delegacia (x 500): rua + fachada =================
  const D = new THREE.Group(); D.position.set(500, 0, 0);
  const dg = plane(60, 40, TM(P.cobbles('#a89888', 5), [30, 20])); dg.rotation.x = -Math.PI / 2; D.add(dg);
  const fac = tbox(12, 7, 3, TM(P.planks('#8a8a92', 8, false, 14), [4, 3])); fac.position.set(0, 3.5, -8); D.add(fac);
  const door = tbox(2.2, 3.4, 0.2, M('#2a2018')); door.position.set(0, 1.7, -6.45); D.add(door); WORLD.door = door;
  const psg = plane(4.4, 0.8, toon({ map: canvasTex(labelTex('POLÍCIA', '#1f2a4a', '#f4efe2', 86, 512)) })); psg.position.set(0, 4.3, -6.45); D.add(psg);
  for (const x of [-4.4, 4.4]) { const wb = plane(1.5, 2.0, toon({ map: canvasTex(windowTex('#586070')) })); wb.position.set(x, 2.6, -6.45); D.add(wb); }
  const steps = tbox(3.4, 0.3, 1.2, M('#9a948a')); steps.position.set(0, 0.15, -5.7); D.add(steps);
  add(D);

  // ================= quarto pobre (x 700) =================
  const R = new THREE.Group(); R.position.set(700, 0, 0);
  room(R, 6, 6, TM(P.planks('#6a5038', 6, true, 8), [3, 3]), TM(P.planks('#8a7a62', 6, false, 11), [3, 2]), 3.2);
  const bed = tbox(2.2, 0.5, 1.1, M('#5a4a3a')); bed.position.set(-1.6, 0.25, -1.8); R.add(bed);
  const mat = tbox(2.1, 0.22, 1.0, M('#a89878')); mat.position.set(-1.6, 0.6, -1.8); R.add(mat);
  const tb = tbox(0.9, 0.8, 0.9, M('#6a4a30')); tb.position.set(1.0, 0.4, -1.8); R.add(tb);
  const hook = tbox(0.1, 0.1, 0.4, M('#3a2a20')); hook.position.set(1.8, 2.0, -2.45); R.add(hook);
  const cn = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8), M('#f2e8c8')); cn.position.set(1.0, 0.95, -1.8); R.add(cn);
  const wr = plane(1.1, 1.5, toon({ map: canvasTex(windowTex('#2a3250')) })); wr.position.set(0.2, 1.9, -2.58); R.add(wr);
  add(R); lampAt(701.0, 1.5, -1.5, 0xffd8a0, 4, 7);

  // ================= Capitólio, por fora (x 800) =================
  const C = new THREE.Group(); C.position.set(800, 0, 0);
  const cg = plane(160, 160, TM(P.grass('#7aa060', 4), [30, 30])); cg.rotation.x = -Math.PI / 2; C.add(cg);
  const stone = TM(P.stone('#e0d8c8', 12), [4, 2]);
  for (let i = 0; i < 4; i++) { const st = tbox(34 - i * 2, 0.5, 18 - i * 1.2, stone); st.position.set(0, 0.25 + 0.5 * i, 0); C.add(st); }
  const body = tbox(26, 8, 12, stone); body.position.set(0, 6, -1); C.add(body);
  for (let i = 0; i < 8; i++) { const co = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 8, 12), M('#f2ecde')); co.position.set(-10.5 + i * 3, 6, 5.5); C.add(co); }
  const ped = new THREE.Mesh(new THREE.ConeGeometry(14, 4, 4), M('#e8e0d0')); ped.rotation.y = Math.PI / 4; ped.scale.set(1, 0.5, 0.45); ped.position.set(0, 12.3, 4.6); C.add(ped);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('#f2f0ea')); dome.position.set(0, 10, -1); C.add(dome);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 3, 20), M('#e8e0d0')); drum.position.set(0, 9, -1); C.add(drum);
  const lan = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.4, 2.4, 10), M('#e8e0d0')); lan.position.set(0, 17.2, -1); C.add(lan);
  const fp = tbox(0.1, 3.4, 0.1, M('#6a4a30')); fp.position.set(0, 20, -1); C.add(fp);
  for (let i = 0; i < 24; i++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(1.8, 6, 7), M(['#2f6a3a', '#3a7a42'][i % 2])); tr.position.set(-34 + 3 * i, 3, 20 + 3 * rnd(i, 4)); C.add(tr); }
  add(C);

  // ================= plenário (x 1000) =================
  const H = new THREE.Group(); H.position.set(1000, 0, 0);
  room(H, 14, 9, TM(P.planks('#7a5a3a', 6, true, 15), [5, 3]), TM(P.stripes('#cfc2a2', '#c2b592', 12), [5, 1]), 5.0);
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]) { const bn = tbox(4.6, 0.5, 0.8, M('#5a3a22')); bn.position.set(s * 3.4, 0.25, -0.2 + r * 1.6); H.add(bn); }
  const tribune = tbox(2.0, 1.2, 0.9, M('#4a2e1a')); tribune.position.set(0, 0.6, -2.0); H.add(tribune);
  const hsg = plane(4.4, 0.8, toon({ map: canvasTex(labelTex('CONGRESSO', '#2a3a5a', '#f4efe2', 80)) })); hsg.position.set(0, 3.6, -2.55); H.add(hsg);
  add(H); lampAt(1000, 3.8, 0.4, 0xfff0d8, 5, 12);

  // ================= mapa da baía (x 1200) =================
  const Mp = new THREE.Group(); Mp.position.set(1200, 0, 0);
  const mp = plane(20, 12.5, toon({ map: canvasTex(mapTex()) })); mp.rotation.x = -Math.PI / 2; Mp.add(mp);
  const dash = plane(8.6, 0.6, toon({ map: canvasTex(dashTex()), transparent: true })); dash.rotation.x = -Math.PI / 2; dash.position.set(0.3 + 4.3 - 0.0, 0.02, 0.45); dash.geometry.translate(4.3, 0, 0); dash.position.x = -4.0; Mp.add(dash); WORLD.dash = dash;
  add(Mp);

  // ================= ponte de 1936 (x 1600) =================
  const B = new THREE.Group(); B.position.set(1600, 0, 0);
  const water = plane(1600, 1600, TM(waterTex(), [120, 120])); water.rotation.x = -Math.PI / 2; water.position.y = -18; B.add(water); WORLD.water = water;
  for (const s of [-1, 1]) { const bank = tbox(1400, 22, 2400, TM(P.grass('#6a9a48', 9 + s), [140, 240])); bank.position.set(s * 800, -11.45, 0); B.add(bank);
    const ap = tbox(60, 0.4, 3.6, M('#5e5e62')); ap.position.set(s * 130, -0.2, 0); B.add(ap); }
  const SP = 60, TH = 18; const cy = (x) => { const a = Math.abs(x); return a <= SP ? 2.2 + (TH - 2.2) * (a / SP) ** 2 : TH - (TH - 1.2) * ((a - SP) / 100); };
  for (const s of [-1, 1]) { const T = new THREE.Group(); T.position.set(s * SP, 0, 0);
    for (const z of [-2.2, 2.2]) { const leg = tbox(1.2, TH + 20, 1.2, M('#8a9aa6')); leg.position.set(0, (TH - 20) / 2, z); T.add(leg); }
    for (const y of [TH, TH - 6, 1]) { const cb = tbox(1.0, 1.0, 5.6, M('#8a9aa6')); cb.position.set(0, y, 0); T.add(cb); } B.add(T); }
  for (const z of [-2.0, 2.0]) for (let x = -160; x < 160; x += 2) { const y0 = cy(x), y1 = cy(x + 2), len = Math.hypot(2, y1 - y0); const c = tbox(len, 0.2, 0.2, M('#3a4048')); c.position.set(x + 1, (y0 + y1) / 2, z); c.rotation.z = Math.atan2(y1 - y0, 2); B.add(c); }
  const deck = tbox(320, 0.4, 4.0, M('#5e5e62')); deck.position.set(0, -0.2, 0); B.add(deck);
  const mid = tbox(320, 0.08, 0.1, M('#f2c53a')); mid.position.set(0, 0.03, 0); B.add(mid);
  for (let x = -158; x < 158; x += 3) for (const z of [-2.0, 2.0]) { const h = tbox(0.06, Math.max(0.1, cy(x) - 0.2), 0.06, M('#3a4048')); h.position.set(x, (cy(x) + 0.2) / 2, z); B.add(h); }
  // carro de 1936
  const CAR = new THREE.Group(), body2 = M('#2a4a6a'), dark = M('#1b1b1f');
  const lo = tbox(2.6, 0.5, 1.2, body2); lo.position.y = 0.55; CAR.add(lo); const cab = tbox(1.3, 0.55, 1.1, body2); cab.position.set(-0.15, 1.05, 0); CAR.add(cab);
  for (const [x, z] of [[0.85, 0.62], [-0.85, 0.62], [0.85, -0.62], [-0.85, -0.62]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12), dark); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.28, z); CAR.add(wh); }
  B.add(CAR); WORLD.car = CAR; add(B); WORLD.bridge = B;
};

export const worldAt = (f, st) => {
  const t = st.t || 0;
  WORLD.water.position.x = -((t * 0.6) % 13);
  // sacos de arroz: caem sobre o ponto (0, 0.45, -2) em rajadas
  const sk = st.sacks || 0;
  WORLD.sacks.forEach((s, i) => { const t0 = i * 0.07, k = Math.max(0, Math.min(1, (sk - t0) / 0.3)); s.visible = sk > t0;
    const ang = i * 2.4, rr = 0.15 + 0.3 * (i % 3), y0 = 9 + 2 * (i % 4), yf = 0.5 + 0.55 * Math.floor(i / 3);
    s.position.set(0.6 + Math.cos(ang) * rr, y0 + (yf - y0) * k * k, -0.8 + Math.sin(ang) * 0.35); s.rotation.set(1.2 * (1 - k), ang, 0.5 * (1 - k)); });
  // pontilhado do mapa cresce da esquerda para a direita
  WORLD.dash.scale.x = Math.max(0.001, st.dash ?? 0);
};
export const BRIDGE = { SP: 60, TH: 18 };
export const placeCar = (x, z, color) => { const C = WORLD.car; C.visible = true; C.position.set(x, 0, z); };
