// world.js — EP06 "A Guerra do Porco" (Ilha San Juan, 1859).
// Ilha (origem): campo de grama, cabana do fazendeiro (x -6, z 5), horta de batatas (x -2..5, z -3..1) com cerca, praia em z ≈ -25 e mar além.
// Acampamentos: americano (x 40), inglês (x -40). Campo do impasse (x 70). Navios de guerra no mar (z -45). Banquete (x -40, z 25).
// Convés do almirante (x 170, z 0, no mar). Tribunal do Kaiser (x 100, z 200). Céu do porco (x -170, nuvens).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const glowMat = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });

export const LIGHTS = {
  day: { sun: [24, 56, 34], sunCol: '#fff4dc', sunI: 2.6, hs: '#b8d0f0', hg: '#6a8a4a', hI: 1.05, top: '#3a86dc', hor: '#cfe2f2', fogN: 60, fogF: 460, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.96], sat: 1.12, gain: 1.0, lift: [0.0, 0.004, 0.01], warm: 0.25, torch: 0, expo: 1.0 },
  sea: { sun: [24, 50, 40], sunCol: '#fff0d8', sunI: 2.5, hs: '#c0d8f4', hg: '#4a6a8a', hI: 1.1, top: '#3a7ad0', hor: '#d8e8f4', fogN: 80, fogF: 520, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.97], sat: 1.1, gain: 1.0, lift: [0.0, 0.004, 0.012], warm: 0.2, torch: 0, expo: 1.0 },
  court: { sun: [10, 35, 30], sunCol: '#ffe8c8', sunI: 1.6, hs: '#e8dcc8', hg: '#6a4a3a', hI: 1.3, top: '#a8b4c8', hor: '#d8ccb8', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 0.99, 0.92], sat: 1.06, gain: 1.03, lift: [0.01, 0.005, 0.0], warm: 0.45, torch: 0.7, expo: 1.0 },
  feast: { sun: [-30, 16, 24], sunCol: '#ffc080', sunI: 2.0, hs: '#e0b8c0', hg: '#6a5a3a', hI: 1.05, top: '#5a6ab8', hor: '#f4c090', fogN: 50, fogF: 380, sunSize: 0.5, stars: 0,
    card: [1.06, 0.95, 0.86], sat: 1.12, gain: 1.02, lift: [0.02, 0.0, 0.01], warm: 0.55, torch: 1.0, expo: 1.0 },
  heaven: { sun: [10, 60, 30], sunCol: '#fffaf0', sunI: 2.2, hs: '#fff4fa', hg: '#d8e4f4', hI: 1.5, top: '#9ac4f0', hor: '#fff0e0', fogN: 60, fogF: 400, sunSize: 0, stars: 0,
    card: [1.03, 1.01, 0.98], sat: 1.05, gain: 1.04, lift: [0.02, 0.02, 0.03], warm: 0.2, torch: 0, expo: 1.02 },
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
const usFlag = () => { const [c, g] = P.cv(380, 200); for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f4efe2' : '#c9373a'; g.fillRect(0, i * 200 / 13, 380, 200 / 13 + 1); }
  g.fillStyle = '#2a3a7a'; g.fillRect(0, 0, 160, 108); g.fillStyle = '#f4efe2'; for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(16 + k * 26 + (r % 2) * 8, 14 + r * 20, 5, 0, 7); g.fill(); } return c; };
const ukFlag = () => { const [c, g] = P.cv(380, 200); g.fillStyle = '#2a3a7a'; g.fillRect(0, 0, 380, 200);
  const diag = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(380, 200); g.moveTo(380, 0); g.lineTo(0, 200); g.stroke(); };
  diag(40, '#f4efe2'); diag(13, '#c9373a'); g.fillStyle = '#f4efe2'; g.fillRect(160, 0, 60, 200); g.fillRect(0, 70, 380, 60); g.fillStyle = '#c9373a'; g.fillRect(172, 0, 36, 200); g.fillRect(0, 82, 380, 36); return c; };
const dirt = (base = '#7a5a3a', seed = 3) => { const [c, g] = P.cv(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = P.tint(base, 0.82 + 0.32 * rnd(seed, i)); g.fillRect(rnd(seed, i + 1) * 256, rnd(seed, i + 2) * 256, 2 + 4 * rnd(seed, i + 3), 2 + 3 * rnd(seed, i + 4)); } return c; };
const logs = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#7a5434'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#8a6240' : '#704c2e'; g.fillRect(0, i * 32, 256, 28);
  g.fillStyle = 'rgba(40,24,12,0.5)'; g.fillRect(0, i * 32 + 27, 256, 5); } return c; };
const waves = (base = '#3f86c8') => { const [c, g] = P.cv(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(230,245,255,0.55)'; g.lineWidth = 3;
  for (let i = 0; i < 40; i++) { const x = rnd(4, i) * 256, y = rnd(5, i) * 256; g.beginPath(); g.arc(x, y, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } return c; };
const tentCloth = (col) => { const [c, g] = P.cv(128, 128); g.fillStyle = col; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(80,60,40,0.12)'; g.fillRect(i * 32, 0, 3, 128); } return c; };
const cloth = () => { const [c, g] = P.cv(128, 128); g.fillStyle = '#f6f2e8'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(200,60,60,0.25)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 16, 0, 6, 128); g.fillRect(0, i * 16, 128, 6); } return c; };

const flags = [];
const flagAt = (canvas, x, y, z, w = 2.2, h = 1.2, parent = null) => {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, y + 0.2, 8), M('#e8e2d6')); pole.position.set(x, (y + 0.2) / 2, z);
  const geo = new THREE.PlaneGeometry(w, h, 14, 1); geo.translate(w / 2, 0, 0); const fl = new THREE.Mesh(geo, toon({ map: canvasTex(canvas), side: THREE.DoubleSide }));
  fl.position.set(x + 0.05, y - h / 2, z); fl.userData.base = geo.attributes.position.array.slice(); fl.userData.w = w;
  if (parent) { parent.add(pole); parent.add(fl); } else { add(pole); add(fl); } flags.push(fl); return { pole, fl };
};
const pine = (x, z, s = 1) => { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.22 * s, 1.6 * s, 7), M('#6a4a32')); tr.position.set(x, 0.8 * s, z); add(tr);
  for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry((1.6 - 0.4 * k) * s, (2.2 - 0.3 * k) * s, 7), M(['#2f6a44', '#3a7a4e', '#468a58'][k], { flatShading: true })); c.position.set(x, (1.9 + 1.2 * k) * s, z); add(c); } };
/** navio de guerra de madeira (proa para +x), origem na linha d'água */
const warship = (scale = 1) => {
  const G = new THREE.Group(), hull = new THREE.Group(); G.add(hull); G.scale.setScalar(scale);
  const black = M('#2b2730'), white = M('#f1ece0');
  const h = tbox(14, 2.4, 3.6, black); h.position.set(0, 0.6, 0); hull.add(h);
  const stripe = tbox(14.05, 0.5, 3.65, white); stripe.position.set(0, 0.9, 0); hull.add(stripe);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const port = tbox(0.45, 0.32, 0.05, M('#1b1512')); port.position.set(-5.2 + i * 1.45, 0.9, s * 1.84); hull.add(port);
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.5, 8), M('#3a3a40')); gun.rotation.x = Math.PI / 2; gun.position.set(-5.2 + i * 1.45, 0.9, s * 2.05); hull.add(gun); }
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.2, 4), black); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.scale.set(1, 1, 0.68); bow.position.set(8.5, 0.75, 0); hull.add(bow);
  const sprit = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5, 6), M('#6a4a32')); sprit.rotation.z = -1.2; sprit.position.set(10.5, 2.4, 0); hull.add(sprit);
  const deck = tbox(13.6, 0.1, 3.4, TM(P.planks('#b08a5a', 6, false, 71), [3, 1])); deck.position.set(0, 1.82, 0); hull.add(deck);
  const sails = [];
  for (const [mx, mh] of [[-4, 11], [0.5, 13], [5, 11]]) { const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, mh, 8), M('#6a4a32')); mast.position.set(mx, 1.8 + mh / 2, 0); hull.add(mast);
    for (const [y, w] of [[0.42, 1], [0.7, 0.8]]) { const g = new THREE.PlaneGeometry(4.2 * w, 3.0 * w, 6, 4), sm = new THREE.Mesh(g, toon({ color: '#f6f2e6', side: THREE.DoubleSide }));
      sm.rotation.y = Math.PI / 2; sm.position.set(mx + 0.2, 1.8 + mh * y, 0); sm.userData.base = g.attributes.position.array.slice(); hull.add(sm); sails.push(sm);
      const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.6 * w, 6), M('#6a4a32')); yard.rotation.x = Math.PI / 2; yard.position.set(mx, 1.8 + mh * y + 1.5 * w, 0); hull.add(yard); } }
  const fl = flagAt(ukFlag(), -6.6, 7, 0, 1.6, 0.9, hull);
  return { G, hull, sails };
};
/** canhão de campanha com rodas (boca para +x) */
const cannon = () => { const G = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 1.7, 12), M('#3a3c44')); barrel.rotation.z = -Math.PI / 2 + 0.12; barrel.position.set(0.25, 0.75, 0); G.add(barrel);
  const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 6, 12), M('#2b2d33')); muzzle.rotation.y = Math.PI / 2; muzzle.position.set(1.08, 0.85, 0); G.add(muzzle);
  const car = tbox(1.3, 0.22, 0.4, M('#6a4a32')); car.position.set(-0.4, 0.45, 0); car.rotation.z = 0.35; G.add(car);
  for (const s of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.08, 14), M('#7a5434')); wh.rotation.x = Math.PI / 2; wh.position.set(0.05, 0.48, s * 0.3); G.add(wh);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 8), M('#3a3c44')); hub.rotation.x = Math.PI / 2; hub.position.set(0.05, 0.48, s * 0.33); G.add(hub); }
  return G; };
const tent = (x, z, col, s = 1) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.5 * s, 1.8 * s, 4, 1), TM(tentCloth(col))); t.rotation.y = Math.PI / 4; t.scale.set(1.3, 1, 0.8); t.position.set(x, 0.9 * s, z); add(t);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.5 * s, 0.9 * s), M('#3a2e22')); door.position.set(x, 0.45 * s, z + 0.86 * s); add(door); };

export const build = () => {
  // ================= ilha =================
  const gt = canvasTex(P.grass('#7aae52', 6)); gt.repeat.set(70, 70);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(125, 64), toon({ map: gt })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 100); add(ground); ground.castShadow = false;
  const sand = new THREE.Mesh(new THREE.CircleGeometry(129, 64), M('#e8d4a0')); sand.rotation.x = -Math.PI / 2; sand.position.set(0, -0.12, 100); add(sand); sand.castShadow = false;
  WORLD.seaTex = canvasTex(waves()); WORLD.seaTex.repeat.set(120, 120);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), toon({ map: WORLD.seaTex })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.3, 0); sea.userData.nd = 'water'; add(sea); sea.castShadow = false;
  // montanhas nevadas ao longe (continente)
  for (let i = 0; i < 9; i++) { const x = -260 + i * 65, h = 40 + 30 * rnd(i, 3); const m = new THREE.Mesh(new THREE.ConeGeometry(40 + 15 * rnd(i, 4), h, 7), M(['#5a7a8a', '#6a8a9a', '#58788a'][i % 3], { flatShading: true }));
    m.position.set(x, h / 2 - 1, -330 - 40 * rnd(i, 5)); add(m);
    const snow = new THREE.Mesh(new THREE.ConeGeometry((40 + 15 * rnd(i, 4)) * 0.28, h * 0.28, 7), M('#f4f6f8', { flatShading: true })); snow.position.set(x, h - 1 - h * 0.14, -330 - 40 * rnd(i, 5)); add(snow); }
  // pinheiros
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r = 70 + 40 * rnd(i, 1); const x = Math.cos(a) * r * 1.0, z = 100 + Math.sin(a) * r; if (z < 10 || Math.hypot(x + 40, z - 25) < 16 || (z < 32 && Math.abs(x + 4) < 16)) continue; pine(x, z, 1.4 + 0.8 * rnd(i, 2)); }
  for (let i = 0; i < 14; i++) { const x = -22 - i * 3.2 + rnd(i, 7) * 2; if (x < -30 && x > -52) continue; pine(x, 14 + rnd(i, 8) * 8, 1.2 + 0.5 * rnd(i, 9)); }
  for (let i = 0; i < 10; i++) pine(14 + i * 3.4 + rnd(i, 5) * 2, 16 + rnd(i, 6) * 8, 1.2 + 0.5 * rnd(i, 4));

  // cabana do fazendeiro
  const cab = new THREE.Group(); cab.position.set(-6, 0, 5);
  const cw = tbox(5, 2.6, 3.6, TM(logs(), [1.5, 1])); cw.position.y = 1.3; cab.add(cw);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.6, 1.6, 4, 1), M('#5a4436', { flatShading: true })); roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.82); roof.position.y = 3.4; cab.add(roof);
  const door = tbox(0.9, 1.8, 0.06, M('#4a3020')); door.position.set(0.8, 0.9, -1.82); cab.add(door);
  const win = tbox(0.8, 0.7, 0.06, glowMat(0.6, 0.72, 0.8)); win.position.set(-1.2, 1.6, -1.82); cab.add(win);
  const chim = tbox(0.6, 2, 0.6, TM(P.stone('#8a8274', 3))); chim.position.set(-2, 3.4, 0.5); cab.add(chim);
  add(cab); WORLD.cabinWin = [-7.2, 1.6, 3.1];
  // horta de batatas
  const dt = canvasTex(dirt('#7a5a3a', 3)); dt.repeat.set(4, 4);
  const plot = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), toon({ map: dt })); plot.rotation.x = -Math.PI / 2; plot.position.set(1.5, 0.01, -1); add(plot); plot.castShadow = false;
  WORLD.leaves = [];
  for (let r = 0; r < 4; r++) { const z = -3 + r * 1.2; const mound = tbox(8.4, 0.22, 0.55, toon({ map: dt })); mound.position.set(1.5, 0.11, z); add(mound);
    for (let k = 0; k < 9; k++) { const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17 + 0.05 * rnd(r, k), 0), M(['#4a8a3a', '#5a9a44', '#3f7a34'][k % 3], { flatShading: true }));
      leaf.position.set(-2.4 + k * 0.98 + 0.2 * rnd(k, r + 3), 0.3, z); leaf.scale.y = 0.8; add(leaf); WORLD.leaves.push(leaf); } }
  // cerca de troncos
  for (const [x0, z0, x1, z1] of [[-3.5, -4, 6.5, -4], [6.5, -4, 6.5, 1.8], [-3.5, -4, -3.5, 1.8]]) { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.6);
    for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); const p0 = tbox(0.14, 1.1, 0.14, M('#6a4a32')); p0.position.set(x, 0.55, z); add(p0); }
    for (const y of [0.45, 0.9]) { const L = Math.hypot(x1 - x0, z1 - z0), rail = tbox(L, 0.09, 0.09, M('#8a6440')); rail.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); rail.rotation.y = -Math.atan2(z1 - z0, x1 - x0); add(rail); } }
  // espantalho de bandeira: bandeiras dos dois lados da ilha (A1)
  WORLD.flagUS = flagAt(usFlag(), 2, 4.2, 3.2, 2.2, 1.2); WORLD.flagUK = flagAt(ukFlag(), -10, 4.2, 3.2, 2.2, 1.2);

  // ================= acampamentos =================
  for (let i = 0; i < 6; i++) tent(34 + (i % 3) * 3.6, 8 + Math.floor(i / 3) * 3.4, '#f1ece0');
  flagAt(usFlag(), 38, 5.5, 4.5, 2.4, 1.3);
  for (let i = 0; i < 6; i++) tent(-46 + (i % 3) * 3.6, 8 + Math.floor(i / 3) * 3.4, '#f1e4d0');
  flagAt(ukFlag(), -42, 5.5, 4.5, 2.4, 1.3);
  // canhões do impasse (aparecem por quadro)
  WORLD.cannons = []; for (let i = 0; i < 6; i++) { const c = cannon(); add(c); WORLD.cannons.push(c); c.visible = false; }
  // navios de guerra
  WORLD.ships = [0, 1, 2].map((i) => { const s = warship(1); add(s.G); s.G.position.set(-20 + i * 26, -0.3, -48 - i * 6); return s; });

  // ================= banquete (x -40, z 25) =================
  const fe = new THREE.Group(); fe.position.set(-40, 0, 25);
  const tbl = tbox(9, 0.08, 1.3, TM(cloth(), [3, 1])); tbl.position.set(0, 0.82, 0); fe.add(tbl);
  const skirt = tbox(9, 0.5, 1.3, M('#f6f2e8')); skirt.position.set(0, 0.55, 0); fe.add(skirt);
  for (let i = 0; i < 9; i++) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.03, 14), M('#f4f6f8')); pl.position.set(-4 + i, 0.88, 0.25); fe.add(pl);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.18, 10), M('#c9a043')); cup.position.set(-3.6 + i, 0.95, -0.15); fe.add(cup); }
  for (const [x, c] of [[-2.5, '#e8a83a'], [0, '#c9373a'], [2.5, '#7aa84e']]) { const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(c)); bowl.position.set(x, 0.86, 0); fe.add(bowl); }
  const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.4, 16), M('#f4d8e0')); cake.position.set(1.2, 1.06, 0); fe.add(cake);
  for (let i = 0; i < 10; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), glowMat(2.2, 1.7, 0.8)); b.position.set(-4.5 + i, 3.0 + 0.25 * Math.sin(i * 1.3), -1.2); b.userData.nd = 'hide'; fe.add(b); }
  for (const s of [-1, 1]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6), M('#6a4a32')); pole.position.set(s * 5, 1.6, -1.2); fe.add(pole); }
  add(fe); lampAt(-40, 2.6, 25.5, 0xffc880, 9, 10); lampAt(-43, 2.6, 25.5, 0xffc880, 6, 8); lampAt(-37, 2.6, 25.5, 0xffc880, 6, 8);
  flagAt(usFlag(), -45.4, 3.6, 23.6, 1.4, 0.8); flagAt(ukFlag(), -34.6, 3.6, 23.6, 1.4, 0.8);

  // ================= convés do almirante (x 170) =================
  const dk = new THREE.Group(); dk.position.set(170, 0, 0);
  const dfl = tbox(10, 0.3, 6, TM(P.planks('#b08a5a', 8, false, 72), [3, 2])); dfl.position.y = -0.15; dk.add(dfl);
  const side = tbox(10, 1.6, 0.4, M('#2b2730')); side.position.set(0, -0.5, 2.9); dk.add(side);
  const rail = tbox(10, 0.12, 0.2, M('#8a6440')); rail.position.set(0, 1.0, -2.6); dk.add(rail);
  for (let i = 0; i < 11; i++) { const p0 = tbox(0.08, 1.0, 0.08, M('#8a6440')); p0.position.set(-5 + i, 0.5, -2.6); dk.add(p0); }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 14, 10), M('#6a4a32')); mast.position.set(-2.2, 7, -1.2); dk.add(mast);
  for (let i = 0; i < 6; i++) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 8, 4), M('#d9c8a0')); rope.position.set(-2.2 + (i - 2.5) * 0.25, 4, -2.3); rope.rotation.x = 0.25; dk.add(rope); }
  for (const x of [1.5, 3.5]) { const c = cannon(); c.position.set(x, 0, -2.0); c.rotation.y = Math.PI / 2; dk.add(c); }
  add(dk);
  const far = warship(1); add(far.G); far.G.position.set(160, -0.3, -40); far.G.rotation.y = 0.3; WORLD.farShip = far;

  // ================= tribunal do Kaiser (x 100, z 200) =================
  const ct = new THREE.Group(); ct.position.set(100, 0, 200);
  const wall = tbox(12, 6, 0.3, TM(P.planks('#5a3420', 10, true, 81), [1, 1]), 2); wall.position.set(0, 3, -3); ct.add(wall);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), M('#7a2a30')); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; ct.add(fl);
  const drape = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 5, 10, 1), toon({ color: '#a8323e', side: THREE.DoubleSide })); drape.position.set(0, 3.2, -2.8); ct.add(drape);
  const eagleTex = (() => { const [c, g] = P.cv(256, 256); g.fillStyle = '#e8b53a'; g.beginPath(); g.arc(128, 100, 34, 0, 7); g.fill();
    g.beginPath(); g.moveTo(128, 120); g.lineTo(30, 70); g.lineTo(60, 150); g.lineTo(128, 170); g.lineTo(196, 150); g.lineTo(226, 70); g.closePath(); g.fill(); g.fillRect(110, 160, 36, 60); return c; })();
  const eagle = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), toon({ map: canvasTex(eagleTex), transparent: true, alphaTest: 0.5 })); eagle.position.set(0, 4.2, -2.7); ct.add(eagle);
  const bench = tbox(3.6, 1.15, 1.0, TM(P.planks('#6a3e24', 6, true, 82), [1, 1])); bench.position.set(0, 0.58, -0.7); ct.add(bench);
  const top = tbox(3.8, 0.1, 1.15, M('#4a2a18')); top.position.set(0, 1.18, -0.7); ct.add(top);
  const block = tbox(0.36, 0.1, 0.26, M('#4a2a18')); block.position.set(0.7, 1.28, -0.5); ct.add(block); WORLD.block = block;
  for (const s of [-1, 1]) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 6, 14), M('#d8ccb0')); col.position.set(s * 3.6, 3, -2.6); ct.add(col); }
  add(ct); lampAt(100, 3.5, 199, 0xffe0a0, 8, 9);

  // ================= céu do porco (x -170) =================
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M('#f6f8fc')); floor.rotation.x = -Math.PI / 2; floor.position.set(-170, -0.15, -10); add(floor); floor.castShadow = false;
  WORLD.clouds = [];
  for (let i = 0; i < 46; i++) { const a = rnd(i, 1) * Math.PI * 2, r = 1.5 + 12 * rnd(i, 2); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + 1.6 * rnd(i, 3), 3), M('#ffffff', { flatShading: false }));
    c.position.set(-170 + Math.cos(a) * r * 1.4, -0.6 + 0.5 * rnd(i, 4), Math.sin(a) * r - 4); c.scale.y = 0.55; add(c); WORLD.clouds.push(c); }
  for (let i = 0; i < 10; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2.5 + 2 * rnd(i, 7), 1), M('#fff6fa')); c.position.set(-185 + i * 3.5, 3 + 4 * rnd(i, 8), -16 - 6 * rnd(i, 9)); c.scale.y = 0.5; add(c); }
};

/** estado do mundo por quadro */
export const worldAt = (f, st) => {
  const t = f / 30;
  WORLD.seaTex.offset.set(t * 0.01, t * 0.02);
  for (const fl of flags) { const a = fl.geometry.attributes.position, b = fl.userData.base, w = fl.userData.w;
    for (let i = 0; i < a.count; i++) { const x = b[i * 3]; a.array[i * 3 + 2] = 0.12 * (x / w) * Math.sin(x * 3.2 - t * 7) * w; } a.needsUpdate = true; }
  WORLD.flagUS.fl.visible = WORLD.flagUS.pole.visible = st.flagUS ?? true; WORLD.flagUK.fl.visible = WORLD.flagUK.pole.visible = st.flagUK ?? true;
  const fu = st.flagUSk ?? 1, fk = st.flagUKk ?? 1; WORLD.flagUS.pole.scale.y = Math.max(0.01, fu); WORLD.flagUS.pole.position.y = 2.2 * fu; WORLD.flagUS.fl.position.y = 4.2 * fu - 0.6; WORLD.flagUS.fl.scale.setScalar(Math.max(0.01, fu));
  WORLD.flagUK.pole.scale.y = Math.max(0.01, fk); WORLD.flagUK.pole.position.y = 2.2 * fk; WORLD.flagUK.fl.position.y = 4.2 * fk - 0.6; WORLD.flagUK.fl.scale.setScalar(Math.max(0.01, fk));
  WORLD.ships.forEach((s, i) => { const x = st.ships ? st.ships[i] : null; s.G.visible = x != null; if (x == null) return; s.G.position.x = x; s.hull.rotation.x = 0.03 * Math.sin(t * 1.3 + i); s.hull.position.y = 0.1 * Math.sin(t * 1.7 + i);
    for (const sm of s.sails) { const a = sm.geometry.attributes.position, b = sm.userData.base; for (let k = 0; k < a.count; k++) { const x2 = b[k * 3], y2 = b[k * 3 + 1]; a.array[k * 3 + 2] = 0.35 * (1 - (x2 / 2.1) ** 2) * (0.8 + 0.2 * Math.sin(t * 2 + y2)); } a.needsUpdate = true; } });
  WORLD.farShip.hull.rotation.x = 0.03 * Math.sin(t * 1.3);
  WORLD.cannons.forEach((c, i) => { const p = st.cannons && st.cannons[i]; c.visible = !!p; if (!p) return; c.position.set(p[0], p[3] || 0, p[1]); c.rotation.y = p[2] || 0; });
  WORLD.block.scale.y = 1;
  WORLD.clouds.forEach((c, i) => { c.position.y = -0.6 + 0.5 * rnd(i, 4) + 0.08 * Math.sin(t * 0.8 + i); });
};
