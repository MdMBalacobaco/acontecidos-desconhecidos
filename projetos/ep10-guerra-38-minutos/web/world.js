// world.js — EP10 "A guerra de 38 minutos" (Zanzibar, 1896) + a sua pizza (rua de hoje, à noite).
// Porto (origem): palácio branco de varandas (frente em z -4, centro x 0), torre do relógio (x 13), bandeira vermelha no telhado
// (WORLD.flag), coqueiros, areia e o mar em +z com 3 navios ingleses (z ≈ 46, costado virado pro palácio).
// Rua de hoje (x -100): asfalto ao longo de z, prédios com janelas acesas, postes que passam (WORLD.street rola em z).
// Sala do trono (x 100). Consulado da Alemanha (x 200). Convés do navio (x -200).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const glowMat = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });

export const LIGHTS = {
  day: { sun: [30, 55, 40], sunCol: '#fff2d6', sunI: 2.6, hs: '#bcd6f2', hg: '#a8946a', hI: 1.05, top: '#2f86e0', hor: '#d6ecf6', fogN: 90, fogF: 600, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.95], sat: 1.12, gain: 1.0, lift: [0.0, 0.004, 0.01], warm: 0.25, torch: 0, expo: 1.0 },
  night: { sun: [-20, 40, 30], sunCol: '#9ab0e0', sunI: 0.9, hs: '#4a5a8a', hg: '#2a2630', hI: 0.9, top: '#0e1430', hor: '#2a3460', fogN: 40, fogF: 260, sunSize: 0, stars: 1,
    card: [1.0, 0.98, 1.02], sat: 1.1, gain: 1.04, lift: [0.0, 0.0, 0.03], warm: 0.1, torch: 1, expo: 1.05 },
  throne: { sun: [10, 35, 30], sunCol: '#ffe6c0', sunI: 1.5, hs: '#f0e0c8', hg: '#7a3a2a', hI: 1.25, top: '#a8b4c8', hor: '#e8d8bc', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.05, 0.99, 0.92], sat: 1.1, gain: 1.03, lift: [0.01, 0.005, 0.0], warm: 0.45, torch: 1, expo: 1.0 },
  fire: { sun: [30, 40, 40], sunCol: '#ffc890', sunI: 2.2, hs: '#e8b890', hg: '#6a4a3a', hI: 1.0, top: '#7a6a7a', hor: '#e8b48a', fogN: 70, fogF: 420, sunSize: 0, stars: 0,
    card: [1.06, 0.97, 0.9], sat: 1.1, gain: 1.0, lift: [0.02, 0.0, 0.0], warm: 0.5, torch: 1, expo: 1.0 },
  ruin: { sun: [30, 35, 40], sunCol: '#e8d8c8', sunI: 1.5, hs: '#a8b0bc', hg: '#5a5048', hI: 1.0, top: '#7a8494', hor: '#b8b4b0', fogN: 50, fogF: 300, sunSize: 0, stars: 0,
    card: [0.98, 0.97, 0.96], sat: 0.85, gain: 0.97, lift: [0.01, 0.01, 0.015], warm: 0.1, torch: 0, expo: 0.98 },
};
const lamps = [];
export const applyLight = (L, center = [0, 0]) => {
  setShadowCenter(center[0], center[1], 34);
  const d = new THREE.Vector3(...L.sun).normalize();
  sun.position.set(center[0] + d.x * 90, d.y * 90, center[1] + d.z * 90); sun.color.set(L.sunCol); sun.intensity = L.sunI;
  hemi.color.set(L.hs); hemi.groundColor.set(L.hg); hemi.intensity = L.hI;
  const u = sky.material.uniforms; u.top.value.set(L.top); u.hor.value.set(L.hor); u.sunDir.value.copy(d); u.sunCol.value.set(L.sunCol); u.sunSize.value = L.sunSize; u.stars.value = L.stars;
  scene.fog.color.set(L.hor); scene.fog.near = L.fogN; scene.fog.far = L.fogF; post.fogCol.set(L.hor);
  cardTint.setRGB(...L.card); post.sat = L.sat; post.gain = L.gain; post.lift.setRGB(...L.lift); post.warm = L.warm; post.exposure = L.expo;
  for (const l of lamps) l.light.intensity = l.base * L.torch;
};
const lampAt = (x, y, z, col = 0xfff0d0, base = 10, dist = 9, parent = null) => { const l = new THREE.PointLight(col, 0, dist, 1.6); l.position.set(x, y, z); (parent || scene).add(l); lamps.push({ light: l, base }); return l; };

// ---------- texturas ----------
const water = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#2a8ac0'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 4;
  for (let i = 0; i < 18; i++) { const x = rnd(i, 1) * 256, y = rnd(i, 2) * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 6, x + 28, y); g.stroke(); } return c; };
const sand = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#e8d4a4'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(150,120,70,${0.15 + 0.2 * rnd(i, 3)})`; g.fillRect(rnd(i, 1) * 256, rnd(i, 2) * 256, 3, 3); } return c; };
const palaceWall = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#f2ece0'; g.fillRect(0, 0, 256, 256);
  for (const x of [32, 128, 224]) { g.fillStyle = '#5a6a7a'; g.beginPath(); g.moveTo(x - 22, 200); g.lineTo(x - 22, 110); g.quadraticCurveTo(x, 70, x + 22, 110); g.lineTo(x + 22, 200); g.fill();
    g.strokeStyle = '#7a5a3a'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#4a7a5a'; g.fillRect(x - 30, 200, 60, 8); } return c; };
const asphalt = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#3a3c44'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${0.2 * rnd(i, 3)})`; g.fillRect(rnd(i, 1) * 256, rnd(i, 2) * 256, 4, 4); }
  g.fillStyle = '#f2d24a'; g.fillRect(120, 0, 16, 120); return c; };
const cityFacade = (seed) => { const [c, g] = P.cv(256, 256); g.fillStyle = ['#4a4a6a', '#5a4a5a', '#3a4a5a', '#5a5048'][seed % 4]; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) { const lit = rnd(seed * 7 + r, k) > 0.45; g.fillStyle = lit ? '#ffd88a' : '#22283a'; g.fillRect(20 + k * 60, 16 + r * 50, 30, 30); } return c; };
const clockFace = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#f6f0dc'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#2b2730'; g.stroke();
  g.fillStyle = '#2b2730'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillRect(128 + 96 * Math.sin(a) - 5, 128 - 96 * Math.cos(a) - 12, 10, 24); }
  for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30; g.fillRect(128 + 106 * Math.sin(a) - 2, 128 - 106 * Math.cos(a) - 2, 4, 4); } return c; };
const flagTex = (cols) => { const [c, g] = P.cv(128, 84); cols.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, (i * 84) / cols.length, 128, 84 / cols.length + 1); }); return c; };
const archWall = (a, b) => { const [c, g] = P.cv(256, 256); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b;
  for (const x of [64, 192]) { g.beginPath(); g.moveTo(x - 36, 256); g.lineTo(x - 36, 120); g.quadraticCurveTo(x, 50, x + 36, 120); g.lineTo(x + 36, 256); g.fill(); }
  g.fillStyle = '#c9a043'; g.fillRect(0, 14, 256, 10); return c; };
const plaque = () => { const [c, g] = P.cv(256, 96); g.fillStyle = '#e8c45a'; g.fillRect(0, 0, 256, 96); g.strokeStyle = '#5a3b22'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 88);
  g.fillStyle = '#2b2730'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText('KAISERLICHES', 128, 42); g.fillText('KONSULAT', 128, 76); return c; };

const palm = (x, z, s = 1, parent) => { const g = new THREE.Group(); g.position.set(x, 0, z);
  for (let i = 0; i < 6; i++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.2 * s, 1.1 * s, 7), M(i % 2 ? '#8a6a44' : '#7a5a3a')); seg.position.set(0.12 * i * i * s * 0.06, (0.55 + i * 1.05) * s, 0); seg.rotation.z = -0.04 * i; g.add(seg); }
  const top = [0.25 * s, 6.4 * s, 0];
  for (let i = 0; i < 7; i++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.35 * s, 3.2 * s, 4, 1), M(i % 2 ? '#3f8a3a' : '#4f9a40', { flatShading: true })); lf.scale.z = 0.25;
    const a = (i / 7) * Math.PI * 2; lf.position.set(top[0] + Math.cos(a) * 1.3 * s, top[1] - 0.2 * s, Math.sin(a) * 1.3 * s); lf.rotation.set(Math.sin(a) * 1.2, -a, -Math.cos(a) * 1.2 - 0.0); g.add(lf); }
  (parent ? parent.add(g) : add(g)); return g; };

const ship = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, -0.2, z);
  const hull = tbox(22 * s, 3.2 * s, 4.2 * s, M('#24262c')); hull.position.y = 1.2 * s; g.add(hull);
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.1 * s, 4 * s, 3, 1), M('#24262c')); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 6; bow.scale.set(1, 1, 1.05); bow.position.set(13 * s, 1.2 * s, 0); g.add(bow);
  const strip = tbox(22.1 * s, 0.35 * s, 4.25 * s, M('#c9373a')); strip.position.y = 0.0; g.add(strip);
  const upper = tbox(12 * s, 1.6 * s, 3.2 * s, M('#f2ece0')); upper.position.set(-1 * s, 3.5 * s, 0); g.add(upper);
  for (const fx of [-2.5, 1.5]) { const fn = new THREE.Mesh(new THREE.CylinderGeometry(0.6 * s, 0.6 * s, 3.4 * s, 12), M('#d9b87a')); fn.position.set(fx * s, 5.8 * s, 0); g.add(fn);
    const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.62 * s, 0.62 * s, 0.5 * s, 12), M('#24262c')); ft.position.set(fx * s, 7.4 * s, 0); g.add(ft); }
  for (const mx of [-7, 7]) { const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 11 * s, 6), M('#7a5a3a')); mast.position.set(mx * s, 7.5 * s, 0); g.add(mast);
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * s, 0.07 * s, 5 * s, 5), M('#7a5a3a')); yard.rotation.x = Math.PI / 2; yard.position.set(mx * s, 10 * s, 0); g.add(yard); }
  const ens = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * s, 1.0 * s), toon({ map: canvasTex(flagTex(['#c9373a', '#f6f6f2', '#c9373a'])), side: THREE.DoubleSide })); ens.position.set(-11 * s, 4.8 * s, 0); g.add(ens);
  for (let i = 0; i < 5; i++) { const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.2 * s, 2.0 * s, 8), M('#3a3c44')); gun.rotation.x = Math.PI / 2; gun.position.set((-6 + i * 3) * s, 2.3 * s, -2.6 * s); g.add(gun); }
  add(g); return g; };

export const build = () => {
  // ================= mar, areia e porto (origem) =================
  const wt = canvasTex(water()); wt.repeat.set(160, 160);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(1400, 64), toon({ map: wt })); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.35; add(sea); sea.castShadow = false; WORLD.sea = wt;
  const st = canvasTex(sand()); st.repeat.set(20, 6);
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), toon({ map: st })); beach.rotation.x = -Math.PI / 2; beach.position.set(0, 0.0, -10); add(beach); beach.castShadow = false;
  const quay = tbox(60, 0.8, 3, TM(P.stone('#c8b89a', 3), [12, 1])); quay.position.set(0, -0.0, 10.6); add(quay);
  // palácio
  const PL = new THREE.Group(); PL.position.set(0, 0, -10);
  const body = tbox(18, 9, 10, TM(palaceWall(), [3, 1.6])); body.position.y = 4.5; PL.add(body);
  for (const y of [3.2, 6.6]) { const bal = tbox(19, 0.35, 2.2, M('#7a5a3a')); bal.position.set(0, y, 6); PL.add(bal);
    const rail = tbox(19, 0.6, 0.1, M('#f2ece0')); rail.position.set(0, y + 0.45, 7.05); PL.add(rail); }
  for (let i = 0; i < 9; i++) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 9.4, 8), M('#f6f2ea')); col.position.set(-9 + i * 2.25, 4.7, 7); PL.add(col); }
  const roof = tbox(19.6, 0.5, 11.6, M('#a8523a')); roof.position.y = 9.4; PL.add(roof); WORLD.roof = roof;
  const door = tbox(2.4, 3.2, 0.2, M('#5a3b22')); door.position.set(0, 1.6, 5.05); PL.add(door);
  for (let i = 0; i < 9; i++) { const st2 = tbox(0.8, 0.5, 0.8, M('#f2ece0')); st2.position.set(-9 + i * 2.25, 9.9, 5.4); PL.add(st2); }
  // mastro + bandeira vermelha (WORLD.flag: grupo que cai)
  const FG = new THREE.Group(); FG.position.set(5, 9.6, 0);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 6, 6), M('#5a3b22')); pole.position.y = 3; FG.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5, 8, 1), toon({ color: '#d0283a', side: THREE.DoubleSide })); flag.position.set(1.25, 5.2, 0); FG.add(flag);
  PL.add(FG); WORLD.flagG = FG; WORLD.flag = flag; WORLD.flagBase = flag.geometry.attributes.position.array.slice();
  // fogo (cones brilhantes escondidos) + fumaça
  WORLD.fires = [];
  for (let i = 0; i < 14; i++) { const fl = new THREE.Mesh(new THREE.ConeGeometry(0.9 + 0.6 * rnd(i, 1), 3 + 2 * rnd(i, 2), 7), glowMat(2.4, 0.9 + 0.5 * rnd(i, 3), 0.2));
    fl.position.set(-8 + 16 * rnd(i, 4), 9.6 + 0.5 * rnd(i, 5), -3 + 8 * rnd(i, 6)); fl.userData.nd = 'hide'; fl.visible = false; PL.add(fl); WORLD.fires.push(fl); }
  WORLD.smoke = [];
  for (let i = 0; i < 10; i++) { const sm = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + rnd(i, 7), 1), M('#5a565c', { flatShading: true })); sm.visible = false; PL.add(sm); WORLD.smoke.push(sm); }
  add(PL); WORLD.palace = [0, 0, -10];
  // torre do relógio
  const CT = new THREE.Group(); CT.position.set(14, 0, -9);
  const tw = tbox(4, 16, 4, TM(P.stone('#efe6d0', 9), [1, 4])); tw.position.y = 8; CT.add(tw);
  const tt = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3, 4), M('#a8523a', { flatShading: true })); tt.rotation.y = Math.PI / 4; tt.position.y = 17.5; CT.add(tt);
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), toon({ map: canvasTex(clockFace()) })); face.position.set(0, 13, 2.02); CT.add(face);
  const hH = tbox(0.18, 0.85, 0.06, M('#2b2730')); hH.geometry.translate(0, 0.38, 0); hH.position.set(0, 13, 2.08); CT.add(hH);
  const hM = tbox(0.12, 1.25, 0.06, M('#c9373a')); hM.geometry.translate(0, 0.58, 0); hM.position.set(0, 13, 2.12); CT.add(hM);
  add(CT); WORLD.clock = { h: hH, m: hM, pos: [14, 13, -6.9] };
  for (const [x, z, s] of [[-14, -3, 1.1], [-18, 1, 0.9], [-22, -6, 1.2], [20, -1, 1.0], [24, -5, 1.15], [-11, 4, 0.8], [11, 3, 0.85]]) palm(x, z, s);
  // dhows no cais
  for (const [x, z] of [[-24, 14], [26, 15]]) { const d = tbox(5, 0.9, 1.6, M('#8a5a34')); d.position.set(x, -0.1, z); add(d); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5, 5), M('#5a3b22')); m.position.set(x, 2.4, z); add(m);
    const sl = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.6, 3), M('#f2ece0', { side: THREE.DoubleSide })); sl.scale.z = 0.05; sl.position.set(x + 0.9, 2.8, z); sl.rotation.z = -0.4; add(sl); }
  // navios ingleses
  WORLD.ships = [ship(-30, 52, 1), ship(0, 46, 1.1), ship(30, 54, 0.95)];
  WORLD.muzzle = [];
  for (const [sx, sz, s] of [[-30, 52, 1], [0, 46, 1.1], [30, 54, 0.95]]) for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9 * s, 10, 8), glowMat(2.6, 1.8, 0.6)); m.position.set(sx + (-6 + i * 3) * s, 2.1 * s, sz - 3.8 * s); m.userData.nd = 'hide'; m.visible = false; add(m); WORLD.muzzle.push(m); }

  // ================= rua de hoje, à noite (x -100) =================
  const RS = new THREE.Group(); RS.position.set(-100, 0, 0);
  const at = canvasTex(asphalt()); at.repeat.set(1, 30);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 240), toon({ map: at })); road.rotation.x = -Math.PI / 2; road.position.y = 0.02; RS.add(road); WORLD.road = at;
  for (const sx of [-1, 1]) { const sw = tbox(3, 0.25, 240, M('#7a7680')); sw.position.set(sx * 5.5, 0.12, 0); RS.add(sw); }
  const SG = new THREE.Group(); RS.add(SG); WORLD.street = SG;
  for (let i = 0; i < 30; i++) { const z = -120 + i * 8;
    for (const sx of [-1, 1]) { const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5, 6), M('#2b2f3a')); p1.position.set(sx * 4.6, 2.5, z); SG.add(p1);
      const arm = tbox(1.2, 0.08, 0.08, M('#2b2f3a')); arm.position.set(sx * 4.0, 5, z); SG.add(arm);
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), glowMat(2.6, 2.2, 1.3)); bl.position.set(sx * 3.5, 4.85, z); bl.userData.nd = 'hide'; SG.add(bl); } }
  for (let i = 0; i < 24; i++) { const z = -120 + i * 10, h = 10 + 10 * rnd(i, 3);
    for (const sx of [-1, 1]) { const b = tbox(6, h, 9.6, TM(cityFacade(i + (sx > 0 ? 50 : 0)), [1, h / 10])); b.position.set(sx * 10, h / 2, z); SG.add(b); } }
  add(RS);
  lampAt(-100, 4.6, 2.5, 0xffd8a0, 9, 12); lampAt(-100, 4.6, -6, 0xffd8a0, 7, 12);
  // porta de entrega (final): porta com campainha à direita da rua
  const dr = tbox(1.4, 2.6, 0.2, M('#7a4a2a')); dr.position.set(-96.2, 1.3, -2.2); add(dr); const df = tbox(1.8, 3.0, 0.15, M('#d8ccb0')); df.position.set(-96.2, 1.5, -2.32); add(df);
  WORLD.door = dr;

  // ================= sala do trono (x 100) =================
  const TR = new THREE.Group(); TR.position.set(100, 0, 0);
  const tfl = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), TM(P.tiles('#c98a5a', 31), [4, 3])); tfl.rotation.x = -Math.PI / 2; tfl.position.y = 0.01; TR.add(tfl);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3, 8), TM(P.stripes('#a8283a', '#c9a043', 10), [1, 2])); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.02, 0.5); TR.add(rug);
  const tbw = tbox(16, 5, 0.2, TM(archWall('#f2ece0', '#3a6a8a'), [3, 1])); tbw.position.set(0, 2.5, -3.2); TR.add(tbw);
  const th = new THREE.Group(); th.position.set(0, 0, -2.3);
  const seat = tbox(1.6, 0.6, 1.2, M('#c9a043')); seat.position.y = 0.55; th.add(seat); const back = tbox(1.6, 2.4, 0.25, M('#c9a043')); back.position.set(0, 1.6, -0.5); th.add(back);
  const cush = tbox(1.4, 0.18, 1.0, M('#a8283a')); cush.position.set(0, 0.94, 0.05); th.add(cush); const bc = tbox(1.2, 1.8, 0.1, M('#a8283a')); bc.position.set(0, 1.7, -0.36); th.add(bc);
  const crest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), M('#e8c45a')); crest.position.set(0, 2.95, -0.5); th.add(crest);
  TR.add(th); WORLD.throne = [100, 0, -2.3];
  for (const x of [-3, 3]) { const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.2, 6), M('#c9a043')); lp.position.set(x, 1.1, -2.6); TR.add(lp);
    const lb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), glowMat(2.4, 1.9, 1.0)); lb.position.set(x, 2.3, -2.6); lb.userData.nd = 'hide'; TR.add(lb); }
  add(TR); lampAt(100, 3.4, 0.5, 0xffd8a0, 7, 9);

  // ================= consulado da Alemanha (x 200) =================
  const CS = new THREE.Group(); CS.position.set(200, 0, 0);
  const cg = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), toon({ map: canvasTex(sand(), [8, 4]) })); cg.rotation.x = -Math.PI / 2; cg.position.set(0, 0.01, 2); CS.add(cg);
  const cb = tbox(14, 7, 6, TM(P.stone('#e8d6a8', 12), [3, 1.5])); cb.position.set(0, 3.5, -4); CS.add(cb);
  const cr = tbox(14.6, 0.5, 6.6, M('#a8523a')); cr.position.set(0, 7.2, -4); CS.add(cr);
  const cd = tbox(1.8, 2.8, 0.2, M('#3a2a1c')); cd.position.set(0.6, 1.4, -0.95); CS.add(cd); WORLD.cdoor = cd;
  const cdf = tbox(2.3, 3.2, 0.12, M('#f2ece0')); cdf.position.set(0.6, 1.6, -1.0); CS.add(cdf);
  for (const x of [-4.5, 4.5]) { const w = tbox(1.4, 1.8, 0.12, M('#3a5a7a')); w.position.set(x, 3.8, -0.96); CS.add(w); }
  const pq = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), toon({ map: canvasTex(plaque()) })); pq.position.set(-1.6, 2.4, -0.9); CS.add(pq);
  const cpole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4, 6), M('#5a3b22')); cpole.position.set(3.2, 5.0, -0.7); cpole.rotation.z = -0.5; CS.add(cpole);
  const cfl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.3, 8, 1), toon({ map: canvasTex(flagTex(['#1b1512', '#f6f6f2', '#c9373a'])), side: THREE.DoubleSide })); cfl.position.set(4.7, 6.2, -0.7); CS.add(cfl);
  WORLD.cflag = cfl; WORLD.cflagBase = cfl.geometry.attributes.position.array.slice();
  palm(-6, -0.5, 0.8, CS); palm(7.5, 0.5, 0.9, CS);
  add(CS);

  // ================= convés do navio (x -200) =================
  const DK = new THREE.Group(); DK.position.set(-200, 0, 0);
  const deck = tbox(30, 0.4, 9, TM(P.planks('#b08a5a', 10, false, 41), [6, 2])); deck.position.y = -0.2; DK.add(deck);
  const dh = tbox(30, 3.4, 9.2, M('#24262c')); dh.position.y = -2.1; DK.add(dh);
  for (const z of [-4.3, 4.3]) { const rl = tbox(30, 0.08, 0.08, M('#c9c4b8')); rl.position.set(0, 1.0, z); DK.add(rl);
    for (let i = 0; i < 16; i++) { const st3 = tbox(0.06, 1.0, 0.06, M('#c9c4b8')); st3.position.set(-15 + i * 2, 0.5, z); DK.add(st3); } }
  const tur = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 1.4, 16), M('#6a6c74')); tur.position.set(3.5, 0.7, -2.2); DK.add(tur);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4, 10), M('#4a4c54')); bar.rotation.x = Math.PI / 2; bar.position.set(3.5, 0.95, -4.4); DK.add(bar);
  const fun = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 5, 12), M('#d9b87a')); fun.position.set(-5, 2.5, -2.8); DK.add(fun);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 12, 6), M('#7a5a3a')); mast.position.set(-1, 6, -3.2); DK.add(mast);
  add(DK);
};

const wave = (mesh, base, t, amp = 0.18) => { const a = mesh.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = base[i * 3]; a.array[i * 3 + 2] = base[i * 3 + 2] + amp * Math.sin(t * 6 + x * 2.4) * (x + 1.2) / 2.4; } a.needsUpdate = true; };

/** estado do mundo por quadro: st.street (rolagem da rua em m), st.fire 0..1, st.flagDown 0..1, st.ruin, st.muzzle (bool), st.clockMin (minutos após 9h), st.t */
export const worldAt = (f, st) => {
  const t = st.t ?? f / 30;
  WORLD.street.position.z = (st.street ?? 0) % 80; WORLD.road.offset.y = -((st.street ?? 0) / 8) % 1;
  WORLD.sea.offset.set(t * 0.01, t * 0.02);
  wave(WORLD.flag, WORLD.flagBase, t); wave(WORLD.cflag, WORLD.cflagBase, t * 1.1, 0.14);
  const fire = st.fire ?? 0, nf = Math.round(fire * WORLD.fires.length);
  WORLD.fires.forEach((m, i) => { m.visible = i < nf; m.scale.set(1, 0.8 + 0.3 * Math.sin(t * 14 + i * 1.7), 1); });
  WORLD.smoke.forEach((m, i) => { const vis = false; m.visible = vis; if (!vis) return; const ph = (t * 0.12 + i / WORLD.smoke.length) % 1;
    m.position.set(-6 + 12 * rnd(i, 1) + 3 * ph, 11 + ph * 18, -6 + 2 * rnd(i, 2)); const s = 0.5 + 1.1 * ph; m.scale.set(s, s, s); });
  WORLD.roof.visible = (st.ruin ?? 0) < 0.5;
  const fd = st.flagDown ?? 0; WORLD.flagG.rotation.z = -1.45 * fd * fd; WORLD.flagG.position.y = 9.6 - 0.3 * fd;
  const half = st.halfMast ?? 0; WORLD.flag.position.y = 5.2 - 2.2 * half;
  WORLD.muzzle.forEach((m, i) => { m.visible = !!st.muzzle && rnd(i, Math.floor(f / 3)) > 0.25; });
  const mn = st.clockMin ?? 0; WORLD.clock.m.rotation.z = -(mn / 60) * Math.PI * 2; WORLD.clock.h.rotation.z = -((9 + mn / 60) / 12) * Math.PI * 2;
};
