// story.js — EP11 "A onda de melaço" (≈41 s). Ângulo virality: algo que quebra. Quadro 0 já em movimento: uma onda marrom gigante
// (≥ 50 % do quadro) descendo a SUA rua, um corredor fugindo na frente dela; "Bom… uma rua de Boston" = rebobina e corta pra 1919.
// Mortes (21) sem piada e sem trilha; humor só no fim, com a empresa ("melou de vez"). CTA: "Comenta MELAÇO".
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1244;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['onda'], ['melaço'], ['atravessou'], ['sua'], ['rua'], ['bom'], ['uma', 'uma_b'], ['rua', 'rua_b'], ['boston'], ['um', 'um_t'], ['tanque'], ['gigante'], ['guardava'], ['oito'], ['milhões'], ['litros'],
    ['melaço', 'melaço2'], ['o', 'o_t'], ['vazava'], ['a', 'a_emp'], ['empresa'], ['não'], ['consertou'], ['pintou'], ['marrom'], ['ninguém'], ['ver'], ['um', 'um_dia'], ['esquentou'], ['repente'], ['e', 'e_est'],
    ['estourou'], ['a', 'a_onda'], ['onda', 'onda2'], ['varreu'], ['ruas'], ['cinquenta'], ['hora'], ['segundo'], ['relatos'], ['derrubou'], ['casas'], ['entortou'], ['trilho'], ['trem'], ['e', 'e_pior'], ['pior'],
    ['quanto'], ['mexia'], ['mais', 'mais_g'], ['grudava'], ['vinte'], ['pessoas'], ['morreram'], ['a', 'a_cul'], ['culpou'], ['anarquistas'], ['a', 'a_jus'], ['justiça'], ['não', 'não2'], ['comprou'], ['mal'], ['feito'],
    ['e', 'e_ch'], ['cheiro'], ['doce'], ['décadas'], ['a', 'a_cid'], ['cidade'], ['melada'], ['e', 'e_emp'], ['empresa', 'empresa2'], ['melou'], ['vez'], ['comenta'], ['melaço', 'melaço3'], ['fixadas']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.bom - 2], ['H3', F.uma_b - 1], ['A1', F.um_t - 3], ['A2', F.guardava - 3], ['B1', F.o_t - 3], ['B2', F.a_emp - 2], ['B3', F.pintou - 3], ['C1', F.um_dia - 3], ['C2', F.e_est - 2],
    ['D1', F.a_onda - 2], ['D2', F.cinquenta - 6], ['E1', F.derrubou - 3], ['E2', F.entortou - 6], ['F1', F.e_pior - 2], ['F2', F.mexia - 4], ['G1', F.vinte - 3], ['H4', F.a_cul - 2], ['H5', F.a_jus - 2],
    ['J1', F.e_ch - 2], ['K1', F.a_cid - 2], ['K2', F.e_emp - 2], ['Z1', F.comenta - 3]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1, INKC = '#241726';
const SX = -100, OX = 100, CX = 200;

// ---------------- cartões ----------------
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.skin}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.8 * Math.sin(f / 30 * 1.4 + seed), headTilt: (o.headTilt || 0) + 3 * Math.sin(f / 30 * 1.1 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.15 * Math.sin(f / 30 * 0.7 + seed) });
const fx = (id, cx, cy, cz, s, key, draw, roll = 0) => placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const walkLegs = (t, sp = 1.8, amp = 0.35) => { const w = Math.sin(t * sp * 6.283); return { legs: { l: Math.max(0, w) * amp, r: Math.max(0, -w) * amp }, bob: 0.025 * Math.abs(w) }; };
const JG = K.JOGGER, BS = K.BOSS, JD = K.JUDGE;

// ---------------- desenhos de efeito (300x500) ----------------
const MOL = '#6a3410', MOL2 = '#8a4a1c', HI = '#d8904a';
/** a onda de melaço: parede marrom com crista enrolando pra frente, brilhos e pingos */
const waveFx = (p, t) => { // frente da onda: parede marrom com rolos enrolando no topo, espuma, respingos voando
  const lumps = [[20, 210, 62], [88, 176, 70], [160, 160, 78], [232, 180, 68], [292, 214, 58]];
  const body = [[-20, 520], [-20, 230]]; for (const [x, y, r] of lumps) body.push([x, y - r * 0.6 + 6 * Math.sin(t * 6 + x)]); body.push([320, 240], [320, 520]);
  p.poly(body, MOL, 0);
  for (const [x, y, r] of lumps) { const yy = y + 6 * Math.sin(t * 6 + x); p.ell(x, yy, r, r * 0.82, MOL2, 7); p.ell(x - r * 0.25, yy - r * 0.3, r * 0.45, r * 0.25, 'rgba(216,144,74,0.7)', 0);
    p.arc(x, yy, r * 0.6, r * 0.5, 200 + 40 * Math.sin(t * 5 + x), 330 + 40 * Math.sin(t * 5 + x), 5, MOL); }
  p.stroke([[-20, 520], [-20, 230]], 7); p.stroke([[320, 240], [320, 520]], 7);
  for (let i = 0; i < 7; i++) { const y = 290 + i * 34; p.stroke([[0, y + 8 * Math.sin(t * 3 + i)], [100, y - 10 + 8 * Math.sin(t * 3.4 + i)], [200, y + 6], [300, y - 8 + 8 * Math.sin(t * 2.6 + i)]], 5, 'rgba(216,144,74,0.45)'); }
  for (let i = 0; i < 10; i++) { const ph = (t * 1.3 + i * 0.137) % 1, x = 10 + i * 31, y = 120 - 110 * ph + 160 * ph * ph; p.ell(x + 30 * ph * (i % 2 ? 1 : -1), y, 9 - 5 * ph, 11 - 6 * ph, MOL2, 3); }
  for (let i = 0; i < 6; i++) { const x = 20 + i * 54, k = (t * 2 + i * 0.3) % 1; p.ell(x, 500 - 20 * k, 30 + 10 * k, 14, MOL2, 5); } };
const rewindFx = (p) => { for (const dx of [0, 70]) p.poly([[160 - dx, 240], [160 - dx, 360], [80 - dx + 0, 300]].map(([x, y]) => [x + 40, y]), '#ffffff', 7); K.drawText(p, 'REW', 150, 420, 44, '#ffffff', 'bold', 8); };
const tankCut = (p, k) => { p.poly([[40, 140], [260, 140], [260, 460], [40, 460]], 'rgba(255,255,255,0.18)', 7); p.ell(150, 140, 110, 22, 'rgba(255,255,255,0.3)', 6);
  const y = lerp(460, 160, k); p.clip([[40, 140], [260, 140], [260, 460], [40, 460]], () => { p.poly([[40, y], [260, y], [260, 470], [40, 470]], MOL, 0); p.ell(150, y, 110, 16, MOL2, 4); });
  p.stroke([[40, 140], [40, 460]], 7); p.stroke([[260, 140], [260, 460]], 7); p.ell(150, 460, 110, 22, null, 7, 0, 180);
  p.g.save(); p.g.translate(286, 430); p.g.scale(0.16, 0.16); p.g.translate(-300, -1000); K.person(p, K.PAINTER(0), { light: LA, expr: 'shock', seed: 1 }); p.g.restore(); };
const drips = (p, t) => { for (let i = 0; i < 6; i++) { const ph = (t * 0.6 + i * 0.29) % 1, x = 40 + i * 44; p.band([[x, 40], [x, 40 + 380 * ph]], MOL, 10, 3, 'round'); p.ell(x, 50 + 380 * ph, 9, 12, MOL, 3); } };
const thermo = (p, k, sunK) => { p.poly([[126, 60], [174, 60], [174, 380], [126, 380]], '#f4f6f8', 7); p.ell(150, 410, 44, 44, '#c0302a', 7);
  p.poly([[138, 380 - 300 * k], [162, 380 - 300 * k], [162, 400], [138, 400]], '#c0302a', 0); for (let i = 0; i < 8; i++) p.stroke([[174, 90 + i * 36], [190, 90 + i * 36]], 4);
  if (sunK > 0) { p.g.save(); p.g.translate(60, 110); p.g.scale(sunK, sunK); for (let i = 0; i < 8; i++) { const a = i * 0.785; p.stroke([[34 * Math.cos(a), 34 * Math.sin(a)], [52 * Math.cos(a), 52 * Math.sin(a)]], 7, '#f2b02a'); } p.ell(0, 0, 26, 26, '#ffd84a', 6); p.g.restore(); } };
const burst = (p, k) => { p.g.save(); p.g.globalAlpha = 1 - 0.6 * k; for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.2, r = 30 + 200 * easeOut(k); p.dot(150 + r * Math.cos(a), 300 + r * Math.sin(a) * 0.8, 9, '#3a3c44'); }
  for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 40 + 120 * k; p.ell(150 + r * Math.cos(a), 300 + r * 0.7 * Math.sin(a), 40 + 40 * k, 34 + 30 * k, i % 2 ? MOL : MOL2, 6); } p.g.restore(); };
const crack = (p, k) => { const n = Math.round(6 * k); const pts = [[150, 40], [130, 120], [168, 190], [138, 270], [172, 350], [140, 430], [160, 490]]; if (n > 0) p.stroke(pts.slice(0, n + 1), 9, INKC); };
const speedo = (p, v) => { p.ell(150, 330, 130, 130, '#f4f6f8', 8, 180, 360); p.stroke([[20, 330], [280, 330]], 8);
  for (let i = 0; i <= 6; i++) { const a = Math.PI + (i / 6) * Math.PI; p.stroke([[150 + 104 * Math.cos(a), 330 + 104 * Math.sin(a)], [150 + 122 * Math.cos(a), 330 + 122 * Math.sin(a)]], 6); }
  const a = Math.PI + (v / 60) * Math.PI; p.stroke([[150, 330], [150 + 100 * Math.cos(a), 330 + 100 * Math.sin(a)]], 10, '#c0302a'); p.dot(150, 330, 14, INKC); K.drawText(p, 'km/h', 150, 380, 34, '#ffffff', 'bold', 6); };
const news = (p) => { p.poly([[20, 120], [280, 112], [284, 430], [16, 436]], '#efe8d6', 6); K.drawText(p, 'JORNAL · 1919', 150, 160, 26, INKC); p.stroke([[34, 182], [266, 180]], 4);
  K.drawText(p, 'ONDA DE', 150, 222, 40, '#7a2430'); K.drawText(p, 'MELAÇO!', 150, 266, 44, '#7a2430'); for (let i = 0; i < 6; i++) p.stroke([[40, 310 + i * 20], [260, 308 + i * 20]], 3, 'rgba(36,23,38,0.4)'); };
const bang = (p, k) => { p.g.save(); p.g.globalAlpha = 1 - k; for (let i = 0; i < 8; i++) { const a = i * 0.785; p.stroke([[150 + 50 * Math.cos(a), 300 + 50 * Math.sin(a)], [150 + (90 + 80 * k) * Math.cos(a), 300 + (90 + 80 * k) * Math.sin(a)]], 10, '#ffffff'); } p.g.restore(); };
const splash = (p, k) => { p.g.save(); p.g.globalAlpha = 1 - 0.7 * k; for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI, r = 30 + 140 * easeOut(k); p.ell(150 + r * Math.cos(a), 400 + r * Math.sin(a) + 120 * k * k, 18, 22, i % 2 ? MOL : MOL2, 5); } p.g.restore(); };
const sparks = (p, k) => { for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.3, r = 20 + 150 * k; p.stroke([[150 + r * Math.cos(a), 300 + r * Math.sin(a) + 100 * k * k], [150 + (r + 20) * Math.cos(a), 300 + (r + 20) * Math.sin(a) + 100 * k * k]], 6, '#ffd84a'); } };
const hatFloat = (p) => { p.ell(150, 330, 90, 22, '#2b2730', 6); p.ell(150, 300, 56, 44, '#2b2730', 6, 180, 360); p.stroke([[96, 316], [204, 316]], 8, '#4a3a34'); };
const shout = (p, txt) => { p.poly([[10, 200], [290, 190], [286, 330], [120, 330], [80, 380], [86, 330], [14, 334]], '#ffffff', 7); K.drawText(p, txt, 150, 264, 42, '#c0302a', 'bold', 0); };
const blueprint = (p, k) => { p.poly([[20, 100], [280, 100], [280, 460], [20, 460]], '#2f5a9a', 7); p.g.save(); p.g.strokeStyle = '#dce8f6'; p.g.lineWidth = 4; p.g.strokeRect(80, 170, 140, 220); p.g.beginPath(); p.g.ellipse(150, 170, 70, 16, 0, 0, 7); p.g.stroke(); p.g.restore();
  K.drawText(p, 'TANQUE', 150, 134, 30, '#dce8f6'); if (k > 0) { p.stroke([[100, 180], [130, 260], [110, 330], [140, 390]], 6, '#ffd84a'); p.g.save(); p.g.globalAlpha = Math.min(1, k * 2); p.stroke([[60, 150], [240, 420]], 16, '#c0302a'); p.stroke([[240, 150], [60, 420]], 16, '#c0302a'); p.g.restore(); } };
const calendar = (p, y) => { p.poly([[50, 140], [250, 140], [250, 440], [50, 440]], '#f6f2ea', 7); p.poly([[50, 140], [250, 140], [250, 200], [50, 200]], '#c0302a', 7); for (const x of [100, 200]) p.ell(x, 140, 10, 16, '#3a3c44', 4); K.drawText(p, String(y), 150, 320, 70, INKC); };
const smell = (p, t) => { for (let i = 0; i < 3; i++) { const pts = []; for (let j = 0; j < 10; j++) { const y = 460 - j * 40; pts.push([100 + i * 50 + 18 * Math.sin(t * 4 + j * 0.9 + i), y]); } p.stroke(pts, 4, 'rgba(176,104,40,0.6)'); } };
const strands = (p, k) => { for (let i = 0; i < 4; i++) { const x = 110 + i * 26; p.stroke([[x, 300 - 160 * k], [x + 6 * Math.sin(i), 400], [x, 480]], 6 - 2 * k, MOL); } };
const sparkleFx = (p, k) => { for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 40 + 90 * k, x = 150 + r * Math.cos(a), y = 300 + r * Math.sin(a), s = 18 * (1 - k) + 4; p.poly([[x, y - s * 2], [x + s * 0.5, y - s * 0.5], [x + s * 2, y], [x + s * 0.5, y + s * 0.5], [x, y + s * 2], [x - s * 0.5, y + s * 0.5], [x - s * 2, y], [x - s * 0.5, y - s * 0.5]], '#ffe27a', 4); } };
const comment = (p, k) => { p.g.save(); p.g.translate(150, 300); p.g.scale(k, k); p.g.translate(-150, -300);
  p.poly([[16, 200], [284, 200], [284, 360], [120, 360], [70, 410], [80, 360], [16, 360]], '#ffffff', 7); K.drawText(p, 'MELAÇO', 150, 282, 56, '#8a4a1c', 'bold', 0); p.g.restore(); };
const signFx = (p) => { p.poly([[20, 240], [280, 240], [280, 340], [20, 340]], '#c9a043', 7); K.drawText(p, 'EMPRESA', 150, 292, 52, INKC); p.stroke([[60, 340], [60, 480]], 10, '#5a3b22'); p.stroke([[240, 340], [240, 480]], 10, '#5a3b22'); };

const waveRow = (x, y, z, s, t) => { fx('wave', x, y, z, s, `wv|${q(t, 15)}`, (p) => waveFx(p, q(t, 15)));
  for (const k of [-1, 1]) fx('wave' + (k > 0 ? 'R' : 'L'), x + k * 1.05 * s, y - 0.06 * s, z - 0.3, 0.92 * s, `wv|${q(t + k * 0.7, 15)}`, (p) => waveFx(p, q(t + k * 0.7, 15))); };
// ---------------- câmeras ----------------
const waveZ = (f) => lerp(-13, -3.5, seg(f, 0, 77)); // a onda na sua rua (H1)
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [SX + 0.3, 1.5, 7.5], [SX, 4.5, -20], 58, -3), k(F.sua - 4, [SX + 0.1, 1.4, 8.4], [SX, 4.2, -20], 58, 2), k(E, [SX, 1.35, 9.0], [SX, 4.0, -20], 60, 0)], f, { kicks: [[F.onda, 0.6], [F.rua, 0.8]] });
    case 'H2': return camFromKeys([k(s.a, [SX, 1.35, 9.0], [SX, 4.0, -20], 60, 0), k(E, [SX, 1.6, 7.0], [SX, 4.4, -20], 54, 4)], f, { kicks: [[s.a + 1, 1.0]] });
    case 'H3': return camFromKeys([k(s.a, [1.5, 1.6, 12], [0, 6, -62], 50, 2), k(E, [0.5, 2.2, 8], [0, 7.5, -62], 48, -1)], f, { kicks: [[F.boston, 0.5]] });
    case 'A1': return camFromKeys([k(s.a, [-2, 0.8, -36], [0, 12, -62], 62, 3), k(E, [-1, 0.7, -38], [0, 13, -62], 64, -2)], f, { kicks: [[F.gigante, 0.7]] });
    case 'A2': return camFromKeys([k(s.a, [3, 3.5, -24], [0, 8, -62], 50), k(F.milhões, [1, 4.5, -27], [0, 8, -62], 50), k(E, [-1.5, 5, -29], [0, 8, -62], 50)], f, { kicks: [[F.milhões, 0.5]] });
    case 'B1': return camFromKeys([k(s.a, [0.5, 2.2, -44.5], [0, 2.6, -49], 46), k(E, [0.2, 2.0, -45.5], [0, 2.4, -49], 44)], f, { kicks: [[F.vazava, 0.4]] });
    case 'B2': return camFromKeys([k(s.a, [1.0, 1.5, -40.5], [0.2, 1.6, -45], 48), k(E, [0.7, 1.55, -41.3], [0.2, 1.6, -45], 46)], f, { kicks: [[F.consertou, 0.5]] });
    case 'B3': return camFromKeys([k(s.a, [-2.5, 2.0, -40], [0, 3.5, -49], 54, -2), k(F.ninguém - 4, [-1, 1.9, -41], [0.6, 2.6, -49], 52), k(E, [0.5, 1.7, -42], [1.0, 1.9, -46], 48, 1)], f, { kicks: [[F.marrom, 0.5]] });
    case 'C1': return camFromKeys([k(s.a, [0, 2.2, -36], [0, 3.6, -49], 50), k(E, [0, 2.4, -38], [0, 4.0, -49], 48)], f, { kicks: [[F.repente, 0.6]] });
    case 'C2': return camFromKeys([k(s.a, [0, 3, -24], [0, 8, -62], 56), k(F.estourou, [0, 3.2, -22], [0, 7, -62], 58), k(E, [0, 3.4, -20], [0, 5, -62], 62)], f, { kicks: [[F.estourou - 2, 1.6], [F.estourou + 4, 1.0]] });
    case 'D1': return camFromKeys([k(s.a, [0.3, 1.6, -4], [0, 3, -40], 56, 2), k(E, [0, 1.8, 6], [0, 3, -30], 58, -2, 'linear')], f, { kicks: [[F.varreu, 0.7], [F.ruas, 0.5]] });
    case 'D2': { const zz = lerp(-6, 6, seg(f, s.a, E)); return camFromKeys([k(s.a, [6.5, 2.0, zz + 6], [-1, 2.5, zz - 4], 54), k(E, [6.5, 2.0, zz + 6], [-1, 2.5, zz - 4], 54)], f, { kicks: [[F.cinquenta, 0.5]] }); }
    case 'E1': return camFromKeys([k(s.a, [-3, 2.0, 4.5], [-8.5, 3.5, -6.4], 54), k(E, [-2.5, 1.8, 3.5], [-8, 2.5, -6.4], 54)], f, { kicks: [[F.casas, 1.0]] });
    case 'E2': return camFromKeys([k(s.a, [0, 2.2, -5], [0, 5.2, -18.2], 52), k(E, [0, 1.8, -7], [0, 4.2, -18.2], 52)], f, { kicks: [[F.entortou + 3, 1.2], [F.trilho, 0.6]] });
    case 'F1': return camFromKeys([k(s.a, [2.0, 1.4, 3.2], [2.0, 1.0, 0], 46, -2), k(E, [2.0, 1.3, 2.6], [2.0, 0.95, 0], 44, 2)], f, { kicks: [[F.pior, 0.4]] });
    case 'F2': return camFromKeys([k(s.a, [2.3, 1.1, 2.3], [2.0, 0.95, 0], 44, 2), k(F.grudava - 2, [2.2, 1.1, 2.0], [2.0, 0.95, 0], 42), k(E, [2.1, 1.1, 1.8], [2.0, 0.95, 0], 40)], f, { kicks: [[F.grudava, 0.5]] });
    case 'G1': return camFromKeys([k(s.a, [2, 1.4, 6], [0, 1.5, -20], 50), k(E, [1, 1.35, 3], [0, 1.4, -20], 50, 0, 'linear')], f, {});
    case 'H4': return camFromKeys([k(s.a, [OX + 0.6, 1.6, 3.6], [OX + 0.2, 1.6, -1.6], 48), k(E, [OX + 0.3, 1.6, 2.9], [OX + 0.2, 1.65, -1.6], 46)], f, { kicks: [[F.anarquistas, 0.6]] });
    case 'H5': return camFromKeys([k(s.a, [CX, 1.9, 3.4], [CX, 1.9, -1.9], 48), k(F.mal - 3, [CX, 1.95, 2.8], [CX, 1.95, -1.9], 46), k(E, [CX, 1.95, 2.6], [CX, 1.95, -1.9], 44)], f, { kicks: [[F.mal, 1.0], [F.não2, 0.4]] });
    case 'J1': return camFromKeys([k(s.a, [0.6, 1.6, 6.5], [0.3, 1.6, 0], 48, -1), k(E, [0.2, 1.65, 5.5], [0.1, 1.7, 0], 46, 1)], f, { kicks: [[F.décadas, 0.5]] });
    case 'K1': return camFromKeys([k(s.a, [0.4, 0.9, 3.0], [0.2, 0.8, 0], 46), k(E, [0.3, 1.0, 2.6], [0.2, 0.9, 0], 44)], f, { kicks: [[F.melada, 0.5]] });
    case 'K2': return camFromKeys([k(s.a, [0.3, 1.5, 3.6], [0.2, 1.2, 0], 48), k(F.melou + 4, [0.25, 1.35, 3.0], [0.2, 1.0, 0], 46), k(E, [0.2, 1.3, 2.8], [0.2, 0.95, 0], 44)], f, { kicks: [[F.melou, 0.8]] });
    default: return camFromKeys([k(s.a, [SX + 0.5, 1.5, 3.6], [SX + 0.3, 1.5, 0], 50), k(F.melaço3 - 2, [SX + 0.4, 1.5, 3.3], [SX + 0.3, 1.5, 0], 48), k(FRAMES + 5, [SX + 0.35, 1.5, 3.1], [SX + 0.3, 1.5, 0], 46)], f, { kicks: [[F.melaço3, 0.6]] });
  }
};

const LIGHT = { H1: 'today', H2: 'today', Z1: 'today', H3: 'winter', A1: 'winter', A2: 'winter', B1: 'winter', B2: 'winter', B3: 'winter', C1: 'winter', C2: 'warm', D1: 'warm', D2: 'warm', E1: 'warm', E2: 'warm',
  F1: 'warm', F2: 'warm', G1: 'dusk', H4: 'office', H5: 'office', J1: 'warm', K1: 'warm', K2: 'warm' };
const DOF = { H1: 4, H2: 4, H3: 3, A1: 3, A2: 4, B1: 3, B2: 8, B3: 5, C1: 6, C2: 3, D1: 3, D2: 4, E1: 4, E2: 4, F1: 8, F2: 8, G1: 4, H4: 8, H5: 8, J1: 6, K1: 8, K2: 8, Z1: 8 };
const CENTER = { H1: [SX, -10], H2: [SX, -10], Z1: [SX, 0], A1: [0, -55], A2: [0, -45], B1: [0, -46], B2: [0, -44], B3: [0, -44], C1: [0, -44], C2: [0, -40], E2: [0, -16], H4: [OX, -1], H5: [CX, -1] };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  applyLight(LIGHTS[LIGHT[id] || 'warm'], CENTER[id] || [0, 0]);
  const after = ['D1', 'D2', 'E1', 'E2', 'F1', 'F2', 'G1', 'J1', 'K1', 'K2'].includes(id), boston = !['H1', 'H2', 'Z1', 'H4', 'H5'].includes(id);
  const flood = id === 'C2' ? (f >= F.estourou ? 0.1 * seg(f, F.estourou, s.b) : -1) : id === 'D1' ? 0.25 : id === 'D2' ? 0.6 : id === 'E1' || id === 'E2' ? 0.8 : id === 'F1' || id === 'F2' ? 0.7 : id === 'G1' ? 0.45 : id === 'J1' ? -1 : id === 'K1' ? 0.12 : id === 'K2' ? 0.75 : -1;
  const w2 = id === 'H1' ? waveZ(f) : id === 'H2' ? lerp(waveZ(77), -60, easeIn(seg(f, s.a, s.b))) : -200;
  worldAt(f, { t, flood: boston ? flood : -1, flow: after ? t * 0.6 : 0, flood2: id === 'H1' || id === 'H2' ? 0.3 : id === 'Z1' ? 0.04 : -1, flood2z: id === 'Z1' ? -103 : w2 - 98,
    paint: ['B3'].includes(id) ? smooth(seg(f, F.pintou - 2, F.ver)) : ['C1', 'C2'].includes(id) ? 1 : 0, tankOn: !(id === 'C2' && f >= F.estourou - 1) && !after,
    bulge: id === 'C1' ? seg(f, F.repente, s.b) : id === 'C2' ? 1 : 0, house: id === 'E1' ? easeIn(seg(f, F.derrubou + 2, F.casas + 6)) : after && id !== 'D1' && id !== 'D2' ? 1 : 0,
    bend: id === 'E2' ? easeOut(seg(f, F.entortou, F.entortou + 14)) : ['F1', 'F2', 'G1', 'J1', 'K1', 'K2'].includes(id) ? 1 : 0, snow: ['H3', 'A1', 'A2', 'B1', 'B2', 'B3'].includes(id) || (id === 'C1' && f < F.repente) ? 1 : 0 });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = id === 'C2' ? 0.18 * Math.max(0, 1 - Math.abs(f - F.estourou + 1) / 4) : 0;
  post.vignette = id === 'G1' ? 0.34 : id === 'H2' ? 0.4 : 0.22;
  beginCards(); cast(f, s, t); endCards();
};

// ---------------- elenco por tomada ----------------
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: a onda descendo a SUA rua; o corredor foge ----------
  if (id === 'H1') { const wz = waveZ(f), run = walkLegs(t, 3.4, 0.6), jz = lerp(1.8, 4.2, seg(f, 0, 77));
    waveRow(SX, 4.2, wz, 6.0, t);
    card('jg', JG, SX - 0.6 + 0.3 * Math.sin(t * 2), jz, alive(f, 4, { expr: 'frantic', look: f % 40 < 20 ? 0.8 : -0.3, tilt: 12, sweat: 1, arms: [{ a: 150, e: 30 }, { a: 150, e: 30 }], ...run }), { y: run.bob });
    if (f >= F.sua - 4) { const k = seg(f, F.sua - 4, F.sua + 14); fx('spl', SX + 4.9, 1.2, Math.max(wz + 1.5, 0.6), 1.2, `sp|${q(k, 12)}`, (p) => splash(p, k)); } }
  // ---------- H2: "bom…" — rebobina ----------
  if (id === 'H2') { const wz = lerp(waveZ(77), -60, easeIn(seg(f, s.a, s.b))), back = walkLegs(-t, 3.4, 0.6);
    waveRow(SX, 4.2, wz, 6.0, -t);
    card('jg', JG, SX - 0.6, lerp(4.2, 1.5, seg(f, s.a, s.b)), alive(f, 4, { expr: 'dazed', look: 0, arms: [{ a: 150, e: 30 }, { a: 150, e: 30 }], ...back }), { y: back.bob });
    fx('rew', SX + 0.6, 2.4, 4.2, 0.55, 'rew', rewindFx); }
  // ---------- H3: Boston, 1919 ----------
  if (id === 'H3') { for (let i = 0; i < 4; i++) { const wl = walkLegs(t + i * 0.3, 1.6, 0.3), x = [-5.5, -4, 4.6, 5.8][i], z = lerp([-6, -12, -9, -16][i], [-6, -12, -9, -16][i] + (i % 2 ? 1.2 : -1.2), seg(f, s.a, s.b));
      card('b' + i, K.BOSTONIAN(i), x, z, alive(f, 20 + i, { expr: 'neutral', look: i < 2 ? 0.4 : -0.4, ...wl }), { y: wl.bob, flip: i % 2 === 0, res: 'mid' }); } }
  // ---------- A1: o tanque gigante (um operário pra escala) ----------
  if (id === 'A1') card('pt', K.PAINTER(0), -1.8, -48.2, alive(f, 6, { expr: f >= F.gigante ? 'amazed' : 'neutral', look: 0.3, headTilt: -14, arms: [{ a: 8, e: 6 }, f >= F.gigante ? { a: 150, e: 30 } : { a: 20, e: 20 }] }));
  // ---------- A2: 8 milhões de litros ----------
  if (id === 'A2') { const k = easeOut(seg(f, F.guardava - 2, F.litros + 4)); fx('cut', 0, 8.5, -45, 8, `tc|${q(k, 30)}`, (p) => tankCut(p, k)); }
  // ---------- B1: o tanque vazava ----------
  if (id === 'B1') { fx('drp', 0, 2.6, -48.6, 1.6, `dr|${q(t, 10)}`, (p) => drips(p, q(t, 10))); }
  // ---------- B2: a empresa não consertou ----------
  if (id === 'B2') { const sh = f >= F.consertou - 2;
    card('bs', BS, 0.2, -45, alive(f, 7, { expr: sh ? 'smug' : 'suspicious', look: sh ? 0 : -0.5, headTilt: sh ? 8 : 0, arms: sh ? [{ a: 70, e: 110 }, { a: 70, e: 110 }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }] }));
    fx('drp', -1.6, 2.4, -48.7, 2.6, `dr|${q(t, 10)}`, (p) => drips(p, q(t, 10))); }
  // ---------- B3: pintou de marrom, pra ninguém ver ----------
  if (id === 'B3') { const wh = f >= F.ninguém - 2;
    for (let i = 0; i < 2; i++) card('pt' + i, K.PAINTER(i), -1.2 + i * 2.2, -47.6, alive(f, 6 + i, { expr: 'whistle', look: -0.4, prop: { kind: 'brush', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 120 + 30 * Math.sin(t * 8 + i), e: 40 }] }), { flip: true, res: 'mid' });
    card('bs', BS, 1.0, -45.2, alive(f, 7, { expr: wh ? 'wink' : 'smug', look: wh ? 0 : -0.5, arms: wh ? [{ a: 8, e: 6 }, { a: 40, e: 150, front: true }] : [{ a: 70, e: 110 }, { a: 70, e: 110 }] }));
    if (wh) { const k = seg(f, F.ninguém - 2, F.ninguém + 14); fx('spk', 1.25, 2.35, -45, 0.4, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); } }
  // ---------- C1: esquentou de repente ----------
  if (id === 'C1') { const k = easeIn(seg(f, F.esquentou - 4, F.repente + 6)), sunK = f >= F.esquentou ? spring(seg(f, F.esquentou, F.esquentou + 10), 8, 4) : 0;
    fx('th', 0, 3.6, -44, 2.4, `th|${q(k, 20)}|${q(sunK, 10)}`, (p) => thermo(p, 0.08 + 0.85 * k, sunK), 0.04 * Math.sin(t * 2));
    if (f >= F.repente) { const n = seg(f, F.repente, s.b); fx('crk', 3.5, 4.5, -48.9, 4, `ck|${q(n, 6)}`, (p) => crack(p, n)); } }
  // ---------- C2: o tanque estourou ----------
  if (id === 'C2') { if (f < F.estourou - 1) { const n = seg(f, s.a, F.estourou - 1); fx('crk', 0, 8, -48.8, 7, `ck|${q(0.5 + 0.5 * n, 6)}`, (p) => crack(p, 0.5 + 0.5 * n)); }
    else { const k = seg(f, F.estourou - 1, s.b); fx('brs', 0, 8, -55, 18, `br|${q(k, 20)}`, (p) => burst(p, k)); fx('wave', 0, 7, lerp(-55, -40, k), 12, `wv|${q(t, 15)}`, (p) => waveFx(p, q(t, 15))); } }
  // ---------- D1: a onda varre as ruas ----------
  if (id === 'D1') { const wz = lerp(-34, -6, seg(f, s.a, s.b));
    waveRow(0, 5.4, wz, 6.4, t);
    for (let i = 0; i < 2; i++) { const run = walkLegs(t + i * 0.2, 3.4, 0.6); card('r' + i, K.BOSTONIAN(i), [-1.5, 1.6][i], wz + 6 + i * 1.5, alive(f, 21 + i, { expr: 'frantic', look: 0.6, tilt: 12, arms: [{ a: 150, e: 30 }, { a: 150, e: 30 }], ...run }), { y: run.bob, res: 'mid' }); } }
  // ---------- D2: +50 km/h (segundo relatos) ----------
  if (id === 'D2') { const zz = lerp(-6, 6, seg(f, s.a, s.b)), v = 52 * easeOut(seg(f, F.cinquenta - 4, F.hora));
    waveRow(-1, 4.6, zz - 5.5, 5.4, t);
    fx('spd', 3.6, 2.9, zz + 1.6, 0.9, `sd|${q(v, 2)}`, (p) => speedo(p, v), 0);
    if (f >= F.segundo - 3) { const g = spring(seg(f, F.segundo - 3, F.segundo + 8), 8, 4); fx('nws', 2.2, 1.6, zz + 2.4, 0.75 * g, 'news', news, -0.06); } }
  // ---------- E1: derrubou casas ----------
  if (id === 'E1') { if (f >= F.casas - 2 && f < F.casas + 22) { const k = seg(f, F.casas - 2, F.casas + 22); fx('spl', -5.5, 1.2, -5, 2.4, `sp|${q(k, 12)}`, (p) => splash(p, k)); }
    waveRow(-3, 3.4, -10, 3.8, t); }
  // ---------- E2: entortou até o trilho do trem ----------
  if (id === 'E2') { if (f >= F.entortou && f < F.entortou + 20) { const k = seg(f, F.entortou, F.entortou + 20); fx('spk', 0, 4.2, -17, 2.2, `sk|${q(k, 12)}`, (p) => sparks(p, k)); }
    if (f >= F.entortou - 2 && f < F.entortou + 12) { const k = seg(f, F.entortou - 2, F.entortou + 12); fx('bang', 0, 4.0, -16.5, 2.6, `bg|${q(k, 10)}`, (p) => bang(p, k)); } }
  // ---------- F1/F2: quanto mais se mexia, mais grudava ----------
  if (id === 'F1' || id === 'F2') { const stuck = f >= F.grudava - 2, mex = f >= F.quanto - 4 && !stuck, sink = stuck ? 0.25 * easeOut(seg(f, F.grudava - 2, F.grudava + 10)) : 0;
    card('st', K.BOSTONIAN(0), 2.0, -0.4, alive(f, 22, { expr: stuck ? 'tired' : mex ? 'frantic' : 'nervous', look: 0, tilt: mex ? 10 * Math.sin(t * 16) : 0,
      arms: mex ? [{ a: 120 + 40 * Math.sin(t * 14), e: 40 }, { a: 120 + 40 * Math.sin(t * 14 + 2), e: 40 }] : stuck ? [{ a: 60, e: 20 }, { a: 60, e: 20 }] : [{ a: 40, e: 30 }, { a: 40, e: 30 }] }), { y: -0.25 - sink }); }
  // ---------- G1: vinte e uma pessoas morreram (sem piada) ----------
  if (id === 'G1') fx('hat', 0.5, 0.65, 0.5, 0.4, `ht`, hatFloat, 0.04 * Math.sin(t * 1.2));
  // ---------- H4: a empresa culpou anarquistas ----------
  if (id === 'H4') { const sh = f >= F.culpou - 2;
    card('bs', BS, OX + 0.1, -1.6, alive(f, 7, { expr: sh ? 'stubborn' : 'nervous', look: sh ? 0.8 : 0, tilt: sh ? 6 : 0, arms: [{ a: 8, e: 6 }, sh ? { a: 95, e: 5 } : { a: 20, e: 20 }] }));
    if (f >= F.anarquistas - 6) { const g = spring(seg(f, F.anarquistas - 6, F.anarquistas + 4), 8, 4); fx('sh', OX + 0.95, 2.35, -1.2, 0.5 * g, 'sh', (p) => shout(p, 'SABOTAGEM!'), -0.05); } }
  // ---------- H5: a justiça não comprou — mal feito ----------
  if (id === 'H5') { const no = f >= F.não2 - 2, hit = f >= F.mal - 2, up = !hit && f >= F.mal - 8;
    card('jd', JD, CX, -2.2, alive(f, 9, { expr: hit ? 'stern' : no ? 'deadpan' : 'suspicious', look: 0, headTilt: no && !hit ? 10 * Math.sin((f - F.não2) / 30 * 14) : 0, prop: { kind: 'gavel', side: 1 },
      arms: [{ a: 8, e: 6 }, up ? { a: 150, e: 30 } : hit ? { a: 70, e: 60 } : { a: 40, e: 40 }] }), { y: 0.8 });
    card('bs', BS, CX + 1.4, 0.2, alive(f, 7, { expr: hit ? 'shock' : 'nervous', look: -0.6, sweat: 1 }), { flip: true, res: 'mid' });
    const k = hit ? seg(f, F.mal - 2, F.mal + 6) : 0; fx('bp', CX - 0.55, 1.25, -0.2, 0.5, `bp|${q(k, 10)}`, (p) => blueprint(p, k), 0.05 + 0.04 * Math.sin(t * 2.2));
    if (hit && f < F.mal + 12) { const b = seg(f, F.mal - 2, F.mal + 12); fx('bang', CX + 0.4, 1.7, -1.5, 0.5, `bg|${q(b, 10)}`, (p) => bang(p, b)); } }
  // ---------- J1: o cheiro doce por décadas ----------
  if (id === 'J1') { const yr = 1919 + 10 * Math.min(4, Math.floor(seg(f, F.doce, F.décadas + 6) * 5));
    for (let i = 0; i < 2; i++) card('n' + i, K.BOSTONIAN(i + 2), -0.5 + i * 1.6, 0, alive(f, 23 + i, { expr: i ? 'disgust' : 'sniff', look: i ? -0.3 : 0.3, headTilt: -8 }), { flip: i === 1 });
    fx('sm', 0.3, 1.6, 0.5, 0.9, `sm|${q(t, 8)}`, (p) => smell(p, q(t, 8)));
    fx('cal', 1.05, 2.55, 0.8, 0.42, `cal|${yr}`, (p) => calendar(p, yr), 0.06 * Math.sin(t * 3)); }
  // ---------- K1: a cidade ficou melada ----------
  if (id === 'K1') { const k = Math.abs(Math.sin((f - s.a) / 30 * 3));
    card('mp', K.BOSTONIAN(4), 0.2, -0.2, alive(f, 24, { expr: 'disgust', look: 0.2, headTilt: -12, legs: { l: 0.7 * k, r: 0 }, arms: [{ a: 40, e: 20 }, { a: 40, e: 20 }] }));
    fx('str', 0.08, 0.6, 0.1, 0.5, `st|${q(k, 12)}`, (p) => strands(p, k)); }
  // ---------- K2: e a empresa melou de vez ----------
  if (id === 'K2') { const sink = easeIn(seg(f, F.melou - 6, F.vez + 6));
    fx('sgn', 1.3, lerp(2.0, 0.6, sink), -1.4, 1.1, 'sgn', signFx, 0.2 * sink);
    card('bs', BS, 0.2, -0.3, alive(f, 7, { expr: sink > 0.5 ? 'dazed' : 'nervous', look: 0, prop: { kind: 'suitcase', side: 1 }, arms: [{ a: 150, e: 30 }, { a: 100, e: 20 }] }), { y: -0.4 - 1.0 * sink });
    if (f >= F.melou - 2 && f < F.melou + 20) { const k = seg(f, F.melou - 2, F.melou + 20); fx('spl', 0.2, 0.9, 0, 1.0, `sp|${q(k, 12)}`, (p) => splash(p, k)); } }
  // ---------- Z1: sua rua — o corredor lambe o dedo; comenta MELAÇO ----------
  if (id === 'Z1') { const lick = f >= F.comenta + 2;
    card('jg', JG, SX + 0.0, 0, alive(f, 4, { expr: lick ? 'lick' : 'dazed', look: 0, arms: [{ a: 8, e: 6 }, lick ? { a: 40, e: 150, front: true } : { a: 30, e: 20 }] }));
    if (f >= F.melaço3 - 3) { const g = spring(seg(f, F.melaço3 - 3, F.melaço3 + 8), 8, 4); fx('cm', SX + 0.55, 1.3, 0.8, 0.42 * g, 'cm', (p) => comment(p, 1), -0.06);
      const k = seg(f, F.melaço3, F.melaço3 + 16); fx('spk', SX + 0.55, 1.4, 0.9, 0.4, `spk|${q(k, 12)}`, (pp) => sparkleFx(pp, k)); } }
};
