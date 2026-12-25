// world.js — EP28 "O fiapo vermelho" (causo do lobisomem do xale; relato folclórico colhido no sertão).
// Estrada de terra ao longo de z (x 0) com moita à direita (MX, MZ) e árvore torta à esquerda (AX, AZ) · quarto de taipa (x 200).
// Moita, árvore, estrada, lua e névoa vêm da biblioteca (roca.js, noite.js); mata e serras, de paisagem.js.
import { THREE, scene, add, toon, canvasTex, tbox } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';
import { montarAmbiente } from './paisagem.js';
import * as R from './roca.js';
import { lua, nevoa, prepararClaroes, anoitece } from './noite.js';

export const WORLD = {}, MX = 2.5, MZ = -1.3, AX = -3.1, AZ = -2.2, GALHO = [AX + 1.55, 3.3, AZ + .12], RX = 200;
const M = (c, o = {}) => toon({ color: c, ...o }), plano = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
export const build = () => {
  // ================= estrada =================
  const E = new THREE.Group(); const ch = plano(170, 100, toon({ map: canvasTex(P.grass('#6f8a4e', 5), [40, 24]) })); ch.rotation.x = -Math.PI / 2; ch.position.z = -18; ch.userData.tipo = 'grama'; E.add(ch);
  const es = R.estradaDeTerra(3.9, 90); es.position.z = -22; E.add(es);
  for (let i = 0; i < 11; i++) { const l = i % 2 ? 1 : -1, z = 3 - i * 2.1, p = tbox(.1, 1.15, .1, M('#7a5a40')); p.position.set(l * 5.4, .55, z); p.rotation.z = .1 * (rnd(i, 2) - .5); if (Math.abs(z - MZ) > 1.6 || l < 0) E.add(p); if (i > 1) for (const y of [.55, .95]) { const a = tbox(.03, .03, 4.2, M('#6a5a50')); a.position.set(l * 5.4, y, z + 2.1); E.add(a); } }
  add(E); WORLD.estrada = E; const mata = new THREE.Group(); scene.add(mata); WORLD.mata = mata;
  anoitece(montarAmbiente({ pai: mata, tipo: 'campo', arvores: 26, luz: -1, sem: 7, livre: (x, z) => Math.abs(x) > 2.3 && !(x > 0 && z > -5) && !(x < 0 && z > -6.5), area: [-8, 8, -20, 3] }));
  WORLD.moita = R.moitaViva({ larg: 4.4, alt: 3.0, luz: -1, sem: 3 }); WORLD.moita.position.set(MX, 0, MZ); mata.add(WORLD.moita); anoitece(WORLD.moita);
  const m2 = R.moitaViva({ larg: 3.4, alt: 1.7, luz: -1, sem: 11 }); m2.position.set(4.9, 0, -3.2); mata.add(m2); anoitece(m2); const m3 = R.moitaViva({ larg: 3.0, alt: 1.3, luz: -1, sem: 17 }); m3.position.set(-5.2, 0, -.6); mata.add(m3); anoitece(m3); WORLD.vento = [m2, m3];
  const rq = R.renque({ larg: 90, alt: 4.6 }); rq.position.set(0, -.1, -44); const rg = new THREE.Group(); rg.add(rq); mata.add(rg); anoitece(rg);
  const ar = R.arvoreTorta({ alt: 7.2, luz: -1, sem: 2 }); const ga = new THREE.Group(); ga.add(ar); ga.position.set(AX, 0, AZ); mata.add(ga); anoitece(ga);
  WORLD.luas = [lua(mata, { pos: [-9, 27, -92], raio: 6.4 }), lua(mata, { pos: [40, 34, -84], raio: 7.4, virada: -.42 })];
  nevoa(mata, { n: 12, area: [-13, 13, -24, 1.4], alfa: .55, alt: 1.0, larg: 9, sem: 3 });

  // ================= quarto de taipa =================
  const Q = new THREE.Group(); Q.position.x = RX; const par = M('#b8875e'); const pf = plano(7, 3.3, par); pf.position.set(0, 1.65, -2.2); Q.add(pf); for (const s of [-1, 1]) { const l = tbox(.2, 3.3, 6, M('#a87a54')); l.position.set(s * 3.3, 1.65, .7); Q.add(l); }
  const piso = plano(7, 6.4, toon({ map: canvasTex(P.planks('#7a5038', 9, true, 6), [2, 2]) })); piso.rotation.x = -Math.PI / 2; piso.position.set(0, .01, .8); piso.userData.tipo = 'madeira'; Q.add(piso); const fu = plano(7, 3.3, M('#8a6244')); fu.rotation.y = Math.PI; fu.position.set(0, 1.65, 3.9); Q.add(fu); const te = plano(7, 6.4, M('#3a2a22')); te.rotation.x = Math.PI / 2; te.position.set(0, 3.25, .8); Q.add(te); for (let i = 0; i < 5; i++) { const v = tbox(.18, .2, 6, M('#4a3224')); v.position.set(-2.8 + i * 1.4, 3.1, .8); Q.add(v); }
  // janela com o fim de tarde
  { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#4a4a86'); gr.addColorStop(.6, '#e0805a'); gr.addColorStop(1, '#f8c070'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.fillStyle = '#2a2444'; g.beginPath(); g.moveTo(0, 256); g.lineTo(0, 200); g.quadraticCurveTo(70, 168, 140, 206); g.quadraticCurveTo(200, 180, 256, 210); g.lineTo(256, 256); g.fill(); const j = plano(1.0, 1.0, new THREE.MeshBasicMaterial({ map: canvasTex(c), fog: false })); j.position.set(1.55, 1.95, -2.17); Q.add(j); for (const [w, h, x, y] of [[1.2, .1, 1.55, 2.47], [1.3, .12, 1.55, 1.42], [.1, 1.1, 1.02, 1.95], [.1, 1.1, 2.08, 1.95], [.06, 1, 1.55, 1.95], [1, .06, 1.55, 1.95]]) { const b = tbox(w, h, .1, M('#4a3022')); b.position.set(x, y, -2.13); Q.add(b); } }
  // cama ao longo de x, cabeceira à esquerda
  const mad = M('#6a4228'), ca = new THREE.Group(); ca.position.set(-.2, 0, -.9); for (const [w, h, d, x, y, z] of [[2.7, .16, 1.3, 0, .42, 0], [.14, 1.25, 1.36, -1.36, .62, 0], [.14, .8, 1.36, 1.36, .4, 0]]) { const b = tbox(w, h, d, mad); b.position.set(x, y, z); ca.add(b); } const co = tbox(2.6, .22, 1.24, M('#e8dfc8')); co.position.set(0, .6, 0); ca.add(co); const tr = tbox(.74, .16, .9, M('#f4efe2')); tr.position.set(-.93, .76, 0); tr.rotation.z = .12; ca.add(tr); Q.add(ca); WORLD.cama = ca;
  const cb = new THREE.Mesh(new THREE.CapsuleGeometry(.36, 1.3, 6, 18), M('#8aa860')); cb.rotation.z = Math.PI / 2; cb.scale.set(1, 1, 1.45); cb.position.set(.42, .86, 0); cb.material.userData.tipo = 'tecido'; ca.add(cb); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.TorusGeometry(.362, .02, 6, 40), M('#e8dfc0')); f.rotation.x = Math.PI / 2; f.position.y = -.6 + i * .4; cb.add(f); } WORLD.coberta = cb;
  for (const [x, y, w, h, c] of [[-2.2, 2.1, .5, .34, '#a3734c'], [.2, 2.55, .7, .3, '#c4956a'], [2.7, .9, .5, .5, '#a3734c'], [-.6, 1.75, .34, .22, '#c4956a']]) { const m = new THREE.Mesh(new THREE.CircleGeometry(.5, 9), M(c)); m.scale.set(w, h, 1); m.position.set(x, y, -2.19); Q.add(m); }
  const ba = tbox(.55, .6, .5, M('#7a5034')); ba.position.set(-2.35, .3, -1.5); Q.add(ba);
  add(Q); WORLD.quarto = Q; prepararClaroes(30, 4);
};
/** st = { quarto, sacode 0..1, lua: 0 | 1 (uma lua só no céu: a da esquerda ou a que fica atrás da moita), pe: moita baixa no pé da árvore } */
export const worldAt = (st, t) => { WORLD.estrada.visible = WORLD.mata.visible = !st.quarto; WORLD.quarto.visible = !!st.quarto; WORLD.luas.forEach((l, i) => { l.visible = i === (st.lua || 0); }); WORLD.moita.userData.balanca(st.sacode || 0, t); WORLD.vento.forEach((m, i) => m.userData.balanca(0, t + i * 2)); WORLD.vento[1].position.set(...(st.pe ? [AX - .35, 0, AZ + .5] : [-5.2, 0, -.6])); WORLD.coberta.scale.z = 1.45 + .06 * Math.sin(t * 2.2); WORLD.coberta.scale.x = 1.36 + .06 * Math.sin(t * 2.2); };
