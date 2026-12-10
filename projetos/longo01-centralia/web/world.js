// world.js — LONGO 01 Centralia (16:9). Base: mundo do EP15 (rua, aterro, corte da mina, repartição) + rua larga com casas numeradas
// (demolição e estado "hoje"), posto na rua, quadro de pesquisa (x 300), corte do posto (x 400), quintal com buraco (x 500), estrada do grafite (x 600).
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
LIGHTS.board = { sun: [10, 40, 30], sunCol: '#fff0dc', sunI: 1.2, hs: '#f0e4d0', hg: '#5a4a3a', hI: 1.3, top: '#6a5a50', hor: '#8a7a6a', fogN: 60, fogF: 300, sunSize: 0, stars: 0,
  card: [1.03, 1.0, 0.96], sat: 1.05, gain: 1.02, lift: [0.01, 0.006, 0.004], warm: 0.42, torch: 1, expo: 1.0 };
LIGHTS.cold = { sun: [-30, 22, 40], sunCol: '#e8eef8', sunI: 1.6, hs: '#c8d4e4', hg: '#5a5a5a', hI: 1.2, top: '#8aa0bc', hor: '#d4dce6', fogN: 25, fogF: 160, sunSize: 0, stars: 0,
  card: [0.98, 1.0, 1.04], sat: 0.9, gain: 1.0, lift: [0.0, 0.006, 0.014], warm: 0.05, torch: 0, expo: 1.0 };
LIGHTS.winter = { sun: [25, 30, 40], sunCol: '#f4eee4', sunI: 1.8, hs: '#d0d8e0', hg: '#6a6458', hI: 1.15, top: '#9ab0c8', hor: '#dfe2e4', fogN: 35, fogF: 220, sunSize: 0, stars: 0,
  card: [1.0, 1.0, 1.0], sat: 0.95, gain: 1.0, lift: [0.0, 0.004, 0.01], warm: 0.15, torch: 0, expo: 1.0 };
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
  add(H, parent); (WORLD.houses ||= []).push(H); return H;
};

export const build = () => {
  // ================= rua (origem) =================
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), TM(P.grass('#8a8a5a', 4), [40, 40])); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.02; add(grass); grass.castShadow = false;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(90, 4), TM(asphalt(), [10, 1])); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.0, 0); add(road); road.castShadow = false;
  const walk = tbox(90, 0.12, 1.4, M('#b8b0a0')); walk.position.set(0, 0.06, -2.8); add(walk);
  const cm = toon({ map: canvasTex(crackTex()), transparent: true, depthWrite: false });
  WORLD.cracks = [];
  for (const [x, z, len, r] of [[-0.2, 0.3, 3.4, 0.15], [2.6, -0.8, 2.4, -0.4], [-3.4, 0.9, 2.6, 0.5], [5.5, 0.4, 3.0, 0.1]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, len / 8), cm.clone()); m.rotation.x = -Math.PI / 2; m.rotation.z = r; m.position.set(x, 0.02, z); m.userData.nd = 'hide'; add(m); m.castShadow = false; WORLD.cracks.push(m); }
  house(scene, -4.6, -5.2, '#c9b48a', '#6a3a2a'); house(scene, 2.2, -5.0, '#8aa8b8', '#4a3a3a'); house(scene, 8.6, -5.4, '#c99a8a', '#5a4a3a'); house(scene, -11, -5.6, '#a8b88a', '#5a3a2a');
  WORLD.stay = [WORLD.houses[1], WORLD.houses[3]]; // as casas que ficam de pé no "hoje"
  for (const [x, z, c, r, ry] of [[-17.5, -5.4, '#d8c8a0', '#5a3a2a', 0], [14.8, -5.2, '#a8b8c8', '#4a3a3a', 0], [-23.5, -5.0, '#c9a08a', '#5a4a3a', 0], [-8.0, -12.5, '#b8a890', '#4a3a3a', 0],
    [5.4, -12.8, '#c8b8d0', '#5a3a2a', 0], [11.8, -13.0, '#d0c098', '#5a4a3a', 0], [-14.5, -13.0, '#9ab0a0', '#4a3a3a', 0]])
    house(scene, x, z, c, r, ry);
  // posto de gasolina na rua (x 21): cobertura, bomba, lojinha
  const GS = new THREE.Group(); GS.position.set(21.5, 0, -5.0);
  const shop = tbox(3.2, 2.6, 2.4, M('#f4efe2')); shop.position.set(1.2, 1.3, -0.8); GS.add(shop);
  const band = tbox(3.3, 0.45, 2.5, M('#c9373a')); band.position.set(1.2, 2.35, -0.8); GS.add(band);
  const can = tbox(4.6, 0.25, 3.0, M('#c9373a')); can.position.set(-1.4, 3.1, 1.2); GS.add(can);
  for (const dx of [-3.2, 0.4]) { const c2 = tbox(0.2, 3.0, 0.2, M('#f4efe2')); c2.position.set(dx, 1.5, 1.2); GS.add(c2); }
  for (const dx of [-2.2, -0.6]) { const pu = tbox(0.6, 1.4, 0.45, M('#e8c45a')); pu.position.set(dx, 0.7, 1.2); GS.add(pu); const sc = tbox(0.4, 0.3, 0.05, M('#2b2c32')); sc.position.set(dx, 1.05, 1.45); GS.add(sc); }
  add(GS); WORLD.gas = GS;
  // tubos de medição e mato do "hoje" (escondidos até worldAt mandar)
  WORLD.today = new THREE.Group();
  for (const [x, z] of [[-6.5, -3.6], [4.8, -3.4], [12.0, 1.6], [-14, 1.4], [0.8, -7.5]]) { const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 8), M('#8a8f96')); pp.position.set(x, 0.55, z); WORLD.today.add(pp);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 8), M('#5a5e64')); cap.position.set(x, 1.1, z); WORLD.today.add(cap); }
  const gm = toon({ map: canvasTex(P.grass('#6a8a4a', 9)), transparent: true });
  for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.CircleGeometry(0.6 + rnd(i, 3) * 1.2, 10), gm); b.rotation.x = -Math.PI / 2; b.position.set(-26 + rnd(i, 1) * 50, 0.13 + i * 0.001, -2.4 - rnd(i, 2) * 2.4); WORLD.today.add(b); }
  for (let i = 0; i < 8; i++) { const st2 = tbox(1.2, 0.5, 0.8, M('#b8b0a0')); st2.position.set(-22 + i * 6.2, 0.25, -4.4); WORLD.today.add(st2); }
  add(WORLD.today);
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
  house(MN, 1.5, -3.2, '#c9b48a', '#6a3a2a', 0, 2.4, 2.0, 2.0).position.y = 12; house(MN, 5.0, -3.4, '#8aa8b8', '#4a3a3a', 0, 2.4, 2.0, 2.0).position.y = 12; WORLD.houses.splice(-2, 2);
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

  // ================= escavadeira e cemitério no aterro (x 100) =================
  const EX = new THREE.Group(); EX.position.set(110.0, 0, 4.5); EX.rotation.y = 2.4;
  for (const dz of [-0.8, 0.8]) { const tr = tbox(3.0, 0.6, 0.5, M('#2b2c32')); tr.position.set(0, 0.3, dz); EX.add(tr); }
  const bodyX = tbox(2.4, 1.1, 1.9, M('#e8b43a')); bodyX.position.set(-0.2, 1.15, 0); EX.add(bodyX);
  const cabX = tbox(1.0, 1.1, 1.0, M('#e8b43a')); cabX.position.set(0.5, 2.2, 0.4); EX.add(cabX);
  const glass = tbox(0.05, 0.7, 0.8, M('#9ab8cc')); glass.position.set(1.02, 2.3, 0.4); EX.add(glass);
  const arm1 = new THREE.Group(); arm1.position.set(0.9, 1.5, -0.3); EX.add(arm1);
  const a1 = tbox(2.6, 0.32, 0.32, M('#e8b43a')); a1.position.set(1.3, 0, 0); arm1.add(a1);
  const arm2 = new THREE.Group(); arm2.position.set(2.6, 0, 0); arm1.add(arm2);
  const a2 = tbox(1.8, 0.26, 0.26, M('#e8b43a')); a2.position.set(0.9, 0, 0); arm2.add(a2);
  const bucket = tbox(0.7, 0.6, 0.8, M('#5a5e64')); bucket.position.set(1.8, -0.2, 0); arm2.add(bucket);
  add(EX); WORLD.exc = { g: EX, arm1, arm2 };
  for (let i = 0; i < 7; i++) { const tb = tbox(0.55, 0.8 + 0.2 * (i % 3), 0.18, M('#a8a8a0')); tb.position.set(88 + i * 1.3, 0.45, -9 - 0.6 * (i % 2)); add(tb); }
  const cf = tbox(10, 0.9, 0.05, M('#5a5e64')); cf.position.set(92, 0.45, -7.6); add(cf);

  // ================= poços e vala no corte da mina (x -100) =================
  WORLD.bores = new THREE.Group();
  for (const x of [-2.0, -0.5, 1.0, 2.5, 4.0, 5.5]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 6.2, 6), M('#8a8f96')); b.position.set(-100 + x, 8.9, -0.9); WORLD.bores.add(b); }
  add(WORLD.bores);
  WORLD.trench = tbox(0.9, 4.6, 0.3, M('#1b1512')); WORLD.trench.position.set(-100 + 3.2, 9.4, -0.88); add(WORLD.trench);

  // ================= quadro de pesquisa (x 300) =================
  const BD = new THREE.Group(); BD.position.set(300, 0, 0);
  const bfl = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), TM(P.planks('#7a5a3a', 8), [6, 4])); bfl.rotation.x = -Math.PI / 2; bfl.position.set(0, 0.01, 3); BD.add(bfl);
  const bwall = tbox(30, 9, 0.3, M('#c8b898')); bwall.position.set(0, 4.5, -1.6); BD.add(bwall);
  const corkT = () => { const [c, g] = P.cv(512, 256); g.fillStyle = '#b98a58'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 2500; i++) { g.fillStyle = rnd(i, 1) > 0.5 ? 'rgba(120,80,40,0.35)' : 'rgba(230,190,140,0.35)'; g.fillRect(rnd(i, 2) * 512, rnd(i, 3) * 256, 2, 2); } return c; };
  const cork = new THREE.Mesh(new THREE.PlaneGeometry(20, 6.4), TM(corkT(), [4, 2])); cork.position.set(0, 3.6, -1.42); BD.add(cork);
  const frm = M('#5a3a24'); for (const [w, h, x, y] of [[20.4, 0.25, 0, 6.9], [20.4, 0.25, 0, 0.3], [0.25, 6.6, -10.1, 3.6], [0.25, 6.6, 10.1, 3.6]]) { const fr = tbox(w, h, 0.12, frm); fr.position.set(x, y, -1.38); BD.add(fr); }
  const desk2 = tbox(5, 0.15, 1.6, M('#6a4024')); desk2.position.set(6.5, 1.0, 1.6); BD.add(desk2); const dleg = tbox(4.6, 0.9, 1.2, M('#5a3420')); dleg.position.set(6.5, 0.5, 1.6); BD.add(dleg);
  add(BD); lampAt(300, 5.2, 3.5, 0xfff0d8, 8, 14); lampAt(306.5, 2.6, 2.4, 0xffd8a0, 5, 6);

  // ================= corte do posto (x 400): tanque enterrado, carvão queimando embaixo =================
  const tankT = () => { const [c, g] = P.cv(1024, 576), Y = (y) => 576 - y * 64, X = (x) => 512 + x * 64;
    for (const [col, a, b] of [['#8a6a4a', 7.2, 9], ['#7a5a3e', 5.4, 7.2], ['#6a4e36', 3.2, 5.4], ['#3a2a20', 0, 3.2]]) { g.fillStyle = col; g.fillRect(0, Y(b), 1024, Y(a) - Y(b)); }
    for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(40,28,20,${0.2 + 0.3 * rnd(i, 2)})`; g.beginPath(); g.ellipse(rnd(i, 3) * 1024, Y(rnd(i, 4) * 8.6), 6 + rnd(i, 5) * 10, 4 + rnd(i, 6) * 6, 0, 0, 6.283); g.fill(); }
    g.fillStyle = '#4a4a50'; g.fillRect(0, Y(9), 1024, 18);
    g.fillStyle = '#1b1512'; g.fillRect(0, Y(2.2), 1024, Y(0.6) - Y(2.2));
    g.fillStyle = '#c9373a'; g.strokeStyle = '#241726'; g.lineWidth = 8; g.beginPath(); g.ellipse(X(-0.6), Y(6.3), 190, 64, 0, 0, 6.283); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(X(-0.9), Y(6.6), 120, 18, 0, 0, 6.283); g.fill();
    g.strokeStyle = '#8a8f96'; g.lineWidth = 12; g.beginPath(); g.moveTo(X(-0.6), Y(7.3)); g.lineTo(X(-0.6), Y(9)); g.stroke(); return c; };
  const TK = new THREE.Group(); TK.position.set(400, 0, 0);
  const tw = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), toon({ map: canvasTex(tankT()) })); tw.position.set(0, 4.5, -1); TK.add(tw);
  const ttop = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), TM(asphalt(), [2, 1])); ttop.rotation.x = -Math.PI / 2; ttop.position.set(0, 9, -4); TK.add(ttop);
  const pu2 = tbox(0.7, 1.5, 0.5, M('#e8c45a')); pu2.position.set(-0.6, 9.75, -1.6); TK.add(pu2);
  const can2 = tbox(5, 0.25, 3, M('#c9373a')); can2.position.set(-0.6, 12.2, -2.6); TK.add(can2);
  for (const dx of [-2.8, 1.6]) { const c3 = tbox(0.18, 3.2, 0.18, M('#f4efe2')); c3.position.set(dx, 10.6, -1.6); TK.add(c3); }
  const shop2 = tbox(3, 2.4, 2.2, M('#f4efe2')); shop2.position.set(4.6, 10.2, -3.2); TK.add(shop2);
  add(TK); lampAt(400, 4, 4, 0xffb070, 9, 14);

  // ================= quintal da avó (x 500): chão com buraco de verdade =================
  const YD = new THREE.Group(); YD.position.set(500, 0, 0);
  const sh = new THREE.Shape(); sh.moveTo(-30, -30); sh.lineTo(30, -30); sh.lineTo(30, 30); sh.lineTo(-30, 30); sh.lineTo(-30, -30);
  const hole = new THREE.Path(); hole.absellipse(0, 0, 0.62, 0.5, 0, Math.PI * 2, true); sh.holes.push(hole);
  const yg = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), TM(P.grass('#8a9068', 4), [0.08, 0.08])); yg.rotation.x = -Math.PI / 2; yg.position.y = 0; YD.add(yg); yg.castShadow = false;
  const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.5, 6, 20, 1, true), toon({ color: '#3a2a20', side: THREE.BackSide })); pit.scale.z = 0.8; pit.position.y = -3; YD.add(pit);
  const pitB = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), M('#0e0b0a')); pitB.rotation.x = -Math.PI / 2; pitB.position.y = -5.9; YD.add(pitB);
  WORLD.lid = new THREE.Mesh(new THREE.CircleGeometry(0.66, 20), TM(P.grass('#8a9068', 4), [0.08, 0.08])); WORLD.lid.rotation.x = -Math.PI / 2; WORLD.lid.scale.y = 0.8; WORLD.lid.position.y = 0.012; YD.add(WORLD.lid);
  const yh = house(YD, 0.5, -6.5, '#8aa8b8', '#4a3a3a', Math.PI); WORLD.houses.pop();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 4.2, 8), M('#4a3a2e')); trunk.position.set(-1.6, 2.1, -0.6); YD.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 8), M('#5a6a4a')); crown.position.set(-1.6, 4.6, -0.6); crown.scale.y = 0.75; YD.add(crown);
  const root = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.6, 6), M('#4a3a2e')); root.rotation.z = Math.PI / 2 - 0.25; root.position.set(-0.75, -0.25, -0.05); YD.add(root);
  for (let i = 0; i < 16; i++) { const pk = tbox(0.12, 0.9, 0.05, M('#f4efe2')); pk.position.set(-6 + i * 0.75, 0.45, -3.6); YD.add(pk); }
  const rail = tbox(12, 0.08, 0.05, M('#f4efe2')); rail.position.set(-0.4, 0.7, -3.6); YD.add(rail);
  add(YD);

  // ================= estrada do grafite (x 600) =================
  const grafT = () => { const [c, g] = P.cv(1024, 256); g.drawImage(asphalt(), 0, 0, 1024, 256); const cols = ['#ff4a8a', '#3ac8ff', '#ffe23a', '#5aff7a', '#ff8a2a', '#b06aff', '#ffffff'];
    for (let i = 0; i < 70; i++) { g.save(); g.translate(rnd(i, 1) * 1024, 20 + rnd(i, 2) * 216); g.rotate((rnd(i, 3) - 0.5) * 1.2); g.strokeStyle = cols[i % cols.length]; g.lineWidth = 5 + rnd(i, 4) * 8; g.lineCap = 'round';
      const k = i % 4; g.beginPath(); if (k === 0) { g.arc(0, 0, 14 + rnd(i, 5) * 20, 0, 6.283); } else if (k === 1) { g.moveTo(-20, 10); g.quadraticCurveTo(0, -30, 20, 10); g.moveTo(-10, -4); g.lineTo(10, -4); }
      else if (k === 2) { g.moveTo(0, 14); g.bezierCurveTo(-26, -6, -10, -26, 0, -10); g.bezierCurveTo(10, -26, 26, -6, 0, 14); } else { g.moveTo(-26, 0); for (let x = -26; x <= 26; x += 8) g.lineTo(x, (x / 8) % 2 ? -10 : 10); } g.stroke(); g.restore(); }
    g.strokeStyle = '#1b1b1e'; g.lineWidth = 6; for (let i = 0; i < 5; i++) { let x = rnd(i, 9) * 1024, y = 0; g.beginPath(); g.moveTo(x, y); while (y < 256) { x += (rnd(x, y) - 0.5) * 40; y += 26; g.lineTo(x, y); } g.stroke(); } return c; };
  const RD = new THREE.Group(); RD.position.set(600, 0, 0);
  const rg = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), TM(P.grass('#6a7a4a', 7), [16, 12])); rg.rotation.x = -Math.PI / 2; rg.position.y = -0.03; RD.add(rg); rg.castShadow = false;
  const rr = new THREE.Mesh(new THREE.PlaneGeometry(60, 6), TM(grafT(), [3, 1])); rr.rotation.x = -Math.PI / 2; rr.position.y = 0.01; RD.add(rr); rr.castShadow = false;
  for (let i = 0; i < 14; i++) { const tr2 = new THREE.Mesh(new THREE.ConeGeometry(1.2 + rnd(i, 1), 4 + rnd(i, 2) * 2, 7), M(i % 2 ? '#4a6a3a' : '#5a7a44')); tr2.position.set(-28 + i * 4.3, 2.2, (i % 2 ? -8 : 8) + rnd(i, 3) * 3 * (i % 2 ? -1 : 1)); RD.add(tr2); }
  WORLD.dirt = new THREE.Group(); for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M('#7a5a3e')); d.scale.set(1.4, 0.45, 1.1); d.position.set(-24 + i * 6, 0, (rnd(i, 4) - 0.5) * 2); WORLD.dirt.add(d); }
  RD.add(WORLD.dirt); add(RD);
};


/** estado por quadro: st.glow (0..1 brilho das rachaduras), st.t */
export const worldAt = (f, st) => {
  const t = st.t ?? f / 30, g = st.glow ?? 0.6;
  WORLD.cracks.forEach((m, i) => { m.visible = st.era !== 'antes'; m.material.opacity = Math.min(1, g * (0.75 + 0.25 * Math.sin(t * 5 + i * 1.7))); });
  // era: 'antes' (1962, cidade viva), 'fumaca' (anos 60–80), 'hoje' (só as casas que ficaram); demol 0..1 = casas derrubadas uma por uma
  const hoje = st.era === 'hoje', dem = st.demol ?? 0, N = WORLD.houses.length;
  WORLD.houses.forEach((h, i) => { const keep = WORLD.stay.includes(h); const k = keep ? 0 : Math.min(1, Math.max(0, dem * (N + 2) - i));
    h.visible = !(hoje && !keep) && k < 1; h.scale.y = 1 - 0.98 * k; h.position.y = -0.2 * k; });
  WORLD.today.visible = hoje; WORLD.gas.visible = !hoje;
  const e = st.exc ?? 0; WORLD.exc.arm1.rotation.z = 0.35 - 0.55 * Math.sin(e * 6.283); WORLD.exc.arm2.rotation.z = -1.0 - 0.6 * Math.sin(e * 6.283 + 1.2);
  WORLD.bores.visible = !!st.bores; WORLD.trench.visible = !!st.trench; WORLD.dirt.visible = !!st.dirt;
  WORLD.lid.visible = !st.hole; WORLD.lid.scale.set(1, 0.8, 1);
};
