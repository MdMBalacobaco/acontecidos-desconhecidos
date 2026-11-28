// world.js — EP01 "A Cidade Que Não Conseguia Parar de Dançar": praça de Estrasburgo, julho de 1518.
// Praça x∈[-14,14], z∈[-14,10]. Câmera costuma olhar para -z (fileira de casas do fundo + catedral ao longe).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp, easeOut, spring, seg } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });

// ---------- lights ----------
export const LIGHTS = {
  day: { sun: [30, 48, 36], sunCol: '#fff0d2', sunI: 2.5, hs: '#a9c4ec', hg: '#8a7458', hI: 1.05, top: '#3d84d6', hor: '#cfe0f0', fogN: 35, fogF: 340, sunSize: 0, stars: 0,
    card: [1.0, 0.98, 0.95], sat: 1.1, gain: 1.0, lift: [0.0, 0.005, 0.02], warm: 0.25, torch: 0, expo: 1.0 },
  hot: { sun: [26, 58, 30], sunCol: '#fff2cf', sunI: 2.7, hs: '#b4c8e8', hg: '#9a7a52', hI: 1.0, top: '#4a8ad8', hor: '#f0dfb8', fogN: 30, fogF: 300, sunSize: 0.012, stars: 0,
    card: [1.04, 0.99, 0.9], sat: 1.12, gain: 1.02, lift: [0.01, 0.0, 0.0], warm: 0.55, torch: 0, expo: 1.0 },
  golden: { sun: [-26, 9, -60], sunCol: '#ffb36b', sunI: 2.4, hs: '#8f88c8', hg: '#6a4a52', hI: 1.15, top: '#ffb070', hor: '#ffd08a', fogN: 25, fogF: 260, sunSize: 0.02, stars: 0,
    card: [1.06, 0.9, 0.82], sat: 1.12, gain: 1.0, lift: [0.03, 0.01, 0.05], warm: 0.5, torch: 0.25, expo: 1.0 },
  dusk: { sun: [-20, 18, -40], sunCol: '#b9a4ff', sunI: 1.1, hs: '#5a6ab0', hg: '#30283e', hI: 0.85, top: '#2a3478', hor: '#8a7ab8', fogN: 25, fogF: 240, sunSize: 0, stars: 0.4,
    card: [0.82, 0.8, 0.98], sat: 1.0, gain: 1.04, lift: [0.01, 0.01, 0.05], warm: 0.0, torch: 0.6, expo: 1.0 },
  autumn: { sun: [-30, 14, -50], sunCol: '#ffae5c', sunI: 2.3, hs: '#a890c0', hg: '#6a4a3a', hI: 1.1, top: '#e89a62', hor: '#ffd8a0', fogN: 25, fogF: 260, sunSize: 0.015, stars: 0,
    card: [1.05, 0.9, 0.8], sat: 1.12, gain: 1.0, lift: [0.03, 0.01, 0.03], warm: 0.6, torch: 0, expo: 1.0 },
  night: { sun: [-30, 42, 24], sunCol: '#8fa4ff', sunI: 0.55, hs: '#2a3a7a', hg: '#1a1626', hI: 0.5, top: '#070c2e', hor: '#262c62', fogN: 25, fogF: 200, sunSize: 0.008, stars: 1,
    card: [0.72, 0.68, 0.86], sat: 1.05, gain: 1.05, lift: [0.01, 0.01, 0.04], warm: 0.0, torch: 1, expo: 1.05 },
};
const C = (s) => new THREE.Color(s);
export const mixLight = (A, B, t) => {
  const o = {};
  for (const k in A) {
    const a = A[k], b = B[k];
    if (typeof a === 'number') o[k] = lerp(a, b, t);
    else if (Array.isArray(a)) o[k] = a.map((v, i) => lerp(v, b[i], t));
    else o[k] = '#' + C(a).lerp(C(b), t).getHexString();
  }
  return o;
};
const torches = [];
export const applyLight = (L, center = [0, -4]) => {
  setShadowCenter(center[0], center[1], 30);
  const d = new THREE.Vector3(...L.sun).normalize();
  sun.position.set(center[0] + d.x * 120, d.y * 120, center[1] + d.z * 120);
  sun.color.set(L.sunCol); sun.intensity = L.sunI;
  hemi.color.set(L.hs); hemi.groundColor.set(L.hg); hemi.intensity = L.hI;
  sky.material.uniforms.top.value.set(L.top); sky.material.uniforms.hor.value.set(L.hor);
  sky.material.uniforms.sunDir.value.copy(d); sky.material.uniforms.sunCol.value.set(L.sunCol); sky.material.uniforms.sunSize.value = L.sunSize; sky.material.uniforms.stars.value = L.stars;
  scene.fog.color.set(L.hor); scene.fog.near = L.fogN; scene.fog.far = L.fogF; post.fogCol.set(L.hor);
  cardTint.setRGB(...L.card);
  post.sat = L.sat; post.gain = L.gain; post.lift.setRGB(...L.lift); post.warm = L.warm; post.exposure = L.expo;
  for (const t of torches) { t.light.intensity = 14 * L.torch; t.flame.visible = L.torch > 0.05; }
};

// ---------- pieces ----------
const roofPrism = (w, d, rh, mat, capMat) => {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, rh); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return new THREE.Mesh(g, [capMat, mat]); // group 0 = caps (gables), 1 = sides (roof slopes)
};
const tileMat = (col, seed) => { const t = canvasTex(P.tiles(col, seed)); t.repeat.set(0.35, 0.35); return toon({ map: t }); };
/** casa enxaimel com empena para a rua (frente = +z local) */
export const house = (o) => {
  const { x, z, rot = 0, w = 7, d = 9, floors = 3, fh = 2.8, plaster = '#efe1c0', beam = '#5a3a26', roof = '#b5523b', shutter = '#3f7a55', seed = 1, doorMesh = false, flowers = false } = o;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
  const h = floors * fh;
  const front = TM(P.halfTimber(w, h, { plaster, beam, floors, shutter, seed, doorMesh, flowers, base: o.base }));
  const side = TM(P.halfTimber(d, h, { plaster, beam, floors, shutter, seed: seed + 50, door: null, base: o.base }));
  const plain = M(plaster);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, plain, plain, front, side]);
  body.position.y = h / 2; g.add(body);
  const rh = w * 0.85, gable = M(P.tint(plaster, 0.97) && plaster);
  const r = roofPrism(w + 0.7, d + 0.7, rh, tileMat(roof, seed), gable); r.position.y = h; g.add(r);
  // beam on the gable base + small attic window (as a dark box)
  const sill = tbox(w + 0.5, 0.22, 0.3, M(beam)); sill.position.set(0, h + 0.05, d / 2 + 0.2); g.add(sill);
  const aw = tbox(0.8, 1.0, 0.12, M('#36475e')); aw.position.set(0, h + rh * 0.35, d / 2 + 0.36); g.add(aw);
  const awf = tbox(1.05, 1.25, 0.08, M(beam)); awf.position.set(0, h + rh * 0.35, d / 2 + 0.33); g.add(awf);
  const ch = tbox(0.7, 2.2, 0.7, M('#9a6a5a')); ch.position.set(w * 0.22, h + rh * 0.55, -d * 0.2); g.add(ch);
  if (doorMesh) { // porta que abre: pivô na dobradiça esquerda
    const piv = new THREE.Group(); piv.position.set(-0.65 + (o.doorX || 0), 0, d / 2 + 0.01);
    const leaf = tbox(1.28, 2.28, 0.09, TM(P.planks('#8a4f2a', 4, true, 9), [1, 1]), 1.3); leaf.position.set(0.64, 1.14, 0.05); piv.add(leaf);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M('#e8c45a')); knob.position.set(1.12, 1.1, 0.12); piv.add(knob);
    g.add(piv); WORLD.door = piv;
  }
  add(g); return g;
};

const tree = (x, z, s = 1, kind = 0) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  const trunk = tbox(0.35, 2.2, 0.35, M('#6a4a32')); trunk.position.y = 1.1; g.add(trunk);
  if (kind) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4.2, 8), M('#3f7a3a')); c.position.y = 3.6; g.add(c); }
  else { for (const [dx, dy, r] of [[0, 3.4, 1.6], [0.8, 2.8, 1.1], [-0.8, 2.9, 1.15]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), M('#5f9a42', { flatShading: true })); b.position.set(dx, dy, 0); g.add(b); } }
  add(g); return g;
};

export const build = () => {
  // ground
  const cob = canvasTex(P.cobbles('#bca88c', 3)); cob.repeat.set(20, 18);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(40, 36), toon({ map: cob })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0, -2); add(plaza);
  plaza.castShadow = false;
  const gr = canvasTex(P.grass('#86ad55', 4)); gr.repeat.set(60, 60);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), toon({ map: gr })); field.rotation.x = -Math.PI / 2; field.position.y = -0.02; add(field); field.castShadow = false;
  // houses: back row (fronts at z = -14), left row, right row
  const PL = ['#efe1c0', '#f2c9a8', '#e9d38f', '#cfe0e6', '#f0d6d0', '#e8dcc0', '#d9e4bf'], RF = ['#b5523b', '#a5462f', '#c0603f', '#9a4a3a'], SH = ['#3f7a55', '#2f5f8a', '#9a3b33', '#5d7a3a', '#3d5f8a'];
  let s = 1;
  const back = [[-18.5, 7], [-11.4, 7.2], [-4.2, 7.2], [3, 7.2], [10.2, 7.2], [17.4, 7]];
  back.forEach(([x, w], i) => house({ x, z: -14 - 4.5, w, d: 9, floors: 3 + (i % 2), plaster: PL[i % 7], roof: RF[i % 4], shutter: SH[i % 5], seed: s++, doorMesh: i === 3, flowers: i % 2 === 0 }));
  WORLD.heroDoor = [3 - 0.65 + 0.65, -14 + 0.02];
  for (let i = 0; i < 4; i++) house({ x: -14 - 4.5, z: -8 + i * 7.1, rot: Math.PI / 2, w: 7, d: 9, floors: 3 + ((i + 1) % 2), plaster: PL[(i + 3) % 7], roof: RF[(i + 1) % 4], shutter: SH[(i + 2) % 5], seed: s++, flowers: i % 2 === 1 });
  for (let i = 0; i < 4; i++) house({ x: 14 + 4.5, z: -8 + i * 7.1, rot: -Math.PI / 2, w: 7, d: 9, floors: 3 + (i % 2), plaster: PL[(i + 5) % 7], roof: RF[(i + 2) % 4], shutter: SH[(i + 4) % 5], seed: s++, flowers: i % 2 === 0 });
  // distant rooftops (behind the back row) + cathedral
  for (let i = 0; i < 9; i++) house({ x: -34 + i * 8.4, z: -34 - (i % 3) * 3, w: 7.6, d: 9, floors: 3 + (i % 3 === 1 ? 1 : 0), plaster: PL[(i + 2) % 7], roof: RF[i % 4], seed: s++ });
  const ss = canvasTex(P.sandstone('#c98a7a', 7)); ss.repeat.set(1, 1);
  const sst = (w, h, d) => tbox(w, h, d, toon({ map: ss }), 4);
  const cath = new THREE.Group(); cath.position.set(14, 0, -90); cath.scale.setScalar(0.45);
  const fac = sst(34, 46, 8); fac.position.y = 23; cath.add(fac);
  const nave = sst(22, 34, 60); nave.position.set(0, 17, -34); cath.add(nave);
  const naveRoof = roofPrism(23, 61, 12, tileMat('#5a6a7a', 8), toon({ map: ss })); naveRoof.position.set(0, 34, -34); cath.add(naveRoof);
  const tower = sst(12, 30, 12); tower.position.set(-9, 61, 0); cath.add(tower);
  const oct = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.6, 18, 8), toon({ map: ss })); oct.position.set(-9, 85, 0); cath.add(oct);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.8, 36, 8), toon({ map: ss })); spire.position.set(-9, 112, 0); cath.add(spire);
  const stub = sst(12, 8, 12); stub.position.set(9, 50, 0); cath.add(stub);
  const rose = new THREE.Mesh(new THREE.CircleGeometry(6, 24), M('#4a3a6a')); rose.position.set(0, 30, 4.05); cath.add(rose);
  const roseR = new THREE.Mesh(new THREE.RingGeometry(5, 6.3, 24), M('#a8685a')); roseR.position.set(0, 30, 4.08); cath.add(roseR);
  for (const dx of [-11, 0, 11]) { const portal = tbox(5, 9, 0.6, M('#5a3a3a')); portal.position.set(dx, 4.5, 4.1); cath.add(portal); }
  add(cath); WORLD.cathedral = cath;
  // hills + trees on the horizon
  for (let i = 0; i < 9; i++) { const hl = new THREE.Mesh(new THREE.SphereGeometry(60 + 20 * rnd(i, 1), 24, 12), M(['#7aa84e', '#6a9a48', '#8ab05a'][i % 3])); hl.position.set(-260 + i * 65, -42, -260 - 40 * rnd(i, 2)); hl.scale.y = 0.5; add(hl); hl.castShadow = false; }
  for (let i = 0; i < 14; i++) tree(-60 + i * 9 + 3 * rnd(i, 3), -48 - 6 * rnd(i, 4), 1.4 + 0.5 * rnd(i, 5), i % 3 === 0 ? 1 : 0);
  // well
  const wellG = new THREE.Group(); wellG.position.set(7, 0, -3);
  const st = canvasTex(P.stone('#a89c8c', 2)); const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.15, 0.95, 18, 1, true), toon({ map: st, side: THREE.DoubleSide })); ring.position.y = 0.48; wellG.add(ring);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.12, 6, 18), M('#9a8e80')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.95; wellG.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.05, 18), M('#2f4a6a')); water.rotation.x = -Math.PI / 2; water.position.y = 0.6; water.userData.nd = 'water'; wellG.add(water);
  for (const dx of [-1.05, 1.05]) { const post2 = tbox(0.16, 2.6, 0.16, M('#6a4a32')); post2.position.set(dx, 1.3, 0); wellG.add(post2); }
  const wr = roofPrism(2.8, 1.6, 0.9, tileMat('#a5462f', 4), M('#6a4a32')); wr.rotation.y = Math.PI / 2; wr.position.y = 2.55; wellG.add(wr);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.3, 10), M('#8a5a34')); bucket.position.set(0.5, 1.12, 0.3); wellG.add(bucket);
  add(wellG);
  // market stalls (right side)
  for (const [x, z, a, b] of [[10.5, 4, '#d9483b', '#f4efe2'], [10.5, -9.5, '#2f6a9a', '#f4efe2']]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -Math.PI / 2;
    const tb = tbox(3, 0.9, 1.2, M('#a8744a')); tb.position.y = 0.45; g.add(tb);
    for (const dx of [-1.4, 1.4]) for (const dz of [-0.5, 0.5]) { const p2 = tbox(0.1, 2.2, 0.1, M('#6a4a32')); p2.position.set(dx, 1.1, dz); g.add(p2); }
    const aw = tbox(3.4, 0.08, 1.8, toon({ map: canvasTex(P.stripes(a, b, 8)) })); aw.position.set(0, 2.25, 0.15); aw.rotation.x = 0.22; g.add(aw);
    for (let k = 0; k < 6; k++) { const fr = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), M(['#e2453c', '#ffd84a', '#7ab04a'][k % 3])); fr.position.set(-1.1 + k * 0.42, 0.98, 0.2 * ((k % 2) - 0.5)); g.add(fr); (WORLD.fruits ||= []).push(fr); }
    for (let k = 0; k < 3; k++) { const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.18, 12, 1, true), M('#b8873a', { side: THREE.DoubleSide })); bk.position.set(-1 + k, 0.99, 0); bk.visible = false; g.add(bk); (WORLD.baskets ||= []).push(bk); }
    add(g);
  }
  // barrels + crates
  for (const [x, z] of [[-12, 4], [-11.3, 5], [12, -1]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 12), M('#8a5a34')); b.position.set(x, 0.48, z); add(b); }
  // ---- the stage (built during the story) ----
  const stage = new THREE.Group(); stage.position.set(-6.5, 0, -10.2); WORLD.stage = stage; WORLD.stageParts = [];
  const pl = canvasTex(P.planks('#b98552', 5, false, 11)); pl.repeat.set(1, 1);
  const plankM = toon({ map: pl });
  const part = (mesh, order, kind) => { const gp = new THREE.Group(); gp.add(mesh); gp.userData = { home: mesh.position.clone(), order, kind }; mesh.position.set(0, 0, 0); gp.position.copy(gp.userData.home); stage.add(gp); WORLD.stageParts.push(gp); return gp; };
  for (const dx of [-3.2, 0, 3.2]) for (const dz of [-1.5, 1.5]) { const m = tbox(0.24, 1.0, 0.24, M('#7a5232')); m.position.set(dx, 0.5, dz); part(m, 0, 'post'); }
  for (let i = 0; i < 7; i++) { const m = tbox(7.0, 0.12, 0.46, plankM, 1.2); m.position.set(0, 1.06, -1.5 + i * 0.5); part(m, 1 + i * 0.6, 'plank'); }
  const skirt = tbox(7.0, 1.0, 0.06, toon({ map: canvasTex(P.planks('#9a6a3a', 9, true, 12)) }), 2); skirt.position.set(0, 0.5, 1.78); part(skirt, 5.5, 'skirt');
  for (let k = 0; k < 3; k++) { const m = tbox(1.4, 0.2 + k * 0.33, 0.42, plankM, 1.2); m.position.set(2.2, (0.2 + k * 0.33) / 2, 2.2 + (2 - k) * 0.42); part(m, 6 + k * 0.4, 'step'); }
  for (const dx of [-3.3, 3.3]) { const pole = tbox(0.12, 3.2, 0.12, M('#6a4a32')); pole.position.set(dx, 2.6, -1.6); part(pole, 7.5, 'pole');
    const ban = tbox(1.0, 1.6, 0.04, toon({ map: canvasTex(P.stripes('#e8c45a', '#c9373a', 4)) })); ban.position.set(dx + (dx < 0 ? 0.56 : -0.56), 3.2, -1.6); part(ban, 8, 'banner'); }
  add(stage);
  // ---- torches (night) ----
  for (const [x, z] of [[-10.5, -6], [-2.5, -12.6], [4.5, -12.6], [10.5, -6], [-10.5, 3], [10.5, 6]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const pole = tbox(0.12, 2.6, 0.12, M('#5a3a26')); pole.position.y = 1.3; g.add(pole);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.3, 8), M('#3a3030')); cup.position.y = 2.7; g.add(cup);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.6, 0.4), fog: false })); flame.position.y = 3.1; flame.userData.nd = 'hide'; g.add(flame);
    const light = new THREE.PointLight(0xffa04a, 0, 14, 1.6); light.position.y = 3.1; g.add(light);
    add(g); torches.push({ flame, light, g });
  }
  // pedestal da estátua de São Vito (a estátua é um cartão de pedra)
  const ped = tbox(1.5, 1.7, 1.5, toon({ map: canvasTex(P.stone('#9a9086', 9)) }), 1.2); ped.position.set(-11.4, 0.85, 5.4); add(ped);
  const pedTop = tbox(1.8, 0.2, 1.8, M('#8a8076')); pedTop.position.set(-11.4, 1.8, 5.4); add(pedTop);
  WORLD.statue = [-11.4, 1.9, 5.4];
  // morro com estrada e capela (santuário), longe da cidade
  const HC = [120, -30, -60], HR = 40; WORLD.hill = { c: HC, r: HR };
  const hill = new THREE.Mesh(new THREE.SphereGeometry(HR, 48, 24), toon({ map: (() => { const t = canvasTex(P.grass('#7aa84e', 11)); t.repeat.set(10, 10); return t; })() }));
  hill.position.set(...HC); add(hill); hill.castShadow = false;
  const road = []; for (let i = 0; i <= 24; i++) { const z = -33.5 - i * 0.82, d = Math.abs(z - HC[2]); road.push([HC[0] + 1.5 * Math.sin(i * 0.35), Math.max(0, Math.sqrt(Math.max(0, HR * HR - d * d)) + HC[1]), z]); }
  WORLD.road = road;
  const dirt = M('#b89a6a');
  for (let i = 0; i < road.length - 1; i++) { const [x0, y0, z0] = road[i], [x1, y1, z1] = road[i + 1];
    const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0), m = tbox(2.4, 0.08, L + 0.06, dirt); m.position.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.05, (z0 + z1) / 2);
    m.lookAt(x1, y1 + 0.05, z1); add(m); m.castShadow = false; }
  const top = road[road.length - 1], ch = new THREE.Group(); ch.position.set(top[0], top[1] - 0.2, top[2] - 4.5);
  const cb = tbox(5, 4, 7, M('#f4ece0')); cb.position.y = 2; ch.add(cb);
  const cr = roofPrism(5.6, 7.6, 3.2, tileMat('#b5523b', 12), M('#f4ece0')); cr.position.y = 4; ch.add(cr);
  const bt = tbox(2, 4.5, 2, M('#efe6d6')); bt.position.set(0, 6.6, 2.6); ch.add(bt);
  const bs = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3, 4), M('#a5462f')); bs.position.set(0, 10.3, 2.6); bs.rotation.y = Math.PI / 4; ch.add(bs);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), M('#d9a441')); bell.position.set(0, 7.4, 3.65); ch.add(bell); WORLD.bell = bell;
  const cd = tbox(1.2, 2.2, 0.1, M('#5a3a26')); cd.position.set(0, 1.1, 3.52); ch.add(cd);
  add(ch); WORLD.chapel = ch;
  for (let i = 0; i < 6; i++) tree(HC[0] - 14 + i * 5.5, -28 + (i % 2) * 3, 1.2, i % 2);
  // carroça
  const cart = new THREE.Group(); const wood = M('#8a5a34');
  const bed = tbox(1.5, 0.25, 2.4, wood); bed.position.y = 0.7; cart.add(bed);
  for (const sx of [-0.72, 0.72]) { const rail = tbox(0.08, 0.45, 2.4, wood); rail.position.set(sx, 1.0, 0); cart.add(rail); }
  const back2 = tbox(1.5, 0.45, 0.08, wood); back2.position.set(0, 1.0, -1.2); cart.add(back2);
  WORLD.wheels = [];
  for (const sx of [-0.85, 0.85]) for (const sz of [-0.8, 0.8]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14), M('#6a4326')); w.rotation.z = Math.PI / 2; w.position.set(sx, 0.42, sz); cart.add(w); WORLD.wheels.push(w); }
  const shaft = tbox(0.08, 0.08, 1.6, wood); shaft.position.set(0, 0.62, 1.9); cart.add(shaft);
  add(cart); WORLD.cart = cart; cart.visible = false;
  // clouds
  WORLD.clouds = [];
  for (let i = 0; i < 7; i++) { const t = canvasTex(P.cloud(i)); const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, opacity: 0.95 }));
    m.position.set(-180 + i * 62, 70 + 30 * rnd(i, 7), -330 - 40 * rnd(i, 8)); m.userData.nd = 'hide'; m.userData.x0 = m.position.x; scene.add(m); WORLD.clouds.push(m); }
};

/** estado do mundo por quadro: porta, palco, nuvens, tochas */
export const worldAt = (f, st) => {
  if (WORLD.door) WORLD.door.rotation.y = -1.9 * st.door;
  for (const gp of WORLD.stageParts) {
    const { home, order, kind } = gp.userData;
    const p = clamp(st.build * 10 - order); // staggered 0..1
    const e = spring(p, 9, 5);
    gp.visible = p > 0;
    gp.position.set(home.x, home.y + (1 - e) * (kind === 'post' ? -1.0 : 2.6), home.z);
    gp.scale.y = kind === 'post' ? Math.max(0.01, e) : 1;
    if (kind === 'banner') gp.rotation.y = 0.12 * Math.sin(f / 30 * 3 + home.x);
  }
  for (const m of WORLD.clouds) { m.position.x = m.userData.x0 + f * 0.04 + st.cloudFast * 6; }
  for (const fr of WORLD.fruits) fr.visible = !st.hunger; for (const bk of WORLD.baskets) bk.visible = !!st.hunger;
  WORLD.cart.visible = st.cart !== undefined;
  if (st.cart !== undefined) { const P2 = cartAt(st.cart); WORLD.cart.position.set(P2.x, P2.y, P2.z); WORLD.cart.rotation.set(-P2.pitch, P2.yaw, 0, 'YXZ'); for (const w of WORLD.wheels) w.rotation.x = -st.cart * 40; }
  if (WORLD.bell) WORLD.bell.rotation.z = st.bell ? 0.5 * Math.sin(f * 0.5) * st.bell : 0;
};

/** posição da carroça na estrada do morro (p 0..1) */
export const cartAt = (p) => {
  const R = WORLD.road, x = Math.min(R.length - 1.001, Math.max(0, p * (R.length - 1))), i = Math.floor(x), t = x - i, A = R[i], B = R[i + 1];
  const pos = A.map((v, k) => v + (B[k] - v) * t);
  return { x: pos[0], y: pos[1] + 0.05, z: pos[2], yaw: Math.atan2(B[0] - A[0], B[2] - A[2]), pitch: Math.atan2(B[1] - A[1], Math.hypot(B[0] - A[0], B[2] - A[2])) };
};
