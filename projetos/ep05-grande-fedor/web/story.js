// story.js — EP05 "O Grande Fedor de Londres" (≈47 s). Quadro 0 no meio do conflito (deputados passando mal com o fedor entrando
// pela janela), corte a cada ~1–2,5 s, re-gancho em "Aí a lei saiu", piadas com olhar malicioso + zoom curto ("soltavam o barro",
// "sopa de esgoto", "na pele… no nariz") e final em laço (mesma janela do quadro 0, com o pato de prendedor no bico).
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1407;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['quando'], ['merda'], ['chegou'], ['nariz', 'nariz0'], ['políticos', 'pol0'], ['quase', 'quase0'], ['soltavam'], ['barro'], ['direto'], ['tâmisa', 'tam0'], ['e', 'e_muita'], ['bebia'],
    ['água', 'agua0'], ['mesmo'], ['no', 'no_verao'], ['oito'], ['calor'], ['o', 'o_tam'], ['sopa'], ['esgoto', 'esg0'], ['e', 'e_cheiro'], ['insuportável'], ['e', 'e_parl'], ['parlamento'], ['beira'],
    ['encharcaram'], ['cortinas'], ['químico'], ['não'], ['adiantou'], ['deputado'], ['lenço'], ['os'], ['políticos', 'pol1'], ['sentiram'], ['problema'], ['na', 'na_pele'], ['pele'], ['quer'],
    ['nariz', 'nariz2'], ['aí'], ['lei'], ['dezoito'], ['dias'], ['construíram'], ['quilômetros'], ['esgoto', 'esg1'], ['detalhe'], ['cheiro', 'cheiro2'], ['achavam'], ['doença'], ['fedor'],
    ['estavam'], ['errados'], ['a', 'a_col'], ['suja'], ['mas'], ['cocô'], ['e', 'e_col'], ['sumindo'], ['jeito'], ['acertaram'], ['querer'], ['manda'], ['amigo'], ['banheiro'], ['tâmisa', 'tam2']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.quando - 2], ['H3', F.chegou - 2], ['A1', F.quase0 - 2], ['A2', F.direto - 2], ['B1', F.e_muita - 2], ['C1', F.no_verao - 2], ['C2', F.o_tam - 2],
    ['C3', F.e_cheiro - 2], ['D1', F.e_parl - 2], ['D2', F.encharcaram - 2], ['D3', F.não - 2], ['D4', F.deputado - 2], ['E1', F.os - 2], ['E2', F.na_pele - 2], ['E3', F.quer - 2],
    ['F1', F.aí - 2], ['F2', F.construíram - 2], ['G1', F.detalhe - 2], ['G4', F.achavam - 2], ['G2', F.estavam - 2], ['G3', F.a_col - 2], ['K1', F.mas - 2], ['K2', F.e_col - 2],
    ['L1', F.acertaram - 2], ['Z1', F.manda - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1, X = 100;

// ---------------- cartões ----------------
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.build}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const duckCard = (id, x, z, opts, extra = {}) => {
  const res = extra.res || 'mid', [w, h] = res === 'hi' ? [600, 1000] : res === 'lo' ? [180, 300] : [360, 600];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 0.6, roll: extra.roll || 0, w, h, blob: false, flip: extra.flip,
    key: `duck|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 12) : v))}`, draw: (g) => K.duck(new K.Pen(g), opts) });
};
const DUCK_Y = -0.79;                                    // pato boiando (linha d'água no meio do corpo)
const duckAlive = (f, seed, o = {}) => ({ ...o, blink: o.blink ?? blinkAt(f, seed + 300), look: (o.look || 0) + 0.3 * Math.sin(f / 30 * 1.3 + seed), t: q(f / 30, 6), tilt: (o.tilt || 0) + 3 * Math.sin(f / 30 * 2.2 + seed) });
/** personagem vivo: respiração + peso + cabeça + piscadas */
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.8 * Math.sin(f / 30 * 1.4 + seed), headTilt: (o.headTilt || 0) + 3 * Math.sin(f / 30 * 1.1 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.15 * Math.sin(f / 30 * 0.7 + seed) });
/** efeito desenhado num espaço 300x500 (centro do desenho em 150,300 fica em cy) */
const fx = (id, cx, cy, cz, s, key, draw, roll = 0) => placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const walkLegs = (t, sp = 1.8, amp = 0.35) => { const w = Math.sin(t * sp * 6.283); return { legs: { l: Math.max(0, w) * amp, r: Math.max(0, -w) * amp }, bob: 0.025 * Math.abs(w) }; };
// desenhos de efeito (espaço 300x500)
const poo = (p, eyes = false) => { const c = '#7a4a22'; p.ell(150, 345, 70, 32, c, 7); p.ell(150, 312, 52, 26, c, 7); p.ell(150, 284, 34, 20, c, 7); p.poly([[138, 268], [150, 240], [162, 268]], c, 6);
  p.arc(130, 340, 30, 10, 200, 300, 4, '#a8703a'); if (eyes) { for (const sx of [-1, 1]) { p.ell(150 + sx * 16, 310, 9, 11, '#ffffff', 3); p.dot(150 + sx * 16 + 2, 312, 4.5); } p.arc(150, 330, 14, 8, 20, 160, 4); } };
const splash = (p, k) => { for (let i = 0; i < 7; i++) { const a = Math.PI * (0.1 + 0.8 * i / 6), r = 40 + 120 * k; p.ell(150 + r * Math.cos(a) * 1.2, 380 - r * Math.sin(a) * (1.2 - k), 14 * (1 - k * 0.6), 18 * (1 - k * 0.6), 'rgba(150,140,80,0.9)', 4); } };
const ripple = (p, k) => { p.ell(150, 400, 40 + 110 * k, 10 + 26 * k, null, 6 * (1 - k) + 1); };
const bubble = (p, k) => { if (k < 0.85) { const r = 18 + 30 * k; p.ell(150, 380 - 60 * k, r, r, 'rgba(160,190,80,0.55)', 5); p.arc(150 - r * 0.4, 380 - 60 * k - r * 0.4, r * 0.4, r * 0.3, 200, 280, 4, '#e8f0c0'); }
  else { const e = (k - 0.85) / 0.15; for (let i = 0; i < 6; i++) { const a = i * 1.05; p.dot(150 + Math.cos(a) * (30 + 50 * e), 330 + Math.sin(a) * (30 + 50 * e), 7 * (1 - e) + 2, '#b8c870'); } } };
const fishBones = (p) => { p.stroke([[60, 300], [230, 300]], 8); for (let i = 0; i < 5; i++) p.stroke([[90 + i * 26, 270], [90 + i * 26, 330]], 6); p.ell(250, 300, 32, 26, '#e8e2d0', 6); p.stroke([[240, 290], [262, 310]], 5); p.stroke([[262, 290], [240, 310]], 5);
  p.poly([[60, 300], [20, 260], [24, 340]], '#e8e2d0', 6); };
const boot = (p) => { p.poly([[90, 200], [170, 200], [170, 330], [240, 340], [250, 390], [90, 390]], '#3a2a20', 7); p.stroke([[100, 360], [245, 362]], 5, '#6a5a48'); };
const thermo = (p, k, pop) => { p.poly([[115, 60], [185, 60], [185, 420], [115, 420]], '#f4efe2', 7); for (let i = 0; i < 10; i++) p.stroke([[118, 90 + i * 32], [140, 90 + i * 32]], 4);
  p.ell(150, 445, 46, 46, '#e03a2a', 7); const top = 420 - 350 * Math.min(1, k); p.poly([[136, top], [164, top], [164, 430], [136, 430]], '#e03a2a', 0);
  if (pop > 0) { p.g.save(); p.g.translate(150, 70); p.g.scale(0.5, 0.5); p.g.translate(-250, -250); K.fxBurst(p, pop, '#ff6a3a', 10); p.g.restore(); } };
const glassOf = (p, t) => { const G = [[70, 140], [230, 140], [212, 470], [88, 470]];
  p.clip(G, () => { p.poly([[50, 205 + 6 * Math.sin(t * 3)], [250, 205 - 6 * Math.sin(t * 3)], [250, 480], [50, 480]], 'rgba(150,150,80,0.75)', 0);
    for (const [x, y, s, m, ph] of [[120, 280, 0.3, 'evil', 0], [185, 360, 0.26, 'grin', 1.7], [130, 410, 0.22, 'evil', 3.1]]) { p.g.save(); p.g.translate(x + 8 * Math.sin(t * 2 + ph), y + 6 * Math.cos(t * 2.6 + ph)); p.g.scale(s, s); p.g.translate(-150, -280); K.microbe(p, { mood: m, t: t + ph, col: ph > 2 ? '#a86ad0' : '#7ac84a' }); p.g.restore(); } });
  p.poly(G, null, 8); p.arc(100, 200, 20, 120, 170, 200, 6, 'rgba(255,255,255,0.8)'); };
const page = (p, n) => { p.poly([[80, 180], [220, 180], [220, 380], [80, 380]], '#f4efe2', 6); p.poly([[80, 180], [220, 180], [220, 225], [80, 225]], '#c9373a', 0); p.stroke([[80, 225], [220, 225]], 5);
  for (let i = 0; i < 3; i++) p.stroke([[100, 260 + i * 34], [200, 260 + i * 34]], 6, '#8a8a9a'); };
const stinkFx = (id, cx, cy, cz, s, f, o = {}) => fx(id, cx, cy, cz, s, `stink|${o.face || 'n'}|${q(o.k ?? 1, 10)}|${q(f / 30, 5)}|${q(o.alpha ?? 0.85, 10)}`, (p) => K.stink(p, { t: q(f / 30, 5), ...o }), o.roll || 0);
const flies = (tag, f, cx, cy, cz, n = 3, r = 0.35, s = 0.07) => { const t = f / 30; for (let k = 0; k < n; k++) { const a = t * (5 + k) + k * 2.1; fx(tag + k, cx + r * Math.cos(a), cy + 0.5 * r * Math.sin(a * 1.3), cz + r * 0.5 * Math.sin(a), s, `fly|${Math.floor(f / 2) % 2}`, (p) => K.fly(p, (f % 2) * 0.03)); } };
const microbeFx = (id, cx, cy, cz, s, f, o = {}) => fx(id, cx, cy, cz, s, `mic|${o.mood || 'grin'}|${o.col || ''}|${q(f / 30, 6)}|${o.wave ? 1 : 0}`, (p) => K.microbe(p, { t: q(f / 30, 6), ...o }), o.roll || 0);

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b, t = T(f);
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [X + 0.15, 1.7, 3.7], [X, 1.65, -1.5], 42, 1.5), k(E, [X + 0.05, 1.72, 3.1], [X, 1.65, -1.5], 42, -1)], f, { kicks: [[2, 0.6]] });
    case 'H2': return camFromKeys([k(s.a, [31, 0.05, -9], [31, 2.4, 2], 46), k(F.merda - 2, [31, 0.1, -8.6], [31, 2.8, 2], 46), k(F.merda + 5, [31, 0.3, -7.2], [31, 3.4, 2], 44, -2, 'out'), k(E, [31, 0.32, -7.1], [31, 3.5, 2], 44, -2)], f, { kicks: [[F.merda, 0.8]] });
    case 'H3': return camFromKeys([k(s.a, [X + 0.42, 1.62, 1.6], [X + 0.4, 1.58, -0.8], 38), k(F.nariz0 - 2, [X + 0.42, 1.62, 1.45], [X + 0.4, 1.58, -0.8], 38), k(F.nariz0 + 4, [X + 0.42, 1.6, 0.95], [X + 0.4, 1.56, -0.8], 36, 0, 'out'), k(E, [X + 0.42, 1.6, 0.92], [X + 0.4, 1.56, -0.8], 36)], f, { kicks: [[F.nariz0, 0.7], [F.pol0, 0.3]] });
    case 'A1': return camFromKeys([k(s.a, [-16.9, 1.5, -9.6], [-16.9, 0.8, 0.5], 46), k(F.soltavam - 2, [-16.5, 1.3, -8.4], [-16.4, 0.75, 0.5], 44), k(F.barro - 3, [-15.6, 0.7, -6.0], [-15.3, 0.2, 0.2], 40, 0, 'out'), k(E, [-15.5, 0.62, -5.6], [-15.25, 0.1, 0.2], 40)], f, { kicks: [[F.barro, 0.6]] });
    case 'A2': return camFromKeys([k(s.a, [-14.0, -0.3, -5.6], [-14.6, -0.45, -2], 40), k(E, [-14.2, -0.32, -5.2], [-14.4, -0.45, -2], 40)], f, { kicks: [[F.direto + 6, 0.9]] });
    case 'B1': return camFromKeys([k(s.a, [4.6, 0.95, -7.6], [3.7, 0.4, -1.2], 42), k(F.mesmo - 3, [4.6, 0.9, -7.2], [3.9, 0.35, -1.4], 42), k(F.mesmo + 4, [5.65, 0.2, -6.5], [5.75, -0.45, -4.3], 38, 0, 'out'), k(E, [5.65, 0.2, -6.45], [5.75, -0.45, -4.3], 38)], f, { kicks: [[F.mesmo, 0.4]] });
    case 'C1': return camFromKeys([k(s.a, [-2.5, 1.55, 0.6], [-2.65, 1.5, 4.9], 42), k(F.oito - 3, [-2.55, 1.6, 1.4], [-2.75, 1.65, 4.9], 40), k(F.oito + 3, [-2.7, 1.75, 2.3], [-2.95, 1.95, 4.9], 38, 0, 'out'), k(E, [-2.7, 1.75, 2.35], [-2.95, 1.95, 4.9], 38)], f, { kicks: [[F.oito, 0.9]] });
    case 'C2': return camFromKeys([k(s.a, [-6, 0.35, -5.6], [-6, -0.55, -1.8], 42), k(F.sopa - 2, [-6, 0.3, -5.2], [-6, -0.55, -1.8], 42), k(F.sopa + 4, [-6, 0.05, -4.2], [-6, -0.5, -1.8], 40, 0, 'out'), k(E, [-6, 0.04, -4.15], [-6, -0.5, -1.8], 40)], f, { kicks: [[F.sopa, 0.6]] });
    case 'C3': return camFromKeys([k(s.a, [9.1, 1.55, -2.0], [9.1, 1.35, 1.7], 40), k(F.insuportável - 3, [9.15, 1.5, -1.6], [9.2, 1.3, 1.7], 40), k(F.insuportável + 4, [9.35, 1.3, -0.6], [9.45, 1.1, 1.85], 42, 3, 'out'), k(E, [9.35, 1.3, -0.55], [9.45, 1.1, 1.85], 42, 3)], f, { kicks: [[F.insuportável, 0.5]] });
    case 'D1': return camFromKeys([k(s.a, [41, 0.4, -30], [41, 3.5, 4], 50), k(E, [41.5, 1.8, -28.5], [41.5, 8.5, 4], 50)], f);
    case 'D2': return camFromKeys([k(s.a, [X + 0.1, 1.95, 2.8], [X, 2.0, -2.5], 42), k(E, [X + 0.25, 2.0, 2.2], [X, 2.1, -2.5], 42)], f, { kicks: [[F.cortinas, 0.3]] });
    case 'D3': return camFromKeys([k(s.a, [X, 2.2, 1.6], [X, 2.35, -2.8], 40), k(E, [X, 2.15, 2.4], [X, 2.3, -2.8], 42, -3)], f, { kicks: [[F.adiantou, 1.0]] });
    case 'D4': return camFromKeys([k(s.a, [29.25, 1.5, -1.4], [29, 1.45, 2.6], 40), k(E, [29.2, 1.55, -0.9], [29, 1.5, 2.0], 40)], f, { kicks: [[F.lenço, 0.3]] });
    case 'E1': return camFromKeys([k(s.a, [X, 1.95, 4.4], [X, 1.5, -1.6], 44), k(E, [X - 0.2, 1.9, 3.8], [X, 1.55, -1.6], 44)], f);
    case 'E2': return camFromKeys([k(s.a, [X, 1.62, 1.75], [X, 1.58, -0.6], 38), k(F.pele - 1, [X, 1.62, 1.6], [X, 1.58, -0.6], 38), k(F.pele + 4, [X, 1.6, 1.0], [X, 1.56, -0.6], 36, 2, 'out'), k(E, [X, 1.6, 0.98], [X, 1.56, -0.6], 36, 2)], f, { kicks: [[F.pele, 0.6]] });
    case 'E3': return camFromKeys([k(s.a, [X + 0.15, 1.6, 1.5], [X, 1.56, -0.6], 38), k(F.nariz2 - 2, [X + 0.12, 1.6, 1.35], [X, 1.56, -0.6], 38), k(F.nariz2 + 4, [X + 0.03, 1.56, 0.82], [X, 1.54, -0.6], 34, 0, 'out'), k(E, [X + 0.03, 1.56, 0.8], [X, 1.54, -0.6], 34)], f, { kicks: [[F.nariz2, 0.7]] });
    case 'F1': return camFromKeys([k(s.a, [X, 1.7, 2.9], [X, 1.8, -1], 42), k(F.dezoito - 2, [X, 1.7, 2.6], [X, 1.8, -1], 42), k(F.dezoito + 5, [X, 1.95, 1.6], [X, 2.1, -1], 40, 0, 'out'), k(E, [X, 1.95, 1.55], [X, 2.1, -1], 40)], f, { kicks: [[s.a + 2, 1.0], [F.dezoito, 0.5]] });
    case 'F2': return camFromKeys([k(s.a, [-104.6, 1.25, 60.15], [-97, 1.15, 60], 50), k(E, [-103.4, 1.3, 60.1], [-96, 1.15, 60], 50)], f, { kicks: [[F.quilômetros, 0.4]] });
    case 'G1': return camFromKeys([k(s.a, [14, 1.4, 5.2], [13.9, 1.9, -1], 44), k(E, [13.9, 1.5, 4.6], [13.8, 2.1, -1], 44)], f, { kicks: [[F.cheiro2, 0.4]] });
    case 'G4': return camFromKeys([k(s.a, [13.6, 2.6, 1.6], [13.5, 2.75, -2.5], 40), k(F.fedor - 2, [13.55, 2.62, 1.0], [13.5, 2.75, -2.5], 40), k(F.fedor + 4, [13.5, 2.7, 0.2], [13.5, 2.75, -2.5], 38, 0, 'out'), k(E, [13.5, 2.7, 0.15], [13.5, 2.75, -2.5], 38)], f, { kicks: [[F.doença, 0.4], [F.fedor, 0.6]] });
    case 'G2': return camFromKeys([k(s.a, [14.4, 2.3, 1.9], [13.5, 2.7, -2.5], 42, -4), k(E, [14.3, 2.3, 1.7], [13.5, 2.7, -2.5], 42, -4)], f, { kicks: [[F.errados, 1.0]] });
    case 'G3': return camFromKeys([k(s.a, [6.05, 0.6, -1.5], [6, 0.55, 0.3], 36), k(F.suja - 2, [6.05, 0.58, -1.25], [6, 0.55, 0.3], 36), k(F.suja + 4, [6.02, 0.55, -0.75], [6, 0.52, 0.3], 34, 0, 'out'), k(E, [6.02, 0.55, -0.73], [6, 0.52, 0.3], 34)], f, { kicks: [[F.suja, 0.5]] });
    case 'K1': return camFromKeys([k(s.a, [-92.6, 0.75, 60.5], [-97, 0.2, 60], 44), k(E, [-93.0, 0.72, 60.45], [-97.4, 0.2, 60], 44)], f, { kicks: [[F.cocô, 0.6]] });
    case 'K2': return camFromKeys([k(s.a, [-6, 0.5, -6.2], [-6, -0.25, -2], 42), k(E, [-6.2, 0.4, -5.6], [-6.1, -0.25, -2], 42)], f);
    case 'L1': return camFromKeys([k(s.a, [-6, 1.6, -2.6], [-6, 1.55, 1.6], 42), k(F.querer - 2, [-6, 1.6, -2.3], [-6, 1.55, 1.6], 42), k(F.querer + 4, [-6, 1.75, -0.9], [-6, 1.75, 1.6], 40, 0, 'out'), k(E, [-6, 1.75, -0.85], [-6, 1.75, 1.6], 40)], f, { kicks: [[F.querer, 0.4]] });
    default: return camFromKeys([k(s.a, [X, 1.55, 2.2], [X, 1.5, -2.4], 42), k(F.banheiro - 2, [X + 0.02, 1.45, 0.9], [X, 1.4, -2.6], 40), k(F.banheiro + 5, [X + 0.03, 1.4, -0.3], [X, 1.38, -2.7], 38, 0, 'out'), k(FRAMES + 5, [X + 0.03, 1.4, -0.35], [X, 1.38, -2.7], 38)], f, { kicks: [[F.tam2, 0.5]] });
  }
};

const LIGHT = { H1: 'chamber', H3: 'chamber', D2: 'chamber', D3: 'chamber', E1: 'chamber', E2: 'chamber', E3: 'chamber', F1: 'chamber', Z1: 'chamber', F2: 'tunnel', K1: 'tunnel', K2: 'clean', L1: 'clean' };
const DOF = { H1: 6, H2: 6, H3: 14, A1: 5, A2: 10, B1: 6, C1: 9, C2: 9, C3: 9, D1: 0, D2: 6, D3: 8, D4: 8, E1: 5, E2: 14, E3: 14, F1: 8, F2: 4, G1: 6, G4: 10, G2: 10, G3: 16, K1: 6, K2: 6, L1: 8, Z1: 10 };
const CENTER = { D1: [36, 0], D4: [29, 1], F2: [-100, 60], K1: [-95, 60], G1: [14, 0], G4: [14, 0], G2: [14, 0], G3: [6, 0], C1: [-3, 3], C3: [9, 1], A1: [-16, 0], A2: [-14, -2], B1: [4, -1], C2: [-6, -2], K2: [-6, -2], L1: [-6, 1], H2: [31, 0] };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id, ch = LIGHT[id] === 'chamber';
  applyLight(LIGHTS[LIGHT[id] || 'haze'], CENTER[id] || (ch ? [X, -1] : [0, 0]));
  const water = id === 'C2' ? smooth(seg(f, s.a, F.sopa + 6)) : id === 'K2' ? 1.3 + 0.7 * smooth(seg(f, s.a, s.a + 20)) : id === 'L1' ? 2 : ['C3', 'D1', 'D4', 'G1', 'G4', 'G2', 'G3'].includes(id) ? 1 : 0;
  worldAt(f, { water, wet: id === 'D2' ? smooth(seg(f, F.encharcaram + 4, F.químico + 6)) : id === 'D3' || id === 'E1' ? 1 : id === 'F1' || id === 'Z1' || id === 'H1' || id === 'H3' || id === 'E2' || id === 'E3' ? 0.6 : 0,
    blow: id === 'D3' ? 0.6 + 0.4 * Math.sin(t * 9) : id === 'H1' || id === 'Z1' ? 0.35 : 0.1, outside: id === 'Z1' ? [0.78, 0.86, 0.5] : [0.8, 0.88, 0.5],
    rings: id === 'F2' ? 4 + 10 * smooth(seg(f, s.a + 3, F.esg1 + 4)) : 14, flowSp: id === 'K1' ? 2.6 : 0.3 });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = SHOTS.filter((x) => x.id === 'F1' || x.id === 'K2').reduce((m, x) => Math.max(m, f >= x.a ? Math.max(0, 1 - (f - x.a) / 6) * 0.85 : 0), 0);
  post.vignette = id === 'F2' || id === 'K1' ? 0.4 : 0.24;
  beginCards(); cast(f, s, t); endCards();
};

// ---------------- elenco por tomada ----------------
const plopAt = (tag, f, p0, f0, period = 0, xoff = 0) => { // cocô cai do cano e espirra na água
  const n = period ? Math.max(0, Math.floor((f - f0) / period)) : 0, fs = f0 + n * period, k = (f - fs) / 12;
  if (f < f0) return; const [x, y, z] = p0;
  if (k < 1) fx(tag + 'p', x + xoff, lerp(y - 0.05, -0.65, k * k), z - 0.08 - 0.15 * k, 0.16, 'poo', (p) => poo(p), k * 2);
  else if (k < 2.2) { const e = (k - 1) / 1.2; fx(tag + 's', x + xoff, -0.62, z - 0.25, 0.3, `spl|${q(e, 10)}`, (p) => splash(p, e)); fx(tag + 'r', x + xoff, -0.72, z - 0.3, 0.45, `rip|${q(e, 10)}`, (p) => ripple(p, e)); }
};
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1 / Z1: plenário, o fedor entra pela janela ----------
  if (id === 'H1' || id === 'Z1') {
    const z1 = id === 'Z1', faint = z1 ? 1 : smooth(seg(f, 6, s.b - 10));
    card('mpL', K.MP(1), X - (z1 ? 0.8 : 0.85), z1 ? -1.6 : -1.7, alive(f, 11, { expr: faint > 0.4 ? 'dazed' : 'gag', green: 0.8, tilt: -4 - 6 * faint, arms: [{ a: 20 + 30 * faint, e: 10 }, { a: 25, e: 20 }] }), { roll: -0.32 * faint, res: 'mid' });
    card('mpC', K.MP(0), X + (z1 ? 0.8 : 0.05), z1 ? -1.6 : -1.25, alive(f, 12, { expr: z1 ? 'gag' : t < 0.6 ? 'sniff' : 'gag', green: z1 ? 0.6 : 0.2 + 0.5 * seg(f, 10, 50), hanky: z1 || t > 0.5 ? { side: 1, k: 1 } : null, sweat: 1 }));
    if (!z1) card('mpR', K.MP(2), X + 0.9, -1.75, alive(f, 13, { expr: 'disgust', green: 0.4, hanky: { side: -1, k: 1 }, look: -0.5 }), { res: 'mid' });
    for (let i = 0; i < 4; i++) { const ph = ((f + i * 18) / 70) % 1; stinkFx('in' + i, X - 0.5 + i * 0.35 + 0.4 * Math.sin(ph * 4 + i), 2.6 - 0.6 * ph + 0.2 * Math.sin(i), -2.9 + 2.2 * ph, 0.35 + 0.5 * ph, f, { alpha: 0.75 * Math.sin(Math.PI * ph) + 0.05 }); }
    flies('hf', f, X + 0.3, 2.3, -1.2, 3, 0.5);
    if (z1) { const wink = f >= F.tam2 - 2;
      duckCard('zduck', X, -2.68, duckAlive(f, 5, { feet: true, pin: 1, beak: 'smirk', eyes: wink ? 'wink' : f >= F.amigo - 2 ? 'malicia' : 'lid', wing: wink ? Math.abs(Math.sin(t * 7)) : 0, look: 0 }), { y: 1.0, s: 0.62, res: 'hi' }); }
  }
  // ---------- H2: o fedor sobe do rio em direção ao Parlamento ----------
  if (id === 'H2') { for (let i = 0; i < 6; i++) { const ph = ((f + i * 11) / 60) % 1; stinkFx('up' + i, 28.5 + i * 1.0 + 0.5 * Math.sin(i * 3 + t), -0.4 + 4.5 * ph, -4.5 + 3.5 * ph, 0.9 + 1.4 * ph, f, { alpha: 0.85 * Math.min(1, Math.sin(Math.PI * ph) * 1.6), face: 'none' }); }
    flies('h2f', f, 31, 0.6, -5.2, 4, 0.6, 0.09); }
  // ---------- H3: o fedor chega no nariz ----------
  if (id === 'H3') { const g = seg(f, F.nariz0 - 2, F.pol0 + 6), jump = Math.max(0, Math.sin(Math.PI * seg(f, F.nariz0 - 2, F.nariz0 + 8)));
    card('pol', K.MP(2), X + 0.4, -0.8, alive(f, 21, { expr: f < F.nariz0 - 2 ? 'sniff' : f < F.pol0 + 2 ? 'shock' : 'gag', green: 0.85 * g, look: f < F.nariz0 - 2 ? -0.6 : 0, headTilt: f < F.nariz0 - 2 ? -6 : 0 }), { y: 0.12 * jump });
    const k = seg(f, s.a, F.nariz0); stinkFx('nose', X - 0.2 + 0.5 * k, 1.85, -0.5, 0.18 + 0.1 * k, f, { alpha: 0.8 }); }
  // ---------- A1: privadas na beira do rio ----------
  if (id === 'A1') { const sl = f >= F.soltavam - 3;
    [[-18.6, K.NAVVY(0), 31], [-15.2, K.NAVVY(2), 32], [-11.8, K.MP(3), 33], [-22, K.WATERMAN, 34]].forEach(([x, o, sd], i) => card('oh' + i, o, x, 0.85, alive(f, sd, { expr: sl ? (i === 1 ? 'malicia' : i === 2 ? 'proud' : 'relief') : 'whistle', look: i === 1 && sl ? 0 : -0.4 }), { s: 0.95, res: i === 1 ? 'hi' : 'mid' }));
    WORLD.pipes.forEach((p0, i) => plopAt('a' + i, f, p0, F.soltavam - 2 + i * 7, 24)); }
  // ---------- A2: o pato sai de ré ----------
  if (id === 'A2') { const fall = F.direto + 2, back = smooth(seg(f, fall + 8, s.b)), shock = f >= fall + 6;
    duckCard('duckA', -14.5 + 1.5 * back, -2.7 - 0.4 * back, duckAlive(f, 7, { eyes: shock ? 'shock' : 'open', beak: shock ? 'open' : 'closed', tilt: shock ? -8 : 0, look: shock ? -0.5 : 0.4 }), { y: DUCK_Y, s: 0.6, flip: false });
    plopAt('a2', f, [-15.2, -0.3, -1.9], fall, 0, 0);
    if (back > 0.05) for (let k = 0; k < 2; k++) { const e = (back * 2 + k * 0.5) % 1; fx('wk' + k, -14.5 + 1.5 * back - 0.3, -0.72, -2.65 - 0.4 * back, 0.4, `rip|${q(e, 10)}`, (p) => ripple(p, e)); } }
  // ---------- B1: o aguadeiro e quem bebe ----------
  if (id === 'B1') { const dip = Math.sin(t * 3.4), drink = smooth(seg(f, F.bebia - 4, F.bebia + 8));
    card('wm', K.WATERMAN, 4.3, -2.5, alive(f, 41, { expr: 'smile', prop: { kind: 'bucket', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 20 + 18 * dip, e: 10 }], tilt: 8 + 6 * dip, look: -0.3 }), { y: -0.24, res: 'mid' });
    card('lady', K.LADY(0), 2.6, 0.45, alive(f, 42, { expr: drink > 0.5 ? 'smile_closed' : 'smile', prop: { kind: 'mug', side: 1, ang: -40 * drink }, arms: [{ a: 8, e: 6 }, { a: 20 + 15 * drink, e: 30 + 110 * drink, front: true }], headTilt: -6 * drink }), { res: 'mid' });
    const sh = f >= F.mesmo - 3; duckCard('duckB', 5.75, -4.3, duckAlive(f, 9, { eyes: sh ? 'shock' : 'open', beak: sh ? 'open' : 'closed', look: sh ? 0 : -0.6 }), { y: DUCK_Y, s: 0.5 }); }
  // ---------- C1: o calor ----------
  if (id === 'C1') { const k = smooth(seg(f, s.a, F.oito)), pop = seg(f, F.oito - 1, F.oito + 10);
    fx('thermo', -3.15, 1.85, 4.9, 0.6, `th|${q(k, 30)}|${q(pop, 10)}`, (p) => thermo(p, 0.3 + 0.7 * k, pop), 0.04 * Math.sin(t * 30) * k);
    card('hot', K.NAVVY(1), -2.25, 3.7, alive(f, 51, { expr: pop > 0 ? 'shock' : 'tired', sweat: 1, prop: { kind: 'brick', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 30 + 30 * Math.abs(Math.sin(t * 6)), e: 100, front: true }], look: -0.6 })); }
  // ---------- C2: o Tâmisa vira sopa ----------
  if (id === 'C2') { for (let i = 0; i < 8; i++) { const ph = ((f + i * 9) / 26) % 1; fx('bub' + i, -7.2 + (i % 4) * 0.8 + 0.2 * rnd(i, 1), -0.72, -2.4 - Math.floor(i / 4) * 0.9, 0.28, `bub|${q(ph, 10)}`, (p) => bubble(p, ph)); }
    fx('fish', -6.6 + 0.2 * Math.sin(t), -0.72, -2.6, 0.35, 'fish', fishBones, 0.1 * Math.sin(t * 2)); fx('boot', -5.0, -0.78, -3.2, 0.3, 'boot', boot, 0.3 + 0.1 * Math.sin(t * 1.5));
    for (let i = 0; i < 3; i++) { const ph = ((f + i * 14) / 45) % 1; stinkFx('st' + i, -6.8 + i * 0.8, -0.5 + 1.4 * ph, -2.6, 0.35 + 0.5 * ph, f, { alpha: 0.8 * Math.sin(Math.PI * ph) }); }
    duckCard('duckC', -5.6, -2.2, duckAlive(f, 11, { eyes: f >= F.sopa - 2 ? 'gag' : 'open', green: 0.3 + 0.5 * seg(f, s.a, F.sopa), beak: 'open' }), { y: DUCK_Y, s: 0.45 });
    flies('c2f', f, -6, 0.0, -2.5, 4, 0.6, 0.06); }
  // ---------- C3: insuportável ----------
  if (id === 'C3') { const fall = smooth(seg(f, F.insuportável - 3, F.insuportável + 10));
    card('ladyC', K.LADY(1), 8.6, 1.65, alive(f, 61, { expr: 'gag', green: 0.55, hanky: { side: 1, k: 1 } }), { res: 'mid' });
    card('mpF', K.MP(3), 9.65, 1.85, alive(f, 62, { expr: fall > 0.3 ? 'dazed' : 'disgust', green: 0.4 + 0.4 * fall, hanky: fall < 0.3 ? { side: -1, k: 1 } : null, arms: [{ a: 20 + 60 * fall, e: 20 }, { a: 20 + 60 * fall, e: 20 }] }), { roll: -0.55 * fall, y: 0.1 * Math.sin(Math.PI * fall), res: 'mid' });
    stinkFx('pass', 7.4 + 1.2 * seg(f, s.a, s.b), 1.4, 1.1, 0.9, f, { alpha: 0.6 }); flies('c3f', f, 9.1, 1.9, 1.4, 3, 0.4); }
  // ---------- D1: o Parlamento na beira do rio ----------
  if (id === 'D1') { for (let i = 0; i < 7; i++) { const ph = ((f + i * 13) / 80) % 1; stinkFx('dp' + i, 33 + i * 2.2, 0.0 + 4 * ph, -10 + 9 * ph, 2.0 + 2.5 * ph, f, { alpha: 0.85 * Math.min(1, Math.sin(Math.PI * ph) * 1.5) }); } }
  // ---------- D2 / D3: cortinas encharcadas ----------
  if (id === 'D2' || id === 'D3') { const d3 = id === 'D3', thr = d3 ? 0 : Math.max(0, Math.sin(Math.PI * seg(f, F.encharcaram - 4, F.encharcaram + 14)));
    const knock = d3 ? smooth(seg(f, F.adiantou - 2, F.adiantou + 8)) : 0;
    card('wk0', K.NAVVY(1), X - 0.72, -1.9, alive(f, 71, d3 ? { expr: knock > 0.3 ? 'gag' : 'shock', green: 0.6 * knock, arms: [{ a: 60, e: 30 }, { a: 60, e: 30 }] } : { expr: f < F.cortinas ? 'stern' : 'proud', prop: { kind: 'bucket', side: 1 }, arms: [{ a: 30, e: 40, front: true }, { a: 60 + 90 * thr, e: 20 }] }), { roll: -0.5 * knock, res: 'mid' });
    card('wk1', K.NAVVY(2), X + 0.75, -1.9, alive(f, 72, d3 ? { expr: knock > 0.3 ? 'dazed' : 'shock', green: 0.7 * knock, arms: [{ a: 60, e: 30 }, { a: 60, e: 30 }] } : { expr: f < F.químico - 4 ? 'smile' : 'proud', hanky: { side: -1, k: 0.4 }, arms: [{ a: 8, e: 6 }, { a: 40, e: 70, front: true }] }), { roll: 0.45 * knock, res: 'mid' });
    if (!d3) { for (let k = 0; k < 6; k++) { const ph = seg(f, F.encharcaram + k * 3, F.encharcaram + k * 3 + 14); if (ph > 0 && ph < 1) fx('spl' + k, X - 0.8 + 1.0 * ph + 0.2 * Math.sin(k), 1.7 + 1.0 * ph - 0.6 * ph * ph, -2.4 - 0.2 * ph, 0.18, 'drop', (p) => p.ell(150, 300, 40, 50, 'rgba(240,248,255,0.9)', 5)); }
      for (let k = 0; k < 6; k++) { const ph = ((f + k * 7) / 18) % 1, side = k % 2 ? 1 : -1; fx('drip' + k, X + side * (1.2 + 0.15 * (k % 3)), 0.9 - 0.85 * ph, -2.7, 0.06, 'drip', (p) => p.ell(150, 300, 40, 60, '#cfe4f0', 6)); } }
    else { const k = seg(f, s.a, s.b); stinkFx('evil', X, 2.5 - 0.2 * k, -3.0 + 1.6 * easeOut(k), 0.7 + 0.5 * k, f, { face: 'evil', alpha: 0.9 }); } }
  // ---------- D4: deputado saindo de lenço no nariz ----------
  if (id === 'D4') { const p = seg(f, s.a, s.b), wl = walkLegs(t, 1.6, 0.3);
    card('exit', K.MP(4), 29 + 0.1 * Math.sin(t * 2), lerp(2.6, 1.0, p), alive(f, 81, { expr: f >= F.lenço - 3 ? 'disgust' : 'gag', green: 0.5, hanky: { side: 1, k: 1 }, ...wl, sweat: 1, look: -0.3 }), { y: wl.bob });
    for (let i = 0; i < 3; i++) { const ph = ((f + i * 15) / 45) % 1; stinkFx('door' + i, 28.4 + i * 0.6, 1.2 + 1.8 * ph, 2.85 - 0.4 * ph, 0.4 + 0.5 * ph, f, { alpha: 0.7 * Math.sin(Math.PI * ph) }); }
    flies('d4f', f, 29.3, 2.3, 1.5, 2, 0.35); }
  // ---------- E1–E3: os políticos sentiram… no nariz ----------
  if (id === 'E1') { [[-1.35, -2.0, 5, 'gag'], [-0.45, -1.3, 1, 'disgust'], [0.5, -1.5, 3, 'gag'], [1.4, -2.0, 4, 'pained']].forEach(([dx, z, v, e], i) =>
      card('mpE' + i, K.MP(v), X + dx, z, alive(f, 90 + i, { expr: f >= F.problema - 2 && i === 1 ? 'shock' : e, green: 0.4 + 0.15 * i, hanky: i % 2 ? { side: i === 1 ? 1 : -1, k: 1 } : null, sweat: i === 2 ? 1 : 0 }), { res: 'mid' }));
    for (let i = 0; i < 3; i++) { const ph = ((f + i * 20) / 60) % 1; stinkFx('e1' + i, X - 1 + i, 2.2 + 0.3 * ph, -1.8 + 0.6 * ph, 0.5 + 0.3 * ph, f, { alpha: 0.6 * Math.sin(Math.PI * ph) }); } }
  if (id === 'E2' || id === 'E3') { const e3 = id === 'E3', pin = e3 ? spring(seg(f, F.nariz2 - 3, F.nariz2 + 12), 9, 4) : 0;
    card('hero', K.MP(0), X, -0.6, alive(f, 100, { expr: !e3 ? (f >= F.pele - 2 ? 'malicia' : 'gag') : f < F.nariz2 - 3 ? 'squint' : 'proud', green: e3 ? 0.5 - 0.4 * pin : 0.5, look: 0,
      pin: e3 && f >= F.nariz2 - 3 ? Math.max(0.05, pin) : 0, arms: e3 && f >= F.nariz2 - 3 ? [{ a: 8, e: 6 }, { a: 30, e: 120, front: true }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }] }));
    stinkFx('e2s', X - 0.75, 2.2, -1.4, 0.5, f, { alpha: 0.5 }); }
  // ---------- F1: a lei saiu em dezoito dias ----------
  if (id === 'F1') { const up = spring(seg(f, s.a, s.a + 14), 8, 4);
    card('spk', K.MP(5), X, -0.9, alive(f, 110, { expr: f >= F.dezoito - 2 ? 'proud' : 'stern', pin: 1, prop: { kind: 'lawpaper', side: 1, ang: 6 * Math.sin(t * 8) }, arms: [{ a: 8, e: 6 }, { a: 30 + 120 * up, e: 10 }] }));
    [[-0.95, -1.7, 1], [0.95, -1.7, 3]].forEach(([dx, z, v], i) => card('chr' + i, K.MP(v), X + dx, z, alive(f, 111 + i, { expr: 'relief_open', pin: 1, arms: [{ a: 140 + 15 * Math.sin(t * 9 + i), e: 20 }, { a: 140 - 15 * Math.sin(t * 9 + i), e: 20 }] }), { y: 0.05 * Math.abs(Math.sin(t * 9 + i)), res: 'mid' }));
    for (let k = 0; k < 7; k++) { const ph = ((f - s.a) / 22 + k / 7) % 1; fx('pg' + k, X - 1.4 + 2.8 * ph, 1.4 + 1.4 * Math.sin(k * 2.1) * 0.5 + 0.6 * ph, -0.2 + 0.4 * Math.sin(k), 0.16, 'page', (p) => page(p), ph * 6 + k); } }
  // ---------- F2: quase dois mil quilômetros de esgoto ----------
  if (id === 'F2') { const sw = Math.sin(t * 5);
    card('eng', K.ENGINEER, -101.3, 60.35, alive(f, 120, { expr: f >= F.quilômetros - 2 ? 'proud' : 'confident', prop: { kind: 'plan', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 40, e: 90, front: true }] }));
    card('nv0', K.NAVVY(0), -99.0, 59.55, alive(f, 121, { expr: 'stern', prop: { kind: 'shovel', side: 1, ang: -20 + 25 * sw }, arms: [{ a: 30 + 20 * sw, e: 40, front: true }, { a: 40 + 20 * sw, e: 60, front: true }], tilt: 8 * sw }), { res: 'mid' });
    card('nv1', K.NAVVY(2), -97.4, 60.45, alive(f, 122, { expr: 'proud', prop: { kind: 'brick', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 60 + 50 * Math.max(0, Math.sin(t * 4)), e: 60, front: true }] }), { res: 'mid' }); }
  // ---------- G1 / G4 / G2: a culpa era do fedor? ----------
  if (id === 'G1') { stinkFx('miaG', 13.4, 2.7, -2.5, 1.4, f, { alpha: 0.85 });
    card('engG', K.ENGINEER, 14.55, 1.2, alive(f, 130, { expr: f >= F.cheiro2 - 3 ? 'stern' : 'sniff', arms: [{ a: 135 + 6 * Math.sin(t * 4), e: -5 }, { a: 8, e: 6 }], look: -0.5 }));
    card('docG', K.MP(1), 13.3, 1.55, alive(f, 131, { expr: 'disgust', hanky: { side: 1, k: 1 }, green: 0.4, look: 0.3 }), { res: 'mid' }); flies('g1f', f, 13.4, 2.8, -2.2, 3, 0.8, 0.1); }
  if (id === 'G4' || id === 'G2') { const g2 = id === 'G2', faceK = g2 ? 1 : seg(f, F.doença - 3, F.doença + 2), dd = g2 ? smooth(seg(f, F.errados - 2, s.b)) : 0;
    stinkFx('mia', 13.5, 2.7 - 0.2 * dd, -2.5, 1.25 * (1 - 0.3 * dd), f, { face: g2 && f >= F.errados - 2 ? 'x' : faceK > 0.5 ? 'evil' : 'none', alpha: 0.9, k: 1 - 0.25 * dd, roll: 0.2 * dd });
    flies('g4f', f, 13.5, 2.8, -2.2, 3, 0.7, 0.08); }
  // ---------- G3: a cólera vinha da água ----------
  if (id === 'G3') { fx('glass', 6, 0.42, 0.3, 0.62, `glass|${q(t, 8)}`, (p) => glassOf(p, q(t, 8))); }
  // ---------- K1: o esgoto leva o cocô embora ----------
  if (id === 'K1') { for (let i = 0; i < 6; i++) { const x = -104 + ((f - s.a) * 0.1 + i * 1.75) % 10.5; fx('pk' + i, x, 0.2, 60 + 0.18 * Math.sin(i * 2), 0.32, `pooE|${i % 2}`, (p) => poo(p, i % 2 === 0), 0.2 * Math.sin(t * 3 + i));
      if (i % 2) microbeFx('rid' + i, x + 0.05, 0.55, 60.05, 0.2, f, { mood: 'shock', col: i % 4 === 1 ? '#a86ad0' : '#7ac84a' }); } }
  // ---------- K2: a cólera foi sumindo ----------
  if (id === 'K2') { const k = seg(f, s.a, s.b);
    duckCard('duckK', -5.65, -2.6, duckAlive(f, 13, { eyes: 'happy', beak: 'smirk', wing: Math.abs(Math.sin(t * 5)) }), { y: DUCK_Y, s: 0.55 });
    for (let i = 0; i < 3; i++) microbeFx('bye' + i, -6.75 + i * 0.4 - 0.45 * k, -0.15 - 0.2 * k - 0.1 * i, -2.8 - 0.4 * k, 0.32 * (1 - 0.45 * k), f, { mood: i === 1 ? 'sad' : 'bye', wave: 1, col: i === 2 ? '#a86ad0' : '#7ac84a', roll: 0.2 * Math.sin(t * 3 + i) }); }
  // ---------- L1: acertaram sem querer ----------
  if (id === 'L1') { const sh = spring(seg(f, F.querer - 4, F.querer + 10), 8, 4);
    card('engL', K.ENGINEER, -6, 1.4, alive(f, 140, { expr: f >= F.querer - 4 ? 'smug' : 'proud', arms: [{ a: 30 + 25 * sh, e: 90 * sh }, { a: 30 + 25 * sh, e: 90 * sh }], headTilt: 8 * sh }), { y: 0.03 * sh });
    [[-0.85, 2.1, 0], [0.85, 2.1, 3]].forEach(([dx, z, v], i) => card('chL' + i, K.MP(v), -6 + dx, z, alive(f, 141 + i, { expr: i ? 'grin' : 'relief_open', arms: [{ a: 150 + 12 * Math.sin(t * 8 + i), e: 15 }, { a: 20, e: 10 }] }), { res: 'mid' })); }
};
