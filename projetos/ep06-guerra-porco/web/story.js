// story.js — EP06 "A Guerra do Porco" (≈43 s). Quadro 0 em plena ação (fazendeiro apontando o mosquete para o porco que mastiga a batata),
// corte a cada ~1–2,5 s, placar visual SOLDADOS → NAVIOS → CANHÕES, re-gancho em "Ninguém atirou", piada do porco-anjo e final em laço
// (o porco-anjo volta à mesma horta do quadro 0, rouba outra batata e pisca).
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1302;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['guerra', 'guerra0'], ['porque'], ['porco', 'porco0'], ['batatas', 'bat0'], ['numa'], ['americanos', 'am0'], ['ingleses', 'ing0'], ['o', 'o_faz'], ['pegou'], ['no', 'no_flagra'], ['flagra'],
    ['comendo', 'com1'], ['batatas', 'bat1'], ['e', 'e_atirou'], ['atirou', 'atirou0'], ['no', 'no_porco'], ['porco', 'porco1'], ['o', 'o_dono'], ['inglesa'], ['o', 'o_of'], ['dez'], ['o', 'o_ing'], ['cem'],
    ['os', 'os_ing'], ['prender'], ['os', 'os_am'], ['soldados', 'sold0'], ['os', 'os_nav'], ['navios'], ['chegaram'], ['canhões'], ['e', 'e_todo'], ['apontando'], ['aí'], ['olhou'], ['disse'], ['não'],
    ['porco', 'porco2'], ['ninguém'], ['atirou', 'atirou1'], ['os', 'os_dois'], ['doze'], ['anos'], ['com'], ['festa'], ['jantar'], ['no', 'no_fim'], ['imperador'], ['juiz'], ['e', 'e_deu'], ['americanos', 'am2'],
    ['a', 'a_unica'], ['vítima'], ['porco', 'porco3'], ['manda'], ['amigo'], ['batatas', 'bat2'], ['vizinho', 'viz2']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.porque - 2], ['A1', F.numa - 2], ['B1', F.o_faz - 2], ['B2', F.no_flagra - 2], ['C1', F.e_atirou - 2], ['C2', F.no_porco - 2], ['D1', F.o_dono - 2], ['D2', F.o_of - 2],
    ['E1', F.os_ing - 2], ['E2', F.os_am - 2], ['E3', F.os_nav - 2], ['E4', F.chegaram - 2], ['E5', F.e_todo - 2], ['F1', F.aí - 2], ['F2', F.não - 2], ['G1', F.ninguém - 2], ['G2', F.os_dois - 2],
    ['G3', F.com - 2], ['K1', F.no_fim - 2], ['K2', F.e_deu - 2], ['L1', F.a_unica - 2], ['Z1', F.manda - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1;

// ---------------- cartões ----------------
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.beard}|${o.beardLong}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const pigCard = (id, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [600, 1000] : res === 'lo' ? [180, 300] : [360, 600];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 0.7, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `pig|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 12) : v))}`, draw: (g) => K.pig(new K.Pen(g), opts) });
};
const pigAlive = (f, seed, o = {}) => ({ ...o, blink: o.blink ?? blinkAt(f, seed + 300), look: (o.look || 0) + 0.25 * Math.sin(f / 30 * 1.3 + seed), t: q(f / 30, 6), tilt: (o.tilt || 0) + 2 * Math.sin(f / 30 * 2.2 + seed),
  wing: o.angel ? (o.wing ?? 0.5 + 0.5 * Math.sin(f / 30 * 9)) : 0 });
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.8 * Math.sin(f / 30 * 1.4 + seed), headTilt: (o.headTilt || 0) + 3 * Math.sin(f / 30 * 1.1 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.15 * Math.sin(f / 30 * 0.7 + seed) });
/** efeito desenhado num espaço 300x500 (centro do desenho em 150,300 fica em cy) */
const fx = (id, cx, cy, cz, s, key, draw, roll = 0) => placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const walkLegs = (t, sp = 1.8, amp = 0.35) => { const w = Math.sin(t * sp * 6.283); return { legs: { l: Math.max(0, w) * amp, r: Math.max(0, -w) * amp }, bob: 0.025 * Math.abs(w) }; };
const AIM = { prop: { kind: 'musket', side: 1, ang: 90 }, arms: [{ a: -62, e: -20, front: true }, { a: 88, e: 2 }] };   // mosquete apontado para a direita do cartão
const SHOULDER = (sw = 0) => ({ prop: { kind: 'musket', side: 1, ang: -8 + sw }, arms: [{ a: 8 + 6 * Math.sin(sw), e: 6 }, { a: 20, e: 150 }] });
const DOWN = { prop: { kind: 'musket', side: 1, ang: 170 }, arms: [{ a: 8, e: 6 }, { a: 12, e: 4 }] };
// desenhos de efeito (espaço 300x500)
const bang = (p, k) => { if (k < 0.45) { p.g.save(); p.g.translate(150, 300); p.g.scale(0.6, 0.6); p.g.translate(-250, -250); K.fxBurst(p, k / 0.45, '#ffd84a', 12); p.g.restore(); }
  for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 30 + 90 * easeOut(k), rr = (34 + 14 * (i % 3)) * (0.6 + 0.6 * k) * (1 - 0.5 * Math.max(0, k - 0.6));
    p.ell(150 + r * Math.cos(a), 300 + r * 0.7 * Math.sin(a) - 30 * k, rr, rr, `rgba(235,235,230,${(0.95 * (1 - Math.max(0, k - 0.55) / 0.45)).toFixed(3)})`, k < 0.7 ? 5 : 0); } };
const potatoFx = (p) => { p.ell(150, 300, 70, 52, '#c9a060', 7, 0, 360, -15); p.ell(125, 280, 22, 12, '#e2c488', 0); for (const [dx, dy] of [[-30, 14], [20, -14], [34, 22]]) p.dot(150 + dx, 300 + dy, 6, '#8a6a3a'); };
const coinFx = (p) => { p.ell(150, 300, 60, 60, '#e8b53a', 7); p.ell(150, 300, 42, 42, null, 4); p.stroke([[150, 270], [150, 330]], 7, '#a8762a'); };
const calFx = (p, yr) => { p.poly([[60, 160], [240, 160], [240, 420], [60, 420]], '#f6f2e8', 7); p.poly([[60, 160], [240, 160], [240, 230], [60, 230]], '#c9373a', 0); p.stroke([[60, 230], [240, 230]], 6);
  for (const x of [100, 200]) p.ell(x, 160, 10, 16, '#8a8f96', 4); p.g.fillStyle = '#241726'; p.g.font = 'bold 74px sans-serif'; p.g.textAlign = 'center'; p.g.fillText(String(yr), 150, 350); };
const noteFx = (p, k) => { p.g.save(); p.g.translate(60, 120); K.fxNote(p, k % 2, k % 2 ? '#c9373a' : '#2f4a7a'); p.g.restore(); };
const cricket = (p, t) => { p.ell(150, 330, 60, 26, '#4a7a3a', 6); p.ell(210, 320, 24, 22, '#4a7a3a', 5); p.dot(218, 314, 6); p.stroke([[220, 300], [260, 230 + 10 * Math.sin(t * 30)]], 4); p.stroke([[214, 300], [240, 220]], 4);
  p.stroke([[120, 340], [90, 300], [70, 360]], 7); p.stroke([[170, 350], [150, 390]], 5); };
const rays = (p, t) => { for (let i = 0; i < 12; i++) { const a = i * 0.52 + t * 0.3; p.poly([[150, 300], [150 + 300 * Math.cos(a - 0.1), 300 + 300 * Math.sin(a - 0.1)], [150 + 300 * Math.cos(a + 0.1), 300 + 300 * Math.sin(a + 0.1)]], 'rgba(255,240,170,0.35)', 0); } };
const sweatDrops = (id, f, x, y, z) => { for (let i = 0; i < 2; i++) { const ph = ((f + i * 9) / 18) % 1; fx(id + i, x + (i ? 0.25 : -0.2), y - 0.3 * ph, z + 0.05, 0.08, 'drop', (p) => p.ell(150, 300, 40, 56, '#9fd4ff', 6)); } };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [0.35, 1.2, 7.6], [0.35, 1.0, 1], 44, -1.5), k(F.guerra0 - 2, [0.35, 1.2, 7.2], [0.35, 1.0, 1], 44, -1), k(F.guerra0 + 4, [0.4, 1.1, 6.2], [0.4, 0.95, 1], 42, 0, 'out'), k(E, [0.4, 1.1, 6.1], [0.4, 0.95, 1], 42)], f, { kicks: [[2, 0.6], [F.guerra0, 0.8]] });
    case 'H2': return camFromKeys([k(s.a, [0.95, 0.7, 3.3], [0.95, 0.5, 1.05], 40), k(F.bat0 - 2, [0.92, 0.68, 3.0], [0.92, 0.5, 1.05], 40), k(F.bat0 + 4, [0.82, 0.6, 2.25], [0.82, 0.5, 1.05], 38, 2, 'out'), k(E, [0.82, 0.6, 2.2], [0.82, 0.5, 1.05], 38, 2)], f, { kicks: [[F.bat0, 0.6]] });
    case 'A1': return camFromKeys([k(s.a, [-4, 22, 44], [-4, 1, 2], 46), k(E, [-4, 13, 26], [-4, 2.5, 3], 46)], f, { kicks: [[F.am0 + 2, 0.4], [F.ing0 + 2, 0.4]] });
    case 'B1': return camFromKeys([k(s.a, [-1.3, 1.55, 4.2], [-1.0, 1.45, 0.9], 40), k(F.pegou - 2, [-1.25, 1.55, 3.6], [-1.0, 1.45, 0.9], 40), k(F.pegou + 4, [-1.05, 1.55, 2.9], [-0.95, 1.5, 0.9], 38, 0, 'out'), k(E, [-1.05, 1.55, 2.85], [-0.95, 1.5, 0.9], 38)], f, { kicks: [[F.pegou, 0.7]] });
    case 'B2': return camFromKeys([k(s.a, [1.0, 0.6, 2.4], [1.0, 0.5, 1.05], 38), k(F.flagra + 2, [1.0, 0.56, 2.15], [1.0, 0.5, 1.05], 36), k(F.com1 - 2, [1.1, 0.7, 3.4], [1.1, 0.52, 1.05], 40, 0, 'out'), k(E, [1.1, 0.7, 3.6], [1.1, 0.52, 1.05], 40)], f, { kicks: [[F.flagra, 0.9]] });
    case 'C1': return camFromKeys([k(s.a, [0.4, 1.15, 6.6], [0.4, 1.0, 1.2], 42), k(E, [0.4, 1.2, 7.2], [0.4, 1.05, 1.2], 44)], f, { kicks: [[F.atirou0, 1.6]] });
    case 'C2': return camFromKeys([k(s.a, [0.45, 1.25, 6.6], [0.45, 1.3, 1.2], 42), k(E, [0.5, 1.4, 6.0], [0.5, 1.6, 1.2], 42, 2)], f, { kicks: [[F.porco1, 0.4]] });
    case 'D1': return camFromKeys([k(s.a, [3.7, 1.55, 4.6], [3.6, 1.55, 1.0], 42), k(E, [3.7, 1.6, 3.8], [3.6, 1.6, 1.0], 40)], f, { kicks: [[F.o_dono + 6, 0.8]] });
    case 'D2': return camFromKeys([k(s.a, [0.9, 1.55, 5.0], [0.9, 1.45, 1.0], 42), k(F.cem - 2, [0.9, 1.55, 4.5], [0.9, 1.45, 1.0], 42), k(F.cem + 4, [1.35, 1.6, 3.4], [1.45, 1.55, 1.0], 38, 0, 'out'), k(E, [1.35, 1.6, 3.35], [1.45, 1.55, 1.0], 38)], f, { kicks: [[F.dez, 0.3], [F.cem, 0.8]] });
    case 'E1': return camFromKeys([k(s.a, [0.95, 1.5, 6.4], [0.95, 1.4, 1.0], 44), k(E, [0.8, 1.5, 5.6], [0.75, 1.4, 1.0], 42)], f, { kicks: [[F.prender, 0.7]] });
    case 'E2': return camFromKeys([k(s.a, [30.6, 1.4, 6.0], [30.4, 1.3, 0.5], 44), k(E, [37.6, 1.4, 6.0], [37.8, 1.3, 0.5], 44)], f, { kicks: [[F.sold0, 0.5]] });
    case 'E3': return camFromKeys([k(s.a, [8, 1.4, -21], [8, 3.6, -48], 46), k(E, [8, 1.6, -22.5], [10, 3.8, -48], 46)], f, { kicks: [[F.navios, 0.6]] });
    case 'E4': return camFromKeys([k(s.a, [70, 1.8, 11.5], [70, 1.3, 0], 46), k(E, [70, 1.7, 10.6], [70, 1.3, 0], 46)], f, { kicks: [[F.chegaram + 4, 0.4], [F.canhões, 0.7]] });
    case 'E5': return camFromKeys([k(s.a, [70, 1.7, 10.6], [70, 1.4, 0], 46), k(F.apontando, [70, 1.6, 9.6], [70, 1.45, 0], 46, 0, 'out'), k(E, [70, 1.6, 9.3], [70, 1.45, 0], 46, -2)], f, { kicks: [[F.apontando, 0.6]] });
    case 'F1': return camFromKeys([k(s.a, [170.6, 1.65, 4.6], [170, 1.75, 0], 42), k(E, [170.4, 1.65, 3.8], [170, 1.75, 0], 42)], f, { kicks: [[F.disse, 0.3]] });
    case 'F2': return camFromKeys([k(s.a, [170, 1.6, 2.4], [170, 1.6, 0], 40), k(F.porco2 - 3, [170, 1.6, 2.1], [170, 1.6, 0], 40), k(F.porco2 + 4, [170, 1.62, 1.35], [170, 1.62, 0], 38, -2, 'out'), k(E, [170, 1.62, 1.3], [170, 1.62, 0], 38, -2)], f, { kicks: [[F.não, 0.5], [F.porco2, 0.8]] });
    case 'G1': return camFromKeys([k(s.a, [70, 1.8, 10.8], [70, 1.3, 0], 48), k(E, [70, 1.8, 11.0], [70, 1.3, 0], 48)], f);
    case 'G2': return camFromKeys([k(s.a, [0.9, 1.55, 4.4], [0.9, 1.5, 0.5], 42), k(F.doze - 2, [0.9, 1.55, 4.0], [0.9, 1.5, 0.5], 42), k(F.doze + 4, [0.9, 1.58, 3.0], [0.9, 1.55, 0.5], 40, 0, 'out'), k(E, [0.9, 1.58, 2.95], [0.9, 1.55, 0.5], 40)], f, { kicks: [[F.doze, 0.6]] });
    case 'G3': return camFromKeys([k(s.a, [-40.6, 1.65, 30.0], [-40.3, 1.35, 24], 46), k(E, [-40.0, 1.6, 29.2], [-40.25, 1.35, 24], 46)], f, { kicks: [[F.festa, 0.4], [F.jantar, 0.4]] });
    case 'K1': return camFromKeys([k(s.a, [100, 1.95, 203.4], [100, 2.0, 198.5], 42), k(F.juiz - 2, [100, 1.95, 202.9], [100, 2.0, 198.5], 42), k(F.juiz + 3, [100, 2.0, 202.1], [100, 2.05, 198.5], 40, 0, 'out'), k(E, [100, 2.0, 202.0], [100, 2.05, 198.5], 40)], f, { kicks: [[F.juiz + 1, 1.4]] });
    case 'K2': return camFromKeys([k(s.a, [1.4, 1.7, 13.2], [2.2, 2.6, 6], 48), k(E, [1.6, 1.6, 12.2], [2.4, 2.9, 6], 48)], f, { kicks: [[F.am2, 0.6]] });
    case 'L1': return camFromKeys([k(s.a, [-170, 1.0, 3.2], [-170, 0.9, -2], 42), k(F.porco3 - 3, [-170, 1.0, 2.6], [-170, 0.9, -2], 42), k(F.porco3 + 4, [-170, 0.95, 1.4], [-170, 0.9, -2], 38, 2, 'out'), k(E, [-170, 0.95, 1.35], [-170, 0.9, -2], 38, 2)], f, { kicks: [[F.porco3, 0.6]] });
    default: return camFromKeys([k(s.a, [0.4, 1.1, 6.8], [0.4, 0.9, 1], 42), k(F.viz2 - 3, [0.9, 0.75, 3.6], [0.9, 0.55, 1.05], 42), k(F.viz2 + 4, [0.95, 0.62, 2.4], [0.95, 0.5, 1.05], 38, 0, 'out'), k(FRAMES + 5, [0.95, 0.62, 2.35], [0.95, 0.5, 1.05], 38)], f, { kicks: [[F.viz2, 0.5]] });
  }
};

const LIGHT = { E3: 'sea', F1: 'sea', F2: 'sea', K1: 'court', G3: 'feast', L1: 'heaven' };
const DOF = { H1: 6, H2: 14, A1: 0, B1: 8, B2: 14, C1: 6, C2: 6, D1: 8, D2: 6, E1: 6, E2: 5, E3: 2, E4: 3, E5: 5, F1: 6, F2: 10, G1: 4, G2: 8, G3: 5, K1: 6, K2: 5, L1: 8, Z1: 8 };
const CENTER = { A1: [0, 10], E2: [37, 3], E3: [10, -40], E4: [70, 2], E5: [70, 2], G1: [70, 2], F1: [170, 0], F2: [170, 0], G3: [-40, 25], K1: [100, 200], K2: [5, 6], L1: [-170, -2] };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  applyLight(LIGHTS[LIGHT[id] || 'day'], CENTER[id] || [0.5, 0.5]);
  const shipsIn = id === 'E3' ? smooth(seg(f, s.a - 10, F.navios + 8)) : 1;
  worldAt(f, {
    flagUSk: id === 'A1' ? spring(seg(f, F.am0 - 2, F.am0 + 16), 9, 4) : id === 'K2' ? 1 + 0.6 * smooth(seg(f, F.e_deu, F.am2 + 4)) : 1,
    flagUKk: id === 'A1' ? spring(seg(f, F.ing0 - 2, F.ing0 + 16), 9, 4) : id === 'K2' ? 1 - 0.95 * smooth(seg(f, F.e_deu, F.am2 + 6)) : 1,
    ships: id === 'E3' ? [-34 + 30 * shipsIn, -8 + 30 * shipsIn, 18 + 30 * shipsIn] : ['F1', 'F2', 'G2', 'K2'].includes(id) ? [-4, 22, 48] : null,
    cannons: id === 'E4' ? [0, 1, 2, 3].map((i) => { const k = smooth(seg(f, F.canhões - 14 + i * 3, F.canhões + i * 3)); return i < 2 ? [67.2 - 4 * (1 - k) - i * 0.8, -1.4 - i * 1.4, 0] : [72.8 + 4 * (1 - k) + (i - 2) * 0.8, -1.4 - (i - 2) * 1.4, Math.PI]; })
      : id === 'E5' || id === 'G1' ? [[67.2, -1.4, 0], [66.4, -2.8, 0], [72.8, -1.4, Math.PI], [73.6, -2.8, Math.PI]] : null,
  });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = Math.max(f >= F.atirou0 - 1 && f < F.atirou0 + 8 ? Math.max(0, 1 - (f - F.atirou0 + 1) / 8) : 0, f >= F.juiz && f < F.juiz + 5 ? 0.5 * (1 - (f - F.juiz) / 5) : 0);
  post.vignette = id === 'K1' ? 0.34 : id === 'L1' ? 0.12 : 0.22;
  beginCards(); cast(f, s, t); endCards();
};

// ---------------- elenco por tomada ----------------
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: fazendeiro apontando para o porco que come a batata ----------
  if (id === 'H1') { const g = f >= F.guerra0 - 2;
    card('far', K.CUTLAR, -0.35, 1.6, alive(f, 3, { expr: g ? 'stern' : 'squint', ...AIM, sweat: g ? 1 : 0 }), { y: 0 });
    pigCard('pig', 1.25, 1.05, pigAlive(f, 4, { eyes: 'malicia', mouth: 'chew', potato: 1, chew: q(t * 2.2, 12) % 1, look: 0.3 }), { flip: true, s: 0.72 }); }
  // ---------- H2: o porco mastigando ----------
  if (id === 'H2') { pigCard('pig', 1.05, 1.05, pigAlive(f, 4, { eyes: f >= F.bat0 - 2 ? 'malicia' : 'happy', mouth: 'chew', potato: 1, chew: q(t * 2.6, 12) % 1 }), { flip: true, s: 0.72 });
    for (let i = 0; i < 3; i++) { const ph = ((f + i * 11) / 30) % 1; fx('crumb' + i, 0.7 - 0.35 * ph, 0.45 - 0.3 * ph * ph + 0.2 * ph, 1.15, 0.05, 'potato', potatoFx, ph * 5); } }
  // ---------- A1: ilha disputada ----------
  if (id === 'A1') { /* só mundo + bandeiras */ }
  // ---------- B1: o fazendeiro vê ----------
  if (id === 'B1') { const p = f >= F.pegou - 3;
    card('far', K.CUTLAR, -1.0, 0.9, alive(f, 3, { expr: p ? 'shock' : 'whistle', look: p ? 0.6 : -0.3, arms: p ? [{ a: 40, e: 60 }, { a: 40, e: 60 }] : [{ a: 8, e: 6 }, { a: 25, e: 120, front: true }], prop: p ? null : { kind: 'potato', side: 1 } }),
      { y: p ? 0.1 * Math.max(0, Math.sin(Math.PI * seg(f, F.pegou - 3, F.pegou + 6))) : 0 }); }
  // ---------- B2: no flagra ----------
  if (id === 'B2') { const fr = f >= F.flagra - 2 && f < F.com1 - 2;
    pigCard('pig', 1.25, 1.05, pigAlive(f, 4, fr ? { eyes: 'shock', mouth: 'closed', potato: 1, look: 0.8, tilt: 0, wing: 0 } : { eyes: 'malicia', mouth: 'chew', potato: 1, chew: q(t * 2.4, 12) % 1 }), { flip: true, s: 0.72 }); }
  // ---------- C1: E atirou ----------
  if (id === 'C1') { const shot = f >= F.atirou0 - 1, rec = shot ? Math.max(0, 1 - (f - F.atirou0 + 1) / 8) : 0;
    card('far', K.CUTLAR, -0.35 - 0.08 * rec, 1.6, alive(f, 3, { expr: shot ? 'pained' : 'stern', ...AIM, tilt: -6 * rec }));
    if (!shot) pigCard('pig', 1.25, 1.05, pigAlive(f, 4, { eyes: 'shock', mouth: 'open', potato: 0.9 }), { flip: true, s: 0.72 });
    if (shot) { const k = seg(f, F.atirou0 - 1, s.b + 4); fx('bang', 1.15, 0.8, 1.25, 1.0, `bang|${q(k, 20)}`, (p) => bang(p, k)); } }
  // ---------- C2: No porco. (sobe o porco-anjo) ----------
  if (id === 'C2') { const up = smooth(seg(f, s.a, s.b));
    card('far', K.CUTLAR, -0.35, 1.6, alive(f, 3, { expr: 'shock', look: 0.5, headTilt: -8, ...DOWN }));
    pigCard('pig', 1.2, 1.05, pigAlive(f, 4, { eyes: 'lid', mouth: 'closed', angel: 1, potato: 1, mud: 0 }), { flip: true, s: 0.72, y: 0.15 + 1.0 * up, blob: false });
    const k = seg(f, s.a - 8, s.b); fx('smk', 1.15, 0.8, 1.25, 1.0, `bang|${q(0.55 + 0.45 * k, 20)}`, (p) => bang(p, 0.55 + 0.45 * k)); }
  // ---------- D1: o dono do porco ----------
  if (id === 'D1') { const j = Math.max(0, Math.sin(Math.PI * seg(f, F.o_dono + 4, F.o_dono + 14)));
    card('grif', K.GRIFFIN, 3.6, 1.0, alive(f, 7, { expr: f >= F.o_dono + 4 ? (f >= F.inglesa - 2 ? 'stern' : 'shock') : 'smile', arms: f >= F.o_dono + 4 ? [{ a: 130, e: 20 }, { a: 130, e: 20 }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }], look: -0.4 }), { y: 0.25 * j });
    pigCard('pigA', 2.9, 0.6, pigAlive(f, 4, { eyes: 'lid', angel: 1, mud: 0 }), { s: 0.45, y: 1.45 + 0.08 * Math.sin(t * 3), blob: false }); }
  // ---------- D2: dez dólares x cem ----------
  if (id === 'D2') { const cem = f >= F.cem - 3;
    card('far', K.CUTLAR, 0.3, 1.1, alive(f, 3, { expr: cem ? 'shock' : 'hopeful', prop: { kind: 'money', side: 1, ang: 6 * Math.sin(t * 6) }, arms: [{ a: 8, e: 6 }, { a: 50, e: 60, front: true }], look: 0.4 }));
    card('grif', K.GRIFFIN, 1.55, 1.0, alive(f, 7, { expr: cem ? 'confident' : f >= F.o_ing ? 'suspicious' : 'stern', look: -0.5, arms: cem ? [{ a: 8, e: 6 }, { a: 155, e: 5 }] : [{ a: 25, e: 110, front: true }, { a: 25, e: 110, front: true }] }));
    if (f >= F.dez - 2 && !cem) fx('coin', 0.9, 1.35 + 0.1 * Math.sin(t * 8), 1.3, 0.12, 'coin', coinFx, t * 4); }
  // ---------- E1: ameaçaram prender ----------
  if (id === 'E1') { const pt = f >= F.prender - 4;
    card('far', K.CUTLAR, -0.2, 1.1, alive(f, 3, { expr: pt ? 'nervous' : 'stubborn', sweat: pt ? 1 : 0, arms: pt ? [{ a: 140, e: 15 }, { a: 140, e: 15 }] : [{ a: 25, e: 110, front: true }, { a: 25, e: 110, front: true }] }), { y: pt ? 0.04 * Math.abs(Math.sin(t * 12)) : 0 });
    card('grif', K.GRIFFIN, 1.1, 0.9, alive(f, 7, { expr: 'stern', arms: [{ a: 90, e: 0 }, { a: 8, e: 6 }], look: -0.6 }), { res: 'hi' });
    card('rc0', K.REDCOAT(0), 2.15, 0.4, alive(f, 11, { expr: 'stern', prop: { kind: 'lawpaper', side: 1, ang: 4 * Math.sin(t * 5) }, arms: [{ a: 8, e: 6 }, { a: 40, e: 100, front: true }], look: -0.6 }), { res: 'mid' }); }
  // ---------- E2: os americanos mandaram soldados ----------
  if (id === 'E2') { const p = seg(f, s.a, s.b);
    for (let i = 0; i < 5; i++) { const x = 32 + 7.8 * p - i * 0.9 + 0.1 * Math.sin(i), wl = walkLegs(t + i * 0.13, 1.7, 0.3);
      card('bc' + i, i === 0 ? K.PICKETT : K.BLUECOAT(i), x, 1.0 + 0.4 * (i % 2), alive(f, 20 + i, { expr: i === 0 ? 'confident' : 'stern', ...(i === 0 ? { arms: [{ a: 8, e: 6 }, { a: 100 + 20 * Math.sin(t * 4), e: 20 }] } : SHOULDER(3 * Math.sin(t * 6 + i))), ...wl }), { y: wl.bob, res: i < 2 ? 'hi' : 'mid' }); } }
  // ---------- E3: navios de guerra ----------
  if (id === 'E3') { /* navios no mundo */ }
  // ---------- E4: mais soldados, mais canhões ----------
  if (id === 'E4') { const k = smooth(seg(f, s.a - 22, F.canhões));
    for (let i = 0; i < 4; i++) { const wl = walkLegs(t + i * 0.2, 1.7, 0.3);
      card('bl' + i, K.BLUECOAT(i + 1), lerp(65.5, 68.9 - 0.65 * i, k), 3.0 - 1.8 * i, alive(f, 30 + i, { expr: 'stern', ...SHOULDER(3 * Math.sin(t * 6 + i)), ...(k < 1 ? wl : {}) }), { y: k < 1 ? wl.bob : 0, res: 'mid' });
      card('rd' + i, K.REDCOAT(i), lerp(74.5, 71.1 + 0.65 * i, k), 3.0 - 1.8 * i, alive(f, 40 + i, { expr: 'stern', ...SHOULDER(3 * Math.sin(t * 6 + i)), ...(k < 1 ? wl : {}) }), { y: k < 1 ? wl.bob : 0, res: 'mid', flip: true }); } }
  // ---------- E5 / G1: todo mundo apontando ... ninguém atirou ----------
  if (id === 'E5' || id === 'G1') { const g1 = id === 'G1', low = g1 ? smooth(seg(f, F.atirou1 - 4, F.atirou1 + 8)) : 0, aimK = g1 ? 1 : smooth(seg(f, s.a, F.apontando + 2));
    for (let i = 0; i < 4; i++) { const pose = low > 0.5 ? DOWN : aimK > 0.5 ? AIM : SHOULDER(0);
      card('bl' + i, K.BLUECOAT(i + 1), 68.9 - 0.65 * i, 3.0 - 1.8 * i, alive(f, 30 + i, { expr: low > 0.5 ? 'sheepish' : 'stern', ...pose, sweat: aimK > 0.5 && low < 0.5 ? 1 : 0 }), { res: i < 2 ? 'hi' : 'mid' });
      card('rd' + i, K.REDCOAT(i), 71.1 + 0.65 * i, 3.0 - 1.8 * i, alive(f, 40 + i, { expr: low > 0.5 ? 'sheepish' : 'stern', ...pose, sweat: aimK > 0.5 && low < 0.5 ? 1 : 0 }), { res: i < 2 ? 'hi' : 'mid', flip: true }); }
    card('farm', K.CUTLAR, 70, 3.9, alive(f, 3, { expr: low > 0.5 ? 'relief' : 'nervous', arms: [{ a: 150, e: 10 }, { a: 150, e: 10 }], sweat: low > 0.5 ? 0 : 1 }), { y: low > 0.5 ? 0 : 0.03 * Math.abs(Math.sin(t * 14)) });
    pigCard('pigA', 70.05, 2.0, pigAlive(f, 4, { eyes: g1 ? 'happy' : 'lid', angel: 1, mud: 0 }), { s: 0.45, y: 2.45 + 0.06 * Math.sin(t * 3), blob: false });
    if (g1) fx('crk', 69.4, 0.12, 4.6, 0.14, `crk|${f % 4 < 2 ? 0 : 1}`, (p) => cricket(p, (f % 4 < 2 ? 0 : 0.05))); }
  // ---------- F1 / F2: o almirante ----------
  if (id === 'F1') { const low = smooth(seg(f, F.olhou + 6, F.disse));
    card('adm', K.BAYNES, 170, 0, alive(f, 50, { expr: f >= F.olhou + 6 ? 'deadpan' : 'squint', prop: { kind: 'telescope', side: 1, ang: lerp(70, 160, low) }, arms: [{ a: 8, e: 6 }, { a: lerp(70, 15, low), e: lerp(95, 5, low), front: true }], look: -0.2 }));
    card('mate', K.REDCOAT(1), 168.6, -1.2, alive(f, 51, { expr: 'nervous', ...SHOULDER(0) }), { res: 'mid' }); }
  if (id === 'F2') { const wag = Math.sin(t * 12), por = f >= F.porco2 - 3;
    card('adm', K.BAYNES, 170, 0, alive(f, 50, { expr: por ? 'deadpan' : 'stern', arms: [{ a: 8, e: 6 }, por ? { a: 30, e: 110, front: true } : { a: 140 + 8 * wag, e: 25 + 10 * wag }], headTilt: por ? 6 : 0 }));
  }
  // ---------- G2: doze anos ----------
  if (id === 'G2') { const yrs = clamp(seg(f, s.a + 4, F.anos + 2)), grown = f >= F.doze - 2;
    const bc = { ...K.BLUECOAT(1), beard: grown ? null : K.BLUECOAT(1).beard, beardLong: grown ? '#e4e1da' : null, moustache: grown ? '#e4e1da' : '#5a3b2a' };
    const rc = { ...K.REDCOAT(2), beardLong: grown ? '#e4e1da' : null, moustache: grown ? '#e4e1da' : '#7a4b2a' };
    card('old0', bc, 0.35, 0.5, alive(f, 60, { expr: grown ? 'tired' : 'neutral', ...SHOULDER(0), look: 0.5 }), { roll: grown ? 0.04 : 0 });
    card('old1', rc, 1.45, 0.5, alive(f, 61, { expr: grown ? 'tired' : 'neutral', ...SHOULDER(0), look: -0.5 }), { flip: true, roll: grown ? -0.04 : 0 });
    for (let k = 0; k < 4; k++) { const ph = ((f - s.a) / 9 + k / 4) % 1, yr = 1859 + Math.min(13, Math.floor(yrs * 13 + k * 0.2));
      fx('cal' + k, 0.9 + 1.6 * (ph - 0.5) * (k % 2 ? 1 : -1), 2.6 - 0.2 * ph, 0.2, 0.32, `cal|${yr}`, (p) => calFx(p, yr), ph * 4 * (k % 2 ? 1 : -1)); } }
  // ---------- G3: festa, visita e jantar ----------
  if (id === 'G3') { const toast = f >= F.jantar - 3 ? Math.max(0, Math.sin(Math.PI * seg(f, F.jantar - 3, F.jantar + 12))) : 0;
    for (let i = 0; i < 4; i++) { const o = i % 2 ? K.REDCOAT(i) : K.BLUECOAT(i), x = -41.4 + i * 0.75, sw = Math.sin(t * 7 + i);
      card('ft' + i, o, x, 24.0 - 0.2 * (i % 2), alive(f, 70 + i, { expr: i % 3 === 1 ? 'laugh' : 'grin', prop: { kind: 'mug', side: i % 2 ? -1 : 1, ang: 0 }, arms: i % 2 ? [{ a: 120 + 30 * toast + 10 * sw, e: 10 }, { a: 8, e: 6 }] : [{ a: 8, e: 6 }, { a: 120 + 30 * toast + 10 * sw, e: 10 }], tilt: 5 * sw }), { res: 'hi', y: 0.03 * Math.abs(sw) }); }
    for (let k = 0; k < 4; k++) { const ph = ((f + k * 12) / 40) % 1; fx('note' + k, -41.5 + k * 0.8 + 0.2 * Math.sin(ph * 6), 2.5 + 0.9 * ph, 24.4, 0.16, `note|${k % 2}`, (p) => noteFx(p, k), 0.3 * Math.sin(ph * 6)); } }
  // ---------- K1: o imperador da Alemanha foi o juiz ----------
  if (id === 'K1') { const hit = smooth(seg(f, F.juiz - 3, F.juiz + 1)), up = f < F.juiz - 3 ? smooth(seg(f, s.a, F.juiz - 8)) : 1 - hit;
    card('kai', K.KAISER, 100, 198.8, alive(f, 80, { expr: f >= F.juiz ? 'stern' : 'confident', prop: { kind: 'gavel', side: 1, ang: lerp(-20, 70, hit) }, arms: [{ a: 8, e: 6 }, { a: 40 + 110 * up, e: 30 + 40 * hit, front: true }] }), { y: 0.45 }); }
  // ---------- K2: deu a ilha pros americanos ----------
  if (id === 'K2') { const ch = f >= F.am2 - 4;
    for (let i = 0; i < 3; i++) { const jump = ch ? Math.abs(Math.sin(t * 9 + i)) : 0;
      card('win' + i, i === 1 ? K.PICKETT : K.BLUECOAT(i + 2), 1.2 + i * 0.95, 7.8 + 0.4 * (i % 2), alive(f, 90 + i, { expr: ch ? 'relief_open' : 'hopeful', arms: ch ? [{ a: 150, e: 10 }, { a: 150, e: 10 }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { y: 0.15 * jump, res: i === 1 ? 'hi' : 'mid' }); }
    const p = seg(f, F.am2, s.b + 10), wl = walkLegs(t, 1.6, 0.3);
    card('lose', K.REDCOAT(1), -0.4 - 1.2 * p, 8.6, alive(f, 95, { expr: 'sheepish', ...DOWN, ...(p > 0 ? wl : {}) }), { flip: true, res: 'mid', y: p > 0 ? wl.bob : 0 }); }
  // ---------- L1: a única vítima ----------
  if (id === 'L1') { fx('rays', -170, 1.6, -3.6, 2.2, `rays|${q(t, 6)}`, (p) => rays(p, q(t, 6)));
    pigCard('pigH', -170, -1.6, pigAlive(f, 4, { eyes: f >= F.porco3 - 3 ? 'lid' : 'happy', mouth: 'closed', angel: 1, mud: 0, wing: 0.5 + 0.5 * Math.sin(t * 4) }), { s: 0.75, y: 0.1 + 0.05 * Math.sin(t * 2.5), blob: false }); }
  // ---------- Z1: laço — o porco-anjo volta à horta e rouba outra batata ----------
  if (id === 'Z1') { const land = smooth(seg(f, s.a, s.a + 20)), grab = f >= F.amigo, wink = f >= F.viz2 - 3;
    pigCard('pigZ', lerp(2.6, 1.2, land), 1.05, pigAlive(f, 4, { eyes: wink ? 'wink' : grab ? 'malicia' : 'lid', mouth: grab ? (wink ? 'smirk' : 'chew') : 'closed', potato: grab ? 1 : 0, chew: q(t * 2.4, 12) % 1, angel: 1, mud: 0, wing: land < 1 ? 0.5 + 0.5 * Math.sin(t * 14) : 0.3 }),
      { flip: true, s: 0.72, y: 0.9 * (1 - land), blob: land > 0.8 }); }
};
