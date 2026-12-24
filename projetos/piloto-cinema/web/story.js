// PILOTO DE DIREÇÃO — não é vídeo para publicar. Os 6,8 s iniciais do EP26 (tomadas H1 e M) com o MESMO texto, elenco e cenário,
// usando kit/web/atuacao.js (rosto, corpo, enquadramento, foco) e kit/web/luz.js. Compare com projetos/ep26-guerra-balde, quadros 0 a 203.
import { tufos } from './acabamento.js';
import { balde } from './aderecos.js';
import { montar, andar } from './paisagem.js';
import { THREE, scene, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, mixLight, LIGHTS, WORLD } from './world.js';
import { luzCinema } from './luz.js';
import { rosto, corpo, piscar, amassar, cair, enq, foco, destaque, choque, rastro, poeira, topoCabeca } from './atuacao.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

const PF = new URLSearchParams(location.search).get('perfil');   // acabamento da Fase 2 (render.mjs --perfil B); sem ele, igual ao de antes
export let FRAMES = 1219;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['bolonha', 'bo1'], ['trinta'], ['soldados'], ['levou', 'lev1'], ['balde', 'ba1'], ['outro'], ['modena', 'mo1'], ['sete'], ['contas'], ['modena', 'mo2'], ['ganhou'], ['bolonha', 'bo2'],
    ['fugiu'], ['muralhas'], ['perto'], ['homens'], ['morreram'], ['guerra'], ['cinco'], ['nem'], ['balde', 'ba2'], ['modena', 'mo3'], ['tomado'], ['castelo'], ['balde', 'ba3'], ['depois', 'dep1'],
    ['tradição'], ['levou', 'lev2'], ['poço'], ['bolonhês'], ['trezentos'], ['poeta'], ['poema'], ['cômico'], ['hoje'], ['réplica'], ['balde', 'ba4'], ['torre'], ['modena', 'mo4'], ['bolonha', 'bo3'],
    ['perdeu'], ['batalha'], ['balde', 'ba5'], ['pose'], ['você'], ['lutaria'], ['balde', 'ba6'], ['conta']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.soldados - 3], ['H3', F.lev1 - 3], ['M', F.outro - 9], ['M2', F.sete - 3], ['W', F.contas - 12], ['F', F.bo2 - 2], ['S', F.perto - 2], ['G', F.guerra - 11], ['C', F.mo3 - 2], ['B', F.ba3 - 6], ['P', F.trezentos - 2],
    ['R', F.hoje - 2], ['L', F.bo3 - 2], ['Z', F.você - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  if (PF && PF !== 'A') { tufos(scene, { n: 900, raio: 26, cor: '#7aa060', centro: [RX, 2], livre: (x) => Math.abs(x - RX) > 3.3, sem: 3 }); tufos(scene, { n: 800, raio: 20, cor: '#7aa060', centro: [HX, 2], livre: (x, z) => ((x - HX) / 13.6) ** 2 + ((z + 8) / 9.8) ** 2 > 1.02, sem: 8 }); }
  if (PF === 'H') montar({ WORLD });
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[0];
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1;
const RX = 0, HX = 200, WX = 400, MX = 600, CX = 800, PX = 1000, SX = 1200, TX = 1400;
const GENB = { jacket: '#c9373a', pants: '#f4efe2', boots: '#3a2a1c', skin: K.SKINS[1], hat: 'feather', beret: '#c9373a', feather: '#f4efe2', moustache: '#3a2a20', build: 'stout', belt: '#e8c45a', collar: '#f4efe2' };
const GENB_HAIR = { ...GENB, hat: 'hair', hair: '#3a2a20' };
const SOLB = (v) => ({ jacket: ['#c9373a', '#b83030', '#d0463a'][v % 3], pants: '#f4efe2', boots: '#3a2a1c', skin: K.SKINS[v % 4], hat: 'helmet', hatCol: '#9aa4ac', elmo: PF === 'H', belt: '#5a3b22', moustache: v % 4 === 1 ? '#3a2a20' : null });
const SOLM = (v) => ({ jacket: ['#e8c45a', '#e0b840', '#f0cc60'][v % 3], pants: '#2f4a8a', boots: '#3a2a1c', skin: K.SKINS[(v + 1) % 4], hat: 'helmet', hatCol: '#9aa4ac', elmo: PF === 'H', belt: '#5a3b22', moustache: v % 4 === 2 ? '#3a2a20' : null });
const POET = { jacket: '#3a2a4a', collar: '#ffffff', pants: '#2b2730', boots: '#1b1512', skin: K.SKINS[0], hat: 'beret', beret: '#1d1b22', beard: '#5a3b2a', moustache: '#5a3b2a' };
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${o.elmo ? 'e' : ''}${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.hair}|${o.skin}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.5 * Math.sin(f / 30 * 1.3 + seed), headTilt: (o.headTilt || 0) + 2.5 * Math.sin(f / 30 * 1.0 + seed * 2),
  blink: o.blink ?? blinkAt(Math.floor(f), seed), look: (o.look || 0) + 0.12 * Math.sin(f / 30 * 0.7 + seed) });
const fx = (id, cx, cy, cz, s, key, draw, roll = 0, flip = false) => s > 0.002 && placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll, flip,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const pop = (f, a) => spring(seg(f, a, a + 9), 8, 4);
const walkL = (t, sp = 9, k = 0.45) => ({ l: k * Math.max(0, Math.sin(t * sp)), r: k * Math.max(0, -Math.sin(t * sp)) });
const spear = { kind: 'spear', side: 1, ang: 4 };

// ---------------- efeitos (desenhos 300×500) ----------------
const qmark = (p) => K.drawText(p, '?', 150, 300, 200, '#ffe27a', 'bold', 14);
const stampFx = (p, a, b, k = 1, col = '#c9373a') => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.22); p.g.scale(k, k); p.g.fillStyle = 'rgba(246,240,222,0.88)'; p.g.fillRect(-140, -70, 280, 140);
  p.g.strokeStyle = col; p.g.lineWidth = 10; p.g.strokeRect(-140, -70, 280, 140); if (b) { K.drawText(p, a, 0, -22, 50, col, 'bold', 0); K.drawText(p, b, 0, 34, 50, col, 'bold', 0); } else K.drawText(p, a, 0, 8, 58, col, 'bold', 0); p.g.restore(); };
const bucketFx = (p, x = 0) => { if (PF && PF !== 'A' && !x) return balde(p); p.poly([[80, 200], [220, 200], [200, 380], [100, 380]], '#9a6434', 7); for (const xx of [120, 150, 180]) p.stroke([[xx, 204], [xx - (xx - 150) * 0.28, 376]], 4, '#6a4422');
  for (const [y, w] of [[240, 66], [345, 54]]) p.stroke([[150 - w - 2, y], [150 + w + 2, y]], 10, '#3a3a40'); p.ell(150, 200, 70, 16, '#6a4422', 6);
  p.stroke([[82, 205], [95, 140], [150, 118], [205, 140], [218, 205]], 7, '#3a3a40');
  if (x > 0) { const r = 110 * x; p.stroke([[150 - r, 290 - r], [150 + r, 290 + r]], 26, '#c9373a'); p.stroke([[150 + r, 290 - r], [150 - r, 290 + r]], 26, '#c9373a'); } };
const starsFx = (p, t) => { for (let i = 0; i < 4; i++) { const a = t * 5 + i * Math.PI / 2, x = 150 + Math.cos(a) * 95, y = 300 + Math.sin(a) * 26; K.drawText(p, '★', x, y, 52, '#ffe27a', 'bold', 6); } };
const sparkFx = (p, k) => { const c = `rgba(255,255,255,${0.95 * (1 - 0.3 * k)})`; for (const [a, l] of [[0, 110], [Math.PI / 2, 110], [Math.PI / 4, 65], [-Math.PI / 4, 65]]) p.stroke([[150 - Math.cos(a) * l * (0.4 + 0.6 * k), 300 - Math.sin(a) * l * (0.4 + 0.6 * k)], [150 + Math.cos(a) * l * (0.4 + 0.6 * k), 300 + Math.sin(a) * l * (0.4 + 0.6 * k)]], 10, c); p.ell(150, 300, 16, 16, '#ffffff', 0); };
const scrollFx = (p, k) => { p.poly([[30, 120], [270, 120], [270, 440], [30, 440]], '#f2e6c4', 7); for (const y of [120, 440]) p.ell(150, y, 124, 14, '#d8c8a0', 6);
  K.drawText(p, 'LA SECCHIA', 150, 200, 40, '#7a2430', 'bold', 0); K.drawText(p, 'RAPITA', 150, 252, 40, '#7a2430', 'bold', 0);
  const n = Math.round(4 * k); for (let i = 0; i < n; i++) p.stroke([[60, 310 + i * 30], [240 - (i % 2) * 40, 310 + i * 30]], 4, '#5a4a3a'); };
const haFx = (p) => K.drawText(p, 'HA HA', 150, 300, 80, '#ffe27a', 'bold', 12);
const zzFx = (p, t) => { for (let i = 0; i < 3; i++) { const u = (t * 0.6 + i / 3) % 1; K.drawText(p, 'z', 120 + 50 * u + 20 * i, 380 - 220 * u, 40 + 30 * u, `rgba(255,255,255,${1 - u})`, 'bold', 6); } };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b, a = s.a;
  switch (s.id) {
    // general vem na direção da lente, câmera baixa recuando: ele cresce no quadro
    case 'H1': return camFromKeys([enq([GX, 1.25, gz(a)], 'inteiro', { yaw: -20, alt: -5, fov: 46, roll: -2, f: a }), enq([GX, 1.4, gz(E)], 'medio', { yaw: -11, alt: -4, fov: 42, roll: 1, f: E })], f);
    // o tamanho do exército
    case 'H2': return camFromKeys([enq([RX, 1.3, -4.4], 6.2, { yaw: 16, alt: 19, fov: 42, f: a }), enq([RX, 1.2, -6.2], 9.4, { yaw: 9, alt: 25, fov: 40, f: E, ease: 'out' })], f, { kicks: [[F.soldados, 0.4]] });
    // a pose… e o balde
    case 'H3': return camFromKeys([enq([GX, 1.62, gz(a)], 'busto', { yaw: -9, alt: -3, fov: 36, f: a }), enq([GX, 1.74, gz(F.ba1)], 2.15, { yaw: -5, alt: -6, fov: 36, roll: -2, f: F.ba1 - 3 }), enq([GX, 1.55, gz(E)], 2.5, { yaw: 3, alt: 1, fov: 38, roll: 1, f: E, ease: 'out' })], f, { kicks: [[F.ba1, 1.5]] });
    case 'M': return camFromKeys([enq([HX + 0.2, 2.9, -7.8], 5.6, { yaw: 22, alt: -3, fov: 44, roll: 2, f: a }), enq([HX + 0.2, 3.1, -7.8], 'inteiro', { yaw: 10, alt: -4, fov: 42, f: E })], f, { kicks: [[F.mo1, 0.4]] });
    case 'M2': return camFromKeys([enq([HX + 0.2, 3.35, -7.8], 'busto', { yaw: -14, alt: 2, fov: 36, f: a }), enq([HX + 0.2, 3.3, -7.8], 2.5, { yaw: -5, alt: 0, fov: 36, roll: -1, f: E })], f, { kicks: [[F.sete, 0.6]] });
    case 'W': return camFromKeys([k(a, [HX + 1.2, 1.3, 6.4], [HX + 0.3, 2.0, -6], 52, -2), k(F.ganhou, [HX + 0.8, 1.5, 4.6], [HX + 0.2, 2.6, -7], 48, 2), k(E, [HX + 0.6, 1.6, 3.8], [HX + 0.2, 2.8, -7], 46, 0)], f,
      { kicks: [[F.mo2, 0.4], [F.ganhou, 1.0]] });
    case 'F': return camFromKeys([k(a, [WX + 2.2, 1.6, 10], [WX + 0.1, 2.4, -5], 52, -2), k(E, [WX + 1.2, 1.8, 8], [WX, 2.6, -5], 46, 1)], f, { kicks: [[F.fugiu, 0.5], [F.muralhas, 1.0]] });
    case 'S': return camFromKeys([k(a, [HX - 1.6, 1.4, 9.0], [HX - 0.2, 0.6, 3.6], 46), k(E, [HX - 0.8, 1.2, 8.2], [HX + 0.2, 0.7, 3.6], 42)], f);
    case 'G': return camFromKeys([k(a, [MX + 0.4, 15, 9], [MX + 0.2, 0, 0.6], 44, -4), k(F.nem, [MX + 0.3, 12, 6], [MX + 0.2, 0, 0.6], 44, 0), k(E, [MX + 0.2, 11, 4], [MX + 0.5, 0, -0.6], 42, 3)], f,
      { kicks: [[F.cinco, 0.5], [F.ba2, 1.0]] });
    case 'C': return camFromKeys([k(a, [CX - 2.6, 2.4, 10], [CX + 0.8, 8.0, -11], 50, -2), k(E, [CX - 1.2, 3.4, 7], [CX + 1.8, 10.5, -11], 46, 2)], f, { kicks: [[F.tomado, 0.9], [F.castelo, 0.4]] });
    case 'B': return camFromKeys([k(a, [PX + 2.8, 1.5, 4.6], [PX + 0.2, 1.2, -1.2], 50, 2), k(F.lev2, [PX + 1.8, 1.6, 3.6], [PX + 0.2, 1.4, -1.2], 46), k(E, [PX - 0.6, 1.5, 3.8], [PX - 1.4, 1.3, -0.6], 48, -2)], f,
      { kicks: [[F.dep1, 0.4], [F.lev2, 0.9], [F.poço, 0.5]] });
    case 'P': return camFromKeys([k(a, [SX + 1.2, 1.6, 2.8], [SX + 0.2, 1.3, -1.4], 46), k(E, [SX + 0.7, 1.5, 2.0], [SX + 0.3, 1.3, -1.4], 40, 2)], f, { kicks: [[F.poeta, 0.4], [F.cômico, 0.9]] });
    case 'R': return camFromKeys([k(a, [TX + 1.5, 1.6, 12], [TX, 4, -9], 50, 0), k(F.réplica + 6, [TX + 1.0, 4, 6], [TX, 25.5, -8], 44, 2), k(E, [TX + 0.6, 10, 2], [TX, 26.5, -8], 38, 0)], f,
      { kicks: [[F.réplica, 0.6], [F.torre, 0.5]] });
    case 'L': return camFromKeys([k(a, [WX + 0.6, 1.6, 6.2], [WX + 0.1, 1.6, 2.0], 46, -2), k(E, [WX + 0.3, 1.65, 4.8], [WX + 0.1, 1.7, 2.0], 40, 2)], f, { kicks: [[F.batalha, 0.4], [F.ba5, 0.5], [F.pose, 1.0]] });
    default: return camFromKeys([k(a, [TX + 0.9, 1.5, 4.4], [TX + 0.5, 1.8, 0], 50, -2), k(FRAMES + 5, [TX + 0.7, 1.6, 3.8], [TX + 0.5, 1.9, 0], 46, 1)], f, { kicks: [[F.você, 0.5], [F.ba6, 0.6]] });
  }
};
const GX = RX - 0.05, gz = (f) => 1.2 + 0.9 * seg(f, 0, F.outro - 9);
const LIGHT = { H2: 'day', H3: 'day', M2: 'day', H1: 'day', M: 'day', W: 'gold', F: 'day', S: 'dusk', G: 'map', C: 'day', B: 'day', P: 'study', R: 'day', L: 'day', Z: 'gold' };
const CENTER = { H2: [RX, -2], H3: [RX, 0], M2: [HX, -6], H1: [RX, -2], M: [HX, -3], W: [HX, -2], F: [WX, -2], S: [HX, 3], G: [MX, 0], C: [CX, -10], B: [PX, -1], P: [SX, -1], R: [TX, -8], L: [WX, 2], Z: [TX, 0] };
const DOF = { H1: 3, H2: 0.8, H3: 5, M: 2, M2: 5, W: 3, F: 2, S: 4, G: 0, C: 1, B: 4, P: 5, R: 1, L: 5, Z: 4 };

export const SHUTTER = PF === 'H' ? 0.28 : 0.5;
export const MB = (f) => {
  const s = shotAt(f); if (!s) return 1;
  const a = camFor(Math.max(s.a, f - 0.5), s), b = camFor(Math.min(s.b - 1, f + 0.5), s);
  const dl = Math.hypot(a.look[0] - b.look[0], a.look[1] - b.look[1], a.look[2] - b.look[2]) / Math.max(1, Math.hypot(a.look[0] - a.pos[0], a.look[1] - a.pos[1], a.look[2] - a.pos[2]));
  const dp = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]), dr = Math.abs(a.roll - b.roll);
  let n = 3 + 300 * dl + 25 * dp + 2.5 * dr;
  if (['H1', 'H3', 'F', 'W', 'Z'].includes(s.id)) n = Math.max(n, 6);
  return clamp(Math.round(n), 3, 16);
};

const PIL = new Set(['H1', 'H2', 'H3', 'M', 'M2']);
export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  const st = { t, gate: 0, flagC: '#c9373a' };
  if (id === 'F') st.gate = smooth(seg(f, F.muralhas - 10, F.muralhas + 4));
  if (id === 'L') st.gate = 1;
  if (id === 'C') st.flagC = f >= F.tomado ? '#e8c45a' : '#c9373a';
  if (id === 'B') { const up = smooth(seg(f, F.tradição, F.lev2)); st.wellBucket = [PX, lerp(0.35, 1.35, up), -1.2]; st.wellBucketOn = f < F.lev2 + 2; }
  worldAt(f, st);
  let L = LIGHTS[LIGHT[id]];
  // pano contra o sol deixa a luz passar: a bandeira mantém a cor original mesmo em contraluz
  for (const k of ['flagB', 'flagM']) { const m = WORLD[k].userData.fl.material; m.emissive.copy(m.color); m.emissiveIntensity = PIL.has(id) ? 0.42 : 0; }
  WORLD.flagM.position.x = PIL.has(id) ? (id === 'M2' ? 2.2 : 0.62) : 1.6; WORLD.flagM.position.z = id === 'M' ? -8.9 : -8.2; WORLD.flagM.scale.setScalar(id === 'M' ? 0.92 : 1.2);
  if (PIL.has(id)) L = { ...L, ...(id[0] === 'M' ? { sun: [-26, 24, -16] } : { sun: [24, 26, -20] }), sunI: 2.5, sunCol: '#ffe6b8', hs: '#f4f3f0', hI: 1.45, gain: L.gain * 1.06, sat: L.sat * 1.05 };
  applyLight(L, CENTER[id]);
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix(); if (PF === 'H') andar(t);
  post.cInf = DOF[id] ?? 5; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = id === 'H3' ? 0.3 * Math.max(0, 1 - Math.abs(f - F.ba1 - 1) / 4) : id === 'W' ? 0.25 * Math.max(0, 1 - Math.abs(f - F.ganhou) / 5) : 0;
  post.vignette = id === 'S' ? 0.42 : 0.22;
  beginCards(); cast(f, s, t); endCards();
  if (PIL.has(id)) luzCinema(f, { sol: L.sun, clima: 'dia', nuvens: 0.6, centro: CENTER[id][0] ? [CENTER[id][0], 0, 0] : [0, 0, 0] });
  if (id === 'H3') foco([GX, 1.6, gz(f)], [RX, 1.4, -1.6], f < F.ba1 + 6 ? 0 : seg(f, F.ba1 + 6, F.ba1 + 12) * (1 - seg(f, s.b - 2, s.b)) * 0, 5);
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const army = (f, t, pre, kind, rows, x0, dx, z0, dz, opts = {}) => { let n = 0;
  rows.forEach((cnt, r) => { for (let i = 0; i < cnt; i++) { const v = n++, sw = Math.sin(t * (opts.sp || 7) + v * 1.3);
    const o = kind === 'B' ? SOLB(v) : SOLM(v), x = x0 + (i - (cnt - 1) / 2) * dx + 0.25 * Math.sin(v * 2.7) + (opts.dx ? opts.dx(v) : 0), z = z0 + r * dz + (opts.dz ? opts.dz(v) : 0);
    card(pre + v, o, x, z, alive(f, 40 + v, { expr: opts.expr || 'stern', look: opts.look ?? 0.2, legs: opts.walk ? walkL(t + v * 0.37, opts.sp || 7, opts.walk) : {},
      arms: opts.cheer ? [{ a: 120 + 25 * sw, e: 30 }, { a: 135 - 25 * sw, e: 30, front: true }] : [{ a: 10, e: 8 }, { a: 25, e: 20, front: true }], prop: opts.noSpear ? undefined : spear }),
      { res: opts.res || 'lo', flip: opts.flip ? opts.flip(v) : false, y: (opts.y || 0) + (opts.walk ? 0.04 * Math.abs(sw) : 0) + (opts.cheer ? 0.08 * Math.max(0, sw) : 0), s: opts.s || 1 }); } }); };
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1/H2/H3: Bolonha marcha com 32 mil… e leva um balde (na cabeça) ----------
  if (id[0] === 'H') { const hit = f - F.ba1, z = gz(f), anda = f < F.lev1 - 3;
    const C = corpo([[0, 'marcha'], [F.lev1 - 3, 'peito', 12], [F.ba1 - 12, 'olharCima', 9], [F.ba1, 'encolher', 5], [F.ba1 + 7, 'tonto', 14]], f);
    const E = rosto([[0, 'raiva'], [F.lev1 - 3, 'orgulho'], [F.ba1 - 12, 'curiosidade', 5], [F.ba1 - 4, 'surpresa', 3], [F.ba1 + 2, 'tonto', 3]], f);
    const passo = Math.sin(t * 6), am = amassar(f, F.ba1, 0.26), amS = amassar(f, F.lev1 - 1, -0.05, 12);
    const arms = anda ? [{ a: 14 + 20 * passo, e: 12 }, { ...C.arms[1], a: C.arms[1].a + 5 * passo }] : C.arms;
    const G = alive(f, 3, { ...C, arms, expr: E, blink: hit > -14 ? 0 : piscar(f, 3), look: f >= F.ba1 - 12 && hit < 0 ? 0 : 0.3,
      tilt: C.tilt + (anda ? 2.5 * passo : 0) + (hit > 7 ? 5 * Math.sin((hit - 7) * 0.24) : 0), headTilt: C.headTilt + (anda ? -2 * Math.sin(t * 6 - 0.7) : 0), legs: anda ? walkL(t, 6, 0.4) : C.legs });
    if (id !== 'H2') card('gen', GENB, GX, z, G, { y: anda ? 0.045 * Math.abs(passo) : 0, sx: am.sx * amS.sx, sy: am.sy * amS.sy });
    // tropa: marcha fora de fase; quando o balde cai, a reação corre de frente para trás
    let n = 0; (id === 'H2' ? [7, 7, 8, 8, 9, 9, 10] : [5, 6, 7]).forEach((cnt, r) => { for (let i = 0; i < cnt; i++) { const v = n++, x = RX + (i - (cnt - 1) / 2) * 1.05 + 0.25 * Math.sin(v * 2.7), zz = z - 2.6 - r * 1.5, ph = t * 6 + v * 1.3, at0 = F.ba1 + 3 + r * 3 + (v % 3), sw = Math.sin(ph);
      if (Math.abs(x - GX) < 0.42 && r === 0 && id !== 'H2') continue;
      const re = f >= at0, R = corpo([[0, 'parado'], [at0, 'susto', 9]], f);
      card('b' + v, SOLB(v), x, zz, alive(f, 40 + v, { expr: rosto([[0, v % 4 ? 'raiva' : 'orgulho'], [at0, v % 3 ? 'surpresa' : 'panico', 3]], f), blink: re ? 0 : piscar(f, 40 + v), look: 0.2, legs: !re ? walkL(t + v * 0.22, 6, 0.38) : {}, tilt: re ? R.tilt : 2 * sw, headTilt: re ? R.headTilt : -1.5 * Math.sin(ph - 0.7),
        arms: re ? R.arms : [{ a: 10 + 14 * sw, e: 10 }, { a: 25 + 6 * sw, e: 20, front: true }], prop: spear }), { res: id === 'H3' && r === 0 ? 'mid' : 'lo', y: re ? 0.12 * Math.max(0, Math.sin(Math.PI * seg(f, at0, at0 + 8))) : 0.045 * Math.abs(sw) }); } });
    if (id === 'H1') for (const lado of [0, 1]) { const k = ((t * 6 + lado * Math.PI) / (2 * Math.PI)) % 1; if (k < 0.75) fx('po' + lado, GX + (lado ? 0.2 : -0.2), 0.28, z + 0.05, 0.42, `po|${q(k / 0.75, 8)}`, (p) => poeira(p, q(k / 0.75, 8))); }
    if (id === 'H3' && hit > -14) { const kp = PF ? smooth(seg(hit, 0, 9)) : 1, T0 = topoCabeca(G, { x: GX, sy: am.sy, alt: lerp(1.72, 1.80, seg(hit, 0, 10)) }), y = hit < 0 ? cair(f, F.ba1 - 13, F.ba1, 5.2, 1.76) : lerp(1.76, T0.y, kp) + 0.05 * Math.max(0, Math.sin(Math.PI * seg(f, F.ba1, F.ba1 + 8))), x = hit < 0 ? GX : lerp(GX, T0.x, kp);   /* PF: depois da batida o balde acompanha a cabeça em vez de pular para ela */
      if (hit < 0) fx('ra', GX, y + 0.35, z + 0.08, 0.5, `ra|${q(-hit / 14, 6)}`, (p) => rastro(p, 0.25, 90));
      fx('bk', x, y, z + 0.1, 0.44, 'bk', (p) => bucketFx(p), hit < 0 ? 0.5 * (-hit / 13) : T0.roll * kp + 0.3 * Math.exp(-hit / 7) * Math.sin(hit * 0.9));
      if (hit >= 0 && hit < 12) { fx('ch', GX, 1.95, z - 0.25, 1.35, `ch|${q(hit / 12, 12)}`, (p) => destaque(p, hit / 12, '#ffe27a')); fx('an', GX, 0.42, z + 0.2, 0.75, `an|${q(hit / 12, 12)}`, (p) => choque(p, hit / 12)); }
      if (hit >= 5) fx('stars', x, y + 0.38, z + 0.15, 0.5 * pop(f, F.ba1 + 5), `sr|${q(t, 10)}`, (p) => starsFx(p, q(t, 10))); } }
  // ---------- M/M2: do outro lado, Modena tinha 7 mil (poucos, no morro) ----------
  if (id[0] === 'M') { for (let v = 0; v < 5; v++) { const x = HX + 0.2 + (v - 2) * (id === 'M2' ? 0.82 : 0.75), at0 = F.sete + [4, 2, 0, 3, 6][v], sw = Math.sin(t * 9 + v * 1.7), com = f >= at0;
      const C = corpo([[0, 'parado'], [F.mo1 + [6, 3, 0, 4, 8][v], v === 2 ? 'peito' : 'parado', 12], [at0, v === 1 ? 'rir' : 'comemorar', 12]], f), pulo = com ? Math.max(0, Math.sin(Math.PI * ((f - at0) % 14) / 14)) : 0;
      const pousa = com ? amassar((f - at0) % 14, 0, v === 1 ? 0.03 : 0.09, 8) : { sx: 1, sy: 1 };
      card('m' + v, SOLM(v), x, -7.8 - (v % 2) * 0.35, alive(f, 40 + v, { ...C, arms: com && v !== 1 ? C.arms.map((a, i) => ({ ...a, a: a.a + (i ? -10 : 10) * sw })) : C.arms, tilt: C.tilt + (v === 1 && com ? 3 * Math.sin(t * 14) : 0),
        expr: rosto([[0, v === 2 ? 'orgulho' : v % 2 ? 'desconfianca' : 'neutro'], [F.mo1 + v * 2, v === 2 ? 'deboche' : 'orgulho'], [at0, v === 1 ? 'riso' : 'felicidade', 5]], f), blink: com ? 0 : piscar(f, 70 + v), look: 0.2, prop: spear }),
        { res: id === 'M2' ? 'hi' : 'mid', y: 1.85 + (v === 1 ? 0.02 : 0.14) * pulo, ...pousa }); } }
  // ---------- W: Modena ganhou (comemora; Bolonha corre em primeiro plano) ----------
  if (id === 'W') { const won = f >= F.ganhou - 2;
    army(f, t, 'm', 'M', [5], HX + 0.2, 0.75, -7.8, 0, { expr: won ? 'laugh' : 'grin', y: 1.85, res: 'mid', cheer: 1 });
    [0, 1, 2].forEach((i) => { const u = (seg(f, s.a, s.b) * 1.3 + i * 0.22); card('rb' + i, SOLB(i), HX + lerp(2.4, -2.6, u), -1.0 - 0.6 * i, alive(f, 60 + i, { expr: 'shock', look: -0.6, tilt: -8, legs: walkL(t + i, 13, 0.6),
      arms: [{ a: 140, e: 30 }, { a: 150, e: 30, front: true }] }), { res: 'mid', flip: true, y: 0.06 * Math.abs(Math.sin(t * 13 + i)) }); });
    if (won) { const k = backOut(seg(f, F.ganhou - 2, F.ganhou + 7)); fx('vit', HX + 0.2, 4.6, -6.0, 1.4 * k, `vt|${q(k, 8)}`, (p) => stampFx(p, 'VITÓRIA', 'DE MODENA', 1, '#2f4a8a'), 0.05 * Math.sin(t * 3)); } }
  // ---------- F: Bolonha fugiu para dentro das muralhas (o portão fecha) ----------
  if (id === 'F') { const u = seg(f, s.a, F.muralhas - 8);
    [0, 1, 2, 3].forEach((i) => { const z = lerp(4.5 + 0.9 * i, -6.4, Math.min(1, u * (1.25 - 0.12 * i))); card('fb' + i, SOLB(i), WX - 0.9 + 0.6 * i, z, alive(f, 60 + i, { expr: 'shock', look: 0.2,
      legs: walkL(t + i, 13, 0.6), arms: [{ a: 140, e: 30 }, { a: 150, e: 30, front: true }] }), { res: 'mid', y: 0.06 * Math.abs(Math.sin(t * 13 + i)) }); });
    if (f >= F.muralhas - 2) { const k = backOut(seg(f, F.muralhas - 2, F.muralhas + 7)); fx('bang', WX + 0.9, 4.6, -3.8, 1.5 * k, `bg|${q(k, 8)}`, (p) => stampFx(p, 'TRANCADO', '', 1), 0.05 * Math.sin(t * 3)); } }
  // ---------- S: perto de 2 mil morreram (sóbrio, entardecer) ----------
  if (id === 'S') { card('sv', SOLM(1), HX + lerp(1.4, 0.6, seg(f, s.a, s.b)), 2.6, alive(f, 70, { expr: 'neutral', look: -0.3, tilt: 6, headTilt: 8, legs: walkL(t, 3, 0.2), arms: [{ a: 8, e: 6 }, { a: 15, e: 10, front: true }], prop: spear }), { res: 'mid' }); }
  // ---------- G: a guerra de 1325 nem era por um balde (mapa) ----------
  if (id === 'G') { const k = seg(f, F.nem, F.ba2 + 4); fx('gb', MX + 0.4, 2.0, 0.6, 2.6 * pop(f, F.guerra - 6), `gb|${q(k, 6)}`, (p) => bucketFx(p, q(k, 6)), 0.04 * Math.sin(t * 3)); }
  // ---------- C: Modena tinha tomado um castelo de Bolonha (a bandeira vira amarela) ----------
  if (id === 'C') { army(f, t, 'c', 'M', [4], CX - 1.4, 1.0, -2.2, 0, { expr: f >= F.tomado ? 'laugh' : 'stern', res: 'mid', cheer: f >= F.tomado ? 1 : 0 });
    if (f >= F.tomado - 2 && f < F.tomado + 14) { const k = seg(f, F.tomado - 2, F.tomado + 14); fx('sp', CX + 3.4, 15.2, -10.6, 2.0 * Math.sin(Math.PI * k), `sp|${q(k, 8)}`, (p) => sparkFx(p, q(k, 8))); } }
  // ---------- B: diz a tradição que Modena levou um balde de um poço bolonhês ----------
  if (id === 'B') { const got = f >= F.lev2 + 2, run = seg(f, F.lev2 + 2, s.b);
    card('thief', SOLM(0), PX + lerp(0.9, 0.9, 0) - 2.6 * run, -0.35 + 0.6 * run, alive(f, 80, { expr: got ? 'laugh' : 'grin', look: got ? -0.7 : -0.4, tilt: got ? -6 : 0, legs: got ? walkL(t, 12, 0.6) : {},
      arms: got ? [{ a: 40, e: 30 }, { a: 140, e: 20, front: true }] : [{ a: 8, e: 6 }, { a: lerp(60, 140, seg(f, F.tradição, F.lev2)) + 10 * Math.sin(t * 9), e: 30, front: true }],
      prop: got ? { kind: 'bucket', side: 1 } : undefined }), { flip: true, y: got ? 0.05 * Math.abs(Math.sin(t * 12)) : 0 });
    card('guard', SOLB(2), PX - 1.9, -2.3, alive(f, 81, { expr: f >= F.poço ? 'shock' : 'neutral', blink: f < F.poço ? 1 : undefined, look: 0.4, tilt: f < F.poço ? 10 : 0, prop: spear,
      arms: f >= F.poço ? [{ a: 120, e: 30 }, { a: 130, e: 30, front: true }] : [{ a: 8, e: 6 }, { a: 20, e: 10, front: true }] }), { res: 'mid' });
    if (f < F.poço) fx('zz', PX - 1.6, 2.4, -2.2, 0.45, `zz|${q(t, 10)}`, (p) => zzFx(p, q(t, 10))); }
  // ---------- P: 300 anos depois, um poeta fez um poema cômico ----------
  if (id === 'P') { const lau = f >= F.cômico - 2;
    card('poet', POET, SX - 0.35, -1.05, alive(f, 90, { expr: lau ? 'laugh' : 'smile', look: 0.5, tilt: lau ? 4 * Math.sin(t * 12) : 0, arms: [{ a: 8, e: 6 }, { a: lau ? 120 : 60 + 10 * Math.sin(t * 10), e: 50, front: true }],
      prop: { kind: 'quill', side: 1 } }));
    fx('scroll', SX + 0.55, 1.35, -0.75, 0.34 * pop(f, F.poeta - 6), `sc|${Math.round(4 * seg(f, F.poeta, F.cômico))}`, (p) => scrollFx(p, seg(f, F.poeta, F.cômico)), 0.06);
    if (lau) fx('ha', SX - 0.1, 2.35, -0.6, 0.4 * pop(f, F.cômico - 2), 'ha', haFx, 0.08 * Math.sin(t * 6)); }
  // ---------- R: hoje, uma réplica do balde fica na torre de Modena ----------
  if (id === 'R') { [0, 1, 2].forEach((i) => card('tu' + i, K.TOWN(i + 2), TX - 2.2 + 2.0 * i, 3.0 - 0.6 * i, alive(f, 100 + i, { expr: 'smile', look: 0.1, headTilt: -10, arms: [{ a: 8, e: 6 }, { a: 140, e: 40, front: true }] }), { res: 'mid' }));
    if (f >= F.réplica - 2 && f < F.réplica + 16) { const k = seg(f, F.réplica - 2, F.réplica + 16); fx('gl', TX + 0.8, 27.6, -7.4, 2.4 * Math.sin(Math.PI * k), `gl|${q(k, 8)}`, (p) => sparkFx(p, q(k, 8))); } }
  // ---------- L: Bolonha perdeu a batalha, o balde e a pose ----------
  if (id === 'L') { const pose = f >= F.pose - 2;
    card('gen', GENB_HAIR, WX - 0.1, 2.0, alive(f, 3, { expr: pose ? 'pained' : 'stern', look: 0.3, tilt: pose ? 8 : 0, headTilt: pose ? 10 : 0,
      arms: pose ? [{ a: 70, e: 80 }, { a: 75, e: 80, front: true }] : [{ a: 25, e: 60 }, { a: 25, e: 60, front: true }] }), { y: pose ? -0.06 : 0 });
    fx('bk', WX - 0.1, 1.76 - (pose ? 0.06 : 0), 2.1, 0.42, 'bk', (p) => bucketFx(p), 0.05 * Math.sin(t * 4));
    card('ml', SOLM(2), WX + 0.95, 0.9, alive(f, 110, { expr: 'laugh', look: -0.6, tilt: 4 * Math.sin(t * 12), arms: [{ a: 8, e: 6 }, { a: 100, e: 60, front: true }] }), { flip: true, res: 'mid' }); }
  // ---------- Z: CTA — Modena ergue o balde como troféu (rima com o quadro 0) ----------
  if (id === 'Z') { card('cham', SOLM(0), TX + 0.4, 0.2, alive(f, 80, { expr: 'grin', look: 0.3, arms: [{ a: 8, e: 6 }, { a: 165 + 5 * Math.sin(t * 4), e: 10, front: true }] }));
    fx('tro', TX + 0.62, 2.55 + 0.04 * Math.sin(t * 4), 0.3, 0.36, 'bk', (p) => bucketFx(p), 0.1 * Math.sin(t * 4));
    if (f >= F.ba6 - 3) fx('q', TX + 1.2, 2.6, 0.7, 0.4 * pop(f, F.ba6 - 3), 'q', qmark, 0.06 * Math.sin(t * 4)); }
};
