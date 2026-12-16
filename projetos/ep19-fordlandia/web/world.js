// world.js — EP19 "A cidade da Ford na Amazônia" (Fordlândia, 1928–1945). Tom irônico.
// Cidade americana na beira do rio, cercada de floresta (x 0; casas sobem do chão: WORLD.houses) · seringal com árvores coladas (x 100)
// Guichê de pagamento (x 200) · laboratório da borracha sintética (x 300) · garagem com o carro (x 400).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const base = { sunSize: 0, stars: 0, fogN: 30, fogF: 160 };
export const LIGHTS = {
  day: { ...base, sun: [20, 40, 25], sunCol: '#fff2d0', sunI: 1.7, hs: '#eef4e8', hg: '#4a5a30', hI: 1.2, top: '#5aa0d8', hor: '#d8ecd8', sunSize: 0.02,
    card: [1.02, 1.0, 0.96], sat: 1.08, gain: 1.03, lift: [0.0, 0.004, 0.01], warm: 0.25, torch: 0, expo: 1.0, fogN: 40, fogF: 220 },
  sick: { ...base, sun: [10, 35, 20], sunCol: '#f0e0b0', sunI: 1.3, hs: '#d8d8b8', hg: '#4a4a30', hI: 1.1, top: '#8ab0b8', hor: '#d0d4b8',
    card: [1.0, 0.98, 0.9], sat: 0.9, gain: 1.0, lift: [0.01, 0.006, 0.0], warm: 0.3, torch: 0, expo: 1.0, fogN: 20, fogF: 120 },
  indoor: { ...base, sun: [-10, 35, 30], sunCol: '#fff4e0', sunI: 1.1, hs: '#eae6dc', hg: '#5a4a3a', hI: 1.15, top: '#a8c0d4', hor: '#e8e6dc',
    card: [1.02, 1.0, 0.96], sat: 1.0, gain: 1.02, lift: [0.0, 0.004, 0.01], warm: 0.2, torch: 1, expo: 1.0 },
  lab: { ...base, sun: [10, 35, 30], sunCol: '#e8f4ff', sunI: 1.0, hs: '#dce8f0', hg: '#3a4048', hI: 1.1, top: '#6a7a8a', hor: '#c8d4dc',
    card: [0.98, 1.0, 1.04], sat: 1.0, gain: 1.0, lift: [0.0, 0.004, 0.012], warm: -0.05, torch: 1, expo: 1.0 },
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
const sidingTex = (col) => { const [c, g] = P.cv(128, 128); g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 3;
  for (let y = 8; y < 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } return c; };
const labelTex = (txt, bg = '#f4efe2', fg = '#241726', size = 64) => { const [c, g] = P.cv(512, 128); g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${size}px sans-serif`; g.fillText(txt, 256, 68); return c; };
const tree = (G, x, z, s = 1, leaf = '#2f7a3a') => { const T = new THREE.Group(); T.position.set(x, 0, z);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 3.2 * s, 8), M('#6a5a40')); tr.position.y = 1.6 * s; T.add(tr);
  const cr = new THREE.Mesh(new THREE.SphereGeometry(1.2 * s, 10, 8), M(leaf)); cr.position.y = 3.6 * s; cr.scale.y = 0.8; T.add(cr); G.add(T); return { T, cr }; };

export const build = () => {
  // ================= cidade na Amazônia (x 0) =================
  const AM = new THREE.Group();
  const gr = plane(220, 220, TM(P.grass('#5a8a3a', 6), [24, 24])); gr.rotation.x = -Math.PI / 2; AM.add(gr);
  const road = plane(4, 60, TM(P.cobbles('#b8a888', 5), [1, 14])); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -22); AM.add(road);
  const river = plane(220, 40, M('#6a8a7a')); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.02, -70); AM.add(river);
  WORLD.houses = [];
  const cols = ['#f4f0e8', '#e8e0d0', '#f0e8d8', '#e4ecf0'];
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -3 - i * 7 - (s > 0 ? 3 : 0);
    const H = new THREE.Group(); H.position.set(s * 5.2, 0, z);
    const body = tbox(4, 2.8, 4.5, TM(sidingTex(cols[(i + (s > 0)) % 4]), [2, 1])); body.position.y = 1.4; H.add(body);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.3, 1.4, 4, 1), M(i % 2 ? '#8a3a30' : '#5a6a7a')); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 1.15); roof.position.y = 3.5; H.add(roof);
    const porch = tbox(1.0, 0.12, 4.5, M('#a8885a')); porch.position.set(-s * 2.5, 0.1, 0); H.add(porch);
    for (const dz of [-1.8, 0, 1.8]) { const pc = tbox(0.08, 1.8, 0.08, M('#f4f4f0')); pc.position.set(-s * 2.95, 1.0, dz); H.add(pc); }
    const win = plane(0.9, 0.8, M('#6a8ab0')); win.rotation.y = -s * Math.PI / 2; win.position.set(-s * 2.02, 1.6, 0.8); H.add(win);
    AM.add(H); WORLD.houses.push(H); }
  // duas casas logo atrás do Ford (sobem do chão no quadro 0)
  for (const [x, z, col] of [[-3.0, -5.5, '#f4f0e8'], [3.2, -8.5, '#e4ecf0']]) { const H = new THREE.Group(); H.position.set(x, 0, z);
    const body = tbox(3, 2.6, 3.2, TM(sidingTex(col), [2, 1])); body.position.y = 1.3; H.add(body);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.6, 1.3, 4, 1), M('#8a3a30')); roof.rotation.y = Math.PI / 4; roof.position.y = 3.25; H.add(roof);
    const dr = plane(0.7, 1.3, M('#5a3a2a')); dr.position.set(0, 0.65, 1.61); H.add(dr); const wn = plane(0.7, 0.6, M('#6a8ab0')); wn.position.set(x < 0 ? 0.9 : -0.9, 1.6, 1.61); H.add(wn);
    AM.add(H); WORLD.houses.unshift(H); }
  // caixa d'água e chaminé da fábrica
  const WT = new THREE.Group(); WT.position.set(-9, 0, -26);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const lg = tbox(0.15, 8, 0.15, M('#5a5e64')); lg.position.set(dx, 4, dz); WT.add(lg); }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 2.4, 16), M('#c0c4c8')); tank.position.y = 9.2; WT.add(tank);
  const tl = plane(2.8, 0.7, toon({ map: canvasTex(labelTex('FORD', '#c0c4c8', '#1a3a7a', 90)) })); tl.position.set(0, 9.3, 1.81); WT.add(tl); AM.add(WT); WORLD.houses.push(WT);
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 14, 12), TM(P.stone('#9a5a48', 5), [2, 4])); ch.position.set(9, 7, -34); AM.add(ch);
  // floresta em volta
  for (let i = 0; i < 70; i++) { const a = rnd(i, 1) * Math.PI * 2, r = 16 + 30 * rnd(i, 2); const x = Math.cos(a) * r, z = -20 + Math.sin(a) * r * 0.8; if (Math.abs(x) < 8 && z > -40) continue;
    tree(AM, x, z, 1.2 + 0.8 * rnd(i, 3), ['#2f7a3a', '#3a8a3a', '#2a6a34'][i % 3]); }
  const sign = plane(2.2, 0.6, toon({ map: canvasTex(labelTex('FORDLÂNDIA', '#f4efe2', '#1a3a7a', 72)) })); sign.position.set(-2.6, 2.2, -1.5); sign.rotation.y = 0.25; AM.add(sign);
  for (const dx of [-0.9, 0.9]) { const sp = tbox(0.08, 2.2, 0.08, M('#6a4a30')); sp.position.set(-2.6 + dx * Math.cos(0.25), 1.1, -1.5 - dx * Math.sin(0.25)); AM.add(sp); }
  add(AM);

  // ================= seringal (x 100): fileiras coladas =================
  const SR = new THREE.Group(); SR.position.set(100, 0, 0);
  const sg = plane(80, 80, TM(P.grass('#6a8a3a', 5), [10, 10])); sg.rotation.x = -Math.PI / 2; SR.add(sg);
  WORLD.crowns = [];
  for (let r = 0; r < 10; r++) for (let c = -4; c <= 4; c++) { if (c === 0 && r < 2) continue; const t = tree(SR, c * 1.1 + 0.2 * rnd(r, c), -1.5 - r * 1.3, 0.75, '#3a8a3a'); WORLD.crowns.push(t.cr); }
  add(SR);

  // ================= guichê de pagamento (x 200) =================
  const PG = new THREE.Group(); PG.position.set(200, 0, 0);
  room(PG, 8, 8, TM(P.planks('#8a6a48', 5), [3, 3]), TM(sidingTex('#e8e0cc'), [4, 2]), 3.6);
  const cnt = tbox(3.0, 1.1, 0.6, M('#6a4a2a')); cnt.position.set(0, 0.55, -1.6); PG.add(cnt);
  const grille = tbox(3.0, 1.0, 0.05, M('#9a8a50')); grille.position.set(0, 1.7, -1.35); grille.material.transparent = true; grille.material.opacity = 0.35; PG.add(grille);
  const pl = plane(1.6, 0.4, toon({ map: canvasTex(labelTex('PAGAMENTO', '#e8c45a', '#241726', 72)) })); pl.position.set(0, 3.0, -1.3); PG.add(pl);
  add(PG); lampAt(200, 3.0, 0.6, 0xfff0d8, 5, 9);

  // ================= laboratório (x 300) =================
  const LB = new THREE.Group(); LB.position.set(300, 0, 0);
  room(LB, 8, 8, TM(P.planks('#9a9a94', 5), [3, 3]), TM(sidingTex('#dfe8ec'), [4, 2]), 3.6);
  const bench = tbox(3.4, 0.1, 0.9, M('#3a4048')); bench.position.set(0, 1.0, -1.6); LB.add(bench); const bf = tbox(3.4, 1.0, 0.06, M('#2a3038')); bf.position.set(0, 0.5, -1.15); LB.add(bf);
  for (let i = 0; i < 6; i++) { const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.3, 10), M(['#8ad0ff', '#a8f0a0', '#ffd08a'][i % 3])); fl.position.set(-1.4 + i * 0.5, 1.2, -1.8); LB.add(fl); }
  add(LB); lampAt(300, 3.0, 0.6, 0xe8f4ff, 5, 9);

  // ================= garagem com o carro (x 400) =================
  const GA = new THREE.Group(); GA.position.set(400, 0, 0);
  room(GA, 9, 8, TM(P.stone('#8a8a84', 6), [3, 3]), TM(sidingTex('#c8bca8'), [4, 2]), 3.8);
  const CAR = new THREE.Group(); CAR.position.set(0.5, 0, -1.4);
  const body = tbox(2.6, 0.7, 1.3, M('#1b1a22')); body.position.y = 0.85; CAR.add(body);
  const cab = tbox(1.2, 0.8, 1.2, M('#1b1a22')); cab.position.set(-0.3, 1.6, 0); CAR.add(cab);
  const hood = tbox(0.9, 0.5, 1.0, M('#26252e')); hood.position.set(1.0, 1.35, 0); CAR.add(hood);
  WORLD.wheels = [];
  for (const [x, z] of [[-0.85, 0.7], [0.95, 0.7], [-0.85, -0.7], [0.95, -0.7]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 16), M('#2a2a2a')); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.42, z); CAR.add(wh);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 10), M('#c9a043')); hub.rotation.x = Math.PI / 2; hub.position.set(x, 0.42, z + Math.sign(z) * 0.02); CAR.add(hub); WORLD.wheels.push(wh); }
  GA.add(CAR); add(GA); lampAt(400, 3.2, 0.8, 0xfff0d8, 6, 10);
};

/** st: rise 0..1 (casas sobem do chão), sick 0..1 (copas murcham) */
export const worldAt = (f, st) => {
  const rise = st.rise ?? 1;
  WORLD.houses.forEach((H, i) => { const k = Math.max(0, Math.min(1, rise * 2.2 - i * 0.1)); H.scale.y = Math.max(0.01, k); H.visible = k > 0.01; });
  const sick = st.sick || 0, c = new THREE.Color('#3a8a3a').lerp(new THREE.Color('#9a8a3a'), sick);
  WORLD.crowns.forEach((cr, i) => { cr.material.color.copy(c); cr.scale.set(1 - 0.25 * sick, 0.8 - 0.3 * sick, 1 - 0.25 * sick); });
};
