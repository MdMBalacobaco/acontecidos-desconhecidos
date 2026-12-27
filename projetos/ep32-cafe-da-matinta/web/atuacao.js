// atuacao.js — ATUAÇÃO E CÂMERA (opt-in): troca animada de rosto, poses com antecipação, achatar/esticar, foco em objeto, enquadramentos.
// Não redesenha ninguém: usa os mesmos olhos, bocas e sobrancelhas do toonbase.js. Tudo é função pura do quadro.
import { THREE, camera, post, W, H } from './engine.js';
import { ROSTOS } from './toon.js';
import { clamp, lerp, lerp3, seg, smooth, easeOut, easeIn, rnd } from './motion.js';

// ---------- rosto ----------
/** nomes em português → rosto que já existe no elenco (ou combinação das mesmas peças) */
export const EMOCAO = { neutro: 'neutral', felicidade: 'grin', tristeza: 'sad', medo: 'medo', panico: 'amazed', surpresa: 'shock', confusao: 'confuso', desconfianca: 'suspicious', raiva: 'stern', frustracao: 'pained',
  deboche: 'malicia', empolgacao: 'eureka', desespero: 'desespero', curiosidade: 'think', alivio: 'relief', espanto: 'espanto', riso: 'laugh', tonto: 'dazed', orgulho: 'confident', cansaco: 'tired' };
Object.assign(ROSTOS, {
  medo: { eye: ['shock', 'shock'], brow: [-7, -2], mouth: 'wave', suor: true },
  confuso: { eye: ['dot', 'small'], brow: [-1, -5], mouth: 'wave' },
  desespero: { eye: ['shock', 'shock'], brow: [-8, 0], mouth: 'teeth', suor: true },
  espanto: { eye: ['shock', 'shock'], brow: [-8, -7], mouth: 'o' },
});
const face = (n) => ROSTOS[EMOCAO[n] || n] || (() => { throw new Error(`atuacao.js: rosto "${n}" não existe`); })();
/** rosto([[0,'orgulho'],[80,'curiosidade'],[103,'surpresa',3]], f) → valor para `expr`.
 *  A troca fecha a pálpebra, troca a peça no escuro e abre com a boca passando do ponto. 3º item = duração em quadros (3 = susto, 7 = normal, 14 = lento). */
export const rosto = (chaves, f) => {
  let i = 0; while (i < chaves.length - 1 && f >= chaves[i + 1][0]) i++;
  const [f0, nome, dur = 7] = chaves[i], B = face(nome); if (i === 0) return B;
  const x = (f - f0) / dur; if (x >= 1.7) return B;
  const A = face(chaves[i - 1][1]), meio = 0.4, antes = x < meio, F = antes ? A : B;
  const s = x < 1 ? easeOut(clamp(x)) * 1.18 : lerp(1.18, 1, smooth(clamp((x - 1) / 0.7)));      // sobrancelha passa do ponto e volta
  const rapido = dur <= 4;
  return { eye: F.eye, mouth: F.mouth, suor: F.suor, brow: [0, 1].map((j) => Math.round(lerp(A.brow[j], B.brow[j], s) * 2) / 2),
    lid: rapido ? 0 : x < meio * 0.5 ? 0.5 : x < meio * 1.5 ? 1 : x < meio * 2 ? 0.5 : 0,
    k: Math.round((antes ? lerp(1, 0.55, x / meio) : x < 1 ? lerp(0.55, 1.18, easeOut((x - meio) / (1 - meio))) : lerp(1.18, 1, clamp((x - 1) / 0.7))) * 10) / 10 };
};
/** piscada natural: os dois olhos com 1 quadro de diferença; às vezes dupla */
export const piscar = (f, seed) => {
  const um = (g) => { let t = Math.floor(rnd(seed, 1) * 40); for (let k = 0; t < g + 5 && k < 400; k++) { for (const o of rnd(seed, k + 77) > 0.82 ? [0, 7] : [0]) { const d = g - t - o; if (d >= 0 && d < 4) return d === 1 || d === 2 ? 1 : 0.5; } t += 22 + Math.floor(rnd(seed, k + 2) * 70); } return 0; };
  const l = um(f), r = um(f - 1); return l === r ? l : [l, r];
};

// ---------- corpo ----------
const B = (a, e, front) => ({ a, e, front });
/** poses: arms [esq, dir], tilt/headTilt em graus, legs. Somar por cima à vontade. */
export const POSE = {
  parado: { arms: [B(9, 7), B(10, 8, true)], tilt: 0, headTilt: 0, crouch: 0 },
  marcha: { arms: [B(12, 10), B(100, 30, true)], tilt: -3, headTilt: -4, crouch: 0 },
  peito: { arms: [B(28, 62), B(28, 62, true)], tilt: -5, headTilt: -6, crouch: 0 },
  apontar: { arms: [B(14, 20), B(96, 4, true)], tilt: 5, headTilt: 3, crouch: 0 },
  olharCima: { arms: [B(20, 14), B(24, 16, true)], tilt: -6, headTilt: -11, crouch: 0 },
  susto: { arms: [B(118, 40), B(124, 42, true)], tilt: -8, headTilt: -5, crouch: 0.2 },
  comemorar: { arms: [B(150, 14), B(158, 12, true)], tilt: 2, headTilt: -5, crouch: 0 },
  encolher: { arms: [B(48, 118), B(50, 120, true)], tilt: 6, headTilt: 9, crouch: 0.9 },
  tonto: { arms: [B(44, 18), B(52, 14, true)], tilt: 5, headTilt: 8, crouch: 0.35 },
  rir: { arms: [B(34, 104, true), B(34, 104, true)], tilt: 7, headTilt: -8, crouch: 0.25 },
  derrota: { arms: [B(5, 3), B(6, 4, true)], tilt: 9, headTilt: 14, crouch: 0.3 },
};
const MIST = (a, b, k) => ({ arms: a.arms.map((x, i) => ({ a: lerp(x.a, b.arms[i].a, k), e: lerp(x.e, b.arms[i].e, k), front: k > 0.5 ? b.arms[i].front : x.front })), tilt: lerp(a.tilt, b.tilt, k), headTilt: lerp(a.headTilt, b.headTilt, k), crouch: lerp(a.crouch, b.crouch, k) });
/** curva de ação: recua (antecipação), passa do ponto, assenta. x em 0..1 */
export const acao = (x, ant = 0.14, passa = 0.16) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.25 ? -ant * Math.sin(Math.PI * x / 0.25 * 0.5) : x < 0.55 ? lerp(-ant, 1 + passa, smooth((x - 0.25) / 0.3)) : 1 + passa * Math.cos((x - 0.55) / 0.45 * Math.PI * 1.5) * (1 - (x - 0.55) / 0.45));
/** corpo([[0,'marcha'],[90,'olharCima',12],[103,'susto',8]], f) → { arms, tilt, headTilt, legs } com a cabeça chegando 2 quadros depois do tronco */
export const corpo = (chaves, f) => {
  const em = (g) => { let i = 0; while (i < chaves.length - 1 && g >= chaves[i + 1][0]) i++; const P = POSE[chaves[i][1]]; if (!P) throw new Error(`atuacao.js: pose "${chaves[i][1]}" não existe`);
    if (i === 0) return P; const dur = chaves[i][2] ?? 14; return MIST(POSE[chaves[i - 1][1]], P, acao(clamp((g - chaves[i][0]) / dur))); };
  const c = em(f), h = em(f - 2), b = em(f - 1);
  return { arms: b.arms, tilt: c.tilt, headTilt: h.headTilt, legs: { crouch: clamp(c.crouch) } };
};
/** achatar/esticar no impacto (quadro f0): devolve { sx, sy } para placeCard; conserva o volume */
export const amassar = (f, f0, k = 0.2, dur = 16) => { const x = (f - f0) / dur; if (x < 0 || x > 1) return { sx: 1, sy: 1 }; const y = 1 - k * Math.exp(-4 * x) * Math.cos(x * 15); return { sx: 1 / Math.sqrt(y), sy: y }; };
/** queda com peso: altura no quadro f para cair em f1, com um quique */
export const cair = (f, f0, f1, h, chao = 0) => f < f1 ? lerp(h, chao, easeIn(seg(f, f0, f1)) * 0.5 + 0.5 * seg(f, f0, f1) ** 2) : chao + 0.05 * h * Math.max(0, Math.sin(Math.PI * seg(f, f1, f1 + 8)));

// ---------- câmera ----------
/** altura visível no alvo, em metros */
const PLANO = { extremo: 0.75, close: 1.3, busto: 1.9, medio: 2.7, inteiro: 3.7, conjunto: 6, geral: 11 };
/** enq([x,y,z], 'medio', { yaw, alt, fov, roll, dx, dy, f, ease }) → chave para camFromKeys. O alvo cai um pouco acima do centro: a legenda mora embaixo. */
export const enq = (alvo, tam, { yaw = 0, alt = 4, fov = 40, roll = 0, dx = 0, dy = 0, f = 0, ease } = {}) => {
  const h = typeof tam === 'number' ? tam : PLANO[tam]; if (!h) throw new Error(`atuacao.js: plano "${tam}" não existe (${Object.keys(PLANO).join(', ')})`);
  const d = h / 2 / Math.tan(fov * Math.PI / 360), y = yaw * Math.PI / 180, a = alt * Math.PI / 180, look = [alvo[0] + dx, alvo[1] - h * 0.07 + dy, alvo[2]];
  return { f, look, pos: [look[0] + d * Math.sin(y) * Math.cos(a), Math.max(0.15, look[1] + d * Math.sin(a)), look[2] + d * Math.cos(y) * Math.cos(a)], fov, roll, ease };
};
/** troca de foco entre dois pontos do mundo; chame depois de posicionar a câmera */
export const foco = (a, b = null, k = 0, abertura = 5) => { const p = b ? lerp3(a, b, smooth(clamp(k))) : a; post.focus = camera.position.distanceTo(new THREE.Vector3(...p)); post.cInf = abertura; };
/** quadro de conferência: onde a cabeça (y do mundo) cai na tela, em 0..1 a partir do topo */
export const naTela = (x, y, z) => { camera.updateMatrixWorld(); const v = new THREE.Vector3(x, y, z).project(camera); return { x: v.x / 2 + 0.5, y: 0.5 - v.y / 2, atras: v.z > 1 }; };

// ---------- efeitos no mesmo traço (300×500; use com o fx() do episódio). fxPuff, fxBurst, fxStars e fxRing já existem no toon.js ----------
/** risquinhos de atenção em volta de um objeto citado; k 0..1 */
export const destaque = (p, k, cor = '#fff1b8') => { const e = easeOut(clamp(k * 1.6)), some = 1 - smooth(seg(k, 0.6, 1)); if (some <= 0) return;
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + 0.15, r = 96 + 26 * e, l = 30 * some; const q = (R) => [150 + R * Math.cos(a), 300 + R * Math.sin(a)]; p.stroke([q(r), q(r + l)], 17 * some + 2, '#1a1420'); p.stroke([q(r + 1), q(r + l - 1)], 9 * some + 1, cor); } };
/** anel de choque no chão + pedrinhas; k 0..1 */
export const choque = (p, k, cor = '#f2e4c4') => { const e = easeOut(k), some = 1 - k; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = 150 + s * (30 + (24 + 20 * i) * e), y = 392 - (26 + 14 * (i % 3)) * Math.sin(Math.PI * Math.min(1, k * (1 + 0.12 * i))), r = (17 - 2 * i) * some + 1; p.ell(x, y, r, r * 0.86, cor, 4 * some + 0.5); } };
/** poeira do passo ou da derrapada, chapada e sem transparência (o cartão corta alfa); k 0..1 */
export const poeira = (p, k, cor = '#d9c8a2') => { for (let i = 0; i < 4; i++) { const r = (30 - 5 * (i % 2)) * (1 - k) ** 0.8 * (0.4 + 0.6 * Math.min(1, k * 5)); if (r > 2) p.ell(150 + (i - 1.5) * (22 + 46 * k), 396 - (10 + 12 * (i % 2)) * (0.3 + k * 2.2), r, r * 0.78, cor, 3.5 * (1 - k) + 1); } };
/** topo da cabeça de um `person` no mundo, já com inclinação e agachamento: prende chapéu, balde, estrela… */
export const topoCabeca = ({ tilt = 0, headTilt = 0, legs = {} }, { alt = 1.86, x = 0, sy = 1, s = 1 } = {}) => { const A = tilt * Math.PI / 180, Ah = (tilt + headTilt) * Math.PI / 180, l1 = 0.62, l2 = 0.62; return { x: x + s * (l1 * Math.sin(A) + l2 * Math.sin(Ah)), y: s * sy * (alt - l1 * (1 - Math.cos(A)) - l2 * (1 - Math.cos(Ah)) - 0.075 * (legs.crouch || 0)), roll: -Ah }; };
/** linhas de velocidade na direção `ang` (graus) */
export const rastro = (p, k, ang = 90, cor = 'rgba(255,255,255,0.9)') => { const a = ang * Math.PI / 180, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]]; for (let i = -2; i <= 2; i++) { const l = (70 + 40 * ((i + 5) % 2)) * (1 - k), o = i * 26; p.stroke([[150 + n[0] * o - d[0] * (40 + l), 300 + n[1] * o - d[1] * (40 + l)], [150 + n[0] * o - d[0] * 40, 300 + n[1] * o - d[1] * 40]], 7 * (1 - k) + 1, cor); } };
