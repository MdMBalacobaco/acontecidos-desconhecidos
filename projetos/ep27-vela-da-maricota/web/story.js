// story.js — EP27 "Ela guardou a vela errada" (lenda da procissão das almas de Mariana, MG; contada como lenda, com fonte).
// Terror no canal: o medo vem do que NÃO se mostra (capuz vazio, mão que espera, gaveta que abre), do silêncio e da luz que tem dono (vela, lua, lampião).
// Quadro 0 = os olhos dela na fresta com vultos já cruzando a lente; final = a mesma fresta (laço).
// Pistas honestas: o lenço mostarda dela volta dentro do último capuz; a mão que entrega a vela é a mão que volta para buscar.
import { THREE, camera, post, placeCard, beginCards, endCards } from './engine.js';
import * as K from './toon.js';
import './atuacao.js';   // registra as expressões medo, desespero e espanto
import * as D from './lendas.js';
import { build as buildWorld, worldAt, QX, JX, CX, CZ } from './world.js';
import { LUZES, misturar, aplicarLuz, soprar, claroes, tremula } from './noite.js';
import { clamp, lerp, seg, smooth, smoother, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';

export let FRAMES = 1482;
let WD = [], F = {}, SHOTS = [];
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
export const build = async () => {
  WD = await (await fetch('../work/words.json')).json(); FRAMES = (await (await fetch('../work/phrases.json')).json()).frames;
  const seq = [['espiava'], ['todo', 'todo1'], ['janela', 'jan1'], ['até'], ['olhou'], ['volta', 'volta1'], ['contam'], ['mariana'], ['maricota', 'mar1'], ['sabia'], ['cidade'], ['de', 'dia0'], ['dia'], ['bastava'], ['passou'], ['vigiar'], ['noite', 'noite2'], ['também'],
    ['numa'], ['santa'], ['veio', 'veio1'], ['procissão', 'pro1'], ['todo', 'todo2'], ['capuz'], ['nenhum'], ['rosto'], ['conhecido'], ['um'], ['veio', 'veio2'], ['janela', 'jan2'], ['entregou'], ['vela', 'vela1'], ['guarda'], ['mim'], ['volta', 'volta2'], ['pego'],
    ['maricota', 'mar2'], ['feliz'], ['finalmente'], ['confiava'], ['de', 'mad0'], ['madrugada'], ['voltou'], ['e', 'mao0'], ['mão'], ['parou'], ['janela', 'jan3'], ['esperando'], ['ela', 'ela2'], ['abriu'], ['gaveta'], ['a', 'v0'], ['vela', 'vela2'], ['virado'], ['osso'], ['de', 'g0'], ['gente'],
    ['tem', 't0'], ['morreu'], ['susto'], ['hoje'], ['naquela'], ['fila'], ['olhando'], ['janelas'], ['tem', 'cta'], ['fofoqueira'], ['rua'], ['comenta'], ['aí']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  F.sil = 1028;   // silêncio antes da gaveta
  const S = [['H1', 0], ['H2', F.até - 3], ['H3', F.volta1 - 1], ['S1', F.contam - 1], ['S2', F.mar1 - 8], ['N1', F.dia0 - 1], ['P1', F.numa - 1], ['P2', F.todo2 - 1], ['P3', F.nenhum - 2], ['P4', F.um - 3], ['P5', F.jan2 + 5], ['P6', F.guarda - 3],
    ['I1', F.mar2 - 1], ['I2', F.finalmente - 2], ['R1', F.mad0 - 1], ['R2', F.mao0 - 1], ['R3', F.sil], ['G1', F.ela2 - 2], ['G2', F.v0 - 1], ['G3', F.osso - 14], ['G4', F.gente - 9], ['Z1', F.t0 - 1], ['Z2', F.hoje - 4], ['Z3', F.olhando - 2], ['Z4', F.cta - 2], ['Z4b', F.fofoqueira + 5], ['Z5', F.comenta - 6]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 })); buildWorld(); window.F = F; window.SHOTS = SHOTS; };
const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[0];
export const shotId = (f) => shotAt(f).id;

// ---------------- elenco ----------------
const LENCO = '#e8b53a', PELE = K.SKINS[2], MARI = { jacket: '#8a3f5c', dress: '#6a2f4c', apron: '#efe6d2', pants: '#4a3a33', boots: '#3a2a20', skin: PELE, hat: 'kerchief', kerchief: LENCO };
const POVO = [{ jacket: '#3a6a4a', pants: '#5a4a3a', boots: '#3a2a20', skin: K.SKINS[3], hat: 'straw', hair: '#2b211b' }, { ...K.LADY(1), kerchief: '#f4efe2' }, { jacket: '#c98a3a', pants: '#3a4a6a', boots: '#3a2a20', skin: K.SKINS[1], hat: 'straw', hair: '#5a3b2a' }, { ...K.LADY(2), kerchief: '#c9606a' }];
const LA = -2.1;
const card = (id, o, x, z, opts, e = {}) => { const [w, h] = e.res === 'mid' ? [420, 700] : [720, 1200]; placeCard({ id, x, z, y: e.y || 0, s: e.s || 1, roll: e.roll || 0, w, h, blob: e.blob, flip: e.flip, sx: e.sx, sy: e.sy,
  key: `${id}|${o.jacket}|${o.hat}|${w}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`, draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) }); };
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.3 * Math.sin(f / 30 * 1.3 + seed), headTilt: (o.headTilt || 0) + 2.2 * Math.sin(f / 30 + seed * 2), blink: o.blink ?? blinkAt(Math.floor(f), seed), look: (o.look || 0) + .06 * Math.sin(f / 30 * .7 + seed) });
const fx = (id, cx, cy, cz, s, key, draw, { roll = 0, flip = false, res = 1 } = {}) => s > .002 && placeCard({ id: 'x_' + id, x: cx, y: cy - .844 * s, z: cz, s, w: 300 * res, h: 500 * res, key: key + '|' + res, blob: false, roll, flip, draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
let CH = [];   // clarões do quadro
/** ponto do desenho 600×1000 → mundo, um tico para a frente do cartão */
const pontoDe = (x, z, s, dx, dy, y = 0, frente = .1) => { const a = Math.atan2(camera.position.x - x, camera.position.z - z); const l = (dx - 300) * .00225 * s; return [x + l * Math.cos(a) + frente * Math.sin(a), y + (975 - dy) * .00225 * s, z - l * Math.sin(a) + frente * Math.cos(a)]; };
/** um da procissão. Desliza: não tem passo nem balanço de gente. */
const alma = (id, x, z, f, o = {}, e = {}) => { const s = e.s || 1.04, sem = e.sem ?? rnd(id.length * 7 + id.charCodeAt(id.length - 1), 3) * 6, t = f / 30, op = { giro: 0, lado: 1, vela: 1, ...o, giro: q(o.giro || 0, 14), olhos: q(o.olhos || 0, 8), fase: q((t * 1.9 + sem) % 1, 8) % 1, onda: q((t * .55 + sem) % 1, 8) % 1, curva: q((o.curva || 0) + .8 * Math.sin(t * 1.1 + sem), 3) };
  const [w, h] = e.res === 'mid' ? [420, 700] : e.res === 'max' ? [1200, 2000] : [720, 1200]; placeCard({ id, x, z, y: e.y || 0, s, w, h, blob: false, roll: e.roll || 0, key: `alma|${w}|${JSON.stringify(op)}`, draw: (g) => D.encapuzado(new K.Pen(g), op) });
  if (op.vela) { const [mx, my] = op.mao || [300 + op.lado * 26 * (1 - op.giro), 590], k = tremula(t, sem) * (e.k ?? 1); CH.push({ p: pontoDe(x, z, s, mx, my - 122, e.y || 0), s: 1.15 * s, k: .5 * k, luz: 2.6 * k, dist: 5 }); } };
/** janela acesa com gente espiando por trás da cortina */
const espia = (p, { olha = 0, sobe = 1, v = 0 }) => { const cor = ['#c9606a', '#3a6a4a', '#7a5ac9'][v % 3]; p.poly([[42, 142], [258, 142], [258, 458], [42, 458]], '#5a3a2a', 7); p.poly([[56, 156], [244, 156], [244, 444], [56, 444]], '#ffcb74', 5);
  p.clip([[56, 156], [244, 156], [244, 444], [56, 444]], () => { const y = 330 + 150 * (1 - sobe); p.ell(150, y, 58, 70, '#3a2030', 0); p.poly([[70, y + 200], [84, y + 78], [150, y + 56], [216, y + 78], [230, y + 200]], '#3a2030', 0); if (v % 2) { p.ell(150, y - 46, 98, 14, '#2a1624', 0); p.poly([[106, y - 48], [116, y - 94], [184, y - 94], [194, y - 48]], '#2a1624', 0); } else p.ell(150, y - 82, 26, 24, '#3a2030', 0);
    for (const s of [-1, 1]) { p.ell(150 + s * 23, y, 17, 20, '#fff8e8', 4); p.ell(150 + s * 23 + 8 * olha, y + 1, 7.5, 8.5, '#241726', 0); } for (const s of [-1, 1]) { const x = 150 + s * 94; p.poly([[x, 150], [150 + s * 50, 150], [150 + s * 62, 300], [150 + s * 84, 450], [x, 450]], cor, 5); p.stroke([[150 + s * 74, 156], [150 + s * 80, 444]], 4, K.shade(cor, .7)); } }); };

export const frame = (f) => {
  const s = shotAt(f), { id, a, b: fim } = s, b = Math.min(fim, FRAMES), t = f / 30, u = f - a, v = u / (b - a); CH = []; beginCards();
  const cam = (keys, kicks) => { const c = camFromKeys(keys.map((k, i) => ({ f: a + (b - a) * (k.u ?? i / Math.max(1, keys.length - 1)), ...k })), f, { kicks }); const m = .012; camera.position.set(c.pos[0] + m * Math.sin(t * .9), c.pos[1] + m * Math.sin(t * 1.27 + 1), c.pos[2]); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(c.look[0], c.look[1], c.look[2]); camera.rotateZ(c.roll * Math.PI / 180); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
  const foca = (p, ab = 4) => { post.focus = camera.position.distanceTo(new THREE.Vector3(...p)); post.cInf = ab; };
  let st = { noite: 1, je: 2.6, jq: 0, gaveta: 0, dentro: 'vela' }, L = LUZES.luar, centro = [0, 3], nev = 1; post.flash = 0;
  const casa = (k = 1) => CH.unshift({ p: [.9, 2.3, -1.6], s: .01, k: .02, luz: 3.4 * k * tremula(t, 3), dist: 6, cor: '#ffb868' });   // lampião dentro da casa dela
  const lamp = (k = 1) => { fx('cast', CX + .5, 1.04 + .178, CZ - .05, .3, `cast|${q((t * 1.7) % 1, 8) % 1}|${k > .05 ? 1 : 0}`, (p) => D.vela(p, { acesa: k > .05 ? 1 : 0, fase: q((t * 1.7) % 1, 8) % 1 }), { res: 2 }); CH.unshift({ p: [CX + .5, 1.36, CZ + .06], s: 1.5, k: .55 * k * tremula(t, 1), luz: 4.2 * k * tremula(t, 1), pl: [CX + .4, 1.75, CZ + .75], dist: 6.5, cor: '#ffb868' }); };

  // ---------- H1: a fresta. Os olhos dela seguem os vultos que cruzam a lente ----------
  if (id === 'H1') { const ab = lerp(.8, 2.6, smoother(seg(f, 4, 34))); st.je = ab; st.jd = ab; L = misturar(LUZES.luar, LUZES.lamparina, .35); casa(1.1);
    cam([{ pos: [.02, 1.62, 2.75], look: [0, 1.6, -.8], fov: 37 }, { pos: [.0, 1.6, 2.05], look: [0, 1.58, -.8], fov: 35 }]); foca([0, 1.6, -.75], 5);
    const olha = Math.sin(t * 3.1 + .6); card('mari', MARI, 0, -.72, alive(f, 7, { expr: f > F.todo1 ? 'malicia' : 'suspicious', look: 1.0 * olha, headTilt: 5 * olha, arms: [{ a: 12, e: 8 }, { a: 12, e: 8 }] }));
    for (let i = 0; i < 4; i++) { const x = -.42 + u * .0165 - i * .62; if (x > -1.5 && x < 1.3) alma('v' + i, x, 1.35, f, { lado: 1 }, { sem: i * 2, k: .9, y: -.66 }); } CH.push({ p: [.3 * Math.sin(u * .1), 1.32, -.4], s: 1.1, k: .26 * tremula(t, 4), luz: 2.4, dist: 3 }); }
  // ---------- H2: o que ela vê. Um deles vira o capuz para nós em "olhou" ----------
  if (id === 'H2') { const vira = smoother(seg(f, F.olhou - 7, F.olhou + 9)), z = lerp(-1.0, .35, smoother(seg(f, a, F.olhou))); st.je = 2.6; casa(.7);
    cam([{ pos: [.12, 1.62, z], look: [-.05, 1.5, 4.4], fov: 40, u: 0 }, { pos: [.05, 1.6, z + .5 * easeOut(seg(f, F.olhou - 4, b))], look: [0, 1.56, 4.4], fov: lerp(40, 25, smoother(seg(f, F.olhou - 6, F.olhou + 12))), u: 1 }], [[F.olhou + 4, .5]]); foca([0, 1.5, 4.2], 3);
    for (let i = 0; i < 6; i++) { const x = -4.6 + i * 1.62 + (f - F.olhou) * .0105 * (i === 3 ? 1 - vira * .9 : 1) - .22; alma('a' + i, x, i === 3 ? 4.0 : 4.25 + .5 * (i % 2), f, { lado: -1, giro: i === 3 ? vira : 0, olhos: i === 3 ? seg(f, F.olhou + 4, F.olhou + 13) : 0 }, { sem: i * 1.3 }); } }
  // ---------- H3: ela é que se assusta; as folhas batem ----------
  if (id === 'H3') { const fecha = easeIn(seg(f, a + 11, a + 18)); st.je = lerp(2.3, .0, fecha); casa(1); cam([{ pos: [.0, 1.62, 2.6], look: [0, 1.62, -.7], fov: 36 }, { pos: [0, 1.62, 2.9], look: [0, 1.62, -.7], fov: 36 }], [[a + 18, 1.1]]); foca([0, 1.6, -.3], 3); const k = seg(f, a, a + 5);
    card('mari', MARI, 0, -.72 - .25 * k, alive(f, 7, { expr: 'medo', look: 0, blink: 0, headTilt: -4 * k, arms: [{ a: 120 + 20 * k, e: 70, front: true }, { a: 120 + 20 * k, e: 70, front: true }] }), { sy: 1 + .05 * Math.sin(Math.PI * k) }); }
  // ---------- S1: Mariana de dia ----------
  if (id === 'S1') { L = { ...LUZES.dia, sun: [30, 32, 16] }; st.noite = 0; nev = 0; st.je = 2.6; centro = [-14, 4]; cam([{ pos: [-7.6, 3.6, 5.0], look: [-31, 5.0, 4.5], fov: 46 }, { pos: [-10.2, 2.4, 4.8], look: [-31, 4.0, 4.5], fov: 45 }]); foca([-22, 2, 4.5], 1.5);
    POVO.forEach((o, i) => { const d = i % 2 ? 1 : -1, x = -19 + i * 1.25 + d * u * .028, p = (u * .055 + i * .3) % 1; card('p' + i, o, x, 3.0 + i * 1.0, alive(f, 20 + i, { expr: ['smile', 'laugh', 'neutral', 'smile'][i], look: d * .6, legs: { l: Math.max(0, Math.sin(p * 6.28)) * .4, r: Math.max(0, -Math.sin(p * 6.28)) * .4 }, arms: [{ a: 14 + 16 * Math.sin(p * 6.28), e: 10 }, { a: 14 - 16 * Math.sin(p * 6.28), e: 10 }] }), { res: 'mid' }); }); }
  // ---------- S2: ela sabe da vida de todo mundo ----------
  if (id === 'S2') { L = LUZES.dia; st.noite = 0; nev = 0; cam([{ pos: [-1.5, 1.75, 4.4], look: [0, 1.58, -.6], fov: 37 }, { pos: [-.75, 1.66, 3.1], look: [0, 1.58, -.6], fov: 35 }]); foca([0, 1.6, -.7], 3.4); const w = Math.sin(u * .062 + .4);
    card('mari', MARI, 0, -.72, alive(f, 7, { expr: f >= F.cidade ? 'malicia' : 'grin', look: 1.0 * w, headTilt: 8 * w, arms: [{ a: 12, e: 8 }, { a: f >= F.sabia ? 96 + 8 * Math.sin(t * 5) : 12, e: f >= F.sabia ? 70 : 8, front: true }] }));
    POVO.forEach((o, i) => { const d = i % 2 ? 1 : -1, x = d * (u - 12 - i * 19) * .062, p = (u * .07 + i * .3) % 1; if (Math.abs(x) < 3.4) card('p' + i, o, x - .5, 1.55 + .2 * i, alive(f, 20 + i, { expr: 'neutral', look: d * .7, arms: [{ a: 14 + 18 * Math.sin(p * 6.28), e: 10 }, { a: 14 - 18 * Math.sin(p * 6.28), e: 10 }] })); }); }
  // ---------- N1: o dia vira noite no mesmo quadro e ela continua lá ----------
  if (id === 'N1') { const k1 = smooth(seg(f, F.bastava, F.passou + 4)), k2 = smooth(seg(f, F.passou + 6, F.noite2 - 2)); L = k2 > 0 ? misturar(LUZES.entardecer, LUZES.luar, k2) : misturar(LUZES.dia, LUZES.entardecer, k1); st.noite = k2; nev = k2; if (k2 > .05) casa(1.15 * k2); const cans = seg(f, F.vigiar, F.também);
    cam([{ pos: [.75, 1.68, 3.7], look: [0, 1.56, -.6], fov: 34 }, { pos: [.3, 1.6, 2.7], look: [0, 1.57, -.6], fov: 33 }]); foca([0, 1.6, -.7], 3.4); const w = Math.sin(u * .075);
    card('mari', MARI, 0, -.72, alive(f, 7, { expr: f < F.passou ? 'grin' : f < F.noite2 ? 'squint' : 'suspicious', look: .9 * w, headTilt: 6 * w + 5 * cans, arms: [{ a: 12, e: 8 }, { a: 78 + 6 * Math.sin(t * 2), e: 104, front: true }], prop: { kind: 'xicara', side: 1 } }));
    const pe = K.SKINS; if (k2 < .8) { const x = -2.6 + u * .062; if (x < 2.6) card('p0', POVO[0], x, 1.7, alive(f, 20, { expr: 'tired', look: .6, arms: [{ a: 16, e: 12 }, { a: 10, e: 8 }] })); } }
  // ---------- P1: as velas saem da névoa ----------
  if (id === 'P1') { L = misturar(LUZES.luar, LUZES.assombro, .55); centro = [-10, 4]; cam([{ pos: [3.4, 1.5, 4.55], look: [-31, 7.6, 5.1], fov: 40 }, { pos: [1.6, 1.25, 4.55], look: [-31, 6.2, 5.0], fov: 40 }]); foca([-5, 1.5, 4.5], 2);
    for (let i = 0; i < 12; i++) { const l = i % 2, x = -5.6 - Math.floor(i / 2) * 2.0 + u * .044 - (l ? .9 : 0); alma('n' + i, x, l ? 5.75 : 3.3, f, { giro: 1, curva: l ? -1 : 1 }, { sem: i * 1.7, res: i > 3 ? 'mid' : undefined, k: 1 }); } }
  // ---------- P2: capuz atrás de capuz ----------
  if (id === 'P2') { L = LUZES.assombro; centro = [-4, 4]; const x0 = -6 + u * .036; cam([{ pos: [x0 + 2.5, 1.66, 1.5], look: [x0 - .5, 1.5, 4.0], fov: 43 }, { pos: [x0 + 1.5, 1.62, 1.7], look: [x0 - .5, 1.52, 4.0], fov: 41 }]); foca([x0 + .3, 1.5, 3.9], 2.6);
    for (let i = 0; i < 9; i++) alma('b' + i, x0 + 1.15 - i * .98 + u * .006, 3.9 + .12 * (i % 2), f, { lado: 1, giro: .3 }, { sem: i * 1.9 }); }
  // ---------- P3: e dentro do capuz… nada ----------
  if (id === 'P3') { L = LUZES.assombro; centro = [-4, 4]; const vira = smoother(seg(f, a, a + 16)); cam([{ pos: [-4.0, 1.6, 1.6], look: [-4, 1.5, 4], fov: 40 }, { pos: [-4.0, 1.58, 2.3], look: [-4, 1.54, 4], fov: 33 }]); foca([-4, 1.55, 3.95], 3.4);
    alma('b2', -4, 3.95, f, { lado: 1, giro: .15 + .85 * vira }, { sem: 3, res: 'max' }); for (const i of [0, 1]) alma('c' + i, -4 + (i ? 1.35 : -1.35) + u * .006, 4.9, f, { lado: 1, giro: .1 }, { sem: i * 2.2 }); }
  // ---------- P4: um deles sai da fila e vem ----------
  if (id === 'P4') { L = LUZES.assombro; casa(1.1); st.je = 2.75; const k = smoother(seg(f, a, F.jan2 - 2)); cam([{ pos: [1.15, 1.95, 5.0], look: [.05, 1.42, -.2], fov: 38 }, { pos: [.95, 1.85, 3.5], look: [.05, 1.46, -.2], fov: 38 }]); foca([0, 1.5, -.5], 2.6);
    card('mari', MARI, -.12, -.72, alive(f, 7, { expr: f > F.veio2 ? 'nervous' : 'amazed', look: .9, blink: 0, arms: [{ a: 62, e: 96, front: true }, { a: 92, e: 96, front: true }] })); alma('um', lerp(1.3, .68, k), lerp(3.3, 1.0, k), f, { costas: 1, vela: 0, curva: 3 * k }, { sem: 3 }); CH.push({ p: [lerp(1.1, .3, k), 1.25, lerp(2.9, .6, k)], s: 1.6, k: .34 * tremula(t, 3), luz: 3.6 * tremula(t, 3), dist: 5 }); }
  // ---------- P5: a mão passa pelo parapeito com a vela ----------
  if (id === 'P5') { L = LUZES.assombro; casa(.9); st.je = 2.75; const k = smoother(seg(f, a, F.vela1 - 4)); cam([{ pos: [.3, 1.86, -1.7], look: [.0, 1.36, .35], fov: 42 }, { pos: [.18, 1.74, -1.4], look: [0, 1.33, .3], fov: 39 }], [[F.vela1 - 3, .3]]); foca([0, 1.2, -.05], 3.2);
    alma('um', .02, lerp(1.25, .72, k), f, { giro: 1, vela: 0, curva: 2 * k }, { sem: 3, res: 'max' }); const y = lerp(1.42, 1.17, k), z = lerp(.45, -.2, k), fa = q((t * 1.9) % 1, 8) % 1; fx('mao', .02, y, z, .36, `mp|${fa}|1`, (p) => D.maoPedinte(p, { vela: 1, fase: fa }), { res: 3 }); CH.push({ p: [.02, y + .32, z - .06], s: 1.0, k: .6 * tremula(t, 2), luz: 3.4 * tremula(t, 2), dist: 4 }); }
  // ---------- P6: "guarda pra mim" ----------
  if (id === 'P6') { L = LUZES.assombro; st.je = 2.75; cam([{ pos: [.05, 1.5, -1.0], look: [0, 1.36, 1.1], fov: 41, roll: 0 }, { pos: [.02, 1.52, -.55], look: [0, 1.42, 1.1], fov: 40, roll: 2.2 }]); foca([0, 1.5, .95], 2.6); const sus = .5 + .5 * Math.sin(u * .42);
    alma('um', 0, .95, f, { giro: 1, mao: [300, 640], curva: 3 * Math.sin(u * .05), olhos: 0 }, { sem: 3, res: 'max', k: .75 + .45 * sus }); for (const i of [0, 1]) alma('d' + i, (i ? 1.5 : -1.3) - u * .006, 4.4, f, { lado: -1 }, { sem: i * 2.2 }); }
  // ---------- I1: ela abraça a vela, toda prosa ----------
  if (id === 'I1') { L = LUZES.lamparina; centro = [QX, 0]; st.jq = .1; lamp(.8); const pulo = Math.abs(Math.sin(u * .16)) * .05; cam([{ pos: [QX + .5, 1.6, 2.7], look: [QX + .45, 1.42, -.6], fov: 36 }, { pos: [QX + .42, 1.6, 2.05], look: [QX + .45, 1.46, -.6], fov: 35 }]); foca([QX + .45, 1.5, -.6], 3.4); const fa = q((t * 1.7) % 1, 6) % 1;
    card('mari', MARI, QX + .45, -.6, alive(f, 7, { expr: f > F.feliz - 3 ? 'laugh' : 'grin', look: .1, tilt: 4 * Math.sin(u * .16), headTilt: 7 * Math.sin(u * .16 + .5), arms: [{ a: 66, e: 104, front: true }, { a: 60, e: 108, front: true }], prop: { kind: 'velaMao', side: 1, heat: fa } }), { y: pulo }); CH.push({ p: [QX + .62, 1.42, -.4], s: .9, k: .42 * tremula(t, 5), luz: 2 }); }
  // ---------- I2: guarda na gaveta e fecha com o quadril ----------
  if (id === 'I2') { L = LUZES.lamparina; centro = [QX, 0]; lamp(1); const fec = easeIn(seg(f, F.confiava + 3, F.confiava + 11)); st.gaveta = 1 - fec; cam([{ pos: [CX - 1.25, 1.75, 1.3], look: [CX - .34, 1.16, CZ], fov: 42 }, { pos: [CX - 1.0, 1.7, .95], look: [CX - .34, 1.2, CZ], fov: 41 }], [[F.confiava + 11, .7]]); foca([CX, 1.1, CZ + .5], 2.6);
    card('mari', MARI, CX - .72 + .16 * fec, CZ + .62, alive(f, 7, { expr: 'smile', look: .7, tilt: 9 * Math.sin(Math.PI * seg(f, F.confiava - 1, F.confiava + 16)), headTilt: 5, arms: [{ a: 40, e: 90, front: true }, { a: 52 - 20 * fec, e: 50, front: true }] })); }
  // ---------- R1: de madrugada a fila volta, sem nenhuma vela ----------
  if (id === 'R1') { L = LUZES.breu; centro = [6, 4]; cam([{ pos: [-2.2, .95, 4.4], look: [22, 6.6, 3.9], fov: 40 }, { pos: [-1.2, .85, 4.4], look: [22, 5.6, 3.9], fov: 38 }]); foca([5, 1.4, 4.4], 2.2); const ol = .75 * seg(f, F.madrugada + 4, F.voltou); st.apaga = [0, 1, 2, 3, 4, 5, 6, 10, 11, 12, 13, 14, 15, 16];
    for (let i = 0; i < 10; i++) { const l = i % 2, x = 2.6 + Math.floor(i / 2) * 1.7 - u * .034 + (l ? .75 : 0); alma('n' + i, x, l ? 5.12 : 3.78, f, { giro: 1, vela: 0, olhos: ol }, { sem: i * 1.7, res: i > 3 ? 'mid' : undefined }); } alma('chefe', 9.4 - u * .034, 4.42, f, { giro: 1, vela: 0, olhos: ol }, { sem: 5, s: 1.16 }); }
  // ---------- R2: a mão no parapeito do quarto ----------
  if (id === 'R2') { L = misturar(LUZES.lamparina, LUZES.breu, .62); centro = [QX, 0]; lamp(.75); const ab = smoother(seg(f, a, F.mão + 4)); st.jq = .15 + 1.55 * ab; const pousa = smoother(seg(f, F.mão - 2, F.parou + 6)), fe = f > F.esperando - 6 ? .5 + .5 * Math.sin((f - F.esperando) * .19) : 0; cam([{ pos: [JX + .5, 1.72, .75], look: [JX + .05, 1.45, -2.4], fov: 40, u: 0 }, { pos: [JX + .16, 1.62, -.5], look: [JX, 1.28, -2.4], fov: 37, u: 1 }]); foca([JX, 1.2, -2.3], 2.8);
    alma('um', JX, -3.25, f, { giro: 1, vela: 0, olhos: .4 * seg(f, F.esperando, F.esperando + 14), curva: 2 }, { sem: 3, res: 'max' }); const y = lerp(1.95, 1.3, pousa); fx('mao', JX - .02, y, lerp(-2.75, -2.28, pousa), .56, `mp|${q(fe, 6)}|0`, (p) => D.maoPedinte(p, { fecha: q(fe, 6) }), { res: 3 }); }
  // ---------- R3: silêncio. Ela olha a mão, depois a gaveta ----------
  if (id === 'R3') { L = misturar(LUZES.lamparina, LUZES.breu, .6); centro = [QX, 0]; lamp(.7); const k = smoother(seg(f, a + 11, a + 20)); cam([{ pos: [QX + .3, 1.6, 1.5], look: [QX + .3, 1.5, -.5], fov: 34 }, { pos: [QX + .3, 1.6, 1.2], look: [QX + .3, 1.52, -.5], fov: 33 }]); foca([QX + .3, 1.5, -.5], 3.4);
    card('mari', MARI, QX + .3, -.5, alive(f, 7, { expr: 'medo', look: lerp(-1, 1, k), blink: 0, headTilt: lerp(-7, 8, k) + .6 * Math.sin(u * 2.4), arms: [{ a: 128, e: 96, front: true }, { a: 128, e: 96, front: true }] })); }
  // ---------- G1: de dentro da gaveta, a fresta abre ----------
  if (id === 'G1') { L = misturar(LUZES.lamparina, LUZES.breu, .45); centro = [QX, 0]; lamp(.9); st.gaveta = .08 + .92 * smoother(seg(f, F.abriu, F.gaveta + 22)); st.vazia = 1; cam([{ pos: [CX, .8, CZ + .06], look: [CX, 1.13, CZ + 1.3], fov: 36 }, { pos: [CX, .8, CZ + .1], look: [CX, 1.13, CZ + 1.3], fov: 36 }]); foca([CX, 1.1, CZ + 1.25], 3);
    card('mari', MARI, CX, CZ + 1.32, alive(f, 7, { expr: 'nervous', look: 0, headTilt: 3 * Math.sin(u * .3), arms: [{ a: 30, e: 20, front: true }, { a: 30, e: 20, front: true }] }), { y: -.33, blob: false }); }
  // ---------- G2: ela não entende o que está vendo ----------
  if (id === 'G2') { L = misturar(LUZES.lamparina, LUZES.breu, .45); centro = [QX, 0]; lamp(1); const k = smoother(seg(f, F.virado - 6, F.virado + 8)); cam([{ pos: [CX - .1, 1.42, CZ + 2.3], look: [CX - .1, 1.36, CZ + .4], fov: 34 }, { pos: [CX - .1, 1.36, CZ + 1.85], look: [CX - .1, 1.36, CZ + .4], fov: 33 }]); foca([CX - .1, 1.4, CZ + .5], 3.2);
    card('mari', MARI, CX - .1, CZ + .5, alive(f, 7, { expr: k > .5 ? 'medo' : 'espanto', look: 0, blink: k > .5 ? 0 : undefined, tilt: 3, headTilt: 6 - 8 * k, arms: [{ a: 46, e: 60, front: true }, { a: 46 + 40 * k, e: 60 + 30 * k, front: true }] }), { y: -.16, blob: false }); }
  // ---------- G3: o osso ----------
  if (id === 'G3') { L = misturar(LUZES.lamparina, LUZES.breu, .25); centro = [QX, 0]; lamp(1); st.gaveta = 1; st.dentro = 'osso'; cam([{ pos: [CX - .06, 2.3, CZ + .95], look: [CX, .74, CZ + .5], fov: 40, roll: 38 }, { pos: [CX - .02, 2.08, CZ + .8], look: [CX, .76, CZ + .5], fov: 39, roll: 56 }], [[F.osso, .9]]); foca([CX, .79, CZ + .5], 2.6); }
  // ---------- G4: de gente. A luz apaga ----------
  if (id === 'G4') { const ap = seg(f, b - 13, b - 9); L = misturar(misturar(LUZES.lamparina, LUZES.assombro, .5), LUZES.breu, ap); centro = [QX, 0]; lamp(1 - ap); const k = easeOut(seg(f, a, a + 7)); cam([{ pos: [QX + .3, 1.58, 1.35], look: [QX + .3, 1.56, -.5], fov: 36, roll: 0, u: 0 }, { pos: [QX + .3, 1.56, .72], look: [QX + .3, 1.55, -.5], fov: 34, roll: 4, u: .3 }, { pos: [QX + .3, 1.56, .62], look: [QX + .3, 1.55, -.5], fov: 34, roll: 5, u: 1 }], [[a + 3, 1.2]]); foca([QX + .3, 1.5, -.5], 3);
    card('mari', MARI, QX + .3 + .012 * Math.sin(u * 3.1), -.5, alive(f, 7, { expr: 'desespero', look: 0, blink: 0, tilt: -3 * k, headTilt: 2 * Math.sin(u * 2.7), arms: [{ a: 150 * k, e: 60, front: true }, { a: 150 * k, e: 60, front: true }] }), { sy: 1 + .08 * Math.sin(Math.PI * seg(f, a, a + 9)) }); }
  // ---------- Z1: a janela vazia apaga ----------
  if (id === 'Z1') { const ap = seg(f, F.morreu, F.morreu + 7); L = misturar(LUZES.luar, LUZES.breu, .35 + .35 * ap); casa(1.5 * (1 - ap)); st.je = 2.2 + .18 * Math.sin(t * 1.6); st.jd = 1.7 + .5 * Math.sin(t * 1.3 + 1); cam([{ pos: [-.7, 1.75, 5.2], look: [0, 1.68, 0], fov: 37 }, { pos: [-.3, 1.7, 3.8], look: [0, 1.68, 0], fov: 36 }]); foca([0, 1.6, 0], 3);
    const fu = seg(f, F.morreu + 2, b + 10); fx('vj', .05, 1.42, -.2, .62, `vj|${ap < .5 ? q((t * 1.7) % 1, 8) % 1 : 'x' + q(fu, 14)}`, (p) => D.vela(p, { acesa: ap < .5 ? 1 : 0, fase: q((t * 1.7) % 1, 8) % 1, fumo: ap < .5 ? 0 : fu }), { res: 2 }); if (ap < 1) CH.push({ p: [.05, 1.56, -.1], s: 1.3, k: .55 * (1 - ap) * tremula(t, 2), luz: 2 * (1 - ap) }); }
  // ---------- Z2: a fila, e o último é mais baixinho ----------
  if (id === 'Z2') { L = LUZES.assombro; centro = [-3, 4]; const X = -3.2 + u * .03; cam([{ pos: [X + 2.6, 1.55, 1.0], look: [X + 2.0, 1.42, 4.1], fov: 38 }, { pos: [X - .3, 1.42, 1.25], look: [X - .1, 1.32, 4.1], fov: 36 }]); foca([X, 1.4, 4], 3);
    for (let i = 0; i < 5; i++) alma('b' + i, X + .1 + (i + 1) * 1.2, 4.0 + .6 * (i % 2), f, { lado: 1, giro: .1 }, { sem: i * 1.9 }); alma('ela', X, 3.9, f, { lado: 1, giro: .3, dono: { pele: PELE, lenco: LENCO, olha: 1 } }, { sem: 4, s: .9, res: 'max' }); }
  // ---------- Z3: e ela olha as janelas ----------
  if (id === 'Z3') { L = LUZES.assombro; centro = [-3, 4]; const X = -3 + u * .012, vira = smoother(seg(f, a + 4, a + 20)), ol = f < F.janelas - 2 ? 1 : lerp(1, 0, smoother(seg(f, F.janelas - 2, F.janelas + 8))); cam([{ pos: [X, 1.44, 1.35], look: [X, 1.36, 3.9], fov: 36 }, { pos: [X, 1.42, 2.0], look: [X, 1.4, 3.9], fov: 29 }]); foca([X, 1.4, 3.9], 3.2);
    alma('ela', X, 3.9, f, { lado: 1, giro: .3 + .7 * vira, dono: { pele: PELE, lenco: LENCO, olha: q(ol, 6) } }, { sem: 4, s: .9, res: 'max' }); for (const i of [0, 1]) alma('b' + i, X + 1.3 + i * 1.25 + u * .012, 4.7, f, { lado: 1 }, { sem: i * 1.9 }); }
  // ---------- Z4: as janelas da rua. Todo mundo espiando ----------
  if (id === 'Z4' || id === 'Z4b') { const i = id === 'Z4' ? 0 : 1, x = [-7.4, -4.1][i]; L = LUZES.luar; centro = [-6, 2]; cam([{ pos: [x - .5, 1.82, 3.9], look: [x - .05, 1.72, 0], fov: 38 }, { pos: [x + .1, 1.78, 3.0], look: [x, 1.74, 0], fov: 37 }]); foca([x, 1.7, 0], 3);
    const olha = q(Math.sin(t * 3 + i * 1.4), 4), so = q(easeOut(seg(f, a + 1, a + 13)), 8); fx('es' + i, x, 1.7, .1, 1.06, `es|${i}|${olha}|${so}`, (p) => espia(p, { olha, sobe: so, v: i }), { res: 2 }); CH.push({ p: [x, 1.7, .3], s: 2.4, k: .22 * tremula(t, i), luz: 1.5, dist: 5 });
    alma('v0', x - 1.5 + u * .05, 1.55, f, { lado: 1 }, { sem: 1 + i, k: .8, y: -.62 }); alma('v1', x - 2.4 + u * .05, 1.7, f, { lado: 1 }, { sem: 3 + i, k: .8, y: -.62 }); }
  // ---------- Z5: a janela dela abre uma fresta… e o vídeo recomeça ----------
  if (id === 'Z5') { const ab = lerp(.12, .8, smoother(seg(f, a + 4, b - 6))); st.je = ab; st.jd = ab; L = misturar(LUZES.luar, LUZES.lamparina, .35); casa(1.1); cam([{ pos: [.05, 1.64, 3.5], look: [0, 1.6, -.8], fov: 37 }, { pos: [.02, 1.62, 2.8], look: [0, 1.6, -.8], fov: 37 }]); foca([0, 1.6, -.75], 5); const olha = Math.sin((f - FRAMES) / 30 * 3.1 + .6);
    card('mari', MARI, 0, -.72, alive(f, 7, { expr: 'suspicious', look: olha, headTilt: 5 * olha, arms: [{ a: 12, e: 8 }, { a: 12, e: 8 }] })); alma('v0', lerp(-2.4, -.62, seg(f, a, b)), 1.42, f, { lado: 1 }, { sem: 0, k: .7 }); }

  st.dentroDeCasa = centro[0] === QX; aplicarLuz(L, centro); worldAt(st); soprar(t, nev); claroes(CH); endCards(); };
