// world.js — capa 2026: uma rua de terra à noite. À esquerda, a vila acesa (o que aconteceu); à direita, a mata e a lua (o que se conta).
import { THREE, scene, add, toon, canvasTex, tbox } from './engine.js';
import * as P from './paint.js';
import { montarAmbiente } from './paisagem.js';
import * as R from './roca.js';
import { arvoreSeca } from './sertao.js';
import { lua, nevoa, prepararClaroes, anoitece } from './noite.js';
export const WORLD = {};
const M = (c, o = {}) => toon({ color: c, ...o });
export const build = () => {
  const G = new THREE.Group(), ch = new THREE.Mesh(new THREE.PlaneGeometry(170, 100), toon({ map: canvasTex(P.grass('#6f8a4e', 5), [40, 24]) })); ch.rotation.x = -Math.PI / 2; ch.position.z = -18; ch.userData.tipo = 'grama'; G.add(ch);
  const es = R.estradaDeTerra(9, 90); es.position.z = -22; G.add(es);
  [[-7.6, -7.5, .34, 0, 'porta'], [-12.4, -5.0, .5, 2, 'janela'], [-5.4, -15, .2, 1, 'janela']].forEach(([x, z, r, c, v]) => { const k = R.casaColonial({ w: 5, h: 3.1, d: 5, cor: R.MADEIRAS[c % R.MADEIRAS.length], vaos: [['janela', 1.2], [v, 2.6], ['janela', 4]], acesas: c === 1 ? [0, 2] : [0, 1, 2], sem: 10 + c }); k.position.set(x, 0, z); k.rotation.y = r; G.add(k); });
  const ig = R.igreja({ acesa: true }); ig.position.set(-2.6, 0, -30); G.add(ig);
  add(G); const mata = new THREE.Group(); scene.add(mata);
  anoitece(montarAmbiente({ pai: mata, tipo: 'campo', arvores: 26, luz: 1, sem: 7, livre: (x, z) => Math.abs(x) > 34 || (x < -5 && z < -21) || (x > 5.4 && x < 9 && z > -3) || (x < -3.6 && x > -5 && z > -2), area: [-20, 20, -26, 2] }));
  const a = arvoreSeca({ alt: 7.4, luz: 1, sem: 3 }); a.position.set(6.1, 0, -4.4); mata.add(a); anoitece(a);
  const m = R.moitaViva({ larg: 3.6, alt: 1.7, luz: 1, sem: 11 }); m.position.set(4.9, 0, -2.4); mata.add(m); anoitece(m);
  const rq = R.renque({ larg: 90, alt: 5 }); const rg = new THREE.Group(); rq.position.set(0, -.1, -44); rg.add(rq); mata.add(rg); anoitece(rg);
  lua(mata, { pos: [22.5, 10.5, -80], raio: 11.5 }); nevoa(mata, { n: 14, area: [-13, 13, -24, -1], alfa: .5, alt: 1.0, larg: 9, sem: 3 });
  WORLD.caixote = tbox(.9, .95, .8, toon({ map: canvasTex(P.planks('#7a5034', 5, false, 3), [1, 1]) })); WORLD.caixote.position.set(-3.12, .47, .1); for (const y of [-.42, .42]) { const r = tbox(.96, .1, .86, M('#5e3a24')); r.position.y = y; WORLD.caixote.add(r); } add(WORLD.caixote); prepararClaroes(24, 4);
};
