// world.js — EP16 "O gato prefeito" (Talkeetna, Alasca).
// Rua (origem): chão de neve rala, estrada de terra ao longo de x (z 0), armazém de madeira no centro (x 0, z -5) com placa e vitrine,
// varanda (y 0,25) onde o gato senta, casas coloridas, pinheiros, montanhas nevadas ao fundo (z -45…-70).
// Prefeitura (x 200): mesa com plaquinha PREFEITO, poltrona, janela com montanha, bandeira, urna.
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });

export const LIGHTS = {
  town: { sun: [30, 40, 40], sunCol: '#fff2e0', sunI: 2.0, hs: '#d8e0ec', hg: '#8a8a80', hI: 1.15, top: '#6a9ad0', hor: '#e4ecf2', fogN: 50, fogF: 300, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.98], sat: 1.06, gain: 1.0, lift: [0.0, 0.004, 0.012], warm: 0.18, torch: 0, expo: 1.0 },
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
const dirtRoad = () => { const [c, g] = P.cv(512, 256); g.fillStyle = '#9a8468'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd(i, 1) > 0.5 ? '120,104,84' : '80,66,50'},0.5)`; g.fillRect(rnd(i, 2) * 512, rnd(i, 3) * 256, 3, 3); }
  g.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 40; i++) g.fillRect(rnd(i, 7) * 512, rnd(i, 8) > 0.5 ? rnd(i, 9) * 30 : 226 + rnd(i, 9) * 30, 20 + rnd(i, 4) * 30, 4); return c; };
const snowGround = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#e6ebe6'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { g.fillStyle = rnd(i, 1) > 0.6 ? 'rgba(120,140,100,0.35)' : 'rgba(200,210,220,0.6)'; g.beginPath(); g.ellipse(rnd(i, 2) * 256, rnd(i, 3) * 256, 3 + rnd(i, 4) * 6, 2 + rnd(i, 5) * 3, 0, 0, 6.283); g.fill(); } return c; };
const siding = (base) => { const [c, g] = P.cv(128, 128); g.fillStyle = base; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 3;
  for (let y = 8; y < 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } return c; };
const signTex = (txt, bg = '#7a2430', fg = '#f4efe2', size = 96) => { const [c, g] = P.cv(512, 160); g.fillStyle = bg; g.fillRect(0, 0, 512, 160); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, 492, 140);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${size}px sans-serif`; g.fillText(txt, 256, 84); return c; };
const peakTex = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#7a8496'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f4f6fa'; g.fillRect(0, 0, 256, 110);
  g.fillStyle = '#f4f6fa'; for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 108); g.lineTo(x + 16, 150 + rnd(x, 2) * 40); g.lineTo(x + 32, 108); g.fill(); } return c; };

const house = (parent, x, z, col, roofCol, ry = 0, w = 3.0, h = 2.6, d = 2.6) => {
  const H = new THREE.Group(); H.position.set(x, 0, z); H.rotation.y = ry;
  const b = tbox(w, h, d, TM(siding(col), [1, 1])); b.position.y = h / 2; H.add(b);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, d * 0.78, w + 0.3, 3, 1), M(roofCol)); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6; roof.position.y = h + 0.42; roof.scale.set(1, 1, 0.75); H.add(roof);
  const snow = new THREE.Mesh(new THREE.CylinderGeometry(0.01, d * 0.8, w + 0.34, 3, 1, false, 0, Math.PI * 0.9), M('#f4f6fa')); snow.rotation.copy(roof.rotation); snow.position.y = h + 0.5; snow.scale.set(1, 1, 0.75); H.add(snow);
  const door = tbox(0.8, 1.6, 0.06, M('#5a3a24')); door.position.set(-w * 0.18, 0.8, d / 2 + 0.02); H.add(door);
  const wi = tbox(0.8, 0.7, 0.06, M('#9ab8cc')); wi.position.set(w * 0.22, 1.5, d / 2 + 0.02); H.add(wi);
  add(H, parent); return H;
};
const pine = (parent, x, z, h = 4) => { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 6), M('#5a3a2a')); tr.position.set(x, 0.4, z); add(tr, parent);
  for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(h * (0.34 - k * 0.07), h * 0.42, 8), M(k % 2 ? '#3f6a4a' : '#355e42')); c.position.set(x, 0.8 + h * (0.2 + k * 0.22), z); add(c, parent); } };

export const STORE = { x: 0, z: -5.2, porchY: 0.25, porchZ: -3.0 };
export const build = () => {
  // ================= rua (origem) =================
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), TM(snowGround(), [50, 50])); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; add(ground); ground.castShadow = false;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(70, 4), TM(dirtRoad(), [8, 1])); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.0, 0); add(road); road.castShadow = false;
  const walk = tbox(70, 0.1, 1.3, M('#a88a64')); walk.position.set(0, 0.05, -2.75); add(walk);
  // armazém (fachada alta de madeira com placa)
  const S = new THREE.Group(); S.position.set(STORE.x, 0, STORE.z);
  const body = tbox(5.0, 3.0, 3.2, TM(siding('#b0753e'), [2, 1])); body.position.y = 1.5; S.add(body);
  const facade = tbox(5.4, 1.2, 0.2, TM(siding('#9a6232'), [2, 1])); facade.position.set(0, 3.5, 1.62); S.add(facade);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.0), toon({ map: canvasTex(signTex('ARMAZÉM')) })); sg.position.set(0, 3.45, 1.74); S.add(sg);
  const win = tbox(1.6, 1.1, 0.06, M('#a8c8dc')); win.position.set(1.3, 1.45, 1.62); S.add(win);
  const door = tbox(1.0, 2.0, 0.06, M('#5a3a24')); door.position.set(-1.1, 1.0, 1.62); S.add(door);
  add(S);
  const porch = tbox(5.6, 0.25, 1.6, M('#8a6a44')); porch.position.set(0, 0.12, STORE.porchZ); add(porch);
  for (const dx of [-2.6, 2.6]) { const p = tbox(0.14, 2.6, 0.14, M('#6a4a2e')); p.position.set(dx, 1.4, STORE.porchZ + 0.7); add(p); }
  const proof = tbox(5.8, 0.14, 1.8, M('#5a3a2a')); proof.position.set(0, 2.75, STORE.porchZ); add(proof);
  const proofSnow = tbox(5.8, 0.08, 1.8, M('#f4f6fa')); proofSnow.position.set(0, 2.86, STORE.porchZ); add(proofSnow);
  const bench = tbox(1.4, 0.12, 0.45, M('#6a4a2e')); bench.position.set(1.4, 0.7, STORE.porchZ - 0.3); add(bench);
  for (const dx of [-0.6, 0.6]) { const l = tbox(0.08, 0.45, 0.4, M('#5a3a24')); l.position.set(1.4 + dx, 0.47, STORE.porchZ - 0.3); add(l); }
  WORLD.bench = [1.4, 0.76, STORE.porchZ - 0.3];
  // casas
  house(scene, -6.6, -5.4, '#c9606a', '#4a3a3a'); house(scene, 6.8, -5.4, '#5d8ab0', '#3a3a44'); house(scene, -12.5, -5.8, '#e8c45a', '#5a3a2a'); house(scene, 13, -5.8, '#6a9a6a', '#4a3a3a');
  house(scene, -4, 6.5, '#a8b88a', '#5a3a2a', Math.PI); house(scene, 5, 6.6, '#c9b48a', '#6a3a2a', Math.PI);
  for (const [x, z, h] of [[-9.2, -2.6, 3.6], [9.6, -2.8, 4.2], [-16, -3.0, 4.6], [17, -2.4, 3.8], [-20, -9, 6], [22, -10, 6.5], [-3, -12, 5.5], [4, -13, 6]]) pine(scene, x, z, h);
  // montanhas nevadas
  const pm = TM(peakTex(), [1, 1]);
  for (const [x, z, r, h] of [[-30, -70, 30, 34], [8, -85, 40, 48], [42, -72, 28, 30], [-60, -90, 34, 40], [70, -95, 36, 42]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), pm); m.position.set(x, h / 2 - 1, z); m.castShadow = false; add(m); }
  // poste com placa de população (x 9, z 2,2)
  const PP = new THREE.Group(); PP.position.set(-8.5, 0, 2.2); PP.rotation.y = 0.35;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.62), toon({ map: canvasTex(signTex('TALKEETNA', '#2f5a3a', '#f4efe2', 78)) })); pl.position.y = 1.7; PP.add(pl);
  for (const dx of [-0.8, 0.8]) { const l = tbox(0.08, 1.7, 0.08, M('#5a5e64')); l.position.set(dx, 0.85, -0.05); PP.add(l); }
  add(PP); WORLD.townSign = PP;

  // ================= prefeitura (x 200) =================
  const OF = new THREE.Group(); OF.position.set(200, 0, 0);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), TM(P.planks('#8a6a4a', 4), [3, 3])); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; OF.add(fl);
  const wall = tbox(14, 5, 0.2, TM(siding('#d8c8a0'), [4, 2])); wall.position.set(0, 2.5, -2.6); OF.add(wall);
  const desk = tbox(2.8, 0.12, 1.2, M('#6a4024')); desk.position.set(0.4, 1.0, -0.8); OF.add(desk);
  const front = tbox(2.8, 0.9, 0.08, M('#5a3420')); front.position.set(0.4, 0.5, -0.22); OF.add(front);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), toon({ map: canvasTex(signTex('PREFEITO', '#2b2730', '#e8c45a', 88)) })); plate.position.set(0.4, 0.66, -0.16); OF.add(plate);
  WORLD.plate = plate;
  const chair = tbox(1.1, 1.9, 0.2, M('#7a2430')); chair.position.set(0.4, 1.35, -1.75); OF.add(chair);
  const seat = tbox(1.0, 0.16, 0.8, M('#7a2430')); seat.position.set(0.4, 0.62, -1.4); OF.add(seat);
  const ofw = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.3), TM(peakTex())); ofw.position.set(2.6, 3.0, -2.48); OF.add(ofw);
  const frame = tbox(2.2, 0.1, 0.08, M('#5a3a24')); frame.position.set(2.6, 2.3, -2.44); OF.add(frame);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), M('#c9a043')); pole.position.set(-1.6, 1.2, -2.0); OF.add(pole);
  const flg = tbox(0.9, 0.6, 0.02, M('#2f4a8a')); flg.position.set(-1.15, 2.1, -2.0); OF.add(flg);
  const cab = tbox(0.9, 2.0, 0.7, M('#7a8a8a')); cab.position.set(-3.2, 1.0, -2.1); OF.add(cab);
  for (let i = 0; i < 4; i++) { const pp = tbox(0.5, 0.05, 0.36, M('#f4efe2')); pp.position.set(-0.4, 1.09 + i * 0.05, -0.9); pp.rotation.y = 0.15 * Math.sin(i * 3); OF.add(pp); }
  add(OF); lampAt(200, 3.4, 0.5, 0xfff0d8, 7, 9);
};

export const worldAt = (f, st) => {};
