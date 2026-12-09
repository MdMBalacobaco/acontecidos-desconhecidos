// story.js — EP15 "A cidade que queima por baixo" (Centralia, desde 1962; ≈43 s). Virality: no quadro 0 a rua rachada já solta fumaça
// e um morador pula com o pé quente; antes de 3 s uma coluna de fumaça explode do asfalto. Retenção: o "como" só vem em A1–A4
// (lixo → mina → carvão); re-gancho em D2 (≈ 29 s, "por que cinco pessoas ficaram?"); final em laço (Z1 volta à mesma rachadura do quadro 0).
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, MINE } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1290;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['uma'], ['cidade'], ['fogo'], ['terra'], ['desde'], ['mil'], ['naquele'], ['queimaram'], ['lixo'], ['aterro'], ['uma', 'uma2'], ['teorias'], ['desceu'], ['mina'], ['a', 'a_m'],
    ['corredores'], ['carvão'], ['e', 'e_c'], ['combustível'], ['fogo', 'fogo2'], ['comida'], ['garantida'], ['hoje'], ['noventa'], ['metros'], ['fundo'], ['avança'], ['vinte'], ['ano'],
    ['o', 'o_g'], ['governo'], ['apagar'], ['gastou'], ['três'], ['milhões'], ['dólares'], ['dezesseis'], ['sem'], ['resultado'], ['a', 'a_c'], ['esvaziou'], ['de'], ['mil', 'mil2'], ['moradores'],
    ['mil', 'mil3'], ['oitenta'], ['cinco'], ['dois'], ['vinte', 'vinte2'], ['por'], ['pessoas'], ['ficaram'], ['queimando'], ['o', 'o_e'], ['estado'], ['desapropriou'], ['casas'], ['e', 'e_u'],
    ['parte'], ['resistiu'], ['não'], ['sair'], ['casa'], ['resumo'], ['começou'], ['lixo', 'lixo2'], ['e', 'e_f'], ['ficou'], ['fogo', 'fogo3'], ['debaixo'], ['pés'], ['você'], ['moraria'],
    ['assim'], ['quê']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.desde - 2], ['A1', F.naquele - 2], ['A2', F.uma2 - 2], ['A3', F.a_m - 2], ['A4', F.e_c - 2], ['B1', F.hoje - 2], ['B2', F.avança - 2], ['C1', F.o_g - 2],
    ['C2', F.gastou - 2], ['C2b', F.dezesseis - 2], ['C3', F.sem - 2], ['D1', F.a_c - 2], ['D1b', F.de - 2], ['D1c', F.cinco - 2], ['D2', F.por - 2], ['E1', F.o_e - 2], ['E1b', F.e_u - 2],
    ['E2', F.não - 2], ['F1', F.resumo - 2], ['F2', F.e_f - 2], ['Z1', F.você - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1, INKC = '#241726';
const DX = 100, MX = -100, OX = 200;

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
const hotFeet = (t) => { const w = Math.sin(t * 14); return { legs: { l: Math.max(0, w) * 0.7, r: Math.max(0, -w) * 0.7 }, bob: 0.08 * Math.abs(w) }; };

// ---------------- desenhos de efeito (300x500) ----------------
const smokeFx = (p, t, dense = 1) => { for (let i = 0; i < 6; i++) { const ph = (t * 0.45 + i / 6) % 1, x = 150 + 40 * Math.sin(i * 2.3 + t * 1.2) * ph, y = 470 - 400 * ph, r = (26 + 60 * ph) * (0.7 + 0.3 * dense);
    p.g.save(); p.g.globalAlpha = Math.max(0, 0.85 * (1 - ph) * dense); p.ell(x, y, r, r * 0.85, ph < 0.3 ? '#bfb8b0' : '#d8d4ce', 0); p.g.restore(); } };
const columnFx = (p, k, t) => { const h = 460 * easeOut(Math.min(1, k * 1.6)); for (let i = 0; i < 9; i++) { const y = 480 - h * i / 8, r = 34 + 50 * (i / 8) + 10 * Math.sin(t * 4 + i);
    p.g.save(); p.g.globalAlpha = 0.8; p.ell(150 + 22 * Math.sin(i * 1.7 + t * 2), y, r * 1.25, r, ['#8a847e', '#a8a098', '#bdb6ae', '#d0ccc6'][Math.min(3, i >> 1)], 0); p.ell(150 + 22 * Math.sin(i * 1.7 + t * 2) - r * 0.3, y - r * 0.25, r * 0.6, r * 0.5, 'rgba(240,236,230,0.6)', 0); p.g.restore(); }
  for (let i = 0; i < 4; i++) p.ell(150 + (i - 1.5) * 34, 470 - 30 * Math.abs(Math.sin(t * 9 + i)), 14, 26, '#ff9a3a', 4); };
const flameFx = (p, t, o = {}) => { const s = o.s ?? 1, w = Math.sin(t * 11), w2 = Math.sin(t * 7 + 1); p.g.save(); p.g.translate(150, 420); p.g.scale(s, s);
  p.poly([[-70, 0], [-82, -90 + 8 * w], [-40, -60], [-30, -180 + 12 * w2], [0, -110], [26, -220 + 10 * w], [44, -100], [78, -150 + 10 * w2], [70, 0]], '#ff7a2a', 7);
  p.poly([[-40, 0], [-44, -60], [-14, -40], [4, -140 + 8 * w], [24, -50], [46, -80], [42, 0]], '#ffd04a', 0);
  if (o.face) { const ch = o.chew ?? 0; p.ell(-18, -64, 9, 12, '#ffffff', 4); p.ell(18, -64, 9, 12, '#ffffff', 4); p.dot(-16, -62, 5); p.dot(20, -62, 5);
    if (o.wink) p.arc(18, -60, 10, 7, 200, 340, 4);
    p.ell(0, -30, 18, 6 + 10 * Math.abs(Math.sin(ch * 6.283)), '#7a1e2c', 4); if (o.coal) p.ell(30, -26, 16, 13, '#1b1512', 4); }
  p.g.restore(); };
const rulerFx = (p, k, label) => { const h = 380 * easeOut(k); p.poly([[120, 60], [180, 60], [180, 60 + h], [120, 60 + h]], '#e8c45a', 6);
  for (let y = 80; y < 60 + h; y += 38) p.stroke([[120, y], [150, y]], 5, INKC);
  if (k > 0.6) K.drawText(p, label, 150, 60 + h + 40, 54, '#ffffff', 'bold', 10); };
const arrowR = (p, label, k = 1) => { p.g.save(); p.g.translate(150 - 40 * (1 - k), 300); p.poly([[-120, -24], [40, -24], [40, -56], [120, 0], [40, 56], [40, 24], [-120, 24]], '#ffe27a', 8); p.g.restore();
  K.drawText(p, label, 150, 210, 46, '#ffffff', 'bold', 10); };
const calFx = (p, year) => { p.poly([[50, 160], [250, 160], [250, 420], [50, 420]], '#f4efe2', 8); p.poly([[50, 160], [250, 160], [250, 220], [50, 220]], '#c0302a', 8);
  for (const x of [100, 200]) p.ell(x, 160, 10, 14, '#5a5e64', 4); K.drawText(p, String(year), 150, 320, 78, INKC, 'bold', 0); };
const counterFx = (p, n) => { p.poly([[24, 240], [276, 240], [276, 360], [24, 360]], '#f4f2ea', 7); K.drawText(p, 'POP. ' + n, 150, 302, 48, '#2f6a4a', 'bold', 0); };
const stampTxt = (p, k, txt, col = '#c0302a', size = 50, w = 290) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.12); const s = 1 + 0.6 * (1 - k); p.g.scale(s, s); p.g.globalAlpha = Math.min(1, k * 2);
  p.g.strokeStyle = col; p.g.lineWidth = 10; p.g.strokeRect(-w / 2, -48, w, 96); K.drawText(p, txt, 0, 4, size, col, 'bold', 0); p.g.restore(); };
const qmark = (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(0.1); K.drawText(p, '?', 0, 0, 200, '#ffe27a', 'bold', 14); p.g.restore(); };
const billFx = (p, rot) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(rot); p.poly([[-70, -34], [70, -34], [70, 34], [-70, 34]], '#8ac08a', 6); p.ell(0, 0, 22, 22, '#5a9a5a', 4); K.drawText(p, '$', 0, 2, 34, '#2f5a2f', 'bold', 0); p.g.restore(); };
const tumbleFx = (p, rot) => { p.g.save(); p.g.translate(150, 380); p.g.rotate(rot); for (let i = 0; i < 7; i++) p.arc(0, 0, 40 + 6 * i, 34 + 5 * i, i * 50, i * 50 + 260, 5, '#8a6a3a'); p.g.restore(); };
const steamFx = (p, t) => { for (let i = 0; i < 5; i++) { const ph = (t * 0.8 + i / 5) % 1; p.g.save(); p.g.globalAlpha = 0.8 * (1 - ph); p.ell(150 + 30 * Math.sin(i * 2 + t * 3), 460 - 380 * ph, 20 + 40 * ph, 18 + 30 * ph, '#f4f6f8', 0); p.g.restore(); }
  if (t % 2 < 1.2) K.drawText(p, 'TSSSS…', 150, 120, 44, '#f4f6f8', 'bold', 8); };
const dotsFx = (p, t) => { for (let i = 0; i < 6; i++) { const ph = (t * 1.4 + i / 6) % 1; p.ell(120 + 60 * Math.sin(i * 1.9), 440 - 160 * ph, 6, 6, i % 2 ? '#ffd04a' : '#ff7a2a', 0); } };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [0.5, 1.05, 3.6], [0.0, 0.7, 0.2], 48, -2), k(F.fogo, [0.7, 1.3, 4.6], [0.1, 0.9, 0.0], 48, 0), k(E, [1.2, 2.2, 8.4], [0.2, 1.7, -0.4], 48, 1)], f,
      { kicks: [[F.fogo, 0.4], [F.terra, 0.9]] });
    case 'H2': return camFromKeys([k(s.a, [-1.4, 2.4, 10.5], [0.4, 2.0, -2.5], 50), k(E, [-1.0, 2.3, 9.6], [0.4, 2.0, -2.5], 50)], f, { kicks: [[F.mil, 0.4]] });
    case 'A1': return camFromKeys([k(s.a, [DX + 0.2, 1.7, 5.8], [DX - 0.55, 1.1, -1.0], 48), k(E, [DX + 0.1, 1.6, 5.2], [DX - 0.6, 1.1, -1.0], 46)], f, { kicks: [[F.queimaram, 0.5], [F.lixo, 0.4]] });
    case 'A2': return camFromKeys([k(s.a, [MX - 3.6, 12.4, 6.0], [MX - 4.4, 11.4, -1], 48), k(F.desceu - 2, [MX - 3.7, 12.0, 6.2], [MX - 4.4, 10.8, -1], 48), k(E, [MX - 3.2, 9.4, 7.2], [MX - 4.0, 8.2, -1], 48)], f,
      { kicks: [[F.desceu, 0.5]] });
    case 'A3': return camFromKeys([k(s.a, [MX - 0.3, 6.4, 14.0], [MX - 0.3, 6.0, -1], 50), k(E, [MX - 0.2, 6.3, 13.2], [MX - 0.2, 6.0, -1], 50)], f, { kicks: [[F.corredores, 0.4], [F.carvão, 0.4]] });
    case 'A4': return camFromKeys([k(s.a, [MX + 1.0, 5.9, 3.6], [MX + 1.0, 5.6, -1], 44), k(F.comida - 4, [MX + 1.0, 5.85, 3.2], [MX + 1.0, 5.6, -1], 42), k(E, [MX + 1.0, 5.8, 2.6], [MX + 1.0, 5.6, -1], 38)], f,
      { kicks: [[F.combustível, 0.5], [F.comida, 0.7]] });
    case 'B1': return camFromKeys([k(s.a, [MX + 0.8, 6.6, 14.6], [MX + 0.8, 6.2, -1], 50), k(E, [MX + 0.9, 6.5, 13.8], [MX + 0.9, 6.1, -1], 50)], f, { kicks: [[F.noventa, 0.5]] });
    case 'B2': return camFromKeys([k(s.a, [MX + 1.6, 6.2, 5.6], [MX + 1.6, 6.0, -1], 46), k(E, [MX + 2.4, 6.2, 5.2], [MX + 2.4, 6.0, -1], 46)], f, { kicks: [[F.vinte, 0.5]] });
    case 'C1': return camFromKeys([k(s.a, [2.4, 1.8, 6.4], [2.4, 1.0, -0.6], 48), k(E, [2.4, 1.75, 5.8], [2.4, 1.0, -0.6], 46)], f, { kicks: [[F.apagar, 0.5]] });
    case 'C2': return camFromKeys([k(s.a, [OX + 0.4, 1.85, 3.4], [OX + 0.4, 1.55, -1.2], 46), k(E, [OX + 0.4, 1.85, 3.0], [OX + 0.4, 1.6, -1.2], 44)], f, { kicks: [[F.três, 0.5], [F.dólares, 0.3]] });
    case 'C2b': return camFromKeys([k(s.a, [OX - 0.2, 1.9, 4.0], [OX - 0.4, 1.8, -1.6], 46), k(E, [OX - 0.25, 1.9, 3.6], [OX - 0.4, 1.8, -1.6], 44)], f, {});
    case 'C3': return camFromKeys([k(s.a, [OX + 0.4, 1.75, 3.9], [OX + 0.4, 1.5, -1.0], 46), k(E, [OX + 0.4, 1.75, 3.5], [OX + 0.4, 1.55, -1.0], 44)], f, { kicks: [[F.resultado, 0.7]] });
    case 'D1': return camFromKeys([k(s.a, [-1.4, 2.1, 9.4], [0.6, 1.4, -1.2], 50), k(E, [-1.2, 2.0, 8.8], [0.6, 1.4, -1.2], 50)], f, {});
    case 'D1b': return camFromKeys([k(s.a, [-2.4, 1.6, 6.8], [-3.1, 1.25, 2.3], 46), k(E, [-2.45, 1.6, 6.2], [-3.1, 1.25, 2.3], 44)], f, { kicks: [[F.mil2, 0.4], [F.oitenta, 0.3]] });
    case 'D1c': return camFromKeys([k(s.a, [-1.9, 1.8, 7.4], [-2.6, 1.3, 1.6], 48), k(E, [-1.8, 1.85, 7.8], [-2.4, 1.3, 1.4], 48)], f, { kicks: [[F.cinco, 0.7]] });
    case 'D2': return camFromKeys([k(s.a, [2.2, 1.8, 6.8], [2.2, 1.35, -2.6], 48), k(E, [2.2, 1.75, 6.0], [2.2, 1.4, -2.6], 46)], f, { kicks: [[F.pessoas, 0.4], [F.queimando, 0.4]] });
    case 'E1': return camFromKeys([k(s.a, [3.4, 1.75, 4.4], [2.4, 1.5, -3.0], 46), k(E, [3.2, 1.75, 3.9], [2.3, 1.55, -3.0], 44)], f, { kicks: [[F.desapropriou, 0.6]] });
    case 'E1b': return camFromKeys([k(s.a, [2.2, 1.7, 4.6], [2.0, 1.5, -2.6], 48), k(E, [2.2, 1.7, 4.2], [2.0, 1.5, -2.6], 46)], f, { kicks: [[F.resistiu, 0.6]] });
    case 'E2': return camFromKeys([k(s.a, [1.6, 1.75, -0.6], [1.6, 1.65, -2.6], 40), k(E, [1.6, 1.75, -0.9], [1.6, 1.68, -2.6], 38)], f, { kicks: [[F.casa, 0.5]] });
    case 'F1': return camFromKeys([k(s.a, [DX + 0.4, 1.6, 4.0], [DX - 0.9, 1.2, -1.4], 46), k(E, [DX + 0.0, 1.5, 3.0], [DX - 0.9, 1.2, -1.4], 42)], f, { kicks: [[F.lixo2, 0.6]] });
    case 'F2': return camFromKeys([k(s.a, [0.4, 1.0, 4.2], [0.3, 0.8, 0.6], 46), k(F.pés - 4, [0.4, 0.9, 3.6], [0.3, 0.7, 0.6], 44), k(E, [0.35, 0.8, 2.8], [0.3, 0.6, 0.6], 40)], f, { kicks: [[F.pés, 0.9]] });
    default: return camFromKeys([k(s.a, [1.2, 2.0, 7.6], [0.2, 1.5, -0.3], 48), k(F.quê - 6, [0.8, 1.4, 5.0], [0.1, 1.0, 0.1], 48), k(FRAMES + 5, [0.5, 1.1, 3.8], [0.0, 0.75, 0.2], 48, -2)], f,
      { kicks: [[F.assim, 0.5], [F.quê, 0.6]] });
  }
};

const LIGHT = { A1: 'dump', F1: 'dump', A2: 'mine', A3: 'mine', A4: 'mine', B1: 'mine', B2: 'mine', C2: 'office', C2b: 'office', C3: 'office' };
const DOF = { H1: 7, H2: 3, A1: 6, A2: 4, A3: 2, A4: 8, B1: 2, B2: 5, C1: 5, C2: 6, C2b: 7, C3: 7, D1: 3, D1b: 7, D1c: 5, D2: 5, E1: 6, E1b: 6, E2: 9, F1: 7, F2: 8, Z1: 6 };
const CENTER = { A1: [DX, 0], F1: [DX, 0], A2: [MX, 0], A3: [MX, 0], A4: [MX, 0], B1: [MX, 0], B2: [MX, 0], C2: [OX, 0], C2b: [OX, 0], C3: [OX, 0] };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  applyLight(LIGHTS[LIGHT[id] || 'town'], CENTER[id] || [1, 0]);
  worldAt(f, { t, glow: id === 'H1' || id === 'F2' || id === 'Z1' ? 1 : 0.65 });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = 0; post.vignette = ['A2', 'A3', 'A4', 'B1', 'B2'].includes(id) ? 0.3 : 0.2;
  beginCards(); cast(f, s, t); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const smokes = (t, list, s = 0.9) => list.forEach(([x, z, sc], i) => fx('sm' + i, x, 0.9 * (sc ?? s) + 0.5, z, sc ?? s, `sm|${q(t + i * 0.7, 10)}`, (p) => smokeFx(p, q(t + i * 0.7, 10))));
const STREET_SMOKE = [[-0.2, 0.3, 0.9], [2.6, -0.8, 0.8], [-3.4, 0.9, 0.8], [5.5, 0.4, 0.9]];
const walker = (f, t, x, o = {}) => { const hf = hotFeet(t); card('bob', K.TOWN(1), x, o.z ?? 0.9, alive(f, 3, { expr: o.expr || 'frantic', look: o.look ?? 0.3, legs: o.calm ? walkLegs(t).legs : hf.legs, arms: o.arms || [{ a: 120 + 20 * Math.sin(t * 14), e: 40 }, { a: 120 - 20 * Math.sin(t * 14), e: 40 }] }), { y: o.calm ? 0 : hf.bob }); };
const flamesInTunnels = (f, t, k, x1max = 1) => { let i = 0;
  for (const [y, x0, x1] of MINE.tunnels) { const xe = lerp(x0, x0 + (x1 - x0) * x1max, k); for (let x = x0 + 0.5; x < xe; x += 1.5) { fx('ft' + i, MX + x, y + 0.45, -0.9, 0.3, `fl|${q(t + i * 0.37, 12)}`, (p) => flameFx(p, q(t + i * 0.37, 12))); i++; } } };
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: rua rachada soltando fumaça; o morador pula; coluna de fumaça em "terra" ----------
  if (id === 'H1') { walker(f, t, lerp(-0.25, 0.9, seg(f, 0, s.b)), { expr: 'frantic', look: 0.4 }); smokes(t, STREET_SMOKE);
    if (f >= F.terra - 6) { const k = seg(f, F.terra - 6, F.terra + 20); fx('col', 0.1, 2.4, -0.4, 1.7, `col|${q(k, 14)}|${q(t, 10)}`, (p) => columnFx(p, k, q(t, 10))); } }
  // ---------- H2: a cidade inteira fumegando, desde 1962 ----------
  if (id === 'H2') { smokes(t, [...STREET_SMOKE, [-6.0, -1.8, 1.4], [7.2, -1.0, 1.3], [0.2, -0.4, 1.8]]); walker(f, t, 0.9, { expr: 'frantic', look: -0.3 }); }
  // ---------- A1: queimaram o lixo do aterro ----------
  if (id === 'A1') { const lit = f >= F.queimaram - 2, big = seg(f, F.queimaram, F.aterro + 10);
    card('fm', K.FIREMAN(0), DX + 0.05, 0.3, alive(f, 11, { expr: lit ? 'proud' : 'grin', look: -0.6, prop: { kind: 'torch', side: 1 }, arms: [{ a: 8, e: 6 }, { a: lit ? 120 : 60, e: 30, front: true }] }), { flip: true });
    if (lit) { fx('fl0', DX - 1.2, 1.4, -0.4, 0.5 + 0.6 * big, `fl|${q(t, 12)}`, (p) => flameFx(p, q(t, 12))); fx('fl1', DX - 0.3, 0.9, -0.6, 0.3 + 0.4 * big, `fl|${q(t + 0.4, 12)}`, (p) => flameFx(p, q(t + 0.4, 12)));
      fx('sm', DX - 1.0, 2.8, -1.2, 1.1, `sm|${q(t, 10)}`, (p) => smokeFx(p, q(t, 10), big)); } }
  // ---------- A2: uma das teorias — o fogo desceu pela mina ----------
  if (id === 'A2') { const d = easeIn(seg(f, F.desceu - 4, F.mina + 6)), y = lerp(12.6, 7.9, d);
    fx('fl', MX + MINE.shaftX, y, -0.6, 0.45, `fl|${q(t, 12)}`, (p) => flameFx(p, q(t, 12), { face: d > 0.05 && d < 1, chew: 0 }));
    fx('top', MX + MINE.shaftX, 13.2, -2.0, 0.6, `fl|${q(t + 0.5, 12)}`, (p) => flameFx(p, q(t + 0.5, 12)));
    if (d > 0.05) { const k = seg(f, F.desceu - 4, F.desceu + 14); fx('arr', MX + MINE.shaftX + 1.1, 10.6, -0.5, 0.55, `arr|${q(k, 8)}`, (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(Math.PI / 2); p.g.translate(-150, -300); arrowR(p, '', k); p.g.restore(); }); } }
  // ---------- A3: a mina tem corredores de carvão ----------
  if (id === 'A3') flamesInTunnels(f, t, seg(f, F.corredores - 6, s.b), 1);
  // ---------- A4: carvão é combustível — o fogo tem comida garantida ----------
  if (id === 'A4') { const eat = f >= F.comida - 3, w = f >= F.garantida - 2;
    fx('chef', MX + 1.0, 5.85, -0.7, 0.8, `ch|${eat ? 1 : 0}|${w ? 1 : 0}|${q(t, 12)}`, (p) => flameFx(p, q(t, 12), { face: true, chew: eat ? q(t * 2.6, 12) % 1 : 0, coal: eat && !w, wink: w }));
    fx('dots', MX + 1.0, 6.4, -0.6, 0.6, `dt|${q(t, 12)}`, (p) => dotsFx(p, q(t, 12))); flamesInTunnels(f, t, 1, 0.3); }
  // ---------- B1: hoje: uns 90 metros de fundo ----------
  if (id === 'B1') { flamesInTunnels(f, t, 1, 1); const k = seg(f, F.noventa - 6, F.metros + 6);
    fx('rul', MX + 4.0, 7.3, -0.6, 4.0, `rul|${q(k, 14)}`, (p) => rulerFx(p, k, '90 M')); }
  // ---------- B2: avança uns 20 metros por ano ----------
  if (id === 'B2') { const k = seg(f, s.a, s.b), xf = lerp(0.4, 4.4, easeOut(k));
    for (let i = 0; i < 4; i++) { const x = xf - i * 1.0; fx('fa' + i, MX + x, 5.75, -0.8, 0.62 - 0.08 * i, `fl|${q(t + i * 0.3, 12)}`, (p) => flameFx(p, q(t + i * 0.3, 12), { face: i === 0, chew: q(t * 2, 12) % 1 })); }
    if (f >= F.vinte - 4) { const g = spring(seg(f, F.vinte - 4, F.vinte + 6), 8, 4); fx('arr', MX + 2.2, 7.15, -0.5, 0.55 * g, 'arr20', (p) => arrowR(p, '20 M/ANO')); } }
  // ---------- C1: o governo tentou apagar (mangueira na rachadura) ----------
  if (id === 'C1') { for (let i = 0; i < 2; i++) card('fm' + i, K.FIREMAN(i), 1.6 + i * 1.6, 0.4 + 0.3 * i, alive(f, 12 + i, { expr: f >= F.apagar ? 'sheepish' : 'stern', look: i ? -0.5 : 0.5, prop: { kind: 'hose', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 80, e: 20, front: true }] }), { flip: !!i });
    card('of', K.OFFICIAL, 4.2, -0.9, alive(f, 14, { expr: f >= F.apagar ? 'nervous' : 'proud', look: -0.5, arms: [{ a: 8, e: 6 }, { a: 30, e: 110, front: true }] }), { flip: true });
    fx('st', 2.6, 1.6, -0.6, 1.0, `st|${q(t, 10)}`, (p) => steamFx(p, q(t, 10))); }
  // ---------- C2: gastou US$ 3,3 milhões ----------
  if (id === 'C2') { const fly = f >= F.três - 2;
    card('of', K.OFFICIAL, OX + 0.4, -1.5, alive(f, 14, { expr: fly ? 'shock' : 'proud', look: 0, prop: { kind: 'bills', side: 1 }, arms: [{ a: 8, e: 6 }, { a: fly ? 140 : 60, e: 40, front: true }] }));
    if (fly) for (let i = 0; i < 7; i++) { const a = F.três - 2 + i * 4; if (f < a) continue; const k = seg(f, a, a + 26), x = OX + 0.4 + (i - 3) * 0.35 * k, y = 1.6 + 1.6 * Math.sin(Math.PI * Math.min(1, k * 0.8)) - 0.6 * k;
      fx('b' + i, x, y, -0.4, 0.28, `bill|${i}`, (p) => billFx(p, i * 0.7), k * 4 + i); } }
  // ---------- C2b: …em 16 anos (calendário) ----------
  if (id === 'C2b') { const yr = Math.min(1978, 1962 + Math.floor(seg(f, s.a, F.sem - 6) * 16));
    card('of', K.OFFICIAL, OX + 0.4, -1.5, alive(f, 14, { expr: 'tired', look: -0.6, arms: [{ a: 8, e: 6 }, { a: 140, e: 150 }] }));
    fx('cal', OX - 0.9, 2.0, -2.3, 0.55, `cal|${yr}`, (p) => calFx(p, yr), 0.04 * Math.sin(t * 9)); }
  // ---------- C3: SEM RESULTADO ----------
  if (id === 'C3') { card('of', K.OFFICIAL, OX + 0.4, -1.5, alive(f, 14, { expr: 'pained', look: 0, arms: [{ a: 8, e: 6 }, { a: 140, e: 150 }] }));
    const k = seg(f, F.resultado - 3, F.resultado + 5); if (f >= F.resultado - 3) fx('stp', OX + 0.4, 2.15, -0.6, 0.5, `stp|${q(k, 10)}`, (p) => stampTxt(p, k, 'SEM RESULTADO', '#c0302a', 30, 280)); }
  // ---------- D1: a cidade esvaziou (moradores vão embora) ----------
  if (id === 'D1') { smokes(t, STREET_SMOKE, 0.7);
    for (let i = 0; i < 3; i++) { const wl = walkLegs(t + i * 0.3, 1.8, 0.4), x = lerp(-0.6 + i * 1.3, 4.6 + i * 1.3, seg(f, s.a, s.b + 30));
      card('lv' + i, K.TOWN(2 + i), x, 0.6 - 0.4 * i, alive(f, 30 + i, { expr: 'sheepish', look: 0.6, prop: { kind: 'suitcase', side: 1 }, legs: wl.legs }), { y: wl.bob }); } }
  // ---------- D1b: de mil moradores em 1980… ----------
  if (id === 'D1b') { const k = seg(f, F.oitenta + 4, s.b), pop = Math.round(lerp(1000, 5, easeIn(k)));
    fx('cnt', -3.1, 0.62, 2.65, 0.55, `cnt|${f < F.mil3 ? 1000 : pop}`, (p) => counterFx(p, f < F.mil3 ? '1.000' : pop.toLocaleString('pt-BR')), 0.03 * Math.sin(t * 2.2));
    smokes(t, [[-4.6, 0.6, 0.6], [-1.6, 1.4, 0.6]]); }
  // ---------- D1c: …para cinco em 2020 ----------
  if (id === 'D1c') { const g = spring(seg(f, F.cinco - 2, F.cinco + 8), 8, 4);
    fx('cnt', -3.1, 0.62, 2.65, 0.55 * (0.8 + 0.2 * g), 'cnt|5', (p) => counterFx(p, '5'));
    const tw = seg(f, s.a, s.b); fx('tw', lerp(-6.5, 1.5, tw), 0.45, 1.2, 0.35, `tw|${q(tw * 12, 10)}`, (p) => tumbleFx(p, q(tw * 12, 10)));
    smokes(t, [[-4.6, 0.6, 0.6], [-1.0, 0.2, 0.7]]); }
  // ---------- D2: por que cinco pessoas ficaram numa cidade queimando? ----------
  if (id === 'D2') { card('gr', K.GRANNY, 2.2, -2.9, alive(f, 40, { expr: 'proud', look: 0.2, prop: { kind: 'mug', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 40, e: 110, front: true }] }), { y: 0.25 });
    for (let i = 0; i < 4; i++) card('st' + i, K.TOWN(5 + i), 2.2 + [-1.6, -0.8, 0.8, 1.6][i], -1.7 + 0.2 * (i % 2), alive(f, 41 + i, { expr: ['stubborn', 'deadpan', 'smile', 'stubborn'][i], look: [0.4, 0.2, -0.2, -0.4][i] }), { res: 'mid' });
    smokes(t, [[0.0, -0.6, 0.8], [4.4, -0.4, 0.8]]);
    if (f >= F.pessoas - 2) { const g = spring(seg(f, F.pessoas - 2, F.pessoas + 8), 8, 4); fx('q', 2.2, 2.9, -1.4, 0.5 * g, 'q', qmark, 0.06 * Math.sin(t * 4)); } }
  // ---------- E1: o estado desapropriou as casas ----------
  if (id === 'E1') { const ent = easeOut(seg(f, s.a, F.estado + 4)), wl = ent < 1 ? walkLegs(t, 2.0, 0.4) : { legs: {}, bob: 0 };
    card('of', K.OFFICIAL, lerp(4.8, 3.2, ent), -2.0, alive(f, 14, { expr: 'stern', look: -0.6, prop: { kind: 'lawpaper', side: 1 }, legs: wl.legs, arms: [{ a: 8, e: 6 }, { a: 70, e: 60, front: true }] }), { y: wl.bob, flip: true });
    card('gr', K.GRANNY, 1.6, -2.9, alive(f, 40, { expr: f >= F.desapropriou ? 'shock' : 'smile', look: 0.6 }), { y: 0.25 });
    if (f >= F.desapropriou - 2) { const k = seg(f, F.desapropriou - 2, F.desapropriou + 6); fx('stp', 2.3, 2.3, -2.0, 0.85, `stp|${q(k, 10)}`, (p) => stampTxt(p, k, 'DESAPROPRIADA', '#c0302a', 34, 280)); } }
  // ---------- E1b: e uma parte dos moradores resistiu ----------
  if (id === 'E1b') { const r = f >= F.resistiu - 3;
    card('gr', K.GRANNY, 1.6, -2.9, alive(f, 40, { expr: r ? 'stubborn' : 'stern', look: 0.5, arms: r ? [{ a: 30, e: 140, front: true }, { a: 30, e: 140, front: true }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { y: 0.25 });
    card('st0', K.TOWN(5), 0.6, -2.2, alive(f, 41, { expr: 'stubborn', look: 0.5, arms: [{ a: 30, e: 140, front: true }, { a: 30, e: 140, front: true }] }));
    card('of', K.OFFICIAL, 3.2, -2.0, alive(f, 14, { expr: r ? 'nervous' : 'stern', look: -0.6, prop: { kind: 'lawpaper', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 70, e: 60, front: true }] }), { flip: true }); }
  // ---------- E2: não queriam sair de casa ----------
  if (id === 'E2') { card('gr', K.GRANNY, 1.6, -2.9, alive(f, 40, { expr: f >= F.casa - 2 ? 'proud' : 'stubborn', look: 0, prop: { kind: 'mug', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 40, e: 110, front: true }] }), { y: 0.25 });
    fx('st', 1.85, 2.05, -2.7, 0.28, `st|${q(t, 10)}`, (p) => smokeFx(p, q(t, 10), 0.5)); }
  // ---------- F1: resumo — a cidade começou com um lixo ----------
  if (id === 'F1') { const l = f >= F.lixo2 - 3;
    card('fm', K.FIREMAN(0), DX - 0.25, 0.3, alive(f, 11, { expr: l ? 'sheepish' : 'grin', look: -0.6, prop: { kind: 'torch', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 60, e: 30, front: true }] }), { flip: true });
    fx('fl0', DX - 1.2, 1.4, -0.4, 0.5, `fl|${q(t, 12)}`, (p) => flameFx(p, q(t, 12), { face: l, chew: q(t * 2, 12) % 1 })); }
  // ---------- F2: e ficou com o fogo debaixo dos pés ----------
  if (id === 'F2') { walker(f, t, 0.3, { z: 0.6, expr: f >= F.pés - 3 ? 'shock' : 'frantic', look: 0.5 });
    if (f >= F.debaixo - 4) for (let i = 0; i < 2; i++) fx('pf' + i, 0.18 + 0.26 * i, 0.12, 0.75, 0.16, `fl|${q(t + i * 0.5, 12)}`, (p) => flameFx(p, q(t + i * 0.5, 12)));
    smokes(t, [[-0.4, 0.1, 0.7], [1.2, -0.3, 0.6]]); }
  // ---------- Z1: você moraria numa cidade assim? (laço com o quadro 0) ----------
  if (id === 'Z1') { const lk = f >= F.assim - 3; walker(f, t, lerp(-0.4, 0.4, seg(f, s.a, s.b)), { expr: lk ? 'think' : 'frantic', look: lk ? 0 : 0.4 }); smokes(t, STREET_SMOKE);
    if (f >= F.quê - 3) { const g = spring(seg(f, F.quê - 3, F.quê + 6), 8, 4); fx('q', 0.85, 2.3, 1.0, 0.4 * g, 'q', qmark, 0.06 * Math.sin(t * 4)); } }
};
