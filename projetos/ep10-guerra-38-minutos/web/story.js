// story.js — EP10 "A guerra de 38 minutos" (≈41 s). Gancho virality: quadro 0 já em movimento (o motoboy da SUA pizza
// acelerando na rua, ocupando ~3/4 do quadro), explosão de guerra atrás dele antes de 0,6 s, bala de canhão passando,
// cronômetro gigante que para no 38. Corte a cada ~1,5–3 s; final em laço (a pizza ainda chegando) + CTA "Comenta GUERRA".
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1220;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['uma'], ['guerra'], ['menos'], ['sua'], ['pizza'], ['trinta'], ['minutos'], ['em', 'em_z'], ['zanzibar'], ['sultão'], ['morre'], ['sobrinho'], ['toma'], ['palácio'], ['sem'], ['licença'], ['aos'], ['ingleses'],
    ['os', 'os_ing'], ['mandam'], ['recado'], ['sai'], ['nove'], ['manhã'], ['o', 'o_sob'], ['bateu'], ['pé'], ['jeito'], ['nenhum'], ['e', 'e_enc'], ['encheu'], ['soldados'], ['canhões'], ['às'], ['dois'],
    ['os', 'os_nav'], ['navios'], ['abriram'], ['fogo'], ['aí'], ['valente'], ['bateu', 'bateu2'], ['em', 'em_ret'], ['retirada'], ['correu'], ['vizinho'], ['consulado'], ['alemanha'], ['trinta', 'trinta2'], ['depois'],
    ['palácio', 'palácio2'], ['chamas'], ['fim'], ['curta'], ['história'], ['um', 'um_mar'], ['marinheiro'], ['ferido'], ['do', 'do_lado'], ['lado'], ['quinhentos'], ['feridos'], ['os', 'os_bot'], ['botaram'],
    ['sultão', 'sultão2'], ['confiança'], ['lugar'], ['e', 'e_pz'], ['pizza', 'pizza2'], ['ainda'], ['chegando'], ['comenta'], ['guerra', 'guerra2'], ['fixadas']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.trinta - 3], ['A1', F.em_z - 3], ['A2', F.sobrinho - 8], ['A3', F.licença - 3], ['B1', F.os_ing - 2], ['B2', F.sai - 3], ['C1', F.o_sob - 2], ['C2', F.e_enc - 2],
    ['D1', F.às - 3], ['D2', F.os_nav - 2], ['E1', F.aí - 3], ['E2', F.correu - 3], ['F1', F.trinta2 - 3], ['F2', F.palácio2 - 6], ['F3', F.fim - 3], ['G1', F.um_mar - 3], ['G2', F.do_lado - 3],
    ['H3', F.os_bot - 3], ['Z1', F.e_pz - 3], ['Z2', F.comenta - 3]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1, INKC = '#241726';
const RX = -100, TX = 100, CX = 200, DX = -200;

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
const MB = K.MOTOBOY, KH = K.KHALID, HM = K.HAMOUD, AD = K.ADMIRAL, CO = K.CONSUL;

// ---------------- desenhos de efeito (espaço 300x500, centro 150,300) ----------------
const sparkleFx = (p, k) => { for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 40 + 90 * k, x = 150 + r * Math.cos(a), y = 300 + r * Math.sin(a), s = 18 * (1 - k) + 4; p.poly([[x, y - s * 2], [x + s * 0.5, y - s * 0.5], [x + s * 2, y], [x + s * 0.5, y + s * 0.5], [x, y + s * 2], [x - s * 0.5, y + s * 0.5], [x - s * 2, y], [x - s * 0.5, y - s * 0.5]], '#ffe27a', 4); } };
const bang = (p, k) => { p.g.save(); p.g.globalAlpha = 1 - k; for (let i = 0; i < 8; i++) { const a = i * 0.785; p.stroke([[150 + 50 * Math.cos(a), 300 + 50 * Math.sin(a)], [150 + (90 + 80 * k) * Math.cos(a), 300 + (90 + 80 * k) * Math.sin(a)]], 10, '#ffffff'); } p.g.restore(); };
const smokeCloud = (p, t, col) => { for (let i = 0; i < 3; i++) { const ph = (t * 0.35 + i / 3) % 1, cx = 150 + 30 * Math.sin(i * 2 + ph * 3), cy = 470 - ph * 400, r = 26 + 46 * ph;
  p.g.save(); p.g.globalAlpha = Math.min(1, 4 * (1 - ph)); for (let j = 0; j < 5; j++) { const a = j * 1.256; p.ell(cx + r * 0.6 * Math.cos(a), cy + r * 0.45 * Math.sin(a), r * 0.62, r * 0.55, col, 4); }
  p.ell(cx, cy, r * 0.75, r * 0.6, col, 0); p.g.restore(); } };
const smokePuffs = (p, t, col = '236,236,240') => { for (let i = 0; i < 4; i++) { const ph = (t * 0.5 + i / 4) % 1; p.ell(150 + 40 * ph, 460 - ph * 380, 30 + 60 * ph, 26 + 48 * ph, `rgba(${col},${0.85 * (1 - ph)})`, 0); } };
const dust = (p, k) => { p.g.save(); p.g.globalAlpha = 1 - k; for (let i = 0; i < 6; i++) { const a = Math.PI + (i / 5) * Math.PI, r = 30 + 110 * k; p.ell(150 + r * Math.cos(a) * 1.3, 420 + 0.3 * r * Math.sin(a), 26 + 20 * k, 20 + 14 * k, '#d8c8a8', 4); } p.g.restore(); };
/** explosão: bola de fogo que cresce e vira fumaça */
const boom = (p, k) => { const r = 40 + 120 * easeOut(Math.min(1, k * 1.6)), sm = clamp((k - 0.35) / 0.65);
  p.g.save(); p.g.globalAlpha = 1 - 0.85 * sm;
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.3, rr = r * (0.75 + 0.25 * rnd(i, 3)); p.ell(150 + rr * 0.55 * Math.cos(a), 300 + rr * 0.55 * Math.sin(a) - 30 * sm, rr * 0.55, rr * 0.5, sm > 0.3 ? '#8a8288' : '#ff9a2a', 6); }
  p.ell(150, 300 - 30 * sm, r * 0.6, r * 0.55, sm > 0.3 ? '#a8a0a4' : '#ffd84a', 0); if (k < 0.4) p.ell(150, 300, r * 0.3, r * 0.28, '#fff6d0', 0); p.g.restore(); };
const ball = (p) => { for (let i = 0; i < 3; i++) p.stroke([[60 - i * 10, 280 + i * 20], [160, 280 + i * 20]], 6, 'rgba(255,255,255,0.8)'); p.ell(190, 300, 34, 34, '#2b2730', 6); p.ell(180, 290, 9, 7, '#6a6a72', 0); };
/** cronômetro: ponteiro e fatia vermelha até `min`; mostra o número no centro */
const stopwatch = (p, min, pop = 0) => { const cx = 150, cy = 300, R = 120;
  p.poly([[cx - 18, cy - R - 34], [cx + 18, cy - R - 34], [cx + 18, cy - R + 4], [cx - 18, cy - R + 4]], '#c9ccd4', 6); p.poly([[cx - 30, cy - R - 50], [cx + 30, cy - R - 50], [cx + 30, cy - R - 30], [cx - 30, cy - R - 30]], '#c9373a', 6);
  p.ell(cx, cy, R + 14, R + 14, '#c9ccd4', 8); p.ell(cx, cy, R, R, '#fbf7ec', 5);
  const a1 = (min / 60) * Math.PI * 2; if (min > 0.05) { const pts = [[cx, cy]]; for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 + (a1 * i) / 40; pts.push([cx + (R - 8) * Math.cos(a), cy + (R - 8) * Math.sin(a)]); } p.poly(pts, 'rgba(232,74,74,0.75)', 0); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; p.stroke([[cx + (R - 22) * Math.cos(a), cy + (R - 22) * Math.sin(a)], [cx + (R - 6) * Math.cos(a), cy + (R - 6) * Math.sin(a)]], i % 3 ? 4 : 8); }
  const ha = -Math.PI / 2 + a1; p.stroke([[cx, cy], [cx + (R - 18) * Math.cos(ha), cy + (R - 18) * Math.sin(ha)]], 9, '#c0302a'); p.dot(cx, cy, 12, INKC);
  if (pop > 0) { p.g.save(); p.g.translate(cx, cy + 46); p.g.scale(pop, pop); K.drawText(p, String(Math.floor(min)), 0, 0, 74, '#c0302a', 'bold', 10); p.g.restore(); } };
/** lambreta vista de frente (cobre as pernas do motoboy) */
const scooter = (p, t) => { const sh = Math.sin(t * 40) * 1.5;
  p.ell(150, 452 + sh, 34, 42, '#1b1512', 6); p.ell(150, 452 + sh, 14, 22, '#5a5a66', 0);
  p.poly([[110, 300], [190, 300], [204, 420], [96, 420]], '#c9373a', 7); p.poly([[118, 330], [182, 330], [190, 400], [110, 400]], '#e84a4a', 0);
  p.ell(150, 290, 26, 22, '#fff6c8', 7); p.ell(150, 290, 14, 11, '#ffffff', 0);
  p.stroke([[52, 262], [248, 262]], 12); p.stroke([[150, 262], [150, 280]], 10);
  for (const x of [40, 260]) { p.stroke([[x, 262], [x + (x < 150 ? -8 : 8), 222]], 5); p.ell(x + (x < 150 ? -10 : 10), 212, 14, 11, '#c9ccd4', 5); }
  p.poly([[118, 418], [182, 418], [178, 432], [122, 432]], '#2b2730', 5); };
/** carta inglesa (ultimato) */
const letter = (p, k1, k2) => { p.poly([[30, 90], [270, 80], [276, 470], [24, 476]], '#f4efe2', 7); p.poly([[118, 98], [182, 96], [184, 140], [116, 142]], '#c0302a', 5); K.drawText(p, 'R', 150, 120, 30, '#f4efe2');
  for (let i = 0; i < 4; i++) p.stroke([[56, 170 + i * 22], [244, 168 + i * 22]], 4, 'rgba(36,23,38,0.35)');
  if (k1 > 0) { p.g.save(); p.g.translate(150, 290); p.g.rotate(-0.06); p.g.scale(k1, k1); K.drawText(p, 'SAI DAÍ!', 0, 0, 52, '#c0302a', 'bold', 0); p.g.restore(); }
  if (k2 > 0) { p.g.save(); p.g.translate(150, 390); p.g.scale(k2, k2); p.ell(-60, 0, 40, 40, '#fbf7ec', 5); p.stroke([[-60, 0], [-60, -30]], 6); p.stroke([[-60, 0], [-38, 10]], 7); K.drawText(p, 'ATÉ 9h', 40, 4, 44, INKC); p.g.restore(); } };
/** canhão antigo de lado (para encher o palácio) */
const cannon = (p) => { p.band([[60, 330], [250, 280]], '#3a3c44', 46, 6); p.ell(250, 280, 16, 24, '#1b1512', 5); p.ell(100, 380, 52, 52, '#7a4a2a', 7); p.ell(100, 380, 14, 14, '#3a2a1c', 4);
  for (let i = 0; i < 6; i++) { const a = i * 1.047; p.stroke([[100, 380], [100 + 44 * Math.cos(a), 380 + 44 * Math.sin(a)]], 6, '#3a2a1c'); } };
const stampFim = (p, k) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.12); const s = 1 + 0.6 * (1 - k); p.g.scale(s, s); p.g.globalAlpha = Math.min(1, k * 2);
  p.g.strokeStyle = '#c0302a'; p.g.lineWidth = 12; p.g.strokeRect(-120, -62, 240, 124); K.drawText(p, 'FIM', 0, 6, 100, '#c0302a', 'bold', 0); p.g.restore(); };
const numTag = (p, n) => { p.ell(150, 300, 70, 70, '#ffe27a', 7); K.drawText(p, String(n), 150, 306, 90, INKC); };
const steam = (p, t) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const ph = (t * 1.6 + j / 3) % 1, sx = i ? 1 : -1; p.ell(150 + sx * (70 + 40 * ph), 360 - 200 * ph, 18 + 24 * ph, 16 + 20 * ph, `rgba(255,255,255,${0.9 * (1 - ph)})`, 4); } };
const comment = (p, k) => { p.g.save(); p.g.translate(150, 300); p.g.scale(k, k); p.g.translate(-150, -300);
  p.poly([[20, 200], [280, 200], [280, 360], [120, 360], [70, 410], [80, 360], [20, 360]], '#ffffff', 7); K.drawText(p, 'GUERRA', 150, 282, 58, '#c0302a', 'bold', 0); p.g.restore(); };
const sweatDrops = (p, t) => { for (let i = 0; i < 3; i++) { const ph = (t * 1.2 + i / 3) % 1; p.ell(150 + (i - 1) * 60, 240 + 140 * ph, 10, 15, `rgba(140,200,255,${1 - ph})`, 3); } };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [RX + 0.15, 1.15, 3.0], [RX, 1.3, 0], 52, -3), k(F.pizza - 6, [RX - 0.1, 1.2, 3.3], [RX, 1.35, 0], 52, 2), k(E, [RX - 0.2, 1.3, 3.0], [RX, 1.45, 0], 50, 0)], f, { kicks: [[F.guerra, 1.0], [F.menos + 4, 0.5]] });
    case 'H2': return camFromKeys([k(s.a, [RX + 0.2, 1.4, 4.4], [RX, 1.5, 0], 46, 4), k(E, [RX - 0.1, 1.45, 3.8], [RX, 1.5, 0], 44, -2)], f, { kicks: [[F.minutos, 0.8]] });
    case 'A1': return camFromKeys([k(s.a, [-6, 5.5, 34], [0, 7, -10], 50), k(F.morre - 2, [-3, 6.5, 22], [2, 8.5, -10], 46), k(E, [0, 8.5, 16], [4.5, 12, -10], 44)], f, { kicks: [[F.morre + 4, 0.4]] });
    case 'A2': return camFromKeys([k(s.a, [TX + 0.6, 1.55, 3.9], [TX - 0.2, 1.4, -2], 50, -2), k(F.toma + 4, [TX + 0.3, 1.6, 3.6], [TX, 1.35, -2], 48), k(E, [TX + 0.1, 1.55, 3.0], [TX, 1.3, -2], 46, 1)], f, { kicks: [[F.toma + 6, 0.6]] });
    case 'A3': return camFromKeys([k(s.a, [DX + 0.2, 1.7, 3.2], [DX, 1.65, 0], 46, 2), k(F.ingleses - 2, [DX + 0.1, 1.75, 2.8], [DX, 1.75, 0], 44), k(E, [DX, 1.8, 2.3], [DX, 1.85, 0], 42)], f, { kicks: [[F.ingleses, 0.8]] });
    case 'B1': return camFromKeys([k(s.a, [DX + 1.2, 1.6, 4.4], [DX + 0.6, 1.4, 0], 48), k(E, [DX + 1.6, 1.6, 4.0], [DX + 1.0, 1.4, 0], 48)], f, { kicks: [[F.recado, 0.5]] });
    case 'B2': return camFromKeys([k(s.a, [TX, 1.5, 2.6], [TX, 1.5, -1], 48, -1), k(F.nove - 3, [TX + 0.05, 1.5, 2.35], [TX, 1.5, -1], 46), k(E, [TX, 1.5, 2.15], [TX, 1.5, -1], 44, 1)], f, { kicks: [[F.sai, 0.6], [F.nove, 0.5]] });
    case 'C1': return camFromKeys([k(s.a, [TX + 0.8, 1.0, 3.6], [TX, 1.2, -1.7], 48, 3), k(F.pé + 1, [TX + 0.6, 0.95, 3.2], [TX, 1.15, -1.7], 48, 0), k(F.jeito, [TX + 0.2, 1.5, 2.6], [TX, 1.55, -1.7], 44, 0, 'out'), k(E, [TX + 0.1, 1.55, 2.4], [TX, 1.6, -1.7], 42)], f, { kicks: [[F.pé, 1.2]] });
    case 'C2': return camFromKeys([k(s.a, [0, 2.0, 6.5], [0, 2.4, -4], 52), k(F.canhões - 2, [0, 2.6, 9.5], [0, 2.6, -4], 54), k(E, [0, 2.8, 10.5], [0, 2.7, -4], 54)], f, { kicks: [[F.canhões, 0.6]] });
    case 'D1': return camFromKeys([k(s.a, [14.4, 12.6, 3.0], [14, 13, -6.9], 32, 2), k(E, [14.1, 12.9, 0.8], [14, 13, -6.9], 30, -1)], f, { kicks: [[F.dois, 0.9]] });
    case 'D2': return camFromKeys([k(s.a, [-4, 2.2, 13], [0, 4, 46], 44, 0), k(F.fogo - 2, [-2, 2.3, 16], [0, 4, 46], 40, 0), k(E, [-1.5, 2.3, 17], [0, 4, 46], 40)], f, { kicks: [[F.fogo, 1.6], [F.fogo + 8, 1.0], [F.fogo + 14, 0.8]] });
    case 'E1': return camFromKeys([k(s.a, [TX + 0.4, 1.5, 3.4], [TX, 1.5, -1.7], 46), k(F.bateu2 - 2, [TX + 0.2, 1.55, 2.9], [TX, 1.55, -1.7], 44), k(F.em_ret, [TX + 0.1, 1.55, 2.7], [TX, 1.55, -1.7], 44), k(E, [TX - 0.6, 1.5, 3.6], [TX - 1.2, 1.4, -1.7], 50)], f, { kicks: [[F.bateu2 + 3, 1.2]] });
    case 'E2': return camFromKeys([k(s.a, [CX - 1.5, 1.7, 7.2], [CX - 0.5, 2.0, -1], 52), k(F.consulado + 4, [CX - 0.2, 1.8, 5.6], [CX + 0.4, 2.0, -1], 50), k(F.alemanha + 2, [CX + 1.4, 2.6, 5.0], [CX + 4.2, 5.8, -0.7], 48, 0, 'out'), k(E, [CX + 1.6, 2.8, 4.6], [CX + 4.5, 6.0, -0.7], 46)], f, { kicks: [[F.alemanha, 0.6]] });
    case 'F1': return camFromKeys([k(s.a, [2, 4.5, 30], [0, 6, -10], 46, 2), k(E, [1, 4.8, 26], [0, 6.4, -10], 44, -1)], f, { kicks: [[F.depois - 6, 0.6]] });
    case 'F2': return camFromKeys([k(s.a, [-4, 4.0, 26], [0, 7, -10], 50), k(F.chamas + 4, [-2, 5, 19], [0, 8.5, -10], 46, 0, 'out'), k(E, [-1.5, 5.2, 18], [0, 8.8, -10], 46)], f, { kicks: [[F.chamas, 0.8]] });
    case 'F3': return camFromKeys([k(s.a, [3, 9.5, 12], [5, 13.5, -10], 46), k(F.fim + 14, [2.5, 9, 14], [4.5, 12, -10], 48), k(E, [1, 6, 20], [2, 8, -10], 52)], f, { kicks: [[F.fim, 1.0], [F.curta, 0.8]] });
    case 'G1': return camFromKeys([k(s.a, [DX - 0.2, 1.6, 2.9], [DX - 0.2, 1.55, 0], 44), k(E, [DX - 0.2, 1.65, 2.3], [DX - 0.2, 1.65, 0], 42)], f, { kicks: [[F.marinheiro, 0.5]] });
    case 'G2': return camFromKeys([k(s.a, [-7, 3.0, 22], [0, 6, -10], 48), k(E, [-3.5, 3.6, 15], [0, 6.5, -10], 46, 0, 'linear')], f, {});
    case 'H3': return camFromKeys([k(s.a, [TX + 0.5, 1.6, 4.4], [TX + 0.4, 1.6, -2], 48), k(F.confiança - 2, [TX + 0.45, 1.6, 4.0], [TX + 0.4, 1.6, -2], 46), k(E, [TX + 0.4, 1.55, 3.6], [TX + 0.35, 1.5, -2], 44)], f, { kicks: [[F.botaram + 8, 0.8], [F.lugar, 0.4]] });
    case 'Z1': return camFromKeys([k(s.a, [RX + 0.4, 1.3, 3.4], [RX, 1.4, 0], 50, 2), k(E, [RX + 0.1, 1.35, 3.0], [RX, 1.45, 0], 48, -1)], f, { kicks: [[F.chegando, 0.4]] });
    default: return camFromKeys([k(s.a, [RX + 0.6, 1.45, 3.8], [RX + 0.3, 1.45, 0], 50), k(F.guerra2 - 2, [RX + 0.4, 1.45, 3.4], [RX + 0.3, 1.5, 0], 48), k(FRAMES + 5, [RX + 0.3, 1.5, 3.4], [RX + 0.3, 1.55, 0], 46)], f, { kicks: [[F.guerra2, 0.6]] });
  }
};

const LIGHT = { H1: 'night', H2: 'night', Z1: 'night', Z2: 'night', A2: 'throne', B2: 'throne', C1: 'throne', E1: 'throne', H3: 'throne', F2: 'fire', F3: 'fire', G2: 'ruin' };
const DOF = { H1: 8, H2: 10, A1: 4, A2: 6, A3: 8, B1: 6, B2: 10, C1: 8, C2: 4, D1: 6, D2: 3, E1: 6, E2: 4, F1: 6, F2: 4, F3: 4, G1: 8, G2: 3, H3: 6, Z1: 8, Z2: 8 };
const CENTER = { H1: [RX, 0], H2: [RX, 0], Z1: [RX, 0], Z2: [RX, 0], A2: [TX, -1], B2: [TX, -1], C1: [TX, -1], E1: [TX, -1], H3: [TX, -1], A3: [DX, 0], B1: [DX, 0], G1: [DX, 0], E2: [CX, -1], D2: [0, 30] };
const streetAt = (f) => { // rolagem da rua (m): corre no gancho e no final; freia no Z2
  if (f < F.trinta + 40) return f / 30 * 13;
  const z0 = F.e_pz - 3; if (f < F.comenta - 3) return 600 + (f - z0) / 30 * 9;
  const a = F.comenta - 3, d = 22, v = 9 / 30, x = f - a; return 600 + (a - z0) * v + (x < d ? v * (x - x * x / (2 * d)) : v * d / 2);
};

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  applyLight(LIGHTS[LIGHT[id] || 'day'], CENTER[id] || [0, 0]);
  const fire = id === 'F2' ? smooth(seg(f, F.palácio2 - 4, F.chamas + 6)) * 0.95 + 0.05 : id === 'F3' ? 1 : id === 'F1' ? 0.15 * seg(f, F.depois, s.b) : 0;
  worldAt(f, { t, street: streetAt(f), fire, ruin: id === 'G2' ? 1 : 0, flagDown: id === 'F3' ? easeIn(seg(f, F.fim - 1, F.fim + 12)) : id === 'G2' ? 1 : 0,
    halfMast: id === 'A1' ? smooth(seg(f, F.morre, F.morre + 18)) : 0,
    muzzle: (id === 'D2' && f >= F.fogo - 1) || (id === 'F1' && f % 9 < 4) || (id === 'F2' && f % 11 < 3),
    clockMin: id === 'D1' ? (f < F.às + 8 ? 0 : f < F.dois - 1 ? 1 : 2) : 0 });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = id === 'H1' ? 0 : id === 'D2' && f >= F.fogo ? 0.6 * Math.max(0, 1 - (f - F.fogo) / 6) : id === 'E1' ? 0.4 * Math.max(0, 1 - Math.abs(f - F.bateu2 - 3) / 5) : 0;
  post.vignette = id === 'G2' ? 0.32 : 0.22;
  beginCards(); cast(f, s, t); endCards();
};

// ---------------- elenco por tomada ----------------
const rider = (f, t, o = {}) => { const sh = 0.012 * Math.sin(t * 40);
  card('mb', MB, RX, 0, alive(f, 3, { expr: o.expr || 'confident', look: o.look || 0, sweat: o.sweat, tilt: o.tilt || 0, prop: o.pizza ? { kind: 'pizza', side: 1 } : null,
    arms: [{ a: 50, e: 40, front: true }, o.pizza ? { a: 150 + 6 * Math.sin(t * 6), e: 20 } : { a: 50, e: 40, front: true }] }), { y: 0.12 + sh });
  fx('sc', RX, 0.98, 0.25, 1.0, `sc|${q(t, 15)}`, (p) => scooter(p, q(t, 15))); };
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: o motoboy da SUA pizza acelerando; explosão de guerra atrás; bala de canhão passando ----------
  if (id === 'H1') { const sh = f >= F.guerra + 1, up = f >= F.sua - 2;
    rider(f, t, { expr: up ? 'grin' : sh ? 'shock' : 'confident', look: sh && !up ? 0.6 : 0, sweat: sh ? 1 : 0, tilt: sh && !up ? 6 * Math.sin(t * 20) : 0, pizza: up });
    if (f >= F.guerra - 3) { const k = seg(f, F.guerra - 3, F.guerra + 40); if (k < 1) fx('boom', RX + 1.6, 2.4, -9, 3.6, `bm|${q(k, 24)}`, (p) => boom(p, k)); }
    if (f >= F.menos - 6) { const k = seg(f, F.menos - 6, F.menos + 16); if (k < 1) fx('boom2', RX - 2.2, 2.0, -14, 3.2, `bm|${q(k, 24)}`, (p) => boom(p, k)); }
    if (f < F.guerra + 14) { const k = seg(f, 0, F.guerra + 14); fx('ball', lerp(RX + 3.2, RX - 3.4, k), 2.3 + 0.2 * k, -1.2, 0.5, 'ball', ball, 0.12); }
    if (up) { const k = seg(f, F.sua - 2, F.sua + 16); fx('spk', RX + 0.45, 2.45, 0.3, 0.32, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); } }
  // ---------- H2: cronômetro gigante para no 38 ----------
  if (id === 'H2') { const k = easeOut(seg(f, F.trinta - 2, F.minutos - 2)), min = 38 * k, pop = f >= F.minutos - 2 ? spring(seg(f, F.minutos - 2, F.minutos + 10), 8, 4) : 0;
    rider(f, t, { expr: 'nervous', look: 0.4, sweat: 1 });
    fx('sw', RX + 0.05, 1.55, 1.7, 0.95, `sw|${q(min, 4)}|${q(pop, 10)}`, (p) => stopwatch(p, min, pop), 0.06 * Math.sin(t * 9) * (1 - pop)); }
  // ---------- A1: Zanzibar, 1896 — o sultão morre (bandeira a meio-mastro) ----------
  if (id === 'A1') { for (let i = 0; i < 4; i++) card('ak' + i, K.ASKARI(i), -6 + i * 4, 1.5 - (i % 2), alive(f, 30 + i, { expr: 'neutral', look: i < 2 ? 0.4 : -0.4, headTilt: f >= F.morre + 4 ? -10 : 0 }), { res: 'lo' }); }
  // ---------- A2: o sobrinho toma o palácio ----------
  if (id === 'A2') { const p = seg(f, s.a, F.toma), wl = walkLegs(t, 2.2, 0.35), sat = f >= F.toma + 4, lic = f >= F.sem - 2;
    const x = p < 1 ? lerp(TX - 2.6, TX - 0.2, easeOut(p)) : TX, z = sat ? -1.75 : lerp(0.2, -1.2, easeOut(seg(f, F.toma - 6, F.toma + 4)));
    card('kh', KH, x, z, alive(f, 5, { expr: lic ? 'malicia' : sat ? 'grin' : 'confident', look: lic ? 0.5 : 0.3, tilt: p < 1 ? -4 : 0, ...(p < 1 ? wl : {}),
      arms: sat ? [{ a: 120, e: 60 }, { a: 120, e: 60 }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { y: sat ? 0.35 + 0.15 * (1 - spring(seg(f, F.toma + 4, F.toma + 14), 8, 4)) : p < 1 ? wl.bob : 0 });
    if (f >= F.palácio - 2) { const k = seg(f, F.palácio - 2, F.palácio + 14); fx('spk', TX, 2.6, -1.5, 0.4, `spk|${q(k, 12)}`, (pp) => sparkleFx(pp, k)); } }
  // ---------- A3: o almirante inglês vê pela luneta e ferve ----------
  if (id === 'A3') { const mad = f >= F.ingleses - 2, low = f >= F.aos - 2;
    card('ad', AD, DX, 0, alive(f, 8, { expr: mad ? 'stern' : low ? 'shock' : 'neutral', look: low ? 0 : 0.7, prop: low ? null : { kind: 'telescope', side: 1, ang: 75 },
      arms: [{ a: 8, e: 6 }, low ? (mad ? { a: 150, e: 20 } : { a: 30, e: 20 }) : { a: 80, e: 150, front: true }] }));
    if (mad) fx('stm', DX, 2.35, 0.2, 0.42, `stm|${q(t, 8)}`, (p) => steam(p, q(t, 8))); }
  // ---------- B1: manda o recado ----------
  if (id === 'B1') { const go = f >= F.recado - 2, p = seg(f, F.recado - 2, F.recado + 14), run = walkLegs(t, 3.2, 0.55);
    card('ad', AD, DX, 0, alive(f, 8, { expr: 'stern', look: 0.6, arms: [{ a: 8, e: 6 }, f >= F.mandam - 4 ? { a: 95, e: 10 } : { a: 30, e: 20 }] }));
    card('sl', K.SAILOR(1), lerp(DX + 1.3, DX + 4.2, easeIn(p)), 0.3, alive(f, 12, { expr: go ? 'frantic' : 'nervous', look: go ? 0.8 : -0.6, tilt: go ? 12 : 0, prop: { kind: 'envelope', side: 1 },
      arms: [go ? { a: 120, e: 30 } : { a: 8, e: 6 }, { a: 50, e: 30 }], ...(go ? run : {}) }), { flip: !go, y: go ? run.bob : 0 }); }
  // ---------- B2: "sai daí até as nove" ----------
  if (id === 'B2') { const k1 = f >= F.sai - 1 ? spring(seg(f, F.sai - 1, F.sai + 9), 8, 4) : 0, k2 = f >= F.nove - 3 ? spring(seg(f, F.nove - 3, F.nove + 7), 8, 4) : 0;
    card('kh', KH, TX, -1.7, alive(f, 5, { expr: k2 > 0 ? 'squint' : 'suspicious', look: 0, arms: [{ a: 40, e: 60, front: true }, { a: 40, e: 60, front: true }] }), { y: 0.35 });
    fx('lt', TX, 1.4, 0.1, 0.72, `lt|${q(k1, 10)}|${q(k2, 10)}`, (p) => letter(p, k1, k2), 0.03 * Math.sin(t * 2.5)); }
  // ---------- C1: bateu o pé — de jeito nenhum ----------
  if (id === 'C1') { const lift = f >= F.bateu - 2 && f < F.pé - 1, stomp = f >= F.pé - 1, no = f >= F.jeito - 2;
    card('kh', KH, TX, -1.2, alive(f, 5, { expr: no ? 'stubborn' : stomp ? 'stern' : 'suspicious', look: 0, headTilt: no ? 12 * Math.sin((f - F.jeito) / 30 * 14) * (1 - seg(f, F.nenhum + 6, F.nenhum + 14)) : 0,
      legs: lift ? { l: 0.8, r: 0 } : undefined, arms: no ? [{ a: 40, e: 120, front: true }, { a: 40, e: 120, front: true }] : [{ a: 30, e: 20 }, { a: 30, e: 20 }] }), { y: lift ? 0.05 : 0 });
    if (stomp && f < F.pé + 18) { const k = seg(f, F.pé - 1, F.pé + 18); fx('dust', TX, 0.5, -1.0, 0.7, `ds|${q(k, 12)}`, (p) => dust(p, k)); fx('bang', TX - 0.25, 0.35, -0.9, 0.45, `bg|${q(k, 10)}`, (p) => bang(p, k)); } }
  // ---------- C2: enche o palácio de soldados e canhões ----------
  if (id === 'C2') { for (let i = 0; i < 8; i++) { const a = F.encheu + i * 4, g = backOut(seg(f, a, a + 8)); if (g <= 0.01) continue;
      card('ak' + i, K.ASKARI(i), -5.25 + i * 1.5, -1.6 + (i % 2) * 0.5, alive(f, 30 + i, { expr: 'stern', look: 0, prop: { kind: 'musket', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 20, e: 40 }] }), { s: g, res: 'mid' }); }
    for (let i = 0; i < 3; i++) { const a = F.canhões - 4 + i * 4, g = backOut(seg(f, a, a + 8)); if (g <= 0.01) continue;
      fx('cn' + i, -4 + i * 4, 0.75, 0.3, 0.9 * g, 'cannon', cannon); } }
  // ---------- D1: o relógio da torre: 9h02 ----------
  if (id === 'D1') { if (f >= F.dois - 2 && f < F.dois + 12) { const k = seg(f, F.dois - 2, F.dois + 12); fx('bang', 14, 13, -6.6, 2.2, `bg|${q(k, 10)}`, (p) => bang(p, k)); } }
  // ---------- D2: os navios abrem fogo ----------
  if (id === 'D2') { if (f >= F.fogo - 1) for (let i = 0; i < 3; i++) { const sx = [-30, 0, 30][i], sz = [52, 46, 54][i];
      for (let j = 0; j < 3; j++) { const st = F.fogo - 1 + i * 3 + j * 11, k = seg(f, st, st + 18); if (f < st || k >= 1) continue; fx(`mz${i}${j}`, sx - 4 + j * 4, 3.5, sz - 5.5, 6, `bm|${q(k, 24)}`, (p) => boom(p, k)); } }
    for (let j = 0; j < 4; j++) { const st = F.fogo + 2 + j * 7, k = seg(f, st, st + 14); if (f < st || k >= 1) continue; fx('bl' + j, lerp(-6 + 4 * j, -2 + j, k), 4 + 3 * Math.sin(k * Math.PI), lerp(40, 10, k), 0.9, 'ball', ball, Math.PI * 0.95); } }
  // ---------- E1: o valente bateu… em retirada ----------
  if (id === 'E1') { const fist = f >= F.bateu2 - 2, hit = f >= F.bateu2 + 3, run = f >= F.em_ret - 2, p = seg(f, F.em_ret - 2, F.em_ret + 18), wl = walkLegs(t, 3.4, 0.6);
    card('kh', KH, run ? lerp(TX, TX - 3.6, easeIn(p)) : TX, -1.2, alive(f, 5, { expr: run ? 'frantic' : hit ? 'shock' : fist ? 'stern' : 'proud', look: run ? -0.8 : 0, tilt: run ? -14 : hit ? 8 * Math.sin(t * 30) : 0, sweat: hit ? 1 : 0,
      arms: run ? [{ a: 160, e: 20 }, { a: 160, e: 20 }] : fist ? [{ a: 8, e: 6 }, { a: 150, e: 70 }] : [{ a: 40, e: 120 }, { a: 40, e: 120 }], ...(run ? wl : {}) }), { flip: run, y: run ? wl.bob : 0 });
    if (hit && f < F.bateu2 + 30) { const k = seg(f, F.bateu2 + 3, F.bateu2 + 30); fx('bm', TX + 2.2, 2.4, -2.9, 1.6, `bm|${q(k, 24)}`, (p2) => boom(p2, k)); }
    if (run) fx('dust', lerp(TX, TX - 3.6, easeIn(p)) + 0.5, 0.35, -1.0, 0.5, `sm|${q(t, 8)}`, (pp) => smokePuffs(pp, q(t, 8), '216,200,168')); }
  // ---------- E2: corre pro consulado da Alemanha ----------
  if (id === 'E2') { const p = seg(f, s.a, F.vizinho + 2), run = walkLegs(t, 3.4, 0.6), open = f >= F.vizinho - 4, inn = seg(f, F.consulado - 2, F.consulado + 10);
    WORLD.cdoor.visible = !open;
    if (open) card('co', CO, CX + 1.2, -0.75, alive(f, 9, { expr: f >= F.consulado ? 'shock' : 'suspicious', look: -0.6, arms: [{ a: 8, e: 6 }, { a: 60, e: 20 }] }), { flip: true, res: 'mid' });
    if (inn < 1) card('kh', KH, lerp(CX - 4.5, CX + 0.6, easeOut(p)) , lerp(1.2, -0.7, inn), alive(f, 5, { expr: 'frantic', look: 0.8, tilt: 14, arms: [{ a: 160, e: 20 }, { a: 160, e: 20 }], ...run }), { y: run.bob, s: 1 - 0.3 * inn });
    if (f >= F.alemanha - 2) { const k = seg(f, F.alemanha - 2, F.alemanha + 14); fx('spk', CX + 4.6, 6.2, -0.5, 1.0, `spk|${q(k, 12)}`, (pp) => sparkleFx(pp, k)); } }
  // ---------- F1: 38 minutos depois ----------
  if (id === 'F1') { const k = easeOut(seg(f, F.trinta2 - 2, F.depois - 2)), pop = f >= F.depois - 4 ? spring(seg(f, F.depois - 4, F.depois + 8), 8, 4) : 0;
    fx('sw', 1.3, 5.3, 22, 1.7, `sw|${q(38 * k, 4)}|${q(pop, 10)}`, (p) => stopwatch(p, 38 * k, pop), 0.05 * Math.sin(t * 8) * (1 - pop)); }
  // ---------- F2: palácio em chamas ----------
  if (id === 'F2') { for (let i = 0; i < 3; i++) fx('sm' + i, -6 + i * 6, 17, -9, 11, `sc|${q(t + i * 0.3, 6)}|d`, (p) => smokeCloud(p, q(t + i * 0.3, 6), '#5a5458')); }
  // ---------- F3: bandeira derrubada — fim ----------
  if (id === 'F3') { for (let i = 0; i < 3; i++) fx('sm' + i, -6 + i * 6, 18, -9, 11, `sc|${q(t + i * 0.3, 6)}|d`, (p) => smokeCloud(p, q(t + i * 0.3, 6), '#5a5458'));
    if (f >= F.fim + 8 && f < F.fim + 24) { const k = seg(f, F.fim + 8, F.fim + 24); fx('bang', 6.5, 9.9, -4, 3, `bg|${q(k, 10)}`, (p) => bang(p, k)); }
    if (f >= F.curta - 2) { const k = seg(f, F.curta - 2, F.curta + 6); fx('fim', lerp(2.5, 1.2, seg(f, F.curta, s.b)), lerp(9.5, 7.2, seg(f, F.curta, s.b)), 4, lerp(4.2, 5.2, seg(f, F.curta, s.b)), `fim|${q(k, 10)}`, (p) => stampFim(p, k)); } }
  // ---------- G1: um marinheiro inglês ferido ----------
  if (id === 'G1') { card('sl', K.SAILOR(9), DX - 0.2, 0, alive(f, 13, { expr: f >= F.ferido - 2 ? 'pained' : 'sheepish', look: 0, arms: [{ a: 40, e: 120, front: true }, { a: 8, e: 6 }] }));
    if (f >= F.marinheiro - 2) { const g = spring(seg(f, F.marinheiro - 2, F.marinheiro + 8), 8, 4); fx('n1', DX + 0.55, 2.35, 0.2, 0.36 * g, 'n1', (p) => numTag(p, 1)); } }
  // ---------- G2: do outro lado (ruínas; sem piada) ----------
  if (id === 'G2') { for (let i = 0; i < 3; i++) fx('sm' + i, -6 + i * 6, 15, -9, 10, `sc|${q(t * 0.6 + i * 0.3, 6)}|r`, (p) => smokeCloud(p, q(t * 0.6 + i * 0.3, 6), '#8a868a')); }
  // ---------- H3: botaram um sultão de confiança no lugar ----------
  if (id === 'H3') { const drop = seg(f, F.botaram - 4, F.botaram + 8), land = f >= F.botaram + 8, ok = f >= F.confiança - 2;
    card('ad', AD, TX + 0.85, -0.3, alive(f, 8, { expr: ok ? 'smile' : 'confident', look: -0.6, arms: [{ a: 8, e: 6 }, ok ? { a: 150, e: 30 } : { a: 80, e: 40 }] }), { flip: true, res: 'mid' });
    if (f >= F.botaram - 4) card('hm', HM, TX, -1.75, alive(f, 6, { expr: ok ? 'smile' : land ? 'dazed' : 'shock', look: 0, arms: ok ? [{ a: 30, e: 20 }, { a: 120, e: 60 }] : [{ a: 150, e: 20 }, { a: 150, e: 20 }] }),
      { y: land ? 0.35 + 0.1 * (1 - spring(seg(f, F.botaram + 8, F.botaram + 18), 8, 4)) : lerp(3.2, 0.35, easeIn(drop)) });
    if (land && f < F.botaram + 20) { const k = seg(f, F.botaram + 8, F.botaram + 20); fx('bang', TX, 0.9, -1.5, 0.6, `bg|${q(k, 10)}`, (p) => bang(p, k)); }
    if (ok) { const k = seg(f, F.confiança - 2, F.confiança + 14); fx('spk', TX, 2.7, -1.5, 0.45, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); } }
  // ---------- Z1: e a sua pizza? ainda chegando ----------
  if (id === 'Z1') { const min = 38 + (f - s.a) / 18;
    rider(f, t, { expr: f >= F.ainda - 2 ? 'tired' : 'nervous', look: 0.3, sweat: 1 });
    fx('sw', RX + 0.62, 2.05, 0.6, 0.4, `sw|${q(min, 4)}`, (p) => stopwatch(p, min, 1));
    fx('drp', RX, 2.3, 0.35, 0.35, `dr|${q(t, 8)}`, (p) => sweatDrops(p, q(t, 8))); }
  // ---------- Z2: chegou — comenta GUERRA ----------
  if (id === 'Z2') { const up = f >= F.comenta + 4;
    rider(f, t, { expr: up ? 'grin' : 'relief', look: 0, pizza: up });
    if (f >= F.guerra2 - 3) { const g = spring(seg(f, F.guerra2 - 3, F.guerra2 + 8), 8, 4); fx('cm', RX + 0.52, 1.2, 0.8, 0.44 * g, 'cm', (p) => comment(p, 1), -0.06);
      const k = seg(f, F.guerra2, F.guerra2 + 16); fx('spk', RX + 0.62, 1.3, 0.9, 0.4, `spk|${q(k, 12)}`, (pp) => sparkleFx(pp, k)); } }
};
