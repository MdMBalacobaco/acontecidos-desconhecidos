// story.js da MARCA — cena única do banner (2560x1440): praça de Estrasburgo ao entardecer, multidão dançando ao fundo,
// personagens do canal nas laterais da área segura; o texto é composto depois (tools/marca.py).
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS } from './world.js';
import { rnd, q, blinkAt } from './motion.js';
export const FRAMES = 1;
import { MASCOT } from './mascote.js';
let CROWD = [];
export const build = async () => {
  buildWorld();
  for (let i = 0; i < 70; i++) { const x = -9 + 18 * rnd(i, 1), z = -11 + 7 * rnd(i, 2); if (Math.abs(x + 6.5) < 3.8 && z < -7.4) continue;
    CROWD.push({ id: 'c' + i, x, z, o: rnd(i, 4) < 0.5 ? K.WOMAN(i * 7 % 64) : K.PEASANT(i * 5 % 64), seed: 300 + i, style: i % 4 }); }
};
const LA = -2.1;
const card = (id, o, x, z, opts, extra = {}) => placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, w: extra.w || 720, h: extra.h || 1200, key: id + JSON.stringify(opts),
  draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
export const frame = () => {
  applyLight(LIGHTS.golden, [0, -4]);
  worldAt(0, { door: 0, build: 1, cloudFast: 0 });
  camera.position.set(0, 1.55, 7.6); camera.fov = 30; camera.up.set(0, 1, 0); camera.lookAt(0, 1.5, -10); camera.updateProjectionMatrix();
  post.cInf = 11; post.focus = 6.9; post.flash = 0; post.vignette = 0.3;
  beginCards();
  for (const c of CROWD) { const d = K.dancePose(rnd(c.seed, 7) * 3, c.seed, 0.9, c.style);
    card(c.id, c.o, c.x, c.z, { arms: d.arms, legs: d.legs, tilt: d.tilt, headTilt: d.headTilt, expr: ['dance', 'laugh', 'grin', 'frantic'][c.style], seed: c.seed }, { w: 300, h: 500, y: d.hop }); }
  [['lute', -7.65], ['drum', -6.5], ['flute', -5.35]].forEach(([instr, x], i) => card('mus' + i, K.MUSICIAN(i), x, -10.2, { instr, t: 0.3 * i, expr: ['grin', 'stern', 'whistle'][i], seed: 90 + i }, { y: 1.12 }));
  // bordas da faixa segura: heroína dançando (esq.) e o mascote com a lupa (dir.); cabeças dentro da faixa
  const dh = K.dancePose(0.31, 3, 1, 0);
  card('hero', K.HEROINE, -1.85, 0.7, { arms: dh.arms, legs: dh.legs, tilt: dh.tilt, headTilt: dh.headTilt, expr: 'frantic', seed: 3 }, { y: dh.hop * 0.4 });
  card('mascot', MASCOT, 1.85, 0.7, { expr: 'smile_closed', arms: [{ a: 14, e: 8 }, { a: 52, e: 92, front: true }], prop: { kind: 'magnifier', side: 1, ang: -30 }, headTilt: 5, seed: 12, facing: -1 });
  endCards();
};
