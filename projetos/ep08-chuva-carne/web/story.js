// story.js — EP08 "A Chuva de Carne" (≈41 s). Quadro 0 em ação (vizinho de boca aberta pegando carne que cai do céu), corte a
// cada ~1,5–3 s, re-gancho em "Mas de onde veio essa carne?" (olham pro céu vazio), urubu de óculos escuros na revelação e final
// em laço (o mesmo vizinho de boca aberta, agora com um prato, e um urubu piscando lá no alto).
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1239;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['provou'], ['manhã'], ['a', 'a_dona'], ['carne', 'carne1'], ['pedaços'], ['dez'], ['por'], ['quintal', 'quintal2'], ['aí'], ['sensata'], ['provaram'], ['veredito'], ['carneiro'], ['veado'], ['mas'],
    ['guardaram'], ['um', 'um_cient'], ['alga'], ['outro'], ['era', 'era_carne'], ['pulmão'], ['a', 'a_expl'], ['urubu'], ['quando'], ['assusta'], ['vomita'], ['leve'], ['voando'], ['um', 'um_bando'],
    ['aliviou'], ['ou'], ['vômito'], ['manda'], ['prato']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['A1', F.manhã - 2], ['A2', F.a_dona - 2], ['B1', F.pedaços - 2], ['B2', F.por - 2], ['C1', F.aí - 2], ['C2', F.veredito - 2], ['D1', F.mas - 2], ['E1', F.guardaram - 2],
    ['E2', F.um_cient - 2], ['E3', F.outro - 2], ['E4', F.era_carne - 2], ['F0', F.a_expl - 2], ['F1', F.urubu - 2], ['F2', F.quando - 2], ['G1', F.um_bando - 2], ['H2', F.ou - 2], ['Z1', F.manda - 2]];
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
const chewExpr = (f, base = 'smile_closed') => (Math.floor(f / 4) % 2 ? 'lick' : base);
const GREEN = '#9ac47a';
const N0 = K.NEIGHBOR(0), N1 = K.NEIGHBOR(1), N0G = { ...N0, skin: GREEN }, N1G = { ...N1, skin: GREEN };

// ---------------- desenhos de efeito (espaço 300x500) ----------------
const chunkFx = (id, x, y, z, s, i, roll) => fx(id, x, y, z, s, `mc|${i % 4}`, (p) => K.meatChunk(p, (i % 4) + 1, 1.5), roll);
/** chuva de carne: n pedaços caindo em ciclo sobre a área (cx±w/2, cz±d/2), de top até o chão; k = fração ativa */
const rain = (f, tag, cx, cz, w, d, n, top, k = 1, s = 0.22, sp = 1.0) => { const t = T(f);
  for (let i = 0; i < Math.round(n * k); i++) { const per = 0.9 + 0.5 * rnd(i, 4), ph = (((t * sp) / per + rnd(i, 1)) % 1), y = top - ph * (top + 0.2);
    if (y < 0.05) continue; chunkFx(tag + i, cx + (rnd(i, 2) - 0.5) * w, y, cz + (rnd(i, 3) - 0.5) * d, s * (0.8 + 0.4 * rnd(i, 5)), i, t * (2 + 2 * rnd(i, 6)) + i); } };
const splash = (p, k) => { for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI, r = 30 + 120 * k; p.ell(150 + r * Math.cos(a), 330 + r * 0.8 * Math.sin(a) + 160 * k * k, 12 * (1 - k) + 3, 16 * (1 - k) + 4, '#e8d8a0', 4); } };
const rulerFx = (p, k) => { p.g.save(); p.g.globalAlpha = Math.min(1, k * 2); p.poly([[20, 360], [280, 360], [280, 420], [20, 420]], '#f2d43a', 6);
  for (let i = 0; i <= 10; i++) p.stroke([[34 + i * 23.2, 360], [34 + i * 23.2, i % 5 ? 382 : 396]], 4); p.g.fillStyle = '#241726'; p.g.font = 'bold 34px sans-serif'; p.g.textAlign = 'center';
  p.g.fillText('10 cm', 150, 455); p.g.restore(); };
const qmark = (p, t) => { p.g.save(); p.g.translate(150, 300 + 10 * Math.sin(t * 4)); p.g.rotate(0.15 * Math.sin(t * 3)); p.g.fillStyle = '#ffffff'; p.g.strokeStyle = '#241726'; p.g.lineWidth = 14;
  p.g.font = 'bold 200px sans-serif'; p.g.textAlign = 'center'; p.g.strokeText('?', 0, 70); p.g.fillText('?', 0, 70); p.g.restore(); };
const balloon = (p, inner, t) => { for (const [x, y, r] of [[60, 470, 12], [90, 430, 20]]) p.ell(x, y, r, r, '#ffffff', 5);
  const pts = []; for (let i = 0; i < 12; i++) pts.push([150 + 118 * Math.cos(i * 0.524), 270 + 112 * Math.sin(i * 0.524)]); for (const [x, y] of pts) p.ell(x, y, 46, 42, '#ffffff', 6); for (const [x, y] of pts) p.ell(x, y, 40, 36, '#ffffff', 0);
  p.ell(150, 270, 118, 110, '#ffffff', 0); p.g.save(); p.g.translate(150, 270); p.g.scale(0.62, 0.62); p.g.translate(-150, -300); inner(p); p.g.restore(); };
const scope = (p, k, lungK, t) => { p.poly([[-20, -20], [320, -20], [320, 520], [-20, 520]], '#141218', 0); const R = 100, C = [150, 260];
  p.ell(C[0], C[1], R, R, '#f4d8d0', 0);
  p.clip(Array.from({ length: 48 }, (_, i) => [C[0] + R * Math.cos(i * 0.1309), C[1] + R * Math.sin(i * 0.1309)]), () => { for (let i = 0; i < 12; i++) { const pts = []; for (let j = 0; j < 10; j++) pts.push([40 + j * 25, 160 + i * 18 + 7 * Math.sin(j * 0.8 + i + t * 1.5)]); p.stroke(pts, 7, i % 3 ? '#d96a70' : '#c9474a'); } });
  p.ell(C[0], C[1], R, R, null, 7); p.arc(C[0], C[1], R - 14, R - 14, 200, 250, 5, 'rgba(255,255,255,0.6)');
  if (lungK > 0) { p.g.save(); p.g.translate(C[0], C[1] + 6); p.g.scale(0.36 * lungK, 0.36 * lungK); p.g.translate(-150, -310); K.lung(p, { t }); p.g.restore(); } };
const microscope = (p) => { p.poly([[70, 470], [230, 470], [220, 440], [80, 440]], '#3a2e24', 6); p.stroke([[190, 440], [200, 330], [170, 250]], 22, INKC); p.stroke([[190, 440], [200, 330], [170, 250]], 14, '#c9a043');
  p.poly([[90, 360], [190, 360], [190, 374], [90, 374]], '#2b2f3a', 5); p.g.save(); p.g.translate(150, 240); p.g.rotate(-0.45); p.poly([[-16, -110], [16, -110], [18, 60], [-18, 60]], '#e2bc5a', 6);
  p.poly([[-22, -130], [22, -130], [22, -108], [-22, -108]], '#2b2f3a', 5); p.poly([[-12, 60], [12, 60], [8, 90], [-8, 90]], '#8a8f96', 5); p.g.restore(); };
const INKC = '#241726';
const smokePuffs = (p, t) => { for (let i = 0; i < 4; i++) { const ph = (t * 0.4 + i / 4) % 1; p.ell(150 + 30 * Math.sin(ph * 5 + i), 460 - ph * 400, 30 + 50 * ph, 26 + 40 * ph, `rgba(240,240,240,${0.8 * (1 - ph)})`, 0); } };
const sparkleFx = (p, k) => { for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 40 + 90 * k, x = 150 + r * Math.cos(a), y = 300 + r * Math.sin(a), s = 18 * (1 - k) + 4; p.poly([[x, y - s * 2], [x + s * 0.5, y - s * 0.5], [x + s * 2, y], [x + s * 0.5, y + s * 0.5], [x, y + s * 2], [x - s * 0.5, y + s * 0.5], [x - s * 2, y], [x - s * 0.5, y - s * 0.5]], '#ffe27a', 4); } };
const bang = (p, k) => { p.g.save(); p.g.globalAlpha = 1 - k; for (let i = 0; i < 8; i++) { const a = i * 0.785; p.stroke([[150 + 50 * Math.cos(a), 300 + 50 * Math.sin(a)], [150 + (90 + 80 * k) * Math.cos(a), 300 + (90 + 80 * k) * Math.sin(a)]], 10, '#ffffff'); } p.g.restore(); };
const label = (p, txt) => { p.poly([[40, 240], [260, 240], [260, 330], [40, 330]], '#f4efe2', 5); p.g.fillStyle = '#241726'; p.g.font = 'bold 50px sans-serif'; p.g.textAlign = 'center'; p.g.fillText(txt, 150, 305); };
/** urubu pousado no galho (pés no galho) */
const VS = 0.9, vultAt = (id, f, o, dy = 0, dx = 0) => fx(id, WORLD.perch[0] + dx, WORLD.perch[1] + 0.08 + 0.765 * VS + dy, WORLD.perch[2] + 0.05, VS,
  `v|${JSON.stringify(o, (k, v) => (typeof v === 'number' ? q(v, 12) : v))}`, (p) => K.vulture(p, o), o.roll || 0);

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [0.25, 0.95, 2.4], [0.2, 1.9, -1], 42, -3), k(F.provou - 3, [0.22, 1.05, 2.0], [0.2, 1.85, -1], 40, -2), k(F.provou + 4, [0.2, 1.45, 1.1], [0.2, 1.65, -1], 38, 0, 'out'), k(E, [0.2, 1.45, 1.05], [0.2, 1.65, -1], 38)], f, { kicks: [[2, 0.5], [F.provou, 0.6]] });
    case 'A1': return camFromKeys([k(s.a, [3.2, 3.4, 9.0], [-1.0, 2.6, -5], 46), k(E, [2.2, 2.4, 7.8], [-1.4, 1.4, -4], 46)], f, {});
    case 'A2': return camFromKeys([k(s.a, [0.9, 1.5, 2.6], [1.0, 1.15, -2], 42), k(F.carne1 - 3, [0.95, 1.45, 2.0], [1.05, 1.1, -2], 40), k(F.carne1 + 4, [1.1, 1.3, 0.8], [1.1, 1.05, -2], 38, 0, 'out'), k(E, [1.1, 1.3, 0.75], [1.1, 1.05, -2], 38)], f, { kicks: [[F.carne1, 0.7]] });
    case 'B1': return camFromKeys([k(s.a, [-6.45, 1.3, 1.0], [-6.45, 0.9, -0.6], 40), k(E, [-6.45, 1.25, 0.7], [-6.45, 0.9, -0.6], 38)], f, { kicks: [[F.dez, 0.4]] });
    case 'B2': return camFromKeys([k(s.a, [0.2, 1.9, 6.2], [0.0, 1.1, -2], 46, -2), k(E, [-0.2, 1.7, 5.2], [-0.2, 1.0, -2], 46, 2)], f, { kicks: [[F.quintal2, 0.4]] });
    case 'C1': return camFromKeys([k(s.a, [5.4, 1.55, 3.2], [5.4, 1.3, -0.6], 40), k(F.provaram - 3, [5.4, 1.55, 2.8], [5.4, 1.35, -0.6], 40), k(F.provaram + 4, [5.35, 1.7, 1.6], [5.35, 1.65, -0.6], 38, 0, 'out'), k(E, [5.35, 1.7, 1.55], [5.35, 1.65, -0.6], 38)], f, { kicks: [[F.provaram, 0.7]] });
    case 'C2': return camFromKeys([k(s.a, [5.4, 1.95, 3.0], [5.4, 2.0, -0.6], 42), k(E, [5.4, 2.0, 2.7], [5.4, 2.05, -0.6], 42)], f, { kicks: [[F.carneiro, 0.4], [F.veado, 0.4]] });
    case 'D1': return camFromKeys([k(s.a, [5.4, 0.5, 1.6], [5.4, 3.4, -1.6], 48, 4), k(E, [5.4, 0.45, 1.3], [5.4, 3.8, -1.6], 50, 8)], f, {});
    case 'E1': return camFromKeys([k(s.a, [100.6, 2.3, 0.7], [100.6, 2.2, -2.45], 40), k(E, [100.65, 2.3, 0.25], [100.65, 2.2, -2.45], 38)], f, {});
    case 'E2': return camFromKeys([k(s.a, [99.95, 1.6, 2.4], [99.95, 1.5, -1], 42), k(F.alga - 3, [99.95, 1.6, 2.1], [99.95, 1.55, -1], 42), k(F.alga + 4, [99.95, 1.75, 1.4], [99.95, 1.8, -1], 40, 0, 'out'), k(E, [99.95, 1.75, 1.35], [99.95, 1.8, -1], 40)], f, { kicks: [[F.alga, 0.5]] });
    case 'E3': return camFromKeys([k(s.a, [100.85, 1.5, 1.9], [100.85, 1.3, -1.6], 42), k(E, [100.9, 1.45, 1.4], [100.9, 1.25, -1.6], 40)], f, {});
    case 'E4': return camFromKeys([k(s.a, [100.8, 1.78, 2.7], [100.8, 1.78, 0], 40), k(E, [100.8, 1.78, 2.5], [100.8, 1.78, 0], 40, 4)], f, { kicks: [[F.era_carne + 6, 0.4], [F.pulmão, 0.8]] });
    case 'F0': return camFromKeys([k(s.a, [100.6, 1.65, 2.9], [100.6, 1.55, -1], 42), k(E, [100.6, 1.65, 2.5], [100.6, 1.6, -1], 42)], f, {});
    case 'F1': return camFromKeys([k(s.a, [-99.85, 3.6, 0.1], [-99.85, 3.55, -1.5], 38), k(E, [-99.85, 3.6, -0.15], [-99.85, 3.55, -1.5], 36)], f, { kicks: [[F.urubu, 0.8]] });
    case 'F2': return camFromKeys([k(s.a, [-100, 3.25, 1.9], [-100, 3.25, -1.5], 42), k(F.vomita - 3, [-99.95, 3.3, 1.6], [-99.95, 3.3, -1.5], 42), k(F.vomita + 4, [-99.85, 3.4, 0.9], [-99.85, 3.4, -1.5], 40, 0, 'out'),
      k(F.voando, [-99.85, 3.5, 1.1], [-99.85, 3.6, -1.5], 42), k(E, [-99.85, 4.2, 1.6], [-99.85, 4.6, -1.5], 44)], f, { kicks: [[F.assusta, 0.7], [F.vomita, 0.6]] });
    case 'G1': return camFromKeys([k(s.a, [0.5, 0.7, 6.0], [0.0, 4.6, -6], 50, -2), k(E, [-0.3, 0.7, 5.2], [-0.3, 4.2, -6], 50, 2)], f, { kicks: [[F.aliviou, 0.6]] });
    case 'H2': return camFromKeys([k(s.a, [5.4, 1.62, 2.6], [5.4, 1.5, -0.6], 40), k(F.vômito - 3, [5.4, 1.65, 2.2], [5.4, 1.55, -0.6], 40), k(F.vômito + 4, [5.4, 1.7, 1.45], [5.4, 1.65, -0.6], 38, 0, 'out'), k(E, [5.4, 1.7, 1.4], [5.4, 1.65, -0.6], 38)], f, { kicks: [[F.vômito, 0.8]] });
    default: return camFromKeys([k(s.a, [0.25, 0.95, 2.4], [0.2, 1.9, -1], 42, -3), k(F.prato - 3, [0.22, 1.0, 2.0], [0.2, 1.85, -1], 40, -2), k(F.prato + 4, [0.2, 1.2, 1.6], [0.2, 1.8, -1], 39, 0, 'out'), k(FRAMES + 5, [0.2, 1.2, 1.55], [0.2, 1.8, -1], 39)], f, { kicks: [[F.prato, 0.5]] });
  }
};

const LIGHT = { E1: 'study', E2: 'study', E3: 'study', E4: 'study', F0: 'study', D1: 'shade' };
const DOF = { H1: 10, A1: 4, A2: 8, B1: 14, B2: 5, C1: 8, C2: 10, D1: 6, E1: 12, E2: 8, E3: 8, E4: 16, F0: 6, F1: 12, F2: 10, G1: 4, H2: 10, Z1: 10 };
const CENTER = { E1: [100, -1], E2: [100, -1], E3: [100, -1], E4: [100, -1], F0: [100, -1], F1: [-100, -1], F2: [-100, -1] };
const MEAT = { H1: 0.35, A1: 0, A2: 0, B1: 0.3, C1: 0.85, C2: 0.85, D1: 0.9, G1: 0.9, H2: 0.9, Z1: 0.9 };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  applyLight(LIGHTS[LIGHT[id] || 'day'], CENTER[id] || [0, -1]);
  worldAt(f, { meat: id === 'B2' ? lerp(0.15, 0.8, seg(f, s.a, s.b)) : (MEAT[id] ?? 0) });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = 0; post.vignette = id === 'E4' ? 0.1 : 0.22;
  beginCards(); cast(f, s, t); endCards();
};

// ---------------- elenco por tomada ----------------
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1 / Z1: o vizinho de boca aberta embaixo da chuva de carne ----------
  if (id === 'H1' || id === 'Z1') { const z1 = id === 'Z1', key = z1 ? F.prato : F.provou, got = f >= key - 1;
    rain(f, 'r', 0.3, -1.2, 3.6, 2.4, 18, 4.2, 1, 0.22, 1.1);
    const expr = !got ? 'shock' : z1 ? 'eureka' : chewExpr(f, 'malicia');
    card('n0', N0, 0.2, -0.55, alive(f, 4, { expr, look: got && !z1 ? 0.6 : 0, headTilt: got ? 0 : -8, prop: z1 ? { kind: 'plate', side: 1 } : null,
      arms: z1 ? [{ a: 30, e: 40 }, { a: 140, e: 20 }] : [{ a: 120 + 10 * Math.sin(t * 5), e: 30 }, { a: 120 - 10 * Math.sin(t * 5), e: 30 }] }));
    // o pedaço que cai na boca / no prato
    const p = seg(f, key - 14, key), tx = z1 ? 0.7 : 0.2, ty = z1 ? 2.32 : 1.72; if (p < 1) chunkFx('bite', tx + 0.05 * (1 - p), lerp(4.0, ty, p * p), -0.4, 0.24, 1, t * 4);
    else if (z1) chunkFx('bite', tx, ty, -0.4, 0.24, 1, 0.3);
    if (z1 && f >= F.prato - 30) { const k = seg(f, F.prato - 30, FRAMES); fx('vfly', lerp(-1.4, 1.8, k), 3.3 + 0.15 * Math.sin(t * 3), -1.6, 0.45, `vf|${q(t, 10)}|${f >= F.prato ? 1 : 0}`, (pp) => K.vultureFly(pp, { t: q(t, 10), wink: f >= F.prato ? 1 : 0 })); }
    if (z1 && f >= F.prato) { const k = seg(f, F.prato, F.prato + 14); fx('spk', 0.7, 2.4, -0.3, 0.3, `spk|${q(k, 12)}`, (pp) => sparkleFx(pp, k)); } }
  // ---------- A1: a fazenda no Kentucky ----------
  if (id === 'A1') { card('wife', K.KY_WIFE, 0.6, -1.75, alive(f, 6, { expr: 'smile', prop: { kind: 'broom', side: 1, ang: 160 + 20 * Math.sin(t * 4) }, arms: [{ a: 8, e: 6 }, { a: 45 + 12 * Math.sin(t * 4), e: 50 }] }), { res: 'lo' });
    fx('chk', 2.6 + 0.3 * Math.sin(t * 0.8), 0.32, -0.2, 0.25, `chk|${Math.floor(t * 4) % 2}`, (p) => K.chicken(p, { mood: 'open', flap: 0, run: null, look: Math.floor(t * 4) % 2 }));
    fx('smoke', -7.0, 5.6, -8.0, 1.6, `sm|${q(t, 6)}`, (p) => smokePuffs(p, q(t, 6))); }
  // ---------- A2: ela fazia sabão… e cai carne no caldeirão ----------
  if (id === 'A2') { const hit = f >= F.carne1, st = hit ? 0 : Math.sin(t * 4);
    card('wife', K.KY_WIFE, 0.55, -1.7, alive(f, 6, { expr: hit ? 'shock' : 'smile', look: hit ? 0.5 : 0.3, prop: { kind: 'broom', side: 1, ang: 160 + 20 * st }, arms: [hit ? { a: 70, e: 80 } : { a: 8, e: 6 }, { a: 45 + 12 * st, e: 50 }] }));
    const [kx, ky, kz] = WORLD.kettle, p = seg(f, F.carne1 - 12, F.carne1); if (p < 1) chunkFx('kc', kx, lerp(3.2, ky, p * p), kz + 0.3, 0.26, 2, t * 5);
    if (hit) { const k = seg(f, F.carne1, F.carne1 + 12); if (k < 1) fx('spl', kx, ky + 0.25, kz + 0.35, 0.45, `spl|${q(k, 12)}`, (pp) => splash(pp, k)); chunkFx('kc', kx + 0.05, ky + 0.03, kz + 0.3, 0.24, 2, 0.2); } }
  // ---------- B1: pedaços de até dez centímetros ----------
  if (id === 'B1') { const p = seg(f, s.a, s.a + 10); chunkFx('wc', -6.45, lerp(2.4, 0.86, Math.min(1, p * p)), -0.35, 0.32, 3, 0.4 + (p < 1 ? t * 5 : 0));
    if (f >= F.dez - 6) { const k = seg(f, F.dez - 6, F.dez + 6); fx('rul', -6.45, 1.0 - 0.3 * (1 - easeOut(k)), -0.1, 0.36, `rul|${q(k, 12)}`, (pp) => rulerFx(pp, k)); }
    rain(f, 'r', -6.5, -1.4, 2.0, 1.0, 6, 2.5, 1, 0.2, 1.2); }
  // ---------- B2: chovendo no quintal inteiro ----------
  if (id === 'B2') { const p = seg(f, s.a, s.b), wl = walkLegs(t, 2.6, 0.45), ck = walkLegs(t, 4, 0.4);
    rain(f, 'r', 0, -1.5, 7, 4, 30, 5, 1, 0.24, 1.3);
    card('wife', K.KY_WIFE, lerp(-1.6, 1.0, p), -1.0, alive(f, 6, { expr: 'shock', arms: [{ a: 150, e: 40 }, { a: 150, e: 40 }], ...wl }), { y: wl.bob, res: 'mid' });
    fx('chk', lerp(2.2, -1.8, p), 0.32 + 0.05 * Math.abs(Math.sin(t * 12)), -0.2, 0.28, `chkr|${Math.floor(t * 8) % 4}`, (pp) => K.chicken(pp, { mood: 'shock', run: (Math.floor(t * 8) % 4) / 4, flap: Math.floor(t * 8) % 2 }), 0.1 * Math.sin(t * 12)); }
  // ---------- C1 / C2 / D1 / H2: os dois vizinhos ----------
  if (id === 'C1') { const pick = f >= F.sensata - 6, bite = f >= F.provaram - 2;
    for (const [i, o, x, z] of [[0, N0, 5.0, -0.6], [1, N1, 5.8, -0.7]]) {
      const arms = bite ? [{ a: 8, e: 6 }, { a: 35, e: 150, front: true }] : pick ? [{ a: 8, e: 6 }, { a: 40, e: 90, front: true }] : [{ a: 8, e: 6 }, { a: 8, e: 6 }];
      card('n' + i, o, x, z, alive(f, 4 + i, { expr: bite ? chewExpr(f + i * 2, 'malicia') : pick ? 'think' : 'amazed', look: bite ? (i ? -0.5 : 0.5) : pick ? (i ? -0.7 : 0.7) : 0, prop: pick ? { kind: 'meat', side: 1 } : null, arms }), { flip: i === 1 }); }
    rain(f, 'r', 5.4, -1.6, 2.6, 1.2, 6, 3.2, f < F.sensata ? 1 : 0.3, 0.2, 1.0); }
  if (id === 'C2') { const sh = f >= F.carneiro - 2, de = f >= F.veado - 2;
    for (const [i, o, x, z] of [[0, N0, 5.0, -0.6], [1, N1, 5.8, -0.7]])
      card('n' + i, o, x, z, alive(f, 4 + i, { expr: chewExpr(f + i * 3, i ? 'think' : 'proud'), look: i ? -0.3 : 0.3, arms: i ? [{ a: 8, e: 6 }, { a: 40, e: 120, front: true }] : [{ a: 8, e: 6 }, { a: 150, e: 30 }] }), { flip: i === 1 });
    if (sh) { const g = spring(seg(f, F.carneiro - 2, F.carneiro + 10), 8, 4); fx('bs', 4.9, 2.5, -0.4, 0.42 * g, `bs|${de ? 'angry' : 'open'}`, (p) => balloon(p, (pp) => K.sheep(pp, { mood: de ? 'angry' : 'open' }))); }
    if (de) { const g = spring(seg(f, F.veado - 2, F.veado + 10), 8, 4); fx('bd', 5.9, 2.55, -0.45, 0.42 * g, 'bd', (p) => balloon(p, (pp) => K.deer(pp, {}))); } }
  if (id === 'D1') { for (const [i, o, x, z] of [[0, N0, 5.0, -0.6], [1, N1, 5.8, -0.7]])
      card('n' + i, o, x, z, alive(f, 4 + i, { expr: 'think', look: i ? -0.2 : 0.2, headTilt: -6, arms: [{ a: 8, e: 6 }, { a: 40, e: 140, front: true }] }), { flip: i === 1 });
    for (let i = 0; i < 2; i++) { const g = spring(seg(f, s.a + 6 + i * 8, s.a + 18 + i * 8), 8, 4); fx('q' + i, 5.0 + 0.8 * i, 2.75 + 0.05 * i, -0.4, 0.3 * g, `q|${q(t, 8)}`, (p) => qmark(p, q(t, 8) + i)); } }
  if (id === 'H2') { const g = f >= F.vômito - 1;
    for (const [i, o, og, x, z] of [[0, N0, N0G, 5.0, -0.6], [1, N1, N1G, 5.8, -0.7]])
      card('n' + i, g ? og : o, x, z, alive(f, 4 + i, { expr: g ? 'disgust' : chewExpr(f + i * 3, 'malicia'), look: g ? 0 : (i ? -0.3 : 0.3), prop: g ? null : { kind: 'meat', side: 1 },
        arms: g ? [{ a: 40, e: 140, front: true }, { a: 40, e: 140, front: true }] : [{ a: 8, e: 6 }, { a: 35, e: 150, front: true }] }), { flip: i === 1 }); }
  // ---------- E1–F0: os cientistas ----------
  if (id === 'E1') { const p = seg(f, s.a, s.a + 18); fx('newjar', 100.76, lerp(2.9, 2.28, easeOut(p)), -2.2, 0.32, 'nj', (pp) => { pp.g.save(); pp.g.translate(150, 360); pp.g.scale(2.2, 2.2); pp.g.translate(-150, -330);
      pp.poly([[96, 250], [204, 250], [204, 430], [96, 430]], 'rgba(215,240,255,0.55)', 0); pp.poly([[100, 300], [200, 300], [200, 430], [100, 430]], 'rgba(240,225,170,0.6)', 0); pp.poly([[96, 250], [204, 250], [204, 430], [96, 430]], null, 6); pp.poly([[90, 228], [210, 228], [210, 252], [90, 252]], '#8a8f96', 5); pp.g.restore(); pp.g.save(); pp.g.translate(150, 380); pp.g.scale(0.62, 0.62); pp.g.translate(-150, -300); K.meatChunk(pp, 2); pp.g.restore(); label(pp, '1876'); });
    if (f >= s.a + 18) { const k = seg(f, s.a + 18, s.a + 32); fx('spk', 101.0, 2.75, -2.1, 0.25, `spk|${q(k, 12)}`, (pp) => sparkleFx(pp, k)); } }
  if (id === 'E2') { const up = spring(seg(f, F.alga - 8, F.alga + 6), 8, 4);
    card('sa', K.SCI_ALGA, 99.95, -1.0, alive(f, 9, { expr: f >= F.alga - 3 ? 'eureka' : 'proud', prop: { kind: 'alga', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 40 + 110 * up, e: 60 - 50 * up }] })); }
  if (id === 'E3') fx('mic', 101.05, 1.42, -1.75, 0.55, 'mic', microscope);
  if (id === 'E3') card('sm', K.SCI_MICRO, 100.62, -1.3, alive(f, 10, { expr: 'squint', look: 0.8, tilt: 14, headTilt: 10, arms: [{ a: 8, e: 6 }, { a: 60, e: 70 }] }));
  if (id === 'E4') { const lg = f >= F.pulmão - 3 ? spring(seg(f, F.pulmão - 3, F.pulmão + 9), 8, 4) : 0;
    fx('scope', 100.8, 1.6 + 0.84 * 1.0 - 0.84 * 1.0, 0, 1.0, `sc|${q(t, 10)}|${q(lg, 12)}`, (p) => scope(p, 1, lg, q(t, 10))); }
  if (id === 'F0') { card('sa', K.SCI_ALGA, 100.25, -1.0, alive(f, 9, { expr: 'think', arms: [{ a: 8, e: 6 }, { a: 40, e: 140, front: true }], look: 0.4 }));
    card('sm', K.SCI_MICRO, 100.95, -1.05, alive(f, 10, { expr: 'think', arms: [{ a: 60, e: 60 }, { a: 60, e: 60 }], look: -0.4 }), { flip: true });
    for (let i = 0; i < 2; i++) { const g = spring(seg(f, s.a + 4 + i * 8, s.a + 16 + i * 8), 8, 4); fx('q' + i, 100.25 + 0.7 * i, 2.45, -0.8, 0.28 * g, `q|${q(t, 8)}`, (p) => qmark(p, q(t, 8) + i)); } }
  // ---------- F1 / F2: o urubu ----------
  if (id === 'F1') vultAt('vul', f, { mood: 'cool', shades: 1, t: q(t, 8), look: 0.3 });
  if (id === 'F2') { const sc = f >= F.assusta - 2, vo = f >= F.vomita - 2, lv = f >= F.leve - 1, fly = f >= F.voando - 2;
    const o = fly ? { mood: 'happy', thin: 1, flap: 0.8 + 0.2 * Math.sin(t * 14), t: q(t, 15) } : lv ? { mood: 'happy', thin: easeOut(seg(f, F.leve - 1, F.leve + 6)), t: q(t, 8) }
      : vo ? { mood: 'sick', sick: 1, vomit: seg(f, F.vomita - 2, F.leve), t: q(t, 15) } : sc ? { mood: 'shock', puff: 1, flap: 0.5 * spring(seg(f, F.assusta - 2, F.assusta + 8), 8, 4), t: q(t, 15) } : { mood: 'cool', shades: 1, t: q(t, 8) };
    const up = fly ? easeOut(seg(f, F.voando - 2, s.b)) * 2.2 : 0;
    vultAt('vul', f, o, up, fly ? 0.6 * seg(f, F.voando - 2, s.b) : 0);
    if (sc && f < F.assusta + 10) { const k = seg(f, F.assusta - 2, F.assusta + 10); fx('bang', -99.85, 3.75, -1.3, 0.6, `bg|${q(k, 10)}`, (p) => bang(p, k)); } }
  // ---------- G1: o bando passa e alivia a carga ----------
  if (id === 'G1') { const p = seg(f, s.a, s.b), drop = f >= F.aliviou - 2;
    for (let i = 0; i < 5; i++) { const ox = [0, -0.9, 0.9, -1.8, 1.8][i], oy = [0, -0.5, -0.5, -1.0, -1.0][i];
      fx('vf' + i, lerp(-4.5, 4.5, p) + ox * 1.4, 9.5 + oy * 1.2 + 0.2 * Math.sin(t * 3 + i), -6, 0.9, `vf|${q(t + i * 0.2, 10)}`, (pp) => K.vultureFly(pp, { t: q(t + i * 0.2, 10) })); }
    if (drop) rain(f, 'r', 0, -3, 7, 3, 26, 8.5, smooth(seg(f, F.aliviou - 2, F.aliviou + 10)), 0.3, 1.4);
    card('wife', K.KY_WIFE, 0.3, -1.6, alive(f, 6, { expr: drop ? 'shock' : 'think', headTilt: -10, arms: drop ? [{ a: 150, e: 30 }, { a: 150, e: 30 }] : [{ a: 8, e: 6 }, { a: 40, e: 140, front: true }] }), { res: 'mid' }); }
};
