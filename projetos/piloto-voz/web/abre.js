// FASE 6 — abertura (até 'Modena ganhou') de projetos/piloto-direcao com a narração nova. O plano é ../direcao.json.
import { tufos } from './acabamento.js';
import { balde } from './aderecos.js';
import { montar, andar } from './paisagem.js';
import { scene, post, placeCard, beginCards, endCards, cards, camera } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, WORLD } from './world.js';
import { luzCinema } from './luz.js';
import { cair, destaque, choque, rastro, poeira, foco } from './atuacao.js';
import { clamp, lerp, seg, smooth, backOut, spring, q } from './motion.js';
import { dirigir } from './direcao.js';

const PF = new URLSearchParams(location.search).get('perfil'), ler = async (u) => (await fetch(u)).json();
const RX = 0, HX = 200, GX = -0.05, H = PF === 'H';
export let FIM = 0;   // quadro em que o resto do episódio assume
const GENB = { jacket: '#c9373a', pants: '#f4efe2', boots: '#3a2a1c', skin: K.SKINS[1], hat: 'feather', beret: '#c9373a', feather: '#f4efe2', moustache: '#3a2a20', build: 'stout', belt: '#e8c45a', collar: '#f4efe2' };
const SOLB = (v) => ({ jacket: ['#c9373a', '#b83030', '#d0463a'][v % 3], pants: '#f4efe2', boots: '#3a2a1c', skin: K.SKINS[v % 4], hat: 'helmet', hatCol: '#9aa4ac', elmo: H, belt: '#5a3b22', moustache: v % 4 === 1 ? '#3a2a20' : null });
const SOLM = (v) => ({ jacket: ['#e8c45a', '#e0b840', '#f0cc60'][v % 3], pants: '#2f4a8a', boots: '#3a2a1c', skin: K.SKINS[(v + 1) % 4], hat: 'helmet', hatCol: '#9aa4ac', elmo: H, belt: '#5a3b22', moustache: v % 4 === 2 ? '#3a2a20' : null });
const spear = { kind: 'spear', side: 1, ang: 4 };
let X, TB, TF, TM, tropa, modena;   // direção, instante do balde, da fuga e da troca de lado

export const build = async () => {
  const w0 = await ler('../work/words.json'), w = w0.slice(0, 24), plano = await ler('../direcao.json'), { shots } = await ler('../work/atuacao.json');
  buildWorld();
  if (PF && PF !== 'A') { tufos(scene, { n: 900, raio: 26, cor: '#7aa060', centro: [RX, 2], livre: (x) => Math.abs(x - RX) > 3.3, sem: 3 }); tufos(scene, { n: 800, raio: 20, cor: '#7aa060', centro: [HX, 2], livre: (x, z) => ((x - HX) / 13.6) ** 2 + ((z + 8) / 9.8) ** 2 > 1.02, sem: 8 }); }
  if (H) montar({ WORLD });
  const D0 = globalThis.DIRETOR.compilar(plano, { palavras: w.map((x) => ({ w: x.w, t0: x.start, t1: x.end })) }); TB = D0.palavra('balde', 'balde'); TM = D0.beats[2].start; TF = D0.beats[3].start; FIM = w0[24].f - 3;
  const gz = (t) => 1.2 + 0.9 * clamp(t / TM), foge = (t, atraso) => HX + lerp(2.0, -3.0, clamp((t - TF) / 1.9 - atraso)), morro = (i) => [HX + 0.2 + (i - 2) * 0.9, 1.85, -7.8 - (i % 2) * 0.35];
  X = dirigir(plano, { planos: shots, palavras: w.map((x) => ({ w: x.w, t0: x.start, t1: x.end })),
    atores: {
      general: { o: GENB, seed: 3, pos: (t) => (t < TF ? [GX, 0, gz(t)] : [foge(t, 0.17), 0, 3.0]), visivel: (t) => t < TM || t >= TF },
      vigia: { o: SOLB(1), seed: 41, cara: 'raiva', fase: 0.9, prop: spear, pos: (t) => (t < TF ? [GX + 0.92, 0, gz(t) - 1.0] : [foge(t, -0.06), 0, 2.4]), visivel: (t) => t < TM || t >= TF },
      capitao: { o: SOLM(2), seed: 42, prop: spear, pos: morro(2), visivel: (t) => t >= TM }, contador: { o: SOLM(1), seed: 41, prop: spear, pos: morro(1), visivel: (t) => t >= TM }, piadista: { o: SOLM(3), seed: 43, prop: spear, pos: morro(3), visivel: (t) => t >= TM },
    },
    alvos: { ceu: (t) => [GX + 0.25, 4.6, gz(t) + 0.2], tropa_meio: [RX, 1.2, -5.2], general_longe: [HX - 5, 1.2, 3], dedos: [HX - 0.6, 3.9, -7.2], morro: [HX + 0.2, 2.75, -7.8], fuga: (t) => [foge(t, 0.1), 1.2, 2.8], passagem: [HX - 0.1, 1.2, 2.9] } });
  tropa = []; [5, 6, 7, 8, 8, 9, 9, 10].forEach((cnt, r) => { for (let i = 0; i < cnt; i++) { const v = tropa.length, x = RX + (i - (cnt - 1) / 2) * 1.05 + 0.25 * Math.sin(v * 2.7), dz = -2.6 - r * 1.5; tropa.push({ id: 'b' + v, r, o: SOLB(v), seed: 40 + v, x, res: r === 0 ? 'mid' : 'lo', prop: spear, pos: (t) => [x, 0, gz(t) + dz] }); } });
  modena = [0, 4].map((i) => ({ id: 'm' + i, o: SOLM(i), seed: 40 + i, res: 'hi', prop: spear, pos: morro(i) }));
  window.DIRECAO = X;
};
// o corte extra (o vigia rindo, plano 3) usa os ajustes do plano 2; os seguintes mantêm a numeração do piloto-direcao
const CRU = (f) => X.D.camera(f / 30), NOME = (f) => { const c = CRU(f); return { ...c, i: c.i < 3 ? c.i : c.i === 3 ? 2 : c.i - 1 }; };
export const shotId = (f) => 'c' + CRU(f).i;
const DOF = [3, 0.8, 5, 2, 5, 3, 4];
export const SHUTTER = H ? 0.28 : 0.5;
export const MB = (f) => (NOME(f).i === 5 ? 6 : 4);
const fx = (id, cx, cy, cz, s, key, draw, roll = 0) => s > 0.002 && placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll, draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } });
const starsFx = (p, t) => { for (let i = 0; i < 4; i++) { const a = t * 5 + i * Math.PI / 2; K.drawText(p, '★', 150 + Math.cos(a) * 95, 300 + Math.sin(a) * 26, 52, '#ffe27a', 'bold', 6); } };
const stampFx = (p, a, b, col) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.22); p.g.fillStyle = 'rgba(246,240,222,0.88)'; p.g.fillRect(-140, -70, 280, 140); p.g.strokeStyle = col; p.g.lineWidth = 10; p.g.strokeRect(-140, -70, 280, 140); K.drawText(p, a, 0, -22, 50, col, 'bold', 0); K.drawText(p, b, 0, 34, 42, col, 'bold', 0); p.g.restore(); };

export const frame = (f) => {
  const t = f / 30, s = NOME(f), cena = t < TM ? 'H' : t < TF ? 'M' : 'W', PIL = cena !== 'W', cx = cena === 'H' ? RX : HX;
  worldAt(f, { t, gate: 0, flagC: '#c9373a' });
  let L = LIGHTS[PIL ? 'day' : 'gold'];
  for (const k of ['flagB', 'flagM']) { const m = WORLD[k].userData.fl.material; m.emissive.copy(m.color); m.emissiveIntensity = PIL ? 0.42 : 0; }
  WORLD.flagM.position.x = PIL ? (s.i === 4 ? 2.2 : 0.62) : 1.6; WORLD.flagM.position.z = s.i === 3 ? -8.9 : -8.2; WORLD.flagM.scale.setScalar(s.i === 3 ? 0.92 : 1.2);
  if (PIL) L = { ...L, ...(cena === 'M' ? { sun: [-26, 24, -16] } : { sun: [24, 26, -20] }), sunI: 2.5, sunCol: '#ffe6b8', hs: '#f4f3f0', hI: 1.45, gain: L.gain * 1.06, sat: L.sat * 1.05 };
  applyLight(L, cena === 'H' ? [RX, -2] : [HX, cena === 'M' ? -4 : -2]);
  const c = X.aplicaCamera(f); if (H) andar(t);
  post.cInf = DOF[s.i] ?? 4; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = 0.2 * Math.max(0, 1 - Math.abs(f - TB * 30 - 1) / 4) * (s.i === 2) + 0.2 * Math.max(0, 1 - Math.abs(f - X.D.palavra('vitoria', 'ganhou') * 30) / 4) * (s.i === 6); post.vignette = 0.22;
  beginCards();
  if (cena === 'H') { const E = X.poe('general', f); X.poe('vigia', f); const hit = (t - TB) * 30;
    const gx = GX; X.multidao('tropa', tropa.filter((b) => (s.i === 1 || b.r < 3) && !(b.r === 0 && s.i !== 1 && (Math.abs(b.x - gx) < 0.42 || Math.abs(b.x - gx - 0.92) < 0.42))), f, { base: ['raiva', 'orgulho', 'raiva', 'raiva'], andar: () => 1 - smooth(clamp((t - TB) / 0.3)) });
    if (s.i === 0) for (const l of [0, 1]) { const k = ((t * 6 + l * Math.PI) / (2 * Math.PI)) % 1; if (k < 0.75) fx('po' + l, E.x + (l ? 0.2 : -0.2), 0.28, E.z + 0.05, 0.42, `po|${q(k / 0.75, 8)}`, (p) => poeira(p, q(k / 0.75, 8))); }
    if (hit > -14) baldeNaCabeca(E, f, hit); }
  else { X.poe('capitao', f); X.poe('contador', f); X.poe('piadista', f); X.multidao('modena', modena, f, { base: ['neutro', 'orgulho'] });
    if (cena === 'W' && s.i === 5) { const E = X.poe('general', f); X.poe('vigia', f); baldeNaCabeca(E, f, 60); }
    const kv = (t - X.D.palavra('vitoria', 'ganhou')) * 30; if (cena === 'W' && kv > -1) { const k = backOut(clamp((kv + 1) / 8)); fx('vit', HX + 0.2, 4.72, -8.3, 0.95 * k, `vt|${q(k, 8)}`, (p) => stampFx(p, 'VITÓRIA', 'DE MODENA', '#2f4a8a'), 0.04 * Math.sin(t * 3)); } }
  endCards();
  if (PIL) luzCinema(f, { sol: L.sun, clima: 'dia', nuvens: 0.6, centro: [cx, 0, 0] });
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};
/** o balde cai, bate e fica preso à cabeça: depois da batida ele só se move com ela */
const baldeNaCabeca = (E, f, hit) => { const T0 = X.topo(E, GENB, 0.13), kp = smooth(clamp(hit / 5)), y = hit < 0 ? cair(f, TB * 30 - 13, TB * 30, T0.p[1] + 3.4, T0.p[1]) : T0.p[1] + 0.06 * Math.max(0, Math.sin(Math.PI * clamp(hit / 8))), x = hit < 0 ? E.x : lerp(E.x, T0.p[0], kp), z = E.z + 0.1;
  if (hit < 0) fx('ra', E.x, y + 0.35, z, 0.5, `ra|${q(-hit / 14, 6)}`, (p) => rastro(p, 0.25, 90));
  const gr = hit < 0 ? 0.5 * (-hit / 13) : T0.roll * kp + 0.3 * Math.exp(-hit / 7) * Math.sin(hit * 0.9); fx('bk', x + 0.33 * Math.sin(gr), y, z, 0.44, 'bk', (p) => balde(p), gr);   // o cartão gira pela base: compensa para o balde girar no próprio fundo
  if (hit >= 0 && hit < 12) { fx('ch', E.x, 1.95, E.z - 0.25, 1.35, `ch|${q(hit / 12, 12)}`, (p) => destaque(p, hit / 12, '#ffe27a')); fx('an', E.x, 0.42, E.z + 0.2, 0.75, `an|${q(hit / 12, 12)}`, (p) => choque(p, hit / 12)); }
  if (hit >= 5) fx('stars', x, y + 0.4, z + 0.05, 0.5 * spring(seg(hit, 5, 14), 8, 4), `sr|${q(f / 30, 10)}`, (p) => starsFx(p, q(f / 30, 10))); };
