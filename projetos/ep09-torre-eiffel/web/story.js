// story.js — EP09 "O Homem que Vendeu a Torre Eiffel" (≈42 s). Quadro 0 em ação (golpista martelando a placa VENDE-SE no gramado,
// torre inteira ao fundo, comprador chegando com a mala), corte a cada ~1,5–3 s, cena 8 do dono do canal (comprador em casa com o
// contrato, olha o telefone, pensa em denunciar e desliga, envergonhado), virada em Alcatraz e final em laço (VENDE-SE nas grades).
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1271;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['vendeu'], ['eiffel'], ['voltou'], ['novo'], ['a', 'a_torre'], ['enferrujando'], ['conserto'], ['fortuna'], ['um', 'um_golp'], ['jornal'], ['ideia'], ['fez'], ['governo'], ['alugou'], ['chique'],
    ['e', 'e_chamou'], ['cinco'], ['ferrovelho'], ['contou'], ['segredo'], ['o', 'o_gov'], ['torre', 'torre2'], ['ferrovelho', 'ferrovelho2'], ['um', 'um_deles'], ['mordeu'], ['isca'], ['pagou'], ['torre', 'torre3'],
    ['e', 'e_ainda'], ['propina'], ['funcionário'], ['e', 'e_fugiu'], ['fugiu'], ['mala'], ['e', 'e_pol'], ['polícia'], ['nada'], ['comprador'], ['ficou'], ['vergonha'], ['denunciou'], ['o', 'o_homem'], ['ferrou'],
    ['aí'], ['voltou', 'voltou2'], ['tentou'], ['novo', 'novo2'], ['dessa'], ['chamou', 'chamou2'], ['polícia', 'polícia2'], ['e', 'e_ele'], ['fugiu', 'fugiu2'], ['só'], ['preso'], ['nos'], ['dinheiro', 'dinheiro2'],
    ['falso', 'falso2'], ['foi', 'foi_parar'], ['alcatraz'], ['manda'], ['china']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['A1', F.a_torre - 3], ['A2', F.conserto - 4], ['B0', F.um_golp - 3], ['B1', F.fez - 3], ['B2', F.alugou - 3], ['B3', F.e_chamou - 2], ['C1', F.contou - 3], ['C1b', F.o_gov - 2],
    ['C2', F.um_deles - 2], ['C3', F.pagou - 3], ['C4', F.e_ainda - 2], ['D0', F.e_fugiu - 2], ['D1', F.e_pol - 2], ['D3', F.o_homem - 2], ['E1', F.aí - 3], ['E2', F.dessa - 3], ['E3', F.e_ele - 2],
    ['F1', F.só - 2], ['F2', F.nos - 2], ['F3', F.foi_parar - 2], ['Z1', F.manda - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1, INKC = '#241726';
const LZ = 66.5; // gramado do VENDE-SE (torre inteira ao fundo)

// ---------------- cartões ----------------
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.skin}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.8 * Math.sin(f / 30 * 1.4 + seed), headTilt: (o.headTilt || 0) + 3 * Math.sin(f / 30 * 1.1 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.15 * Math.sin(f / 30 * 0.7 + seed) });
/** efeito desenhado num espaço 300x500 (centro do desenho em 150,300 fica em cy) */
const fx = (id, cx, cy, cz, s, key, draw, roll = 0) => placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const walkLegs = (t, sp = 1.8, amp = 0.35) => { const w = Math.sin(t * sp * 6.283); return { legs: { l: Math.max(0, w) * amp, r: Math.max(0, -w) * amp }, bob: 0.025 * Math.abs(w) }; };
const L = K.LUSTIG, PO = K.POISSON, PH = K.POISSON_HOME, CV = K.CONVICT, COP = { ...K.GENDARME(2), hat: 'cap', cap: '#1f2a4a' };
const DL = [K.DEALER(0), K.DEALER(1), PO, K.DEALER(3), K.DEALER(4)];
const RED = (k) => { const a = [0xf0, 0xc8, 0xa0], b = [0xe8, 0x8a, 0x80]; return '#' + a.map((v, i) => Math.round(lerp(v, b[i], k)).toString(16).padStart(2, '0')).join(''); };

// ---------------- desenhos de efeito (espaço 300x500) ----------------
const sale = (id, x, y, z, s, o, roll = 0) => fx(id, x, y, z, s, `sale|${JSON.stringify(o, (k, v) => (typeof v === 'number' ? q(v, 12) : v))}`, (p) => K.forSale(p, o), roll);
const sparkleFx = (p, k) => { for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 40 + 90 * k, x = 150 + r * Math.cos(a), y = 300 + r * Math.sin(a), s = 18 * (1 - k) + 4; p.poly([[x, y - s * 2], [x + s * 0.5, y - s * 0.5], [x + s * 2, y], [x + s * 0.5, y + s * 0.5], [x, y + s * 2], [x - s * 0.5, y + s * 0.5], [x - s * 2, y], [x - s * 0.5, y - s * 0.5]], '#ffe27a', 4); } };
const bang = (p, k) => { p.g.save(); p.g.globalAlpha = 1 - k; for (let i = 0; i < 8; i++) { const a = i * 0.785; p.stroke([[150 + 50 * Math.cos(a), 300 + 50 * Math.sin(a)], [150 + (90 + 80 * k) * Math.cos(a), 300 + (90 + 80 * k) * Math.sin(a)]], 10, '#ffffff'); } p.g.restore(); };
const balloon = (p, inner) => { for (const [x, y, r] of [[60, 470, 12], [90, 430, 20]]) p.ell(x, y, r, r, '#ffffff', 5);
  const pts = []; for (let i = 0; i < 12; i++) pts.push([150 + 118 * Math.cos(i * 0.524), 270 + 112 * Math.sin(i * 0.524)]); for (const [x, y] of pts) p.ell(x, y, 46, 42, '#ffffff', 6); for (const [x, y] of pts) p.ell(x, y, 40, 36, '#ffffff', 0);
  p.ell(150, 270, 118, 110, '#ffffff', 0); p.g.save(); p.g.translate(150, 270); p.g.scale(0.62, 0.62); p.g.translate(-150, -300); inner(p); p.g.restore(); };
const bolt = (p) => { p.poly([[120, 260], [180, 260], [196, 300], [180, 340], [120, 340], [104, 300]], '#8a6a5a', 7); p.ell(150, 300, 18, 18, '#5a4a40', 5); p.ell(130, 284, 8, 6, '#d06a2a', 0); p.ell(172, 318, 10, 7, '#d06a2a', 0); };
const invoice = (p, k, tot) => { const y1 = 40 + 440 * k; p.poly([[50, 40], [250, 40], [250, y1], [50, y1]], '#f4efe2', 6); p.poly([[40, 26], [260, 26], [260, 48], [40, 48]], '#d8ccb0', 5);
  p.clip([[50, 40], [250, 40], [250, y1], [50, y1]], () => { K.drawText(p, 'CONSERTO', 150, 86, 34, INKC);
    for (let i = 0; i < 7; i++) { p.stroke([[66, 130 + i * 30], [170, 130 + i * 30]], 3, 'rgba(36,23,38,0.45)'); K.drawText(p, '$$$', 214, 130 + i * 30, 20, '#7a2430'); }
    p.stroke([[60, 350], [240, 350]], 4); K.drawText(p, 'TOTAL:', 150, 384, 30, INKC); });
  if (tot > 0) { p.g.save(); p.g.translate(150, 436); p.g.rotate(-0.12); p.g.scale(tot, tot); K.drawText(p, 'UMA FORTUNA', 0, 0, 34, '#c0302a', 'bold', 0); p.g.restore(); } };
const newsPage = (p) => { p.poly([[10, 60], [290, 60], [290, 490], [10, 490]], '#efe8d6', 6); K.drawText(p, 'LE JOURNAL', 150, 100, 36, INKC); p.stroke([[24, 124], [276, 124]], 4);
  K.drawText(p, 'TORRE EIFFEL', 150, 160, 32, '#7a2430'); K.drawText(p, 'ENFERRUJADA!', 150, 196, 30, '#7a2430');
  p.g.save(); p.g.translate(90, 330); p.g.scale(0.34, 0.34); p.g.translate(-150, -470); K.towerIcon(p, { col: '#9a7a5a' }); p.g.restore();
  for (let i = 0; i < 9; i++) p.stroke([[150, 236 + i * 22], [272, 236 + i * 22]], 3, 'rgba(36,23,38,0.4)'); for (let i = 0; i < 3; i++) p.stroke([[24, 420 + i * 22], [272, 420 + i * 22]], 3, 'rgba(36,23,38,0.4)'); };
const stampFx = (p) => { p.ell(150, 200, 30, 26, '#5a3a26', 6); p.band([[150, 220], [150, 300]], '#5a3a26', 26, 5); p.poly([[96, 300], [204, 300], [204, 340], [96, 340]], '#7a2430', 6); p.poly([[100, 340], [200, 340], [200, 352], [100, 352]], '#c0302a', 4); };
const numTag = (p, n) => { p.ell(150, 300, 70, 70, '#ffe27a', 7); K.drawText(p, String(n), 150, 306, 90, INKC); };
const whistleLines = (p, k) => { for (let i = 0; i < 3; i++) { const r = 40 + 50 * i + 40 * k; p.arc(150, 300, r, r * 0.9, -40, 40, 8, '#ffffff'); } };
const stars = (p, t) => { for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.571, x = 150 + 110 * Math.cos(a), y = 300 + 34 * Math.sin(a), s = 18;
  p.poly([[x, y - s * 1.6], [x + s * 0.45, y - s * 0.45], [x + s * 1.6, y], [x + s * 0.45, y + s * 0.45], [x, y + s * 1.6], [x - s * 0.45, y + s * 0.45], [x - s * 1.6, y], [x - s * 0.45, y - s * 0.45]], '#ffe27a', 4); } };
const exclam = (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(0.12); K.drawText(p, '!', 0, 0, 220, '#ffe27a', 'bold', 14); p.g.restore(); };
const fakeBill = (p, k) => { p.g.save(); p.g.translate(150, 300); p.g.scale(1.4, 1.4); p.g.translate(-150, -300); K.bill(p, { usd: 1 }); p.g.restore();
  if (k > 0) { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.25); p.g.scale(1 + 0.5 * (1 - k), 1 + 0.5 * (1 - k)); p.g.globalAlpha = Math.min(1, k * 1.5);
    p.g.strokeStyle = '#c0302a'; p.g.lineWidth = 9; p.g.strokeRect(-110, -38, 220, 76); K.drawText(p, 'FALSO', 0, 4, 60, '#c0302a'); p.g.restore(); } };
const smokePuffs = (p, t) => { for (let i = 0; i < 4; i++) { const ph = (t * 0.5 + i / 4) % 1; p.ell(150 + 40 * ph, 460 - ph * 380, 30 + 60 * ph, 26 + 48 * ph, `rgba(236,236,240,${0.85 * (1 - ph)})`, 0); } };
const laughThought = (p, t) => balloon(p, (pp) => { pp.g.save(); pp.g.translate(150, 300); pp.g.scale(0.5, 0.5); pp.g.translate(-300, -560);
  K.person(pp, K.GENDARME(0), { expr: 'laugh', seed: 3, t, light: LA, arms: [{ a: 40, e: 140, front: true }, { a: 20, e: 60 }], tilt: 6 * Math.sin(t * 14) }); pp.g.restore(); });

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [0.25, 0.9, LZ + 4.5], [0.2, 1.95, LZ - 6], 60, -2), k(F.novo - 4, [0.2, 0.9, LZ + 4.1], [0.15, 1.95, LZ - 6], 60, 0), k(F.novo + 4, [-0.2, 1.05, LZ + 2.7], [-0.25, 1.6, LZ - 6], 54, 0, 'out'), k(E, [-0.2, 1.05, LZ + 2.65], [-0.25, 1.6, LZ - 6], 54)], f, { kicks: [[3, 0.4], [F.vendeu, 0.4], [F.novo, 0.7]] });
    case 'A1': return camFromKeys([k(s.a, [-6.5, 1.4, -1.3], [-9.0, 4.6, -9.2], 52, 3), k(E, [-6.7, 1.5, -2.2], [-9.0, 5.2, -9.2], 50, -2)], f, { kicks: [[F.enferrujando + 10, 0.4]] });
    case 'A2': return camFromKeys([k(s.a, [0, 1.7, 15.5], [0, 9, -18], 56), k(F.fortuna - 2, [0, 1.75, 14.6], [0, 8.6, -18], 54), k(F.fortuna + 5, [0, 1.95, 13.8], [0, 7.2, -18], 50, 0, 'out'), k(E, [0, 1.95, 13.7], [0, 7.2, -18], 50)], f, { kicks: [[F.fortuna, 0.6]] });
    case 'B0': return camFromKeys([k(s.a, [9.2, 1.8, 6.6], [8.95, 1.8, 3.35], 44), k(F.ideia - 3, [9.15, 1.8, 6.2], [8.95, 1.85, 3.35], 42), k(F.ideia + 4, [9.1, 2.0, 5.95], [9.05, 2.05, 3.35], 42, 0, 'out'), k(E, [9.1, 2.0, 5.9], [9.05, 2.05, 3.35], 42)], f, { kicks: [[F.ideia, 0.6]] });
    case 'B1': return camFromKeys([k(s.a, [103.4, 1.85, -0.4], [103.4, 1.3, -2.15], 42), k(E, [103.4, 1.75, -0.7], [103.4, 1.3, -2.15], 40)], f, { kicks: [[F.governo, 0.9]] });
    case 'B2': return camFromKeys([k(s.a, [100.2, 1.9, 4.6], [100.1, 2.15, -1.2], 50, -2), k(E, [100.0, 1.85, 3.9], [99.95, 2.1, -1.2], 48, 1)], f, { kicks: [[F.chique, 0.4]] });
    case 'B3': return camFromKeys([k(s.a, [100.6, 2.0, 3.8], [100.6, 1.85, -1.5], 50), k(E, [100.6, 1.95, 3.4], [100.6, 1.85, -1.5], 50)], f, { kicks: [[F.cinco, 0.5]] });
    case 'C1': return camFromKeys([k(s.a, [100.5, 1.9, 3.4], [100.45, 1.85, -1.0], 46), k(F.segredo - 3, [100.52, 1.9, 3.1], [100.5, 1.88, -1.0], 46), k(F.segredo + 4, [100.6, 1.95, 2.6], [100.6, 1.95, -1.0], 44, 0, 'out'), k(E, [100.6, 1.95, 2.55], [100.6, 1.95, -1.0], 44)], f, { kicks: [[F.segredo, 0.4]] });
    case 'C1b': return camFromKeys([k(s.a, [100.6, 2.1, 4.2], [100.6, 2.35, -1.5], 50), k(F.ferrovelho2 - 2, [100.6, 2.1, 3.6], [100.6, 2.4, -1.5], 50), k(F.ferrovelho2 + 4, [100.6, 2.2, 3.2], [100.6, 2.5, -1.5], 48, 0, 'out'), k(E, [100.6, 2.2, 3.15], [100.6, 2.5, -1.5], 48)], f, { kicks: [[F.ferrovelho2, 0.6]] });
    case 'C2': return camFromKeys([k(s.a, [100.6, 1.9, 0.6], [100.6, 1.85, -2.25], 40), k(F.isca - 3, [100.6, 1.9, 0.3], [100.6, 1.88, -2.25], 40), k(F.isca + 4, [100.6, 1.92, -0.3], [100.6, 1.9, -2.25], 40, 0, 'out'), k(E, [100.6, 2.0, -0.35], [100.6, 2.05, -2.25], 40)], f, { kicks: [[F.isca, 0.6]] });
    case 'C3': return camFromKeys([k(s.a, [100.6, 1.65, 4.7], [100.6, 1.55, 0], 44), k(E, [100.6, 1.6, 4.2], [100.6, 1.5, 0], 44)], f, { kicks: [[F.torre3, 0.4]] });
    case 'C4': return camFromKeys([k(s.a, [100.75, 1.1, 3.4], [100.7, 1.35, 0], 46, 3), k(F.propina - 2, [100.7, 1.1, 3.0], [100.65, 1.3, 0], 44, 2), k(F.propina + 5, [100.65, 1.2, 2.9], [100.65, 1.3, 0], 44, 0, 'out'), k(E, [100.7, 1.5, 3.1], [100.7, 1.7, 0], 46)], f, { kicks: [[F.propina, 0.5], [F.funcionário, 0.3]] });
    case 'D0': { const dx = trainDx(f), c = camFromKeys([k(s.a, [-107.6, 2.0, 3.0], [-106.2, 2.5, -2.5], 46), k(E, [-107.4, 2.0, 3.3], [-106.0, 2.6, -2.5], 48)], f, {}); c.pos[0] += 0.75 * dx; c.look[0] += 0.95 * dx; return c; }
    case 'D1': return camFromKeys([k(s.a, [200.1, 1.5, 0.4], [200.05, 1.42, -1.6], 40), k(F.polícia - 1, [200.1, 1.5, 0.3], [200.05, 1.44, -1.6], 40), k(F.nada - 2, [200.5, 1.68, 1.8], [200.48, 1.5, -1.3], 42, 0, 'out'),
      k(F.vergonha - 4, [200.48, 1.68, 1.7], [200.45, 1.52, -1.3], 42), k(F.vergonha + 6, [200.35, 1.62, 1.35], [200.3, 1.52, -1.3], 40, 0, 'out'), k(E, [200.35, 1.62, 1.3], [200.3, 1.52, -1.3], 40)], f, { kicks: [[F.e_pol + 6, 0.5], [F.denunciou + 4, 0.4]] });
    case 'D3': return camFromKeys([k(s.a, [-199.6, 1.7, 3.0], [-199.6, 1.9, -0.8], 46), k(F.ferrou - 3, [-199.6, 1.7, 2.7], [-199.6, 1.95, -0.8], 46), k(F.ferrou + 4, [-199.6, 1.75, 1.9], [-199.6, 2.0, -0.8], 44, 0, 'out'), k(E, [-199.6, 1.75, 1.85], [-199.6, 2.0, -0.8], 44)], f, { kicks: [[F.ferrou - 4, 1.0]] });
    case 'E1': return camFromKeys([k(s.a, [1.3, 1.0, LZ + 3.8], [-0.2, 2.0, LZ - 6], 58, 2), k(F.novo2 - 3, [0.8, 1.0, LZ + 3.5], [-0.2, 2.0, LZ - 6], 58), k(F.novo2 + 4, [-0.2, 1.05, LZ + 2.7], [-0.25, 1.6, LZ - 6], 54, 0, 'out'), k(E, [-0.2, 1.05, LZ + 2.65], [-0.25, 1.6, LZ - 6], 54)], f, { kicks: [[F.novo2, 0.8]] });
    case 'E2': return camFromKeys([k(s.a, [100.6, 1.7, 4.9], [100.6, 1.65, 0], 46), k(F.chamou2 - 2, [100.6, 1.7, 4.6], [100.6, 1.68, 0], 46), k(F.chamou2 + 4, [100.5, 1.75, 3.8], [100.48, 1.75, 0], 46, 0, 'out'), k(E, [100.5, 1.75, 3.75], [100.48, 1.75, 0], 46)], f, { kicks: [[F.chamou2, 0.5], [F.polícia2, 0.5]] });
    case 'E3': return camFromKeys([k(s.a, [2.6, 1.4, 7.4], [2.0, 3.2, 0], 52, -3), k(E, [-2.6, 1.4, 7.4], [-2.4, 3.2, 0], 52, 3, 'linear')], f, { kicks: [[F.fugiu2, 0.5]] });
    case 'F1': return camFromKeys([k(s.a, [300.35, 1.55, 3.2], [300.35, 1.45, -0.6], 50), k(F.preso - 2, [300.3, 1.5, 2.8], [300.25, 1.35, -0.6], 48), k(F.preso + 4, [300.3, 1.45, 2.2], [300.25, 1.3, -0.6], 46, 0, 'out'), k(E, [300.3, 1.45, 2.15], [300.25, 1.3, -0.6], 46)], f, { kicks: [[F.preso, 0.7]] });
    case 'F2': return camFromKeys([k(s.a, [299.45, 1.5, 1.7], [299.4, 1.2, -1.6], 46), k(F.falso2 - 3, [299.4, 1.45, 1.4], [299.35, 1.2, -1.6], 46), k(F.falso2 + 4, [299.35, 1.4, 1.05], [299.3, 1.25, -1.6], 44, 0, 'out'), k(E, [299.35, 1.4, 1.03], [299.3, 1.25, -1.6], 44)], f, { kicks: [[F.falso2, 0.7]] });
    case 'F3': return camFromKeys([k(s.a, [-299.9, 1.75, 2.7], [-299.9, 1.7, -0.5], 44), k(F.alcatraz - 2, [-299.9, 1.75, 2.4], [-299.9, 1.72, -0.5], 44), k(F.alcatraz + 4, [-299.9, 1.8, 1.9], [-299.9, 1.78, -0.5], 42, 0, 'out'), k(E, [-299.9, 1.8, 1.88], [-299.9, 1.78, -0.5], 42)], f, { kicks: [[F.alcatraz, 0.7]] });
    default: return camFromKeys([k(s.a, [-299.75, 1.7, 2.8], [-299.75, 1.65, -0.5], 46), k(F.china - 3, [-299.7, 1.7, 2.3], [-299.7, 1.68, -0.5], 44), k(F.china + 4, [-299.62, 1.75, 2.15], [-299.62, 1.65, -0.5], 44, 0, 'out'), k(FRAMES + 5, [-299.62, 1.75, 2.1], [-299.62, 1.65, -0.5], 44)], f, { kicks: [[F.china, 0.6]] });
  }
};
const trainDx = (f) => 9 * easeIn(seg(f, F.e_fugiu + 6, F.e_pol));

const LIGHT = { B1: 'suite', B2: 'suite', B3: 'suite', C1: 'suite', C1b: 'suite', C2: 'suite', C3: 'suite', C4: 'suite', E2: 'suite', D0: 'station', D1: 'home', F1: 'print', F2: 'print', F3: 'cell', Z1: 'cell' };
const DOF = { H1: 6, A1: 6, A2: 4, B0: 10, B1: 14, B2: 6, B3: 6, C1: 10, C1b: 6, C2: 12, C3: 6, C4: 8, D0: 4, D1: 10, D3: 8, E1: 6, E2: 8, E3: 4, F1: 8, F2: 6, F3: 10, Z1: 10 };
const SUITE = [100, -1];
const CENTER = { H1: [0, LZ], E1: [0, LZ], A1: [-8, -6], A2: [0, 0], B0: [9, 3], B1: SUITE, B2: SUITE, B3: SUITE, C1: SUITE, C1b: SUITE, C2: SUITE, C3: SUITE, C4: SUITE, E2: SUITE,
  D0: [-104, -1], D1: [200, -1], D3: [-200, -2], E3: [0, 0], F1: [300, -1], F2: [300, -1], F3: [-300, -1], Z1: [-300, -1] };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  applyLight(LIGHTS[LIGHT[id] || 'day'], CENTER[id] || [0, 0]);
  worldAt(f, { rust: id === 'A1' ? smooth(seg(f, F.enferrujando - 6, F.enferrujando + 18)) : id === 'A2' ? 1 : 0, train: id === 'D0' ? trainDx(f) : 0 });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = 0; post.vignette = 0.22;
  beginCards(); cast(f, s, t); endCards();
};

// ---------------- elenco por tomada ----------------
const hammerArm = (f, f0, per = 8) => { const ph = ((f - f0) / per) % 1; return { a: 150 - 70 * easeIn(clamp(ph * 1.6)) + 70 * clamp((ph - 0.7) / 0.3), e: 30 }; };
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: martelando a placa no gramado, comprador chega com a mala ----------
  if (id === 'H1') { const give = f >= F.vendeu + 6, got = f >= F.vendeu + 16, ham = f < F.vendeu - 2, ag = f >= F.novo - 6;
    const hits = [2, 10, 18].filter((h) => f >= h).length, sink = 0.12 * (3 - hits) / 3;
    sale('sale', -0.6, 0.84 * 1.0 - sink, LZ + 0.05, 1.0, { stake: 1, sway: ham ? 2 * Math.sin(t * 30) * (1 - seg(f, 0, 22)) : 0, again: ag ? spring(seg(f, F.novo - 6, F.novo + 8), 8, 4) : 0 });
    if (f < 24) { for (const h of [2, 10, 18]) if (f >= h && f < h + 6) fx('bang', -0.95, 1.15, LZ + 0.2, 0.3, `bg|${q(seg(f, h, h + 6), 10)}`, (p) => bang(p, seg(f, h, h + 6))); }
    if (ag && f < F.novo + 10) { const k = seg(f, F.novo - 4, F.novo + 10); fx('bang2', -0.95, 1.0, LZ + 0.2, 0.55, `bg|${q(k, 10)}`, (p) => bang(p, k)); }
    const lArm = ham ? hammerArm(f, -6) : f >= F.eiffel - 4 && f < F.voltou ? { a: 150, e: 20 } : ag ? { a: 110, e: 60 } : { a: 20, e: 30 };
    card('lus', L, 0.2, LZ, alive(f, 2, { expr: ham ? 'whistle' : f >= F.novo - 2 ? 'wink' : 'malicia', look: ham ? -0.6 : f < F.novo - 2 ? 0.5 : 0, tilt: ham ? -6 : 0,
      prop: ham ? { kind: 'hammer', side: 1, ang: -20 } : got ? { kind: 'suitcase', side: 0 } : null, arms: [got ? { a: 15, e: 10 } : { a: 8, e: 6 }, lArm] }));
    const pIn = seg(f, 0, 16), wl = walkLegs(t, 2.2, 0.35);
    card('poi', PO, lerp(1.9, 1.05, easeOut(pIn)), LZ + 0.1, alive(f, 7, { expr: f >= F.novo - 2 ? 'amazed' : 'hopeful', look: -0.6, prop: got ? null : { kind: 'suitcase', side: 1 },
      arms: [{ a: 8, e: 6 }, give && !got ? { a: 70, e: 10 } : { a: 20, e: 10 }], ...(pIn < 1 ? wl : {}) }), { flip: true, y: pIn < 1 ? wl.bob : 0 });
    if (f >= F.novo) { const k = seg(f, F.novo, F.novo + 14); fx('spk', -0.15, 2.3, LZ + 0.2, 0.3, `spk|${q(k, 12)}`, (pp) => sparkleFx(pp, k)); } }
  // ---------- A1: a torre enferrujando (parafuso cai) ----------
  if (id === 'A1') { const p = seg(f, F.enferrujando + 4, F.enferrujando + 22), y = p < 1 ? lerp(6.2, 0.2, p * p) : 0.2 + 0.25 * Math.abs(Math.sin(seg(f, F.enferrujando + 22, F.enferrujando + 36) * Math.PI * 2)) * (1 - seg(f, F.enferrujando + 22, F.enferrujando + 36));
    if (f >= F.enferrujando + 4) fx('bolt', -8.55 + 0.4 * p, y, -6.2, 0.35, 'bolt', bolt, t * (p < 1 ? 8 : 0)); }
  // ---------- A2: a conta do conserto ----------
  if (id === 'A2') { const k = easeOut(seg(f, s.a + 2, F.fortuna - 4)), tot = f >= F.fortuna - 2 ? spring(seg(f, F.fortuna - 2, F.fortuna + 10), 8, 4) : 0;
    fx('inv', 0, 2.75, 10.6, 0.85, `inv|${q(k, 20)}|${q(tot, 12)}`, (p) => invoice(p, k, tot), -0.04);
    if (f >= F.fortuna - 2 && f < F.fortuna + 12) { const b = seg(f, F.fortuna - 2, F.fortuna + 12); fx('bang', 0, 2.2, 11.3, 1.0, `bg|${q(b, 10)}`, (p) => bang(p, b)); } }
  // ---------- B0: lê no jornal e tem a ideia ----------
  if (id === 'B0') { const id2 = f >= F.ideia - 2;
    card('lus', L, 8.95, 3.35, alive(f, 2, { expr: id2 ? 'malicia' : 'think', look: id2 ? 0.3 : 0, prop: { kind: 'newspaper', side: 1 }, arms: id2 ? [{ a: 8, e: 6 }, { a: 20, e: 40 }] : [{ a: 30, e: 120, front: true }, { a: 30, e: 120, front: true }] }));
    const pin = seg(f, F.jornal - 8, F.jornal), pout = seg(f, F.ideia - 6, F.ideia);
    if (pin > 0 && pout < 1) fx('news', 9.02, lerp(0.6, 1.85, easeOut(pin)) - 1.4 * easeIn(pout), 5.25, 0.4, 'news', newsPage, -0.05);
    if (id2) { const g = spring(seg(f, F.ideia - 2, F.ideia + 10), 8, 4); fx('bulb', 9.35, 2.6, 3.45, 0.28 * g, 'bulb', (p) => K.bulb(p, {})); } }
  // ---------- B1: o carimbo "oficial" ----------
  if (id === 'B1') { const hit = F.governo - 2, k = f >= hit ? seg(f, hit, hit + 4) : 0, sy = f < hit ? lerp(2.4, 1.52, easeIn(seg(f, F.fez + 4, hit))) : 1.52 + 0.5 * easeOut(seg(f, hit + 4, hit + 16));
    fx('gov', 103.4, 1.27, -2.2, 0.42, `gov|${q(k, 8)}`, (p) => K.govPaper(p, { k }));
    fx('stamp', 103.48, sy, -2.05, 0.3, 'stamp', stampFx, -0.1);
    if (f >= hit && f < hit + 12) { const b = seg(f, hit, hit + 12); fx('bang', 103.48, 1.2, -2.0, 0.45, `bg|${q(b, 10)}`, (p) => bang(p, b)); } }
  // ---------- B2: a suíte chique ----------
  if (id === 'B2') { const p = seg(f, s.a, s.a + 16), wl = walkLegs(t, 2.2, 0.35), op = f >= s.a + 14;
    card('lus', L, lerp(99.0, 99.75, easeOut(p)), 0.4, alive(f, 2, { expr: op ? 'grin' : 'confident', look: 0.4, arms: op ? [{ a: 120, e: 20 }, { a: 120, e: 20 }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }], ...(p < 1 ? wl : {}) }), { y: p < 1 ? wl.bob : 0 });
    if (f >= F.chique - 3) { const k = seg(f, F.chique - 3, F.chique + 12); fx('spk', 100.6, 3.5, -0.9, 0.45, `spk|${q(k, 12)}`, (pp) => sparkleFx(pp, k)); } }
  // ---------- B3 / C1b: os cinco donos de ferro-velho ----------
  const dealers = (f, opt, pop) => DL.forEach((o, i) => { const x = 99.6 + 0.5 * i, g = pop ? backOut(seg(f, pop + i * 4, pop + i * 4 + 8)) : 1; if (g <= 0.01) return;
    card('d' + i, o, x, -2.25, alive(f, 11 + i, opt(i)), { s: g, flip: i > 2, res: i === 2 ? 'hi' : 'mid' }); });
  if (id === 'B3') { const pop = F.cinco - 10;
    dealers(f, (i) => ({ expr: ['suspicious', 'think', 'hopeful', 'stern', 'smile'][i], look: i < 2 ? 0.3 : i > 2 ? -0.3 : 0 }), pop);
    for (let i = 0; i < 5; i++) { const a = pop + 4 + i * 4; if (f >= a) { const g = spring(seg(f, a, a + 8), 8, 4); fx('n' + i, 99.6 + 0.5 * i, 2.85, -2.0, 0.42 * g, `n|${i + 1}`, (p) => numTag(p, i + 1)); } } }
  if (id === 'C1b') { const fv = f >= F.ferrovelho2 - 2;
    dealers(f, (i) => ({ expr: fv ? (i === 2 ? 'eureka' : 'amazed') : 'think', look: (i < 2 ? 0.3 : i > 2 ? -0.3 : 0), headTilt: fv ? 0 : -6 }));
    const g = spring(seg(f, s.a, s.a + 10), 8, 4), cr = smooth(seg(f, F.ferrovelho2 - 2, F.ferrovelho2 + 8));
    fx('bal', 100.6, 3.0, -0.7, 0.85 * g, `bal|${q(cr, 12)}`, (p) => balloon(p, (pp) => K.towerIcon(pp, { crush: cr }))); }
  // ---------- C1: conta em segredo ----------
  if (id === 'C1') { const ps = f >= F.segredo - 2;
    for (const [i, x] of [[0, 99.95], [2, 100.5]]) card('d' + i, DL[i], x, -2.25, alive(f, 11 + i, { expr: ps ? 'amazed' : 'suspicious', look: 0.6, tilt: ps ? 10 : 4 }), { res: 'mid' });
    card('lus', L, 100.85, 0.1, alive(f, 2, { expr: 'malicia', look: -0.7, tilt: -8, arms: [{ a: 8, e: 6 }, { a: 40, e: 150, front: true }] }), { flip: true });
    if (ps) { const g = spring(seg(f, F.segredo - 2, F.segredo + 10), 8, 4); fx('psiu', 100.5, 2.35, 0.45, 0.28 * g, 'psiu', (p) => K.whisper(p, {})); } }
  // ---------- C2: um deles mordeu a isca ----------
  if (id === 'C2') { const bite = f >= F.isca - 1, yank = seg(f, F.isca + 4, F.isca + 12);
    card('d2', PO, 100.6, -2.25, alive(f, 13, { expr: bite ? 'lick' : 'amazed', look: bite ? 0 : 0.2, headTilt: bite ? -10 * yank : -4, tilt: 0 }), { y: 0.12 * yank });
    for (const [i, x] of [[1, 100.05], [3, 101.15]]) card('d' + i, DL[i], x, -2.25, alive(f, 11 + i, { expr: 'amazed', look: i === 1 ? 0.5 : -0.5 }), { flip: i > 2, res: 'mid' });
    const d = easeOut(seg(f, F.mordeu - 6, F.isca - 1)); fx('hook', 100.66, lerp(3.2, 1.6, d) + 0.12 * yank, -2.0, 0.42, `hk|${q(t, 6)}`, (p) => K.hook(p, { t: q(t, 6) })); }
  // ---------- C3 / C4: paga a torre e dá propina ----------
  if (id === 'C3') { const hand = f >= F.torre3 + 2;
    card('poi', PO, 100.05, 0.15, alive(f, 7, { expr: 'hopeful', look: 0.5, prop: hand ? null : { kind: 'suitcase', side: 1 }, arms: [{ a: 8, e: 6 }, hand ? { a: 20, e: 10 } : { a: 70, e: 10 }] }));
    card('lus', L, 101.2, 0.15, alive(f, 2, { expr: hand ? 'grin' : 'malicia', look: -0.5, prop: hand ? { kind: 'suitcase', side: 1 } : null, arms: [{ a: 8, e: 6 }, hand ? { a: 60, e: 10 } : { a: 30, e: 20 }] }), { flip: true }); }
  if (id === 'C4') { const pass = f >= F.propina - 2, fun = f >= F.funcionário - 3;
    card('poi', PO, 100.15, 0.15, alive(f, 7, { expr: pass ? 'sheepish' : 'nervous', look: pass ? 0.5 : -0.4, prop: pass ? null : { kind: 'envelope', side: 1 }, arms: [{ a: 8, e: 6 }, pass ? { a: 20, e: 10 } : { a: 50, e: 20 }] }));
    card('lus', L, 101.2, 0.15, alive(f, 2, { expr: fun ? 'proud' : pass ? 'malicia' : 'confident', look: fun ? 0 : -0.5, prop: pass ? { kind: 'envelope', side: 1 } : null, arms: [fun ? { a: 150, e: 40 } : { a: 8, e: 6 }, pass ? { a: 55, e: 30 } : { a: 20, e: 20 }] }), { flip: true });
    if (fun) { const k = seg(f, F.funcionário - 3, F.funcionário + 12); fx('spk', 101.2, 2.4, 0.3, 0.3, `spk|${q(k, 12)}`, (pp) => sparkleFx(pp, k)); } }
  // ---------- D0: foge de trem com a mala ----------
  if (id === 'D0') { const dx = trainDx(f), bx = -106.35 + dx;
    card('lus', L, bx, -2.5, alive(f, 2, { expr: 'laugh', look: -0.4, prop: { kind: 'suitcase', side: 0 }, arms: [{ a: 15, e: 10 }, { a: 150 + 20 * Math.sin(t * 12), e: 30 }] }), { y: 0.91 });
    for (let i = 0; i < 6; i++) { const st = F.e_fugiu + 10 + i * 7; if (f < st) continue; const k = seg(f, st, st + 40); if (k >= 1) continue;
      fx('b' + i, bx - 0.4 - 2.2 * k + 0.3 * Math.sin(i), 1.7 + 0.8 * k + 0.3 * Math.sin(k * 9 + i), -2.3 + 0.6 * k, 0.16, 'bill', (p) => K.bill(p, {}), t * 200 + i * 40); }
    fx('smk', -90 + dx, 4.4, -2.5, 1.6, `sm|${q(t, 6)}`, (p) => smokePuffs(p, q(t, 6))); }
  // ---------- D1: a cena 8 — em casa com o contrato, o telefone e a vergonha ----------
  if (id === 'D1') { const real = f >= F.e_pol + 5, looksPh = f >= F.polícia - 1, grab = f >= F.polícia + 7, hang = f >= F.denunciou + 2, hide = f >= F.denunciou + 8;
    const red = smooth(seg(f, F.vergonha - 4, F.vergonha + 8)), o = red > 0 ? { ...PH, skin: RED(red) } : PH;
    const off = hang ? 1 - seg(f, F.denunciou + 2, F.denunciou + 6) : grab ? seg(f, F.polícia + 7, F.polícia + 12) : 0, onEar = grab && !hang;
    const expr = hide ? 'embarrassed' : red > 0.3 ? 'embarrassed' : f >= F.comprador ? 'think' : onEar ? 'stern' : real ? 'shock' : 'hopeful';
    card('poi', o, 200.2, -1.6, alive(f, 7, { expr, look: looksPh && !onEar ? 0.8 : onEar ? 0.4 : 0, headTilt: red > 0.3 ? 10 * red : 0, sweat: real && !hide ? 1 : 0,
      prop: onEar ? { kind: 'earpiece', side: 1 } : null, arms: [hide ? { a: 40, e: 120, front: true } : { a: 30, e: 70, front: true }, onEar ? { a: 40, e: 150, front: true } : hide ? { a: 40, e: 120, front: true } : grab ? { a: 50, e: 40 } : { a: 30, e: 70, front: true }] }), { y: -0.25 });
    // o contrato: nas mãos → na mesa → tampando o rosto
    const down = seg(f, F.polícia + 2, F.polícia + 10), up = easeOut(seg(f, F.denunciou + 6, F.denunciou + 14));
    const cy = up > 0 ? lerp(1.12, 1.6, up) : lerp(1.28, 1.12, down), cz = up > 0 ? lerp(-0.9, -1.3, up) : lerp(-1.3, -0.85, down), cx = up > 0 ? lerp(199.8, 200.2, up) : lerp(199.82, 199.75, down);
    fx('ctr', cx, cy, cz, up > 0 ? lerp(0.3, 0.36, up) : 0.3, 'ctr', (p) => K.contract(p, {}), up > 0 ? lerp(-0.2, 0, up) : lerp(0.15, -0.2, down));
    if (real && f < F.e_pol + 18) { const g = spring(seg(f, F.e_pol + 5, F.e_pol + 13), 8, 4); fx('ex', 200.6, 2.1, -1.4, 0.22 * g, 'ex', exclam); }
    fx('ph', 200.95, 1.19, -0.85, 0.45, `ph|${q(off, 10)}`, (p) => K.phone1925(p, { off }));
    if (f >= F.ficou - 2 && f < F.vergonha + 4) { const g = spring(seg(f, F.ficou - 2, F.ficou + 8), 8, 4); fx('tb', 199.98, 2.25, -1.2, 0.46 * g, `tb|${q(t, 10)}`, (p) => laughThought(p, q(t, 10))); }
    if (hang && f < F.denunciou + 12) { const k = seg(f, F.denunciou + 4, F.denunciou + 12); fx('clk', 200.95, 1.35, -0.8, 0.25, `bg|${q(k, 10)}`, (p) => bang(p, k)); } }
  // ---------- D3: o homem do ferro-velho se ferrou ----------
  if (id === 'D3') { const hit = F.ferrou - 4, dz = f >= hit, k = seg(f, F.o_homem + 6, hit);
    card('poi', PO, -199.6, -0.8, alive(f, 7, { expr: dz ? 'dazed' : 'embarrassed', look: 0, tilt: dz ? 6 * Math.sin(t * 6) : 0, headTilt: dz ? 0 : -8, arms: [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { y: dz ? -0.1 : 0 });
    if (f >= F.o_homem + 6) fx('anv', -199.6, dz ? 2.34 : lerp(7.5, 2.44, k * k), -0.75, 0.45, 'anv', K.anvil, dz ? 0.08 * Math.sin(t * 6) : 0);
    if (dz) { fx('st', -199.6, 2.15, -0.6, 0.35, `st|${q(t, 10)}`, (p) => stars(p, q(t, 10)));
      if (f < hit + 12) { const b = seg(f, hit, hit + 12); fx('bang', -199.6, 2.3, -0.6, 0.6, `bg|${q(b, 10)}`, (p) => bang(p, b)); } } }
  // ---------- E1: volta pra vender de novo ----------
  if (id === 'E1') { const p = seg(f, s.a, F.tentou - 4), wl = walkLegs(t, 2.2, 0.35), plant = f >= F.tentou - 2, ag = f >= F.novo2 - 4;
    const hits = [F.tentou, F.tentou + 8, F.tentou + 16].filter((h) => f >= h).length, sink = 0.12 * (3 - hits) / 3;
    if (plant) sale('sale', -0.6, 0.84 - sink, LZ + 0.05, 1.0, { stake: 1, sway: f < F.tentou + 22 ? 2 * Math.sin(t * 30) : 0, again: ag ? spring(seg(f, F.novo2 - 4, F.novo2 + 8), 8, 4) : 0 });
    for (const h of [F.tentou, F.tentou + 8, F.tentou + 16]) if (f >= h && f < h + 6) fx('bang', -0.95, 1.15, LZ + 0.2, 0.3, `bg|${q(seg(f, h, h + 6), 10)}`, (pp) => bang(pp, seg(f, h, h + 6)));
    if (ag && f < F.novo2 + 12) { const k = seg(f, F.novo2 - 2, F.novo2 + 12); fx('bang2', -0.95, 1.0, LZ + 0.2, 0.6, `bg|${q(k, 10)}`, (pp) => bang(pp, k)); }
    const ham = plant && f < F.tentou + 22;
    card('lus', L, lerp(2.1, 0.2, easeOut(p)), LZ, alive(f, 2, { expr: ag ? 'wink' : ham ? 'malicia' : 'whistle', look: ham ? -0.6 : ag ? 0 : -0.3, tilt: ham ? -6 : 0,
      prop: ham ? { kind: 'hammer', side: 1, ang: -20 } : plant ? null : { kind: 'sign', side: 1 }, arms: [{ a: 8, e: 6 }, ham ? hammerArm(f, F.tentou - 6) : ag ? { a: 110, e: 60 } : { a: 50, e: 60 }], ...(p < 1 ? wl : {}) }), { y: p < 1 ? wl.bob : 0 });
    if (f >= F.novo2) { const k = seg(f, F.novo2, F.novo2 + 14); fx('spk', -0.15, 2.3, LZ + 0.2, 0.3, `spk|${q(k, 12)}`, (pp) => sparkleFx(pp, k)); } }
  // ---------- E2: dessa vez o comprador chama a polícia ----------
  if (id === 'E2') { const wh = f >= F.chamou2 - 2;
    card('dl', K.DEALER(3), 100.0, 0.15, alive(f, 14, { expr: wh ? 'stern' : 'suspicious', look: 0.5, prop: wh ? { kind: 'whistle', side: 1 } : null, arms: [{ a: 8, e: 6 }, wh ? { a: 40, e: 150, front: true } : { a: 20, e: 20 }] }));
    card('lus', L, 101.2, 0.15, alive(f, 2, { expr: f >= F.polícia2 - 2 ? 'shock' : wh ? 'nervous' : 'confident', look: -0.5, sweat: wh ? 1 : 0, arms: [{ a: 8, e: 6 }, f >= F.polícia2 - 2 ? { a: 150, e: 30 } : { a: 20, e: 20 }] }), { flip: true });
    if (wh) { const k = (T(f) * 3) % 1; fx('whl', 99.55, 1.95, 0.3, 0.32, `wl|${q(k, 8)}`, (p) => whistleLines(p, q(k, 8)), Math.PI); } }
  // ---------- E3: e ele fugiu de novo ----------
  if (id === 'E3') { const p = seg(f, s.a, s.b), x = lerp(3.4, -3.4, p), run = walkLegs(t, 3.4, 0.6), run2 = walkLegs(t + 0.13, 3.4, 0.6);
    card('lus', L, x, 2, alive(f, 2, { expr: 'frantic', look: -0.8, tilt: -12, prop: { kind: 'suitcase', side: 1 }, arms: [{ a: 150, e: 20 }, { a: 40, e: 10 }], ...run }), { y: run.bob, flip: true });
    for (let i = 0; i < 2; i++) card('g' + i, K.GENDARME(i), x + 1.5 + 1.0 * i, 1.6 - 0.5 * i, alive(f, 20 + i, { expr: 'stern', look: -0.8, tilt: -10, prop: i ? null : { kind: 'whistle', side: 1 }, arms: [{ a: 120, e: 30 }, i ? { a: 120, e: 30 } : { a: 40, e: 150, front: true }], ...(i ? run : run2) }), { y: run.bob, flip: true, res: 'mid' });
    fx('dust', x + 0.6, 0.35, 2.1, 0.5, `sm|${q(t, 8)}`, (pp) => smokePuffs(pp, q(t, 8))); }
  // ---------- F1: preso anos depois, nos EUA ----------
  if (id === 'F1') { const k = easeOut(seg(f, F.preso - 6, F.preso)), cl = f >= F.preso;
    fx('press', 299.15, 0.84 * 0.6 - 0.08, -1.6, 0.6, `pr|${q(t, 6)}`, (p) => K.press(p, { t: q(t, 6) }));
    card('lus', L, 300.0, -0.6, alive(f, 2, { expr: cl ? 'sheepish' : 'shock', look: cl ? 0.4 : 0, arms: [{ a: 20, e: 70, front: true }, { a: 20, e: 70, front: true }] }));
    card('cop', COP, 300.9, -0.7, alive(f, 22, { expr: 'stern', look: -0.5, arms: [{ a: 8, e: 6 }, { a: 40, e: 40 }] }), { flip: true });
    fx('cuffs', 300.0, 1.05, -0.35, 0.26, `cf|${q(k, 10)}`, (p) => K.cuffs(p, { k }));
    if (cl && f < F.preso + 10) { const b = seg(f, F.preso, F.preso + 10); fx('bang', 300.0, 1.05, -0.3, 0.4, `bg|${q(b, 10)}`, (p) => bang(p, b)); } }
  // ---------- F2: a prensa de dinheiro falso ----------
  if (id === 'F2') { const fk = f >= F.falso2 - 3;
    fx('press', 299.15, 0.84 * 0.6 - 0.08, -1.6, 0.6, `pr|${q(t, 6)}`, (p) => K.press(p, { t: q(t, 6) }));
    card('lus', L, 299.85, -1.3, alive(f, 2, { expr: 'malicia', look: -0.6, arms: [{ a: 8, e: 6 }, { a: 50, e: 40 }] }), { flip: true, res: 'mid' });
    for (let i = 0; i < 6; i++) { const st = s.a + i * 6; const k = ((f - st) / 26); if (k < 0 || k >= 1) continue;
      fx('b' + i, 299.15 + (i % 2 ? 0.5 : -0.5) * k, 1.1 + 0.9 * Math.sin(k * Math.PI), -1.3 + 0.5 * k, 0.14, 'bill$', (p) => K.bill(p, { usd: 1 }), t * 300 + i * 50); }
    if (fk) { const g = spring(seg(f, F.falso2 - 3, F.falso2 + 7), 8, 4), k = seg(f, F.falso2 - 1, F.falso2 + 5); fx('fb', 299.35, 1.5, -1.05, 0.3 * g, `fb|${q(k, 10)}`, (p) => fakeBill(p, k), -0.07); } }
  // ---------- F3 / Z1: Alcatraz ----------
  if (id === 'F3') card('lus', CV, -299.9, -0.4, alive(f, 2, { expr: f >= F.alcatraz - 2 ? 'tired' : 'sheepish', look: 0, headTilt: -6, arms: [{ a: 140, e: 20 }, { a: 140, e: 20 }] }));
  if (id === 'Z1') { const lift = f >= F.china - 26, hung = f >= F.china - 2;
    card('lus', CV, -299.95, -0.4, alive(f, 2, { expr: hung ? 'wink' : lift ? 'malicia' : 'think', look: hung ? 0 : 0.4, prop: lift && !hung ? { kind: 'sign', side: 1 } : null,
      arms: [{ a: 8, e: 6 }, hung ? { a: 110, e: 60 } : lift ? { a: 100, e: 40 } : { a: 40, e: 140, front: true }] }));
    if (hung) { const g = spring(seg(f, F.china - 2, F.china + 8), 8, 4); sale('sale', -299.47, 1.42, 0.42, 0.46, { sway: 6 * (1 - g) }); const k = seg(f, F.china, F.china + 14); fx('spk', -299.47, 1.55, 0.5, 0.3, `spk|${q(k, 12)}`, (pp) => sparkleFx(pp, k)); } }
};
