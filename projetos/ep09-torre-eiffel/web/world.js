// world.js — EP09 "O Homem que Vendeu a Torre Eiffel" (Paris, 1925).
// Praça (origem): torre de treliça (centro x 0, z -18; pé dianteiro esquerdo em x -10, z -8), cascalho, árvores, prédios ao fundo,
// mesinha de café (x 9, z 4). Suíte do hotel (x 100): papel de parede, lustre, mesa com toalha, escrivaninha, janela com a torre.
// Estação (x -100): plataforma e trem (WORLD.train, anda em +x). Casa do comprador (x 200): mesa com toalha comprida, quadro da torre.
// Ferro-velho (x -200): montes de sucata. Gráfica nos EUA (x 300): parede de tijolo. Cela de Alcatraz (x -300): grades.
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const glowMat = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });

export const LIGHTS = {
  day: { sun: [-20, 50, 30], sunCol: '#fff4dc', sunI: 2.5, hs: '#b8d0f0', hg: '#8a7a5a', hI: 1.05, top: '#3a86dc', hor: '#d8e6f2', fogN: 80, fogF: 520, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.96], sat: 1.1, gain: 1.0, lift: [0.0, 0.004, 0.01], warm: 0.2, torch: 0, expo: 1.0 },
  suite: { sun: [10, 35, 30], sunCol: '#ffe8c8', sunI: 1.4, hs: '#f0e0c8', hg: '#7a3a2a', hI: 1.3, top: '#a8b4c8', hor: '#e0d0b8', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.05, 0.99, 0.9], sat: 1.08, gain: 1.03, lift: [0.01, 0.005, 0.0], warm: 0.5, torch: 1, expo: 1.0 },
  home: { sun: [10, 35, 30], sunCol: '#ffd8a8', sunI: 1.0, hs: '#c8c0b8', hg: '#4a3a30', hI: 1.0, top: '#4a5a7a', hor: '#8a8aa0', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.0, 0.95, 0.88], sat: 0.98, gain: 0.98, lift: [0.01, 0.0, 0.01], warm: 0.45, torch: 1, expo: 0.98 },
  station: { sun: [30, 45, 30], sunCol: '#f4ecdc', sunI: 1.9, hs: '#c0ccdc', hg: '#6a6458', hI: 1.0, top: '#6a96c8', hor: '#d4dce4', fogN: 60, fogF: 400, sunSize: 0, stars: 0,
    card: [1.0, 0.99, 0.97], sat: 1.04, gain: 1.0, lift: [0.0, 0.004, 0.012], warm: 0.15, torch: 0, expo: 1.0 },
  cell: { sun: [-10, 40, 20], sunCol: '#dfe8f4', sunI: 1.2, hs: '#a8b8d0', hg: '#4a4a54', hI: 1.0, top: '#5a7090', hor: '#a8b4c4', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [0.96, 0.98, 1.03], sat: 0.95, gain: 0.98, lift: [0.0, 0.006, 0.02], warm: 0.0, torch: 0.5, expo: 1.0 },
  print: { sun: [10, 35, 30], sunCol: '#ffe0b0', sunI: 1.1, hs: '#d8c8b0', hg: '#4a3a2a', hI: 1.1, top: '#6a6a7a', hor: '#a89a88', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 0.98, 0.9], sat: 1.04, gain: 1.0, lift: [0.01, 0.004, 0.0], warm: 0.5, torch: 1, expo: 1.0 },
};
const lamps = [];
export const applyLight = (L, center = [0, 0]) => {
  setShadowCenter(center[0], center[1], 30);
  const d = new THREE.Vector3(...L.sun).normalize();
  sun.position.set(center[0] + d.x * 90, d.y * 90, center[1] + d.z * 90); sun.color.set(L.sunCol); sun.intensity = L.sunI;
  hemi.color.set(L.hs); hemi.groundColor.set(L.hg); hemi.intensity = L.hI;
  const u = sky.material.uniforms; u.top.value.set(L.top); u.hor.value.set(L.hor); u.sunDir.value.copy(d); u.sunCol.value.set(L.sunCol); u.sunSize.value = L.sunSize; u.stars.value = L.stars;
  scene.fog.color.set(L.hor); scene.fog.near = L.fogN; scene.fog.far = L.fogF; post.fogCol.set(L.hor);
  cardTint.setRGB(...L.card); post.sat = L.sat; post.gain = L.gain; post.lift.setRGB(...L.lift); post.warm = L.warm; post.exposure = L.expo;
  for (const l of lamps) l.light.intensity = l.base * L.torch;
};
const lampAt = (x, y, z, col = 0xfff0d0, base = 10, dist = 9) => { const l = new THREE.PointLight(col, 0, dist, 1.6); l.position.set(x, y, z); scene.add(l); lamps.push({ light: l, base }); return l; };

// ---------- texturas ----------
const lattice = (base = '#8a5a3a') => { const [c, g] = P.cv(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = P.tint(base, 0.55); g.lineWidth = 9; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(256, i * 128 + 128); g.moveTo(256, i * 128); g.lineTo(0, i * 128 + 128); g.stroke(); }
  g.lineWidth = 12; g.strokeStyle = P.tint(base, 1.2); g.strokeRect(6, 0, 244, 256); g.fillStyle = P.tint(base, 0.6); g.fillRect(0, 124, 256, 8); return c; };
const wallpaper = (a, b, n = 8) => { const [c, g] = P.cv(256, 256); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b;
  for (let i = 0; i < n; i++) g.fillRect(i * 256 / n + 6, 0, 256 / n / 3, 256);
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(i * 256 / n + 256 / n * 0.75, j * 64 + 32, 5, 0, 7); g.fill(); } return c; };
const bricks = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#6a5a52'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { g.fillStyle = P.tint('#a8523a', 0.85 + 0.3 * rnd(r, k)); g.fillRect(k * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26); } return c; };
const facade = (seed) => { const [c, g] = P.cv(256, 256); g.fillStyle = P.tint('#e8dcc4', 0.92 + 0.1 * rnd(seed, 1)); g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { g.fillStyle = '#5a6a80'; g.fillRect(18 + k * 62, 30 + r * 58, 26, 38); g.fillStyle = '#3a3a44'; g.fillRect(14 + k * 62, 66 + r * 58, 34, 4); } return c; };
const towerView = () => { const [c, g] = P.cv(256, 384); const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#6aa0dc'); gr.addColorStop(1, '#dce8f2'); g.fillStyle = gr; g.fillRect(0, 0, 256, 384);
  g.fillStyle = '#9aa8b8'; for (let i = 0; i < 8; i++) g.fillRect(i * 34, 300 - 30 * rnd(i, 2), 30, 100);
  g.fillStyle = '#6a4a3a'; g.beginPath(); g.moveTo(80, 384); g.lineTo(118, 230); g.lineTo(124, 120); g.lineTo(128, 40); g.lineTo(132, 120); g.lineTo(138, 230); g.lineTo(176, 384); g.lineTo(150, 384); g.quadraticCurveTo(128, 330, 106, 384); g.closePath(); g.fill(); return c; };
const framedTower = () => { const [c, g] = P.cv(128, 160); g.fillStyle = '#c9a043'; g.fillRect(0, 0, 128, 160); g.fillStyle = '#efe4cc'; g.fillRect(12, 12, 104, 136);
  g.fillStyle = '#6a4a3a'; g.beginPath(); g.moveTo(34, 140); g.lineTo(58, 80); g.lineTo(64, 26); g.lineTo(70, 80); g.lineTo(94, 140); g.lineTo(80, 140); g.quadraticCurveTo(64, 112, 48, 140); g.closePath(); g.fill(); return c; };

// segmento de pé da torre (prisma quadrado entre dois pontos)
const strut = (a, b, r0, r1, mat, parent) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r1, r0, L, 4, 1); g.rotateY(Math.PI / 4); const m = new THREE.Mesh(g, mat); m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); parent.add(m); return m; };
const tree = (x, z, s = 1) => { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 2.4 * s, 7), M('#6a4a32')); tr.position.set(x, 1.2 * s, z); add(tr);
  const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3 * s, 1), M(['#4a8a3a', '#5a9a44', '#3f7a34'][Math.abs(Math.floor(x * 3 + z)) % 3], { flatShading: true })); c.scale.y = 1.2; c.position.set(x, 3.4 * s, z); add(c); };

export const build = () => {
  // ================= praça da torre =================
  const gt = canvasTex(P.grass('#7aae52', 6)); gt.repeat.set(120, 120);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(260, 64), toon({ map: gt })); ground.rotation.x = -Math.PI / 2; add(ground); ground.castShadow = false;
  const ct = canvasTex(P.cobbles('#c8b89a', 3)); ct.repeat.set(10, 10);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(40, 50), toon({ map: ct })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.01, -10); add(plaza); plaza.castShadow = false;
  const T = new THREE.Group(); T.position.set(0, 0, -18); const LM = TM(lattice(), [1, 4]), LM2 = TM(lattice(), [1, 2]), PM = M('#7a4e34');
  const H = 10; WORLD.rust = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const ped = tbox(3.2, 1.6, 3.2, TM(P.stone('#b8ac98', 4))); ped.position.set(sx * H, 0.8, sz * H); T.add(ped);
    strut([sx * H, 1.4, sz * H], [sx * 5.2, 14, sz * 5.2], 1.6, 1.05, LM, T);
    strut([sx * 5.2, 14.6, sz * 5.2], [sx * 2.4, 30, sz * 2.4], 0.95, 0.6, LM2, T);
  }
  for (let k = 0; k < 4; k++) { const arch = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.32, 6, 24, Math.PI), PM); arch.position.y = 7.2; arch.scale.y = 0.95;
    const ang = k * Math.PI / 2; arch.rotation.y = ang; const off = 7.4; arch.position.x = Math.sin(ang) * off; arch.position.z = Math.cos(ang) * off; T.add(arch); }
  const p1 = tbox(14, 1.4, 14, LM2); p1.position.y = 14.4; T.add(p1); const r1 = tbox(14.6, 0.5, 14.6, PM); r1.position.y = 15.4; T.add(r1);
  const p2 = tbox(6.4, 0.9, 6.4, LM2); p2.position.y = 30.2; T.add(p2);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 2.6, 30, 4, 1), TM(lattice(), [1, 8])); sh.geometry.rotateY(Math.PI / 4); sh.position.y = 45.5; T.add(sh);
  const top = tbox(1.8, 1.6, 1.8, PM); top.position.y = 61; T.add(top); const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 6, 6), M('#5a3a2a')); ant.position.y = 65; T.add(ant);
  add(T); WORLD.tower = [0, 0, -18];
  // ferrugem no pé dianteiro esquerdo (st.rust)
  const RM = M('#b8582a');
  for (let i = 0; i < 16; i++) { const k = 0.06 + 0.5 * rnd(i, 1), x = lerp(-H, -5.2, k), y = lerp(1.4, 14, k), z = lerp(H, 5.2, k), r = new THREE.Mesh(new THREE.SphereGeometry(0.16 + 0.2 * rnd(i, 2), 8, 6), i % 3 ? RM : M('#a8461e'));
    r.scale.set(1.4, 1, 0.12); r.position.set(x + (rnd(i, 3) - 0.3) * 1.6, y + (rnd(i, 4) - 0.5), -18 + z + 1.25); r.visible = false; add(r); WORLD.rust.push(r); }
  WORLD.leg = [-10, 0, -8]; // pé dianteiro esquerdo (pedestal: frente em z -6.4)
  // árvores e prédios
  for (let i = 0; i < 24; i++) { const side = i % 2 ? 1 : -1, z = 14 - i * 3.6; tree(side * (24 + 3 * rnd(i, 7)), z, 1.2); }
  for (let i = 0; i < 26; i++) { const a = -Math.PI * 0.95 + (i / 25) * Math.PI * 0.9, r = 90 + 30 * rnd(i, 1), h = 14 + 8 * rnd(i, 2), w = 16 + 8 * rnd(i, 3);
    if (Math.abs(Math.cos(a) * r) > 62) continue; const b = tbox(w, h, 12, TM(facade(i), [w / 12, h / 12])); b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r - 10); b.rotation.y = -a - Math.PI / 2; add(b);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.75, 6, 4, 1), M('#5a6a80', { flatShading: true })); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.55); roof.position.set(b.position.x, h + 2.6, b.position.z); roof.rotation.y = -a - Math.PI / 2 + Math.PI / 4; add(roof); }
  // poste e banco perto do pé
  const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4, 8), M('#2b3a34')); post1.position.set(-4, 2, -3); add(post1);
  const lmp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), M('#f4efe2')); lmp.position.set(-4, 4.1, -3); add(lmp);
  // café
  const cafe = new THREE.Group(); cafe.position.set(9, 0, 4);
  const ttop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 18), M('#f4efe2')); ttop.position.y = 1.0; cafe.add(ttop);
  const tleg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.25, 1.0, 8), M('#2b2b30')); tleg.position.y = 0.5; cafe.add(tleg);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.12, 10), M('#ffffff')); cup.position.set(0.2, 1.09, 0.15); cafe.add(cup);
  const aw = tbox(5, 0.12, 2.2, TM(P.stripes('#c0302a', '#f4efe2', 10), [1, 1])); aw.position.set(0, 3.2, -1.4); aw.rotation.x = 0.25; cafe.add(aw);
  const cw = tbox(5.4, 3.6, 0.3, TM(facade(40), [0.5, 0.35])); cw.position.set(0, 1.8, -2.6); cafe.add(cw);
  add(cafe); WORLD.cafe = [9, 1.03, 4];

  // ================= suíte do hotel (x 100) =================
  const S = new THREE.Group(); S.position.set(100, 0, 0);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), TM(P.stripes('#8a2a2e', '#9a3236', 12), [4, 4])); carpet.rotation.x = -Math.PI / 2; carpet.position.y = 0.01; S.add(carpet);
  const wall = tbox(14, 4.6, 0.2, TM(wallpaper('#e8d8b0', '#d4b878'), [3, 1])); wall.position.set(0, 2.3, -2.8); S.add(wall);
  const trim = tbox(14, 0.3, 0.26, M('#7a4a2a')); trim.position.set(0, 0.15, -2.68); S.add(trim);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.2), new THREE.MeshBasicMaterial({ map: canvasTex(towerView()), fog: false })); win.position.set(-2.3, 2.2, -2.68); win.userData.nd = 'hide'; S.add(win);
  const wf = tbox(1.8, 0.14, 0.14, M('#f4efe2')); for (const y of [1.08, 3.32]) { const b = wf.clone(); b.position.set(-2.3, y, -2.62); S.add(b); }
  for (const x of [-3.15, -1.45]) { const b = tbox(0.14, 2.4, 0.14, M('#f4efe2')); b.position.set(x, 2.2, -2.62); S.add(b); }
  const cur = tbox(0.5, 3.0, 0.12, M('#7a2430')); for (const x of [-3.5, -1.1]) { const b = cur.clone(); b.position.set(x, 2.1, -2.55); S.add(b); }
  // lustre
  const ch = new THREE.Group(); ch.position.set(0.6, 3.6, -1.0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 20), M('#e2bc5a')); ring.rotation.x = Math.PI / 2; ch.add(ring);
  for (let i = 0; i < 8; i++) { const a = i * 0.785, cb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), glowMat(2.2, 1.9, 1.2)); cb.position.set(0.5 * Math.cos(a), 0.1, 0.5 * Math.sin(a)); cb.userData.nd = 'hide'; ch.add(cb); }
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 4), M('#c9a043')); chain.position.y = 0.6; ch.add(chain); S.add(ch);
  // mesa de reunião com toalha
  const tab = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.82, 24), M('#f6f2ea')); tab.position.set(0.6, 0.41, -1.0); S.add(tab);
  // escrivaninha (carimbo)
  const desk = tbox(1.8, 0.1, 0.9, M('#6a3e24')); desk.position.set(3.4, 0.95, -2.1); S.add(desk);
  for (const [dx, dz] of [[-0.8, -0.35], [0.8, -0.35], [-0.8, 0.35], [0.8, 0.35]]) { const lg = tbox(0.1, 0.9, 0.1, M('#5a3420')); lg.position.set(3.4 + dx, 0.45, -2.1 + dz); S.add(lg); }
  const ink = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 10), M('#2b2730')); ink.position.set(4.0, 1.05, -2.2); S.add(ink);
  // poltronas
  for (const x of [-1.2, 2.5]) { const a = tbox(0.9, 0.5, 0.8, M('#9a2e34')); a.position.set(x, 0.45, -2.1); S.add(a); const bk = tbox(0.9, 0.9, 0.2, M('#9a2e34')); bk.position.set(x, 1.0, -2.45); S.add(bk); }
  add(S); lampAt(100.6, 3.2, -0.6, 0xffd8a0, 7, 8);

  // ================= estação (x -100) =================
  const ST = new THREE.Group(); ST.position.set(-100, 0, 0);
  const plat = tbox(40, 0.6, 4, TM(P.planks('#9a8a74', 8, false, 61), [6, 1])); plat.position.set(0, 0.3, 1.5); ST.add(plat);
  const edge = tbox(40, 0.1, 0.3, M('#e8c45a')); edge.position.set(0, 0.62, -0.35); ST.add(edge);
  for (const z of [-1.9, -3.1]) { const rl = tbox(80, 0.12, 0.12, M('#5a5a66')); rl.position.set(0, 0.06, z); ST.add(rl); }
  for (let i = 0; i < 40; i++) { const sl = tbox(0.3, 0.08, 2.0, M('#5a4030')); sl.position.set(-40 + i * 2, 0.02, -2.5); ST.add(sl); }
  for (let i = 0; i < 5; i++) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4, 8), M('#2b3a34')); col.position.set(-16 + i * 8, 2.6, 3.0); ST.add(col); }
  const canopy = tbox(40, 0.2, 3.2, M('#3a4a44')); canopy.position.set(0, 4.6, 2.4); canopy.rotation.x = -0.12; ST.add(canopy);
  const back = tbox(40, 5, 0.3, TM(bricks(), [10, 1.3])); back.position.set(0, 2.5, 4.2); ST.add(back);
  add(ST);
  // trem (grupo que anda em +x)
  const TR = new THREE.Group(); TR.position.set(-100, 0, -2.5);
  const loco = new THREE.Group(); loco.position.x = 8;
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 4.2, 16), M('#24262c')); boiler.rotation.z = Math.PI / 2; boiler.position.set(0.6, 1.75, 0); loco.add(boiler);
  const cab = tbox(1.8, 2.2, 1.8, M('#2f3a34')); cab.position.set(-2.2, 2.0, 0); loco.add(cab); const cr = tbox(2.2, 0.15, 2.0, M('#1b1d22')); cr.position.set(-2.2, 3.15, 0); loco.add(cr);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 1.0, 10), M('#1b1d22')); stack.position.set(2.0, 2.9, 0); loco.add(stack);
  const front = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 16), M('#c0302a')); front.rotation.z = Math.PI / 2; front.position.set(2.75, 1.75, 0); loco.add(front);
  TR.add(loco); WORLD.wheels = [];
  const car = (x, col) => { const g = new THREE.Group(); g.position.x = x; const body = tbox(5.2, 2.0, 2.0, M(col)); body.position.set(0, 1.9, 0); g.add(body);
    const rf = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 5.4, 16, 1, false, 0, Math.PI), M('#3a3a40')); rf.rotation.z = Math.PI / 2; rf.rotation.x = Math.PI / 2; rf.scale.set(1, 1, 0.35); rf.position.set(0, 2.9, 0); g.add(rf);
    for (let i = 0; i < 4; i++) { const w = tbox(0.7, 0.6, 0.05, glowMat(0.85, 0.8, 0.6)); w.position.set(-1.8 + i * 1.2, 2.3, 1.03); g.add(w); }
    const stripe = tbox(5.22, 0.12, 2.02, M('#e8c45a')); stripe.position.set(0, 1.6, 0); g.add(stripe); return g; };
  TR.add(car(2.4, '#2f5a44')); const last = car(-3.2, '#2f5a44'); TR.add(last);
  const balc = tbox(1.0, 0.12, 2.0, M('#3a3a40')); balc.position.set(-6.3, 0.85, 0); TR.add(balc);
  for (const z of [-0.95, 0.95]) { const rr = tbox(1.0, 0.08, 0.08, M('#c9a043')); rr.position.set(-6.75, 1.75, z); TR.add(rr); }
  const rb = tbox(0.08, 0.08, 2.0, M('#c9a043')); rb.position.set(-6.78, 1.75, 0); TR.add(rb);
  for (let i = 0; i < 6; i++) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.15, 12), M('#c0302a')); wh.rotation.x = Math.PI / 2; wh.position.set(-5 + i * 2.4, 0.45, 1.05); TR.add(wh); WORLD.wheels.push(wh); }
  add(TR); WORLD.train = TR; WORLD.balcony = [-106.4, 0.9, -2.5]; // posição do balcão com o trem parado

  // ================= casa do comprador (x 200) =================
  const Hm = new THREE.Group(); Hm.position.set(200, 0, 0);
  const hf = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), TM(P.planks('#8a6440', 8, false, 71), [3, 3])); hf.rotation.x = -Math.PI / 2; hf.position.y = 0.01; Hm.add(hf);
  const hw = tbox(10, 4.2, 0.2, TM(wallpaper('#9ab08a', '#b8c8a0', 6), [2, 1])); hw.position.set(0, 2.1, -2.6); Hm.add(hw);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), toon({ map: canvasTex(framedTower()) })); pic.position.set(-0.5, 2.55, -2.48); Hm.add(pic); WORLD.homePic = [199.5, 2.55, -2.48];
  const htab = tbox(2.2, 0.82, 1.1, M('#e8dcc4')); htab.position.set(0.3, 0.41, -0.9); Hm.add(htab);
  const htop = tbox(2.3, 0.06, 1.2, M('#d8c8a8')); htop.position.set(0.3, 0.85, -0.9); Hm.add(htop);
  const chair = tbox(0.9, 1.6, 0.15, M('#5a3a26')); chair.position.set(-0.1, 0.8, -1.85); Hm.add(chair);
  const hlamp = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.35, 12, 1, true), M('#c9a043', { side: THREE.DoubleSide })); hlamp.position.set(1.2, 1.55, -1.1); Hm.add(hlamp);
  const hls = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.7, 6), M('#5a4a3a')); hls.position.set(1.2, 1.2, -1.1); Hm.add(hls);
  const hbulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), glowMat(2.2, 1.8, 1.0)); hbulb.position.set(1.2, 1.42, -1.1); hbulb.userData.nd = 'hide'; Hm.add(hbulb);
  add(Hm); lampAt(201.1, 1.6, -0.6, 0xffc888, 6, 6); WORLD.homeTable = [200.3, 0.88, -0.9];

  // ================= ferro-velho (x -200) =================
  const J = new THREE.Group(); J.position.set(-200, 0, 0);
  const jd = new THREE.Mesh(new THREE.CircleGeometry(14, 30), toon({ map: canvasTex(P.cobbles('#8a7a62', 9), [6, 6]) })); jd.rotation.x = -Math.PI / 2; jd.position.y = 0.01; J.add(jd);
  const junkCols = ['#8a5a3a', '#a86a3a', '#6a6a72', '#7a4a34', '#5a5a62', '#b8743a'];
  for (let pile = 0; pile < 5; pile++) { const px = [-4.5, -1.5, 2.5, 5.5, -7][pile], pz = [-4.5, -6, -5, -3.5, -2][pile];
    for (let i = 0; i < 16; i++) { const k = i / 16, mat = M(junkCols[(i + pile) % 6], { flatShading: true });
      const m = i % 3 === 0 ? new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.6, 8), mat) : i % 3 === 1 ? tbox(1.2, 0.3, 0.6, mat) : new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.1, 6, 12), mat);
      m.position.set(px + (rnd(i, pile) - 0.5) * 2.6 * (1 - k), 0.2 + 2.2 * k, pz + (rnd(i, pile + 3) - 0.5) * 1.8 * (1 - k)); m.rotation.set(rnd(i, 1) * 3, rnd(i, 2) * 3, rnd(i, 4) * 3); J.add(m); } }
  for (let i = 0; i < 12; i++) { const pl = tbox(0.15, 2.0, 2.4, M(i % 2 ? '#7a6a5a' : '#6a5a4a')); pl.position.set(-12 + i * 2.2, 1.0, -9); pl.rotation.y = Math.PI / 2; J.add(pl); }
  add(J);

  // ================= gráfica nos EUA (x 300) =================
  const G = new THREE.Group(); G.position.set(300, 0, 0);
  const gf = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), M('#5a5450')); gf.rotation.x = -Math.PI / 2; gf.position.y = 0.01; G.add(gf);
  const gw = tbox(10, 4.2, 0.2, TM(bricks(), [3, 1.3])); gw.position.set(0, 2.1, -2.6); G.add(gw);
  const flag = tbox(1.2, 0.8, 0.05, TM(P.stripes('#c0302a', '#f4efe2', 8), [1, 1])); flag.position.set(1.6, 2.9, -2.45); G.add(flag);
  const fc = tbox(0.5, 0.42, 0.06, M('#2f4a8a')); fc.position.set(1.25, 3.09, -2.42); G.add(fc);
  const bulbG = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glowMat(2.2, 1.8, 1.0)); bulbG.position.set(0, 3.4, -1); bulbG.userData.nd = 'hide'; G.add(bulbG);
  add(G); lampAt(300, 3.2, -0.6, 0xffd090, 6, 7);

  // ================= cela de Alcatraz (x -300) =================
  const C = new THREE.Group(); C.position.set(-300, 0, 0);
  const cf = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), M('#8a8a90')); cf.rotation.x = -Math.PI / 2; cf.position.y = 0.01; C.add(cf);
  const cwall = tbox(8, 4.2, 0.2, TM(P.stone('#9a9aa4', 7), [3, 1.5])); cwall.position.set(0, 2.1, -2.0); C.add(cwall);
  for (const x of [-1.8, 1.8]) { const sw = tbox(0.2, 4.2, 2.4, TM(P.stone('#8a8a94', 8), [1, 1.5])); sw.position.set(x, 2.1, -0.9); C.add(sw); }
  const bunk = tbox(1.9, 0.12, 0.8, M('#5a6a5a')); bunk.position.set(0.6, 0.7, -1.45); C.add(bunk); const mat = tbox(1.8, 0.12, 0.7, M('#d8d0c0')); mat.position.set(0.6, 0.8, -1.45); C.add(mat);
  for (const dx of [-0.85, 2.05 - 0.6]) { const lg = tbox(0.08, 0.7, 0.08, M('#3a3a40')); lg.position.set(dx, 0.35, -1.15); C.add(lg); }
  const cwin = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), glowMat(0.75, 0.85, 1.0)); cwin.position.set(-0.6, 3.1, -1.88); cwin.userData.nd = 'hide'; C.add(cwin);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 5), M('#3a3a40')); b.position.set(-0.8 + i * 0.2, 3.1, -1.86); C.add(b); }
  WORLD.bars = [];
  for (let i = 0; i < 13; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 4.0, 8), M('#3a3a44')); b.position.set(-1.62 + i * 0.27, 2.0, 0.3); C.add(b); }
  for (const y of [0.1, 2.0, 3.9]) { const hb = tbox(3.6, 0.1, 0.08, M('#3a3a44')); hb.position.set(0, y, 0.3); C.add(hb); }
  add(C); lampAt(-300, 3.3, -0.6, 0xe0e8ff, 3, 6); WORLD.bars = [-300, 0, 0.3];
};

/** estado do mundo por quadro: st.rust 0..1, st.train (deslocamento do trem em x) */
export const worldAt = (f, st) => {
  const n = Math.round((st.rust ?? 0) * WORLD.rust.length); WORLD.rust.forEach((r, i) => { r.visible = i < n; });
  const dx = st.train ?? 0; WORLD.train.position.x = -100 + dx; WORLD.wheels.forEach((w) => { w.rotation.y = -dx / 0.42; });
};
