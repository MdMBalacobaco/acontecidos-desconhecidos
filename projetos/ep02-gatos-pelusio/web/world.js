// world.js — EP02 "O Exército Que Venceu Com Gatos": Pelúsio, delta do Nilo, 525 a.C.
// Muralha de Pelúsio ao longo de x em z = -20 (frente em z = -18.5, topo y = 7, portão em x = 0). Exército persa na areia (z > -12).
// Sets afastados: casa egípcia (x = 70), templo/múmias (x = -70), tenda do rei (x = 30, z = 16), escriba (x = 70, z = 40).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp, spring, seg } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });

export const LIGHTS = {
  desert: { sun: [24, 52, 34], sunCol: '#fff2d6', sunI: 2.6, hs: '#b0c8ec', hg: '#b89a6a', hI: 1.05, top: '#3f86d8', hor: '#e8dcc0', fogN: 40, fogF: 380, sunSize: 0, stars: 0,
    card: [1.03, 0.99, 0.93], sat: 1.12, gain: 1.0, lift: [0.01, 0.005, 0.0], warm: 0.4, torch: 0, expo: 1.0 },
  golden: { sun: [-26, 10, -60], sunCol: '#ffb36b', sunI: 2.4, hs: '#8f88c8', hg: '#8a5a42', hI: 1.15, top: '#ffb070', hor: '#ffd08a', fogN: 30, fogF: 300, sunSize: 0.02, stars: 0,
    card: [1.06, 0.92, 0.82], sat: 1.12, gain: 1.0, lift: [0.03, 0.01, 0.05], warm: 0.5, torch: 0.2, expo: 1.0 },
  dusk: { sun: [-20, 18, -40], sunCol: '#b9a4ff', sunI: 1.1, hs: '#5a6ab0', hg: '#3a2e3e', hI: 0.85, top: '#2a3478', hor: '#8a7ab8', fogN: 25, fogF: 260, sunSize: 0, stars: 0.4,
    card: [0.84, 0.8, 0.98], sat: 1.0, gain: 1.04, lift: [0.01, 0.01, 0.05], warm: 0.0, torch: 0.9, expo: 1.0 },
  tomb: { sun: [-20, 30, 10], sunCol: '#7a6a9a', sunI: 0.5, hs: '#3a3a6a', hg: '#2a2026', hI: 0.55, top: '#1a1a3a', hor: '#3a3050', fogN: 15, fogF: 120, sunSize: 0, stars: 0.6,
    card: [0.92, 0.8, 0.72], sat: 1.05, gain: 1.08, lift: [0.02, 0.01, 0.03], warm: 0.3, torch: 1.4, expo: 1.05 },
};
const C = (s) => new THREE.Color(s);
export const mixLight = (A, B, t) => { const o = {}; for (const k in A) { const a = A[k], b = B[k]; o[k] = typeof a === 'number' ? lerp(a, b, t) : Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : '#' + C(a).lerp(C(b), t).getHexString(); } return o; };
const torches = [];
export const applyLight = (L, center = [0, -6]) => {
  setShadowCenter(center[0], center[1], 34);
  const d = new THREE.Vector3(...L.sun).normalize();
  sun.position.set(center[0] + d.x * 140, d.y * 140, center[1] + d.z * 140); sun.color.set(L.sunCol); sun.intensity = L.sunI;
  hemi.color.set(L.hs); hemi.groundColor.set(L.hg); hemi.intensity = L.hI;
  const u = sky.material.uniforms; u.top.value.set(L.top); u.hor.value.set(L.hor); u.sunDir.value.copy(d); u.sunCol.value.set(L.sunCol); u.sunSize.value = L.sunSize; u.stars.value = L.stars;
  scene.fog.color.set(L.hor); scene.fog.near = L.fogN; scene.fog.far = L.fogF; post.fogCol.set(L.hor);
  cardTint.setRGB(...L.card); post.sat = L.sat; post.gain = L.gain; post.lift.setRGB(...L.lift); post.warm = L.warm; post.exposure = L.expo;
  for (const t of torches) { t.light.intensity = 16 * L.torch; t.flame.visible = L.torch > 0.05; }
};
const torch = (x, y, z, parent) => {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const pole = tbox(0.12, 2.2, 0.12, M('#5a3a26')); pole.position.y = 1.1; g.add(pole);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.3, 8), M('#3a3030')); cup.position.y = 2.3; g.add(cup);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.6, 0.4), fog: false })); flame.position.y = 2.7; flame.userData.nd = 'hide'; g.add(flame);
  const light = new THREE.PointLight(0xffa04a, 0, 12, 1.6); light.position.y = 2.7; g.add(light);
  add(g, parent); torches.push({ flame, light }); return g;
};
const palm = (x, z, s = 1, lean = 0) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.z = lean;
  for (let i = 0; i < 7; i++) { const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2 - i * 0.012, 0.24 - i * 0.012, 0.9, 8), M(i % 2 ? '#8a6a44' : '#7a5a38')); seg2.position.set(0.06 * i * i * 0.1, 0.45 + i * 0.85, 0); g.add(seg2); }
  for (let k = 0; k < 8; k++) { const leaf = tbox(0.5, 0.05, 2.6, M(k % 2 ? '#4f8a3a' : '#5f9a42')); const piv = new THREE.Group(); piv.position.set(0.3, 6.1, 0); piv.rotation.y = k * Math.PI / 4; leaf.position.z = 1.2; leaf.rotation.x = 0.45; piv.add(leaf); g.add(piv); }
  add(g); return g;
};
const flagTex = (cols) => canvasTex(P.stripes(cols[0], cols[1], 4));

export const build = () => {
  // chão: areia + dunas
  const st = canvasTex(P.sand('#e2c48a', 21)); st.repeat.set(70, 70);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), toon({ map: st })); ground.rotation.x = -Math.PI / 2; add(ground); ground.castShadow = false;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 120 + 60 * rnd(i, 1); const d = new THREE.Mesh(new THREE.SphereGeometry(30 + 20 * rnd(i, 2), 24, 12), toon({ map: st }));
    d.position.set(Math.cos(a) * r, -22, Math.sin(a) * r); d.scale.y = 0.45; add(d); d.castShadow = false; }
  // braço do Nilo à esquerda + juncos + palmeiras
  const river = new THREE.Mesh(new THREE.PlaneGeometry(26, 400), M('#3f86b8')); river.rotation.x = -Math.PI / 2; river.position.set(-52, 0.03, 0); river.userData.nd = 'water'; add(river); river.castShadow = false;
  for (let i = 0; i < 40; i++) { const r = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.6, 4), M('#6a9a42')); r.position.set(-38.5 + rnd(i, 3) * 1.5, 0.8, -60 + i * 3.4); add(r); }
  [[-34, -6], [-30, 4], [-36, 14], [-28, -26], [24, -30], [36, -28], [46, -8], [-44, -30], [14, 30], [-20, 34]].forEach(([x, z], i) => palm(x, z, 0.9 + 0.3 * rnd(i, 4), (rnd(i, 5) - 0.5) * 0.25));
  // ---- muralha de Pelúsio ----
  const mb = (w, h, d) => { const m = tbox(w, h, d, TM(P.mudbrick('#c9a06a', 22)), 3); return m; };
  const wall = new THREE.Group();
  for (const [x0, x1] of [[-60, -2.4], [2.4, 60]]) { const w = x1 - x0, m = mb(w, 7, 3); m.position.set((x0 + x1) / 2, 3.5, -20); wall.add(m);
    for (let x = x0 + 0.6; x < x1 - 0.3; x += 1.5) { const mer = mb(0.9, 0.9, 0.5); mer.position.set(x, 7.45, -18.75); wall.add(mer); } }
  const lint = mb(4.8, 2.4, 3); lint.position.set(0, 5.8, -20); wall.add(lint);
  for (const x of [-4.6, 4.6, -16, 16, -28, 28, -40, 40]) { const t = mb(4.2, 9.5, 4.6); t.position.set(x, 4.75, -20); wall.add(t);
    for (let k = -1; k <= 1; k++) { const mer = mb(0.9, 1.0, 0.5); mer.position.set(x + k * 1.4, 10.0, -17.75); wall.add(mer); } }
  add(wall); WORLD.wall = wall;
  WORLD.gate = []; // folhas do portão (pivô nas dobradiças)
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 2.4, 0, -18.45);
    const leaf = tbox(2.4, 4.6, 0.25, TM(P.planks('#7a4b2a', 5, true, 31)), 1.2); leaf.position.set(-s * 1.2, 2.3, 0); piv.add(leaf);
    for (const y of [1.2, 3.4]) { const b = tbox(2.3, 0.18, 0.08, M('#3a3030')); b.position.set(-s * 1.2, y, 0.16); piv.add(b); }
    add(piv); WORLD.gate.push({ piv, s }); }
  const dark = tbox(4.6, 4.6, 0.1, M('#1b1512')); dark.position.set(0, 2.3, -19.2); add(dark);
  // bandeiras egípcias nas torres + a bandeira persa que sobe no fim
  WORLD.flags = [];
  for (const x of [-16, 16, -4.6, 4.6]) { const pole = tbox(0.12, 3.2, 0.12, M('#5a3a26')); pole.position.set(x, 11.1, -18.3); add(pole);
    const fl = tbox(1.4, 0.9, 0.04, toon({ map: flagTex(['#2f6a9a', '#f4efe2']) })); fl.position.set(x + 0.75, 12.2, -18.3); add(fl); WORLD.flags.push({ fl, x, egy: true }); }
  const pf = new THREE.Group(); pf.position.set(4.6, 0, -18.25); const pPole = tbox(0.14, 4.2, 0.14, M('#3a2a20')); pPole.position.y = 12.0; pf.add(pPole);
  const pFlag = tbox(2.0, 1.3, 0.05, toon({ map: flagTex(['#7a2430', '#e8b53a']) })); pFlag.position.set(1.05, 10.6, 0); pf.add(pFlag); add(pf); WORLD.pFlag = pFlag; pf.visible = false; WORLD.pFlagGroup = pf;
  // ---- casa egípcia (x = 70) ----
  const house = new THREE.Group(); house.position.set(70, 0, 0);
  const hb = tbox(10, 4.2, 6, toon({ map: canvasTex(P.egyWall(640, 270, true, 24)) }), 10); hb.position.set(0, 2.1, -3); house.add(hb);
  const roof = tbox(10.6, 0.3, 6.6, M('#d9c8a8')); roof.position.set(0, 4.35, -3); house.add(roof);
  for (const x of [-3, 3]) { const w = tbox(1.0, 0.8, 0.1, M('#2f4a6a')); w.position.set(x, 2.8, 0.02); house.add(w); const fr = tbox(1.3, 1.1, 0.06, M('#d9a441')); fr.position.set(x, 2.8, -0.01); house.add(fr); }
  const door = tbox(1.4, 2.4, 0.1, M('#7a4b2a')); door.position.set(0, 1.2, 0.03); house.add(door);
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.2, 16), M('#c9373a')); cushion.position.set(-0.2, 0.11, 2.6); house.add(cushion); WORLD.cushion = [69.8, 0.2, 2.6];
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.12, 12), M('#2f6a9a')); bowl.position.set(0.7, 0.06, 3.0); house.add(bowl);
  add(house); palm(64, -2, 0.9); palm(77, -1, 1.0, 0.1);
  // ---- templo das múmias (x = -70): nicho escuro com sarcófago e gatos mumificados ----
  const tmp = new THREE.Group(); tmp.position.set(-70, 0, 0);
  const tw = tbox(12, 7, 1.2, toon({ map: canvasTex(P.egyWall(640, 380, true, 25)) }), 12); tw.position.set(0, 3.5, -3); tmp.add(tw);
  for (const x of [-4.5, 4.5]) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 7, 14), M('#e8d9b8')); col.position.set(x, 3.5, -1.5); tmp.add(col);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.6, 0.8, 14), M('#3f9a8a')); cap.position.set(x, 7.2, -1.5); tmp.add(cap); }
  const niche = tbox(6, 3.2, 0.3, M('#3a2e3a')); niche.position.set(0, 1.9, -2.3); tmp.add(niche);
  const shelf = tbox(6.4, 0.3, 1.2, M('#c9a46a')); shelf.position.set(0, 0.85, -1.9); tmp.add(shelf);
  const sarc = tbox(1.2, 0.7, 0.6, toon({ map: canvasTex(P.stripes('#d9a441', '#2f6a9a', 6)) })); sarc.position.set(2.0, 1.35, -1.9); tmp.add(sarc);
  add(tmp); torch(-74.5, 0, 0.5); torch(-65.5, 0, 0.5); WORLD.mummies = [[-70.84, 1.0, -1.6], [-70.4, 1.0, -1.55], [-69.96, 1.0, -1.6]];
  // ---- tenda do rei persa (x = 30, z = 16) ----
  const tent = new THREE.Group(); tent.position.set(30, 0, 16);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(4.5, 5.5, 10, 1, true), toon({ map: (() => { const t = canvasTex(P.stripes('#7a2430', '#e8d6b0', 10)); t.repeat.set(2, 1); return t; })(), side: THREE.DoubleSide }));
  cone.position.y = 2.75; tent.add(cone); const top2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), M('#e8b53a')); top2.position.y = 5.6; tent.add(top2);
  add(tent);
  // cavaletes para pintar escudos
  WORLD.easels = [[24.5, 13.0], [26.3, 12.6], [28.1, 12.9]];
  for (const [x, z] of WORLD.easels) { const e = tbox(0.08, 1.4, 0.08, M('#6a4326')); e.position.set(x, 0.7, z - 0.25); add(e); }
  // ---- escriba, 700 anos depois (x = 70, z = 40) ----
  const sc = new THREE.Group(); sc.position.set(70, 0, 40);
  const sw = tbox(9, 5, 0.8, toon({ map: canvasTex(P.egyWall(560, 320, false, 26)) }), 9); sw.position.set(0, 2.5, -2.5); sc.add(sw);
  for (const x of [-3, 0, 3]) { const arch = tbox(1.6, 2.6, 0.2, M('#3a2e3e')); arch.position.set(x, 1.6, -2.05); sc.add(arch); }
  const desk = tbox(1.8, 0.85, 0.9, M('#8a5a34')); desk.position.set(0.9, 0.42, 0.2); sc.add(desk);
  const cand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), M('#f4efe2')); cand.position.set(1.5, 1.0, 0.2); sc.add(cand);
  add(sc); torch(66.5, 0, -0.8 + 40); torch(73.5, 0, -0.8 + 40);
  // ---- dais do trono (diante do portão, montado depois da vitória) ----
  const dais = new THREE.Group(); dais.position.set(0, 0, -13.5);
  for (let k = 0; k < 3; k++) { const s = tbox(5 - k * 1.2, 0.35, 3.4 - k * 0.8, M(['#c9a46a', '#d9b47a', '#e8c48a'][k])); s.position.y = 0.175 + k * 0.35; dais.add(s); }
  const throne = tbox(1.6, 0.5, 1.1, M('#e8b53a')); throne.position.set(0, 1.3, -0.3); dais.add(throne);
  const back = tbox(1.6, 1.8, 0.2, M('#d9a441')); back.position.set(0, 2.2, -0.8); dais.add(back);
  for (const x of [-0.75, 0.75]) { const arm = tbox(0.16, 0.5, 1.0, M('#c9902a')); arm.position.set(x, 1.7, -0.3); dais.add(arm); }
  const carpet = tbox(1.6, 0.03, 6, M('#7a2430')); carpet.position.set(0, 0.02, 4.0); dais.add(carpet);
  add(dais); WORLD.dais = dais; dais.visible = false; WORLD.throneSeat = [0, 1.55, -13.8];
  for (const x of [-3, 3]) { const pole = tbox(0.12, 4, 0.12, M('#3a2a20')); pole.position.set(x, 2, -12.4); const fl = tbox(0.9, 1.5, 0.04, toon({ map: flagTex(['#7a2430', '#e8b53a']) })); fl.position.set(x + 0.5, 3.2, -12.4);
    add(pole); add(fl); (WORLD.daisFlags ||= []).push(pole, fl); pole.visible = fl.visible = false; }
  // nuvens
  WORLD.clouds = [];
  for (let i = 0; i < 6; i++) { const t = canvasTex(P.cloud(i)); const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, opacity: 0.9 }));
    m.position.set(-170 + i * 66, 80 + 25 * rnd(i, 7), -340); m.userData.nd = 'hide'; m.userData.x0 = m.position.x; scene.add(m); WORLD.clouds.push(m); }
};

/** estado do mundo por quadro */
export const worldAt = (f, st) => {
  for (const { piv, s } of WORLD.gate) piv.rotation.y = s * 1.6 * spring(clamp(st.gate || 0), 7, 5);
  for (const { fl, x } of WORLD.flags) fl.rotation.y = 0.15 * Math.sin(f / 30 * 3 + x);
  WORLD.pFlagGroup.visible = (st.pflag || 0) > 0; WORLD.pFlag.position.y = 10.6 + 2.4 * clamp(st.pflag || 0); WORLD.pFlag.rotation.y = 0.15 * Math.sin(f / 30 * 3.4);
  WORLD.dais.visible = !!st.dais; for (const m of WORLD.daisFlags) m.visible = !!st.dais;
  for (const m of WORLD.clouds) m.position.x = m.userData.x0 + f * 0.03;
};
