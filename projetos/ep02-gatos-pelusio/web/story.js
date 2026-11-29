// story.js — EP02 "O Exército Que Venceu Com Gatos" (≈46 s). Tudo é função pura do quadro f (30 fps).
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, mixLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1382;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, n = 0) => { const h = WD.filter((x) => norm(x.w) === w); if (!h.length) throw new Error('palavra não achada: ' + w); return h[Math.min(n, h.length - 1)].f; };
let F = {};
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  for (const w of ['usando', 'quinhentos', 'exército', 'chega', 'porta', 'amavam', 'muito', 'morto', 'múmia', 'quando', 'casa', 'morria', 'família', 'raspava', 'sobrancelhas', 'luto',
    'rei', 'viu', 'ponto', 'fraco', 'mandou', 'pintar', 'deusagata', 'escudos', 'pôs', 'verdade', 'tropas', 'arqueiros', 'travaram', 'ninguém', 'coragem', 'atirar', 'resultado',
    'caiu', 'virou', 'pérsia', 'detalhe', 'contou', 'escreveu', 'setecentos', 'persas', 'venceriam', 'jeito', 'ou', 'levaram', 'fama', 'sem', 'mexer', 'pata', 'comente', 'perderia', 'guerra']) F[w] = at(w);
  F.gatos0 = at('gatos', 0); F.egito0 = at('egito', 0); F.pelusio0 = at('pelúsio', 0); F.pelusio1 = at('pelúsio', 1); F.so0 = at('só', 0); F.so1 = at('só', 1); F.gato0 = at('gato', 0); F.gato2 = at('gato', 2);
  const S = [['A1', 0], ['A2', F.egito0 - 2], ['A3', F.exército - 4], ['A4', F.so0 - 2], ['A5', F.gato0 - 2], ['A6', F.quando - 7], ['A7', F.rei - 6], ['A8', F.mandou - 2],
    ['A9', F.pôs - 13], ['A10', F.arqueiros - 6], ['A11', F.ninguém - 2], ['A11b', F.atirar - 4], ['A12', F.resultado - 2], ['A13', F.so1 - 2], ['A14', F.persas - 9], ['A15', F.ou - 2], ['A16', F.comente - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld(); makeArmy();
  for (const sh of SHOTS) { const hid = new Set(); HIDE.set(sh.id, hid);
    for (let f = sh.a; f < Math.min(sh.b, FRAMES); f += 2) { CAMP = camFor(f, sh).pos; SUBJ = SUBJECT[sh.id]?.(f) || null; for (const s of ARMY) { if (sh.id === 'A1' && s.id === 's4') continue; const p = soldierPos(f, sh, s); if (p && blocks(p[0], p[1])) hid.add(s.id); } } }
  window.F = F;
};
let SHOTS = [];
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1;

// ---------------- elenco ----------------
let ARMY = [];
const makeArmy = () => { let i = 0; for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) { const x = -5.6 + c * 1.4 + (r % 2) * 0.7 + (rnd(i, 1) - 0.5) * 0.3;
  ARMY.push({ id: 's' + i, x, z0: r * 1.55 + (rnd(i, 2) - 0.5) * 0.3, row: r, v: i % 4, seed: 400 + i, fur: K.CAT_FURS[i % K.CAT_FURS.length] }); i++; } };
/** onde cada soldado está no quadro f (null = não aparece nesta tomada) */
const soldierPos = (f, s, sd) => {
  const t = T(f - s.a);
  if (s.id === 'A1') return [sd.x, 2 + sd.z0 - 0.25 * t];
  if (s.id === 'A3') { const i = +sd.id.slice(1); return i >= 27 ? null : [1.2 + ((i % 3) - 1) * 1.15, 4 + Math.floor(i / 3) * 1.35 - 1.1 * t]; } // coluna de 3 marchando para o portão
  if (s.id === 'A9' || s.id === 'A11b') return [sd.x, -9.5 + sd.z0];
  if (s.id === 'A12') return [sd.x, -6 + sd.z0 - (f > F.virou - 6 ? 1.2 * T(f - F.virou + 6) : 0)];
  if (s.id === 'A14') return [sd.x * 1.5, -4 + sd.z0 * 1.6];
  return null;
};
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'mid', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const catCard = (id, fur, x, z, opts, extra = {}) => {
  const res = extra.res || 'mid', [w, h] = res === 'hi' ? [600, 1000] : res === 'lo' ? [180, 300] : [360, 600];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 0.26, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `cat|${fur.fur}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 12) : v))}`, draw: (g) => K.cat(new K.Pen(g), fur, opts) });
};
const fx = (id, x, y, z, s, key, draw, roll = 0) => placeCard({ id, x, y, z, s, w: 300, h: 500, key, blob: false, roll, draw });
const walkLegs = (t, sp = 1.6) => { const w = Math.sin(t * sp * 6.283); return { legs: { l: Math.max(0, w) * 0.32, r: Math.max(0, -w) * 0.32 }, bob: 0.025 * Math.abs(w) }; };
/** ponto 'na frente' de um cartão (na direção da câmera), para o gato no colo do soldado */
const front = (x, z, d) => { const vx = CAMP[0] - x, vz = CAMP[2] - z, L = Math.hypot(vx, vz) || 1; return [x + vx / L * d, z + vz / L * d]; };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'A1': return camFromKeys([k(0, [0.3, 1.36, -0.35], [0.0, 1.22, 2.0], 38), k(F.gatos0 + 4, [0.5, 1.6, -1.2], [0.0, 1.2, 2.2], 40, 1.5), k(E, [4.5, 5.2, -6.5], [0.0, 1.0, 5.0], 42, 2.5)], f);
    case 'A2': return camFromKeys([k(s.a, [-15, 6.5, 26], [2, 6.5, -20], 44), k(E, [-7, 5.5, 21], [2, 6.0, -20], 43)], f);
    case 'A3': return camFromKeys([k(s.a, [3.2, 3.4, 26], [0.6, 2.2, -14], 42), k(F.pelusio0 + 6, [3.6, 3.8, 21], [0.4, 3.0, -16], 42), k(F.porta + 4, [5.5, 3.8, 8], [0, 2.8, -18.5], 40), k(E, [4.8, 3.7, 5], [0, 2.8, -18.5], 39)], f);
    case 'A4': return camFromKeys([k(s.a, [69.95, 1.55, 8.8], [69.95, 0.95, 2.5], 42), k(F.muito, [69.95, 1.4, 7.4], [69.9, 0.8, 2.6], 41), k(E, [69.95, 1.35, 7.0], [69.9, 0.75, 2.6], 41, 1.5)], f);
    case 'A5': return camFromKeys([k(s.a, [-70.9, 1.5, 1.7], [-70.45, 1.25, -1.6], 42), k(E, [-70.0, 1.45, 1.3], [-70.35, 1.25, -1.6], 40)], f);
    case 'A6': return camFromKeys([k(s.a, [70.55, 1.62, 4.0], [70.6, 1.58, 2.2], 38), k(F.sobrancelhas + 6, [70.55, 1.6, 3.85], [70.6, 1.58, 2.2], 38), k(F.luto - 4, [70.3, 1.6, 5.8], [70.4, 1.35, 1.8], 41), k(E, [70.25, 1.6, 6.0], [70.4, 1.35, 1.8], 41, -2)], f);
    case 'A7': return camFromKeys([k(s.a, [30.6, 1.6, 26.4], [30.0, 1.1, 21.5], 42), k(F.ponto, [30.4, 1.6, 25.4], [30.0, 1.25, 21.5], 41), k(E, [30.3, 1.62, 25.0], [30.0, 1.35, 21.5], 40, 3)], f, { kicks: [[F.fraco, 0.8]] });
    case 'A8': return camFromKeys([k(s.a, [21.4, 1.4, 21.0], [21.3, 1.15, 18.9], 40), k(F.escudos - 2, [21.4, 1.45, 21.4], [21.3, 1.15, 18.9], 40), k(E, [21.3, 1.7, 23.6], [21.3, 1.1, 18.9], 42)], f);
    case 'A9': return camFromKeys([k(s.a, [-4.2, 1.25, -14.2], [-1.5, 0.9, -9.0], 42), k(F.verdade, [0.0, 1.15, -13.6], [0.4, 0.7, -9.5], 40), k(E, [3.4, 1.25, -14.2], [2.0, 0.9, -9.0], 42)], f);
    case 'A10': return camFromKeys([k(s.a, [10.4, 6.9, -12.6], [10.3, 8.0, -19.0], 42), k(F.travaram + 2, [10.4, 7.2, -13.6], [10.3, 8.1, -19.0], 40, -2), k(E, [10.4, 7.25, -13.9], [10.3, 8.1, -19.0], 40, -3)], f, { kicks: [[F.travaram, 0.7]] });
    case 'A11': return camFromKeys([k(s.a, [10.6, 8.55, -16.5], [10.6, 8.45, -18.95], 38), k(E, [10.6, 8.5, -16.8], [10.6, 8.4, -18.95], 37)], f);
    case 'A11b': return camFromKeys([k(s.a, [0.35, 0.55, -12.6], [0.0, 0.42, -10.6], 40), k(E, [0.32, 0.52, -12.2], [0.0, 0.4, -10.6], 39)], f);
    case 'A12': return camFromKeys([k(s.a, [9, 3.4, 5], [0, 3.0, -18], 42), k(F.caiu + 6, [7, 3.2, 1.5], [0, 2.6, -18], 42), k(F.pérsia - 8, [6, 4.0, -2], [3.0, 8.0, -18.5], 42), k(E, [5.5, 4.4, -3], [3.6, 10.0, -18.5], 41, 1.5)], f);
    case 'A13': return camFromKeys([k(s.a, [70.5, 1.55, 44.6], [70.7, 1.25, 40.6], 40), k(F.setecentos, [70.6, 1.45, 43.6], [70.8, 1.2, 40.6], 39), k(E, [70.6, 1.45, 43.2], [70.8, 1.2, 40.6], 39, 2)], f);
    case 'A14': return camFromKeys([k(s.a, [-9, 3, 22], [0, 0.5, -4], 42), k(E, [-13, 15, 32], [0, -1.0, -6], 44, 2)], f);
    case 'A15': return camFromKeys([k(s.a, [1.8, 2.3, -6.6], [0, 1.8, -13.8], 40), k(F.fama, [1.2, 2.15, -8.3], [0, 1.75, -13.8], 40), k(E, [0.7, 2.05, -9.6], [0, 1.75, -13.8], 39, 2)], f, { kicks: [[F.pata, 0.5]] });
    default: return camFromKeys([k(s.a, [0.25, 0.62, 2.3], [0.0, 0.48, 0.0], 40), k(F.gato2, [0.2, 0.58, 1.9], [0.0, 0.48, 0.0], 39), k(FRAMES + 10, [0.15, 0.6, 1.5], [0.0, 0.5, 0.0], 38, -2)], f);
  }
};
const LIGHT = { A1: 'desert', A2: 'desert', A3: 'desert', A4: 'desert', A5: 'tomb', A6: 'golden', A7: 'desert', A8: 'desert', A9: 'desert', A10: 'desert', A11: 'desert', A11b: 'desert',
  A12: 'golden', A13: 'dusk', A14: 'golden', A15: 'desert', A16: 'desert' };
const DOF = { A1: 11, A2: 0, A3: 0, A4: 9, A5: 10, A6: 12, A7: 10, A8: 9, A9: 9, A10: 6, A11: 12, A11b: 13, A12: 0, A13: 9, A14: 0, A15: 8, A16: 13 };
const CENTER = { A4: [70, 2], A6: [70, 2], A5: [-70, -1], A7: [28, 18], A8: [22, 19], A13: [70, 40], A2: [0, -10], A3: [6, 0], A14: [0, 0], A16: [0, -4] };
const SUBJECT = { A1: () => [0, 1.2, 2], A4: () => [69.9, 0.6, 2.6], A9: () => [0.4, 0.7, -9.5], A11b: () => [0, 0.4, -10.6], A15: () => [0, 1.8, -13.8], A16: () => [0, 0.45, 0] };

// ---------------- quadro ----------------
let SUBJ = null, CAMP = [0, 0, 0]; const HIDE = new Map();
const blocks = (x, z) => {
  if (Math.hypot(x - CAMP[0], z - CAMP[2]) < 1.6 && CAMP[1] < 4) return true;
  if (!SUBJ || CAMP[1] > 6) return false;
  const vx = SUBJ[0] - CAMP[0], vz = SUBJ[2] - CAMP[2], L = Math.hypot(vx, vz), t = ((x - CAMP[0]) * vx + (z - CAMP[2]) * vz) / L;
  if (t < 0 || t > L - 0.7) return false;
  return Math.abs((x - CAMP[0]) * vz - (z - CAMP[2]) * vx) / L < 0.7 + 0.1 * t;
};
export const frame = (f) => {
  const s = shotAt(f);
  applyLight(LIGHTS[LIGHT[s.id]], CENTER[s.id] || [0, -8]);
  worldAt(f, { gate: s.id === 'A12' ? seg(f, F.caiu - 4, F.caiu + 14) : ['A14', 'A15'].includes(s.id) ? 1 : 0, pflag: s.id === 'A12' ? smooth(seg(f, F.pérsia - 12, F.pérsia + 6)) : s.id === 'A15' ? 1 : 0, dais: s.id === 'A15' });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[s.id]; const sj = SUBJECT[s.id]?.(f) || [c.look[0], c.look[1], c.look[2]]; post.focus = Math.hypot(c.pos[0] - sj[0], c.pos[1] - sj[1], c.pos[2] - sj[2]);
  post.flash = [SHOTS[1].a, SHOTS.find((x) => x.id === 'A13').a].reduce((m, a, i) => Math.max(m, f >= a ? Math.max(0, 1 - (f - a) / 6) * [1, 0.7][i] : 0), 0);
  post.vignette = s.id === 'A5' || s.id === 'A13' ? 0.34 : 0.22;
  beginCards(); CAMP = c.pos; SUBJ = SUBJECT[s.id]?.(f) || null; cast(f, s); endCards();
};

const cast = (f, s) => {
  const id = s.id, t = T(f);
  // ---- exército persa ----
  for (const sd of ARMY) {
    const p = soldierPos(f, s, sd); if (!p || HIDE.get(id).has(sd.id)) continue;
    const marching = id === 'A1' || id === 'A3' || (id === 'A12' && f > F.virou - 6);
    const wl = walkLegs(t + sd.seed * 0.13, marching ? 1.6 : 0);
    const withCat = id === 'A1' || id === 'A9' || id === 'A11b';
    const res = (id === 'A1' && sd.id === 's4') ? 'hi' : (sd.row < 2 ? 'mid' : 'lo');
    const opts = withCat ? { arms: [{ a: 35, e: 70, front: true }, { a: 35, e: 70, front: true }], expr: ['proud', 'smile', 'grin', 'stern'][sd.v], seed: sd.seed, blink: blinkAt(f, sd.seed), legs: marching ? wl.legs : {} }
      : { arms: [{ a: 12, e: 8 }, { a: 18, e: 20 }], prop: { kind: 'spear', side: 1, ang: 4 }, expr: id === 'A12' ? 'grin' : 'stern', seed: sd.seed, blink: blinkAt(f, sd.seed), legs: marching ? wl.legs : {} };
    card(sd.id, K.PERSIAN(sd.v), p[0], p[1], opts, { res, y: marching ? wl.bob : 0 });
    if (withCat) { const [cx, cz] = front(p[0], p[1], 0.14); const hero = id === 'A1' && sd.id === 's4';
      const pose = hero && f >= F.usando - 2 && f < F.gatos0 + 14 ? 'yawn' : 'sit';
      catCard('k' + sd.id, sd.fur, cx, cz, { pose, eyes: hero && f >= F.gatos0 + 14 ? 'lid' : 'open', tail: (t * 0.4 + rnd(sd.seed, 3)) % 1, look: 0, blink: blinkAt(f, sd.seed + 7) >= 1 ? 1 : 0 },
        { res: hero ? 'hi' : res === 'lo' ? 'lo' : 'mid', y: 0.62 + (marching ? wl.bob : 0), s: 0.25, blob: false }); }
  }
  // gatos soltos na frente das tropas (A9) e o que lambe a pata (A11b)
  if (id === 'A9' || id === 'A11b') for (let i = 0; i < 7; i++) {
    const x = -3.6 + i * 1.2 + 0.3 * Math.sin(i * 2.1), z = -10.6 - 0.4 * (i % 2), close = i === 3;
    const pose = id === 'A11b' && close ? (f > F.atirar ? 'lick' : 'sit') : (id === 'A9' && close && f >= F.verdade - 2 && f < F.verdade + 14 ? 'meow' : i % 3 === 0 ? 'lick' : 'sit');
    catCard('loose' + i, K.CAT_FURS[(i + 2) % K.CAT_FURS.length], x, z, { pose, eyes: pose === 'lick' ? 'happy' : 'open', tail: (t * 0.5 + i * 0.3) % 1, look: (i - 3) * 0.2 }, { res: close ? 'hi' : 'mid', s: 0.27 });
  }
  // ---- arqueiros egípcios na muralha ----
  if (id === 'A10' || id === 'A11') for (let i = 0; i < 12; i++) {
    const x = 7.3 + (i % 6) * 1.1 + (i >= 6 ? 100 : 0) - (i === 3 ? 0.0 : 0), frozen = f >= F.travaram - 2, lower = id === 'A11' ? smooth(seg(f, s.a + 4, F.coragem)) : 0;
    const draw = (id === 'A10' ? (frozen ? 0.85 : 0.85 * smooth(seg(f, s.a + 2 + i, s.a + 16 + i))) : 0.85) * (1 - lower);
    card('arch' + i, K.ARCHER(i % 2), x, -18.95, { expr: frozen ? (i % 3 ? 'shock' : 'nervous') : 'squint', sweat: frozen ? 1 : 0, t, prop: { kind: 'bow', side: -1, ang: lerp(0, 35, lower), heat: draw },
      arms: [{ a: lerp(80, 30, lower), e: 0, front: true }, { a: lerp(40, 20, lower), e: lerp(80, 30, lower), front: true }], seed: 500 + i, blink: frozen ? 0 : blinkAt(f, 500 + i), look: id === 'A11' ? 0.5 : 0, facing: -1 },
      { res: id === 'A11' && i === 3 ? 'hi' : 'mid', y: 7.0 });
  }
  // ---- família egípcia e o gato mimado ----
  if (id === 'A4') {
    const love = f >= F.muito - 2, [cx, cy, cz] = WORLD.cushion;
    catCard('pet', K.CAT_FURS[0], cx, cz, { pose: 'loaf', eyes: love ? 'happy' : 'lid', tail: (t * 0.5) % 1, crown: love }, { res: 'hi', y: cy, s: 0.4 });
    card('mom', K.EGY_WOMAN(1), 69.0, 2.05, { expr: 'smile_closed', arms: [{ a: 40, e: 60, front: true }, { a: 25, e: 40 }], seed: 21, blink: blinkAt(f, 21), facing: 1 }, { res: 'hi' });
    const fan = Math.sin(t * 7);
    card('dad', K.EGYPTIAN(0), 70.85, 2.15, { expr: 'smile', prop: { kind: 'fan', side: -1, ang: -10 + 18 * fan }, arms: [{ a: 50 + 10 * fan, e: 60, front: true }, { a: 10, e: 8 }], seed: 22, blink: blinkAt(f, 22), facing: -1 }, { res: 'hi' });
    card('kid', K.EGY_KID(2), 69.35, 3.05, { expr: 'laugh', arms: [{ a: 60, e: 60, front: true }, { a: 60, e: 60, front: true }], seed: 23, headTilt: 6 * Math.sin(t * 3) }, { res: 'hi' });
    if (love) for (let i = 0; i < 4; i++) { const ph = seg(f, F.muito - 2 + i * 3, F.muito + 22 + i * 3); if (ph <= 0) continue;
      fx('heart' + i, cx - 0.4 + i * 0.27, cy + 0.5 + ph * 0.8, cz + 0.05, 0.16 * backOut(Math.min(1, ph * 3)), 'heart', (g) => { const p = new K.Pen(g); g.translate(300, 520);
        p.poly(Array.from({ length: 40 }, (_, k) => { const a = k / 40 * Math.PI * 2; return [160 * Math.pow(Math.sin(a), 3), -(130 * Math.cos(a) - 50 * Math.cos(2 * a) - 20 * Math.cos(3 * a) - 10 * Math.cos(4 * a))]; }), '#e2453c', 14); }); }
  }
  // ---- múmias de gato ----
  if (id === 'A5') WORLD.mummies.forEach(([x, y, z], i) => catCard('mum' + i, K.CAT_FURS[0], x, z, { pose: 'sit', mummy: true, look: i === 1 && f >= F.múmia - 2 ? 0.6 : 0 }, { res: 'hi', y, s: 0.3 + 0.03 * (i === 1), blob: false }));
  // ---- luto: raspando as sobrancelhas ----
  if (id === 'A6') {
    const shaved = f >= F.sobrancelhas + 2;
    card('dad2', { ...K.EGYPTIAN(1), hat: null }, 70.6, 2.2, { expr: 'tired', noBrows: shaved, tear: f >= F.luto - 6 ? (t * 0.8) % 1 : 0, arms: [{ a: 8, e: 6 }, { a: 8, e: 6 }], seed: 24, blink: blinkAt(f, 24), headTilt: -4 }, { res: 'hi' });
    if (f < F.sobrancelhas + 16) { const sw = seg(f, F.raspava - 4, F.sobrancelhas + 4), out = easeOut(seg(f, F.sobrancelhas + 4, F.sobrancelhas + 14)); // passa nas duas sobrancelhas e sai do quadro
      const x = 70.6 + lerp(-0.12, 0.12, sw) + 0.9 * out, y = 1.6 + 0.012 * Math.sin(sw * 20) - 0.4 * out;
      fx('razor', x, y - 0.3, 2.24, 0.42, 'razor', (g) => { const p = new K.Pen(g); g.translate(300, 700); g.scale(5, 5); K.PROPS.razor(p, [0, 0], 1, -70); }); }
    [[K.EGY_WOMAN(0), 69.6, 1.3, 25], [K.EGY_KID(1), 71.5, 1.4, 26]].forEach(([o, x, z, sd], i) =>
      card('fam' + i, o, x, z, { expr: 'tired', noBrows: true, tear: ((t + i * 0.3) * 0.8) % 1, seed: sd, blink: blinkAt(f, sd), arms: [{ a: 8, e: 6 }, { a: 8, e: 6 }] }, { res: 'mid' }));
    // almofada vazia (o gato se foi)
  }
  // ---- o rei persa vê o ponto fraco ----
  if (id === 'A7') {
    const idea = f >= F.ponto - 1, e = spring(seg(f, F.ponto - 1, F.ponto + 10), 10, 5), wx = lerp(29.0, 31.3, seg(f, s.a, F.fraco + 8));
    card('king', K.CAMBYSES, 30.0, 21.5, idea ? { expr: 'eureka', arms: [{ a: 12, e: 6 }, { a: lerp(30, 150, e), e: lerp(100, 10, e) }], seed: 31, tilt: -3 * e } :
      { expr: 'think', arms: [{ a: 12, e: 6 }, { a: 28, e: 128, front: true }], look: lerp(-0.8, 0.8, seg(f, s.a, F.ponto)), seed: 31, blink: blinkAt(f, 31) }, { res: 'hi' });
    catCard('walker', K.CAT_FURS[1], wx, 22.6, { pose: 'sit', tail: (t * 0.8) % 1, look: 0.6 }, { res: 'mid', s: 0.25, y: 0.02 * Math.abs(Math.sin(t * 12)) });
    if (idea) { const pp = seg(f, F.ponto - 1, F.ponto + 16); fx('spark', 30.0, 2.25, 21.55, 0.55, `sp|${q(pp, 20)}`, (g) => { g.scale(1, 0.6); K.fxBurst(new K.Pen(g), 0.5 + 0.5 * pp, '#ffe27a', 10); }); }
  }
  // ---- pintando a deusa-gata nos escudos ----
  if (id === 'A8') [[19.5, 19.0], [21.3, 18.6], [23.1, 18.9]].forEach(([x, z], i) => {
    const paint = smooth(seg(f, F.pintar - 4 + i * 8, F.escudos + i * 6));
    placeCard({ id: 'shield' + i, x, z, y: 0.1, s: 0.55, w: 420, h: 700, key: `sh|${q(paint, 6)}`, blob: false, draw: (g) => K.PROPS.shield(new K.Pen(g), [300, 560], 4.6, 0, paint) });
    const st = Math.sin(t * 9 + i), [px, pz] = [x + 0.75, z + 0.25];
    card('painter' + i, K.PERSIAN(i + 1), px, pz, { expr: paint >= 1 ? 'proud' : 'squint', prop: { kind: 'brush', side: -1, ang: -50 + 15 * st }, arms: [{ a: 70 + 8 * st, e: 40, front: true }, { a: 10, e: 8 }], seed: 40 + i, blink: blinkAt(f, 40 + i), facing: -1 }, { res: 'mid' });
  });
  // ---- a fonte: um escriba, 700 anos depois ----
  if (id === 'A13') card('scribe', K.SCRIBE, 70.3, 40.6, { expr: 'squint', prop: { kind: 'scroll', side: 1, heat: seg(f, s.a, F.persas - 9) }, arms: [{ a: 30, e: 80, front: true }, { a: 35, e: 80, front: true }], seed: 51, blink: blinkAt(f, 51), headTilt: 4 * Math.sin(t * 1.5) }, { res: 'hi' });
  // ---- egípcios poucos na muralha (A14) ----
  if (id === 'A14') for (let i = 0; i < 5; i++) card('few' + i, K.ARCHER(i % 2), -3 + i * 1.6, -18.95, { expr: 'nervous', prop: { kind: 'bow', side: -1, heat: 0 }, arms: [{ a: 30, e: 0, front: true }, { a: 20, e: 30 }], seed: 520 + i }, { res: 'lo', y: 7.0 });
  // ---- os gatos levaram a fama: gato no trono, o rei abanando ----
  if (id === 'A15') {
    const [tx, ty, tz] = WORLD.throneSeat, yawn = f >= F.mexer - 2 && f < F.pata - 2, lick = f >= F.pata - 2;
    catCard('throne', K.CAT_FURS[0], tx, tz, { pose: yawn ? 'yawn' : lick ? 'lick' : 'loaf', eyes: lick ? 'happy' : 'lid', crown: true, laurel: true, tail: (t * 0.4) % 1 }, { res: 'hi', y: ty, s: 0.62, blob: false });
    const fan = Math.sin(t * 6);
    card('king2', K.CAMBYSES, 1.05, -12.9, { expr: 'nervous', prop: { kind: 'fan', side: -1, ang: -20 + 16 * fan }, arms: [{ a: 55 + 10 * fan, e: 60, front: true }, { a: 10, e: 8 }], seed: 31, blink: blinkAt(f, 31), facing: -1 }, { res: 'hi' });
    for (let i = 0; i < 6; i++) { const x = i < 3 ? -3.4 + i * 0.7 : 2.6 + (i - 3) * 0.7, z = -10.6 - (i % 2) * 0.8, cheer = f >= F.fama - 2 ? Math.abs(Math.sin(t * 6 + i)) : 0;
      card('court' + i, K.PERSIAN(i), x, z, { expr: f >= F.fama - 2 ? 'grin' : 'smile', arms: [{ a: 20 + 140 * cheer, e: 10 }, { a: 20 + 140 * cheer, e: 10 }], seed: 600 + i, blink: blinkAt(f, 600 + i) }, { res: 'mid', y: 0.05 * cheer }); }
    if (f >= F.fama - 2) for (let n = 0; n < 10; n++) { const ph = (T(f - F.fama + 2) * 0.6 + n / 10) % 1;
      fx('conf' + n, -2 + 4 * rnd(n, 1), 4 - ph * 4, -12.5 + rnd(n, 2), 0.12, `cf${n % 4}`, (g) => { const p = new K.Pen(g); p.poly([[200, 400], [400, 380], [420, 560], [180, 580]], ['#e8b53a', '#c9373a', '#2f6a9a', '#3f9a8a'][n % 4], 14); }, ph * 9 + n); }
  }
  // ---- CTA: gato encara a câmera; exército de gatos atrás ----
  if (id === 'A16') {
    const meow = f >= F.gato2 - 3 && f < F.gato2 + 12;
    catCard('cta', K.CAT_FURS[0], 0, 0, { pose: meow ? 'meow' : 'sit', eyes: f >= F.perderia ? 'lid' : 'open', tail: (t * 0.6) % 1, look: 0, blink: blinkAt(f, 77) >= 1 ? 1 : 0 }, { res: 'hi', s: 0.27 });
    for (let i = 0; i < 40; i++) { const r = Math.floor(i / 8), x = -2.6 + (i % 8) * 0.75 + (r % 2) * 0.37, z = -1.4 - r * 0.9;
      catCard('army' + i, K.CAT_FURS[i % K.CAT_FURS.length], x, z, { pose: f >= F.perderia + i % 5 && i % 3 === 0 ? 'meow' : 'sit', tail: (t * 0.5 + i * 0.17) % 1, look: -x * 0.15, eyes: 'open' }, { res: 'lo', s: 0.25 }); }
  }
};
