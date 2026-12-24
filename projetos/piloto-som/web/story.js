// story.js — EP25 "O roubo do xarope de bordo" (Quebec, 2011–2012). História real.
// Virality: quadro 0 já em movimento (ladrão rola um barril enorme até a lente; o caminhão carregado arranca atrás), manchete "XAROPE ROUBADO"
// palavra por palavra a ~1,3 s, carimbo "3.000 TONELADAS" em "toneladas". Rehook = o truque da água (~8,6 s).
// Técnicas do CHECKLIST_VISUAL_RETENCAO: carimbo/manchete na palavra (câmera ✗, alarme ✗, DIET, VAZIO, 8 ANOS), cor guiada pelo dado
// (barris brancos viram azul-água conforme o contador sobe), HUD contínuo (ANO 2011 → JULHO 2012, 9.571 barris, 17 presos), plano aéreo do galpão,
// zoom de reação (piscadela no "diet", susto no "vazio"), final em laço (bate no barril de novo, rima com o quadro 0).
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, mixLight, LIGHTS, WORLD, BARREL } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';
import { cameraPlano, boneco, adereco } from './camera_plano.js';

export let FRAMES = 1221;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [], PLANO = null;
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['roubaram'], ['toneladas'], ['xarope', 'x1'], ['bordo'], ['era'], ['reserva'], ['quebec'], ['ficava'], ['galpão', 'g1'], ['câmera'], ['alarme'], ['ladrões'], ['levavam'],
    ['barris', 'b1'], ['tiravam'], ['xarope', 'x2'], ['enchiam'], ['água'], ['xarope', 'x3'], ['diet'], ['aí'], ['devolviam'], ['galpão', 'g2'], ['conferia'], ['vez'], ['ano'], ['em'], ['julho'], ['doze'],
    ['inspetor'], ['subiu'], ['barril', 'br1'], ['quase', 'q1'], ['caiu'], ['estava'], ['vazio', 'v1'], ['faltavam'], ['quase', 'q2'], ['dez'], ['barris', 'b2'], ['dezoito'], ['milhões', 'm1'], ['dólares'],
    ['canadenses'], ['polícia', 'p1'], ['prendeu'], ['dezessete'], ['pessoas'], ['chefe'], ['pegou'], ['oito'], ['anos'], ['cadeia'], ['multa'], ['milhões', 'm2'], ['doce'], ['vitória'], ['polícia', 'p2'],
    ['você'], ['notaria'], ['barril', 'br2'], ['vazio', 'v2'], ['conta']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['R', F.era - 2], ['G', F.ficava - 2], ['W', F.ladrões - 7], ['D', F.x3 - 2], ['Bk', F.aí - 2], ['I', F.em - 2], ['V', F.estava - 2], ['N', F.faltavam - 2],
    ['Pc', F.p1 - 5], ['J', F.chefe - 5], ['Dv', F.doce - 2], ['Z', F.você - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
  PLANO = await ligarCamera(); window.CAMERA_PLANO = PLANO;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[0];
export const shotId = (f) => (PLANO ? `${shotAt(f).id}|${PLANO.quadro(f).i}` : shotAt(f).id);
const T = (f) => f / 30, LA = -2.1;
const YX = 0, HX = 300, CX = 500, JX = 700, DX = 900;
const THIEF = (v) => ({ jacket: ['#2b2f3a', '#3a3440', '#33402f'][v % 3], pants: '#2b2730', boots: '#1b1512', skin: K.SKINS[(v + 1) % 4], hat: 'cap', cap: ['#1b1d24', '#5a2a2a', '#2a3a4a'][v % 3],
  moustache: v % 3 === 1 ? '#3a2a20' : null, belt: '#1b1512' });
const BOSSX = { ...THIEF(0), hat: 'hair', hair: '#3a2a20', moustache: '#3a2a20', jacket: '#4a3a30', build: 'stout' };
const INSP = { jacket: '#e8742a', pants: '#3a4a5a', boots: '#3a2a1c', skin: K.SKINS[0], hat: 'helmet', hatCol: '#f2c53a', glasses: true, belt: '#3a3e44', collar: '#f2c53a' };
const COP = (v) => ({ jacket: '#2f4a3a', pants: '#1f2a2a', boots: '#1b1512', skin: K.SKINS[(v + 2) % 4], hat: 'peaked', hatCol: '#1f2a2a', hatBand: '#e8c45a', belt: '#1b1512', buttons2: '#e8c45a',
  moustache: v % 2 ? '#2b211b' : null });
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
const walkL = (t, sp = 9, k = 0.45) => ({ l: k * Math.max(0, Math.sin(t * sp)), r: k * Math.max(0, -Math.sin(t * sp)) });

// ---------------- efeitos (desenhos 300×500) ----------------
const qmark = (p) => K.drawText(p, '?', 150, 300, 200, '#ffe27a', 'bold', 14);
const bigFx = (p, s, col = '#ffe27a', size = 130) => K.drawText(p, s, 150, 300, size, col, 'bold', 14);
const stampFx = (p, a, b, k = 1, col = '#c9373a') => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.22); p.g.scale(k, k); p.g.fillStyle = 'rgba(246,240,222,0.88)'; p.g.fillRect(-140, -70, 280, 140);
  p.g.strokeStyle = col; p.g.lineWidth = 10; p.g.strokeRect(-140, -70, 280, 140); if (b) { K.drawText(p, a, 0, -22, 50, col, 'bold', 0); K.drawText(p, b, 0, 34, 50, col, 'bold', 0); } else K.drawText(p, a, 0, 8, 62, col, 'bold', 0); p.g.restore(); };
const xMark = (p, k) => { const c = [150, 300], r = 110 * k; p.stroke([[c[0] - r, c[1] - r], [c[0] + r, c[1] + r]], 26, '#c9373a'); p.stroke([[c[0] + r, c[1] - r], [c[0] - r, c[1] + r]], 26, '#c9373a'); };
const camIcon = (p, k) => { p.poly([[70, 250], [200, 250], [200, 340], [70, 340]], '#3a3e44', 6); p.poly([[200, 270], [250, 245], [250, 345], [200, 320]], '#3a3e44', 6); p.ell(100, 230, 22, 22, '#c9373a', 5); if (k > 0) xMark(p, k); };
const bellIcon = (p, k) => { p.poly([[95, 340], [110, 230], [150, 205], [190, 230], [205, 340]], '#e8b53a', 6); p.stroke([[80, 345], [220, 345]], 12, '#e8b53a'); p.ell(150, 365, 16, 16, '#e8b53a', 5);
  if (k > 0) xMark(p, k); };
const streamFx = (p, t, col, len = 1) => { const pts = []; for (let i = 0; i <= 12; i++) { const y = 40 + 420 * len * i / 12; pts.push([150 + 10 * Math.sin(t * 14 + i * 0.9) * (i / 12), y]); } p.stroke(pts, 30, col);
  for (let i = 0; i < 4; i++) p.ell(150 + 40 * Math.sin(t * 9 + i * 2), 40 + 420 * len + 6 - 18 * ((t * 3 + i * 0.25) % 1), 9, 9, col, 0); };
const dietFx = (p) => { p.poly([[30, 230], [270, 230], [270, 370], [30, 370]], '#f6f0de', 7); K.drawText(p, 'DIET', 150, 302, 96, '#2a8a4a', 'bold', 0); K.drawText(p, '0 AÇÚCAR', 150, 352, 26, '#2a8a4a', 'bold', 0); };
const calFx = (p) => { p.poly([[40, 150], [260, 150], [260, 430], [40, 430]], '#f6f0de', 7); p.poly([[40, 150], [260, 150], [260, 215], [40, 215]], '#c9373a', 7);
  K.drawText(p, 'INSPEÇÃO', 150, 192, 30, '#f6f0de', 'bold', 0); K.drawText(p, '1x', 150, 300, 110, '#241726', 'bold', 0); K.drawText(p, 'POR ANO', 150, 390, 40, '#241726', 'bold', 0);
  for (const x of [80, 220]) p.ell(x, 150, 10, 16, '#3a3e44', 4); };
const tocFx = (p, k) => { K.drawText(p, 'TOC', 150, 220, 90, '#ffffff', 'bold', 12); if (k > 0.5) K.drawText(p, 'TOC', 150, 340, 90, '#ffffff', 'bold', 12); };
const moneyFx = (p) => { for (let i = 0; i < 3; i++) { p.poly([[40 + i * 10, 240 + i * 22], [260 + i * 10, 240 + i * 22], [260 + i * 10, 340 + i * 22], [40 + i * 10, 340 + i * 22]], '#c8a8d8', 5);
  K.drawText(p, 'C$', 150 + i * 10, 292 + i * 22, 50, '#5a2a6a', 'bold', 0); } };
const barrelFx = (p, a) => { p.g.save(); p.g.translate(150, 330); p.g.rotate(0.22 + 0.06 * Math.sin(a * 2)); p.poly([[-72, -120], [72, -120], [78, 0], [72, 120], [-72, 120], [-78, 0]], '#eef0f2', 7);
  p.ell(0, -120, 72, 20, '#dfe3e6', 6); for (const y of [-50, 50]) p.stroke([[-76, y], [-30, y + 10], [30, y + 10], [76, y]], 6, '#a8b0b8'); p.g.restore(); };
const sirenFx = (p, t) => { const on = Math.floor(t * 6) % 2; p.ell(105, 300, 46, 46, on ? '#ff4040' : '#5a1a1a', 6); p.ell(195, 300, 46, 46, on ? '#1a2a5a' : '#4a8aff', 6); };
const jugFx = (p) => { p.poly([[110, 180], [190, 180], [205, 360], [95, 360]], '#a8561a', 7); p.poly([[120, 150], [180, 150], [180, 182], [120, 182]], '#e8dcc0', 6);
  K.drawText(p, 'BORDO', 150, 290, 26, '#f6e6b0', 'bold', 0); };
const leafFx = (p, t) => { const a = 0.3 * Math.sin(t * 3); p.g.save(); p.g.translate(150, 300); p.g.rotate(a); const R = 110, pts = [];
  for (let i = 0; i < 22; i++) { const th = -Math.PI / 2 + i / 22 * Math.PI * 2, r = R * (0.62 + 0.38 * Math.abs(Math.cos(th * 2.5))); pts.push([Math.cos(th) * r, Math.sin(th) * r]); }
  p.poly(pts, '#c9373a', 7); p.stroke([[0, 0], [0, 140]], 9, '#7a2430'); p.g.restore(); };


// ---------------- câmera por intenção (opt-in): onde está cada assunto, com as mesmas contas do elenco ----------------
const no = (id, fn) => (t) => { const f = Math.min(FRAMES - 1, Math.max(0, t * 30)), s = shotAt(f); return [].concat(id).includes(s.id) ? fn(f, s) : null; };
const corpo = (nome, id, onde) => Object.fromEntries(['inteiro', 'busto', 'rosto'].map((k) => [k === 'inteiro' ? nome : `${nome}_${k}`, no(id, (f, s) => boneco(...onde(f, s))[k])]));
const caixaDe = (id, a, b) => no(id, () => ({ min: a, max: b })), fxDe = (id, ...m) => no(id, () => adereco(...m)), TOPO = 3 * (BARREL.H + 0.12) + 0.12;
const assuntosDaHistoria = () => ({
  ...corpo('ladrao0', 'H1', (f, s) => [YX + lerp(-0.25, 0.25, seg(f, 0, s.b)) - 0.55, -0.15]), ...corpo('ladrao1', 'H1', (f, s) => [YX - 1.8 + 2.2 * seg(f, 0, s.b), -2.6]),
  barril: no('H1', (f, s) => { const x = YX + lerp(-0.25, 0.25, seg(f, 0, s.b)); return { min: [x - 0.56, 0, 0], max: [x + 0.3, 0.98, 0.62] }; }), carimbo: fxDe('H1', YX + 0.55, 1.45, 1.0, 0.5, 310, 200),
  caminhao: no(['H1', 'R'], (f, s) => { const x = s.id === 'H1' ? lerp(-3.5, 10, easeIn(seg(f, 10, s.b + 20))) : lerp(-12, -2, seg(f, s.a, s.b)); return { min: [x - 2.9, 0, -7.65], max: [x + 3.4, 3.1, -5.35] }; }),
  placa: caixaDe('R', [-2, 6.05, -8.9], [8, 7.55, -8.86]), folha: fxDe('R', YX - 2.4, 6.6, -8.4, 1.8, 220, 230),
  ...corpo('intruso0', 'G', (f, s) => [HX + lerp(-6.6, -3.6, seg(f, s.a, s.b)), -3.6]), ...corpo('intruso1', 'G', (f, s) => [HX + lerp(-6.6, -3.6, seg(f, s.a, s.b)) + 0.9, -4.0]),
  sem_camera: fxDe('G', HX - 6, 4.4, -17.2, 1.6, 250, 250), sem_alarme: fxDe('G', HX - 2.6, 4.4, -17.2, 1.6, 250, 250),
  ...corpo('xaropeiro', 'W', () => [CX - 0.6, -0.25]), ...corpo('aguadeiro', 'W', () => [CX + 0.9, -0.25]), barril_cabana: caixaDe(['W', 'D'], [CX - 0.04, 0, -0.89], [CX + 0.54, 0.88, -0.31]),
  xarope: no('W', () => ({ min: [CX - 0.75, 0, -0.35], max: [CX - 0.05, 1.3, 0.1] })), agua: no('W', () => ({ min: [CX + 0.1, 0.85, -0.35], max: [CX + 0.65, 1.95, -0.25] })), h2o: fxDe('W', CX + 0.9, 2.2, -0.2, 0.4, 290, 130),
  ...corpo('piscador', 'D', () => [CX + 0.9, -0.45]), diet: fxDe('D', CX + 0.35, 0.95, -0.25, 0.3, 280, 170),
  ...[0, 1, 2].reduce((o, i) => ({ ...o, ...corpo('rolador' + i, 'Bk', (f, s) => [HX + lerp(-7.6 + i * 1.7, -4.4 + i * 1.7, seg(f, s.a, s.b)) - 0.55, -2.6 - 0.3 * i]),
    ['barril' + i]: no('Bk', (f, s) => adereco(HX + lerp(-7.6 + i * 1.7, -4.4 + i * 1.7, seg(f, s.a, s.b)), 0.62 - 30 * 0.0045 * 0.75, -2.5 - 0.3 * i, 0.75, 230, 290)) }), {}), calendario: fxDe('Bk', HX - 3.6, 2.4, -1.0, 0.55, 230, 300),
  ...corpo('inspetor', ['I', 'V'], (f, s) => [HX - 0.05, -1.25, s.id === 'V' ? TOPO : lerp(0, TOPO, smooth(seg(f, F.subiu - 2, F.br1 + 12)))]), pilha: caixaDe(['I', 'V'], [HX - 1, 0, -1.95], [HX + 1, TOPO - 0.12, -1.25]), topo_da_pilha: caixaDe(['I', 'V'], [HX - 0.95, TOPO - 0.9, -1.9], [HX + 0.95, TOPO, -1.3]),
  toc: fxDe('V', HX + 0.55, TOPO + 1.42, -1.0, 0.32, 230, 150), vazio: fxDe('V', HX + 0.1, TOPO + 0.9, -0.6, 0.5, 300, 200),
  estoque: caixaDe('N', [HX - 12.9, 0, -16.3], [HX + 4.2, 2.1, -8.7]), valor: fxDe('N', HX - 0.5, 1.95, -10, 6, 300, 110), notas: caixaDe('N', [HX - 8, 1.5, -12.5], [HX + 4, 9, -9]),
  ...[0, 1, 2, 3].reduce((o, i) => ({ ...o, ...corpo('preso' + i, 'Pc', (f, s) => [YX - 3.2 + 1.35 * i + 1.6 * seg(f, s.a, s.b), -0.4 - 0.25 * (i % 2)]) }), {}), ...[0, 1].reduce((o, i) => ({ ...o, ...corpo('policial' + i, 'Pc', (f, s) => [YX - 3.9 + 3.0 * i + 1.6 * seg(f, s.a, s.b), 0.6]) }), {}),
  ...corpo('juiz', 'J', () => [JX, -2.25, 0.3]), ...corpo('chefe', 'J', () => [JX + 0.95, 0.75]), oito_anos: fxDe('J', JX + 0.55, 2.75, -0.8, 0.5, 300, 200), dinheiro: fxDe('J', JX + 2.6, 2.1, 0.4, 0.34, 260, 200),
  ...corpo('guarda', 'Dv', () => [DX - 0.15, -1.3]), crepes: caixaDe('Dv', [DX - 0.32, 0.98, -0.72], [DX + 0.32, 1.33, -0.08]), jarra: no('Dv', () => ({ min: [DX - 0.05, 1.33, -0.35], max: [DX + 0.42, 1.74, -0.25] })),
  ...corpo('perguntador', 'Z', () => [HX + 0.8, 0.15]), barril_solto: caixaDe('Z', [HX + 1.31, 0, 0.11], [HX + 1.89, 0.9, 0.69]), interrogacao: fxDe('Z', HX + 1.75, 1.6, 0.6, 0.35, 130, 200),
});
const ligarCamera = () => { const A = assuntosDaHistoria(); return cameraPlano({ words: WD, frames: FRAMES, cenas: SHOTS, assuntos: A, solidos: Object.keys(A).filter((k) => /^(ladrao|intruso|xaropeiro|aguadeiro|piscador|rolador|inspetor|preso|policial|juiz|chefe|guarda|perguntador)\d?$/.test(k)).concat('pilha'), donos: { barril: ['ladrao0'], topo_da_pilha: ['pilha', 'inspetor'], xarope: ['xaropeiro'], vazio: ['inspetor'] },
  eventos: [{ id: 'carimbo', t: F.toneladas / 30 }, { id: 'quase_cai', t: F.q1 / 30 }, { id: 'vazio', t: F.v1 / 30 }, { id: 'martelo', t: F.oito / 30 }], trancos: [[F.toneladas, 0.9], [F.q1, 1.0], [F.caiu, 1.2], [F.v1, 1.3], [F.oito, 1.0]] }); };

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  if (PLANO) return PLANO.quadro(f);
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b, a = s.a;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [YX + 0.2, 0.85, 3.0], [YX + 0.05, 0.8, 0], 52, -4), k(F.toneladas + 6, [YX + 0.3, 1.0, 3.4], [YX + 0.3, 1.0, 0], 50, 1), k(E, [YX + 0.4, 1.3, 4.6], [YX + 0.9, 1.4, -1], 50, 0)], f,
      { kicks: [[F.toneladas, 0.9], [F.bordo, 0.5]] });
    case 'R': return camFromKeys([k(a, [YX - 7, 1.8, 8], [YX - 1, 4.0, -9], 52, -3), k(E, [YX - 3, 2.6, 5], [YX + 2, 5.4, -9], 46, 1)], f, { kicks: [[F.reserva, 0.5], [F.quebec, 0.7]] });
    case 'G': return camFromKeys([k(a, [HX - 3.4, 1.5, 3.4], [HX - 4.6, 3.0, -17], 48), k(F.câmera + 4, [HX - 4.2, 1.6, 2.2], [HX - 5.6, 3.8, -17], 40), k(E, [HX - 4.6, 1.7, 1.4], [HX - 2.8, 3.8, -17], 38)], f,
      { kicks: [[F.câmera, 0.7], [F.alarme, 0.7]] });
    case 'W': return camFromKeys([k(a, [CX + 0.9, 1.5, 3.6], [CX + 0.0, 1.0, -0.6], 50, 2), k(F.enchiam - 4, [CX - 0.1, 1.4, 3.0], [CX - 0.1, 1.0, -0.6], 46), k(E, [CX + 0.6, 1.5, 2.6], [CX + 0.5, 1.1, -0.6], 44, -2)], f,
      { kicks: [[F.tiravam, 0.5], [F.água, 0.8]] });
    case 'D': return camFromKeys([k(a, [CX + 0.9, 1.45, 2.0], [CX + 0.8, 1.35, -0.4], 40, -3), k(E, [CX + 0.9, 1.5, 1.4], [CX + 0.8, 1.45, -0.4], 34, 2)], f, { kicks: [[F.diet, 1.0]] });
    case 'Bk': return camFromKeys([k(a, [HX - 7.6, 1.4, 4.6], [HX - 5.8, 1.1, -3.0], 52), k(E, [HX - 4.8, 1.6, 4.2], [HX - 3.4, 1.3, -3.0], 46)], f, { kicks: [[F.devolviam, 0.4], [F.vez, 0.8]] });
    case 'I': return camFromKeys([k(a, [HX + 0.6, 1.8, 6.2], [HX, 1.6, -1.6], 50), k(F.subiu + 10, [HX + 0.3, 2.6, 5.4], [HX, 2.8, -1.6], 48), k(E, [HX + 0.2, 3.4, 4.6], [HX, 3.8, -1.6], 46, 2)], f,
      { kicks: [[F.inspetor, 0.4], [F.q1, 1.0], [F.caiu, 1.2]] });
    case 'V': return camFromKeys([k(a, [HX + 0.4, 4.1, 1.8], [HX, 3.9, -1.6], 44, -3), k(E, [HX + 0.3, 4.15, 1.0], [HX, 4.05, -1.6], 36, 2)], f, { kicks: [[F.v1, 1.3]] });
    case 'N': return camFromKeys([k(a, [HX + 2, 24, 8], [HX - 3, 0, -11], 50, -4), k(F.dezoito, [HX + 1, 20, 4], [HX - 3, 0, -11], 48, 0), k(E, [HX + 0.5, 17, 1], [HX - 3, 0, -11], 46, 3)], f,
      { kicks: [[F.dez, 0.6], [F.dezoito, 0.9], [F.canadenses, 0.4]] });
    case 'Pc': return camFromKeys([k(a, [YX - 3.6, 1.5, 6.0], [YX - 0.6, 1.3, 0], 50), k(E, [YX - 1.4, 1.6, 5.0], [YX + 0.4, 1.4, 0], 46)], f, { kicks: [[F.prendeu, 0.8], [F.dezessete, 0.6]] });
    case 'J': return camFromKeys([k(a, [JX - 0.4, 1.6, 4.6], [JX, 1.6, -1.6], 50), k(F.oito, [JX - 0.2, 1.7, 3.8], [JX, 1.9, -1.6], 46), k(E, [JX + 1.0, 1.4, 3.6], [JX + 1.4, 1.3, 0.4], 44, 2)], f,
      { kicks: [[F.oito, 1.0], [F.multa, 0.7]] });
    case 'Dv': return camFromKeys([k(a, [DX + 0.6, 1.6, 2.6], [DX, 1.25, -0.4], 46, -2), k(E, [DX + 0.3, 1.55, 1.8], [DX - 0.1, 1.3, -0.4], 40, 1)], f, { kicks: [[F.vitória, 0.5], [F.p2, 0.9]] });
    default: return camFromKeys([k(a, [HX + 2.0, 0.95, 2.6], [HX + 1.3, 0.85, 0.2], 50, -3), k(FRAMES + 5, [HX + 2.2, 1.05, 3.4], [HX + 1.3, 0.95, 0.2], 48, 0)], f, { kicks: [[F.você, 0.5], [F.br2, 0.6]] });
  }
};
const LIGHT = { H1: 'night', R: 'night', G: 'hall', W: 'cabin', D: 'cabin', Bk: 'hall', I: 'hall', V: 'hallCold', N: 'hall', Pc: 'night', J: 'court', Dv: 'diner', Z: 'hall' };
const CENTER = { H1: [YX, 0], R: [YX, -8], G: [HX, -8], W: [CX, -1], D: [CX, -1], Bk: [HX, -2], I: [HX, -1], V: [HX, -1], N: [HX, -10], Pc: [YX, 0], J: [JX, -1], Dv: [DX, -1], Z: [HX, 0] };
const DOF = { H1: 4, R: 2, G: 4, W: 5, D: 7, Bk: 4, I: 3, V: 6, N: 0, Pc: 4, J: 4, Dv: 6, Z: 5 };

export const SHUTTER = 0.5;
export const MB = (f) => {
  const s = shotAt(f); if (!s) return 1;
  const cp = PLANO && PLANO.planos[PLANO.quadro(f).i], ini = cp ? Math.round(cp.t0 * 30) : s.a, fim = cp ? Math.round(cp.t1 * 30) : s.b, a = camFor(Math.max(ini, f - 0.5), s), b = camFor(Math.min(fim - 1, f + 0.5), s);
  const dl = Math.hypot(a.look[0] - b.look[0], a.look[1] - b.look[1], a.look[2] - b.look[2]) / Math.max(1, Math.hypot(a.look[0] - a.pos[0], a.look[1] - a.pos[1], a.look[2] - a.pos[2]));
  const dp = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]), dr = Math.abs(a.roll - b.roll);
  let n = 3 + 300 * dl + 25 * dp + 2.5 * dr;
  if (['H1', 'I', 'V', 'Z'].includes(s.id)) n = Math.max(n, 6);
  return clamp(Math.round(n), 3, 16);
};

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  const st = { t, truck: false };
  if (id === 'H1') { st.truck = true; st.truckX = lerp(-3.5, 10, easeIn(seg(f, 10, s.b + 20))); st.truckZ = -6.5;
    const r = seg(f, 0, s.b); st.yb = [YX + lerp(-0.25, 0.25, r), 0.0, 0.32 + 0.05 * Math.sin(t * 8)]; }
  if (id === 'R') { st.truck = true; st.truckX = lerp(-12, -2, seg(f, s.a, s.b)); st.truckZ = -6.5; }
  if (id === 'I' || id === 'V') st.wobble = id === 'V' ? 0 : seg(f, F.q1 - 2, F.q1 + 6) * (1 - seg(f, F.caiu + 6, F.caiu + 16));
  if (id === 'N') st.empty = 0.9 * smooth(seg(f, F.faltavam, F.b2 + 12)); else if (id === 'Z') st.empty = 0; else st.empty = 0;
  if (id === 'Dv') st.syrup = smooth(seg(f, F.doce + 4, F.vitória + 16));
  worldAt(f, st);
  let L = LIGHTS[LIGHT[id]];
  if (id === 'N') L = mixLight(LIGHTS.hall, LIGHTS.hallCold, smooth(seg(f, F.faltavam, F.b2 + 12)));
  applyLight(L, CENTER[id]);
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 5; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = id === 'H1' ? 0.3 * Math.max(0, 1 - Math.abs(f - F.toneladas - 2) / 4) : id === 'V' ? 0.35 * Math.max(0, 1 - Math.abs(f - F.v1 - 1) / 4) : 0;
  post.vignette = id === 'H1' || id === 'R' || id === 'Pc' ? 0.36 : 0.22;
  beginCards(); cast(f, s, t); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: ladrão rola o barril até a lente; o caminhão arranca atrás ----------
  if (id === 'H1') { const r = seg(f, 0, s.b), bx = YX + lerp(-0.25, 0.25, r);
    card('th0', THIEF(0), bx - 0.55, -0.15, alive(f, 3, { expr: 'grin', look: 0.6, tilt: 10, legs: walkL(t, 8, 0.4), arms: [{ a: 60, e: 30 }, { a: 75, e: 25, front: true }] }), { y: 0.03 * Math.abs(Math.sin(t * 8)) });
    card('th1', THIEF(1), YX - 1.8 + 2.2 * r, -2.6, alive(f, 4, { expr: 'nervous', look: 0.5, legs: walkL(t, 10, 0.5), arms: [{ a: 50, e: 30 }, { a: 130, e: 30, front: true }] }), { res: 'mid', s: 0.95, y: 0.04 * Math.abs(Math.sin(t * 10)) });
    if (f >= F.toneladas - 3) { const k = backOut(seg(f, F.toneladas - 3, F.toneladas + 6)); fx('st', YX + 0.55, 1.45, 1.0, 0.5 * k, `st1|${q(k, 8)}`, (p) => stampFx(p, '3.000', 'TONELADAS', 1), 0); } }
  // ---------- R: a reserva estratégica (o letreiro do galpão; folha de bordo) ----------
  if (id === 'R') { fx('leaf', YX - 2.4, 6.6, -8.4, 1.8 * pop(f, F.reserva - 4), `lf|${q(t, 6)}`, (p) => leafFx(p, q(t, 6)), 0); }
  // ---------- G: sem câmera e sem alarme ----------
  if (id === 'G') {
    [0, 1].forEach((i) => card('th' + i, THIEF(i), HX + lerp(-6.6, -3.6, seg(f, s.a, s.b)) + 0.9 * i, -3.6 - 0.4 * i, alive(f, 3 + i, { expr: 'grin', look: -0.3, legs: walkL(t + i, 7, 0.3), arms: [{ a: 20, e: 30 }, { a: 70, e: 40, front: true }],
      prop: i === 0 ? { kind: 'torch', side: 1 } : undefined }), { res: 'mid', y: 0.02 * Math.abs(Math.sin(t * 7 + i)) }));
    if (f >= F.câmera - 4) fx('cam', HX - 6, 4.4, -17.2, 1.6 * pop(f, F.câmera - 4), `cm|${q(seg(f, F.câmera, F.câmera + 8), 6)}`, (p) => camIcon(p, q(seg(f, F.câmera, F.câmera + 8), 6)), 0);
    if (f >= F.alarme - 4) fx('bell', HX - 2.6, 4.4, -17.2, 1.6 * pop(f, F.alarme - 4), `bl|${q(seg(f, F.alarme, F.alarme + 8), 6)}`, (p) => bellIcon(p, q(seg(f, F.alarme, F.alarme + 8), 6)), 0); }
  // ---------- W: tiram o xarope e enchem de água (rehook) ----------
  if (id === 'W') { const pour = f >= F.tiravam - 2 && f < F.enchiam - 2, fill = f >= F.enchiam - 2;
    card('th0', THIEF(0), CX - 0.6, -0.25, alive(f, 3, { expr: pour ? 'grin' : 'smile', look: 0.6, tilt: pour ? 12 : 0, arms: [{ a: 60, e: 20 }, { a: pour ? 70 : 20, e: 20, front: true }] }));
    card('th1', THIEF(1), CX + 0.9, -0.25, alive(f, 4, { expr: fill ? 'grin' : 'smile', look: -0.6, arms: [{ a: 8, e: 6 }, { a: fill ? 95 : 30, e: 30, front: true }] }), { flip: true });
    if (pour) { const k = seg(f, F.tiravam - 2, F.tiravam + 6); fx('syr', CX - 0.25, 0.75, -0.15, 0.45 * Math.min(1, k * 2), `sy|${q(t, 15)}`, (p) => streamFx(p, q(t, 15), '#b8661e', 0.8), 0.5); }
    if (fill) { const k = seg(f, F.enchiam - 2, F.enchiam + 6); fx('wat', CX + 0.35, 1.45, -0.3, 0.45 * Math.min(1, k * 2), `wa|${q(t, 15)}`, (p) => streamFx(p, q(t, 15), '#5aa8e8', 0.9), -0.35);
      if (f >= F.água - 2) fx('drop', CX + 0.9, 2.2, -0.2, 0.4 * pop(f, F.água - 2), 'dp', (p) => bigFx(p, 'H₂O', '#7ac8ff', 100), 0.06 * Math.sin(t * 4)); } }
  // ---------- D: xarope diet (piscadela; carimbo DIET no barril) ----------
  if (id === 'D') { const w = f >= F.diet - 2;
    card('th1', THIEF(1), CX + 0.9, -0.45, alive(f, 4, { expr: w ? 'wink' : 'grin', look: -0.5, tilt: w ? 4 : 0, arms: [{ a: 8, e: 6 }, { a: w ? 140 : 40, e: 30, front: true }] }), { flip: true });
    if (f >= F.diet - 4) fx('diet', CX + 0.35, 0.95, -0.25, 0.3 * pop(f, F.diet - 4), 'dt', dietFx, -0.12); }
  // ---------- Bk: devolviam tudo ao galpão; conferido 1x por ano ----------
  if (id === 'Bk') { const r = seg(f, s.a, s.b);
    [0, 1, 2].forEach((i) => { const x = HX + lerp(-7.6 + i * 1.7, -4.4 + i * 1.7, r), ang = -t * 3.2 - i;
      card('th' + i, THIEF(i), x - 0.55, -2.6 - 0.3 * i, alive(f, 3 + i, { expr: 'grin', look: 0.6, tilt: 12, legs: walkL(t + i, 8, 0.4), arms: [{ a: 70, e: 30 }, { a: 80, e: 25, front: true }] }), { res: 'mid', y: 0.02 * Math.abs(Math.sin(t * 8 + i)) });
      fx('bar' + i, x, 0.62, -2.5 - 0.3 * i, 0.75, `br|${q(ang % (Math.PI * 2), 24)}`, (p) => barrelFx(p, q(ang % (Math.PI * 2), 24)), 0); });
    if (f >= F.vez - 4) fx('cal', HX - 3.6, 2.4, -1.0, 0.55 * pop(f, F.vez - 4), 'cal', calFx, 0.06 * Math.sin(t * 3)); }
  // ---------- I: o inspetor sobe na pilha e quase cai ----------
  if (id === 'I') { const up = smooth(seg(f, F.subiu - 2, F.br1 + 12)), top = 3 * (BARREL.H + 0.12) + 0.12, wob = seg(f, F.q1 - 2, F.q1 + 6) * (1 - seg(f, F.caiu + 8, F.caiu + 18));
    const climbing = up > 0 && up < 1, fl = Math.sin(t * 20);
    card('insp', INSP, HX - 0.05 + 0.08 * wob * fl, -1.25, alive(f, 7, { expr: wob > 0.2 ? 'shock' : climbing ? 'stern' : 'neutral', look: wob > 0.2 ? 0.2 : -0.3, tilt: 14 * wob * fl,
      legs: climbing ? walkL(t, 6, 0.6) : wob > 0.2 ? { l: 0.5 * Math.max(0, fl), r: 0.5 * Math.max(0, -fl) } : {},
      arms: wob > 0.2 ? [{ a: 150 + 25 * fl, e: 30 }, { a: 150 - 25 * fl, e: 30, front: true }] : climbing ? [{ a: 140, e: 40 }, { a: 140, e: 40, front: true }] : [{ a: 8, e: 6 }, { a: 60, e: 30, front: true, }],
      prop: climbing || wob > 0.2 ? undefined : { kind: 'magnifier', side: 1 } }), { y: lerp(0, top, up) }); }
  // ---------- V: estava vazio ----------
  if (id === 'V') { const top = 3 * (BARREL.H + 0.12) + 0.12, sh = f >= F.v1 - 1;
    card('insp', INSP, HX - 0.05, -1.25, alive(f, 7, { expr: sh ? 'shock' : 'stern', look: sh ? 0.1 : -0.4, tilt: sh ? -6 : 3, arms: [{ a: 8, e: 6 }, { a: sh ? 150 : 60 + 30 * Math.max(0, Math.sin(t * 14)), e: 40, front: true }] }), { y: top });
    if (f < F.v1 + 4) { const k = seg(f, s.a, F.v1); fx('toc', HX + 0.55, top + 1.35, -1.0, 0.32, `tc|${k > 0.5 ? 1 : 0}`, (p) => tocFx(p, k), 0.1); }
    if (f >= F.v1 - 2) { const k = backOut(seg(f, F.v1 - 2, F.v1 + 7)); fx('vz', HX + 0.1, top + 0.9, -0.6, 0.5 * k, `vz|${q(k, 8)}`, (p) => stampFx(p, 'VAZIO', '', 1), 0); } }
  // ---------- N: faltavam quase 10 mil barris (aéreo; cor guiada pelo contador) e C$ 18,7 milhões ----------
  if (id === 'N') {
    if (f >= F.dezoito - 3) { const k = backOut(seg(f, F.dezoito - 3, F.dezoito + 7)); fx('mny', HX - 0.5, 1.5, -10, 6.0 * k, `mn|${q(k, 8)}`, (p) => stampFx(p, 'C$ 18,7', 'MILHÕES', 1, '#5a2a6a'), 0.05 * Math.sin(t * 3)); }
    if (f >= F.dólares) [0, 1, 2, 3, 4].forEach((i) => { const u = ((t - F.dólares / 30) * 0.9 + i * 0.21) % 1; fx('bill' + i, HX - 9 + i * 3.6, lerp(14, 1, u), -11 + 3 * Math.sin(i * 2), 2.2, 'bl', moneyFx, 0.6 * Math.sin(t * 3 + i)); }); }
  // ---------- Pc: a polícia prendeu 17 pessoas ----------
  if (id === 'Pc') { const r = seg(f, s.a, s.b);
    [0, 1, 2, 3].forEach((i) => card('pr' + i, THIEF(i), YX - 3.2 + 1.35 * i + 1.6 * r, -0.4 - 0.25 * (i % 2), alive(f, 20 + i, { expr: f >= F.prendeu ? 'sad' : 'nervous', look: 0.5, tilt: 4, legs: walkL(t + i, 6, 0.3),
      arms: [{ a: 20, e: 60 }, { a: 25, e: 60, front: true }] }), { res: 'mid', y: 0.02 * Math.abs(Math.sin(t * 6 + i)) }));
    [0, 1].forEach((i) => card('cop' + i, COP(i), YX - 3.9 + 3.0 * i + 1.6 * r, 0.6, alive(f, 30 + i, { expr: 'stern', look: 0.4, legs: walkL(t + i + 0.5, 6, 0.3), arms: [{ a: 8, e: 6 }, { a: 70, e: 40, front: true }] })));
    fx('siren', YX + 3.4, 1.6, -2.2, 0.5, `sr|${Math.floor(t * 6) % 2}`, (p) => sirenFx(p, t), 0); }
  // ---------- J: o chefe pegou 8 anos e multa de milhões ----------
  if (id === 'J') { const bang = f >= F.oito - 2;
    card('judge', K.JUDGE, JX, -2.25, alive(f, 9, { expr: 'stern', look: 0.3, arms: [{ a: 8, e: 6 }, { a: bang ? 70 + 50 * Math.max(0, Math.sin((f - F.oito) * 0.5)) * (f < F.oito + 12 ? 1 : 0) : 120, e: 40, front: true }],
      prop: { kind: 'hammer', side: 1 } }), { y: 0.3 });
    card('boss', BOSSX, JX + 0.95, 0.75, alive(f, 10, { expr: bang ? 'shock' : 'nervous', look: -0.5, tilt: bang ? -5 : 0, arms: [{ a: 8, e: 6 }, { a: bang ? 140 : 20, e: 30, front: true }] }), { flip: true });
    if (f >= F.oito - 2) { const k = backOut(seg(f, F.oito - 2, F.oito + 7)); fx('8a', JX + 0.55, 2.75, -0.8, 0.5 * k, `8a|${q(k, 8)}`, (p) => stampFx(p, '8 ANOS', '', 1), 0.05 * Math.sin(t * 3)); }
    if (f >= F.multa - 3) fx('mlt', JX + 2.6, 2.1, 0.4, 0.34 * pop(f, F.multa - 3), 'ml', moneyFx, 0.05 * Math.sin(t * 4)); }
  // ---------- Dv: doce vitória pra polícia (crepe com xarope) ----------
  if (id === 'Dv') { const w = f >= F.p2 - 2, pour = f >= F.doce && f < F.vitória + 16;
    card('cop', COP(0), DX - 0.15, -1.3, alive(f, 30, { expr: w ? 'wink' : 'grin', look: 0.2, tilt: w ? 4 : 0, arms: [{ a: 8, e: 6 }, { a: pour ? 60 : 100, e: 50, front: true }] }));
    fx('jug', DX + 0.22, 1.55, -0.3, 0.26, 'jg', jugFx, pour ? -1.9 : -0.3);
    if (pour) fx('pour', DX + 0.08, 1.25, -0.35, 0.09, `po|${q(t, 15)}`, (p) => streamFx(p, q(t, 15), '#a8561a', 1), 0); }
  // ---------- Z: CTA — o inspetor bate no barril (rima com o quadro 0) ----------
  if (id === 'Z') { const knock = Math.max(0, Math.sin((f - F.você) * 0.55)) * (f > F.você && f < F.você + 30 ? 1 : 0);
    card('insp', INSP, HX + 0.8, 0.15, alive(f, 7, { expr: f >= F.v2 ? 'nervous' : 'stern', look: 0.5, tilt: 6, arms: [{ a: 8, e: 6 }, { a: 70 + 35 * knock, e: 50, front: true }] }));
    if (f >= F.br2 - 3) fx('q', HX + 1.75, 1.55, 0.6, 0.35 * pop(f, F.br2 - 3), 'q', qmark, 0.06 * Math.sin(t * 4)); }
};
