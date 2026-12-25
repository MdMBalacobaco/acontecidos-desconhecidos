// world.js — EP26 "A guerra do balde" (Modena × Bolonha, Zappolino, 1325). História real.
// v2 (visual atual): estrada (x 0) e colina (x 200) iguais às do piloto HERO aprovado; muralha (400), mapa (600), castelo (800), poço à noite (1000),
// estúdio (1200), prateleira dos 300 anos (1260), praça (1400) e sala da réplica (1600) montados com kit/web/medieval.js.
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';
import * as R from './roca.js';
import * as V from './medieval.js';
import { montarAmbiente, hastear } from './paisagem.js';
import { tufos } from './acabamento.js';
import { prepararClaroes, lua } from './noite.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const base = { sunSize: 0, stars: 0, fogN: 40, fogF: 220 };
export const LIGHTS = {
  day: { ...base, sun: [30, 38, 25], sunCol: '#ffe8c0', sunI: 1.75, hs: '#f4ecdc', hg: '#6a5a44', hI: 1.2, top: '#5a98d8', hor: '#f0e2c8', sunSize: 0.02,
    card: [1.03, 1.0, 0.96], sat: 1.12, gain: 1.03, lift: [0.004, 0.004, 0.008], warm: 0.22, torch: 0, expo: 1.0, fogN: 60, fogF: 320 },
  gold: { ...base, sun: [-40, 22, 20], sunCol: '#ffd89a', sunI: 1.9, hs: '#f6e6c8', hg: '#6a5238', hI: 1.15, top: '#e89a58', hor: '#f8dcae', sunSize: 0.05,
    card: [1.05, 1.0, 0.93], sat: 1.15, gain: 1.04, lift: [0.01, 0.004, 0.0], warm: 0.38, torch: 0, expo: 1.0, fogN: 60, fogF: 320 },
  dusk: { ...base, sun: [-40, 10, 20], sunCol: '#c8a0a0', sunI: 0.9, hs: '#a8a0b0', hg: '#3a3038', hI: 1.0, top: '#4a4a6a', hor: '#b89a98', sunSize: 0.04,
    card: [0.96, 0.95, 0.99], sat: 0.6, gain: 0.97, lift: [0.004, 0.004, 0.016], warm: -0.05, torch: 0, expo: 1.0, fogN: 20, fogF: 140 },
  study: { ...base, sun: [-14, 32, 30], sunCol: '#fff0d8', sunI: 1.0, hs: '#efe0c8', hg: '#4a3a2a', hI: 1.1, top: '#a88a68', hor: '#d8c0a0',
    card: [1.04, 1.0, 0.93], sat: 1.06, gain: 1.02, lift: [0.012, 0.004, 0.0], warm: 0.34, torch: 1, expo: 1.0 },
  map: { ...base, sun: [10, 40, 25], sunCol: '#fff4e0', sunI: 1.3, hs: '#f4ecdc', hg: '#6a5a44', hI: 1.2, top: '#c8b090', hor: '#e8d8b8',
    card: [1.03, 1.0, 0.96], sat: 1.05, gain: 1.03, lift: [0.008, 0.004, 0.0], warm: 0.25, torch: 0, expo: 1.0 },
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
const flagMesh = (col) => { const g = new THREE.Group(); const pole = tbox(0.08, 3, 0.08, M('#4a3a2a')); pole.position.y = 1.5; g.add(pole);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9, 8, 1), M(col, { side: THREE.DoubleSide })); fl.position.set(0.72, 2.5, 0); g.add(fl); g.userData.fl = fl; g.userData.base = fl.geometry.attributes.position.array.slice(); return g; };
const waveFlag = (g, t, k = 1) => { const a = g.userData.fl.geometry.attributes.position, b = g.userData.base;
  for (let i = 0; i < a.count; i++) { const x = b[i * 3]; a.setZ(i, k * 0.12 * Math.sin(t * 6 - x * 3) * (x + 0.7)); } a.needsUpdate = true; };

export const build = () => {
  const grassM = TM(P.grass('#7aa060', 4), [40, 40]);
  // ================= estrada de Bolonha (x 0) =================
  const R0 = new THREE.Group();
  const g0 = plane(200, 200, grassM); g0.rotation.x = -Math.PI / 2; R0.add(g0);
  const road = plane(6, 200, TM(P.cobbles('#c8b090', 7), [3, 100])); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, 0); R0.add(road);
  for (let i = 0; i < 26; i++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5.5, 7), M(['#2f6a3a', '#3a7a42'][i % 2])); const s = i % 2 ? 1 : -1; tr.position.set(s * (8 + 10 * rnd(i, 2)), 2.75, -6 - 7 * i); R0.add(tr); }
  for (let i = 0; i < 6; i++) { const hl = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 10), M('#8ab070')); hl.scale.set(1.6, 0.35, 1); hl.position.set(-60 + 24 * i, -2, -90); R0.add(hl); }
  WORLD.flagB = flagMesh('#c9373a'); WORLD.flagB.position.set(-1.6, 0, -4.5); WORLD.flagB.scale.setScalar(1.3); R0.add(WORLD.flagB);
  add(R0);
  // ================= colina de Modena (x 200) =================
  const R1 = new THREE.Group(); R1.position.set(200, 0, 0);
  const g1 = plane(200, 200, grassM); g1.rotation.x = -Math.PI / 2; R1.add(g1);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), M('#8ab070')); hill.scale.set(1.4, 0.2, 1); hill.position.set(0, -0.2, -8); R1.add(hill);
  for (let i = 0; i < 14; i++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4.8, 7), M(['#2f6a3a', '#3a7a42'][i % 2])); tr.position.set(-26 + 4 * i, 2.4, -22 - 4 * rnd(i, 3)); R1.add(tr); }
  WORLD.flagM = flagMesh('#e8c45a'); WORLD.flagM.position.set(1.6, 1.6, -8.2); WORLD.flagM.scale.setScalar(1.2); R1.add(WORLD.flagM);
  // campo de batalha ao entardecer (estandarte caído, elmos)
  WORLD.flagS = flagMesh('#c9373a'); WORLD.flagS.position.set(-.75, 0, .4); WORLD.flagS.rotation.z = -.42; R1.add(WORLD.flagS);
  add(R1);
  hastear(WORLD.flagS, 'bolonha'); montarResto(grassM);
};

export const CENARIO = { MURO: 400, MAPA: 600, CASTELO: 800, POCO: 1000, ESTUDO: 1200, TEMPO: 1260, PRACA: 1400, SALA: 1600 };
const chao = (G, m) => { const g = plane(200, 200, m); g.rotation.x = -Math.PI / 2; g.userData.nd = 'card'; G.add(g); return g; };
const grupo = (x) => { const G = new THREE.Group(); G.position.x = x; return G; };
const montarResto = (grama) => {
  prepararClaroes(24, 4);
  // ---- muralhas de Bolonha ----
  { const G = grupo(400); chao(G, grama); const e = R.estradaDeTerra(4.4, 60); e.position.z = 26; G.add(e); const m = V.muralha(); m.position.z = -4; G.add(m); WORLD.grade = m.userData.grade; WORLD.flagW = flagMesh('#c9373a'); WORLD.flagW.position.set(-2.1, 8.6, -4.4); WORLD.flagW.scale.setScalar(1.15); G.add(WORLD.flagW); add(G); hastear(WORLD.flagW, 'bolonha');
    WORLD.flagL = flagMesh('#c9373a'); WORLD.flagL.position.set(-1.25, 0, .5); G.add(WORLD.flagL); hastear(WORLD.flagL, 'bolonha');
    montarAmbiente({ pai: scene, tipo: 'medieval', x: 400, luz: -1, sem: 4, arvores: 12, livre: (x, z) => Math.abs(x) > 5 && z > 0 }); tufos(scene, { n: 700, raio: 15, cor: '#7aa060', centro: [400, 4], livre: (x, z) => Math.abs(x - 400) > 2.5 && z > -2.6, sem: 5 }); }
  // ---- mapa sobre a mesa ----
  { const G = grupo(600), t = tbox(24, .4, 30, TM(P.planks('#6a4428', 8, true, 9), [6, 6])); t.position.y = -.24; G.add(t); const pg = toon({ map: canvasTex(V.pergaminho([{ nome: 'MODENA', x: 300, y: 390, cor: '#e8c45a', tam: 66 }, { nome: 'BOLONHA', x: 730, y: 450, cor: '#d9584a', tam: 66 }, { nome: 'MONTEVEGLIO', x: 400, y: 1075, cor: '#cdbb98', tipo: 'castelo', tam: 50, acima: true }],
    { rio: [[560, 30], [470, 300], [560, 560], [470, 800], [610, 1080], [560, 1500]], serra: [[190, 1330, 1.1], [330, 1390, .9], [720, 1330, 1.2], [860, 1400, 1], [600, 1420, .8], [120, 210, .7]] })) }); pg.userData.tipo = 'papel'; const m = plane(10, 15, pg); m.rotation.x = -Math.PI / 2; m.position.y = .02; m.userData.nd = 'card'; G.add(m); add(G); }
  // ---- castelo de Monteveglio no alto do morro ----
  { const G = grupo(800); chao(G, grama); const mo = new THREE.Mesh(new THREE.SphereGeometry(13, 64, 40), M('#86b062')); mo.scale.set(1.25, .42, 1); mo.position.set(0, -1.2, -13); G.add(mo); const t = V.torre({ w: 3.6, h: 6.2 }); t.position.set(0, 4.0, -12.4); G.add(t); WORLD.PISO = 4.0 + 6.2 + .06;
    for (const [x, w, h, z] of [[-4.3, 5.4, 3.6, -13.2], [4.4, 5.6, 3.1, -13.4]]) { const c = V.torre({ w, h, sem: 8 + w, cor: '#c4ab84' }); c.scale.z = .5; c.position.set(x, 3.3, z); G.add(c); }
    WORLD.flagC = flagMesh('#c9373a'); WORLD.flagC.position.set(-1.0, WORLD.PISO, -12.9); G.add(WORLD.flagC); WORLD.flagD = flagMesh('#e8c45a'); WORLD.flagD.position.set(-1.0, WORLD.PISO, -12.9); G.add(WORLD.flagD); add(G); hastear(WORLD.flagC, 'bolonha'); hastear(WORLD.flagD, 'modena');
    montarAmbiente({ pai: scene, tipo: 'campo', x: 800, luz: -1, sem: 9, arvores: 16, livre: (x, z) => z < -26 || (Math.abs(x) > 4 && z > -1), area: [-8, 8, -2, 6] }); }
  // ---- poço de Bolonha, de noite ----
  { const G = grupo(1000), g = plane(70, 70, TM(P.cobbles('#b9a48a', 3), [35, 35])); g.rotation.x = -Math.PI / 2; g.userData.nd = 'card'; G.add(g); WORLD.poco = V.poco(); WORLD.poco.position.set(0, 0, -1.2); G.add(WORLD.poco); WORLD.corda = tbox(.035, 1, .035, M('#d8bc8c')); G.add(WORLD.corda);
    [[-7.4, 6.4, 7.2, '#c8704a', [1, 3]], [-.9, 6.2, 8.8, '#d99a5c', [2, 4]], [5.6, 6.4, 7.4, '#b8604a', [0, 5]], [12, 6, 8.4, '#cf8a56', [1]], [-13.6, 6, 8, '#d99a5c', [4]]].forEach(([x, w, h, cor, on], i) => { const c = V.casaPortico({ w, h, cor, acesas: on, sem: 3 + i }); c.position.set(x, 0, -6.2 - .4 * (i % 2)); G.add(c); });
    const t1 = V.torre({ w: 2.0, h: 25, cor: '#a8583c', pedra: false, mirante: true, sem: 6 }); t1.position.set(3.4, 0, -19); G.add(t1); const t2 = V.torre({ w: 2.2, h: 15, cor: '#b0623f', pedra: false, sem: 9 }); t2.position.set(-1.2, 0, -19); t2.rotation.z = -.07; G.add(t2);
    const to = tbox(.09, 1.5, .09, M('#5a3a22')); to.position.set(-2.35, .95, -2.7); to.rotation.z = .1; G.add(to); add(G); const ceu = new THREE.Group(); ceu.position.x = 1000; scene.add(ceu); lua(ceu, { pos: [-9.5, 26, -60], raio: 3.6 }); }
  // ---- estúdio do poeta ----
  { const G = grupo(1200); const s = V.salaDePedra({ cor: '#c9a77c', ceu: ['#3a3f78', '#e89a6a'], janela: -1.75 }); G.add(s); const me = M('#6a4228'); me.userData.tipo = 'madeira'; const tp = tbox(3.1, .12, 1.15, me); tp.position.set(.35, .92, -.55); G.add(tp); for (const [x, z] of [[-1, -1], [1.7, -1], [-1, -.1], [1.7, -.1]]) { const p = tbox(.14, .9, .14, me); p.position.set(x, .45, z); G.add(p); }
    for (let l = 0; l < 3; l++) { const pr = tbox(2.3, .1, .55, me); pr.position.set(1.95, 1.75 + l * .72, -2.2); G.add(pr); for (let i = 0; i < 9; i++) { const h = .38 + .16 * rnd(i, l), b = tbox(.15, h, .36, M(['#8a2f38', '#2f4a7a', '#3d6a42', '#a87a3a', '#5d3a6a'][(i * 3 + l) % 5])); b.position.set(1.0 + i * .19 + (i > 5 ? .12 : 0), 1.81 + l * .72 + h / 2, -2.2); if (i === 5) b.rotation.z = -.18; G.add(b); } }
    const cb = new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, .07, 16), M('#b98a3a')); cb.position.set(1.55, 1.01, -.35); G.add(cb); const cd = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .3, 12), M('#f6ecd0', { emissive: '#5a4020' })); cd.position.set(1.55, 1.18, -.35); G.add(cd); const ch = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff0a8' })); ch.scale.y = 1.9; ch.position.set(1.55, 1.42, -.35); ch.userData.nd = 'hide'; G.add(ch); WORLD.chama = ch;
    const tt = new THREE.Mesh(new THREE.CylinderGeometry(.09, .11, .13, 14), M('#2a2440')); tt.position.set(.72, 1.04, -.28); G.add(tt); add(G); ch.userData.nd = 'hide'; }
  // ---- trezentos anos na mesma prateleira ----
  { const G = grupo(1260); G.add(V.salaDePedra({ janela: -1.75 })); const a = tbox(1.7, .82, .95, TM(P.planks('#7a4a2c', 5, false, 3), [1, 1])); a.position.set(.25, .41, -1.5); G.add(a); const tp = tbox(1.84, .1, 1.05, M('#8a5a36')); tp.position.set(.25, .86, -1.5); G.add(tp); for (const x of [-.45, .95]) { const f = tbox(.1, .84, .98, M('#4a4a54')); f.position.set(x, .42, -1.5); G.add(f); } add(G); }
  // ---- praça e torre de Modena, hoje ----
  { const G = grupo(1400), g = plane(110, 110, TM(P.cobbles('#d2c2a0', 5), [50, 50])); g.rotation.x = -Math.PI / 2; g.userData.nd = 'card'; G.add(g); const B = '#efe6d4', t = V.torre({ w: 4.4, h: 25, cor: B, mirante: false, frestas: false, sem: 12 }); t.position.set(0, 0, -15); G.add(t); for (let i = 1; i < 5; i++) { const c = tbox(4.8, .34, 4.8, M('#d9ccb4')); c.position.set(0, i * 5.6, -15); G.add(c); for (const s of [-1, 1]) { const j = tbox(.62, 1.7, .16, M('#4a4258')); j.position.set(s * .5, i * 5.6 - 2.2, -12.78); G.add(j); const a = V.aro(.62, 1.7, '#fbf3e2', .14); a.position.set(s * .5, i * 5.6 - 3.05, -12.72); G.add(a); } }
    const o1 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.0, 5.4, 8), M(B)); o1.position.set(0, 27.8, -15); G.add(o1); const o2 = tbox(4.9, .4, 4.9, M('#d9ccb4')); o2.position.set(0, 25.1, -15); G.add(o2); const sp = new THREE.Mesh(new THREE.ConeGeometry(2.0, 9.5, 8), M('#e6dcc6')); sp.position.set(0, 35.2, -15); G.add(sp); const bo = new THREE.Mesh(new THREE.SphereGeometry(.32, 16, 12), M('#e8b53a')); bo.position.set(0, 40.2, -15); G.add(bo);
    [[-8.6, 7, 8.2, '#e0a04e'], [-15.4, 6.4, 9.4, '#cf7a4a'], [8.4, 6.8, 8.8, '#d98a4a'], [15.2, 6.6, 7.8, '#e6b466']].forEach(([x, w, h, cor], i) => { const c = V.casaPortico({ w, h, cor, sem: 5 + i, arcos: 2 }); c.position.set(x, 0, -11 - (i % 2)); G.add(c); }); add(G);
    montarAmbiente({ pai: scene, tipo: 'vila', x: 1400, luz: -1, sem: 6, arvores: 0, area: [0, 0, 0, 0] }).traverse((o) => { if (o.isInstancedMesh) o.visible = false; }); }
  // ---- sala da réplica, dentro da torre ----
  { const G = grupo(1600); G.add(V.salaDePedra({ cor: '#ddd0b8', piso: '#a8794e', janela: -1.75, h: 4.8 })); const v = tbox(.2, .22, 7, M('#5a3a26')); v.position.set(.3, 4.55, -1); G.add(v); for (const x of [-.75, 1.35]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .92, 12), M('#c99a3a')); p.position.set(x, .46, -.55); G.add(p); const b = new THREE.Mesh(new THREE.CylinderGeometry(.15, .18, .06, 16), M('#c99a3a')); b.position.set(x, .03, -.55); G.add(b); const e = new THREE.Mesh(new THREE.SphereGeometry(.065, 14, 10), M('#e8c45a')); e.position.set(x, .95, -.55); G.add(e); }
    const cd = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.75, .88, -.55), new THREE.Vector3(.3, .5, -.45), new THREE.Vector3(1.35, .88, -.55)), 24, .035, 10), M('#a8303a')); G.add(cd); add(G); }
};

/** st = { grade 0 (fechada) … 1 (aberta), castelo: 'bolonha' | 'modena', trocaB/trocaM: altura das bandeiras, boca: altura da ponta da corda, corda: false esconde, flagL: queda em graus ou null } */
export const worldAt = (f, st) => {
  const t = st.t || 0; for (const k of ['flagB', 'flagM']) waveFlag(WORLD[k], t, 1);
  WORLD.grade.position.y = 4.3 * (st.grade ?? 0);
  WORLD.flagC.position.y = WORLD.PISO - 4 * (st.trocaB ?? 0); WORLD.flagC.visible = (st.trocaB ?? 0) < .98; WORLD.flagD.visible = (st.trocaM ?? 0) > .02; WORLD.flagD.scale.set(.95, .95 * Math.max(.02, st.trocaM ?? 0), .95);
  const b = st.boca ?? 1.6; WORLD.corda.visible = st.corda !== false; WORLD.corda.scale.y = Math.max(.02, 2.6 - b); WORLD.corda.position.set(st.cx || 0, (2.6 + b) / 2, -1.14);
  WORLD.flagS.visible = !!st.luto; WORLD.flagS.position.x = st.luto === 2 ? -1.0 : -.75; WORLD.flagL.visible = st.flagL != null; WORLD.flagL.rotation.z = (st.flagL || 0) * Math.PI / 180;
};
