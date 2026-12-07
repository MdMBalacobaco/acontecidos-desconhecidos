// world.js — EP11 "A onda de melaço" (Boston, 1919) + a SUA rua (hoje).
// Boston (origem): rua de paralelepípedo ao longo de z, sobrados de tijolo dos dois lados (x ±9), trilho elevado do trem cruzando a rua
// (z -18, altura 5, WORLD.bend = vão que entorta), casa de madeira (x -5.5, z -8, WORLD.house = tomba), tanque gigante no fim (z -62).
// O melaço: plano marrom brilhante (WORLD.flood, sobe com st.flood). Neve no chão (st.snow).
// Sua rua (x -100): casinhas coloridas, gramado, caixa de correio. Escritório da empresa (x 100). Tribunal (x 200).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const glowMat = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });

export const LIGHTS = {
  today: { sun: [30, 55, 40], sunCol: '#fff4dc', sunI: 2.5, hs: '#bcd6f2', hg: '#8a9a5a', hI: 1.05, top: '#3a8ae0', hor: '#d8eaf6', fogN: 90, fogF: 500, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.96], sat: 1.12, gain: 1.0, lift: [0.0, 0.004, 0.01], warm: 0.2, torch: 0, expo: 1.0 },
  winter: { sun: [-25, 35, 30], sunCol: '#eef2f8', sunI: 1.9, hs: '#c8d4e4', hg: '#8a8478', hI: 1.1, top: '#7a9cc8', hor: '#dfe6ee', fogN: 70, fogF: 420, sunSize: 0, stars: 0,
    card: [0.99, 0.99, 1.02], sat: 0.98, gain: 1.0, lift: [0.0, 0.006, 0.02], warm: 0.05, torch: 0, expo: 1.0 },
  warm: { sun: [20, 50, 40], sunCol: '#ffe8c0', sunI: 2.6, hs: '#d8dcec', hg: '#8a7a5a', hI: 1.05, top: '#4a90dc', hor: '#e8e4dc', fogN: 70, fogF: 420, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.94], sat: 1.08, gain: 1.0, lift: [0.01, 0.004, 0.0], warm: 0.35, torch: 0, expo: 1.0 },
  dusk: { sun: [-30, 18, 30], sunCol: '#e8b890', sunI: 1.3, hs: '#a8a8c0', hg: '#4a3a30', hI: 0.95, top: '#5a6a8a', hor: '#c8a890', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [0.98, 0.95, 0.94], sat: 0.85, gain: 0.97, lift: [0.01, 0.0, 0.02], warm: 0.2, torch: 0, expo: 0.97 },
  office: { sun: [10, 35, 30], sunCol: '#ffe0b0', sunI: 1.2, hs: '#d8c8b0', hg: '#4a3a2a', hI: 1.15, top: '#8a9aaa', hor: '#c8c0b0', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 0.99, 0.92], sat: 1.05, gain: 1.0, lift: [0.01, 0.004, 0.0], warm: 0.45, torch: 1, expo: 1.0 },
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
const lampAt = (x, y, z, col = 0xfff0d0, base = 10, dist = 9) => { const l = new THREE.PointLight(col, 0, dist, 1.6); l.position.set(x, y, z); scene.add(l); lamps.push({ light: l, base }); return l; };

// ---------- texturas ----------
const brickFront = (seed) => { const [c, g] = P.cv(256, 256); g.fillStyle = ['#9a4a34', '#8a4030', '#a8583a', '#7a3a2e'][seed % 4]; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(40,20,16,0.25)'; g.lineWidth = 2; for (let y = 0; y < 256; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { g.fillStyle = '#efe6d0'; g.fillRect(28 + k * 80, 26 + r * 80, 44, 54); g.fillStyle = '#3a4a5a'; g.fillRect(34 + k * 80, 32 + r * 80, 32, 42); } return c; };
const tankTex = () => { const [c, g] = P.cv(512, 256); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 256); g.fillStyle = 'rgba(40,40,50,0.55)';
  for (let r = 1; r < 6; r++) { for (let x = 4; x < 512; x += 16) { g.beginPath(); g.arc(x, r * 42, 3, 0, 7); g.fill(); } }
  g.strokeStyle = 'rgba(40,40,50,0.35)'; g.lineWidth = 3; for (let x = 0; x < 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } return c; };
const syrup = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#6a3410'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(${200 + 40 * rnd(i, 1)},${120 + 40 * rnd(i, 2)},60,0.55)`; g.lineWidth = 3 + 4 * rnd(i, 3); const x = rnd(i, 4) * 256, y = rnd(i, 5) * 256;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 30, y - 10, x + 50, y + 14, x + 90, y); g.stroke(); } return c; };
const suburb = (seed) => { const [c, g] = P.cv(256, 256); g.fillStyle = ['#f2c8a0', '#a8d0e8', '#f4e0a0', '#c8e0b0'][seed % 4]; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 2; k++) { g.fillStyle = '#ffffff'; g.fillRect(40 + k * 120, 70, 60, 60); g.fillStyle = '#5a8ab0'; g.fillRect(46 + k * 120, 76, 48, 48); g.fillStyle = '#ffffff'; g.fillRect(68 + k * 120, 76, 4, 48); }
  g.fillStyle = '#7a4a2a'; g.fillRect(110, 170, 40, 86); return c; };
const panel = (a, b) => { const [c, g] = P.cv(256, 256); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.strokeStyle = b; g.lineWidth = 8; for (let i = 0; i < 4; i++) g.strokeRect(10 + i * 64, 20, 44, 216); return c; };
const tankWindow = () => { const [c, g] = P.cv(256, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#9ab8dc'); gr.addColorStop(1, '#dce6ee'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#8a6a4a'; g.fillRect(60, 110, 136, 146); g.fillStyle = '#7a5a3a'; g.beginPath(); g.ellipse(128, 110, 68, 14, 0, 0, 7); g.fill(); g.fillStyle = '#9a4a34'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 200, 50, 56); return c; };

export const build = () => {
  // ================= Boston, 1919 (origem) =================
  const st = canvasTex(P.cobbles('#9a948a', 7)); st.repeat.set(6, 40);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(14, 220), toon({ map: st })); street.rotation.x = -Math.PI / 2; street.position.set(0, 0, -60); add(street); street.castShadow = false;
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(400, 48), M('#8a8478')); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -0.02; add(gnd); gnd.castShadow = false;
  for (const sx of [-1, 1]) { const sw = tbox(2.4, 0.2, 220, M('#a8a49c')); sw.position.set(sx * 8.2, 0.1, -60); add(sw); }
  for (let i = 0; i < 18; i++) for (const sx of [-1, 1]) { if (sx < 0 && i === 2) continue; const h = 9 + 4 * rnd(i, sx + 3), w = 6;
    const b = tbox(6, h, w, TM(brickFront(i + (sx > 0 ? 7 : 0)), [1, h / 9])); b.position.set(sx * 12.5, h / 2, 6 - i * 6.2); add(b);
    const cor = tbox(6.4, 0.5, w + 0.4, M('#5a4a40')); cor.position.set(sx * 12.5, h + 0.2, 6 - i * 6.2); add(cor); }
  // casa de madeira que tomba
  const HG = new THREE.Group(); HG.position.set(-10.5, 0, -6.4);
  const hb = tbox(5, 6, 5.6, TM(P.planks('#c9b07a', 8, true, 21), [2, 2])); hb.position.set(0, 3, 0); HG.add(hb);
  const hr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.2, 2.6, 4, 1), M('#5a4a40', { flatShading: true })); hr.rotation.y = Math.PI / 4; hr.position.y = 7.3; HG.add(hr);
  for (const y of [1.6, 4.2]) { const w = tbox(0.1, 1.2, 1.0, M('#3a4a5a')); w.position.set(2.55, y, 1.2); HG.add(w); const w2 = w.clone(); w2.position.z = -1.2; HG.add(w2); }
  add(HG); WORLD.house = HG;
  // trilho elevado (vão central entorta)
  const steel = M('#3a3c44');
  for (const x of [-24, -16, 16, 24]) for (const z of [-17, -19.4]) { const col = tbox(0.5, 5, 0.5, steel); col.position.set(x, 2.5, z); add(col); }
  for (const [x0, x1] of [[-40, -8], [8, 40]]) { const g = tbox(x1 - x0, 0.8, 3, steel); g.position.set((x0 + x1) / 2, 5.4, -18.2); add(g);
    const r = tbox(x1 - x0, 0.15, 0.15, M('#8a8a92')); r.position.set((x0 + x1) / 2, 5.9, -17.6); add(r); const r2 = r.clone(); r2.position.z = -18.8; add(r2); }
  WORLD.bend = [];
  for (const sx of [-1, 1]) { const BG = new THREE.Group(); BG.position.set(sx * 8, 5.4, -18.2);
    const bg = tbox(8.05, 0.8, 3, steel); bg.position.x = -sx * 4; BG.add(bg); const br = tbox(8.05, 0.15, 0.15, M('#8a8a92')); br.position.set(-sx * 4, 0.5, 0.6); BG.add(br); const br2 = br.clone(); br2.position.z = -0.6; BG.add(br2);
    for (let i = 0; i < 3; i++) { const x = tbox(0.12, 0.8, 3.1, M('#2b2c32')); x.position.set(-sx * (1.2 + i * 2.6), 0, 0); BG.add(x); }
    add(BG); WORLD.bend.push([BG, sx]); }
  // o tanque
  const tm = canvasTex(tankTex()); tm.repeat.set(3, 1);
  const tankMat = toon({ map: tm, color: new THREE.Color('#9aa0a8') });
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 15, 48, 1), tankMat); tank.position.set(0, 7.5, -62); add(tank);
  const lid = new THREE.Mesh(new THREE.ConeGeometry(13.4, 2.4, 48), M('#7a7e86')); lid.position.set(0, 16.2, -62); add(lid);
  WORLD.tank = [tank, lid]; WORLD.tankMat = tankMat; WORLD.tankPos = [0, 7.5, -62];
  // escadinha + passarela do tanque
  for (let i = 0; i < 14; i++) { const st2 = tbox(1.2, 0.1, 0.4, M('#5a5a62')); st2.position.set(-6 + i * 0.35, 0.5 + i * 1.05, -50.4 + i * 0.05); add(st2); WORLD.tank.push(st2); }
  // neve
  WORLD.snow = [];
  for (let i = 0; i < 40; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.6 + 0.8 * rnd(i, 1), 10, 6), M('#f4f6fa')); s.scale.y = 0.18; s.position.set((rnd(i, 2) > 0.5 ? 1 : -1) * (6.6 + 2.6 * rnd(i, 3)), 0.15, 8 - 80 * rnd(i, 4)); add(s); WORLD.snow.push(s); }
  // postes de gás
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 6), M('#2b2f3a')); p.position.set(sx * 7.3, 1.8, 2 - i * 12); add(p);
    const l = tbox(0.36, 0.5, 0.36, M('#f4efe2')); l.position.set(sx * 7.3, 3.8, 2 - i * 12); add(l); }
  // o melaço (plano) — sobe com st.flood
  const sy = canvasTex(syrup()); sy.repeat.set(4, 30);
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(26, 230), toon({ map: sy })); flood.rotation.x = -Math.PI / 2; flood.position.set(0, 0.05, -60); flood.visible = false; add(flood);
  WORLD.flood = flood; WORLD.syrup = sy;

  // ================= sua rua, hoje (x -100) =================
  const SR = new THREE.Group(); SR.position.set(-100, 0, 0);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(60, 200), toon({ map: canvasTex(P.grass('#7ab452', 4), [20, 60]) })); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, 0.0, -60); SR.add(lawn);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 200), M('#4a4c54')); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, -60); SR.add(road);
  for (let i = 0; i < 20; i++) { const d = tbox(0.25, 0.02, 2.2, M('#f2d24a')); d.position.set(0, 0.04, 4 - i * 6); SR.add(d); }
  for (const sx of [-1, 1]) { const sw = tbox(2, 0.18, 200, M('#c8c4bc')); sw.position.set(sx * 5.5, 0.09, -60); SR.add(sw); }
  for (let i = 0; i < 12; i++) for (const sx of [-1, 1]) { const hh = tbox(7, 4.5, 6, TM(suburb(i + (sx > 0 ? 2 : 0)), [1, 1])); hh.position.set(sx * 11.5, 2.25, 2 - i * 10); SR.add(hh);
    const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 5.4, 2.4, 4, 1), M(['#c9373a', '#4a5a7a', '#5a4a40'][(i + (sx > 0 ? 1 : 0)) % 3], { flatShading: true })); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.9; rf.position.set(sx * 11.5, 5.7, 2 - i * 10); SR.add(rf); }
  const mb = tbox(0.5, 0.45, 0.8, M('#2f5a9a')); mb.position.set(4.9, 1.2, 0.6); SR.add(mb); const mbp = tbox(0.1, 1.0, 0.1, M('#5a3b22')); mbp.position.set(4.9, 0.5, 0.6); SR.add(mbp);
  const flag = tbox(0.05, 0.3, 0.12, M('#c9373a')); flag.position.set(5.17, 1.4, 0.4); SR.add(flag);
  for (let i = 0; i < 8; i++) { const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), M(i % 2 ? '#4a8a3a' : '#5a9a44', { flatShading: true })); tr.position.set((i % 2 ? 1 : -1) * 7.5, 3.2, -4 - i * 9); SR.add(tr);
    const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.4, 6), M('#6a4a32')); tk.position.set((i % 2 ? 1 : -1) * 7.5, 1.2, -4 - i * 9); SR.add(tk); }
  add(SR);
  const flood2 = new THREE.Mesh(new THREE.PlaneGeometry(30, 200), toon({ map: sy })); flood2.rotation.x = -Math.PI / 2; flood2.position.set(-100, 0.06, -100); flood2.visible = false; add(flood2); WORLD.flood2 = flood2;

  // ================= escritório da empresa (x 100) =================
  const OF = new THREE.Group(); OF.position.set(100, 0, 0);
  const of = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), TM(P.planks('#7a5034', 8, false, 51), [3, 3])); of.rotation.x = -Math.PI / 2; of.position.y = 0.01; OF.add(of);
  const ow = tbox(12, 4.4, 0.2, TM(panel('#6a8a7a', '#5a7a6a'), [3, 1])); ow.position.set(0, 2.2, -2.8); OF.add(ow);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: canvasTex(tankWindow()), fog: false })); win.position.set(-1.6, 2.5, -2.68); win.userData.nd = 'hide'; OF.add(win);
  const wf = tbox(2.0, 0.12, 0.12, M('#f4efe2')); for (const y of [1.6, 3.4]) { const b = wf.clone(); b.position.set(-1.6, y, -2.62); OF.add(b); }
  const desk = tbox(2.4, 0.9, 1.0, M('#5a3420')); desk.position.set(0.8, 0.45, -1.6); OF.add(desk); const dtop = tbox(2.5, 0.08, 1.1, M('#7a4a2a')); dtop.position.set(0.8, 0.94, -1.6); OF.add(dtop);
  const sign = tbox(2.2, 0.5, 0.06, TM(P.stripes('#c9a043', '#c9a043', 2), [1, 1])); sign.position.set(1.4, 3.5, -2.66); OF.add(sign);
  add(OF); lampAt(100.5, 3.2, -0.5, 0xffd8a0, 6, 8);

  // ================= tribunal (x 200) =================
  const CT = new THREE.Group(); CT.position.set(200, 0, 0);
  const cf = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), TM(P.planks('#8a5a34', 10, false, 61), [3, 3])); cf.rotation.x = -Math.PI / 2; cf.position.y = 0.01; CT.add(cf);
  const cw = tbox(14, 5, 0.2, TM(panel('#7a4a2a', '#5a3420'), [4, 1])); cw.position.set(0, 2.5, -3.2); CT.add(cw);
  const bench = tbox(4, 1.5, 1.0, M('#5a3420')); bench.position.set(0, 0.75, -1.9); CT.add(bench); const bt = tbox(4.2, 0.12, 1.1, M('#7a4a2a')); bt.position.set(0, 1.55, -1.9); CT.add(bt);
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.7, 30), M('#c9a043')); seal.position.set(0, 3.4, -3.08); CT.add(seal);
  for (const x of [-3.5, 3.5]) { const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), M('#c9a043')); fp.position.set(x, 1.5, -2.7); CT.add(fp);
    const fl = tbox(1.1, 0.7, 0.03, TM(P.stripes('#c0302a', '#f4efe2', 8), [1, 1])); fl.position.set(x + 0.58, 2.6, -2.7); CT.add(fl); const fc = tbox(0.45, 0.38, 0.04, M('#2f4a8a')); fc.position.set(x + 0.28, 2.76, -2.68); CT.add(fc); }
  add(CT); lampAt(200, 3.3, -0.5, 0xffe0b0, 5, 8);
};

/** estado por quadro: st.flood (altura do melaço; <0 = sem), st.flood2 (na sua rua), st.paint 0..1, st.tankOn, st.house 0..1 (tomba), st.bend 0..1, st.snow, st.t */
export const worldAt = (f, st) => {
  const t = st.t ?? f / 30;
  const fl = st.flood ?? -1; WORLD.flood.visible = fl >= 0; WORLD.flood.position.y = 0.05 + Math.max(0, fl); WORLD.syrup.offset.set(0, (st.flow ?? 0));
  const f2 = st.flood2 ?? -1; WORLD.flood2.visible = f2 >= 0; WORLD.flood2.position.y = 0.06 + Math.max(0, f2); WORLD.flood2.position.z = st.flood2z ?? -100;
  const p = st.paint ?? 0; WORLD.tankMat.color.set('#9aa0a8').lerp(new THREE.Color('#6a3a1c'), p);
  for (const m of WORLD.tank) m.visible = st.tankOn ?? true;
  const bulge = st.bulge ?? 0; WORLD.tank[0].scale.set(1 + 0.04 * bulge * (1 + Math.sin(t * 40) * 0.3), 1, 1 + 0.04 * bulge);
  const h = st.house ?? 0; WORLD.house.rotation.z = -1.35 * h * h; WORLD.house.position.x = -10.5 + 2.5 * h;
  const b = st.bend ?? 0; for (const [g, sx] of WORLD.bend) g.rotation.z = sx * 0.45 * b;
  WORLD.snow.forEach((s) => { s.visible = (st.snow ?? 1) > 0.5; });
};
