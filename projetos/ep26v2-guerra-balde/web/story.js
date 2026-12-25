// story.js — EP26 v2 "A guerra do balde" (Zappolino, 1325) no visual atual. MESMA narração do ep26-guerra-balde: nenhuma palavra ou voz mudou.
// 0 a 9,3 s = abertura dirigida por ../direcao.json (piloto aprovado: o balde cai na cabeça do general). Daí em diante, cenas novas.
// Fio do balde: cai na cabeça (H) → foge com ele (W, F) → "nem era por um balde" (G) → o roubo de verdade (B) → 300 anos (P) → réplica (R)
// → Modena tira o balde da cabeça dele em "o balde" e a pose cai em "a pose" (L) → cabo de guerra, o balde voa (Z) e volta a cair no quadro 0: laço.
// Mortes (S): sem piada, sem efeito, sem ninguém rindo.
import { tufos } from './acabamento.js';
import { balde } from './aderecos.js';
import { montar, andar } from './paisagem.js';
import { THREE, scene, post, placeCard, beginCards, endCards, cards, camera } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { luzCinema, semLuz } from './luz.js';
import { LUZES, misturar, aplicarLuz, claroes, tremula } from './noite.js';
import { cair, destaque, choque, rastro, poeira, rosto, corpo, piscar, amassar, enq } from './atuacao.js';
import { clamp, lerp, seg, smooth, smoother, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys } from './motion.js';
import { dirigir } from './direcao.js';

const PF = new URLSearchParams(location.search).get('perfil'), ler = async (u) => (await fetch(u)).json();
const RX = 0, HX = 200, WX = 400, MX = 600, CX = 800, PX = 1000, SX = 1200, AX = 1260, TX = 1400, IX = 1600, GX = -0.05, H = PF === 'H';
export let FRAMES = 1219;
let WD = [], F = {}, SHOTS = [];
const GENB = { jacket: '#c9373a', pants: '#f4efe2', boots: '#3a2a1c', skin: K.SKINS[1], hat: 'feather', beret: '#c9373a', feather: '#f4efe2', moustache: '#3a2a20', build: 'stout', belt: '#e8c45a', collar: '#f4efe2' };
const GENB_HAIR = { ...GENB, hat: 'hair', hair: '#3a2a20' };
const SOLB = (v) => ({ jacket: ['#c9373a', '#b83030', '#d0463a'][v % 3], pants: '#f4efe2', boots: '#3a2a1c', skin: K.SKINS[v % 4], hat: 'helmet', hatCol: '#9aa4ac', elmo: H, belt: '#5a3b22', moustache: v % 4 === 1 ? '#3a2a20' : null });
const SOLM = (v) => ({ jacket: ['#e8c45a', '#e0b840', '#f0cc60'][v % 3], pants: '#2f4a8a', boots: '#3a2a1c', skin: K.SKINS[(v + 1) % 4], hat: 'helmet', hatCol: '#9aa4ac', elmo: H, belt: '#5a3b22', moustache: v % 4 === 2 ? '#3a2a20' : null });
const semElmo = (o, hair) => ({ ...o, hat: 'hair', hair });
const POET = { jacket: '#3a2a4a', collar: '#ffffff', pants: '#2b2730', boots: '#1b1512', skin: K.SKINS[0], hat: 'beret', beret: '#1d1b22', beard: '#5a3b2a', moustache: '#5a3b2a' };
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú]/g, '');
const at = (w, after = 0) => { const h = WD.find((x) => norm(x.w) === w && x.f >= after); if (!h) throw new Error('palavra não achada: ' + w + ' depois de ' + after); return h.f; };
const spear = { kind: 'spear', side: 1, ang: 4 };
let X, TB, TF, TM, tropa, modena;

export const build = async () => {
  WD = await ler('../work/words.json'); FRAMES = (await ler('../work/phrases.json')).frames; const plano = await ler('../direcao.json'), { shots } = await ler('../work/atuacao.json');
  const seq = [['bolonha', 'bo1'], ['trinta'], ['soldados'], ['levou', 'lev1'], ['balde', 'ba1'], ['outro'], ['modena', 'mo1'], ['sete'], ['contas'], ['modena', 'mo2'], ['ganhou'], ['bolonha', 'bo2'],
    ['fugiu'], ['muralhas'], ['perto'], ['homens'], ['morreram'], ['guerra'], ['cinco'], ['nem'], ['balde', 'ba2'], ['modena', 'mo3'], ['tomado'], ['castelo'], ['balde', 'ba3'], ['depois', 'dep1'],
    ['diz'], ['tradição'], ['modena', 'mo5'], ['levou', 'lev2'], ['poço'], ['bolonhês'], ['trezentos'], ['anos'], ['um', 'um3'], ['poeta'], ['poema'], ['cômico'], ['hoje'], ['réplica'], ['balde', 'ba4'], ['fica'], ['torre'], ['modena', 'mo4'], ['bolonha', 'bo3'],
    ['perdeu'], ['batalha'], ['balde', 'ba5'], ['pose'], ['você'], ['lutaria'], ['balde', 'ba6'], ['conta']];
  let cur = 0; for (const [w, k] of seq) { cur = at(w, cur); F[k || w] = cur; cur += 1; }
  const S = [['H1', 0], ['H2', F.trinta - 1], ['H3', 79], ['M', 127], ['M2', F.sete - 2], ['W', 206], ['W2', F.ganhou - 3], ['F1', F.bo2 - 2], ['F2', F.muralhas - 19], ['S1', F.perto - 2], ['S2', F.homens - 1], ['G1', F.guerra - 11], ['G2', F.nem - 3], ['C1', F.mo3 - 2], ['C2', F.castelo - 1],
    ['B1', F.ba3 - 6], ['B2', F.diz - 2], ['B3', F.lev2 - 4], ['B4', F.bolonhês], ['P1', F.trezentos - 2], ['P2', F.um3 - 1], ['P3', F.cômico - 3], ['R1', F.hoje - 2], ['R2', F.torre - 6], ['L1', F.bo3 - 2], ['L2', F.ba5 - 5], ['Z1', F.você - 2], ['Z2', F.conta - 3]];
  SHOTS = S.map(([id, a], i) => ({ id, a, b: i + 1 < S.length ? S[i + 1][1] : 99999 })); buildWorld(); window.F = F; window.SHOTS = SHOTS;
  if (PF && PF !== 'A') { tufos(scene, { n: 900, raio: 26, cor: '#7aa060', centro: [RX, 2], livre: (x) => Math.abs(x - RX) > 3.3, sem: 3 }); tufos(scene, { n: 800, raio: 20, cor: '#7aa060', centro: [HX, 2], livre: (x, z) => !(Math.abs(x - HX) < 2.3 && z > 1.5) && ((x - HX) / 13.6) ** 2 + ((z + 8) / 9.8) ** 2 > 1.02, sem: 8 }); }
  if (H) montar({ WORLD });
  const pal = WD.map((x) => ({ w: x.w, t0: x.start, t1: x.end })), D0 = globalThis.DIRETOR.compilar(plano, { palavras: pal }); TB = D0.palavra('balde', 'balde'); TM = D0.beats[2].start; TF = D0.beats[3].start;
  const gz = (t) => 1.2 + 0.9 * clamp(t / TM), foge = (t, atraso) => HX + lerp(2.0, -3.0, clamp((t - TF) / 1.9 - atraso)), morro = (i) => [HX + 0.2 + (i - 2) * 0.9, 1.85, -7.8 - (i % 2) * 0.35];
  X = dirigir(plano, { planos: shots, palavras: pal,
    atores: {
      general: { o: GENB, seed: 3, pos: (t) => (t < TF ? [GX, 0, gz(t)] : [foge(t, 0.17), 0, 3.0]), visivel: (t) => t < TM || t >= TF },
      vigia: { o: SOLB(1), seed: 41, cara: 'raiva', fase: 0.9, prop: spear, pos: (t) => (t < TF ? [GX + 0.92, 0, gz(t) - 1.0] : [foge(t, -0.06), 0, 2.4]), visivel: (t) => t < TM || t >= TF },
      capitao: { o: SOLM(2), seed: 42, prop: spear, pos: morro(2), visivel: (t) => t >= TM }, contador: { o: SOLM(1), seed: 41, prop: spear, pos: morro(1), visivel: (t) => t >= TM }, piadista: { o: SOLM(3), seed: 43, prop: spear, pos: morro(3), visivel: (t) => t >= TM },
    },
    alvos: { ceu: (t) => [GX + 0.25, 4.6, gz(t) + 0.2], tropa_meio: [RX, 1.2, -5.2], general_longe: [HX - 5, 1.2, 3], dedos: [HX - 0.6, 3.9, -7.2], morro: [HX + 0.2, 2.75, -7.8], fuga: (t) => [foge(t, 0.1), 1.2, 2.8], passagem: [HX - 0.1, 1.2, 2.9] } });
  tropa = []; [5, 6, 7, 8, 8, 9, 9, 10].forEach((cnt, r) => { for (let i = 0; i < cnt; i++) { const v = tropa.length, x = RX + (i - (cnt - 1) / 2) * 1.05 + 0.25 * Math.sin(v * 2.7), dz = -2.6 - r * 1.5; tropa.push({ id: 'b' + v, r, x, o: SOLB(v), seed: 40 + v, res: r === 0 ? 'mid' : 'lo', prop: spear, pos: (t) => [x, 0, gz(t) + dz] }); } });
  modena = [0, 4].map((i) => ({ id: 'm' + i, o: SOLM(i), seed: 40 + i, res: 'hi', prop: spear, pos: morro(i) }));
  window.DIRECAO = X;
};
const NOME = (f) => X.D.camera(f / 30), shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[0];
export const shotId = (f) => (f < F.bo2 - 2 ? 'c' + NOME(f).i : shotAt(f).id);
export const SHUTTER = H ? 0.28 : 0.5;
export const MB = () => 4;

// ---------------- ferramentas ----------------
const R3 = new THREE.Vector3(), dirCam = () => R3.setFromMatrixColumn(camera.matrixWorld, 0);
const fx = (id, cx, cy, cz, s, key, draw, { roll = 0, res = 1, flip = false } = {}) => s > 0.002 && placeCard({ id: 'x_' + id, x: cx, y: cy - 0.844 * s, z: cz, s, w: 300 * res, h: 500 * res, key: key + '|' + res, blob: false, roll, flip, draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
/** desenho 300×500 preso por um ponto (150, d): gira em torno dele, não da base do cartão */
const preso = (id, p, s, d, key, draw, { roll = 0, res = 2 } = {}) => { const h = (487.5 - d) * 0.0045 * s, r = dirCam(); fx(id, p[0] + h * Math.sin(roll) * r.x, p[1] - h * Math.cos(roll) + 0.844 * s, p[2] + h * Math.sin(roll) * r.z, s, key, draw, { roll, res }); };
const ALCA = 122, FUNDO = 380, MEIO = 290, bk = (p) => balde(p);
/** ator: boca [[quadro, emoção, duração]], pose [[quadro, pose, duração]]. passo = cadência da corrida/andada */
const gente = (id, o, x, z, f, { cara = [[0, 'neutro']], pose = [[0, 'parado']], look = 0, passo = 0, amp = .6, tilt = 0, head = 0, braco = null, blink, seed = 7, prop, agacha = 0, facing = 0, vivo = 1 } = {}, e = {}) => {
  const t = f / 30, C = corpo(pose, f), w = Math.sin(t * passo + seed), arms = braco ? braco(C.arms, t, w) : C.arms, L = (v) => (typeof v === 'function' ? v(f) : v);
  const opts = { expr: rosto(cara, f), look: q(L(look), 10), blink: blink ?? piscar(f, seed), facing: q(L(facing), 8), seed, t: q(t, 6), tilt: C.tilt + L(tilt) + vivo * 1.2 * Math.sin(t * 1.3 + seed) + (passo ? 2.4 * w : 0), headTilt: C.headTilt + L(head) + vivo * 1.7 * Math.sin(t + seed * 2) - (passo ? 2.2 * Math.sin(t * passo + seed - .7) : 0), arms,
    legs: { l: passo ? amp * Math.max(0, w) : 0, r: passo ? amp * Math.max(0, -w) : 0, crouch: clamp(C.legs.crouch + L(agacha)) }, prop };
  const E = { opts, x, z, y: (e.y || 0) + (passo ? .055 * Math.abs(w) : 0), s: e.s || 1, sx: e.sx || 1, sy: (e.sy || 1) * (passo ? 1 - .02 * (1 - Math.abs(w)) : 1) }; X.cartao(id, o, E, { res: e.res, flip: e.flip, blob: e.blob }); return E; };
const naCabeca = (id, E, o, f, { sobe = .13, extra = 0 } = {}) => { const T0 = X.topo(E, o, sobe); preso(id, [T0.p[0], T0.p[1] - .17, T0.p[2] + .1], .44, FUNDO, 'bk', bk, { roll: T0.roll + extra }); return T0; };
const correBr = (A, t, w) => A.map((a, i) => ({ a: (i ? 146 : 140) + (i ? -20 : 20) * w, e: 26, front: i === 1 }));
const starsFx = (p, t) => { for (let i = 0; i < 4; i++) { const a = t * 5 + i * Math.PI / 2; K.drawText(p, '★', 150 + Math.cos(a) * 95, 300 + Math.sin(a) * 26, 52, '#ffe27a', 'bold', 6); } };
const stampFx = (p, a, b, col) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.22); p.g.fillStyle = 'rgba(246,240,222,0.88)'; p.g.fillRect(-140, -70, 280, 140); p.g.strokeStyle = col; p.g.lineWidth = 10; p.g.strokeRect(-140, -70, 280, 140); K.drawText(p, a, 0, -22, 50, col, 'bold', 0); K.drawText(p, b, 0, 34, 42, col, 'bold', 0); p.g.restore(); };
const xisFx = (p, k) => { const L = (a, b, u) => { if (u <= 0) return; const e = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; p.stroke([a, e], 40, '#2a1220'); p.stroke([a, e], 26, '#e0322e'); }; L([52, 200], [248, 396], clamp(k * 2)); L([248, 200], [52, 396], clamp(k * 2 - 1)); };
const espadasFx = (p) => { for (const s of [-1, 1]) { const P = (x, y) => [150 + s * x, y]; p.stroke([P(-88, 400), P(78, 210)], 26, '#241726'); p.stroke([P(-88, 400), P(78, 210)], 15, s > 0 ? '#c9d2dc' : '#aeb8c4'); p.stroke([P(-92, 348), P(-44, 400)], 18, '#241726'); p.stroke([P(-92, 348), P(-44, 400)], 9, '#e8c45a'); p.ell(...P(-98, 412), 13, 13, '#8a3a2a', 6); } };
const zzFx = (p, t) => { for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1; K.drawText(p, 'z', 120 + 60 * u + 12 * i, 390 - 230 * u, 44 + 44 * u, '#cfe0ff', 'bold', 9); } };
const elmoFx = (p, v) => { const g = p.g; p.g.save(); g.translate(150, 380); g.rotate([-.35, .5, 2.9][v % 3]); const pts = []; for (let i = 0; i <= 14; i++) { const a = Math.PI + Math.PI * i / 14; pts.push([92 * Math.cos(a), 88 * Math.sin(a)]); } p.poly([...pts, [104, 14], [-104, 14]], '#8d97a4', 8); p.poly([[-104, -8], [104, -8], [104, 14], [-104, 14]], '#6c7684', 6); p.stroke([[-46, -58], [-22, -72]], 9, '#c3ccd6'); g.restore(); };
const teiaFx = (p, k) => { const c = 'rgba(244,244,250,.92)', O = [26, 128]; for (let i = 0; i < 6; i++) { const a = -.12 + i * .34, l = 215 * clamp(k * 1.5 - i * .08); p.stroke([O, [O[0] + Math.cos(a) * l, O[1] + Math.sin(a) * l]], 4, c); } for (let j = 1; j < 5; j++) if (k > .2 + j * .15) { const r = 44 * j, pts = []; for (let i = 0; i < 6; i++) { const a = -.12 + i * .34; pts.push([O[0] + Math.cos(a) * r, O[1] + Math.sin(a) * r]); } p.stroke(pts, 3.4, c); } };
const poFx = (p, k) => { for (let i = 0; i < 16; i++) { if (rnd(i, 3) > k) continue; p.ell(92 + 116 * rnd(i, 1), 196 + 172 * rnd(i, 2), 4 + 7 * rnd(i, 4), 3 + 4 * rnd(i, 5), '#e6dcc8', 0); } };
const celular = (p, foto) => { p.poly([[96, 170], [204, 170], [204, 390], [96, 390]], '#1f1c28', 8); p.poly([[106, 184], [194, 184], [194, 372], [106, 372]], '#bfe2f4', 0); p.poly([[106, 330], [194, 330], [194, 372], [106, 372]], '#d8c8a8', 0); if (foto) { p.g.save(); p.g.translate(150, 290); p.g.scale(.34, .34); p.g.translate(-150, -290); balde(p); p.g.restore(); } };
const livroFx = (p, k) => { p.poly([[18, 300], [150, 282], [150, 428], [18, 446]], '#fbf3dc', 7); p.poly([[282, 300], [150, 282], [150, 428], [282, 446]], '#f2e6c6', 7); K.drawText(p, 'LA', 84, 322, 26, '#8a2430', 'bold', 0); K.drawText(p, 'SECCHIA', 84, 352, 29, '#8a2430', 'bold', 0); K.drawText(p, 'RAPITA', 84, 382, 29, '#8a2430', 'bold', 0); for (let i = 0; i < 5; i++) { const u = clamp(k * 5 - i); if (u > 0) p.stroke([[170, 322 + i * 21], [170 + (92 - (i % 2) * 22) * u, 328 + i * 21]], 4.5, '#4a3a4a'); } };
const placaFx = (p, a) => { p.poly([[30, 255], [270, 255], [270, 345], [30, 345]], '#f6eccf', 8); K.drawText(p, a, 150, 302, 50, '#7a2430', 'bold', 0); };
const sol = (L, s, extra = {}) => ({ ...L, sun: s, ...extra });

// ---------------- 0 a 9,3 s: abertura dirigida pelo plano ----------------
const DOF = [3, 0.8, 5, 2, 5, 3, 4];
const abertura = (f) => {
  const t = f / 30, s = NOME(f), cena = t < TM ? 'H' : t < TF ? 'M' : 'W', PIL = cena !== 'W', cx = cena === 'H' ? RX : HX; claroes([]);
  worldAt(f, { t, trocaB: 1 }); luzAberta(PIL ? cena : 'W');
  WORLD.flagM.position.x = PIL ? (s.i === 4 ? 2.2 : 0.62) : 1.6; WORLD.flagM.position.z = s.i === 3 ? -8.9 : -8.2; WORLD.flagM.scale.setScalar(s.i === 3 ? 0.92 : 1.2);
  const c = X.aplicaCamera(f); andar(t); post.cInf = DOF[s.i] ?? 4; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = 0.2 * Math.max(0, 1 - Math.abs(f - TB * 30 - 1) / 4) * (s.i === 2) + 0.2 * Math.max(0, 1 - Math.abs(f - X.D.palavra('vitoria', 'ganhou') * 30) / 4) * (s.i === 6); post.vignette = 0.22;
  beginCards();
  if (cena === 'H') { const E = X.poe('general', f); X.poe('vigia', f); const hit = (t - TB) * 30;
    X.multidao('tropa', tropa.filter((b) => (s.i === 1 || b.r < 3) && !(b.r === 0 && s.i !== 1 && (Math.abs(b.x - GX) < 0.42 || Math.abs(b.x - GX - 0.92) < 0.42))), f, { base: ['raiva', 'orgulho', 'raiva', 'raiva'], andar: () => 1 - smooth(clamp((t - TB) / 0.3)) });
    if (s.i === 0) for (const l of [0, 1]) { const k = ((t * 6 + l * Math.PI) / (2 * Math.PI)) % 1; if (k < 0.75) fx('po' + l, E.x + (l ? 0.2 : -0.2), 0.28, E.z + 0.05, 0.42, `po|${q(k / 0.75, 8)}`, (p) => poeira(p, q(k / 0.75, 8))); }
    if (hit > -14) baldeNaCabeca(E, f, hit); }
  else { X.poe('capitao', f); X.poe('contador', f); X.poe('piadista', f); X.multidao('modena', modena, f, { base: ['neutro', 'orgulho'] });
    if (cena === 'W' && s.i === 5) { const E = X.poe('general', f); X.poe('vigia', f); baldeNaCabeca(E, f, 60); }
    const kv = (t - X.D.palavra('vitoria', 'ganhou')) * 30; if (cena === 'W' && kv > -1) { const k = backOut(clamp((kv + 1) / 8)); fx('vit', HX + 0.2, 4.72, -8.3, 0.95 * k, `vt|${q(k, 8)}`, (p) => stampFx(p, 'VITÓRIA', 'DE MODENA', '#2f4a8a'), { roll: 0.04 * Math.sin(t * 3), res: 2 }); } }
  endCards(); if (PIL) luzCinema(f, { sol: cena === 'M' ? [-26, 24, -16] : [24, 26, -20], clima: 'dia', nuvens: 0.6, centro: [cx, 0, 0] }); else luzCinema(f, { sol: [-40, 22, 20], clima: 'dia', nuvens: 0, feixe: 0, forca: .6, centro: [cx, 0, 0] });
};
/** luz da estrada e da colina (a mesma do piloto aprovado) */
const luzAberta = (cena) => { const PIL = cena !== 'W'; let L = LIGHTS[PIL ? 'day' : 'gold']; for (const k of ['flagB', 'flagM']) { const m = WORLD[k].userData.fl.material; m.emissive.copy(m.color); m.emissiveIntensity = PIL ? 0.42 : 0; }
  if (PIL) L = { ...L, ...(cena === 'M' ? { sun: [-26, 24, -16] } : { sun: [24, 26, -20] }), sunI: 2.5, sunCol: '#ffe6b8', hs: '#f4f3f0', hI: 1.45, gain: L.gain * 1.06, sat: L.sat * 1.05 }; applyLight(L, cena === 'H' ? [RX, -2] : [HX, cena === 'M' ? -4 : -2]); };
const baldeNaCabeca = (E, f, hit) => { const T0 = X.topo(E, GENB, 0.13), kp = smooth(clamp(hit / 5)), y = hit < 0 ? cair(f, TB * 30 - 13, TB * 30, T0.p[1] + 3.4, T0.p[1]) : T0.p[1] + 0.06 * Math.max(0, Math.sin(Math.PI * clamp(hit / 8))), x = hit < 0 ? E.x : lerp(E.x, T0.p[0], kp), z = E.z + 0.1;
  if (hit < 0) fx('ra', E.x, y + 0.35, z, 0.5, `ra|${q(-hit / 14, 6)}`, (p) => rastro(p, 0.25, 90));
  const gr = hit < 0 ? 0.5 * (-hit / 13) : T0.roll * kp + 0.3 * Math.exp(-hit / 7) * Math.sin(hit * 0.9); fx('bk', x + 0.33 * Math.sin(gr), y, z, 0.44, 'bk', bk, { roll: gr, res: 2 });
  if (hit >= 0 && hit < 12) { fx('ch', E.x, 1.95, E.z - 0.25, 1.35, `ch|${q(hit / 12, 12)}`, (p) => destaque(p, hit / 12, '#ffe27a')); fx('an', E.x, 0.42, E.z + 0.2, 0.75, `an|${q(hit / 12, 12)}`, (p) => choque(p, hit / 12)); }
  if (hit >= 5) fx('stars', x, y + 0.4, z + 0.05, 0.5 * spring(seg(hit, 5, 14), 8, 4), `sr|${q(f / 30, 10)}`, (p) => starsFx(p, q(f / 30, 10))); };

// ---------------- 9,3 s em diante ----------------
const MANHA = sol(LUZES.dia, [-22, 30, 26]), CONTRA = sol(LUZES.dia, [-26, 26, -18], { sunI: 2.3, sunCol: '#ffe6b8', hI: 1.4, gain: 1.08 }), LUTO = { ...misturar(LUZES.entardecer, LUZES.dia, .2), sun: [-34, 13, -22], sunCol: '#e0a890', sat: .62, gain: .98, warm: .04, top: '#565a80', hor: '#d0a598', noite: 0, vig: .4 };
const NOITE = sol(LUZES.luar, [16, 34, 14], { hI: 1.05, sunI: 1.35, gain: 1.12, fogN: 30, fogF: 120 }), VELA = { ...misturar(LUZES.lamparina, LUZES.dia, .32), sun: [-12, 22, 20], noite: 0, vig: .34 }, SALA = { ...sol(LUZES.dia, [-14, 24, 20]), sunI: 1.35, hI: 1.15, vig: .26 };
export const frame = (f) => {
  if (f < F.bo2 - 2) return abertura(f);
  const s = shotAt(f), { id, a, b: fim } = s, b = Math.min(fim, FRAMES), t = f / 30, u = f - a, st = { t, trocaB: 1 }; let CH = [], luz = null; beginCards(); post.flash = 0;
  const cam = (keys, kicks) => { const c = camFromKeys(keys.map((k, i) => ({ ...k, f: a + (b - a) * (k.u ?? i / Math.max(1, keys.length - 1)) })), f, { kicks }), m = .012; camera.position.set(c.pos[0] + m * Math.sin(t * .9), c.pos[1] + m * Math.sin(t * 1.27 + 1), c.pos[2]); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(c.roll * Math.PI / 180); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
  const foca = (p, ab = 4) => { post.focus = camera.position.distanceTo(new THREE.Vector3(...p)); post.cInf = ab; }, acende = (L, centro, meia) => aplicarLuz(L, centro, meia);
  const po = (n, x, z, k, e = .5) => k > 0 && k < 1 && fx('po' + n, x, .84 * e * .45, z, e, `po|${q(k, 10)}`, (p) => poeira(p, q(k, 10)));

  // ---------- F1: a fuga, de frente para a lente; o general corre às cegas com o balde ----------
  if (id === 'F1') { luzAberta('W'); WORLD.flagM.position.set(1.6, 1.6, -8.2); WORLD.flagM.scale.setScalar(1.2); const z = (d) => lerp(4.6, 8.6, seg(f, a - 8, b)) + d, zg = z(0); luz = { sol: [-40, 22, 20], clima: 'dia', forca: .6, feixe: 0, centro: [HX, 0, 0] };
    cam([enq([HX + .1, 1.3, zg], 4.1, { yaw: 7, alt: 3, fov: 46, roll: -2 }), enq([HX + .1, 1.3, zg], 3.5, { yaw: -4, alt: 1, fov: 46, roll: 2 })]); foca([HX, 1.4, zg], 3);
    const vag = .16 * Math.sin(t * 7.5), G = gente('gen', GENB, HX + vag, zg, f, { cara: [[0, 'desespero']], blink: 0, passo: 13, look: vag * 3, tilt: 40 * vag, braco: (A, tt, w) => [{ a: 88 + 8 * w, e: 6, front: true }, { a: 92 - 8 * w, e: 4, front: true }], seed: 3 }); naCabeca('bk', G, GENB, f, { extra: .1 * Math.sin(t * 13) });
    [[.92, -.75, 1], [-.98, -.5, 2], [.55, -2.1, 3], [-.6, -2.3, 4], [1.5, -2.6, 0], [-1.5, -2.7, 5]].forEach(([dx, dz, v], i) => gente('fb' + v, SOLB(v), HX + dx, z(dz), f, { cara: [[0, i % 2 ? 'panico' : 'desespero']], blink: 0, passo: 13.5 + i * .3, look: v === 1 ? -.7 : .3 * Math.sin(t * 4 + i), braco: v === 1 ? (A, tt, w) => [{ a: 88, e: 4, front: true }, { a: 140 + 18 * w, e: 26 }] : correBr, seed: 11 + v }, { res: i < 2 ? 'hi' : 'mid' }));
    for (let i = 0; i < 4; i++) { const k = ((t * 2.1 + i * .27) % 1); po(i, HX + [-.25, .3, 1.0, -1.05][i], zg + [.05, -.05, -.7, -.45][i] - .5 * k, k, .55); }
    [0, 1, 2].forEach((i) => gente('vm' + i, SOLM(i), HX - .6 + i * .85, -7.8, f, { cara: [[0, 'riso']], pose: [[0, 'comemorar']], braco: (A, tt) => A.map((x, j) => ({ ...x, a: x.a + 12 * Math.sin(tt * 12 + i + j) })), seed: 40 + i }, { res: 'lo', y: 1.85 + .1 * Math.max(0, Math.sin(t * 12 + i)) })); }

  // ---------- F2: a grade cai em "muralhas"; o balde espia por cima da ameia ----------
  if (id === 'F2') { acende(MANHA, [WX, -1], 22); luz = { sol: MANHA.sun, clima: 'dia', nuvens: .5, centro: [WX, 0, 0] }; const c = F.muralhas - 1, desce = easeIn(seg(f, c - 8, c)); st.grade = 1 - desce + .05 * Math.max(0, Math.sin(Math.PI * seg(f, c, c + 7)));
    const espia = f >= c + 9 ? spring(seg(f, c + 9, c + 20), 7, 5) : 0; cam([enq([WX, 2.6, -3.4], 7.4, { yaw: 9, alt: 2, fov: 44, roll: -1 }), { ...enq([WX, 2.8, -3.4], 7.0, { yaw: 7, alt: 1, fov: 44 }), u: .5 }, { ...enq([WX, 8.9, -3.4], 5.4, { yaw: 4, alt: -7, fov: 44, roll: 1 }), u: .8 }, enq([WX, 9.0, -3.4], 5.2, { yaw: 3, alt: -7, fov: 44, roll: 1 })], [[c + 1, 1.3]]); foca([WX, 3, -3.4], 1.6);
    [[-.35, 0, 0], [.55, .55, 2], [-.6, 1.2, 4], [.25, 1.75, 1]].forEach(([dx, dz, v], i) => { const z = lerp(1.6 + dz, -7.4 + dz * .4, seg(f, a - 5, c - 1)); if (z > -8) gente('fb' + v, SOLB(v), WX + dx, z, f, { cara: [[0, 'panico']], blink: 0, passo: 14, braco: correBr, seed: 11 + v }, { res: 'mid' }); });
    for (let i = 0; i < 3; i++) po(i, WX + [-1.2, 0, 1.2][i], -3.2, seg(f, c, c + 15), 1.0);
    { const cx = WX - .1, y0 = 6.6 + 1.75 * espia; if (espia > 0) { const E = gente('gen', GENB, cx, -4.35, f, { cara: [[0, 'medo']], blink: 0, look: .8 * Math.sin((f - c) * .28), seed: 3 }, { y: y0, res: 'hi', blob: false }); naCabeca('bk', E, GENB, f); } } }

  // ---------- S1/S2: perto de dois mil morreram. Sóbrio ----------
  if (id[0] === 'S') { st.luto = 1; acende(LUTO, [HX, 2], 16); luz = { sol: LUTO.sun, clima: 'luto', centro: [HX, 0, 0] }; WORLD.flagM.visible = false;
    if (id === 'S1') { cam([enq([HX + .1, 1.0, 2.6], 3.4, { yaw: 10, alt: 5, fov: 40 }), enq([HX + .1, 1.1, 2.6], 3.9, { yaw: 5, alt: 5, fov: 40 })]); foca([HX - .3, .6, 2.9], 5); }
    else { cam([enq([HX + .25, 1.45, 1.4], 3.5, { yaw: -5, alt: 2, fov: 38 }), enq([HX + .25, 1.45, 1.4], 3.9, { yaw: -7, alt: 2, fov: 38 })]); foca([HX + .3, 1.4, 1.4], 4.5); const cab = [[a, 'neutro'], [a + 6, 'tristeza', 12]], baixa = (g) => 15 * smooth(seg(g, a + 4, a + 26));
      const br = () => [{ a: 30, e: -78, front: true }, { a: 30, e: -78, front: true }]; gente('lm', semElmo(SOLM(1), '#3a2a20'), HX + .78, 1.4, f, { cara: cab, look: -.2, head: baixa, tilt: 3, braco: br, seed: 31, vivo: .5 }); gente('lb', semElmo(SOLB(2), '#5a3b2a'), HX - .42, 1.2, f, { cara: cab, look: .2, head: (g) => 12 * smooth(seg(g, a + 9, a + 30)), tilt: 4, braco: br, seed: 33, vivo: .5 }); }
    (id === 'S1' ? [[-.35, 3.0, 0, .42], [.62, 3.3, 1, .44], [.95, 2.0, 2, .4], [-.95, 1.7, 1, .38], [.15, .9, 2, .36]] : [[.2, 2.3, 0, .36], [-.75, 2.5, 1, .34]]).forEach(([dx, z, v, e], i) => fx('el' + i, HX + dx, .84 * e * .62, z, e, 'elmo|' + v, (p) => elmoFx(p, v), { res: 2 })); }

  // ---------- G1/G2: a guerra de 1325 no mapa; "nem era por um balde" ----------
  if (id[0] === 'G') { acende(SALA, [MX, 0], 9); luz = 0; const choqueT = F.cinco, cai = F.nem + 3, xis = F.ba2 + 1, fora = F.ba2 + 12;
    if (id === 'G1') cam([enq([MX - .2, .3, .1], 10.6, { yaw: -9, alt: 48, fov: 40, roll: -3 }), enq([MX + .1, .5, .3], 7.6, { yaw: 3, alt: 42, fov: 40, roll: 1 })], [[choqueT + 1, .9]]);
    else cam([enq([MX + .1, .8, .4], 6.8, { yaw: 3, alt: 40, fov: 40 }), { ...enq([MX + .1, .8, .4], 6.0, { yaw: 0, alt: 38, fov: 40, roll: 1 }), u: .76 }, { ...enq([MX - 1.05, .1, 2.9], 5.2, { yaw: 0, alt: 48, fov: 38 }) }], [[cai + 1, 1.2], [xis + 6, .9]]); foca(id === 'G1' ? [MX, .4, 0] : [MX + .1, .5, .4], 1.6);
    const k = id === 'G2' ? 1 : smoother(seg(f, a, choqueT)), luta = f >= choqueT ? Math.sin((f - choqueT) * .9) * .07 * Math.exp(-(f - choqueT) / 26) : 0, pulaB = id === 'G2' ? spring(seg(f, cai, cai + 12), 8, 5) : 0;
    [[0, 0], [.62, .35], [.1, .75], [-.5, .4]].forEach(([dx, dz], i) => { for (const [n, sd, o, x0, z0] of [['tm', -1, SOLM, -2.45, -1.3], ['tb', 1, SOLB, 2.3, -.3]]) { const x = MX + lerp(x0, sd * (.5 + .75 * pulaB) + .1, k) + sd * (dx * 1.0) - sd * luta, z = lerp(z0, .3 + .2 * sd, k) + dz * 1.1 - .4; const susto = id === 'G2' && f > cai + i * 2;
      const E = gente(n + i, o(i), x, z, f, { cara: id === 'G1' ? [[0, 'raiva']] : [[a, 'raiva'], [cai + i * 2, i % 2 ? 'surpresa' : 'espanto', 3], [xis + 4 + i, 'confusao', 6]], blink: susto ? 0 : undefined, pose: id === 'G2' ? [[a, 'parado'], [cai + i * 2, 'susto', 8], [xis + 4 + i, 'parado', 10]] : [[0, 'parado']], look: -sd * .7, passo: id === 'G1' && f < choqueT ? 9 : 0, prop: { ...spear, side: sd < 0 ? 1 : -1, ang: sd < 0 ? 14 : -14 }, seed: 50 + i * 3 + sd }, { s: .95, res: 'mid', y: susto ? .1 * Math.max(0, Math.sin(Math.PI * seg(f, cai + i * 2, cai + i * 2 + 9))) : 0 }); } });
    if (id === 'G1' && f >= choqueT) { const e = backOut(seg(f, choqueT, choqueT + 8)); fx('esp', MX + .1, 1.95, .5, .9 * e, 'esp', espadasFx, { res: 2, roll: .06 * Math.sin(t * 5) }); if (f < choqueT + 12) fx('an', MX + .1, .5, .8, .9, `an|${q(seg(f, choqueT, choqueT + 12), 12)}`, (p) => choque(p, seg(f, choqueT, choqueT + 12))); }
    if (id === 'G2') { const am = amassar(f, cai, .2), sai = easeIn(seg(f, fora, fora + 9)), y = f < cai ? lerp(4.6, 0, easeIn(seg(f, a - 3, cai))) : .16 * Math.max(0, Math.sin(Math.PI * seg(f, cai, cai + 8))), s0 = 1.75; if (sai < 1) { preso('gb', [MX + .1 + 5.5 * sai, y + 1.6 * Math.sin(Math.PI * .6 * sai), .75], s0 * am.sy, FUNDO, 'bk', bk, { roll: -2.4 * sai + .05 * Math.sin(t * 3) }); if (f >= xis) preso('xi', [MX + .1 + 5.5 * sai, y + .02 + 1.6 * Math.sin(Math.PI * .6 * sai), .83], s0 * 1.02, 392, `xi|${q(seg(f, xis, xis + 8), 8)}`, (p) => xisFx(p, seg(f, xis, xis + 8)), { roll: -2.4 * sai + .05 * Math.sin(t * 3) }); }
      if (f >= cai && f < cai + 14) for (const i of [0, 1]) fx('an' + i, MX + .1 + (i ? .6 : -.6), .55, 1.0, 1.2, `an|${q(seg(f, cai, cai + 14), 12)}`, (p) => choque(p, seg(f, cai, cai + 14))); } }

  // ---------- C1/C2: o castelo tomado; a bandeira troca em "tomado" ----------
  if (id[0] === 'C') { const c = F.tomado, P0 = WORLD.PISO; acende(CONTRA, [CX, -11], 18); luz = { sol: CONTRA.sun, clima: 'dia', nuvens: .5, centro: [CX, 0, -10] }; st.trocaB = easeIn(seg(f, c - 14, c)); st.trocaM = backOut(seg(f, c - 1, c + 8));
    if (id === 'C1') { cam([enq([CX + .2, 8.2, -12], 12.5, { yaw: -12, alt: -8, fov: 46, roll: -2 }), enq([CX + .1, 9.6, -12], 9.0, { yaw: -7, alt: -9, fov: 44, roll: 1 })], [[c + 1, .9]]); foca([CX, 9, -12], 1); }
    else { cam([enq([CX + .15, P0 + 1.5, -11.6], 3.5, { yaw: 9, alt: 1, fov: 40 }), enq([CX + .15, P0 + 1.5, -11.6], 3.1, { yaw: 4, alt: 0, fov: 40, roll: -1 })]); foca([CX + .2, P0 + 1.4, -11.6], 3.4); }
    const c2 = F.castelo, E = gente('cap', SOLM(2), CX + .15, -11.7, f, { cara: [[0, 'raiva'], [c - 1, 'felicidade', 4], [c2 + 6, 'deboche', 6]], pose: [[0, 'parado'], [c - 2, 'comemorar', 10], [c2 + 3, 'peito', 11]], look: (g) => (g > c2 + 6 ? .5 * Math.sin((g - c2) * .12) : 0), blink: f > c2 + 12 && f < c2 + 16 ? [0, 1] : undefined, braco: f < c - 2 ? (A, tt) => [{ a: 118 + 26 * Math.sin(tt * 11), e: 40, front: true }, { a: 100 + 26 * Math.sin(tt * 11 + 2.4), e: 40, front: true }] : null, seed: 42 }, { y: P0 + (f > c ? .12 * Math.max(0, Math.sin(Math.PI * seg(f, c, c + 10))) : 0), ...(f > c + 9 ? amassar(f, c + 10, .1, 12) : {}) });
    gente('sol', SOLM(3), CX + 1.05, -12.0, f, { cara: [[0, 'neutro'], [c + 5, 'riso', 5]], pose: [[0, 'parado'], [c + 4, 'rir', 12]], tilt: (g) => (g > c + 6 ? 3 * Math.sin(g * .55) : 0), look: -.6, prop: spear, seed: 45 }, { y: P0, res: 'mid' }); }

  // ---------- B1–B4: diz a tradição… o roubo do balde no poço, de noite ----------
  if (id[0] === 'B') { const c = F.lev2 + 2, foge = seg(f, c + 5, F.bolonhês + 2), pz = -1.2; acende(NOITE, [PX, -1], 18); luz = { sol: NOITE.sun, clima: 'noite', centro: [PX, 0, 0], feixe: 0 };
    CH = [{ p: [PX - 2.42, 1.92, -2.66], s: 1.5, k: .75 * tremula(t, 2), luz: 7 * tremula(t, 2), dist: 9 }, { p: [PX - 2.42, 1.78, -2.68], s: .5, k: 1.2 * tremula(t, 5) }];
    const levado = f >= c + 3, pux = seg(f, c - 7, c + 3), bal = .16 * Math.sin(t * 2.6), by = 1.5 + .25 * easeOut(pux); st.boca = levado ? 1.95 : by; st.cx = levado ? .12 * Math.sin((f - c) * .5) * Math.exp(-(f - c) / 22) : 0;
    if (id === 'B1') { cam([enq([PX + .05, 1.45, pz], 2.35, { yaw: 14, alt: 3, fov: 38 }), enq([PX + .02, 1.5, pz], 2.9, { yaw: 9, alt: 3, fov: 38 })], [[F.dep1 + 1, .5]]); foca([PX, 1.2, pz + .1], 4.5); }
    if (id === 'B2') { cam([enq([PX - .2, 1.55, pz], 5.7, { yaw: -9, alt: 3, fov: 42 }), enq([PX - .1, 1.5, pz], 5.0, { yaw: -4, alt: 3, fov: 42 })]); foca([PX, 1.3, pz], 2.6); }
    if (id === 'B3') { cam([enq([PX + .35, 1.4, pz + .4], 3.2, { yaw: 6, alt: 1, fov: 42 }), enq([PX + 1.55, 1.35, pz + .9], 4.1, { yaw: 11, alt: 2, fov: 44, roll: -2 })], [[c + 3, .9]]); foca([PX + .5, 1.4, pz + .5], 3.2); }
    if (id === 'B4') { cam([enq([PX - .6, 1.5, -1.6], 4.7, { yaw: -7, alt: 2, fov: 40 }), enq([PX - .66, 1.55, -1.6], 4.3, { yaw: -4, alt: 1, fov: 40, roll: 1 })], [[a + 10, .8]]); foca([PX - 1.4, 1.4, -1.7], 3); }
    // guarda dorme em pé, abraçado à lança; acorda tarde e olha para a corda vazia, depois para nós
    { const ac = F.bolonhês + 7, dorme = f < ac, E = gente('gua', SOLB(1), PX - 1.42, -1.75, f, { cara: [[0, 'cansaco'], [ac, 'confusao', 4], [ac + 10, 'panico', 3]], pose: [[0, 'parado'], [ac + 10, 'susto', 8]], blink: dorme ? 1 : 0, look: dorme ? 0 : f < ac + 16 ? .9 : 0, tilt: dorme ? (g) => 5 + 3 * Math.sin(g / 30 * 1.9) : 0, head: dorme ? (g) => 12 + 4 * Math.sin(g / 30 * 1.9 - .5) : 0, prop: spear, seed: 81 }); if (dorme && id !== 'B1') fx('zz', PX - 1.05, 2.42, -1.7, .5, `zz|${q(t, 12)}`, (p) => zzFx(p, q(t, 12)), { res: 2 }); }
    // ladrão: sobe por trás do poço, confere o guarda, pega, corre
    if (id !== 'B4' || foge < 1) { const sobe = spring(seg(f, F.dep1 - 4, F.dep1 + 9), 7, 5); if (id === 'B1') { if (f >= F.dep1 - 4) gente('lad', SOLM(0), PX + .5, pz - .95, f, { cara: [[0, 'desconfianca'], [F.dep1 + 14, 'deboche', 6]], look: (g) => (g < F.dep1 + 12 ? -.9 : -.4), braco: () => [{ a: 70, e: 60, front: true }, { a: 70, e: 60, front: true }], seed: 80, vivo: .6 }, { y: -1.35 + 1.05 * sobe }); }
      else { const xl = id === 'B2' ? PX + lerp(1.5, .78, smoother(seg(f, a, F.tradição + 8))) : PX + lerp(.78, 3.4, easeIn(foge)), zl = id === 'B2' ? pz + .35 : pz + lerp(.35, 1.6, foge), ponta = id === 'B2' && f < F.tradição + 8, corre = foge > 0;
        const E = gente('lad', SOLM(0), xl, zl, f, { cara: [[0, 'desconfianca'], [F.tradição + 9, 'deboche', 6], [c + 2, 'felicidade', 4]], pose: [[0, 'parado']], passo: corre ? 13 : ponta ? 7 : 0, amp: corre ? .6 : .3, look: id === 'B2' ? (g) => (g < F.tradição + 12 ? -.9 : -.3) : corre ? .4 : -.7, tilt: corre ? 9 : (g) => -9 * smooth(seg(g, c - 9, c)), agacha: ponta ? .5 : 0, facing: corre ? .5 : -.35,
          braco: (A, tt, w) => corre || levado ? [{ a: 40 + 18 * w, e: 40 }, { a: 62, e: 58, front: true }] : id === 'B2' && !ponta ? [{ a: lerp(12, 44, smooth(seg(f, F.tradição + 6, F.tradição + 16))), e: lerp(10, 122, smooth(seg(f, F.tradição + 6, F.tradição + 16))), front: true }, { a: 16, e: 14 }] : id === 'B3' ? [{ a: lerp(30, 86, pux), e: 6, front: true }, { a: 20, e: 20 }] : [{ a: 46, e: 74, front: true }, { a: 46, e: 74, front: true }], seed: 80 });
        if (levado) { const m = X.mao(E, SOLM(0), 'D'); preso('wb', [m[0], m[1] + .02, m[2] + .08], .5, ALCA, 'bk', bk, { roll: -.22 * Math.sin(t * 13) - .12 }); }
        if (corre) for (let i = 0; i < 2; i++) { const k = (t * 2.3 + i * .5) % 1; po(i, xl - .35 - .3 * k, zl + .02, k, .5); } } }
    if (!levado) preso('wb', [PX, by, pz + .1], .62, ALCA, 'bk', bk, { roll: id === 'B3' ? .5 * pux * Math.sin(f * .9) * .4 : bal });
    if (id === 'B1' && u < 26) { const k = seg(u, 2, 24); fx('br', PX + .06, by - .45, pz + .2, 1.25, `br|${q(k, 12)}`, (p) => destaque(p, k, '#ffe9a8')); } }

  // ---------- P1: trezentos anos na mesma arca (o sol corre, a teia cresce) ----------
  if (id === 'P1') { const k = smoother(seg(f, a + 4, b - 6)), dia = (k * 3.0) % 1; acende(misturar(SALA, VELA, .25), [AX, -1], 8); luz = { sol: [lerp(-26, 26, dia), 20, 22], clima: 'interior', feixe: .2, janela: { centro: [AX + lerp(-2.4, 2.6, dia), 1.6, -2.3], tam: [1.7, 2.6], grade: [2, 3], suave: .08 }, forca: .9 };
    cam([enq([AX + .25, 1.3, -1.4], 2.5, { yaw: 12, alt: 6, fov: 38 }), enq([AX + .25, 1.3, -1.4], 2.0, { yaw: 5, alt: 4, fov: 38 })]); foca([AX + .25, 1.2, -1.4], 5); preso('bk', [AX + .25, .92, -1.35], .95, FUNDO, 'bk', bk); if (k > .1) preso('pf', [AX + .25, .92, -1.30], .95, FUNDO, `pf|${q(k, 12)}`, (p) => poFx(p, q(k, 12))); if (k > .3) preso('te', [AX + .25 - .02, .96, -1.27], 1.0, FUNDO, `te|${q(seg(k, .3, 1), 14)}`, (p) => teiaFx(p, q(seg(k, .3, 1), 14))); }
  // ---------- P2/P3: o poeta escreve e ri da própria piada ----------
  if (id === 'P2' || id === 'P3') { const c = F.cômico, ri = f >= c - 2, tr = tremula(t, 3); acende(VELA, [SX, -1], 8); luz = { sol: VELA.sun, clima: 'interior', feixe: 0, centro: [SX, 0, 0] }; WORLD.chama.scale.set(1 + .1 * Math.sin(t * 13), 1.9 + .25 * Math.sin(t * 17), 1); CH = [{ p: [SX + 1.55, 1.44, -.3], s: 1.3, k: .7 * tr, luz: 4.5 * tr, pl: [SX + 1.3, 1.8, .4], dist: 6 }];
    if (id === 'P2') { cam([enq([SX + .3, 1.55, -.7], 3.2, { yaw: 13, alt: 5, fov: 40 }), enq([SX + .1, 1.6, -.8], 2.6, { yaw: 6, alt: 4, fov: 40 })], [[F.poeta, .4]]); } else cam([enq([SX + .12, 1.42, -.8], 2.35, { yaw: -5, alt: 2, fov: 36 }), enq([SX + .14, 1.42, -.8], 2.65, { yaw: -8, alt: 1, fov: 36, roll: 2 })], [[c + 1, .7]]); foca([SX, 1.6, -.8], 4);
    const esc = Math.sin(t * 15), ideia = F.poema - 5; const E = gente('poe', POET, SX - .1, -1.05, f, { cara: [[0, 'curiosidade'], [ideia, 'empolgacao', 5], [F.poema + 5, 'deboche', 6], [c - 1, 'riso', 4]], look: (g) => (g < ideia ? .85 : ri ? 0 : .15), head: (g) => (g < ideia ? 4 : ri ? -7 : 7), tilt: ri ? 3.4 * Math.sin(t * 17) : 0, braco: () => ri ? [{ a: 34, e: 104, front: true }, { a: 60 + 6 * Math.sin(t * 17), e: 36, front: true }] : f < ideia ? [{ a: 40, e: 118, front: true }, { a: 30, e: 50, front: true }] : [{ a: 20, e: 60, front: true }, { a: 34 + 4 * esc, e: 34 + 5 * Math.sin(t * 9), front: true }], prop: { kind: 'quill', side: 1, ang: -30 + 8 * esc }, seed: 90 }, { y: ri ? .02 * Math.abs(Math.sin(t * 17)) : 0 });
    preso('bk', [SX + 1.0, .99, -.32], .52, FUNDO, 'bk', bk); const kl = seg(f, ideia, c + 6); preso('li', [SX + .12, .93, -.05], .62, 440, `li|${q(kl, 20)}`, (p) => livroFx(p, q(kl, 20)), { res: 3 }); }

  // ---------- R1/R2: hoje, a réplica na torre de Modena ----------
  if (id === 'R1') { acende(SALA, [IX, -1], 9); luz = { sol: [-20, 24, 18], clima: 'interior', feixe: .4, janela: { centro: [IX + .5, 1.6, -2.4], tam: [2.4, 2.8], grade: [2, 2] }, forca: .8 }; const c = F.réplica, bal = .07 * Math.sin(t * 2.2);
    cam([enq([IX + .3, 2.1, -1.0], 3.0, { yaw: -9, alt: -2, fov: 40 }), { ...enq([IX + .3, 1.8, -.6], 4.0, { yaw: -4, alt: 1, fov: 40 }), u: .55 }, enq([IX + .3, 1.8, -.6], 4.2, { yaw: 0, alt: 1, fov: 40 })], [[c, .4]]); foca([IX + .3, 2.0, -1.0], 3.6);
    const cy = 2.72, ck = IX + .3; for (let i = 0; i < 11; i++) { const yy = cy + .1 + i * .17; fx('el' + i, ck + (yy - 4.5) * -Math.sin(bal) * .5 - .0, yy + .02, -1.0, .3, 'elo' + (i % 2), (p) => { p.ell(150, 300, i % 2 ? 22 : 40, 66, null, 0); p.g.lineWidth = 26; p.g.strokeStyle = '#241726'; p.g.beginPath(); p.g.ellipse(150, 300, i % 2 ? 14 : 38, 62, 0, 0, 7); p.g.stroke(); p.g.lineWidth = 13; p.g.strokeStyle = '#8d90a0'; p.g.stroke(); }); }
    preso('bk', [ck + .9 * Math.sin(bal), cy + .04, -.96], .8, ALCA, 'bk', bk, { roll: bal }); fx('pl', IX + .3, 1.02, -.5, .62 * backOut(seg(f, c - 2, c + 6)), 'plR', (p) => placaFx(p, 'RÉPLICA'), { res: 2 }); if (f < c + 20) fx('br', ck + .02, 2.1, -1.15, 1.15, `br|${q(seg(f, c, c + 20), 12)}`, (p) => destaque(p, seg(f, c, c + 20), '#ffe27a'));
    const A = gente('tu0', K.TOWN(2), IX - .42, .1, f, { cara: [[0, 'empolgacao'], [F.ba4, 'felicidade', 6]], look: .5, head: -8, facing: .4, braco: () => [{ a: 14, e: 12 }, { a: 128, e: 22, front: true }], seed: 101 }); const m = X.mao(A, K.TOWN(2), 'D'); fx('cel', m[0] + .02, m[1] + .06, m[2] + .1, .34, 'cel', (p) => celular(p, true), { res: 3, roll: -.08 }); post.flash = .09 * Math.max(0, 1 - Math.abs(f - F.ba4 - 3) / 3);
    gente('tu1', K.TOWN(1), IX + 1.12, .05, f, { cara: [[0, 'curiosidade'], [F.ba4 + 6, 'deboche', 6]], look: (g) => (g < F.ba4 + 8 ? -.7 : 0), head: -6, facing: -.3, braco: () => [{ a: 34, e: 118, front: true }, { a: 12, e: 10 }], seed: 104 }); }
  if (id === 'R2') { acende(sol(LUZES.dia, [-20, 34, 26]), [TX, -8], 24); luz = { sol: [-20, 34, 26], clima: 'dia', nuvens: .5, centro: [TX, 0, -8] }; const c = F.torre;
    cam([enq([TX + .1, 7.5, -13], 9, { yaw: 6, alt: -14, fov: 50 }), enq([TX + .1, 18.0, -13], 41, { yaw: 3, alt: -9, fov: 54, roll: 1 })], [[c + 2, .4]]); foca([TX, 16, -13], .8);
    [[-3.3, -8.5, 4], [-2.3, -9.5, 2], [2.6, -8.8, 3], [3.7, -9.6, 6]].forEach(([dx, z, v], i) => gente('pr' + i, K.TOWN(v), TX + dx, z, f, { cara: [[0, 'empolgacao']], look: -.2, head: -12, braco: () => [{ a: 12, e: 10 }, { a: i % 2 ? 132 : 20, e: 30, front: true }], seed: 110 + i }, { res: 'mid' })); }

  // ---------- L1/L2: perdeu a batalha, o balde e a pose ----------
  if (id[0] === 'L') { acende(sol(LUZES.dia, [-24, 26, 24]), [WX, 0], 14); luz = { sol: [-24, 26, 24], clima: 'dia', nuvens: .5, centro: [WX, 0, 0] }; const c = F.batalha, cb = F.ba5, cp = F.pose; st.flagL = -92 * easeIn(seg(f, c - 4, c + 6)) + 5 * Math.max(0, Math.sin(Math.PI * seg(f, c + 6, c + 13)));
    if (id === 'L1') { cam([enq([WX, 1.55, 1.5], 3.3, { yaw: 9, alt: -3, fov: 40, roll: -1 }), enq([WX, 1.5, 1.5], 3.6, { yaw: 3, alt: -2, fov: 40 })], [[c + 6, .7]]); foca([WX, 1.5, 1.5], 3.4); } else { cam([enq([WX + .32, 1.6, 1.5], 3.5, { yaw: -5, alt: 0, fov: 38 }), { ...enq([WX + .3, 1.55, 1.5], 3.4, { yaw: -2, alt: 1, fov: 38 }), u: .5 }, enq([WX - .1, 1.35, 1.5], 3.2, { yaw: 2, alt: 3, fov: 38, roll: 1 })], [[cb + 2, .7], [cp + 2, 1.1]]); foca([WX, 1.6, 1.5], 4.4); }
    const semB = f >= cb + 2, o = semB ? GENB_HAIR : GENB, am = amassar(f, cp + 1, .22, 18), cs = semB ? amassar(f, cb + 2, -.14, 12) : { sx: 1, sy: 1 };
    const G = gente('gen', o, WX - .1, 1.5, f, { cara: [[0, 'orgulho'], [c + 7, 'desconfianca', 5], [c + 14, 'orgulho', 7], [cb + 3, 'surpresa', 3], [cb + 14, 'orgulho', 6], [cp, 'tristeza', 5]], pose: [[0, 'peito'], [cp - 1, 'derrota', 13]], blink: f >= cb + 2 && f < cb + 14 ? 0 : undefined, look: (g) => (g > c + 6 && g < c + 16 ? -.8 : g > cb + 5 && g < cb + 14 ? .8 : .1), seed: 3 }, { sx: am.sx * cs.sx, sy: am.sy * cs.sy });
    // Modena vem por trás da direita, engancha o balde com o chapéu junto e some com ele
    const ent = smooth(seg(f, cb - 16, cb - 3)), sai = easeIn(seg(f, cb + 12, cb + 32)), xl = WX + lerp(2.6, .92, ent) + 2.0 * sai; if (f > cb - 17 && sai < 1) { const pega = seg(f, cb - 5, cb + 1), sob = easeOut(seg(f, cb + 1, cb + 9)), E = gente('lad', SOLM(0), xl, 1.15, f, { cara: [[0, 'deboche'], [cb + 2, 'riso', 4]], look: -.7, facing: -.4, passo: ent < 1 || sai > 0 ? 10 : 0, amp: .4, braco: () => [{ a: lerp(90, 124, pega) + 14 * sob, e: 10, front: true }, { a: 14, e: 14 }], seed: 80 }); if (semB) { const m = X.mao(E, SOLM(0), 'E'); preso('bk', [m[0], m[1], m[2] + .1], .44, ALCA, 'bk', bk, { roll: .35 * Math.sin((f - cb) * .4) * Math.exp(-(f - cb) / 18) }); fx('bo', m[0] - .02, m[1] - .62, m[2] + .06, .36, 'boina', (p) => { p.stroke([[210, 330], [262, 250], [250, 210]], 26, '#241726'); p.stroke([[210, 330], [262, 250], [250, 210]], 14, '#f4efe2'); p.ell(150, 340, 118, 34, '#c9373a', 9); p.ell(150, 326, 70, 20, '#d9584a', 0); }, { roll: .2 * Math.sin((f - cb) * .4) }); } }
    if (!semB) naCabeca('bk', G, GENB, f); else if (f < cb + 14) fx('br', G.x, 2.05, 1.35, 1.1, `br|${q(seg(f, cb + 2, cb + 14), 12)}`, (p) => destaque(p, seg(f, cb + 2, cb + 14), '#ffe27a'));
    gente('vig', SOLB(1), WX - 1.12, .55, f, { cara: [[0, 'neutro'], [c + 6, 'espanto', 4], [cb + 3, 'surpresa', 3], [cp + 5, 'frustracao', 6]], look: (g) => (g < c + 5 ? .4 : g < c + 18 ? -.4 : .8), facing: .3, pose: [[0, 'parado'], [cp + 5, 'encolher', 12]], prop: spear, seed: 41 });
    if (f > cp + 1 && f < cp + 14) fx('an', G.x, .42, 1.75, .85, `an|${q(seg(f, cp + 1, cp + 14), 12)}`, (p) => choque(p, seg(f, cp + 1, cp + 14))); for (let i = 0; i < 2; i++) po(i, WX - 2.6 + i * .7, .7, seg(f, c + 6, c + 20), .7); }

  // ---------- Z1/Z2: cabo de guerra pelo balde; ele voa e vai cair no quadro 0 ----------
  if (id[0] === 'Z') { luzAberta('H'); luz = { sol: [24, 26, -20], clima: 'dia', nuvens: .6, centro: [RX, 0, 0] }; const z = 1.2, solta = F.conta + 6, voa = f >= solta, v = f - solta, w = Math.sin(t * 4.4), forca = voa ? 0 : 1, dx = .24 * w * forca;
    if (id === 'Z1') { cam([enq([GX, 1.5, z], 4.1, { yaw: 7, alt: -2, fov: 42, roll: -1 }), enq([GX, 1.5, z], 3.7, { yaw: -4, alt: -2, fov: 42, roll: 1 })], [[F.você, .4], [F.ba6 + 1, .5]]); } else { cam([enq([GX, 1.5, z], 3.8, { yaw: -3, alt: -2, fov: 42 }), { ...enq([GX, 1.9, z], 4.6, { yaw: -9, alt: -5, fov: 44 }), u: .5 }, enq([GX, 1.6, z], 4.4, { yaw: -16, alt: -4, fov: 46, roll: -1 })], [[solta + 1, 1.0]]); } foca([GX, 1.5, z], 3.6);
    const puxa = (sd) => (A) => A.map((x, i) => ((sd < 0 ? i === 1 : i === 0) ? { a: 74 + 4 * w * sd, e: 6, front: true } : { a: 52, e: 54, front: true }));
    const cz = (n) => [[0, n ? 'raiva' : 'frustracao'], [F.você + 14, 'desespero', 5], [F.lutaria + 10, n ? 'frustracao' : 'raiva', 5], [solta + 1, 'surpresa', 3]], sobeO = (g) => (g > solta ? -14 * smooth(seg(g, solta, solta + 8)) : 0);
    const G = gente('gen', GENB, GX - .62 + dx - .14 * smooth(seg(v, 0, 10)), z, f, { cara: cz(0), pose: voa ? [[solta - 1, 'parado'], [solta, 'susto', 8]] : [[0, 'parado']], blink: voa ? 0 : undefined, look: voa ? .3 : .8, facing: voa ? 0 : .35, tilt: voa ? 0 : -13 + 6 * w, head: sobeO, braco: voa ? null : puxa(-1), agacha: voa ? 0 : .45, seed: 3 });
    const C = gente('cap', SOLM(2), GX + .62 + dx + .14 * smooth(seg(v, 0, 10)), z, f, { cara: cz(1), pose: voa ? [[solta - 1, 'parado'], [solta, 'susto', 8]] : [[0, 'parado']], blink: voa ? 0 : undefined, look: voa ? -.3 : -.8, facing: voa ? 0 : -.35, tilt: voa ? 0 : 13 + 6 * w, head: (g) => -sobeO(g), braco: voa ? null : puxa(1), agacha: voa ? 0 : .45, seed: 42 });
    const m1 = X.mao(G, GENB, 'D'), m2 = X.mao(C, SOLM(2), 'E'); if (!voa) preso('bk', [(m1[0] + m2[0]) / 2, (m1[1] + m2[1]) / 2 + .03, z + .12], .56, ALCA + 30, 'bk', bk, { roll: .22 * w }); else { const y = 1.55 + .30 * v - .0042 * v * v; if (y < 5.2) preso('bk', [GX + .02 * v * .2, y, z + .12], .56, MEIO, 'bk', bk, { roll: -.26 * v }); if (v < 12) fx('br', GX, 1.5, z + .05, 1.4, `br|${q(v / 12, 12)}`, (p) => destaque(p, v / 12, '#ffe27a')); }
    let n = 0; [5, 6, 7].forEach((cnt, r) => { for (let i = 0; i < cnt; i++) { const k = n++, x = RX + (i - (cnt - 1) / 2) * 1.05 + .25 * Math.sin(k * 2.7), zz = z - 2.6 - r * 1.5, atr = solta + 3 + r * 3 + k % 3, tor = Math.sin(t * 9 + k * 1.3), am = x > 0; gente('t' + k, am ? SOLM(k) : SOLB(k), x, zz, f, { cara: [[0, k % 3 ? 'felicidade' : 'raiva'], [F.ba6 + k % 4, 'riso', 5], [atr, k % 2 ? 'surpresa' : 'espanto', 3]], pose: f < atr ? [[0, 'comemorar']] : [[atr - 1, 'comemorar'], [atr, 'susto', 8]], blink: f > atr ? 0 : undefined, look: x > 0 ? -.5 : .5, head: f > atr ? -10 : 0, braco: f < atr ? (A) => A.map((q0, j) => ({ ...q0, a: q0.a - 14 + (j ? 14 : -14) * tor })) : null, prop: k % 2 ? spear : undefined, seed: 60 + k }, { res: 'mid', y: f < atr ? .1 * Math.max(0, tor) : 0 }); } }); }

  worldAt(f, st); WORLD.flagM.visible = id[0] !== 'S'; andar(t); claroes(CH); endCards(); if (luz) luzCinema(f, luz); else semLuz();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};
