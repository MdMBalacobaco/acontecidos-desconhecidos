// world.js — EP08 "A Chuva de Carne" (Kentucky, 1876).
// Fazenda (origem): quintal de terra (raio 5), cabana de troncos (x -5, z -7), caldeirão de sabão (x 1.4, z -2.2), cerca de trilhos
// em zigue-zague (z -10 e x 8), árvores redondas e morros ao fundo. Pedaços de carne no chão (WORLD.chunks, revelados por st.meat).
// Gabinete do cientista (x 100): parede de madeira, mesa com microscópio, prateleira com potes. Galho do urubu (x -100): árvore seca.
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const glowMat = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });

export const LIGHTS = {
  day: { sun: [24, 56, 34], sunCol: '#fff4dc', sunI: 2.6, hs: '#b8d0f0', hg: '#6a8a4a', hI: 1.05, top: '#3a86dc', hor: '#cfe2f2', fogN: 60, fogF: 420, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.96], sat: 1.12, gain: 1.0, lift: [0.0, 0.004, 0.01], warm: 0.25, torch: 0, expo: 1.0 },
  shade: { sun: [24, 56, 34], sunCol: '#e8e4dc', sunI: 1.5, hs: '#a8b8d0', hg: '#5a6a4a', hI: 0.95, top: '#5a86c0', hor: '#c4d0dc', fogN: 60, fogF: 420, sunSize: 0, stars: 0,
    card: [0.94, 0.95, 0.98], sat: 1.0, gain: 0.96, lift: [0.0, 0.004, 0.015], warm: 0.1, torch: 0, expo: 0.98 },
  study: { sun: [10, 35, 30], sunCol: '#ffe8c8', sunI: 1.5, hs: '#e8dcc8', hg: '#6a4a3a', hI: 1.3, top: '#a8b4c8', hor: '#d8ccb8', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 0.99, 0.92], sat: 1.06, gain: 1.03, lift: [0.01, 0.005, 0.0], warm: 0.45, torch: 0.8, expo: 1.0 },
};
const lamps = [];
export const applyLight = (L, center = [0, 0]) => {
  setShadowCenter(center[0], center[1], 24);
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
const dirt = (base = '#8a6a44', seed = 3) => { const [c, g] = P.cv(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = P.tint(base, 0.82 + 0.32 * rnd(seed, i)); g.fillRect(rnd(seed, i + 1) * 256, rnd(seed, i + 2) * 256, 2 + 4 * rnd(seed, i + 3), 2 + 3 * rnd(seed, i + 4)); } return c; };
const logs = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#7a5434'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#8a6240' : '#704c2e'; g.fillRect(0, i * 32, 256, 28);
  g.fillStyle = 'rgba(40,24,12,0.5)'; g.fillRect(0, i * 32 + 27, 256, 5); } return c; };
const books = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#4a2e1c'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) { let x = 6; while (x < 250) { const w = 8 + 10 * rnd(r, x), h = 40 + 14 * rnd(x, r); g.fillStyle = ['#7a2430', '#2f4a6a', '#3d5f3a', '#8a6a3a', '#5a3a5a'][Math.floor(rnd(x, r + 3) * 5)];
    g.fillRect(x, r * 64 + 60 - h, w, h); g.fillStyle = 'rgba(255,230,160,0.4)'; g.fillRect(x + 2, r * 64 + 66 - h, w - 4, 3); x += w + 2; } g.fillStyle = '#2b1a10'; g.fillRect(0, r * 64 + 58, 256, 6); } return c; };

const tree = (x, z, s = 1) => { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 2.4 * s, 7), M('#6a4a32')); tr.position.set(x, 1.2 * s, z); add(tr);
  const cols = ['#4a8a3a', '#5a9a44', '#3f7a34', '#6aa84e'];
  for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry((1.3 - 0.2 * k) * s, 1), M(cols[(k + Math.floor(x)) & 3], { flatShading: true }));
    c.position.set(x + (k - 1) * 0.7 * s, (2.9 + 0.5 * (k % 2)) * s, z + 0.2 * (k - 1) * s); add(c); } };
const railFence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.2)), ang = Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i < n; i++) { const a = [lerp(x0, x1, i / n), lerp(z0, z1, i / n)], b = [lerp(x0, x1, (i + 1) / n), lerp(z0, z1, (i + 1) / n)], off = (i % 2 ? 0.35 : -0.35);
    const nx = -Math.sin(ang) * off, nz = Math.cos(ang) * off;
    for (let k = 0; k < 4; k++) { const r = tbox(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.5, 0.1, 0.1, M(k % 2 ? '#8a6440' : '#7a5636'));
      r.position.set((a[0] + b[0]) / 2 + nx * 0.5, 0.22 + k * 0.28, (a[1] + b[1]) / 2 + nz * 0.5); r.rotation.y = -ang + (i % 2 ? 0.28 : -0.28); add(r); } } };

export const build = () => {
  // ================= fazenda =================
  const gt = canvasTex(P.grass('#7aae52', 6)); gt.repeat.set(110, 110);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(220, 64), toon({ map: gt })); ground.rotation.x = -Math.PI / 2; add(ground); ground.castShadow = false;
  const dt = canvasTex(dirt('#9a7a52', 3)); dt.repeat.set(3, 3);
  const yard = new THREE.Mesh(new THREE.CircleGeometry(5.5, 40), toon({ map: dt })); yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.01, -1.5); add(yard); yard.castShadow = false;
  // morros
  for (let i = 0; i < 12; i++) { const x = -260 + i * 46, r = 40 + 25 * rnd(i, 3), m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10), M(['#5f9a4a', '#6aa452', '#548c42'][i % 3]));
    m.scale.y = 0.35; m.position.set(x, -4, -150 - 50 * rnd(i, 5)); add(m); }
  // árvores
  for (let i = 0; i < 46; i++) { const a = rnd(i, 1) * Math.PI * 2, r = 16 + 60 * rnd(i, 2), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > -12 && Math.abs(x) < 16) continue; if (Math.hypot(x + 100, z) < 12 || Math.hypot(x - 100, z) < 12) continue; tree(x, z, 1.1 + 0.6 * rnd(i, 3)); }
  // cabana
  const cab = new THREE.Group(); cab.position.set(-5, 0, -7.5);
  const cw = tbox(5, 2.6, 3.6, TM(logs(), [1.5, 1])); cw.position.y = 1.3; cab.add(cw);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.6, 1.6, 4, 1), M('#5a4436', { flatShading: true })); roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.82); roof.position.y = 3.4; cab.add(roof);
  const door = tbox(0.9, 1.8, 0.06, M('#4a3020')); door.position.set(0.9, 0.9, 1.82); cab.add(door);
  const win = tbox(0.8, 0.7, 0.06, glowMat(0.6, 0.72, 0.8)); win.position.set(-1.2, 1.6, 1.82); cab.add(win);
  const chim = tbox(0.6, 2, 0.6, TM(P.stone('#8a8274', 3))); chim.position.set(-2, 3.4, -0.5); cab.add(chim);
  const porch = tbox(5.4, 0.12, 1.2, TM(P.planks('#9a7448', 6, false, 41), [2, 1])); porch.position.set(0, 0.12, 2.4); cab.add(porch);
  add(cab);
  // lenha e poço
  for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.1, 8), M(i % 2 ? '#8a6440' : '#7a5636')); l.rotation.z = Math.PI / 2; l.position.set(-1.6, 0.13 + 0.24 * Math.floor(i / 4), -6.6 + 0.26 * (i % 4)); add(l); }
  const well = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.8, 14), TM(P.stone('#8a8274', 5), [2, 1])); well.position.set(-6.5, 0.4, -1); add(well);
  for (const s of [-1, 1]) { const po = tbox(0.1, 1.6, 0.1, M('#6a4a32')); po.position.set(-6.5 + s * 0.6, 1.2, -1); add(po); }
  const wr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.0, 0.5, 4), M('#5a4436', { flatShading: true })); wr.rotation.y = Math.PI / 4; wr.position.set(-6.5, 2.2, -1); add(wr);
  // caldeirão de sabão
  const K = new THREE.Group(); K.position.set(1.4, 0, -2.2);
  for (let i = 0; i < 3; i++) { const a = i * 2.094, leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.7, 6), M('#5a3e28')); leg.position.set(Math.cos(a) * 0.45, 0.78, Math.sin(a) * 0.45); leg.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); K.add(leg); }
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), M('#2b2a30', { side: THREE.DoubleSide })); pot.position.y = 0.72; K.add(pot);
  const soap = new THREE.Mesh(new THREE.CircleGeometry(0.4, 18), M('#d8c890')); soap.rotation.x = -Math.PI / 2; soap.position.y = 0.92; K.add(soap); WORLD.soap = soap;
  for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 6), M('#5a3e28')); l.rotation.z = Math.PI / 2; l.rotation.y = i * 0.8; l.position.set(0, 0.08, 0); K.add(l); }
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 7), glowMat(2.4, 1.2, 0.3)); fire.position.y = 0.26; fire.userData.nd = 'hide'; K.add(fire); WORLD.fire = fire;
  add(K); lampAt(1.4, 0.5, -2.2, 0xffa040, 2, 3); WORLD.kettle = [1.4, 0.92, -2.2];
  // cerca
  railFence(-14, -11, 14, -11); railFence(8.5, -11, 8.5, 7);
  // carne no chão
  WORLD.chunks = [];
  const meatM = M('#c9474a'), fatM = M('#f0d8c8');
  for (let i = 0; i < 70; i++) { const a = rnd(i, 11) * Math.PI * 2, r = 0.6 + 7.5 * Math.sqrt(rnd(i, 12)), x = Math.cos(a) * r, z = -1.5 + Math.sin(a) * r * 0.8;
    if (Math.hypot(x - 1.4, z + 2.2) < 0.7) continue;
    const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09 + 0.05 * rnd(i, 13), 0), meatM); m.scale.set(1.3, 0.45, 1); g.add(m);
    const ft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.025), fatM); ft.position.set(0, 0.045, 0); ft.rotation.y = rnd(i, 14) * 3; g.add(ft);
    g.position.set(x, 0.04, z); g.rotation.y = rnd(i, 15) * 6; g.visible = false; add(g); WORLD.chunks.push(g); }
  // carne na cerca e no telhado
  for (let i = 0; i < 12; i++) { const g = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), meatM); g.scale.set(1.3, 0.5, 1); g.position.set(-12 + i * 2.1, 1.08, -11 + (i % 2 ? 0.2 : -0.2)); g.visible = false; add(g); WORLD.chunks.push(g); }

  // ================= gabinete do cientista (x 100) =================
  const S = new THREE.Group(); S.position.set(100, 0, 0);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), TM(P.planks('#8a6440', 8, false, 51), [3, 3])); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; S.add(fl);
  const wall = tbox(10, 4.2, 0.2, TM(P.planks('#7a5434', 10, true, 52), [2, 1])); wall.position.set(0, 2.1, -2.7); S.add(wall);
  const bc = tbox(2.4, 3.0, 0.5, [M('#4a2e1c'), M('#4a2e1c'), M('#4a2e1c'), M('#4a2e1c'), TM(books()), M('#4a2e1c')]); bc.position.set(-2.4, 1.5, -2.35); S.add(bc);
  const desk = tbox(2.6, 0.1, 1.0, M('#6a3e24')); desk.position.set(0.6, 0.95, -1.7); S.add(desk);
  for (const [dx, dz] of [[-1.2, -0.4], [1.2, -0.4], [-1.2, 0.4], [1.2, 0.4]]) { const lg = tbox(0.1, 0.9, 0.1, M('#5a3420')); lg.position.set(0.6 + dx, 0.45, -1.7 + dz); S.add(lg); }
  const mic = new THREE.Group(); mic.position.set(1.0, 1.0, -1.75); mic.scale.setScalar(1.7);
  const mb = tbox(0.32, 0.05, 0.26, M('#3a2e24')); mic.add(mb); const arm = tbox(0.06, 0.5, 0.08, M('#c9a043')); arm.position.set(-0.1, 0.27, -0.05); arm.rotation.z = 0.2; mic.add(arm);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 10), M('#e2bc5a')); tube.position.set(0.0, 0.46, 0.0); tube.rotation.z = -0.3; mic.add(tube); /* microscópio desenhado (2D) no story.js */
  const lampB = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.3, 10), M('#c9a043')); lampB.position.set(-0.4, 1.15, -2.0); S.add(lampB);
  const lampG = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), glowMat(2.0, 1.6, 0.9)); lampG.position.set(-0.4, 1.42, -2.0); lampG.userData.nd = 'hide'; S.add(lampG);
  const shelf = tbox(3.2, 0.08, 0.4, M('#5a3420')); shelf.position.set(1.0, 1.95, -2.45); S.add(shelf);
  WORLD.jars = [];
  for (let i = 0; i < 6; i++) { if (i === 2) continue; const J = new THREE.Group(); J.position.set(-0.2 + i * 0.48, 2.0, -2.45);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.42, 14), M('#cfe6f0', { transparent: true, opacity: 0.55 })); glass.position.y = 0.21; J.add(glass);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 14), M('#8a8f96')); lid.position.y = 0.45; J.add(lid);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 14), M('#e8d8a0', { transparent: true, opacity: 0.6 })); liq.position.y = 0.15; J.add(liq);
    const chunk = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), meatM); chunk.position.y = 0.16; chunk.scale.set(1.3, 0.8, 1); J.add(chunk);
    S.add(J); WORLD.jars.push(J); }
  add(S); lampAt(99.6, 1.6, -1.6, 0xffd090, 6, 6);

  // ================= galho do urubu (x -100) =================
  const T = new THREE.Group(); T.position.set(-100, 0, -1.5);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 3.4, 8), M('#6a5a4a', { flatShading: true })); trunk.position.set(-1.2, 1.7, 0); trunk.rotation.z = 0.08; T.add(trunk);
  const br = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 2.6, 7), M('#6a5a4a', { flatShading: true })); br.rotation.z = Math.PI / 2 - 0.08; br.position.set(0.0, 2.55, 0); T.add(br);
  for (const [x, y, a, l] of [[-1.4, 3.4, 0.5, 1.2], [-1.0, 3.2, -0.6, 1.0], [1.1, 2.75, -0.9, 0.7], [0.6, 2.7, 0.7, 0.6]]) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, l, 5), M('#6a5a4a')); tw.position.set(x, y + l * 0.4, 0); tw.rotation.z = a; T.add(tw); }
  add(T); WORLD.perch = [-100, 2.63, -1.5];
};

/** estado do mundo por quadro: st.meat 0..1 (quanta carne já caiu) */
export const worldAt = (f, st) => {
  const t = f / 30, n = Math.round((st.meat ?? 0) * WORLD.chunks.length);
  WORLD.chunks.forEach((c, i) => { c.visible = i < n; });
  WORLD.fire.scale.set(1 + 0.15 * Math.sin(t * 17), 1 + 0.25 * Math.sin(t * 13), 1);
};
