// story.js — EP07 "A Louça Suja que Salvou Milhões" (≈50 s). Quadro 0 em ação (o mofo brotando na pilha de louça suja),
// corte a cada ~1–2,5 s, re-gancho em "É sério." (o xixi vai de bicicleta), piada da louça repetida e final em laço
// (a mesma pilha de louça do quadro 0, com o mofo piscando).
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1496;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['milhões'], ['vidas'], ['nasceu'], ['sem', 'sem0'], ['louça', 'louca0'], ['ele', 'ele0'], ['plaquinhas'], ['e', 'e_larg'], ['largou'], ['mesa'], ['voltou'], ['mofado'], ['qualquer'], ['fora'],
    ['ele', 'ele1'], ['perto'], ['em', 'em_volta'], ['morrido'], ['o', 'o_mofo'], ['matava'], ['ele', 'ele2'], ['penicilina', 'pen0'], ['problema'], ['fabricar'], ['passaram'], ['dez'], ['anos'], ['quando'],
    ['paciente'], ['pouco'], ['que', 'que_tir'], ['xixi', 'xixi0'], ['novo'], ['é'], ['sério'], ['o', 'o_xixi'], ['bicicleta'], ['laboratório'], ['aí'], ['mercado'], ['um', 'um_mel'], ['melão'], ['podre'],
    ['remédio', 'rem3'], ['na', 'na_guerra'], ['guerra'], ['soldados'], ['milhares'], ['e', 'e_cient'], ['dividiu'], ['nobel'], ['tudo'], ['lavou'], ['louça', 'louca2'], ['manda'], ['amigo'], ['pia'],
    ['descobrindo'], ['coisa']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.nasceu - 2], ['A1', F.ele0 - 2], ['A2', F.e_larg - 2], ['B1', F.voltou - 2], ['B2', F.qualquer - 2], ['B3', F.ele1 - 2], ['C1', F.em_volta - 2], ['C2', F.o_mofo - 2],
    ['C3', F.ele2 - 2], ['D1', F.problema - 2], ['D2', F.passaram - 2], ['E1', F.quando - 2], ['E2', F.que_tir - 2], ['F1', F.é - 2], ['F2', F.o_xixi - 2], ['G1', F.aí - 2], ['G2', F.um_mel - 2],
    ['W1', F.na_guerra - 2], ['N1', F.e_cient - 2], ['K1', F.tudo - 2], ['Z1', F.manda - 2]];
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
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.skin}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.8 * Math.sin(f / 30 * 1.4 + seed), headTilt: (o.headTilt || 0) + 3 * Math.sin(f / 30 * 1.1 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.15 * Math.sin(f / 30 * 0.7 + seed) });
/** efeito desenhado num espaço 300x500 (centro do desenho em 150,300 fica em cy) */
const fx = (id, cx, cy, cz, s, key, draw, roll = 0) => placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const walkLegs = (t, sp = 1.8, amp = 0.35) => { const w = Math.sin(t * sp * 6.283); return { legs: { l: Math.max(0, w) * amp, r: Math.max(0, -w) * amp }, bob: 0.025 * Math.abs(w) }; };
const moldFx = (id, cx, cy, cz, s, f, o = {}) => fx(id, cx, cy, cz, s, `mold|${o.mood || 'grin'}|${q(o.k ?? 1, 10)}|${o.halo ? 1 : 0}|${q(f / 30, 5)}`, (p) => K.mold(p, { t: q(f / 30, 5), ...o }), o.roll || 0);
const TAN = { ...K.FLEMING_BEACH, skin: '#e8b48a' };

// desenhos de efeito (espaço 300x500)
const petriTop = (p, o) => { const { k = 1, dead = 0, t = 0, mood = 'grin', push = 0 } = o, cx = 150, cy = 300, R = 138, clear = 34 + 78 * dead;
  p.ell(cx, cy, R + 8, R + 8, 'rgba(220,240,255,0.55)', 7); p.ell(cx, cy, R, R, '#f0dc8a', 4);
  if (dead > 0) p.ell(cx, cy, clear + 10, clear + 10, '#f8eebc', 0);
  for (let i = 0; i < 16; i++) { const a = i * 0.39 + 0.2 * Math.sin(i * 7), r = 62 + 56 * rnd(i, 3), x = cx + r * Math.cos(a), y = cy + r * Math.sin(a), d = r < clear + 22, fly = d ? push : 0;
    p.g.save(); p.g.translate(x + Math.cos(a) * 60 * fly, y + Math.sin(a) * 60 * fly); p.g.rotate(Math.sin(t * 3 + i) * 0.2 + fly * 6); p.g.scale(0.13, 0.13); p.g.translate(-150, -280);
    K.microbe(p, { col: '#e8c84a', mood: d ? 'x' : 'grin', t: t + i }); p.g.restore(); }
  p.g.save(); p.g.translate(cx, cy); p.g.scale(0.42 * k, 0.42 * k); p.g.translate(-150, -290); K.mold(p, { mood, t, k: 1 }); p.g.restore();
  p.arc(cx - 50, cy - 70, 70, 50, 200, 250, 5, 'rgba(255,255,255,0.8)'); };
const flaskDrop = (p, t) => { const G = [[120, 100], [180, 100], [180, 220], [260, 420], [40, 420], [120, 220]]; p.poly(G, 'rgba(220,240,255,0.55)', 7);
  const y = 404; p.ell(150, y, 8, 10, '#f2d43a', 3); p.arc(115, 300, 40, 80, 190, 250, 5, 'rgba(255,255,255,0.8)'); };
const calFx = (p, yr) => { p.poly([[60, 160], [240, 160], [240, 420], [60, 420]], '#f6f2e8', 7); p.poly([[60, 160], [240, 160], [240, 230], [60, 230]], '#c9373a', 0); p.stroke([[60, 230], [240, 230]], 6);
  for (const x of [100, 200]) p.ell(x, 160, 10, 16, '#8a8f96', 4); p.g.fillStyle = '#241726'; p.g.font = 'bold 74px sans-serif'; p.g.textAlign = 'center'; p.g.fillText(String(yr), 150, 350); };
const web = (p) => { for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * 0.32; p.stroke([[30, 60], [30 + 240 * Math.cos(a + Math.PI / 2), 60 + 240 * Math.sin(a + Math.PI / 2)]], 2.5, 'rgba(240,240,240,0.9)'); }
  for (let r = 1; r < 5; r++) { const pts = []; for (let i = 0; i < 6; i++) { const a = i * 0.32; pts.push([30 + 50 * r * Math.cos(a), 60 + 50 * r * Math.sin(a)]); } p.stroke(pts, 2, 'rgba(240,240,240,0.9)'); } };
const jarFace = (p, o = {}) => { const { mood = 'grin', t = 0, lvl = 0.75 } = o, cx = 150, cy = 300, G = [[95, 200], [205, 200], [215, 230], [215, 420], [200, 440], [100, 440], [85, 420], [85, 230]];
  p.poly(G, 'rgba(225,240,255,0.65)', 0); const top = 440 - 230 * lvl + 4 * Math.sin(t * 8);
  p.clip(G, () => p.poly([[80, top], [220, top - 6 * Math.sin(t * 8)], [220, 450], [80, 450]], '#f2d43a', 0)); p.poly(G, null, 7);
  p.poly([[92, 172], [208, 172], [208, 202], [92, 202]], '#8a8f96', 6);
  for (const sx of [-1, 1]) { if (mood === 'deadpan') { p.stroke([[cx + sx * 26 - 14, 320], [cx + sx * 26 + 14, 320]], 6); continue; } p.ell(cx + sx * 26, 318, 13, 16, '#ffffff', 5); p.dot(cx + sx * 26 + 3, 321, 7); }
  if (mood === 'grin') p.arc(cx, 345, 26, 18, 20, 160, 6); else if (mood === 'deadpan') p.stroke([[cx - 20, 360], [cx + 20, 360]], 6); else p.ell(cx, 360, 12, 14, '#7a1e2c', 5);
  p.arc(110, 260, 16, 60, 190, 250, 5, 'rgba(255,255,255,0.85)'); };
const bikeJar = (p, t) => { const sp = t * 7, wh = [[70, 400], [235, 400]], r = 56;
  for (const [x, y] of wh) { p.ell(x, y, r, r, null, 9); p.ell(x, y, r - 6, r - 6, null, 3); for (let k = 0; k < 6; k++) { const a = sp + k * Math.PI / 3; p.stroke([[x, y], [x + (r - 6) * Math.cos(a), y + (r - 6) * Math.sin(a)]], 2.5, '#8a8f96'); } p.dot(x, y, 7, '#5a5e64'); }
  const crank = [150, 392]; p.stroke([[70, 400], [150, 392], [125, 300], [70, 400]], 8, '#c9373a'); p.stroke([[150, 392], [235, 400], [215, 290], [125, 300]], 8, '#c9373a');
  p.stroke([[215, 290], [222, 262]], 6); p.stroke([[205, 262], [240, 258]], 7); p.stroke([[125, 300], [122, 282]], 6); p.poly([[100, 282], [145, 282], [140, 272], [104, 272]], '#2b2f34', 4);
  const pa = sp * 0.9, pd = [[crank[0] + 22 * Math.cos(pa), crank[1] + 22 * Math.sin(pa)], [crank[0] - 22 * Math.cos(pa), crank[1] - 22 * Math.sin(pa)]];
  p.g.save(); p.g.translate(122, 150); p.g.scale(0.62, 0.62); p.g.translate(-150, -300); jarFace(p, { mood: 'grin', t }); p.g.restore();
  for (const q2 of pd) p.stroke([[122, 270], [q2[0] - 10, (270 + q2[1]) / 2 - 10], q2], 6);
  p.stroke([[128, 190], [175, 220], [210, 258]], 6); p.dot(210, 258, 6);
  for (let i = 0; i < 3; i++) { const y = 180 + i * 50, ph = (t * 3 + i * 0.3) % 1; p.stroke([[10 - 40 * ph, y], [50 - 40 * ph, y]], 4, `rgba(60,60,80,${1 - ph})`); } };
const melon = (p, o = {}) => { const { t = 0, mood = 'grin', glow = 1 } = o, cx = 150, cy = 330;
  if (glow) for (let i = 0; i < 12; i++) { const a = i * 0.52 + t * 0.4; p.poly([[cx, cy], [cx + 260 * Math.cos(a - 0.09), cy + 260 * Math.sin(a - 0.09)], [cx + 260 * Math.cos(a + 0.09), cy + 260 * Math.sin(a + 0.09)]], `rgba(255,236,150,${0.35 * glow})`, 0); }
  p.ell(cx, cy, 100, 88, '#d9b87a', 8); for (let i = -3; i <= 3; i++) p.arc(cx + i * 26, cy, 18, 84, 0, 360, 2, '#b89a5a'); for (let i = -2; i <= 2; i++) p.arc(cx, cy + i * 28, 96, 12, 0, 360, 2, '#b89a5a');
  p.ell(cx - 20, cy - 30, 30, 18, '#f0dca8', 0);
  p.g.save(); p.g.translate(cx + 20, cy - 5); p.g.scale(0.5, 0.5); p.g.translate(-150, -290); K.mold(p, { mood, t, k: 1 }); p.g.restore(); };
const rays = (p, t) => { for (let i = 0; i < 12; i++) { const a = i * 0.52 + t * 0.3; p.poly([[150, 300], [150 + 300 * Math.cos(a - 0.1), 300 + 300 * Math.sin(a - 0.1)], [150 + 300 * Math.cos(a + 0.1), 300 + 300 * Math.sin(a + 0.1)]], 'rgba(255,240,170,0.35)', 0); } };
const stinkLines = (p, t) => { for (let i = 0; i < 3; i++) { const x = 90 + i * 60, ph = (t * 1.2 + i * 0.3) % 1, pts = []; for (let j = 0; j < 8; j++) pts.push([x + 12 * Math.sin(j * 1.2 + t * 6 + i), 380 - j * 22 - ph * 40]); p.stroke(pts, 7, `rgba(110,140,60,${0.9 * (1 - ph)})`); } };
const sparkleFx = (p, k) => { for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 40 + 90 * k, x = 150 + r * Math.cos(a), y = 300 + r * Math.sin(a), s = 18 * (1 - k) + 4; p.poly([[x, y - s * 2], [x + s * 0.5, y - s * 0.5], [x + s * 2, y], [x + s * 0.5, y + s * 0.5], [x, y + s * 2], [x - s * 0.5, y + s * 0.5], [x - s * 2, y], [x - s * 0.5, y - s * 0.5]], '#ffe27a', 4); } };

// ---------------- câmeras ----------------
const PILE = [0.7, 1.08, -1.8];
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [0.75, 1.5, 0.3], [0.7, 1.25, -1.8], 40, -2), k(F.milhões - 2, [0.74, 1.48, 0.0], [0.7, 1.25, -1.8], 40, -1), k(F.vidas + 4, [0.72, 1.45, -0.15], [0.7, 1.3, -1.8], 38, 0, 'out'), k(E, [0.72, 1.45, -0.2], [0.7, 1.3, -1.8], 38)], f, { kicks: [[2, 0.5], [F.milhões, 0.5]] });
    case 'H2': return camFromKeys([k(s.a, [-0.3, 1.45, 3.3], [-0.5, 1.2, -1], 44), k(F.sem0 - 2, [-1.3, 1.45, 2.9], [-1.5, 1.2, -1], 44), k(F.louca0 + 4, [-0.5, 1.4, 1.7], [0.3, 1.2, -1.8], 42, 0, 'out'), k(E, [-0.45, 1.4, 1.6], [0.35, 1.2, -1.8], 42)], f, { kicks: [[F.louca0, 0.5]] });
    case 'A1': return camFromKeys([k(s.a, [-1.4, 1.55, 2.4], [-1.5, 1.4, -1.2], 42), k(E, [-1.4, 1.5, 1.8], [-1.5, 1.35, -1.2], 40)], f, { kicks: [[F.plaquinhas, 0.3]] });
    case 'A2': return camFromKeys([k(s.a, [-0.4, 1.5, 3.4], [-0.5, 1.25, -1.2], 44), k(E, [-0.6, 1.5, 3.1], [-0.8, 1.25, -1.2], 44)], f, { kicks: [[F.largou + 2, 0.6]] });
    case 'B1': return camFromKeys([k(s.a, [-0.6, 1.5, 3.2], [-0.4, 1.3, -1.2], 44), k(F.mofado - 3, [-0.3, 1.45, 2.2], [-0.1, 1.2, -1.4], 42), k(F.mofado + 3, [-0.05, 1.3, 0.2], [-0.05, 1.05, -1.5], 38, 0, 'out'), k(E, [-0.05, 1.3, 0.15], [-0.05, 1.05, -1.5], 38)], f, { kicks: [[F.mofado, 0.8]] });
    case 'B2': return camFromKeys([k(s.a, [-1.5, 1.4, 2.6], [-2.1, 1.0, -0.8], 44), k(E, [-1.6, 1.35, 2.2], [-2.2, 1.0, -0.8], 42)], f, { kicks: [[F.fora, 0.4]] });
    case 'B3': return camFromKeys([k(s.a, [-1.0, 1.75, 1.3], [-1.0, 1.72, -0.7], 40), k(F.perto - 2, [-1.0, 1.75, 1.05], [-1.0, 1.72, -0.7], 40), k(F.perto + 4, [-0.98, 1.73, 0.75], [-0.98, 1.7, -0.7], 36, 0, 'out'), k(E, [-0.98, 1.73, 0.73], [-0.95, 1.72, -0.7], 36)], f, { kicks: [[F.perto, 0.6]] });
    case 'C1': case 'C2': return camFromKeys([k(s.a, [0, 1.55, 1.75], [0, 1.55, -0.6], 40), k(E, [0, 1.55, 1.45], [0, 1.55, -0.6], 40, s.id === 'C2' ? 3 : 0)], f, { kicks: [[F.morrido, 0.6], [F.matava, 0.8]] });
    case 'C3': return camFromKeys([k(s.a, [0.1, 1.6, 3.0], [0.1, 1.55, -1], 42), k(F.pen0 - 2, [0.1, 1.6, 2.7], [0.1, 1.6, -1], 42), k(F.pen0 + 4, [0.1, 1.75, 1.8], [0.1, 1.8, -1], 40, 0, 'out'), k(E, [0.1, 1.75, 1.75], [0.1, 1.8, -1], 40)], f, { kicks: [[F.pen0, 0.6]] });
    case 'D1': return camFromKeys([k(s.a, [0.3, 1.5, 4.4], [0.3, 1.3, -1], 44), k(E, [0.3, 1.45, 3.9], [0.3, 1.25, -1], 44)], f, { kicks: [[F.fabricar, 0.5]] });
    case 'D2': return camFromKeys([k(s.a, [-0.8, 1.45, 3.0], [-0.8, 1.3, -1], 42), k(F.dez - 2, [-0.8, 1.45, 2.7], [-0.8, 1.3, -1], 42), k(F.dez + 4, [-0.8, 1.5, 1.9], [-0.8, 1.4, -1], 40, 0, 'out'), k(E, [-0.8, 1.5, 1.85], [-0.8, 1.4, -1], 40)], f, { kicks: [[F.dez, 0.5]] });
    case 'E1': return camFromKeys([k(s.a, [100.35, 1.55, 2.6], [100.3, 1.15, -1.4], 44), k(F.pouco - 2, [100.4, 1.5, 2.2], [100.4, 1.2, -1.2], 42), k(F.pouco + 4, [100.75, 1.4, 0.9], [100.75, 1.3, -0.6], 38, 0, 'out'), k(E, [100.75, 1.4, 0.85], [100.75, 1.3, -0.6], 38)], f, { kicks: [[F.pouco, 0.4]] });
    case 'E2': return camFromKeys([k(s.a, [100.4, 1.55, 3.0], [100.4, 1.3, -1.2], 44), k(F.xixi0 - 2, [100.5, 1.55, 2.6], [100.5, 1.35, -1.2], 42), k(F.xixi0 + 4, [101.0, 1.45, 1.4], [101.05, 1.35, -0.6], 38, 2, 'out'), k(E, [101.0, 1.45, 1.35], [101.05, 1.35, -0.6], 38, 2)], f, { kicks: [[F.xixi0, 0.7]] });
    case 'F1': return camFromKeys([k(s.a, [101.05, 1.6, 2.0], [101.05, 1.5, -0.6], 40), k(E, [101.05, 1.58, 1.6], [101.05, 1.5, -0.6], 38)], f, { kicks: [[F.sério, 0.6]] });
    case 'F2': { const x = -118 + 14 * seg(f, s.a, s.b); return camFromKeys([k(s.a, [-118.6, 1.0, 3.6], [-118, 1.0, 0], 44), k(E, [-104.8, 1.0, 3.4], [-104, 1.05, 0], 44, 0, 'linear')], f, { kicks: [[F.bicicleta, 0.5]] }); }
    case 'G1': return camFromKeys([k(s.a, [198.7, 1.5, 3.4], [199, 1.3, -1], 44), k(E, [199.4, 1.48, 2.9], [199.6, 1.3, -1], 42)], f, { kicks: [[F.mercado, 0.4]] });
    case 'G2': return camFromKeys([k(s.a, [200, 1.6, 3.6], [200, 1.55, -0.5], 42), k(F.podre - 2, [200, 1.62, 3.1], [200, 1.6, -0.5], 42), k(F.podre + 4, [200, 1.75, 2.4], [200, 1.72, -0.5], 40, 0, 'out'), k(E, [200, 1.75, 2.35], [200, 1.72, -0.5], 40)], f, { kicks: [[F.melão, 0.4], [F.podre, 0.6]] });
    case 'W1': return camFromKeys([k(s.a, [-200.6, 1.55, 4.6], [-200.8, 1.4, -1], 46), k(E, [-200.9, 1.5, 3.8], [-201.1, 1.4, -1], 44)], f, { kicks: [[F.soldados, 0.4], [F.milhares, 0.5]] });
    case 'N1': return camFromKeys([k(s.a, [300, 1.75, 3.7], [300, 1.65, -1], 44), k(F.nobel - 2, [300, 1.75, 3.3], [300, 1.7, -1], 44), k(F.nobel + 4, [300, 1.85, 2.7], [300, 1.8, -1], 40, 0, 'out'), k(E, [300, 1.85, 2.65], [300, 1.8, -1], 40)], f, { kicks: [[F.nobel, 0.7]] });
    case 'K1': return camFromKeys([k(s.a, [0.45, 1.5, 2.8], [0.35, 1.3, -1.4], 44), k(F.louca2 - 2, [0.5, 1.48, 2.3], [0.45, 1.25, -1.5], 42), k(F.louca2 + 4, [0.7, 1.38, 0.3], [0.7, 1.2, -1.8], 38, 0, 'out'), k(E, [0.7, 1.38, 0.25], [0.7, 1.2, -1.8], 38)], f, { kicks: [[F.louca2, 0.6]] });
    default: return camFromKeys([k(s.a, [0.75, 1.5, 0.3], [0.7, 1.25, -1.8], 40, -2), k(F.coisa - 3, [0.73, 1.47, 0.05], [0.7, 1.3, -1.8], 38, -1), k(F.coisa + 4, [0.72, 1.45, -0.2], [0.7, 1.32, -1.8], 37, 0, 'out'), k(FRAMES + 5, [0.72, 1.45, -0.22], [0.7, 1.32, -1.8], 37)], f, { kicks: [[F.coisa, 0.4]] });
  }
};

const LIGHT = { E1: 'ward', E2: 'ward', F1: 'ward', F2: 'street', G1: 'market', G2: 'market', W1: 'field', N1: 'stage' };
const DOF = { H1: 14, H2: 6, A1: 8, A2: 6, B1: 10, B2: 8, B3: 14, C1: 16, C2: 16, C3: 8, D1: 6, D2: 8, E1: 6, E2: 8, F1: 12, F2: 5, G1: 5, G2: 8, W1: 5, N1: 6, K1: 10, Z1: 14 };
const CENTER = { E1: [100, -1], E2: [100, -1], F1: [100, -1], F2: [-110, 0], G1: [200, -1], G2: [200, -1], W1: [-200, -1], N1: [300, -1] };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  applyLight(LIGHTS[LIGHT[id] || 'lab'], CENTER[id] || [0, -1]);
  worldAt(f, { loose: !['H2', 'A1'].includes(id) || (id === 'A1' && false), crates: id === 'W1' ? 1 + 8 * smooth(seg(f, s.a, F.milhares + 4)) : 9 });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = id === 'N1' && f >= F.nobel - 1 && f < F.nobel + 6 ? 0.3 * (1 - (f - F.nobel + 1) / 7) : 0;
  post.vignette = id === 'N1' ? 0.34 : 0.22;
  beginCards(); cast(f, s, t); endCards();
};

// ---------------- elenco por tomada ----------------
const pileMolds = (f, o = {}) => { const [x, y, z] = PILE;
  moldFx('pm0', x + 0.02, y + 0.42, z + 0.25, 0.38 * (o.k ?? 1), f, { mood: o.mood || 'grin', halo: o.halo, k: 1 });
  moldFx('pm1', x - 0.42, y + 0.2, z + 0.35, 0.14, f, { mood: 'grin', k: 1, roll: 0.2 });
  moldFx('pm2', x + 0.42, y + 0.18, z + 0.38, 0.12, f, { mood: o.mood === 'wink' ? 'wink' : 'malicia', k: 1, roll: -0.2 });
  fx('stk', x + 0.1, y + 0.75, z + 0.1, 0.5, `stk|${q(f / 30, 6)}`, (p) => stinkLines(p, q(f / 30, 6))); };
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1 / Z1: a pilha de louça com mofo ----------
  if (id === 'H1') { const g = spring(seg(f, 0, 18), 9, 4);
    pileMolds(f, { k: 0.4 + 0.6 * g, mood: f >= F.milhões - 2 ? 'proud' : 'grin', halo: f >= F.vidas - 2 }); }
  if (id === 'Z1') { pileMolds(f, { mood: f >= F.coisa - 3 ? 'wink' : f >= F.descobrindo - 2 ? 'malicia' : 'proud', halo: true });
    if (f >= F.coisa - 3) { const k = seg(f, F.coisa - 3, F.coisa + 12); fx('spk', PILE[0] + 0.1, PILE[1] + 0.5, PILE[2] + 0.4, 0.3, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); } }
  // ---------- H2: saiu de férias sem lavar a louça ----------
  if (id === 'H2') { const look = f >= F.sem0 - 2, p = smooth(seg(f, s.a, F.sem0 - 2)), wl = walkLegs(t, 1.7, 0.3);
    card('fle', K.FLEMING_BEACH, lerp(0.6, -1.9, p), -0.6, alive(f, 3, { expr: look ? (f >= F.louca0 ? 'sheepish' : 'whistle') : 'whistle', prop: { kind: 'suitcase', side: -1 }, arms: look ? [{ a: 8, e: 6 }, { a: 60, e: 60 }] : [{ a: 8, e: 6 }, { a: 20 + 10 * Math.sin(t * 6), e: 10 }], look: look ? 0.8 : -0.5, ...(p < 1 ? wl : {}) }), { y: p < 1 ? wl.bob : 0 });
    pileMolds(f, { k: 0.6, mood: 'malicia' }); }
  // ---------- A1: cultivava bactérias em plaquinhas ----------
  if (id === 'A1') { card('fle', K.FLEMING, -1.5, -0.75, alive(f, 3, { expr: 'smile', prop: { kind: 'petri', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 30, e: 110, front: true }], look: 0.3 }));
    for (let i = 0; i < 3; i++) { const ph = ((f + i * 14) / 40) % 1; fx('bac' + i, -1.15 + 0.2 * Math.sin(ph * 6 + i), 1.6 + 0.6 * ph, -0.6, 0.12, `bac|${q(f / 30, 6)}`, (p) => K.microbe(p, { col: '#e8c84a', mood: 'grin', t: q(f / 30, 6) + i }), 0.3 * Math.sin(ph * 5)); } }
  // ---------- A2: largou tudo em cima da mesa ----------
  if (id === 'A2') { const drop = smooth(seg(f, F.largou - 3, F.largou + 5)), p = smooth(seg(f, F.mesa - 6, s.b)), wl = walkLegs(t, 2.0, 0.35);
    card('fle', K.FLEMING_BEACH, lerp(-0.4, -2.6, p), -0.6, alive(f, 3, { expr: p > 0 ? 'grin' : 'smile', prop: drop < 0.5 ? { kind: 'petri', side: 1 } : { kind: 'suitcase', side: -1 }, arms: [{ a: 8, e: 6 }, { a: lerp(30, 70, drop), e: lerp(110, 20, drop), front: true }], ...(p > 0 ? wl : {}) }), { y: p > 0 ? wl.bob : 0 }); }
  // ---------- B1: voltou das férias… mofado ----------
  if (id === 'B1') { const m = f >= F.mofado - 3, wl = walkLegs(t, 1.7, 0.3), p = smooth(seg(f, s.a, s.a + 20));
    card('fle', TAN, lerp(-1.3, -0.9, p), -0.6, alive(f, 3, { expr: m ? 'disgust' : 'grin', prop: { kind: 'suitcase', side: -1 }, arms: [{ a: 8, e: 6 }, m ? { a: 40, e: 60 } : { a: 20, e: 10 }], look: m ? 0.8 : 0, ...(p < 1 ? wl : {}) }), { y: p < 1 ? wl.bob : 0, res: 'mid' });
    const g = spring(seg(f, F.mofado - 3, F.mofado + 10), 9, 4); if (f >= F.mofado - 4) moldFx('pl', -0.05, 1.06, -1.5, 0.22 * Math.max(0.05, g), f, { mood: 'malicia', k: 1 }); }
  // ---------- B2: qualquer um jogaria fora ----------
  if (id === 'B2') { const tr = smooth(seg(f, s.a, F.fora)), stop = f >= F.fora + 4;
    card('fle', TAN, -1.75, -0.6, alive(f, 3, { expr: stop ? 'think' : 'disgust', prop: { kind: 'petri', side: -1 }, arms: [{ a: lerp(30, 70, tr) * (stop ? 0.6 : 1), e: 20 }, { a: 8, e: 6 }], look: stop ? -0.4 : -0.7 }), { res: 'hi' }); }
  // ---------- B3: olhou de perto ----------
  if (id === 'B3') { card('fle', TAN, -0.95, -0.7, alive(f, 3, { expr: f >= F.perto - 2 ? 'amazed' : 'think', prop: { kind: 'magnifier', side: 1, ang: -50 }, arms: [{ a: 8, e: 6 }, { a: 30, e: 130, front: true }], look: 0.2 })); }
  // ---------- C1 / C2: o mofo mata as bactérias ----------
  if (id === 'C1' || id === 'C2') { const c2 = id === 'C2', dead = c2 ? 1 : smooth(seg(f, F.morrido - 12, F.morrido + 2)), push = c2 ? smooth(seg(f, F.matava - 3, F.matava + 10)) : 0;
    fx('petri', 0, 1.55, -0.6, 0.62, `pt|${q(dead, 12)}|${q(push, 12)}|${q(t, 8)}|${c2 ? 'proud' : dead > 0.5 ? 'malicia' : 'grin'}`, (p) => petriTop(p, { dead, push, t: q(t, 8), mood: c2 ? 'proud' : dead > 0.5 ? 'malicia' : 'grin', k: c2 ? 1.25 : 1 })); }
  // ---------- C3: penicilina ----------
  if (id === 'C3') { const up = spring(seg(f, F.pen0 - 6, F.pen0 + 8), 8, 4);
    card('fle', K.FLEMING, 0.1, -0.7, alive(f, 3, { expr: f >= F.pen0 - 3 ? 'eureka' : 'proud', prop: { kind: 'petri', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 40 + 115 * up, e: 20 - 10 * up }] }));
    if (f >= F.pen0 - 3) { const k = seg(f, F.pen0 - 3, F.pen0 + 14); fx('spk', 0.55, 2.45, -0.6, 0.4, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); } }
  // ---------- D1: ninguém conseguia fabricar ----------
  if (id === 'D1') { const sh = f >= F.fabricar - 3 ? Math.sin(t * 22) : 0;
    fx('flask', 0.3, 1.45, -1.2, 0.55, 'flask', (p) => flaskDrop(p, 0), 0.06 * sh);
    card('fle', K.FLEMING, -0.4, -0.7, alive(f, 3, { expr: 'squint', arms: [{ a: 8, e: 6 }, { a: 25, e: 110, front: true }], look: 0.5 }), { res: 'hi' });
    card('lb0', K.LABMATE(0), 1.0, -0.85, alive(f, 4, { expr: f >= F.fabricar ? 'pained' : 'think', arms: [{ a: 30, e: 120, front: true }, { a: 30, e: 120, front: true }], look: -0.5 }), { res: 'mid' }); }
  // ---------- D2: mais de dez anos ----------
  if (id === 'D2') { const yrs = clamp(seg(f, s.a + 3, F.anos + 2));
    card('fle', K.FLEMING, -0.8, -0.7, alive(f, 3, { expr: f >= F.dez ? 'snore' : 'tired', arms: [{ a: 25, e: 110, front: true }, { a: 25, e: 110, front: true }], headTilt: f >= F.dez ? 10 : 0 }));
    if (f >= F.dez - 4) fx('web', -1.4, 2.35, -0.6, 0.5, 'web', web);
    for (let k = 0; k < 4; k++) { const ph = ((f - s.a) / 8 + k / 4) % 1, yr = 1929 + Math.min(11, Math.floor(yrs * 11 + k * 0.2));
      fx('cal' + k, -0.8 + 1.4 * (ph - 0.5) * (k % 2 ? 1 : -1), 2.5 - 0.3 * ph, -0.2, 0.3, `cal|${yr}`, (p) => calFx(p, yr), ph * 4 * (k % 2 ? 1 : -1)); } }
  // ---------- E1 / E2 / F1: o primeiro paciente ----------
  if (id === 'E1' || id === 'E2' || id === 'F1') {
    const xx = id === 'E2' && f >= F.xixi0 - 3, e1 = id === 'E1';
    card('pat', K.PATIENT, 99.8, -1.55, alive(f, 7, { expr: e1 ? (f >= F.pouco ? 'nervous' : 'hopeful') : xx ? 'embarrassed' : 'sheepish', arms: [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { y: 0.42, res: 'mid' });
    card('nur', K.NURSE(0), 100.75, -0.6, alive(f, 8, e1 ? { expr: f >= F.pouco ? 'squint' : 'smile', prop: { kind: 'syringe', side: 1, ang: 0 }, arms: [{ a: 8, e: 6 }, { a: 30, e: 120, front: true }], look: -0.3 }
      : id === 'F1' ? { expr: 'deadpan', arms: [{ a: 8, e: 6 }, { a: 50, e: 80, front: true }], look: 0, headTilt: 0 }
      : { expr: xx ? 'disgust' : 'smile', arms: [{ a: 8, e: 6 }, { a: 50, e: 80, front: true }], look: xx ? 0.6 : -0.3 }));
    if (e1 && f >= F.pouco - 3) { const g = spring(seg(f, F.pouco - 3, F.pouco + 8), 8, 4); fx('dose', 100.62, 1.2, -0.1, 0.12 * g, 'dose', (p) => flaskDrop(p, 0)); }
    if (!e1) { const g = id === 'F1' ? 1 : spring(seg(f, F.xixi0 - 4, F.xixi0 + 8), 8, 4); fx('jar', 101.2, 1.3 + 0.03 * Math.sin(t * 4), -0.15, 0.3 * Math.max(0.05, g), `jar|${id === 'F1' ? 'deadpan' : 'grin'}|${q(t, 8)}`, (p) => jarFace(p, { mood: id === 'F1' ? 'deadpan' : 'grin', t: q(t, 8) })); }
    if (false) card('doc', K.LABMATE(1), 99.0, -0.4, alive(f, 9, { expr: f >= F.pouco ? 'think' : 'neutral', prop: { kind: 'magnifier', side: 1, ang: 30 }, arms: [{ a: 8, e: 6 }, { a: 40, e: 90, front: true }], look: 0.5 }), { res: 'mid' }); }
  // ---------- F2: o xixi de bicicleta ----------
  if (id === 'F2') { const x = lerp(-118, -104, seg(f, s.a, s.b)); fx('bike', x, 0.95, 0.3, 0.75, `bike|${q(t, 15)}`, (p) => bikeJar(p, q(t, 15)), 0.03 * Math.sin(t * 14)); }
  // ---------- G1 / G2: o melão do mercado ----------
  if (id === 'G1') { const wl = walkLegs(t, 1.6, 0.3), p = seg(f, s.a, s.b);
    card('mary', K.MARY, lerp(198.6, 199.5, p), -0.6, alive(f, 11, { expr: 'think', arms: [{ a: 8, e: 6 }, { a: 25, e: 110, front: true }], look: Math.sin(t * 2.5), ...wl }), { y: wl.bob });
    card('ven', K.VENDOR, 201.0, -1.0, alive(f, 12, { expr: 'smile', arms: [{ a: 8, e: 6 }, { a: 60, e: 40 }], look: -0.4 }), { res: 'mid' }); }
  if (id === 'G2') { const up = spring(seg(f, s.a, s.a + 16), 8, 4), gl = smooth(seg(f, F.melão - 4, F.melão + 6));
    card('mary', K.MARY, 200, -0.6, alive(f, 11, { expr: f >= F.podre - 2 ? 'eureka' : 'amazed', arms: [{ a: 150 * up, e: 15 }, { a: 150 * up, e: 15 }] }));
    fx('melon', 200.15, 2.2 + 0.05 * Math.sin(t * 3), -0.55, 0.62, `mel|${q(t, 8)}|${q(gl, 10)}|${f >= F.rem3 - 4 ? 'proud' : f >= F.podre - 2 ? 'malicia' : 'grin'}`, (p) => melon(p, { t: q(t, 8), glow: gl, mood: f >= F.rem3 - 4 ? 'proud' : f >= F.podre - 2 ? 'malicia' : 'grin' })); }
  // ---------- W1: Segunda Guerra, soldados aos milhares ----------
  if (id === 'W1') { const ch = f >= F.milhares - 4;
    for (let i = 0; i < 3; i++) card('gi' + i, K.GI(i), -201.9 + i * 0.95, -0.8 + 0.35 * (i % 2), alive(f, 20 + i, { expr: ch ? 'relief_open' : i === 1 ? 'pained' : 'grin', arms: ch ? [{ a: 150, e: 10 }, { a: 150, e: 10 }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }] }), { y: ch ? 0.12 * Math.abs(Math.sin(t * 9 + i)) : 0, res: i === 1 ? 'hi' : 'mid' });
    card('nur', K.NURSE(1), -199.6, -0.4, alive(f, 25, { expr: 'smile', prop: { kind: 'syringe', side: -1, ang: -30 }, arms: [{ a: 40, e: 80, front: true }, { a: 8, e: 6 }], look: -0.5 }), { res: 'mid' }); }
  // ---------- N1: o prêmio Nobel ----------
  if (id === 'N1') { const up = spring(seg(f, F.nobel - 4, F.nobel + 10), 8, 4), div = f >= F.dividiu - 2;
    card('fle', K.FLEMING_TUX, 300, -0.9, alive(f, 3, { expr: f >= F.nobel - 4 ? 'proud' : 'smile', prop: { kind: 'medal', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 40 + 110 * up, e: 20 }] }));
    card('flo', K.TUX(0), 299.2, -1.25, alive(f, 4, { expr: div ? 'grin' : 'smile', arms: [{ a: 8, e: 6 }, { a: div ? 60 : 8, e: div ? 50 : 6, front: true }], look: 0.6 }), { res: 'mid' });
    card('cha', K.TUX(1), 300.8, -1.25, alive(f, 5, { expr: div ? 'grin' : 'smile', arms: [{ a: div ? 60 : 8, e: div ? 50 : 6, front: true }, { a: 8, e: 6 }], look: -0.6 }), { res: 'mid' });
    if (f >= F.nobel - 2) { const k = seg(f, F.nobel - 2, F.nobel + 14); fx('spk', 300.45, 2.6, -0.8, 0.45, `spk|${q(k, 12)}`, (p) => sparkleFx(p, k)); } }
  // ---------- K1: tudo porque não lavou a louça ----------
  if (id === 'K1') { card('fle', K.FLEMING, -0.15, -0.75, alive(f, 3, { expr: f >= F.lavou - 2 ? 'sheepish' : 'proud', arms: [{ a: 8, e: 6 }, { a: 70, e: 20 }], look: 0.6 }), { res: 'hi' });
    pileMolds(f, { mood: f >= F.louca2 - 2 ? 'wink' : 'proud', halo: true }); }
};
