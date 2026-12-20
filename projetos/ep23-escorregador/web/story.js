// story.js — EP23 "Escorregador amarelo ou vermelho" (história enviada por um inscrito, reescrita; ficção).
// Virality: quadro 0 já em movimento (criança descendo o escorregador amarelo na direção da lente, ≥40 % do quadro), o amarelo brilha
// em "amarelo", presente estoura em "desejo" (~2,4 s), whip pan para o tubo vermelho que engole outra criança em "ninguém";
// selo "AMARELO = DESEJO" em 1,25 s (legendas.json). Rehook = o amigo que desce e volta sorrindo (~8 s).
// Técnicas do CHECKLIST_VISUAL_RETENCAO: HUD contínuo ("RISADAS: 0" → 1), brilho no objeto (o amarelo; os fios), cor guiada pelo dado
// (cinza da cidade-marionete → vermelho do subsolo → dourado da cidade acordada), plano aéreo (a maquete da cidade), whip pan casada
// (vermelho do tubo → sala vermelha), piada visual (balão "..." e a piada do poste), documento/carimbo (PRESO), final em laço (os dois escorregadores).
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, mixLight, LIGHTS, WORLD, PG } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1326;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['escorregador'], ['amarelo', 'am1'], ['realiza'], ['desejo', 'des1'], ['vermelho', 'ver1'], ['ninguém'], ['voltou', 'vol1'], ['nesta'], ['cidade', 'cid1'], ['escolhe'], ['doze'],
    ['anos'], ['meu'], ['amigo'], ['desceu'], ['amarelo', 'am2'], ['voltou', 'vol2'], ['sorrindo'], ['mas'], ['riu'], ['piadas', 'pia1'], ['vi'], ['fios', 'fio1'], ['brilhando'], ['costas'], ['todo'],
    ['amarelo', 'am3'], ['marionete'], ['prefeito', 'pre1'], ['desejo', 'des2'], ['isca'], ['na'], ['vez', 'vez1'], ['escolhi'], ['vermelho', 'ver2'], ['filho'], ['prefeito', 'pre2'], ['deu'],
    ['fios', 'fio2'], ['sua'], ['comandar'], ['eu'], ['cidade', 'cid2'], ['inteira'], ['mãos'], ['puxei'], ['tesoura'], ['mochila'], ['cortei'], ['fios', 'fio3'], ['cidade', 'cid3'], ['acordou'],
    ['prefeito', 'pre3'], ['preso'], ['contei'], ['piada', 'pia2'], ['poste'], ['grávida'], ['bambu'], ['ele'], ['revirou'], ['olhos'], ['essa'], ['velha'], ['finalmente'], ['voltado'],
    ['desceria'], ['amarelo', 'am4'], ['vermelho', 'ver3'], ['conta']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['Q', F.nesta - 2], ['A', F.meu - 2], ['R', F.mas - 2], ['Fo', F.vi - 2], ['M', F.todo - 2], ['I', F.des2 - 6], ['V', F.na - 2], ['S', F.filho - 5],
    ['C', F.eu - 2], ['T', F.puxei - 2], ['W', F.cid3 - 7], ['J', F.contei - 2], ['O', F.ele - 2], ['Fi', F.finalmente - 2], ['Z', F.desceria - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[0];
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1;
const HX = 300, RX = 500, SX = 700, UX = 900;
const ME = { ...K.STUDENT, jacket: '#3a8a5a', pants: '#3a4a6a', hair: '#2b211b', build: 'kid', skin: K.SKINS[2] };
const AMIGO = { jacket: '#4f7bb0', pants: '#3a3a44', boots: '#f4f4f0', skin: K.SKINS[1], hat: 'hair', hair: '#a86a35', build: 'kid', collar: '#ffffff' };
const KIDS = (v) => ({ ...K.KID, jacket: ['#e86e78', '#7a5ac9', '#3f8a86', '#f08a2c', '#5d7aa8'][v % 5], pants: ['#3b5b9a', '#4a3a33', '#2b2f3a'][v % 3], cap: ['#e2453c', '#2f6a3a', '#e8c45a'][v % 3],
  hat: v % 2 ? 'cap' : 'hair', hair: ['#2b211b', '#a86a35', '#5a3b2a'][v % 3], skin: K.SKINS[v % 4] });
const PREFEITO = { ...K.BOSS, hat: 'tophat', jacket: '#3a2a3a', vest: '#c9373a', moustache: '#2b211b', hair: '#2b211b', skin: K.SKINS[1] };
const FILHO = { ...K.BOSS, jacket: '#2b2730', vest: '#7a1a1a', tie: '#e8c45a', hat: 'hair', hair: '#2b211b', moustache: null, build: undefined, skin: K.SKINS[1] };
const YEL = (v) => ({ ...K.TOWN(v), jacket: '#e8c45a', dress: v % 3 === 2 ? '#e8b53a' : undefined });
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.hair}|${o.skin}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.5 * Math.sin(f / 30 * 1.3 + seed), headTilt: (o.headTilt || 0) + 2.5 * Math.sin(f / 30 * 1.0 + seed * 2),
  blink: o.blink ?? blinkAt(Math.floor(f), seed), look: (o.look || 0) + 0.12 * Math.sin(f / 30 * 0.7 + seed) });
// marionete: corpo duro, cabeça e braços puxados em tranco pelos fios
const puppet = (f, seed, o = {}) => { const t = f / 30, jerk = Math.round(Math.sin(t * 2.2 + seed) * 3) / 3;
  return { ...o, seed, t: q(t, 6), expr: 'deadpan', tilt: 3 * jerk, headTilt: 8 * jerk, blink: false, look: 0, arms: [{ a: 35 + 25 * jerk, e: 10 }, { a: 35 - 25 * jerk, e: 10, front: true }] }; };
const fx = (id, cx, cy, cz, s, key, draw, roll = 0, flip = false) => s > 0.002 && placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll, flip,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const pop = (f, a) => spring(seg(f, a, a + 9), 8, 4);

// ---------------- efeitos (desenhos 300×500) ----------------
const qmark = (p) => K.drawText(p, '?', 150, 300, 200, '#ffe27a', 'bold', 14);
const starFx = (p, k) => { const c = `rgba(255,255,255,${0.9 * (1 - 0.3 * k)})`; for (const [a, l] of [[0, 90], [Math.PI / 2, 90], [Math.PI / 4, 55], [-Math.PI / 4, 55]]) p.stroke([[150 - Math.cos(a) * l * (0.4 + 0.6 * k), 300 - Math.sin(a) * l * (0.4 + 0.6 * k)], [150 + Math.cos(a) * l * (0.4 + 0.6 * k), 300 + Math.sin(a) * l * (0.4 + 0.6 * k)]], 9, c); p.ell(150, 300, 14, 14, '#ffffff', 0); };
const burstFx = (p, t) => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r0 = 40 + 30 * t, r1 = 80 + 120 * t; p.stroke([[150 + Math.cos(a) * r0, 300 + Math.sin(a) * r0], [150 + Math.cos(a) * r1, 300 + Math.sin(a) * r1]], 10 - 6 * t, `rgba(255,226,122,${1 - 0.7 * t})`); } };
const star5 = (p, cx, cy, r, col = '#ffd23a') => { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } p.poly(pts, col, 6); };
const giftFx = (p) => { p.poly([[70, 250], [230, 250], [230, 400], [70, 400]], '#c9373a', 7); p.poly([[60, 215], [240, 215], [240, 255], [60, 255]], '#e8504a', 7);
  p.poly([[136, 215], [164, 215], [164, 400], [136, 400]], '#ffd23a', 5); p.ell(122, 200, 26, 18, '#ffd23a', 6); p.ell(178, 200, 26, 18, '#ffd23a', 6); };
const capFx = (p) => { p.ell(150, 330, 70, 18, '#e2453c', 6); p.poly([[95, 330], [100, 270], [200, 270], [205, 330]], '#e2453c', 6); };
const signFx = (p, s, col = '#c9373a') => { p.poly([[10, 150], [290, 150], [290, 330], [10, 330]], '#f6f0de', 7); K.drawText(p, s, 150, 240, 64, col, 'bold', 0); p.stroke([[150, 330], [150, 480]], 8, '#6a4a30'); };
const dotsFx = (p) => { p.ell(150, 280, 120, 80, '#ffffff', 7); p.poly([[120, 345], [150, 345], [110, 395]], '#ffffff', 0); p.stroke([[120, 348], [110, 395], [150, 352]], 7); for (const x of [105, 150, 195]) p.ell(x, 280, 12, 12, '#241726', 0); };
const hahaFx = (p) => { p.ell(150, 280, 125, 80, '#ffffff', 7); p.poly([[170, 345], [200, 345], [215, 395]], '#ffffff', 0); p.stroke([[170, 350], [215, 395], [200, 348]], 7); K.drawText(p, 'HA HA!', 150, 282, 54, '#241726', 'bold', 0); };
// fios brilhando: das barras (topo) até cabeça e mãos (embaixo, perto de y=470/498)
const STR_PTS = [[96, 498], [150, 462], [204, 498]];
const stringsFx = (p, k, cut = 0, drop = 0) => { const tops = [[112, 0], [150, 0], [188, 0]];
  STR_PTS.forEach(([x, y], i) => { const [tx] = tops[i]; const y0 = cut > 0 ? lerp(0, y - 120, cut) : 0, ty = y0 + drop, by = y + drop;
    const wob = cut > 0 ? 25 * cut * Math.sin(i * 2 + cut * 6) : 0;
    p.stroke([[tx + wob, ty], [x, by]], 9, `rgba(255,214,80,${0.45 * k})`); p.stroke([[tx + wob, ty], [x, by]], 2.5, `rgba(255,248,200,${k})`); }); };
const hookFx = (p, k, glint) => { p.stroke([[150, 0], [150, 250]], 4, '#e8e8f0'); p.stroke([[150, 250], [150, 330], [140, 350], [118, 352], [104, 336], [108, 318]], 9, '#9aa2aa');
  star5(p, 128, 390, 58 + 4 * k); if (glint > 0) starFx(p, glint); };
const barFx = (p, sw) => { p.stroke([[40, 120 + sw * 20], [260, 120 - sw * 20]], 18, '#8a5a30'); p.stroke([[150, 60], [150, 190]], 18, '#8a5a30');
  for (const [x, y] of [[50, 118 + sw * 18], [150, 190], [250, 122 - sw * 18]]) { p.stroke([[x, y], [x + 4 * sw, 500]], 10, 'rgba(255,226,122,0.35)'); p.stroke([[x, y], [x + 4 * sw, 500]], 3, '#fff6c8'); } };
const scissorsFx = (p, open) => { const a = 0.12 + 0.42 * open; p.g.save(); p.g.translate(150, 300);
  for (const s of [-1, 1]) { p.g.save(); p.g.rotate(s * a); p.poly([[-2, 10], [16 * s, 0], [4 * s, -175], [-6 * s, -150]], '#d8dee6', 6); p.stroke([[0, 10], [-s * 34, 70]], 14, '#241726'); p.ell(-s * 44, 92, 28, 24, '#f08a2c', 9); p.ell(-s * 44, 92, 12, 10, '#f6f0e0', 0); p.g.restore(); }
  p.ell(0, 0, 8, 8, '#241726', 0); p.g.restore(); };
const stampFx = (p, a, k) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.22); p.g.scale(k, k); p.g.fillStyle = 'rgba(246,240,222,0.88)'; p.g.fillRect(-140, -60, 280, 120); p.g.strokeStyle = '#c9373a'; p.g.lineWidth = 10; p.g.strokeRect(-140, -60, 280, 120);
  K.drawText(p, a, 0, 6, 72, '#c9373a', 'bold', 0); p.g.restore(); };
// balão da piada: poste, grávida e bambu aparecem um por um
const jokeFx = (p, n) => { p.ell(150, 250, 140, 110, '#ffffff', 7); p.poly([[110, 350], [140, 352], [96, 410]], '#ffffff', 0); p.stroke([[110, 352], [96, 410], [140, 356]], 7);
  if (n >= 1) { p.stroke([[70, 320], [70, 190]], 8, '#3a3a44'); p.ell(70, 182, 16, 12, '#ffe27a', 5); }
  if (n >= 2) { p.ell(150, 205, 15, 15, '#f5c9a0', 5); p.poly([[138, 222], [162, 222], [176, 270], [124, 270]], '#c9606a', 5); p.ell(166, 255, 22, 24, '#c9606a', 5); p.stroke([[140, 270], [140, 318]], 6); p.stroke([[158, 270], [158, 318]], 6); }
  if (n >= 3) { for (let i = 0; i < 4; i++) { p.poly([[222, 320 - i * 34], [238, 320 - i * 34], [238, 290 - i * 34], [222, 290 - i * 34]], '#7ab040', 5); } p.poly([[238, 210], [268, 196], [242, 222]], '#5a9a3a', 4); } };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b, a = s.a;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [-5.4, 2.4, 7.6], [-3.3, 3.4, 2.4], 44, -3), k(F.des1 - 12, [-6.8, 1.5, 10.8], [-4.6, 1.5, 5.0], 44, 1), k(F.des1, [-6.6, 1.5, 10.6], [-4.4, 1.6, 4.0], 46, 1), k(F.ver1 - 4, [-6.5, 1.5, 10.4], [-4.4, 1.7, 4.0], 46, 0),
      k(F.ver1 + 6, [5.6, 10.2, -8.6], [1.4, 6.2, -2.6], 46, 6), k(F.ninguém + 4, [5.0, 10.0, -7.8], [1.5, 6.0, -2.4], 44, 1), k(E, [4.6, 9.8, -7.2], [1.6, 5.8, -2.2], 42, 0)], f,
      { kicks: [[F.am1, 0.5], [F.des1, 0.9], [F.ninguém, 0.6], [F.vol1, 0.6]] });
    case 'Q': return camFromKeys([k(a, [7.4, 3.2, -4.6], [0, 3.3, -7.0], 50), k(E, [6.6, 3.5, -5.0], [0, 3.6, -7.0], 46)], f, { kicks: [[F.escolhe, 0.4], [F.doze, 0.8]] });
    case 'A': return camFromKeys([k(a, [-11.5, 4.6, 12.5], [-2.8, 3.4, 0.5], 50), k(F.desceu + 22, [-9.0, 2.6, 11.5], [-4.6, 1.5, 5.0], 46), k(F.sorrindo - 3, [-5.7, 1.3, 9.6], [-5.3, 1.15, 6.7], 38), k(E, [-5.6, 1.3, 9.2], [-5.3, 1.15, 6.7], 36)], f,
      { kicks: [[F.desceu, 0.4], [F.sorrindo, 0.7]] });
    case 'R': return camFromKeys([k(a, [HX - 0.2, 1.25, 3.8], [HX, 1.05, -0.6], 46), k(F.pia1 - 4, [HX + 0.3, 1.2, 3.0], [HX + 0.4, 1.05, -0.6], 42), k(E, [HX + 0.6, 1.15, 2.3], [HX + 0.7, 1.05, -0.6], 38)], f,
      { kicks: [[F.riu, 0.5], [F.pia1, 0.6]] });
    case 'Fo': return camFromKeys([k(a, [RX - 2.6, 1.9, 3.6], [RX + 0.3, 1.4, -1.6], 48), k(F.costas, [RX - 2.0, 2.1, 2.9], [RX + 0.4, 1.6, -1.6], 44), k(E, [RX - 1.8, 2.2, 2.6], [RX + 0.4, 1.7, -1.6], 42)], f,
      { kicks: [[F.fio1, 0.5], [F.costas, 0.8]] });
    case 'M': return camFromKeys([k(a, [SX + 0.5, 1.4, 9.8], [SX, 2.2, 0], 50), k(F.pre1 - 10, [SX + 0.3, 2.2, 8.8], [SX, 3.2, -1.5], 48), k(E, [SX + 0.1, 5.4, -1.0], [SX, 6.0, -5.2], 44, 0, 'out')], f,
      { kicks: [[F.marionete, 0.5], [F.pre1, 0.8]] });
    case 'I': return camFromKeys([k(a, [-7.5, 1.3, 7.6], [-7.5, 2.3, 1.9], 50, -2), k(E, [-7.6, 1.4, 6.6], [-7.5, 2.5, 1.9], 44, 2)], f, { kicks: [[F.isca, 1.0]] });
    case 'V': { const c = camFromKeys([k(a, [5.2, 9.6, -8.4], [0.8, 6.6, -3.0], 44), k(F.ver2 - 2, [4.2, 9.4, -7.2], [1.2, 6.4, -2.8], 40), k(E, [2.2, 8.6, -4.2], [1.9, 5.4, -1.8], 34, 25, 'in')], f, { kicks: [[F.escolhi, 0.5], [F.ver2, 0.8]] });
      return c; }
    case 'S': { const c = camFromKeys([k(a, [UX - 0.2, 1.6, 4.8], [UX, 1.3, -0.4], 48), k(F.deu, [UX + 0.1, 1.5, 4.2], [UX + 0.1, 1.3, -0.4], 46), k(E, [UX + 0.3, 1.45, 3.6], [UX + 0.2, 1.3, -0.4], 42)], f, { kicks: [[F.deu, 0.5], [F.comandar, 0.7]] });
      const w = 1 - easeOut(seg(f, a, a + 7)); c.look = [c.look[0], c.look[1] - 6 * w, c.look[2]]; c.roll += 20 * w; return c; }
    case 'C': return camFromKeys([k(a, [UX + 1.6, 4.2, 1.4], [UX, 0.85, -0.9], 48, -6), k(E, [UX - 0.4, 3.6, 2.0], [UX, 0.9, -0.9], 44, 4)], f, { kicks: [[F.inteira, 0.4], [F.mãos, 0.7]] });
    case 'T': return camFromKeys([k(a, [UX - 0.4, 1.4, 3.6], [UX - 0.5, 1.3, -0.2], 46), k(F.cortei - 6, [UX - 0.5, 1.45, 2.8], [UX - 0.5, 1.45, -0.2], 40), k(E, [UX - 0.2, 1.6, 3.8], [UX - 0.2, 1.4, -0.4], 46)], f,
      { kicks: [[F.tesoura, 0.5], [F.cortei, 1.2]] });
    case 'W': return camFromKeys([k(a, [SX + 0.6, 2.0, 10.2], [SX + 0.4, 2.2, 0], 52), k(E, [SX + 1.2, 2.0, 8.8], [SX + 1.4, 2.0, 0], 46)], f, { kicks: [[F.acordou, 0.6], [F.preso, 0.9]] });
    case 'J': return camFromKeys([k(a, [HX - 0.1, 1.3, 3.9], [HX, 1.35, -0.6], 46), k(E, [HX - 0.3, 1.3, 3.2], [HX - 0.2, 1.4, -0.6], 44)], f, { kicks: [[F.poste, 0.3], [F.grávida, 0.3], [F.bambu, 0.5]] });
    case 'O': return camFromKeys([k(a, [HX + 0.75, 1.2, 2.0], [HX + 0.7, 1.1, -0.6], 40), k(E, [HX + 0.72, 1.2, 1.5], [HX + 0.7, 1.12, -0.6], 34)], f, { kicks: [[F.revirou, 0.4], [F.velha, 0.8]] });
    case 'Fi': return camFromKeys([k(a, [HX, 1.35, 2.6], [HX, 1.1, -0.6], 42), k(E, [HX, 1.6, 4.4], [HX, 1.25, -0.6], 48)], f, { kicks: [[F.voltado, 0.6]] });
    default: return camFromKeys([k(a, [1.6, 1.8, 12.4], [-0.6, 3.0, 0.5], 50, 0), k(FRAMES + 5, [1.2, 2.0, 11.2], [-0.6, 3.2, 0.5], 46, 0)], f, { kicks: [[F.desceria, 0.4], [F.conta, 0.4]] });
  }
};
const LIGHT = { H1: 'day', Q: 'day', A: 'day', R: 'grey', Fo: 'night', M: 'grey', I: 'day', V: 'day', S: 'red', C: 'red', T: 'red', W: 'gold', J: 'day', O: 'day', Fi: 'gold', Z: 'calm' };
const CENTER = { H1: [0, 0], Q: [0, -6], A: [-3, 2], R: [HX, -1], Fo: [RX, -1], M: [SX, -2], I: [-3, 2], V: [1, -3], S: [UX, -1], C: [UX, -1], T: [UX, -1], W: [SX, -1], J: [HX, -1], O: [HX, -1], Fi: [HX, -1], Z: [0, 1] };
const DOF = { H1: 3, Q: 4, A: 3, R: 5, Fo: 4, M: 2, I: 4, V: 3, S: 4, C: 3, T: 5, W: 2, J: 5, O: 6, Fi: 5, Z: 2 };

export const SHUTTER = 0.5;
export const MB = (f) => {
  const s = shotAt(f); if (!s) return 1;
  const a = camFor(Math.max(s.a, f - 0.5), s), b = camFor(Math.min(s.b - 1, f + 0.5), s);
  const dl = Math.hypot(a.look[0] - b.look[0], a.look[1] - b.look[1], a.look[2] - b.look[2]) / Math.max(1, Math.hypot(a.look[0] - a.pos[0], a.look[1] - a.pos[1], a.look[2] - a.pos[2]));
  const dp = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]), dr = Math.abs(a.roll - b.roll);
  let n = 3 + 300 * dl + 25 * dp + 2.5 * dr;
  if (['H1', 'A', 'V', 'S', 'Z'].includes(s.id)) n = Math.max(n, 6);
  return clamp(Math.round(n), 3, 16);
};

// posição na calha amarela e dentro do tubo vermelho
const chute = (u) => [lerp(PG.chuteA[0], PG.chuteB[0], u), lerp(PG.chuteA[1], PG.chuteB[1], u) + 0.1, lerp(PG.chuteA[2], PG.chuteB[2], u)];
const DN = (() => { const d = PG.tubeB.map((v, i) => v - PG.tubeA[i]); const l = Math.hypot(...d); return d.map((v) => v / l); })();
const intoTube = (d) => [PG.tubeA[0] + DN[0] * d, PG.tubeA[1] + DN[1] * d - 0.6, PG.tubeA[2] + DN[2] * d];
const cutK = (f) => (F.cortei ? smooth(seg(f, F.cortei, F.cortei + 12)) : 0);

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  const glow = id === 'H1' ? 0.4 + 0.6 * Math.max(0, 1 - Math.abs(f - F.am1 - 6) / 30) : id === 'A' ? 0.4 + 0.5 * Math.max(0, 1 - Math.abs(f - F.am2 - 4) / 20) : id === 'I' ? 0.6 : id === 'Z' ? 0.35 : 0.25;
  let barPos = [UX - 0.5, 1.75, 0.75];
  if (id === 'S') { const k = smooth(seg(f, F.deu - 2, F.deu + 12)); barPos = [lerp(UX + 0.55, UX - 0.5, k), lerp(1.95, 1.75, k), lerp(0.35, 0.75, k)]; }
  if (id === 'C') barPos = [UX - 0.1 + 0.08 * Math.sin(t * 1.6), 2.3, 0.6];
  const inUnder = ['S', 'C', 'T'].includes(id);
  worldAt(f, { t, glow, barPos, strings: inUnder ? 1 : 0, cut: id === 'T' ? cutK(f) : 0, hop: id === 'T' ? smooth(seg(f, F.cortei + 8, F.cortei + 24)) : 0 });
  let L = LIGHTS[LIGHT[id]];
  if (id === 'V') L = mixLight(LIGHTS.day, LIGHTS.red, smooth(seg(f, F.ver2 + 4, s.b)));
  if (id === 'T') L = mixLight(LIGHTS.red, LIGHTS.gold, smooth(seg(f, F.cortei + 2, F.cortei + 22)));
  if (id === 'A') L = LIGHTS.day;
  applyLight(L, CENTER[id]);
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 5; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = id === 'H1' ? 0.3 * Math.max(0, 1 - Math.abs(f - F.des1 - 2) / 4) : id === 'T' ? 0.5 * Math.max(0, 1 - Math.abs(f - F.cortei - 1) / 4) : 0;
  post.vignette = id === 'Fo' ? 0.42 : ['S', 'C', 'T'].includes(id) ? 0.34 : 0.2;
  beginCards(); cast(f, s, t); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const KS = 1.0; // escala das crianças
const strings = (id, x, z, headY, s, k, cut = 0, drop = 0) => fx(id, x, headY + 0.765 * s, z + 0.05, s, `s|${q(k, 10)}|${q(cut, 10)}|${q(drop, 10)}`, (p) => stringsFx(p, q(k, 10), q(cut, 10), q(drop, 10)));
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: criança desce o amarelo na direção da lente; presente em "desejo"; o tubo vermelho engole outra ----------
  if (id === 'H1') { const u = clamp(0.62 + 0.38 * seg(f, 0, F.des1 - 10), 0, 1), landed = u >= 1;
    const p0 = chute(u), walk = landed ? smooth(seg(f, F.des1 - 10, F.des1 + 30)) : 0;
    card('k1', KIDS(0), p0[0] + 0.8 * walk, p0[2] + 0.4 * walk, alive(f, 11, { expr: landed ? 'eureka' : 'grin', look: 0.3, tilt: landed ? 0 : -8,
      arms: landed ? [{ a: 150 + 10 * Math.sin(t * 8), e: 20 }, { a: 150 - 10 * Math.sin(t * 8), e: 20, front: true }] : [{ a: 120, e: 20 }, { a: 120, e: 20, front: true }] }), { y: landed ? 0.02 : p0[1], s: 1.25 });
    if (f >= F.des1 - 4) { const k = pop(f, F.des1 - 4); fx('gift', p0[0] + 0.8 * walk + 0.75, 1.55 + 0.1 * Math.sin(t * 5), p0[2] + 0.4 * walk + 0.3, 0.42 * k, 'gf', giftFx, 0.1 * Math.sin(t * 4)); }
    if (f >= F.des1 - 2 && f < F.des1 + 14) fx('burst', p0[0] + 0.8 * walk + 0.6, 1.8, p0[2] + 0.4 * walk + 0.2, 1.1, `bu|${q(seg(f, F.des1 - 2, F.des1 + 14), 8)}`, (p) => burstFx(p, q(seg(f, F.des1 - 2, F.des1 + 14), 8)));
    if (f >= F.am1 - 2 && f < F.am1 + 16) { const k = seg(f, F.am1 - 2, F.am1 + 16); fx('spk', -2.4, 3.6, 1.4, 0.7 * Math.sin(Math.PI * k), `sp|${q(k, 8)}`, (p) => starFx(p, q(k, 8))); }
    // criança 2 no alto, entra no tubo em "ninguém"
    const d = 3.2 * easeIn(seg(f, F.ninguém - 4, F.ninguém + 14)), walk2 = smooth(seg(f, F.ninguém - 14, F.ninguém - 4));
    const p2 = d > 0 ? intoTube(d) : [lerp(0.4, PG.tubeA[0], walk2), PG.top, lerp(-3.2, PG.tubeA[2], walk2)];
    card('k2', KIDS(3), p2[0], p2[2], alive(f, 13, { expr: d > 0 ? 'shock' : 'nervous', look: 0.5, arms: [{ a: 140, e: 20 }, { a: 140, e: 20, front: true }] }), { y: d > 0 ? p2[1] : PG.top, s: 0.95 });
    if (f >= F.vol1 - 2) { const k = seg(f, F.vol1 - 2, F.vol1 + 26); fx('cap', PG.tubeA[0] + 0.3 * k, PG.tubeA[1] + 0.4 + 2.2 * Math.sin(Math.PI * Math.min(1, k * 1.2)) - 1.5 * k * k, PG.tubeA[2] + 0.8, 0.25, 'cap', capFx, 4 * k); }
    card('k3', KIDS(1), -0.6, -3.4, alive(f, 14, { expr: f >= F.ninguém + 4 ? 'shock' : 'nervous', look: 0.6, arms: [{ a: 20, e: 10 }, { a: f >= F.ninguém + 4 ? 140 : 20, e: 30, front: true }] }), { y: PG.top, s: 0.95 }); }
  // ---------- Q: fila na escada, placa 12 ANOS ----------
  if (id === 'Q') { [3, 5, 7, 9, 11].forEach((st, i) => { const step = 0.5 * Math.max(0, Math.sin(t * 4 + i));
      card('q' + i, KIDS(i), 0.05 * Math.sin(i), -4.7 - (11 - st) * 0.45 + 0.05, alive(f, 40 + i, { expr: ['nervous', 'smile', 'nervous', 'hopeful', 'think'][i], look: -0.4, legs: { l: step * 0.5, r: 0 },
        arms: [{ a: 12, e: 8 }, { a: 20 + 10 * Math.sin(t * 3 + i), e: 10, front: true }] }), { y: 0.25 + st * 0.5 + 0.08 + 0.04 * step, res: 'mid' }); });
    if (f >= F.doze - 4) fx('s12', 1.7, 2.0, -6.6, 0.75 * pop(f, F.doze - 4), 's12', (p) => signFx(p, '12 ANOS', '#c9373a'), 0.05 * Math.sin(t * 3)); }
  // ---------- A: o amigo desce pelo amarelo e volta sorrindo ----------
  if (id === 'A') { const u = smooth(seg(f, F.desceu, F.desceu + 26)), landed = f >= F.desceu + 26, p0 = u > 0 ? chute(u) : [-0.6, PG.top, -3.0];
    const st = smooth(seg(f, F.desceu + 26, F.desceu + 40));
    card('amigo', AMIGO, landed ? p0[0] - 0.3 * st : p0[0], landed ? p0[2] + 0.6 * st : p0[2], alive(f, 5, { expr: f >= F.vol2 ? 'grin' : u > 0 ? 'eureka' : 'hopeful', look: 0.2,
      arms: landed ? [{ a: 12, e: 8 }, { a: 14, e: 8, front: true }] : [{ a: 120, e: 20 }, { a: 120, e: 20, front: true }] }), { y: landed ? 0.02 : p0[1] });
    if (f >= F.desceu + 24 && f < F.desceu + 42) { const k = seg(f, F.desceu + 24, F.desceu + 42); fx('spk', -5.6, 1.9, 6.4, 0.6 * Math.sin(Math.PI * k), `sp|${q(k, 8)}`, (p) => starFx(p, q(k, 8))); }
    if (f < F.desceu + 10) card('k3', KIDS(1), 0.6, -3.4, alive(f, 14, { expr: 'nervous', look: -0.6 }), { y: PG.top, s: 0.95 }); else card('k3', KIDS(1), 0.6, -3.4, alive(f, 14, { expr: 'smile', look: -0.6, arms: [{ a: 20, e: 10 }, { a: 120, e: 30, front: true }] }), { y: PG.top, s: 0.95 }); }
  // ---------- R: ele não ri mais (balão "...") ----------
  if (id === 'R') {
    card('me', ME, HX - 0.7, -0.6, alive(f, 7, { expr: f >= F.riu - 6 ? 'laugh' : 'grin', look: 0.7, tilt: f >= F.riu - 6 ? 4 * Math.sin(t * 12) : 0, arms: [{ a: 30 + 30 * Math.sin(t * 6), e: 40 }, { a: 100 + 30 * Math.sin(t * 7), e: 50, front: true }] }));
    card('amigo', AMIGO, HX + 0.7, -0.6, { ...alive(f, 5, { look: 0 }), expr: 'deadpan', blink: false, arms: [{ a: 8, e: 4 }, { a: 8, e: 4, front: true }] }, { flip: true });
    if (f >= F.riu - 8) fx('haha', HX - 0.9, 2.05, -0.4, 0.32 * pop(f, F.riu - 8), 'hh', hahaFx, 0.05 * Math.sin(t * 6));
    if (f >= F.pia1 - 2) fx('dots', HX + 0.85, 2.0, -0.4, 0.32 * pop(f, F.pia1 - 2), 'dt', dotsFx, 0.03 * Math.sin(t * 2)); }
  // ---------- Fo: fios brilhando nas costas dele (quarto, noite) ----------
  if (id === 'Fo') { const k = smooth(seg(f, F.fio1 - 4, F.brilhando + 6)) * (0.8 + 0.2 * Math.sin(t * 9));
    card('amigo', AMIGO, RX + 0.4, -1.6, puppet(f, 5));
    strings('str', RX + 0.4, -1.6, 1.32, 1.6, k);
    card('me', ME, RX - 1.25, 0.4, alive(f, 7, { expr: f >= F.costas - 3 ? 'shock' : 'suspicious', look: 0.8, arms: [{ a: 20, e: 30 }, { a: f >= F.costas - 3 ? 120 : 40, e: 60, front: true }] })); }
  // ---------- M: todo amarelo era marionete do prefeito (rua cinza; sobe até a sacada) ----------
  if (id === 'M') { [-3.2, -1.6, 0, 1.6, 3.2].forEach((x, i) => { card('y' + i, YEL(i), SX + x, -0.6 - 0.4 * (i % 2), puppet(f, 1, { }), { res: 'mid' });
      strings('st' + i, SX + x, -0.6 - 0.4 * (i % 2), 2.0, 2.6, 0.7 + 0.15 * Math.sin(t * 8 + i)); });
    card('pref', PREFEITO, SX, -5.2, alive(f, 9, { expr: 'malicia', look: 0.2, arms: [{ a: 120 + 8 * Math.sin(t * 2.2), e: 40 }, { a: 120 - 8 * Math.sin(t * 2.2), e: 40, front: true }] }), { y: 5.15 });
    fx('bar', SX, 7.7, -5.0, 0.9, `br|${q(Math.sin(t * 2.2), 8)}`, (p) => barFx(p, q(Math.sin(t * 2.2), 8))); }
  // ---------- I: o desejo era só a isca (anzol com estrela sobre o amarelo) ----------
  if (id === 'I') { const gl = f >= F.isca - 2 ? seg(f, F.isca - 2, F.isca + 12) : 0, bob = 0.12 * Math.sin(t * 3);
    fx('hook', -7.5, 2.65 + bob, 2.0, 1.25, `hk|${q(gl, 8)}|${q(Math.sin(t * 6), 4)}`, (p) => hookFx(p, q(Math.sin(t * 6), 4), q(gl, 8)), 0.06 * Math.sin(t * 2));
    card('k1', KIDS(2), -8.2, 2.4, alive(f, 41, { expr: 'hopeful', look: 0.4, arms: [{ a: 160 + 8 * Math.sin(t * 7), e: 10 }, { a: 150, e: 20, front: true }] }), { y: 0.02 });
    card('k2', KIDS(4), -6.7, 2.2, alive(f, 42, { expr: 'hopeful', look: -0.4, arms: [{ a: 150, e: 20 }, { a: 160 + 8 * Math.sin(t * 6), e: 10, front: true }] }), { y: 0.02, flip: true }); }
  // ---------- V: na minha vez, escolhi o vermelho ----------
  if (id === 'V') { const d = 3.4 * easeIn(seg(f, F.ver2, F.ver2 + 14)), walk = smooth(seg(f, s.a, F.escolhi));
    const p2 = d > 0 ? intoTube(d) : [lerp(-0.4, PG.tubeA[0] - 0.4, walk), PG.top, lerp(-3.0, PG.tubeA[2] + 0.1, walk)];
    card('me', ME, p2[0], p2[2], alive(f, 7, { expr: f >= F.escolhi ? 'stubborn' : 'think', look: 0.6, arms: d > 0 ? [{ a: 160, e: 10 }, { a: 160, e: 10, front: true }] : [{ a: 12, e: 8 }, { a: f >= F.escolhi ? 95 : 20, e: 10, front: true }] }), { y: d > 0 ? p2[1] : PG.top });
    card('k3', KIDS(1), -0.9, -3.6, alive(f, 14, { expr: f >= F.ver2 ? 'shock' : 'nervous', look: 0.6, arms: [{ a: 20, e: 10 }, { a: f >= F.ver2 ? 140 : 20, e: 30, front: true }] }), { y: PG.top, s: 0.95 }); }
  // ---------- S: o filho do prefeito, de olheiras, entrega os fios ----------
  if (id === 'S') { const land = seg(f, s.a, s.a + 8), y = 3.6 * (1 - easeIn(land)) + (land >= 1 ? 0.12 * Math.max(0, Math.sin(Math.PI * seg(f, s.a + 8, s.a + 14))) : 0);
    const got = f >= F.deu + 6;
    card('me', ME, UX - 0.7, 0.75, alive(f, 7, { expr: land < 1 ? 'shock' : got ? 'amazed' : 'suspicious', look: 0.6, arms: got ? [{ a: 120, e: 30 }, { a: 125, e: 30, front: true }] : [{ a: 140, e: 20 }, { a: 140, e: 20, front: true }] }), { y });
    card('filho', FILHO, UX + 0.75, 0.25, alive(f, 15, { expr: f >= F.comandar - 4 ? 'relief' : 'tired', look: -0.6, tilt: -3, arms: got ? [{ a: 12, e: 8 }, { a: 40, e: 20, front: true }] : [{ a: 120, e: 30 }, { a: 125, e: 30, front: true }] }), { flip: true }); }
  // ---------- C: a cidade inteira nas mãos (maquete vista de cima; só fios e barra) ----------
  // ---------- T: a tesoura da mochila corta os fios ----------
  if (id === 'T') { const tk = pop(f, F.tesoura - 6), open = f < F.cortei ? 0.5 + 0.5 * Math.sin(t * 10) : 1 - smooth(seg(f, F.cortei - 1, F.cortei + 2)), ck = cutK(f);
    card('me', ME, UX - 0.65, 0.75, alive(f, 7, { expr: f >= F.cortei + 4 ? 'eureka' : f >= F.tesoura ? 'stubborn' : 'think', look: 0.4, arms: [{ a: 120, e: 30 }, { a: f >= F.mochila ? 100 : 125, e: 30, front: true }] }));
    if (f >= F.tesoura - 6) fx('sc', UX - 0.25, lerp(0.9, 1.55, smooth(seg(f, F.tesoura - 6, F.mochila))), 1.1, 0.55 * tk, `sc|${q(open, 6)}`, (p) => scissorsFx(p, q(open, 6)), lerp(1.2, 0.3, smooth(seg(f, F.tesoura - 6, F.mochila))));
    card('filho', FILHO, UX + 1.3, -1.6, alive(f, 15, { expr: ck > 0.2 ? 'amazed' : 'tired', look: -0.6, arms: [{ a: 12, e: 8 }, { a: ck > 0.2 ? 130 : 20, e: 30, front: true }] }), { flip: true, res: 'mid' }); }
  // ---------- W: a cidade acordou; o prefeito foi preso ----------
  if (id === 'W') { const wake = smooth(seg(f, F.acordou - 6, F.acordou + 6)), cheer = f >= F.acordou + 10;
    [-3.2, -1.6, 0, 1.6, 3.2].forEach((x, i) => { const z = -0.6 - 0.4 * (i % 2), sw = Math.sin(t * 6 + i * 1.7);
      if (wake < 0.05) card('y' + i, YEL(i), SX + x, z, puppet(f, 1), { res: 'mid' });
      else card('y' + i, YEL(i), SX + x, z, alive(f, 50 + i, { expr: cheer ? 'grin' : 'amazed', look: Math.sin(t * 3 + i), arms: cheer ? [{ a: 120 + 25 * sw, e: 30 }, { a: 125 - 25 * sw, e: 30, front: true }] : [{ a: 30, e: 20 }, { a: 40, e: 20, front: true }] }), { res: 'mid', y: cheer ? 0.05 * Math.abs(sw) : 0 });
      const drop = 6 * easeIn(seg(f, s.a, s.a + 18)); if (drop < 5.9) strings('st' + i, SX + x, z, 2.0 + 0.0, 3.6, 0.9, 1, -drop * 60); });
    const walk = smooth(seg(f, F.pre3 - 16, F.preso + 6));
    card('pref', { ...PREFEITO, hat: 'hair' }, SX + lerp(6.5, 2.0, walk), 1.4, alive(f, 9, { expr: 'pained', look: -0.5, legs: { l: 0.4 * Math.max(0, Math.sin(t * 7)) * (walk < 1), r: 0.4 * Math.max(0, -Math.sin(t * 7)) * (walk < 1) }, arms: [{ a: 20, e: 60 }, { a: 20, e: 60, front: true }] }), { flip: true });
    card('gd', K.GENDARME(0), SX + lerp(7.6, 3.1, walk), 1.2, alive(f, 24, { expr: 'stern', look: -0.5, legs: { l: 0.4 * Math.max(0, -Math.sin(t * 7)) * (walk < 1), r: 0.4 * Math.max(0, Math.sin(t * 7)) * (walk < 1) }, arms: [{ a: 8, e: 6 }, { a: 80, e: 20, front: true }] }), { flip: true });
    if (f >= F.preso - 3) fx('stamp', SX + 1.4, 3.2, 1.8, 0.55 * backOut(seg(f, F.preso - 3, F.preso + 6)), `pr|${q(backOut(seg(f, F.preso - 3, F.preso + 6)), 8)}`, (p) => stampFx(p, 'PRESO', 1), 0); }
  // ---------- J: a piada do poste, da grávida e do bambu ----------
  if (id === 'J') { const n = f >= F.bambu - 2 ? 3 : f >= F.grávida - 2 ? 2 : f >= F.poste - 2 ? 1 : 0;
    card('me', ME, HX - 0.65, -0.6, alive(f, 7, { expr: n >= 3 ? 'laugh' : 'grin', look: 0.7, tilt: 3 * Math.sin(t * 5), arms: [{ a: 40 + 40 * Math.sin(t * 5), e: 50 }, { a: 110 + 30 * Math.sin(t * 6), e: 50, front: true }] }));
    card('amigo', AMIGO, HX + 0.7, -0.6, alive(f, 5, { expr: 'neutral', look: -0.6, arms: [{ a: 8, e: 4 }, { a: 10, e: 6, front: true }] }), { flip: true });
    if (f >= F.pia2 - 4) fx('joke', HX - 0.3, 2.05, -0.3, 0.62 * pop(f, F.pia2 - 4), `jk|${n}`, (p) => jokeFx(p, n), 0.03 * Math.sin(t * 3)); }
  // ---------- O: ele revira os olhos: "essa é velha" ----------
  if (id === 'O') { const roll = f >= F.revirou - 2 && f < F.velha - 6;
    card('amigo', AMIGO, HX + 0.7, -0.6, alive(f, 5, { expr: roll ? 'eyeroll' : f >= F.velha - 6 ? 'confident' : 'neutral', look: -0.3, headTilt: roll ? -6 : 3, blink: roll ? false : undefined,
      arms: [{ a: 8, e: 4 }, { a: f >= F.velha - 6 ? 70 : 10, e: f >= F.velha - 6 ? 90 : 6, front: true }] }), { flip: true });
    card('me', ME, HX - 0.65, -0.6, alive(f, 7, { expr: f >= F.velha ? 'amazed' : 'grin', look: 0.7 })); }
  // ---------- Fi: finalmente, ele tinha voltado (os dois rindo) ----------
  if (id === 'Fi') { const sw = Math.sin(t * 10);
    card('me', ME, HX - 0.55, -0.6, alive(f, 7, { expr: 'laugh', look: 0.6, tilt: 4 * sw, arms: [{ a: 20, e: 30 }, { a: 60, e: 60, front: true }] }));
    card('amigo', AMIGO, HX + 0.55, -0.6, alive(f, 5, { expr: 'laugh', look: -0.6, tilt: -4 * sw, arms: [{ a: 60, e: 60 }, { a: 20, e: 30, front: true }] }), { flip: true });
    if (f >= F.voltado - 4) { const k = seg(f, F.voltado - 4, F.voltado + 16); fx('spk', HX, 2.1, -0.3, 0.6 * Math.sin(Math.PI * k), `sp|${q(k, 8)}`, (p) => starFx(p, q(k, 8))); } }
  // ---------- Z: CTA nos dois escorregadores (rima com o quadro 0), crianças sem fios ----------
  if (id === 'Z') { [0, 1].forEach((i) => { const u = ((t * 0.45) + i * 0.5) % 1, p0 = chute(Math.min(1, u * 1.15));
      card('z' + i, KIDS(i + 2), p0[0] + (u > 0.87 ? (u - 0.87) * 6 : 0), p0[2], alive(f, 60 + i, { expr: 'grin', look: 0.3, arms: [{ a: 130, e: 20 }, { a: 130, e: 20, front: true }] }), { y: u * 1.15 >= 1 ? 0.02 : p0[1], res: 'mid' }); });
    card('me', ME, -1.4, 5.0, alive(f, 7, { expr: 'grin', look: 0.4, arms: [{ a: 12, e: 8 }, { a: 100, e: 10, front: true }] }));
    card('amigo', AMIGO, 0.2, 4.8, alive(f, 5, { expr: 'smile', look: -0.4, arms: [{ a: 100, e: 10 }, { a: 12, e: 8, front: true }] }), { flip: true });
    if (f >= F.am4 - 4) fx('q1', -2.2, 4.6, 2.0, 0.55 * pop(f, F.am4 - 4), 'q', qmark, 0.06 * Math.sin(t * 4));
    if (f >= F.ver3 - 4) fx('q2', 2.2, 4.8, 2.4, 0.55 * pop(f, F.ver3 - 4), 'q', qmark, 0.06 * Math.sin(t * 4 + 1)); }
};
