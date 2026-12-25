// story.js — CAPA 2026 (2560×1440, um quadro). Esquerda = histórias reais (imperador, gato prefeito), direita = lendas (a tia, o lobisomem, a Maricota). No meio entra o nome (capa.py).
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import * as D from './lendas.js';
import { build as mundo, WORLD } from './world.js';
import { LUZES, misturar, aplicarLuz, soprar, claroes } from './noite.js';
import { MASCOT } from './mascote.js';
export const FRAMES = 1; export const build = async () => mundo();
const LA = -2.1;
const EMP = { jacket: '#27407d', pants: '#27407d', boots: '#1b1512', skin: K.SKINS[1], hat: 'feather', beret: '#27407d', feather: '#e8c45a', beard: '#7a5a3a', moustache: '#7a5a3a', epaul: '#e8b53a', buttons2: '#e8c45a', collar: '#f4efe2', belt: '#e8c45a', build: 'stout' };
const TIA = { jacket: '#8f94b4', dress: '#7d82a6', pants: '#5a5e7c', boots: '#7d82a6', skin: '#c6d2cc', hat: 'kerchief', kerchief: '#eef0f4', apron: '#c2c8d8', xale: '#5d6288', sleeves: '#eef2fb' };
const carta = (id, x, z, draw, e = {}) => placeCard({ id, x, z, y: e.y || 0, s: e.s || 1, w: 1200, h: 2000, blob: e.blob, roll: e.roll || 0, sx: e.sx, key: id, draw });
export const frame = () => {
  aplicarLuz(misturar(LUZES.luar, LUZES.assombro, .25), [0, -2]); soprar(.4, 1); post.flash = 0; post.vignette = .3;
  camera.position.set(0, 1.62, 7.6); camera.fov = 30; camera.up.set(0, 1, 0); camera.lookAt(0, 1.62, -10); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); post.focus = 7.2; post.cInf = 3.2;
  beginCards();
  const p = (id, o, x, z, op, e) => carta(id, x, z, (g) => K.person(new K.Pen(g), o, { light: LA, blink: 0, ...op }), e);
  // o que aconteceu
  p('masc', MASCOT, -1.65, .75, { expr: 'smile_closed', look: .5, seed: 12, headTilt: 4, arms: [{ a: 14, e: 8 }, { a: 40, e: 112, front: true }], prop: { kind: 'magnifier', side: 1, ang: -14 } });
  p('emp', EMP, -2.5, -.35, { expr: 'proud', look: .4, seed: 4, headTilt: -3, arms: [{ a: 34, e: 70, front: true }, { a: 14, e: 10 }] }, { s: 1.15 });
  carta('gato', -3.12, .12, (g) => K.cat(new K.Pen(g), K.CAT_FURS[0], { look: .5, tail: .2 }), { s: .62, y: .93, blob: false });
  // o que se conta
  carta('tia', 1.7, .75, (g) => { const q = new K.Pen(g); K.person(q, TIA, { light: LA, blink: 0, expr: { eye: ['fundo', 'fundo'], brow: [-3, 2], mouth: 'smileWide', k: 1.5 }, look: -.3, seed: 9, headTilt: -5, arms: [{ a: 20, e: 8 }, { a: 14, e: 8 }] }); q.rot = null;
    g.save(); g.globalCompositeOperation = 'destination-out'; const f = g.createLinearGradient(0, 800, 0, 925); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = f; g.fillRect(0, 800, 600, 200); g.restore(); }, { y: .1, blob: false });
  carta('lobo', 2.62, -.6, (g) => D.lobo(new K.Pen(g), { boca: .8, maos: [[80, 420], [520, 400]], olhar: -.7, xale: .55 }), { s: 1.22, blob: false });
  carta('alma', 3.3, .15, (g) => D.encapuzado(new K.Pen(g), { giro: .55, lado: -1, fase: .2, vela: 1, olhos: .9 }), { s: .98, blob: false });
  claroes([{ p: [3.36, 1.05, .3], s: 1.3, k: .6, luz: 4, dist: 5, cor: '#ffb45c' }, { p: [-2.6, 2.2, 1.8], s: .01, k: .01, luz: 9, dist: 7, cor: '#ffc070' }, { p: [2.2, 2.4, 1.8], s: .01, k: .01, luz: 3, dist: 5, cor: '#9ac0ff' }]);
  endCards();
};
