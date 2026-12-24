// world.js — PILOTO DA FASE 5 (teste B, Fordlândia): refeitório da cidade (x 0) e rio com o barco dos chefes (x 100).
// Luzes, árvores, salas e placas vêm do mundo do EP19 (mesma cidade, mesma paleta); novos aqui: balcão, panelas, mesa, barco e água.
import { THREE, scene, add, toon, canvasTex, tbox, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';

export const WORLD = {};
const M = (col, opts = {}) => toon({ color: col, ...opts });
const TM = (canvas, rep = [1, 1], opts = {}) => toon({ map: canvasTex(canvas, rep), ...opts });
const base = { sunSize: 0, stars: 0, fogN: 30, fogF: 160 };
export const LIGHTS = {
  day: { ...base, sun: [20, 40, 25], sunCol: '#fff2d0', sunI: 1.7, hs: '#eef4e8', hg: '#4a5a30', hI: 1.2, top: '#5aa0d8', hor: '#d8ecd8', sunSize: 0.02,
    card: [1.02, 1.0, 0.96], sat: 1.08, gain: 1.03, lift: [0.0, 0.004, 0.01], warm: 0.25, torch: 0, expo: 1.0, fogN: 40, fogF: 220 },
  sick: { ...base, sun: [10, 35, 20], sunCol: '#f0e0b0', sunI: 1.3, hs: '#d8d8b8', hg: '#4a4a30', hI: 1.1, top: '#8ab0b8', hor: '#d0d4b8',
    card: [1.0, 0.98, 0.9], sat: 0.9, gain: 1.0, lift: [0.01, 0.006, 0.0], warm: 0.3, torch: 0, expo: 1.0, fogN: 20, fogF: 120 },
  indoor: { ...base, sun: [-10, 35, 30], sunCol: '#fff4e0', sunI: 1.1, hs: '#eae6dc', hg: '#5a4a3a', hI: 1.15, top: '#a8c0d4', hor: '#e8e6dc',
    card: [1.02, 1.0, 0.96], sat: 1.0, gain: 1.02, lift: [0.0, 0.004, 0.01], warm: 0.2, torch: 1, expo: 1.0 },
  lab: { ...base, sun: [10, 35, 30], sunCol: '#e8f4ff', sunI: 1.0, hs: '#dce8f0', hg: '#3a4048', hI: 1.1, top: '#6a7a8a', hor: '#c8d4dc',
    card: [0.98, 1.0, 1.04], sat: 1.0, gain: 1.0, lift: [0.0, 0.004, 0.012], warm: -0.05, torch: 1, expo: 1.0 },
};
const lamps = [];
export const applyLight = (L, center = [0, 0]) => {
  setShadowCenter(center[0], center[1], 24);
  const d = new THREE.Vector3(...L.sun).normalize();
  sun.position.set(center[0] + d.x * 90, d.y * 90, center[1] + d.z * 90); sun.color.set(L.sunCol); sun.intensity = L.sunI;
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
const sidingTex = (col) => { const [c, g] = P.cv(128, 128); g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 3;
  for (let y = 8; y < 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } return c; };
const labelTex = (txt, bg = '#f4efe2', fg = '#241726', size = 64) => { const [c, g] = P.cv(512, 128); g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${size}px sans-serif`; g.fillText(txt, 256, 68); return c; };
const tree = (G, x, z, s = 1, leaf = '#2f7a3a') => { const T = new THREE.Group(); T.position.set(x, 0, z);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 3.2 * s, 8), M('#6a5a40')); tr.position.y = 1.6 * s; T.add(tr);
  const cr = new THREE.Mesh(new THREE.SphereGeometry(1.2 * s, 10, 8), M(leaf)); cr.position.y = 3.6 * s; cr.scale.y = 0.8; T.add(cr); G.add(T); return { T, cr }; };


const DobraAgua = () => { const [c, g] = P.cv(256, 256); g.fillStyle = '#6f9a92'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = rnd(i, 1) * 256, y = rnd(i, 2) * 256, l = 18 + 44 * rnd(i, 3); g.strokeStyle = i % 3 ? 'rgba(210,232,222,.55)' : 'rgba(52,86,84,.45)'; g.lineWidth = 2 + 2 * rnd(i, 4); for (const dx of [0, -256]) { g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + l / 2, y - 5, x + dx + l, y); g.stroke(); } } return c; };
const panela = (r, h, cor) => { const G = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .94, h, 20), M(cor)); c.position.y = h / 2; c.castShadow = true; c.userData.tipo = 'metal'; G.add(c); const b = new THREE.Mesh(new THREE.TorusGeometry(r, .025, 8, 24), M(cor)); b.rotation.x = Math.PI / 2; b.position.y = h; G.add(b);
  const d = new THREE.Mesh(new THREE.CircleGeometry(r * .93, 20), M('#6a4a34')); d.rotation.x = -Math.PI / 2; d.position.y = h - .03; G.add(d); for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.TorusGeometry(.07, .02, 6, 12), M('#4a4e56')); a.position.set(s * (r + .03), h * .74, 0); G.add(a); } return G; };

export const build = () => {
  // ================= refeitório (x 0) =================
  const RF = new THREE.Group(); room(RF, 11, 10, TM(P.planks('#a8835a', 5), [4, 4]), TM(sidingTex('#e6e4d2'), [5, 2]), 4.2);
  for (const x of [-3.2, 3.2]) { const mo = tbox(1.7, 1.5, .1, M('#f7f4ea')); mo.position.set(x, 2.3, -2.58); RF.add(mo); const [c, g] = P.cv(256, 224); const gr = g.createLinearGradient(0, 0, 0, 224); gr.addColorStop(0, '#cfe6d6'); gr.addColorStop(1, '#5f9a56'); g.fillStyle = gr; g.fillRect(0, 0, 256, 224); g.fillStyle = '#3f7a44'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(i * 34, 190 - 40 * rnd(i, 5), 34, 46, 0, 0, 7); g.fill(); }
    const vi = plane(1.45, 1.26, toon({ map: canvasTex(c), emissive: '#ffffff', emissiveMap: canvasTex(c), emissiveIntensity: .35 })); vi.position.set(x, 2.3, -2.5); RF.add(vi); for (const [w, h] of [[.06, 1.26], [1.45, .06]]) { const b = tbox(w, h, .04, M('#f7f4ea')); b.position.set(x, 2.3, -2.47); RF.add(b); } }
  // o balcão fica na FRENTE da fila: a câmera olha do lado da cozinha
  const BA = WORLD.balcao = new THREE.Group(); BA.position.set(0, 0, 1.0); const bal = tbox(6.4, .08, .8, M('#c9b38a')); bal.position.y = .8; BA.add(bal); const fr = tbox(6.3, .76, .7, TM(P.planks('#7a5a3c', 4), [3, 1])); fr.position.y = .38; BA.add(fr); RF.add(BA);
  WORLD.panelas = [[-2.0, .3, .32, '#a4acb4'], [-1.42, .2, .22, '#8f98a2'], [1.72, .24, .26, '#aab2ba'], [2.35, .3, .34, '#959ea8']].map(([x, r, h, c]) => { const p = panela(r, h, c); p.position.set(x, .84, 0); BA.add(p); return p; });
  WORLD.placa = new THREE.Group(); WORLD.placa.position.set(.2, 3.75, -2.35); const pl = plane(2.9, .62, toon({ map: canvasTex(labelTex('REFEITÓRIO', '#f4efe2', '#1a3a7a', 74)) })); pl.position.y = -.42; WORLD.placa.add(pl); for (const s of [-1, 1]) { const c = tbox(.02, .16, .02, M('#5a4a3a')); c.position.set(s * 1.2, -.04, 0); WORLD.placa.add(c); } RF.add(WORLD.placa);
  WORLD.mesa = new THREE.Group(); const tp = new THREE.Mesh(new THREE.CylinderGeometry(.62, .66, .74, 24), M('#f6f2e8')); tp.position.y = .37; tp.castShadow = true; tp.userData.tipo = 'tecido'; WORLD.mesa.add(tp); const tb = new THREE.Mesh(new THREE.CylinderGeometry(.63, .63, .03, 24), M('#fffaf0')); tb.position.y = .75; WORLD.mesa.add(tb); RF.add(WORLD.mesa); add(RF); lampAt(0, 3.3, .8, 0xfff0d8, 4, 10);

  // ================= rio (x 100): barco à frente, cidade na outra margem =================
  const RI = new THREE.Group(); RI.position.set(100, 0, 0); WORLD.agua = canvasTex(DobraAgua(), [26, 26]); const ag = plane(240, 160, toon({ map: WORLD.agua })); ag.rotation.x = -Math.PI / 2; ag.position.set(0, 0, -40); ag.userData.tipo = 'neutro'; RI.add(ag);
  const mg = tbox(240, 1.0, 40, M('#5a8a3a')); mg.position.set(0, .1, -58); mg.userData.tipo = 'colina'; RI.add(mg); for (let i = 0; i < 64; i++) { const x = -46 + 92 * rnd(i, 1), z = -40 - 16 * rnd(i, 2); if (Math.abs(x - 3) < 5 && z > -47) continue; const t = tree(RI, x, z, 1.7 + 1.1 * rnd(i, 3), ['#2f7a3a', '#3a8a3a', '#2a6a34'][i % 3]); t.T.position.y = .5; }
  const cs = tbox(6.4, 2.8, 4, TM(sidingTex('#f4f0e8'), [3, 1])); cs.position.set(3, 2.0, -42); RI.add(cs); const te = new THREE.Mesh(new THREE.CylinderGeometry(.01, 4.7, 1.8, 4, 1), M('#8a3a30')); te.rotation.y = Math.PI / 4; te.scale.set(1.1, 1, .8); te.position.set(3, 4.3, -42); RI.add(te); const pt = plane(1.1, 1.9, M('#4a3428')); pt.position.set(3, 1.55, -39.95); RI.add(pt);
  const BC = WORLD.barco = new THREE.Group(); const S = new THREE.Shape(); S.moveTo(-3.1, 1.0); S.quadraticCurveTo(-2.9, .1, -2.2, -.3); S.lineTo(2.3, -.3); S.quadraticCurveTo(3.0, .1, 3.4, 1.15); S.quadraticCurveTo(0, .78, -3.1, 1.0);
  const casco = new THREE.Mesh(new THREE.ExtrudeGeometry(S, { depth: .12, bevelEnabled: false, curveSegments: 20 }), M('#f4f0e6')); casco.castShadow = true; BC.add(casco); const fx = new THREE.Mesh(new THREE.ExtrudeGeometry(S, { depth: .1, bevelEnabled: false, curveSegments: 20 }), M('#1a3a7a')); fx.scale.set(1, .42, 1); fx.position.set(0, -.12, .05); BC.add(fx);
  const tras = new THREE.Mesh(casco.geometry, M('#cfc8b4')); tras.position.z = -1.5; BC.add(tras); const dk = tbox(5.4, .06, 1.5, TM(P.planks('#a8835a', 4), [3, 1])); dk.position.set(0, .3, -.7); BC.add(dk); const nm = plane(1.15, .23, toon({ map: canvasTex(labelTex('LAKE FORD', '#f4f0e6', '#1a3a7a', 70)) })); nm.position.set(.02, .5, .13); BC.add(nm);
  const cb = tbox(1.5, 1.5, 1.1, M('#f4f0e6')); cb.position.set(2.0, 1.05, -.85); BC.add(cb); const tt = tbox(1.8, .1, 1.35, M('#8a3a30')); tt.position.set(2.0, 1.84, -.85); BC.add(tt); const jn = plane(.55, .5, M('#6a8ab0')); jn.position.set(1.95, 1.3, -.29); BC.add(jn); const cm = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, 1.1, 14), M('#2b2b33')); cm.position.set(2.3, 2.4, -.95); BC.add(cm); BC.position.set(0, .12, -1.2); RI.add(BC); add(RI);
};
/** st: { balanco, mesa: [x, z] | null, voa: 0/1 (as panelas saíram do balcão), placa: graus } */
export const worldAt = (f, st) => { const t = f / 30; WORLD.agua.offset.set(t * .012, t * .02); WORLD.barco.rotation.z = .018 * Math.sin(t * 1.5); WORLD.barco.position.y = .12 + .03 * Math.sin(t * 1.9); WORLD.mesa.visible = !!st.mesa; WORLD.balcao.visible = !st.mesa; if (st.mesa) WORLD.mesa.position.set(st.mesa[0], 0, st.mesa[1]); WORLD.placa.rotation.z = (st.placa || 0) * Math.PI / 180; WORLD.placa.visible = !st.placaCaiu; WORLD.panelas.forEach((p, i) => { p.visible = !(st.voa || [])[i]; }); };
