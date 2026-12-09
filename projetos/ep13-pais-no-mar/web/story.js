// story.js — EP13 "O país que cabe no mar" (Sealand, 1967; ≈43 s). Ângulo virality: algo acontece no quadro 0 (a coroa já
// está caindo na cabeça do major, que acena a bandeira) e, em "cabe no mar", a câmera recua e revela o forte minúsculo no mar.
// Retenção: a pergunta do gancho ("dá pra virar um?") só é respondida em C1 (≈ 19 s); re-gancho em D1 (≈ 26 s); final em laço (Z1 = H1).
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD, DECK } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1281;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['príncipe'], ['que'], ['cabe'], ['mar'], ['dá'], ['um', 'um_v'], ['sealand'], ['major'], ['tomou'], ['uma'], ['abandonada'], ['mar', 'mar2'], ['ele'], ['expulsou'], ['piratas'],
    ['rádio'], ['lá'], ['queria'], ['rádio', 'rádio2'], ['e', 'e_n'], ['nunca'], ['transmitiu'], ['nada'], ['mesmo'], ['declarou'], ['independência'], ['principado'], ['com'], ['bandeira'], ['tudo'],
    ['e', 'e_sim'], ['sim'], ['príncipe', 'príncipe2'], ['basta'], ['pagar'], ['taxinha'], ['príncipe', 'príncipe3'], ['nobreza'], ['bolso'], ['literalmente'], ['mas'], ['hoje'], ['depende'],
    ['pergunta'], ['o', 'o_f'], ['fundador'], ['morreu'], ['dois'], ['e', 'e_md'], ['e', 'e_f'], ['fontes'], ['concordam'], ['herdou'], ['trono'], ['resumo'], ['menor'], ['nasceu'], ['rádio', 'rádio3'],
    ['que', 'que_n'], ['nunca', 'nunca2'], ['ar'], ['se'], ['nobre'], ['mentira'], ['qual'], ['título']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.dá - 2], ['A1', F.sealand - 2], ['A1b', F.uma - 2], ['A2', F.ele - 2], ['A3', F.queria - 2], ['A4', F.e_n - 2], ['B1', F.mesmo - 2], ['B1b', F.principado - 4],
    ['B2', F.com - 2], ['C1', F.e_sim - 2], ['C2', F.basta - 2], ['C3', F.nobreza - 2], ['D1', F.mas - 2], ['D1b', F.depende - 2], ['D2', F.o_f - 2], ['D3', F.e_f - 2], ['E1', F.resumo - 2],
    ['E2', F.que_n - 2], ['Z1', F.se - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1, INKC = '#241726';
const RX = 100, LX = -100, HX = 200, D = DECK;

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

// ---------------- desenhos de efeito (300x500) ----------------
const sparkleFx = (p, k) => { for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 40 + 90 * k, x = 150 + r * Math.cos(a), y = 300 + r * Math.sin(a), s = 18 * (1 - k) + 4; p.poly([[x, y - s * 2], [x + s * 0.5, y - s * 0.5], [x + s * 2, y], [x + s * 0.5, y + s * 0.5], [x, y + s * 2], [x - s * 0.5, y + s * 0.5], [x - s * 2, y], [x - s * 0.5, y - s * 0.5]], '#ffe27a', 4); } };
const crownFx = (p) => { p.poly([[90, 330], [90, 250], [120, 288], [150, 236], [180, 288], [210, 250], [210, 330]], '#e8b53a', 7);
  p.poly([[88, 314], [212, 314], [212, 338], [88, 338]], '#d9a02a', 5);
  for (const [x, y] of [[90, 242], [150, 228], [210, 242]]) p.ell(x, y, 11, 11, '#f6f2e8', 4);
  p.ell(150, 296, 11, 13, '#c9373a', 4); p.ell(116, 302, 7, 9, '#2f6a9a', 3); p.ell(184, 302, 7, 9, '#2f6a9a', 3); };
const gulls = (p, t) => { for (let i = 0; i < 3; i++) { const x = 60 + i * 85, y = 220 + 40 * Math.sin(i * 2.1 + t * 0.8), w = 16 * Math.sin(t * 9 + i * 2); const pts = [[x - 32, y - w], [x - 12, y - 2], [x, y + 4], [x + 12, y - 2], [x + 32, y - w]];
  p.stroke(pts, 11, INKC); p.stroke(pts, 5, '#f4f6f8'); } };
const splashFx = (p, k) => { p.g.save(); p.g.globalAlpha = Math.min(1, 3 * (1 - k)); for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.36, r = 40 + 120 * k; p.ell(150 + r * Math.cos(a), 360 + r * Math.sin(a), 12, 16, '#9fd4ff', 4); }
  K.drawText(p, 'TCHIBUM!', 150, 250 - 30 * k, 52, '#9fd4ff', 'bold', 10); p.g.restore(); };
const onAir = (p, on) => { p.poly([[22, 250], [278, 250], [278, 350], [22, 350]], on ? '#e8402a' : '#3a2a2c', 8); K.drawText(p, 'NO AR', 150, 302, 64, on ? '#fff4e0' : '#6a5a5a', 'bold', 0);
  if (on) for (let i = 0; i < 6; i++) { const a = i * 1.05; p.stroke([[150 + 150 * Math.cos(a), 300 + 72 * Math.sin(a)], [150 + 178 * Math.cos(a), 300 + 88 * Math.sin(a)]], 6, '#ffe27a'); } };
const balloon = (p, k, txt, size = 58, col = INKC) => { p.g.save(); p.g.translate(150, 300); p.g.scale(k, k); p.g.translate(-150, -300);
  p.poly([[14, 220], [286, 220], [286, 360], [130, 360], [80, 420], [92, 360], [14, 360]], '#ffffff', 7); K.drawText(p, txt, 150, 292, size, col, 'bold', 0); p.g.restore(); };
const cricket = (p, t) => { K.drawText(p, 'cri cri…', 150, 300 + 8 * Math.sin(t * 9), 46, '#6a8a4a', 'bold', 8); };
const coinFx = (p) => { p.ell(150, 300, 42, 42, '#e8b53a', 6); p.ell(150, 300, 28, 28, '#f2cf5a', 0); K.drawText(p, '$', 150, 304, 46, '#8a6a1a', 'bold', 0); };
const stampTxt = (p, k, txt, col = '#c0302a', size = 50, w = 290) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.12); const s = 1 + 0.6 * (1 - k); p.g.scale(s, s); p.g.globalAlpha = Math.min(1, k * 2);
  p.g.strokeStyle = col; p.g.lineWidth = 10; p.g.strokeRect(-w / 2, -48, w, 96); K.drawText(p, txt, 0, 4, size, col, 'bold', 0); p.g.restore(); };
const bookFx = (p, label, col) => { p.poly([[30, 210], [150, 240], [150, 420], [30, 392]], '#f4efe2', 7); p.poly([[270, 210], [150, 240], [150, 420], [270, 392]], '#f4efe2', 7);
  p.poly([[20, 398], [150, 430], [280, 398], [280, 414], [150, 446], [20, 414]], col, 6); K.drawText(p, label, 150, 160, 48, col, 'bold', 8);
  for (let i = 0; i < 4; i++) { p.stroke([[50, 262 + i * 32], [130, 280 + i * 32]], 4, '#8a8a9a'); p.stroke([[170, 280 + i * 32], [250, 262 + i * 32]], 4, '#8a8a9a'); } };
const qmark = (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(0.1); K.drawText(p, '?', 0, 0, 200, '#ffe27a', 'bold', 14); p.g.restore(); };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [1.3, D + 1.55, 6.0], [1.0, D + 1.5, 1.6], 44, -2), k(F.cabe - 4, [1.15, D + 1.6, 5.6], [1.0, D + 1.55, 1.6], 44, 1),
      k(F.mar + 4, [7, D + 4.5, 34], [0, 4.6, 0], 46), k(E, [6, D + 5.2, 36], [0, 4.7, 0], 46)], f, { kicks: [[F.príncipe + 3, 0.6], [F.mar, 0.5]] });
    case 'H2': return camFromKeys([k(s.a, [1.15, D + 1.75, 4.4], [1.0, D + 1.68, 1.6], 40, 1), k(E, [1.1, D + 1.75, 4.1], [1.0, D + 1.7, 1.6], 38, -1)], f, { kicks: [[F.um_v, 0.7]] });
    case 'A1': return camFromKeys([k(s.a, [8.6, 2.6, 12.8], [3.0, 2.1, 4.2], 46), k(E, [8.0, 2.8, 12.0], [3.0, 2.5, 4.2], 46)], f, { kicks: [[F.major, 0.4], [F.tomou, 0.4]] });
    case 'A1b': return camFromKeys([k(s.a, [-12, 3.0, 24], [0.5, 4.8, 0], 46), k(E, [-7, 4.2, 26], [0.5, 5.0, 0], 44)], f, { kicks: [[F.abandonada, 0.3]] });
    case 'A2': return camFromKeys([k(s.a, [1.0, D + 1.8, 8.0], [1.0, D + 1.15, 0.9], 52), k(E, [1.2, D + 1.8, 7.5], [1.1, D + 1.15, 0.9], 52)], f, { kicks: [[F.expulsou, 0.5], [F.lá, 0.5]] });
    case 'A3': return camFromKeys([k(s.a, [RX + 1.0, 1.7, 3.4], [RX + 0.6, 1.6, -1.3], 46), k(E, [RX + 0.8, 1.75, 3.0], [RX + 0.6, 1.65, -1.3], 46)], f, {});
    case 'A4': return camFromKeys([k(s.a, [RX + 0.8, 2.05, 2.3], [RX + 0.65, 2.05, -1.4], 44), k(E, [RX + 0.75, 2.05, 2.0], [RX + 0.65, 2.0, -1.4], 42)], f, { kicks: [[F.nunca, 0.4], [F.nada, 0.6]] });
    case 'B1': return camFromKeys([k(s.a, [0.6, D + 0.8, 6.4], [3.2, D + 2.8, -1.5], 52), k(E, [0.9, D + 0.7, 5.8], [3.3, D + 3.2, -1.6], 52)], f, { kicks: [[F.independência, 0.5]] });
    case 'B1b': return camFromKeys([k(s.a, [2.0, D + 1.7, 5.0], [2.6, D + 1.8, -0.8], 46), k(E, [2.1, D + 1.75, 4.6], [2.6, D + 1.85, -0.8], 44)], f, { kicks: [[F.principado, 0.6]] });
    case 'B2': return camFromKeys([k(s.a, [3.4, D + 4.3, 3.8], [4.7, D + 4.5, -1.8], 42), k(E, [3.6, D + 4.4, 3.4], [4.7, D + 4.5, -1.8], 40)], f, { kicks: [[F.bandeira, 0.5]] });
    case 'C1': return camFromKeys([k(s.a, [LX + 0.15, 1.65, 4.0], [LX, 1.6, -0.3], 44), k(E, [LX + 0.1, 1.65, 3.5], [LX, 1.65, -0.3], 42)], f, { kicks: [[F.príncipe2 + 1, 0.7]] });
    case 'C2': return camFromKeys([k(s.a, [LX + 0.2, 1.7, 5.6], [LX + 0.2, 1.5, -0.3], 46), k(E, [LX + 0.1, 1.7, 5.2], [LX + 0.1, 1.5, -0.3], 46)], f, { kicks: [[F.taxinha + 2, 0.5], [F.príncipe3, 0.4]] });
    case 'C3': return camFromKeys([k(s.a, [LX + 0.05, 1.5, 2.5], [LX, 1.4, -0.3], 42), k(F.literalmente - 2, [LX + 0.03, 1.55, 2.2], [LX, 1.5, -0.3], 40), k(E, [LX, 1.62, 1.8], [LX, 1.62, -0.3], 38)], f, { kicks: [[F.bolso, 0.5], [F.literalmente, 0.9]] });
    case 'D1': return camFromKeys([k(s.a, [HX + 0.1, 2.2, 6.8], [HX, 2.6, -2.4], 48), k(E, [HX + 0.1, 2.4, 5.6], [HX, 2.7, -2.4], 46)], f, { kicks: [[F.hoje, 0.5]] });
    case 'D1b': return camFromKeys([k(s.a, [HX, 1.9, 6.2], [HX, 2.1, -1.0], 50), k(E, [HX, 1.95, 5.8], [HX, 2.15, -1.0], 50)], f, { kicks: [[F.pergunta, 0.7]] });
    case 'D2': return camFromKeys([k(s.a, [0.95, D + 1.7, 5.6], [0.6, D + 1.3, 0.6], 44), k(E, [0.85, D + 1.6, 4.9], [0.6, D + 1.3, 0.6], 44)], f, {});
    case 'D3': return camFromKeys([k(s.a, [0.6, D + 1.9, 7.6], [0.6, D + 1.45, 0.6], 50), k(E, [0.7, D + 1.95, 7.1], [0.6, D + 1.5, 0.6], 50)], f, { kicks: [[F.fontes, 0.5], [F.herdou, 0.4]] });
    case 'E1': return camFromKeys([k(s.a, [8, D + 3, 20], [0, 5, 0], 42), k(F.nasceu, [14, 34, 48], [0, 3, 0], 40), k(E, [22, 66, 80], [0, 2, 0], 40)], f, { kicks: [[F.menor, 0.4]] });
    case 'E2': return camFromKeys([k(s.a, [RX + 0.85, 1.95, 2.7], [RX + 0.6, 2.0, -1.5], 44), k(E, [RX + 0.75, 1.95, 2.3], [RX + 0.6, 2.0, -1.5], 42)], f, { kicks: [[F.ar, 0.8]] });
    default: return camFromKeys([k(s.a, [1.3, D + 1.6, 7.0], [1.1, D + 1.55, 1.6], 46), k(F.título - 2, [1.2, D + 1.58, 6.2], [1.1, D + 1.6, 1.6], 46), k(FRAMES + 5, [1.25, D + 1.55, 6.0], [1.0, D + 1.5, 1.6], 44, -2)], f, { kicks: [[F.título, 0.6]] });
  }
};

const LIGHT = { A3: 'room', A4: 'room', E2: 'room', C1: 'home', C2: 'home', C3: 'home', D1: 'hall', D1b: 'hall' };
const DOF = { H1: 7, H2: 8, A1: 5, A1b: 2, A2: 5, A3: 7, A4: 8, B1: 5, B1b: 7, B2: 7, C1: 7, C2: 6, C3: 8, D1: 6, D1b: 6, D2: 7, D3: 6, E1: 1, E2: 8, Z1: 7 };
const CENTER = { A1: [3, 3], A3: [RX, 0], A4: [RX, 0], E2: [RX, 0], C1: [LX, 0], C2: [LX, 0], C3: [LX, 0], D1: [HX, 0], D1b: [HX, 0] };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  applyLight(LIGHTS[LIGHT[id] || 'sea'], CENTER[id] || [1, 0]);
  const flagUp = id === 'B1' ? easeOut(seg(f, s.a + 4, F.independência + 12)) : 1;
  worldAt(f, { t, flagUp, throne: id === 'D2' || id === 'D3', dial: id === 'A3' ? seg(f, s.a, s.b) * 3 : id === 'E2' ? 0.5 : 0 });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = 0; post.vignette = id === 'E1' || id === 'A1b' ? 0.12 : 0.22;
  beginCards(); cast(f, s, t); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const wave = (f, ph = 0) => ({ a: 150 + 12 * Math.sin(f / 30 * 7 + ph), e: 20 + 10 * Math.sin(f / 30 * 7 + ph) });
const roy = (id, f, x, z, king, o = {}) => card(id, king ? K.ROY_KING : K.ROY, x, z, alive(f, 3, { expr: o.expr || 'proud', look: o.look ?? 0, prop: o.prop ?? null, arms: o.arms, legs: o.legs, headTilt: o.headTilt }), { y: o.y ?? D, flip: o.flip, res: o.res });
const crownDrop = (id, f, x, headY, z, a, b, s = 0.42) => { if (f >= b) return; const k = easeIn(seg(f, a - 10, b)); fx(id, x, lerp(headY + 0.9, headY, k), z + 0.05, s, 'crown', crownFx, 0.3 * (1 - k) * Math.sin(f / 30 * 9)); };
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: a coroa cai na cabeça do major; recuo revela o forte no mar ----------
  if (id === 'H1') { const land = F.príncipe + 3, king = f >= land;
    roy('roy', f, 1.0, 1.6, king, { expr: king ? (f < land + 14 ? 'amazed' : 'proud') : 'grin', look: 0.3, prop: { kind: 'flagS', side: 1 }, arms: [{ a: 8, e: 6 }, wave(f)] });
    crownDrop('crw', f, 1.0, D + 2.0, 1.6, 0, land);
    if (king && f < land + 16) { const k = seg(f, land, land + 16); fx('spk', 1.0, D + 2.1, 1.7, 0.7, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); }
    if (f >= F.cabe) fx('gl', -2, D + 6, -6, 2.4, `gl|${q(t, 10)}`, (p) => gulls(p, q(t, 10))); }
  // ---------- H2: "Dá pra virar um." (aponta para quem assiste e pisca) ----------
  if (id === 'H2') roy('roy', f, 1.0, 1.6, true, { expr: f >= F.um_v - 2 ? 'wink' : 'malicia', look: 0, arms: [{ a: 8, e: 6 }, { a: 70 + 6 * Math.sin(t * 6), e: -10, front: true }] });
  // ---------- A1: o major no barco, olhando o forte (MAR DO NORTE, 1967) ----------
  if (id === 'A1') { const by = WORLD.boat.position.y + 0.55, up = f >= F.tomou - 3;
    roy('roy', f, 3.35, 5.3, false, { y: by, expr: up ? 'grin' : 'confident', look: -0.3, arms: [{ a: 8, e: 6 }, up ? { a: 160, e: 10 } : { a: 40, e: 60 }] });
    fx('gl', 6, 7, -4, 2.0, `gl|${q(t, 10)}`, (p) => gulls(p, q(t, 10))); }
  // ---------- A1b: sobe a escada da plataforma abandonada ----------
  if (id === 'A1b') { const k = smooth(seg(f, s.a, F.mar2 + 2)), cl = Math.sin(t * 9);
    roy('roy', f, 2.6, 2.35, false, { y: lerp(0.4, D - 0.6, k), expr: 'grin', look: 0, arms: [{ a: 160 + 12 * cl, e: 20 }, { a: 160 - 12 * cl, e: 20 }], legs: { l: Math.max(0, cl) * 0.4, r: Math.max(0, -cl) * 0.4 } });
    fx('gl', -4, 12, -10, 3.0, `gl|${q(t, 10)}`, (p) => gulls(p, q(t, 10))); }
  // ---------- A2: expulsou os piratas da rádio ----------
  if (id === 'A2') { const ex = f >= F.expulsou - 2, run = seg(f, F.piratas - 2, F.lá + 4);
    roy('roy', f, 0.0, 1.4, false, { expr: ex ? 'stubborn' : 'suspicious', look: 0.6, arms: [{ a: 8, e: 6 }, ex ? { a: 95, e: 0 } : { a: 20, e: 30 }] });
    for (let i = 0; i < 2; i++) { const x0 = 1.5 + i * 0.75, x = lerp(x0, 5.4 + i, easeIn(run)), wl = run > 0 ? walkLegs(t + i * 0.2, 2.6, 0.45) : { legs: {}, bob: 0 };
      card('dj' + i, K.DJ(i), x, 0.8 + i * 0.5, alive(f, 20 + i, { expr: ex ? 'shock' : 'grin', look: ex ? -0.7 : 0, sweat: ex ? 1 : 0, prop: i ? { kind: 'earpiece', side: 1 } : { kind: 'mic', side: 1 },
        arms: run > 0 ? [{ a: 150, e: 30 }, { a: 150, e: 30 }] : [{ a: 8 + 20 * Math.abs(Math.sin(t * 5 + i)), e: 30 }, { a: 50, e: 90 }], ...wl }), { y: D + (wl.bob || 0) + (run > 0 ? 0 : 0.05 * Math.abs(Math.sin(t * 5 + i))), res: 'hi' }); }
    if (f >= F.lá - 2) { const k = seg(f, F.lá - 2, F.lá + 16); fx('spl', 3.0, D + 1.2, 1.6, 0.7, `spl|${q(k, 12)}`, (p) => splashFx(p, k)); } }
  // ---------- A3: queria montar a própria rádio ----------
  if (id === 'A3') { roy('roy', f, RX + 0.6, -1.0, false, { y: 0, expr: 'hopeful', look: -0.2, prop: { kind: 'mic', side: 1 }, arms: [{ a: 50 + 10 * Math.sin(t * 4), e: 70, front: true }, { a: 60, e: 100, front: true }] });
    fx('air', RX + 0.6, 2.95, -2.1, 0.55, 'air0', (p) => onAir(p, false)); }
  // ---------- A4: e nunca transmitiu nada ----------
  if (id === 'A4') { const fl = f >= F.nunca && f < F.transmitiu && Math.floor((f - F.nunca) / 3) % 3 === 0, tap = f >= F.transmitiu - 2 && f < F.nada;
    roy('roy', f, RX + 0.6, -1.0, false, { y: 0, expr: f >= F.nada - 2 ? 'embarrassed' : 'deadpan', look: 0, prop: { kind: 'mic', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 60 + (tap ? 15 * Math.abs(Math.sin(t * 14)) : 0), e: 100, front: true }] });
    fx('air', RX + 0.6, 2.95, -2.1, 0.55, `air${fl ? 1 : 0}`, (p) => onAir(p, fl));
    if (f >= F.nada - 2) { const g = spring(seg(f, F.nada - 2, F.nada + 8), 8, 4); fx('bal', RX + 1.05, 2.3, -0.8, 0.42 * g, 'dots', (p) => balloon(p, 1, '. . .', 70));
      fx('cri', RX + 0.1, 1.0, -0.6, 0.45, `cri|${q(t, 10)}`, (p) => cricket(p, q(t, 10))); } }
  // ---------- B1: declarou independência (iça a bandeira) ----------
  if (id === 'B1') { const pull = Math.sin(t * 10);
    roy('roy', f, 2.9, -0.7, false, { expr: 'proud', look: 0.5, arms: [{ a: 160 + 10 * pull, e: 20 }, { a: 160 - 10 * pull, e: 20 }], headTilt: -8 }); }
  // ---------- B1b: "o Principado de Sealand" (continência + carimbo) ----------
  if (id === 'B1b') { roy('roy', f, 2.5, -0.5, false, { expr: 'proud', look: 0, arms: [{ a: 8, e: 6 }, { a: 135, e: 125 }] });
    if (f >= F.principado - 2) { const k = seg(f, F.principado - 2, F.principado + 6); fx('stp', 2.45, D + 2.4, 0.8, 0.62, `stp|${q(k, 10)}`, (p) => stampTxt(p, k, 'PRINCIPADO'), 0.04 * Math.sin(t * 2.6)); } }
  // ---------- B2: com bandeira e tudo ----------
  if (id === 'B2') { if (f >= F.bandeira - 2) { const k = seg(f, F.bandeira - 2, F.bandeira + 16); fx('spk', 4.7, D + 4.6, -1.5, 1.4, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); }
    fx('gl', 3.0, D + 6.2, -6, 2.2, `gl|${q(t, 10)}`, (p) => gulls(p, q(t, 10))); }
  // ---------- C1: e sim, dá pra virar príncipe (a coroa cai no espectador) ----------
  if (id === 'C1') { const land = F.príncipe2 + 1, king = f >= land;
    card('vw', king ? K.VIEWER_KING(0) : K.VIEWER(0), LX, -0.3, alive(f, 7, { expr: king ? (f < land + 14 ? 'amazed' : 'proud') : 'hopeful', look: king ? 0 : 0.4, arms: king ? [{ a: 150, e: 30 }, { a: 150, e: 30 }] : [{ a: 8, e: 6 }, { a: 50, e: 100, front: true }] }));
    crownDrop('crw', f, LX, 2.0, -0.3, s.a + 14, land);
    if (king && f < land + 16) { const k = seg(f, land, land + 16); fx('spk', LX, 2.1, -0.2, 0.7, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); } }
  // ---------- C2: basta pagar uma taxinha pro príncipe ----------
  if (id === 'C2') { const ent = easeOut(seg(f, s.a, F.pagar + 4)), toss = seg(f, F.taxinha - 8, F.taxinha + 2), wl = ent < 1 ? walkLegs(t, 2.4, 0.4) : { legs: {}, bob: 0 };
    card('vw', K.VIEWER_KING(0), LX - 0.6, -0.3, alive(f, 7, { expr: toss > 0 && toss < 1 ? 'hopeful' : 'proud', look: 0.6, prop: toss > 0 ? null : { kind: 'coin', side: 1 }, arms: [{ a: 8, e: 6 }, toss > 0 ? { a: 100 + 40 * toss, e: 20 } : { a: 60, e: 90, front: true }] }));
    roy('roy', f, lerp(LX + 3.4, LX + 0.75, ent), -0.1, true, { y: wl.bob, expr: f >= F.príncipe3 - 2 ? 'malicia' : 'grin', look: -0.6, prop: { kind: 'box', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 60, e: 80, front: true }], legs: wl.legs });
    if (toss > 0 && toss < 1) { const x = lerp(LX - 0.3, LX + 0.5, toss), y = 1.35 + 0.8 * Math.sin(Math.PI * toss); fx('coin', x, y, 0.1, 0.18, 'coin', coinFx, toss * 6); }
    if (f >= F.taxinha + 2 && f < F.taxinha + 20) { const k = seg(f, F.taxinha + 2, F.taxinha + 20); fx('spk', LX + 0.55, 1.4, 0.1, 0.5, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); } }
  // ---------- C3: nobreza de bolso, né? Literalmente ----------
  if (id === 'C3') { const out = f >= F.bolso - 3, mal = f >= F.literalmente - 2;
    card('vw', K.VIEWER_KING(0), LX, -0.3, alive(f, 7, { expr: mal ? 'malicia' : out ? 'think' : 'proud', look: mal ? 0 : -0.3, headTilt: out && !mal ? 10 : 0, arms: [{ a: 8, e: 6 }, { a: 30, e: 120, front: true }] }));
    if (out) { const g = spring(seg(f, F.bolso - 3, F.bolso + 6), 8, 4); fx('mini', LX - 0.17, 1.12 + 0.08 * g, -0.12, 0.16 * g, 'crown', crownFx, 0.06 * Math.sin(t * 5)); } }
  // ---------- D1: mas quem é o príncipe hoje? ----------
  if (id === 'D1') card('tw', K.TOWN(0), HX + 0.1, 0.9, alive(f, 9, { expr: 'think', look: -0.4, headTilt: 8, arms: [{ a: 8, e: 6 }, { a: 140, e: 150 + 10 * Math.sin(t * 8) }] }));
  // ---------- D1b: depende de quem você pergunta ----------
  if (id === 'D1b') { for (let i = 0; i < 2; i++) { const sh = Math.sin(t * 7 + i * 2);
      card('ar' + i, K.TOWN(i ? 3 : 1), HX + (i ? 1.05 : -1.05), 0.6, alive(f, 10 + i, { expr: 'stubborn', look: i ? -0.6 : 0.6, headTilt: 6 * sh, arms: [{ a: 8, e: 6 }, { a: 140 + 6 * sh, e: 10 }] }), { flip: !i }); }
    if (f >= F.pergunta - 2) { const g = spring(seg(f, F.pergunta - 2, F.pergunta + 8), 8, 4); fx('q', HX, 2.6, 0.9, 0.45 * g, 'q', qmark, 0.05 * Math.sin(t * 4)); } }
  // ---------- D2/D3: o trono vazio; as fontes não concordam ----------
  if (id === 'D2' || id === 'D3') { const hop = id === 'D3' && f >= F.herdou - 2 ? Math.abs(Math.sin((f - F.herdou + 2) / 30 * 7)) : 0, lean = id === 'D3' && f >= F.herdou - 2 ? Math.sin((f - F.herdou) / 30 * 3.5) : 0;
    fx('crw', 0.6 + 0.25 * lean, D + 1.05 + 0.35 * hop, 0.8, 0.42, 'crown', crownFx, -0.35 * lean + 0.04 * Math.sin(t * 2));
    const gl = (f % 45) / 45; if (gl < 0.4) fx('spk', 0.7, D + 1.3, 0.9, 0.35, `spk|${q(gl / 0.4, 10)}`, (p) => sparkleFx(p, gl / 0.4));
    fx('gl', -2, D + 6, -6, 2.2, `gl|${q(t, 10)}`, (p) => gulls(p, q(t, 10)));
    if (id === 'D3') for (let i = 0; i < 2; i++) { const a = F.fontes - 2 + i * 4; if (f < a) continue; const g = backOut(seg(f, a, a + 8)), no = f >= F.concordam - 2 ? 0.18 * Math.sin((f - F.concordam) / 30 * 16 + i * 3) : 0;
      fx('bk' + i, i ? 1.5 : -0.3, D + 1.55, 1.8, 0.48 * g, i ? 'bkB' : 'bkA', (p) => bookFx(p, i ? 'FONTE B' : 'FONTE A', i ? '#2f6a9a' : '#a8243a'), no + (i ? 0.08 : -0.08)); } }
  // ---------- E1: o menor país do mundo (do alto) ----------
  if (id === 'E1') { roy('roy', f, 1.0, 1.6, true, { expr: 'proud', look: 0.3, prop: { kind: 'flagS', side: 1 }, arms: [{ a: 8, e: 6 }, wave(f)] });
    fx('gl', 4, D + 8, 4, 3.0, `gl|${q(t, 10)}`, (p) => gulls(p, q(t, 10))); }
  // ---------- E2: uma rádio que nunca saiu do ar ----------
  if (id === 'E2') { const fl = f >= F.nunca2 && f < F.ar - 2 && Math.floor((f - F.nunca2) / 3) % 2 === 0;
    roy('roy', f, RX + 0.6, -1.0, true, { y: 0, expr: f >= F.ar - 2 ? 'wink' : 'sheepish', look: 0, arms: f >= F.ar - 2 ? [{ a: 60, e: 100 }, { a: 60, e: 100 }] : [{ a: 8, e: 6 }, { a: 60, e: 100, front: true }], prop: f >= F.ar - 2 ? null : { kind: 'mic', side: 1 } });
    fx('air', RX + 0.6, 2.95, -2.1, 0.55, `air${fl ? 1 : 0}`, (p) => onAir(p, fl)); }
  // ---------- Z1: qual título você escolheria? (laço com o começo) ----------
  if (id === 'Z1') { roy('roy', f, 1.0, 1.6, true, { expr: f >= F.título - 2 ? 'wink' : 'grin', look: 0.3, prop: { kind: 'flagS', side: 1 }, arms: [{ a: 8, e: 6 }, wave(f)] });
    const TT = [[F.se, 'DUQUE?'], [F.nobre, 'BARÃO?'], [F.mentira, 'CONDE?'], [F.qual, 'LORDE?'], [F.título, 'E VOCÊ?']];
    let cur = null; for (const [a, txt] of TT) if (f >= a - 2) cur = [a, txt];
    if (cur) { const g = spring(seg(f, cur[0] - 2, cur[0] + 6), 8, 4); fx('bal', 1.75, D + 2.75, 1.9, 0.5 * (0.7 + 0.3 * g), `tb|${cur[1]}`, (p) => balloon(p, 1, cur[1], cur[1].length > 6 ? 50 : 58), -0.04); } }
};
