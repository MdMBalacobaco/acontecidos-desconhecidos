// world.js — EP32 "Ela veio buscar o café" (Matinta Perera; relato folclórico documentado em Bragança, Pará).
// Terreiro com casa de palha e cerca (x 0) · por dentro da casa (x 200; com st.dela vira a casa da velha) · teto com fresta (x 400) · rua da vila (x 600) · janela por fora (x 800).
// Palha, casa, açaizeiro, cerca, porta e teto vêm de matinta.js; lua, névoa e luz, de noite.js; mata, de paisagem.js.
import { THREE, scene, add, toon, canvasTex, tbox } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';
import { montarAmbiente } from './paisagem.js';
import * as R from './roca.js';
import * as T from './matinta.js';
import { lua, nevoa, prepararClaroes, anoitece } from './noite.js';

export const WORLD = {}, SX = 200, TX = 400, RX = 600, JX = 800, PORTA = 1.25, CERCA = [1.5, -1.5];
const M = (c, o = {}) => toon({ color: c, ...o }), plano = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), basico = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, fog: false, ...o });
const chao = (w, d, cor = '#8a6a50', rep = [10, 10]) => { const m = plano(w, d, toon({ map: canvasTex(P.grass(cor, 9), rep) })); m.rotation.x = -Math.PI / 2; m.userData.tipo = 'terra'; return m; };
export const build = () => {
  // ================= terreiro =================
  const E = new THREE.Group(); const ch = chao(170, 100, '#86684e', [40, 24]); ch.position.z = -18; E.add(ch);
  const ca = T.casaDePalha({ w: 4.6, h: 2.4, d: 4, vaos: [['janela', 1.2], ['porta', 3.1]], sem: 2 }); ca.position.set(-.35, 0, -4.2); E.add(ca); WORLD.casa = ca;
  const ce = T.cercaDeVara({ w: 3.6, h: 1.35, sem: 3 }); ce.position.set(CERCA[0] + 1.0, 0, CERCA[1]); E.add(ce); const c2 = T.cercaDeVara({ w: 2.4, h: 1.15, sem: 8 }); c2.position.set(-3.9, 0, -2.2); c2.rotation.y = .5; E.add(c2);
  const pote = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 14), M('#9a5a3c')); pote.scale.y = 1.15; pote.position.set(-2.1, .36, -2.7); E.add(pote); const bo = new THREE.Mesh(new THREE.TorusGeometry(.17, .05, 8, 24), M('#7a452e')); bo.rotation.x = Math.PI / 2; bo.position.set(-2.1, .73, -2.7); E.add(bo);
  add(E); WORLD.terreiro = E; const mata = new THREE.Group(); scene.add(mata); WORLD.mata = mata;
  for (const [x, z, a, s] of [[-4.6, -6.4, 8.4, 1], [4.6, -7.2, 9.4, 4], [7.4, -9, 8, 7], [-8.2, -10, 9, 9], [2.6, -12, 10, 12], [-1.6, -14, 10.5, 15]]) { const m = T.acaizeiro({ alt: a, sem: s, n: 3 }); m.position.set(x, 0, z); mata.add(m); }
  for (const [x, z, l, a, s] of [[4.6, -3.4, 3.4, 1.5, 11], [-5.6, -3.6, 3.6, 1.7, 17], [6.6, -6, 5, 2.6, 5]]) { const m = R.moitaViva({ larg: l, alt: a, luz: -1, sem: s }); m.position.set(x, 0, z); mata.add(m); anoitece(m); (WORLD.moitas = WORLD.moitas || []).push(m); }
  const rq = R.renque({ larg: 90, alt: 6.5 }); rq.position.set(0, -.1, -40); mata.add(rq); anoitece(rq);
  WORLD.lua = lua(mata, { pos: [-5, 44, -92], raio: 11.5 }); nevoa(mata, { n: 12, area: [-12, 12, -22, 1.2], alfa: .55, alt: 1.0, larg: 9, sem: 3 });

  // ================= por dentro =================
  const Q = new THREE.Group(); Q.position.x = SX; const tb = (rep, sem, cor = '#86644a') => toon({ map: canvasTex(P.planks(cor, 9, true, sem), rep) });
  const par = (x0, x1, y0, y1, z = -2.2) => { const m = tbox(x1 - x0, y1 - y0, .12, tb([(x1 - x0) / 2.4, 1], 5), .42); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); m.material.userData.tipo = 'madeira'; Q.add(m); }, p0 = PORTA - .52, p1 = PORTA + .52;
  par(-3.4, p0, 0, 3.4); par(p1, 3.4, 0, 3.4); par(p0, p1, 2.08, 3.4); for (const s of [-1, 1]) { const m = plano(6.6, 3.4, tb([2.4, 1], 7, '#7a5a42')); m.position.set(s * 3.4, 1.7, 1); m.rotation.y = -s * Math.PI / 2; Q.add(m); }
  const pi = plano(7, 6.6, toon({ map: canvasTex(P.planks('#6e4e3a', 8, true, 6), [2, 2]) })); pi.rotation.x = -Math.PI / 2; pi.position.set(0, .01, 1); pi.userData.tipo = 'madeira'; Q.add(pi);
  for (const s of [-1, 1]) { const m = plano(7.4, 4.0, toon({ map: canvasTex(T.palha('#8a6e44', 4 + s), [3, 1.6]), side: THREE.DoubleSide })); m.position.set(0, 3.95, 1 + s * 1.62); m.rotation.x = -s * (Math.PI / 2 - .5) + (s < 0 ? Math.PI : 0); Q.add(m); } for (let i = 0; i < 6; i++) { const v = tbox(.12, .14, 3.6, M('#4a3428')); v.position.set(-3 + i * 1.2, 3.82, -.62); v.rotation.x = -.5; Q.add(v); } for (const [y, z] of [[3.36, -2.1], [2.95, -.7]]) { const v = tbox(7, .17, .17, M('#543c2e')); v.position.set(0, y, z); Q.add(v); }
  for (const x of [p0 - .06, p1 + .06]) { const m = tbox(.13, 2.16, .2, M('#4a3428')); m.position.set(x, 1.08, -2.16); Q.add(m); } const vg = tbox(1.32, .14, .2, M('#4a3428')); vg.position.set(PORTA, 2.13, -2.16); Q.add(vg);
  WORLD.porta = T.portaDeTabua(1.02, 2.02); WORLD.porta.position.set(p0 + .01, .05, -2.2); Q.add(WORLD.porta);
  WORLD.fora = plano(5, 4.4, basico('#e8d8b0')); WORLD.fora.position.set(PORTA, 1.6, -5.4); Q.add(WORLD.fora); const ff = plano(3, 3.2, basico('#8a7860')); ff.rotation.x = -Math.PI / 2; ff.position.set(PORTA, .0, -3.9); Q.add(ff); WORLD.foraChao = ff;
  // a fresta: faixa de luz no chão, com as sombras dos pés
  { const [c, g] = P.cv(256, 256), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,232,180,1)'); gr.addColorStop(.18, 'rgba(255,214,150,.75)'); gr.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(40, 0); g.lineTo(216, 0); g.lineTo(256, 256); g.lineTo(0, 256); g.fill(); const m = plano(1.35, 1.25, new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(PORTA, .022, -1.5); Q.add(m); WORLD.fresta = m; const l = plano(.98, .055, basico('#ffe9b8')); l.position.set(PORTA, .045, -2.13); Q.add(l); WORLD.risco = l;
    WORLD.pes = [0, 1].map((k) => { const p = plano(.72, 1.05, new THREE.MeshBasicMaterial({ map: canvasTex(T.sombraDePes(k)), transparent: true, depthWrite: false, fog: false })); p.rotation.x = -Math.PI / 2; p.position.set(PORTA, .03, -1.6); Q.add(p); return p; }); }
  // mesa com lamparina e bule; prego da caneca; punhos da rede
  const me = new THREE.Group(); me.position.set(-.05, 0, .1); const tp = tbox(1.15, .07, .7, tb([.6, .4], 3, '#8a6040')); tp.position.y = .82; me.add(tp); for (const [x, z] of [[-.5, -.28], [.5, -.28], [-.5, .28], [.5, .28]]) { const p = tbox(.07, .82, .07, M('#5a3e2c')); p.position.set(x, .41, z); me.add(p); } const bu = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, .25, 20), M('#4a6a9a')); bu.position.set(.33, .98, -.06); me.add(bu); const ta = new THREE.Mesh(new THREE.ConeGeometry(.1, .07, 20), M('#3a5480')); ta.position.set(.33, 1.14, -.06); me.add(ta); const bi = tbox(.18, .04, .04, M('#3a5480')); bi.position.set(.49, 1.02, -.06); bi.rotation.z = .6; me.add(bi); const li = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, .13, 18), M('#b08a4a')); li.position.set(-.4, .92, -.1); me.add(li); WORLD.vidro = new THREE.Mesh(new THREE.SphereGeometry(.065, 16, 12), basico('#ffe0a0')); WORLD.vidro.scale.y = 1.5; WORLD.vidro.position.set(-.4, 1.06, -.1); me.add(WORLD.vidro); Q.add(me); WORLD.mesa = me;
  // casa da velha: ervas penduradas e um banco
  const dv = new THREE.Group(); for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = 300; c.height = 420; T.erva(new T_Pen(c.getContext('2d')), { cor: ['#5f7a4a', '#7a7a44', '#4f6a58'][i % 3], bal: .6 * (rnd(i, 3) - .5) }); const m = R.pintada(c, .72, 1.0, { sombra: false }); m.position.set(-2.7 + i * 1.02 + .2 * (rnd(i, 5) - .5), 2.72 - .08 * (i % 2), -.86 + .1 * (i % 3)); dv.add(m); } const bn = tbox(1.2, .1, .5, M('#6a4a34')); bn.position.set(.86, .46, -.55); dv.add(bn); for (const x of [.5, 1.5]) { const p = tbox(.1, .46, .4, M('#4e3626')); p.position.set(x - .14, .23, -.55); dv.add(p); } Q.add(dv); WORLD.dela = dv; add(Q); WORLD.sala = Q;

  // ================= teto visto de baixo =================
  const F = new THREE.Group(); F.position.x = TX; WORLD.teto = T.tetoComFresta({ furo: [0, .35, .92, .62] }); F.add(WORLD.teto); const ceu = plano(9, 9, basico('#31457e')); ceu.position.z = -3.4; F.add(ceu); for (let i = 0; i < 26; i++) { const s = plano(.03, .03, basico('#f4f0dc')); s.position.set(5 * (rnd(i, 1) - .5), 4 * (rnd(i, 2) - .5) + .35, -3.35); s.rotation.z = .78; F.add(s); } const lu = new THREE.Mesh(new THREE.CircleGeometry(.62, 40), basico('#f6f0d6')); lu.position.set(.34, .62, -3.3); F.add(lu); WORLD.luaTeto = lu; add(F); WORLD.tetoG = F;

  // ================= rua da vila =================
  const V = new THREE.Group(); V.position.x = RX; const cv = chao(60, 60, '#94765a', [18, 18]); cv.position.z = -14; V.add(cv); const es = R.estradaDeTerra(4.2, 60); es.position.z = -14; V.add(es);
  for (const [x, z, ry, s, vs] of [[-4.6, -2.6, 1.1, 1, [['janela', 1.2], ['porta', 3.0]]], [4.7, -5.4, -1.0, 5, [['porta', 1.4], ['janela', 3.2]]], [-4.9, -9.6, 1.0, 9, [['porta', 1.4], ['janela', 3.3]]], [3.4, -13.2, -.2, 12, [['janela', 1.3], ['porta', 3.2]]]]) { const c = T.casaDePalha({ w: 4.4, h: 2.3, d: 3.6, vaos: vs, sem: s, cor: ['#8f6c4c', '#7f6a58', '#9a7650', '#866a4e'][s % 4] }); c.position.set(x, 0, z); c.rotation.y = ry; V.add(c); (WORLD.casas = WORLD.casas || []).push(c); }
  const cr = T.cercaDeVara({ w: 3.2, sem: 6 }); cr.position.set(3.4, 0, -1.4); cr.rotation.y = -.5; V.add(cr); add(V); WORLD.rua = V; const vm = new THREE.Group(); vm.position.x = RX; scene.add(vm); WORLD.ruaMata = vm;
  for (const [x, z, a, s] of [[-7.4, -6.4, 8.4, 2], [7.4, -9.2, 9.4, 5], [-2.6, -17, 10, 8], [6.4, -18, 9, 11], [-9, -14, 9.5, 14]]) { const m = T.acaizeiro({ alt: a, sem: s, n: 3 }); m.position.set(x, 0, z); vm.add(m); } const r2 = R.renque({ larg: 80, alt: 6 }); r2.position.set(0, -.1, -34); vm.add(r2); anoitece(r2); nevoa(vm, { n: 10, area: [-9, 9, -20, 1.6], alfa: .5, alt: 1.0, larg: 8, sem: 7 });

  // ================= janela por fora =================
  const J = new THREE.Group(); J.position.x = JX; const w = R.paredeComVao({ w: 6.4, h: 3.5, vao: [-1.12, 1.12, 1.0, 2.5], parede: '#8a684c', cor: '#5a3e2c', barrado: false }); J.add(w); WORLD.janela = w; for (let i = 0; i < 25; i++) { const x = -3.2 + i * .267, dentro = x > -1.3 && x < 1.3; for (const [y0, y1] of dentro ? [[0, .86], [2.66, 3.5]] : [[0, 3.5]]) { const r = tbox(.022, y1 - y0, .02, M('#3a2620')); r.position.set(x, (y0 + y1) / 2, .012); J.add(r); } }
  const br = T.telhadoDePalha(6.2, 1.6, 3.1, { alt: 1.1, sem: 6 }); br.position.z = .1; J.add(br); const dn = plano(4, 3, basico('#2a1a20')); dn.position.set(0, 1.8, -2.6); J.add(dn); const cj = chao(16, 10); cj.position.z = 4; J.add(cj); add(J); WORLD.janelaG = J;
  prepararClaroes(30, 4);
};
import { Pen as T_Pen } from './toon.js';
/** st = { onde: 'terreiro'|'sala'|'teto'|'rua'|'janela', acesa 0|1, dela 0|1, porta (rad), fresta 0..1, pes: -1 some | 0 pé | 1 garra, pesX, fora (cor), mesa 0|1, folhas (rad), treme 0..1 } */
export const worldAt = (st, t) => { const o = st.onde || 'terreiro'; WORLD.terreiro.visible = WORLD.mata.visible = o === 'terreiro'; WORLD.sala.visible = o === 'sala'; WORLD.tetoG.visible = o === 'teto'; WORLD.rua.visible = WORLD.ruaMata.visible = o === 'rua'; WORLD.janelaG.visible = o === 'janela';
  if (o === 'terreiro') { for (const l of WORLD.casa.userData.luzes) l.visible = st.acesa !== 0; WORLD.moitas.forEach((m, i) => m.userData.balanca(st.treme || 0, t + i * 2)); }
  if (o === 'rua') WORLD.casas.forEach((c, i) => { for (const l of c.userData.luzes) l.visible = st.acesa === 1 || st.acesa === i + 2; });
  if (o === 'sala') { const tr = st.treme || 0; WORLD.porta.userData.abre((st.porta || 0) + .012 * tr * Math.sin(t * 70)); WORLD.porta.position.z = -2.2 + .03 * tr * Math.max(0, Math.sin(t * 38)); const k = st.fresta ?? 0; WORLD.fresta.visible = WORLD.risco.visible = k > .01; WORLD.fresta.material.opacity = k; WORLD.pes.forEach((p, i) => { p.visible = st.pes === i && k > .01; p.position.x = PORTA + (st.pesX || 0); }); WORLD.fora.material.color.set(st.fora || '#e8d8b0'); WORLD.foraChao.material.color.set(st.fora || '#e8d8b0').multiplyScalar(.6); WORLD.dela.visible = !!st.dela; WORLD.mesa.visible = st.mesa !== 0; WORLD.vidro.visible = st.lampada !== 0; }
  if (o === 'teto') { WORLD.teto.userData.palha.position.y = .035 * (st.treme || 0) * Math.sin(t * 47); WORLD.luaTeto.visible = st.lua !== 0; }
  if (o === 'janela') R.abrirFolhas(WORLD.janela, st.folhas ?? 2.2); };
