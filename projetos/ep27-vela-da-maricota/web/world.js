// world.js — EP27 "Ela guardou a vela errada" (lenda da procissão das almas, Mariana, MG; relato folclórico).
// Rua ao longo de x: casa da Maricota com janela de verdade (x 0, frente em z 0), fileira A, fileira B em z 9 (com um vão para a serra e a lua),
// igreja no fim da ladeira (x −31) · quarto da Maricota com janela e cômoda (x 100). Casario, igreja, lua e névoa vêm da biblioteca (roca.js, noite.js).
import { THREE, scene, add, toon, canvasTex, tbox } from './engine.js';
import * as P from './paint.js';
import { rnd } from './motion.js';
import { montarAmbiente } from './paisagem.js';
import * as R from './roca.js';
import { lua, nevoa, prepararClaroes, anoitece } from './noite.js';

export const WORLD = {}, QX = 100, JX = QX - 1.1, CX = QX + 1.35, CZ = -2.05;
const M = (c, o = {}) => toon({ color: c, ...o }), plano = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
export const build = () => {
  // ================= rua =================
  const Z = new THREE.Group(); const ch = plano(130, 40, toon({ map: canvasTex(P.cobbles('#a39484', 4), [52, 16]) })); ch.rotation.x = -Math.PI / 2; ch.position.set(-6, 0, 4.5); ch.userData.tipo = 'pedra'; Z.add(ch);
  for (const z of [.55, 8.45]) { const c = tbox(64, .14, 1.0, M('#b9ab98')); c.position.set(-6, .05, z); Z.add(c); }
  const casaM = R.paredeComVao({ cor: R.MADEIRAS[0] }); Z.add(casaM); WORLD.janela = casaM; const tel = R.telhado(5.8, 5, 3.3, 1.2, 3); tel.position.z = -2.5; Z.add(tel);
  const dentro = new THREE.Group(); const pf = plano(5.6, 3.3, M('#b98a5a')); pf.position.set(0, 1.65, -3.4); dentro.add(pf); for (const s of [-1, 1]) { const l = plano(3.2, 3.3, M('#a57a50')); l.rotation.y = -s * Math.PI / 2; l.position.set(s * 2.2, 1.65, -1.9); dentro.add(l); } const pr = tbox(1.5, .08, .3, M('#6a4028')); pr.position.set(.55, 2.0, -3.2); dentro.add(pr); for (let i = 0; i < 4; i++) { const v = tbox(.16, .22 + .1 * (i % 2), .16, M(['#3a6ab0', '#c9606a', '#e8c45a', '#5aa07a'][i])); v.position.set(.05 + i * .33, 2.18, -3.2); dentro.add(v); } const teto = plano(5.6, 3.4, M('#4a3226')); teto.rotation.x = Math.PI / 2; teto.position.set(0, 3.28, -1.8); dentro.add(teto); Z.add(dentro);
  WORLD.luzes = []; const vs = (i) => [[['janela', 1.0], ['porta', 2.65], ['janela', 4.3]], [['porta', 1.0], ['janela', 2.7], ['janela', 4.3]], [['janela', 1.1], ['janela', 2.7], ['porta', 4.4]]][i % 3];
  [-5.7, -11.3, -16.9, -22.5, 5.7, 11.3, 16.9].forEach((x, i) => { const c = R.casaColonial({ w: 5.4, h: 3 + .5 * rnd(i, 3), cor: R.MADEIRAS[(i + 1) % 5], parede: ['#f2ecdc', '#efe2c4', '#e8ead8'][i % 3], vaos: vs(i), acesas: i % 2 ? [vs(i)[0][0] === 'janela' ? 0 : 1] : [], sem: 10 + i }); c.position.x = x; Z.add(c); WORLD.luzes.push(...c.userData.luzes.map((m) => [m, i])); });
  [-6.6, -12.2, -17.8, -23.4, 7.2, 12.8, 18.4].forEach((x, i) => { const c = R.casaColonial({ w: 5.4, h: 3 + .5 * rnd(i, 7), cor: R.MADEIRAS[(i + 3) % 5], parede: ['#efe2c4', '#f2ecdc', '#ead9c4'][i % 3], vaos: vs(i + 1), acesas: [vs(i + 1)[0][0] === 'janela' ? 0 : 1], sem: 30 + i }); c.rotation.y = Math.PI; c.position.set(x, 0, 9); Z.add(c); WORLD.luzes.push(...c.userData.luzes.map((m) => [m, 10 + i])); });
  const muro = tbox(8.2, 1.1, .4, toon({ map: canvasTex(P.stone('#a89a88', 9), [1, 1]) }), 2); muro.position.set(.3, .55, 9.1); Z.add(muro); const cap = tbox(8.4, .12, .55, M('#8a4230')); cap.position.set(.3, 1.14, 9.1); Z.add(cap);
  const ig = R.igreja({ cor: '#2f5a8a' }); ig.rotation.y = Math.PI / 2; ig.position.set(-31, .9, 4.5); Z.add(ig); WORLD.igreja = ig; for (let i = 0; i < 4; i++) { const d = tbox(3 - i * .7, .24, 13, M('#b0a28e')); d.position.set(-29.4 - i * .35, .12 + i * .24, 4.5); Z.add(d); }
  add(Z); WORLD.rua = Z;
  const vira = new THREE.Group(); vira.rotation.y = Math.PI; vira.position.set(0, 0, 9); scene.add(vira); anoitece(montarAmbiente({ pai: vira, tipo: 'campo', arvores: 0, livre: () => false, luz: 1, sem: 4 }));
  lua(scene, { pos: [7.5, 27, 96], raio: 5.2, virada: Math.PI }); lua(scene, { pos: [-96, 33, 16], raio: 5.4, virada: Math.PI / 2 }); lua(scene, { pos: [92, 30, -2], raio: 4.6, virada: -Math.PI / 2 });
  nevoa(scene, { n: 12, area: [-26, 20, 1.6, 8.2], alfa: .55, alt: 1.0, larg: 10, sem: 2 }); nevoa(scene, { n: 5, area: [-22, 22, 12, 26], alfa: .7, alt: 1.8, larg: 16, sem: 9 });

  // ================= quarto (x 100) =================
  const Q = new THREE.Group(); Q.position.x = QX; const pq = R.paredeComVao({ w: 6.4, h: 3.2, esp: .3, vao: [-1.8, -.4, .95, 2.35], parede: '#c99a68', cor: '#5a3a2a', barrado: false }); pq.position.z = -2.45; Q.add(pq); WORLD.janelaQ = pq;
  const piso = plano(6.4, 6.6, toon({ map: canvasTex(P.planks('#8a5a38', 7, true, 6), [2, 2]) })); piso.rotation.x = -Math.PI / 2; piso.position.set(0, .01, .7); piso.userData.tipo = 'madeira'; Q.add(piso); for (const s of [-1, 1]) { const l = tbox(.2, 3.2, 6.6, M('#b98a5c')); l.position.set(s * 3.2, 1.6, .7); Q.add(l); }
  const fundo = tbox(6.4, 3.2, .2, M('#a87a50')); fundo.position.set(0, 1.6, 4.1); Q.add(fundo); const pq2 = tbox(1.1, 2.1, .06, M('#5a3a2a')); pq2.position.set(-1.2, 1.05, 3.97); Q.add(pq2); const tq = plano(6.4, 6.7, M('#3a2820')); tq.rotation.x = Math.PI / 2; tq.position.set(0, 3.2, .8); Q.add(tq);
  const rod = tbox(6.2, .5, .05, M('#8a5236')); rod.position.set(0, .25, -2.42); Q.add(rod); for (let i = 0; i < 4; i++) { const v = tbox(.2, .22, 5.4, M('#4a2e20')); v.position.set(-2.4 + i * 1.6, 3.1, .2); Q.add(v); }
  // oratório simples: caixa com uma cruz, sem santo identificado
  const ora = tbox(.5, .72, .18, M('#7a2f2a')); ora.position.set(1.35, 2.1, -2.35); Q.add(ora); const od = plano(.36, .56, M('#e8c878')); od.position.set(1.35, 2.1, -2.25); Q.add(od); for (const [w, h, y] of [[.05, .36, 2.1], [.22, .05, 2.18]]) { const c = tbox(w, h, .04, M('#5a3a22')); c.position.set(1.35, y, -2.23); Q.add(c); }
  const com = R.comoda({ w: 1.5 }); com.position.set(CX - QX, 0, CZ); Q.add(com); WORLD.gaveta = com.userData.gaveta; WORLD.vela = R.velaDeitada(.56); WORLD.osso = R.osso(.62); for (const o of [WORLD.vela, WORLD.osso]) { o.position.set(0, .085, .07); o.rotation.y = .12; WORLD.gaveta.add(o); }
  const cama = tbox(1.3, .5, 2.4, M('#7a5a8a')); cama.position.set(-2.3, .3, 1.6); Q.add(cama); const trav = tbox(1.0, .2, .5, M('#efe8dc')); trav.position.set(-2.3, .62, .7); Q.add(trav);
  // o que se vê pela janela do quarto: rua azul com casario em silhueta
  { const c = document.createElement('canvas'); c.width = 768; c.height = 640; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, '#1a2c54'); gr.addColorStop(.6, '#5478a0'); gr.addColorStop(1, '#8fb4c0'); g.fillStyle = gr; g.fillRect(0, 0, 768, 640); g.fillStyle = '#f0ecd4'; g.beginPath(); g.arc(560, 150, 62, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.08)'; for (const r of [100, 140, 190]) { g.beginPath(); g.arc(560, 150, r, 0, 7); g.fill(); } for (let i = 0; i < 7; i++) { const x = -40 + i * 122, h = 150 + 70 * rnd(i, 3); g.fillStyle = '#2a3c62'; g.beginPath(); g.moveTo(x, 640); g.lineTo(x, 640 - h); g.lineTo(x + 62, 590 - h); g.lineTo(x + 124, 640 - h); g.lineTo(x + 124, 640); g.fill(); g.fillStyle = i % 3 ? '#1c2a4a' : '#ffc870'; g.fillRect(x + 42, 680 - h, 34, 46); }
    const fora = plano(7, 5.2, new THREE.MeshBasicMaterial({ map: canvasTex(c), fog: false })); fora.position.set(-1.1, 1.7, -6.2); fora.userData.nd = 'world'; Q.add(fora); fora.castShadow = false; }
  add(Q); WORLD.quarto = Q; nevoa(scene, { n: 3, area: [QX - 4, QX + 2, -5.6, -3.6], alfa: .55, alt: .9, larg: 4, sem: 5 });
  prepararClaroes(44, 4);
};
/** st = { noite, je, jd (folhas da rua), jq (folhas do quarto), gaveta 0..1, dentro: 'vela'|'osso', vazia, apaga: [índices de janela apagados] } */
export const worldAt = (st) => { WORLD.rua.visible = !st.dentroDeCasa; WORLD.quarto.visible = !!st.dentroDeCasa; R.abrirFolhas(WORLD.janela, st.je ?? 1.9, st.jd ?? st.je ?? 1.9); R.abrirFolhas(WORLD.janelaQ, st.jq ?? 0, st.jq2 ?? st.jq ?? 0, false); WORLD.gaveta.position.z = .44 * (st.gaveta || 0); WORLD.vela.visible = st.dentro !== 'osso' && !st.vazia; WORLD.osso.visible = st.dentro === 'osso'; for (const [m, i] of WORLD.luzes) m.visible = (st.noite || 0) > .5 && !(st.apaga || []).includes(i); };
