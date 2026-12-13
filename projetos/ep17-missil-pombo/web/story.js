// story.js — EP17 "O míssil guiado por pombo" (Projeto Pombo; ≈41 s).
// Virality: quadro 0 já em movimento — a bomba voando no céu, enorme na tela, com um pombo bicando na janelinha do nariz; antes de 3 s a
// bomba dá uma guinada brusca e solta rastro. Retenção: como funciona (A2–A4) só depois da pergunta; re-gancho em C2 (≈ 66 %, "aqui vai a
// virada": a Marinha tira o pombo da gaveta); final em laço (Z1 volta à bomba do quadro 0).
import { THREE, camera, post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1226;
let WD = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
let F = {}, SHOTS = [];
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['você'], ['pombo'], ['guiar'], ['míssil'], ['os'], ['estados'], ['tentaram'], ['na'], ['segunda'], ['psicólogo'], ['skinner'], ['ideia'], ['piada'], ['três'], ['pombos'], ['nariz'],
    ['bomba'], ['olhando'], ['tela'], ['quando'], ['navio'], ['aparecia'], ['eles'], ['bicavam'], ['imagem'], ['e'], ['bomba', 'bomba2'], ['corrigia'], ['direção'], ['nos'], ['testes'], ['laboratório'],
    ['os', 'os2'], ['seguiam'], ['alvo'], ['piscar'], ['o'], ['nome'], ['projeto'], ['pombo', 'pombo2'], ['em'], ['mil'], ['quatro'], ['os', 'os3'], ['generais'], ['engavetaram'], ['tudo'], ['ninguém'],
    ['fé'], ['bico'], ['mas'], ['virada'], ['anos'], ['marinha'], ['tirou'], ['pombo', 'pombo3'], ['gaveta'], ['e', 'e2'], ['desistiu'], ['mil', 'mil2'], ['três', 'três2'], ['quando', 'quando2'],
    ['computadores'], ['finalmente'], ['bons'], ['pombo', 'pombo4'], ['qual'], ['bicho'], ['pilotar'], ['míssil', 'míssil2'], ['conta']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.os - 2], ['A1', F.na - 2], ['A1b', F.skinner - 2], ['A2', F.três - 2], ['A3', F.quando - 2], ['A4', F.e - 2], ['B1', F.nos - 2], ['B2', F.o - 2],
    ['C1', F.em - 2], ['C1b', F.ninguém - 2], ['C2', F.mas - 2], ['C2b', F.anos - 2], ['C3', F.e2 - 2], ['C3b', F.quando2 - 2], ['Z1', F.qual - 2]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 }));
  buildWorld();
  window.F = F; window.SHOTS = SHOTS;
};
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;
const T = (f) => f / 30, LA = -2.1, INKC = '#241726';
const NX = 100, LX = 200, OX = 300;
const SCI = { ...K.LABMATE(0), hat: 'hair', hair: '#6a5a4a', glasses: true };
const NAVY = { jacket: '#f4f4f0', pants: '#f4f4f0', boots: '#2b211b', skin: K.SKINS[1], hat: 'peaked', hatBand: '#2f3f7a', belt: '#2b2f3a', collar: '#2f3f7a', tie: '#2b2f3a' };

// ---------------- cartões ----------------
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.skin}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.8 * Math.sin(f / 30 * 1.4 + seed), headTilt: (o.headTilt || 0) + 3 * Math.sin(f / 30 * 1.1 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.15 * Math.sin(f / 30 * 0.7 + seed) });
const fx = (id, cx, cy, cz, s, key, draw, roll = 0, flip = false) => placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll, flip,
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });

// ---------------- pombo (300x500, pés em 470; bico para a direita) ----------------
// o: { peck 0..1, eye: open|wide|lid|happy|sad, wing 0..1, bust (só cabeça e peito, para a janelinha) }
const pigeon = (p, o = {}) => { const pk = o.peck || 0, hx = 205 + 26 * pk, hy = 230 + 40 * pk, eye = o.eye || 'open', g = p.g;
  if (!o.bust) { for (const dx of [-14, 14]) { p.stroke([[150 + dx, 400], [146 + dx, 462]], 8, '#d9707a'); p.stroke([[146 + dx, 462], [166 + dx, 468]], 7, '#d9707a'); }
    p.poly([[70, 330], [20, 300], [26, 330], [14, 352], [72, 360]], '#6a707a', 6); }
  p.ell(150, o.bust ? 420 : 340, 92, o.bust ? 90 : 72, '#a2a8b2', 7);
  if (!o.bust) { g.save(); g.translate(130, 330); g.rotate(-0.2 - 0.9 * (o.wing || 0)); p.ell(0, 0, 66, 34, '#868c98', 6); p.stroke([[-30, -6], [30, -6]], 8, '#3a3e48'); p.stroke([[-26, 10], [26, 10]], 8, '#3a3e48'); g.restore(); }
  p.poly([[150, o.bust ? 360 : 300], [hx - 30, hy + 10], [hx + 6, hy + 30], [196, o.bust ? 380 : 320]], '#5a8a7a', 0);
  p.ell(hx - 14, hy + 34, 28, 26, '#8a5a9a', 0); p.ell(hx, hy, 42, 38, '#a2a8b2', 7);
  p.poly([[hx + 36, hy - 4], [hx + 64, hy + 6], [hx + 36, hy + 14]], '#3a3a40', 5); p.ell(hx + 34, hy - 8, 9, 6, '#f4efe2', 3);
  const ex = hx + 8, ey = hy - 8;
  if (eye === 'happy') p.arc(ex, ey + 4, 13, 9, 200, 340, 6);
  else if (eye === 'lid') { p.ell(ex, ey, 14, 14, '#e8963a', 5); p.dot(ex + 3, ey + 2, 6); p.poly([[ex - 17, ey - 1], [ex + 17, ey - 1], [ex + 17, ey - 18], [ex - 17, ey - 18]], '#a2a8b2', 0); p.stroke([[ex - 16, ey - 1], [ex + 16, ey - 1]], 5); }
  else if (eye === 'sad') { p.ell(ex, ey, 14, 14, '#e8963a', 5); p.dot(ex + 2, ey + 4, 6); p.stroke([[ex - 16, ey - 22], [ex + 12, ey - 14]], 5); }
  else { const r = eye === 'wide' ? 19 : 14; p.ell(ex, ey, r, r, '#e8963a', 5); p.dot(ex + 3, ey, eye === 'wide' ? 8 : 6); p.dot(ex + 6, ey - 4, 3, '#ffffff'); } };
const pig = (id, x, y, z, s, o, roll = 0, flip = false) => fx(id, x, y, z, s, `pg|${o.bust ? 1 : 0}|${q(o.peck || 0, 6)}|${o.eye || 'open'}|${q(o.wing || 0, 6)}`, (p) => pigeon(p, o), roll, flip);
const peckAt = (t, sp = 2.2, ph = 0) => { const w = (t * sp + ph) % 1; return w < 0.25 ? Math.sin(w / 0.25 * Math.PI) : 0; };

// ---------------- desenhos de efeito ----------------
const stampTxt = (p, k, txt, col = '#c0302a', size = 50, w = 290) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.12); const s = 1 + 0.6 * (1 - k); p.g.scale(s, s); p.g.globalAlpha = Math.min(1, k * 2);
  p.g.strokeStyle = col; p.g.lineWidth = 10; p.g.strokeRect(-w / 2, -48, w, 96); K.drawText(p, txt, 0, 4, size, col, 'bold', 0); p.g.restore(); };
const calFx = (p, year) => { p.poly([[50, 160], [250, 160], [250, 420], [50, 420]], '#f4efe2', 8); p.poly([[50, 160], [250, 160], [250, 220], [50, 220]], '#c0302a', 8);
  for (const x of [100, 200]) p.ell(x, 160, 10, 14, '#5a5e64', 4); K.drawText(p, String(year), 150, 320, 72, INKC, 'bold', 0); };
const qmark = (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(0.1); K.drawText(p, '?', 0, 0, 200, '#ffe27a', 'bold', 14); p.g.restore(); };
const bang = (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.1); K.drawText(p, '!', 0, 0, 220, '#ffe27a', 'bold', 14); p.g.restore(); };
const bulbFx = (p, t) => { for (let i = 0; i < 8; i++) { const a = i * 0.785 + t; p.stroke([[150 + 80 * Math.cos(a), 220 + 80 * Math.sin(a)], [150 + 110 * Math.cos(a), 220 + 110 * Math.sin(a)]], 8, '#ffd04a'); }
  p.ell(150, 220, 62, 66, '#fff2a0', 8); p.poly([[122, 280], [178, 280], [172, 330], [128, 330]], '#8a8f96', 7); };
const trailFx = (p, t) => { for (let i = 0; i < 7; i++) { const ph = (t * 1.2 + i / 7) % 1; p.g.save(); p.g.globalAlpha = 0.8 * (1 - ph); p.ell(250 - 220 * ph, 250 + 16 * Math.sin(i * 2 + t * 5), 18 + 40 * ph, 14 + 30 * ph, '#f4f6f8', 0); p.g.restore(); } };
const tocFx = (p, k) => { p.g.save(); p.g.globalAlpha = 1 - k; p.g.translate(150, 300 - 60 * k); p.g.rotate(-0.15); K.drawText(p, 'TOC!', 0, 0, 70, '#ffe27a', 'bold', 10); p.g.restore(); };
const folderFx = (p, stamp) => { p.poly([[30, 150], [120, 150], [140, 175], [270, 175], [270, 430], [30, 430]], '#d9b46a', 8); p.poly([[30, 190], [270, 190], [270, 430], [30, 430]], '#e8c47a', 8);
  K.drawText(p, 'PROJETO', 150, 270, 46, INKC, 'bold', 0); K.drawText(p, 'POMBO', 150, 330, 58, '#2f3f7a', 'bold', 0);
  if (stamp > 0) { p.g.save(); p.g.globalAlpha = Math.min(1, stamp * 2); p.g.translate(150, 395); p.g.rotate(-0.12); p.g.strokeStyle = '#c0302a'; p.g.lineWidth = 7; p.g.strokeRect(-90, -24, 180, 48); K.drawText(p, 'OFICIAL', 0, 2, 34, '#c0302a', 'bold', 0); p.g.restore(); } };
const eqFx = (p) => { K.drawText(p, '=', 150, 300, 180, '#ffe27a', 'bold', 12); };
const arrowL = (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(Math.PI - 0.5); p.poly([[-110, -24], [40, -24], [40, -56], [120, 0], [40, 56], [40, 24], [-110, 24]], '#ffe27a', 8); p.g.restore(); };
const navalFx = (p) => { p.poly([[20, 250], [280, 250], [280, 340], [20, 340]], '#2f3f7a', 7); K.drawText(p, 'MARINHA', 150, 298, 48, '#f4f2ea', 'bold', 0); };

// ---------------- bomba e câmeras ----------------
const bombAt = (f, id) => { const t = f / 30, x = -40 + 7 * t, y = 30 - 0.4 * t;
  if (id === 'H1') { const sw = seg(f, 36, 60); return [x, y, -2.4 * easeOut(sw), 0.5 * Math.sin(Math.PI * sw), -0.45 * Math.sin(Math.PI * sw), 0.03 * Math.sin(t * 3)]; }
  if (id === 'A4') { const k = easeOut(seg(f, F.corrigia - 4, F.direção + 10)); return [x, y, -3 * k, 0.45 * k, -0.35 * Math.sin(Math.PI * Math.min(1, k * 1.2)), 0.03 * Math.sin(t * 3)]; }
  return [x, y, 0, 0, 0.05 * Math.sin(t * 1.5), 0.03 * Math.sin(t * 3)]; };
const rel = (c, b) => ({ ...c, pos: [c.pos[0] + b[0], c.pos[1] + b[1], c.pos[2] + b[2]], look: [c.look[0] + b[0], c.look[1] + b[1], c.look[2] + b[2]] });
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  const E = s.b;
  switch (s.id) {
    case 'H1': return rel(camFromKeys([k(0, [4.4, 0.9, 6.6], [2.6, 0.1, 0.0], 46, -4), k(36, [4.0, 0.7, 6.0], [2.8, 0.1, 0.0], 44, 0), k(60, [4.8, 1.3, 6.8], [2.4, 0.0, -0.8], 46, 6), k(E, [5.0, 1.6, 7.6], [2.0, 0.0, -1.4], 48, 2)], f,
      { kicks: [[F.pombo, 0.5], [F.míssil, 0.6]] }), bombAt(f, 'H1'));
    case 'H2': return camFromKeys([k(s.a, [LX - 1.2, 2.0, 4.6], [LX - 1.0, 1.8, -1.6], 48), k(E, [LX - 1.1, 1.95, 3.9], [LX - 1.0, 1.8, -1.6], 46)], f, { kicks: [[F.estados, 0.4], [F.tentaram, 0.4]] });
    case 'A1': return camFromKeys([k(s.a, [LX - 0.4, 1.9, 4.2], [LX - 0.4, 1.6, -1.4], 46), k(E, [LX - 0.5, 1.85, 3.4], [LX - 0.5, 1.65, -1.4], 44)], f, { kicks: [[F.psicólogo, 0.4]] });
    case 'A1b': return camFromKeys([k(s.a, [LX - 0.2, 1.95, 3.4], [LX - 0.2, 1.8, -1.4], 46), k(F.piada - 4, [LX - 0.15, 1.95, 3.0], [LX - 0.15, 1.8, -1.4], 44), k(E, [LX + 0.6, 1.9, 3.6], [LX + 0.4, 1.7, -1.4], 46)], f,
      { kicks: [[F.ideia, 0.5], [F.piada, 0.6]] });
    case 'A2': return camFromKeys([k(s.a, [NX + 0.3, 2.3, 2.6], [NX, 2.0, -3.0], 52), k(E, [NX + 0.2, 2.2, 1.8], [NX, 2.0, -3.0], 50)], f, { kicks: [[F.pombos, 0.4], [F.bomba, 0.4], [F.tela, 0.5]] });
    case 'A3': return camFromKeys([k(s.a, [NX + 1.2, 2.5, 0.2], [NX - 0.1, 2.4, -4.0], 46), k(E, [NX + 0.9, 2.5, -0.6], [NX - 0.1, 2.4, -4.0], 42)], f, { kicks: [[F.navio, 0.5], [F.bicavam, 0.6]] });
    case 'A4': return rel(camFromKeys([k(s.a, [-2.0, 2.6, 9.0], [1.2, 0.0, 0.0], 50), k(E, [-1.0, 2.2, 8.0], [1.6, -0.2, -1.2], 50)], f, { kicks: [[F.corrigia, 0.6]] }), bombAt(f, 'A4'));
    case 'B1': return camFromKeys([k(s.a, [LX + 0.1, 1.75, 2.8], [LX + 0.35, 1.35, -1.1], 46), k(E, [LX + 0.25, 1.7, 2.0], [LX + 0.4, 1.35, -1.1], 42)], f, { kicks: [[F.testes, 0.4], [F.piscar, 0.6]] });
    case 'B2': return camFromKeys([k(s.a, [LX - 0.3, 2.0, 2.8], [LX - 0.3, 1.4, -0.8], 44), k(E, [LX - 0.3, 1.9, 2.2], [LX - 0.3, 1.35, -0.8], 42)], f, { kicks: [[F.projeto, 0.4], [F.pombo2, 0.6]] });
    case 'C1': return camFromKeys([k(s.a, [OX + 0.2, 1.9, 4.0], [OX + 0.1, 1.5, -1.2], 46), k(E, [OX + 0.4, 1.6, 2.8], [OX + 0.5, 1.1, -0.8], 44)], f, { kicks: [[F.mil, 0.4], [F.engavetaram, 0.7]] });
    case 'C1b': return camFromKeys([k(s.a, [OX + 0.6, 1.25, 1.6], [OX + 0.6, 0.95, -0.3], 42), k(E, [OX + 0.6, 1.2, 1.1], [OX + 0.6, 0.95, -0.3], 38)], f, { kicks: [[F.fé, 0.4], [F.bico, 0.8]] });
    case 'C2': return camFromKeys([k(s.a, [OX + 0.6, 1.3, 2.0], [OX + 0.6, 0.85, -0.3], 44), k(E, [OX + 0.6, 1.2, 1.3], [OX + 0.6, 0.85, -0.3], 40, 3)], f, { kicks: [[F.virada, 0.8]] });
    case 'C2b': return camFromKeys([k(s.a, [OX + 1.3, 1.8, 3.8], [OX + 1.1, 1.3, -0.6], 50), k(E, [OX + 1.2, 1.7, 3.0], [OX + 1.0, 1.3, -0.6], 48)], f, { kicks: [[F.marinha, 0.5], [F.gaveta, 0.6]] });
    case 'C3': return camFromKeys([k(s.a, [OX + 1.0, 1.9, 3.4], [OX + 0.6, 1.6, -1.2], 46), k(E, [OX + 1.0, 1.85, 2.8], [OX + 0.6, 1.6, -1.2], 44)], f, { kicks: [[F.desistiu, 0.4], [F.três2, 0.5]] });
    case 'C3b': return camFromKeys([k(s.a, [LX + 3.0, 1.9, 4.4], [LX + 3.4, 1.5, -1.4], 48), k(E, [LX + 2.6, 1.7, 3.2], [LX + 3.0, 1.4, -1.4], 46)], f, { kicks: [[F.computadores, 0.4], [F.bons, 0.4], [F.pombo4, 0.6]] });
    default: return rel(camFromKeys([k(s.a, [5.0, 1.4, 7.4], [2.4, 0.1, 0.0], 48, 3), k(FRAMES + 5, [4.4, 0.9, 6.6], [2.6, 0.1, 0.0], 46, -4)], f, { kicks: [[F.bicho, 0.5], [F.míssil2, 0.5]] }), bombAt(f, 'Z1'));
  }
};
const LIGHT = { H1: 'sky', A4: 'sky', Z1: 'sky', A2: 'nose', A3: 'nose', C1: 'office', C1b: 'office', C2: 'office', C2b: 'office', C3: 'office' };
const CENTER = { H2: [LX, 0], A1: [LX, 0], A1b: [LX, 0], B1: [LX, 0], B2: [LX, 0], C3b: [LX, 0], A2: [NX, 0], A3: [NX, 0], C1: [OX, 0], C1b: [OX, 0], C2: [OX, 0], C2b: [OX, 0], C3: [OX, 0] };
const DOF = { H1: 8, H2: 4, A1: 6, A1b: 6, A2: 5, A3: 8, A4: 4, B1: 7, B2: 7, C1: 5, C1b: 9, C2: 9, C2b: 6, C3: 6, C3b: 5, Z1: 8 };

export const frame = (f) => {
  const s = shotAt(f), t = T(f), id = s.id, b = bombAt(f, id), lt = LIGHT[id] || 'lab';
  applyLight(LIGHTS[lt], CENTER[id] || [b[0], b[2]]);
  const dr = id === 'C1' ? 1 - easeIn(seg(f, F.engavetaram - 2, F.engavetaram + 8)) * (f >= F.os3 ? 1 : 0) + (f < F.os3 ? 0 : 0) : id === 'C2b' ? easeOut(seg(f, F.tirou - 4, F.tirou + 10)) : id === 'C3' ? 1 : 0;
  worldAt(f, { t, bomb: b, drawer: id === 'C1' ? (f < F.os3 ? 1 : dr) : dr, comp: id === 'C3b' });
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  post.cInf = DOF[id] ?? 6; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = 0; post.vignette = lt === 'nose' ? 0.32 : 0.2;
  beginCards(); cast(f, s, t, b); endCards();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};

// ---------------- elenco por tomada ----------------
const _wv = new THREE.Vector3();
const winPigeon = (f, t, b, o = {}) => { WORLD.bomb.updateMatrixWorld(true); WORLD.win.getWorldPosition(_wv);
  pig('wp', _wv.x - 0.05, _wv.y + 0.02, _wv.z + 0.12, 0.42, { bust: true, peck: peckAt(t, o.sp || 2.4), eye: o.eye || 'wide' }, 0, false);
  fx('trail', b[0] - 4.4, b[1] + 0.1, b[2], 1.6, `tr|${q(t, 10)}`, (p) => trailFx(p, q(t, 10))); };
const sci = (f, x, z, o = {}) => card('sci', SCI, x, z, alive(f, 3, { expr: o.expr || 'smile', look: o.look ?? 0.3, arms: o.arms || [{ a: 8, e: 6 }, { a: 60, e: 40, front: true }], prop: o.prop }), { flip: o.flip });
const cast = (f, s, t, b) => {
  const id = s.id;
  // ---------- H1: a bomba voando com o pombo na janelinha; guinada antes de 3 s ----------
  if (id === 'H1') winPigeon(f, t, b, { eye: f >= 36 && f < 62 ? 'wide' : 'open', sp: f >= 36 && f < 62 ? 4 : 2.4 });
  // ---------- H2: os Estados Unidos tentaram (laboratório, bandeira) ----------
  if (id === 'H2') { sci(f, LX - 0.9, -1.7, { expr: 'proud', look: -0.2, arms: [{ a: 8, e: 6 }, { a: 100, e: 60, front: true }] });
    pig('hp', LX - 0.55, 1.95, -1.55, 0.26, { peck: peckAt(t, 1.5), eye: 'open' }); }
  // ---------- A1: na Segunda Guerra, o psicólogo B. F. Skinner… ----------
  if (id === 'A1') { sci(f, LX - 0.6, -1.7, { expr: 'think', look: 0.4, arms: [{ a: 8, e: 6 }, { a: 150, e: 150 }] }); pig('pg', LX - 0.05, 1.06, -0.95, 0.32, { peck: peckAt(t, 1.2), eye: 'open' });
    if (f >= F.segunda - 2) fx('cal', LX + 0.7, 2.25, -1.9, 0.34 * spring(seg(f, F.segunda - 2, F.segunda + 8), 8, 4), 'cal1943', (p) => calFx(p, 1943), 0.04 * Math.sin(t * 3)); }
  // ---------- A1b: …teve uma ideia que parecia piada (lâmpada; general rindo) ----------
  if (id === 'A1b') { sci(f, LX - 0.6, -1.7, { expr: f >= F.ideia - 2 ? 'amazed' : 'think', look: 0.4, arms: f >= F.ideia - 2 ? [{ a: 8, e: 6 }, { a: 170, e: 10 }] : [{ a: 8, e: 6 }, { a: 150, e: 150 }] });
    pig('pg', LX - 0.05, 1.06, -0.95, 0.32, { peck: peckAt(t, 1.2), eye: f >= F.piada ? 'lid' : 'open' });
    if (f >= F.ideia - 3) fx('bulb', LX - 0.6, 2.75, -1.6, 0.3 * spring(seg(f, F.ideia - 3, F.ideia + 6), 8, 4), `bl|${q(t, 8)}`, (p) => bulbFx(p, q(t, 8)));
    if (f >= F.piada - 4) card('gen', K.GENERAL, LX + 0.9, -1.6, alive(f, 9, { expr: 'laugh', look: -0.5, arms: [{ a: 30, e: 120, front: true }, { a: 8, e: 6 }] }), { flip: true }); }
  // ---------- A2: três pombos dentro do nariz da bomba, olhando uma tela ----------
  if (id === 'A2') [-0.8, 0, 0.8].forEach((x, i) => { const on = f >= F.três - 2 + i * 4; if (!on) return; const g = spring(seg(f, F.três - 2 + i * 4, F.três + 8 + i * 4), 9, 4);
    pig('n' + i, NX + x, 1.26 + 0.45 * g - 0.25 * (i === 1), -2.6 + 0.3 * (i === 1), 0.45 * g, { peck: f >= F.tela - 2 ? peckAt(t, 2, i * 0.3) : 0.12 + 0.12 * Math.sin(t * 5 + i), eye: 'open', wing: f < F.três + 10 + i * 4 ? 0.6 * (1 - seg(f, F.três + i * 4, F.três + 10 + i * 4)) : 0 }, 0, true); });
  // ---------- A3: quando o navio aparecia, eles bicavam a imagem ----------
  if (id === 'A3') { [-0.6, 0.55].forEach((x, i) => pig('n' + i, NX + x, 2.0, -3.4, 0.5, { peck: f >= F.bicavam - 3 ? peckAt(t, 3, i * 0.5) : 0, eye: f >= F.navio ? 'wide' : 'open' }, 0, i === 1));
    if (f >= F.navio - 2) fx('ar', NX + 0.0, 3.55, -3.9, 0.32 * spring(seg(f, F.navio - 2, F.navio + 8), 8, 4) * (1 + 0.06 * Math.sin(t * 6)), `arn|${q(1 + 0.06 * Math.sin(t * 6), 20)}`, (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(Math.PI / 2); p.poly([[-90, -18], [30, -18], [30, -44], [96, 0], [30, 44], [30, 18], [-90, 18]], '#ffe27a', 8); p.g.restore(); });
    if (f >= F.bicavam - 3) { const ph = ((f - F.bicavam + 3) % 14) / 14; fx('toc', NX + 0.0, 2.6, -3.7, 0.3, `toc|${q(ph, 8)}`, (p) => tocFx(p, q(ph, 8))); } }
  // ---------- A4: e a bomba corrigia a direção ----------
  if (id === 'A4') { winPigeon(f, t, b, { eye: 'wide', sp: 3 });
    if (f >= F.corrigia - 4) fx('arw', b[0] + 1.4, b[1] + 1.6, b[2] - 0.4, 0.8 * spring(seg(f, F.corrigia - 4, F.corrigia + 6), 8, 4), 'arw', arrowL, 0.05 * Math.sin(t * 4)); }
  // ---------- B1: nos testes em laboratório, os pombos seguiam o alvo sem piscar ----------
  if (id === 'B1') { pig('pg', LX + 0.2, 1.06, -0.95, 0.32, { peck: peckAt(t, 2.6), eye: f >= F.piscar - 6 ? 'wide' : 'open' });
    sci(f, LX - 0.75, -1.7, { expr: f >= F.alvo ? 'amazed' : 'think', look: 0.5, prop: { kind: 'notepad', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 70, e: 90, front: true }] });
    const ph = (t * 0.6) % 1; fx('tgt', LX + 0.55 + 0.2 * Math.sin(ph * 6.283), 1.55 + 0.12 * Math.cos(ph * 6.283), -1.17, 0.12, 'tgt', (p) => { p.ell(150, 300, 80, 80, '#c0302a', 8); p.ell(150, 300, 46, 46, '#f4f2ea', 0); p.ell(150, 300, 18, 18, '#c0302a', 0); }); }
  // ---------- B2: o nome oficial era Projeto Pombo ----------
  if (id === 'B2') { const g = spring(seg(f, F.nome - 4, F.nome + 6), 8, 4), st = seg(f, F.pombo2 - 2, F.pombo2 + 6);
    fx('fold', LX - 0.3, 1.45, -0.6, 0.55 * g, `fold|${q(st, 8)}`, (p) => folderFx(p, f >= F.pombo2 - 2 ? st : 0), -0.05 + 0.03 * Math.sin(t * 2));
    pig('pg', LX + 0.4, 1.06, -0.75, 0.3, { peck: 0, eye: f >= F.pombo2 ? 'happy' : 'open', wing: f >= F.pombo2 ? 0.5 + 0.4 * Math.sin(t * 12) : 0 }, 0, true); }
  // ---------- C1: em 1944, os generais engavetaram tudo ----------
  if (id === 'C1') { const close = f >= F.os3 - 4;
    card('gen', K.GENERAL, OX - 0.4, -1.6, alive(f, 9, { expr: f >= F.engavetaram ? 'proud' : 'stubborn', look: 0.4, arms: [{ a: 8, e: 6 }, { a: close ? 60 : 30, e: 30, front: true }] }));
    fx('cal', OX + 1.5, 2.5, -2.3, 0.36, 'cal1944', (p) => calFx(p, 1944), 0.04 * Math.sin(t * 3));
    const k = seg(f, F.os3 - 4, F.engavetaram + 2); if (k < 1) fx('fold', lerp(OX + 0.1, OX + 0.6, k), lerp(1.45, 0.75, easeIn(k)), lerp(-0.9, -0.3, k), 0.34 * (1 - 0.4 * k), 'foldS', (p) => folderFx(p, 1), -0.1 + 0.5 * k); }
  // ---------- C1b: ninguém botou fé no bico (o pombo na gaveta, emburrado) ----------
  if (id === 'C1b') { pig('pg', OX + 0.55, 0.62, 0.12, 0.22, { bust: true, eye: f >= F.bico - 3 ? 'lid' : 'sad' }, 0.05 * Math.sin(t * 2));
  }
  // ---------- C2: mas aqui vai a virada (a gaveta treme; "!") ----------
  if (id === 'C2') { const sh = 0.02 * Math.sin(t * 40) * (f >= F.virada - 6 ? 1 : 0); WORLD.drawer.position.x = 0.6 + sh;
    if (f >= F.virada - 3) fx('bang', OX + 0.6, 1.35, -0.2, 0.22 * spring(seg(f, F.virada - 3, F.virada + 6), 8, 4), 'bang', bang, 0.06 * Math.sin(t * 5)); } else WORLD.drawer.position.x = 0.6;
  // ---------- C2b: anos depois, a Marinha tirou o pombo da gaveta ----------
  if (id === 'C2b') { const op = easeOut(seg(f, F.tirou - 4, F.tirou + 10)), up = spring(seg(f, F.pombo3 - 2, F.pombo3 + 10), 9, 4);
    card('nv', NAVY, OX + 1.45, -0.5, alive(f, 12, { expr: f >= F.pombo3 ? 'amazed' : 'confident', look: -0.6, arms: [{ a: 8, e: 6 }, { a: 50 + 30 * op, e: 20, front: true }] }), { flip: true });
    if (f >= F.marinha - 2) fx('nav', OX + 1.5, 2.35, -0.1, 0.38 * spring(seg(f, F.marinha - 2, F.marinha + 8), 8, 4), 'nav', navalFx, 0.04 * Math.sin(t * 3));
    if (f >= F.pombo3 - 2) pig('pg', OX + 0.6, 0.85 + 0.55 * up, -0.05, 0.3, { eye: 'happy', wing: 0.5 + 0.4 * Math.sin(t * 14) }, 0, true); }
  // ---------- C3: e só desistiu dele em 1953 ----------
  if (id === 'C3') { const yr = Math.min(1953, 1948 + Math.floor(seg(f, F.desistiu - 2, F.três2) * 5));
    card('nv', NAVY, OX - 0.3, -1.6, alive(f, 12, { expr: f >= F.desistiu ? 'tired' : 'smile', look: 0.4 }));
    pig('pg', OX + 0.5, 1.06, -0.9, 0.3, { peck: peckAt(t, 1.4), eye: f >= F.desistiu ? 'sad' : 'open' }, 0, true);
    fx('cal', OX + 1.5, 2.5, -2.3, 0.36, `cal|${yr}`, (p) => calFx(p, yr), 0.04 * Math.sin(t * 3)); }
  // ---------- C3b: quando os computadores ficaram tão bons quanto um pombo ----------
  if (id === 'C3b') { pig('pg', LX + 2.7, 1.06, -0.9, 0.34, { peck: peckAt(t, 1.6), eye: f >= F.pombo4 - 4 ? 'lid' : 'open' }, 0, false);
    if (f >= F.bons - 3) fx('eq', LX + 3.35, 1.7, -0.9, 0.3 * spring(seg(f, F.bons - 3, F.bons + 6), 8, 4), 'eq', eqFx, 0.05 * Math.sin(t * 3)); }
  // ---------- Z1: qual bicho você colocaria para pilotar um míssil? (volta à bomba do começo) ----------
  if (id === 'Z1') { winPigeon(f, t, b, { eye: f >= F.pilotar - 3 ? 'lid' : 'open' });
    if (f >= F.míssil2 - 3) fx('q', b[0] + 3.3, b[1] + 0.9, b[2] + 1.0, 0.3 * spring(seg(f, F.míssil2 - 3, F.míssil2 + 6), 8, 4), 'q', qmark, 0.06 * Math.sin(t * 4)); }
};
