// FOLHA DE TESTE — rostos e poses do elenco com troca animada (kit/web/atuacao.js) e luz de cinema. Não é vídeo para publicar.
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS } from './world.js';
import { luzCinema } from './luz.js';
import { rosto, corpo, piscar, amassar, enq } from './atuacao.js';
import { q, camFromKeys } from './motion.js';
const PASSO = 30;
const ROTEIRO = [['neutro', 'parado'], ['curiosidade', 'olharCima', 9], ['espanto', 'susto', 9], ['medo', 'encolher', 9], ['alivio', 'parado', 14], ['desconfianca', 'peito', 12], ['raiva', 'apontar', 9], ['deboche', 'peito', 12], ['riso', 'rir', 12], ['tristeza', 'derrota', 18], ['desespero', 'susto', 8], ['felicidade', 'comemorar', 10]];
export const FRAMES = ROTEIRO.length * PASSO;
export const build = async () => buildWorld();
export const shotId = () => 'R';
const GEN = { jacket: '#c9373a', pants: '#f4efe2', boots: '#3a2a1c', skin: K.SKINS[1], hat: 'feather', beret: '#c9373a', feather: '#f4efe2', moustache: '#3a2a20', build: 'stout', belt: '#e8c45a', collar: '#f4efe2' };
export const frame = (f) => {
  worldAt(f, { t: f / 30, gate: 0, flagC: '#c9373a' });
  const L = { ...LIGHTS.day, sun: [24, 26, -20], sunI: 2.5, sunCol: '#ffe6b8', hs: '#f4f3f0', hI: 1.45 }; applyLight(L, [0, 0]);
  const c = camFromKeys([enq([0, 1.45, 1.2], 2.5, { yaw: -10, alt: -2, fov: 36, f: 0 }), enq([0, 1.45, 1.2], 2.35, { yaw: 10, alt: 2, fov: 36, f: FRAMES })], f);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.updateProjectionMatrix();
  post.cInf = 4; post.focus = camera.position.distanceTo(new THREE.Vector3(0, 1.4, 1.2)); post.vignette = 0.22;
  const C = corpo(ROTEIRO.map(([, p, d], i) => [i * PASSO, p, d]), f), E = rosto(ROTEIRO.map(([e, , d], i) => [i * PASSO + 2, e, d && d < 10 ? 4 : 8]), f), i = Math.floor(f / PASSO), am = amassar(f, i * PASSO + 3, i && ROTEIRO[i][2] < 10 ? 0.08 : 0, 14);
  const o = { ...C, expr: E, seed: 3, t: q(f / 30, 6), blink: f % PASSO < 12 ? 0 : piscar(f, 5), look: 0.3, light: -2.1, tilt: C.tilt + 1.5 * Math.sin(f / 23), headTilt: C.headTilt + 2 * Math.sin(f / 30 + 1) };
  beginCards(); placeCard({ id: 'gen', x: 0, z: 1.2, w: 720, h: 1200, ...am, key: JSON.stringify(o, (k, v) => (typeof v === 'number' ? q(v, 20) : v)), draw: (g) => K.person(new K.Pen(g), GEN, o) }); endCards();
  luzCinema(f, { sol: L.sun, clima: 'dia', nuvens: 0.4 });
};
