// world.js — EP14 "O cavalo que fazia conta" (Hans, Berlim, 1904).
// Pátio de Berlim (origem): paralelepípedos, fundo de prédios de reboco com janelas, portão em arco, cerca de madeira,
// lousa num cavalete (WORLD.board troca a textura por st.board: 'soma' | 'div' | 'q' | 'blank'), varal de bandeirinhas.
// Gabinete do Pfungst (x 100): escrivaninha, estante, janela, luminária. Sala de aula (x -100): lousa "PROVA", carteiras.
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });

export const LIGHTS = {
  yard: { sun: [30, 55, 35], sunCol: '#fff0d6', sunI: 2.3, hs: '#c8d8e8', hg: '#7a6a5a', hI: 1.15, top: '#5a92d0', hor: '#e2e8ee', fogN: 60, fogF: 400, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.96], sat: 1.08, gain: 1.0, lift: [0.0, 0.004, 0.012], warm: 0.22, torch: 0, expo: 1.0 },
  study: { sun: [10, 35, 30], sunCol: '#ffe6c0', sunI: 1.3, hs: '#e8dcc0', hg: '#4a3a30', hI: 1.15, top: '#8a9aa8', hor: '#d8ccb0', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 0.99, 0.92], sat: 1.06, gain: 1.0, lift: [0.01, 0.004, 0.0], warm: 0.45, torch: 1, expo: 1.0 },
  school: { sun: [20, 40, 30], sunCol: '#fff4e0', sunI: 1.6, hs: '#f0e8d8', hg: '#7a6a5a', hI: 1.2, top: '#9ac0dc', hor: '#e8e0d0', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.95], sat: 1.1, gain: 1.02, lift: [0.0, 0.004, 0.01], warm: 0.3, torch: 1, expo: 1.0 },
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
const plaster = (base = '#e8d8b8') => { const [c, g] = P.cv(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(120,100,80,${0.05 + 0.08 * rnd(i, 3)})`; g.fillRect(rnd(i, 1) * 256, rnd(i, 2) * 256, 4, 4); }
  g.strokeStyle = 'rgba(120,100,80,0.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 250); g.lineTo(256, 250); g.stroke(); return c; };
const chalk = (kind) => { const [c, g] = P.cv(320, 240); g.fillStyle = '#2f4a3a'; g.fillRect(0, 0, 320, 240); g.strokeStyle = '#8a5a34'; g.lineWidth = 16; g.strokeRect(0, 0, 320, 240);
  g.fillStyle = '#f4f2ea'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const T = { soma: '2 + 3 = ?', div: '12 ÷ 4 = ?', q: '? + ? = ?', blank: '', prova: 'PROVA' }[kind];
  g.font = `bold ${kind === 'prova' ? 84 : 62}px sans-serif`; g.fillText(T, 160, 122);
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(244,242,234,${0.05 + 0.08 * rnd(i, 4)})`; g.fillRect(rnd(i, 5) * 320, rnd(i, 6) * 240, 18, 3); } return c; };
const bunting = () => { const [c, g] = P.cv(512, 64); const cols = ['#c9373a', '#e8c45a', '#2f6a9a', '#f4f2ea'];
  for (let i = 0; i < 16; i++) { g.fillStyle = cols[i % 4]; g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 16, 56); g.closePath(); g.fill(); } return c; };
const books = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#5a3a24'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) { let x = 6; while (x < 250) { const w = 10 + rnd(x, r) * 14, h = 40 + rnd(x, r + 9) * 14; g.fillStyle = ['#a8243a', '#2f6a9a', '#c9a043', '#4a7a4a', '#7a4a7a'][Math.floor(rnd(x, r + 3) * 5)];
    g.fillRect(x, r * 64 + 60 - h, w, h); x += w + 2; } g.fillStyle = '#3a2416'; g.fillRect(0, r * 64 + 58, 256, 6); } return c; };

export const build = () => {
  // ================= pátio de Berlim (origem) =================
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), TM(P.cobbles('#b9a48a', 3), [14, 14])); yard.rotation.x = -Math.PI / 2; add(yard); yard.castShadow = false;
  const wallM = TM(plaster('#e6d2ae'), [0.25, 0.25]), wallM2 = TM(plaster('#d8c0a0'), [0.25, 0.25]);
  const back = tbox(22, 9, 0.6, wallM); back.position.set(0, 4.5, -5.5); add(back);
  const roof = tbox(22.4, 0.4, 1.4, M('#8a4a3a')); roof.position.set(0, 9.1, -5.2); add(roof);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const w = tbox(1.1, 1.5, 0.1, M('#6a8aa8')); w.position.set(-8.5 + i * 3.4, 3.4 + j * 3.0, -5.15); add(w);
    const fr = tbox(1.3, 0.14, 0.2, M('#f4efe2')); fr.position.set(-8.5 + i * 3.4, 2.62 + j * 3.0, -5.1); add(fr); }
  const gate = tbox(2.4, 3.2, 0.1, M('#5a3a24')); gate.position.set(3.4, 1.6, -5.14); add(gate);
  const side = tbox(0.6, 7, 14, wallM2); side.position.set(-9, 3.5, 1.5); add(side);
  for (let i = 0; i < 12; i++) { const p = tbox(0.14, 1.2, 0.14, M('#8a5a34')); p.position.set(7.4, 0.6, -4 + i * 0.9); add(p); }
  const rail = tbox(0.1, 0.12, 10.2, M('#8a5a34')); rail.position.set(7.4, 1.05, 1); add(rail);
  const bt = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.8), toon({ map: canvasTex(bunting(), [2, 1]), side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 })); bt.position.set(0, 6.2, -4.6); add(bt); bt.castShadow = false;
  // lousa no cavalete
  WORLD.boardTex = Object.fromEntries(['soma', 'div', 'q', 'blank', 'prova'].map((k) => [k, canvasTex(chalk(k))]));
  const BD = new THREE.Group(); BD.position.set(3.1, 0, -0.9); BD.rotation.y = -0.25;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), toon({ map: WORLD.boardTex.soma })); board.position.set(0, 1.9, 0.04); BD.add(board);
  const bb = tbox(1.7, 1.3, 0.06, M('#8a5a34')); bb.position.set(0, 1.9, 0); BD.add(bb);
  for (const dx of [-0.6, 0.6]) { const l = tbox(0.08, 2.6, 0.08, M('#8a5a34')); l.position.set(dx, 1.25, -0.05); l.rotation.z = dx * 0.08; BD.add(l); }
  add(BD); WORLD.board = board;
  // barril e caixotes
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, 1.0, 14), M('#8a5a34')); barrel.position.set(-3.2, 0.5, -2.6); add(barrel);
  for (const [x, z, s] of [[-4.2, -2.2, 0.8], [-4.0, -3.2, 0.7]]) { const c = tbox(s, s, s, TM(P.planks('#b07a48', 3), [1, 1])); c.position.set(x, s / 2, z); add(c); }

  // ================= gabinete do Pfungst (x 100) =================
  const ST = new THREE.Group(); ST.position.set(100, 0, 0);
  const sf = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), TM(P.planks('#7a5232', 4), [3, 3])); sf.rotation.x = -Math.PI / 2; sf.position.y = 0.01; ST.add(sf);
  const sw = tbox(12, 5, 0.2, M('#a8b49a')); sw.position.set(0, 2.5, -2.6); ST.add(sw);
  const shelf = tbox(2.6, 3.2, 0.5, TM(books(), [0.38, 0.31])); shelf.position.set(-2.0, 1.6, -2.3); ST.add(shelf);
  const desk = tbox(2.4, 0.12, 1.1, M('#6a4024')); desk.position.set(1.0, 1.0, -0.9); ST.add(desk);
  for (const [dx, dz] of [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]]) { const l = tbox(0.1, 1.0, 0.1, M('#4a2c18')); l.position.set(1.0 + dx, 0.5, -0.9 + dz); ST.add(l); }
  for (let i = 0; i < 4; i++) { const b = tbox(0.5, 0.12, 0.34, M(['#a8243a', '#2f6a9a', '#c9a043', '#4a7a4a'][i])); b.position.set(0.1, 1.12 + i * 0.12, -1.1); b.rotation.y = 0.2 * (i % 2 ? 1 : -1); ST.add(b); }
  const swin = tbox(1.6, 1.2, 0.06, M('#9ac0dc')); swin.position.set(1.6, 3.0, -2.48); ST.add(swin);
  const lampS = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 0.3, 12), M('#3a6a4a')); lampS.position.set(1.9, 1.62, -1.1); ST.add(lampS);
  const lampP = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), M('#2b2c32')); lampP.position.set(1.9, 1.3, -1.1); ST.add(lampP);
  add(ST); lampAt(101.5, 2.6, 0, 0xffe0b0, 7, 9);

  // ================= sala de aula (x -100) =================
  const CL = new THREE.Group(); CL.position.set(-100, 0, 0);
  const cf = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), TM(P.planks('#b88a5a', 5), [3, 3])); cf.rotation.x = -Math.PI / 2; cf.position.y = 0.01; CL.add(cf);
  const cw = tbox(14, 5, 0.2, M('#e8dcb0')); cw.position.set(0, 2.5, -3.0); CL.add(cw);
  const cb = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.6), toon({ map: WORLD.boardTex.prova })); cb.position.set(0, 2.5, -2.84); CL.add(cb);
  const cbf = tbox(3.8, 1.8, 0.06, M('#8a5a34')); cbf.position.set(0, 2.5, -2.9); CL.add(cbf);
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 20), M('#f4f2ea')); clock.rotation.x = Math.PI / 2; clock.position.set(2.8, 3.6, -2.88); CL.add(clock);
  for (const [x, z] of [[-1.2, 0.9], [1.4, 0.9], [-1.2, 2.6], [1.4, 2.6]]) { const top = tbox(1.3, 0.08, 0.8, M('#c9a06a')); top.position.set(x, 0.82, z); CL.add(top);
    for (const dx of [-0.55, 0.55]) { const l = tbox(0.07, 0.82, 0.07, M('#5a5e64')); l.position.set(x + dx, 0.41, z); CL.add(l); } }
  const td = tbox(1.8, 0.9, 0.8, M('#8a5a34')); td.position.set(2.4, 0.45, -1.8); CL.add(td);
  add(CL); lampAt(-100, 3.4, 1, 0xfff0d8, 6, 10);
};

/** estado por quadro: st.board ('soma' | 'div' | 'q' | 'blank'), st.t */
export const worldAt = (f, st) => {
  const tex = WORLD.boardTex[st.board || 'soma']; if (WORLD.board.material.map !== tex) { WORLD.board.material.map = tex; WORLD.board.material.needsUpdate = true; }
};
