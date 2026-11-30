// world.js — EP03 "O micro-ondas e os dois dólares": laboratório de 1945 e sets afastados.
// Laboratório na origem (parede do fundo z = -6, laterais x = ±7). Fábrica (x = 60), escolinha e quarto (x = -60), escritório (x = 40, z = 30),
// parede de micro-ondas do gancho (x = 0, z = 60).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp, spring } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const glowMat = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });

export const LIGHTS = {
  lab: { sun: [10, 40, 30], sunCol: '#fff4e0', sunI: 1.9, hs: '#e8e4d8', hg: '#8a7a6a', hI: 1.35, top: '#a8c4e8', hor: '#e8ecf0', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.96], sat: 1.08, gain: 1.02, lift: [0.01, 0.01, 0.01], warm: 0.25, torch: 0.35, expo: 1.0 },
  day: { sun: [24, 52, 34], sunCol: '#fff2d6', sunI: 2.5, hs: '#b0c8ec', hg: '#7a8a5a', hI: 1.05, top: '#3f86d8', hor: '#d8e4f0', fogN: 40, fogF: 360, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.96], sat: 1.12, gain: 1.0, lift: [0.0, 0.005, 0.01], warm: 0.2, torch: 0, expo: 1.0 },
  old: { sun: [20, 45, 30], sunCol: '#ffe2b0', sunI: 2.2, hs: '#d8c4a0', hg: '#7a6a4a', hI: 1.1, top: '#c8b48a', hor: '#efe0c0', fogN: 30, fogF: 260, sunSize: 0, stars: 0,
    card: [1.06, 0.95, 0.8], sat: 0.32, gain: 1.02, lift: [0.07, 0.04, 0.0], warm: 1.0, torch: 0, expo: 1.0 },
  candle: { sun: [-10, 30, 20], sunCol: '#6a6aa0', sunI: 0.35, hs: '#3a3a6a', hg: '#2a2026', hI: 0.45, top: '#141838', hor: '#2a2a48', fogN: 15, fogF: 120, sunSize: 0, stars: 1,
    card: [1.0, 0.86, 0.7], sat: 0.65, gain: 1.1, lift: [0.04, 0.02, 0.0], warm: 0.8, torch: 1.4, expo: 1.05 },
  office: { sun: [10, 35, 30], sunCol: '#ffe8c8', sunI: 1.8, hs: '#e8dcc8', hg: '#7a5a42', hI: 1.3, top: '#a8c4e8', hor: '#efe6d6', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 0.99, 0.92], sat: 1.06, gain: 1.02, lift: [0.01, 0.005, 0.0], warm: 0.45, torch: 0.3, expo: 1.0 },
};
const C = (s) => new THREE.Color(s);
export const mixLight = (A, B, t) => { const o = {}; for (const k in A) { const a = A[k], b = B[k]; o[k] = typeof a === 'number' ? lerp(a, b, t) : Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : '#' + C(a).lerp(C(b), t).getHexString(); } return o; };
const lamps = [];
export const applyLight = (L, center = [0, -2]) => {
  setShadowCenter(center[0], center[1], 18);
  const d = new THREE.Vector3(...L.sun).normalize();
  sun.position.set(center[0] + d.x * 80, d.y * 80, center[1] + d.z * 80); sun.color.set(L.sunCol); sun.intensity = L.sunI;
  hemi.color.set(L.hs); hemi.groundColor.set(L.hg); hemi.intensity = L.hI;
  const u = sky.material.uniforms; u.top.value.set(L.top); u.hor.value.set(L.hor); u.sunDir.value.copy(d); u.sunCol.value.set(L.sunCol); u.sunSize.value = L.sunSize; u.stars.value = L.stars;
  scene.fog.color.set(L.hor); scene.fog.near = L.fogN; scene.fog.far = L.fogF; post.fogCol.set(L.hor);
  cardTint.setRGB(...L.card); post.sat = L.sat; post.gain = L.gain; post.lift.setRGB(...L.lift); post.warm = L.warm; post.exposure = L.expo;
  for (const l of lamps) l.light.intensity = l.base * L.torch;
};
const lampAt = (x, y, z, col = 0xfff0d0, base = 10, dist = 9) => { const l = new THREE.PointLight(col, 0, dist, 1.6); l.position.set(x, y, z); scene.add(l); lamps.push({ light: l, base }); return l; };

export const build = () => {
  // ================= laboratório =================
  const fl = canvasTex(P.tilesFloor()); fl.repeat.set(7, 6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), toon({ map: fl })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0); add(floor); floor.castShadow = false;
  const wt = canvasTex(P.labWall()); wt.repeat.set(3, 1);
  const back = tbox(14, 4.2, 0.3, toon({ map: wt })); back.position.set(0, 2.1, -6.15); add(back);
  for (const sx of [-1, 1]) { const sw = tbox(0.3, 4.2, 12, toon({ map: wt })); sw.position.set(sx * 7.15, 2.1, 0); add(sw); }
  for (const x of [-4.5, 4.5]) { const win = tbox(2.2, 1.4, 0.05, glowMat(1.6, 1.7, 1.8)); win.position.set(x, 2.9, -5.98); win.userData.nd = 'world'; add(win);
    const fr = tbox(2.4, 0.1, 0.1, M('#5a4a3a')); fr.position.set(x, 2.9, -5.95); add(fr); const fr2 = tbox(0.1, 1.5, 0.1, M('#5a4a3a')); fr2.position.set(x, 2.9, -5.95); add(fr2); }
  for (const x of [-3, 0, 3]) { const sh = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.35, 16, 1, true), M('#2f5a4a', { side: THREE.DoubleSide })); sh.position.set(x, 3.6, -1); add(sh);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), glowMat(3, 2.7, 2.2)); bulb.position.set(x, 3.45, -1); bulb.userData.nd = 'hide'; add(bulb); lampAt(x, 3.3, -1, 0xfff0d0, 9, 8); }
  // bancadas
  const bench = (x, z, w = 2.4, d = 0.9) => { const top = tbox(w, 0.08, d, M('#5a4a3a')); top.position.set(x, 0.92, z); add(top);
    for (const sx of [-1, 1]) { const leg = tbox(0.08, 0.9, d - 0.1, M('#3a3030')); leg.position.set(x + sx * (w / 2 - 0.1), 0.45, z); add(leg); } };
  bench(1.6, -2.2); bench(-3.2, -2.6); bench(3.6, -4.6, 3, 0.8);
  // magnetron: armário de instrumentos + tubo brilhante + corneta apontando para +z
  const mag = new THREE.Group(); mag.position.set(-0.4, 0, -4.9);
  const cab = tbox(1.3, 1.9, 0.7, [M('#5a6a6a'), M('#5a6a6a'), M('#4a5858'), M('#4a5858'), TM(P.panel()), M('#5a6a6a')]); cab.position.y = 0.95; mag.add(cab);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 14), glowMat(2.2, 1.0, 2.6)); tube.position.set(0, 2.15, 0); tube.userData.nd = 'hide'; mag.add(tube); WORLD.tube = tube;
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.12, 0.7, 4, 1, true), M('#c9a040', { side: THREE.DoubleSide })); horn.rotation.x = Math.PI / 2; horn.rotation.y = Math.PI / 4; horn.position.set(0.25, 1.3, 0.7); mag.add(horn);
  add(mag); WORLD.horn = [-0.15, 1.3, -3.85]; lampAt(-0.4, 2.2, -4.4, 0xc080ff, 6, 4); WORLD.tubeLight = lamps[lamps.length - 1];
  // osciloscópio e caixas na bancada do fundo
  const osc = tbox(0.6, 0.45, 0.45, M('#4a5858')); osc.position.set(3.0, 1.18, -4.6); add(osc); const scr = tbox(0.36, 0.26, 0.02, glowMat(0.3, 1.6, 0.6)); scr.position.set(3.0, 1.2, -4.37); add(scr); WORLD.osc = scr;
  for (let i = 0; i < 4; i++) { const b = tbox(0.35, 0.25, 0.3, M(['#8a6a4a', '#5a6a7a', '#7a2430', '#3d5f3a'][i])); b.position.set(4.0 + i * 0.4, 1.09, -4.6); add(b); }
  // radar de bancada (prato girando)
  const dishG = new THREE.Group(); dishG.position.set(-3.6, 0.96, -2.7); const mast = tbox(0.08, 0.5, 0.08, M('#3a3030')); mast.position.y = 0.25; dishG.add(mast);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 3.5), M('#c9ccd2', { side: THREE.DoubleSide })); dish.rotation.x = Math.PI / 2.4; dish.position.y = 0.55; dishG.add(dish); add(dishG); WORLD.benchDish = dishG;
  // chaleira (ovo) na bancada da frente
  const ket = new THREE.Group(); ket.position.set(2.3, 0.96, -2.15);
  const kb = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.3, 16), M('#b8bcc2')); kb.position.y = 0.15; ket.add(kb);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M('#a8acb2')); lid.position.y = 0.3; ket.add(lid);
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.25, 8), M('#a8acb2')); sp.rotation.z = -0.9; sp.position.set(0.25, 0.2, 0); ket.add(sp);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), M('#1b1512')); hole.position.set(0, 0.16, 0.245); ket.add(hole);
  add(ket); WORLD.kettle = [2.3, 1.14, -2.15]; WORLD.ketLid = lid;
  // protótipo de forno (caixa com janela que acende) na bancada da esquerda
  const oven = new THREE.Group(); oven.position.set(-3.0, 0.96, -2.4);
  const ob = tbox(0.75, 0.48, 0.5, M('#d9d6cf')); ob.position.y = 0.24; oven.add(ob);
  const ow = tbox(0.42, 0.3, 0.02, glowMat(0.25, 0.22, 0.2)); ow.position.set(-0.1, 0.25, 0.26); oven.add(ow); WORLD.ovenWin = ow;
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10), M('#2b211b')); knob.rotation.x = Math.PI / 2; knob.position.set(0.27, 0.32, 0.26); oven.add(knob);
  add(oven); WORLD.oven = [-3.0, 1.2, -2.4];
  // o primeiro micro-ondas: armário de quase 2 m (aparece na tomada dele)
  const big = new THREE.Group(); big.position.set(2.6, 0, 1.2);
  const bb = tbox(0.95, 1.8, 0.75, M('#b8bcc2')); bb.position.y = 0.9; big.add(bb);
  const bw = tbox(0.55, 0.4, 0.02, glowMat(0.9, 0.55, 0.25)); bw.position.set(0, 1.15, 0.385); big.add(bw); WORLD.bigWin = bw;
  for (let i = 0; i < 6; i++) { const v = tbox(0.6, 0.03, 0.02, M('#6a6e74')); v.position.set(0, 0.35 + i * 0.07, 0.385); big.add(v); }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), M('#8a8e94')); pipe.position.set(-0.55, 0.8, -0.2); big.add(pipe);
  add(big); WORLD.big = big; big.visible = false;

  // ================= fábrica (x = 60) =================
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), toon({ map: (() => { const t = canvasTex(P.grass('#7aa84e', 41)); t.repeat.set(30, 30); return t; })() }));
  lawn.rotation.x = -Math.PI / 2; lawn.position.set(60, -0.02, -10); add(lawn); lawn.castShadow = false;
  const road = tbox(6, 0.04, 40, M('#6a6a6a')); road.position.set(60, 0.01, 0); add(road); road.castShadow = false;
  const fac = tbox(26, 9, 12, toon({ map: canvasTex(P.brick('#a5523b', 32)) }), 3); fac.position.set(60, 4.5, -28); add(fac);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) { const w = tbox(2.2, 1.8, 0.1, glowMat(0.7, 0.85, 1.0)); w.position.set(49 + k * 3.6, 2.4 + r * 3.6, -21.96); w.userData.nd = 'world'; add(w); }
  const door = tbox(3, 3.2, 0.1, M('#3a3030')); door.position.set(60, 1.6, -21.95); add(door);
  const chim = tbox(1.6, 8, 1.6, toon({ map: canvasTex(P.brick('#8a4232', 34)) }), 2); chim.position.set(52, 13, -30); add(chim); WORLD.chimney = [52, 17.2, -30];
  const rd = new THREE.Group(); rd.position.set(66, 9, -27); const rm = tbox(0.3, 2.4, 0.3, M('#3a3030')); rm.position.y = 1.2; rd.add(rm);
  const rdish = new THREE.Mesh(new THREE.SphereGeometry(1.8, 20, 8, 0, Math.PI * 2, 0, Math.PI / 3.2), M('#c9ccd2', { side: THREE.DoubleSide })); rdish.rotation.x = Math.PI / 2.3; rdish.position.y = 2.6; rd.add(rdish); add(rd); WORLD.roofDish = rd;
  const pole = tbox(0.15, 7, 0.15, M('#d9d6cf')); pole.position.set(58, 3.5, -14); add(pole);
  const flagC = (() => { const [c, g] = P.cv(380, 200); for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#c9373a'; g.fillRect(0, i * 200 / 13, 380, 200 / 13 + 1); }
    g.fillStyle = '#2f4a8a'; g.fillRect(0, 0, 150, 108); g.fillStyle = '#fff'; for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(14 + k * 24, 12 + r * 21, 4, 0, 7); g.fill(); } return c; })();
  const flag = tbox(1.9, 1.0, 0.04, toon({ map: canvasTex(flagC) })); flag.position.set(59.0, 6.4, -14); add(flag); WORLD.flag = flag;
  for (let i = 0; i < 6; i++) { const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), M('#5f9a42', { flatShading: true })); tr.position.set(44 + i * 6.5, 2.4, -16 - (i % 2) * 2); add(tr);
    const tk = tbox(0.3, 1.6, 0.3, M('#6a4a32')); tk.position.set(44 + i * 6.5, 0.8, -16 - (i % 2) * 2); add(tk); }

  // ================= escolinha (x = -60) e quarto à luz de vela (x = -60, z = 30) =================
  const lawn2 = lawn.clone(); lawn2.position.set(-60, -0.02, -6); add(lawn2);
  const school = new THREE.Group(); school.position.set(-60, 0, -14);
  const sb = tbox(8, 3.6, 6, TM(P.planks('#c9a46a', 10, false, 42)), 1.6); sb.position.y = 1.8; school.add(sb);
  const sr = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.4, 4), M('#7a2430')); sr.rotation.y = Math.PI / 4; sr.position.y = 4.8; school.add(sr);
  const bel = tbox(1.2, 1.6, 1.2, M('#f4efe2')); bel.position.set(0, 6.3, 2); school.add(bel); const belR = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.0, 4), M('#7a2430')); belR.rotation.y = Math.PI / 4; belR.position.set(0, 7.6, 2); school.add(belR);
  const sd = tbox(1.2, 2.2, 0.1, M('#5a3a26')); sd.position.set(0, 1.1, 3.02); school.add(sd);
  for (const x of [-2.6, 2.6]) { const w = tbox(1.2, 1.0, 0.06, M('#36475e')); w.position.set(x, 2.1, 3.02); school.add(w); }
  add(school);
  for (let i = 0; i < 8; i++) { const f = tbox(0.1, 0.8, 0.1, M('#f4efe2')); f.position.set(-66 + i * 1.6, 0.4, -9.5); add(f); }
  const fr3 = tbox(12, 0.08, 0.06, M('#f4efe2')); fr3.position.set(-60, 0.6, -9.5); add(fr3);
  const room = new THREE.Group(); room.position.set(-60, 0, 30);
  const rw = tbox(6, 3.2, 0.3, TM(P.planks('#7a5a3a', 8, true, 43)), 1.6); rw.position.set(0, 1.6, -2); room.add(rw);
  const rfl = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), M('#6a4a32')); rfl.rotation.x = -Math.PI / 2; rfl.position.set(0, 0.01, 0); room.add(rfl);
  const tbl = tbox(1.4, 0.08, 0.8, M('#8a5a34')); tbl.position.set(0.6, 0.75, -1.0); room.add(tbl); for (const sx of [-0.6, 0.6]) { const lg = tbox(0.08, 0.75, 0.6, M('#6a4326')); lg.position.set(0.6 + sx, 0.375, -1.0); room.add(lg); }
  const radio = tbox(0.5, 0.35, 0.3, M('#8a5a34')); radio.position.set(0.95, 0.97, -1.15); room.add(radio); const rgr = tbox(0.3, 0.2, 0.02, M('#d9b47a')); rgr.position.set(0.95, 0.98, -0.99); room.add(rgr);
  const cdl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8), M('#f4efe2')); cdl.position.set(0.2, 0.9, -1.1); room.add(cdl);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 8), glowMat(3.2, 1.8, 0.5)); flame.position.set(0.2, 1.05, -1.1); flame.userData.nd = 'hide'; room.add(flame); WORLD.candle = flame;
  add(room); lampAt(-59.8, 1.2, 29, 0xffa040, 9, 5);

  // ================= escritório (x = 40, z = 30) =================
  const off = new THREE.Group(); off.position.set(40, 0, 30);
  const ow2 = tbox(8, 3.6, 0.3, TM(P.woodPanel('#7a4b2a'), [1, 1]), 1.8); ow2.position.set(0, 1.8, -2.5); off.add(ow2);
  const ofl = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), M('#7a2430')); ofl.rotation.x = -Math.PI / 2; ofl.position.y = 0.01; off.add(ofl);
  const desk = tbox(2.2, 0.85, 1.0, M('#5a3a26')); desk.position.set(0, 0.42, -1.0); off.add(desk);
  const doc = tbox(0.42, 0.01, 0.3, M('#f4efe2')); doc.position.set(0.1, 0.86, -0.85); off.add(doc); WORLD.doc = doc;
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 16), M('#c9373a')); seal.position.set(0.22, 0.87, -0.8); off.add(seal); WORLD.seal = seal; seal.visible = false;
  const safe = tbox(0.9, 1.1, 0.8, M('#3a3e44')); safe.position.set(-2.4, 0.55, -1.9); off.add(safe);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 14), M('#c9ccd2')); dial.rotation.x = Math.PI / 2; dial.position.set(-2.4, 0.7, -1.48); off.add(dial); WORLD.safeDial = dial;
  const win3 = tbox(1.6, 1.2, 0.05, glowMat(1.5, 1.6, 1.7)); win3.position.set(2.2, 2.2, -2.33); off.add(win3);
  add(off); lampAt(40, 2.8, 29.5, 0xfff0d0, 8, 7);

  // ================= parede de micro-ondas do gancho (x = 0, z = 60) =================
  const wallM = new THREE.Group(); wallM.position.set(0, 0, 56); WORLD.mwWins = [];
  const kfl = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), toon({ map: (() => { const t = canvasTex(P.tilesFloor('#f4efe2', '#c9373a')); t.repeat.set(10, 5); return t; })() }));
  kfl.rotation.x = -Math.PI / 2; kfl.position.set(0, 0.01, 4); wallM.add(kfl);
  const kw = tbox(40, 8, 0.3, M('#9ec5e8')); kw.position.set(0, 4, -0.6); wallM.add(kw);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) { const x = -9.1 + k * 1.4, y = 0.9 + r * 1.05;
    const box = tbox(1.2, 0.8, 0.6, M(['#f4efe2', '#d9d6cf', '#2b2f3a', '#c9373a'][(r * 3 + k) % 4])); box.position.set(x, y, 0); wallM.add(box);
    const w = tbox(0.62, 0.46, 0.02, glowMat(1.6, 1.15, 0.5)); w.position.set(x - 0.15, y, 0.31); wallM.add(w); WORLD.mwWins.push(w); }
  add(wallM);
};

/** estado do mundo por quadro */
export const worldAt = (f, st) => {
  const t = f / 30;
  if (WORLD.tube) { const k = 0.75 + 0.25 * Math.sin(t * 13) * Math.sin(t * 5.3); WORLD.tube.material.color.setRGB(2.2 * k, 1.0 * k, 2.6 * k); WORLD.tubeLight.base = 6 * k * (st.magOn ? 1.4 : 1); }
  WORLD.benchDish.rotation.y = t * 1.6; WORLD.roofDish.rotation.y = t * 0.9;
  WORLD.osc.material.color.setRGB(0.3, 1.2 + 0.4 * Math.sin(t * 20), 0.6);
  WORLD.flag.rotation.y = 0.18 * Math.sin(t * 3.4); WORLD.flag.position.z = -14 + 0.05 * Math.sin(t * 5);
  WORLD.big.visible = !!st.big; if (st.big) { WORLD.big.position.y = st.bigY || 0; WORLD.bigWin.material.color.setRGB(0.9 + 0.3 * Math.sin(t * 6), 0.55, 0.25); }
  const on = st.ovenOn || 0; WORLD.ovenWin.material.color.setRGB(0.25 + 1.6 * on * (0.85 + 0.15 * Math.sin(t * 9)), 0.22 + 1.1 * on, 0.2 + 0.4 * on);
  WORLD.ketLid.position.y = 0.3 + (st.ketPop || 0) * 0.35; WORLD.ketLid.rotation.z = (st.ketPop || 0) * 0.8;
  WORLD.candle.scale.y = 1 + 0.25 * Math.sin(t * 17) * Math.sin(t * 7);
  WORLD.seal.visible = !!st.seal; WORLD.doc.visible = !st.docGone; WORLD.safeDial.rotation.y = (st.safeSpin || 0) * 6;
  WORLD.mwWins.forEach((w, i) => { const k = 0.8 + 0.2 * Math.sin(t * 4 + i * 1.3); w.material.color.setRGB(1.6 * k, 1.15 * k, 0.5 * k); });
};
