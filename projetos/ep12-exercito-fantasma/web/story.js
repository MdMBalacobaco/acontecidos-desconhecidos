// story.js — EP12 "O exército fantasma" (≈40 s). Ângulo virality: resultado primeiro. Quadro 0 já em movimento: um soldado bombeando
// e um tanque de borracha inflando (≥ 50 % do quadro); antes de 1,5 s o alemão de binóculo leva o susto. Sem insígnias nazistas.
// Corte a cada ~1,5–3 s; final em laço (bomba de novo) + CTA "Comenta BORRACHA".
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1207;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['tanque'], ['borracha'], ['enganou'], ['nazistas'], ['segunda'], ['guerra'], ['uma'], ['unidade'], ['secreta'], ['americana'], ['mil'], ['cem'], ['soldados'], ['não'], ['atirava'], ['enchia'],
    ['muitos'], ['artistas'], ['pintores'], ['designers'], ['enchiam'], ['tanques'], ['borracha', 'borracha2'], ['longe'], ['pareciam'], ['verdade'], ['cada'], ['pesava'], ['quarenta'], ['quilos'], ['tocavam'],
    ['altofalantes'], ['barulho'], ['motores'], ['e', 'e_rad'], ['mandavam'], ['mensagens'], ['falsas'], ['rádio'], ['enquanto'], ['inimigo'], ['olhava'], ['exército'], ['fantasma'], ['o', 'o_ver'], ['exército', 'exército2'],
    ['verdade', 'verdade2'], ['atacava'], ['outro'], ['lado'], ['fizeram'], ['vinte'], ['vezes'], ['estimam'], ['salvaram'], ['quinze'], ['trinta'], ['vidas'], ['eles'], ['precisavam'], ['encher'], ['o', 'o_saco'], ['saco'],
    ['inimigo', 'inimigo2'], ['e', 'e_enc'], ['encheram'], ['o', 'o_seg'], ['segredo'], ['durou'], ['quarenta', 'quarenta2'], ['anos'], ['em', 'em_22'], ['dois'], ['ganharam'], ['medalha'], ['ouro'], ['congresso'], ['americano'],
    ['comenta'], ['borracha', 'borracha3'], ['fixadas']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.enganou - 3], ['A1', F.segunda - 3], ['A2', F.uma - 2], ['A3', F.não - 6], ['B1', F.muitos - 3], ['B2', F.enchiam - 3], ['B3', F.longe - 9], ['B4', F.cada - 3], ['C1', F.tocavam - 3],
    ['C2', F.e_rad - 2], ['D1', F.enquanto - 3], ['D2', F.o_ver - 2], ['D3', F.outro - 4], ['E1', F.fizeram - 3], ['E2', F.estimam - 3], ['F1', F.eles - 3], ['F2', F.o_saco - 2], ['G1', F.o_seg - 2], ['G2', F.em_22 - 2], ['Z1', F.comenta - 3]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1, INKC = '#241726';
const HX = 30, GX = -100, RX = 100, CX = 200;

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
const GE = K.GERMAN, GI = K.GI;
const RED = (k) => { const a = [0xf0, 0xc8, 0xa0], b = [0xe8, 0x70, 0x6a]; return '#' + a.map((v, i) => Math.round(lerp(v, b[i], k)).toString(16).padStart(2, '0')).join(''); };

// ---------------- desenhos de efeito (300x500) ----------------
const sparkleFx = (p, k) => { for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 40 + 90 * k, x = 150 + r * Math.cos(a), y = 300 + r * Math.sin(a), s = 18 * (1 - k) + 4; p.poly([[x, y - s * 2], [x + s * 0.5, y - s * 0.5], [x + s * 2, y], [x + s * 0.5, y + s * 0.5], [x, y + s * 2], [x - s * 0.5, y + s * 0.5], [x - s * 2, y], [x - s * 0.5, y - s * 0.5]], '#ffe27a', 4); } };
const bang = (p, k) => { p.g.save(); p.g.globalAlpha = 1 - k; for (let i = 0; i < 8; i++) { const a = i * 0.785; p.stroke([[150 + 50 * Math.cos(a), 300 + 50 * Math.sin(a)], [150 + (90 + 80 * k) * Math.cos(a), 300 + (90 + 80 * k) * Math.sin(a)]], 10, '#ffffff'); } p.g.restore(); };
const airLines = (p, t) => { for (let i = 0; i < 3; i++) { const ph = (t * 2.4 + i / 3) % 1; p.arc(150, 300, 30 + 90 * ph, 24 + 70 * ph, 200, 340, 7 * (1 - ph) + 1, '#ffffff'); } };
const exclam = (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(0.12); K.drawText(p, '!', 0, 0, 220, '#ffe27a', 'bold', 14); p.g.restore(); };
const stampTxt = (p, k, txt, col = '#c0302a') => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.12); const s = 1 + 0.6 * (1 - k); p.g.scale(s, s); p.g.globalAlpha = Math.min(1, k * 2);
  p.g.strokeStyle = col; p.g.lineWidth = 10; p.g.strokeRect(-140, -50, 280, 100); K.drawText(p, txt, 0, 4, 58, col, 'bold', 0); p.g.restore(); };
const canvasArt = (p, k) => { p.poly([[30, 120], [270, 120], [270, 400], [30, 400]], '#f4efe2', 7); p.clip([[30, 120], [270, 120], [270, 400], [30, 400]], () => {
  const n = Math.round(9 * k); for (let i = 0; i < n; i++) p.ell(60 + (i % 3) * 90, 170 + Math.floor(i / 3) * 80, 52, 34, ['#6a7a44', '#4a5a30', '#8a7a4a'][i % 3], 0);
  if (k > 0.6) { p.ell(150, 300, 80, 34, '#4a5a30', 5); p.ell(140, 262, 40, 20, '#4a5a30', 5); p.stroke([[170, 260], [250, 256]], 10, '#4a5a30'); } });
  p.stroke([[60, 400], [40, 490]], 8, '#7a5a3a'); p.stroke([[240, 400], [260, 490]], 8, '#7a5a3a'); };
const binocView = (p) => { const g = p.g; g.save(); g.fillStyle = '#0c0c10'; g.fillRect(0, 0, 300, 500); g.globalCompositeOperation = 'destination-out'; for (const x of [115, 185]) { g.beginPath(); g.arc(x, 300, 76, 0, Math.PI * 2); g.fill(); } g.restore(); };
const soundWaves = (p, t) => { for (let i = 0; i < 4; i++) { const ph = (t * 1.8 + i / 4) % 1; p.arc(250, 300, 30 + 200 * ph, 40 + 220 * ph, 140, 220, 10 * (1 - ph) + 2, '#ffffff'); } K.drawText(p, 'VRUUUM', 130, 170, 52, '#ffe27a', 'bold', 8); };
const radioBal = (p, k) => { p.g.save(); p.g.translate(150, 300); p.g.scale(k, k); p.g.translate(-150, -300); p.poly([[14, 190], [286, 190], [286, 340], [120, 340], [70, 400], [80, 340], [14, 340]], '#ffffff', 7);
  K.drawText(p, 'TANQUES', 150, 240, 44, INKC); K.drawText(p, 'CHEGANDO!', 150, 292, 44, INKC); p.g.restore(); };
const mapPins = (p, n) => { p.poly([[10, 110], [290, 110], [290, 420], [10, 420]], '#9ac0dc', 7); p.poly([[30, 420], [24, 300], [80, 250], [100, 180], [160, 150], [220, 130], [290, 140], [290, 420]], '#e8dcb0', 4);
  for (let i = 0; i < n; i++) { const x = 70 + 200 * rnd(i, 1), y = 200 + 200 * rnd(i, 2); p.stroke([[x, y], [x, y - 22]], 4); p.ell(x, y - 26, 9, 9, '#c0302a', 3); } K.drawText(p, String(n), 240, 170, 50, INKC, 'bold', 8); };
const steam = (p, t) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const ph = (t * 1.6 + j / 3) % 1, sx = i ? 1 : -1; p.ell(150 + sx * (70 + 40 * ph), 360 - 200 * ph, 18 + 24 * ph, 16 + 20 * ph, `rgba(255,255,255,${0.9 * (1 - ph)})`, 4); } };
const folder = (p, k, yr) => { p.poly([[30, 160], [130, 160], [150, 190], [270, 190], [270, 430], [30, 430]], '#c9a86a', 7); stampTxt(p, 1, 'SECRETO'); p.g.save(); p.g.globalAlpha = 0.9;
  p.poly([[200, 330], [260, 330], [260, 400], [200, 400]], '#c9ccd4', 5); p.arc(230, 330, 20, 26, 180, 360, 7, '#c9ccd4'); p.g.restore(); K.drawText(p, String(yr), 110, 380, 44, INKC, 'bold', 6); };
const medalFx = (p, k) => { p.poly([[120, 60], [180, 60], [170, 200], [130, 200]], '#2f6a9a', 6); p.ell(150, 280, 84, 84, '#e8b53a', 8); p.ell(150, 280, 62, 62, '#f2cf5a', 5); p.ell(150, 280, 26, 26, '#e8b53a', 4);
  if (k > 0) sparkleFx(p, k); };
const comment = (p, k) => { p.g.save(); p.g.translate(150, 300); p.g.scale(k, k); p.g.translate(-150, -300);
  p.poly([[10, 200], [290, 200], [290, 360], [120, 360], [70, 410], [80, 360], [10, 360]], '#ffffff', 7); K.drawText(p, 'BORRACHA', 150, 282, 50, '#4a7a34', 'bold', 0); p.g.restore(); };
const numTag = (p, s) => { p.ell(150, 300, 96, 70, '#ffe27a', 7); K.drawText(p, s, 150, 306, 64, INKC); };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [HX - 0.4, 1.3, 6.6], [HX + 0.1, 1.45, 0], 50, -3), k(F.borracha + 6, [HX - 0.3, 1.4, 7.2], [HX + 0.1, 1.6, 0], 50, 1), k(E, [HX - 0.2, 1.45, 7.5], [HX + 0.1, 1.65, 0], 50)], f, { kicks: [[F.borracha, 0.5]] });
    case 'H2': return camFromKeys([k(s.a, [GX + 0.3, 1.7, 3.0], [GX + 0.1, 1.8, 0], 44, 2), k(F.nazistas, [GX + 0.2, 1.8, 2.5], [GX + 0.1, 1.85, 0], 42), k(E, [GX + 0.15, 1.85, 2.3], [GX + 0.1, 1.9, 0], 40)], f, { kicks: [[F.nazistas, 1.0]] });
    case 'A1': return camFromKeys([k(s.a, [-6, 2.5, 22], [0, 2.5, -10], 48), k(E, [-3, 3.5, 18], [0, 2.5, -10], 46)], f, {});
    case 'A2': return camFromKeys([k(s.a, [0, 1.6, 6.0], [0, 1.4, 0], 50), k(F.mil - 2, [0, 1.7, 6.6], [0, 1.45, 0], 52), k(E, [0, 1.9, 7.6], [0, 1.5, 0], 56)], f, { kicks: [[F.secreta, 0.6], [F.mil, 0.4]] });
    case 'A3': return camFromKeys([k(s.a, [HX - 1.9, 1.45, 5.6], [HX - 1.9, 1.45, 0], 46), k(F.enchia - 2, [HX - 1.6, 1.55, 6.0], [HX - 1.3, 1.5, 0], 48), k(E, [HX - 1.2, 1.6, 7.2], [HX - 0.9, 1.6, 0], 50)], f, { kicks: [[F.enchia, 0.6]] });
    case 'B1': return camFromKeys([k(s.a, [-22.6, 1.6, 11.6], [-23, 1.5, 7], 46), k(E, [-22.9, 1.6, 10.8], [-23.1, 1.5, 7], 44)], f, { kicks: [[F.pintores, 0.4], [F.designers, 0.4]] });
    case 'B2': return camFromKeys([k(s.a, [-4.2, 1.7, 7.0], [-2.6, 1.5, -2], 52, -2), k(E, [-3.2, 1.9, 8.2], [-2.2, 1.5, -2], 54, 1)], f, { kicks: [[F.tanques, 0.5]] });
    case 'B3': return camFromKeys([k(s.a, [0, 3, 40], [0, 1.5, -2], 18), k(E, [0, 3, 38], [0, 1.5, -2], 16)], f, { kicks: [[F.verdade, 0.5]] });
    case 'B4': return camFromKeys([k(s.a, [HX - 0.2, 1.2, 8.6], [HX + 0.1, 2.5, 0], 54), k(E, [HX - 0.1, 1.3, 8.0], [HX + 0.1, 2.6, 0], 54)], f, { kicks: [[F.quarenta, 0.6]] });
    case 'C1': return camFromKeys([k(s.a, [9.4, 1.8, 15.5], [12.6, 2.4, 6.5], 50, 2), k(E, [9.8, 1.9, 14.5], [12.6, 2.5, 6.5], 48, -1)], f, { kicks: [[F.motores, 0.8]] });
    case 'C2': return camFromKeys([k(s.a, [RX + 0.7, 1.5, 3.0], [RX + 0.5, 1.4, -1.2], 46), k(E, [RX + 0.6, 1.55, 2.5], [RX + 0.5, 1.45, -1.2], 44)], f, { kicks: [[F.falsas, 0.6]] });
    case 'D1': return camFromKeys([k(s.a, [GX + 1.2, 1.6, 3.6], [GX + 0.3, 1.8, 0], 46, 2), k(E, [GX + 0.9, 1.7, 3.1], [GX + 0.3, 1.85, 0], 44)], f, { kicks: [[F.fantasma, 0.4]] });
    case 'D2': return camFromKeys([k(s.a, [27, 1.3, -11], [30, 1.9, -22], 52), k(E, [26, 1.4, -12], [28, 1.9, -22], 52)], f, { kicks: [[F.atacava, 0.6]] });
    case 'D3': return camFromKeys([k(s.a, [GX + 0.9, 1.7, 3.1], [GX + 0.3, 1.85, 0], 44), k(E, [GX + 0.6, 1.8, 2.6], [GX + 0.2, 1.9, 0], 42)], f, { kicks: [[F.lado, 0.9]] });
    case 'E1': return camFromKeys([k(s.a, [RX - 1.6, 2.3, 1.2], [RX - 1.6, 2.4, -2.3], 46), k(E, [RX - 1.6, 2.35, 0.9], [RX - 1.6, 2.4, -2.3], 44)], f, { kicks: [[F.vinte, 0.5]] });
    case 'E2': return camFromKeys([k(s.a, [0.6, 1.5, 7.4], [0, 1.6, 0], 50, -1), k(E, [0.3, 1.55, 6.6], [0, 1.65, 0], 48, 1)], f, { kicks: [[F.quinze, 0.4]] });
    case 'F1': return camFromKeys([k(s.a, [HX - 1.3, 1.5, 6.4], [HX - 1.7, 1.5, 2.8], 46), k(F.encher, [HX - 1.5, 1.5, 5.8], [HX - 1.8, 1.55, 2.8], 44), k(E, [HX - 1.6, 1.55, 5.5], [HX - 1.8, 1.6, 2.8], 42)], f, { kicks: [[F.encher, 0.5]] });
    case 'F2': return camFromKeys([k(s.a, [GX + 0.2, 1.8, 3.0], [GX + 0.1, 1.85, 0], 44), k(F.encheram - 2, [GX + 0.15, 1.85, 2.3], [GX + 0.1, 1.9, 0], 40), k(E, [GX + 0.1, 1.9, 2.9], [GX + 0.1, 1.9, 0], 44, 0, 'out')], f, { kicks: [[F.encheram, 1.4]] });
    case 'G1': return camFromKeys([k(s.a, [RX + 0.6, 1.6, 2.6], [RX + 0.6, 1.6, -1], 44, -2), k(E, [RX + 0.6, 1.6, 2.2], [RX + 0.6, 1.6, -1], 42, 1)], f, { kicks: [[F.segredo, 0.4]] });
    case 'G2': return camFromKeys([k(s.a, [CX + 0.4, 1.5, 2.4], [CX + 0.25, 1.5, -1.5], 48), k(F.medalha - 2, [CX + 0.35, 1.55, 1.9], [CX + 0.25, 1.55, -1.5], 46), k(E, [CX + 0.3, 1.6, 1.5], [CX + 0.25, 1.6, -1.5], 44)], f, { kicks: [[F.medalha, 0.5], [F.ouro, 0.4]] });
    default: return camFromKeys([k(s.a, [HX - 0.2, 1.45, 7.6], [HX + 0.1, 1.7, 0], 50), k(F.borracha3 - 2, [HX - 0.3, 1.45, 7.3], [HX + 0.1, 1.7, 0], 50), k(FRAMES + 5, [HX - 0.35, 1.45, 7.0], [HX + 0.1, 1.7, 0], 50)], f, { kicks: [[F.borracha3, 0.6]] });
  }
};

const LIGHT = { C2: 'tent', E1: 'tent', G1: 'tent', G2: 'hall', E2: 'dawn' };
const DOF = { H1: 6, H2: 8, A1: 3, A2: 5, A3: 6, B1: 8, B2: 4, B3: 2, B4: 5, C1: 5, C2: 8, D1: 8, D2: 3, D3: 8, E1: 8, E2: 5, F1: 8, F2: 8, G1: 8, G2: 8, Z1: 6 };
const CENTER = { H1: [HX, 0], A3: [HX, 0], B4: [HX, 0], F1: [HX, 0], Z1: [HX, 0], H2: [GX, 0], D1: [GX, 0], D3: [GX, 0], F2: [GX, 0], C2: [RX, -1], E1: [RX, -1], G1: [RX, -1], G2: [CX, -1], B1: [-23, 2], C1: [14, 6], D2: [30, -20] };
const pumpPh = (f, per = 14) => Math.abs(Math.sin(((f / per) % 1) * Math.PI));

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  applyLight(LIGHTS[LIGHT[id] || 'field'], CENTER[id] || [0, 0]);
  const inflate = id === 'H1' ? 0.42 + 0.58 * easeOut(seg(f, 0, F.borracha + 10)) : id === 'A3' ? (f < F.enchia - 4 ? 0.1 : 0.1 + 0.9 * easeOut(seg(f, F.enchia - 4, s.b - 4))) : id === 'Z1' ? 1 - 0.08 * seg(f, F.borracha3, F.borracha3 + 10) * (1 - seg(f, F.borracha3 + 10, F.borracha3 + 20)) : 1;
  const real = id === 'D2' ? lerp(38, 8, seg(f, s.a, s.b)) : 60;
  worldAt(f, { t, inflate, row: id === 'B2' ? seg(f, s.a, F.borracha2 + 6) : null, real, horn: id === 'C1' ? 1 : 0 });
  WORLD.hero.position.y = id === 'B4' ? 1.35 + 0.3 * easeOut(seg(f, F.pesava - 4, F.quarenta)) + 0.06 * Math.sin(t * 6) : 0;
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = 0; post.vignette = id === 'B3' ? 0.1 : 0.22;
  beginCards(); cast(f, s, t); endCards();
  for (const [k, c] of cards) if (k.startsWith('x_')) c.m.castShadow = false; // efeitos não sujam o tanque com sombra
};

// ---------------- elenco por tomada ----------------
const pumper = (id, f, t, x, z, o = {}) => { const ph = pumpPh(f, o.per || 14);
  card(id, GI(o.v || 0), x, z, alive(f, 3, { expr: o.expr || 'grin', look: o.look ?? 0.6, tilt: 4 * ph, prop: { kind: 'pump', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 40 + 20 * ph, e: 40 - 20 * ph, front: true }] }), { y: -0.06 * ph, flip: o.flip }); };
const binocMan = (id, f, x, z, o = {}) => card(id, GE(o.v || 0), x, z, alive(f, 11 + (o.v || 0), { expr: o.expr || 'stern', look: o.look ?? 0, sweat: o.sweat, tilt: o.tilt || 0, prop: o.down ? null : { kind: 'binoc', side: 1 },
  arms: o.down ? [{ a: 8, e: 6 }, { a: 20, e: 20 }] : [{ a: 30, e: 150, front: true }, { a: 30, e: 150, front: true }], ...(o.skin ? {} : {}) }), { flip: o.flip, res: o.res || 'hi' });
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: bombeando o tanque de borracha ----------
  if (id === 'H1') { pumper('gi', f, t, HX - 0.62, 3.3, { per: 9, expr: f >= F.borracha ? 'proud' : 'grin', look: 0.7 });
    fx('air', HX + 0.05, 1.1, 2.9, 0.5, `air|${q(t, 10)}`, (p) => airLines(p, q(t, 10)), -0.6);
    if (f >= F.borracha) { const k = seg(f, F.borracha, F.borracha + 14); fx('spk', HX + 0.4, 3.0, 1.5, 0.8, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); } }
  // ---------- H2: o alemão de binóculo leva o susto ----------
  if (id === 'H2') { const sh = f >= F.nazistas - 2; binocMan('ge', f, GX + 0.1, 0, { expr: sh ? 'shock' : 'squint', sweat: sh ? 1 : 0, tilt: sh ? 6 * Math.sin(t * 22) : 0 });
    if (sh && f < F.nazistas + 18) { const g = spring(seg(f, F.nazistas - 2, F.nazistas + 8), 8, 4); fx('ex', GX + 0.42, 2.45, 0.2, 0.3 * g, 'ex', exclam); } }
  // ---------- A1: Europa, 1944 — a coluna marchando ----------
  if (id === 'A1') for (let i = 0; i < 6; i++) { const wl = walkLegs(t + i * 0.17, 1.8, 0.35); card('m' + i, GI(i), lerp(-10, -4, seg(f, s.a, s.b)) + i * 1.3, 4 - (i % 2) * 1.2, alive(f, 30 + i, { expr: 'neutral', look: 0.6, ...wl }), { y: wl.bob, res: 'lo' }); }
  // ---------- A2: unidade secreta, 1.100 soldados ----------
  if (id === 'A2') { for (let i = 0; i < 10; i++) { const a = (i < 3 ? s.a : F.mil - 6) + i * 3, g = backOut(seg(f, a, a + 8)); if (g <= 0.01) continue;
      card('g' + i, GI(i), (i < 5 ? -1.6 : -1.2) + (i % 5) * (i < 5 ? 0.8 : 0.6), (i < 5 ? 1.4 : 0.4), alive(f, 30 + i, { expr: i % 3 ? 'confident' : 'grin', look: 0 }), { s: g, res: i < 5 ? 'mid' : 'lo' }); }
    if (f >= F.secreta - 2) { const k = seg(f, F.secreta - 2, F.secreta + 6); fx('sec', 0.1, 2.75, 1.8, 0.8, `sec|${q(k, 10)}`, (p) => stampTxt(p, k, 'SECRETO'), 0.04 * Math.sin(t * 2.6)); } }
  // ---------- A3: não atirava — enchia ----------
  if (id === 'A3') { const no = f >= F.não - 2 && f < F.enchia - 4, pump = f >= F.enchia - 4;
    if (!pump) card('gi', GI(0), HX - 1.9, 2.7, alive(f, 3, { expr: no ? 'smug' : 'stern', look: 0, headTilt: no ? 12 * Math.sin((f - F.não) / 30 * 14) : 0, prop: { kind: 'pump', side: 1 }, arms: [{ a: 70, e: 60, front: true }, { a: 80, e: 10, front: true }] }));
    else pumper('gi', f, t, HX - 1.9, 2.7, { per: 9, expr: 'grin', look: 0.6 }); }
  // ---------- B1: artistas — pintores e designers ----------
  if (id === 'B1') { const k = seg(f, s.a, F.designers + 6);
    card('ar', K.ARTIST_GI(0), -23.9, 7.2, alive(f, 5, { expr: f >= F.pintores ? 'proud' : 'think', look: 0.6, prop: { kind: 'brush', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 80 + 25 * Math.sin(t * 9), e: 40 }] }));
    fx('art', -22.75, 1.35, 7.3, 0.75, `art|${q(k, 12)}`, (p) => canvasArt(p, k));
    if (f >= F.designers - 4) { const g = backOut(seg(f, F.designers - 4, F.designers + 4)); card('ds', K.ARTIST_GI(1), -21.9, 6.4, alive(f, 6, { expr: 'think', look: -0.6, prop: { kind: 'ruler', side: 1 } }), { s: g, flip: true, res: 'mid' }); } }
  // ---------- B2: enchiam tanques (a fila inflando) ----------
  if (id === 'B2') for (let i = 0; i < 3; i++) pumper('p' + i, f + i * 4, t, -4.4 + i * 1.9, 2.2 - (i % 2) * 0.9, { v: i, per: 10, look: 0.5 });
  // ---------- B3: de longe, pareciam de verdade (binóculo) ----------
  if (id === 'B3') { fx('bv', 0, 2.64, 30, 1.8, 'bv', binocView); if (f >= F.verdade - 2) { const k = seg(f, F.verdade - 2, F.verdade + 14); fx('spk', 0, 2.6, 0, 3, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); } }
  // ---------- B4: cada um pesava uns 40 quilos (dois erguem o tanque) ----------
  if (id === 'B4') { const up = f >= F.pesava - 4;
    for (let i = 0; i < 2; i++) card('l' + i, GI(i + 1), HX - 1.2 + i * 2.3, 1.2, alive(f, 12 + i, { expr: up ? 'proud' : 'confident', look: i ? -0.4 : 0.4, arms: [{ a: 165, e: 10 }, { a: 165, e: 10 }] }), { flip: i === 1, y: 0.05 * Math.sin(t * 6) });
    if (f >= F.quarenta - 2) { const g = spring(seg(f, F.quarenta - 2, F.quarenta + 8), 8, 4); fx('kg', HX + 0.1, 1.1, 3.0, 0.7 * g, 'kg', (p) => numTag(p, '40 kg')); } }
  // ---------- C1: alto-falantes com barulho de motores ----------
  if (id === 'C1') { fx('snd', 11.4, 2.9, 7.4, 1.2, `sw|${q(t, 10)}`, (p) => soundWaves(p, q(t, 10)), 0); card('dr', GI(2), 12.9, 9.6, alive(f, 14, { expr: 'grin', look: -0.5, arms: [{ a: 8, e: 6 }, { a: 150, e: 30 }] }), { res: 'mid' }); }
  // ---------- C2: mensagens falsas pelo rádio ----------
  if (id === 'C2') { const fk = f >= F.falsas - 2;
    card('ro', GI(1), RX + 0.2, -0.9, alive(f, 15, { expr: fk ? 'wink' : 'confident', look: 0.4, prop: { kind: 'earpiece', side: 1 }, arms: [{ a: 30, e: 80, front: true }, { a: 40, e: 150, front: true }] }));
    const g = spring(seg(f, F.mandavam - 2, F.mandavam + 8), 8, 4); if (f >= F.mandavam - 2) fx('bal', RX + 0.82, 2.25, -0.6, 0.55 * g, 'bal', (p) => radioBal(p, 1), -0.05);
    if (fk) { const k = seg(f, F.falsas - 2, F.falsas + 6); fx('fk', RX + 0.86, 1.98, -0.5, 0.36, `fk|${q(k, 10)}`, (p) => stampTxt(p, k, 'FALSO')); } }
  // ---------- D1: o inimigo olhava o exército fantasma ----------
  if (id === 'D1') { for (let i = 0; i < 2; i++) binocMan('ge' + i, f, GX - 0.3 + i * 1.1, -0.2 - 0.4 * i, { v: i, expr: f >= F.fantasma - 2 ? 'amazed' : 'squint', look: 0, res: i ? 'mid' : 'hi' }); }
  // ---------- D2: o exército de verdade atacava ----------
  if (id === 'D2') { for (let i = 0; i < 3; i++) { const wl = walkLegs(t + i * 0.2, 2.4, 0.4); card('r' + i, GI(i), lerp(33, 25, seg(f, s.a, s.b)) + i * 1.5, -17.2 + (i % 2) * 0.8, alive(f, 40 + i, { expr: 'stern', look: -0.7, ...wl }), { y: wl.bob, flip: true, res: 'mid' }); } }
  // ---------- D3: por outro lado — o alemão vira tarde demais ----------
  if (id === 'D3') { const turn = f >= F.lado - 3;
    binocMan('ge0', f, GX - 0.3, -0.2, { v: 0, expr: turn ? 'shock' : 'squint', look: turn ? -0.9 : 0, sweat: turn ? 1 : 0, down: turn, tilt: turn ? -8 : 0 });
    if (turn && f < F.lado + 16) { const g = spring(seg(f, F.lado - 3, F.lado + 6), 8, 4); fx('ex', GX + 0.35, 2.35, 0.2, 0.3 * g, 'ex', exclam); } }
  // ---------- E1: mais de 20 vezes ----------
  if (id === 'E1') { const n = Math.min(20, Math.max(0, Math.floor(seg(f, F.fizeram, F.vezes) * 21))); fx('map', RX - 1.6, 2.4, -2.1, 1.0, `mp|${n}`, (p) => mapPins(p, n), 0.02 * Math.sin(t * 2)); }
  // ---------- E2: 15 a 30 mil vidas (sem piada) ----------
  if (id === 'E2') { for (let i = 0; i < 5; i++) card('c' + i, GI(i), -1.6 + i * 0.8, 1.6 - (i % 2) * 0.7, alive(f, 50 + i, { expr: i % 2 ? 'relief' : 'smile', look: 0, arms: f >= F.salvaram ? [{ a: 140 + 10 * Math.sin(t * 4 + i), e: 20 }, { a: 8, e: 6 }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { res: i === 2 ? 'hi' : 'mid' }); }
  // ---------- F1: eles só precisavam encher… ----------
  if (id === 'F1') pumper('gi', f, t, HX - 1.8, 2.8, { per: 12, expr: f >= F.encher - 2 ? 'malicia' : 'grin', look: f >= F.encher - 2 ? 0 : 0.6 });
  // ---------- F2: …o saco do inimigo. E encheram (vermelho, vapor, pulo) ----------
  if (id === 'F2') { const red = smooth(seg(f, s.a, F.encheram)), pop = f >= F.encheram;
    card('ge', { ...GE(0), skin: RED(red) }, GX + 0.1, 0, alive(f, 11, { expr: pop ? 'shock' : red > 0.5 ? 'stubborn' : 'stern', look: 0, tilt: red > 0.6 && !pop ? 5 * Math.sin(t * 30) : 0, arms: pop ? [{ a: 160, e: 20 }, { a: 160, e: 20 }] : [{ a: 60, e: 120 }, { a: 60, e: 120 }] }),
      { y: pop ? 0.4 * Math.max(0, Math.sin(seg(f, F.encheram, F.encheram + 10) * Math.PI)) : 0 });
    if (red > 0.3) fx('stm', GX + 0.1, 2.3, 0.2, 0.42, `stm|${q(t, 8)}`, (p) => steam(p, q(t, 8)));
    if (pop && f < F.encheram + 14) { const k = seg(f, F.encheram, F.encheram + 14); fx('bang', GX + 0.1, 2.0, 0.3, 0.8, `bg|${q(k, 10)}`, (p) => bang(p, k)); } }
  // ---------- G1: o segredo durou mais de 40 anos ----------
  if (id === 'G1') { const yr = 1945 + 5 * Math.min(8, Math.floor(seg(f, F.segredo, F.anos + 4) * 9)); fx('fd', RX + 0.6, 1.6, -0.6, 0.85, `fd|${yr}`, (p) => folder(p, 1, yr), 0.04 * Math.sin(t * 2)); }
  // ---------- G2: 2022, Medalha de Ouro do Congresso ----------
  if (id === 'G2') { const got = f >= F.medalha - 4;
    card('vt', K.VETERAN, CX + 0.1, -1.3, alive(f, 17, { expr: got ? 'smile' : 'smile_closed', look: 0.2, prop: got ? { kind: 'medal', side: 1 } : null, arms: [{ a: 8, e: 6 }, got ? { a: 120, e: 40 } : { a: 20, e: 20 }] }));
    if (got) { const g = spring(seg(f, F.medalha - 4, F.medalha + 6), 8, 4), k = seg(f, F.ouro - 2, F.ouro + 14); fx('md', CX + 0.58, 1.82, -0.9, 0.34 * g, `md|${q(k, 12)}`, (p) => medalFx(p, k), 0.06 * Math.sin(t * 3)); } }
  // ---------- Z1: comenta BORRACHA (bombeia de novo: laço com o começo) ----------
  if (id === 'Z1') { const poke = f >= F.borracha3 - 2 && f < F.borracha3 + 20;
    if (!poke) pumper('gi', f, t, HX - 0.62, 3.3, { per: 10, expr: 'grin', look: 0.3 });
    else card('gi', GI(0), HX - 0.62, 3.3, alive(f, 3, { expr: 'wink', look: 0.6, arms: [{ a: 8, e: 6 }, { a: 85, e: 5 }] }));
    if (f >= F.borracha3 - 3) { const g = spring(seg(f, F.borracha3 - 3, F.borracha3 + 8), 8, 4); fx('cm', HX + 0.3, 2.55, 3.4, 0.8 * g, 'cm', (p) => comment(p, 1), -0.05);
      const k = seg(f, F.borracha3, F.borracha3 + 16); fx('spk', HX + 0.6, 1.6, 2.3, 0.5, `spk|${q(k, 12)}`, (pp) => sparkleFx(pp, k)); } }
};
