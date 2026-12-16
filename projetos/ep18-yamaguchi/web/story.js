// story.js — EP18 "O homem que sobreviveu às duas bombas" (Tsutomu Yamaguchi). História real, tom sério, sem humor e sem ferimentos explícitos.
// Virality: quadro 0 já em movimento (Yamaguchi andando na rua de Hiroshima, grande no quadro); clarão + nuvem subindo em ~1,5 s ("sobreviveu");
// selo SOBREVIVEU em ~1,4 s. Rehook em R (~7,6 s: "a pior parte não foi a bomba" + calendário correndo até "?").
// Final em laço: Z1 volta à rua do quadro 0, sem a nuvem.
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1220;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['esse'], ['engenheiro'], ['sobreviveu'], ['bomba'], ['hiroshima'], ['três'], ['voltou'], ['casa'], ['nagasaki'], ['a'], ['pior'], ['bomba', 'bomba2'], ['foi', 'foi2'],
    ['veio'], ['depois', 'depois2'], ['tsutomu'], ['yamaguchi'], ['trabalho'], ['primeira'], ['caiu'], ['queimado'], ['tímpanos'], ['passou'], ['noite'], ['abrigo'], ['ele'], ['contava'],
    ['chefe'], ['visto'], ['segunda'], ['bomba', 'bomba3'], ['caiu', 'caiu2'], ['em'], ['mil'], ['reconheceram'], ['sobreviveu', 'sobreviveu2'], ['nagasaki', 'nagasaki2'], ['de'],
    ['hiroshima', 'hiroshima2'], ['só'], ['dois'], ['sessenta'], ['anos'], ['morreu'], ['dois', 'dois3'], ['noventa'], ['pedindo'], ['armas'], ['nucleares'], ['você'], ['tsutomu', 'tsutomu2'], ['conta']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.três - 2], ['R', F.a - 2], ['A1', F.tsutomu - 2], ['A2', F.queimado - 2], ['A3', F.ele - 2], ['B1', F.em - 2], ['B2', F.de - 2], ['C1', F.morreu - 2], ['Z1', F.você - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1;
const TX = 100, AX = 200, NX = 300, RX = 400, MX = 500;
const SK = K.SKINS[1];
const YAMA = { jacket: '#4a4e44', collar: '#ffffff', tie: '#2b2f3a', pants: '#3a3c36', boots: '#1b1512', skin: SK, hat: 'hair', hair: '#1b1512' };
const YAMA_B = { ...YAMA, hat: 'bandage' };
const YAMA_57 = { ...YAMA, jacket: '#3a4a5a', tie: '#7a2430' };
const YAMA_OLD = { ...YAMA, jacket: '#2f3a4a', vest: '#4a4a52', tie: '#2b2f3a', hair: '#e8e4dc', glasses: true };
const CHEFE = { ...K.BOSS, skin: SK, hair: '#2b211b', moustache: '#2b211b' };
const CLERK = { ...K.OFFICIAL, skin: SK, hair: '#1b1512' };

// ---------------- cartões ----------------
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.hair}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.5 * Math.sin(f / 30 * 1.3 + seed), headTilt: (o.headTilt || 0) + 2.5 * Math.sin(f / 30 * 1.0 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.12 * Math.sin(f / 30 * 0.7 + seed) });
const fx = (id, cx, cy, cz, s, key, draw, roll = 0, flip = false) => placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll, flip,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const walk = (t, sp = 6) => ({ l: Math.max(0, Math.sin(t * sp)) * 0.7, r: Math.max(0, -Math.sin(t * sp)) * 0.7 });
const pop = (f, a) => spring(seg(f, a, a + 9), 8, 4);

// ---------------- efeitos ----------------
// nuvem: coluna + chapéu, subindo (k 0..1); sem fogo nem vítimas, só a silhueta à distância
const cloudFx = (p, k, t) => { const g = p.g; const top = 470 - 330 * k, cw = 30 + 25 * k;
  g.save(); g.globalAlpha = Math.min(1, k * 3);
  p.poly([[150 - cw * 0.5, 500], [150 + cw * 0.5, 500], [150 + cw * 0.35, top + 40], [150 - cw * 0.35, top + 40]], '#cdbfae', 0);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + t * 0.3; p.ell(150 + (55 + 40 * k) * Math.cos(a) * 0.9, top + 18 * Math.sin(a), 34 + 30 * k, 26 + 18 * k, i % 2 ? '#e8d8c4' : '#d8c4ae', 0); }
  p.ell(150, top - 10, 70 + 55 * k, 40 + 26 * k, '#f0e2d0', 0); p.ell(150, top - 22, 40 + 30 * k, 22 + 14 * k, '#fbf1e4', 0);
  for (let i = 0; i < 4; i++) p.ell(150, 470 - i * 30, cw * 0.9, 10, 'rgba(200,180,160,0.5)', 0); g.restore(); };
const mapFx = (p, k) => { p.poly([[14, 150], [286, 150], [286, 450], [14, 450]], '#efe6cf', 7);
  p.poly([[170, 170], [270, 200], [255, 260], [200, 300], [150, 330], [110, 380], [60, 420], [40, 395], [90, 340], [130, 290], [180, 240]], '#c9d8a8', 4);
  const A = [215, 255], B = [62, 408]; p.g.setLineDash([10, 10]); p.stroke([A, B], 5, '#7a2430'); p.g.setLineDash([]);
  const P_ = [lerp(A[0], B[0], k), lerp(A[1], B[1], k)]; p.ell(P_[0], P_[1], 12, 12, '#ffe27a', 4);
  p.ell(A[0], A[1], 9, 9, '#c0302a', 3); p.ell(B[0], B[1], 9, 9, '#c0302a', 3);
  K.drawText(p, 'HIROSHIMA', 205, 225, 24, '#241726', 'bold', 0); K.drawText(p, 'NAGASAKI', 110, 440, 24, '#241726', 'bold', 0); };
const calFx = (p, s, sub = '') => { p.poly([[40, 190], [260, 190], [260, 400], [40, 400]], '#f6f2e8', 8); p.poly([[40, 190], [260, 190], [260, 240], [40, 240]], '#c0302a', 8);
  K.drawText(p, s, 150, 320, s.length > 4 ? 56 : 84, '#241726', 'bold', 0); if (sub) K.drawText(p, sub, 150, 380, 26, '#7a2430', 'bold', 0); };
const docFx = (p, stamps) => { p.poly([[50, 120], [250, 120], [250, 470], [50, 470]], '#f4efe2', 7); for (let i = 0; i < 9; i++) p.stroke([[75, 165 + i * 22], [225 - 40 * rnd(i, 3), 165 + i * 22]], 4, '#9a9080');
  stamps.forEach(([txt, k], i) => { if (k <= 0) return; const sc = 1 + 0.6 * (1 - Math.min(1, k)); p.g.save(); p.g.translate(150, 380 - i * 0); p.g.rotate(-0.18 + 0.3 * i); p.g.scale(sc, sc); p.g.globalAlpha = Math.min(1, k * 2);
    p.g.strokeStyle = '#c0302a'; p.g.lineWidth = 6; p.g.strokeRect(-95, -28 - i * 62, 190, 52); K.drawText(p, txt, 0, -i * 62, 30, '#c0302a', 'bold', 0); p.g.restore(); }); };
const earFx = (p, t) => { for (let i = 0; i < 3; i++) { const ph = (t * 0.8 + i / 3) % 1; p.g.save(); p.g.globalAlpha = 0.8 * (1 - ph); p.arc(150, 300, 30 + 80 * ph, 30 + 80 * ph, 300, 420, 6, '#f6f2e8'); p.g.restore(); } };
const windFx = (p, t) => { for (let i = 0; i < 7; i++) { const x = ((t * 900 + i * 97) % 420) - 60, y = 140 + i * 50; p.stroke([[x, y], [x + 80, y + 4]], 5, 'rgba(246,242,232,0.8)'); } };
const craneFx = (p, col) => { p.poly([[150, 260], [70, 300], [150, 320]], col, 5); p.poly([[150, 260], [230, 290], [150, 320]], col, 5); p.poly([[150, 320], [120, 360], [180, 360]], col, 5);
  p.poly([[70, 300], [40, 250], [60, 300]], col, 4); };
const qmark = (p) => K.drawText(p, '?', 150, 300, 200, '#ffe27a', 'bold', 14);

// ---------------- câmeras ----------------
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return camFromKeys([k(0, [0.2, 1.7, 3.2], [0.0, 2.2, -10], 46, -2), k(F.sobreviveu, [0.2, 1.6, 2.8], [0.0, 3.0, -20], 48, 0), k(E, [0.3, 1.5, 2.2], [0.0, 3.6, -30], 52, 2)], f, { kicks: [[F.sobreviveu, 0.9], [F.hiroshima, 0.5]] });
    case 'H2': return camFromKeys([k(s.a, [TX + 0.7, 1.55, 2.2], [TX - 0.9, 1.5, -0.4], 46), k(E, [TX + 0.55, 1.55, 1.7], [TX - 0.9, 1.55, -0.4], 42)], f, { kicks: [[F.voltou, 0.4], [F.nagasaki, 0.7]] });
    case 'R': return camFromKeys([k(s.a, [RX + 0.1, 1.8, 3.8], [RX, 1.45, -1.2], 46), k(E, [RX + 0.05, 1.75, 3.0], [RX, 1.5, -1.2], 42)], f, { kicks: [[F.pior, 0.5], [F.foi2, 0.4], [F.depois2, 0.6]] });
    case 'A1': return camFromKeys([k(s.a, [0.5, 1.45, 1.6], [-0.1, 1.6, -6], 42), k(F.primeira, [0.45, 1.45, 1.1], [-0.1, 1.7, -8], 44), k(E, [0.4, 1.6, 0.9], [-0.1, 1.3, -4], 48, -3)], f, { kicks: [[F.primeira, 0.9], [F.caiu, 0.5]] });
    case 'A2': return camFromKeys([k(s.a, [AX + 0.6, 1.3, 1.6], [AX + 0.2, 0.8, -1.6], 44), k(E, [AX + 0.4, 1.2, 0.6], [AX + 0.2, 0.85, -1.6], 38)], f, { kicks: [[F.tímpanos, 0.4], [F.noite, 0.3]] });
    case 'A3': return camFromKeys([k(s.a, [NX + 0.4, 1.7, 3.4], [NX + 0.4, 1.6, -1.6], 44), k(F.segunda - 2, [NX + 0.4, 1.7, 2.6], [NX + 0.4, 1.7, -1.6], 40), k(E, [NX + 0.3, 1.6, 3.2], [NX + 0.4, 1.8, -2.4], 48, 4)], f, { kicks: [[F.chefe, 0.3], [F.segunda, 1.0], [F.caiu2, 0.6]] });
    case 'B1': return camFromKeys([k(s.a, [RX - 0.2, 1.7, 3.4], [RX, 1.4, -1.0], 44), k(E, [RX - 0.1, 1.65, 2.6], [RX, 1.45, -1.0], 40)], f, { kicks: [[F.mil, 0.4], [F.reconheceram, 0.6]] });
    case 'B2': return camFromKeys([k(s.a, [RX + 0.3, 1.7, 3.4], [RX, 1.45, -1.0], 44), k(F.sessenta - 3, [RX + 0.2, 1.7, 2.8], [RX, 1.5, -1.0], 40), k(E, [RX - 0.05, 1.75, 2.3], [RX, 1.55, -1.0], 36)], f, { kicks: [[F.só, 0.4], [F.sessenta, 0.8]] });
    case 'C1': return camFromKeys([k(s.a, [MX - 0.5, 1.5, 1.6], [MX + 0.1, 1.55, -2.4], 44), k(E, [MX - 0.3, 1.55, 0.8], [MX + 0.1, 1.6, -2.4], 40)], f, { kicks: [[F.noventa, 0.3], [F.armas, 0.5]] });
    default: return camFromKeys([k(s.a, [0.3, 1.5, 2.2], [0.0, 2.0, -10], 50, 2), k(FRAMES + 5, [0.2, 1.7, 3.2], [0.0, 2.2, -10], 46, -2)], f, { kicks: [[F.você, 0.4], [F.conta, 0.4]] });
  }
};
const LIGHT = { H1: 'day', H2: 'train', R: 'archive', A1: 'day', A2: 'dark', A3: 'office', B1: 'archive', B2: 'archive', C1: 'dusk', Z1: 'day' };
const CENTER = { H1: [0, -6], H2: [TX, 0], R: [RX, 0], A1: [0, -3], A2: [AX, 0], A3: [NX, 0], B1: [RX, 0], B2: [RX, 0], C1: [MX, -2], Z1: [0, -6] };
const DOF = { H1: 3, H2: 6, R: 5, A1: 4, A2: 7, A3: 5, B1: 5, B2: 7, C1: 5, Z1: 3 };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id;
  const flashAt = id === 'H1' ? F.sobreviveu - 1 : id === 'A1' ? F.primeira - 1 : id === 'A3' ? F.segunda - 1 : -999;
  const winK = id === 'A3' ? Math.max(0, 1 - Math.abs(f - flashAt - 3) / 14) : 0;
  const blow = id === 'A3' ? easeOut(seg(f, flashAt + 6, flashAt + 30)) : 0;
  worldAt(f, { t, land: id === 'H2' ? t * 0.35 : 0, win: winK, blow });
  const ashy = id === 'A1' && f >= flashAt + 8;
  applyLight(LIGHTS[ashy ? 'ash' : LIGHT[id]], CENTER[id]);
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = flashAt > 0 ? 0.9 * Math.max(0, 1 - Math.abs(f - flashAt - 1) / 6) : 0; post.vignette = id === 'A2' ? 0.42 : 0.24;
  beginCards(); cast(f, s, t); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const cast = (f, s, t) => {
  const id = s.id;
  // ---------- H1: andando na rua de Hiroshima; clarão e nuvem ao fundo em "sobreviveu" ----------
  if (id === 'H1' || id === 'Z1') {
    const hit = id === 'H1' && f >= F.sobreviveu + 2;
    const z = id === 'H1' ? lerp(-0.6, 0.1, smooth(seg(f, 0, F.sobreviveu))) : lerp(-0.6, 0.0, smooth(seg(f, s.a, s.b)));
    const brace = hit ? easeOut(seg(f, F.sobreviveu + 2, F.sobreviveu + 12)) : 0;
    const look = id === 'Z1' && f >= F.você - 2 ? 0 : hit ? -0.9 : 0.25;
    card('yama', YAMA, 0.15, z, alive(f, 3, { expr: hit ? 'shock' : id === 'Z1' && f >= F.conta - 4 ? 'neutral' : 'neutral', look, legs: hit ? { spread: 0.3 } : walk(t), tilt: 8 * brace,
      arms: hit ? [{ a: 40 + 30 * brace, e: 80, front: true }, { a: 20, e: 30 }] : [{ a: 8 + 10 * Math.sin(t * 6), e: 10 }, { a: 8 - 10 * Math.sin(t * 6), e: 10 }] }), { flip: hit });
    if (id === 'H1' && f >= F.sobreviveu) fx('cloud', 9, 9, -95, 34, `cl|${q(easeOut(seg(f, F.sobreviveu, F.três + 6)), 40)}|${q(t, 3)}`, (p) => cloudFx(p, easeOut(seg(f, F.sobreviveu, F.três + 6)), q(t, 3)));
    if (id === 'H1' && hit && f < F.sobreviveu + 40) fx('wind', 0.2, 1.8, -1.6, 1.1, `wd|${q(t, 10)}`, (p) => windFx(p, q(t, 10)));
    if (id === 'Z1' && f >= F.você - 2) fx('q', 0.6, 2.45, -0.4, 0.3 * pop(f, F.você - 2), 'q', qmark, 0.06 * Math.sin(t * 4)); }
  // ---------- H2: três dias depois, no trem para Nagasaki (mapa com o trajeto) ----------
  if (id === 'H2') { card('yama', YAMA_B, TX - 0.75, -0.9, alive(f, 3, { expr: f >= F.nagasaki - 3 ? 'nervous' : 'tired', look: -0.8, headTilt: -4, arms: [{ a: 8, e: 50, front: true }, { a: 8, e: 50, front: true }] }), { y: 0.0 });
    const k = smooth(seg(f, F.voltou - 4, F.nagasaki + 2));
    fx('map', TX - 0.3, 2.2, 0.1, 0.28 * pop(f, s.a + 2), `map|${q(k, 30)}`, (p) => mapFx(p, k), 0.03 * Math.sin(t * 2)); }
  // ---------- R: rehook — a pior parte não foi a bomba; foi o que veio depois (calendário correndo até "?") ----------
  if (id === 'R') { card('clerk', CLERK, RX + 0.2, -1.6, alive(f, 9, { expr: 'neutral', look: -0.3, arms: [{ a: 8, e: 6 }, { a: 60 + (f >= F.foi2 - 4 && f < F.foi2 + 4 ? 40 : 0), e: 40, front: true }] }));
    card('yama', YAMA_B, RX - 0.45, 0.1, alive(f, 3, { expr: f >= F.depois2 - 3 ? 'nervous' : 'tired', look: 0.6 }), { flip: false });
    const k = seg(f, F.veio - 6, F.depois2 + 6); const y = 1945 + Math.floor(easeIn(k) * 60);
    fx('cal', RX + 0.4, 2.35, -0.1, 0.26 * pop(f, F.pior - 4), `cal|${f >= F.depois2 ? '?' : y}`, (p) => calFx(p, f >= F.depois2 ? '?' : String(y)), 0.04 * Math.sin(t * 3)); }
  // ---------- A1: estava lá a trabalho quando a primeira bomba caiu ----------
  if (id === 'A1') { const hit = f >= F.primeira + 2; const fall = hit ? easeOut(seg(f, F.primeira + 2, F.primeira + 14)) : 0;
    card('yama', YAMA, 0.0, -2.2 + 0.6 * smooth(seg(f, s.a, F.primeira)), alive(f, 3, { expr: hit ? 'pained' : 'neutral', look: hit ? -0.5 : 0.6, legs: hit ? { spread: 0.4 } : walk(t), tilt: 16 * fall, headTilt: -10 * fall,
      arms: hit ? [{ a: 120, e: 120, front: true }, { a: 120, e: 120, front: true }] : [{ a: 8, e: 10 }, { a: 8 + 10 * Math.sin(t * 6), e: 10 }] }));
    if (hit && f < F.primeira + 50) fx('wind', 0.0, 1.6, -1.4, 1.2, `wd|${q(t, 10)}`, (p) => windFx(p, q(t, 10))); }
  // ---------- A2: queimado, com os tímpanos rompidos, passou a noite num abrigo ----------
  if (id === 'A2') { card('yama', YAMA_B, AX + 0.2, -1.6, alive(f, 3, { expr: f >= F.passou - 3 ? 'tired' : 'pained', look: 0.2, headTilt: -8, legs: { crouch: 1 }, arms: [{ a: 30, e: 120, front: true }, { a: f >= F.tímpanos - 3 && f < F.passou ? 150 : 30, e: 120, front: true }] }), { y: -0.35 });
    if (f >= F.tímpanos - 3 && f < F.passou + 6) fx('ear', AX + 0.55, 1.55, -1.5, 0.3 * pop(f, F.tímpanos - 3), `ear|${q(t, 8)}`, (p) => earFx(p, q(t, 8))); }
  // ---------- A3: contava ao chefe o que tinha visto quando a segunda bomba caiu ----------
  if (id === 'A3') { const hit = f >= F.segunda + 1;
    card('chefe', CHEFE, NX + 0.9, -1.0, alive(f, 11, { expr: hit ? 'shock' : f >= F.visto - 6 ? 'stern' : 'neutral', look: hit ? -0.7 : -0.5, tilt: hit ? 6 : 0, arms: hit ? [{ a: 120, e: 110, front: true }, { a: 60, e: 40 }] : [{ a: 8, e: 6 }, { a: 30, e: 90, front: true }] }), { flip: true });
    card('yama', YAMA_B, NX - 0.15, -0.7, alive(f, 3, { expr: hit ? 'shock' : 'nervous', look: hit ? -0.6 : 0.6, tilt: hit ? -6 : 0, arms: hit ? [{ a: 120, e: 110, front: true }, { a: 120, e: 110, front: true }] : [{ a: 8, e: 6 }, { a: 70 + 25 * Math.sin(t * 5), e: 40 + 20 * Math.sin(t * 7), front: true }] })); }
  // ---------- B1: em 1957 reconheceram que ele sobreviveu a Nagasaki ----------
  if (id === 'B1') { card('clerk', CLERK, RX + 0.2, -1.6, alive(f, 9, { expr: 'neutral', look: -0.3, arms: [{ a: 8, e: 6 }, { a: f >= F.reconheceram - 4 && f < F.reconheceram + 3 ? 120 : 60, e: 40, front: true }] }));
    card('yama', YAMA_57, RX - 0.45, 0.1, alive(f, 3, { expr: f >= F.nagasaki2 - 3 ? 'smile_closed' : 'neutral', look: 0.6 }));
    fx('doc', RX + 0.4, 2.3, -0.1, 0.28 * pop(f, F.mil - 3), `doc|${q(seg(f, F.reconheceram, F.reconheceram + 8), 6)}`, (p) => docFx(p, [['NAGASAKI', seg(f, F.reconheceram, F.reconheceram + 8)]]), 0.04 * Math.sin(t * 3)); }
  // ---------- B2: de Hiroshima, só em 2009 — 64 anos depois ----------
  if (id === 'B2') { card('clerk', CLERK, RX + 0.2, -1.6, alive(f, 9, { expr: 'neutral', look: -0.3, arms: [{ a: 8, e: 6 }, { a: f >= F.dois - 4 && f < F.dois + 3 ? 120 : 60, e: 40, front: true }] }));
    card('yama', YAMA_OLD, RX - 0.35, -0.2, alive(f, 3, { expr: f >= F.sessenta - 2 ? 'tired' : 'neutral', look: 0.6, headTilt: f >= F.sessenta ? -6 : 0 }));
    const k = seg(f, F.só - 8, F.dois + 4), y = 1957 + Math.round(smooth(k) * 52);
    if (f < F.sessenta - 2) fx('cal', RX + 0.4, 2.35, -0.1, 0.26 * pop(f, s.a + 2), `cal|${y}`, (p) => calFx(p, String(y)), 0.04 * Math.sin(t * 3));
    else fx('doc', RX + 0.3, 2.3, -0.1, 0.28 * pop(f, F.sessenta - 2), 'doc2', (p) => docFx(p, [['NAGASAKI', 1], ['HIROSHIMA', 1]]), 0.04 * Math.sin(t * 3)); }
  // ---------- C1: morreu em 2010, aos 93, pedindo o fim das armas nucleares ----------
  if (id === 'C1') { card('yama', YAMA_OLD, MX - 0.2, -2.2, alive(f, 3, { expr: f >= F.pedindo - 3 ? 'neutral' : 'tired', look: 0.7, arms: [{ a: 8, e: 6 }, { a: f >= F.armas - 4 ? 150 : 40, e: f >= F.armas - 4 ? 20 : 90, front: true }] }), { flip: false });
    for (let i = 0; i < 5; i++) { const ph = 0.35 * (T(f) - T(s.a)) + 0.45 * rnd(i, 4); fx('cr' + i, MX + 0.15 + i * 0.3 + 0.1 * Math.sin(t + i), 2.0 + 0.8 * ph + 0.15 * (i % 2), -1.9 - 0.2 * i, 0.32, `cr|${i % 3}`, (p) => craneFx(p, ['#f6f2e8', '#e8c45a', '#d86a6a'][i % 3]), 0.2 * Math.sin(t * 2 + i)); } }
};
