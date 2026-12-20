// world.js — EP23 "Escorregador amarelo ou vermelho" (história de inscrito, ficção).
// Parquinho dos 12 anos com a torre, o escorregador amarelo e o tubo vermelho (x 0) · sala da casa do amigo (x 300)
// · quarto à noite (x 500) · rua da prefeitura (x 700) · sala subterrânea vermelha com a maquete da cidade (x 900).
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const base = { sunSize: 0, stars: 0, fogN: 40, fogF: 220 };
export const LIGHTS = {
  day: { ...base, sun: [30, 38, 25], sunCol: '#fff0d0', sunI: 1.8, hs: '#f4f0e4', hg: '#5a6a44', hI: 1.2, top: '#4a90e0', hor: '#d8eaf6', sunSize: 0.02,
    card: [1.03, 1.0, 0.97], sat: 1.15, gain: 1.03, lift: [0.004, 0.004, 0.008], warm: 0.18, torch: 0, expo: 1.0, fogN: 60, fogF: 320 },
  grey: { ...base, sun: [10, 40, 25], sunCol: '#b8bcc4', sunI: 0.85, hs: '#a8aeb8', hg: '#3a3e44', hI: 1.0, top: '#6a707a', hor: '#a2a8b0', sunSize: 0,
    card: [0.95, 0.96, 0.99], sat: 0.45, gain: 0.96, lift: [0.0, 0.004, 0.012], warm: -0.1, torch: 1, expo: 1.0, fogN: 36, fogF: 220 },
  night: { ...base, sun: [10, 40, 25], sunCol: '#9aa8c8', sunI: 0.5, hs: '#8a94b0', hg: '#2a2e3c', hI: 0.85, top: '#1e2440', hor: '#4a5470', sunSize: 0, stars: 1,
    card: [0.9, 0.93, 1.04], sat: 0.6, gain: 0.95, lift: [0.0, 0.004, 0.024], warm: -0.2, torch: 0.6, expo: 1.0, fogN: 24, fogF: 160 },
  red: { ...base, sun: [-10, 40, 20], sunCol: '#ff8a70', sunI: 0.9, hs: '#e88a7a', hg: '#3a1414', hI: 1.0, top: '#4a1010', hor: '#6a1a1a', sunSize: 0,
    card: [1.08, 0.9, 0.88], sat: 1.05, gain: 0.98, lift: [0.02, 0.0, 0.0], warm: 0.2, torch: 1, expo: 1.0, fogN: 20, fogF: 120 },
  gold: { ...base, sun: [-40, 22, 20], sunCol: '#ffd89a', sunI: 1.9, hs: '#f6e6c8', hg: '#6a5238', hI: 1.2, top: '#e89a58', hor: '#f8dcae', sunSize: 0.05,
    card: [1.05, 1.0, 0.93], sat: 1.2, gain: 1.04, lift: [0.01, 0.004, 0.0], warm: 0.38, torch: 0, expo: 1.0, fogN: 60, fogF: 320 },
  calm: { ...base, sun: [40, 50, 30], sunCol: '#fff6e0', sunI: 1.8, hs: '#f0f6fa', hg: '#4a6a40', hI: 1.25, top: '#3a86d8', hor: '#d8eaf4', sunSize: 0.03,
    card: [1.02, 1.0, 0.97], sat: 1.15, gain: 1.04, lift: [0.0, 0.004, 0.01], warm: 0.2, torch: 0, expo: 1.0, fogN: 90, fogF: 560 },
};
const lamps = [];
const cA = new THREE.Color(), cB = new THREE.Color();
const mixc = (a, b, k) => '#' + cA.set(a).lerp(cB.set(b), k).getHexString();
export const mixLight = (A, B, k) => { const o = {}; for (const key in A) { const a = A[key], b = B[key];
  o[key] = typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : typeof a === 'string' ? mixc(a, b, k) : a; } return o; };
export const applyLight = (L, center = [0, 0]) => {
  setShadowCenter(center[0], center[1], 40);
  const d = new THREE.Vector3(...L.sun).normalize();
  sun.position.set(center[0] + d.x * 120, d.y * 120, center[1] + d.z * 120); sun.color.set(L.sunCol); sun.intensity = L.sunI;
  hemi.color.set(L.hs); hemi.groundColor.set(L.hg); hemi.intensity = L.hI;
  const u = sky.material.uniforms; u.top.value.set(L.top); u.hor.value.set(L.hor); u.sunDir.value.copy(d); u.sunCol.value.set(L.sunCol); u.sunSize.value = L.sunSize; u.stars.value = L.stars;
  scene.fog.color.set(L.hor); scene.fog.near = L.fogN; scene.fog.far = L.fogF; post.fogCol.set(L.hor);
  cardTint.setRGB(...L.card); post.sat = L.sat; post.gain = L.gain; post.lift.setRGB(...L.lift); post.warm = L.warm; post.exposure = L.expo;
  for (const l of lamps) l.light.intensity = l.base * L.torch * (l.k ?? 1);
};
const lampAt = (x, y, z, col = 0xfff0d0, b = 10, dist = 9) => { const l = new THREE.PointLight(col, 0, dist, 1.6); l.position.set(x, y, z); scene.add(l); const o = { light: l, base: b }; lamps.push(o); return o; };
const plane = (w, h, mat) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
const room = (G, w, d, floorMat, wallMat, h = 4.0) => { const fl = plane(w, d, floorMat); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; G.add(fl);
  const bw = tbox(w, h, 0.2, wallMat); bw.position.set(0, h / 2, -2.7); G.add(bw);
  for (const s of [-1, 1]) { const sw = tbox(0.2, h, d, wallMat); sw.position.set(s * w / 2, h / 2, -2.7 + d / 2); G.add(sw); } };
const labelTex = (txt, bg = '#f4efe2', fg = '#241726', size = 64, w = 512) => { const [c, g] = P.cv(w, 128); g.fillStyle = bg; g.fillRect(0, 0, w, 128); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${size}px sans-serif`; g.fillText(txt, w / 2, 68); return c; };
const windowTex = (lit = '#9ac0d8') => { const [c, g] = P.cv(128, 192); g.fillStyle = '#3a2a20'; g.fillRect(0, 0, 128, 192); g.fillStyle = lit; g.fillRect(10, 10, 108, 172);
  g.strokeStyle = '#3a2a20'; g.lineWidth = 8; g.beginPath(); g.moveTo(64, 10); g.lineTo(64, 182); g.moveTo(10, 96); g.lineTo(118, 96); g.stroke(); return c; };
// liga dois pontos com uma peça (caixa ou cilindro) orientada
const Y = new THREE.Vector3(0, 1, 0);
const between = (mesh, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); mesh.position.copy(A.clone().add(B).multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(Y, d.clone().normalize()); return d.length(); };

// geometria do parquinho (usada também pelo story.js)
export const PG = { chuteA: [-1.0, 6.15, -3.0], chuteB: [-5.0, 0.5, 6.0], tubeA: [1.6, 6.4, -3.0], tubeB: [6.5, -2.5, 6.0], top: 6.0 };

export const build = () => {
  // ================= parquinho (x 0) =================
  const Z = new THREE.Group();
  const gr = plane(160, 120, TM(P.grass('#7ab060', 4), [40, 30])); gr.rotation.x = -Math.PI / 2; Z.add(gr);
  const sand = plane(18, 16, M('#e8d4a0')); sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.012, 1.5); Z.add(sand);
  // torre
  const wood = TM(P.planks('#c88a4a', 5, true, 7), [2, 1]);
  for (const [x, z] of [[-1.4, -4.4], [1.4, -4.4], [-1.4, -1.6], [1.4, -1.6]]) { const leg = tbox(0.3, 6.6, 0.3, M('#3a6ab0')); leg.position.set(x, 3.3, z); Z.add(leg); }
  const deck = tbox(3.2, 0.3, 3.2, wood); deck.position.set(0, 5.85, -3.0); Z.add(deck);
  for (const s of [-1, 1]) { const rail = tbox(3.2, 0.9, 0.12, M('#3a6ab0')); rail.position.set(0, 6.45, -3 - 1.55 * s); if (s > 0) Z.add(rail); }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.8, 4), M('#c9373a')); roof.rotation.y = Math.PI / 4; roof.position.set(0, 9.6, -3.0); Z.add(roof);
  for (const [x, z] of [[-1.4, -4.4], [1.4, -4.4], [-1.4, -1.6], [1.4, -1.6]]) { const p2 = tbox(0.18, 2.8, 0.18, M('#3a6ab0')); p2.position.set(x, 7.4, z); Z.add(p2); }
  // escada (fila sobe por trás)
  for (let i = 0; i < 12; i++) { const st = tbox(1.4, 0.16, 0.5, M('#e8e2d2')); st.position.set(0, 0.25 + i * 0.5, -4.7 - 0.0 - (11 - i) * 0.45); Z.add(st); }
  for (const s of [-1, 1]) { const len = Math.hypot(5.5, 5.0); const sr = tbox(0.14, len, 0.14, M('#3a6ab0')); between(sr, [0.75 * s, 0.1, -9.95], [0.75 * s, 5.6, -4.95]); Z.add(sr); }
  // escorregador amarelo (calha com bordas)
  const yel = M('#f2c53a', { emissive: '#000000' }); WORLD.yellowMat = yel;
  const L = new THREE.Vector3(...PG.chuteA).distanceTo(new THREE.Vector3(...PG.chuteB));
  const CH = new THREE.Group(); const bed = tbox(1.7, L, 0.14, yel); CH.add(bed);
  for (const s of [-1, 1]) { const ed = tbox(0.16, L, 0.5, yel); ed.position.set(0.85 * s, 0, 0.2); CH.add(ed); }
  between(CH, PG.chuteA, PG.chuteB); CH.rotateY(0); Z.add(CH); WORLD.chute = CH;
  // tubo vermelho (entra no chão)
  const tl = new THREE.Vector3(...PG.tubeA).distanceTo(new THREE.Vector3(...PG.tubeB));
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, tl, 24, 1, true), M('#c9302a', { side: THREE.DoubleSide })); between(tube, PG.tubeA, PG.tubeB); Z.add(tube); WORLD.tube = tube;
  const tubeMat = tube.material; WORLD.tubeMat = tubeMat;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 8, 24), M('#8a1a18')); ring.position.set(...PG.tubeA); const dn = new THREE.Vector3(...PG.tubeB).sub(new THREE.Vector3(...PG.tubeA)).normalize();
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dn); Z.add(ring);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1.12, 24), M('#120606')); hole.position.copy(new THREE.Vector3(...PG.tubeA).add(dn.clone().multiplyScalar(0.6))); hole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dn.clone().negate()); Z.add(hole);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M('#5a3a22')); mound.scale.set(1, 0.35, 1); mound.position.set(5.4, 0, 4.0); Z.add(mound);
  // cerca, árvores, casinhas ao longe
  for (let i = 0; i < 26; i++) { const fp = tbox(0.14, 1.0, 0.14, M('#f4efe2')); fp.position.set(-26 + i * 2, 0.5, -16); Z.add(fp); }
  const fr = tbox(52, 0.12, 0.08, M('#f4efe2')); fr.position.set(0, 0.8, -16); Z.add(fr);
  for (let i = 0; i < 14; i++) { const tx = -30 + i * 4.6 + 1.2 * rnd(i, 2), tz = -22 - 6 * rnd(i, 3);
    const tr = tbox(0.5, 2.4, 0.5, M('#6a4a30')); tr.position.set(tx, 1.2, tz); Z.add(tr);
    const cr = new THREE.Mesh(new THREE.SphereGeometry(2.0 + rnd(i, 4), 12, 10), M(['#3f8a3a', '#4a9a44', '#2f7a36'][i % 3])); cr.position.set(tx, 3.6, tz); Z.add(cr); }
  for (let i = 0; i < 7; i++) { const h = 4 + 3 * rnd(i, 9); const hb = tbox(6, h, 5, M(['#e8c8a0', '#c8d8e8', '#e8b0a0', '#d0e0b8'][i % 4])); hb.position.set(-36 + i * 12, h / 2, -40); Z.add(hb);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.4, 4), M('#a84a3a')); rf.rotation.y = Math.PI / 4; rf.position.set(-36 + i * 12, h + 1.2, -40); Z.add(rf); }
  add(Z);

  // ================= sala da casa do amigo (x 300) =================
  const H = new THREE.Group(); H.position.set(300, 0, 0);
  room(H, 8, 8, TM(P.planks('#b88a58', 6, true, 6), [3, 3]), TM(P.stripes('#a8c8b8', '#9cbcac', 10), [3, 1]), 3.6);
  const sofa = tbox(3.0, 0.8, 1.0, M('#c9606a')); sofa.position.set(0, 0.4, -2.0); H.add(sofa);
  const back = tbox(3.0, 0.9, 0.3, M('#b8505a')); back.position.set(0, 1.1, -2.45); H.add(back);
  const wn = plane(1.8, 1.6, toon({ map: canvasTex(windowTex('#bfe0f4')) })); wn.position.set(-2.6, 2.0, -2.58); H.add(wn);
  const pic = plane(1.0, 0.8, M('#e8c45a')); pic.position.set(2.2, 2.3, -2.58); H.add(pic);
  const lampS = tbox(0.1, 1.6, 0.1, M('#2b2730')); lampS.position.set(2.8, 0.8, -2.0); H.add(lampS);
  add(H); lampAt(300, 3.0, 0.6, 0xfff0d8, 4, 9);

  // ================= quarto à noite (x 500) =================
  const R = new THREE.Group(); R.position.set(500, 0, 0);
  room(R, 6, 7, TM(P.planks('#7a6a58', 6, true, 8), [3, 3]), TM(P.stripes('#5a6a8a', '#52627e', 10), [3, 2]), 3.4);
  const bd = tbox(1.2, 0.5, 2.2, M('#4a5a7a')); bd.position.set(-2.0, 0.25, -1.4); R.add(bd);
  const pil = tbox(1.0, 0.2, 0.5, M('#e8e8f0')); pil.position.set(-2.0, 0.6, -2.2); R.add(pil);
  const wr = plane(1.6, 2.0, toon({ map: canvasTex(windowTex('#3a4a7a')) })); wr.position.set(0.6, 2.0, -2.58); R.add(wr);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), M('#f4f0d8', { emissive: '#f4f0d8' })); moon.position.set(0.9, 2.5, -2.56); R.add(moon);
  const door = tbox(1.1, 2.4, 0.12, M('#6a4a30')); door.position.set(-2.95, 1.2, 1.0); door.rotation.y = Math.PI / 2; R.add(door);
  add(R); lampAt(500.6, 2.4, -1.6, 0x9ab0ff, 3, 6);

  // ================= rua da prefeitura (x 700) =================
  const S = new THREE.Group(); S.position.set(700, 0, 0);
  const sg = plane(80, 60, TM(P.cobbles('#a8a098', 4), [40, 30])); sg.rotation.x = -Math.PI / 2; S.add(sg);
  const hall = tbox(14, 9, 4, TM(P.stone('#d8d0c0', 12), [4, 3])); hall.position.set(0, 4.5, -8); S.add(hall);
  const bal = tbox(5, 0.3, 1.6, M('#b8b0a0')); bal.position.set(0, 5.0, -5.3); S.add(bal);
  const balR = tbox(5, 0.8, 0.12, M('#5a5a62')); balR.position.set(0, 5.55, -4.55); S.add(balR);
  const bdoor = tbox(1.8, 2.6, 0.2, M('#3a2a20')); bdoor.position.set(0, 6.4, -5.95); S.add(bdoor);
  const hsg = plane(6, 1.0, toon({ map: canvasTex(labelTex('PREFEITURA', '#2a3a5a', '#f4efe2', 78, 640)) })); hsg.position.set(0, 8.1, -5.95); S.add(hsg);
  for (const x of [-4.8, -2.8, 2.8, 4.8]) for (const y of [2.2, 6.2]) { const w = plane(1.2, 1.7, toon({ map: canvasTex(windowTex('#9ab0c8')) })); w.position.set(x, y, -5.95); S.add(w); }
  const gdoor = tbox(2.2, 3.0, 0.2, M('#3a2a20')); gdoor.position.set(0, 1.5, -5.95); S.add(gdoor);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const hb = tbox(6, 5 + 2 * rnd(i + (s > 0 ? 5 : 0), 3), 5, M(['#e8c8a0', '#c8b8d8', '#b8d0c0'][i])); hb.position.set(s * (11 + i * 6.5), hb.geometry.parameters.height / 2, -7); S.add(hb); }
  for (const x of [-7, 7]) { const lp = tbox(0.12, 4.2, 0.12, M('#2b2730')); lp.position.set(x, 2.1, -3); S.add(lp); }
  add(S);

  // ================= sala subterrânea vermelha com a maquete (x 900) =================
  const U = new THREE.Group(); U.position.set(900, 0, 0);
  room(U, 9, 9, TM(P.stone('#5a2a26', 10), [4, 4]), TM(P.stone('#6a2622', 10), [4, 2]), 4.2);
  const table = tbox(3.4, 0.8, 2.4, M('#4a2e1a')); table.position.set(0, 0.4, -0.9); U.add(table);
  // maquete: prédios, praça e moradores (bonequinhos amarelos)
  WORLD.figs = [];
  const MQ = new THREE.Group(); MQ.position.set(0, 0.82, -0.9); U.add(MQ);
  const mg = tbox(3.2, 0.04, 2.2, M('#9ab870')); MQ.add(mg);
  for (let i = 0; i < 9; i++) { const h = 0.25 + 0.35 * rnd(i, 7); const b2 = tbox(0.36, h, 0.36, M(['#e8c8a0', '#c8d8e8', '#e8b0a0', '#d0e0b8'][i % 4])); b2.position.set(-1.3 + (i % 5) * 0.65, h / 2, i < 5 ? -0.85 : 0.85); MQ.add(b2); }
  const mh = tbox(0.9, 0.55, 0.5, M('#d8d0c0')); mh.position.set(0, 0.28, -0.75); MQ.add(mh);
  for (let i = 0; i < 10; i++) { const fg = new THREE.Group(); const bdy = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.16, 8), M('#f2c53a')); bdy.position.y = 0.08; fg.add(bdy);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), M('#e8b890')); hd.position.y = 0.2; fg.add(hd);
    fg.position.set(-1.1 + (i % 5) * 0.55 + 0.1 * rnd(i, 3), 0.02, -0.2 + 0.45 * Math.floor(i / 5)); MQ.add(fg); WORLD.figs.push(fg); }
  WORLD.maq = MQ;
  // fios 3D da maquete até o controle (cada fio: parte de baixo e parte de cima, para o corte)
  const strM = M('#ffe27a', { emissive: '#ffd040' }); WORLD.strings = []; const SC = new THREE.Group(); add(SC);
  for (let i = 0; i < 10; i++) { const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 5), strM), hi = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 5), strM);
    SC.add(lo); SC.add(hi); WORLD.strings.push({ lo, hi }); }
  const bar = new THREE.Group(); const b1 = tbox(1.2, 0.08, 0.08, M('#8a5a30')); bar.add(b1); const b3 = tbox(0.08, 0.08, 0.9, M('#8a5a30')); bar.add(b3); SC.add(bar); WORLD.bar = bar;
  const throne = tbox(1.2, 2.2, 0.8, M('#7a1a1a')); throne.position.set(2.8, 1.1, -2.1); U.add(throne);
  for (const x of [-3.5, 3.5]) { const lm = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), M('#ff6a4a', { emissive: '#ff4a2a' })); lm.position.set(x, 3.2, -2.5); U.add(lm); }
  add(U); lampAt(896.5, 3.0, -2, 0xff6a4a, 6, 10); lampAt(903.5, 3.0, -2, 0xff6a4a, 6, 10); lampAt(900, 3.5, 1.5, 0xffb090, 3, 9);
};

// estado do mundo por quadro
export const worldAt = (f, st) => {
  const g = st.glow || 0; WORLD.yellowMat.emissive.setRGB(0.55 * g, 0.42 * g, 0.05 * g);
  // fios da maquete: do bonequinho até a barra; corte = parte de cima some subindo, a de baixo cai frouxa
  const bp = st.barPos || [900, 2.6, 0.4]; WORLD.bar.position.set(...bp); WORLD.bar.rotation.set(0, 0.2 * Math.sin((st.t || 0) * 1.4), 0.08 * Math.sin((st.t || 0) * 2.1));
  const cut = st.cut || 0, show = st.strings ?? 0;
  WORLD.strings.forEach(({ lo, hi }, i) => {
    const fg = WORLD.figs[i]; const fp = new THREE.Vector3(); fg.getWorldPosition(fp); fp.y += 0.24;
    const top = new THREE.Vector3(bp[0] - 0.5 + (i % 5) * 0.25, bp[1], bp[2] - 0.35 + 0.7 * Math.floor(i / 5));
    lo.visible = hi.visible = show > 0;
    if (!show) return;
    const midK = 0.45, mid = fp.clone().lerp(top, midK);
    const sag = new THREE.Vector3(0.05 * Math.sin(i), -0.5 * cut, 0.05 * Math.cos(i));
    const loTop = mid.clone().add(sag.multiplyScalar(1));
    const a = fp, b = loTop; lo.position.copy(a.clone().add(b).multiplyScalar(0.5)); lo.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize()); lo.scale.set(1, a.distanceTo(b), 1);
    const hb = top.clone(), ha = mid.clone().add(new THREE.Vector3(0, 1.6 * cut, 0)); hi.visible = cut < 0.95; hi.position.copy(ha.clone().add(hb).multiplyScalar(0.5)); hi.quaternion.setFromUnitVectors(Y, hb.clone().sub(ha).normalize()); hi.scale.set(1, Math.max(0.01, ha.distanceTo(hb)), 1);
  });
  // bonequinhos acordam: pulinho depois do corte
  WORLD.figs.forEach((fg, i) => { fg.position.y = 0.02 + (st.hop || 0) * 0.08 * Math.abs(Math.sin((st.t || 0) * 8 + i)); fg.rotation.z = (1 - (st.hop || 0)) * 0.25 * Math.sin((st.t || 0) * 2 + i) * show; });
};
