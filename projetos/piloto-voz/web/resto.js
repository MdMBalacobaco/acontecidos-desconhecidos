// FASE 6 — EP26 a partir de 'Bolonha fugiu': cenas de projetos/ep26-guerra-balde com a narração nova, o visual atual e os ajustes da Fase 5.1
// (closes nos momentos decisivos, detalhe do objeto, gente parada com vida própria). O texto e os fatos são os mesmos.
import { THREE, scene, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, mixLight, LIGHTS, WORLD } from './world.js';
import { montarAmbiente } from './paisagem.js';
import { luzCinema, semLuz } from './luz.js';
import { balde } from './aderecos.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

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
  const S = [['H1', 0], ['M', F.outro - 9], ['W', F.contas - 12], ['F', F.bo2 - 2], ['F2', F.muralhas + 13], ['S', F.perto - 2], ['G', F.guerra - 11], ['C', F.mo3 - 2], ['B', F.ba3 - 6], ['B2', F.lev2 - 24], ['B3', F.lev2 + 2], ['P', F.trezentos - 2], ['P2', F.poema - 3], ['P3', F.cômico - 3],
    ['R', F.hoje - 2], ['L', F.bo3 - 2], ['L2', F.pose - 5], ['Z', F.você - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  if (new URLSearchParams(location.search).get('perfil') === 'H') { for (const [x, tipo, sem, arvores] of [[WX, 'toscana', 2, 14], [CX, 'toscana', 3, 18], [PX, 'medieval', 4, 0], [TX, 'medieval', 5, 0]]) montarAmbiente({ pai: scene, tipo, x, sem, arvores, livre: (px, z) => (x === WX ? z < -26 : Math.abs(px) > 7 || z < -26) }); }
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[0];
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1;
const RX = 0, HX = 200, WX = 400, MX = 600, CX = 800, PX = 1000, SX = 1200, TX = 1400;
const GENB = { jacket: '#c9373a', pants: '#f4efe2', boots: '#3a2a1c', skin: K.SKINS[1], hat: 'feather', beret: '#c9373a', feather: '#f4efe2', moustache: '#3a2a20', build: 'stout', belt: '#e8c45a', collar: '#f4efe2' };
const GENB_HAIR = { ...GENB, hat: 'hair', hair: '#3a2a20' };
const SOLB = (v) => ({ jacket: ['#c9373a', '#b83030', '#d0463a'][v % 3], pants: '#f4efe2', boots: '#3a2a1c', skin: K.SKINS[v % 4], hat: 'helmet', hatCol: '#9aa4ac', elmo: true, belt: '#5a3b22', moustache: v % 4 === 1 ? '#3a2a20' : null });
const SOLM = (v) => ({ jacket: ['#e8c45a', '#e0b840', '#f0cc60'][v % 3], pants: '#2f4a8a', boots: '#3a2a1c', skin: K.SKINS[(v + 1) % 4], hat: 'helmet', hatCol: '#9aa4ac', elmo: true, belt: '#5a3b22', moustache: v % 4 === 2 ? '#3a2a20' : null });
const POET = { jacket: '#3a2a4a', collar: '#ffffff', pants: '#2b2730', boots: '#1b1512', skin: K.SKINS[0], hat: 'beret', beret: '#1d1b22', beard: '#5a3b2a', moustache: '#5a3b2a' };
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.hair}|${o.skin}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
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
  p.g.strokeStyle = col; p.g.lineWidth = 10; p.g.strokeRect(-140, -70, 280, 140); if (b) { K.drawText(p, a, 0, -22, 50, col, 'bold', 0); K.drawText(p, b, 0, 34, 50, col, 'bold', 0); } else K.drawText(p, a, 0, 8, a.length > 7 ? 46 : 58, col, 'bold', 0); p.g.restore(); };
const bucketFx = (p, x = 0) => { p.poly([[80, 200], [220, 200], [200, 380], [100, 380]], '#9a6434', 7); for (const xx of [120, 150, 180]) p.stroke([[xx, 204], [xx - (xx - 150) * 0.28, 376]], 4, '#6a4422');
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
    case 'H1': return camFromKeys([k(0, [RX + 0.4, 1.2, 5.6], [RX, 1.5, 0], 54, -3), k(F.ba1 - 6, [RX + 0.2, 1.4, 5.0], [RX, 1.7, 0], 50, 1), k(E, [RX + 0.1, 1.6, 4.2], [RX, 1.9, 0.6], 44, 0)], f,
      { kicks: [[F.soldados, 0.5], [F.ba1, 1.3]] });
    case 'M': return camFromKeys([k(a, [HX - 0.8, 1.4, 0.2], [HX, 2.8, -8], 50, 2), k(E, [HX - 0.3, 1.6, -1.4], [HX + 0.2, 2.9, -8], 46, -1)], f, { kicks: [[F.mo1, 0.4], [F.sete, 0.7]] });
    case 'W': return camFromKeys([k(a, [HX + 1.2, 1.3, 6.4], [HX + 0.3, 2.0, -6], 52, -2), k(F.ganhou, [HX + 0.8, 1.5, 4.6], [HX + 0.2, 2.6, -7], 48, 2), k(E, [HX + 0.6, 1.6, 3.8], [HX + 0.2, 2.8, -7], 46, 0)], f,
      { kicks: [[F.mo2, 0.4], [F.ganhou, 1.0]] });
    case 'F': return camFromKeys([k(a, [WX + 2.2, 1.6, 10], [WX + 0.1, 2.4, -5], 52, -2), k(E, [WX + 1.2, 1.8, 8], [WX, 2.6, -5], 46, 1)], f, { kicks: [[F.fugiu, 0.5], [F.muralhas, 1.0]] });
    case 'F2': return camFromKeys([k(a, [WX + 0.75, 1.55, -0.6], [WX + 0.32, 1.42, -3.3], 40, -2), k(E, [WX + 0.7, 1.55, -0.85], [WX + 0.32, 1.42, -3.3], 38, 0)], f);   // o último ficou do lado de fora
    case 'B2': return camFromKeys([k(a, [PX - 0.75, 1.95, 1.55], [PX + 0.12, 1.3, -1.0], 42, 1), k(E, [PX - 0.65, 1.9, 1.45], [PX + 0.14, 1.52, -1.0], 41, 0)], f, { kicks: [[F.lev2, 0.5]] });   // a mão no balde
    case 'B3': return camFromKeys([k(a, [PX + 0.6, 1.5, 4.0], [PX - 0.2, 1.25, -0.8], 48, 1), k(E, [PX - 0.7, 1.5, 3.7], [PX - 1.5, 1.3, -0.8], 47, -2)], f, { kicks: [[F.poço, 0.4]] });
    case 'P2': return camFromKeys([k(a, [SX + 0.62, 1.5, 0.75], [SX + 0.6, 1.36, -0.75], 38, 1), k(E, [SX + 0.6, 1.48, 0.5], [SX + 0.6, 1.36, -0.75], 34, 0)], f);   // o poema
    case 'L2': return camFromKeys([k(a, [WX + 0.05, 1.62, 4.15], [WX + 0.12, 1.7, 2.0], 43, 2), k(E, [WX + 0.1, 1.6, 3.9], [WX + 0.12, 1.68, 2.0], 42, 0)], f, { kicks: [[F.pose, 1.0]] });
    case 'S': return camFromKeys([k(a, [HX - 1.6, 1.4, 9.0], [HX - 0.2, 0.6, 3.6], 46), k(E, [HX - 0.8, 1.2, 8.2], [HX + 0.2, 0.7, 3.6], 42)], f);
    case 'G': return camFromKeys([k(a, [MX + 0.3, 24, 9], [MX, 0, 0.2], 46, -3), k(F.nem, [MX + 0.2, 22.5, 7], [MX, 0, 0.2], 46, 0), k(E, [MX + 0.1, 22, 5.5], [MX + 0.25, 0, 0], 46, 2)], f,
      { kicks: [[F.cinco, 0.5], [F.ba2, 1.0]] });
    case 'C': return camFromKeys([k(a, [CX - 2.6, 2.4, 10], [CX + 0.8, 8.0, -11], 50, -2), k(E, [CX - 1.2, 3.4, 7], [CX + 1.8, 10.5, -11], 46, 2)], f, { kicks: [[F.tomado, 0.9], [F.castelo, 0.4]] });
    case 'B': return camFromKeys([k(a, [PX + 2.8, 1.5, 4.6], [PX + 0.2, 1.2, -1.2], 50, 2), k(F.lev2, [PX + 1.8, 1.6, 3.6], [PX + 0.2, 1.4, -1.2], 46), k(E, [PX - 0.6, 1.5, 3.8], [PX - 1.4, 1.3, -0.6], 48, -2)], f,
      { kicks: [[F.dep1, 0.4], [F.lev2, 0.9], [F.poço, 0.5]] });
    case 'P3': return camFromKeys([k(a, [SX + 0.9, 1.55, 2.2], [SX + 0.08, 1.6, -1.2], 50, 1), k(E, [SX + 0.6, 1.5, 2.0], [SX + 0.05, 1.62, -1.2], 49, 2)], f, { kicks: [[F.cômico, 0.9]] });
    case 'P': return camFromKeys([k(a, [SX + 0.7, 1.6, 2.8], [SX - 0.1, 1.35, -1.4], 46), k(E, [SX + 0.5, 1.5, 2.3], [SX + 0.05, 1.35, -1.4], 42, 2)], f, { kicks: [[F.poeta, 0.4], [F.cômico, 0.9]] });
    case 'R': return camFromKeys([k(a, [TX + 1.5, 1.6, 12], [TX, 4, -9], 50, 0), k(F.réplica + 6, [TX + 1.0, 4, 6], [TX, 25.5, -8], 44, 2), k(E, [TX + 0.6, 10, 2], [TX, 26.9, -8], 21, 0)], f,
      { kicks: [[F.réplica, 0.6], [F.torre, 0.5]] });
    case 'L': return camFromKeys([k(a, [WX + 0.6, 1.6, 6.2], [WX + 0.1, 1.6, 2.0], 46, -2), k(E, [WX + 0.3, 1.65, 4.8], [WX + 0.1, 1.7, 2.0], 40, 2)], f, { kicks: [[F.batalha, 0.4], [F.ba5, 0.5], [F.pose, 1.0]] });
    default: return camFromKeys([k(a, [TX + 0.9, 1.5, 4.4], [TX + 0.5, 1.8, 0], 50, -2), k(FRAMES + 5, [TX + 0.7, 1.6, 3.8], [TX + 0.5, 1.9, 0], 46, 1)], f, { kicks: [[F.você, 0.5], [F.ba6, 0.6]] });
  }
};
const LIGHT = { F2: 'day', B2: 'day', B3: 'day', P2: 'study', P3: 'study', L2: 'day', H1: 'day', M: 'day', W: 'gold', F: 'day', S: 'dusk', G: 'map', C: 'day', B: 'day', P: 'study', R: 'day', L: 'day', Z: 'gold' };
const CENTER = { F2: [WX, -2], B2: [PX, -1], B3: [PX, -1], P2: [SX, -1], P3: [SX, -1], L2: [WX, 2], H1: [RX, -2], M: [HX, -3], W: [HX, -2], F: [WX, -2], S: [HX, 3], G: [MX, 0], C: [CX, -10], B: [PX, -1], P: [SX, -1], R: [TX, -8], L: [WX, 2], Z: [TX, 0] };
const DOF = { F2: 5, B2: 5, B3: 4, P2: 5, P3: 5, L2: 6, H1: 3, M: 2, W: 3, F: 2, S: 4, G: 0, C: 1, B: 4, P: 5, R: 1, L: 5, Z: 4 };

export const SHUTTER = 0.5;
export const MB = (f) => {
  const s = shotAt(f); if (!s) return 1; if (new URLSearchParams(location.search).get('perfil') === 'H') return ['F', 'B3', 'Z'].includes(s.id) ? 5 : 3;
  const a = camFor(Math.max(s.a, f - 0.5), s), b = camFor(Math.min(s.b - 1, f + 0.5), s);
  const dl = Math.hypot(a.look[0] - b.look[0], a.look[1] - b.look[1], a.look[2] - b.look[2]) / Math.max(1, Math.hypot(a.look[0] - a.pos[0], a.look[1] - a.pos[1], a.look[2] - a.pos[2]));
  const dp = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]), dr = Math.abs(a.roll - b.roll);
  let n = 3 + 300 * dl + 25 * dp + 2.5 * dr;
  if (['H1', 'F', 'W', 'Z'].includes(s.id)) n = Math.max(n, 6);
  return clamp(Math.round(n), 3, 16);
};

const PLANO = { F2: 'F', B2: 'B', B3: 'B', P2: 'P', P3: 'P', L2: 'L' };   // plano novo, mesma cena
export const frame = (f) => {
  const s = shotAt(f), t = T(f), cam = s.id, id = PLANO[cam] || cam;
  const st = { t, gate: 0, flagC: '#c9373a' };
  if (id === 'F') st.gate = smooth(seg(f, F.muralhas - 10, F.muralhas + 4));
  if (id === 'L') st.gate = 1;
  if (id === 'C') st.flagC = f >= F.tomado ? '#e8c45a' : '#c9373a';
  if (id === 'B') { const up = smooth(seg(f, F.tradição, F.lev2)); st.wellBucket = [0, lerp(0.35, 1.35, up), -1.2]; st.wellBucketOn = f < F.lev2 + 2; }
  worldAt(f, st);
  let L = LIGHTS[LIGHT[id]];
  applyLight(L, CENTER[id]); const EXT = ['F', 'C', 'B', 'R', 'L', 'Z'].includes(id), H = new URLSearchParams(location.search).get('perfil') === 'H';
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[cam] ?? 5; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = id === 'H1' ? 0.3 * Math.max(0, 1 - Math.abs(f - F.ba1 - 1) / 4) : id === 'W' ? 0.25 * Math.max(0, 1 - Math.abs(f - F.ganhou) / 5) : 0;
  post.vignette = id === 'S' ? 0.42 : 0.22;
  beginCards(); cast(f, { ...s, id, a: id === cam ? s.a : SHOTS.find((x) => x.id === id).a, b: Math.max(...SHOTS.filter((x) => (PLANO[x.id] || x.id) === id).map((x) => Math.min(x.b, FRAMES))) }, t); endCards();
  if (H) { if (EXT) luzCinema(f, { sol: L.sun, clima: 'dia', nuvens: 0.5, centro: [CENTER[id][0], 0, 0] }); else semLuz(); }
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const army = (f, t, pre, kind, rows, x0, dx, z0, dz, opts = {}) => { let n = 0;
  rows.forEach((cnt, r) => { for (let i = 0; i < cnt; i++) { const v = n++, sw = Math.sin(t * (opts.sp || 7) + v * 1.3);
    const h1 = rnd(v, 31), h2 = rnd(v, 32), vez = ((t + 9 * h1) % (3.4 + 2 * h2)) / 1.1, tica = vez < 1 ? Math.sin(Math.PI * vez) : 0, jeito = Math.floor(4 * h2);   // de vez em quando cada um faz uma coisa
    const o = kind === 'B' ? SOLB(v) : SOLM(v), x = x0 + (i - (cnt - 1) / 2) * dx + 0.25 * Math.sin(v * 2.7) + (opts.dx ? opts.dx(v) : 0), z = z0 + r * dz + (opts.dz ? opts.dz(v) : 0);
    card(pre + v, o, x, z, alive(f, 40 + v, { expr: opts.expr || 'stern', look: (opts.look ?? 0.2) + (h1 - 0.5) * 0.5 + (jeito === 0 ? 0.8 * tica : 0), tilt: (h2 - 0.5) * 5, headTilt: jeito === 1 ? 9 * tica : 0, legs: opts.walk ? walkL(t + v * 0.37, opts.sp || 7, opts.walk) : {},
      arms: opts.cheer ? (jeito === 2 ? [{ a: 20, e: 60 }, { a: 150 - 20 * sw, e: 16, front: true }] : [{ a: 120 + 25 * sw, e: 30 }, { a: 135 - 25 * sw, e: 30, front: true }]) : jeito === 3 ? [{ a: 10, e: 8 }, { a: 25 + 95 * tica, e: 20 + 70 * tica, front: true }] : [{ a: 10, e: 8 }, { a: 25, e: 20, front: true }], prop: opts.noSpear ? undefined : spear }),
      { res: opts.res || 'lo', flip: opts.flip ? opts.flip(v) : false, y: (opts.y || 0) + (opts.walk ? 0.04 * Math.abs(sw) : 0) + (opts.cheer ? 0.08 * Math.max(0, sw) : 0), s: opts.s || 1 }); } }); };
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: Bolonha marcha com 32 mil… e leva um balde (na cabeça) ----------
  if (id === 'H1') { const hit = f >= F.ba1, fall = easeIn(seg(f, F.ba1 - 12, F.ba1)), adv = lerp(0, 0.9, seg(f, 0, s.b));
    card('gen', GENB, RX - 0.05, 1.2 + adv, alive(f, 3, { expr: hit ? 'dazed' : 'stern', look: 0.3, tilt: hit ? 6 * Math.sin(t * 7) : 0, legs: hit ? {} : walkL(t, 6, 0.35),
      arms: hit ? [{ a: 30, e: 20 }, { a: 40, e: 20, front: true }] : [{ a: 10, e: 8 }, { a: 100, e: 30, front: true }] }), { y: hit ? 0 : 0.03 * Math.abs(Math.sin(t * 6)) });
    army(f, t, 'b', 'B', [5, 6, 7], RX, 1.05, -1.4 + adv, -1.5, { walk: 0.35, sp: 6, res: 'lo' });
    if (f >= F.ba1 - 12) { const by = hit ? 1.86 + 0.02 * Math.sin(t * 9) : lerp(7.5, 1.86, fall); fx('bk', RX - 0.05, by, 1.3 + adv, 0.42, 'bk', (p) => balde(p), hit ? 0.12 * Math.sin(t * 7) : 0.6 * (1 - fall)); }
    if (hit) fx('stars', RX - 0.05, 2.25, 1.35 + adv, 0.5, `sr|${q(t, 10)}`, (p) => starsFx(p, q(t, 10))); }
  // ---------- M: do outro lado, Modena tinha 7 mil (poucos, no morro) ----------
  if (id === 'M') { army(f, t, 'm', 'M', [5], HX + 0.2, 0.75, -7.8, 0, { expr: 'grin', y: 1.85, res: 'mid', cheer: f >= F.sete ? 1 : 0 }); }
  // ---------- W: Modena ganhou (comemora; Bolonha corre em primeiro plano) ----------
  if (id === 'W') { const won = f >= F.ganhou - 2;
    army(f, t, 'm', 'M', [5], HX + 0.2, 0.75, -7.8, 0, { expr: won ? 'laugh' : 'grin', y: 1.85, res: 'mid', cheer: 1 });
    [0, 1, 2].forEach((i) => { const u = (seg(f, s.a, s.b) * 1.3 + i * 0.22); card('rb' + i, SOLB(i), HX + lerp(2.4, -2.6, u), -1.0 - 0.6 * i, alive(f, 60 + i, { expr: 'shock', look: -0.6, tilt: -8, legs: walkL(t + i, 13, 0.6),
      arms: [{ a: 140, e: 30 }, { a: 150, e: 30, front: true }] }), { res: 'mid', flip: true, y: 0.06 * Math.abs(Math.sin(t * 13 + i)) }); });
    if (won) { const k = backOut(seg(f, F.ganhou - 2, F.ganhou + 7)); fx('vit', HX + 0.2, 4.6, -6.0, 1.4 * k, `vt|${q(k, 8)}`, (p) => stampFx(p, 'VITÓRIA', 'DE MODENA', 1, '#2f4a8a'), 0.05 * Math.sin(t * 3)); } }
  // ---------- F: Bolonha fugiu para dentro das muralhas (o portão fecha) ----------
  if (id === 'F') { const u = seg(f, s.a, F.muralhas - 8);
    [0, 1, 2, 3].forEach((i) => { const z = lerp(4.5 + 0.9 * i, -6.4, Math.min(1, u * (1.25 - 0.12 * i))); if (i === 3 && f >= F.muralhas - 4) return; card('fb' + i, SOLB(i), WX - 0.9 + 0.6 * i, z, alive(f, 60 + i, { expr: 'shock', look: 0.2,
      legs: walkL(t + i, 13, 0.6), arms: [{ a: 140, e: 30 }, { a: 150, e: 30, front: true }] }), { res: 'mid', y: 0.06 * Math.abs(Math.sin(t * 13 + i)) }); });
    if (f >= F.muralhas - 4) { const c = f >= F.muralhas + 13, bate = Math.max(0, Math.sin((f - F.muralhas) * 0.75)); card('fora', SOLB(3), WX + 0.32, -3.3, alive(f, 63, { expr: c ? (f >= F.muralhas + 24 ? 'medo' : 'shock') : 'shock', look: c ? 0.5 : 0, headTilt: c ? 5 : 0, arms: c ? [{ a: 12, e: 12 }, { a: 20, e: 90, front: true }] : [{ a: 100 + 40 * bate, e: 50 }, { a: 100 + 40 * (1 - bate), e: 50, front: true }] }), { res: 'hi' }); }
    if (f >= F.muralhas - 2 && f < F.muralhas + 13) { const k = backOut(seg(f, F.muralhas - 2, F.muralhas + 7)); fx('bang', WX + 0.9, 4.6, -3.8, 1.5 * k, `bg|${q(k, 8)}`, (p) => stampFx(p, 'TRANCADO', '', 1), 0.05 * Math.sin(t * 3)); } }
  // ---------- S: perto de 2 mil morreram (sóbrio, entardecer) ----------
  if (id === 'S') { card('sv', SOLM(1), HX + lerp(1.4, 0.6, seg(f, s.a, s.b)), 2.6, alive(f, 70, { expr: 'neutral', look: -0.3, tilt: 6, headTilt: 8, legs: walkL(t, 3, 0.2), arms: [{ a: 8, e: 6 }, { a: 15, e: 10, front: true }], prop: spear }), { res: 'mid' }); }
  // ---------- G: a guerra de 1325 nem era por um balde (mapa) ----------
  if (id === 'G') { const k = seg(f, F.nem, F.ba2 + 4); fx('gb', MX + 0.4, 2.0, 0.6, 2.6 * pop(f, F.guerra - 6), `gb|${q(k, 6)}`, (p) => bucketFx(p, q(k, 6)), 0.04 * Math.sin(t * 3)); }
  // ---------- C: Modena tinha tomado um castelo de Bolonha (a bandeira vira amarela) ----------
  if (id === 'C') { army(f, t, 'c', 'M', [4], CX - 0.6, 0.9, -2.2, 0, { y: 1.45, expr: f >= F.tomado ? 'laugh' : 'stern', res: 'mid', cheer: f >= F.tomado ? 1 : 0 });
    if (f >= F.tomado - 2 && f < F.tomado + 14) { const k = seg(f, F.tomado - 2, F.tomado + 14); fx('sp', CX + 3.4, 15.2, -10.6, 2.0 * Math.sin(Math.PI * k), `sp|${q(k, 8)}`, (p) => sparkFx(p, q(k, 8))); } }
  // ---------- B: diz a tradição que Modena levou um balde de um poço bolonhês ----------
  if (id === 'B') { const got = f >= F.lev2 + 2, run = seg(f, F.lev2 + 2, s.b);
    card('thief', SOLM(0), PX + lerp(0.9, 0.5, smooth(seg(f, F.lev2 - 40, F.lev2 - 8))) - 2.6 * run, -0.35 + 0.6 * run, alive(f, 80, { expr: got ? 'laugh' : 'grin', look: got ? -0.7 : -0.4, tilt: got ? -6 : 0, legs: got ? walkL(t, 12, 0.6) : {},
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
    fx('bk', WX - 0.1, 1.76 - (pose ? 0.06 : 0), 2.1, 0.42, 'bk', (p) => balde(p), 0.05 * Math.sin(t * 4));
    card('ml', SOLM(2), WX + 0.95, 0.9, alive(f, 110, { expr: 'laugh', look: -0.6, tilt: 4 * Math.sin(t * 12), arms: [{ a: 8, e: 6 }, { a: 100, e: 60, front: true }] }), { flip: true, res: 'mid' }); }
  // ---------- Z: CTA — Modena ergue o balde como troféu (rima com o quadro 0) ----------
  if (id === 'Z') { card('cham', SOLM(0), TX + 0.4, 0.2, alive(f, 80, { expr: 'grin', look: 0.3, arms: [{ a: 40, e: 70 }, { a: 146 + 6 * Math.sin(t * 4), e: 14, front: true }], prop: { kind: 'bucket', side: 1 } }), { y: 0.05 * Math.abs(Math.sin(t * 4)) });
    if (f >= F.ba6 - 3) fx('q', TX + 1.2, 2.6, 0.7, 0.4 * pop(f, F.ba6 - 3), 'q', qmark, 0.06 * Math.sin(t * 4)); }
};
