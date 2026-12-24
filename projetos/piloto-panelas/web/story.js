// PILOTO DA FASE 5 (teste B) — falas 3 e 4 do roteiro fordlandia-panelas (Fase 4.1). Não é vídeo para publicar: tempo ESTIMADO, sem narração.
// Quem age, quando, para onde olha e de onde a câmera vê está em ../direcao.json. Aqui ficam só elenco, posições e os objetos que seguem as mãos.
import { post, placeCard, beginCards, endCards, cards } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS } from './world.js';
import { luzCinema } from './luz.js';
import { destaque } from './atuacao.js';
import { clamp, lerp, smooth, backOut, rnd, q } from './motion.js';
import { dirigir, DIR } from './direcao.js';

const ler = async (u) => (await fetch(u)).json(), H = new URLSearchParams(location.search).get('perfil') === 'H', RI = 100;
export let FRAMES = 338;
const ZE = { jacket: '#d8c8a0', pants: '#5a4a3a', boots: '#3a2a20', skin: K.SKINS[3], hat: 'straw', hair: '#1b1512' }, camisa = ['#a8c0d8', '#c9b48a', '#b8c8a0', '#d0b0a0', '#a8c0d8', '#d8c8a0'];
const PEAO = (i) => ({ ...ZE, jacket: camisa[i % 6], skin: K.SKINS[(i * 3 + 2) % 4], hat: i % 3 === 1 ? 'hair' : 'straw', moustache: i % 4 === 2 ? '#1b1512' : null });
const GARCOM = { jacket: '#f6f4ec', pants: '#2b2b33', boots: '#1b1512', skin: K.SKINS[2], hat: 'hair', hair: '#1b1512', bow: '#1b1512' };
const FISCAL = { jacket: '#5a6a7a', vest: '#3a4654', tie: '#7a2430', collar: '#ffffff', pants: '#3a3a44', boots: '#1b1512', skin: K.SKINS[0], hat: 'bowler', hair: '#8a5a3a', moustache: '#8a5a3a' };
const CHEFE1 = { jacket: '#3a3a44', vest: '#2b2b33', tie: '#7a2430', collar: '#ffffff', pants: '#3a3a44', boots: '#1b1512', skin: K.SKINS[0], hat: 'bowler', moustache: '#d9d6cf' }, CHEFE2 = { ...CHEFE1, jacket: '#8a7a5a', vest: '#6a5a40', tie: '#2f4a6a', hat: 'slouch', build: 'stout', moustache: null };

let X, T1, T2, TR, TN, TBAQUE, TVOA, TNOME, TAGUA, fila;
export const build = async () => {
  const plano = await ler('../direcao.json'), { shots } = await ler('../work/atuacao.json'); buildWorld();
  const D = DIR.compilar(plano), g = (b, w) => D.palavra(b, w); T1 = D.cortes[1].t; TR = D.beats[2].start; TN = D.beats[3].start; TBAQUE = g('quebra', 'Quebraram') + .1; TVOA = g('quebra', 'refeitório') - .12; TNOME = g('nome', 'Quebra-Panelas'); TAGUA = g('barcos', 'barcos') + .1; T2 = g('troca', 'trocaram') + .16; FRAMES = Math.floor(D.fim * 30);
  const sai = (t) => 2.6 * DIR.CURVA.pesada((t - T2 - .06) / 1.0), noBarco = (dx) => (t) => [RI + dx, .44 + .03 * Math.sin(t * 1.9), -1.95];
  const zeX = (t) => (t < T1 ? [-.62, 0, .3] : [0, 0, .25]);
  X = dirigir(plano, { planos: shots,
    atores: { ze: { o: ZE, seed: 11, pos: zeX, cara: 'felicidade', visivel: (t) => t < TR || t >= TN }, garcom: { o: GARCOM, seed: 22, pos: (t) => [.42 + sai(t), 0, .1], visivel: (t) => t < T1 },
      fiscal: { o: FISCAL, seed: 5, pos: (t) => (t < T1 ? [1.28, 0, -.75] : [1.12, 0, .05]), visivel: (t) => t < TR }, chefe_alto: { o: CHEFE1, seed: 6, pos: noBarco(-.35), visivel: (t) => t >= TR && t < TN }, chefe_largo: { o: CHEFE2, seed: 9, pos: noBarco(.72), visivel: (t) => t >= TR && t < TN } },
    alvos: { prato: (t) => [-.02 + sai(t), 1.02 + .05 * Math.sin(t * 3) + .25 * Math.max(0, Math.sin(clamp((t - T2) / .5) * Math.PI)), .55], bandeja_e: [-.2, 1.06, .4], bandeja_d: [.2, 1.06, .4], balcao_e: [-.27, .92, .6], balcao_d: [.27, .92, .6], saida: [3.2, 1.6, .4], margem: [RI + 4, 2.0, -6], panela_agua: [RI - .1, .3, .5], barco: [RI + .1, .75, -1.2], sala: [.2, 1.9, -1.2] } });
  fila = [[-.95, -.55], [-1.6, -1.25], [-.62, -1.75], [.35, -1.45], [1.75, -1.6], [-2.35, -.35]].map(([x, z], i) => ({ id: 'pe' + i, o: PEAO(i), seed: 50 + i, pos: [x, 0, z], res: i < 2 ? 'hi' : 'mid' })); window.DIRECAO = X;
};
export const shotId = (f) => 'c' + X.D.camera(f / 30).i;
export const SHUTTER = H ? .28 : .5;
export const MB = () => 4;
const DOF = [4, 3, 5, 2, 3, 5];
const fx = (id, cx, cy, cz, s, key, draw, roll = 0) => s > .002 && placeCard({ id: 'x_' + id, x: cx, y: cy - .84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll, draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
/** cartão que gira pelo próprio centro (o fx comum gira pela base) */
const solto = (id, p, s, key, draw, roll) => fx(id, p[0] + .84 * s * Math.sin(roll), p[1] + .84 * s * (1 - Math.cos(roll)), p[2], s, key, draw, roll);
const bandeja = (p, comida) => { p.poly([[62, 292], [238, 292], [226, 318], [74, 318]], '#b8c0c8', 6); p.stroke([[78, 301], [222, 301]], 3, '#e8eef2'); if (comida) { p.ell(118, 288, 26, 13, '#e8dcb8', 5); p.ell(176, 288, 22, 10, '#a8743c', 5); } };
const prato = (p) => { p.ell(150, 306, 74, 15, '#f8f8f4', 6); p.ell(150, 292, 46, 24, '#c98a4a', 5, 180, 360); p.ell(168, 284, 15, 9, '#5a9a4a', 4); for (let i = 0; i < 3; i++) p.stroke([[128 + i * 20, 258], [122 + i * 20, 244], [130 + i * 20, 230]], 4, 'rgba(255,255,255,.95)'); };
const panela2d = (p, cor = '#a4acb4') => { p.stroke([[214, 268], [262, 262]], 16, '#241726'); p.stroke([[214, 268], [260, 262]], 9, '#5a4a3a'); p.poly([[92, 250], [214, 250], [206, 336], [100, 336]], cor, 7); p.ell(153, 250, 61, 14, '#6a727a', 6); p.stroke([[112, 268], [116, 318]], 6, '#d8dee4'); };
const espirro = (p, k) => { for (let i = 0; i < 9; i++) { const a = (-160 + 17.5 * i) * Math.PI / 180, r = 60 + 120 * k * (.7 + .5 * rnd(i, 3)), y = 330 + Math.sin(a) * r + 190 * k * k; p.ell(150 + Math.cos(a) * r * .8, y, 12 * (1 - k) + 2, 17 * (1 - k) + 2, '#dff2f0', 4 * (1 - k) + 1); } p.ell(150, 336, 50 + 90 * k, 9 + 14 * k, null, 7 * (1 - k) + 1); };
const nome = (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-.07); p.poly([[-146, -62], [146, -62], [146, 62], [-146, 62]], '#f6f0de', 7); K.drawText(p, 'QUEBRA-', 0, -26, 54, '#c9373a', 'bold', 0); K.drawText(p, 'PANELAS', 0, 32, 54, '#c9373a', 'bold', 0); p.g.restore(); };

export const frame = (f) => {
  const t = f / 30, c = X.D.camera(t), rio = t >= TR && t < TN, voou = t >= TVOA, osc = t > TVOA + .3 && t < TR ? 9 * Math.exp(-(t - TVOA - .3) * 1.6) * Math.sin((t - TVOA - .3) * 9) : 0;
  worldAt(f, { mesa: t < T1 ? [-.45, 1.0] : null, voa: [0, 1, 2, 3].map(() => voou), placa: osc, placaCaiu: t >= TN });
  const L = rio ? { ...LIGHTS.day, sun: [-22, 26, 14], sunI: 2.1 } : { ...LIGHTS.indoor, sun: [-14, 26, 16], sunI: 1.5, torch: .6 }; applyLight(L, rio ? [RI, -2] : [0, 0]);
  const cam = X.aplicaCamera(f); post.cInf = DOF[c.i] ?? 4; post.focus = Math.hypot(...cam.pos.map((v, i) => v - cam.look[i])); post.vignette = .22; post.flash = .16 * Math.max(0, 1 - Math.abs(t - TBAQUE) / .1);
  beginCards();
  if (rio) { X.poe('chefe_alto', f); X.poe('chefe_largo', f); const A = [RI - .1, .1, .5], d = t - TAGUA, y = d < 0 ? .1 + 9 * -d + 14 * d * d * .2 : .1 + .05 * Math.sin(d * 5) * Math.exp(-d * .6), r = d < 0 ? 9 * d : .25 * Math.sin(d * 3.4) * Math.exp(-d * .5) + .12;
    if (d > -.5) solto('pa', [A[0], y + .1, A[2]], .5, 'pa', (p) => panela2d(p), r); if (d >= 0 && d < .7) fx('es', A[0], .35, A[2] + .12, .85, `es|${q(d / .7, 10)}`, (p) => espirro(p, q(d / .7, 10)));
    for (let i = 0; i < 3; i++) { const u = ((t * .8 + i / 3) % 1); solto('lo' + i, [RI + 2.4 + (i - 1) * 1.6 + 1.2 * u, 4.6 + 9 * u * (1 - u), -38], 1.5, 'pa' + i, (p) => panela2d(p), 6 * u + i); } }   // ao longe, a cidade ainda atira panela
  else { const Z = X.poe('ze', f), mE = X.mao(Z, ZE, 'E'), mD = X.mao(Z, ZE, 'D');
    if (t < T1) { X.poe('garcom', f); const p = X.ponto('prato', t); solto('pr', [p[0], p[1] + .1, p[2] + .1], .42, 'pr', prato, t > T2 ? .5 * Math.sin((t - T2) * 14) * Math.exp(-(t - T2) * 2) : 0); }
    if (t < TR) X.poe('fiscal', f);
    X.multidao('fila', t < T1 ? fila.slice(2, 5) : fila, f, { base: ['neutro', 'cansaco', 'desconfianca'] });
    // bandeja: presa às duas mãos; amassa e cai depois da batida
    if (t >= T1 && t < TBAQUE + .25) { const k = smooth(clamp((t - T1) / .12)), m = X.frente([(mE[0] + mD[0]) / 2, (mE[1] + mD[1]) / 2, (mE[2] + mD[2]) / 2], .14), vao = Math.hypot(mD[0] - mE[0], mD[1] - mE[1], mD[2] - mE[2]); solto('ba', m, clamp(vao / .76, .5, .8) * Math.max(.6, k), `ba|${t < TBAQUE ? 1 : 0}`, (p) => bandeja(p, t < TBAQUE), Math.atan2(mD[1] - mE[1], Math.max(.2, mD[0] - mE[0]))); }
    if (t >= TBAQUE && t < TBAQUE + .4) { const k = (t - TBAQUE) / .4; fx('ch', 0, 1.15, .85, .95, `ch|${q(k, 10)}`, (p) => destaque(p, k, '#ffe27a')); for (let i = 0; i < 5; i++) solto('mi' + i, [(i - 2) * .16 + (i - 2) * .9 * k, .95 + 2.6 * k * (1 - k) * (1 + .3 * rnd(i, 2)), .95], .1, 'mi', (p) => p.ell(150, 300, 90, 60, '#e8dcb8', 14), i + 5 * k); }
    // panelas: sobem do balcão e caem com peso, cada uma com seu giro
    if (voou && t < TR) for (let i = 0; i < 8; i++) { const d = t - TVOA - .05 * (i % 4) - (i > 3 ? .28 : 0); if (d < 0) continue; const x0 = [-1.35, -.75, .85, 1.45][i % 4], vx = (rnd(i, 1) - .5) * 1.7, vy = 4.6 + 1.6 * rnd(i, 2), y = 1.0 + vy * d - 4.4 * d * d; if (y < -.4) continue; solto('vo' + i, [x0 + vx * d, y, .9 - 1.4 * d * rnd(i, 4)], .62 + .14 * rnd(i, 5), 'pa' + (i % 3), (p) => panela2d(p, ['#a4acb4', '#8f98a2', '#b88a5a'][i % 3]), (rnd(i, 3) - .5) * 12 * d); }
    if (t >= TN) { const up = smooth(clamp((mE[1] - 1.15) / .55)), m = X.frente([(mE[0] + mD[0]) / 2, (mE[1] + mD[1]) / 2 + .2, Z.z], .16); solto('pn', [lerp(mE[0], m[0], up), lerp(mE[1] - .1, m[1], up), m[2]], .56, 'pn', (p) => panela2d(p, '#b88a5a'), .2 * Math.sin(t * 9) * up + .5 * (1 - up)); const k = backOut(clamp((t - TNOME) / .24)); if (t > TNOME) fx('no', 0, 2.62, -.1, .9 * k, `no|${q(k, 8)}`, nome, .02 * Math.sin(t * 3)); } }
  endCards(); luzCinema(f, rio ? { sol: L.sun, clima: 'dia', nuvens: .3, centro: [RI, 0, 0] } : { sol: L.sun, clima: 'interior', centro: [0, 0, 0] });
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};
