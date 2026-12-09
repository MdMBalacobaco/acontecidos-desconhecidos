// world.js — EP15 "A cidade que queima por baixo" (Centralia, desde 1962).
// Rua da cidade (origem): asfalto rachado ao longo de x (z 0), rachaduras que brilham (WORLD.cracks, st.glow), casas de madeira
// do outro lado da calçada (z -5), varanda da vovó (casa em x 2,2), placa CENTRALIA (x -3,2, z 2,4), árvores secas, morro com igreja.
// Aterro (x 100): montes de lixo, caminhão, cerca. Corte da mina (x -100): parede de terra com camadas e túneis de carvão (plano 16x12,
// de y 0 a 12, z -1). Repartição do governo (x 200): mesa, arquivo, janela, bandeira.
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });

export const LIGHTS = {
  town: { sun: [30, 45, 40], sunCol: '#ffe8cc', sunI: 2.1, hs: '#c8ccd4', hg: '#6a5a4a', hI: 1.1, top: '#7a94b0', hor: '#d8d4cc', fogN: 40, fogF: 260, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.96], sat: 1.04, gain: 1.0, lift: [0.01, 0.006, 0.006], warm: 0.28, torch: 0, expo: 1.0 },
  dump: { sun: [30, 50, 40], sunCol: '#fff0d6', sunI: 2.2, hs: '#c8d0d8', hg: '#6a5a4a', hI: 1.1, top: '#6a9ac8', hor: '#e0dcd0', fogN: 50, fogF: 300, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.96], sat: 1.06, gain: 1.0, lift: [0.0, 0.004, 0.01], warm: 0.25, torch: 0, expo: 1.0 },
  mine: { sun: [0, 30, 40], sunCol: '#ffe6c8', sunI: 1.3, hs: '#d8c8b0', hg: '#3a2a20', hI: 1.25, top: '#3a3040', hor: '#4a3a34', fogN: 60, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 0.99, 0.92], sat: 1.1, gain: 1.03, lift: [0.01, 0.004, 0.0], warm: 0.4, torch: 1, expo: 1.0 },
  office: { sun: [10, 35, 30], sunCol: '#fff0d8', sunI: 1.4, hs: '#e8e0d0', hg: '#5a4a3a', hI: 1.2, top: '#9aa8c0', hor: '#e0d8c8', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 1.0, 0.95], sat: 1.06, gain: 1.02, lift: [0.0, 0.004, 0.01], warm: 0.35, torch: 1, expo: 1.0 },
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
const asphalt = () => { const [c, g] = P.cv(512, 256); g.fillStyle = '#4a4a50'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd(i, 1) > 0.5 ? '90,90,96' : '50,50,56'},0.5)`; g.fillRect(rnd(i, 2) * 512, rnd(i, 3) * 256, 3, 3); }
  g.fillStyle = '#e8c45a'; for (let x = 10; x < 512; x += 80) g.fillRect(x, 124, 46, 8);
  g.strokeStyle = '#2a2a2e'; g.lineWidth = 5; for (let i = 0; i < 6; i++) { let x = rnd(i, 7) * 512, y = rnd(i, 8) * 256; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += 14 + rnd(i, k) * 18; y += (rnd(k, i) - 0.5) * 30; g.lineTo(x, y); } g.stroke(); } return c; };
const crackTex = () => { const [c, g] = P.cv(512, 64); g.clearRect(0, 0, 512, 64);
  const pts = []; let y = 32; for (let x = 0; x <= 512; x += 24) { y = Math.max(10, Math.min(54, y + (rnd(x, 3) - 0.5) * 26)); pts.push([x, y]); }
  for (const [w, col] of [[18, 'rgba(255,120,30,0.55)'], [10, '#ff9a3a'], [4, '#ffe27a']]) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, yy], i) => (i ? g.lineTo(x, yy) : g.moveTo(x, yy))); g.stroke(); } return c; };
const siding = (base) => { const [c, g] = P.cv(128, 128); g.fillStyle = base; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 3;
  for (let y = 8; y < 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } return c; };
const signTex = () => { const [c, g] = P.cv(512, 256); g.fillStyle = '#2f6a4a'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#f4f2ea'; g.lineWidth = 10; g.strokeRect(12, 12, 488, 232);
  g.fillStyle = '#f4f2ea'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 84px sans-serif'; g.fillText('CENTRALIA', 256, 92); g.font = 'bold 40px sans-serif'; g.fillText('PENSILVÂNIA', 256, 176); return c; };
const trash = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#6a5a44'; g.fillRect(0, 0, 256, 256);
  const cols = ['#c9373a', '#2f6a9a', '#e8c45a', '#f4f2ea', '#4a7a4a', '#2b2c32', '#a86a35'];
  for (let i = 0; i < 160; i++) { g.fillStyle = cols[Math.floor(rnd(i, 1) * cols.length)]; g.save(); g.translate(rnd(i, 2) * 256, rnd(i, 3) * 256); g.rotate(rnd(i, 4) * 3); g.fillRect(-8, -5, 10 + rnd(i, 5) * 14, 6 + rnd(i, 6) * 8); g.restore(); } return c; };
// corte da mina: 1024x768 → 16x12 (64 px por unidade); y=0 embaixo
export const MINE = { shaftX: -4.5, tunnels: [[7.6, -7.2, 6.8], [5.2, -6.0, 7.2], [2.8, -6.8, 6.0]], surf: 10.6 };
const mineTex = () => { const [c, g] = P.cv(1024, 768), Y = (y) => 768 - y * 64, X = (x) => 512 + x * 64;
  const layers = [['#8a6a4a', 10.6, 12], ['#7a5a3e', 9.0, 10.6], ['#6a4e36', 6.6, 9.0], ['#5a4230', 4.0, 6.6], ['#4a3628', 0, 4.0]];
  for (const [col, a, b] of layers) { g.fillStyle = col; g.fillRect(0, Y(b), 1024, Y(a) - Y(b)); }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(40,28,20,${0.2 + 0.3 * rnd(i, 2)})`; g.beginPath(); g.ellipse(rnd(i, 3) * 1024, Y(rnd(i, 4) * 10.4), 6 + rnd(i, 5) * 10, 4 + rnd(i, 6) * 6, 0, 0, 6.283); g.fill(); }
  g.fillStyle = '#5a8a4a'; g.fillRect(0, Y(12), 1024, Y(11.6) - Y(12));
  // veios de carvão e túneis
  for (const [y, x0, x1] of MINE.tunnels) { g.fillStyle = '#1b1512'; g.fillRect(X(x0) - 10, Y(y + 0.75), X(x1) - X(x0) + 20, 0.75 * 64 + 20); g.fillStyle = '#2a201a'; g.fillRect(X(x0), Y(y + 0.55), X(x1) - X(x0), 0.55 * 64);
    for (let k = 0; k < 18; k++) { g.fillStyle = '#0e0b0a'; g.beginPath(); g.arc(X(x0) + rnd(k, y * 3) * (X(x1) - X(x0)), Y(y + 0.08), 8 + rnd(y, k) * 8, 0, 6.283); g.fill(); }
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 6; for (let x = x0 + 0.6; x < x1; x += 1.4) { g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(y + 0.6)); g.lineTo(X(x + 0.5), Y(y + 0.6)); g.stroke(); } }
  g.fillStyle = '#2a201a'; g.fillRect(X(MINE.shaftX) - 26, Y(11.6), 52, Y(2.8) - Y(11.6));
  g.strokeStyle = '#1b1512'; g.lineWidth = 6; g.strokeRect(X(MINE.shaftX) - 26, Y(11.6), 52, Y(2.8) - Y(11.6)); return c; };

const house = (parent, x, z, col, roofCol, ry = 0, w = 3.0, h = 2.6, d = 2.6) => {
  const H = new THREE.Group(); H.position.set(x, 0, z); H.rotation.y = ry;
  const b = tbox(w, h, d, TM(siding(col), [1, 1])); b.position.y = h / 2; H.add(b);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, d * 0.78, w + 0.3, 3, 1), M(roofCol)); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6; roof.position.y = h + 0.42; roof.scale.set(1, 1, 0.75); H.add(roof);
  const door = tbox(0.8, 1.6, 0.06, M('#5a3a24')); door.position.set(-w * 0.18, 0.8, d / 2 + 0.02); H.add(door);
  for (const dx of [w * 0.22]) { const wi = tbox(0.8, 0.7, 0.06, M('#9ab8cc')); wi.position.set(dx, 1.5, d / 2 + 0.02); H.add(wi); }
  add(H, parent); return H;
};

export const build = () => {
  // ================= rua (origem) =================
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), TM(P.grass('#8a8a5a', 4), [40, 40])); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.02; add(grass); grass.castShadow = false;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 4), TM(asphalt(), [7, 1])); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.0, 0); add(road); road.castShadow = false;
  const walk = tbox(60, 0.12, 1.4, M('#b8b0a0')); walk.position.set(0, 0.06, -2.8); add(walk);
  const cm = toon({ map: canvasTex(crackTex()), transparent: true, depthWrite: false });
  WORLD.cracks = [];
  for (const [x, z, len, r] of [[-0.2, 0.3, 3.4, 0.15], [2.6, -0.8, 2.4, -0.4], [-3.4, 0.9, 2.6, 0.5], [5.5, 0.4, 3.0, 0.1]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, len / 8), cm.clone()); m.rotation.x = -Math.PI / 2; m.rotation.z = r; m.position.set(x, 0.02, z); m.userData.nd = 'hide'; add(m); m.castShadow = false; WORLD.cracks.push(m); }
  house(scene, -4.6, -5.2, '#c9b48a', '#6a3a2a'); house(scene, 2.2, -5.0, '#8aa8b8', '#4a3a3a'); house(scene, 8.6, -5.4, '#c99a8a', '#5a4a3a'); house(scene, -11, -5.6, '#a8b88a', '#5a3a2a');
  // varanda da vovó (casa em x 2,2)
  const porch = tbox(3.4, 0.25, 1.2, M('#a8865a')); porch.position.set(2.2, 0.12, -3.1); add(porch);
  for (const dx of [-1.6, 1.6]) { const p = tbox(0.12, 2.4, 0.12, M('#f4efe2')); p.position.set(2.2 + dx, 1.3, -2.6); add(p); }
  const proof = tbox(3.6, 0.12, 1.4, M('#4a3a3a')); proof.position.set(2.2, 2.55, -3.1); add(proof);
  // placa
  const SG = new THREE.Group(); SG.position.set(-3.2, 0, 2.4); SG.rotation.y = 0.3;
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95), toon({ map: canvasTex(signTex()) })); sp.position.y = 1.55; SG.add(sp);
  for (const dx of [-0.75, 0.75]) { const l = tbox(0.08, 1.6, 0.08, M('#5a5e64')); l.position.set(dx, 0.8, -0.05); SG.add(l); }
  add(SG); WORLD.sign = SG;
  // árvores secas
  for (const [x, z] of [[-7.5, -2.0], [5.6, -2.4], [11, 1.8], [-12, 2.2]]) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 3.0, 6), M('#4a3a2e')); tr.position.set(x, 1.5, z); add(tr);
    for (let k = 0; k < 3; k++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 1.3, 5), M('#4a3a2e')); br.position.set(x + (k - 1) * 0.3, 2.6 + 0.2 * k, z); br.rotation.z = (k - 1) * 0.7; add(br); } }
  // morro com igreja
  const hill = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#7a8a5a')); hill.position.set(-6, -6, -34); hill.scale.set(1.6, 0.8, 1); add(hill); hill.castShadow = false;
  const ch = tbox(2.2, 2.4, 3, M('#f4efe2')); ch.position.set(-6, 7.4, -30); add(ch); const st = tbox(0.9, 3.6, 0.9, M('#f4efe2')); st.position.set(-6, 8.6, -28.6); add(st);
  const sr = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.4, 4), M('#4a3a3a')); sr.position.set(-6, 11.1, -28.6); add(sr);

  // ================= aterro (x 100) =================
  const DP = new THREE.Group(); DP.position.set(100, 0, 0);
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), TM(P.cobbles('#8a7a5a', 5), [6, 6])); dirt.rotation.x = -Math.PI / 2; dirt.position.y = 0.01; DP.add(dirt);
  const tt = TM(trash(), [1, 1]);
  for (const [x, z, r, h] of [[-1.2, -1.6, 2.2, 1.6], [1.8, -2.8, 2.6, 2.0], [-4.0, -3.2, 2.0, 1.4], [4.6, -1.4, 1.6, 1.1]]) { const pile = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), tt); pile.position.set(x, h / 2, z); DP.add(pile); }
  for (let i = 0; i < 14; i++) { const p = tbox(0.12, 1.4, 0.12, M('#8a8f96')); p.position.set(-7 + i * 1.1, 0.7, -5.5); DP.add(p); }
  const fence = tbox(15.4, 0.06, 0.04, M('#8a8f96')); fence.position.set(0, 1.2, -5.5); DP.add(fence);
  const TR = new THREE.Group(); TR.position.set(4.4, 0, 0.6); TR.rotation.y = -0.5;
  const cab = tbox(1.3, 1.3, 1.5, M('#c9373a')); cab.position.set(1.4, 1.05, 0); TR.add(cab); const win = tbox(0.06, 0.5, 1.2, M('#9ab8cc')); win.position.set(2.06, 1.35, 0); TR.add(win);
  const bed = tbox(2.4, 1.1, 1.6, M('#8a8f96')); bed.position.set(-0.5, 1.1, 0); TR.add(bed);
  for (const [x, z] of [[1.3, 0.8], [1.3, -0.8], [-1.0, 0.8], [-1.0, -0.8]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14), M('#2b2c32')); w.rotation.x = Math.PI / 2; w.position.set(x, 0.4, z); TR.add(w); }
  DP.add(TR); add(DP);

  // ================= corte da mina (x -100) =================
  const MN = new THREE.Group(); MN.position.set(-100, 0, 0);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), toon({ map: canvasTex(mineTex()) })); wall.position.set(0, 6, -1); MN.add(wall);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), TM(P.grass('#6a8a4a', 4), [4, 2])); top.rotation.x = -Math.PI / 2; top.position.set(0, 12, -4); MN.add(top);
  house(MN, 1.5, -3.2, '#c9b48a', '#6a3a2a', 0, 2.4, 2.0, 2.0).position.y = 12; house(MN, 5.0, -3.4, '#8aa8b8', '#4a3a3a', 0, 2.4, 2.0, 2.0).position.y = 12;
  const pile = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.0, 9), tt); pile.position.set(MINE.shaftX, 12.5, -2.2); MN.add(pile);
  add(MN); lampAt(-100, 7, 4, 0xffb070, 9, 14);

  // ================= repartição (x 200) =================
  const OF = new THREE.Group(); OF.position.set(200, 0, 0);
  const of = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), TM(P.planks('#8a6a4a', 4), [3, 3])); of.rotation.x = -Math.PI / 2; of.position.y = 0.01; OF.add(of);
  const ow = tbox(12, 5, 0.2, M('#c8c0a0')); ow.position.set(0, 2.5, -2.6); OF.add(ow);
  const desk = tbox(2.6, 0.12, 1.2, M('#6a4024')); desk.position.set(0.4, 1.0, -0.8); OF.add(desk);
  const front = tbox(2.6, 0.9, 0.08, M('#5a3420')); front.position.set(0.4, 0.5, -0.22); OF.add(front);
  const cab2 = tbox(0.9, 2.0, 0.7, M('#7a8a8a')); cab2.position.set(-2.4, 1.0, -2.1); OF.add(cab2);
  for (let i = 0; i < 3; i++) { const dr = tbox(0.7, 0.06, 0.05, M('#5a6a6a')); dr.position.set(-2.4, 0.5 + i * 0.6, -1.74); OF.add(dr); }
  const ofw = tbox(1.8, 1.2, 0.06, M('#9ac0dc')); ofw.position.set(1.4, 3.0, -2.48); OF.add(ofw);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), M('#c9a043')); pole.position.set(2.8, 1.2, -2.0); OF.add(pole);
  const fl = tbox(0.9, 0.6, 0.02, M('#2f4a8a')); fl.position.set(3.25, 2.1, -2.0); OF.add(fl);
  for (let i = 0; i < 5; i++) { const pp = tbox(0.5, 0.05, 0.36, M('#f4efe2')); pp.position.set(-0.3, 1.09 + i * 0.05, -0.9); pp.rotation.y = 0.15 * Math.sin(i * 3); OF.add(pp); }
  add(OF); lampAt(200, 3.4, 0.5, 0xfff0d8, 7, 9);
};

/** estado por quadro: st.glow (0..1 brilho das rachaduras), st.t */
export const worldAt = (f, st) => {
  const t = st.t ?? f / 30, g = st.glow ?? 0.6;
  WORLD.cracks.forEach((m, i) => { m.material.opacity = Math.min(1, g * (0.75 + 0.25 * Math.sin(t * 5 + i * 1.7))); });
};
