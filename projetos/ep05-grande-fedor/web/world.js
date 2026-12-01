// world.js — EP05 "O Grande Fedor de Londres" (1858).
// Beira do Tâmisa (origem): rio em z < -1,5 (água em y = -0,7), muro de pedra, rua de pedras em z > 0.
// Privadas com cano para o rio (x -24..-8), cais do aguadeiro (x = 4), Parlamento (x 20..44, fachada em z = 3, torre do relógio x = 48),
// plenário por dentro (x = 100), túnel de esgoto de tijolo (x = -100, z = 60, ao longo de x).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd, lerp, clamp } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const glowMat = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });

export const LIGHTS = {
  haze: { sun: [20, 50, -30], sunCol: '#fff0c0', sunI: 2.4, hs: '#d0d0a8', hg: '#6a6a40', hI: 1.05, top: '#8aa4b8', hor: '#d2cc94', fogN: 30, fogF: 220, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.9], sat: 1.06, gain: 1.0, lift: [0.01, 0.01, 0.0], warm: 0.4, torch: 0, expo: 1.0 },
  chamber: { sun: [10, 35, 30], sunCol: '#fff0c8', sunI: 1.6, hs: '#e4dcc0', hg: '#5a4a30', hI: 1.35, top: '#a0b090', hor: '#c8cc98', fogN: 40, fogF: 300, sunSize: 0, stars: 0,
    card: [1.03, 1.0, 0.9], sat: 1.06, gain: 1.02, lift: [0.01, 0.01, 0.0], warm: 0.45, torch: 0.5, expo: 1.0 },
  tunnel: { sun: [10, 35, 30], sunCol: '#a08a70', sunI: 0.25, hs: '#6a5a48', hg: '#2a2018', hI: 0.7, top: '#1a1410', hor: '#2a2018', fogN: 10, fogF: 70, sunSize: 0, stars: 0,
    card: [1.02, 0.9, 0.76], sat: 0.95, gain: 1.08, lift: [0.03, 0.02, 0.0], warm: 0.7, torch: 1.5, expo: 1.05 },
  clean: { sun: [20, 52, -30], sunCol: '#fff4dc', sunI: 2.5, hs: '#b0c8ec', hg: '#7a7a5a', hI: 1.05, top: '#3f86d8', hor: '#d8e4f0', fogN: 40, fogF: 320, sunSize: 0, stars: 0,
    card: [1.02, 1.0, 0.96], sat: 1.12, gain: 1.0, lift: [0.0, 0.005, 0.01], warm: 0.2, torch: 0, expo: 1.0 },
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
const brick = (base = '#a8563a', seed = 3, soot = 0.2) => { const [c, g] = P.cv(256, 256); g.fillStyle = '#6a5a4a'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) for (let k = -1; k < 9; k++) { const x = k * 32 + (r % 2) * 16; g.fillStyle = P.tint(base, 0.8 + 0.35 * rnd(seed, r * 20 + k)); g.fillRect(x + 1, r * 16 + 1, 30, 14); }
  g.fillStyle = `rgba(30,26,20,${soot})`; g.fillRect(0, 0, 256, 256); return c; };
const gothic = () => { const [c, g] = P.cv(512, 256); g.fillStyle = '#cdb67e'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 16; i++) { const x = i * 32; g.fillStyle = '#b89c62'; g.fillRect(x, 0, 5, 256);
    for (const y0 of [40, 150]) { g.fillStyle = '#3a4048'; g.beginPath(); g.moveTo(x + 10, y0 + 70); g.lineTo(x + 10, y0 + 18); g.quadraticCurveTo(x + 18, y0, x + 26, y0 + 18); g.lineTo(x + 26, y0 + 70); g.fill();
      g.strokeStyle = '#8a7448'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#b89c62'; g.fillRect(x + 17, y0 + 10, 2, 60); } }
  g.fillStyle = '#a88c58'; g.fillRect(0, 124, 512, 8); g.fillRect(0, 0, 512, 8); return c; };
const velvet = () => { const [c, g] = P.cv(128, 256); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#8a2430' : '#a8323e'; g.fillRect(i * 8, 0, 8, 256); }
  g.fillStyle = '#e8b53a'; g.fillRect(0, 236, 128, 14); return c; };
const panel = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#6a4326'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { g.strokeStyle = '#4a2e1a'; g.lineWidth = 5; g.strokeRect(8 + i * 62, 10 + j * 124, 52, 108); } return c; };
const leather = () => { const [c, g] = P.cv(128, 128); g.fillStyle = '#3f7a4a'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = '#2f5a38'; g.beginPath(); g.arc(8 + i * 16, 8 + j * 16, 2, 0, 7); g.fill(); } return c; };

export const build = () => {
  // ================= beira do rio =================
  const st = canvasTex(P.cobbles('#a89880', 1)); st.repeat.set(80, 12);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(320, 44), toon({ map: st })); street.rotation.x = -Math.PI / 2; street.position.set(0, 0, 22); add(street); street.castShadow = false;
  const wt = canvasTex(P.stone('#8a8274', 5)); wt.repeat.set(60, 1);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(320, 1.6, 1.5), toon({ map: wt })); wall.position.set(0, -0.8, -0.75); add(wall);
  WORLD.waterMat = toon({ color: '#6a6436' });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(320, 120), WORLD.waterMat); water.rotation.x = -Math.PI / 2; water.position.set(0, -0.7, -61.5); water.userData.nd = 'water'; add(water); water.castShadow = false;
  // outra margem (silhuetas de armazéns e chaminés)
  for (let i = 0; i < 26; i++) { const h = 4 + 6 * rnd(i, 1), x = -120 + i * 10 + 3 * rnd(i, 2); const b = tbox(8, h, 6, M(['#8a7a6a', '#7a6a5e', '#9a8a74'][i % 3])); b.position.set(x, h / 2 - 0.7, -52 - 4 * rnd(i, 3)); add(b);
    if (i % 3 === 0) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 7, 8), M('#6a4a3a')); ch.position.set(x + 2, h + 3, -52); add(ch); } }
  // casas de tijolo atrás
  for (let i = 0; i < 9; i++) { const x = -40 + i * 5.2, h = 5 + 1.5 * (i % 3); const b = tbox(5, h, 5, TM(brick(['#a8563a', '#8a4a34', '#b8684a'][i % 3], i, 0.25), [2, 2])); b.position.set(x, h / 2, 7.5); add(b);
    const r = new THREE.Mesh(new THREE.ConeGeometry(3.7, 1.8, 4), M('#4a4450', { flatShading: true })); r.rotation.y = Math.PI / 4; r.scale.z = 0.7; r.position.set(x, h + 0.9, 7.5); add(r);
    for (const wx of [-1.3, 1.3]) for (const wy of [1.6, 3.6]) { const w = tbox(0.8, 1.0, 0.05, glowMat(0.42, 0.45, 0.4)); w.position.set(x + wx, wy, 4.98); add(w); } }
  // privadas na beira, com cano direto para o rio
  WORLD.pipes = [];
  for (const [i, x] of [-22, -18.6, -15.2, -11.8].entries()) {
    const G = new THREE.Group(); G.position.set(x, 0, 0.75); const pl = P.planks(['#8a6a42', '#7a5a38', '#9a7a4a', '#6f5534'][i], 5, true, 30 + i);
    for (const s of [-1, 1]) { const sw = tbox(0.06, 2.2, 1.1, TM(pl)); sw.position.set(s * 0.6, 1.1, 0); G.add(sw); }
    const bw = tbox(1.26, 2.2, 0.06, TM(pl)); bw.position.set(0, 1.1, 0.55); G.add(bw);
    const door = tbox(1.2, 1.12, 0.06, TM(pl)); door.position.set(0, 0.56, -0.55); G.add(door);
    const roof = tbox(1.5, 0.08, 1.4, M('#4a4450')); roof.position.set(0, 2.3, 0); roof.rotation.x = -0.15; G.add(roof);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), M('#1b1512')); moon.position.set(0, 0.92, -0.585); moon.rotation.y = Math.PI; G.add(moon);
    add(G);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.3, 10), M('#5a4a3a')); pipe.rotation.x = Math.PI / 2; pipe.position.set(x, -0.3, -1.2); add(pipe);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 14), M('#3a3028')); lip.position.set(x, -0.3, -1.86); add(lip);
    WORLD.pipes.push([x, -0.3, -1.9]);
  }
  // cais do aguadeiro
  const dock = tbox(2.4, 0.12, 2.4, TM(P.planks('#7a5a38', 6, false, 41))); dock.position.set(4, -0.3, -2.6); add(dock);
  for (const [dx, dz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, -3.7], [1.1, -3.7]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8), M('#5a4430')); p.position.set(4 + dx, -0.8, dz + 1.1); add(p); }
  for (let k = 0; k < 3; k++) { const step = tbox(1.0, 0.1, 0.4, M('#8a8274')); step.position.set(2.2, -0.05 - k * 0.1, -0.2 - k * 0.0); add(step); }
  // lampiões da rua
  for (let i = 0; i < 12; i++) { const x = -40 + i * 8; const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), M('#2b2f34')); pole.position.set(x, 1.6, 0.35); add(pole);
    const lan = tbox(0.3, 0.4, 0.3, M('#3a3e44')); lan.position.set(x, 3.3, 0.35); add(lan); }

  // ================= Parlamento (fachada em z = 3) =================
  const gt = gothic();
  const main = tbox(24, 8, 6, [TM(gt, [1, 1]), TM(gt, [1, 1]), M('#4a4f5a'), M('#4a4f5a'), TM(gt, [4, 1]), TM(gt, [4, 1])]); main.position.set(32, 4, 6); add(main);
  const roof = tbox(24, 3.2, 3.2, M('#4a4f5a')); roof.rotation.x = Math.PI / 4; roof.position.set(32, 8.0, 6); add(roof);
  for (const x of [20, 26, 32, 38, 44]) { const tw = tbox(1.4, 11, 1.4, TM(gt, [0.25, 1.2])); tw.position.set(x, 5.5, 2.9); add(tw);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.2, 4), M('#4a4f5a', { flatShading: true })); cap.rotation.y = Math.PI / 4; cap.position.set(x, 12.1, 2.9); add(cap); }
  const door = tbox(1.8, 2.8, 0.1, M('#2b211b')); door.position.set(29, 1.4, 2.98); add(door);
  const arch = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16, 0, Math.PI), M('#2b211b')); arch.position.set(29, 2.8, 2.93); arch.rotation.y = Math.PI; add(arch);
  WORLD.parlDoor = [29, 0, 2.6];
  // torre do relógio
  const ct = tbox(3.2, 20, 3.2, TM(gt, [0.4, 2])); ct.position.set(48.5, 10, 5); add(ct);
  const belfry = tbox(3.8, 3.4, 3.8, M('#c9b27a')); belfry.position.set(48.5, 21.6, 5); add(belfry);
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.4, 28), glowMat(1.5, 1.45, 1.2)); face.position.set(48.5, 21.6, 3.08); face.rotation.y = Math.PI; add(face);
  WORLD.hands = []; for (const [len, w] of [[1.0, 0.1], [0.7, 0.14]]) { const h = tbox(w, len, 0.03, M('#1b1512')); h.geometry.translate(0, len / 2, 0); h.position.set(48.5, 21.6, 3.05); add(h); WORLD.hands.push(h); }
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.4, 6, 4), M('#4a4f5a', { flatShading: true })); spire.rotation.y = Math.PI / 4; spire.position.set(48.5, 26.3, 5); add(spire);
  // termômetro na parede da casa (C1)
  WORLD.thermo = [-3, 1.6, 4.96];

  // ================= plenário (x = 100) =================
  const X = 100, fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), M('#3f6a44')); fl.rotation.x = -Math.PI / 2; fl.position.set(X, 0.01, 0); add(fl);
  const pan = TM(panel(), [3, 1]), upper = TM(P.stone('#c9b88a', 7), [3, 1]);
  const wl = tbox(5.9, 2.2, 0.3, pan); wl.position.set(X - 4.05, 1.1, -3.1); add(wl); const wr = wl.clone(); wr.position.x = X + 4.05; add(wr);
  const wtop = tbox(14, 3.5, 0.3, upper); wtop.position.set(X, 5.75, -3.1); add(wtop);
  for (const s of [-1, 1]) { const up = tbox(5.9, 1.8, 0.3, upper); up.position.set(X + s * 4.05, 3.1, -3.1); add(up); }
  const sill = tbox(2.5, 0.12, 0.6, M('#b8a070')); sill.position.set(X, 0.95, -2.9); add(sill);
  const below = tbox(2.2, 0.95, 0.3, pan); below.position.set(X, 0.47, -3.1); add(below);
  for (const dx of [-0.37, 0.37]) { const mu = tbox(0.07, 3.1, 0.08, M('#5a4a3a')); mu.position.set(X + dx, 2.55, -3.05); add(mu); }
  const tr = tbox(2.2, 0.07, 0.08, M('#5a4a3a')); tr.position.set(X, 3.1, -3.05); add(tr);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), glowMat(0.82, 0.88, 0.55)); outside.position.set(X, 3, -5.5); outside.userData.nd = 'hide'; add(outside); WORLD.outside = outside;
  // cortinas (onduladas por quadro; escurecem quando encharcadas)
  WORLD.curtains = [];
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(1.1, 3.6, 10, 1), m = toon({ map: canvasTex(velvet(), [2, 1]), side: THREE.DoubleSide }); const c = new THREE.Mesh(g, m);
    c.position.set(X + s * 1.45, 2.65, -2.78); c.userData.base = g.attributes.position.array.slice(); c.userData.s = s; add(c); WORLD.curtains.push(c); }
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 4.2, 8), M('#e8b53a')); rod.rotation.z = Math.PI / 2; rod.position.set(X, 4.5, -2.78); add(rod);
  // bancadas de couro verde
  const lth = TM(leather(), [3, 1]);
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) { const seat = tbox(3.4, 0.45 + 0.4 * r, 0.6, lth); seat.position.set(X + s * 3.9, (0.45 + 0.4 * r) / 2, -2.55 - 0 * r + (r ? -0.0 : 0.55)); add(seat); }
  // mesa
  const tbl = tbox(1.6, 0.8, 0.8, M('#5a3a26')); tbl.position.set(X, 0.4, 1.6); add(tbl);
  lampAt(X, 3.5, -1, 0xffe0a0, 6, 8);

  // ================= túnel de esgoto (x = -100, z = 60) =================
  const TZ = 60, bt = canvasTex(brick('#a8563a', 9, 0.1)); bt.repeat.set(4, 3);
  WORLD.rings = [];
  for (let i = 0; i < 14; i++) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 2.02, 20, 1, true, -0.5, Math.PI + 1.0), toon({ map: bt, side: THREE.DoubleSide }));
    ring.rotation.z = Math.PI / 2; ring.rotation.x = 0; ring.position.set(-100 - 6 + i * 2, 0.9, TZ); ring.userData.baseY = 0.9; add(ring); WORLD.rings.push(ring); }
  const tfl = tbox(30, 0.1, 3.0, TM(brick('#9a5038', 11, 0.3), [6, 1])); tfl.position.set(-94, -0.05, TZ); add(tfl);
  WORLD.flowTex = canvasTex((() => { const [c, g] = P.cv(256, 64); g.fillStyle = '#6a5030'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 40; i++) { g.fillStyle = ['#7a6038', '#5a4226', '#8a7044'][i % 3]; g.fillRect(rnd(i, 1) * 256, rnd(i, 2) * 64, 20 + 30 * rnd(i, 3), 4); } return c; })());
  WORLD.flowTex.repeat.set(8, 1);
  const flow = new THREE.Mesh(new THREE.PlaneGeometry(30, 0.9), toon({ map: WORLD.flowTex })); flow.rotation.x = -Math.PI / 2; flow.position.set(-94, 0.02, TZ); flow.userData.nd = 'water'; add(flow); WORLD.flow = flow;
  for (let i = 0; i < 5; i++) lampAt(-104 + i * 5, 1.7, TZ + 0.9, 0xffb060, 5, 6);
  for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), glowMat(2.4, 1.6, 0.7)); l.position.set(-104 + i * 5, 1.7, TZ + 1.25); l.userData.nd = 'hide'; add(l); }
};

/** estado do mundo por quadro */
export const worldAt = (f, st) => {
  const t = f / 30;
  // cor do rio: 0 marrom, 1 sopa verde, 2 limpo
  const w = st.water ?? 0, cols = [new THREE.Color('#6a6436'), new THREE.Color('#7a8a38'), new THREE.Color('#3f7ab0')];
  WORLD.waterMat.color.copy(w <= 1 ? cols[0].clone().lerp(cols[1], w) : cols[1].clone().lerp(cols[2], w - 1));
  for (const c of WORLD.curtains) { const a = c.geometry.attributes.position, b = c.userData.base, wet = st.wet || 0, blow = st.blow || 0;
    for (let i = 0; i < a.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], hang = (1.8 - y) / 3.6; a.array[i * 3 + 2] = (0.05 * Math.sin(x * 9 + t * 2) * (1 - wet * 0.8) + blow * hang * (0.35 + 0.12 * Math.sin(t * 7 + x * 5))); }
    a.needsUpdate = true; c.material.color.setRGB(1 - 0.45 * wet, 1 - 0.38 * wet, 1 - 0.3 * wet); }
  WORLD.outside.material.color.setRGB(...(st.outside || [0.82, 0.88, 0.55]));
  WORLD.rings.forEach((r, i) => { const k = clamp((st.rings ?? 14) - i); r.visible = k > 0; r.position.y = r.userData.baseY + (1 - k) * 2.5; });
  WORLD.flowTex.offset.x = -t * (st.flowSp ?? 0.4);
  WORLD.hands[0].rotation.z = -t * 0.3; WORLD.hands[1].rotation.z = -t * 0.03 - 1;
};
