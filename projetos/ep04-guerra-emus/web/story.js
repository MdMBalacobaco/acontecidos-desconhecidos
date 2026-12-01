// story.js — EP04 "A Guerra dos Emus" (≈48 s). Regras de retenção (quadro 0 com ação, corte a cada ~2 s, re-gancho em "Voltaram")
// e humor quinta série (olhar malicioso + zoom curto nas palavras-piada: passarinhos, hora H, rabo, passarinho grande).
// Tiros são só fumacinha e poeira no chão: nenhum emu é atingido em cena.
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1440;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, n = 0) => { const h = WD.filter((x) => norm(x.w) === w); if (!h.length) throw new Error('palavra não achada: ' + w); return h[Math.min(n, h.length - 1)].f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  for (const w of ['vergonha', 'porque', 'conta', 'vinte', 'quase', 'metros', 'invadiram', 'trigo', 'austrália', 'fazendeiros', 'pediram', 'reforço', 'mandou', 'major', 'soldados', 'metralhadoras',
    'primeira', 'emboscada', 'emus', 'mira', 'hora', 'vamos', 'travou', 'bem', 'plano', 'caminhão', 'só', 'corre', 'cinquenta', 'muita', 'sacudida', 'nenhum', 'resultado',
    'uma', 'semana', 'recuou', 'com', 'rabo', 'pernas', 'voltaram', 'balas', 'pelas', 'contas', 'próprio', 'tiros', 'derrubar', 'relatório', 'elogiou', 'inimigo', 'disse', 'aguentavam',
    'bala', 'tanque', 'guerra', 'chamaram', 'mais', 'três', 'vezes', 'nunca', 'quis', 'saber', 'mande', 'amigo', 'dá', 'grande']) F[w] = at(w);
  F.zigue = WD.find((x) => norm(x.w).startsWith('zigue')).f;
  F.pass0 = at('passarinhos', 0); F.pass1 = at('passarinhos', 1); F.pass2 = at('passarinho', 0); F.pass3 = at('passarinho', 1); F.pass4 = at('passarinho', 2);
  F.e_arma = at('e', 2); F.mil1 = at('mil', 1); F.mil2 = at('mil', 2); F.dez0 = at('dez', 0); F.dez1 = at('dez', 1); F.hora1 = at('hora', 1); F.h = WD.find((x) => /^H\.?$/.test(x.w)).f;
  F.e_rel = at('relatório') - 7; F.os_faz2 = at('fazendeiros', 1) - 5; F.o_exe3 = at('exército', 4) - 5; F.mais1 = at('mais', 0); F.mais2 = at('mais', 1);
  const S = [['H1', 0], ['H2', F.porque - 2], ['H3', F.pass0 - 3], ['A1', F.pass1 - 2], ['A2', F.invadiram - 5], ['B1', F.fazendeiros - 5], ['B2', F.mandou - 19], ['B3', F.soldados - 11],
    ['C1', F.primeira - 2], ['C2', F.mil1 - 2], ['C3', F.hora - 2], ['C4', F.e_arma - 2], ['C5', F.bem - 2], ['D1', F.plano - 2], ['D2', F.só - 2], ['D3', F.muita - 2], ['D4', F.nenhum - 7],
    ['E1', F.uma - 2], ['E2', F.com - 2], ['F1', F.voltaram - 2], ['F2', at('quase', 1) - 2], ['F3', F.pelas - 2], ['F4', F.derrubar - 7],
    ['G1', F.e_rel], ['G2', F.disse - 2], ['P1', F.os_faz2], ['P2', F.o_exe3], ['Z1', F.mande - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1;

// ---------------- cartões ----------------
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.build}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const EMU_S = 1.18;
const emuCard = (id, x, z, opts, extra = {}) => {
  const res = extra.res || 'mid', [w, h] = res === 'hi' ? [600, 1000] : res === 'lo' ? [180, 300] : [360, 600], col = K.EMU_COLS[extra.col || 0];
  const o2 = { ...opts }; if (o2.phase !== undefined) o2.phase = Math.round(o2.phase * 8) / 8 % 1; if (o2.t !== undefined) o2.t = q(o2.t, 6);
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || EMU_S, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `emu|${extra.col || 0}|${res}|${JSON.stringify(o2, (k, v) => (typeof v === 'number' ? q(v, 12) : v))}`, draw: (g) => K.emu(new K.Pen(g), col, o2) });
};
/** personagem vivo: respiração + peso + cabeça + piscadas */
const alive = (f, seed, o = {}) => ({ ...o, seed, tilt: (o.tilt || 0) + 1.8 * Math.sin(f / 30 * 1.4 + seed), headTilt: (o.headTilt || 0) + 3 * Math.sin(f / 30 * 1.1 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.15 * Math.sin(f / 30 * 0.7 + seed) });
/** emu vivo: pescoço balança, piscadas */
const emuAlive = (f, seed, o = {}) => ({ ...o, blink: o.blink ?? blinkAt(f, seed + 300), look: (o.look || 0) + 0.25 * Math.sin(f / 30 * 1.3 + seed), neck: (o.neck || 0) + (o.pose === 'run' ? 0 : 0.06 + 0.06 * Math.sin(f / 30 * 2.1 + seed)) });
const fx = (id, x, y, z, s, key, draw, roll = 0, w = 300, h = 500) => placeCard({ id, x, y, z, s, w, h, key, blob: false, roll, draw });
const walkLegs = (t, sp = 1.8, amp = 0.35) => { const w = Math.sin(t * sp * 6.283); return { legs: { l: Math.max(0, w) * amp, r: Math.max(0, -w) * amp }, bob: 0.025 * Math.abs(w) }; };
const puff = (g, col = 'rgba(240,236,226,0.92)') => { g.fillStyle = col; for (const [x, y, r] of [[150, 300, 95], [95, 340, 70], [210, 345, 75], [150, 380, 70]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } };
const dustPuff = (g) => puff(g, 'rgba(214,160,110,0.9)');
const flash = (g) => { const p = new K.Pen(g); K.fxBurst(p, 0.8, '#ffd84a', 9); };
/** rajada: fumacinha na boca da arma + poeira no chão errando o alvo (nunca acerta) */
const burst = (tag, f, f0, f1, muzzle, aim, n = 6) => {
  if (f < f0 || f > f1 + 20) return;
  for (let k = 0; k < n; k++) { const ph = ((f - f0) / 4 + k / n) % 1, on = f - f0 > k * 2 && f < f1;
    if (!on && ph > 0.95) continue;
    fx(`${tag}m${k}`, muzzle[0] + ph * 0.5 * Math.cos(k), muzzle[1] + ph * 0.5, muzzle[2] + ph * 0.3 * Math.sin(k), 0.12 + ph * 0.25, 'puff', puff, k);
    fx(`${tag}d${k}`, aim[0] + 3 * (rnd(k, Math.floor((f - f0) / 6)) - 0.5), 0, aim[2] + 2 * (rnd(k + 5, Math.floor((f - f0) / 6)) - 0.5), 0.25 + ph * 0.35, 'dust', dustPuff, k); }
  if (f < f1 && (f - f0) % 3 === 0) fx(`${tag}fl`, muzzle[0], muzzle[1] - 0.1, muzzle[2], 0.14, 'flash', flash);
};

// posições-chave
const TRK = (f, x0, v) => x0 + v * (f / 30);           // caminhão andando em +x
const muzzleOf = (tx, tz, gunYaw, pitch = 0) => [tx - 1.5 + Math.cos(gunYaw) * 0.92, 1.95 + Math.sin(pitch) * 0.9, tz - Math.sin(gunYaw) * 0.92];

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b, t = T(f);
  switch (s.id) {
    case 'H1': { const x = TRK(f, -6, 6); return { pos: [x - 0.7 + 0.004 * f, 1.9 + 0.05 * Math.sin(t * 9), 6.6], look: [x - 0.9, 1.55, 0], fov: 46, roll: 1.5 * Math.sin(t * 7) }; }
    case 'H2': { const x = TRK(f, -6, 6), c = camFromKeys([k(s.a, [-1.1, 2.55, 4.1], [-1.5, 2.25, 0.5], 40), k(F.vinte - 2, [-1.1, 2.55, 3.9], [-1.5, 2.25, 0.5], 40), k(F.vinte + 6, [-1.25, 2.45, 3.2], [-1.5, 2.3, 0.5], 38, 0, 'out'), k(E, [-1.25, 2.45, 3.15], [-1.5, 2.3, 0.5], 38)], f); c.pos[0] += x; c.look[0] += x; return c; }
    case 'H3': return camFromKeys([k(s.a, [-19.55, 1.95, 3.2], [-19.6, 1.75, 0], 40), k(F.pass0 - 1, [-19.55, 1.95, 3.2], [-19.6, 1.8, 0], 40), k(F.pass0 + 6, [-19.42, 2.05, 2.2], [-19.42, 2.0, 0], 38, 0, 'out'), k(E, [-19.42, 2.05, 2.15], [-19.42, 2.0, 0], 38)], f, { kicks: [[F.pass0, 0.6]] });
    case 'A1': return camFromKeys([k(s.a, [-29.8, 1.5, 4.9], [-30.0, 1.35, 0], 40), k(F.metros - 2, [-29.8, 1.5, 4.8], [-30.0, 1.4, 0], 40), k(F.metros + 6, [-29.85, 1.75, 4.2], [-30.1, 1.7, 0], 40, 0, 'out'), k(E, [-29.85, 1.75, 4.15], [-30.1, 1.7, 0], 40)], f);
    case 'A2': return camFromKeys([k(s.a, [3.5, 3.0, 4.2], [0, 0.9, -11], 44), k(E, [2.5, 2.8, 3.8], [-1, 0.9, -11], 44)], f);
    case 'B1': return camFromKeys([k(s.a, [-56.4, 1.75, 3.4], [-58.3, 1.5, -0.8], 40), k(F.reforço - 3, [-56.5, 1.75, 3.2], [-58.3, 1.5, -0.8], 40), k(F.reforço + 5, [-57.2, 1.7, 1.9], [-58.3, 1.55, -0.8], 38, 0, 'out'), k(E, [-57.2, 1.7, 1.85], [-58.3, 1.55, -0.8], 38)], f, { kicks: [[F.reforço, 0.5]] });
    case 'B2': return camFromKeys([k(s.a, [0.15, 1.9, 65.4], [0, 1.8, 63], 38), k(E, [0.2, 1.9, 65.2], [0, 1.8, 63], 38)], f, { kicks: [[F.major, 0.4]] });
    case 'B3': return camFromKeys([k(s.a, [0.2, 1.9, 65.2], [0, 1.8, 63], 38), k(F.soldados + 4, [0.5, 2.3, 68.5], [0, 1.3, 62.6], 42, 0, 'out'), k(E, [0.5, 2.4, 69.6], [0, 1.25, 62.6], 42)], f, { kicks: [[F.metralhadoras, 0.5]] });
    case 'C1': return camFromKeys([k(s.a, [61.4, 3.4, 8.2], [59.6, 0.5, -4], 42), k(E, [61.2, 3.3, 7.8], [59.6, 0.5, -4], 42)], f);
    case 'C2': return camFromKeys([k(s.a, [59.0, 1.05, 3.4], [60.2, 0.95, -12], 24), k(E, [59.05, 1.05, 3.2], [60.2, 0.95, -12], 22)], f);
    case 'C3': return camFromKeys([k(s.a, [59.15, 1.05, 0.9], [59.45, 0.95, 3.0], 40), k(E, [59.2, 1.02, 1.1], [59.45, 0.95, 3.0], 38)], f);
    case 'C4': return camFromKeys([k(s.a, [59.3, 1.0, 1.4], [59.45, 0.9, 3.0], 38), k(E, [59.3, 1.0, 1.45], [59.45, 0.9, 3.0], 38)], f, { kicks: [[F.travou, 1.2]] });
    case 'C5': return camFromKeys([k(s.a, [59.35, 1.0, 0.9], [59.45, 0.98, 3.0], 38), k(F.h - 3, [59.4, 1.02, 1.0], [59.45, 1.0, 3.0], 38), k(F.h + 4, [59.42, 1.04, 1.35], [59.45, 1.02, 3.0], 38, 0, 'out'), k(E, [59.42, 1.04, 1.37], [59.45, 1.02, 3.0], 38)], f, { kicks: [[F.h, 0.5]] });
    case 'D1': return camFromKeys([k(s.a, [4.8, 0.9, 5.2], [-0.6, 1.7, 0], 42), k(F.caminhão - 2, [4.4, 0.95, 4.8], [-0.6, 1.7, 0], 42), k(F.caminhão + 6, [3.8, 1.0, 4.0], [-0.6, 1.8, 0], 40, 0, 'out'), k(E, [3.75, 1.0, 3.95], [-0.6, 1.8, 0], 40)], f, { kicks: [[F.caminhão, 0.5]] });
    case 'D2': { const ex = emuX(f); return { pos: [ex + 0.4, 1.7, 5.6], look: [ex, 1.45, 0], fov: 40, roll: 1.2 * Math.sin(t * 10) }; }
    case 'D3': { const x = TRK(f, -30, 7); return { pos: [x - 3.9, 2.35 + 0.08 * Math.sin(t * 23), 1.5], look: [x - 1.2, 2.1, -0.2], fov: 42, roll: 4 * Math.sin(t * 19) }; }
    case 'D4': { const x = TRK(f, -30, 7), c = camFromKeys([k(s.a, [-1.45, 2.4, 3.1], [-1.5, 2.35, 0.5], 38), k(E, [-1.45, 2.42, 2.8], [-1.5, 2.38, 0.5], 36)], f); c.pos[0] += x; c.look[0] += x; return c; }
    case 'E1': return camFromKeys([k(s.a, [7, 2.0, 7.5], [0, 1.2, 0], 40), k(E, [6.5, 2.2, 7.2], [-6, 1.0, 0], 40)], f);
    case 'E2': { const x = soldierWalkX(f); return { pos: [x + 0.1, 1.15, 4.0], look: [x - 0.1, 1.0, 0], fov: 40, roll: 0 }; }
    case 'F1': return camFromKeys([k(s.a, [11, 0.45, 2.2], [0, 1.4, 0], 44), k(E, [10.8, 0.45, 2.1], [2, 1.5, 0], 44)], f, { kicks: [[s.a + 3, 1.0]] });
    case 'F2': return camFromKeys([k(s.a, [-3.0, 2.0, 67.0], [-3.4, 1.0, 61], 42), k(E, [-3.1, 2.1, 66.7], [-3.4, 1.1, 61], 42)], f);
    case 'F3': return camFromKeys([k(s.a, [0.9, 1.65, 63.0], [0.15, 1.45, 60.6], 40), k(F.dez1 - 2, [0.85, 1.65, 62.8], [0.15, 1.5, 60.6], 40), k(F.dez1 + 5, [0.6, 1.7, 62.1], [0.15, 1.55, 60.6], 38, 0, 'out'), k(E, [0.6, 1.7, 62.05], [0.15, 1.55, 60.6], 38)], f, { kicks: [[F.dez1, 0.5]] });
    case 'F4': return camFromKeys([k(s.a, [0.5, 1.75, 62.9], [0.15, 1.65, 60.6], 38), k(F.pass2 - 2, [0.48, 1.75, 62.8], [0.15, 1.67, 60.6], 38), k(F.pass2 + 4, [0.32, 1.8, 62.15], [0.15, 1.75, 60.6], 36, 0, 'out'), k(E, [0.32, 1.8, 62.12], [0.15, 1.75, 60.6], 36)], f, { kicks: [[F.pass2, 0.4]] });
    case 'G1': return camFromKeys([k(s.a, [1.6, 1.6, 63.2], [0.3, 1.2, 60.7], 40), k(F.elogiou - 2, [1.5, 1.6, 63.0], [0.3, 1.3, 60.7], 40), k(F.elogiou + 6, [1.0, 1.65, 62.2], [0.2, 1.5, 60.7], 38, 0, 'out'), k(E, [1.0, 1.65, 62.15], [0.2, 1.5, 60.7], 38)], f);
    case 'G2': return camFromKeys([k(s.a, [-47.6, 1.0, 4.6], [-48, 1.5, 0], 40), k(F.tanque - 2, [-47.6, 0.95, 4.5], [-48, 1.55, 0.5], 40), k(F.tanque + 6, [-47.7, 0.6, 4.1], [-48, 1.65, 0.8], 44, -3, 'out'), k(E, [-47.7, 0.6, 4.05], [-48, 1.65, 0.8], 44, -3)], f, { kicks: [[F.tanque, 1.0], [F.guerra, 0.6]] });
    case 'P1': return camFromKeys([k(s.a, [41.4, 1.7, 33.4], [40.0, 1.3, 29.3], 40), k(E, [41.2, 1.7, 33.0], [40.0, 1.3, 29.3], 40)], f, { kicks: [[F.chamaram, 0.3], [F.mais1, 0.3], [F.vezes, 0.3]] });
    case 'P2': return camFromKeys([k(s.a, [40.6, 1.75, 32.6], [40.05, 1.45, 29.4], 40), k(F.pass3 - 3, [40.55, 1.75, 32.4], [40.05, 1.5, 29.4], 40), k(F.pass3 + 4, [40.3, 1.8, 31.6], [40.05, 1.65, 29.4], 38, 0, 'out'), k(E, [40.3, 1.8, 31.55], [40.05, 1.65, 29.4], 38)], f, { kicks: [[F.nunca, 0.8], [F.pass3 + 2, 0.6]] });
    default: return camFromKeys([k(s.a, [-19.45, 2.0, 2.7], [-19.48, 1.95, 0], 38), k(F.grande - 3, [-19.44, 2.02, 2.5], [-19.46, 1.98, 0], 38), k(F.grande + 5, [-19.4, 2.08, 2.1], [-19.4, 2.05, 0], 36, 0, 'out'), k(FRAMES + 5, [-19.4, 2.08, 2.08], [-19.4, 2.05, 0], 36)], f, { kicks: [[F.grande, 0.4]] });
  }
};
// trajetórias usadas pela câmera e pelo elenco
const emuX = (f) => -60 + 14 * (f - F.só) / 30;                     // 50 km/h ≈ 14 m/s
const soldierWalkX = (f) => -8 + 1.1 * (f - F.com) / 30;
const tankZ = (f) => -2.2 + 0.7 * (f - F.disse) / 30;

const LIGHT = { B2: 'tent', B3: 'tent', F2: 'tent', F3: 'tent', F4: 'tent', G1: 'tent', P1: 'office', P2: 'office', E1: 'dusk', E2: 'dusk' };
const DOF = { H1: 3, H2: 10, H3: 14, A1: 8, A2: 0, B1: 9, B2: 12, B3: 5, C1: 3, C2: 6, C3: 12, C4: 12, C5: 14, D1: 6, D2: 8, D3: 8, D4: 12, E1: 3, E2: 8, F1: 4, F2: 6, F3: 10, F4: 13, G1: 10, G2: 7, P1: 8, P2: 10, Z1: 14 };
const CENTER = { C1: [60, 0], C2: [60, -6], C3: [59.5, 2], C4: [59.5, 2], C5: [59.5, 2], B1: [-59, 0], B2: [0, 62], B3: [0, 62], F2: [-2, 62], F3: [0, 61], F4: [0, 61], G1: [0, 61], P1: [40, 29], P2: [40, 29] };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  applyLight(LIGHTS[LIGHT[id] || 'hot'], CENTER[id] || (id === 'H1' || id === 'H2' ? [TRK(f, -6, 6), 0] : id === 'D2' ? [emuX(f), 0] : id === 'D3' || id === 'D4' ? [TRK(f, -30, 7), 0] : id === 'E2' ? [soldierWalkX(f), 0] : id === 'G2' ? [-48, 0] : id[0] === 'A' && id === 'A1' ? [-30, 0] : [0, 0]));
  // caminhão: onde aparece e como anda
  let truck = null, shake = 0, gunYaw = 0, gunPitch = 0, dust = false, wheelSpin;
  if (id === 'H1' || id === 'H2') { truck = [TRK(f, -6, 6), 0, 0]; shake = 0.6; gunYaw = Math.PI / 2 - 0.3 + 0.15 * Math.sin(t * 3); dust = true; }
  if (id === 'D1') { const go = smooth(seg(f, F.caminhão + 4, s.b + 30)); truck = [0 + 4 * go * go, 0, 0]; shake = 0.15 + 0.4 * (f >= F.caminhão ? 1 : 0); gunYaw = 0.6 + 0.2 * Math.sin(t * 2); wheelSpin = go * 20; }
  if (id === 'D2') { truck = [emuX(f) - 9 - 4 * seg(f, s.a, s.b), 0, 0.2]; shake = 0.9; gunYaw = 0.3 * Math.sin(t * 7); dust = true; }
  if (id === 'D3' || id === 'D4') { truck = [TRK(f, -30, 7), 0, 0]; shake = id === 'D3' ? 1.6 : 1.0; gunYaw = Math.PI / 2 - 0.2 + 0.5 * Math.sin(t * 9); gunPitch = 0.35 + 0.3 * Math.sin(t * 13); dust = true; }
  if (id === 'E1') { const x = 2 - 7 * (f - s.a) / 30; truck = [x, 0, 0, Math.PI]; shake = 0.4; dust = true; }
  if (id === 'F1') { const k = easeOut(seg(f, s.a, s.b)); truck = [lerp(-12, 4.5, k), 0, 0]; shake = 0.8; gunYaw = 0; dust = true; }
  worldAt(f, { truck, shake, gunYaw, gunPitch, dust, wheelSpin, crank: id === 'B1' ? Math.sin(t * 9) * 0.5 : 0, ring: id === 'B1' ? 1 : 0,
    telRing: id === 'P1' && [F.chamaram, F.mais1, F.vezes].some((r) => f >= r - 2 && f < r + 10) ? 1 : 0,
    crates: id === 'F2' ? 4 + 20 * seg(f, s.a + 2, F.balas + 8) : 24, damRecoil: id === 'C4' && f < F.travou });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = SHOTS.filter((x) => x.id === 'E1' || x.id === 'F1').reduce((m, x) => Math.max(m, f >= x.a ? Math.max(0, 1 - (f - x.a) / 6) * 0.85 : 0), 0);
  post.vignette = 0.24;
  beginCards(); cast(f, s, t, { truck, gunYaw, gunPitch }); endCards();
};

// ---------------- elenco por tomada ----------------
const SOLD = [K.DIGGER(0), K.DIGGER(1), K.DIGGER(2)];
const runner = (id, f, x, z, seed, o = {}, extra = {}) => { const ph = (f / 30 * (o.cad || 3.2) + rnd(seed, 1)) % 1;
  emuCard(id, x, z, emuAlive(f, seed, { pose: 'run', phase: ph, eyes: o.eyes || 'open', beak: o.beak || 'closed', look: o.look ?? 0.3 }), { ...extra, y: (extra.y || 0) + 0.03 * Math.abs(Math.sin(ph * Math.PI * 2)) }); };

const cast = (f, s, t, W) => {
  const id = s.id;
  // ---------- H1: perseguição no trigal (quadro 0 já em ação) ----------
  if (id === 'H1' || id === 'H2') {
    const x = W.truck[0], gy = W.gunYaw;
    card('gunner', SOLD[0], x - 1.5, 0.5, alive(f, 1, { expr: id === 'H1' ? (t < 0.9 ? 'frantic' : 'shock') : f < F.conta ? 'nervous' : 'embarrassed', sweat: id === 'H2' ? 1 : 0, t,
      arms: [{ a: 70, e: 20, front: true }, { a: 75, e: 15, front: true }], look: id === 'H1' ? -0.6 : 0 }), { y: 1.05 + 0.04 * Math.abs(Math.sin(t * 13)), res: id === 'H2' ? 'hi' : 'mid' });
    card('loader', SOLD[1], x - 2.35, 0.25, alive(f, 2, { expr: id === 'H1' ? 'shock' : 'pained', arms: [{ a: 150, e: 20 }, { a: 150, e: 20 }], t }), { y: 1.05 + 0.04 * Math.abs(Math.sin(t * 13 + 1)), res: 'mid' });
    // emus correndo mais rápido que o caminhão, no trigal (atrás) e um na beira da estrada (frente)
    for (let i = 0; i < 9; i++) { const ex = x - 14 + i * 3.2 + 7.6 * t + 2 * rnd(i, 4), ez = -6.2 - 2.2 * rnd(i, 5) - (i % 3) * 1.4;
      runner('herd' + i, f, ex, ez, 20 + i, { eyes: i % 4 === 0 ? 'happy' : 'open' }, { res: 'lo', col: i % 3 }); }
    if (id === 'H1') { const ex = x - 0.3 + 0.25 * Math.sin(t * 2), ez = 2.5 + 0.25 * Math.sin(t * 5); runner('front', f, ex, ez, 7, { eyes: t > 1.2 ? 'malicia' : 'open', beak: t > 1.2 ? 'smirk' : 'open', look: -0.6 }, { res: 'mid' }); }
    burst('h', f, id === 'H1' ? 4 : s.a, id === 'H1' ? s.b : F.conta, muzzleOf(x, 0, gy), [x + 2, 0, -7]);
  }
  // ---------- H3 / Z1: o emu grandão freia na frente da câmera ----------
  if (id === 'H3' || id === 'Z1') {
    const stop = id === 'H3' ? easeOut(seg(f, s.a, F.pass0 - 2)) : 1, ex = lerp(-23.5, -19.7, stop), braking = id === 'H3' && f < F.pass0 - 2;
    const z1 = id === 'Z1', wink = z1 && f >= F.grande - 2;
    emuCard('star', ex, 0, braking ? { pose: 'run', phase: (t * 3) % 1, eyes: 'shock', beak: 'open', look: 0.5 } :
      emuAlive(f, 3, { eyes: wink ? 'wink' : (z1 && f < F.amigo) ? 'smug' : 'malicia', beak: 'smirk', brow: z1 ? 0.3 + 0.5 * Math.max(0, Math.sin(t * 6)) : spring(seg(f, F.pass0 - 1, F.pass0 + 14), 9, 4), look: -0.2, wing: wink ? Math.abs(Math.sin(t * 7)) : 0 }),
      { res: 'hi', roll: braking ? 0 : -0.04 * Math.sin(Math.PI * seg(f, F.pass0 - 2, F.pass0 + 6)) });
    for (let i = 0; i < 4; i++) runner('bg' + i, f, -32 + i * 5 + 6 * t % 20, -9 - i * 1.5, 40 + i, {}, { res: 'lo', col: i % 3 });
  }
  // ---------- A1: o soldado mede o "passarinho" ----------
  if (id === 'A1') { const up = smooth(seg(f, F.quase - 4, F.metros + 2));
    emuCard('tall', -30.45, 0, emuAlive(f, 4, { eyes: f < F.metros ? 'open' : 'smug', beak: 'smirk', look: 0.6, neck: -0.05 }), { res: 'hi', s: EMU_S * 1.1 });
    card('meas', SOLD[1], -29.55, 0.25, alive(f, 5, { expr: f < F.metros ? 'nervous' : 'shock', prop: { kind: 'ruler', side: -1, ang: -6 }, arms: [{ a: 40 + 100 * up, e: 20, front: true }, { a: 10, e: 8 }], look: -0.5, headTilt: -14 * up }), { s: 0.9 }); }
  // ---------- A2: a invasão do trigal ----------
  if (id === 'A2') {
    for (let i = 0; i < 22; i++) { const ex = -10 + (i % 8) * 2.6 + 4.5 * (f - s.a) / 30 + 1.2 * rnd(i, 1), ez = -6.4 - Math.floor(i / 8) * 3.2 - 1.6 * rnd(i, 2);
      runner('inv' + i, f, ex, ez, 60 + i, { eyes: i % 5 === 0 ? 'happy' : 'open', beak: i % 3 === 0 ? 'open' : 'closed' }, { res: 'lo', col: i % 3 });
      if (i % 3 === 0) for (let k = 0; k < 2; k++) { const ph = (t * 1.6 + k / 2 + i * 0.13) % 1; fx(`wh${i}_${k}`, ex - 0.6 - ph, 0.9 + ph * 1.4 - ph * ph * 1.6, ez + 0.2, 0.15, 'wheatbit', (g) => { const p = new K.Pen(g); p.ell(150, 300, 30, 70, '#ecc868', 8); }, ph * 9); } }
    [[1.2, -0.6, 0], [2.4, -1.4, 1]].forEach(([x, z, i]) => card('farmA' + i, K.FARMER(i), x, z, alive(f, 70 + i, { expr: i ? 'pained' : 'shock', arms: [{ a: 150, e: 25 }, { a: 150 - 20 * Math.sin(t * 8), e: 25 }] }), { res: 'mid' })); }
  // ---------- B1: o fazendeiro pede reforço no telefone de manivela ----------
  if (id === 'B1') { const yell = f >= F.pediram - 2;
    card('farmer', K.FARMER(0), -58.35, -0.55, alive(f, 80, { expr: yell ? (f >= F.reforço - 2 ? 'frantic' : 'shock') : 'nervous', prop: { kind: 'earpiece', side: 1 }, arms: [{ a: 50 + 25 * Math.sin(t * 9), e: 60, front: true }, { a: 25, e: 150, front: true }], look: -0.5 }), { y: 0.15 });
    emuCard('peek', -57.25, -0.35, emuAlive(f, 9, { eyes: 'malicia', beak: Math.sin(t * 5) > 0.3 ? 'open' : 'smirk', look: -0.6, neck: 0.25 }), { res: 'mid', flip: true, y: 0.15 });
    for (let i = 0; i < 3; i++) emuCard('eat' + i, -63 + i * 2.5, -6.2 - i * 0.8, emuAlive(f, 90 + i, { eyes: 'happy', neck: 0.6 + 0.3 * Math.sin(t * 6 + i) }), { res: 'lo', col: i % 3, flip: i % 2 === 0 }); }
  // ---------- B2/B3: o "exército": um major, dois soldados, duas metralhadoras ----------
  if (id === 'B2' || id === 'B3') { const sal = id === 'B2' ? spring(seg(f, F.major - 6, F.major + 10), 8, 4) : 1;
    card('major', K.MAJOR, 0, 63, alive(f, 100, { expr: id === 'B2' && f < F.major - 4 ? 'confident' : 'proud', arms: [{ a: 10, e: 8 }, { a: 10 + 135 * sal, e: 10 + 30 * sal }], look: 0 }));
    if (id === 'B3') { const lift = spring(seg(f, F.metralhadoras - 4, F.metralhadoras + 12), 8, 4);
      [[-1.05, 62.8, 0], [1.05, 62.8, 2]].forEach(([x, z, i]) => card('sold' + i, SOLD[i], x, z, alive(f, 110 + i, { expr: f >= F.metralhadoras ? 'proud' : 'confident', prop: { kind: 'lewis', side: 1, ang: -10 - 40 * lift },
        arms: [{ a: 50 + 30 * lift, e: 40, front: true }, { a: 60 + 30 * lift, e: 30, front: true }], look: i ? -0.3 : 0.3 }), { res: 'mid' })); } }
  // ---------- C1–C5: emboscada na represa ----------
  if (id === 'C1' || id === 'C2') {
    const herdT = (f - F.primeira) / 30;
    for (let i = 0; i < (id === 'C2' ? 30 : 14); i++) { const ex = 55 + (i % 10) * 1.1 + 0.6 * rnd(i, 1), ez = -19 - Math.floor(i / 10) * 2.2 + 2.6 * herdT + 1.2 * rnd(i, 2);
      const zl = -13.5 - (i % 4) * 0.6;
      if (ez < zl) runner('dam' + i, f, ex, ez, 120 + i, { cad: 2.4, eyes: i % 6 === 0 ? 'happy' : 'open' }, { res: 'lo', col: i % 3, flip: i % 2 === 0 });
      else emuCard('dam' + i, ex, zl, emuAlive(f, 120 + i, { eyes: 'happy', neck: 0.7 + 0.2 * Math.sin(t * 5 + i) }), { res: 'lo', col: i % 3, flip: i % 2 === 0 }); }
    if (id === 'C1') [[58.4, 3.3, 0], [59.6, 3.1, 2]].forEach(([x, z, i]) => card('amb' + i, SOLD[i], x, z, alive(f, 130 + i, { expr: i ? 'suspicious' : 'confident', legs: { crouch: 1 }, arms: [{ a: 60, e: 50, front: true }, { a: 70, e: 40, front: true }] }), { res: 'mid' }));
  }
  if (id === 'C3' || id === 'C4' || id === 'C5') {
    const jam = f >= F.travou - 1, emb = id === 'C5';
    const expr = id === 'C3' ? (f < F.vamos ? 'confident' : 'malicia') : !jam ? 'malicia' : id === 'C4' ? (f < F.travou + 10 ? 'shock' : 'pained') : f < F.h - 4 ? 'pained' : 'embarrassed';
    card('gunD', SOLD[0], 59.45, 3.0, alive(f, 140, { expr, sweat: emb ? 1 : 0, t, legs: { crouch: 1 }, arms: [{ a: 75, e: 30, front: true }, { a: 85, e: 20, front: true }], look: emb && f >= F.h - 3 ? 0 : -0.25, headTilt: emb ? -8 : 0 }), { y: -0.25 });
    if (id === 'C4' && jam) { const p0 = seg(f, F.travou - 1, F.travou + 18); fx('jam', 59.33, 0.78 + 0.5 * p0, 2.25, 0.18 + 0.4 * p0, 'jampuff', (g) => puff(g, 'rgba(60,60,64,0.85)'));
      fx('spring', 59.28 + 0.3 * p0, 0.8 + 0.6 * p0 - 0.8 * p0 * p0, 2.3, 0.07, 'spring', (g) => { const p = new K.Pen(g); const pts = []; for (let i = 0; i < 40; i++) pts.push([150 + 40 * Math.cos(i * 0.9), 120 + i * 9 + 6 * Math.sin(i * 0.9)]); p.stroke(pts, 10, '#8a8e94'); }, p0 * 12); }
    if (id === 'C3') burst('c', f, s.b - 2, s.b, [59.45, 0.75, 1.35], [60, 0, -8], 0);
    if (emb) { const ex = 57.6 + 2.8 * seg(f, s.a, s.b); runner('pass', f, ex, 4.4, 150, { eyes: 'happy', beak: 'open' }, { res: 'mid' }); }
  }
  // ---------- D1: plano B ----------
  if (id === 'D1') { const x = W.truck[0];
    card('gunB', SOLD[0], x - 1.5, 0.5, alive(f, 160, { expr: f < F.caminhão ? 'confident' : 'malicia', arms: [{ a: 70, e: 20, front: true }, { a: 75, e: 15, front: true }] }), { y: 1.05, res: 'mid' });
    card('majB', K.MAJOR, 2.3, 2.1, alive(f, 161, { expr: 'proud', arms: [{ a: 10, e: 8 }, { a: 95 + 10 * Math.sin(t * 3), e: -10, front: true }], look: -0.6 })); }
  // ---------- D2: emu a 50 km/h em zigue-zague ----------
  if (id === 'D2') { const ex = emuX(f), zz = f >= F.zigue - 4 ? 0.9 * Math.sin((f - F.zigue + 4) / 30 * 7) : 0;
    runner('fast', f, ex, 0.6 + zz, 170, { cad: 4.5, eyes: f > F.cinquenta ? 'smug' : 'open', beak: 'smirk', look: 0.8 }, { res: 'hi' });
    for (let i = 0; i < 6; i++) { const ph = (t * 2.5 + i / 6) % 1; fx('spd' + i, ex - 1.4 - ph * 2.5, 0.8 + i * 0.25, 0.4 + zz, 0.35, 'speed', (g) => { g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(20, 300); g.lineTo(280, 300); g.stroke(); }, Math.PI / 2); }
    const tx = W.truck[0]; card('gunZ', SOLD[0], tx - 1.5, 0.15, alive(f, 171, { expr: 'frantic', arms: [{ a: 70, e: 20, front: true }, { a: 75, e: 15, front: true }] }), { y: 1.05 + 0.05 * Math.abs(Math.sin(t * 15)), res: 'lo' }); }
  // ---------- D3/D4: muita sacudida e nenhum resultado ----------
  if (id === 'D3' || id === 'D4') { const x = W.truck[0], d4 = id === 'D4';
    card('gunS', SOLD[0], x - 1.5, 0.5, alive(f, 180, { expr: d4 ? (f >= F.resultado - 2 ? 'dazed' : 'pained') : 'frantic', t, arms: [{ a: 70 + 15 * Math.sin(t * 20), e: 20, front: true }, { a: 75 + 15 * Math.sin(t * 23), e: 15, front: true }], headTilt: d4 ? 12 * Math.sin(t * 3) : 8 * Math.sin(t * 25), tilt: d4 ? 0 : 10 * Math.sin(t * 21) }),
      { y: 1.05 + (d4 ? 0.03 : 0.1) * Math.abs(Math.sin(t * 17)), res: d4 ? 'hi' : 'mid' });
    if (d4 && f >= F.resultado - 2) for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; fx('star' + k, x - 1.5 + 0.25 * Math.cos(a), 3.05 + 0.06 * Math.sin(a), 0.5 + 0.25 * Math.sin(a), 0.06, 'starfx', (g) => { const p = new K.Pen(g); K.fxBurst(p, 0.5, '#ffd84a', 5); }); }
    if (!d4) burst('d', f, s.a, s.b, muzzleOf(x, 0, W.gunYaw, W.gunPitch), [x + 3, 0, -6], 7);
    for (let i = 0; i < 6; i++) runner('dh' + i, f, x - 8 + i * 3 + 8.2 * (f - s.a) / 30, -6.5 - (i % 3) * 1.3, 190 + i, { eyes: i % 2 ? 'happy' : 'smug' }, { res: 'lo', col: i % 3 }); }
  // ---------- E1: uma semana depois, o exército recua (pôr do sol) ----------
  if (id === 'E1') { const x = W.truck[0];
    [[x + 1.4, 0.4, 0], [x + 1.4, -0.45, 1], [x + 2.2, 0, 2]].forEach(([cx, cz, i]) => card('sad' + i, SOLD[i], cx, cz, alive(f, 200 + i, { expr: 'tired', arms: [{ a: 20, e: 60, front: true }, { a: 20, e: 60, front: true }], headTilt: -10 }), { y: 1.05, res: 'lo' }));
    for (let i = 0; i < 4; i++) emuCard('win' + i, 4 + i * 1.6, -6.2 - (i % 2), emuAlive(f, 210 + i, { eyes: 'happy', wing: Math.abs(Math.sin(t * 6 + i)), beak: 'open' }), { res: 'lo', col: i % 3 }); }
  // ---------- E2: com o rabo entre as pernas ----------
  if (id === 'E2') { const x = soldierWalkX(f), wl = walkLegs(t, 1.7, 0.25);
    card('tail', SOLD[1], x, 0, alive(f, 220, { expr: f >= F.rabo - 2 ? 'embarrassed' : 'tired', ...wl, sweat: 1, t, arms: [{ a: 8 + 8 * Math.sin(t * 10), e: 6 }, { a: 8 - 8 * Math.sin(t * 10), e: 6 }], look: 0.7, headTilt: 6 }), { y: wl.bob });
    const sw = Math.sin(t * 10.7); fx('feather', x + 0.02 + 0.03 * sw, 0.3, 0.06, 0.36, 'feather', (g) => { const p = new K.Pen(g); for (let i = 0; i < 6; i++) p.poly([[150, 120], [110 + i * 16, 470], [130 + i * 14, 480]], ['#5a4a3e', '#8a7663'][i % 2], 6); }, 0.15 * sw);
    for (let i = 0; i < 2; i++) emuCard('bye' + i, x - 1.0 - i * 1.1, -2.6 - i * 0.8, emuAlive(f, 230 + i, { eyes: i ? 'wink' : 'malicia', wing: Math.abs(Math.sin(t * 7 + i)), beak: 'smirk' }), { res: 'mid', col: i }); }
  // ---------- F1: voltaram! ----------
  if (id === 'F1') { const x = W.truck[0];
    card('back0', SOLD[0], x - 1.5, 0.1, alive(f, 240, { expr: 'stern', arms: [{ a: 70, e: 20, front: true }, { a: 75, e: 15, front: true }] }), { y: 1.05, res: 'mid' });
    card('back1', K.MAJOR, x - 2.3, -0.3, alive(f, 241, { expr: 'stern', arms: [{ a: 10, e: 8 }, { a: 150, e: 10 }] }), { y: 1.05, res: 'mid' }); }
  // ---------- F2: quase dez mil balas ----------
  if (id === 'F2') { const wl = walkLegs(t, 1.5, 0.25), cx = -4.3 + 1.0 * (f - s.a) / 30;
    card('carry', SOLD[2], cx, 62.2, alive(f, 250, { expr: 'pained', ...wl, sweat: 1, t, arms: [{ a: 150, e: 10 }, { a: 150, e: 10 }] }), { y: wl.bob, res: 'mid' });
    fx('crateC', cx, 2.15 + wl.bob, 62.25, 0.32, 'crate', (g) => { const p = new K.Pen(g); p.poly([[40, 260], [260, 260], [260, 420], [40, 420]], '#4f5f3a', 9); p.poly([[100, 320], [200, 320], [200, 350], [100, 350]], '#e8e2c8', 0); });
    card('majF2', K.MAJOR, -2.4, 62.6, alive(f, 251, { expr: f >= F.balas - 4 ? 'proud' : 'confident', prop: { kind: 'notepad', side: 1 }, arms: [{ a: 10, e: 8 }, { a: 40, e: 90, front: true }], look: -0.7 }), { res: 'mid' }); }
  // ---------- F3/F4/G1: as contas e o relatório do major ----------
  if (id === 'F3' || id === 'F4' || id === 'G1') {
    const write = Math.sin(t * 14), heart = id === 'G1' && f >= F.elogiou - 2;
    const expr = id === 'F3' ? (f < F.dez1 ? 'think' : 'amazed') : id === 'F4' ? (f < F.pass2 - 3 ? 'proud' : 'malicia') : heart ? 'smile_closed' : 'think';
    card('majT', K.MAJOR, 0.15, 60.6, alive(f, 260, { expr, prop: heart ? null : { kind: 'notepad', side: 1 }, arms: heart ? [{ a: 10, e: 8 }, { a: 25, e: 135, front: true }] : [{ a: 30, e: 80 + 6 * write, front: true }, { a: 40, e: 90, front: true }],
      look: id === 'F4' && f >= F.pass2 - 3 ? 0 : -0.4, headTilt: heart ? 10 : 0 }));
    if (heart) for (let k = 0; k < 4; k++) { const ph = (t * 0.7 + k / 4) % 1; fx('heart' + k, 0.35 + 0.25 * Math.sin(k * 2 + t), 2.1 + ph * 0.8, 60.7, 0.09, 'heart', (g) => { const p = new K.Pen(g); p.poly([[150, 420], [40, 300], [70, 220], [150, 260], [230, 220], [260, 300]], '#e86e8a', 9); }, 0); }
  }
  // ---------- G2: o emu "tanque de guerra" ----------
  if (id === 'G2') { const z = tankZ(f), step = Math.abs(Math.sin(t * 4.5));
    emuCard('tank', -48, z, emuAlive(f, 270, { eyes: 'smug', beak: 'smirk', helmet: true, look: 0.1 }), { res: 'hi', y: 0.03 * step });
    for (let k = 0; k < 6; k++) { const ph = ((f - s.a) / 5 + k / 6) % 1, bx = -48 + 0.35 * Math.sin(k * 2.3), by = 1.1 + 0.25 * k % 1.3 + 0.2 * Math.cos(k);
      fx('ping' + k, bx + (ph - 0.2) * (k % 2 ? 1.5 : -1.5), by + ph * 0.8, z + 0.3, 0.07 + 0.05 * (1 - ph), 'ping', (g) => { const p = new K.Pen(g); K.fxBurst(p, 0.6, '#fff3a0', 6); }, ph * 6); }
    burst('g', f, s.a, s.b, [-43.5, 1.3, 2.5], [-48, 0, z - 3], 3); }
  // ---------- P1/P2: o general e o telefone ----------
  if (id === 'P1' || id === 'P2') {
    const ring = [F.chamaram, F.mais1, F.vezes].findIndex((r) => f >= r - 2 && f < r + 12), st = id === 'P2' ? Math.max(0, Math.sin(Math.PI * seg(f, F.nunca - 8, F.nunca + 2))) : 0;
    const bird = id === 'P2' ? seg(f, F.pass3 - 14, F.pass3 - 1) : 0, scared = id === 'P2' && f >= F.pass3 - 1;
    const expr = id === 'P1' ? (ring >= 0 ? (ring === 2 ? 'stern' : 'squint') : 'stubborn') : scared ? 'shock' : f >= F.nunca - 2 ? 'stern' : 'stubborn';
    card('gen', K.GENERAL, 40.0, 29.2, alive(f, 280, { expr, prop: id === 'P2' && !scared ? { kind: 'stampR', side: 1 } : null,
      arms: scared ? [{ a: 140, e: 30 }, { a: 140, e: 30 }] : id === 'P2' ? [{ a: 10, e: 8 }, { a: 40 + 50 * st, e: 90 - 60 * st, front: true }] : [{ a: 30, e: 80, front: true }, { a: 25, e: 70, front: true }], look: id === 'P1' ? -0.5 : 0 }),
      { y: scared ? 0.22 * Math.max(0, Math.sin(Math.PI * seg(f, F.pass3 - 1, F.pass3 + 9))) : 0 });
    if (id === 'P2') { const bx = lerp(41.6, 40.12, smooth(bird)), by = lerp(2.6, 2.42, smooth(bird)) + 0.15 * Math.sin(bird * Math.PI) + (scared ? 0.25 * seg(f, F.pass3, F.pass3 + 20) : 0);
      fx('canary', bx, by, 29.3, 0.1, `canary|${Math.floor(t * 12) % 2}`, (g) => { const p = new K.Pen(g); p.ell(150, 320, 70, 60, '#ffd84a', 8); p.ell(205, 270, 42, 40, '#ffd84a', 8); p.dot(215, 262, 7);
        p.poly([[240, 270], [275, 280], [240, 290]], '#e8963a', 4); p.ell(130, Math.floor(t * 12) % 2 ? 280 : 340, 50, 22, '#f0c030', 6); }); }
  }
};
