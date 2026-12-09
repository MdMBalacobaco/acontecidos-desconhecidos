// story.js — EP14 "O cavalo que fazia conta" (Hans, Berlim, 1904; ≈44 s). Virality: no quadro 0 o Hans já bate a pata e os números
// pulam do chão; antes de 3 s o "5" explode em luz. Retenção: a pergunta do gancho ("fazia ou não fazia?") só é respondida em B3
// (≈ 17 s, "o cavalo travava"); re-gancho em D1/D2 (≈ 26 s, "ler a cara de gente"); final em laço (Z1: o Hans bate a pata de novo).
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1319;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['esse'], ['cavalo'], ['fazia'], ['conta'], ['cabeça'], ['ou'], ['não'], ['fazia', 'fazia2'], ['em'], ['berlim'], ['hans'], ['batia'], ['pata'], ['acertava'], ['somas'], ['divisões'],
    ['uma'], ['comissão'], ['estudou'], ['ano'], ['conclusão'], ['sem'], ['truque'], ['nenhum'], ['aí'], ['entrou'], ['psicólogo'], ['oskar'], ['pfungst'], ['teste'], ['simples'], ['e', 'e_se'],
    ['quem'], ['perguntava'], ['soubesse'], ['resposta'], ['resultado'], ['cavalo', 'cavalo2'], ['travava'], ['sem', 'sem2'], ['conta', 'conta2'], ['bater'], ['ele'], ['batia', 'batia2'], ['pessoa'],
    ['inclinar'], ['sem', 'sem3'], ['perceber'], ['corpo'], ['entregava'], ['resposta', 'resposta2'], ['não', 'não2'], ['gênio'], ['matemática'], ['era'], ['especialista'], ['ler'], ['cara'], ['gente'],
    ['pfungst', 'pfungst2'], ['publicou'], ['mil'], ['sete'], ['até'], ['hoje'], ['efeito'], ['nome'], ['cavalo', 'cavalo3'], ['efeito', 'efeito2'], ['clever'], ['hans', 'hans2'], ['moral'],
    ['cavalo', 'cavalo4'], ['sabia', 'sabia1'], ['contar'], ['sabia', 'sabia2'], ['ler', 'ler2'], ['você'], ['e', 'e_l'], ['gente', 'gente2'], ['rende'], ['conta', 'conta3'], ['manda'], ['amigo'], ['prova'],
    ['lendo'], ['cara', 'cara2'], ['professor']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.ou - 2], ['A1', F.em - 2], ['A1b', F.hans - 2], ['A2', F.uma - 2], ['A3', F.conclusão - 2], ['B1', F.aí - 2], ['B2', F.teste - 2], ['B2b', F.e_se - 2],
    ['B3', F.resultado - 2], ['B4', F.sem2 - 2], ['C1', F.ele - 2], ['C2', F.sem3 - 2], ['D1', F.não2 - 2], ['D2', F.era - 2], ['E1', F.pfungst2 - 2], ['E2', F.até - 2], ['E3', F.efeito2 - 4],
    ['F1', F.moral - 2], ['F2', F.sabia2 - 2], ['F3', F.e_l - 2], ['Z1', F.manda - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1, INKC = '#241726';
const SX = 100, CX = -100;

// ---------------- cartões ----------------
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.skin}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.8 * Math.sin(f / 30 * 1.4 + seed), headTilt: (o.headTilt || 0) + 3 * Math.sin(f / 30 * 1.1 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.15 * Math.sin(f / 30 * 0.7 + seed) });
const HS = 1.15;   // escala do cavalo (cartão 600x1000; cabeça em +x)
const horseCard = (id, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [600, 1000] : res === 'lo' ? [180, 300] : [360, 600];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || HS, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `horse|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 12) : v))}`, draw: (g) => K.horse(new K.Pen(g), opts) });
};
const hAlive = (f, o = {}) => ({ ...o, blink: o.blink ?? blinkAt(f, 304), look: (o.look || 0) + 0.2 * Math.sin(f / 30 * 1.3), t: q(f / 30, 6), tilt: (o.tilt || 0) + 1.2 * Math.sin(f / 30 * 1.9) });
const fx = (id, cx, cy, cz, s, key, draw, roll = 0) => placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const walkLegs = (t, sp = 1.8, amp = 0.35) => { const w = Math.sin(t * sp * 6.283); return { legs: { l: Math.max(0, w) * amp, r: Math.max(0, -w) * amp }, bob: 0.025 * Math.abs(w) }; };
// batidas de pata: tap 0..1 (pata no alto em 1) e quantas batidas já foram
const taps = (f, a, per = 9, max = 99) => { const k = (f - a) / per; if (k < 0) return { tap: 0, n: 0 }; const n = Math.min(max, Math.floor(k)); if (n >= max) return { tap: 0, n: max }; return { tap: Math.sin(Math.PI * (k % 1)), n }; };

// ---------------- desenhos de efeito (300x500) ----------------
const sparkleFx = (p, k) => { for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 40 + 90 * k, x = 150 + r * Math.cos(a), y = 300 + r * Math.sin(a), s = 18 * (1 - k) + 4; p.poly([[x, y - s * 2], [x + s * 0.5, y - s * 0.5], [x + s * 2, y], [x + s * 0.5, y + s * 0.5], [x, y + s * 2], [x - s * 0.5, y + s * 0.5], [x - s * 2, y], [x - s * 0.5, y - s * 0.5]], '#ffe27a', 4); } };
const digit = (p, txt, col = '#ffe27a', size = 150) => K.drawText(p, txt, 150, 300, size, col, 'bold', 14);
const burst = (p, k, txt) => { p.g.save(); for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.2, r0 = 70 + 40 * k, r1 = 120 + 110 * k; p.g.globalAlpha = Math.max(0, 1 - k * 0.9);
    p.poly([[150 + r0 * Math.cos(a - 0.08), 300 + r0 * Math.sin(a - 0.08)], [150 + r1 * Math.cos(a), 300 + r1 * Math.sin(a)], [150 + r0 * Math.cos(a + 0.08), 300 + r0 * Math.sin(a + 0.08)]], '#fff2a8', 0); }
  p.g.restore(); p.g.save(); p.g.translate(150, 300); const s = 1 + 0.5 * Math.sin(Math.PI * Math.min(1, k * 2)); p.g.scale(s, s); p.g.translate(-150, -300); digit(p, txt, '#ffe27a', 170); p.g.restore(); };
const stampTxt = (p, k, txt, col = '#c0302a', size = 50, w = 290) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.12); const s = 1 + 0.6 * (1 - k); p.g.scale(s, s); p.g.globalAlpha = Math.min(1, k * 2);
  p.g.strokeStyle = col; p.g.lineWidth = 10; p.g.strokeRect(-w / 2, -48, w, 96); K.drawText(p, txt, 0, 4, size, col, 'bold', 0); p.g.restore(); };
const qmark = (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(0.1); K.drawText(p, '?', 0, 0, 200, '#ffe27a', 'bold', 14); p.g.restore(); };
const cricket = (p, t) => { K.drawText(p, 'cri cri…', 150, 300 + 8 * Math.sin(t * 9), 46, '#6a8a4a', 'bold', 8); };
const arrowFx = (p, k) => { p.g.save(); p.g.translate(150 - 30 * (1 - k), 300); p.poly([[20, -26], [170, -26], [170, -60], [250, 0], [170, 60], [170, 26], [20, 26]].map(([x, y]) => [x - 120, y]), '#ffe27a', 8); p.g.restore();
  K.drawText(p, 'OLHA O CORPO!', 150, 200, 38, '#ffffff', 'bold', 10); };
const bookFx = (p) => { p.poly([[40, 170], [260, 170], [260, 440], [40, 440]], '#7a2430', 8); p.poly([[56, 186], [244, 186], [244, 424], [56, 424]], '#8a2c3a', 0);
  K.drawText(p, 'CLEVER', 150, 250, 50, '#e8c45a', 'bold', 0); K.drawText(p, 'HANS', 150, 312, 64, '#e8c45a', 'bold', 0); K.drawText(p, 'O. PFUNGST', 150, 390, 26, '#f4efe2', 'bold', 0); };
const carrotFx = (p, rot) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(rot); p.poly([[-18, -70], [18, -70], [0, 80]], '#e8782a', 6); for (const dx of [-12, 0, 12]) p.stroke([[0, -70], [dx, -110]], 8, '#4a8a34'); p.g.restore(); };
const crossFx = (p, k) => { p.g.save(); p.g.globalAlpha = Math.min(1, k * 3); p.stroke([[80, 230], [220, 370]], 26, '#c0302a'); p.stroke([[220, 230], [80, 370]], 26, '#c0302a'); p.g.restore(); };
const spotFx = (p) => { p.g.save(); p.g.globalAlpha = 0.28; p.poly([[120, 0], [180, 0], [290, 500], [10, 500]], '#fff6c8', 0); p.g.restore(); };

// ---------------- câmeras ----------------
// Hans em (0.4, 0.6): cabeça ≈ (0.92, 1.5), pata da frente ≈ (0.8, 0.2). Osten em (2.2, 0.9) olhando para a esquerda. Lousa em (3.1, -0.9).
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [0.75, 1.35, 4.3], [0.62, 1.15, 0.6], 46, -2), k(F.cabeça - 6, [0.78, 1.35, 3.9], [0.66, 1.15, 0.6], 44, 1), k(E, [0.82, 1.4, 3.7], [0.7, 1.2, 0.6], 42)], f,
      { kicks: [[F.conta, 0.4], [F.cabeça, 0.9]] });
    case 'H2': return camFromKeys([k(s.a, [1.05, 1.6, 2.5], [0.92, 1.5, 0.6], 36, 1), k(E, [1.0, 1.58, 2.2], [0.92, 1.5, 0.6], 34, -1)], f, { kicks: [[F.não, 0.7]] });
    case 'A1': return camFromKeys([k(s.a, [0.6, 3.0, 10.5], [0.9, 1.6, -0.6], 50), k(E, [0.8, 2.8, 9.6], [0.9, 1.5, -0.6], 50)], f, { kicks: [[F.berlim, 0.4]] });
    case 'A1b': return camFromKeys([k(s.a, [1.3, 1.6, 6.6], [1.3, 1.25, 0.0], 50), k(E, [1.3, 1.6, 6.1], [1.3, 1.25, 0.0], 50)], f, { kicks: [[F.batia, 0.3], [F.divisões, 0.6]] });
    case 'A2': return camFromKeys([k(s.a, [0.95, 1.9, 8.2], [0.95, 1.2, 0.4], 50), k(E, [1.0, 1.9, 7.6], [0.95, 1.25, 0.4], 50)], f, { kicks: [[F.estudou, 0.3]] });
    case 'A3': return camFromKeys([k(s.a, [1.4, 1.9, 7.4], [1.4, 1.4, 0.4], 48), k(E, [1.4, 1.9, 6.9], [1.4, 1.45, 0.4], 48)], f, { kicks: [[F.sem, 0.7], [F.nenhum, 0.3]] });
    case 'B1': return camFromKeys([k(s.a, [1.8, 1.6, 5.8], [1.7, 1.3, 0.3], 50), k(E, [1.7, 1.6, 5.2], [1.6, 1.35, 0.3], 48)], f, { kicks: [[F.pfungst, 0.5]] });
    case 'B2': return camFromKeys([k(s.a, [2.0, 1.75, 3.0], [2.0, 1.7, 0.9], 40), k(E, [2.0, 1.78, 2.6], [2.0, 1.75, 0.9], 38)], f, { kicks: [[F.simples, 0.5]] });
    case 'B2b': return camFromKeys([k(s.a, [2.9, 1.7, 4.6], [2.8, 1.55, 0.6], 46), k(E, [2.85, 1.72, 4.1], [2.8, 1.6, 0.6], 44)], f, { kicks: [[F.soubesse, 0.4], [F.resposta, 0.5]] });
    case 'B3': return camFromKeys([k(s.a, [0.95, 1.3, 3.4], [0.85, 1.15, 0.6], 44), k(E, [0.92, 1.35, 3.0], [0.85, 1.2, 0.6], 42)], f, { kicks: [[F.travava, 0.8]] });
    case 'B4': return camFromKeys([k(s.a, [1.4, 1.7, 5.2], [1.3, 1.35, 0.4], 48), k(E, [1.35, 1.7, 4.8], [1.3, 1.4, 0.4], 46)], f, { kicks: [[F.bater, 0.5]] });
    case 'C1': return camFromKeys([k(s.a, [1.45, 1.55, 5.6], [1.45, 1.25, 0.5], 48), k(E, [1.45, 1.55, 5.2], [1.45, 1.3, 0.5], 46)], f, { kicks: [[F.inclinar, 0.7]] });
    case 'C2': return camFromKeys([k(s.a, [1.6, 1.7, 6.6], [1.6, 1.45, 0.7], 46), k(F.entregava - 2, [1.65, 1.72, 6.1], [1.65, 1.5, 0.7], 46), k(E, [1.95, 1.8, 3.6], [1.95, 1.7, 0.8], 40)], f,
      { kicks: [[F.corpo, 0.4], [F.entregava, 0.7]] });
    case 'D1': return camFromKeys([k(s.a, [1.0, 1.75, 2.7], [0.92, 1.6, 0.6], 38), k(E, [0.98, 1.75, 2.4], [0.92, 1.6, 0.6], 36)], f, { kicks: [[F.matemática, 0.7]] });
    case 'D2': return camFromKeys([k(s.a, [1.55, 1.65, 5.0], [1.55, 1.5, 0.7], 46), k(F.cara - 3, [1.5, 1.62, 4.6], [1.5, 1.5, 0.7], 46), k(F.cara + 5, [1.05, 1.6, 2.5], [0.92, 1.5, 0.6], 36), k(E, [1.03, 1.58, 2.3], [0.92, 1.5, 0.6], 35)], f, { kicks: [[F.cara, 0.9]] });
    case 'E1': return camFromKeys([k(s.a, [SX + 0.45, 1.75, 4.4], [SX + 0.45, 1.35, -0.5], 48), k(E, [SX + 0.5, 1.75, 3.9], [SX + 0.5, 1.4, -0.5], 46)], f, { kicks: [[F.publicou, 0.6], [F.mil, 0.4]] });
    case 'E2': return camFromKeys([k(s.a, [0.7, 2.4, 8.0], [0.8, 1.4, -0.4], 50), k(E, [0.8, 2.2, 7.0], [0.8, 1.4, -0.4], 48)], f, { kicks: [[F.nome, 0.4]] });
    case 'E3': return camFromKeys([k(s.a, [1.0, 1.55, 3.2], [0.88, 1.35, 0.6], 42), k(E, [0.98, 1.58, 2.8], [0.9, 1.4, 0.6], 40)], f, { kicks: [[F.clever, 0.6]] });
    case 'F1': return camFromKeys([k(s.a, [1.5, 1.6, 5.0], [1.5, 1.35, 0.0], 48), k(E, [1.4, 1.6, 4.5], [1.4, 1.4, 0.0], 46)], f, { kicks: [[F.contar, 0.6]] });
    case 'F2': return camFromKeys([k(s.a, [0.95, 1.55, 2.6], [0.92, 1.5, 0.6], 36), k(E, [0.93, 1.52, 1.9], [0.92, 1.5, 0.6], 32)], f, { kicks: [[F.você, 0.9]] });
    case 'F3': return camFromKeys([k(s.a, [0.75, 1.7, 4.8], [0.7, 1.3, 0.3], 48), k(E, [0.8, 1.7, 4.3], [0.75, 1.35, 0.3], 46)], f, { kicks: [[F.rende, 0.6]] });
    default: return camFromKeys([k(s.a, [CX + 0.3, 1.75, 7.6], [CX + 0.3, 1.35, 0.2], 50), k(F.cara2 - 3, [CX + 0.3, 1.7, 6.8], [CX + 0.25, 1.3, 0.2], 50), k(FRAMES + 5, [CX + 0.2, 1.6, 6.2], [CX + 0.2, 1.3, 0.3], 48)], f,
      { kicks: [[F.amigo, 0.3], [F.cara2, 0.8]] });
  }
};

const LIGHT = { E1: 'study', Z1: 'school' };
const DOF = { H1: 8, H2: 9, A1: 4, A1b: 6, A2: 5, A3: 6, B1: 5, B2: 8, B2b: 6, B3: 8, B4: 6, C1: 6, C2: 7, D1: 9, D2: 8, E1: 7, E2: 4, E3: 8, F1: 6, F2: 9, F3: 5, Z1: 6 };
const CENTER = { E1: [SX, 0], Z1: [CX, 0] };
const BOARD = { A1b: (f) => (f >= F.divisões - 4 ? 'div' : 'soma'), B2b: () => 'q', B3: () => 'q', B4: () => 'q', C1: () => 'soma', C2: () => 'soma' };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  applyLight(LIGHTS[LIGHT[id] || 'yard'], CENTER[id] || [1, 0]);
  worldAt(f, { t, board: BOARD[id] ? BOARD[id](f) : 'soma' });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = 0; post.vignette = id === 'A1' || id === 'E2' ? 0.14 : 0.22;
  beginCards(); cast(f, s, t); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const HX = 0.4, HZ = 0.6, OX = 2.2, OZ = 0.9;
const hans = (f, o = {}, x = HX, z = HZ, extra = {}) => horseCard('hans', x, z, hAlive(f, o), extra);
const osten = (f, o = {}, x = OX, z = OZ) => card('osten', K.OSTEN, x, z, alive(f, 5, { expr: o.expr || 'proud', look: o.look ?? -0.5, arms: o.arms, prop: o.prop ?? null, tilt: o.tilt, headTilt: o.headTilt }), { flip: true });
const pf = (f, o = {}, x = 2.0, z = 0.9, extra = {}) => card('pf', K.PFUNGST, x, z, alive(f, 8, { expr: o.expr || 'suspicious', look: o.look ?? -0.5, arms: o.arms, prop: o.prop ?? null, legs: o.legs, headTilt: o.headTilt }), { flip: o.flip ?? true, y: extra.y });
const crowd = (f, cheer = 0, n = 6) => { for (let i = 0; i < n; i++) { const x = -2.6 + i * 1.05, z = -2.3 - 0.35 * (i % 2), up = cheer * (0.5 + 0.5 * Math.sin(f / 30 * 9 + i * 1.7));
    card('cr' + i, K.TOWN(i), x, z, alive(f, 20 + i, { expr: cheer > 0.3 ? (i % 2 ? 'laugh' : 'amazed') : 'smile', look: 0.4 - 0.12 * i, arms: cheer > 0.3 ? [{ a: 150 + 15 * up, e: 20 }, { a: 150 + 15 * (1 - up), e: 20 }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { res: 'mid' }); } };
const numFx = (f, n, x = 1.05, y = 0.95, z = 0.95, s = 0.42) => { if (n <= 0) return; fx('num', x, y, z, s, `n${n}`, (p) => digit(p, String(n))); };
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: batendo a pata; o "5" explode em luz ----------
  if (id === 'H1') { const tp = taps(f, -4, 10, 5), boom = f >= F.cabeça - 3;
    hans(f, { eyes: boom ? 'happy' : 'open', mouth: boom ? 'smile' : 'closed', tap: tp.tap, look: 0.3, head: -4 * tp.tap });
    if (!boom) numFx(f, tp.n);
    else { const k = seg(f, F.cabeça - 3, F.cabeça + 18); fx('num', 1.1, 1.05, 0.95, 0.55, `b5|${q(k, 14)}`, (p) => burst(p, k, '5')); } }
  // ---------- H2: "ou não fazia" — olhar malicioso ----------
  if (id === 'H2') { const mal = f >= F.não - 2; hans(f, { eyes: mal ? 'malicia' : 'open', mouth: mal ? 'smirk' : 'smile', look: mal ? 0.6 : 0.2, head: mal ? 6 : 0 }); }
  // ---------- A1: Berlim, 1904 — pátio com plateia ----------
  if (id === 'A1') { const tp = taps(f, s.a, 10); hans(f, { tap: tp.tap, look: 0.4 }); osten(f, { expr: 'proud', arms: [{ a: 8, e: 6 }, { a: 100, e: 10 }] }); crowd(f, 0.6); }
  // ---------- A1b: Hans bate a pata e acerta; plateia aplaude ----------
  if (id === 'A1b') { const tp = taps(f, F.batia - 4, 9, 5), cheer = f >= F.divisões - 2;
    hans(f, { tap: cheer ? 0 : tp.tap, eyes: cheer ? 'happy' : 'open', mouth: cheer ? 'smile' : 'closed', look: 0.4 });
    osten(f, { expr: cheer ? 'laugh' : 'proud', arms: cheer ? [{ a: 150, e: 20 }, { a: 150, e: 20 }] : [{ a: 8, e: 6 }, { a: 110, e: 10 }] }); crowd(f, cheer ? 1 : 0.2);
    if (!cheer) numFx(f, tp.n, 1.05, 0.95, 0.95, 0.38);
    else { const k = seg(f, F.divisões - 2, F.divisões + 16); fx('num', 1.05, 1.05, 0.95, 0.48, `b3|${q(k, 14)}`, (p) => burst(p, k, '3')); } }
  // ---------- A2: a comissão estuda o cavalo ----------
  if (id === 'A2') { const look = Math.sin(t * 2.2);
    hans(f, { eyes: 'open', mouth: 'smile', look: 0.6 * look, head: 4 * look });
    card('sv0', K.SAVANT(0), -0.6, 1.4, alive(f, 30, { expr: 'squint', look: 0.6, prop: { kind: 'magnifier', side: 1, ang: 60 }, arms: [{ a: 8, e: 6 }, { a: 70 + 8 * Math.sin(t * 3), e: 40, front: true }] }));
    card('sv1', K.SAVANT(1), 1.7, 1.2, alive(f, 31, { expr: 'think', look: -0.5, prop: { kind: 'notepad', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 40, e: 110, front: true }] }), { flip: true });
    card('sv2', K.SAVANT(2), 2.5, 0.2, alive(f, 32, { expr: 'suspicious', look: -0.6, prop: { kind: 'pencil', side: 1, ang: 20 }, arms: [{ a: 8, e: 6 }, { a: 60, e: 90, front: true }] }), { flip: true }); }
  // ---------- A3: conclusão — SEM TRUQUE (carimbo) ----------
  if (id === 'A3') { const st = f >= F.sem - 2;
    hans(f, { eyes: st ? 'malicia' : 'open', mouth: st ? 'smirk' : 'smile', look: 0.4 });
    card('sv1', K.SAVANT(1), 1.7, 1.2, alive(f, 31, { expr: st ? 'amazed' : 'think', look: -0.5, headTilt: st ? 8 * Math.sin(t * 9) : 0, prop: { kind: 'notepad', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 40, e: 110, front: true }] }), { flip: true });
    card('sv2', K.SAVANT(2), 2.5, 0.2, alive(f, 32, { expr: st ? 'eureka' : 'suspicious', look: -0.6, arms: st ? [{ a: 8, e: 6 }, { a: 150, e: 20 }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { flip: true });
    if (st) { const k = seg(f, F.sem - 2, F.sem + 6); fx('stp', 1.4, 2.55, 1.4, 0.6, `stp|${q(k, 10)}`, (p) => stampTxt(p, k, 'SEM TRUQUE', '#2f8a4a', 46), 0.03 * Math.sin(t * 2.6)); } }
  // ---------- B1: entra o psicólogo Oskar Pfungst ----------
  if (id === 'B1') { const ent = easeOut(seg(f, s.a, F.oskar)), wl = ent < 1 ? walkLegs(t, 2.2, 0.4) : { legs: {}, bob: 0 }, sus = f >= F.pfungst - 2;
    hans(f, { eyes: sus ? 'shock' : 'open', mouth: sus ? 'open' : 'smile', look: 0.8, sweat: sus ? 1 : 0 });
    pf(f, { expr: sus ? 'suspicious' : 'think', look: -0.6, prop: { kind: 'magnifier', side: 1, ang: 60 }, arms: [{ a: 8, e: 6 }, { a: 70, e: 40, front: true }], legs: wl.legs }, lerp(4.8, 2.1, ent), 0.9, { y: wl.bob }); }
  // ---------- B2: "teste simples" ----------
  if (id === 'B2') { const eu = f >= F.simples - 2; pf(f, { expr: eu ? 'eureka' : 'think', look: 0, arms: eu ? [{ a: 8, e: 6 }, { a: 165, e: 10 }] : [{ a: 8, e: 6 }, { a: 40, e: 130, front: true }] });
    if (eu && f < F.simples + 16) { const k = seg(f, F.simples - 2, F.simples + 16); fx('spk', 2.3, 2.15, 1.0, 0.3, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); } }
  // ---------- B2b: e se quem perguntava não soubesse a resposta? ----------
  if (id === 'B2b') { const blank = f >= F.quem - 2, qm = f >= F.soubesse - 2;
    osten(f, { expr: qm ? 'nervous' : 'proud', look: -0.3, prop: { kind: blank ? 'cardBlank' : 'cardQ', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 70, e: 70, front: true }] }, 2.4, 0.9);
    pf(f, { expr: 'malicia', look: -0.4, arms: [{ a: 8, e: 6 }, { a: 120, e: 60 }] }, 3.3, 0.5);
    if (qm) { const g = spring(seg(f, F.soubesse - 2, F.soubesse + 8), 8, 4); fx('q', 2.25, 2.55, 1.0, 0.42 * g, 'q', qmark, 0.06 * Math.sin(t * 4)); } }
  // ---------- B3: resultado — o cavalo travava ----------
  if (id === 'B3') { const fr = f >= F.travava - 3, tp = taps(f, s.a, 16);
    hans(f, { tap: fr ? 1 : 0.35 * tp.tap, eyes: fr ? 'shock' : 'open', mouth: fr ? 'open' : 'closed', look: fr ? 0 : 0.5 * Math.sin(t * 3), sweat: fr ? 1 : 0 });
    if (fr) fx('cri', 1.2, 0.6, 1.0, 0.38, `cri|${q(t, 10)}`, (p) => cricket(p, q(t, 10))); }
  // ---------- B4: sem saber a conta, não tinha o que bater ----------
  if (id === 'B4') { hans(f, { tap: 1, eyes: 'open', mouth: 'open', look: 0.5 * Math.sin(t * 5), sweat: 1, head: 6 * Math.sin(t * 4) });
    osten(f, { expr: 'nervous', look: -0.4, prop: { kind: 'cardBlank', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 70, e: 70, front: true }] });
    { const g = spring(seg(f, s.a, s.a + 10), 8, 4); fx('q', 0.9, 2.35, 0.7, 0.42 * g, 'q', qmark, 0.06 * Math.sin(t * 4)); } }
  // ---------- C1: ele batia até a pessoa se inclinar ----------
  if (id === 'C1') { const lean = easeOut(seg(f, F.inclinar - 8, F.inclinar + 2)), stop = f >= F.inclinar, tp = taps(f, s.a, 9, 6);
    hans(f, { tap: stop ? 0 : tp.tap, eyes: stop ? 'malicia' : 'open', look: 0.6, mouth: stop ? 'smirk' : 'closed' });
    osten(f, { expr: stop ? 'smile' : 'hopeful', look: -0.6, tilt: -12 * lean, headTilt: -10 * lean, arms: [{ a: 8, e: 6 }, { a: 8, e: 6 }] });
    if (!stop) numFx(f, tp.n, 1.05, 0.95, 0.95, 0.38); else numFx(f, Math.min(6, tp.n), 1.05, 0.95, 0.95, 0.38); }
  // ---------- C2: sem perceber, o próprio corpo entregava a resposta ----------
  if (id === 'C2') { const ar = f >= F.corpo - 3;
    hans(f, { eyes: 'malicia', mouth: 'smirk', look: 0.7, head: 4 });
    osten(f, { expr: f >= F.entregava - 2 ? 'amazed' : 'smile', look: -0.6, tilt: -12, headTilt: -10 + 3 * Math.sin(t * 4), arms: [{ a: 8, e: 6 }, { a: 8, e: 6 }] });
    if (ar) { const k = easeOut(seg(f, F.corpo - 3, F.corpo + 6)); fx('arr', 1.75, 2.05, 1.2, 0.42, `arr|${q(k, 10)}`, (p) => arrowFx(p, k)); } }
  // ---------- D1: não era gênio da matemática ----------
  if (id === 'D1') { const no = f >= F.matemática - 2;
    hans(f, { cap: 1, eyes: no ? 'happy' : 'open', mouth: no ? 'smirk' : 'smile', look: 0.2, head: no ? -6 : 0 });
    if (no) { const k = seg(f, F.matemática - 2, F.matemática + 6); fx('x', 0.78, 2.15, 0.75, 0.48, `x|${q(k, 10)}`, (p) => crossFx(p, k)); } }
  // ---------- D2: era especialista em ler a cara de gente ----------
  if (id === 'D2') { const off = f >= F.cara - 3;
    hans(f, { glasses: off ? 0 : 1, eyes: off ? 'malicia' : 'open', mouth: 'smirk', look: 0.8, head: off ? 8 : 2 });
    osten(f, { expr: 'smile', look: -0.5, tilt: -6 * Math.sin(t * 2), headTilt: -6, arms: [{ a: 8, e: 6 }, { a: 8, e: 6 }] }); }
  // ---------- E1: Pfungst publica o estudo (1907) ----------
  if (id === 'E1') { const pub = f >= F.publicou - 2;
    pf(f, { expr: pub ? 'proud' : 'think', look: 0.4, flip: false, prop: pub ? null : { kind: 'quill', side: 1, ang: 30 }, arms: pub ? [{ a: 8, e: 6 }, { a: 120, e: 40 }] : [{ a: 8, e: 6 }, { a: 60, e: 80 + 10 * Math.sin(t * 9), front: true }] }, SX - 0.15, 0.1);
    if (pub) { const g = backOut(seg(f, F.publicou - 2, F.publicou + 8)); fx('book', SX + 0.85, 1.55, -0.6, 0.45 * g, 'book', bookFx, 0.05 * Math.sin(t * 2)); } }
  // ---------- E2: até hoje, o efeito leva o nome do cavalo ----------
  if (id === 'E2') { hans(f, { eyes: 'happy', mouth: 'smile', look: 0.3, head: 3 * Math.sin(t * 2) }); crowd(f, 1);
    fx('spot', 0.75, 1.9, 0.3, 1.5, 'spot', spotFx, 0.05 * Math.sin(t * 1.6)); }
  // ---------- E3: efeito Clever Hans ----------
  if (id === 'E3') { hans(f, { eyes: f >= F.hans2 - 2 ? 'wink' : 'happy', mouth: 'smile', look: 0.3, head: 4 });
    const gl = ((f - s.a) % 30) / 30; fx('spk', 1.2, 1.9, 0.9, 0.5, `spk|${q(gl, 12)}`, (p) => sparkleFx(p, gl)); }
  // ---------- F1: moral — o cavalo não sabia contar ----------
  if (id === 'F1') { const no = f >= F.contar - 2;
    hans(f, { eyes: no ? 'happy' : 'open', mouth: no ? 'smirk' : 'closed', look: 0.4, head: no ? -5 : 0 });
    osten(f, { expr: no ? 'shock' : 'proud', look: -0.5, arms: [{ a: 8, e: 6 }, { a: 100, e: 10 }] });
    for (let i = 0; i < 3; i++) { const fall = no ? easeIn(seg(f, F.contar - 2 + i * 3, F.contar + 14 + i * 3)) : 0;
      fx('n' + i, 0.7 + 0.45 * i, 2.3 - 2.2 * fall, 0.95, 0.3, `d${i}`, (p) => digit(p, ['2', '+', '3'][i], '#f4f2ea', 140), 0.6 * fall * (i - 1)); } }
  // ---------- F2: sabia ler você ----------
  if (id === 'F2') hans(f, { eyes: f >= F.você - 3 ? 'malicia' : 'open', mouth: 'smirk', look: 0.9, head: 6 });
  // ---------- F3: e ler gente rende mais que conta (cenouras) ----------
  if (id === 'F3') { const r = f >= F.rende - 4;
    hans(f, { eyes: 'happy', mouth: r ? 'chew' : 'smile', carrot: r ? 1 : 0, chew: q(t * 2.4, 12) % 1, look: 0.3 }); crowd(f, 0.8);
    for (let i = 0; i < 6; i++) { const a = F.gente2 + i * 5; if (f < a) continue; const k = seg(f, a, a + 14), x = lerp(-0.9 + 0.45 * i, 0.7 + 0.2 * (i % 3), k), y = 0.25 + 2.2 * Math.sin(Math.PI * Math.min(1, k)) * (1 - k * 0.6);
      fx('ca' + i, x, Math.max(0.25, y), 1.1 + 0.1 * (i % 2), 0.45, 'carrot', (p) => carrotFx(p, 0), (k < 1 ? k * 7 : 1.4) + i); } }
  // ---------- Z1: manda pro amigo que responde na prova lendo a cara do professor (laço: o Hans bate a pata) ----------
  if (id === 'Z1') { const mal = f >= F.cara2 - 3, tp = taps(f, s.a + 6, 10);
    card('stu', K.STUDENT, CX - 0.95, 1.4, alive(f, 40, { expr: mal ? 'malicia' : 'squint', look: 0.7, prop: { kind: 'pencil', side: 1, ang: 30 }, arms: [{ a: 8, e: 6 }, { a: 50, e: 90, front: true }] }));
    card('tch', K.TEACHER, CX + 1.55, -0.9, alive(f, 41, { expr: mal ? 'suspicious' : 'deadpan', look: -0.6, tilt: -5 * Math.sin(t * 1.5), arms: [{ a: 8, e: 6 }, { a: 30, e: 110, front: true }] }), { flip: true });
    hans(f, { tap: tp.tap, eyes: mal ? 'wink' : 'open', mouth: 'smirk', look: 0.5 }, CX + 0.1, 0.2);
    numFx(f, tp.n, CX + 0.75, 0.95, 0.55, 0.38); }
};
