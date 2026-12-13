// world.js — EP17 "O míssil guiado por pombo" (Projeto Pombo, B. F. Skinner, 1943–44; Orcon na Marinha até 1953).
// Céu (origem): mar lá embaixo (y 0), navio inimigo (WORLD.ship), nuvens; a bomba planadora (WORLD.bomb) voa a y≈30 e é movida pela story.
// Nariz da bomba por dentro (x 100): parede curva escura, tela redonda com o navio (WORLD.screen), assentos dos 3 pombos.
// Laboratório (x 200): bancada, tela de teste, gaiolas, bandeira dos EUA, armários de computador (WORLD.comp, só no fim).
// Gabinete dos generais (x 300): mesa com gaveta que abre (WORLD.drawer), arquivo, bandeira, calendário na parede.
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });

export const LIGHTS = {
  sky: { sun: [40, 60, 30], sunCol: '#fff4e0', sunI: 2.2, hs: '#cfe0f0', hg: '#4a6a8a', hI: 1.2, top: '#4a86c8', hor: '#cfe4f2', fogN: 80, fogF: 520, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.98], sat: 1.08, gain: 1.0, lift: [0.0, 0.004, 0.012], warm: 0.15, torch: 0, expo: 1.0 },
  nose: { sun: [0, 40, 30], sunCol: '#ffe6c8', sunI: 0.9, hs: '#a8b8c8', hg: '#2a2a30', hI: 1.1, top: '#2a2a34', hor: '#3a3a44', fogN: 40, fogF: 200, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.96], sat: 1.08, gain: 1.04, lift: [0.0, 0.006, 0.014], warm: 0.2, torch: 1, expo: 1.0 },
  lab: { sun: [10, 35, 30], sunCol: '#fff0d8', sunI: 1.4, hs: '#e8e4d8', hg: '#5a5048', hI: 1.2, top: '#9aa8c0', hor: '#e0dccc', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.96], sat: 1.05, gain: 1.02, lift: [0.0, 0.004, 0.01], warm: 0.3, torch: 1, expo: 1.0 },
  office: { sun: [10, 35, 30], sunCol: '#fff0d8', sunI: 1.4, hs: '#e8e0d0', hg: '#5a4a3a', hI: 1.2, top: '#9aa8c0', hor: '#e0d8c8', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 1.0, 0.95], sat: 1.06, gain: 1.02, lift: [0.0, 0.004, 0.01], warm: 0.38, torch: 1, expo: 1.0 },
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
const seaTex = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#3f7ab0'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = rnd(i, 1) * 256, y = rnd(i, 2) * 256; g.beginPath(); g.arc(x, y, 8, 3.6, 5.8); g.stroke(); } return c; };
const siding = (base) => { const [c, g] = P.cv(128, 128); g.fillStyle = base; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 3;
  for (let y = 8; y < 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } return c; };
export const screenTex = (bg = '#123a2a') => { const [c, g] = P.cv(256, 256); g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(120,255,160,0.35)'; g.lineWidth = 2; for (let x = 0; x <= 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(256, x); g.stroke(); }
  g.fillStyle = '#9af0b0'; g.fillRect(84, 140, 90, 22); g.fillRect(112, 112, 30, 30); g.fillRect(138, 120, 8, 22); return c; };
const flagUS = () => { const [c, g] = P.cv(256, 160); for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f4f2ea' : '#c0302a'; g.fillRect(0, i * 160 / 13, 256, 160 / 13 + 1); }
  g.fillStyle = '#2f3f7a'; g.fillRect(0, 0, 110, 86); g.fillStyle = '#f4f2ea'; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) g.fillRect(8 + x * 17 + (y % 2) * 8, 8 + y * 16, 5, 5); return c; };
const labelTex = (txt, bg = '#f4efe2', fg = '#241726', size = 64) => { const [c, g] = P.cv(512, 128); g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${size}px sans-serif`; g.fillText(txt, 256, 68); return c; };

export const build = () => {
  // ================= céu (origem) =================
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), TM(seaTex(), [120, 120])); sea.rotation.x = -Math.PI / 2; sea.position.y = 0; add(sea); sea.castShadow = false;
  const SH = new THREE.Group(); SH.position.set(40, 0, -60);
  const hull = tbox(16, 2.2, 3.4, M('#6a6e76')); hull.position.y = 0.9; SH.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.7, 4, 4), M('#6a6e76')); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.position.set(10, 0.9, 0); SH.add(bow);
  const tower = tbox(3, 3.2, 2.2, M('#7a7e86')); tower.position.set(-1, 3.6, 0); SH.add(tower);
  for (const x of [-5, 3]) { const gun = tbox(2.4, 0.9, 1.4, M('#5a5e66')); gun.position.set(x, 2.4, 0); SH.add(gun); }
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 2.4, 10), M('#4a4e56')); stack.position.set(-3, 5.4, 0); SH.add(stack);
  add(SH); WORLD.ship = SH;
  for (let i = 0; i < 18; i++) { const cl = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(3 + rnd(i, k) * 3, 10, 8), M('#f6f8fb')); b.position.set(k * 4 - 6, rnd(k, i) * 2, rnd(i, k + 5) * 3); b.castShadow = false; cl.add(b); }
    cl.position.set(-200 + rnd(i, 1) * 400, 18 + rnd(i, 2) * 30, -40 - rnd(i, 3) * 200); cl.scale.y = 0.55; add(cl); }
  // bomba planadora (eixo +x = frente), janela redonda no nariz
  const BB = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 6, 20), M('#7a8060')); body.rotation.z = Math.PI / 2; BB.add(body);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), M('#8a9070')); nose.rotation.z = -Math.PI / 2; nose.position.x = 3; nose.scale.y = 1.6; BB.add(nose);
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), M('#9ac8e8')); win.position.set(3.2, 0.1, 0.78); win.rotation.y = 0.35; BB.add(win); WORLD.win = win;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 24), M('#3a3e30')); rim.position.copy(win.position); rim.rotation.y = 0.35; BB.add(rim);
  for (const r of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { const fin = tbox(1.4, 0.06, 1.0, M('#5a6048')); fin.position.set(-2.6, 0, 0); const F_ = new THREE.Group(); F_.rotation.x = r; fin.position.z = 0.9; F_.add(fin); BB.add(F_); }
  const wing = tbox(1.6, 0.08, 5.2, M('#6a7052')); wing.position.set(0.2, -0.2, 0); BB.add(wing);
  const star = new THREE.Mesh(new THREE.CircleGeometry(0.35, 5), M('#f4f2ea')); star.position.set(-0.8, 0.0, 0.91); BB.add(star);
  BB.position.set(0, 30, 0); add(BB); WORLD.bomb = BB;

  // ================= nariz por dentro (x 100) =================
  const NS = new THREE.Group(); NS.position.set(100, 0, 0);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 8, 28, 1, true, Math.PI * 0.5, Math.PI), M('#3a3e34', { side: THREE.DoubleSide })); shell.rotation.x = Math.PI / 2; shell.position.set(0, 2.4, -1); NS.add(shell);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), M('#4a4e40')); back.position.set(0, 2.4, -4.2); NS.add(back);
  for (let i = 0; i < 9; i++) { const rv = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), M('#8a8e7a')); rv.position.set(-3.6 + i * 0.9, 4.6, -4.1); NS.add(rv); }
  const scr = new THREE.Mesh(new THREE.CircleGeometry(1.25, 32), toon({ map: canvasTex(screenTex()) })); scr.position.set(0, 2.6, -4.1); NS.add(scr); WORLD.screen = scr;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.1, 8, 32), M('#2b2c32')); ring.position.set(0, 2.6, -4.05); NS.add(ring);
  const floor = tbox(8, 0.2, 6, M('#2b2c26')); floor.position.set(0, 0.1, -1); NS.add(floor);
  for (const x of [-1.6, 0, 1.6]) { const perch = tbox(1.0, 0.12, 0.5, M('#8a6a44')); perch.position.set(x, 1.2, -2.6); NS.add(perch); const leg = tbox(0.1, 1.1, 0.1, M('#5a4a3a')); leg.position.set(x, 0.65, -2.6); NS.add(leg); }
  add(NS); lampAt(100, 3.6, 0, 0xfff0d0, 6, 9);

  // ================= laboratório (x 200) =================
  const LB = new THREE.Group(); LB.position.set(200, 0, 0);
  const lf = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), TM(P.planks('#8a7a5a', 4), [3, 3])); lf.rotation.x = -Math.PI / 2; lf.position.y = 0.01; LB.add(lf);
  const lw = tbox(16, 5, 0.2, TM(siding('#cfd8c8'), [4, 2])); lw.position.set(0, 2.5, -2.6); LB.add(lw);
  const bench = tbox(3.2, 0.12, 1.2, M('#6a5a44')); bench.position.set(0, 1.0, -0.9); LB.add(bench);
  const bf = tbox(3.2, 0.9, 0.08, M('#5a4a34')); bf.position.set(0, 0.5, -0.32); LB.add(bf);
  const tscr = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.75), toon({ map: canvasTex(screenTex()) })); tscr.position.set(0.55, 1.5, -1.2); LB.add(tscr); WORLD.testScreen = tscr;
  const tbox_ = tbox(1.1, 0.95, 0.5, M('#5a5e64')); tbox_.position.set(0.55, 1.48, -1.48); LB.add(tbox_);
  for (const x of [-1.6, -1.0]) { const cage = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), M('#c9a043', { wireframe: true })); cage.position.set(x, 1.31, -1.1); LB.add(cage); }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), toon({ map: canvasTex(flagUS()) })); fl.position.set(-2.4, 3.1, -2.48); LB.add(fl);
  const board = tbox(2.4, 1.4, 0.06, M('#2f4a3a')); board.position.set(1.6, 3.0, -2.48); LB.add(board);
  const COMP = new THREE.Group(); COMP.position.set(4.2, 0, -1.6);
  for (let i = 0; i < 3; i++) { const cab = tbox(1.0, 2.6, 0.8, M('#8a9098')); cab.position.set(i * 1.05, 1.3, 0); COMP.add(cab);
    for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) { const led = new THREE.Mesh(new THREE.CircleGeometry(0.06, 8), M(['#ffd04a', '#c0302a', '#5aa05a'][(r + q + i) % 3])); led.position.set(i * 1.05 - 0.25 + q * 0.25, 1.9 - r * 0.25, 0.41); COMP.add(led); }
    for (const dx of [-0.2, 0.2]) { const reel = new THREE.Mesh(new THREE.CircleGeometry(0.17, 16), M('#2b2c32')); reel.position.set(i * 1.05 + dx, 0.9, 0.41); COMP.add(reel); } }
  LB.add(COMP); WORLD.comp = COMP;
  add(LB); lampAt(200, 3.4, 0.5, 0xfff0d8, 7, 9);

  // ================= gabinete dos generais (x 300) =================
  const OF = new THREE.Group(); OF.position.set(300, 0, 0);
  const of = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), TM(P.planks('#7a5a3a', 4), [3, 3])); of.rotation.x = -Math.PI / 2; of.position.y = 0.01; OF.add(of);
  const ow = tbox(14, 5, 0.2, TM(siding('#b8a888'), [4, 2])); ow.position.set(0, 2.5, -2.6); OF.add(ow);
  const desk = tbox(2.8, 0.12, 1.2, M('#5a3420')); desk.position.set(0, 1.0, -0.9); OF.add(desk);
  const dfront = tbox(2.8, 0.9, 0.08, M('#4a2a18')); dfront.position.set(0, 0.5, -0.32); OF.add(dfront);
  const DR = new THREE.Group(); DR.position.set(0.6, 0.7, -0.6);
  const dbox = tbox(1.0, 0.3, 0.7, M('#6a4024')); DR.add(dbox); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M('#c9a043')); knob.position.set(0, 0, 0.36); DR.add(knob);
  OF.add(DR); WORLD.drawer = DR;
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.25), toon({ map: canvasTex(labelTex('GAVETA', '#e8dcc0', '#241726', 70)) })); lab.position.set(0.6, 0.98 - 0.1, -0.24); lab.scale.set(0.6, 0.6, 1); OF.add(lab);
  const cab = tbox(0.9, 2.0, 0.7, M('#6a7268')); cab.position.set(-2.6, 1.0, -2.1); OF.add(cab);
  const f2 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), toon({ map: canvasTex(flagUS()) })); f2.position.set(2.4, 3.1, -2.48); OF.add(f2);
  const mapb = tbox(2.0, 1.2, 0.06, M('#d8c8a0')); mapb.position.set(-0.6, 3.1, -2.48); OF.add(mapb);
  add(OF); lampAt(300, 3.4, 0.5, 0xfff0d8, 7, 9);
};

/** st: bomb [x,y,z,yaw,roll,pitch], drawer 0..1, comp (0/1 visível), t */
export const worldAt = (f, st) => {
  const b = st.bomb || [0, 30, 0, 0, 0, 0]; WORLD.bomb.position.set(b[0], b[1], b[2]); WORLD.bomb.rotation.set(b[4] || 0, b[3] || 0, b[5] || 0, 'YXZ');
  WORLD.drawer.position.z = -0.6 + 0.55 * (st.drawer || 0);
  WORLD.comp.visible = !!st.comp;
};
