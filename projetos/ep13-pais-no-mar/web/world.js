// world.js — EP13 "O país que cabe no mar" (Sealand, 1967).
// Mar do Norte (origem): forte de concreto com 2 pernas (x ±2,6) e convés no alto (DECK = 8,6), cabine com antena (x -2,5),
// mastro com a bandeira de Sealand (x 3,6, WORLD.flag sobe com st.flagUp), escada na perna direita (+z), barco que balança (WORLD.boat),
// trono com coroa só na tomada do herdeiro (WORLD.throne). Sala do rádio (x 100). Sala de estar do espectador (x -100).
// Salão dos dois retratos (x 200).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp } from './motion.js';

export const WORLD = {};
export const DECK = 8.6;
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });

export const LIGHTS = {
  sea: { sun: [30, 50, 40], sunCol: '#fff2dc', sunI: 2.4, hs: '#bcd2e8', hg: '#5a7a8a', hI: 1.1, top: '#3f82c8', hor: '#d8e6ee', fogN: 80, fogF: 520, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.96], sat: 1.08, gain: 1.0, lift: [0.0, 0.004, 0.012], warm: 0.18, torch: 0, expo: 1.0 },
  room: { sun: [10, 35, 30], sunCol: '#ffe6c0', sunI: 1.2, hs: '#e0d8c0', hg: '#4a4038', hI: 1.15, top: '#8a9a90', hor: '#c8c0a8', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 0.99, 0.92], sat: 1.06, gain: 1.0, lift: [0.01, 0.004, 0.0], warm: 0.45, torch: 1, expo: 1.0 },
  home: { sun: [20, 40, 30], sunCol: '#fff4e0', sunI: 1.6, hs: '#f0e8d8', hg: '#7a6a5a', hI: 1.2, top: '#9ac0dc', hor: '#e8e0d0', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.95], sat: 1.1, gain: 1.02, lift: [0.0, 0.004, 0.01], warm: 0.3, torch: 1, expo: 1.0 },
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

// ---------- texturas ----------
const water = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#3a7f9e'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,0.32)'; g.lineWidth = 4;
  for (let i = 0; i < 18; i++) { const x = rnd(i, 1) * 256, y = rnd(i, 2) * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 6, x + 28, y); g.stroke(); } return c; };
const concrete = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#a8a49a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(80,76,70,${0.08 + 0.15 * rnd(i, 3)})`; g.fillRect(rnd(i, 1) * 256, rnd(i, 2) * 256, 3, 3); }
  g.strokeStyle = 'rgba(70,66,60,0.35)'; g.lineWidth = 3; for (let y = 32; y < 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.fillStyle = 'rgba(120,80,50,0.25)'; for (let i = 0; i < 6; i++) g.fillRect(rnd(i, 7) * 256, rnd(i, 8) * 128, 6, 60 + 60 * rnd(i, 9)); return c; };
export const sealandFlag = () => { const [c, g] = P.cv(256, 160); g.fillStyle = '#c9302a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(0, 160); g.fill();
  g.fillStyle = '#1b1512'; g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 160); g.lineTo(0, 160); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 30; g.beginPath(); g.moveTo(-10, 166); g.lineTo(266, -6); g.stroke(); return c; };
const wallpaper = () => { const [c, g] = P.cv(128, 128); g.fillStyle = '#f0e2b8'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(200,150,90,0.35)';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(16 + i * 32, 16 + j * 32 + (i % 2) * 16, 5, 0, Math.PI * 2); g.fill(); } return c; };
const portrait = (mark) => { const [c, g] = P.cv(256, 320); g.fillStyle = '#c9a043'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#3a4a5a'; g.fillRect(18, 18, 220, 284);
  g.fillStyle = '#e8d4b0'; g.beginPath(); g.ellipse(128, 150, 52, 62, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#2b2f3a'; g.fillRect(64, 214, 128, 88);
  g.fillStyle = '#e8b53a'; g.beginPath(); g.moveTo(84, 98); g.lineTo(84, 60); g.lineTo(106, 82); g.lineTo(128, 52); g.lineTo(150, 82); g.lineTo(172, 60); g.lineTo(172, 98); g.closePath(); g.fill();
  g.fillStyle = '#ffe27a'; g.strokeStyle = '#241726'; g.lineWidth = 10; g.font = 'bold 110px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(mark, 128, 160); g.fillText(mark, 128, 160); return c; };

const wave = (mesh, base, t, amp = 0.16) => { const a = mesh.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = base[i * 3]; a.array[i * 3 + 2] = base[i * 3 + 2] + amp * Math.sin(t * 6 + x * 2.4) * (x + 1.2) / 2.4; } a.needsUpdate = true; };

export const build = () => {
  // ================= mar e forte (origem) =================
  const wt = canvasTex(water()); wt.repeat.set(160, 160);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(1400, 64), toon({ map: wt })); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.35; add(sea); sea.castShadow = false; WORLD.sea = wt;
  const conc = TM(concrete(), [2, 3]), concD = TM(concrete(), [3, 1]);
  for (const x of [-2.6, 2.6]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 10.4, 20), conc); leg.position.set(x, 3.0, 0); add(leg);
    const foam = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.16, 6, 24), M('#f4f6f8')); foam.rotation.x = Math.PI / 2; foam.position.set(x, -0.3, 0); add(foam); foam.castShadow = false; (WORLD.foam ||= []).push(foam); }
  const deck = tbox(10.4, 0.5, 6.2, concD); deck.position.set(0, DECK - 0.25, 0); add(deck);
  const rail = M('#c0302a');
  for (let i = 0; i <= 10; i++) for (const z of [-3.0]) { const p = tbox(0.08, 1.0, 0.08, rail); p.position.set(-5.1 + i * 1.02, DECK + 0.5, z); add(p); }
  for (const z of [-3.0]) { const r = tbox(10.3, 0.08, 0.08, rail); r.position.set(0, DECK + 1.0, z); add(r); }
  for (const x of [-5.1, 5.1]) { const r = tbox(0.08, 0.08, 6.1, rail); r.position.set(x, DECK + 1.0, 0); add(r); }
  // cabine com antena
  const hut = tbox(3.2, 2.4, 2.4, M('#d8d4c8')); hut.position.set(-2.6, DECK + 1.2, -1.6); add(hut);
  const roof = tbox(3.5, 0.18, 2.7, M('#5a5e64')); roof.position.set(-2.6, DECK + 2.5, -1.6); add(roof);
  const door = tbox(0.9, 1.7, 0.06, M('#3a5a7a')); door.position.set(-1.9, DECK + 0.85, -0.38); add(door);
  const win = tbox(0.8, 0.6, 0.06, M('#8ab0c8')); win.position.set(-3.2, DECK + 1.5, -0.38); add(win);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 5.2, 6), M('#5a5e64')); mast.position.set(-2.8, DECK + 5.1, -1.8); add(mast);
  for (let i = 0; i < 3; i++) { const bar = tbox(1.4 - 0.35 * i, 0.06, 0.06, M('#5a5e64')); bar.position.set(-2.8, DECK + 3.6 + i * 1.2, -1.8); add(bar); }
  // mastro e bandeira de Sealand
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.4, 6), M('#e8e4dc')); pole.position.set(3.6, DECK + 2.7, -1.8); add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4, 10, 1), toon({ map: canvasTex(sealandFlag()), side: THREE.DoubleSide })); flag.position.set(4.75, DECK + 4.6, -1.8); add(flag);
  WORLD.flag = flag; WORLD.flagBase = flag.geometry.attributes.position.array.slice();
  // escada na perna direita
  for (const dx of [-0.35, 0.35]) { const r = tbox(0.07, 9.2, 0.07, M('#5a5e64')); r.position.set(2.6 + dx, 4.1, 1.92); add(r); }
  for (let i = 0; i < 16; i++) { const r = tbox(0.7, 0.06, 0.06, M('#5a5e64')); r.position.set(2.6, -0.2 + i * 0.56, 1.92); add(r); }
  // barco
  const BT = new THREE.Group(); BT.position.set(2.9, -0.3, 4.2); BT.rotation.y = 0.25;
  const hull = tbox(1.7, 0.7, 3.6, M('#f2ece0')); hull.position.y = 0.2; BT.add(hull); const strip = tbox(1.72, 0.16, 3.62, M('#2f6a9a')); strip.position.y = 0.42; BT.add(strip);
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.85, 1.3, 3), M('#f2ece0')); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 6; bow.position.set(0, 0.2, 2.4); BT.add(bow);
  const cab = tbox(1.2, 0.7, 1.0, M('#d8d4c8')); cab.position.set(0, 0.9, 0.4); BT.add(cab);
  add(BT); WORLD.boat = BT;
  // trono (só na tomada do herdeiro)
  const TH = new THREE.Group(); TH.position.set(0.6, DECK, 0.6);
  const seat = tbox(1.3, 0.55, 1.1, M('#a8243a')); seat.position.y = 0.5; TH.add(seat); const back = tbox(1.3, 2.0, 0.22, M('#c9a043')); back.position.set(0, 1.3, -0.5); TH.add(back);
  for (const dx of [-0.7, 0.7]) { const a = tbox(0.16, 0.5, 1.1, M('#c9a043')); a.position.set(dx, 0.95, 0); TH.add(a); }
  add(TH); WORLD.throne = TH;

  // ================= sala do rádio (x 100) =================
  const RR = new THREE.Group(); RR.position.set(100, 0, 0);
  const rf = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), TM(P.planks('#8a6a4a', 3), [3, 3])); rf.rotation.x = -Math.PI / 2; rf.position.y = 0.01; RR.add(rf);
  const rw = tbox(12, 5, 0.2, M('#7a9a8a')); rw.position.set(0, 2.5, -2.6); RR.add(rw);
  const rs = tbox(0.2, 5, 8, M('#6a8a7a')); rs.position.set(-4.2, 2.5, 1); RR.add(rs);
  const cons = tbox(2.8, 1.2, 0.9, M('#4a4e56')); cons.position.set(0.6, 0.6, -1.9); RR.add(cons);
  const panel = tbox(2.8, 1.4, 0.3, M('#5a5e64')); panel.position.set(0.6, 1.9, -2.3); RR.add(panel);
  WORLD.dials = []; for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12), M('#e8e0c8')); d.rotation.x = Math.PI / 2; d.position.set(-0.2 + i * 0.5, 1.75, -2.12); RR.add(d); WORLD.dials.push(d); }
  for (let i = 0; i < 2; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.2, 18), M('#2b2c32')); sp.rotation.x = Math.PI / 2; sp.position.set(-2.4 + i * 6, 2.4, -2.45); RR.add(sp); }
  const rwin = tbox(1.6, 1.0, 0.06, M('#9ac0dc')); rwin.position.set(-2.6, 3.2, -2.48); RR.add(rwin);
  add(RR); lampAt(100.4, 3.2, 0, 0xffe0b0, 7, 9);

  // ================= sala de estar do espectador (x -100) =================
  const LV = new THREE.Group(); LV.position.set(-100, 0, 0);
  const lf = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), TM(P.planks('#b88a5a', 5), [3, 3])); lf.rotation.x = -Math.PI / 2; lf.position.y = 0.01; LV.add(lf);
  const lw = tbox(14, 5, 0.2, TM(wallpaper(), [6, 2])); lw.position.set(0, 2.5, -2.4); LV.add(lw);
  const lwin = tbox(2.0, 1.4, 0.06, M('#9ac0dc')); lwin.position.set(-2.6, 2.6, -2.28); LV.add(lwin);
  for (const dx of [-1.06, 1.06]) { const cu = tbox(0.3, 1.8, 0.08, M('#c0503a')); cu.position.set(-2.6 + dx, 2.6, -2.22); LV.add(cu); }
  const pic = tbox(1.0, 0.8, 0.06, M('#c9a043')); pic.position.set(2.2, 2.8, -2.28); LV.add(pic); const pic2 = tbox(0.8, 0.6, 0.07, M('#5a8a6a')); pic2.position.set(2.2, 2.8, -2.26); LV.add(pic2);
  const sofa = tbox(3.6, 0.55, 1.2, M('#8a4a3a')); sofa.position.set(0, 0.45, -1.4); LV.add(sofa); const sb = tbox(3.6, 0.9, 0.3, M('#8a4a3a')); sb.position.set(0, 1.0, -1.95); LV.add(sb);
  for (const dx of [-1.9, 1.9]) { const ar = tbox(0.3, 0.8, 1.2, M('#743a2e')); ar.position.set(dx, 0.6, -1.4); LV.add(ar); }
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 0.5, 12), M('#f2d48a')); lamp.position.set(3.6, 1.9, -1.6); LV.add(lamp);
  const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 6), M('#2b2c32')); lp.position.set(3.6, 0.85, -1.6); LV.add(lp);
  add(LV); lampAt(-99, 3, 1, 0xfff0d8, 6, 10);

  // ================= salão dos retratos (x 200) =================
  const HL = new THREE.Group(); HL.position.set(200, 0, 0);
  const hf = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), M('#5a2a2a')); hf.rotation.x = -Math.PI / 2; hf.position.y = 0.01; HL.add(hf);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 10), M('#a8243a')); carpet.rotation.x = -Math.PI / 2; carpet.position.y = 0.02; HL.add(carpet);
  const hw = tbox(14, 6, 0.2, M('#d8cfb8')); hw.position.set(0, 3, -2.6); HL.add(hw);
  for (const [dx, mk] of [[-1.7, '?'], [1.7, '?']]) { const fr = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.4), toon({ map: canvasTex(portrait(mk)) })); fr.position.set(dx, 3.0, -2.48); HL.add(fr); }
  add(HL); lampAt(200, 3.6, 0.5, 0xfff0d8, 7, 9);
};

/** estado por quadro: st.flagUp (0..1 a bandeira sobe), st.throne (bool), st.dial (0..1 ponteiros), st.t */
export const worldAt = (f, st) => {
  const t = st.t ?? f / 30;
  WORLD.sea.offset.set(t * 0.012, t * 0.02);
  wave(WORLD.flag, WORLD.flagBase, t);
  const up = st.flagUp ?? 1; WORLD.flag.position.y = DECK + 0.9 + 3.7 * up;
  WORLD.boat.position.y = -0.3 + 0.1 * Math.sin(t * 2.2); WORLD.boat.rotation.z = 0.05 * Math.sin(t * 1.8); WORLD.boat.rotation.x = 0.03 * Math.sin(t * 2.6);
  WORLD.foam.forEach((m, i) => { const s = 1 + 0.06 * Math.sin(t * 3 + i); m.scale.set(s, s, 1); });
  WORLD.throne.visible = !!st.throne;
  WORLD.dials.forEach((d, i) => { d.rotation.y = (st.dial ?? 0) * (2 + i) + 0.3 * Math.sin(t * 2 + i); });
};
