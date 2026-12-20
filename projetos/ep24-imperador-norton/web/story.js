// story.js — EP24 "O imperador dos Estados Unidos" (Joshua Norton, São Francisco, 1859–1880). História real.
// Virality: quadro 0 já em movimento (meninos de jornal correndo, bandeira ao vento, multidão em reverência, o imperador segura a coroa acima da cabeça
// e a coloca em "imperador", ~1,7 s); faixa "IMPERADOR DOS EUA" palavra por palavra (legendas.json). Rehook = a carta ao jornal (~8,6 s na voz real).
// Técnicas do CHECKLIST_VISUAL_RETENCAO: HUD contínuo (ANO 1859→1867→1880→1936, contador 10.000, "7%"), brilho no objeto (dragonas em "jogo"),
// piada visual (sacos de arroz; Congresso discutindo e ignorando; guarda recebendo o perdão), documento/manchete em tela cheia (carta, jornal, título,
// decreto, perdão), whip pan casada (azul do uniforme: carta → redação), cor guiada pelo dado (cinza da prisão → dourado da soltura; sóbrio no quarto),
// virada de clima, plano aéreo (Capitólio, mapa, ponte de 1936), número grande na palavra (7%, US$ 5), final em laço (coroa levantada, rima com o quadro 0).
// Tom: a pobreza e a morte são tratadas com sobriedade; nenhuma piada com a doença mental dele.
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, mixLight, LIGHTS, WORLD, placeCar } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1429;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['falido'], ['declarou'], ['imperador', 'imp1'], ['unidos'], ['joshua'], ['norton'], ['dominar'], ['arroz'], ['quebrou'], ['em', 'em1'], ['nove'], ['escreveu'], ['jornal', 'jor1'], ['sou'],
    ['imperador', 'imp2'], ['jornal', 'jor2'], ['publicou'], ['brincadeira'], ['cidade', 'cid1'], ['entrou'], ['jogo'], ['vendia'], ['títulos'], ['turistas'], ['sete', 'sete1'], ['cento'], ['aboliu'],
    ['congresso', 'con1'], ['congresso', 'con2'], ['nem'], ['ligou'], ['em', 'em2'], ['sete', 'sete2'], ['guarda', 'gua1'], ['prendeu'], ['loucura'], ['cidade', 'cid2'], ['protestou'], ['polícia'], ['soltou'],
    ['imperador', 'imp3'], ['perdoou'], ['guarda', 'gua2'], ['pediu', 'pediu1'], ['ponte', 'pon1'], ['oakland'], ['não'], ['papel'], ['morreu'], ['pobre'], ['cinco'], ['dólares'], ['bolso'], ['dez'],
    ['pessoas'], ['corpo'], ['em', 'em3'], ['seis'], ['abriram'], ['ponte', 'pon2'], ['pediu', 'pediu2'], ['você'], ['obedecido'], ['imperador', 'imp4'], ['conta']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.dominar - 2], ['L', F.em1 - 2], ['N', F.jor2 - 6], ['P', F.cid1 - 2], ['T', F.vendia - 2], ['C1', F.aboliu - 2], ['C2', F.con2 - 5], ['J', F.em2 - 2],
    ['S', F.cid2 - 2], ['Pd', F.imp3 - 8], ['M', F.pediu1 - 2], ['Dd', F.morreu - 2], ['Fu', F.dez - 2], ['B', F.em3 - 2], ['Z', F.você - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[0];
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1;
const PX = 0, OX = 300, SX = 500, RX = 700, CX = 800, HX = 1000, MX = 1200, BX = 1600;
const EMP = { jacket: '#27407d', pants: '#27407d', boots: '#1b1512', skin: K.SKINS[1], hat: 'feather', beret: '#27407d', feather: '#e8c45a', beard: '#7a5a3a', moustache: '#7a5a3a',
  epaul: '#e8b53a', buttons2: '#e8c45a', collar: '#f4efe2', belt: '#e8c45a', build: 'stout' };
const EMPK = { ...EMP, hat: 'crownK' };
const EDITOR = { ...K.BOSS, jacket: '#4a4038', vest: '#2b2730', hair: '#3a2a20', moustache: '#3a2a20', skin: K.SKINS[0] };
const BOY = (v) => ({ ...K.KID, jacket: ['#8a6a3a', '#5a7a4a', '#7a5a8a'][v % 3], pants: '#5a4a3a', cap: ['#4a4f5e', '#7a4a2a', '#2f6a3a'][v % 3], hat: 'cap', skin: K.SKINS[v % 4] });
const CHIEF = { ...K.GENDARME(2), epaul: '#e8b53a', hat: 'peaked', hatCol: '#1f2a4a', hatBand: '#c9373a', moustache: '#d9d6cf', build: 'stout' };
const TOP = (v) => ({ ...K.BOSTONIAN(v * 2), hat: 'tophat' });
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.hair}|${o.skin}|${o.beard}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.5 * Math.sin(f / 30 * 1.3 + seed), headTilt: (o.headTilt || 0) + 2.5 * Math.sin(f / 30 * 1.0 + seed * 2),
  blink: o.blink ?? blinkAt(Math.floor(f), seed), look: (o.look || 0) + 0.12 * Math.sin(f / 30 * 0.7 + seed) });
const fx = (id, cx, cy, cz, s, key, draw, roll = 0, flip = false) => s > 0.002 && placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll, flip,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const pop = (f, a) => spring(seg(f, a, a + 9), 8, 4);
const tx = (p, s, x, y, size, col = '#241726', w = 'bold') => K.drawText(p, s, x, y, size, col, w, 0);

// ---------------- efeitos (desenhos 300×500) ----------------
const qmark = (p) => K.drawText(p, '?', 150, 300, 200, '#ffe27a', 'bold', 14);
const crownFx = (p) => { const g = '#e8b53a'; p.poly([[60, 330], [75, 250], [105, 295], [150, 235], [195, 295], [225, 250], [240, 330]], '#c9373a', 6); p.poly([[56, 330], [244, 330], [240, 360], [60, 360]], g, 6);
  for (const x of [75, 150, 225]) p.ell(x, 245 - (x === 150 ? 10 : 0), 10, 10, '#f6f2e6', 3); };
const burstFx = (p, t) => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r0 = 40 + 30 * t, r1 = 80 + 120 * t; p.stroke([[150 + Math.cos(a) * r0, 300 + Math.sin(a) * r0], [150 + Math.cos(a) * r1, 300 + Math.sin(a) * r1]], 10 - 6 * t, `rgba(255,226,122,${1 - 0.7 * t})`); } };
const starFx = (p, k) => { const c = `rgba(255,255,255,${0.9 * (1 - 0.3 * k)})`; for (const [a, l] of [[0, 90], [Math.PI / 2, 90], [Math.PI / 4, 55], [-Math.PI / 4, 55]]) p.stroke([[150 - Math.cos(a) * l * (0.4 + 0.6 * k), 300 - Math.sin(a) * l * (0.4 + 0.6 * k)], [150 + Math.cos(a) * l * (0.4 + 0.6 * k), 300 + Math.sin(a) * l * (0.4 + 0.6 * k)]], 9, c); p.ell(150, 300, 14, 14, '#ffffff', 0); };
const flagUS = (p, t, k) => { p.stroke([[20, 120], [20, 480]], 6, '#6a4a30'); const N = 12;
  for (let i = 0; i < N; i++) { const x0 = 24 + i * 22, x1 = x0 + 22, w0 = k * 18 * Math.sin(t * 6 - i * 0.6) * (i / N), w1 = k * 18 * Math.sin(t * 6 - (i + 1) * 0.6) * ((i + 1) / N);
    for (let r = 0; r < 7; r++) { const y0 = 130 + r * 26, y1 = y0 + 26; p.poly([[x0, y0 + w0], [x1, y0 + w1], [x1, y1 + w1], [x0, y1 + w0]], r % 2 ? '#f4efe2' : '#c9373a', 0); }
    if (i < 5) p.poly([[x0, 130 + w0], [x1, 130 + w1], [x1, 130 + 13 * 26 / 2 + w1], [x0, 130 + 13 * 26 / 2 + w0]], '#2a3f7a', 0); }
  for (const [i, j] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]) p.ell(46 + i * 28, 150 + j * 36, 4, 4, '#ffffff', 0); };
const docFx = (p, title, lines, col = '#241726') => { p.poly([[20, 60], [280, 60], [280, 460], [20, 460]], '#f6f0de', 7); K.drawText(p, title, 150, 100, 26, col, 'bold', 0); p.stroke([[34, 120], [266, 120]], 3, col);
  lines.forEach((l, i) => K.drawText(p, l, 150, 175 + i * 52, 30, col, 'bold', 0)); };
const letterFx = (p, k) => docFx(p, 'CARTA AO JORNAL', ['EU, JOSHUA', 'NORTON, ME', 'DECLARO', 'IMPERADOR', 'DOS EUA'].slice(0, Math.max(1, Math.round(5 * k))));
const newsFx = (p) => { p.poly([[10, 40], [290, 40], [290, 470], [10, 470]], '#ece4cc', 7); K.drawText(p, 'BULLETIN', 150, 90, 36, '#241726', 'bold', 0); p.stroke([[24, 112], [276, 112]], 4, '#241726');
  K.drawText(p, 'NOVO', 150, 190, 56, '#c9373a', 'bold', 0); K.drawText(p, 'IMPERADOR', 150, 260, 40, '#c9373a', 'bold', 0); K.drawText(p, 'DOS EUA', 150, 328, 50, '#241726', 'bold', 0);
  for (let i = 0; i < 4; i++) p.stroke([[30, 380 + i * 22], [270 - (i % 2) * 40, 380 + i * 22]], 3, '#bdb49a'); };
const bondFx = (p) => { p.poly([[10, 150], [290, 150], [290, 400], [10, 400]], '#f2e6b8', 7); p.poly([[22, 162], [278, 162], [278, 388], [22, 388]], null, 3); K.drawText(p, 'TÍTULO IMPERIAL', 150, 205, 26, '#241726', 'bold', 0);
  K.drawText(p, '7%', 150, 300, 100, '#2a6a3a', 'bold', 0); K.drawText(p, 'NORTON I', 150, 365, 24, '#c9373a', 'bold', 0); };
const bigFx = (p, s, col = '#ffe27a') => K.drawText(p, s, 150, 300, 130, col, 'bold', 14);
const decreeFx = (p, k) => { docFx(p, 'DECRETO IMPERIAL', ['ESTÁ ABOLIDO', 'O CONGRESSO']); if (k > 0) { p.g.save(); p.g.translate(150, 360); p.g.rotate(-0.25); p.g.scale(k, k); p.g.strokeStyle = '#c9373a'; p.g.lineWidth = 10; p.g.strokeRect(-110, -40, 220, 80); K.drawText(p, 'ABOLIDO', 0, 2, 52, '#c9373a', 'bold', 0); p.g.restore(); } };
const pardonFx = (p) => docFx(p, 'PERDÃO IMPERIAL', ['CONCEDIDO AO', 'GUARDA'], '#7a2430');
const stampFx = (p, a, b, k) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.22); p.g.scale(k, k); p.g.fillStyle = 'rgba(246,240,222,0.85)'; p.g.fillRect(-140, -70, 280, 140); p.g.strokeStyle = '#c9373a'; p.g.lineWidth = 10; p.g.strokeRect(-140, -70, 280, 140);
  K.drawText(p, a, 0, -22, 50, '#c9373a', 'bold', 0); K.drawText(p, b, 0, 34, 50, '#c9373a', 'bold', 0); p.g.restore(); };
const signFx = (p, s) => { p.poly([[10, 150], [290, 150], [290, 330], [10, 330]], '#f6f0de', 7); K.drawText(p, s, 150, 240, 52, '#c9373a', 'bold', 0); p.stroke([[150, 330], [150, 480]], 8, '#6a4a30'); };
const hatFx = (p) => { p.ell(150, 330, 80, 18, '#27407d', 6); p.poly([[95, 330], [105, 270], [195, 270], [205, 330]], '#27407d', 6); p.stroke([[150, 270], [190, 210]], 8, '#e8c45a'); };
const billFx = (p) => { for (let i = 0; i < 3; i++) { p.poly([[40 + i * 10, 240 + i * 22], [260 + i * 10, 240 + i * 22], [260 + i * 10, 340 + i * 22], [40 + i * 10, 340 + i * 22]], '#8ab88a', 5); K.drawText(p, 'US$ 5', 150 + i * 10, 292 + i * 22, 46, '#2a5a2a', 'bold', 0); } };
const sackFxLabel = (p) => { p.poly([[40, 200], [260, 200], [260, 380], [40, 380]], '#e8dcc0', 7); K.drawText(p, 'ARROZ', 150, 290, 56, '#7a5a30', 'bold', 0); };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b, a = s.a;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [PX + 0.8, 1.8, 3.2], [PX, 2.4, -2.0], 54, -3), k(F.imp1 + 8, [PX + 0.4, 2.0, 2.6], [PX, 2.7, -2.0], 48, 1), k(E, [PX - 0.2, 2.1, 2.2], [PX, 2.8, -2.0], 44, 0)], f,
      { kicks: [[F.imp1, 0.9], [F.unidos, 0.5]] });
    case 'H2': return camFromKeys([k(a, [PX, 1.5, 5.6], [PX, 1.4, -0.6], 50), k(E, [PX + 0.1, 1.6, 4.8], [PX + 0.1, 1.5, -0.6], 46)], f, { kicks: [[F.arroz, 0.7], [F.quebrou, 1.0]] });
    case 'L': { const c = camFromKeys([k(a, [OX + 0.5, 1.5, 1.4], [OX, 1.4, -1.4], 46), k(F.sou - 4, [OX + 0.2, 1.5, 1.2], [OX, 1.5, -1.4], 44), k(E, [OX + 0.2, 1.55, 1.1], [OX, 1.55, -1.4], 42)], f, { kicks: [[F.escreveu, 0.4], [F.sou, 0.6]] });
      const w = easeIn(seg(f, E - 6, E)); c.look = [c.look[0] + 22 * w, c.look[1], c.look[2]]; c.roll += 10 * w; return c; }
    case 'N': { const c = camFromKeys([k(a, [OX - 0.5, 1.5, 1.8], [OX - 0.4, 1.4, -2.0], 48), k(E, [OX - 0.4, 1.5, 1.3], [OX - 0.4, 1.4, -2.0], 44)], f, { kicks: [[F.publicou, 0.5], [F.brincadeira, 0.6]] });
      const w = 1 - easeOut(seg(f, a, a + 6)); c.look = [c.look[0] - 22 * w, c.look[1], c.look[2]]; c.roll -= 10 * w; return c; }
    case 'P': return camFromKeys([k(a, [PX - 0.8, 1.5, 6.4], [PX + 0.1, 1.8, -1.0], 52), k(E, [PX + 0.4, 1.6, 5.4], [PX + 0.4, 1.9, -0.6], 48)], f, { kicks: [[F.entrou, 0.4], [F.jogo, 0.8]] });
    case 'T': return camFromKeys([k(a, [PX + 0.9, 1.5, 6.0], [PX + 0.4, 1.6, 0.0], 50), k(F.sete1 - 6, [PX + 0.8, 1.55, 5.0], [PX + 0.4, 1.7, 0.0], 46), k(E, [PX + 0.7, 1.5, 4.4], [PX + 0.4, 1.7, 0.0], 42)], f,
      { kicks: [[F.títulos, 0.4], [F.sete1, 0.8]] });
    case 'C1': return camFromKeys([k(a, [CX + 16, 30, 42], [CX, 5, 4], 54, -5), k(E, [CX + 10, 22, 30], [CX, 6, 4], 48, 3)], f, { kicks: [[F.aboliu, 0.6], [F.con1, 0.9]] });
    case 'C2': return camFromKeys([k(a, [HX, 1.6, 4.6], [HX, 1.5, -1.6], 54), k(E, [HX + 0.1, 1.6, 3.8], [HX, 1.5, -1.6], 48)], f, { kicks: [[F.nem, 0.5], [F.ligou, 0.7]] });
    case 'J': return camFromKeys([k(a, [SX + 0.6, 1.4, 4.4], [SX, 1.2, -1.2], 48, -2), k(F.loucura - 6, [SX + 0.4, 1.4, 3.6], [SX, 1.3, -1.0], 42), k(E, [SX + 0.2, 1.4, 3.2], [SX, 1.3, -1.0], 40, 2)], f, { kicks: [[F.gua1, 0.8], [F.prendeu, 1.0]] });
    case 'S': return camFromKeys([k(a, [SX - 0.6, 1.7, 4.6], [SX, 1.6, -2.6], 54), k(E, [SX + 0.2, 1.7, 3.6], [SX, 1.7, -3.2], 48)], f, { kicks: [[F.protestou, 0.5], [F.soltou, 0.9]] });
    case 'Pd': return camFromKeys([k(a, [SX + 0.2, 1.6, 5.4], [SX + 0.1, 1.5, -0.6], 52), k(E, [SX + 0.5, 1.6, 4.6], [SX + 0.2, 1.6, -0.6], 46)], f, { kicks: [[F.perdoou, 0.5], [F.gua2, 0.9]] });
    case 'M': return camFromKeys([k(a, [MX + 0.8, 38, 20], [MX + 0.4, 0, 0.5], 40, -4), k(E, [MX + 0.4, 32, 16], [MX + 0.4, 0, 0.5], 38, 2)], f, { kicks: [[F.pon1, 0.5], [F.papel, 0.9]] });
    case 'Dd': return camFromKeys([k(a, [RX + 0.8, 1.5, 2.8], [RX + 0.4, 1.1, -1.8], 50), k(E, [RX + 0.6, 1.45, 2.2], [RX + 0.4, 1.1, -1.8], 44)], f, { kicks: [[F.pobre, 0.3], [F.dólares, 0.5]] });
    case 'Fu': return camFromKeys([k(a, [PX - 1.0, 1.6, 8.4], [PX, 1.8, -2.0], 52), k(E, [PX + 0.8, 1.7, 6.6], [PX, 1.9, -2.0], 46)], f, { kicks: [[F.dez, 0.4], [F.corpo, 0.5]] });
    case 'B': return camFromKeys([k(a, [BX - 78, 24, 44], [BX - 10, 6, 0], 54, -5), k(F.abriram, [BX - 60, 20, 38], [BX + 10, 7, 0], 50, 0), k(E, [BX + 6, 16, 30], [BX + 60, 14, 0], 44, 3)], f, { kicks: [[F.seis, 0.5], [F.pediu2, 0.6]] });
    default: return camFromKeys([k(a, [BX - 5.6, 1.5, 5.8], [BX - 3, 2.2, 0.2], 50, 0), k(FRAMES + 5, [BX - 5.0, 1.6, 5.0], [BX - 3, 2.4, 0.2], 46, 0)], f, { kicks: [[F.você, 0.4], [F.conta, 0.4]] });
  }
};
const LIGHT = { H1: 'day', H2: 'day', L: 'office', N: 'office', P: 'day', T: 'day', C1: 'day', C2: 'office', J: 'grey', S: 'grey', Pd: 'day', M: 'office', Dd: 'night', Fu: 'gold', B: 'calm', Z: 'calm' };
const CENTER = { H1: [PX, -2], H2: [PX, -1], L: [OX, -1], N: [OX, -1], P: [PX, 0], T: [PX, 0], C1: [CX, 4], C2: [HX, -1], J: [SX, -1], S: [SX, -2], Pd: [SX, -1], M: [MX, 0], Dd: [RX, -1], Fu: [PX, -2], B: [BX, 0], Z: [BX - 3, 0] };
const DOF = { H1: 3, H2: 4, L: 6, N: 6, P: 3, T: 4, C1: 0, C2: 4, J: 3, S: 3, Pd: 4, M: 1, Dd: 6, Fu: 2, B: 0, Z: 3 };

export const SHUTTER = 0.5;
export const MB = (f) => {
  const s = shotAt(f); if (!s) return 1;
  const a = camFor(Math.max(s.a, f - 0.5), s), b = camFor(Math.min(s.b - 1, f + 0.5), s);
  const dl = Math.hypot(a.look[0] - b.look[0], a.look[1] - b.look[1], a.look[2] - b.look[2]) / Math.max(1, Math.hypot(a.look[0] - a.pos[0], a.look[1] - a.pos[1], a.look[2] - a.pos[2]));
  const dp = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]), dr = Math.abs(a.roll - b.roll);
  let n = 3 + 300 * dl + 25 * dp + 2.5 * dr;
  if (['H1', 'H2', 'J', 'B', 'Z'].includes(s.id)) n = Math.max(n, 6);
  return clamp(Math.round(n), 3, 16);
};

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  const sacks = id === 'H2' ? seg(f, F.dominar + 2, F.arroz + 24) * 1.0 : 0;
  worldAt(f, { t, sacks, dash: id === 'M' ? smooth(seg(f, F.pon1 - 2, F.oakland + 18)) : 0 });
  if (id === 'B') placeCar(lerp(-90, 90, seg(f, s.a, s.b)), 0.9, '#2a4a6a'); else if (id === 'Z') placeCar(40, 0.9); else WORLD.car.visible = false;
  let L = LIGHTS[LIGHT[id]];
  if (id === 'S') L = mixLight(LIGHTS.grey, LIGHTS.gold, smooth(seg(f, F.soltou - 4, F.soltou + 14)));
  if (id === 'Pd') L = LIGHTS.gold;
  applyLight(L, CENTER[id]);
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 5; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = id === 'H1' ? 0.35 * Math.max(0, 1 - Math.abs(f - F.imp1 - 2) / 4) : id === 'C1' ? 0.3 * Math.max(0, 1 - Math.abs(f - F.con1) / 5) : 0;
  post.vignette = id === 'Dd' ? 0.4 : 0.22;
  beginCards(); cast(f, s, t); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const flag = (f, t, x, z, y = 5.0, s = 1.7) => fx('flag', x, y, z, s, `fu|${q(t, 15)}`, (p) => flagUS(p, q(t, 15), 0.9));
const crowd = (f, t, ids, x0, dx, z, kind, extra = {}) => ids.forEach((v, i) => {
  const o = kind === 'top' ? TOP(v) : K.TOWN(v + 3), bow = extra.bow ?? 0, cheer = extra.cheer ?? 0, sw = Math.sin(t * 5 + i * 1.7);
  card(`cr${extra.pre || ''}${i}`, o, x0 + i * dx, z + 0.25 * Math.sin(i * 2.1), alive(f, 20 + i, { expr: extra.expr || 'smile', tilt: 7 * bow, headTilt: 5 * bow, look: 0.3,
    arms: cheer ? [{ a: 110 + 25 * sw, e: 30 }, { a: 125 - 25 * sw, e: 30, front: true }] : [{ a: 8, e: 6 }, { a: 10, e: 8, front: true }] }), { res: 'lo', flip: i % 2 === 1, y: cheer ? 0.06 * Math.abs(sw) : 0 }); });
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: o imperador se coroa; meninos de jornal correm; reverência ----------
  if (id === 'H1') { const crowned = f >= F.imp1 + 2, rise = smooth(seg(f, 0, F.imp1));
    flag(f, t, -6.5, -5.0);
    card('emp', crowned ? EMPK : EMP, PX, -2.0, alive(f, 3, { expr: crowned ? 'grin' : 'smile', look: 0.3, tilt: 2,
      arms: crowned ? [{ a: 8, e: 6 }, { a: 100 + 6 * Math.sin(t * 4), e: 20, front: true }] : [{ a: 8, e: 6 }, { a: 150 + 6 * Math.sin(t * 3), e: 20, front: true }] }), { y: 0.5, s: 1.15 });
    if (!crowned) fx('crown', PX + 0.42, 4.1 - 0.95 * rise + 0.05 * Math.sin(t * 6), -1.9, 0.55, 'cr', crownFx, 0.08 * Math.sin(t * 5));
    if (f >= F.imp1 && f < F.imp1 + 14) fx('burst', PX, 3.3, -1.7, 1.3, `bu|${q(seg(f, F.imp1, F.imp1 + 14), 8)}`, (p) => burstFx(p, q(seg(f, F.imp1, F.imp1 + 14), 8)));
    crowd(f, t, [0, 1, 2], -2.6, 0.7, 0.2, 'top', { bow: 0.5 + 0.5 * Math.sin(t * 3), expr: 'smile', pre: 'l' }); crowd(f, t, [3, 4, 5], 1.3, 0.7, 0.2, 'top', { bow: 0.5 + 0.5 * Math.sin(t * 3 + 1), expr: 'smile', pre: 'r' });
    [0, 1, 2].forEach((i) => { const sp = 0.5 + 0.18 * i, x = lerp(-6 - i * 2.2, 7 + i * 1.5, ((t * sp) + i * 0.33) % 1);
      card('boy' + i, BOY(i), x, 0.9 + 0.3 * i, alive(f, 30 + i, { expr: 'grin', look: 0.8, legs: { l: 0.5 * Math.max(0, Math.sin(t * 9 + i)), r: 0.5 * Math.max(0, -Math.sin(t * 9 + i)) }, arms: [{ a: 50, e: 20 }, { a: 140, e: 20, front: true }] }), { res: 'mid', s: 0.65, flip: false, y: 0.05 * Math.abs(Math.sin(t * 9 + i)) }); }); }
  // ---------- H2: tentou dominar o arroz e quebrou ----------
  if (id === 'H2') { const shock = f >= F.arroz;
    card('emp', EMPK, PX - 0.5, 0.3, alive(f, 3, { expr: shock ? 'shock' : 'smile', look: 0.5, tilt: shock ? -5 : 0, arms: shock ? [{ a: 140, e: 30 }, { a: 140, e: 30, front: true }] : [{ a: 8, e: 6 }, { a: 90, e: 40, front: true }] }));
    if (f >= F.quebrou - 4) { const k = backOut(seg(f, F.quebrou - 4, F.quebrou + 6)); fx('stamp', PX + 0.5, 2.0, 1.2, 0.9 * k, `st1|${q(k, 8)}`, (p) => stampFx(p, 'FALIDO', '', 1), 0.0); } }
  // ---------- L: a carta ao jornal ----------
  if (id === 'L') { const wr = f < F.sou;
    card('emp', EMPK, OX, -2.0, alive(f, 3, { expr: 'smile', look: wr ? -0.6 : 0.4, tilt: wr ? 5 : 0, arms: [{ a: 8, e: 6 }, { a: wr ? 50 + 12 * Math.sin(t * 9) : 130, e: 50, front: true }] }));
    const k = pop(f, F.escreveu - 4), big = smooth(seg(f, F.sou - 6, F.sou + 4));
    fx('letter', OX + lerp(0.7, 0.05, big), lerp(1.2, 1.62, big), lerp(-1.0, -1.1, big), lerp(0.26, 0.62, big) * k, `ca|${Math.min(5, 1 + Math.floor(seg(f, F.escreveu, F.sou) * 5))}`, (p) => letterFx(p, Math.min(1, (Math.floor(seg(f, F.escreveu, F.sou) * 5) + 1) / 5)), 0.05 * Math.sin(t * 3)); }
  // ---------- N: o jornal publicou de brincadeira ----------
  if (id === 'N') { const lau = f >= F.publicou;
    card('ed', EDITOR, OX - 0.5, -2.0, alive(f, 8, { expr: lau ? 'laugh' : 'grin', look: 0.3, tilt: lau ? 4 * Math.sin(t * 12) : 0, arms: [{ a: 8, e: 6 }, { a: 70, e: 40, front: true }] }));
    card('boy', BOY(1), OX + 0.5, -1.0, alive(f, 31, { expr: 'grin', look: -0.4, arms: [{ a: 60, e: 30 }, { a: 140, e: 20, front: true }] }), { s: 0.8, res: 'mid' });
    if (f >= F.jor2 - 4) fx('news', OX - 0.15, 1.25, -1.2, 0.42 * pop(f, F.jor2 - 4), 'nw', newsFx, 0.04 * Math.sin(t * 4)); }
  // ---------- P: a cidade entrou no jogo (aplausos, brilho nas dragonas em "jogo") ----------
  if (id === 'P') { const ex = lerp(-1.2, 1.1, smooth(seg(f, s.a, s.b)));
    flag(f, t, -6.5, -5.0);
    card('emp', EMPK, ex, 0.8, alive(f, 3, { expr: 'grin', look: 0.3, legs: { l: 0.35 * Math.max(0, Math.sin(t * 6)), r: 0.35 * Math.max(0, -Math.sin(t * 6)) }, arms: [{ a: 8, e: 6 }, { a: 70, e: 30, front: true }] }), { s: 1.0 });
    crowd(f, t, [0, 1, 2, 3, 4], -3.0, 1.45, -1.4, 'top', { cheer: 1, expr: 'grin', pre: 'p' });
    if (f >= F.jogo - 3) { const k = seg(f, F.jogo - 3, F.jogo + 12); fx('spk', ex - 0.35, 2.0, 0.9, 0.5 * Math.sin(Math.PI * k), `sp|${q(k, 8)}`, (p) => starFx(p, q(k, 8))); } }
  // ---------- T: vendia títulos imperiais aos turistas, com juros de 7% ----------
  if (id === 'T') { const sold = f >= F.sete1;
    card('emp', EMPK, PX - 0.35, 0.2, alive(f, 3, { expr: 'smile', look: 0.6, arms: [{ a: 8, e: 6 }, { a: 80, e: 30, front: true }] }));
    card('tur1', TOP(0), PX + 0.95, 0.5, alive(f, 21, { expr: sold ? 'grin' : 'nervous', look: -0.6, arms: [{ a: 8, e: 6 }, { a: sold ? 90 : 40, e: 30, front: true }] }), { flip: true });
    card('tur2', K.LADY(1), PX + 1.75, 0.1, alive(f, 22, { expr: 'smile', look: -0.4 }), { flip: true });
    fx('bond', PX + 0.3, 1.7, 0.9, 0.4 * pop(f, F.títulos - 4), 'bd', bondFx, 0.05 * Math.sin(t * 3));
    if (f >= F.sete1 - 2) fx('pct', PX + 0.4, 3.5, 1.0, 0.45 * pop(f, F.sete1 - 2), 'p7', (p) => bigFx(p, '7%', '#7ad88a'), 0.06 * Math.sin(t * 4)); }
  // ---------- C1: aboliu o Congresso (vista aérea) ----------
  if (id === 'C1') { const k = backOut(seg(f, F.con1 - 3, F.con1 + 6)), fall = easeIn(seg(f, s.a + 4, F.con1 - 3));
    fx('dec', CX, lerp(24, 9, fall), 8.0, 2.6, `dc|${k > 0 ? 1 : 0}|${q(k, 8)}`, (p) => decreeFx(p, k), 0.5 * Math.sin(t * 2) * (1 - fall)); }
  // ---------- C2: o Congresso nem ligou ----------
  if (id === 'C2') { const nem = f >= F.nem;
    card('of1', K.OFFICIAL, HX - 1.2, 0.6, alive(f, 40, { expr: 'stern', look: 0.5, arms: [{ a: 8, e: 6 }, { a: 100 + 20 * Math.sin(t * 7), e: 40, front: true }] }));
    card('of2', TOP(2), HX - 0.4, 0.3, alive(f, 41, { expr: nem ? 'neutral' : 'stern', look: -0.4, tilt: nem ? 4 : 0, arms: [{ a: 8, e: 6 }, { a: nem ? 20 : 110 + 20 * Math.sin(t * 6), e: 30, front: true }] }));
    card('of3', K.TOWN(5), HX + 0.4, 0.5, alive(f, 42, { expr: nem ? 'laugh' : 'grin', look: 0.3, arms: [{ a: 8, e: 6 }, { a: 100 + 20 * Math.sin(t * 8), e: 40, front: true }] }));
    card('of4', { ...K.BOSS, hat: 'tophat' }, HX + 1.2, 0.2, alive(f, 43, { expr: nem ? 'neutral' : 'smile', look: -0.6, arms: [{ a: 8, e: 6 }, { a: 60, e: 30, front: true }] }), { flip: true });
    const u = seg(f, F.con2, F.ligou + 10); fx('dec', HX + 0.4 + 3 * u, 1.0 + 2.2 * Math.sin(Math.PI * Math.min(1, u * 1.4)), 1.6 - u, 0.34 * (1 - 0.3 * u), 'dc2', (p) => decreeFx(p, 1), 3.5 * u); }
  // ---------- J: um guarda o prendeu por loucura ----------
  if (id === 'J') { const grab = smooth(seg(f, F.gua1, F.prendeu + 6));
    card('emp', EMPK, SX - 0.3 + 0.5 * grab, 0.4, alive(f, 3, { expr: f >= F.prendeu ? 'shock' : 'stern', look: 0.5, tilt: -6 * grab, arms: [{ a: 8, e: 6 }, { a: lerp(30, 100, grab), e: 30, front: true }] }));
    card('gd', K.GENDARME(0), SX + 0.9 + 0.4 * grab, 0.2, alive(f, 24, { expr: 'stern', look: -0.5, arms: [{ a: 8, e: 6 }, { a: lerp(40, 110, grab), e: 20, front: true }] }), { flip: true });
    if (f >= F.loucura - 6) fx('q', SX - 1.5, 2.5, 0.6, 0.3 * pop(f, F.loucura - 6), 'q', qmark, 0.1 * Math.sin(t * 5)); }
  // ---------- S: a cidade protestou e a polícia o soltou ----------
  if (id === 'S') { const free = smooth(seg(f, F.soltou - 2, F.soltou + 10));
    card('emp', EMPK, SX + 0.1 + 0.3 * free, -5.4, alive(f, 3, { expr: free > 0.2 ? 'grin' : 'stern', look: 0.4, arms: [{ a: 8, e: 6 }, { a: free > 0.2 ? 110 : 12, e: 20, front: true }] }), { y: 0.3 });
    card('chief', CHIEF, SX - 1.3, -5.2, alive(f, 25, { expr: 'stern', look: 0.4, arms: [{ a: 8, e: 6 }, { a: lerp(40, 100, free), e: 30, front: true }] }), { y: 0.3 });
    crowd(f, t, [0, 1, 2, 3], -1.9 + SX, 1.25, -0.6, 'town', { cheer: 1, expr: 'pained', pre: 's' });
    [0, 2].forEach((i) => fx('sg' + i, SX - 1.7 + i * 1.25, 3.2 + 0.1 * Math.sin(t * 6 + i), -0.6, 0.4, 'sg' + i, (p) => signFx(p, ['SOLTA!', 'SOLTA!'][i / 2]), 0.12 * Math.sin(t * 5 + i))); }
  // ---------- Pd: o imperador perdoa o guarda; a polícia bate continência ----------
  if (id === 'Pd') { const sal = f >= F.gua2 - 2;
    card('emp', EMPK, SX + 0.35, -0.7, alive(f, 3, { expr: 'smile', look: -0.6, arms: [{ a: 8, e: 6 }, { a: 80, e: 20, front: true }] }));
    card('gd', K.GENDARME(0), SX - 0.75, -0.2, alive(f, 24, { expr: sal ? 'smile' : 'nervous', look: 0.6, arms: [{ a: 8, e: 6 }, { a: sal ? 150 : 40, e: sal ? 130 : 30, front: true }] }));
    [1, 2].forEach((i) => card('gd' + i, K.GENDARME(i), SX + 0.95 + 0.85 * i, -0.8 - 0.1 * i, alive(f, 26 + i, { expr: 'neutral', look: -0.3, arms: [{ a: 8, e: 6 }, { a: sal ? 150 : 8, e: sal ? 130 : 6, front: true }] }), { flip: true }));
    fx('pd', SX - 0.15, 1.45, 0.8, 0.3 * pop(f, F.perdoou - 4), 'pdn', pardonFx, 0.05 * Math.sin(t * 3)); }
  // ---------- M: pediu uma ponte até Oakland (mapa aéreo) ----------
  if (id === 'M') { card('emp', EMPK, MX - 5.2, 5.0, alive(f, 3, { expr: 'smile', look: 0.6, arms: [{ a: 8, e: 6 }, { a: 80, e: 20, front: true }] }), { s: 3.4 });
    if (f >= F.papel - 4) { const k = backOut(seg(f, F.papel - 4, F.papel + 6)); fx('stamp', MX + 0.6, 3.0, 2.0, 2.2 * k, `st2|${q(k, 8)}`, (p) => stampFx(p, 'NÃO SAIU', 'DO PAPEL', 1), 0); } }
  // ---------- Dd: morreu pobre (sóbrio) ----------
  if (id === 'Dd') { card('emp', { ...EMP, hat: 'hair', hair: '#7a5a3a' }, RX - 0.1, -1.0, alive(f, 3, { expr: 'stern', look: 0.4, tilt: 3, arms: [{ a: 8, e: 6 }, { a: 20, e: 20, front: true }] }));
    fx('hat', RX + 1.8, 1.75, -2.3, 0.2, 'hk', hatFx, 0.05 * Math.sin(t * 1.5));
    if (f >= F.cinco - 4) fx('bills', RX + 1.0, 1.15, -1.5, 0.32 * pop(f, F.cinco - 4), 'bl', billFx, 0.04 * Math.sin(t * 2)); }
  // ---------- Fu: dez mil pessoas (a fila) ----------
  if (id === 'Fu') { const row = (n, z, x0, dx, pre, sc) => crowd(f, t, [...Array(n).keys()], x0, dx, z, 'top', { bow: 0.25 + 0.25 * Math.sin(t * 2), pre, expr: 'neutral' });
    row(8, 2.0, -6.4, 1.85, 'a'); row(9, -0.6, -7.0, 1.75, 'b'); row(9, -3.2, -7.4, 1.8, 'c'); }
  // ---------- B: a ponte de 1936 (aérea); o imperador de continência na torre ----------
  if (id === 'B') { card('emp', EMPK, BX + 60, 2.6, alive(f, 3, { expr: 'smile', look: 0.3, arms: [{ a: 8, e: 6 }, { a: f >= F.pediu2 ? 150 : 8, e: f >= F.pediu2 ? 130 : 6, front: true }] }), { y: 18.2, s: 4.5 }); }
  // ---------- Z: CTA — o imperador levanta a coroa (rima com o quadro 0) ----------
  if (id === 'Z') { const up = pop(f, F.você);
    card('emp', EMP, BX - 3.0, 0.5, alive(f, 3, { expr: 'smile', look: 0.4, arms: [{ a: 8, e: 6 }, { a: 150, e: 20, front: true }] }));
    fx('crown', BX - 2.55, 3.55 + 0.05 * Math.sin(t * 5), 0.6, 0.5 * up, 'cr', crownFx, 0.08 * Math.sin(t * 4));
    if (f >= F.obedecido - 4) fx('q', BX - 0.6, 3.4, 0.6, 0.7 * pop(f, F.obedecido - 4), 'q', qmark, 0.06 * Math.sin(t * 4)); }
};
