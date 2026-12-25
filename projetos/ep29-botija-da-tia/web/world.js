// world.js — EP29 "Ele só precisava ficar calado" (causo da botija; relato folclórico colhido no sertão do Rio Grande do Norte).
// Terreiro (x 0): árvore seca (TX, TZ), cova da botija (CX, CZ), casa de taipa ao fundo · quarto da rede (x 200) · terra cortada (x 100) · barbante com folhetos de cordel (x 300).
// Árvore, casa, mandacaru, cova e corte vêm de sertao.js; lua e névoa, de noite.js.
import { THREE, scene, add, toon, canvasTex, tbox } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';
import { montarAmbiente } from './paisagem.js';
import * as R from './roca.js';
import * as S from './sertao.js';
import { lua, nevoa, prepararClaroes, anoitece } from './noite.js';

export const WORLD = {}, TX = 1.15, TZ = -1.9, CX = -.1, CZ = .35, RX = 200, KX = 100, FX = 300;
const M = (c, o = {}) => toon({ color: c, ...o }), plano = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
export const build = () => {
  // ================= terreiro =================
  const E = new THREE.Group(), ch = plano(170, 100, toon({ map: canvasTex(S.terraBatida('#a87c54', 5), [38, 22]) })); ch.rotation.x = -Math.PI / 2; ch.position.z = -18; ch.userData.tipo = 'terra'; E.add(ch);
  const casa = S.casaDeTaipa({}); casa.position.set(-4.9, 0, -8.6); casa.rotation.y = .32; E.add(casa); WORLD.casaLuz = casa.userData.luzes;
  for (let i = 0; i < 22; i++) { const h = 1.0 + .35 * rnd(i, 1), v = tbox(.07, h, .07, M(i % 2 ? '#7a5a40' : '#8a6a4c')); v.position.set(3.0 + i * .3, h / 2, -5.6 - .06 * i); v.rotation.z = .12 * (rnd(i, 2) - .5); E.add(v); } for (const y of [.4, .82]) { const a = tbox(6.6, .05, .05, M('#6a4a34')); a.position.set(6.2, y, -6.2); a.rotation.y = .19; E.add(a); }
  for (let i = 0; i < 26; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.05 + .11 * rnd(i, 3), 0), M(i % 2 ? '#8a7260' : '#a08a72')); const x = -7 + 14 * rnd(i, 4), z = -8 + 10 * rnd(i, 5); if (Math.hypot(x - CX, z - CZ) < 1.5) continue; p.position.set(x, .03, z); p.scale.y = .6; E.add(p); }
  WORLD.cova = S.cova({}); WORLD.cova.position.set(CX, 0, CZ); E.add(WORLD.cova); add(E); WORLD.terreiro = E;
  const mata = new THREE.Group(); scene.add(mata); WORLD.mata = mata; anoitece(montarAmbiente({ pai: mata, tipo: 'deserto', arvores: 14, luz: -1, sem: 7, livre: (x, z) => z < -13, area: [-8, 8, -20, 3] }));
  const rq = R.renque({ larg: 90, alt: 3.6 }); rq.position.set(0, -.1, -40); const g1 = new THREE.Group(); g1.add(rq); mata.add(g1); anoitece(g1);
  const ga = new THREE.Group(); WORLD.arvore = S.arvoreSeca({ alt: 6.4, luz: -1, sem: 3 }); WORLD.arvore.position.set(TX, 0, TZ); ga.add(WORLD.arvore);
  for (const [x, z, a, s] of [[-2.9, -4.4, 2.9, 1], [4.4, -4.2, 3.4, 2], [-7.6, -5, 3.8, 3], [8.6, -9, 4.2, 5], [2.3, -11, 3.4, 4]]) { const m = S.mandacaru({ alt: a, luz: -1, sem: s }); m.position.set(x, 0, z); ga.add(m); } mata.add(ga); anoitece(ga);
  WORLD.luas = [lua(mata, { pos: [-13, 29, -92], raio: 6.6 }), lua(mata, { pos: [17, 36, -90], raio: 7.6 })]; nevoa(mata, { n: 10, area: [-13, 13, -22, -.8], alfa: .42, alt: .8, larg: 9, sem: 3 });

  // ================= quarto da rede =================
  const Q = new THREE.Group(); Q.position.x = RX; const pv = R.paredeComVao({ w: 7, h: 3.2, esp: .28, vao: [-.55, .95, 1.05, 2.5], parede: '#b8845a', cor: '#5a3a26', barrado: false }); pv.position.z = -2.0; Q.add(pv); R.abrirFolhas(pv, 2.5, 2.5, false); WORLD.folhas = pv;
  for (const s of [-1, 1]) { const l = tbox(.2, 3.2, 6.6, M('#a87450')); l.position.set(s * 3.2, 1.6, .9); Q.add(l); } const pi = plano(7, 6.8, toon({ map: canvasTex(S.terraBatida('#8a6244', 6), [3, 3]) })); pi.rotation.x = -Math.PI / 2; pi.position.set(0, .01, .9); pi.userData.tipo = 'terra'; Q.add(pi);
  const fu = plano(7, 3.2, M('#8a5e40')); fu.rotation.y = Math.PI; fu.position.set(0, 1.6, 4.2); Q.add(fu); const te = plano(7, 6.8, M('#3a2620')); te.rotation.x = Math.PI / 2; te.position.set(0, 3.15, .9); Q.add(te); for (let i = 0; i < 6; i++) { const v = tbox(.15, .16, 6, M('#4e3224')); v.position.set(-2.8 + i * 1.12, 3.02, .8); Q.add(v); }
  for (const s of [-1, 1]) { const c = tbox(1.9, .03, .03, M('#e8dcc0')); c.position.set(s * 2.24, 1.92, 0); c.rotation.z = s * .33; Q.add(c); }
  const pote = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.22, .02], [.3, .22], [.24, .42], [.14, .5], [.17, .56]].map(([x, y]) => new THREE.Vector2(x, y)), 24), M('#a8583a', { side: THREE.DoubleSide })); pote.position.set(-1.75, .55, -1.5); Q.add(pote); const ban = tbox(.62, .55, .5, M('#6a4630')); ban.position.set(-1.75, .27, -1.5); Q.add(ban);
  add(Q); WORLD.quarto = Q;
  const fora = new THREE.Group(); fora.position.x = RX; { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#101a3c'); gr.addColorStop(.7, '#44608c'); gr.addColorStop(1, '#6f8fa6'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); g.fillStyle = '#f4eed2'; g.beginPath(); g.arc(196, 176, 44, 0, 7); g.fill(); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${.3 + .6 * rnd(i, 2)})`; g.fillRect(512 * rnd(i, 3), 300 * rnd(i, 4), 3, 3); } g.fillStyle = '#1c2742'; g.beginPath(); g.moveTo(0, 512); g.lineTo(0, 420); g.quadraticCurveTo(130, 380, 260, 426); g.quadraticCurveTo(400, 392, 512, 430); g.lineTo(512, 512); g.fill(); const ceu = plano(11, 9, new THREE.MeshBasicMaterial({ map: canvasTex(c), fog: false })); ceu.position.set(.2, 2.2, -9); ceu.userData.nd = 'world'; fora.add(ceu); }
  WORLD.arvoreJ = S.arvoreSeca({ alt: 4.4, luz: -1, sem: 9 }); WORLD.arvoreJ.position.set(.95, -.2, -5.4); fora.add(WORLD.arvoreJ); scene.add(fora); anoitece(fora); WORLD.fora = fora;

  // ================= terra cortada =================
  const T = new THREE.Group(); T.position.x = KX; const co = plano(6, 9, toon({ map: canvasTex(S.corteDeTerra()) })); co.position.set(0, -4.12, 0); T.add(co); const ni = new THREE.Mesh(new THREE.CircleGeometry(.95, 40), new THREE.MeshBasicMaterial({ color: '#1e1016' })); ni.scale.set(1.05, .92, 1); ni.position.set(0, -4.85, .02); T.add(ni); const pa = S.cova({}); pa.userData.monte(1); for (const o of [...pa.children]) if (o !== pa.userData.panela) pa.remove(o); pa.userData.panela.position.set(0, 0, 0); pa.scale.setScalar(1.75); pa.position.set(0, -5.5, .5); T.add(pa); WORLD.panelaK = pa;
  const ceu2 = plano(30, 16, new THREE.MeshBasicMaterial({ color: '#1a2850', fog: false })); ceu2.position.set(0, 6, -7); ceu2.userData.nd = 'world'; T.add(ceu2); const g2 = new THREE.Group(); g2.position.x = KX; WORLD.arvoreK = S.arvoreSeca({ alt: 4.6, luz: -1, sem: 3 }); WORLD.arvoreK.position.set(.5, .1, -.6); g2.add(WORLD.arvoreK); scene.add(g2); anoitece(g2); add(T); WORLD.corte = T; WORLD.corteV = g2;

  // ================= barbante de cordel =================
  const F = new THREE.Group(); F.position.x = FX; const par = plano(9, 8, toon({ map: canvasTex(P.planks('#6a4632', 7, true, 8), [2, 2]) })); par.position.set(0, 1.6, -.6); par.userData.tipo = 'madeira'; F.add(par); const ba = tbox(9, .025, .025, M('#e8dcc0')); ba.position.set(0, 2.62, 0); F.add(ba); add(F); WORLD.cordel = F; prepararClaroes(30, 4);
};
/** st = { onde: 'terreiro'|'quarto'|'corte'|'cordel', torce 0..1, monte 0..1, lua 0|1, mao 0..1 (galho aponta o chão), casa 0|1, sumida: panela some } */
export const worldAt = (st, t) => { const o = st.onde || 'terreiro'; WORLD.terreiro.visible = WORLD.mata.visible = o === 'terreiro'; WORLD.quarto.visible = WORLD.fora.visible = o === 'quarto'; WORLD.corte.visible = WORLD.corteV.visible = o === 'corte'; WORLD.cordel.visible = o === 'cordel';
  WORLD.luas.forEach((l, i) => { l.visible = i === (st.lua || 0); }); WORLD.casaLuz.forEach((m) => { m.visible = st.casa !== 0; }); for (const a of [WORLD.arvore, WORLD.arvoreJ, WORLD.arvoreK]) { a.userData.mao(st.mao || 0); a.userData.torce(st.torce || 0, t); } WORLD.cova.userData.monte(st.monte || 0); };
