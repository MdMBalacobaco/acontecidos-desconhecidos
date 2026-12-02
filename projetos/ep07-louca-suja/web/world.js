// world.js — EP07 "A Louça Suja que Salvou Milhões" (penicilina, 1928–1945).
// Laboratório (origem): parede do fundo em z = -2,5, bancada (x -3..3, z -1,6, tampo y 0,95) com pilha de louça e placas, pia (x 2,4), lixeira (x -2,3),
// janela para os telhados de Londres. Hospital (x 100). Rua de Oxford (x -100, ao longo de x). Mercado (x 200). Hospital de campanha 1944 (x -200).
// Palco do Nobel (x 300).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const glowMat = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });

export const LIGHTS = {
  lab: { sun: [10, 35, 30], sunCol: '#fff0d0', sunI: 1.7, hs: '#e8e4d0', hg: '#6a5a44', hI: 1.35, top: '#9ab8d8', hor: '#d8dcd0', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.94], sat: 1.08, gain: 1.03, lift: [0.01, 0.01, 0.0], warm: 0.4, torch: 0.6, expo: 1.0 },
  ward: { sun: [10, 35, 30], sunCol: '#f4f8ff', sunI: 1.8, hs: '#eef2f8', hg: '#8a8a80', hI: 1.4, top: '#a8c8e8', hor: '#e8eef4', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.02, 1.01, 0.98], sat: 1.04, gain: 1.03, lift: [0.01, 0.012, 0.015], warm: 0.2, torch: 0.4, expo: 1.0 },
  street: { sun: [24, 50, 34], sunCol: '#fff2dc', sunI: 2.5, hs: '#b8d0f0', hg: '#7a6a5a', hI: 1.05, top: '#3f86d8', hor: '#d8e4f0', fogN: 50, fogF: 360, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.96], sat: 1.12, gain: 1.0, lift: [0.0, 0.005, 0.01], warm: 0.25, torch: 0, expo: 1.0 },
  market: { sun: [30, 50, 24], sunCol: '#fff0c8', sunI: 2.6, hs: '#c0d4f0', hg: '#8a6a4a', hI: 1.05, top: '#3a86dc', hor: '#f0e4c8', fogN: 50, fogF: 360, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.94], sat: 1.14, gain: 1.0, lift: [0.0, 0.0, 0.01], warm: 0.35, torch: 0, expo: 1.0 },
  field: { sun: [20, 40, 30], sunCol: '#fff0d8', sunI: 2.3, hs: '#c8d0c0', hg: '#6a6a4a', hI: 1.05, top: '#6a96c8', hor: '#d8d8c4', fogN: 50, fogF: 340, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.95], sat: 1.04, gain: 1.0, lift: [0.01, 0.01, 0.0], warm: 0.3, torch: 0, expo: 1.0 },
  stage: { sun: [10, 35, 30], sunCol: '#fff0c8', sunI: 1.5, hs: '#e8d8c0', hg: '#4a3a50', hI: 1.2, top: '#2a2a50', hor: '#4a4a70', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.05, 1.0, 0.92], sat: 1.1, gain: 1.04, lift: [0.01, 0.0, 0.02], warm: 0.5, torch: 1.2, expo: 1.0 },
};
const lamps = [];
export const applyLight = (L, center = [0, 0]) => {
  setShadowCenter(center[0], center[1], 18);
  const d = new THREE.Vector3(...L.sun).normalize();
  sun.position.set(center[0] + d.x * 80, d.y * 80, center[1] + d.z * 80); sun.color.set(L.sunCol); sun.intensity = L.sunI;
  hemi.color.set(L.hs); hemi.groundColor.set(L.hg); hemi.intensity = L.hI;
  const u = sky.material.uniforms; u.top.value.set(L.top); u.hor.value.set(L.hor); u.sunDir.value.copy(d); u.sunCol.value.set(L.sunCol); u.sunSize.value = L.sunSize; u.stars.value = L.stars;
  scene.fog.color.set(L.hor); scene.fog.near = L.fogN; scene.fog.far = L.fogF; post.fogCol.set(L.hor);
  cardTint.setRGB(...L.card); post.sat = L.sat; post.gain = L.gain; post.lift.setRGB(...L.lift); post.warm = L.warm; post.exposure = L.expo;
  for (const l of lamps) l.light.intensity = l.base * L.torch;
};
const lampAt = (x, y, z, col = 0xfff0d0, base = 10, dist = 9) => { const l = new THREE.PointLight(col, 0, dist, 1.6); l.position.set(x, y, z); scene.add(l); lamps.push({ light: l, base }); return l; };

// ---------- texturas ----------
const tilesW = (base = '#d8e4d4', line = '#b8c4b4', n = 8) => { const [c, g] = P.cv(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.strokeStyle = line; g.lineWidth = 3;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * 256 / n, 0); g.lineTo(i * 256 / n, 256); g.moveTo(0, i * 256 / n); g.lineTo(256, i * 256 / n); g.stroke(); } return c; };
const checker = (a = '#2b2f3a', b = '#e8e2d0', n = 8) => { const [c, g] = P.cv(256, 256); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 256 / n, j * 256 / n, 256 / n, 256 / n); } return c; };
const brick = (base = '#a8563a', seed = 3, soot = 0.15) => { const [c, g] = P.cv(256, 256); g.fillStyle = '#6a5a4a'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) for (let k = -1; k < 9; k++) { const x = k * 32 + (r % 2) * 16; g.fillStyle = P.tint(base, 0.8 + 0.35 * rnd(seed, r * 20 + k)); g.fillRect(x + 1, r * 16 + 1, 30, 14); }
  g.fillStyle = `rgba(30,26,20,${soot})`; g.fillRect(0, 0, 256, 256); return c; };
const label = (txt, bg = '#f4efe2', fg = '#c9373a', w = 256, h = 128, size = 34) => { const [c, g] = P.cv(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#241726'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  g.fillStyle = fg; g.font = `bold ${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2); return c; };
const awning = (a, b) => { const [c, g] = P.cv(256, 128); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 32, 0, 32, 128); } return c; };
const roofs = () => { const [c, g] = P.cv(512, 256); g.fillStyle = '#c8d8e8'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 12; i++) { const x = i * 46, h = 80 + 60 * rnd(i, 3); g.fillStyle = ['#8a6a5a', '#7a5a4a', '#9a7a64'][i % 3]; g.fillRect(x, 256 - h, 44, h); g.fillStyle = '#4a4450'; g.beginPath(); g.moveTo(x - 4, 256 - h); g.lineTo(x + 22, 226 - h); g.lineTo(x + 48, 256 - h); g.fill();
    g.fillStyle = '#6a4a3a'; g.fillRect(x + 30, 236 - h, 8, 24); } return c; };

const plate = (r = 0.2, col = '#f4f6f8') => new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.85, 0.03, 18), M(col));
const petri = () => { const G = new THREE.Group(); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.025, 20), M('#e8d88a')); G.add(base);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.03, 20), new THREE.MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: 0.35 })); lid.position.y = 0.02; lid.userData.nd = 'hide'; G.add(lid); return G; };
const crate = (txt) => { const G = tbox(0.8, 0.5, 0.55, [M('#8a7448'), M('#8a7448'), M('#9a845a'), M('#8a7448'), TM(label(txt, '#9a845a', '#3a2a1c', 256, 160, 30)), M('#8a7448')]); return G; };

export const build = () => {
  // ================= laboratório (origem) =================
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), TM(checker(), [3, 3])); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 0.5); add(fl); fl.castShadow = false;
  const back = tbox(10, 4.2, 0.2, TM(tilesW('#d8e4d4', '#b8c8b4', 10), [1, 1]), 2.5); back.position.set(0, 2.1, -2.6); add(back);
  for (const s of [-1, 1]) { const side = tbox(0.2, 4.2, 6, TM(tilesW('#d8e4d4', '#b8c8b4', 10), [1, 1]), 2.5); side.position.set(s * 4.4, 2.1, 0.4); add(side); }
  const win = tbox(1.8, 1.3, 0.05, TM(roofs())); win.position.set(-0.6, 2.35, -2.48); win.material = new THREE.MeshBasicMaterial({ map: canvasTex(roofs()), fog: false }); add(win);
  for (const [w, h, x, y] of [[1.95, 0.08, -0.6, 3.0], [1.95, 0.08, -0.6, 1.7], [0.08, 1.38, -1.55, 2.35], [0.08, 1.38, 0.35, 2.35], [0.06, 1.3, -0.6, 2.35]]) { const fr = tbox(w, h, 0.08, M('#f4f2ea')); fr.position.set(x, y, -2.45); add(fr); }
  const top = tbox(6.2, 0.08, 1.0, TM(P.planks('#8a5a34', 6, false, 12), [2, 1])); top.position.set(0, 0.95, -1.95); add(top);
  const body = tbox(6.0, 0.9, 0.9, TM(P.planks('#6a4326', 8, true, 13), [2, 1])); body.position.set(0, 0.45, -1.95); add(body);
  // pilha de louça suja (x 0.6) e placas de Petri
  const pile = new THREE.Group(); pile.position.set(0.7, 0.99, -1.8);
  for (let i = 0; i < 9; i++) { const p = plate(0.24 - 0.008 * i, ['#f4f6f8', '#e8ecf0', '#f0ead8'][i % 3]); p.position.set(0.04 * Math.sin(i * 2.1), 0.035 * i, 0.04 * Math.cos(i * 1.7)); p.rotation.z = 0.05 * Math.sin(i * 3); pile.add(p); }
  for (const [x, z, h] of [[-0.42, 0.1, 0.18], [0.42, 0.12, 0.16], [0.3, -0.25, 0.2]]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, h, 14), M('#f4f2ea')); cup.position.set(x, h / 2, z); pile.add(cup);
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.07, 14), M('#6a5a3a')); tea.rotation.x = -Math.PI / 2; tea.position.set(x, h - 0.02, z); pile.add(tea); }
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.22, 16), M('#8a8f96')); pot.position.set(-0.55, 0.11, -0.2); pile.add(pot);
  add(pile); WORLD.pile = [0.7, 0.99, -1.8];
  WORLD.petris = []; for (let i = 0; i < 10; i++) { const p = petri(); p.position.set(-2.2 + (i % 5) * 0.28, 0.99 + Math.floor(i / 5) * 0.05, -1.75 - 0.18 * Math.floor(i / 5)); add(p); WORLD.petris.push(p); }
  WORLD.loose = []; for (let i = 0; i < 4; i++) { const p = petri(); p.position.set(-0.5 + i * 0.25, 0.99, -1.55); p.rotation.z = 0.05 * i; add(p); WORLD.loose.push(p); }
  // microscópio
  const mic = new THREE.Group(); mic.position.set(-0.9, 0.99, -2.05);
  const mb = tbox(0.3, 0.05, 0.25, M('#2b2f3a')); mic.add(mb); const arm = tbox(0.06, 0.45, 0.08, M('#2b2f3a')); arm.position.set(-0.1, 0.25, -0.05); arm.rotation.z = 0.2; mic.add(arm);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 10), M('#c9ccd2')); tube.position.set(0.0, 0.42, 0.0); tube.rotation.z = -0.3; mic.add(tube); add(mic);
  // frascos na prateleira
  const shelf = tbox(3, 0.06, 0.35, M('#6a4326')); shelf.position.set(1.6, 2.0, -2.35); add(shelf);
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.32 + 0.1 * (i % 3), 10), M(['#7ab0c8', '#c8a44a', '#8ac07a', '#c86a6a'][i % 4], { transparent: true, opacity: 0.85 })); b.position.set(0.4 + i * 0.38, 2.2 + 0.05 * (i % 3), -2.35); add(b); }
  // pia com louça
  const sink = tbox(1.1, 0.9, 0.9, M('#f4f2ea')); sink.position.set(3.4, 0.45, -1.95); add(sink);
  const basin = tbox(0.9, 0.05, 0.7, M('#9aa8b4')); basin.position.set(3.4, 0.92, -1.95); add(basin);
  const tap = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 12, Math.PI), M('#c9ccd2')); tap.position.set(3.4, 1.15, -2.3); add(tap);
  for (let i = 0; i < 6; i++) { const p = plate(0.2); p.position.set(3.35 + 0.05 * Math.sin(i), 0.97 + 0.03 * i, -1.95); p.rotation.x = 0.4 + 0.1 * Math.sin(i * 2); add(p); }
  // lixeira
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.6, 16, 1, true), M('#8a8f96', { side: THREE.DoubleSide })); bin.position.set(-2.4, 0.3, -0.9); add(bin);
  const binB = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), M('#5a5e64')); binB.rotation.x = -Math.PI / 2; binB.position.set(-2.4, 0.02, -0.9); add(binB); WORLD.bin = [-2.4, 0.6, -0.9];
  // cabide com jaleco / porta
  const door = tbox(0.06, 2.2, 1.0, M('#6a4326')); door.position.set(-4.28, 1.1, 1.2); add(door);
  lampAt(0, 3.2, -0.5, 0xffe8c0, 6, 7); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), glowMat(2.2, 2.0, 1.6)); bulb.position.set(0, 3.5, -0.8); bulb.userData.nd = 'hide'; add(bulb);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.7, 4), M('#241726')); cord.position.set(0, 3.95, -0.8); add(cord);

  // ================= hospital (x 100) =================
  const H = new THREE.Group(); H.position.set(100, 0, 0);
  const hf = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), TM(checker('#c8d0d8', '#eef2f4', 8), [3, 3])); hf.rotation.x = -Math.PI / 2; H.add(hf);
  const hw = tbox(10, 4, 0.2, TM(tilesW('#eef2f4', '#d8e0e8', 6), [1, 1]), 2.5); hw.position.set(0, 2, -2.6); H.add(hw);
  const hwin = tbox(1.6, 1.4, 0.05, M('#ffffff')); hwin.material = new THREE.MeshBasicMaterial({ map: canvasTex(roofs()), fog: false }); hwin.position.set(1.5, 2.3, -2.48); H.add(hwin);
  const bed = tbox(2.2, 0.55, 1.1, M('#f6f8fa')); bed.position.set(0, 0.5, -1.4); H.add(bed);
  const blanket = tbox(1.5, 0.12, 1.14, M('#9ab4d0')); blanket.position.set(0.3, 0.83, -1.4); H.add(blanket);
  const head = tbox(0.08, 1.1, 1.1, M('#c9ccd2')); head.position.set(-1.1, 0.75, -1.4); H.add(head);
  const foot = tbox(0.08, 0.8, 1.1, M('#c9ccd2')); foot.position.set(1.1, 0.6, -1.4); H.add(foot);
  for (const [x, z] of [[-1.05, -1.9], [1.05, -1.9], [-1.05, -0.9], [1.05, -0.9]]) { const lg = tbox(0.06, 0.25, 0.06, M('#8a8f96')); lg.position.set(x, 0.12, z); H.add(lg); }
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.9, 6), M('#8a8f96')); stand.position.set(-1.5, 0.95, -1.9); H.add(stand);
  const tbl = tbox(0.5, 0.7, 0.4, M('#e8ecf0')); tbl.position.set(1.6, 0.35, -1.6); H.add(tbl);
  add(H); lampAt(100, 3.2, -0.5, 0xf4f8ff, 6, 8);

  // ================= rua de Oxford (x -100) =================
  const rt = canvasTex(P.cobbles('#a89880', 1)); rt.repeat.set(30, 3);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(80, 10), toon({ map: rt })); road.rotation.x = -Math.PI / 2; road.position.set(-100, 0, 0); add(road); road.castShadow = false;
  for (let i = 0; i < 12; i++) { const x = -136 + i * 6.2, h = 6 + 3 * (i % 3); const b = tbox(6, h, 4, TM(brick(['#b8a07a', '#a8905a', '#c0aa84'][i % 3], i, 0.1), [2, 2]), 1); b.position.set(x, h / 2, -5.5); add(b);
    const r = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2, 4), M('#5a5460', { flatShading: true })); r.rotation.y = Math.PI / 4; r.scale.z = 0.6; r.position.set(x, h + 1, -5.5); add(r);
    for (const wx of [-1.6, 0, 1.6]) for (const wy of [1.8, 4]) { const w = tbox(0.7, 1.1, 0.05, glowMat(0.55, 0.65, 0.75)); w.position.set(x + wx, wy, -3.48); add(w); } }
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 6), M('#c0aa84', { flatShading: true })); spire.position.set(-96, 14, -12); add(spire);
  const tower = tbox(3, 10, 3, TM(brick('#b8a07a', 7, 0.1), [1, 3])); tower.position.set(-96, 5, -12); add(tower);
  for (let i = 0; i < 8; i++) { const x = -128 + i * 8; const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), M('#2b2f34')); pole.position.set(x, 1.6, -2.6); add(pole);
    const lan = tbox(0.3, 0.4, 0.3, M('#3a3e44')); lan.position.set(x, 3.3, -2.6); add(lan); }
  for (let i = 0; i < 10; i++) { const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 1), M('#5a9a4a', { flatShading: true })); tr.position.set(-130 + i * 7, 2.6, 4.5); add(tr);
    const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2, 6), M('#6a4a32')); tk.position.set(-130 + i * 7, 1, 4.5); add(tk); }

  // ================= mercado (x 200) =================
  const mf = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), TM(P.cobbles('#b8a890', 3), [8, 5])); mf.rotation.x = -Math.PI / 2; mf.position.set(200, 0, 0); add(mf); mf.castShadow = false;
  const mw = tbox(20, 5, 0.3, TM(brick('#a8563a', 4, 0.1), [3, 1]), 1); mw.position.set(200, 2.5, -4.5); add(mw);
  WORLD.fruit = [];
  for (const [sx, a, b] of [[-2.6, '#c9373a', '#f4efe2'], [0, '#2f6a9a', '#f4efe2'], [2.6, '#3d8a4a', '#f4efe2']]) { const x = 200 + sx;
    const tab = tbox(2.2, 0.85, 1.0, M('#8a6440')); tab.position.set(x, 0.42, -1.9); add(tab);
    const aw = tbox(2.5, 0.06, 1.4, TM(awning(a, b))); aw.position.set(x, 2.5, -1.8); aw.rotation.x = 0.25; add(aw);
    for (const s of [-1, 1]) { const po = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6), M('#6a4a32')); po.position.set(x + s * 1.15, 1.25, -1.3); add(po); }
    for (let i = 0; i < 12; i++) { const c = ['#e8962a', '#f2c84a', '#7ab04a', '#d9a86a', '#c9373a'][(i + Math.round(sx)) % 5], r = 0.11 + 0.05 * ((i + 1) % 3 === 0);
      const fr = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), M(c)); fr.position.set(x - 0.9 + (i % 6) * 0.36, 0.95 + r, -2.1 + 0.35 * Math.floor(i / 6)); add(fr); } }
  // melões normais no caixote central
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), M('#d9b87a')); m.position.set(199.3 + i * 0.36, 1.12, -1.65); add(m); }

  // ================= hospital de campanha 1944 (x -200) =================
  const ff = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), TM(P.grass('#8a9a5a', 8), [20, 14])); ff.rotation.x = -Math.PI / 2; ff.position.set(-200, 0, 0); add(ff); ff.castShadow = false;
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.4, 2.6, 4, 1), M('#6a7448', { flatShading: true })); t.rotation.y = Math.PI / 4; t.scale.set(1.3, 1, 0.8); t.position.set(-206 + i * 4.2, 1.3, -6); add(t);
    const rc = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), M('#f4f2ea')); rc.position.set(-206 + i * 4.2, 1.2, -4.6); add(rc);
    for (const [w, h] of [[0.5, 0.15], [0.15, 0.5]]) { const cr = tbox(w, h, 0.02, M('#c9373a')); cr.position.set(-206 + i * 4.2, 1.2, -4.58); add(cr); } }
  WORLD.crates = []; for (let i = 0; i < 9; i++) { const c = crate('PENICILLIN'); c.position.set(-202.2 + (i % 3) * 0.84, 0.25 + Math.floor(i / 3) * 0.51, -2.2); add(c); WORLD.crates.push(c); c.userData.baseY = c.position.y; }

  // ================= palco do Nobel (x 300) =================
  const st = tbox(12, 0.6, 6, TM(P.planks('#8a5a34', 10, false, 31), [3, 2])); st.position.set(300, -0.3, 0); add(st);
  const curt = new THREE.Mesh(new THREE.PlaneGeometry(12, 6, 24, 1), toon({ color: '#2a3a7a', side: THREE.DoubleSide })); curt.position.set(300, 3, -2.8); add(curt); WORLD.curtain = curt; curt.userData.base = curt.geometry.attributes.position.array.slice();
  const banner = tbox(3.2, 0.7, 0.05, TM(label('NOBEL 1945', '#e8b53a', '#241726', 512, 112, 60))); banner.position.set(300, 4.1, -2.6); add(banner);
  const pod = tbox(0.8, 1.1, 0.5, M('#6a3e24')); pod.position.set(301.8, 0.55, -1.2); add(pod);
  for (const s of [-1, 1]) { const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.6, 12), M('#e8e2d6')); vase.position.set(300 + s * 3.2, 0.3, -1.8); add(vase);
    for (let k = 0; k < 6; k++) { const fl2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), M(['#f4efe2', '#e8b53a', '#c9373a'][k % 3])); fl2.position.set(300 + s * 3.2 + 0.2 * Math.cos(k), 0.75 + 0.12 * (k % 2), -1.8 + 0.2 * Math.sin(k)); add(fl2); } }
  for (let i = 0; i < 3; i++) lampAt(298.5 + i * 1.5, 3.5, 1.5, 0xffe0b0, 7, 8);
};

/** estado do mundo por quadro */
export const worldAt = (f, st) => {
  const t = f / 30;
  WORLD.loose.forEach((p, i) => { p.visible = st.loose ?? true; });
  WORLD.crates.forEach((c, i) => { const k = clamp((st.crates ?? 9) - i); c.visible = k > 0; c.position.y = c.userData.baseY + (1 - k) * 1.0; });
  const a = WORLD.curtain.geometry.attributes.position, b = WORLD.curtain.userData.base;
  for (let i = 0; i < a.count; i++) a.array[i * 3 + 2] = 0.12 * Math.sin(b[i * 3] * 3 + t * 0.8); a.needsUpdate = true;
};
