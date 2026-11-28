// story.js — EP01 v3 (≈53 s): tomadas, câmeras, elenco e efeitos. Tudo é função pura do quadro f (30 fps).
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, mixLight, LIGHTS, WORLD, cartAt } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1586;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
/** quadro em que a n-ésima ocorrência da palavra começa */
const at = (w, n = 0) => { const hits = WD.filter((x) => norm(x.w) === w); if (!hits.length) throw new Error('palavra não achada: ' + w); return hits[Math.min(n, hits.length - 1)].f; };
let F = {};

export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  const ph = await (await fetch('../work/phrases.json')).json(); FRAMES = ph.frames;
  const W = ['dançar', 'estrasburgo', 'julho', 'tudo', 'mulher', 'saiu', 'dançou', 'sozinha', 'por', 'dias', 'semana', 'dezenas', 'relatos', 'centenas', 'gente',
    'avental', 'touca', 'vassoura', 'alguns', 'cair', 'cansaço', 'causa', 'hipóteses', 'fome', 'medo', 'juntos', 'mas', 'médicos', 'certeza', 'sangue', 'quente', 'demais',
    'tratamento', 'mais', 'palco', 'contratou', 'músicos', 'tocar', 'resultado', 'epidemia', 'banda', 'vivo', 'só', 'setembro', 'parou', 'proibiu', 'música', 'levou',
    'dançarinos', 'santuário', 'você', 'entrava', 'fugia', 'praça'];
  for (const w of W) F[w] = at(w);
  F.e0 = at('e', 0); F.uma2 = at('uma', 2); F.ate1 = at('até', 1); F.e4 = at('e', 4); F.a3 = at('a', 3); F.a6 = at('a', 6); F.e7 = at('e', 7); F.danca0 = at('dança', 0);
  F.S2 = F.e0 - 2; F.S3 = F.estrasburgo - 2; F.S4 = F.tudo - 2; F.S5 = F.uma2 - 2; F.S6 = F.gente - 2; F.SF = F.alguns - 2; F.H1 = F.ate1 - 2; F.H2 = F.fome - 2;
  F.H3 = F.medo - 2; F.H4 = F.juntos - 2; F.S7 = F.mas - 2; F.S8 = F.sangue - 2; F.S9 = F.e4 - 2; F.S10 = F.a3 - 2; F.S11 = F.resultado - 2; F.S12 = F.só - 2;
  F.S13 = F.a6 - 2; F.S14 = F.levou - 2; F.S15 = F.e7 - 2;
  buildWorld();
  makeCrowd();
  // quem atrapalha a lente em QUALQUER momento da tomada fica fora da tomada INTEIRA (nada some/surge no meio dela)
  for (const sh of SHOTS()) {
    const hid = new Set(); HIDE.set(sh.id, hid);
    for (let f = sh.a; f < Math.min(sh.b, FRAMES); f += 2) {
      CAMP = camFor(f, sh).pos; SUBJ = subjFor(f, sh);
      for (const c of CROWD) if (blocks(c.x, c.z)) hid.add(c.id);
    }
  }
  window.F = F;
};

// ---------------- elenco ----------------
const HERO_A = [1, -6.2], HERO_B = [3, -11.7], FALLER = [-6.4, 1.6], SHRUG = [[4.4, 3.2], [5.5, 3.0]];
let CROWD = [];
const makeCrowd = () => {
  const slots = [];
  const bad = (x, z) => Math.hypot(x - 7, z + 3) < 2.0 || (x > -10.6 && x < -2.4 && z > -12.6 && z < -7.0) || (x > 8.6 && ((z > 1.6 && z < 6.4) || (z > -12 && z < -7)))
    || Math.hypot(x - HERO_A[0], z - HERO_A[1]) < 1.0 || Math.hypot(x - HERO_B[0], z - HERO_B[1]) < 1.0 || Math.hypot(x - FALLER[0], z - FALLER[1]) < 1.1
    || (x > -5.2 && x < 2.8 && z > -2.4) || (x > -0.4 && x < 4.6 && z > -0.8) || (x > 3.4 && x < 6.6 && z > 1.9 && z < 4.4) || (x < -9.6 && z > 3.8) || (x > -8.6 && x < -4.2 && z > 0.5);
  for (let z = -12.9; z < 7.5; z += 1.32) for (let x = -12.6; x < 12.7; x += 1.25) {
    const k = slots.length + 1, jx = x + (rnd(k, 1) - 0.5) * 0.6 + ((Math.round(z * 10) % 2) ? 0.55 : 0), jz = z + (rnd(k, 2) - 0.5) * 0.5;
    if (!bad(jx, jz)) slots.push([jx, jz]);
  }
  CROWD = slots.map(([x, z], i) => {
    const v = Math.floor(rnd(i, 3) * 64), woman = rnd(i, 4) < 0.5;
    return { id: 'c' + i, x, z, o: woman ? K.WOMAN(v) : K.PEASANT(v), seed: 100 + i, d: Math.hypot(x - HERO_B[0], z - HERO_B[1]), style: i % 4,
      expr: ['dance', 'frantic', 'laugh', 'tired', 'dance', 'grin', 'shock'][i % 7] };
  });
  const order = CROWD.slice().sort((a, b) => a.d - b.d); order.forEach((c, i) => { c.rank = i; });
};
const T = (f) => f / 30;
const LIGHT_ANG = -2.1;
const STONE = { jacket: '#a7a29a', dress: '#9d988f', robe: true, pants: '#8f8a82', boots: '#7f7a72', skin: '#b8b3aa', hat: 'hair', hair: '#8f8a82', beard: '#9a958c', collar: '#c2bdb4' };

const personCard = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'mid', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  const kOpts = JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v));
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, key: `${id.replace(/\d+$/, '')}|${JSON.stringify(o).length}|${o.jacket}|${o.dress}|${o.hat}|${res}|${kOpts}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LIGHT_ANG, ...opts }), blob: extra.blob });
};
const dancer = (f, seed, k, style, extra = {}) => {
  const t = extra.qt ? Math.round(T(f) * extra.qt) / extra.qt : T(f);
  const d = K.dancePose(t, seed, k, style);
  return { d, opts: { arms: d.arms, legs: d.legs, tilt: d.tilt, headTilt: d.headTilt, skirtSwish: d.skirtSwish, seed, blink: blinkAt(f, seed) } };
};
const fxCard = (id, x, y, z, s, key, draw, roll = 0) => placeCard({ id, x, y, z, s, w: 300, h: 500, key, blob: false, roll, draw });

// ---------------- tomadas ----------------
const SHOTS = () => [
  ['S1', 0, F.S2, 'hot'], ['S2', F.S2, F.S3, 'hot'], ['S3', F.S3, F.S4, 'hot'], ['S4', F.S4, F.S5, 'cycle'], ['S5', F.S5, F.S6, 'hot'], ['S6', F.S6, F.SF, 'hot'],
  ['SF', F.SF, F.H1, 'hot'], ['H1', F.H1, F.H2, 'dusk'], ['H2', F.H2, F.H3, 'dusk'], ['H3', F.H3, F.H4, 'dusk'], ['H4', F.H4, F.S7, 'dusk'], ['S7', F.S7, F.S8, 'hot'],
  ['S8', F.S8, F.S9, 'hot'], ['S9', F.S9, F.S10, 'hot'], ['S10', F.S10, F.S11, 'toGolden'], ['S11', F.S11, F.S12, 'night'], ['S12', F.S12, F.S13, 'autumn'],
  ['S13', F.S13, F.S14, 'autumn'], ['S14', F.S14, F.S15, 'autumn'], ['S15', F.S15, 99999, 'day'],
].map(([id, a, b, light]) => ({ id, a, b, light }));
let SH = null;
const shotAt = (f) => (SH ||= SHOTS()).find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;

const lightFor = (f, s) => {
  if (s.light === 'cycle') {
    const p = seg(f, F.por - 2, F.S5 - 2);
    if (p <= 0) return [LIGHTS.hot, 0];
    const c = (1 - Math.cos(p * Math.PI * 4)) / 2;
    return [c < 0.5 ? mixLight(LIGHTS.hot, LIGHTS.golden, c * 2) : mixLight(LIGHTS.golden, LIGHTS.night, c * 2 - 1), p];
  }
  if (s.light === 'toGolden') return [mixLight(LIGHTS.hot, LIGHTS.golden, smooth(seg(f, F.músicos - 30, F.resultado))), 0];
  return [LIGHTS[s.light], 0];
};

const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  switch (s.id) {
    case 'S1': return camFromKeys([k(0, [1.35, 1.58, -3.75], [1.0, 1.42, -6.2], 38), k(16, [1.4, 1.72, -3.3], [1.0, 1.5, -6.2], 39, 1.5),
      k(F.dançar + 4, [1.6, 6.5, 5.5], [0.6, 1.2, -6.5], 41, 2, 'smoother'), k(F.S2, [1.3, 8.5, 9.5], [0.4, 1.0, -6.5], 42, 3)], f);
    case 'S2': return camFromKeys([k(F.S2, [1.7, 1.15, -2.85], [1.0, 1.0, -6.2], 40, -3), k(F.S3, [1.55, 1.2, -3.35], [1.0, 1.05, -6.2], 39, -4.5)], f);
    case 'S3': return camFromKeys([k(F.S3, [-7.5, 7.5, 16], [3.0, 14.5, -40], 46), k(F.S4, [2.5, 7.0, 14.5], [6.0, 14.0, -40], 45)], f);
    case 'S4': return camFromKeys([k(F.S4, [3.9, 1.75, -6.4], [3.0, 1.45, -13.6], 40), k(F.dançou, [3.6, 1.7, -7.1], [3.0, 1.35, -12.3], 40),
      k(F.sozinha + 2, [3.4, 2.4, -6.0], [3.0, 1.3, -11.8], 41), k(F.por, [5.5, 5.2, 1.5], [2.6, 1.6, -11.8], 42), k(F.S5, [5.2, 5.0, 1.0], [2.6, 1.6, -11.8], 42)], f);
    case 'S5': return camFromKeys([k(F.S5, [5.2, 5.0, 1.0], [2.6, 1.6, -11.8], 42), k(F.dezenas + 8, [5.6, 6.2, 3.0], [2.2, 1.2, -10.5], 42),
      k(F.centenas + 14, [1.5, 15.5, 15.5], [0.0, 0.0, -4.5], 44, 2), k(F.S6, [1.0, 16.0, 16.5], [0.0, 0.0, -4.5], 44, 2.5)], f);
    case 'S6': return camFromKeys([k(F.S6, [-4.6, 1.55, 3.1], [-3.0, 1.15, -1.2], 40), k(F.avental + 4, [-3.55, 1.5, 2.3], [-3.0, 1.15, -1.2], 39),
      k(F.touca + 2, [-1.55, 1.5, 2.25], [-1.2, 1.15, -1.5], 39), k(F.vassoura + 2, [0.55, 1.45, 2.1], [0.8, 1.1, -1.2], 39), k(F.SF, [0.85, 1.45, 1.55], [0.8, 1.1, -1.2], 38, 2)], f);
    case 'SF': return camFromKeys([k(F.SF, [-6.05, 1.45, 5.6], [-6.4, 1.0, 1.6], 40), k(F.cair, [-6.2, 1.3, 5.3], [-6.5, 0.85, 1.6], 40),
      k(F.cansaço + 4, [-7.3, 1.4, 6.2], [-7.35, 0.4, 1.6], 44, 3), k(F.H1, [-7.35, 1.35, 5.9], [-7.4, 0.4, 1.6], 44, 3.5)], f, { kicks: [[F.cair + 8, 0.8]] });
    case 'H1': return camFromKeys([k(F.H1, [4.95, 1.6, 8.6], [4.95, 1.45, 3.1], 44), k(F.hipóteses, [4.95, 1.62, 7.9], [4.95, 1.5, 3.1], 44), k(F.H2, [4.95, 1.65, 7.5], [4.95, 1.55, 3.1], 43)], f);
    case 'H2': return camFromKeys([k(F.H2, [6.6, 1.55, 4.15], [10.5, 1.15, 4.0], 40), k(F.H3, [7.1, 1.5, 4.1], [10.5, 1.15, 4.0], 39)], f);
    case 'H3': return camFromKeys([k(F.H3, [-9.3, 1.7, 13.2], [-11.4, 3.0, 5.4], 44, -3), k(F.H4, [-9.5, 1.6, 12.4], [-11.4, 3.1, 5.4], 43, -4)], f, { kicks: [[F.medo, 0.7]] });
    case 'H4': return camFromKeys([k(F.H4, [0.5, 3.0, 12.0], [0.0, 1.0, -4.0], 42), k(F.S7, [0.5, 20.0, 22.0], [0.0, 0.0, -6.0], 44, 2)], f);
    case 'S7': return camFromKeys([k(F.S7, [1.85, 1.75, 6.8], [1.95, 1.3, 0.9], 46), k(F.médicos + 6, [1.9, 1.7, 5.9], [1.95, 1.3, 0.9], 45),
      k(F.certeza + 4, [1.95, 1.62, 4.8], [1.8, 1.35, 1.0], 42, -2), k(F.S8, [1.9, 1.6, 4.5], [1.8, 1.35, 1.0], 41, -2.5)], f, { kicks: [[F.certeza, 0.6]] });
    case 'S8': return camFromKeys([k(F.S8, [1.42, 1.32, 3.95], [1.38, 1.18, 2.55], 40), k(F.demais, [1.4, 1.3, 3.7], [1.38, 1.2, 2.55], 40, 1.5), k(F.S9, [1.4, 1.32, 3.58], [1.38, 1.25, 2.55], 40, 3)], f, { kicks: [[F.demais, 1.2]] });
    case 'S9': return camFromKeys([k(F.S9, [2.45, 1.66, 3.9], [2.3, 1.5, 0.9], 40), k(F.mais, [2.4, 1.64, 3.5], [2.3, 1.55, 0.9], 40),
      k(F.danca0 + 4, [2.35, 1.7, 3.25], [2.3, 1.55, 0.9], 40, 4), k(F.S10, [2.3, 1.75, 3.6], [2.3, 1.4, 0.9], 42, 3)], f, { kicks: [[F.mais, 1.0]] });
    case 'S10': return camFromKeys([k(F.S10, [-1.2, 3.6, 4.5], [-6.5, 1.3, -10], 41), k(F.palco + 6, [-2.4, 3.0, 2.0], [-6.5, 1.4, -10], 41),
      k(F.músicos + 4, [-5.0, 3.9, -1.0], [-6.5, 2.0, -10.2], 42), k(F.S11, [-5.4, 3.7, -2.4], [-6.5, 2.05, -10.2], 41, 1.5)], f);
    case 'S11': return camFromKeys([k(F.S11, [7.5, 15.5, 17], [-3.0, 0.5, -7], 44), k(F.banda, [-4.4, 4.6, 1.8], [-6.5, 2.0, -10.2], 43, 2, 'smoother'),
      k(F.vivo, [-5.3, 3.5, -2.6], [-6.5, 2.1, -10.2], 42, 4), k(F.S12, [-5.5, 3.45, -3.3], [-6.5, 2.15, -10.2], 41, 4.5)], f, { kicks: [[F.vivo, 1.6]] });
    case 'S12': return camFromKeys([k(F.S12, [3.0, 7.0, 15.0], [-1.0, 1.0, -6.0], 43), k(F.parou, [2.4, 6.0, 12.6], [-1.0, 1.0, -6.0], 42), k(F.S13, [2.2, 5.6, 11.8], [-1.0, 0.9, -6.0], 42, -1.5)], f);
    case 'S13': return camFromKeys([k(F.S13, [-5.6, 1.8, -2.8], [-6.1, 1.3, -8.6], 42), k(F.música, [-5.7, 1.7, -3.6], [-6.1, 1.25, -8.6], 42, 1.5), k(F.S14, [-5.75, 1.7, -4.0], [-6.1, 1.25, -8.6], 41, 2)], f,
      { kicks: [[F.proibiu, 0.7], [F.música, 0.7]] });
    case 'S14': return camFromKeys([k(F.S14, [127.5, 3.2, -21.0], [121.0, 4.0, -40.0], 42), k(F.santuário, [125.5, 5.0, -25.0], [120.5, 7.5, -50.0], 42), k(F.S15, [124.8, 5.6, -26.5], [120.3, 8.5, -52.0], 41)], f);
    default: return camFromKeys([k(F.S15, [1.6, 1.6, -3.2], [1.0, 1.45, -6.2], 38), k(F.fugia, [1.35, 1.6, -3.6], [1.0, 1.45, -6.2], 38, -1.5), k(FRAMES + 10, [1.3, 1.62, -3.85], [1.0, 1.47, -6.2], 37, -2)], f);
  }
};
const DOF = { S1: 11, S2: 11, S3: 0, S4: 6, S5: 0, S6: 10, SF: 11, H1: 10, H2: 8, H3: 4, H4: 0, S7: 9, S8: 14, S9: 12, S10: 4, S11: 0, S12: 0, S13: 9, S14: 0, S15: 12 };
const CENTER = { S10: [-5, -8], S11: [-3, -6], S3: [2, -9], S4: [3, -10], S13: [-5, -8], S14: [121, -40], H2: [10, 4], H3: [-11, 6], SF: [-6, 1] };

// ---------------- quadro ----------------
export const frame = (f) => {
  const s = shotAt(f);
  const [L, cyc] = lightFor(f, s);
  applyLight(L, CENTER[s.id] || [1, -4]);
  const build = s.id === 'S10' ? seg(f, F.S10 + 4, F.músicos - 2) * 0.95 : ['S11', 'S12', 'S13'].includes(s.id) ? 1 : 0;
  const cartP = s.id === 'S14' ? lerp(0.04, 0.8, smooth(seg(f, F.S14, F.S15 + 6))) : undefined;
  worldAt(f, { door: s.id === 'S4' ? easeOut(seg(f, F.S4 + 2, F.mulher + 6)) : 0, build, cloudFast: s.id === 'S4' ? seg(f, F.por, F.S5) * 30 : 0,
    hunger: s.id === 'H2', cart: cartP, bell: s.id === 'S14' && f >= F.santuário - 2 ? 1 : 0 });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look);
  camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = s.id === 'S1' ? lerp(DOF.S1, 0, smooth(seg(f, 6, 40))) : DOF[s.id];
  post.focus = focusFor(f, s, c);
  post.flash = [F.S3, F.S11, F.S14].reduce((m, a, i) => Math.max(m, f >= a ? Math.max(0, 1 - (f - a) / 6) * [1, 0.9, 0.7][i] : 0), 0);
  post.vignette = s.id === 'S11' || s.id[0] === 'H' ? 0.32 : 0.22;
  beginCards();
  SUBJ = subjFor(f, s); CAMP = c.pos;
  cast(f, s, cyc, cartP);
  endCards();
};
let SUBJ = null, CAMP = [0, 0, 0];
const HIDE = new Map();
const blocks = (x, z) => {
  const dc = Math.hypot(x - CAMP[0], z - CAMP[2]);
  if (dc < 1.7 && CAMP[1] < 4) return true;
  if (!SUBJ || CAMP[1] > 6) return false;
  const vx = SUBJ[0] - CAMP[0], vz = SUBJ[2] - CAMP[2], L = Math.hypot(vx, vz), t = ((x - CAMP[0]) * vx + (z - CAMP[2]) * vz) / L;
  if (t < 0 || t > L - 0.7) return false;
  return Math.abs((x - CAMP[0]) * vz - (z - CAMP[2]) * vx) / L < 0.75 + 0.12 * t;
};
const subjFor = (f, s) => ({ S1: [1, 1.5, -6.2], S2: [1, 1.2, -6.2], S4: [3, 1.4, -11.7], S5: [3, 1.4, -11.7],
  S6: f < F.touca - 6 ? [-3, 1.2, -1.2] : f < F.vassoura - 6 ? [-1.2, 1.2, -1.5] : [0.8, 1.2, -1.1], SF: [FALLER[0], 1, FALLER[1]], H1: [4.95, 1.3, 3.1], H2: [10.5, 1.2, 4.0],
  H3: [-11.4, 2.5, 5.4], S7: [2.0, 1.4, 1.0], S8: [1.38, 1.2, 2.55], S9: [2.3, 1.55, 0.9], S10: [-6.5, 1.8, -10.2], S11: [-6.5, 1.8, -10.2], S13: [-5.7, 1.2, -8.4],
  S15: [1, 1.5, -6.2] })[s.id] || null;
const focusFor = (f, s, c) => { const p = subjFor(f, s); return p ? Math.hypot(c.pos[0] - p[0], c.pos[1] - p[1], c.pos[2] - p[2]) : 10; };

const CROWD_SHOTS = new Set(['S1', 'S2', 'S5', 'S6', 'SF', 'H1', 'H2', 'H4', 'S7', 'S8', 'S9', 'S10', 'S11', 'S12', 'S13', 'S15']);
const cast = (f, s, cyc, cartP) => {
  const id = s.id, t = T(f);
  // ---- multidão ----
  if (CROWD_SHOTS.has(id)) CROWD.forEach((c) => {
    let fs = -999;
    if (id === 'S5') fs = c.rank < 28 ? F.dezenas - 14 + c.rank * 0.7 : F.relatos - 6 + (c.rank - 28) * 0.38;
    if (f < fs - 12) return;
    if (HIDE.get(id).has(c.id)) return;
    if (id === 'S10' && c.z > -3 && c.x < -1.5) return;
    if ((id === 'S11' || id === 'S13') && c.z > -4.6 && c.x < -1.5 && c.x > -6.5) return;
    let cx = c.x, cz = c.z, run = 0;
    if (id === 'S5') { const e = easeOut(seg(f, fs - 12, fs + 4)), dx = c.x - HERO_B[0], dz = c.z - HERO_B[1], L = Math.hypot(dx, dz) || 1;
      cx = c.x + dx / L * 8 * (1 - e); cz = c.z + dz / L * 8 * (1 - e); run = 1 - e; }
    // setembro: a dança para em "parou" (todos murcham); hipótese: dança mais lenta e cansada
    const stop = id === 'S12' ? smooth(seg(f, F.parou - 4, F.parou + 4)) : 0;
    const excite = (id === 'S11' ? 1 : id === 'S10' ? 0.75 : id[0] === 'H' ? 0.55 : 1) * (1 - stop);
    const { d, opts } = dancer(f, c.seed, excite, c.style, { qt: 15 });
    let y = d.hop + run * 0.14 * Math.abs(Math.sin(f * 0.9 + c.seed));
    if (id === 'S11' && f >= F.vivo - 2) y += 0.55 * Math.sin(Math.PI * seg(f, F.vivo - 2, F.vivo + 10)) * (0.7 + 0.3 * rnd(c.seed, 9));
    let expr = id === 'S11' ? (f >= F.vivo - 2 ? 'eureka' : 'dance') : id[0] === 'H' ? 'tired' : c.expr;
    if (id === 'S12' && f >= F.parou - 2) { expr = rnd(c.seed, 4) < 0.5 ? 'relief' : 'dazed'; opts.legs = { crouch: 0.5 * stop }; opts.tilt = (rnd(c.seed, 5) - 0.5) * 10 * stop; }
    personCard(c.id, c.o, cx, cz, { ...opts, expr, sweat: expr === 'tired' ? 1 : 0, t: q(t, 6), facing: c.x < 0 ? 1 : -1 }, { res: 'lo', y });
  });
  // ---- heroína ----
  if (id === 'S1' || id === 'S2') {
    const tired = id === 'S2', { d, opts } = dancer(f, 3, tired ? 0.85 : 1, tired ? 1 : 0);
    personCard('hero', K.HEROINE, HERO_A[0], HERO_A[1], { ...opts, expr: tired ? 'tired' : 'frantic', sweat: tired ? 1 : 0, t, look: tired ? 0 : 0.4 }, { res: 'hi', y: d.hop * (tired ? 0.6 : 1) });
  }
  if (['S4', 'S5', 'S10', 'S11', 'S12'].includes(id)) {
    const out = id === 'S4' ? easeOut(seg(f, F.saiu - 4, F.dançou - 2)) : 1, z = lerp(-13.9, HERO_B[1], out);
    const dancing = id !== 'S4' || f >= F.dançou - 3, ramp = id === 'S4' ? smooth(seg(f, F.dançou - 3, F.dançou + 6)) : 1;
    const stop = id === 'S12' ? smooth(seg(f, F.parou - 4, F.parou + 4)) : 0;
    const { d, opts } = dancer(f, 3, dancing ? ramp * (1 - stop) : 0, 0);
    const tired = id === 'S5' || (id === 'S4' && cyc > 0.5);
    const expr = stop > 0.5 ? 'relief' : !dancing ? 'neutral' : f < F.sozinha ? 'frantic' : tired ? 'tired' : 'nervous';
    personCard('hero', K.HEROINE, HERO_B[0], z, { ...opts, expr, sweat: tired ? 1 : 0, t, look: f < F.sozinha && f > F.dançou ? 0.6 : 0 }, { res: 'hi', y: dancing ? d.hop : 0 });
  }
  if (id === 'S4' && f >= F.por - 2) [[-4.2, F.por], [10.2, F.por + 8], [-0.9, F.por + 15]].forEach(([x, f0], i) => {
    if (f < f0) return;
    const up = backOut(seg(f, f0, f0 + 6));
    placeCard({ id: 'peek' + i, x: x + (1 - up) * 0.5, z: -13.8, y: 0, s: 1, w: 360, h: 600, key: `peek${i}|${blinkAt(f, 40 + i)}`, blob: true,
      draw: (g) => K.person(new K.Pen(g), i === 1 ? K.WOMAN(5) : K.PEASANT(i + 6), { expr: 'shock', seed: 40 + i, arms: [{ a: 10, e: 8 }, { a: 30, e: 120, front: true }], headTilt: 6, blink: blinkAt(f, 40 + i), light: LIGHT_ANG }) });
  });
  // ---- trio: avental, touca, vassoura ----
  if (id === 'S6' || id === 'S7') [[K.BAKER, -3.0, -1.2, 61, 2, F.avental], [K.COIF_LADY, -1.2, -1.5, 62, 1, F.touca], [K.SWEEPER, 0.8, -1.1, 63, 3, F.vassoura]].forEach(([o, x, z, seed, style, fw], i) => {
    const { d, opts } = dancer(f, seed, 1, style);
    let o2 = { ...opts, expr: ['dance', 'laugh', 'grin'][i], t, seed };
    if (i === 2) { const sw = Math.sin(t * 6.283 * 1.1);
      o2 = { ...o2, arms: [{ a: 50, e: 55, front: true }, { a: 35 + 8 * sw, e: 70, front: true }], prop: { kind: 'broom', side: 1, ang: -20 + 14 * sw }, tilt: 8 * sw, headTilt: -6 * sw, expr: f > F.vassoura ? 'smile_closed' : 'grin' }; }
    const pop = id === 'S6' ? 1 + 0.08 * Math.exp(-Math.max(0, f - fw) / 5) * (f >= fw ? 1 : 0) : 1;
    personCard('trio' + i, o, x, z, o2, { res: id === 'S6' ? 'hi' : 'mid', y: d.hop, s: pop });
  });
  // ---- "Alguns, até cair de cansaço": tomba de lado, quica e fica vendo estrelas ----
  if (id === 'SF') {
    const p = seg(f, F.cair - 3, F.cair + 9), fall = p <= 0 ? 0 : 1 - Math.exp(-5 * p) * Math.cos(7 * p) * (1 - p) - (1 - p) * 0;
    const roll = 1.45 * Math.min(1.06, fall);
    const { d, opts } = dancer(f, 70, p > 0 ? 0 : 0.75, 1);
    const o = K.PEASANT(9);
    personCard('faller', o, FALLER[0], FALLER[1], p > 0 ? { expr: 'dazed', arms: [{ a: 150, e: 10 }, { a: 140, e: 20 }], legs: { l: 0.2, r: 0.1 }, seed: 70 } : { ...opts, expr: 'tired', sweat: 1, t }, { res: 'hi', roll, y: p > 0 ? 0.3 * Math.sin(Math.min(1.45, Math.abs(roll))) : d.hop });
    if (f >= F.cair + 6) { // estrelas girando na cabeça (no plano do cartão)
      const yaw = Math.atan2(CAMP[0] - FALLER[0], CAMP[2] - FALLER[1]), h = 1.5, lx = -Math.sin(roll) * h, ly = Math.cos(roll) * h;
      fxCard('stars', FALLER[0] + Math.cos(yaw) * lx, ly + 0.55, FALLER[1] - Math.sin(yaw) * lx, 0.55, `st|${q(t, 15)}`,
        (g) => { g.translate(90, 350); g.scale(1.0, 0.6); K.fxStars(new K.Pen(g), (t * 1.3) % 1); });
    }
  }
  // ---- hipótese: ninguém sabe (dar de ombros), fome (barraca vazia), medo (estátua do santo) ----
  if (id === 'H1') SHRUG.forEach(([x, z], i) => {
    const sh = spring(seg(f, F.H1 + 3 + i * 3, F.H1 + 14 + i * 3), 9, 5);
    personCard('shrug' + i, i ? K.WOMAN(7) : K.PEASANT(3), x, z, { expr: 'think', arms: [{ a: lerp(10, 62, sh), e: lerp(6, 75, sh) }, { a: lerp(10, 62, sh), e: lerp(6, 75, sh) }],
      headTilt: (i ? -6 : 6) * sh, look: i ? -0.6 : 0.6, seed: 30 + i, blink: blinkAt(f, 30 + i), facing: i ? -1 : 1 }, { res: 'hi', y: 0.03 * sh * Math.sin(f * 0.4 + i) });
    const qp = backOut(seg(f, F.causa - 4 + i * 4, F.causa + 4 + i * 4));
    if (qp > 0) fxCard('q' + i, x, 2.05 + 0.06 * Math.sin(f * 0.25 + i), z, 0.42 * qp, `q${i}`, (g) => {
      g.font = 'bold 420px Georgia, serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = K.INK; g.strokeText('?', 300, 700); g.fillStyle = i ? '#ffd84a' : '#ffffff'; g.fillText('?', 300, 700); });
  });
  if (id === 'H2') personCard('baker2', K.BAKER, 11.4, 4.0, { expr: 'nervous', arms: [{ a: 55, e: 80 }, { a: 55, e: 80 }], headTilt: -5, seed: 61, blink: blinkAt(f, 61), facing: -1 }, { res: 'hi', y: 0.02 * Math.sin(f * 0.3) });
  if (id === 'H3') {
    const [sx, sy, sz] = WORLD.statue;
    personCard('statue', STONE, sx, sz, { expr: 'stern', arms: [{ a: 10, e: 8 }, { a: 140, e: 25 }], seed: 9, light: LIGHT_ANG }, { res: 'hi', y: sy, s: 1.25, blob: false });
    [[-12.5, 6.3, 0], [-10.3, 6.4, 1]].forEach(([x, z, i]) => personCard('scared' + i, i ? K.WOMAN(2) : K.PEASANT(5), x, z,
      { expr: 'shock', arms: [{ a: 30, e: 110, front: true }, { a: 25, e: 115, front: true }], look: i ? -0.7 : 0.7, headTilt: i ? 5 : -5, seed: 50 + i, blink: 0, facing: i ? -1 : 1 },
      { res: 'mid', y: 0.02 * Math.abs(Math.sin(f * 1.7 + i)) }));
  }
  // ---- médicos ----
  if (id === 'S7' || id === 'S8' || id === 'S9') {
    const pat = dancer(f, 77, 0.8, 1);
    personCard('patient', K.PEASANT(13), 2.95, 0.7, { ...pat.opts, expr: 'tired', sweat: 1, t, facing: -1 }, { res: 'mid', y: pat.d.hop });
    let o0;
    if (id === 'S7') {
      const turn = f >= F.certeza - 2;
      o0 = { expr: turn ? 'stern' : 'squint', arms: [{ a: 10, e: 8 }, { a: turn ? 18 : 55, e: turn ? 10 : 95, front: true }], prop: turn ? null : { kind: 'magnifier', side: 1, ang: 40 }, facing: turn ? 0 : 1, look: turn ? 0 : 0.6, tilt: turn ? 0 : 6, seed: 5, blink: blinkAt(f, 5) };
    } else {
      const thinking = f < F.mais - 1, dancing = f >= F.danca0 - 2;
      if (thinking) o0 = { expr: 'think', arms: [{ a: 12, e: 6 }, { a: 28, e: 128, front: true }], headTilt: 4 * Math.sin(t * 2), look: -0.5, seed: 5, blink: blinkAt(f, 5) };
      else if (!dancing) { const e = spring(seg(f, F.mais - 1, F.mais + 10), 10, 5); o0 = { expr: 'eureka', arms: [{ a: 12, e: 6 }, { a: lerp(28, 145, e), e: lerp(128, 8, e) }], tilt: -3 * e, seed: 5 }; }
      else { const dd = dancer(f, 5, smooth(seg(f, F.danca0 - 2, F.danca0 + 8)), 0); o0 = { ...dd.opts, expr: 'dance', seed: 5 }; }
    }
    personCard('doc0', K.DOCTOR(0), id === 'S9' ? 2.3 : 2.0, 0.9, { ...o0, t }, { res: 'hi' });
    const heat = id === 'S8' ? seg(f, F.sangue, F.demais) : id === 'S9' ? 1 : 0;
    personCard('doc1', K.DOCTOR(1), 0.95, 1.35, { expr: id === 'S7' && f >= F.certeza - 2 ? 'stern' : 'smile', arms: [{ a: 32, e: 118, front: true }, { a: 10, e: 8 }], prop: { kind: 'flask', side: -1, heat: heat ? t : 0 }, seed: 6, blink: blinkAt(f, 6), facing: 1, t }, { res: 'hi' });
    if (id === 'S8') {
      const pop = seg(f, F.demais - 1, F.demais + 14);
      placeCard({ id: 'insert', x: 1.38, z: 2.55, y: 0.62, s: 0.42, w: 1200, h: 2000, key: `ins|${q(heat, 30)}|${q(t, 30)}|${q(pop, 30)}`, blob: false, draw: (g) => K.flaskInsert(new K.Pen(g), heat, t, pop) });
      if (pop > 0) placeCard({ id: 'burst', x: 1.38, z: 2.5, y: 1.5, s: 0.35, w: 500, h: 500, key: `b|${q(pop, 20)}`, blob: false, draw: (g) => { g.scale(600 / 500, 1000 / 500); K.fxBurst(new K.Pen(g), Math.min(1, 0.5 + pop * 1.2), '#ffe27a'); } });
    }
  }
  // ---- palco: carpinteiros, músicos, notas; setembro e a proibição ----
  if (['S10', 'S11', 'S12', 'S13'].includes(id)) {
    if (id === 'S10') [[-8.6, -7.3, 0], [-4.7, -7.1, 1]].forEach(([x, z, i]) => {
      if (f < F.músicos - 8) { const ph = ((f + i * 5) % 12) / 12, strike = ph < 0.25 ? ph / 0.25 : 1 - (ph - 0.25) / 0.75;
        personCard('carp' + i, K.CARPENTER(i), x, z, { expr: 'stern', arms: [{ a: 10, e: 8 }, { a: 150 - 95 * strike, e: 20 }], prop: { kind: 'hammer', side: 1, ang: -40 + 120 * strike }, tilt: 4 * strike, seed: 80 + i, blink: blinkAt(f, 80 + i) }, { res: 'mid' });
      } else { const { d, opts } = dancer(f, 80 + i, smooth(seg(f, F.músicos - 8, F.músicos + 2)), i); personCard('carp' + i, K.CARPENTER(i), x, z, { ...opts, expr: 'grin' }, { res: 'mid', y: d.hop }); }
    });
    [['lute', -7.65], ['drum', -6.5], ['flute', -5.35]].forEach(([instr, x], i) => {
      const f0 = F.músicos - 6 + i * 3, j = id === 'S10' ? seg(f, f0, f0 + 10) : 1;
      const y = lerp(0, 1.12, smooth(j)) + 0.9 * Math.sin(Math.PI * j), zz = lerp(-6.4, -10.2, smooth(j)), xx = lerp(x + 3.4 + 0.15 * i, x, smooth(j));
      const waiting = id === 'S10' && f < f0;
      const stop = waiting || (id === 'S11' && f < F.banda - 6) || (id === 'S12' && f >= F.parou - 3) || id === 'S13';
      const play = stop ? 0 : 1, tt = stop ? (waiting ? 0.37 * i : 0.2 * i) : t;
      const bob = play * 0.03 * Math.abs(Math.sin(tt * 6.283 * 1.2 + i));
      const final = id === 'S11' && f >= F.vivo - 2 ? 0.4 * Math.sin(Math.PI * seg(f, F.vivo - 2, F.vivo + 9)) : 0;
      const expr = final > 0 ? 'eureka' : waiting ? 'smile' : id === 'S13' ? 'tired' : stop ? 'nervous' : ['grin', 'stern', 'whistle'][i];
      personCard('mus' + i, K.MUSICIAN(i), xx, zz, { instr, t: tt * play, expr, seed: 90 + i, blink: blinkAt(f, 90 + i), tilt: play * 4 * Math.sin(tt * 7 + i) + (id === 'S13' ? 6 * (i - 1) : 0), headTilt: id === 'S13' ? 8 : 0,
        legs: { l: play * Math.max(0, Math.sin(tt * 7.5 + i)) * 0.35 } }, { res: 'hi', y: y + bob + final });
    });
    const playing = id === 'S10' ? f >= F.músicos + 4 : id === 'S11' ? f >= F.banda - 6 : id === 'S12';
    const n0 = id === 'S10' ? F.músicos + 4 : id === 'S11' ? F.banda - 6 : F.S12 - 60;
    if (playing) for (let n = 0; n < 7; n++) {
      const age = T(f - n0), ph = (age * 0.55 - n / 7 + 10) % 1, x = -8.6 + n * 0.75 + 0.4 * Math.sin(ph * 6 + n), y = 2.6 + ph * 3.2;
      if (age < n * 0.18) continue;
      if (id === 'S12') { const cyc = Math.floor(age * 0.55 - n / 7 + 10), born = n0 + 30 * (cyc - 10 + n / 7) / 0.55; if (born > F.parou - 3) continue; } // a música parou: as notas terminam de subir e não nascem mais
      placeCard({ id: 'note' + n, x, z: -9.9, y, s: 0.22, w: 260, h: 433, key: `note${n % 2}|${n % 3}`, blob: false,
        draw: (g) => { g.translate(130, 300); g.scale(1.6, 1); K.fxNote(new K.Pen(g), n % 2, ['#1f2a44', '#c9373a', '#2f6a9a'][n % 3]); } });
    }
    if (id === 'S11' && f >= F.vivo - 1) { const p = seg(f, F.vivo - 1, F.vivo + 16);
      placeCard({ id: 'burst2', x: -6.5, z: -10.0, y: 2.6, s: 1.5, w: 500, h: 500, key: `b2|${q(p, 20)}`, blob: false, draw: (g) => { g.scale(600 / 500, 1000 / 500); K.fxBurst(new K.Pen(g), 0.5 + 0.5 * p, '#ffe27a', 12); } }); }
    if (id === 'S13') { // pregoeiro prega a placa "música proibida" (sem texto: nota musical riscada)
      const ph = Math.max(0, Math.min(3, (f - F.proibiu + 8) / 9)), k3 = ph % 1, strike = f < F.proibiu - 8 || ph >= 3 ? 0 : (k3 < 0.3 ? k3 / 0.3 : 1 - (k3 - 0.3) / 0.7);
      personCard('crier', { ...K.CARPENTER(1), jacket: '#7a2430', hat: 'feather', beret: '#2b211b', feather: '#e8c45a', apron: null }, -6.65, -7.7,
        { expr: 'stern', arms: [{ a: 60, e: 40, front: true }, { a: 150 - 95 * strike, e: 20 }], prop: { kind: 'hammer', side: 1, ang: -40 + 120 * strike }, tilt: 4 * strike, seed: 85, blink: blinkAt(f, 85), facing: -1 }, { res: 'hi' });
      placeCard({ id: 'sign', x: -5.75, z: -8.33, y: 0.05, s: 0.5, w: 700, h: 1166, key: 'sign', blob: false, draw: (g) => {
        const p = new K.Pen(g); g.translate(0, 300); g.scale(600 / 700, 1);
        p.poly([[30, 30], [670, 30], [670, 500], [30, 500]], '#f1e4c4', 14);
        for (const [x, y] of [[60, 60], [640, 60], [60, 470], [640, 470]]) p.dot(x, y, 12, '#3a3030');
        g.save(); g.translate(170, 110); g.scale(1.6, 1.6); K.fxNote(new K.Pen(g), 1, '#1f2a44'); g.restore();
        for (const [a, b] of [[[110, 90], [590, 440]], [[590, 90], [110, 440]]]) { p.stroke([a, b], 58, '#ffffff'); p.stroke([a, b], 42, '#d42f2f'); }
      } });
    }
  }
  // ---- setembro: folhas de outono caindo ----
  if (id === 'S12') for (let n = 0; n < 16; n++) {
    const ph = (T(f - F.S12) * (0.35 + 0.15 * rnd(n, 1)) + rnd(n, 2)) % 1, x = -8 + 16 * rnd(n, 3) + 1.2 * Math.sin(ph * 9 + n), z = -9 + 14 * rnd(n, 4), y = 9 - ph * 9;
    fxCard('leaf' + n, x, y, z, 0.35, `leaf${n % 3}`, (g) => { const p = new K.Pen(g);
      p.ell(300, 500, 120, 200, ['#e2702c', '#c9373a', '#e8b33a'][n % 3], 14); p.stroke([[300, 330], [300, 690]], 10); }, ph * 12 + n);
  }
  // ---- a carroça leva os dançarinos ao santuário ----
  if (id === 'S14' && cartP !== undefined) {
    const P = cartAt(cartP), fwd = [Math.sin(P.yaw), Math.cos(P.yaw)];
    [[K.HEROINE, -0.35, 0.3], [K.WOMAN(4), 0.35, -0.2], [K.PEASANT(9), 0, -0.75]].forEach(([o, sx, sz], i) => {
      const { d, opts } = dancer(f, 200 + i, 0.45, i);
      personCard('cart' + i, o, P.x + sx * Math.cos(P.yaw) + sz * fwd[0], P.z - sx * Math.sin(P.yaw) + sz * fwd[1], { ...opts, expr: 'tired', sweat: 1, t, seed: 200 + i }, { res: 'mid', y: P.y + 0.82 + d.hop * 0.5, blob: false });
    });
    const g = cartAt(Math.min(0.999, cartP + 0.12)), wph = T(f) * 4;
    personCard('guard', { ...K.PEASANT(2), jacket: '#3d5f8a', hat: 'hood', hood: '#2f4a6a' }, g.x, g.z, { expr: 'stern', arms: [{ a: 20 + 15 * Math.sin(wph * 6.28), e: 10 }, { a: 35, e: 40, front: true }], legs: { l: Math.max(0, Math.sin(wph * 6.28)) * 0.35, r: Math.max(0, -Math.sin(wph * 6.28)) * 0.35 }, seed: 210, blink: blinkAt(f, 210) }, { res: 'mid', y: g.y });
  }
  // ---- CTA: a heroína convida (ou desafia) o espectador ----
  if (id === 'S15') {
    const danceK = f < F.fugia - 4 ? smooth(seg(f, F.entrava - 4, F.entrava + 4)) : 1 - smooth(seg(f, F.fugia - 4, F.fugia + 4));
    const { d, opts } = dancer(f, 3, danceK, 0);
    const offer = smooth(seg(f, F.fugia - 4, F.fugia + 6));
    const o2 = offer > 0.01 ? { ...opts, arms: [{ a: lerp(opts.arms[0].a, 12, offer), e: lerp(opts.arms[0].e, 8, offer) }, { a: lerp(opts.arms[1].a, 78, offer), e: lerp(opts.arms[1].e, -12, offer), front: true }], tilt: lerp(opts.tilt, -4, offer), headTilt: lerp(opts.headTilt, 7, offer) } : opts;
    personCard('hero', K.HEROINE, HERO_A[0], HERO_A[1], { ...o2, expr: f < F.entrava - 2 ? 'smile' : offer > 0.5 ? 'proud' : 'dance', t, look: 0 }, { res: 'hi', y: d.hop });
  }
};
