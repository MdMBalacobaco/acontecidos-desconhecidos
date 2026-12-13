// story.js — EP16 "O gato prefeito" (Stubbs, Talkeetna, Alasca; ≈40 s).
// Virality: quadro 0 já em movimento — o gato pulando para a mesa da prefeitura, faixa de PREFEITO; antes de 3 s ele bate a pata no
// carimbo e estoura APROVADO. Retenção: o "como" (lenda do voto) só aparece em C1; re-gancho em C1/C2 (≈ 61 %, "aqui vai o detalhe":
// a cidade nem tem prefeito); final em laço (Z1 volta à mesma mesa do quadro 0).
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, STORE, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1188;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['você'], ['reclama'], ['prefeito'], ['uma'], ['alasca'], ['gato'], ['cargo'], ['e'], ['vinte'], ['anos'], ['talkeetna'], ['novecentos'], ['montanhas'], ['o', 'o_g'], ['stubbs'],
    ['lojinha'], ['os'], ['turistas'], ['longe'], ['prefeito', 'prefeito2'], ['a', 'a_c'], ['campanha'], ['base'], ['pata'], ['ele', 'ele_n'], ['discurso'], ['orçamento'], ['prometia'], ['mesmo'],
    ['ninguém'], ['tirava'], ['cadeira'], ['diz'], ['lenda'], ['voto'], ['mas'], ['detalhe'], ['talkeetna', 'talk2'], ['nem'], ['prefeito', 'prefeito3'], ['o', 'o_c'], ['nunca'], ['existiu'],
    ['o', 'o_t'], ['título'], ['honra'], ['ou'], ['vinte', 'vinte2'], ['único'], ['gato', 'gato_f'], ['você', 'você2'], ['votaria'], ['gato', 'gato_z'], ['prefeito', 'prefeito4'], ['conta']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.uma - 2], ['H3', F.e - 2], ['A1', F.talkeetna - 2], ['A2', F.o_g - 2], ['A3', F.os - 2], ['A4', F.a_c - 2], ['B1', F.ele_n - 2], ['B2', F.mesmo - 2],
    ['C1', F.diz - 2], ['C1b', F.mas - 2], ['C2', F.talk2 - 2], ['C3', F.o_t - 2], ['D1', F.ou - 2], ['Z1', F.você2 - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1, INKC = '#241726';
const OX = 200;
const FUR = K.CAT_FURS[0];

// ---------------- cartões ----------------
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.skin}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const catCard = (id, x, y, z, s, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [600, 1000] : [360, 600];
  placeCard({ id, x, z, y, s, roll: extra.roll || 0, w, h, blob: extra.blob ?? false, flip: extra.flip,
    key: `cat|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 12) : v))}`, draw: (g) => K.cat(new K.Pen(g), FUR, opts) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.8 * Math.sin(f / 30 * 1.4 + seed), headTilt: (o.headTilt || 0) + 3 * Math.sin(f / 30 * 1.1 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.15 * Math.sin(f / 30 * 0.7 + seed) });
const catAlive = (f, o = {}) => ({ pose: 'sit', ...o, tail: q(f / 30 * 0.8, 10) % 1, blink: o.blink ?? (blinkAt(f, 7) >= 1 ? 1 : 0), look: (o.look || 0) + 0.3 * Math.sin(f / 30 * 0.9) });
const fx = (id, cx, cy, cz, s, key, draw, roll = 0) => placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const walkLegs = (t, sp = 1.8, amp = 0.35) => { const w = Math.sin(t * sp * 6.283); return { legs: { l: Math.max(0, w) * amp, r: Math.max(0, -w) * amp }, bob: 0.025 * Math.abs(w) }; };

// ---------------- desenhos de efeito (300x500) ----------------
const sashFx = (p) => { p.g.save(); p.g.translate(150, 250); p.g.rotate(-0.75); p.poly([[-200, -26], [200, -26], [200, 26], [-200, 26]], '#c0302a', 6); p.poly([[-200, -8], [200, -8], [200, 8], [-200, 8]], '#f4efe2', 0);
  K.drawText(p, 'PREFEITO', 0, 4, 30, '#e8c45a', 'bold', 6); p.g.restore(); };
const stampTxt = (p, k, txt, col = '#c0302a', size = 50, w = 290) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.12); const s = 1 + 0.6 * (1 - k); p.g.scale(s, s); p.g.globalAlpha = Math.min(1, k * 2);
  p.g.strokeStyle = col; p.g.lineWidth = 10; p.g.strokeRect(-w / 2, -48, w, 96); K.drawText(p, txt, 0, 4, size, col, 'bold', 0); p.g.restore(); };
const paperFx = (p) => { p.poly([[50, 150], [250, 150], [250, 440], [50, 440]], '#f4efe2', 7); for (let y = 200; y < 420; y += 34) p.stroke([[80, y], [220, y]], 5, '#c8c0b0'); };
const calFx = (p, year) => { p.poly([[50, 160], [250, 160], [250, 420], [50, 420]], '#f4efe2', 8); p.poly([[50, 160], [250, 160], [250, 220], [50, 220]], '#c0302a', 8);
  for (const x of [100, 200]) p.ell(x, 160, 10, 14, '#5a5e64', 4); K.drawText(p, String(year), 150, 320, 72, INKC, 'bold', 0); };
const counterFx = (p, txt) => { p.poly([[14, 240], [286, 240], [286, 360], [14, 360]], '#f4f2ea', 7); K.drawText(p, txt, 150, 302, 44, '#2f5a3a', 'bold', 0); };
const tagFx = (p, txt) => { p.stroke([[150, 120], [150, 220]], 6, INKC); p.ell(150, 300, 120, 74, '#e8c45a', 8); K.drawText(p, txt, 150, 304, 48, INKC, 'bold', 0); };
const qmark = (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(0.1); K.drawText(p, '?', 0, 0, 200, '#ffe27a', 'bold', 14); p.g.restore(); };
const pawFx = (p, col = '#c0302a') => { p.ell(150, 330, 56, 46, col, 0); for (const [dx, dy] of [[-58, -48], [-20, -78], [20, -78], [58, -48]]) p.ell(150 + dx, 330 + dy, 20, 24, col, 0); };
const posterFx = (p, n, t) => { p.poly([[30, 60], [270, 60], [270, 470], [30, 470]], '#f4efe2', 8); K.drawText(p, 'VOTE', 150, 130, 64, '#2f4a8a', 'bold', 0); K.drawText(p, 'NO GATO', 150, 200, 50, '#c0302a', 'bold', 0);
  for (let i = 0; i < n; i++) { const [x, y] = [[90, 300], [200, 280], [120, 400], [215, 390]][i]; p.g.save(); p.g.translate(x, y); p.g.scale(0.55, 0.55); p.g.rotate(0.2 * Math.sin(i * 2)); p.g.translate(-150, -330); pawFx(p, '#b8602a'); p.g.restore(); } };
const xCard = (p, txt, k) => { p.poly([[10, 230], [290, 230], [290, 330], [10, 330]], '#f4efe2', 7); K.drawText(p, txt, 128, 282, 40, INKC, 'bold', 0);
  if (k > 0) { p.g.save(); p.g.globalAlpha = Math.min(1, k * 2); p.stroke([[238, 252], [280, 310]], 14, '#c0302a'); p.stroke([[280, 252], [238, 310]], 14, '#c0302a'); p.g.restore(); } };
const ballotFx = (p) => { p.poly([[50, 250], [250, 250], [250, 460], [50, 460]], '#5d7aa8', 8); p.poly([[50, 250], [250, 250], [230, 220], [70, 220]], '#3a5a88', 8); p.stroke([[100, 235], [200, 235]], 10, INKC);
  K.drawText(p, 'VOTOS', 150, 360, 44, '#f4efe2', 'bold', 0); };
const voteFx = (p) => { p.poly([[90, 200], [210, 200], [210, 360], [90, 360]], '#f4efe2', 6); p.stroke([[110, 250], [140, 290], [190, 220]], 10, '#2f6a4a'); };
const medalFx = (p) => { p.poly([[110, 60], [150, 200], [190, 60]], '#c0302a', 6); p.ell(150, 280, 90, 90, '#e8b53a', 9); p.ell(150, 280, 66, 66, '#f4d06a', 0); K.drawText(p, 'HONRA', 150, 286, 34, INKC, 'bold', 0); };
const confettiFx = (p, t) => { const cols = ['#c0302a', '#e8c45a', '#2f6a9a', '#5aa05a', '#f4efe2']; for (let i = 0; i < 26; i++) { const ph = (t * 0.5 + rnd(i, 1)) % 1;
    p.g.save(); p.g.translate(20 + rnd(i, 2) * 260, 20 + ph * 460); p.g.rotate(t * 4 + i); p.poly([[-9, -5], [9, -5], [9, 5], [-9, 5]], cols[i % 5], 0); p.g.restore(); } };
const heartsFx = (p, t) => { for (let i = 0; i < 4; i++) { const ph = (t * 0.7 + i / 4) % 1; p.g.save(); p.g.globalAlpha = 1 - ph; p.g.translate(110 + 80 * Math.sin(i * 2.2), 440 - 360 * ph); K.drawText(p, '♥', 0, 0, 48, '#e86e8a', 'bold', 4); p.g.restore(); } };

// ---------------- câmeras ----------------
const DESK = [OX + 0.4, 1.06, -0.75];
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b, [dx, dy, dz] = DESK;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [dx + 0.35, dy + 0.75, 2.0], [dx, dy + 0.6, dz], 44, -2), k(F.prefeito, [dx + 0.1, dy + 0.7, 1.7], [dx, dy + 0.6, dz], 42, 0), k(E, [dx - 0.2, dy + 0.75, 1.9], [dx, dy + 0.6, dz], 42, 1)], f,
      { kicks: [[12, 0.7], [F.reclama, 0.5]] });
    case 'H2': return camFromKeys([k(s.a, [2.6, 2.4, 8.5], [1.0, 1.6, -3.4], 48), k(E, [1.8, 1.5, 3.2], [1.3, 1.0, -3.3], 44)], f, { kicks: [[F.alasca, 0.4], [F.gato, 0.5]] });
    case 'H3': return camFromKeys([k(s.a, [1.0, 1.4, 1.6], [1.35, 1.1, -3.3], 44), k(E, [1.1, 1.35, 1.1], [1.35, 1.1, -3.3], 40)], f, { kicks: [[F.vinte, 0.6]] });
    case 'A1': return camFromKeys([k(s.a, [-12, 3.4, 12], [-2, 3.8, -20], 50), k(E, [-9, 3.0, 11], [0, 4.4, -24], 50)], f, { kicks: [[F.novecentos, 0.4]] });
    case 'A2': return camFromKeys([k(s.a, [1.55, 1.3, -0.4], [1.4, 1.05, -3.3], 42), k(E, [1.45, 1.25, -1.1], [1.4, 1.05, -3.3], 40)], f, { kicks: [[F.stubbs, 0.6], [F.lojinha, 0.3]] });
    case 'A3': return camFromKeys([k(s.a, [2.4, 1.6, 4.4], [0.7, 1.1, -2.2], 46), k(E, [2.0, 1.5, 3.6], [0.7, 1.1, -2.2], 44)], f, { kicks: [[F.turistas, 0.4], [F.prefeito2, 0.4]] });
    case 'A4': return camFromKeys([k(s.a, [-0.8, 1.6, 2.6], [-1.6, 1.5, -3.4], 44), k(F.pata - 4, [-0.9, 1.5, 2.0], [-1.6, 1.4, -3.4], 42), k(E, [-0.9, 1.35, 1.2], [-1.4, 1.2, -3.4], 36)], f,
      { kicks: [[F.base, 0.4], [F.pata, 0.9]] });
    case 'B1': return camFromKeys([k(s.a, [OX + 0.3, 1.8, 3.0], [OX + 0.3, 1.65, -1.0], 46), k(E, [OX + 0.3, 1.75, 2.6], [OX + 0.3, 1.65, -1.0], 44)], f, { kicks: [[F.discurso, 0.4], [F.orçamento, 0.4], [F.prometia, 0.4]] });
    case 'B2': return camFromKeys([k(s.a, [OX + 1.4, 1.9, 3.6], [OX + 1.0, 1.4, -0.8], 46), k(E, [OX + 1.3, 1.85, 3.1], [OX + 1.0, 1.4, -0.8], 44)], f, { kicks: [[F.tirava, 0.5], [F.cadeira, 0.4]] });
    case 'C1': return camFromKeys([k(s.a, [OX - 1.6, 1.8, 2.6], [OX - 1.0, 1.4, -1.2], 46), k(E, [OX - 1.5, 1.7, 2.0], [OX - 1.0, 1.35, -1.2], 44)], f, { kicks: [[F.voto, 0.5]] });
    case 'C1b': return camFromKeys([k(s.a, [dx, dy + 0.7, 2.4], [dx, dy + 0.55, dz], 44), k(E, [dx, dy + 0.62, 1.2], [dx, dy + 0.5, dz], 36)], f, { kicks: [[F.detalhe, 0.7]] });
    case 'C2': return camFromKeys([k(s.a, [OX + 0.4, 1.0, 2.0], [OX + 0.4, 0.75, -0.2], 44), k(F.o_c - 2, [OX + 0.4, 0.95, 1.6], [OX + 0.4, 0.75, -0.2], 42), k(E, [OX + 0.6, 1.4, 3.0], [OX + 0.4, 1.0, -0.4], 46)], f,
      { kicks: [[F.nem, 0.6], [F.nunca, 0.4], [F.existiu, 0.5]] });
    case 'C3': return camFromKeys([k(s.a, [dx + 0.5, dy + 0.8, 2.3], [dx, dy + 0.6, dz], 44), k(E, [dx + 0.3, dy + 0.75, 1.8], [dx, dy + 0.6, dz], 42)], f, { kicks: [[F.honra, 0.6]] });
    case 'D1': return camFromKeys([k(s.a, [1.4, 1.8, 4.4], [1.3, 1.25, -2.8], 48), k(F.único - 2, [1.4, 1.55, 2.4], [1.35, 1.1, -3.0], 46), k(E, [1.4, 1.3, 0.2], [1.4, 1.05, -3.2], 42)], f,
      { kicks: [[F.vinte2, 0.4], [F.único, 0.4], [F.gato_f, 0.8]] });
    default: return camFromKeys([k(s.a, [dx - 0.2, dy + 0.8, 2.2], [dx, dy + 0.6, dz], 44), k(FRAMES + 5, [dx + 0.3, dy + 0.75, 1.8], [dx, dy + 0.6, dz], 42, -2)], f,
      { kicks: [[F.gato_z, 0.5], [F.prefeito4, 0.5]] });
  }
};
const LIGHT = { H1: 'office', B1: 'office', B2: 'office', C1: 'office', C1b: 'office', C2: 'office', C3: 'office', Z1: 'office' };
const DOF = { H1: 8, H2: 3, H3: 7, A1: 2, A2: 7, A3: 5, A4: 7, B1: 6, B2: 6, C1: 6, C1b: 9, C2: 8, C3: 8, D1: 5, Z1: 8 };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  applyLight(LIGHTS[LIGHT[id] || 'town'], LIGHT[id] ? [OX, 0] : [0, -2]);
  worldAt(f, { t });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = 0; post.vignette = 0.2;
  beginCards(); cast(f, s, t); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const deskCat = (f, t, o = {}) => { const [x, y, z] = DESK; catCard('cat', x + (o.dx || 0), y + (o.dy || 0), z, o.s || 0.62, catAlive(f, o.opts || {}));
  if (o.sash !== false) fx('sash', x + (o.dx || 0) + 0.02, y + (o.dy || 0) + 0.42, z + 0.06, 0.3, 'sash', sashFx, (o.sashRoll || 0) + 0.04 * Math.sin(t * 3)); };
const porchCat = (f, t, o = {}) => { const [bx, by, bz] = WORLD.bench; catCard('cat', bx + (o.dx || 0), by, bz + 0.05, o.s || 0.42, catAlive(f, o.opts || {}), { res: o.res || 'hi' });
  if (o.sash !== false) fx('sash', bx + (o.dx || 0) + 0.01, by + 0.29, bz + 0.1, 0.2, 'sash', sashFx, 0.04 * Math.sin(t * 3));
  if (o.crown) fx('crw', bx + (o.dx || 0), by + 0.72, bz + 0.1, 0.16, 'crw', (p) => { p.poly([[70, 330], [60, 200], [105, 260], [150, 170], [195, 260], [240, 200], [230, 330]], '#e8b53a', 9); p.dot(150, 300, 14, '#c9373a'); }, 0.05 * Math.sin(t * 4)); };
const townsfolk = (f, t, list) => list.forEach(([i, x, z, expr, arms, look], j) => card('tw' + i, K.TOWN(i), x, z, alive(f, 20 + i, { expr, look: look ?? 0, arms: arms || [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { res: 'mid' }));
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: o gato pula para a mesa da prefeitura e carimba APROVADO ----------
  if (id === 'H1') { const j = easeOut(seg(f, 0, 12)), land = f >= 12 ? spring(seg(f, 12, 22), 10, 3) : 0;
    deskCat(f, t, { dy: -0.55 * (1 - j) + 0.25 * Math.sin(Math.PI * j) - 0.04 * (land - 1) * (f >= 12), opts: { pose: f < 12 ? 'meow' : f >= F.prefeito ? 'sit' : 'sit', eyes: f >= 26 && f < 40 ? 'happy' : 'open' }, sashRoll: f < 14 ? -0.4 : 0 });
    fx('paper', DESK[0] - 0.1, 1.09, DESK[2] + 0.55, 0.2, 'paper', paperFx, -0.1);
    if (f >= 26) { const k = seg(f, 26, 34); fx('stp', DESK[0] - 0.1, 1.2, DESK[2] + 0.6, 0.22, `stp|${q(k, 10)}`, (p) => stampTxt(p, k, 'APROVADO', '#c0302a', 44, 260), -0.1); }
    if (f >= 22 && f < 30) fx('paw', DESK[0] - 0.1, 1.17, DESK[2] + 0.6, 0.2 * spring(seg(f, 22, 30), 9, 3), 'paw', (p) => pawFx(p, '#b8602a')); }
  // ---------- H2: a cidade do Alasca, o gato na varanda do armazém ----------
  if (id === 'H2') { porchCat(f, t, { s: 0.42, res: 'mid' });
    townsfolk(f, t, [[1, 0.2, -1.7, 'smile', null, 0.5], [3, 2.6, -1.5, 'amazed', [{ a: 8, e: 6 }, { a: 130, e: 40 }], -0.5]]);
    if (f >= F.gato - 2) fx('ar', WORLD.bench[0] + 0.9, 1.9, WORLD.bench[2] + 0.2, 0.35 * spring(seg(f, F.gato - 2, F.gato + 8), 8, 4), 'ar', (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(2.4); p.poly([[-90, -18], [30, -18], [30, -44], [96, 0], [30, 44], [30, 18], [-90, 18]], '#ffe27a', 8); p.g.restore(); }); }
  // ---------- H3: …por vinte anos (calendário de 1997 a 2017) ----------
  if (id === 'H3') { porchCat(f, t, { opts: { eyes: 'lid' } }); const yr = Math.min(2017, 1997 + Math.floor(seg(f, s.a + 4, s.b - 6) * 20));
    fx('cal', WORLD.bench[0] - 0.55, 1.25, WORLD.bench[2] + 0.2, 0.34, `cal|${yr}`, (p) => calFx(p, yr), 0.05 * Math.sin(t * 8)); }
  // ---------- A1: Talkeetna, ~900 moradores, no meio das montanhas ----------
  if (id === 'A1') { const g = f >= F.novecentos - 2 ? spring(seg(f, F.novecentos - 2, F.novecentos + 8), 8, 4) : 0;
    if (g > 0) fx('pop', -8.5, 2.6, 2.3, 0.6 * g, 'pop', (p) => counterFx(p, '≈ 900 MORADORES'), 0.03 * Math.sin(t * 2));
    for (let i = 0; i < 3; i++) { const wl = walkLegs(t + i * 0.4, 1.6, 0.35); card('wk' + i, K.TOWN(i + 4), lerp(-14 + i * 2.5, -6 + i * 2.5, seg(f, s.a, s.b)), 0.6 - 0.6 * i, alive(f, 40 + i, { expr: 'smile', look: 0.5, legs: wl.legs }), { y: wl.bob, res: 'lo' }); } }
  // ---------- A2: Stubbs morava na lojinha do centro ----------
  if (id === 'A2') { porchCat(f, t, { opts: { eyes: f >= F.stubbs ? 'happy' : 'open' } });
    if (f >= F.stubbs - 2) fx('tag', WORLD.bench[0] + 0.0, 1.55, WORLD.bench[2] + 0.25, 0.3 * spring(seg(f, F.stubbs - 2, F.stubbs + 8), 8, 4), 'tag', (p) => tagFx(p, 'STUBBS'), 0.08 * Math.sin(t * 3)); }
  // ---------- A3: turistas vinham de longe só para ver o prefeito ----------
  if (id === 'A3') { porchCat(f, t, { s: 0.42, opts: { pose: f >= F.prefeito2 - 2 ? 'yawn' : 'sit' } });
    for (let i = 0; i < 3; i++) { const ent = easeOut(seg(f, s.a + i * 6, F.longe + 6 + i * 6)), wl = ent < 1 ? walkLegs(t + i * 0.3, 2, 0.4) : { legs: {}, bob: 0 };
      card('tr' + i, K.VIEWER(i), lerp(-4 - i * 1.4, 0.65 - i * 0.6, ent), -1.3 + 0.25 * i, alive(f, 50 + i, { expr: ent >= 1 ? 'amazed' : 'smile', look: 0.6, legs: wl.legs, prop: i === 1 ? { kind: 'binoc', side: 1 } : undefined,
        arms: i === 1 ? [{ a: 8, e: 6 }, { a: 120, e: 120, front: true }] : [{ a: 8, e: 6 }, { a: ent >= 1 ? 140 : 8, e: 40 }] }), { y: wl.bob, res: 'mid' }); }
    if (f >= F.prefeito2 - 2) fx('hrt', 1.4, 1.75, -3.0, 0.45, `h|${q(t, 10)}`, (p) => heartsFx(p, q(t, 10))); }
  // ---------- A4: a campanha foi na base da pata (cartaz + patinhas; olhar malicioso) ----------
  if (id === 'A4') { const n = f < F.base - 4 ? 0 : Math.min(4, 1 + Math.floor((f - F.base + 4) / 7));
    fx('post', -1.6, 1.75, -3.55, 0.62, `post|${n}`, (p) => posterFx(p, n, 0));
    catCard('cat', -1.0, 0.25, -3.1, 0.44, catAlive(f, { pose: f >= F.pata - 2 ? 'sit' : 'lick', eyes: f >= F.pata - 2 ? 'lid' : 'open', look: -0.6 }));
    fx('sash', -0.99, 0.55, -3.04, 0.2, 'sash', sashFx, 0.04 * Math.sin(t * 3)); }
  // ---------- B1: não fazia discurso, não pedia orçamento, não prometia nada (placar) ----------
  if (id === 'B1') { catCard('cat', OX + 0.6, 1.06, -0.75, 0.62, catAlive(f, { pose: f >= F.prometia ? 'yawn' : 'loaf', eyes: 'lid' }));
    [['DISCURSO', F.discurso], ['ORÇAMENTO', F.orçamento], ['PROMESSA', F.prometia]].forEach(([txt, w], i) => { if (f < w - 6) return; const k = seg(f, w - 2, w + 6), g = spring(seg(f, w - 6, w + 4), 8, 4);
      fx('xc' + i, OX - 0.05, 2.5 - i * 0.42, -1.2, 0.5 * g, `xc|${i}|${q(k, 8)}`, (p) => xCard(p, txt, k), 0.04 * Math.sin(t * 3 + i)); }); }
  // ---------- B2: ninguém tirava o gato da cadeira ----------
  if (id === 'B2') { const pull = f >= F.tirava - 4, tug = pull ? Math.sin(t * 14) : 0;
    catCard('cat', OX + 0.55, 1.06, -0.75, 0.62, catAlive(f, { pose: 'loaf', eyes: f >= F.cadeira ? 'happy' : 'lid' }), { roll: 0.03 * tug });
    card('tw', K.TOWN(1), OX + 1.55 + 0.04 * tug, -0.55, alive(f, 21, { expr: f >= F.cadeira + 4 ? 'sheepish' : 'frantic', look: -0.6, arms: [{ a: 8, e: 6 }, { a: pull ? 70 + 10 * tug : 20, e: 20, front: true }] }), { flip: true }); }
  // ---------- C1: diz a lenda que ele ganhou no voto (urna + votos) ----------
  if (id === 'C1') { fx('urna', OX - 1.0, 1.0, -1.0, 0.75, 'urna', ballotFx);
    for (let i = 0; i < 5; i++) { const a = F.lenda + i * 5; if (f < a) continue; const k = seg(f, a, a + 18);
      if (k < 1) fx('v' + i, OX - 1.0 + (1 - k) * (i % 2 ? 0.5 : -0.5), 1.35 + 0.9 * Math.sin(Math.PI * k) - 0.15 * k, -0.9, 0.36, 'vote', voteFx, (1 - k) * 2 + i); }
    catCard('cat', OX + 0.5, 0.7, -1.35, 0.6, catAlive(f, { pose: 'sit', eyes: f >= F.voto ? 'happy' : 'open', look: -0.6 })); }
  // ---------- C1b: mas aqui vai o detalhe (aproxima no gato) ----------
  if (id === 'C1b') { deskCat(f, t, { opts: { eyes: f >= F.detalhe ? 'shock' : 'open' } });
    if (f >= F.detalhe - 2) fx('q', DESK[0] + 0.32, DESK[1] + 0.95, DESK[2] + 0.1, 0.22 * spring(seg(f, F.detalhe - 2, F.detalhe + 6), 8, 4), 'q', qmark, 0.06 * Math.sin(t * 4)); }
  // ---------- C2: Talkeetna nem tem prefeito; o cargo nunca existiu ----------
  if (id === 'C2') { if (f >= F.nem - 2) { const k = seg(f, F.nem - 2, F.nem + 6); fx('stp', OX + 0.4, 0.9, -0.05, 0.4, `stp|${q(k, 10)}`, (p) => stampTxt(p, k, 'NÃO EXISTE', '#c0302a', 46, 280), -0.08 + 0.03 * Math.sin(t * 2.5)); }
    deskCat(f, t, { opts: { eyes: f >= F.nem ? 'shock' : 'open', look: 0.4 } }); }
  // ---------- C3: o título do gato era de honra (medalha) ----------
  if (id === 'C3') { deskCat(f, t, { opts: { eyes: f >= F.honra - 2 ? 'happy' : 'open' } });
    if (f >= F.título - 2) fx('med', DESK[0] - 0.42, DESK[1] + 0.48, DESK[2] + 0.2, 0.3 * spring(seg(f, F.título - 2, F.título + 8), 8, 4), 'med', medalFx, 0.08 * Math.sin(t * 3)); }
  // ---------- D1: em 20 anos o único prefeito foi um gato (coroa, festa) ----------
  if (id === 'D1') { porchCat(f, t, { s: 0.42, crown: f >= F.único - 2, opts: { eyes: f >= F.gato_f - 2 ? 'happy' : 'open', pose: f >= F.gato_f - 2 ? 'meow' : 'sit' } });
    townsfolk(f, t, [[1, 0.5, -2.0, f >= F.único ? 'laugh' : 'smile', [{ a: 160 + 10 * Math.sin(t * 9), e: 20 }, { a: 160 - 10 * Math.sin(t * 9), e: 20 }], 0.4],
      [2, 2.35, -2.0, f >= F.único ? 'laugh' : 'smile', [{ a: 150 + 10 * Math.sin(t * 8), e: 30 }, { a: 8, e: 6 }], -0.4], [4, -0.6, -1.6, 'smile', null, 0.5]]);
    if (f >= F.único - 2) fx('cf', 1.4, 1.9, -2.4, 0.9, `cf|${q(t, 12)}`, (p) => confettiFx(p, q(t, 12))); }
  // ---------- Z1: você votaria num gato pra prefeito? (laço com o quadro 0) ----------
  if (id === 'Z1') { deskCat(f, t, { opts: { pose: f >= F.prefeito4 - 2 ? 'meow' : 'sit', eyes: 'open' } });
    fx('paper', DESK[0] - 0.1, 1.09, DESK[2] + 0.55, 0.2, 'paper', paperFx, -0.1 + 0.03 * Math.sin(t * 2.2)); fx('stp', DESK[0] - 0.1, 1.2, DESK[2] + 0.6, 0.22, 'stpZ', (p) => stampTxt(p, 1, 'APROVADO', '#c0302a', 44, 260), -0.1 + 0.03 * Math.sin(t * 2.2));
    if (f >= F.prefeito4 - 3) fx('q', DESK[0] + 0.32, DESK[1] + 0.95, DESK[2] + 0.1, 0.22 * spring(seg(f, F.prefeito4 - 3, F.prefeito4 + 6), 8, 4), 'q', qmark, 0.06 * Math.sin(t * 4)); }
};
