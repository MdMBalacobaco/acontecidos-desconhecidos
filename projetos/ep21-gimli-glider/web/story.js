// story.js — EP21 "O planador de Gimli" (Air Canada 143, 23/07/1983). História real.
// Virality: quadro 0 já em movimento (767 em cruzeiro, ~50 % do quadro, motor engasgando); "SEM COMBUSTÍVEL" palavra por palavra em ~1,0–1,3 s.
// Rehook em P1 (~7 s: "a conta: quilo por libra"). Técnicas do CHECKLIST_VISUAL_RETENCAO: HUD de combustível e de altitude/relógio (hud.py),
// cor guiada pelo dado (barra que vira âmbar/vermelha), contagem regressiva, brilho no objeto da palavra, cena de analogia (padaria),
// piada visual + callback (bandeira quadriculada; etiqueta 1 kg = 2,2 lb), manchete em tela cheia, whip pan casada (amarelo da balança →
// amarelo do medidor), número grande na palavra, final em laço, virada de clima (cabine vermelha), plano aéreo (aproximação da pista).
// Motion blur por subquadros: MB(f) cresce com a velocidade da câmera e nas tomadas com objetos rápidos.
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1205;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['avião'], ['combustível'], ['doze'], ['conta'], ['sessenta'], ['bordo'], ['a', 'a1'], ['quilo'], ['libra'], ['medidor'], ['quebrado'], ['o', 'o1'], ['tanque'], ['metade'], ['necessário'],
    ['os'], ['motores'], ['pararam'], ['manual'], ['emergência'], ['previa'], ['só'], ['piloto'], ['planador'], ['dezessete'], ['minutos'], ['pista'], ['circuito'], ['corrida'], ['carros'],
    ['garotos'], ['bicicleta'], ['o', 'o2'], ['trem'], ['frente'], ['travou'], ['ajudou'], ['frear'], ['ninguém'], ['morreu'], ['e', 'e3'], ['avião', 'avião2'], ['entrou'], ['corrida', 'corrida2'],
    ['sem', 'sem2'], ['motor'], ['qual'], ['erro'], ['conta', 'conta2'], ['conta', 'conta3']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.sessenta - 2], ['P1', F.a1 - 2], ['P2', F.medidor - 3], ['T', F.o1 - 2], ['C', F.os - 2], ['G', F.só - 2], ['A1', F.dezessete - 2], ['A2', F.corrida - 2],
    ['L', F.o2 - 2], ['N1', F.ninguém - 2], ['N2', F.e3 - 2], ['Z', F.qual - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[0];
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1;
const CX = 100, BX = 200, RX = 300, KX = 400, GX = 1500;
const PILOT = { jacket: '#1f2a44', tie: '#1b1512', collar: '#ffffff', pants: '#1f2a44', boots: '#1b1512', skin: K.SKINS[0], hat: 'peaked', hair: '#6a6a6a', moustache: '#6a6a6a' };
const COPILOT = { ...PILOT, skin: K.SKINS[1], hair: '#3a2a20', moustache: null };
const MECH = { jacket: '#e86a2a', pants: '#e86a2a', boots: '#1b1512', skin: K.SKINS[1], hat: 'cap', cap: '#2a4a8a', collar: '#f4f4f0' };
const CUSTOMER = { ...K.TOWN(1) };
const KID1 = { ...K.KID_PERCY }, KID2 = { ...K.KID_PERCY, jacket: '#c9373a', skin: K.SKINS[3], cap: '#2a6ac8' };
const MARSHAL = { ...K.JOGGER, jacket: '#f4f4f2', cap: '#22252a' };
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.hair}|${o.skin}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.5 * Math.sin(f / 30 * 1.3 + seed), headTilt: (o.headTilt || 0) + 2.5 * Math.sin(f / 30 * 1.0 + seed * 2),
  blink: o.blink ?? blinkAt(Math.floor(f), seed), look: (o.look || 0) + 0.12 * Math.sin(f / 30 * 0.7 + seed) });
const fx = (id, cx, cy, cz, s, key, draw, roll = 0, flip = false) => s > 0.002 && placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll, flip,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const pop = (f, a) => spring(seg(f, a, a + 9), 8, 4);
const sit = { crouch: 0.75 };

// ---------------- efeitos (desenhos 300×500) ----------------
const qmark = (p) => K.drawText(p, '?', 150, 300, 200, '#ffe27a', 'bold', 14);
const halo = (p, k) => { for (let i = 3; i >= 1; i--) p.ell(150, 300, 60 + 34 * i * k, 60 + 34 * i * k, `rgba(255,226,122,${0.16 * i})`, 0); };
const puff = (p, k) => { const r = 40 + 70 * k; p.ell(150, 300, r, r * 0.8, `rgba(80,80,86,${0.75 * (1 - k)})`, 0); p.ell(120, 280, r * 0.6, r * 0.5, `rgba(120,120,126,${0.6 * (1 - k)})`, 0); };
const scaleFx = (p, k, glow) => { if (glow > 0) halo(p, glow);
  p.poly([[40, 230], [260, 230], [260, 420], [40, 420]], '#f6f2e8', 8); p.arc(150, 380, 100, 100, 180, 360, 8, '#241726');
  K.drawText(p, '1 kg', 80, 300, 36, '#241726', 'bold', 0); K.drawText(p, '2,2 lb', 218, 300, 36, '#c9373a', 'bold', 0);
  const a = Math.PI * (0.78 - 0.5 * k); p.stroke([[150, 380], [150 + 88 * Math.cos(a), 380 - 88 * Math.sin(a)]], 9, '#e8b020');
  p.ell(150, 380, 12, 12, '#241726', 0); };
const breadFx = (p, big) => { const w = big ? 110 : 46, h = big ? 50 : 24; p.ell(150, 320, w, h, '#d89a50', 7); for (let i = -1; i <= 1; i++) p.stroke([[150 + i * w * 0.4 - 10, 320 - h * 0.6], [150 + i * w * 0.4 + 10, 320 + h * 0.2]], 5, '#a8682a'); };
const gaugeFx = (p, k, t) => { p.ell(150, 300, 130, 130, '#1b1b1f', 8); p.ell(150, 300, 112, 112, '#f6f2e8', 0);
  K.drawText(p, 'COMBUSTÍVEL', 150, 250, 26, '#241726', 'bold', 0); K.drawText(p, '- - -', 150, 360, 40, '#c9373a', 'bold', 0);
  const a = Math.PI * (0.9 + 0.03 * Math.sin(t * 13)); p.stroke([[150, 300], [150 + 95 * Math.cos(a), 300 - 95 * Math.sin(a)]], 10, '#e8b020'); p.ell(150, 300, 12, 12, '#241726', 0);
  if (k > 0) { p.stroke([[70, 220], [130, 290], [118, 330], [180, 400]], 5 * k + 1, '#241726'); p.stroke([[130, 290], [200, 260]], 4 * k + 1, '#241726'); } };
const clipFx = (p, glow, stamp) => { if (glow > 0) halo(p, glow); p.poly([[60, 170], [240, 170], [240, 430], [60, 430]], '#c8a070', 8); p.poly([[78, 200], [222, 200], [222, 415], [78, 415]], '#f6f2e8', 5);
  p.poly([[120, 160], [180, 160], [180, 190], [120, 190]], '#8a8a92', 5);
  K.drawText(p, '22.300', 150, 260, 46, '#241726', 'bold', 0); K.drawText(p, stamp ? 'lb ✗' : 'kg?', 150, 325, 44, stamp ? '#c9373a' : '#2a4a8a', 'bold', 0);
  for (let i = 0; i < 3; i++) p.stroke([[95, 365 + i * 16], [205, 365 + i * 16]], 3, '#b8b0a0'); };
const manualFx = (p, k) => { p.poly([[40, 230], [150, 245], [150, 420], [40, 405]], '#f6f2e8', 7); p.poly([[150, 245], [260, 230], [260, 405], [150, 420]], '#f6f2e8', 7);
  K.drawText(p, 'EMERGÊNCIA', 150, 205, 30, '#c9373a', 'bold', 6); if (k > 0) K.drawText(p, '?', 205, 330, 90 * k, '#c9373a', 'bold', 8);
  for (let i = 0; i < 4; i++) p.stroke([[58, 270 + i * 14], [130, 273 + i * 14]], 3, '#d8d0c0'); };
const gliderFx = (p) => { p.ell(150, 300, 130, 90, '#f6f2e8', 7); p.ell(60, 400, 18, 14, '#f6f2e8', 5); p.ell(38, 430, 10, 8, '#f6f2e8', 4);
  p.poly([[70, 300], [230, 292], [236, 300], [70, 308]], '#2a4a8a', 4); p.poly([[130, 296], [150, 230], [168, 232], [158, 298]], '#5a90c8', 4); p.poly([[130, 300], [150, 366], [168, 364], [158, 302]], '#5a90c8', 4);
  p.poly([[72, 300], [62, 270], [74, 270], [86, 300]], '#2a4a8a', 3); };
const sparksFx = (p, t) => { for (let i = 0; i < 18; i++) { const a = -Math.PI * (0.1 + 0.8 * rnd(i, Math.floor(t * 15))), r = 40 + 110 * rnd(i, 3 + Math.floor(t * 15));
  p.stroke([[150, 380], [150 + r * Math.cos(a), 380 + r * Math.sin(a)]], 5, i % 3 ? '#ffd24a' : '#ff8a2a'); } p.ell(150, 380, 30, 22, '#fff4c0', 0); };
const starFx = (p) => { const pts = []; for (let i = 0; i < 16; i++) { const r = i % 2 ? 50 : 120, a = i / 16 * Math.PI * 2; pts.push([150 + r * Math.cos(a), 300 + r * Math.sin(a)]); } p.poly(pts, '#ffe27a', 7); };
const paperFx = (p) => { p.poly([[10, 130], [290, 130], [290, 470], [10, 470]], '#f2ecdc', 7); K.drawText(p, 'GAZETA DE MANITOBA', 150, 160, 20, '#241726', 'bold', 0);
  p.stroke([[24, 178], [276, 178]], 3, '#241726'); K.drawText(p, 'O PLANADOR', 150, 222, 46, '#241726', 'bold', 0); K.drawText(p, 'DE GIMLI', 150, 272, 46, '#c9373a', 'bold', 0);
  p.poly([[40, 300], [260, 300], [260, 400], [40, 400]], '#c8c0ac', 4); p.poly([[70, 352], [230, 340], [236, 348], [72, 362]], '#f6f2e8', 4); p.poly([[140, 346], [160, 316], [172, 318], [158, 348]], '#f6f2e8', 3);
  K.drawText(p, '61 A BORDO · 0 MORTOS', 150, 432, 22, '#241726', 'bold', 0); };
const flagFx = (p, t) => { p.stroke([[60, 470], [60, 150]], 8, '#4a3a2a'); const N = 6;
  for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const x = 64 + i * 32, y = 150 + j * 32, w = 14 * Math.sin(t * 9 + i * 0.9);
    p.poly([[x, y + w * (i / N)], [x + 32, y + w * ((i + 1) / N)], [x + 32, y + 32 + w * ((i + 1) / N)], [x, y + 32 + w * (i / N)]], (i + j) % 2 ? '#f4f4f2' : '#1b1b1f', 0); } };
const stickerFx = (p, glow) => { if (glow > 0) halo(p, glow); p.poly([[30, 240], [270, 240], [270, 360], [30, 360]], '#ffe27a', 8); K.drawText(p, '1 kg = 2,2 lb', 150, 302, 42, '#241726', 'bold', 0); };
const bikeFx = (p, t) => { for (const x of [80, 220]) { p.ell(x, 400, 52, 52, 'rgba(0,0,0,0)', 7); p.g.save(); p.g.translate(x, 400); p.g.rotate(t * 8);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; p.stroke([[-48 * Math.cos(a), -48 * Math.sin(a)], [48 * Math.cos(a), 48 * Math.sin(a)]], 2, '#4a4a4a'); } p.g.restore(); }
  p.stroke([[80, 400], [140, 330], [220, 400]], 7, '#c9373a'); p.stroke([[140, 330], [200, 320], [220, 400]], 7, '#c9373a'); p.stroke([[200, 320], [196, 290]], 6, '#241726'); };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [15, 3.0, 13], [1, 2.2, 0], 54, -3), k(F.combustível + 4, [10, 1.8, 10], [0.5, 1.4, 3.5], 46, 2), k(E, [16, 9, 20], [0, -6, -4], 60, -4)], f,
      { kicks: [[F.combustível, 0.7], [F.doze, 0.4], [F.conta, 0.6]] });
    case 'H2': return camFromKeys([k(s.a, [CX + 0.3, 2.15, 4.4], [CX - 0.1, 0.9, -0.5], 54), k(E, [CX + 0.15, 2.05, 3.2], [CX - 0.1, 0.9, -0.5], 48)], f, { kicks: [[F.sessenta, 0.5]] });
    case 'P1': { const c = camFromKeys([k(s.a, [BX + 0.5, 1.7, 2.6], [BX, 1.45, -1.2], 50), k(F.libra - 2, [BX + 0.3, 1.6, 1.4], [BX - 0.2, 1.5, -1.0], 42), k(E, [BX + 0.2, 1.6, 1.1], [BX - 0.2, 1.5, -1.0], 40)], f,
      { kicks: [[F.quilo, 0.4], [F.libra, 0.6]] });
      const w = easeIn(seg(f, E - 6, E)); c.look = [c.look[0] + 9 * w, c.look[1], c.look[2]]; c.roll += 10 * w; return c; } // whip pan para a direita, casa com a entrada de P2
    case 'P2': { const c = camFromKeys([k(s.a, [KX + 0.05, 1.55, 0.2], [KX, 1.5, -1.1], 40), k(E, [KX + 0.02, 1.52, -0.25], [KX, 1.5, -1.1], 36)], f, { kicks: [[F.quebrado, 0.6]] });
      const w = 1 - easeOut(seg(f, s.a, s.a + 6)); c.look = [c.look[0] - 6 * w, c.look[1], c.look[2]]; c.roll -= 10 * w; return c; }
    case 'T': return camFromKeys([k(s.a, [RX + 4.5, 1.2, 5.0], [RX + 0.5, 1.6, -3.0], 52), k(F.metade - 3, [RX + 3.2, 1.3, 3.2], [RX + 0.2, 1.6, -2.4], 46), k(E, [RX + 2.4, 1.4, 2.2], [RX + 0.2, 1.6, -2.4], 42)], f,
      { kicks: [[F.tanque, 0.4], [F.metade, 0.6]] });
    case 'C': return camFromKeys([k(s.a, [KX + 0.5, 1.75, 3.2], [KX, 1.3, -1.6], 52), k(F.manual - 3, [KX + 0.4, 1.7, 2.6], [KX + 0.05, 1.3, -1.6], 48), k(E, [KX + 0.3, 1.65, 2.0], [KX + 0.1, 1.35, -1.6], 44)], f,
      { kicks: [[F.pararam, 0.8], [F.previa, 0.5]] });
    case 'G': return camFromKeys([k(s.a, [KX - 0.2, 1.55, 1.0], [KX - 0.55, 1.45, -0.6], 42), k(E, [KX - 0.35, 1.5, 0.4], [KX - 0.55, 1.5, -0.6], 34, 2)], f, { kicks: [[F.planador, 0.6]] });
    case 'A1': return camFromKeys([k(s.a, [GX + 30, 95, 215], [GX, 22, 105], 56, -4), k(E, [GX + 18, 42, 85], [GX, 6, -5], 52, 3, 'smooth')], f, { kicks: [[F.pista, 0.3], [F.circuito, 0.5]] });
    case 'A2': return camFromKeys([k(s.a, [GX + 9.8, 1.0, -36], [GX + 12.6, 1.2, -12], 50), k(F.garotos - 4, [GX + 9.6, 1.0, -35], [GX + 12.0, 1.3, -12], 48, 0, 'out'), k(F.garotos + 2, [GX - 5.6, 0.95, -27.0], [GX - 7.2, 2.4, -16], 52), k(E, [GX - 5.9, 0.9, -26.8], [GX - 7.3, 4.8, -14], 58, -3)], f,
      { kicks: [[F.carros, 0.5], [F.garotos, 0.6]] });
    case 'L': return camFromKeys([k(s.a, [GX + 7, 1.4, -110], [GX, 3, -40], 44), k(F.travou + 4, [GX + 5.5, 1.1, -106], [GX, 1.6, -82], 44), k(E, [GX + 4.5, 1.2, -104], [GX, 1.8, -88], 42)], f,
      { kicks: [[F.trem, 0.5], [F.travou, 1.0], [F.frear, 0.6]] });
    case 'N1': return camFromKeys([k(s.a, [GX + 6, 2.4, -101], [GX + 1, 2.4, -86], 44), k(E, [GX + 5.6, 2.4, -100], [GX + 1, 2.4, -86], 40)], f, { kicks: [[F.ninguém, 0.6], [F.morreu, 0.5]] });
    case 'N2': return camFromKeys([k(s.a, [GX + 4.6, 1.5, -105], [GX + 1.4, 2.3, -91], 52), k(E, [GX + 4.3, 1.45, -103.5], [GX + 1.8, 2.1, -92], 46)], f, { kicks: [[F.corrida2, 0.5], [F.motor, 0.7]] });
    default: return camFromKeys([k(s.a, [RX + 0.85, 2.05, 0.9], [RX + 0.8, 2.0, -1.3], 42), k(F.conta2, [RX + 1.6, 1.8, 3.0], [RX + 0.4, 1.7, -2.4], 46), k(FRAMES + 5, [RX + 5, 3.0, 7.5], [RX - 1.5, 2.6, -7], 54, -3)], f,
      { kicks: [[F.qual, 0.4], [F.conta3, 0.4]] });
  }
};
const LIGHT = { H1: 'high', H2: 'cabin', P1: 'bakery', P2: 'cabin', T: 'ramp', C: 'red', G: 'red', A1: 'dusk', A2: 'dusk', L: 'dusk', N1: 'dusk', N2: 'dusk', Z: 'ramp' };
const CENTER = { H1: [0, 0], H2: [CX, 0], P1: [BX, 0], P2: [KX, 0], T: [RX, -2], C: [KX, 0], G: [KX, 0], A1: [GX, 0], A2: [GX, -24], L: [GX, -86], N1: [GX, -88], N2: [GX, -86], Z: [RX, -2] };
const DOF = { H1: 2, H2: 5, P1: 6, P2: 7, T: 4, C: 6, G: 7, A1: 0, A2: 4, L: 3, N1: 6, N2: 4, Z: 5 };

// estado do avião na pista (aproximação → toque → nariz no chão → parado)
const track = (f) => {
  if (f < F.corrida - 2) { const u = seg(f, F.dezessete - 2, F.corrida - 2); return { px: 0, pz: lerp(150, 25, u), h: lerp(60, 16, u), pitch: 0.06, gear: true }; }
  if (f < F.o2 - 2) { const u = seg(f, F.corrida - 2, F.o2 - 2); return { px: 0, pz: lerp(25, -12, u), h: lerp(16, 6, easeOut(u)), pitch: 0.05, gear: true }; }
  const u = seg(f, F.o2 - 2, F.frear + 14), z = lerp(-12, -84, easeOut(u)), touch = seg(f, F.o2 - 2, F.trem + 6);
  const fold = easeIn(seg(f, F.travou - 2, F.travou + 6));
  return { px: 0, pz: z, h: lerp(6, 0, smooth(touch)), pitch: 0.06 * (1 - touch) - 0.16 * fold, gear: true, fold };
};

export const SHUTTER = 0.5;
// subquadros: 3 de base; até 16 quando a câmera corre (whip pan, trancos) ou há objeto rápido na tomada
export const MB = (f) => {
  const s = shotAt(f); if (!s) return 1;
  const a = camFor(Math.max(s.a, f - 0.5), s), b = camFor(Math.min(s.b - 1, f + 0.5), s);
  const dl = Math.hypot(a.look[0] - b.look[0], a.look[1] - b.look[1], a.look[2] - b.look[2]) / Math.max(1, Math.hypot(a.look[0] - a.pos[0], a.look[1] - a.pos[1], a.look[2] - a.pos[2]));
  const dp = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]), dr = Math.abs(a.roll - b.roll);
  let n = 3 + 300 * dl + 25 * dp + 2.5 * dr;
  if (s.id === 'A2' || s.id === 'L' || s.id === 'N2' || s.id === 'H1') n = Math.max(n, 6);
  return clamp(Math.round(n), 3, 16);
};

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  const warn = id === 'C' ? smooth(seg(f, F.pararam - 3, F.pararam + 4)) : id === 'G' ? 1 - 0.7 * smooth(seg(f, F.planador - 6, F.planador + 10)) : 0;
  const carsStop = false;
  worldAt(f, { t, track: track(f), warn, carT: t, carsStop, airPitch: id === 'H1' ? -0.04 * smooth(seg(f, F.combustível, F.conta)) : 0 });
  applyLight(LIGHTS[LIGHT[id]], CENTER[id]);
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 5; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = id === 'L' ? 0.55 * Math.max(0, 1 - Math.abs(f - F.travou - 1) / 4) : id === 'P2' ? 0.25 * Math.max(0, 1 - (f - s.a) / 4) : 0;
  post.vignette = id === 'C' || id === 'G' ? 0.4 : 0.22;
  if (id === 'N1') { post.focus = 3.2; post.cInf = 8; }
  beginCards(); cast(f, s, t); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: o 767 em cruzeiro; o motor engasga e solta fumaça ----------
  if (id === 'H1') { const a = F.combustível - 4;
    for (let i = 0; i < 4; i++) { const k = seg(f, a + i * 6, a + i * 6 + 24); if (k > 0 && k < 1) fx('puff' + i, -0.8 - 9 * k, 1.0 + 0.6 * k, 4.6 + 0.3 * i, 0.6 + 1.2 * k, `pf|${q(k, 12)}`, (p) => puff(p, q(k, 12))); } }
  // ---------- H2: 61 pessoas a bordo ----------
  if (id === 'H2') { let n = 0;
    for (let r = 0; r < 5; r++) for (const sx of [-1.25, -0.7, 0.7, 1.25]) { if ((r + n) % 3 === 2 && r > 0) { n++; continue; } n++;
      const z = -2.0 + r * 1.05 + 0.15, hi = r >= 3;
      card('pax' + n, K.TOWN(n), CX + sx, z, alive(f, 20 + n, { expr: ['neutral', 'smile', 'tired'][n % 3], look: -0.3 * Math.sign(sx), legs: sit, arms: [{ a: 8, e: 6 }, { a: 30, e: 80, front: true }] }),
        { res: hi ? 'md' : 'lo', s: 0.78 }); } }
  // ---------- P1: padaria — pediu 1 quilo, a balança contou em libra ----------
  if (id === 'P1') { const lb = f >= F.libra - 3, kk = smooth(seg(f, F.quilo - 4, F.libra + 6));
    card('baker', K.BAKER, BX - 0.6, -1.9, alive(f, 4, { expr: lb ? 'grin' : 'smile', look: 0.5, arms: [{ a: 8, e: 6 }, { a: 70, e: 40, front: true }] }));
    if (false) card('cust', CUSTOMER, BX + 0.75, -0.4, alive(f, 8, { expr: f >= F.medidor - 8 ? 'shock' : 'neutral', look: -0.6, arms: [{ a: 8, e: 6 }, { a: 50, e: 60, front: true }] }), { flip: true });
    fx('scale', BX - 0.05, 1.55, -0.95, 0.3, `sc|${q(kk, 20)}|${lb ? 1 : 0}`, (p) => scaleFx(p, q(kk, 20), lb ? 1 : 0), 0.02 * Math.sin(t * 3));
    fx('bread', BX + 0.45, 1.25, -0.85, 0.2 * pop(f, F.libra - 2), lb ? 'br0' : 'br1', (p) => breadFx(p, !lb)); }
  // ---------- P2: o medidor de combustível estava quebrado ----------
  if (id === 'P2') { const cr = easeOut(seg(f, F.quebrado - 3, F.quebrado + 3));
    fx('gauge', KX, 1.5, -1.1, 0.34, `ga|${q(t, 8)}|${q(cr, 6)}`, (p) => gaugeFx(p, q(cr, 6), q(t, 8)), 0.02 * Math.sin(t * 2)); }
  // ---------- T: o tanque saiu com menos da metade ----------
  if (id === 'T') { const half = f >= F.metade - 3;
    card('mech', MECH, RX + 0.4, -0.4, alive(f, 6, { expr: half ? 'nervous' : 'smile', look: 0.3, arms: [{ a: 8, e: 6 }, { a: 80, e: 40, front: true }] }));
    fx('clip', RX + 0.95, 1.55, -0.1, 0.3 * pop(f, F.tanque - 2), `cl|${half ? 1 : 0}`, (p) => clipFx(p, half ? 0.8 : 0, half), 0.05 * Math.sin(t * 2.5)); }
  // ---------- C: os dois motores pararam; o manual não previa isso ----------
  if (id === 'C') { const alarm = f >= F.pararam - 3;
    card('pilot', PILOT, KX - 0.55, -0.6, alive(f, 3, { expr: alarm ? 'shock' : 'neutral', look: 0.2, legs: sit, arms: [{ a: 8, e: 6 }, { a: 60, e: 50, front: true }] }));
    card('cop', COPILOT, KX + 0.6, -0.6, alive(f, 5, { expr: alarm ? 'nervous' : 'neutral', look: -0.3, legs: sit, arms: [{ a: 8, e: 6 }, { a: f >= F.manual - 3 ? 110 : 40, e: 30, front: true }] }), { flip: true });
    if (f >= F.manual - 3) fx('man', KX + 0.15, 1.5, 0.6, 0.24 * pop(f, F.manual - 3), `mn|${q(seg(f, F.previa - 2, F.previa + 6), 6)}`, (p) => manualFx(p, q(seg(f, F.previa - 2, F.previa + 6), 6)), -0.05 + 0.04 * Math.sin(t * 3)); }
  // ---------- G: só que o piloto também voava planador ----------
  if (id === 'G') { const gl = f >= F.planador - 3;
    card('pilot', PILOT, KX - 0.55, -0.6, alive(f, 3, { expr: gl ? 'grin' : 'stern', look: gl ? -0.2 : 0.1, legs: sit, arms: [{ a: 8, e: 6 }, { a: 60, e: 50, front: true }] }));
    if (gl) { fx('yglow', KX - 0.45, 1.2, -0.45, 0.2, `hl|${q(seg(f, F.planador - 3, F.planador + 6), 6)}`, (p) => halo(p, q(seg(f, F.planador - 3, F.planador + 6), 6)));
      fx('glider', KX - 0.15, 2.05, -0.9, 0.22 * pop(f, F.planador - 1), 'gl', gliderFx, 0.04 * Math.sin(t * 2.5)); } }
  // ---------- A2: a pista era um circuito — carros, dois garotos de bicicleta ----------
  if (id === 'A2') { const look = f >= F.garotos - 4;
    for (const [i, o, x] of [[1, KID1, -6.4], [2, KID2, -7.7]]) { const ride = 1 - smooth(seg(f, F.garotos - 2, F.bicicleta + 4)), z = -22.3 - i * 0.5 - 3 * ride * (1 - seg(f, s.a, F.garotos));
      card('kid' + i, o, GX + x, z, alive(f, 30 + i, { expr: look ? 'shock' : 'smile', look: 0.5, headTilt: look ? -14 : 0, legs: { l: 0.4 * Math.max(0, Math.sin(t * 9 + i)), r: 0.4 * Math.max(0, -Math.sin(t * 9 + i)) },
        arms: look ? [{ a: 140, e: 20 }, { a: 20, e: 20, front: true }] : [{ a: 50, e: 40, front: true }, { a: 50, e: 40, front: true }] }), { s: 0.8, y: 0.25 });
      fx('bike' + i, GX + x, 0.5, z + 0.05, 0.22, `bk|${q(t * (1 - ride * 0) * ride, 8)}`, (p) => bikeFx(p, q(t * ride, 8))); } }
  // ---------- L: o trem da frente não travou; faíscas freiam ----------
  if (id === 'L') { const tr = track(f);
    if (f >= F.travou - 1) { fx('spk', GX, 0.35, tr.pz - 11.2, 1.3, `sp|${q(t, 15)}`, (p) => sparksFx(p, q(t, 15)));
      fx('star', GX + 0.4, 0.8, tr.pz - 11.5, 0.9 * pop(f, F.travou - 1) * (1 - seg(f, F.travou + 6, F.travou + 12)), 'st', starFx, 0.2 * t); } }
  // ---------- N1: manchete em tela cheia ----------
  if (id === 'N1') { const k = easeOut(seg(f, s.a, s.a + 12));
    fx('paper', GX + 5.12, 2.26 + 0.8 * (1 - k), -97.95, 0.48 * (0.3 + 0.7 * backOut(k)), 'paper', paperFx, (1 - k) * 6.3 + 0.03 * Math.sin(t * 2)); }
  // ---------- N2: entrou na corrida… sem motor (bandeira quadriculada) ----------
  if (id === 'N2') { const wave = f >= F.corrida2 - 4;
    card('marshal', MARSHAL, GX + 3.3, -98.0, alive(f, 12, { expr: f >= F.motor - 3 ? 'tired' : 'grin', look: -0.6, arms: [{ a: 8, e: 6 }, { a: wave ? 150 + 20 * Math.sin(t * 9) : 30, e: 20, front: true }] }), { flip: true });
    if (wave) fx('flag', GX + 2.8, 2.75 + 0.1 * Math.sin(t * 9), -97.9, 0.38 * pop(f, F.corrida2 - 4), `fl|${q(t, 15)}`, (p) => flagFx(p, q(t, 15)), 0.2 * Math.sin(t * 9)); }
  // ---------- Z: CTA — etiqueta 1 kg = 2,2 lb no tanque (callback) ----------
  if (id === 'Z') {
    card('mech', MECH, RX + 1.5, -0.9, alive(f, 6, { expr: f >= F.conta2 - 3 ? 'grin' : 'smile', look: -0.5, arms: [{ a: 8, e: 6 }, { a: 110, e: 30, front: true }] }), { flip: true });
    fx('stk', RX + 0.8, 1.95, -1.3, 0.36, `sk|${q(seg(f, s.a, s.a + 12), 6)}`, (p) => stickerFx(p, 1 - q(seg(f, s.a, s.a + 12), 6) * 0.6), -0.03 + 0.03 * Math.sin(t * 2.2));
    if (f >= F.qual - 2) fx('q', RX + 2.3, 2.6, -1.2, 0.3 * pop(f, F.qual - 2), 'q', qmark, 0.06 * Math.sin(t * 4)); }
};
