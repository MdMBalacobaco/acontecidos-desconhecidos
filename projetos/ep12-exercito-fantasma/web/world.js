// world.js — EP12 "O exército fantasma" (Europa, 1944).
// Campo (origem): pasto verde, sebes, árvores, neblina leve. Tanques de borracha (WORLD.fake[i], inflam com st.inflate[i]) em fila em z 0,
// tanques de verdade (WORLD.real, grupo que avança em x) e o caminhão de alto-falantes (x 12). Trincheira alemã (x -100): sacos de areia.
// Barraca do rádio (x 100). Cerimônia (x 200): cortina, bandeira e púlpito. Mapa da Europa (x 300, parede com mapa).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const glowMat = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });

export const LIGHTS = {
  field: { sun: [30, 50, 40], sunCol: '#fff0d6', sunI: 2.4, hs: '#c0d4ea', hg: '#7a8a52', hI: 1.05, top: '#5a90d0', hor: '#dfe8ee', fogN: 50, fogF: 380, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.95], sat: 1.06, gain: 1.0, lift: [0.0, 0.006, 0.012], warm: 0.2, torch: 0, expo: 1.0 },
  dawn: { sun: [-30, 16, 20], sunCol: '#ffc890', sunI: 1.9, hs: '#c8b8c8', hg: '#5a5a40', hI: 1.0, top: '#6a7aa8', hor: '#f0c8a0', fogN: 30, fogF: 260, sunSize: 0, stars: 0,
    card: [1.04, 0.97, 0.92], sat: 1.04, gain: 1.0, lift: [0.01, 0.0, 0.01], warm: 0.45, torch: 0, expo: 1.0 },
  tent: { sun: [10, 35, 30], sunCol: '#ffe0b0', sunI: 1.1, hs: '#d8d0a8', hg: '#4a4a30', hI: 1.1, top: '#7a8060', hor: '#b8b090', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 0.99, 0.9], sat: 1.04, gain: 1.0, lift: [0.01, 0.004, 0.0], warm: 0.5, torch: 1, expo: 1.0 },
  hall: { sun: [10, 35, 30], sunCol: '#fff0d8', sunI: 1.5, hs: '#e8e0d0', hg: '#5a3a3a', hI: 1.2, top: '#9aa8c0', hor: '#e0d8c8', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 1.0, 0.95], sat: 1.1, gain: 1.03, lift: [0.0, 0.004, 0.01], warm: 0.35, torch: 1, expo: 1.0 },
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

const star = () => { const [c, g] = P.cv(128, 128); g.fillStyle = '#f4f6f0'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 24 : 58; g.lineTo(64 + r * Math.cos(a), 64 + r * Math.sin(a)); } g.fill(); return c; };
const mapTex = () => { const [c, g] = P.cv(512, 384); g.fillStyle = '#9ac0dc'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#e8dcb0';
  g.beginPath(); g.moveTo(60, 384); g.lineTo(40, 250); g.lineTo(120, 200); g.lineTo(150, 120); g.lineTo(240, 90); g.lineTo(330, 60); g.lineTo(460, 70); g.lineTo(512, 120); g.lineTo(512, 384); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(90, 120); g.lineTo(130, 40); g.lineTo(160, 80); g.lineTo(120, 150); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(90,70,50,0.5)'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(150 + i * 40, 384); g.lineTo(170 + i * 35, 100 + 20 * Math.sin(i)); g.stroke(); } return c; };
const curtain = () => { const [c, g] = P.cv(256, 256); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#8a1c26' : '#a8243a'; g.fillRect(i * 16, 0, 16, 256); } return c; };
const canvasTent = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#8a8a5a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(60,60,30,0.4)'; g.lineWidth = 3; for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } return c; };

/** tanque: real (aço, arestas) ou de borracha (formas gordinhas, costuras) */
const tank = (x, z, real, ry = 0) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  const col = real ? '#4a5232' : '#6a7a44', mat = M(col), dark = M(real ? '#2b2f20' : '#4a5a30');
  if (real) { const hull = tbox(5.4, 1.3, 2.9, mat); hull.position.y = 1.15; g.add(hull); const tur = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.9, 10), mat); tur.position.set(-0.3, 2.25, 0); g.add(tur);
    for (const sz of [-1.5, 1.5]) { const tr = tbox(5.8, 0.9, 0.7, dark); tr.position.set(0, 0.45, sz); g.add(tr); } }
  else { const hull = new THREE.Mesh(new THREE.CapsuleGeometry(1.25, 3.0, 6, 14), mat); hull.rotation.z = Math.PI / 2; hull.scale.set(0.95, 1, 1.15); hull.position.y = 1.25; g.add(hull);
    const tur = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 10), mat); tur.scale.y = 0.62; tur.position.set(-0.3, 2.3, 0); g.add(tur);
    for (const sz of [-1.45, 1.45]) { const tr = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 4.6, 6, 10), dark); tr.rotation.z = Math.PI / 2; tr.position.set(0, 0.45, sz); g.add(tr); }
    const seam = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.04, 6, 24), M('#4a5a30')); seam.rotation.y = Math.PI / 2; seam.position.y = 1.25; g.add(seam); }
  const gun = new THREE.Mesh(new THREE.CylinderGeometry(real ? 0.11 : 0.18, real ? 0.13 : 0.2, 3.0, 8), real ? dark : mat); gun.rotation.z = Math.PI / 2; gun.position.set(1.6, 2.3, 0); g.add(gun);
  const st = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), toon({ map: canvasTex(star()), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })); st.position.set(0, 1.4, 1.75); g.add(st);
  add(g); return g; };

export const build = () => {
  // ================= campo (origem) =================
  const gt = canvasTex(P.grass('#7aa452', 6)); gt.repeat.set(100, 100);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 64), toon({ map: gt })); ground.rotation.x = -Math.PI / 2; add(ground); ground.castShadow = false;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(4, 200), M('#a89070')); road.rotation.x = -Math.PI / 2; road.rotation.z = 0.3; road.position.set(-8, 0.01, -20); add(road); road.castShadow = false;
  for (let i = 0; i < 30; i++) { const hx = -60 + i * 4, hz = -30 + 6 * Math.sin(i * 0.6); const h = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 1), M(i % 2 ? '#4a7a34' : '#557f3a', { flatShading: true })); h.scale.set(1.4, 0.8, 1); h.position.set(hx, 1.0, hz); add(h); }
  for (let i = 0; i < 14; i++) { const x = -50 + i * 8 + 3 * rnd(i, 1), z = -40 - 10 * rnd(i, 2); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 3, 6), M('#5a4030')); tr.position.set(x, 1.5, z); add(tr);
    const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), M(i % 2 ? '#3f6a30' : '#4a7a38', { flatShading: true })); cr.position.set(x, 4.2, z); add(cr); }
  // tanques de borracha (fila) e de verdade
  WORLD.fake = []; for (let i = 0; i < 5; i++) WORLD.fake.push(tank(-12 + i * 6, -2 - (i % 2) * 2.5, false, 0.15));
  WORLD.hero = tank(30, 0, false, 0.15); WORLD.fake.forEach((g) => (g.userData.base = g.position.clone()));
  const R = new THREE.Group(); for (let i = 0; i < 4; i++) { const t = tank(0, 0, true, Math.PI); scene.remove(t); t.position.set(i * 7, 0, (i % 2) * 3); R.add(t); } R.position.set(60, 0, -24); add(R); WORLD.real = R;
  // caminhão de alto-falantes
  const TK = new THREE.Group(); TK.position.set(14, 0, 6); TK.rotation.y = -0.4;
  const bed = tbox(4.2, 1.6, 2.2, M('#5a6a3a')); bed.position.set(-0.6, 1.4, 0); TK.add(bed); const cab = tbox(1.6, 1.6, 2.1, M('#5a6a3a')); cab.position.set(2.2, 1.5, 0); TK.add(cab);
  const ws = tbox(0.05, 0.6, 1.6, M('#8ab0c8')); ws.position.set(3.02, 1.8, 0); TK.add(ws);
  for (const [x, z] of [[-1.8, -1.1], [0.6, -1.1], [2.2, -1.1], [-1.8, 1.1], [0.6, 1.1], [2.2, 1.1]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 12), M('#1b1d22')); w.rotation.x = Math.PI / 2; w.position.set(x, 0.45, z); TK.add(w); }
  WORLD.horns = []; for (const z of [-0.6, 0.6]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.12, 1.4, 14, 1, true), M('#c9ccd4', { side: THREE.DoubleSide })); h.rotation.z = Math.PI / 2; h.position.set(-1.2, 2.9, z); TK.add(h); WORLD.horns.push(h); }
  add(TK); WORLD.truck = [14, 0, 6];
  // barraca dos artistas (no campo, x -24)
  const AT = new THREE.Group(); AT.position.set(-24, 0, 4);
  const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 5, 3.6, 4, 1, true), TM(canvasTent(), [2, 1], { side: THREE.DoubleSide })); tent.rotation.y = Math.PI / 4; tent.position.set(0, 1.8, -3.5); AT.add(tent);
  const easel = tbox(0.1, 2.0, 0.1, M('#7a5a3a')); easel.position.set(1.2, 1.0, -0.8); easel.rotation.z = 0.12; AT.add(easel);
  add(AT);

  // ================= trincheira alemã (x -100) =================
  const GT = new THREE.Group(); GT.position.set(-100, 0, 0);
  const gg = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), toon({ map: canvasTex(P.grass('#8a9a5a', 9), [20, 14]) })); gg.rotation.x = -Math.PI / 2; gg.position.y = 0.01; GT.add(gg);
  for (let i = 0; i < 14; i++) { const sb = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 4, 8), M(i % 2 ? '#b8a478' : '#a8946a')); sb.rotation.z = Math.PI / 2; sb.position.set(-3 + (i % 7) * 0.9, 0.25 + Math.floor(i / 7) * 0.42, 1.2); GT.add(sb); }
  for (let i = 0; i < 10; i++) { const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), M('#4a6a34', { flatShading: true })); tr.position.set(-14 + i * 3.2, 3, -9 - 2 * rnd(i, 3)); GT.add(tr); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 2.4, 6), M('#5a4030')); tk.position.set(-14 + i * 3.2, 1.2, -9 - 2 * rnd(i, 3)); GT.add(tk); }
  add(GT);

  // ================= barraca do rádio (x 100) =================
  const RT = new THREE.Group(); RT.position.set(100, 0, 0);
  const rf = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), M('#6a5a40')); rf.rotation.x = -Math.PI / 2; rf.position.y = 0.01; RT.add(rf);
  const rw = tbox(10, 4, 0.2, TM(canvasTent(), [3, 1])); rw.position.set(0, 2, -2.4); RT.add(rw);
  const tab = tbox(2.2, 0.08, 1.0, M('#7a5a3a')); tab.position.set(0.6, 0.9, -1.4); RT.add(tab); for (const dx of [-1, 1]) for (const dz of [-0.4, 0.4]) { const l = tbox(0.08, 0.9, 0.08, M('#5a4030')); l.position.set(0.6 + dx, 0.45, -1.4 + dz); RT.add(l); }
  const radio = tbox(1.0, 0.6, 0.5, M('#4a5232')); radio.position.set(1.0, 1.24, -1.5); RT.add(radio);
  WORLD.dials = []; for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 10), M('#e8e0c8')); d.rotation.x = Math.PI / 2; d.position.set(0.7 + i * 0.3, 1.24, -1.24); RT.add(d); }
  const lt = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glowMat(2.4, 0.6, 0.4)); lt.position.set(1.4, 1.42, -1.24); lt.userData.nd = 'hide'; RT.add(lt); WORLD.rlight = lt;
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 4), M('#2b2c32')); ant.position.set(1.4, 2.2, -1.6); RT.add(ant);
  const map = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), toon({ map: canvasTex(mapTex()) })); map.position.set(-1.6, 2.4, -2.28); RT.add(map);
  add(RT); lampAt(100.6, 3, -0.6, 0xffd8a0, 6, 7);

  // ================= cerimônia (x 200) =================
  const CH = new THREE.Group(); CH.position.set(200, 0, 0);
  const hf = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), M('#4a2a2a')); hf.rotation.x = -Math.PI / 2; hf.position.y = 0.01; CH.add(hf);
  const cw = tbox(14, 6, 0.2, TM(curtain(), [3, 1])); cw.position.set(0, 3, -3); CH.add(cw);
  const pod = tbox(1.0, 1.2, 0.6, M('#6a3a24')); pod.position.set(-1.6, 0.6, -1.6); CH.add(pod);
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), M('#c9a043')); seal.position.set(-1.6, 0.8, -1.29); CH.add(seal);
  const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), M('#c9a043')); fp.position.set(2.6, 1.7, -2.4); CH.add(fp);
  const fl = tbox(1.6, 1.0, 0.03, TM(P.stripes('#c0302a', '#f4efe2', 8), [1, 1])); fl.position.set(3.42, 2.9, -2.4); CH.add(fl); const fc = tbox(0.65, 0.55, 0.04, M('#2f4a8a')); fc.position.set(2.95, 3.12, -2.38); CH.add(fc);
  add(CH); lampAt(200, 3.4, 0, 0xfff0d8, 7, 9);
};

/** estado por quadro: st.inflate (0..1 para o tanque-herói), st.row (0..1 para a fila), st.real (x da coluna de verdade), st.horn (0..1 pulsa), st.t */
export const worldAt = (f, st) => {
  const t = st.t ?? f / 30;
  const inf = (g, k, seed) => { const w = k < 1 ? 0.06 * Math.sin(t * 22 + seed) * k : 0.02 * Math.sin(t * 3 + seed); const ky = Math.max(0.04, k); g.scale.set(0.7 + 0.3 * k + w, ky + w, 0.75 + 0.25 * k - w); g.visible = true; };
  inf(WORLD.hero, st.inflate ?? 1, 0);
  WORLD.fake.forEach((g, i) => { const k = st.row == null ? 1 : clamp(st.row * 1.6 - i * 0.15); inf(g, k, i + 1); g.visible = st.showRow ?? true; });
  WORLD.hero.visible = st.showHero ?? true;
  WORLD.real.position.x = st.real ?? 60;
  const h = st.horn ?? 0; WORLD.horns.forEach((m, i) => { const s = 1 + 0.12 * h * Math.abs(Math.sin(t * 18 + i)); m.scale.set(s, 1, s); });
  WORLD.rlight.visible = Math.sin(t * 12) > 0;
};
