// story.js — EP01: tomadas, câmeras, elenco e efeitos. Tudo é função pura do quadro f (30 fps).
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, mixLight, LIGHTS } from './world.js';
import { clamp, lerp, seg, smooth, smoother, easeOut, backOut, spring, rnd, q, camFromKeys, blinkAt, idle } from './motion.js';

export let FRAMES = 929;
let WD = [];
/** quadro em que a n-ésima ocorrência da palavra começa */
const at = (w, n = 0) => { const hits = WD.filter((x) => x.w.toLowerCase().replace(/[^a-zà-ú]/g, '') === w); return hits[Math.min(n, hits.length - 1)].f; };
let F = {};

export const build = async () => {
  WD = await (await fetch('../work/words.json')).json();
  const ph = await (await fetch('../work/phrases.json')).json(); FRAMES = ph.frames;
  F = {
    danca1: at('dançar'), parar1: at('e', 1), foi: at('foi'), mulher: at('mulher'), saiu: at('saiu'), dancou: at('dançou'), sozinha: at('sozinha'),
    por: at('por'), logo: at('logo'), dezenas: at('dezenas'), centenas: at('centenas'), gente: at('gente'), avental: at('avental'), touca: at('touca'),
    vassoura: at('vassoura'), os: at('os'), examinaram: at('examinaram'), todo: at('todo'), veredito: at('veredito'), sangue: at('sangue'), quente: at('quente'),
    demais: at('demais'), tratamento: at('tratamento'), mais: at('mais'), danca2: at('dança'), cidade2: at('cidade', 1), palco: at('palco'), musicos: at('músicos'),
    tocar: at('tocar'), resultado: at('resultado'), banda: at('banda'), vivo: at('vivo'), e3: at('e', 4),
  };
  // começos de tomada (cortes 0-3 quadros antes da palavra)
  F.S2 = F.parar1 - 2; F.S3 = F.foi - 2; F.S4 = at('uma', 1) - 3; F.S6 = F.gente - 2; F.S7 = F.os - 2; F.S8 = F.sangue - 2; F.S9 = F.e3 - 2; F.S10 = at('a', 2) - 2; F.S11 = F.resultado - 2;
  buildWorld();
  makeCrowd();
  // quem atrapalha a lente em QUALQUER momento da tomada fica fora da tomada INTEIRA (nada some/surge no meio dela)
  for (const sh of SHOTS()) {
    const hid = new Set(); HIDE.set(sh.id, hid);
    for (let f = sh.a; f < Math.min(sh.b, FRAMES); f += 2) {
      CAMP = camFor(f, sh).pos; SUBJ = subjFor(f, sh);
      for (const c of CROWD) if (blocks(c.x, c.z)) hid.add(c.id);
    }
  }
  window.F = F;
};

// ---------------- elenco ----------------
const HERO_A = [1, -6.2], HERO_B = [3, -11.7];
let CROWD = [];
const makeCrowd = () => {
  const slots = [];
  const bad = (x, z) => Math.hypot(x - 7, z + 3) < 2.0 || (x > -10.6 && x < -2.4 && z > -12.6 && z < -7.0) || (x > 8.6 && ((z > 1.6 && z < 6.4) || (z > -12 && z < -7)))
    || Math.hypot(x - HERO_A[0], z - HERO_A[1]) < 1.0 || Math.hypot(x - HERO_B[0], z - HERO_B[1]) < 1.0
    || (x > -5.2 && x < 2.8 && z > -2.4) || (x > -0.4 && x < 4.6 && z > -0.8);
  for (let z = -12.9; z < 7.5; z += 1.32) for (let x = -12.6; x < 12.7; x += 1.25) {
    const k = slots.length + 1, jx = x + (rnd(k, 1) - 0.5) * 0.6 + ((Math.round(z * 10) % 2) ? 0.55 : 0), jz = z + (rnd(k, 2) - 0.5) * 0.5;
    if (!bad(jx, jz)) slots.push([jx, jz]);
  }
  CROWD = slots.map(([x, z], i) => {
    const v = Math.floor(rnd(i, 3) * 64), woman = rnd(i, 4) < 0.5;
    return { id: 'c' + i, x, z, o: woman ? K.WOMAN(v) : K.PEASANT(v), seed: 100 + i, d: Math.hypot(x - HERO_B[0], z - HERO_B[1]), style: i % 4,
      expr: ['dance', 'frantic', 'laugh', 'tired', 'dance', 'grin', 'shock'][i % 7] };
  });
};
const T = (f) => f / 30;
const LIGHT_ANG = -2.1; // canvas angle the key light comes from (upper-left)

/** desenha uma pessoa num cartão; key arredondada para só redesenhar quando muda algo visível */
const personCard = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'mid', [w, h] = res === 'hi' ? [720, 1200] : res === 'ins' ? [1200, 2000] : res === 'lo' ? [240, 400] : [420, 700];
  const kOpts = JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v));
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, w, h, key: `${id.replace(/\d+$/, '')}|${JSON.stringify(o).length}|${o.jacket}|${o.dress}|${o.hat}|${res}|${kOpts}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LIGHT_ANG, ...opts }), blob: extra.blob });
};
const dancer = (f, seed, k, style, extra = {}) => {
  const t = extra.qt ? Math.round(T(f) * extra.qt) / extra.qt : T(f);
  const d = K.dancePose(t, seed, k, style);
  return { d, opts: { arms: d.arms, legs: d.legs, tilt: d.tilt, headTilt: d.headTilt, skirtSwish: d.skirtSwish, seed, blink: blinkAt(f, seed) } };
};

// ---------------- tomadas ----------------
const SHOTS = () => [
  { id: 'S1', a: 0, b: F.S2, light: 'hot' }, { id: 'S2', a: F.S2, b: F.S3, light: 'hot' }, { id: 'S3', a: F.S3, b: F.S4, light: 'hot' },
  { id: 'S4', a: F.S4, b: F.logo - 2, light: 'cycle' }, { id: 'S5', a: F.logo - 2, b: F.S6, light: 'hot' }, { id: 'S6', a: F.S6, b: F.S7, light: 'hot' },
  { id: 'S7', a: F.S7, b: F.S8, light: 'hot' }, { id: 'S8', a: F.S8, b: F.S9, light: 'hot' }, { id: 'S9', a: F.S9, b: F.S10, light: 'hot' },
  { id: 'S10', a: F.S10, b: F.S11, light: 'toGolden' }, { id: 'S11', a: F.S11, b: 99999, light: 'night' },
];
const shotAt = (f) => SHOTS().find((s) => f >= s.a && f < s.b);
export const shotId = (f) => shotAt(f).id;

const lightFor = (f, s) => {
  if (s.light === 'cycle') { // "Por dias": dia → noite → dia → noite → dia em ~1 s
    const p = seg(f, F.por - 2, F.logo - 4);
    if (p <= 0) return [LIGHTS.hot, 0];
    const c = (1 - Math.cos(p * Math.PI * 4)) / 2; // 0 → 1 → 0 → 1 → 0
    return [c < 0.5 ? mixLight(LIGHTS.hot, LIGHTS.golden, c * 2) : mixLight(LIGHTS.golden, LIGHTS.night, c * 2 - 1), p];
  }
  if (s.light === 'toGolden') return [mixLight(LIGHTS.hot, LIGHTS.golden, smooth(seg(f, F.musicos - 30, F.resultado))), 0];
  return [LIGHTS[s.light], 0];
};

// câmeras por tomada
const camFor = (f, s) => {
  const k = (fr, pos, look, fov = 40, roll = 0, ease) => ({ f: fr, pos, look, fov, roll, ease });
  switch (s.id) {
    case 'S1': return camFromKeys([k(0, [1.35, 1.58, -3.75], [1.0, 1.42, -6.2], 38), k(22, [1.4, 1.75, -3.2], [1.0, 1.5, -6.2], 39, 1.5),
      k(F.danca1, [1.6, 6.0, 4.5], [0.6, 1.2, -6.5], 41, 2, 'smoother'), k(F.S2, [1.2, 9.5, 11.5], [0.4, 1.0, -6.5], 42, 3)], f);
    case 'S2': return camFromKeys([k(F.S2, [1.7, 1.15, -2.85], [1.0, 1.0, -6.2], 40, -3), k(F.S3, [1.55, 1.2, -3.35], [1.0, 1.05, -6.2], 39, -4.5)], f);
    case 'S3': return camFromKeys([k(F.S3, [-7.5, 7.5, 16], [3.0, 14.5, -40], 46), k(F.S4, [2.5, 7.0, 14.5], [6.0, 14.0, -40], 45)], f);
    case 'S4': return camFromKeys([k(F.S4, [3.9, 1.75, -6.4], [3.0, 1.45, -13.6], 40), k(F.dancou, [3.6, 1.7, -7.1], [3.0, 1.35, -12.3], 40),
      k(F.sozinha + 2, [3.4, 2.4, -6.0], [3.0, 1.3, -11.8], 41), k(F.por, [5.5, 5.2, 1.5], [2.6, 1.6, -11.8], 42), k(F.logo - 2, [5.2, 5.0, 1.0], [2.6, 1.6, -11.8], 42)], f);
    case 'S5': return camFromKeys([k(F.logo - 2, [5.2, 5.0, 1.0], [2.6, 1.6, -11.8], 42), k(F.dezenas + 8, [5.6, 6.2, 3.0], [2.2, 1.2, -10.5], 42),
      k(F.centenas + 18, [1.5, 15.5, 15.5], [0.0, 0.0, -4.5], 44, 2), k(F.S6, [1.0, 16.0, 16.5], [0.0, 0.0, -4.5], 44, 2.5)], f);
    case 'S6': return camFromKeys([k(F.S6, [-4.6, 1.55, 3.1], [-3.0, 1.15, -1.2], 40), k(F.avental + 4, [-3.55, 1.5, 2.3], [-3.0, 1.15, -1.2], 39),
      k(F.touca + 2, [-1.55, 1.5, 2.25], [-1.2, 1.15, -1.5], 39), k(F.vassoura + 2, [0.55, 1.45, 2.1], [0.8, 1.1, -1.2], 39), k(F.S7, [0.85, 1.45, 1.55], [0.8, 1.1, -1.2], 38, 2)], f);
    case 'S7': return camFromKeys([k(F.S7, [1.85, 1.75, 6.8], [1.95, 1.3, 0.9], 46), k(F.todo, [1.9, 1.7, 5.9], [1.95, 1.3, 0.9], 45),
      k(F.veredito + 4, [1.95, 1.62, 4.8], [1.8, 1.35, 1.0], 42, -2), k(F.S8, [1.9, 1.6, 4.5], [1.8, 1.35, 1.0], 41, -2.5)], f, { kicks: [[F.veredito, 0.6]] });
    case 'S8': return camFromKeys([k(F.S8, [1.42, 1.32, 3.95], [1.38, 1.18, 2.55], 40), k(F.demais, [1.4, 1.3, 3.7], [1.38, 1.2, 2.55], 40, 1.5), k(F.S9, [1.4, 1.32, 3.58], [1.38, 1.25, 2.55], 40, 3)], f, { kicks: [[F.demais, 1.2]] });
    case 'S9': return camFromKeys([k(F.S9, [2.45, 1.66, 3.9], [2.3, 1.5, 0.9], 40), k(F.mais, [2.4, 1.64, 3.5], [2.3, 1.55, 0.9], 40),
      k(F.danca2 + 4, [2.35, 1.7, 3.25], [2.3, 1.55, 0.9], 40, 4), k(F.S10, [2.3, 1.75, 3.6], [2.3, 1.4, 0.9], 42, 3)], f, { kicks: [[F.mais, 1.0]] });
    case 'S10': return camFromKeys([k(F.S10, [-1.2, 3.6, 4.5], [-6.5, 1.3, -10], 41), k(F.palco + 6, [-2.4, 3.0, 2.0], [-6.5, 1.4, -10], 41),
      k(F.musicos + 4, [-5.0, 3.9, -1.0], [-6.5, 2.0, -10.2], 42), k(F.S11, [-5.4, 3.7, -2.4], [-6.5, 2.05, -10.2], 41, 1.5)], f);
    default: return camFromKeys([k(F.S11, [7.5, 15.5, 17], [-3.0, 0.5, -7], 44), k(F.banda, [-4.4, 4.6, 1.8], [-6.5, 2.0, -10.2], 43, 2, 'smoother'),
      k(F.vivo, [-5.3, 3.5, -2.6], [-6.5, 2.1, -10.2], 42, 4), k(FRAMES + 10, [-5.5, 3.45, -3.3], [-6.5, 2.15, -10.2], 41, 4.5)], f, { kicks: [[F.vivo, 1.6]] });
  }
};
const DOF = { S1: [11, 0], S2: [11], S3: [0], S4: [6], S5: [0], S6: [10], S7: [9], S8: [14], S9: [12], S10: [4], S11: [0] };

// ---------------- quadro ----------------
const tmpV = new THREE.Vector3();
export const frame = (f) => {
  const s = shotAt(f);
  const [L, cyc] = lightFor(f, s);
  const center = { S10: [-5, -8], S11: [-3, -6], S3: [2, -9], S4: [3, -10] }[s.id] || [1, -4];
  applyLight(L, center);
  // mundo
  const build = s.id === 'S10' ? seg(f, F.S10 + 4, F.musicos - 2) * 0.95 : s.id === 'S11' ? 1 : 0;
  worldAt(f, { door: s.id === 'S4' ? easeOut(seg(f, F.S4 + 2, F.mulher + 6)) : 0, build, cloudFast: s.id === 'S4' ? seg(f, F.por, F.logo) * 30 : 0 });
  // câmera
  const c = camFor(f, s);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look);
  camera.rotateZ(THREE.MathUtils.degToRad(c.roll)); camera.updateProjectionMatrix();
  // lente
  const [cinf, cinfEnd] = DOF[s.id]; const dofK = s.id === 'S1' ? lerp(cinf, 0, smooth(seg(f, 8, 50))) : cinf;
  post.cInf = dofK; post.focus = focusFor(f, s, c);
  // flashes de passagem de tempo
  post.flash = Math.max(0, 1 - (f - F.S3) / 6) * (f >= F.S3 ? 1 : 0) + Math.max(0, 1 - (f - F.S11) / 6) * (f >= F.S11 ? 0.9 : 0);
  post.vignette = s.id === 'S11' ? 0.32 : 0.22;
  // elenco
  beginCards();
  SUBJ = subjFor(f, s); CAMP = c.pos;
  cast(f, s, cyc);
  endCards();
};
let SUBJ = null, CAMP = [0, 0, 0];
const HIDE = new Map();
/** figurante entre a lente e o assunto (ou colado na lente) some do quadro */
const blocks = (x, z) => {
  const dc = Math.hypot(x - CAMP[0], z - CAMP[2]);
  if (dc < 1.7 && CAMP[1] < 4) return true;
  if (!SUBJ || CAMP[1] > 6) return false;
  const vx = SUBJ[0] - CAMP[0], vz = SUBJ[2] - CAMP[2], L = Math.hypot(vx, vz), t = ((x - CAMP[0]) * vx + (z - CAMP[2]) * vz) / L;
  if (t < 0 || t > L - 0.7) return false;
  const perp = Math.abs((x - CAMP[0]) * vz - (z - CAMP[2]) * vx) / L;
  return perp < 0.75 + 0.12 * t;
};
const subjFor = (f, s) => ({ S1: [1, 1.5, -6.2], S2: [1, 1.2, -6.2], S4: [3, 1.4, -11.7], S6: f < F.touca - 6 ? [-3, 1.2, -1.2] : f < F.vassoura - 6 ? [-1.2, 1.2, -1.5] : [0.8, 1.2, -1.1],
    S7: [2.0, 1.4, 1.0], S8: [1.38, 1.2, 2.55], S9: [2.3, 1.55, 0.9], S10: [-6.5, 1.8, -10.2], S11: [-6.5, 1.8, -10.2], S5: [3, 1.4, -11.7] })[s.id] || null;
const focusFor = (f, s, c) => {
  const subj = { S1: [1, 1.5, -6.2], S2: [1, 1.2, -6.2], S4: [3, 1.4, -11.7], S6: f < F.touca - 6 ? [-3, 1.2, -1.2] : f < F.vassoura - 6 ? [-1.2, 1.2, -1.5] : [0.8, 1.2, -1.1],
    S7: [2.0, 1.4, 1.0], S8: [1.38, 1.2, 2.55], S9: [2.3, 1.55, 0.9], S10: [-6.5, 1.8, -10.2] }[s.id];
  if (!subj) return 10;
  const d = Math.hypot(c.pos[0] - subj[0], c.pos[1] - subj[1], c.pos[2] - subj[2]);
  // rack de foco de ~14 quadros na S6
  return d;
};

const cast = (f, s, cyc) => {
  const id = s.id, t = T(f);
  // ---- multidão ----
  let nShow = 0, k = 1;
  if (id === 'S1' || id === 'S2' || id === 'S6' || id === 'S7' || id === 'S8' || id === 'S9' || id === 'S10' || id === 'S11') nShow = CROWD.length;
  if (id === 'S5') nShow = CROWD.length;
  const spawnF = (i, c) => { // S5: dezenas (28 mais próximas) e depois centenas
    if (id !== 'S5') return -999;
    const order = CROWD.slice().sort((a, b) => a.d - b.d).indexOf(c);
    return order < 28 ? F.dezenas - 14 + order * 0.7 : F.centenas - 10 + (order - 28) * 0.22;
  };
  CROWD.forEach((c, i) => {
    if (i >= nShow) return;
    const fs = spawnF(i, c); if (f < fs - 12) return;
    // S5: chegam correndo de fora do quadro (8 m para fora, a partir da heroína), nada surge do nada
    let cx = c.x, cz = c.z, run = 0;
    if (id === 'S5') { const e = easeOut(seg(f, fs - 12, fs + 4)), dx = c.x - HERO_B[0], dz = c.z - HERO_B[1], L = Math.hypot(dx, dz) || 1;
      cx = c.x + dx / L * 8 * (1 - e); cz = c.z + dz / L * 8 * (1 - e); run = 1 - e; }
    const pop = 1;
    // cenas próximas: quem está colado na câmera não aparece
    if (HIDE.get(id).has(c.id)) return;
    if ((id === 'S10') && c.z > -3 && c.x < -1.5) return;
    if (id === 'S11' && c.z > -4.6 && c.x < -1.5 && c.x > -6.5) return;
    const night = id === 'S11';
    const excite = id === 'S11' ? 1 : id === 'S10' ? 0.75 : 1;
    const { d, opts } = dancer(f, c.seed, excite, c.style, { qt: 15 });
    let y = d.hop + run * 0.14 * Math.abs(Math.sin(f * 0.9 + c.seed));
    if (id === 'S11' && f >= F.vivo - 2) y += 0.55 * Math.sin(Math.PI * seg(f, F.vivo - 2, F.vivo + 10)) * (0.7 + 0.3 * rnd(c.seed, 9));
    const expr = id === 'S11' ? (f >= F.vivo - 2 ? 'eureka' : 'dance') : c.expr;
    personCard(c.id, c.o, cx, cz, { ...opts, expr, sweat: expr === 'tired' ? 1 : 0, t: q(t, 6), facing: c.x < 0 ? 1 : -1 }, { res: 'lo', y, s: pop });
  });
  // ---- heroína ----
  if (id === 'S1' || id === 'S2') {
    const tired = id === 'S2';
    const { opts } = dancer(f, 3, tired ? 0.85 : 1, tired ? 1 : 0);
    personCard('hero', K.HEROINE, HERO_A[0], HERO_A[1], { ...opts, expr: tired ? 'tired' : 'frantic', sweat: tired ? 1 : 0, t, look: tired ? 0 : 0.4 }, { res: 'hi', y: opts.legs ? K.dancePose(t, 3, 1, 0).hop * (tired ? 0.6 : 1) : 0 });
  }
  if (id === 'S4' || id === 'S5' || id === 'S10' || id === 'S11') {
    const out = id === 'S4' ? easeOut(seg(f, F.saiu - 4, F.dancou - 2)) : 1;
    const z = lerp(-13.9, HERO_B[1], out);
    const dancing = id !== 'S4' || f >= F.dancou - 3;
    const ramp = id === 'S4' ? smooth(seg(f, F.dancou - 3, F.dancou + 6)) : 1;
    const { d, opts } = dancer(f, 3, dancing ? ramp : 0, 0);
    const tired = id === 'S5' || (id === 'S4' && cyc > 0.5);
    const expr = !dancing ? 'neutral' : f < F.sozinha ? 'frantic' : tired ? 'tired' : 'nervous';
    personCard('hero', K.HEROINE, HERO_B[0], z, { ...opts, expr, sweat: tired ? 1 : 0, t, look: f < F.sozinha && f > F.dancou ? 0.6 : 0 }, { res: 'hi', y: dancing ? d.hop : 0 });
  }
  // vizinhos espiando das janelas na sequência "Por dias"
  if (id === 'S4' && f >= F.por - 2) {
    const peek = [[-4.2, 0.0, F.por], [10.2, 0.0, F.por + 8], [-0.9, 0.0, F.por + 15]];
    peek.forEach(([x, y, f0], i) => {
      if (f < f0) return;
      const up = backOut(seg(f, f0, f0 + 6));
      placeCard({ id: 'peek' + i, x: x + (1 - up) * 0.5, z: -13.8, y: 0, s: 1, w: 360, h: 600, key: `peek${i}|${blinkAt(f, 40 + i)}`, blob: true,
        draw: (g) => { K.person(new K.Pen(g), i === 1 ? K.WOMAN(5) : K.PEASANT(i + 6), { expr: 'shock', seed: 40 + i, arms: [{ a: 10, e: 8 }, { a: 30, e: 120, front: true }], headTilt: 6, blink: blinkAt(f, 40 + i), light: LIGHT_ANG }); } });
    });
  }
  // ---- trio: avental, touca, vassoura ----
  if (id === 'S6' || id === 'S7') {
    const trio = [[K.BAKER, -3.0, -1.2, 61, 2, F.avental], [K.COIF_LADY, -1.2, -1.5, 62, 1, F.touca], [K.SWEEPER, 0.8, -1.1, 63, 3, F.vassoura]];
    trio.forEach(([o, x, z, seed, style, fw], i) => {
      if (id !== 'S6' && id !== 'S7') { if (id === 'S11' || id === 'S10' || id === 'S5') return; }
      const { d, opts } = dancer(f, seed, 1, style);
      let o2 = { ...opts, expr: ['dance', 'laugh', 'grin'][i], t, seed };
      if (i === 2) { // dança com a vassoura como par
        const sw = Math.sin(t * 6.283 * 1.1);
        o2 = { ...o2, arms: [{ a: 50, e: 55, front: true }, { a: 35 + 8 * sw, e: 70, front: true }], prop: { kind: 'broom', side: 1, ang: -20 + 14 * sw }, tilt: 8 * sw, headTilt: -6 * sw, expr: f > F.vassoura ? 'smile_closed' : 'grin' };
      }
      const pop = id === 'S6' ? 1 + 0.08 * Math.exp(-Math.max(0, f - fw) / 5) * (f >= fw ? 1 : 0) : 1;
      personCard('trio' + i, o, x, z, o2, { res: id === 'S6' ? 'hi' : 'mid', y: d.hop, s: pop });
    });
  }
  // ---- médicos ----
  if (id === 'S7' || id === 'S8' || id === 'S9') {
    // paciente examinado
    const pat = dancer(f, 77, 0.8, 1);
    personCard('patient', K.PEASANT(13), 2.95, 0.7, { ...pat.opts, expr: 'tired', sweat: 1, t, facing: -1 }, { res: 'mid', y: pat.d.hop });
    // d0: barbudo com lupa (S7) → pensa e dança (S9)
    let o0;
    if (id === 'S7') {
      const turn = f >= F.todo - 2, ver = f >= F.veredito - 2;
      o0 = { expr: ver ? 'stern' : 'squint', arms: [{ a: 10, e: 8 }, { a: ver ? 18 : 55, e: ver ? 10 : 95, front: true }], prop: ver ? null : { kind: 'magnifier', side: 1, ang: turn ? -10 : 40 }, facing: turn ? 0 : 1, look: turn ? 0 : 0.6, tilt: turn ? 0 : 6, seed: 5, blink: blinkAt(f, 5) };
    } else {
      const thinking = f < F.mais - 1, dancing = f >= F.danca2 - 2;
      if (thinking) o0 = { expr: 'think', arms: [{ a: 12, e: 6 }, { a: 28, e: 128, front: true }], headTilt: 4 * Math.sin(t * 2), look: -0.5, seed: 5, blink: blinkAt(f, 5) };
      else if (!dancing) { const e = spring(seg(f, F.mais - 1, F.mais + 10), 10, 5); o0 = { expr: 'eureka', arms: [{ a: 12, e: 6 }, { a: lerp(28, 145, e), e: lerp(128, 8, e) }], tilt: -3 * e, seed: 5 }; }
      else { const dd = dancer(f, 5, smooth(seg(f, F.danca2 - 2, F.danca2 + 8)), 0); o0 = { ...dd.opts, expr: 'dance', seed: 5 }; }
    }
    const d0x = id === 'S9' ? 2.3 : 2.0;
    personCard('doc0', K.DOCTOR(0), d0x, 0.9, { ...o0, t }, { res: 'hi' });
    // d1: com o frasco
    const heat = id === 'S8' ? seg(f, F.sangue, F.demais) : id === 'S9' ? 1 : 0;
    personCard('doc1', K.DOCTOR(1), 0.95, 1.35, { expr: id === 'S7' && f >= F.veredito - 2 ? 'stern' : 'smile', arms: [{ a: 32, e: 118, front: true }, { a: 10, e: 8 }], prop: { kind: 'flask', side: -1, heat: heat ? t : 0 }, seed: 6, blink: blinkAt(f, 6), facing: 1, t }, { res: 'hi' });
    if (id === 'S8') { // inserto: mão + frasco fervendo, rolha estoura em "demais"
      const pop = seg(f, F.demais - 1, F.demais + 14);
      placeCard({ id: 'insert', x: 1.38, z: 2.55, y: 0.62, s: 0.42, w: 1200, h: 2000, key: `ins|${q(heat, 30)}|${q(t, 30)}|${q(pop, 30)}`, blob: false,
        draw: (g) => K.flaskInsert(new K.Pen(g), heat, t, pop) });
      if (pop > 0) placeCard({ id: 'burst', x: 1.38, z: 2.5, y: 1.5, s: 0.35, w: 500, h: 500, key: `b|${q(pop, 20)}`, blob: false, draw: (g) => { g.scale(600 / 500, 1000 / 500); K.fxBurst(new K.Pen(g), Math.min(1, 0.5 + pop * 1.2), '#ffe27a'); } });
    }
  }
  // ---- palco: carpinteiros e músicos ----
  if (id === 'S10' || id === 'S11') {
    if (id === 'S10') [[-8.6, -7.3, 0], [-4.7, -7.1, 1]].forEach(([x, z, i]) => { // martelam até o palco ficar pronto, depois dançam
      if (f < F.musicos - 8) {
        const ph = ((f + i * 5) % 12) / 12, strike = ph < 0.25 ? ph / 0.25 : 1 - (ph - 0.25) / 0.75;
        personCard('carp' + i, K.CARPENTER(i), x, z, { expr: 'stern', arms: [{ a: 10, e: 8 }, { a: 150 - 95 * strike, e: 20 }], prop: { kind: 'hammer', side: 1, ang: -40 + 120 * strike }, tilt: 4 * strike, seed: 80 + i, blink: blinkAt(f, 80 + i) }, { res: 'mid' });
      } else { const { d, opts } = dancer(f, 80 + i, smooth(seg(f, F.musicos - 8, F.musicos + 2)), i); personCard('carp' + i, K.CARPENTER(i), x, z, { ...opts, expr: 'grin' }, { res: 'mid', y: d.hop }); }
    });
    const mus = [['lute', -7.65], ['drum', -6.5], ['flute', -5.35]];
    mus.forEach(([instr, x], i) => {
      const f0 = F.musicos - 6 + i * 3;
      // esperam ao lado do palco desde o começo da tomada e sobem num pulo em "músicos"
      const j = id === 'S10' ? seg(f, f0, f0 + 10) : 1;
      const y = lerp(0, 1.12, smooth(j)) + 0.9 * Math.sin(Math.PI * j);
      const zz = lerp(-6.4, -10.2, smooth(j)), xx = lerp(x + 3.4 + 0.15 * i, x, smooth(j));
      const waiting = id === 'S10' && f < f0;
      const stop = waiting || (id === 'S11' && f < F.banda - 6); // a música para em "Resultado"
      const play = stop ? 0 : 1, tt = stop ? (waiting ? 0.37 * i : q(T(F.resultado), 30)) : t;
      const bob = play * 0.03 * Math.abs(Math.sin(tt * 6.283 * 1.2 + i));
      const final = id === 'S11' && f >= F.vivo - 2 ? 0.4 * Math.sin(Math.PI * seg(f, F.vivo - 2, F.vivo + 9)) : 0;
      personCard('mus' + i, K.MUSICIAN(i), xx, zz, { instr, t: tt * play, expr: final > 0 ? 'eureka' : waiting ? 'smile' : stop ? 'nervous' : ['grin', 'stern', 'whistle'][i], seed: 90 + i, blink: blinkAt(f, 90 + i), tilt: play * 4 * Math.sin(tt * 7 + i), legs: { l: play * Math.max(0, Math.sin(tt * 7.5 + i)) * 0.35 } },
        { res: 'hi', y: y + bob + final });
    });
    // notas musicais subindo do palco
    const n0 = id === 'S10' ? F.musicos + 4 : F.banda - 6; // as notas nascem uma a uma quando a música (re)começa
    for (let n = 0; n < 7; n++) {
      const age = T(f - n0), ph = (age * 0.55 - n / 7 + 10) % 1, x = -8.6 + n * 0.75 + 0.4 * Math.sin(ph * 6 + n), y = 2.6 + ph * 3.2;
      if (age < n * 0.18) continue;
      placeCard({ id: 'note' + n, x, z: -9.9, y, s: 0.22, w: 260, h: 433, key: `note${n % 2}|${n % 3}`, blob: false,
        draw: (g) => { g.translate(130, 300); g.scale(1.6, 1); K.fxNote(new K.Pen(g), n % 2, ['#1f2a44', '#c9373a', '#2f6a9a'][n % 3]); } });
    }
    if (id === 'S11' && f >= F.vivo - 1) { const p = seg(f, F.vivo - 1, F.vivo + 16);
      placeCard({ id: 'burst2', x: -6.5, z: -10.0, y: 2.6, s: 1.5, w: 500, h: 500, key: `b2|${q(p, 20)}`, blob: false, draw: (g) => { g.scale(600 / 500, 1000 / 500); K.fxBurst(new K.Pen(g), 0.5 + 0.5 * p, '#ffe27a', 12); } }); }
  }
};
