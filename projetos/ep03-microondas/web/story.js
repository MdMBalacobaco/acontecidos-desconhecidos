// story.js — EP03 "O micro-ondas e os dois dólares" (≈39,5 s). Regras novas: corte a cada 2–4 s preso à ideia,
// nada parado por mais de 2 s (todo personagem respira, pisca, inclina; objetos animados), sem zoom lento para esticar.
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1184;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, n = 0) => { const h = WD.filter((x) => norm(x.w) === w); if (!h.length) throw new Error('palavra não achada: ' + w); return h[Math.min(n, h.length - 1)].f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  for (const w of ['imagine', 'bilhões', 'pessoas', 'receber', 'apenas', 'isso', 'estados', 'conta', 'doce', 'derreteu', 'perto', 'aparelho', 'curioso', 'trouxe', 'pipoca', 'estourou',
    'depois', 'testou', 'explodiu', 'cara', 'colega', 'pronto', 'nascia', 'forno', 'primeiro', 'quase', 'metros', 'pesava', 'quilos', 'detalhe', 'largou', 'escola', 'criança', 'aprendeu',
    'sozinho', 'empresa', 'patente', 'ele', 'recebeu', 'bônus', 'você', 'entregaria', 'dessas']) F[w] = at(w);
  F.percy0 = at('percy', 0); F.percy1 = at('percy', 1); F.percy3 = at('percy', 3); F.dois0 = at('dois', 0); F.dois2 = at('dois', 2); F.dois3 = at('dois', 3); F.e0 = at('e', 0); F.ovo1 = at('ovo', 1);
  F.o_primeiro = F.primeiro - 2; F.e_percy = F.percy3 - 12;
  const S = [['H1', 0], ['H2', F.e0 - 2], ['E1', F.estados - 2], ['L1', F.percy0 - 2], ['L3', F.doce - 3], ['L4', F.perto - 2], ['L5', F.trouxe - 2], ['L6', F.depois - 2],
    ['L7', F.explodiu - 4], ['L8', F.pronto - 2], ['L9', F.o_primeiro - 2], ['L10', F.pesava - 2], ['F1', F.detalhe - 2], ['F2', F.aprendeu - 2], ['O1', F.e_percy - 2],
    ['O2', F.ele - 2], ['O3', F.dois2 - 2], ['C1', F.você - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1;

const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.build}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
/** personagem vivo: respiração + peso + cabeça + piscadas por cima de qualquer pose (nunca congela) */
const alive = (f, seed, o = {}) => ({ ...o, seed, tilt: (o.tilt || 0) + 1.8 * Math.sin(f / 30 * 1.4 + seed), headTilt: (o.headTilt || 0) + 3 * Math.sin(f / 30 * 1.1 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.15 * Math.sin(f / 30 * 0.7 + seed) });
const fx = (id, x, y, z, s, key, draw, roll = 0, w = 300, h = 500) => placeCard({ id, x, y, z, s, w, h, key, blob: false, roll, draw });
const walkLegs = (t, sp = 1.8) => { const w = Math.sin(t * sp * 6.283); return { legs: { l: Math.max(0, w) * 0.35, r: Math.max(0, -w) * 0.35 }, bob: 0.025 * Math.abs(w) }; };

// ---------------- câmeras: enquadramento fixo por tomada; movimentos só com função (revelar, aproximar na reação) ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [0.4, 1.7, 61.8], [0.4, 1.6, 57.5], 42), k(F.bilhões - 6, [0.45, 1.72, 61.6], [0.4, 1.6, 57.5], 42), k(F.bilhões + 8, [1.5, 3.6, 68], [0, 2.6, 56], 44, 0, 'out'), k(E, [1.6, 3.6, 68.3], [0, 2.6, 56], 44)], f);
    case 'H2': return camFromKeys([k(s.a, [40.35, 1.62, 32.6], [40.2, 1.45, 30.4], 40), k(F.dois0 - 4, [40.35, 1.62, 32.6], [40.2, 1.45, 30.4], 40), k(F.dois0 + 6, [40.3, 1.6, 31.9], [40.2, 1.5, 30.4], 38, 0, 'out'), k(E, [40.3, 1.6, 31.9], [40.2, 1.5, 30.4], 38)], f, { kicks: [[F.dois0, 0.5]] });
    case 'E1': return camFromKeys([k(s.a, [64, 2.2, 6], [60, 6.5, -24], 44), k(E, [63.4, 2.3, 5.4], [60, 6.6, -24], 44)], f);
    case 'L1': return camFromKeys([k(s.a, [1.6, 1.65, 0.6], [-0.3, 1.35, -4.3], 42), k(F.conta - 3, [1.6, 1.65, 0.6], [-0.3, 1.35, -4.3], 42), k(F.conta + 6, [0.9, 1.55, -1.6], [0.0, 1.3, -4.3], 40, 0, 'out'), k(E, [0.9, 1.55, -1.65], [0.0, 1.3, -4.3], 40)], f);
    case 'L3': return camFromKeys([k(s.a, [0.3, 1.25, -2.6], [0.3, 1.2, -3.7], 40), k(E, [0.3, 1.22, -2.65], [0.3, 1.18, -3.7], 40)], f);
    case 'L4': return camFromKeys([k(s.a, [0.75, 1.68, -2.0], [0.35, 1.55, -3.7], 38), k(F.curioso - 3, [0.75, 1.68, -2.0], [0.35, 1.55, -3.7], 38), k(F.curioso + 5, [0.6, 1.66, -2.35], [0.35, 1.58, -3.7], 36, 0, 'out'), k(E, [0.6, 1.66, -2.35], [0.35, 1.58, -3.7], 36)], f);
    case 'L5': return camFromKeys([k(s.a, [2.4, 1.6, -0.5], [0.0, 1.3, -3.7], 42), k(F.estourou - 2, [2.4, 1.6, -0.5], [0.0, 1.3, -3.7], 42), k(F.estourou + 6, [2.0, 1.75, 0.2], [0.0, 1.45, -3.7], 46, 2, 'out'), k(E, [2.0, 1.75, 0.2], [0.0, 1.45, -3.7], 46, 2)], f, { kicks: [[F.estourou, 0.7]] });
    case 'L6': return camFromKeys([k(s.a, [3.0, 1.5, 0.5], [2.35, 1.15, -2.0], 42), k(E, [3.0, 1.5, 0.5], [2.35, 1.15, -2.0], 42)], f);
    case 'L7': return camFromKeys([k(s.a, [2.85, 1.62, -0.25], [2.85, 1.58, -1.6], 38), k(E, [2.85, 1.62, -0.3], [2.85, 1.58, -1.6], 38)], f, { kicks: [[F.explodiu, 1.4]] });
    case 'L8': return camFromKeys([k(s.a, [-3.2, 1.55, 1.3], [-3.25, 1.2, -2.3], 42), k(E, [-3.2, 1.55, 1.3], [-3.25, 1.2, -2.3], 42)], f);
    case 'L9': return camFromKeys([k(s.a, [1.4, 1.5, 5.8], [2.4, 1.1, 1.2], 44), k(E, [1.4, 1.5, 5.8], [2.4, 1.1, 1.2], 44)], f);
    case 'L10': return camFromKeys([k(s.a, [3.3, 0.45, 3.4], [2.6, 1.3, 1.2], 46, -4), k(E, [3.3, 0.45, 3.4], [2.6, 1.3, 1.2], 46, -4)], f, { kicks: [[F.quilos, 1.3]] });
    case 'F1': return camFromKeys([k(s.a, [-58.6, 1.4, -3.0], [-60, 1.6, -12], 42), k(E, [-58.7, 1.4, -3.2], [-60, 1.5, -11], 42)], f);
    case 'F2': return camFromKeys([k(s.a, [-60.05, 1.25, 31.6], [-60.0, 0.95, 29.2], 40), k(E, [-60.05, 1.25, 31.6], [-60.0, 0.95, 29.2], 40)], f);
    case 'O1': return camFromKeys([k(s.a, [40.6, 1.7, 33.6], [40.15, 1.25, 29.2], 42), k(F.patente - 3, [40.6, 1.7, 33.6], [40.15, 1.25, 29.2], 42), k(F.patente + 4, [39.9, 1.55, 31.4], [39.7, 0.95, 29.0], 40, 0, 'out'), k(E, [39.9, 1.55, 31.4], [39.7, 0.95, 29.0], 40)], f, { kicks: [[F.patente, 0.8]] });
    case 'O2': return camFromKeys([k(s.a, [40.2, 1.6, 33.2], [40.2, 1.35, 29.6], 42), k(E, [40.2, 1.6, 33.2], [40.2, 1.35, 29.6], 42)], f);
    case 'O3': return camFromKeys([k(s.a, [40.62, 1.6, 31.7], [40.62, 1.5, 30.4], 38), k(E, [40.62, 1.6, 31.7], [40.62, 1.5, 30.4], 38)], f);
    default: return camFromKeys([k(s.a, [-2.15, 1.62, 0.5], [-2.25, 1.45, -1.5], 38), k(F.dois3 - 2, [-2.15, 1.62, 0.5], [-2.25, 1.45, -1.5], 38), k(F.dois3 + 6, [-2.2, 1.62, 0.15], [-2.25, 1.5, -1.5], 36, 0, 'out'), k(FRAMES + 5, [-2.2, 1.62, 0.15], [-2.25, 1.5, -1.5], 36)], f);
  }
};
const LIGHT = { H1: 'day', H2: 'office', E1: 'day', F1: 'old', F2: 'candle', O1: 'office', O2: 'office', O3: 'office' };
const DOF = { H1: 0, H2: 12, E1: 0, L1: 8, L3: 14, L4: 12, L5: 8, L6: 10, L7: 12, L8: 10, L9: 4, L10: 6, F1: 6, F2: 10, O1: 8, O2: 9, O3: 13, C1: 12 };
const CENTER = { H1: [0, 58], H2: [40, 30], E1: [60, -16], F1: [-60, -10], F2: [-60, 29], O1: [40, 29], O2: [40, 29], O3: [40, 29] };
const SUBJ = { H2: [40.2, 1.5, 30.4], L1: [-0.3, 1.4, -3.9], L3: [0.3, 1.2, -3.7], L4: [0.35, 1.55, -3.7], L5: [-0.2, 1.4, -3.4], L6: [2.4, 1.2, -1.6], L7: [2.85, 1.58, -1.6], L8: [-3.0, 1.2, -2.0],
  L10: [2.6, 1.3, 1.2], F1: [-60, 1, -8], F2: [-59.6, 0.95, 29.2], O1: [40.2, 1.2, 29.6], O2: [40.2, 1.35, 29.8], O3: [40.62, 1.5, 30.4], C1: [-2.25, 1.5, -1.5] };

export const frame = (f) => {
  const s = shotAt(f), t = T(f);
  applyLight(LIGHTS[LIGHT[s.id] || 'lab'], CENTER[s.id] || [0, -2]);
  const bigIn = s.id === 'L9' ? easeOut(seg(f, s.a, s.a + 26)) : 1;
  worldAt(f, { magOn: ['L1', 'L3', 'L4', 'L5'].includes(s.id), big: s.id === 'L9' || s.id === 'L10', bigY: s.id === 'L10' ? 0.05 * Math.max(0, Math.sin(Math.PI * seg(f, F.quilos - 6, F.quilos + 2))) : 0,
    ovenOn: s.id === 'L8' || s.id === 'C1' ? 1 : 0, ketPop: s.id === 'L7' ? spring(seg(f, F.explodiu - 1, F.explodiu + 12), 9, 4) * (1 - seg(f, F.explodiu + 20, F.explodiu + 40)) : 0,
    seal: (s.id === 'O1' && f >= F.patente - 1) || s.id === 'O2' || s.id === 'O3', safeSpin: s.id === 'O1' ? seg(f, F.patente + 8, s.b) : 0 });
  if (WORLD.big) { WORLD.big.position.x = lerp(4.6, 2.6, bigIn); }
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[s.id]; const sj = SUBJ[s.id] || c.look; post.focus = Math.hypot(c.pos[0] - sj[0], c.pos[1] - sj[1], c.pos[2] - sj[2]);
  post.flash = SHOTS.filter((x) => x.id === 'E1' || x.id === 'F1' || x.id === 'O1').reduce((m, x) => Math.max(m, f >= x.a ? Math.max(0, 1 - (f - x.a) / 5) * 0.8 : 0), 0);
  post.vignette = s.id === 'F1' || s.id === 'F2' ? 0.38 : 0.22;
  beginCards(); cast(f, s, t); endCards();
};

const cast = (f, s, t) => {
  const id = s.id;
  // ---------- gancho: parede de micro-ondas, gente com pipoca ----------
  if (id === 'H1') for (let i = 0; i < 22; i++) {
    const r = Math.floor(i / 11), x = -7 + (i % 11) * 1.35 + r * 0.6, z = 58.2 + r * 1.6, o = i % 2 ? K.WOMAN(i * 3) : K.PEASANT(i * 5);
    const o2 = { ...o, hat: i % 3 ? 'hair' : o.hat, hair: ['#2b211b', '#a86a35', '#5a3b2a', '#d9b46a'][i % 4] };
    const chew = Math.sin(t * 8 + i) > 0;
    card('fan' + i, o2, x, z, alive(f, 700 + i, { expr: f > F.bilhões ? ['grin', 'laugh', 'smile_closed', 'dance'][i % 4] : 'smile', arms: [{ a: 40, e: 70, front: true }, { a: 40 + 50 * (chew ? 1 : 0.4), e: 80, front: true }], prop: { kind: 'bag', side: -1 } }), { res: 'lo' });
    if (f > F.bilhões) { const ph = (t * 0.8 + i * 0.37) % 1; fx('pc' + i, x - 0.25 + 0.3 * Math.sin(i), 1.4 + ph * 1.2, z + 0.05, 0.1, `pcf${i % 3}`, (g) => K.popcorn(new K.Pen(g), 1, i % 3), ph * 6); }
  }
  // ---------- Percy recebendo 2 dólares (gancho, parte 2) ----------
  if (id === 'H2') { const low = f >= F.dois0 - 2;
    card('percyH', K.PERCY, 40.2, 30.4, alive(f, 11, { expr: f < F.receber + 4 ? 'hopeful' : low ? 'deadpan' : 'nervous', prop: { kind: 'bills', side: 1, heat: t }, arms: [{ a: 10, e: 8 }, { a: 42, e: 88, front: true }], noBrows: false })); }
  // ---------- fábrica: fumaça da chaminé ----------
  if (id === 'E1') for (let n = 0; n < 6; n++) { const ph = (t * 0.35 + n / 6) % 1, [cx, cy, cz] = WORLD.chimney;
    fx('smoke' + n, cx + ph * 2.5, cy + ph * 6, cz, 0.9 + ph * 1.4, 'smoke', (g) => { g.fillStyle = 'rgba(235,235,240,0.85)'; for (const [x, y, r] of [[300, 520, 160], [200, 600, 120], [400, 610, 130]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }); }
  // ---------- laboratório: colegas sempre trabalhando ao fundo ----------
  const inLab = id[0] === 'L' || id === 'C1';
  if (inLab && !['L3'].includes(id)) {
    const sw = Math.sin(t * 5);
    if (!['L7'].includes(id)) card('mateA', K.LABMATE(0), 3.4, -4.0, alive(f, 21, { expr: id === 'L5' && f > F.estourou ? 'amazed' : id === 'L8' ? 'grin' : 'squint', arms: [{ a: 30, e: 70, front: true }, { a: 35 + 8 * sw, e: 80, front: true }], prop: { kind: 'screwdriver', side: 1, ang: -30 + 20 * sw }, facing: -1 }), { res: 'mid' });
    if (!['L6', 'L7'].includes(id)) card('mateB', K.LABMATE(1), id === 'L8' ? -1.85 : 3.3, id === 'L8' ? -2.9 : -2.3, alive(f, 22, { expr: id === 'L5' && f > F.estourou ? 'amazed' : id === 'L8' ? 'disgust' : 'suspicious', goo: id === 'L8' || id === 'C1' ? 0.85 : 0,
      arms: id === 'L8' ? [{ a: 40, e: 100, front: true }, { a: 10, e: 8 }] : [{ a: 10, e: 8 }, { a: 28, e: 120, front: true }] }), { res: 'mid' });
  }
  // ---------- Percy no magnetron ----------
  if (id === 'L1') { const sw = Math.sin(t * 6);
    card('percy', K.PERCY, -0.25, -3.55, alive(f, 11, { expr: f < F.conta ? 'squint' : 'proud', prop: { kind: 'screwdriver', side: 1, ang: -50 + 25 * sw }, arms: [{ a: 10, e: 8 }, { a: 55 + 6 * sw, e: 70, front: true }], facing: -1 }));
    for (let n = 0; n < 3; n++) { const ph = (t * 2 + n / 3) % 1; fx('spk' + n, -0.15 + 0.2 * Math.sin(n * 2 + t), 2.0 + ph * 0.3, -4.1, 0.1 + 0.05 * Math.sin(t * 20 + n), `spk${n}`, (g) => K.fxBurst(new K.Pen(g), 0.6, '#e0c0ff', 8)); }
  }
  if (id === 'L3') fx('pocket', 0.3, 0.7, -3.7, 0.52, `pk|${q(seg(f, F.derreteu - 6, F.perto), 30)}|${q(t, 15)}`, (g) => K.pocketInsert(new K.Pen(g), seg(f, F.derreteu - 6, F.perto), t), 0, 600, 1000);
  if (id === 'L4') { const cur = f >= F.curioso - 2;
    card('percy', K.PERCY, 0.35, -3.7, alive(f, 11, cur ? { expr: 'suspicious', arms: [{ a: 10, e: 8 }, { a: 28, e: 128, front: true }], look: 0.4 } : { expr: f < F.aparelho ? 'shock' : 'think', arms: [{ a: 30, e: 100, front: true }, { a: 10, e: 8 }], look: f < F.aparelho ? -0.6 : 0.8, headTilt: -6 })); }
  if (id === 'L5') { const pop = f >= F.estourou - 1;
    card('percy', K.PERCY, -0.2, -3.4, alive(f, 11, { expr: pop ? 'eureka' : 'hopeful', prop: { kind: 'bag', side: 1 }, arms: [{ a: 10, e: 8 }, { a: 48, e: 70, front: true }], facing: -1, look: -0.4 }), { y: pop ? 0.06 * Math.max(0, Math.sin(Math.PI * seg(f, F.estourou, F.estourou + 8))) : 0 });
    if (pop) for (let n = 0; n < 16; n++) { const p0 = seg(f, F.estourou - 1 + (n % 5), F.estourou + 22 + (n % 7)), a = n * 2.4, vx = Math.cos(a) * (0.6 + 0.5 * rnd(n, 1)), vy = 1.1 + rnd(n, 2);
      if (p0 > 0) fx('pop' + n, -0.15 + vx * p0, 1.3 + vy * p0 - 1.6 * p0 * p0, -3.75 + 0.4 * rnd(n, 3), 0.1, `pp${n % 3}|${p0 > 0.12 ? 1 : 0}`, (g) => K.popcorn(new K.Pen(g), p0 > 0.12 ? 1 : 0.2, n % 3), p0 * 8 + n); } }
  // ---------- o ovo ----------
  if (id === 'L6' || id === 'L7') {
    const boom = f >= F.explodiu - 1, gk = boom ? Math.min(1, seg(f, F.explodiu - 1, F.explodiu + 10) + 0.3) : 0;
    card('peer', K.LABMATE(1), 2.85, -1.6, alive(f, 22, { expr: !boom ? (id === 'L6' ? 'suspicious' : 'squint') : (f < F.explodiu + 8 ? 'shock' : 'disgust'), goo: gk, arms: boom ? [{ a: 60, e: 40 }, { a: 60, e: 40 }] : [{ a: 35, e: 60, front: true }, { a: 10, e: 8 }], tilt: boom ? -8 : 8, look: -0.6 }), { y: boom ? 0.05 * Math.max(0, Math.sin(Math.PI * seg(f, F.explodiu, F.explodiu + 6))) : 0 });
    if (id === 'L6') card('percy', K.PERCY, 1.65, -1.45, alive(f, 11, { expr: 'proud', prop: { kind: 'egg', side: 1 }, arms: [{ a: 10, e: 8 }, { a: 40, e: 80, front: true }], facing: 1 }));
    if (boom && id === 'L7') for (let n = 0; n < 8; n++) { const p0 = seg(f, F.explodiu - 1, F.explodiu + 14), a = -0.3 + n * 0.8;
      fx('goo' + n, 2.85 + Math.cos(a) * 0.55 * p0, 1.62 + Math.sin(a) * 0.45 * p0 - 0.3 * p0 * p0, -1.55, 0.06 * (1 - 0.4 * p0), `gb${n % 2}`, (g) => { const p = new K.Pen(g); p.ell(150, 300, 70, 60, n % 2 ? '#ffc42a' : '#fff6dc', 9); }); }
  }
  // ---------- nasce o forno ----------
  if (id === 'L8') { const sw = Math.sin(t * 4);
    card('percy', K.PERCY, -3.62, -1.85, alive(f, 11, { expr: f < F.forno ? 'proud' : 'eureka', arms: [{ a: 10, e: 8 }, { a: 85 + 10 * sw, e: -10, front: true }], facing: 1 }));
    for (let n = 0; n < 5; n++) { const ph = (t * 1.5 + n / 5) % 1; fx('ovpop' + n, -3.1 + 0.25 * Math.sin(n * 3 + t), 1.25 + 0.18 * Math.abs(Math.sin(ph * Math.PI)), -2.13, 0.06, `opp${n % 3}`, (g) => K.popcorn(new K.Pen(g), 1, n % 3), ph * 6); }
    for (let n = 0; n < 4; n++) { const ph = (t * 0.7 + n / 4) % 1; fx('stm' + n, -3.0 + 0.1 * n, 1.5 + ph * 0.6, -2.4, 0.14 * (1 - ph), 'stm', (g) => { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(150, 300, 90, 0, 7); g.fill(); }); }
  }
  // ---------- o primeiro micro-ondas: quase 2 m, 340 kg ----------
  if (id === 'L9' || id === 'L10') { const strain = id === 'L10';
    card('percy', K.PERCY, 1.55, 1.6, alive(f, 11, { expr: strain ? 'amazed' : 'shock', look: 0.6, headTilt: -10, arms: [{ a: 10, e: 8 }, { a: 25, e: 125, front: true }] }));
    [[3.35, 1.3, 0], [3.45, 0.55, 1]].forEach(([x, z, i]) => { const push = 0.6 + 0.4 * Math.abs(Math.sin(t * 3 + i));
      card('mover' + i, K.LABMATE(i + 1), x, z, alive(f, 30 + i, { expr: strain && f >= F.quilos - 2 ? 'pained' : 'nervous', sweat: 1, arms: [{ a: 80 * push, e: 10, front: true }, { a: 80 * push, e: 10, front: true }], tilt: (i ? 1 : -1) * 10 * push }), { res: 'mid' }); }); }
  // ---------- flashback: Percy menino ----------
  if (id === 'F1') { const wt = seg(f, s.a, s.b), wl = walkLegs(t, 1.6);
    card('kidP', K.KID_PERCY, -60 + 0.3 * Math.sin(t), -10.6 + wt * 3.2, alive(f, 40, { expr: f < F.criança ? 'nervous' : 'proud', ...wl, prop: { kind: 'book', side: 1, heat: t }, arms: [{ a: 20 + 12 * Math.sin(t * 8), e: 10 }, { a: 40, e: 80, front: true }], look: f < F.escola ? -0.7 : 0 }), { y: wl.bob });
    [[-62.2, -9.0, 0], [-57.8, -9.2, 1]].forEach(([x, z, i]) => card('pupil' + i, { ...(i ? K.WOMAN(9) : K.PEASANT(11)), build: 'kid' }, x, z, alive(f, 45 + i, { expr: 'shock', arms: [{ a: 120 + 25 * Math.sin(t * 7 + i), e: 10 }, { a: 10, e: 8 }] }), { res: 'mid' })); }
  if (id === 'F2') { const got = f >= F.sozinho - 2;
    card('kidP', K.KID_PERCY, -60.35, 29.6, alive(f, 40, { expr: got ? 'eureka' : 'think', prop: { kind: got ? 'screwdriver' : 'book', side: 1, ang: -40 + 20 * Math.sin(t * 6), heat: t }, arms: [{ a: 40, e: 80, front: true }, { a: got ? 130 : 40, e: got ? 20 : 80, front: !got }] })); }
  // ---------- escritório: a patente e os dois dólares ----------
  if (id === 'O1' || id === 'O2' || id === 'O3') {
    const stamp = id === 'O1' ? Math.max(0, Math.sin(Math.PI * seg(f, F.patente - 8, F.patente + 2))) : 0;
    const hand = id === 'O2' ? smooth(seg(f, F.recebeu - 2, F.bônus + 6)) : id === 'O3' ? 1 : 0;
    card('boss', K.BOSS, 39.6, 28.3, alive(f, 50, { expr: id === 'O1' ? 'proud' : 'grin', prop: id === 'O1' ? { kind: 'stamp', side: 1 } : hand > 0.4 && id === 'O2' ? { kind: 'bills', side: 1, heat: t } : null,
      arms: id === 'O1' ? [{ a: 10, e: 8 }, { a: 40 + 50 * stamp, e: 90 - 60 * stamp, front: true }] : [{ a: 10, e: 8 }, { a: 25 + 55 * hand, e: 40, front: true }], facing: 1 }), { res: id === 'O3' ? 'mid' : 'hi' });
    const pExpr = id === 'O1' ? (f < F.empresa ? 'hopeful' : f < F.patente ? 'smile' : 'shock') : id === 'O2' ? (hand < 0.6 ? 'hopeful' : 'nervous') : 'deadpan';
    card('percyO', K.PERCY, id === 'O3' ? 40.62 : 40.7, 30.4, alive(f, 11, { expr: pExpr, prop: id === 'O3' ? { kind: 'bills', side: 1, heat: t } : null, arms: id === 'O3' ? [{ a: 10, e: 8 }, { a: 42, e: 88, front: true }] : [{ a: 30, e: 60, front: true }, { a: 30, e: 60, front: true }], facing: -1, look: id === 'O3' ? 0 : -0.5 }));
    if (id === 'O3') for (let n = 0; n < 1; n++) { const ph = (t * 1.2) % 1; fx('fly', 40.9 + 0.2 * Math.sin(t * 7), 1.95 + 0.08 * Math.sin(t * 11), 30.35, 0.05, 'fly', (g) => { const p = new K.Pen(g); p.ell(150, 300, 50, 40, '#1b1512', 0); p.ell(110, 250, 45, 26, 'rgba(220,235,255,0.8)', 6); p.ell(190, 250, 45, 26, 'rgba(220,235,255,0.8)', 6); }); }
  }
  // ---------- CTA: Percy encara a câmera com os 2 dólares; o forno pipocando atrás ----------
  if (id === 'C1') { const eb = f >= F.dois3 - 2;
    card('percyC', K.PERCY, -2.25, -1.5, alive(f, 11, { expr: f < F.entregaria ? 'deadpan' : eb ? 'suspicious' : 'hopeful', prop: { kind: 'bills', side: 1, heat: t }, arms: [{ a: 10, e: 8 }, { a: 42 + 6 * Math.sin(t * 3), e: 88, front: true }], look: 0 }));
    for (let n = 0; n < 4; n++) { const ph = (t * 1.5 + n / 4) % 1; fx('ctapop' + n, -3.1 + 0.25 * Math.sin(n * 3 + t), 1.25 + 0.18 * Math.abs(Math.sin(ph * Math.PI)), -2.13, 0.06, `opp${n % 3}`, (g) => K.popcorn(new K.Pen(g), 1, n % 3), ph * 6); }
  }
};
