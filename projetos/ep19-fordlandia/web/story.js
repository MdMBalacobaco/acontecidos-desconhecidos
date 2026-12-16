// story.js — EP19 "A cidade da Ford na Amazônia" (Fordlândia, 1928–1945). História real, tom irônico.
// Virality: quadro 0 já em movimento (casas americanas subindo do chão na selva, Ford apontando, grande no quadro);
// selo CIDADE AMERICANA em ~1,7 s. Rehook em R (~8,4 s: "só que ninguém tinha pensado nas árvores").
// Final em laço: Z1 volta à rua do quadro 0.
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1214;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['henry'], ['construiu'], ['americana'], ['amazônia'], ['foi'], ['mil'], ['proibia'], ['bebida'], ['só'], ['ninguém'], ['árvores'], ['plantaram'], ['seringueiras'], ['coladas'],
    ['perderam'], ['pragas'], ['a', 'a2'], ['produção'], ['nunca'], ['engrenou'], ['pagavam'], ['trinta'], ['centavos'], ['dia'], ['mais'], ['ingleses'], ['nada'], ['dezessete'], ['sintética'],
    ['a', 'a3'], ['vendeu'], ['quarenta'], ['prejuízo'], ['vinte'], ['milhões'], ['uma'], ['inteira'], ['nenhuma'], ['gota'], ['pneu'], ['carro'], ['você'], ['amazônia', 'amazônia2'], ['conta']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.foi - 2], ['R', F.só - 2], ['A1', F.plantaram - 2], ['A2', F.a2 - 2], ['A3', F.pagavam - 2], ['B1', F.dezessete - 2], ['B2', F.a3 - 2], ['C1', F.uma - 2], ['Z1', F.você - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1;
const SX = 100, PX = 200, LX = 300, GX = 400;
const FORD = { jacket: '#3a3a44', vest: '#2b2b33', tie: '#7a2430', collar: '#ffffff', pants: '#3a3a44', boots: '#1b1512', skin: K.SKINS[0], hat: 'hair', hair: '#d9d6cf' };
const WORKER = { jacket: '#d8c8a0', pants: '#5a4a3a', boots: '#3a2a20', skin: K.SKINS[3], hat: 'straw', hair: '#1b1512' };
const WORKER2 = { ...WORKER, jacket: '#a8c0d8', skin: K.SKINS[2] };
const GUARD = { jacket: '#2f3a5a', pants: '#2f3a5a', boots: '#1b1512', skin: K.SKINS[0], hat: 'peaked', hair: '#5a3b2a', collar: '#ffffff', tie: '#1b1512' };
const CLERK = { ...K.OFFICIAL };
const SCI = { ...K.OFFICIAL, jacket: '#f4f4f0', tie: '#3a5a9a', hair: '#8a6a4a' };
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.hair}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.5 * Math.sin(f / 30 * 1.3 + seed), headTilt: (o.headTilt || 0) + 2.5 * Math.sin(f / 30 * 1.0 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.12 * Math.sin(f / 30 * 0.7 + seed) });
const fx = (id, cx, cy, cz, s, key, draw, roll = 0, flip = false) => placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll, flip,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const walk = (t, sp = 6) => ({ l: Math.max(0, Math.sin(t * sp)) * 0.7, r: Math.max(0, -Math.sin(t * sp)) * 0.7 });
const pop = (f, a) => spring(seg(f, a, a + 9), 8, 4);

// ---------------- efeitos ----------------
const txt = (p, s, col, size, rot = 0) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(rot); K.drawText(p, s, 0, 0, size, col, 'bold', 10); p.g.restore(); };
const qmark = (p) => K.drawText(p, '?', 150, 300, 200, '#ffe27a', 'bold', 14);
const signFx = (p) => { p.poly([[30, 200], [270, 200], [270, 400], [30, 400]], '#f6f2e8', 8); p.poly([[130, 240], [170, 240], [176, 290], [176, 370], [124, 370], [124, 290]], '#6a9a4a', 5);
  p.poly([[140, 215], [160, 215], [160, 242], [140, 242]], '#6a9a4a', 4); p.arc(150, 300, 92, 92, 0, 360, 12, '#c0302a'); p.stroke([[86, 236], [214, 364]], 12, '#c0302a'); };
const bottleFx = (p) => { p.poly([[130, 240], [170, 240], [176, 290], [176, 400], [124, 400], [124, 290]], '#6a9a4a', 6); p.poly([[140, 200], [160, 200], [160, 242], [140, 242]], '#6a9a4a', 5); };
const bugsFx = (p, t) => { for (let i = 0; i < 14; i++) { const a = t * (2 + 0.3 * i) + i * 1.7, r = 40 + 60 * ((i * 0.37) % 1); const x = 150 + r * Math.cos(a), y = 300 + 0.7 * r * Math.sin(a * 1.3);
  p.ell(x, y, 7, 5, '#241726', 0); p.stroke([[x - 6, y - 5], [x - 11, y - 11]], 2, '#241726'); p.stroke([[x + 6, y - 5], [x + 11, y - 11]], 2, '#241726'); } };
const gaugeFx = (p, k, t) => { p.poly([[30, 220], [270, 220], [270, 390], [30, 390]], '#f6f2e8', 8); p.arc(150, 360, 100, 100, 180, 360, 8, '#241726');
  const a = Math.PI * (1 - (0.08 + 0.05 * Math.sin(t * 9)) * k); p.stroke([[150, 360], [150 + 85 * Math.cos(a), 360 - 85 * Math.sin(a)]], 9, '#c0302a'); K.drawText(p, 'PRODUÇÃO', 150, 250, 30, '#241726', 'bold', 0); };
const payFx = (p) => { p.poly([[30, 220], [270, 220], [270, 380], [30, 380]], '#2f5a3a', 8); K.drawText(p, 'US$ 0,35', 150, 290, 60, '#ffe27a', 'bold', 0); K.drawText(p, 'POR DIA', 150, 352, 34, '#f6f2e8', 'bold', 0); };
const calFx = (p, s) => { p.poly([[40, 190], [260, 190], [260, 400], [40, 400]], '#f6f2e8', 8); p.poly([[40, 190], [260, 190], [260, 240], [40, 240]], '#c0302a', 8); K.drawText(p, s, 150, 320, 84, '#241726', 'bold', 0); };
const tireFx = (p, t) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(t * 3); p.ell(0, 0, 110, 110, '#2a2a2a', 8); p.ell(0, 0, 50, 50, '#c9c4b8', 6);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.stroke([[80 * Math.cos(a), 80 * Math.sin(a)], [104 * Math.cos(a), 104 * Math.sin(a)]], 6, '#4a4a4a'); } p.g.restore();
  K.drawText(p, 'SINTÉTICA', 150, 460, 34, '#ffe27a', 'bold', 6); };
const soldFx = (p) => { p.poly([[20, 230], [280, 230], [280, 370], [20, 370]], '#c0302a', 8); K.drawText(p, 'VENDIDO', 150, 302, 62, '#f6f2e8', 'bold', 0); };
const lossFx = (p) => { p.poly([[10, 230], [290, 230], [290, 370], [10, 370]], '#241726', 8); K.drawText(p, '−US$ 20', 150, 282, 56, '#ff6a5a', 'bold', 0); K.drawText(p, 'MILHÕES', 150, 342, 36, '#f6f2e8', 'bold', 0); };
const dropFx = (p, n) => { p.poly([[150, 170], [200, 290], [190, 340], [150, 360], [110, 340], [100, 290]], '#f4f0e0', 7); K.drawText(p, String(n), 150, 300, 70, '#241726', 'bold', 0); K.drawText(p, 'GOTAS', 150, 420, 40, '#ffe27a', 'bold', 8); };
const xFx = (p) => { p.stroke([[60, 210], [240, 390]], 22, '#c0302a'); p.stroke([[240, 210], [60, 390]], 22, '#c0302a'); };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [0.6, 1.5, 3.2], [-0.2, 2.6, -14], 50, -2), k(E, [0.5, 1.6, 2.4], [-0.2, 3.2, -20], 54, 2)], f, { kicks: [[F.construiu, 0.6], [F.amazônia, 0.6]] });
    case 'H2': return camFromKeys([k(s.a, [0.3, 1.7, 3.8], [0.15, 1.7, -1.5], 46), k(E, [0.25, 1.7, 3.0], [0.15, 1.75, -1.5], 42)], f, { kicks: [[F.mil, 0.4], [F.proibia, 0.7]] });
    case 'R': return camFromKeys([k(s.a, [SX + 0.3, 1.2, 2.4], [SX, 2.6, -2.0], 50), k(E, [SX + 0.2, 1.1, 1.8], [SX, 3.2, -2.5], 54, 3)], f, { kicks: [[F.ninguém, 0.4], [F.árvores, 0.7]] });
    case 'A1': return camFromKeys([k(s.a, [SX + 0.2, 4.5, 3.0], [SX, 1.6, -6], 52), k(E, [SX + 0.1, 3.4, 1.4], [SX, 2.0, -6], 46)], f, { kicks: [[F.coladas, 0.4], [F.pragas, 0.7]] });
    case 'A2': return camFromKeys([k(s.a, [SX + 0.7, 1.6, 1.8], [SX, 1.4, -1.5], 44), k(E, [SX + 0.5, 1.6, 1.2], [SX, 1.45, -1.5], 40)], f, { kicks: [[F.nunca, 0.6]] });
    case 'A3': return camFromKeys([k(s.a, [PX + 0.2, 1.7, 3.4], [PX, 1.5, -1.4], 46), k(F.nada - 3, [PX + 0.1, 1.7, 2.6], [PX, 1.55, -1.4], 42), k(E, [PX - 0.2, 1.7, 2.0], [PX - 0.3, 1.6, -1.0], 38)], f, { kicks: [[F.trinta, 0.5], [F.nada, 0.6]] });
    case 'B1': return camFromKeys([k(s.a, [LX + 0.2, 1.65, 1.9], [LX, 1.6, -1.6], 46), k(E, [LX + 0.1, 1.65, 1.3], [LX, 1.65, -1.6], 42)], f, { kicks: [[F.dezessete, 0.4], [F.sintética, 0.7]] });
    case 'B2': return camFromKeys([k(s.a, [0.9, 1.6, 2.8], [0.0, 1.8, -6], 48), k(F.milhões - 4, [0.7, 1.6, 2.2], [0.0, 1.8, -6], 44), k(E, [0.6, 1.65, 1.8], [0.0, 1.7, -4], 40, -3)], f, { kicks: [[F.vendeu, 0.6], [F.milhões, 0.7]] });
    case 'C1': return camFromKeys([k(s.a, [GX - 0.9, 1.6, 4.4], [GX - 0.7, 1.3, -1.2], 50), k(F.pneu - 4, [GX - 0.9, 1.4, 3.4], [GX - 0.6, 1.1, -1.0], 46), k(E, [GX - 0.8, 1.3, 2.6], [GX - 0.5, 0.9, -0.8], 42)], f, { kicks: [[F.nenhuma, 0.5], [F.pneu, 0.7]] });
    default: return camFromKeys([k(s.a, [0.5, 1.6, 2.4], [-0.2, 3.2, -20], 54, 2), k(FRAMES + 5, [0.6, 1.5, 3.2], [-0.2, 2.6, -14], 50, -2)], f, { kicks: [[F.você, 0.4], [F.conta, 0.4]] });
  }
};
const LIGHT = { H1: 'day', H2: 'day', R: 'day', A1: 'day', A2: 'sick', A3: 'indoor', B1: 'lab', B2: 'day', C1: 'indoor', Z1: 'day' };
const CENTER = { H1: [0, -6], H2: [0, -2], R: [SX, -2], A1: [SX, -5], A2: [SX, -2], A3: [PX, 0], B1: [LX, 0], B2: [0, -4], C1: [GX, 0], Z1: [0, -6] };
const DOF = { H1: 3, H2: 6, R: 5, A1: 3, A2: 6, A3: 6, B1: 6, B2: 5, C1: 6, Z1: 3 };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  const rise = id === 'H1' ? 0.25 + 0.75 * easeOut(seg(f, 0, F.amazônia)) : 1;
  const sick = id === 'A1' ? smooth(seg(f, F.perderam - 4, F.pragas + 10)) : id === 'A2' ? 1 : id === 'R' ? 0 : 0;
  worldAt(f, { t, rise, sick });
  applyLight(LIGHTS[LIGHT[id]], CENTER[id]);
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = 0; post.vignette = 0.22;
  beginCards(); cast(f, s, t); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1/Z1: Ford apontando; casas americanas subindo do chão no meio da selva ----------
  if (id === 'H1' || id === 'Z1') {
    const point = id === 'H1' || f < F.você + 10;
    card('ford', FORD, 0.15, -0.4, alive(f, 3, { expr: id === 'Z1' && f >= F.conta - 4 ? 'smile' : 'grin', look: id === 'Z1' && f >= F.você ? 0 : -0.6,
      arms: point ? [{ a: 8, e: 6 }, { a: 120 + 10 * Math.sin(t * 2), e: 8, front: true }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { flip: true });
    if (id === 'Z1' && f >= F.você - 2) fx('q', 0.75, 2.5, -0.6, 0.3 * pop(f, F.você - 2), 'q', qmark, 0.06 * Math.sin(t * 4)); }
  // ---------- H2: 1928, e a cidade proibia até bebida alcoólica ----------
  if (id === 'H2') { const grab = f >= F.proibia - 2; const k = easeOut(seg(f, F.proibia - 2, F.proibia + 10));
    card('guard', GUARD, 0.75, -1.4, alive(f, 7, { expr: grab ? 'stern' : 'neutral', look: -0.6, arms: [{ a: 8, e: 6 }, { a: grab ? 90 : 20, e: 20, front: true }] }), { flip: true });
    card('wk', WORKER, -0.45, -1.0, alive(f, 5, { expr: grab ? 'shock' : 'smile', look: 0.5, arms: [{ a: 8, e: 6 }, { a: grab ? 40 : 100, e: grab ? 30 : 60, front: true }] }));
    fx('btl', lerp(-0.1, 0.45, k), lerp(1.7, 1.8, k) + 0.03 * Math.sin(t * 4), -0.3, 0.22, 'btl', bottleFx, 0.3 - 0.5 * k + 0.08 * Math.sin(t * 3));
    if (f >= F.bebida - 3) fx('sign', 0.15, 2.55, -1.3, 0.24 * pop(f, F.bebida - 3), 'sign', signFx, 0.04 * Math.sin(t * 3)); }
  // ---------- R: só que ninguém tinha pensado nas árvores ----------
  if (id === 'R') { card('ford', FORD, SX + 0.25, -0.6, alive(f, 3, { expr: f >= F.árvores - 3 ? 'nervous' : 'neutral', look: -0.3, headTilt: -10, arms: [{ a: 8, e: 6 }, { a: 40, e: 100, front: true }] }), { flip: true });
    if (f >= F.árvores - 2) fx('q', SX - 0.4, 2.7, -1.2, 0.3 * pop(f, F.árvores - 2), 'q', qmark, 0.06 * Math.sin(t * 4)); }
  // ---------- A1: plantaram as seringueiras coladas; pragas ----------
  if (id === 'A1' && f >= F.perderam - 2) for (let i = 0; i < 3; i++) fx('bug' + i, SX - 0.8 + i * 0.8, 2.7 - 0.2 * i, -0.4 - i * 0.6, 1.0 * pop(f, F.perderam - 2 + i * 4), `bg|${q(t, 8)}`, (p) => bugsFx(p, q(t, 8) + i));
  // ---------- A2: a produção nunca engrenou ----------
  if (id === 'A2') { card('wk', WORKER, SX - 0.3, -1.0, alive(f, 5, { expr: f >= F.nunca - 3 ? 'tired' : 'neutral', look: 0.4, arms: [{ a: 8, e: 6 }, { a: 70 + 10 * Math.sin(t * 6), e: 60, front: true }] }));
    fx('g', SX + 0.4, 2.2, -0.8, 0.24 * pop(f, s.a + 2), `g|${q(t, 8)}|${f >= F.nunca ? 1 : 0}`, (p) => gaugeFx(p, f >= F.nunca ? 1 : 0.5, q(t, 8)), 0.03 * Math.sin(t * 3)); }
  // ---------- A3: pagavam 35 centavos por dia, mais que os ingleses… e nada adiantou ----------
  if (id === 'A3') { const shrug = f >= F.nada - 3;
    card('clerk', CLERK, PX + 0.4, -2.0, alive(f, 9, { expr: 'smile', look: -0.4, arms: [{ a: 8, e: 6 }, { a: 80, e: 30, front: true }] }));
    card('wk', WORKER, PX - 0.45, -0.7, alive(f, 5, { expr: shrug ? 'tired' : 'neutral', look: 0.4, arms: shrug ? [{ a: 60, e: 120 }, { a: 60, e: 120 }] : [{ a: 8, e: 6 }, { a: 60, e: 60, front: true }] }));
    card('wk2', WORKER2, PX + 0.55, -0.5, alive(f, 6, { expr: shrug ? 'tired' : 'neutral', look: -0.4, arms: shrug ? [{ a: 60, e: 120 }, { a: 60, e: 120 }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { flip: true });
    if (f >= F.trinta - 3) fx('pay', PX + 0.05, 2.25, -0.4, 0.26 * pop(f, F.trinta - 3), 'pay', payFx, 0.04 * Math.sin(t * 3)); }
  // ---------- B1: 17 anos depois, veio a borracha sintética ----------
  if (id === 'B1') { card('sci', SCI, LX + 0.5, -1.9, alive(f, 11, { expr: f >= F.sintética - 3 ? 'grin' : 'neutral', look: -0.5, arms: [{ a: 8, e: 6 }, { a: f >= F.sintética - 3 ? 140 : 40, e: 20, front: true }] }), { flip: true });
    const y = 1928 + Math.round(smooth(seg(f, F.dezessete - 4, F.dezessete + 22)) * 17);
    if (f < F.sintética - 3) fx('cal', LX - 0.3, 2.25, -0.6, 0.26 * pop(f, s.a + 2), `cal|${y}`, (p) => calFx(p, String(y)), 0.04 * Math.sin(t * 3));
    else fx('tire', LX - 0.15, 2.0, -0.6, 0.3 * pop(f, F.sintética - 3), `tr|${q(t, 8)}`, (p) => tireFx(p, q(t, 8))); }
  // ---------- B2: vendeu tudo em 1945, prejuízo de uns 20 milhões ----------
  if (id === 'B2') { card('ford', FORD, 0.2, -0.8, alive(f, 3, { expr: f >= F.prejuízo - 3 ? 'pained' : 'stern', look: -0.3, arms: [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { flip: true });
    fx('sold', -0.45, 2.4, -2.0, 0.32 * pop(f, F.vendeu - 3), 'sold', soldFx, -0.08 + 0.04 * Math.sin(t * 2.5));
    if (f >= F.vinte - 3) fx('loss', 0.75, 2.45, -1.0, 0.24 * pop(f, F.vinte - 3), 'loss', lossFx, 0.04 * Math.sin(t * 3)); }
  // ---------- C1: nenhuma gota virou pneu de um carro da Ford ----------
  if (id === 'C1') { card('ford', FORD, GX - 1.2, -0.2, alive(f, 3, { expr: f >= F.pneu - 3 ? 'tired' : 'neutral', look: 0.6, arms: [{ a: 8, e: 6 }, { a: 40, e: 90, front: true }] }));
    if (f >= F.nenhuma - 3) fx('drop', GX - 0.8, 2.05, -0.2, 0.3 * pop(f, F.nenhuma - 3), 'drop0', (p) => dropFx(p, 0), 0.04 * Math.sin(t * 3));
    if (f >= F.pneu - 2) fx('x', GX - 0.35, 0.42, -0.5, 0.35 * pop(f, F.pneu - 2), 'x', xFx); }
};
