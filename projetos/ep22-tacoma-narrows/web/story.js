// story.js — EP22 "Gertie Galopante" (Tacoma Narrows, 01/07–07/11/1940). História real.
// Virality: quadro 0 já em movimento (carro atravessando a ponte que sobe e desce, ponte ~50 % do quadro); "129 DIAS" em ~1,25 s.
// Rehook em V (~6 s: "caiu com um vento de uns sessenta"). Técnicas do CHECKLIST_VISUAL_RETENCAO: HUD (contador de dias, vento, escala,
// distância — hud.py), cor guiada pelo dado (céu azul → cinza; tomada do cachorro dessaturada), contagem regressiva ("RASGA EM 3, 2, 1"),
// brilho no objeto da palavra (pista em "torceu"), cena de analogia (bandeira no varal), whip pan casada (amarelo da faixa → amarelo da bandeira),
// documento em tela cheia (apólice), piada visual + callback (corretor embolsa; "129" volta com "ZERO"), número grande na palavra,
// final em laço (carro atravessando a ponte nova, rima com o quadro 0), virada de clima, plano aéreo.
// Tom: o cachorro Tubby é tratado com sobriedade (sem piada na tomada Dg).
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, mixLight, LIGHTS, WORLD, deckAt, placeCar, SPAN } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1211;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['ponte'], ['durou'], ['cento'], ['dias'], ['os'], ['operários'], ['gertie'], ['galopante'], ['caiu'], ['vento'], ['sessenta'], ['hora'], ['estreita'], ['doze'], ['largura'],
    ['quase'], ['comprimento'], ['o', 'o1'], ['balançou'], ['pista'], ['torceu'], ['como'], ['bandeira'], ['um', 'um1'], ['descia'], ['outro'], ['subia'], ['um', 'um2'], ['motorista'], ['tentou'],
    ['cachorro'], ['jogado'], ['chão'], ['rastejou'], ['quatrocentos'], ['margem'], ['o', 'o3'], ['cachorro', 'cachorro2'], ['tubby'], ['única'], ['morte'], ['pior'], ['corretor'], ['embolsado'],
    ['dinheiro'], ['seguros'], ['a', 'a4'], ['durou', 'durou2'], ['dias', 'dias2'], ['esse'], ['seguro'], ['zero'], ['você'], ['balança'], ['conta']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.os - 2], ['V', F.caiu - 2], ['A', F.estreita - 2], ['B1', F.o1 - 2], ['B2', F.como - 3], ['D', F.um1 - 2], ['M', F.um2 - 2], ['R', F.rastejou - 2],
    ['Dg', F.o3 - 2], ['I', F.pior - 2], ['C', F.a4 - 2], ['Z', F.você - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[0];
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1, QX = 300, OX = 500, CARX = -24, CARZ = -0.8;
const WORKER = K.NAVVY(0), WORKER2 = K.NAVVY(1);
const DRIVER = { jacket: '#5a4a3a', pants: '#3a3640', boots: '#1b1512', skin: K.SKINS[0], hat: 'bowler', hatCol: '#3a3030', collar: '#ffffff', tie: '#7a2430', hair: '#3a2a20' };
const BROKER = { ...K.BOSS, hair: '#2b211b', moustache: '#2b211b', hat: 'bowler', hatCol: '#1f222a', skin: K.SKINS[1] };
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

// ---------------- efeitos (desenhos 300×500) ----------------
const qmark = (p) => K.drawText(p, '?', 150, 300, 200, '#ffe27a', 'bold', 14);
const halo = (p, k) => { for (let i = 3; i >= 1; i--) p.ell(150, 300, 60 + 34 * i * k, 60 + 34 * i * k, `rgba(255,226,122,${0.16 * i})`, 0); };
const signFx = (p) => { p.poly([[10, 220], [290, 220], [290, 380], [10, 380]], '#f2c53a', 8); K.drawText(p, 'GERTIE', 150, 270, 52, '#241726', 'bold', 0); K.drawText(p, 'GALOPANTE', 150, 335, 44, '#241726', 'bold', 0); };
const sockFx = (p, w) => { p.stroke([[60, 480], [60, 160]], 8, '#6a6a6a'); const L = 200 * (0.4 + 0.6 * w);
  for (let i = 0; i < 5; i++) { const x0 = 64 + i * L / 5, x1 = x0 + L / 5, sw = 18 * Math.sin(i * 1.3 + w * 20) * w, h0 = 46 - i * 5, h1 = 41 - i * 5;
    p.poly([[x0, 175 - h0 / 2 + sw], [x1, 175 - h1 / 2 + sw], [x1, 175 + h1 / 2 + sw], [x0, 175 + h0 / 2 + sw]], i % 2 ? '#f4f4f2' : '#e86a2a', 4); } };
const hatFx = (p) => { p.ell(150, 330, 80, 18, '#3a3030', 6); p.poly([[95, 330], [105, 270], [195, 270], [205, 330]], '#3a3030', 6); p.stroke([[100, 318], [200, 318]], 8, '#7a2430'); };
const flagFx = (p, t, k) => { p.stroke([[20, 150], [280, 150]], 4, '#e8e4da'); const N = 10;
  for (let i = 0; i < N; i++) { const x0 = 40 + i * 22, x1 = x0 + 22, tw = k * Math.sin(t * 9 - i * 0.7), tw1 = k * Math.sin(t * 9 - (i + 1) * 0.7);
    const top0 = 156 + 60 * Math.max(0, tw) * (i / N), top1 = 156 + 60 * Math.max(0, tw1) * ((i + 1) / N), h0 = 220 * (1 - 0.8 * Math.abs(tw) * (i / N)), h1 = 220 * (1 - 0.8 * Math.abs(tw1) * ((i + 1) / N));
    p.poly([[x0, top0], [x1, top1], [x1, top1 + h1], [x0, top0 + h0]], tw > 0 ? '#f2c53a' : '#d8a820', 3);
    p.poly([[x0, top0 + h0 * 0.45], [x1, top1 + h1 * 0.45], [x1, top1 + h1 * 0.55], [x0, top0 + h0 * 0.55]], '#2a4a8a', 0); }
  for (const x of [50, 250]) p.poly([[x - 6, 145], [x + 6, 145], [x + 4, 175], [x - 4, 175]], '#c8a070', 3); };
const dogFx = (p, t) => { p.ell(150, 330, 70, 58, '#a8642a', 7); p.ell(150, 268, 56, 50, '#b87438', 7); // cocker de pelo caramelo
  for (const s of [-1, 1]) p.ell(150 + s * 52, 290, 22, 48, '#8a4a1a', 6); p.ell(150, 292, 22, 16, '#f0dcc0', 4); p.ell(150, 282, 9, 7, '#241726', 0);
  const bl = (Math.floor(t * 0.7) % 5 === 0) ? 2 : 9; for (const s of [-1, 1]) p.ell(150 + s * 20, 258, 7, bl, '#241726', 0); };
const policyFx = (p, stamp, k) => { p.poly([[20, 110], [280, 110], [280, 490], [20, 490]], '#f6f0de', 7); K.drawText(p, 'APÓLICE DE SEGURO', 150, 145, 22, '#241726', 'bold', 0);
  p.stroke([[34, 162], [266, 162]], 3, '#241726'); K.drawText(p, 'PONTE DE', 150, 200, 30, '#241726', 'bold', 0); K.drawText(p, 'TACOMA NARROWS', 150, 236, 26, '#241726', 'bold', 0);
  for (let i = 0; i < 6; i++) p.stroke([[40, 280 + i * 22], [260 - (i % 3) * 30, 280 + i * 22]], 3, '#c8c0ac');
  K.drawText(p, 'US$', 150, 430, 30, '#2a6a3a', 'bold', 0);
  if (stamp) { p.g.save(); p.g.translate(150, 330); p.g.rotate(-0.3); p.g.scale(k, k); p.poly([[-120, -40], [120, -40], [120, 40], [-120, 40]], 'rgba(0,0,0,0)', 0);
    p.g.strokeStyle = '#c9373a'; p.g.lineWidth = 10; p.g.strokeRect(-120, -40, 240, 80); K.drawText(p, 'NÃO PAGA', 0, 2, 50, '#c9373a', 'bold', 0); p.g.restore(); } };
const cashFx = (p) => { for (let i = 0; i < 3; i++) { p.poly([[60 + i * 8, 250 + i * 14], [240 + i * 8, 250 + i * 14], [240 + i * 8, 330 + i * 14], [60 + i * 8, 330 + i * 14]], '#7ab07a', 5);
  K.drawText(p, '$', 150 + i * 8, 292 + i * 14, 50, '#2a5a2a', 'bold', 0); } };
const streakFx = (p, k) => { for (let i = 0; i < 5; i++) { const y = 200 + i * 40; p.stroke([[150 - 130 * k, y], [150 + 130 * k, y + 6]], 14 - i * 2, `rgba(255,226,122,${0.55 - i * 0.08})`); } };

// ---------------- câmeras ----------------
const drvX = (f) => lerp(CARX + 1.6, CARX - 22, smooth(seg(f, F.rastejou - 4, F.margem + 6)));
const carH1 = (f) => lerp(-56, -26, seg(f, 0, F.os));
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b, t = T(f);
  switch (s.id) {
    case 'H1': { const cx = carH1(f), d = deckAt(cx - 4.5, t, { gallop: 1 }); return camFromKeys([k(0, [cx - 5.2, 2.3 + d.y, 0.1], [cx + 30, 1.0, -0.4], 50, -4), k(E, [cx - 5.4, 2.6 + d.y, 0.2], [cx + 30, 1.8, -0.2], 50, 3)], f,
      { kicks: [[F.durou, 0.5], [F.dias, 0.7]] }); }
    case 'H2': return camFromKeys([k(s.a, [-71.5, 1.7, 0.5], [-40, 2.8, 0], 50), k(E, [-70.5, 1.7, 0.4], [-40, 3.0, 0], 46)], f, { kicks: [[F.gertie, 0.5], [F.galopante, 0.6]] });
    case 'V': return camFromKeys([k(s.a, [-112, 1.4, 4.0], [-104, 2.4, -1.0], 50), k(F.sessenta - 4, [-111.5, 1.4, 3.4], [-104, 2.6, -1.0], 46), k(E, [-114, 2.2, 6.0], [-60, 6, -2], 52, -3)], f,
      { kicks: [[F.caiu, 0.8], [F.vento, 0.5], [F.sessenta, 0.6]] });
    case 'A': return camFromKeys([k(s.a, [-30, 18, 34], [-2, -1, 0], 54, -6), k(E, [-22, 14, 28], [4, 0, 0], 50, 4, 'smooth')], f, { kicks: [[F.doze, 0.4], [F.comprimento, 0.4]] });
    case 'B1': { const c = camFromKeys([k(s.a, [30, 1.0, 0.4], [6, 1.0, 0], 48), k(F.torceu - 2, [27, 0.9, 0.3], [6, 0.9, 0], 46), k(E, [25.5, 0.9, 0.3], [6, 1.0, 0], 44)], f,
      { kicks: [[F.balançou, 0.5], [F.torceu, 0.9]] });
      const w = easeIn(seg(f, E - 6, E)); c.look = [c.look[0], c.look[1], c.look[2] - 30 * w]; c.roll += 12 * w; return c; } // whip pan: casa com a entrada do varal
    case 'B2': { const c = camFromKeys([k(s.a, [QX + 0.2, 1.7, 3.2], [QX, 2.0, -1.5], 46), k(E, [QX + 0.1, 1.9, 2.3], [QX, 2.1, -1.5], 40)], f, { kicks: [[F.bandeira, 0.5]] });
      const w = 1 - easeOut(seg(f, s.a, s.a + 6)); c.look = [c.look[0] + 4 * w, c.look[1], c.look[2]]; c.roll -= 12 * w; return c; }
    case 'D': return camFromKeys([k(s.a, [12, 0.75, 0.0], [44, 1.6, 0], 54, 0), k(E, [14, 0.7, 0.0], [44, 1.5, 0], 50, 0)], f, { kicks: [[F.descia, 0.9], [F.subia, 0.9]] });
    case 'M': return camFromKeys([k(s.a, [CARX + 2.9, 1.6, 5.0], [CARX + 2.3, 1.0, 0.0], 50), k(F.jogado - 3, [CARX + 3.0, 1.5, 4.5], [CARX + 2.6, 0.9, 0.2], 46), k(E, [CARX + 3.6, 1.3, 4.2], [CARX + 3.2, 0.4, 0.3], 46, -4)], f,
      { kicks: [[F.cachorro, 0.4], [F.jogado, 1.0], [F.chão, 0.7]] });
    case 'R': { const x = drvX(f); return camFromKeys([k(s.a, [x + 4.5, 4.2, 6.5], [x, 0.2, 0.3], 46), k(E, [x + 5.5, 6.5, 8.5], [x - 1, 0.2, 0.3], 50)], f, { kicks: [[F.quatrocentos, 0.4]] }); }
    case 'Dg': return camFromKeys([k(s.a, [CARX + 2.0, 1.7, -4.4], [CARX - 0.1, 1.2, -1.3], 38), k(E, [CARX + 1.4, 1.55, -3.6], [CARX - 0.1, 1.2, -1.3], 32)], f, {});
    case 'I': return camFromKeys([k(s.a, [OX + 0.3, 1.7, 2.8], [OX, 1.5, -1.4], 48), k(F.embolsado - 3, [OX + 0.2, 1.65, 2.0], [OX, 1.5, -1.4], 44), k(E, [OX + 0.6, 1.6, 1.6], [OX + 0.3, 1.3, -1.2], 40)], f,
      { kicks: [[F.corretor, 0.4], [F.embolsado, 0.7], [F.seguros, 0.5]] });
    case 'C': return camFromKeys([k(s.a, [78, 9, 20], [0, -3, 0], 46, 3), k(E, [74, 7.5, 17], [0, -7, 0], 44, -2)], f, { kicks: [[F.durou2, 0.4], [F.zero, 1.0]] });
    default: { const cx = lerp(-56, -26, seg(f, s.a, FRAMES)); return camFromKeys([k(s.a, [cx - 5.2, 2.3, 0.1], [cx + 30, 1.2, -0.4], 50, -2), k(FRAMES + 5, [cx - 5.4, 2.6, 0.2], [cx + 30, 1.6, -0.2], 50, 1)], f,
      { kicks: [[F.você, 0.4], [F.conta, 0.4]] }); }
  }
};
const LIGHT = { H1: 'day', H2: 'day', V: 'storm', A: 'storm', B1: 'storm', B2: 'storm', D: 'storm', M: 'storm', R: 'storm', Dg: 'sober', I: 'office', C: 'storm', Z: 'calm' };
const CENTER = { H1: [-60, 0], H2: [-60, 0], V: [-100, 0], A: [0, 0], B1: [15, 0], B2: [QX, 0], D: [20, 0], M: [CARX, 0], R: [CARX - 10, 0], Dg: [CARX, 0], I: [OX, 0], C: [0, 0], Z: [-60, 0] };
const DOF = { H1: 3, H2: 4, V: 4, A: 0, B1: 3, B2: 6, D: 2, M: 5, R: 1, Dg: 6, I: 6, C: 0, Z: 3 };
const bridgeState = (f, id) => {
  if (id === 'H1' || id === 'H2') return { gallop: 1 };
  if (id === 'V') return { gallop: 1, twist: 0.25 * seg(f, F.caiu, F.hora) };
  if (id === 'A') return { gallop: 0.5, twist: 0.45 };
  if (id === 'B1') return { gallop: 0.3 * (1 - seg(f, F.balançou, F.torceu)), twist: 0.35 + 0.75 * smooth(seg(f, F.torceu - 4, F.torceu + 8)) };
  if (id === 'D') return { twist: 1.3 };
  if (id === 'M' || id === 'R') return { twist: 1.1 };
  if (id === 'Dg') return { twist: 1.0 };
  if (id === 'C') return { twist: 0.9 * (1 - seg(f, F.a4, F.zero)), fall: smooth(seg(f, F.a4 - 4, F.zero + 6)) };
  if (id === 'Z') return { y1950: true };
  return {};
};

export const SHUTTER = 0.5;
export const MB = (f) => {
  const s = shotAt(f); if (!s) return 1;
  const a = camFor(Math.max(s.a, f - 0.5), s), b = camFor(Math.min(s.b - 1, f + 0.5), s);
  const dl = Math.hypot(a.look[0] - b.look[0], a.look[1] - b.look[1], a.look[2] - b.look[2]) / Math.max(1, Math.hypot(a.look[0] - a.pos[0], a.look[1] - a.pos[1], a.look[2] - a.pos[2]));
  const dp = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]), dr = Math.abs(a.roll - b.roll);
  let n = 3 + 300 * dl + 25 * dp + 2.5 * dr;
  if (['H1', 'D', 'C', 'M', 'Z'].includes(s.id)) n = Math.max(n, 6);
  return clamp(Math.round(n), 3, 16);
};

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id, st = bridgeState(f, id);
  worldAt(f, { t, ...st });
  // carro: atravessando (H1/Z), parado no vão (M→Dg), sumido no resto
  if (id === 'H1') placeCar(carH1(f), CARZ, t, st, '#3a2a2a');
  else if (id === 'Z') placeCar(lerp(-56, -26, seg(f, s.a, FRAMES)), CARZ, t, st, '#2a4a6a');
  else if (['M', 'R', 'Dg', 'D', 'B1'].includes(id)) placeCar(CARX, CARZ, t, st, '#3a2a2a');
  else WORLD.car.visible = false;
  const L = id === 'V' ? mixLight(LIGHTS.day, LIGHTS.storm, smooth(seg(f, F.caiu, F.hora + 6))) : LIGHTS[LIGHT[id]];
  applyLight(L, CENTER[id]);
  const c = camFor(f, s);
  if (id === 'D') { const d = deckAt(c.pos[0], t, st); c.pos[1] += d.y; c.roll += THREE.MathUtils.radToDeg(d.roll) * 0.6; }
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 5; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = id === 'B2' ? 0.25 * Math.max(0, 1 - (f - s.a) / 4) : id === 'C' ? 0.4 * Math.max(0, 1 - Math.abs(f - F.zero) / 5) : 0;
  post.vignette = id === 'Dg' ? 0.38 : 0.22;
  beginCards(); cast(f, s, t, st); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const onDeck = (x, z, t, st) => { const d = deckAt(x, t, st); return { y: d.y - z * Math.sin(d.roll), roll: d.roll }; };
const cast = (f, s, t, st) => {
  const id = s.id;
  // ---------- H2: os operários a chamavam de Gertie Galopante ----------
  if (id === 'H2') { const g = f >= F.gertie - 3;
    card('wk1', WORKER, -67.2, 0.95, alive(f, 4, { expr: g ? 'grin' : 'smile', look: 0.5, arms: [{ a: 8, e: 6 }, { a: 120 + 8 * Math.sin(t * 3), e: 8, front: true }] }));
    card('wk2', WORKER2, -66.4, -0.7, alive(f, 7, { expr: g ? 'grin' : 'neutral', look: 0.3, tilt: 4 * Math.sin(t * 2.4), arms: [{ a: 8, e: 6 }, { a: 60, e: 40, front: true }] }), { flip: true });
    if (g) fx('sign', -64.0, 3.3, 0.1, 0.36 * pop(f, F.gertie - 3), 'sign', signFx, 0.05 * Math.sin(t * 2.4)); }
  // ---------- V: caiu com um vento de uns 60 km/h (o chapéu voa) ----------
  if (id === 'V') { const w = smooth(seg(f, F.caiu, F.hora)), gone = f >= F.vento - 2;
    card('drv', gone ? { ...DRIVER, hat: 'hair' } : DRIVER, -106.0, -0.6, alive(f, 9, { expr: gone ? 'shock' : 'neutral', look: 0.4, tilt: 6 * w, arms: gone ? [{ a: 8, e: 6 }, { a: 160, e: 30, front: true }] : [{ a: 8, e: 6 }, { a: 20, e: 20, front: true }] }),
      { flip: false });
    fx('sock', -104.4, 2.4, -1.0, 0.55, `so|${q(w, 10)}|${q(t, 8)}`, (p) => sockFx(p, Math.max(0.15, q(w, 10)) + 0.0 * q(t, 8)));
    if (gone) { const u = seg(f, F.vento - 2, F.vento + 40); fx('hat', -106 + 9 * u, 2.1 + 2.5 * Math.sin(u * 3), -0.6 - 1.5 * u, 0.16, 'hat', hatFx, 4 * u); } }
  // ---------- B1: torceu — a pista brilha ----------
  if (id === 'B1' && f >= F.torceu - 3) { const k = seg(f, F.torceu - 3, F.torceu + 6); fx('glow', 14, 1.4, 0.0, 0.8 * (1 - 0.3 * seg(f, F.torceu + 6, F.como)), `gl|${q(k, 6)}`, (p) => streakFx(p, q(k, 6))); }
  // ---------- B2: como numa bandeira ----------
  if (id === 'B2') fx('flag', QX, 2.3, -1.5, 0.95, `fl|${q(t, 15)}|${q(seg(f, s.a, F.bandeira + 10), 6)}`, (p) => flagFx(p, q(t, 15), 0.4 + 0.6 * q(seg(f, s.a, F.bandeira + 10), 6)));
  // ---------- D: um lado descia, o outro subia (sem gente na pista: só o carro ao fundo) ----------
  // ---------- M: o motorista tenta voltar pelo cachorro e é jogado no chão ----------
  if (id === 'M') { const thrown = easeOut(seg(f, F.jogado - 2, F.chão + 4)), x = CARX + 1.8 + 0.6 * seg(f, s.a, F.jogado), z = 0.6, d = onDeck(x, z, t, st);
    card('drv', DRIVER, x, z, alive(f, 9, { expr: thrown > 0.1 ? 'pained' : 'nervous', look: -0.6, legs: thrown > 0.1 ? { crouch: 0.5 } : { l: 0.4 * Math.max(0, Math.sin(t * 7)), r: 0.4 * Math.max(0, -Math.sin(t * 7)) },
      arms: thrown > 0.1 ? [{ a: 120, e: 30 }, { a: 120, e: 30, front: true }] : [{ a: 8, e: 6 }, { a: 90, e: 10, front: true }] }), { y: d.y + 0.22 * thrown, roll: d.roll * 0.8 - 1.35 * thrown, flip: true });
    if (f >= F.cachorro - 3 && f < F.jogado) fx('q', CARX + 0.6, 2.5, -0.4, 0.22 * pop(f, F.cachorro - 3) * (1 - seg(f, F.jogado - 6, F.jogado)), 'q', qmark); }
  // ---------- R: rastejou mais de 400 m até a margem ----------
  if (id === 'R') { const x = drvX(f), z = 0.6, d = onDeck(x, z, t, st);
    card('drv', DRIVER, x, z, alive(f, 9, { expr: 'pained', look: -0.8, legs: { crouch: 0.6 }, arms: [{ a: 140 + 20 * Math.sin(t * 6), e: 30 }, { a: 140 - 20 * Math.sin(t * 6), e: 30, front: true }] }),
      { y: d.y + 0.22, roll: d.roll * 0.8 - 1.45, s: 1.0 }); }
  // ---------- Dg: o cachorro, Tubby, foi a única morte (sóbrio) ----------
  if (id === 'Dg') { WORLD.car.updateMatrixWorld(true); const w = WORLD.car.localToWorld(new THREE.Vector3(-0.15, 1.0, -0.66)), d = deckAt(CARX, t, st);
    fx('dog', w.x, w.y + 0.06, w.z, 0.24, `dg|${q(t, 4)}`, (p) => dogFx(p, q(t, 4)), d.roll * 0.9); }
  // ---------- I: o corretor tinha embolsado o dinheiro de um dos seguros ----------
  if (id === 'I') { const pk = smooth(seg(f, F.embolsado - 4, F.dinheiro + 4));
    card('brk', BROKER, OX - 0.45, -1.9, alive(f, 13, { expr: f >= F.embolsado - 4 ? 'grin' : 'smile', look: 0.5, arms: [{ a: 8, e: 6 }, { a: lerp(70, 20, pk), e: lerp(40, 100, pk), front: true }] }));
    fx('pol', OX + 0.45, 1.55, -0.7, 0.42, `po|${f >= F.seguros - 2 ? 1 : 0}|${q(seg(f, F.seguros - 2, F.seguros + 6), 6)}`, (p) => policyFx(p, f >= F.seguros - 2, backOut(q(seg(f, F.seguros - 2, F.seguros + 6), 6))), 0.03 * Math.sin(t * 2));
    if (f >= F.embolsado - 6) fx('cash', OX - 0.55 + 0.1 * pk, lerp(1.45, 0.95, pk), -1.6, 0.14 * pop(f, F.embolsado - 6) * (1 - 0.6 * pk), 'cash', cashFx, 0.2 * Math.sin(t * 3)); }
  // ---------- C: a ponte durou 129 dias; esse seguro, zero (a apólice cai junto) ----------
  if (id === 'C') { const u = seg(f, F.esse - 6, F.zero + 20); fx('pol', 44, 5 - 24 * u * u, 9.0, 2.0, 'po|1|1', (p) => policyFx(p, true, 1), 0.6 * Math.sin(t * 2) + 2.5 * u); }
  // ---------- Z: CTA sobre a ponte nova de 1950 ----------
  if (id === 'Z' && f >= F.balança - 3) fx('q', -18, 4.0, -0.4, 0.8 * pop(f, F.balança - 3), 'q', qmark, 0.06 * Math.sin(t * 4));
};
