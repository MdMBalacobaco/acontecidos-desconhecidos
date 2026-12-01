// world.js — EP04 "A Guerra dos Emus" (Austrália, 1932).
// Interior (origem): estrada de terra no eixo x (z = 0), trigal dos dois lados, cerca, eucaliptos, morros.
// Represa (x = 60), fazenda com telefone (x = -60), acampamento do exército (z = 60), gabinete do general (x = 40, z = 30).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const glowMat = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });

export const LIGHTS = {
  hot: { sun: [26, 58, 30], sunCol: '#fff0cc', sunI: 2.7, hs: '#b8d0f0', hg: '#b07a4a', hI: 1.0, top: '#2f7fd8', hor: '#f2dcb4', fogN: 50, fogF: 420, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.95], sat: 1.14, gain: 1.0, lift: [0.0, 0.0, 0.01], warm: 0.35, torch: 0, expo: 1.0 },
  tent: { sun: [10, 35, 30], sunCol: '#ffe2b0', sunI: 1.7, hs: '#e8d8b0', hg: '#7a6040', hI: 1.25, top: '#6aa0d8', hor: '#efdcb8', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.05, 0.98, 0.88], sat: 1.06, gain: 1.02, lift: [0.01, 0.005, 0.0], warm: 0.5, torch: 0.4, expo: 1.0 },
  office: { sun: [10, 35, 30], sunCol: '#ffe8c8', sunI: 1.8, hs: '#e8dcc8', hg: '#7a5a42', hI: 1.3, top: '#a8c4e8', hor: '#efe6d6', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.04, 0.99, 0.92], sat: 1.06, gain: 1.02, lift: [0.01, 0.005, 0.0], warm: 0.45, torch: 0.3, expo: 1.0 },
  dusk: { sun: [-30, 14, 20], sunCol: '#ffb070', sunI: 2.1, hs: '#c8a0b8', hg: '#8a5a3a', hI: 0.95, top: '#4a5aa8', hor: '#f0b080', fogN: 40, fogF: 360, sunSize: 0.6, stars: 0,
    card: [1.06, 0.92, 0.84], sat: 1.1, gain: 1.02, lift: [0.02, 0.0, 0.02], warm: 0.6, torch: 0, expo: 1.0 },
};
const lamps = [];
export const applyLight = (L, center = [0, 0]) => {
  setShadowCenter(center[0], center[1], 22);
  const d = new THREE.Vector3(...L.sun).normalize();
  sun.position.set(center[0] + d.x * 80, d.y * 80, center[1] + d.z * 80); sun.color.set(L.sunCol); sun.intensity = L.sunI;
  hemi.color.set(L.hs); hemi.groundColor.set(L.hg); hemi.intensity = L.hI;
  const u = sky.material.uniforms; u.top.value.set(L.top); u.hor.value.set(L.hor); u.sunDir.value.copy(d); u.sunCol.value.set(L.sunCol); u.sunSize.value = L.sunSize; u.stars.value = L.stars;
  scene.fog.color.set(L.hor); scene.fog.near = L.fogN; scene.fog.far = L.fogF; post.fogCol.set(L.hor);
  cardTint.setRGB(...L.card); post.sat = L.sat; post.gain = L.gain; post.lift.setRGB(...L.lift); post.warm = L.warm; post.exposure = L.expo;
  for (const l of lamps) l.light.intensity = l.base * L.torch;
};
const lampAt = (x, y, z, col = 0xfff0d0, base = 10, dist = 9) => { const l = new THREE.PointLight(col, 0, dist, 1.6); l.position.set(x, y, z); scene.add(l); lamps.push({ light: l, base }); return l; };

// ---------- texturas ----------
const dirt = (base = '#c98a5a', seed = 3) => { const [c, g] = P.cv(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = P.tint(base, 0.86 + 0.28 * rnd(seed, i)); g.fillRect(rnd(seed, i + 1) * 256, rnd(seed, i + 2) * 256, 2 + 4 * rnd(seed, i + 3), 2 + 3 * rnd(seed, i + 4)); } return c; };
const wheat = (seed = 5) => { const [c, g] = P.cv(256, 256); g.fillStyle = '#d9a84a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { const x = rnd(seed, i) * 256, h = 60 + 140 * rnd(seed, i + 9); g.strokeStyle = P.tint('#e8c060', 0.8 + 0.4 * rnd(seed, i + 3)); g.lineWidth = 3; g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 6 * Math.sin(i), 256 - h); g.stroke();
    g.fillStyle = P.tint('#f0d070', 0.85 + 0.3 * rnd(seed, i + 5)); g.beginPath(); g.ellipse(x + 6 * Math.sin(i), 256 - h, 5, 12, 0.2 * Math.sin(i), 0, 7); g.fill(); } return c; };
const corrugated = () => { const [c, g] = P.cv(256, 256); for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? '#a8adb2' : '#c8ccd0'; g.fillRect(i * 8, 0, 8, 256); }
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(150,80,40,0.25)'; g.fillRect(rnd(7, i) * 256, rnd(8, i) * 256, 6 + 20 * rnd(9, i), 3 + 12 * rnd(10, i)); } return c; };
const canvasTent = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#b8a878'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(90,70,40,0.12)'; g.fillRect(i * 32, 0, 3, 256); } return c; };

/** caminhão dos anos 1930 com a Lewis na carroceria. Origem no chão, frente para +x. */
const truck = () => {
  const T = new THREE.Group(), body = new THREE.Group(); T.add(body);
  const green = M('#4a6a3a'), dark = M('#2b2f2a');
  const cab = tbox(1.3, 1.25, 1.7, green); cab.position.set(0.4, 1.45, 0); body.add(cab);
  const win = tbox(0.04, 0.5, 1.3, glowMat(0.55, 0.7, 0.8)); win.position.set(1.07, 1.75, 0); body.add(win);
  const sideW = tbox(0.7, 0.45, 0.04, glowMat(0.55, 0.7, 0.8)); sideW.position.set(0.45, 1.75, 0.86); body.add(sideW);
  const hood = tbox(1.2, 0.75, 1.3, green); hood.position.set(1.65, 1.2, 0); body.add(hood);
  const grill = tbox(0.05, 0.6, 1.0, M('#8a8e94')); grill.position.set(2.27, 1.2, 0); body.add(grill);
  for (const s of [-1, 1]) { const hl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), M('#f4efe2')); hl.position.set(2.25, 1.5, s * 0.55); body.add(hl);
    const fend = tbox(1.0, 0.12, 0.35, dark); fend.position.set(1.7, 0.85, s * 0.8); body.add(fend); }
  const bed = tbox(2.6, 0.18, 1.9, TM(P.planks('#8a6a42', 6, false, 21), [2, 1])); bed.position.set(-1.6, 0.95, 0); body.add(bed);
  for (const s of [-1, 1]) { const rail = tbox(2.6, 0.4, 0.08, TM(P.planks('#7a5a38', 3, false, 22))); rail.position.set(-1.6, 1.24, s * 0.93); body.add(rail); }
  const tail = tbox(0.08, 0.4, 1.9, TM(P.planks('#7a5a38', 3, false, 23))); tail.position.set(-2.88, 1.24, 0); body.add(tail);
  const chassis = tbox(4.6, 0.2, 1.1, dark); chassis.position.set(-0.4, 0.72, 0); body.add(chassis);
  const wheels = [];
  for (const [x, s] of [[1.6, -1], [1.6, 1], [-1.9, -1], [-1.9, 1]]) { const w = new THREE.Group(); w.position.set(x, 0.45, s * 0.85);
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.28, 18), M('#1f1f22')); tyre.rotation.x = Math.PI / 2; w.add(tyre);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 10), M('#8a8e94')); hub.rotation.x = Math.PI / 2; w.add(hub);
    const spoke = tbox(0.05, 0.36, 0.31, M('#5a5e64')); w.add(spoke); T.add(w); wheels.push(w); }
  // Lewis num poste
  const gun = lewis(); gun.position.set(-1.5, 1.95, 0); body.add(gun);
  const post2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 8), dark); post2.position.set(-1.5, 1.5, 0); body.add(post2);
  return { T, body, wheels, gun };
};
/** metralhadora Lewis 3D (cano para +x). */
const lewis = () => {
  const G = new THREE.Group(), steel = M('#4a4f55'), dk = M('#2b2f34');
  const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.75, 12), steel); shroud.rotation.z = Math.PI / 2; shroud.position.x = 0.25; G.add(shroud);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 8), dk); barrel.rotation.z = Math.PI / 2; barrel.position.x = 0.75; G.add(barrel);
  const rec = tbox(0.35, 0.14, 0.1, dk); rec.position.x = -0.25; G.add(rec);
  const stock = tbox(0.4, 0.1, 0.07, M('#7a4b2a')); stock.position.set(-0.6, -0.05, 0); stock.rotation.z = -0.12; G.add(stock);
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 18), dk); pan.position.set(-0.15, 0.1, 0); G.add(pan);
  const panTop = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), steel); panTop.position.set(-0.15, 0.13, 0); G.add(panTop);
  G.userData.pan = pan; G.userData.muzzle = 0.92; return G;
};

export const build = () => {
  // ================= interior: estrada, trigal, cerca =================
  const gt = canvasTex(dirt('#c98a5a', 3)); gt.repeat.set(60, 60);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), toon({ map: gt })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.01, 0); add(ground); ground.castShadow = false;
  const rt = canvasTex(dirt('#b0764a', 4)); rt.repeat.set(40, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(240, 4.2), toon({ map: rt })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.0, 0); add(road); road.castShadow = false;
  const wt = canvasTex(wheat(5)); wt.repeat.set(16, 1);
  const wtTop = canvasTex(P.grass('#e2b858', 51)); wtTop.repeat.set(20, 6);
  const wheatMat = [toon({ map: wt }), toon({ map: wt }), toon({ map: wtTop }), toon({ map: wtTop }), toon({ map: wt }), toon({ map: wt })];
  for (const [z0, z1] of [[-60, -5.2], [5.2, 26]]) { const f = tbox(160, 0.85, z1 - z0, wheatMat); f.position.set(0, 0.42, (z0 + z1) / 2); add(f); }
  WORLD.wheatMat = wheatMat;
  // tufos soltos de trigo na beira (quebram a caixa)
  for (let i = 0; i < 70; i++) { const x = -40 + i * 1.2 + rnd(i, 1) * 0.6, z = (i % 2 ? -5.3 : 5.3) + (rnd(i, 2) - 0.5) * 0.3;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9 + 0.3 * rnd(i, 3), 5), M(['#e2b858', '#d9a84a', '#ecc868'][i % 3], { flatShading: true })); tuft.position.set(x, 0.45, z); add(tuft); }
  // cerca de arame
  for (let i = 0; i < 40; i++) { const pz = -4.6, px = -40 + i * 2; const p0 = tbox(0.1, 1.1, 0.1, M('#6a4a32')); p0.position.set(px, 0.55, pz); add(p0); }
  for (const y of [0.55, 0.95]) { const wire = tbox(80, 0.02, 0.02, M('#5a5e64')); wire.position.set(0, y, -4.6); add(wire); }
  // eucaliptos e morros
  const euc = (x, z, s = 1) => { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 4.2 * s, 7), M('#e8e2d6')); tr.position.set(x, 2.1 * s, z); add(tr);
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry((1.4 + 0.4 * k) * s, 0), M(['#7a9a5a', '#6a8a4e', '#8aa866'][k], { flatShading: true })); c.position.set(x + (k - 1) * 0.9 * s, (4.2 + 0.5 * (k % 2)) * s, z + 0.3 * k); c.scale.y = 0.7; add(c); } };
  for (let i = 0; i < 14; i++) euc(-60 + i * 9 + rnd(i, 4) * 4, -30 - rnd(i, 5) * 20, 1 + 0.4 * rnd(i, 6));
  for (let i = 0; i < 8; i++) euc(-50 + i * 13, 34 + rnd(i, 7) * 10, 1.1);
  for (let i = 0; i < 9; i++) { const h = new THREE.Mesh(new THREE.ConeGeometry(30 + 10 * rnd(i, 8), 9 + 6 * rnd(i, 9), 7), M(['#c98a5a', '#b87a4e', '#d99a64'][i % 3], { flatShading: true }));
    h.position.set(-160 + i * 40, 2, -150 - 20 * rnd(i, 10)); h.scale.z = 0.5; add(h); }
  const tk = truck(); add(tk.T); WORLD.truck = tk;
  // poeira (esferas que o story liga atrás do caminhão)
  WORLD.dust = []; for (let i = 0; i < 8; i++) { const d = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), M('#e0b888', { transparent: true, opacity: 0.8 })); d.userData.nd = 'hide'; add(d); WORLD.dust.push(d); }

  // ================= represa (x = 60) =================
  const pond = new THREE.Mesh(new THREE.CircleGeometry(7, 40), M('#4a8ab8')); pond.rotation.x = -Math.PI / 2; pond.position.set(60, 0.03, -6); add(pond); pond.castShadow = false; WORLD.pond = pond;
  const bank = new THREE.Mesh(new THREE.TorusGeometry(7.4, 0.7, 6, 40), M('#a8724a', { flatShading: true })); bank.rotation.x = -Math.PI / 2; bank.scale.z = 0.4; bank.position.set(60, 0.05, -6); add(bank);
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + 0.3 * rnd(i, 11), 0), M(['#6a8a4e', '#7a9a5a', '#5f7f45'][i % 3], { flatShading: true })); b.position.set(54 + i * 1.6, 0.55, 3.2 + rnd(i, 12) * 0.8); b.scale.y = 0.8; add(b); }
  WORLD.bush = [58.6, 0, 3.4];
  const gun2 = lewis(); gun2.position.set(59.2, 0.62, 2.2); gun2.rotation.y = Math.PI / 2 + 0.25; add(gun2); WORLD.gunDam = gun2;
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), M('#2b2f34')); leg.position.set(59.2 + s * 0.12, 0.3, 1.75); leg.rotation.x = 0.4; add(leg); }

  // ================= fazenda (x = -60) =================
  const shed = new THREE.Group(); shed.position.set(-60, 0, -3);
  const walls = tbox(7, 3, 4, TM(corrugated(), [2, 1])); walls.position.y = 1.5; shed.add(walls);
  const roof = tbox(7.8, 0.15, 5.4, TM(corrugated(), [2, 1])); roof.position.set(0, 3.15, 0.5); roof.rotation.x = 0.12; shed.add(roof);
  const porch = tbox(7, 0.15, 2.2, TM(P.planks('#8a6a42', 8, false, 31))); porch.position.set(0, 0.08, 3.1); shed.add(porch);
  for (const x of [-3.3, 3.3, 0.8]) { const po = tbox(0.15, 2.9, 0.15, M('#6a4a32')); po.position.set(x, 1.45, 4.1); shed.add(po); }
  const door = tbox(1.1, 2.1, 0.05, M('#6a4a32')); door.position.set(-1.6, 1.05, 2.03); shed.add(door);
  // telefone de manivela na parede
  const ph = new THREE.Group(); ph.position.set(1.4, 1.55, 2.05);
  const box = tbox(0.42, 0.65, 0.16, M('#8a5a34')); ph.add(box);
  for (const s of [-1, 1]) { const bell = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), M('#c9ccd2')); bell.position.set(s * 0.09, 0.22, 0.1); ph.add(bell); }
  const crank = tbox(0.04, 0.16, 0.04, M('#2b211b')); crank.position.set(0.26, 0, 0.06); ph.add(crank); WORLD.crank = crank;
  shed.add(ph); add(shed); WORLD.phoneBox = ph;
  const mill = new THREE.Group(); mill.position.set(-53, 0, -9);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const lg = tbox(0.1, 7.2, 0.1, M('#8a8e94')); lg.position.set(s * 0.5, 3.6, t * 0.5); lg.rotation.z = -s * 0.06; lg.rotation.x = t * 0.06; mill.add(lg); }
  const rotor = new THREE.Group(); rotor.position.set(0, 7.4, 0.4); for (let i = 0; i < 12; i++) { const bl = tbox(0.18, 1.5, 0.03, M('#d9d6cf')); bl.position.y = 0.9; const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 6; arm.add(bl); rotor.add(arm); }
  mill.add(rotor); add(mill); WORLD.rotor = rotor;
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1.8, 18), TM(corrugated(), [3, 1])); tank.position.set(-66, 0.9, -7); add(tank);

  // ================= acampamento (z = 60) =================
  const camp = new THREE.Group(); camp.position.set(0, 0, 60);
  const tw = tbox(5, 2.2, 4, TM(canvasTent())); tw.position.set(0, 1.1, -2.2); camp.add(tw);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.4, 1.6, 4, 1), TM(canvasTent())); tr.rotation.y = Math.PI / 4; tr.scale.set(1.05, 1, 0.83); tr.position.set(0, 2.95, -2.2); camp.add(tr);
  const table = tbox(1.6, 0.08, 0.9, M('#8a6a42')); table.position.set(0.3, 0.8, 0.5); camp.add(table);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const lg = tbox(0.06, 0.8, 0.06, M('#6a4a32')); lg.position.set(0.3 + s * 0.7, 0.4, 0.5 + t * 0.35); camp.add(lg); }
  const paper = tbox(0.42, 0.01, 0.3, M('#f4efe2')); paper.position.set(0.25, 0.85, 0.55); camp.add(paper);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.28, 10), glowMat(2.4, 1.7, 0.8)); lamp.position.set(0.85, 0.98, 0.4); lamp.userData.nd = 'hide'; camp.add(lamp);
  add(camp); lampAt(0.85, 1.4, 60.4, 0xffc070, 7, 5);
  // pilha de caixas de munição (aparecem uma a uma)
  WORLD.crates = []; for (let i = 0; i < 24; i++) { const r = Math.floor(i / 6), c = i % 6, cr = tbox(0.7, 0.42, 0.46, M(['#4f5f3a', '#5a6a42', '#465636'][i % 3]));
    cr.position.set(-6.4 + c * 0.74, 0.21 + r * 0.43, 61.2 - (r % 2) * 0.1); cr.userData.baseY = cr.position.y; add(cr); WORLD.crates.push(cr);
    const st = tbox(0.36, 0.1, 0.01, M('#e8e2c8')); st.position.set(0, 0, 0.235); cr.add(st); }

  // ================= gabinete do general (x = 40, z = 30) =================
  const off = new THREE.Group(); off.position.set(40, 0, 30);
  const ow2 = tbox(8, 3.6, 0.3, TM(P.planks('#7a4b2a', 8, true, 44), [1, 1]), 1.8); ow2.position.set(0, 1.8, -2.5); off.add(ow2);
  const ofl = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), M('#6a2a30')); ofl.rotation.x = -Math.PI / 2; ofl.position.y = 0.01; off.add(ofl);
  const desk = tbox(2.2, 0.85, 1.0, M('#5a3a26')); desk.position.set(0, 0.42, -1.0); off.add(desk);
  const doc = tbox(0.42, 0.01, 0.3, M('#f4efe2')); doc.position.set(0.15, 0.86, -0.75); off.add(doc);
  const tel = new THREE.Group(); tel.position.set(-0.6, 0.86, -0.85); const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 12), M('#1b1512')); tel.add(tb);
  const ts = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 8), M('#1b1512')); ts.position.y = 0.18; tel.add(ts); const tm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.06, 10), M('#1b1512')); tm.position.y = 0.36; tel.add(tm);
  off.add(tel); WORLD.tel = tel;
  const win3 = tbox(1.6, 1.2, 0.05, glowMat(1.5, 1.6, 1.7)); win3.position.set(2.2, 2.2, -2.33); off.add(win3);
  const map = tbox(1.4, 1.0, 0.03, TM((() => { const [c, g] = P.cv(256, 180); g.fillStyle = '#e8dcb8'; g.fillRect(0, 0, 256, 180); g.fillStyle = '#d9a84a';
    g.beginPath(); g.moveTo(40, 60); g.bezierCurveTo(80, 20, 170, 25, 215, 60); g.bezierCurveTo(235, 100, 200, 150, 150, 150); g.bezierCurveTo(100, 160, 50, 130, 40, 60); g.fill(); g.strokeStyle = '#7a4b2a'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#c9373a'; g.beginPath(); g.arc(70, 110, 7, 0, 7); g.fill(); return c; })()));
  map.position.set(-1.8, 2.2, -2.33); off.add(map);
  add(off); lampAt(40, 2.8, 29.5, 0xfff0d0, 8, 7);
};

/** estado do mundo por quadro */
export const worldAt = (f, st) => {
  const t = f / 30, tk = WORLD.truck;
  tk.T.visible = !!st.truck;
  if (st.truck) { const [x, z, yaw] = st.truck; tk.T.position.set(x, 0, z); tk.T.rotation.y = yaw || 0;
    const sh = st.shake || 0; tk.body.position.y = 0.04 * Math.sin(t * 13) * (0.4 + sh) + 0.06 * sh * Math.sin(t * 29); tk.body.rotation.x = 0.03 * sh * Math.sin(t * 17); tk.body.rotation.z = 0.02 * sh * Math.sin(t * 11);
    for (const w of tk.wheels) w.children.forEach((c) => { c.rotation.y = -(st.wheelSpin ?? t * 8); });
    tk.gun.rotation.y = st.gunYaw || 0; tk.gun.rotation.z = st.gunPitch || 0; }
  WORLD.dust.forEach((d, i) => { const on = st.dust && st.truck; d.visible = !!on; if (on) { const ph = (t * 1.6 + i / 8) % 1, [x, z, yaw] = st.truck, back = -3.2 - ph * 4;
    d.position.set(x + Math.cos(yaw || 0) * back + 0.4 * Math.sin(i * 3), 0.3 + ph * 1.2, z - Math.sin(yaw || 0) * back + 0.5 * Math.sin(i * 5)); d.scale.setScalar(0.4 + ph * 1.4); d.material.opacity = 0.75 * (1 - ph); } });
  WORLD.rotor.rotation.z = t * 2.2;
  WORLD.crank.rotation.z = (st.crank || 0) * 12;
  WORLD.phoneBox.position.x = 1.4 + (st.ring || 0) * 0.01 * Math.sin(t * 60);
  WORLD.tel.rotation.z = (st.telRing || 0) * 0.08 * Math.sin(t * 50); WORLD.tel.position.y = 0.86 + (st.telRing || 0) * 0.02 * Math.abs(Math.sin(t * 25));
  WORLD.crates.forEach((c, i) => { const k = clamp((st.crates ?? 24) - i); c.visible = k > 0; c.position.y = c.userData.baseY + (1 - k) * 1.2; });
  WORLD.gunDam.rotation.z = st.damRecoil ? 0.03 * Math.sin(t * 40) : 0;
};
