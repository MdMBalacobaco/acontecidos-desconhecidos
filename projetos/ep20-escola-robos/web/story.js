// story.js — EP20 "A escola dos professores robôs" (ficção, ideia de um seguidor; ≈49 s).
// Virality: quadro 0 já em movimento (o professor-robô escreve no quadro, a antena pisca); selo PROFESSORES ROBÔS em ~1,3 s.
// Retenção: plantio "nunca piscava" (H2) → colheita no espelho (E1); rehook em A1 (gritos à noite, ~6,8 s); falso alívio (B4);
// revelação em C1b (~27 s); final em laço (Z1 volta à sala do quadro 0).
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1481;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['nessa'], ['professores'], ['robôs'], ['ninguém'], ['o'], ['sinal'], ['nunca'], ['piscava'], ['e'], ['noite'], ['gritava'], ['perguntei'], ['matemática'], ['dividir'], ['zero'],
    ['ele'], ['travou'], ['fumaça'], ['cinco'], ['obrigado'], ['um'], ['segui'], ['corredor'], ['parede'], ['na'], ['porta'], ['planta'], ['um', 'um2'], ['vazio'], ['respirei'], ['aliviado'],
    ['gritos', 'gritos2'], ['chão'], ['levantei'], ['tampa'], ['vi'], ['verdade'], ['presos'], ['vivos'], ['um', 'um3'], ['sussurrou'], ['corre'], ['aqui'], ['corri'], ['disjuntor'],
    ['desliguei'], ['os', 'os2'], ['apagaram'], ['um', 'um4'], ['só'], ['diretora'], ['não'], ['ela'], ['sorriu'], ['conseguiria'], ['olhei'], ['lado'], ['espelho'], ['percebi'],
    ['também'], ['piscava', 'piscava2'], ['ideia'], ['seguidor'], ['próxima'], ['qual'], ['história'], ['ver'], ['conta']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.o - 2], ['A1', F.e - 2], ['A2', F.perguntei - 2], ['A3', F.ele - 2], ['B1', F.um - 2], ['B2', F.na - 2], ['B3', F.um2 - 2], ['B4', F.respirei - 2],
    ['C1', F.levantei - 2], ['C1b', F.vi - 2], ['C2', F.um3 - 2], ['D1', F.corri - 2], ['D1b', F.os2 - 2], ['D2', F.só - 2], ['E1', F.olhei - 2], ['E2', F.também - 8], ['Z1', F.ideia - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1, INKC = '#241726';
const CX = 100, DX = 200, PX = 300, OX = 400, BX = 500;
const METAL = '#b9c3cc';
const ROBO_H = { ...K.TEACHER, skin: METAL, hat: 'robot' };
const ROBO_M = { jacket: '#6a4a8a', tie: '#e8c45a', collar: '#ffffff', pants: '#3a3a44', boots: '#241726', skin: '#aab4be', hat: 'robot', glasses: true };
const ROBO_D = { jacket: '#3a2a3a', dress: '#2a1a2a', pants: '#2a1a2a', boots: '#1a1014', skin: METAL, hat: 'robot', glasses: true };
const ME = K.STUDENT;
const ME_ROBO = { ...K.STUDENT, skin: METAL, hat: 'robot' };
const REAL = [K.TEACHER, K.LADY(1), K.OFFICIAL, K.GRANNY];
const off = (o) => ({ ...o, led: '#5a5e64' });

// ---------------- cartões ----------------
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.skin}|${o.led}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
// robô: nunca pisca (blink 0); gente: pisca normal
const alive = (f, seed, o = {}, robot = false) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.8 * Math.sin(f / 30 * 1.4 + seed), headTilt: (o.headTilt || 0) + 3 * Math.sin(f / 30 * 1.1 + seed * 2),
  blink: robot ? (o.blink ?? 0) : (o.blink ?? blinkAt(f, seed)), look: (o.look || 0) + 0.15 * Math.sin(f / 30 * 0.7 + seed) });
const fx = (id, cx, cy, cz, s, key, draw, roll = 0, flip = false) => placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll, flip,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });

// ---------------- efeitos ----------------
const txt = (p, s, col, size, rot = 0, k = 1) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(rot); const sc = 0.6 + 0.4 * k; p.g.scale(sc, sc); p.g.globalAlpha = Math.min(1, k * 1.5); K.drawText(p, s, 0, 0, size, col, 'bold', 10); p.g.restore(); };
const bubble = (p, s, size = 44, col = '#241726') => { p.ell(150, 280, 140, 86, '#f6f2e8', 8); p.poly([[90, 340], [60, 410], [130, 352]], '#f6f2e8', 8); p.ell(150, 280, 134, 80, '#f6f2e8', 0); K.drawText(p, s, 150, 286, size, col, 'bold', 0); };
const smokeFx = (p, t) => { for (let i = 0; i < 6; i++) { const ph = (t * 0.9 + i / 6) % 1; p.g.save(); p.g.globalAlpha = 0.75 * (1 - ph); p.ell(150 + 30 * Math.sin(i * 2 + t * 3), 420 - 300 * ph, 26 + 50 * ph, 22 + 40 * ph, '#9aa0a8', 0); p.g.restore(); } };
const sparkFx = (p, t) => { for (let i = 0; i < 9; i++) { const a = i * 0.7 + t * 9; const r = 40 + 70 * ((t * 3 + i * 0.13) % 1); p.stroke([[150 + r * Math.cos(a), 300 + r * Math.sin(a)], [150 + (r + 22) * Math.cos(a), 300 + (r + 22) * Math.sin(a)]], 6, '#ffe27a'); } };
const waveFx = (p, t, col = '#ffe27a') => { for (let i = 0; i < 3; i++) { const ph = (t * 1.1 + i / 3) % 1; p.g.save(); p.g.globalAlpha = 1 - ph; p.arc(150, 300, 40 + 110 * ph, 24 + 60 * ph, 200, 340, 8, col); p.g.restore(); } };
const qmark = (p) => K.drawText(p, '?', 150, 300, 200, '#ffe27a', 'bold', 14);
const counterFx = (p, n) => { p.poly([[20, 230], [280, 230], [280, 370], [20, 370]], '#241726', 8); K.drawText(p, String(n), 150, 290, 80, '#ffe27a', 'bold', 0); K.drawText(p, 'PISCADAS', 150, 350, 34, '#f6f2e8', 'bold', 0); };
const planFx = (p, k) => { p.poly([[30, 160], [270, 160], [270, 440], [30, 440]], '#dfe8f4', 7); p.g.strokeStyle = '#3a5a9a'; p.g.lineWidth = 5;
  p.g.strokeRect(60, 190, 180, 220); p.g.beginPath(); p.g.moveTo(150, 190); p.g.lineTo(150, 410); p.g.moveTo(60, 300); p.g.lineTo(240, 300); p.g.stroke();
  K.drawText(p, 'PLANTA', 150, 182, 26, '#3a5a9a', 'bold', 0); if (k > 0) { p.g.save(); p.g.globalAlpha = Math.min(1, k * 2); K.drawText(p, '?', 200, 360, 90, '#c0302a', 'bold', 8); p.g.restore(); } };
const boardFx = (p, k) => { p.poly([[20, 220], [280, 220], [280, 380], [20, 380]], '#2f4a3a', 8); K.drawText(p, '8 ÷ 0 =', 130, 300, 56, '#f4f2ea', 'bold', 0); if (k > 0) K.drawText(p, '?', 245, 300, 70, '#ffe27a', 'bold', 6); };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [0.5, 1.95, 0.9], [0.4, 1.85, -2.0], 46, -3), k(40, [0.45, 1.9, 0.6], [0.4, 1.85, -2.0], 44, 0), k(E, [0.3, 1.85, 1.6], [0.3, 1.75, -2.0], 48, 2)], f, { kicks: [[F.robôs, 0.6], [F.ninguém, 0.4]] });
    case 'H2': return camFromKeys([k(s.a, [0.4, 1.95, 0.9], [0.4, 1.95, -2.0], 34), k(E, [0.4, 1.95, 0.4], [0.4, 1.95, -2.0], 30)], f, { kicks: [[F.sinal, 0.4], [F.nunca, 0.6]] });
    case 'A1': return camFromKeys([k(s.a, [CX + 0.2, 1.4, 3.2], [CX, 1.5, -10], 48, -4), k(E, [CX + 0.1, 1.35, 1.6], [CX, 1.5, -10], 46, 3)], f, { kicks: [[F.noite, 0.4], [F.gritava, 0.8]] });
    case 'A2': return camFromKeys([k(s.a, [-0.6, 1.6, 4.2], [0.0, 1.5, -1.2], 48), k(E, [-0.4, 1.7, 3.4], [0.2, 1.6, -1.6], 46)], f, { kicks: [[F.matemática, 0.4], [F.zero, 0.6]] });
    case 'A3': return camFromKeys([k(s.a, [1.0, 1.95, 1.2], [1.0, 1.85, -1.6], 40), k(F.cinco - 6, [1.0, 1.95, 0.8], [1.0, 1.9, -1.6], 36), k(E, [1.0, 1.95, 0.5], [1.0, 1.9, -1.6], 32, 3)], f, { kicks: [[F.travou, 0.7], [F.cinco, 0.6]] });
    case 'B1': return camFromKeys([k(s.a, [CX + 0.3, 1.7, 2.4], [CX, 1.3, -14], 50), k(E, [CX + 0.25, 1.7, -4.8], [CX, 1.3, -14], 48)], f, { kicks: [[F.segui, 0.4], [F.parede, 0.6]] });
    case 'B2': return camFromKeys([k(s.a, [CX + 0.5, 1.6, -8.4], [CX + 0.1, 1.3, -14], 46), k(E, [CX + 0.4, 1.5, -9.6], [CX, 1.2, -14], 44)], f, { kicks: [[F.porta, 0.6], [F.planta, 0.4]] });
    case 'B3': return camFromKeys([k(s.a, [DX + 0.2, 1.7, 4.2], [DX, 1.3, -2.0], 48), k(E, [DX + 0.1, 1.6, 3.4], [DX, 1.2, -2.0], 46)], f, { kicks: [[F.vazio, 0.4]] });
    case 'B4': return camFromKeys([k(s.a, [DX + 0.3, 1.6, 2.8], [DX + 0.15, 1.1, -0.8], 46), k(F.gritos2 - 3, [DX + 0.3, 1.6, 2.4], [DX + 0.15, 1.0, -0.8], 44), k(E, [DX + 0.2, 2.1, 2.6], [DX + 0.1, 0.4, -0.6], 48, -3)], f, { kicks: [[F.aliviado, 0.3], [F.gritos2, 0.8], [F.chão, 0.6]] });
    case 'C1': return camFromKeys([k(s.a, [DX + 0.9, 1.4, 1.6], [DX, 0.3, -0.6], 46), k(E, [DX + 0.6, 1.9, 0.9], [DX, 0.0, -0.7], 44)], f, { kicks: [[F.tampa, 0.6]] });
    case 'C1b': return camFromKeys([k(s.a, [PX, 3.0, 2.6], [PX, 0.9, -1.8], 50), k(E, [PX, 2.3, 1.6], [PX, 1.0, -1.8], 46)], f, { kicks: [[F.verdade, 0.4], [F.vivos, 0.5]] });
    case 'C2': return camFromKeys([k(s.a, [PX - 0.25, 1.75, 0.9], [PX - 0.25, 1.7, -1.8], 38), k(E, [PX - 0.25, 1.75, 0.3], [PX - 0.25, 1.75, -1.8], 34, -2)], f, { kicks: [[F.corre, 0.8], [F.aqui, 0.4]] });
    case 'D1': return camFromKeys([k(s.a, [CX + 1.0, 1.5, 1.2], [CX - 1.5, 1.3, -2.6], 46), k(E, [CX + 0.6, 1.6, -0.2], [CX - 1.7, 1.5, -2.2], 42)], f, { kicks: [[F.disjuntor, 0.4], [F.desliguei, 1.0]] });
    case 'D1b': return camFromKeys([k(s.a, [0.0, 1.7, 3.4], [0.0, 1.45, -1.6], 52), k(E, [0.0, 1.65, 2.6], [0.0, 1.45, -1.6], 50)], f, { kicks: [[F.apagaram, 0.5]] });
    case 'D2': return camFromKeys([k(s.a, [OX, 1.8, 2.8], [OX, 1.6, -1.6], 44), k(F.sorriu - 4, [OX, 1.8, 1.6], [OX, 1.72, -1.6], 38), k(E, [OX, 1.8, 1.0], [OX, 1.75, -1.6], 32)], f, { kicks: [[F.diretora, 0.4], [F.sorriu, 0.6]] });
    case 'E1': return camFromKeys([k(s.a, [BX - 0.1, 1.7, 2.8], [BX + 0.2, 1.6, -2.6], 46), k(E, [BX + 0.1, 1.7, 2.0], [BX + 0.4, 1.6, -2.6], 44)], f, { kicks: [[F.espelho, 0.5]] });
    case 'E2': return camFromKeys([k(s.a, [BX + 0.7, 1.95, 0.4], [BX + 0.7, 1.9, -2.9], 36), k(E, [BX + 0.7, 1.95, -0.6], [BX + 0.7, 1.95, -2.9], 26)], f, { kicks: [[F.piscava2, 0.7]] });
    default: return camFromKeys([k(s.a, [0.3, 1.85, 1.8], [0.3, 1.75, -2.0], 48, 2), k(FRAMES + 5, [0.5, 1.95, 0.9], [0.4, 1.85, -2.0], 46, -3)], f, { kicks: [[F.qual, 0.4], [F.ver, 0.5]] });
  }
};
const LIGHT = { H1: 'class', H2: 'class', A2: 'class', A3: 'class', D1b: 'night', Z1: 'class', A1: 'night', B1: 'night', B2: 'night', B3: 'night', B4: 'night', C1: 'night',
  C1b: 'dark', C2: 'dark', D1: 'night', D2: 'red', E1: 'night', E2: 'night' };
const CENTER = { H1: [0, 0], H2: [0, 0], A2: [0, 0], A3: [0, 0], D1b: [0, 0], Z1: [0, 0], A1: [CX, -6], B1: [CX, -8], B2: [CX, -12], D1: [CX, -2], B3: [DX, 0], B4: [DX, 0], C1: [DX, 0],
  C1b: [PX, 0], C2: [PX, 0], D2: [OX, 0], E1: [BX, 0], E2: [BX, 0] };
const DOF = { H1: 6, H2: 9, A1: 4, A2: 5, A3: 8, B1: 4, B2: 6, B3: 5, B4: 6, C1: 7, C1b: 5, C2: 9, D1: 6, D1b: 5, D2: 8, E1: 6, E2: 9, Z1: 6 };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  const door = id === 'B2' ? easeOut(seg(f, F.porta - 4, F.porta + 14)) : 0;
  const lever = id === 'D1' ? easeIn(seg(f, F.desliguei - 3, F.desliguei + 3)) : id === 'D1b' ? 1 : 0;
  const hatch = id === 'C1' ? easeOut(seg(f, F.tampa - 6, F.tampa + 10)) : 0;
  const lamps = id === 'A1' ? 0.75 + 0.25 * Math.sin(t * 23) * Math.sin(t * 7) : id === 'D1' && f >= F.desliguei ? 0.15 : 1;
  worldAt(f, { t, door, lever, hatch, lamps });
  applyLight(LIGHTS[LIGHT[id]], CENTER[id]);
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = id === 'D1' ? 0.7 * Math.max(0, 1 - Math.abs(f - F.desliguei - 1) / 4) : 0; post.vignette = LIGHT[id] === 'class' ? 0.18 : 0.38;
  beginCards(); cast(f, s, t); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const chalkArm = (t) => [{ a: 8, e: 6 }, { a: 150 + 12 * Math.sin(t * 9), e: 20 + 15 * Math.sin(t * 13), front: true }];
const histBot = (f, t, o = {}) => card('rh', ROBO_H, 0.4, -2.0, alive(f, 3, { expr: o.expr || 'neutral', look: o.look ?? -0.4, arms: o.arms || chalkArm(t), headTilt: o.headTilt || 0 }, true), { flip: o.flip ?? true });
const me = (f, x, z, o = {}, extra = {}) => card('me', o.robo ? ME_ROBO : ME, x, z, alive(f, 5, { expr: o.expr || 'neutral', look: o.look ?? 0.3, arms: o.arms, legs: o.legs }), extra);
const run = (t, sp = 9) => ({ l: Math.max(0, Math.sin(t * sp)), r: Math.max(0, -Math.sin(t * sp)) });
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: o professor-robô escrevendo no quadro; os alunos não percebem ----------
  if (id === 'H1' || id === 'Z1') {
    const turn = id === 'H1' ? f >= F.ninguém - 4 : f >= F.qual - 4;
    histBot(f, t, { expr: turn ? 'smile' : 'neutral', look: turn ? 0.5 : -0.5, flip: !turn, arms: turn ? [{ a: 8, e: 6 }, { a: 60, e: 30, front: true }] : chalkArm(t) });
    if (id === 'H1') fx('led', 0.4, 2.75, -1.95, 0.12 + 0.03 * Math.sin(t * 12), `led|${q(Math.sin(t * 12), 6)}`, (p) => waveFx(p, q(t, 6), '#ff6a5a'));
    if (id === 'Z1' && f >= F.qual - 3) fx('q', 1.0, 2.75, -1.6, 0.3 * spring(seg(f, F.qual - 3, F.qual + 6), 8, 4), 'q', qmark, 0.06 * Math.sin(t * 4)); }
  // ---------- H2: o primeiro sinal: o professor de história nunca piscava ----------
  if (id === 'H2') { histBot(f, t, { expr: 'neutral', look: 0, arms: [{ a: 8, e: 6 }, { a: 8, e: 6 }], flip: false });
    if (f >= F.nunca - 3) fx('cnt', 1.05, 2.35, -1.6, 0.16 * spring(seg(f, F.nunca - 3, F.nunca + 6), 8, 4), `cnt|${f >= F.piscava ? 0 : 1}`, (p) => counterFx(p, 0), 0.04 * Math.sin(t * 3)); }
  // ---------- A1: rehook — toda noite, alguém gritava nos corredores ----------
  if (id === 'A1') { const k = seg(f, F.gritava - 4, F.gritava + 30);
    if (f >= F.gritava - 4) fx('aah', CX - 0.2, 1.8, -9, 1.7 * spring(seg(f, F.gritava - 4, F.gritava + 6), 8, 4), `aah|${q(k, 10)}`, (p) => txt(p, 'AAAH!', '#f6f2e8', 70, -0.08 + 0.04 * Math.sin(t * 20), 1), 0.03 * Math.sin(t * 17));
    fx('wv', CX, 1.6, -11, 1.4, `wv|${q(t, 8)}`, (p) => waveFx(p, q(t, 8), '#b8c8ff')); }
  // ---------- A2: perguntei ao professor de matemática quanto é dividir por zero ----------
  if (id === 'A2') { card('rm', ROBO_M, 1.0, -1.8, alive(f, 7, { expr: 'neutral', look: -0.6, arms: [{ a: 8, e: 6 }, { a: 40, e: 60, front: true }] }, true), { flip: true });
    me(f, -0.6, 0.9, { expr: f >= F.zero - 4 ? 'smile' : 'neutral', look: 0.5, arms: [{ a: 8, e: 6 }, { a: 165, e: 10 }] });
    if (f >= F.dividir - 4) fx('bd', -0.2, 2.75, -2.4, 0.32 * spring(seg(f, F.dividir - 4, F.dividir + 6), 8, 4), `bd|${f >= F.zero ? 1 : 0}`, (p) => boardFx(p, f >= F.zero ? 1 : 0), 0.03 * Math.sin(t * 3)); }
  // ---------- A3: ele travou, soltou fumaça e disse: cinco, obrigado ----------
  if (id === 'A3') { const glitch = f >= F.travou - 2 && f < F.cinco - 2; const sh = glitch ? 0.03 * Math.sin(t * 70) : 0;
    card('rm', ROBO_M, 1.0 + sh, -1.6, alive(f, 7, { expr: glitch ? 'dazed' : f >= F.cinco - 2 ? 'smile_closed' : 'neutral', look: 0, headTilt: glitch ? 12 * Math.sin(t * 40) : 0, arms: [{ a: 8, e: 6 }, { a: 8, e: 6 }] }, true));
    if (f >= F.travou - 2) fx('spk', 1.0, 2.35, -1.5, 0.28, `spk|${q(t, 10)}`, (p) => sparkFx(p, q(t, 10)));
    if (f >= F.fumaça - 6) fx('smk', 1.05, 2.6, -1.55, 0.5, `smk|${q(t, 10)}`, (p) => smokeFx(p, q(t, 10)));
    if (f >= F.cinco - 3) fx('bub', 1.35, 2.2, -1.2, 0.2 * spring(seg(f, F.cinco - 3, F.cinco + 6), 8, 4), `bub|${f >= F.obrigado - 2 ? 1 : 0}`, (p) => bubble(p, f >= F.obrigado - 2 ? '5, OBRIGADO' : '5', f >= F.obrigado - 2 ? 34 : 60), 0.04 * Math.sin(t * 3)); }
  // ---------- B1: segui os gritos até um corredor que acabava numa parede ----------
  if (id === 'B1') { const z = lerp(-1.0, -8.0, smooth(seg(f, s.a, s.b)));
    me(f, CX - 0.2, z, { expr: f >= F.parede - 3 ? 'nervous' : 'neutral', look: -0.3, legs: run(t, 7) });
    fx('wv', CX, 1.6, -13.5, 1.0, `wv|${q(t, 8)}`, (p) => waveFx(p, q(t, 8), '#b8c8ff')); }
  // ---------- B2: na parede, uma porta fora da planta ----------
  if (id === 'B2') { me(f, CX + 0.75, -12.3, { expr: f >= F.porta - 2 ? 'shock' : 'nervous', look: -0.6 }, { flip: true });
    if (f >= F.planta - 6) fx('pl', CX - 0.9, 2.3, -12.2, 0.26 * spring(seg(f, F.planta - 6, F.planta + 4), 8, 4), `pl|${q(seg(f, F.planta, F.planta + 8), 6)}`, (p) => planFx(p, q(seg(f, F.planta, F.planta + 8), 6)), -0.05 + 0.03 * Math.sin(t * 3)); }
  // ---------- B3: um depósito vazio ----------
  if (id === 'B3') me(f, DX - 0.3, 0.3, { expr: 'nervous', look: 0.4, legs: f < s.a + 18 ? run(t, 7) : {} }, { res: 'mid' });
  // ---------- B4: respirei aliviado… até os gritos recomeçarem, do chão ----------
  if (id === 'B4') { const scared = f >= F.gritos2 - 3;
    me(f, DX + 0.45, 0.0, { expr: scared ? 'shock' : f >= F.aliviado - 4 ? 'relief' : 'nervous', look: scared ? -0.8 : 0, legs: scared ? { spread: 0.4 } : {} }, { flip: true });
    if (scared) { fx('wv', DX - 0.1, 0.25, -0.6, 0.9, `wv|${q(t, 8)}`, (p) => waveFx(p, q(t, 8))); fx('aah', DX - 0.1, 0.9, -0.6, 0.45 * spring(seg(f, F.gritos2 - 3, F.gritos2 + 6), 8, 4), `aah2|${q(Math.sin(t * 20), 6)}`, (p) => txt(p, 'AAAH!', '#ffe27a', 60, -0.1 + 0.05 * Math.sin(t * 20), 1)); } }
  // ---------- C1: levantei uma tampa ----------
  if (id === 'C1') me(f, DX + 0.8, -0.3, { expr: f >= F.tampa ? 'shock' : 'nervous', look: -0.7, arms: [{ a: 8, e: 6 }, { a: 60 + 60 * seg(f, F.tampa - 6, F.tampa + 8), e: 20, front: true }] }, { flip: true });
  // ---------- C1b: os professores de verdade, presos e vivos ----------
  if (id === 'C1b') REAL.forEach((o, i) => { const x = PX - 1.05 + i * 0.7; card('real' + i, o, x, -1.9, alive(f, 20 + i, { expr: f >= F.vivos - 2 ? ['nervous', 'shock', 'pained', 'nervous'][i] : 'tired', look: 0.2 * (i - 1.5), headTilt: -8,
    arms: [{ a: 8, e: 6 }, { a: f >= F.vivos && i % 2 ? 150 + 10 * Math.sin(t * 9 + i) : 8, e: 10 }] }), { res: 'mid' }); });
  // ---------- C2: corre, ela sabe que você está aqui ----------
  if (id === 'C2') { card('real0', REAL[0], PX - 0.25, -1.9, alive(f, 20, { expr: f >= F.corre - 2 ? 'shock' : 'nervous', look: 0.4, arms: [{ a: 8, e: 6 }, { a: 120, e: 110, front: true }] }));
    if (f >= F.sussurrou - 2) fx('ps', PX - 0.02, 2.2, -1.6, 0.17 * spring(seg(f, F.sussurrou - 2, F.sussurrou + 6), 8, 4), `ps|${f >= F.corre - 2 ? 1 : 0}`, (p) => bubble(p, f >= F.corre - 2 ? 'CORRE!' : 'psst…', 52), 0.04 * Math.sin(t * 3)); }
  // ---------- D1: corri até o disjuntor e o desliguei ----------
  if (id === 'D1') { const k = smooth(seg(f, s.a, F.disjuntor + 6)); const down = f >= F.desliguei - 3;
    me(f, lerp(CX + 0.6, CX - 1.0, k), lerp(-0.2, -2.2, k), { expr: down ? 'shock' : 'nervous', look: -0.8, legs: k < 1 ? run(t, 10) : {}, arms: [{ a: 8, e: 6 }, { a: down ? 140 : 100, e: 20, front: true }] }, { flip: true });
    if (f >= F.desliguei - 2 && f < F.desliguei + 12) fx('spk', CX - 1.65, 1.6, -2.0, 0.3, `spk|${q(t, 10)}`, (p) => sparkFx(p, q(t, 10))); }
  // ---------- D1b: os robôs se apagaram, um por um ----------
  if (id === 'D1b') [[-1.6, ROBO_H], [0, ROBO_M], [1.6, { ...ROBO_H, jacket: '#4a7a5a' }]].forEach(([x, o], i) => { const off_ = f >= F.apagaram - 4 + i * 9;
    const dk = off_ ? easeOut(seg(f, F.apagaram - 4 + i * 9, F.apagaram + 6 + i * 9)) : 0;
    card('bot' + i, off_ ? off(o) : o, x, -1.6, alive(f, 30 + i, { expr: off_ ? 'neutral' : 'neutral', look: 0, blink: off_ ? 1 : 0, headTilt: 25 * dk, tilt: 6 * dk, arms: [{ a: 8 - 4 * dk, e: 6 }, { a: 8, e: 6 }] }, true), { res: 'mid' }); });
  // ---------- D2: só a diretora não. ela sorriu ----------
  if (id === 'D2') { card('dir', ROBO_D, OX, -1.7, alive(f, 40, { expr: f >= F.sorriu - 2 ? 'grin' : 'neutral', look: 0, arms: [{ a: 8, e: 6 }, { a: 50, e: 70, front: true }] }, true));
    fx('led', OX + 0.04, 2.2, -1.65, 0.14, `led|${q(Math.sin(t * 6), 6)}`, (p) => waveFx(p, q(t, 6), '#ff4a3a')); }
  // ---------- E1: olhei para o lado: havia um espelho ----------
  if (id === 'E1') { me(f, BX - 0.25, -1.0, { expr: f >= F.percebi - 4 ? 'shock' : 'nervous', look: f >= F.lado - 2 ? 0.8 : -0.3 });
    const [mx, my, mz] = WORLD.mirror; card('refl', ME_ROBO, mx, mz, alive(f, 5, { expr: f >= F.percebi - 4 ? 'shock' : 'nervous', look: -0.8, blink: 0 }, true), { flip: true, y: my - 0.15, s: 0.8, res: 'mid' }); }
  // ---------- E2: eu também não piscava (close no reflexo) ----------
  if (id === 'E2') { const [mx, my, mz] = WORLD.mirror; card('refl', ME_ROBO, mx, mz, alive(f, 5, { expr: 'shock', look: -0.3, blink: 0 }, true), { flip: true, y: my - 0.15, s: 0.8 });
    if (f >= F.piscava2 - 3) fx('cnt', mx + 0.38, my + 1.3, mz + 0.1, 0.07 * spring(seg(f, F.piscava2 - 3, F.piscava2 + 6), 8, 4), 'cnt0', (p) => counterFx(p, 0), 0.04 * Math.sin(t * 3)); }
};
