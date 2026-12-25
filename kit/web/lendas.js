// lendas.js (opt-in) — ELENCO E OBJETOS das lendas da roça, no mesmo traço do canal. Tudo é função pura dos parâmetros (serve de chave de cache).
// encapuzado, maoPedinte, vela, osso (3D em roca.js), lobo, xaleSolto, bocaDormindo, olhosNaMoita, folhas.
// Desenhos 600×1000 (pé em y=975): encapuzado, lobo, bocaDormindo. Desenhos 300×500 (use com o fx() do episódio): os outros.
import * as K from './toon.js';
const INK = K.INK, r1 = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }, L = (a, b, k) => a + (b - a) * k;
/** curva fechada (Catmull–Rom) por uma lista de pontos */
export const suave = (P, n = 7, fechada = true) => { const o = [], N = P.length, at = (i) => (fechada ? P[(i + N) % N] : P[Math.max(0, Math.min(N - 1, i))]); for (let i = 0; i < (fechada ? N : N - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((e) => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t2 + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t3))); } } if (!fechada) o.push(P[N - 1]); return o; };
const linGrad = (p, x0, y0, x1, y1, st) => { const g = p.g.createLinearGradient(x0, y0, x1, y1); st.forEach(([u, c]) => g.addColorStop(u, c)); return g; };
const radGrad = (p, x, y, r, st) => { const g = p.g.createRadialGradient(x, y, 0, x, y, r); st.forEach(([u, c]) => g.addColorStop(u, c)); return g; };
const PALIDA = '#c9c2ae';

/** chama de vela: (x, y) = pé do pavio; fase = inclinação em voltas (0..1) */
export const chama = (p, x, y, s = 1, fase = 0) => { const a = Math.sin(fase * 6.2832) * 9 * s, h = (62 + 6 * Math.sin(fase * 12.566)) * s;
  const gota = (k, dy) => suave([[x + a * k, y - h * k + dy], [x + 15 * s * k + a * .4, y - h * .42 * k + dy], [x + 13 * s * k, y - 8 * s * k + dy], [x, y + 4 * s + dy], [x - 13 * s * k, y - 8 * s * k + dy], [x - 15 * s * k + a * .4, y - h * .42 * k + dy]], 6);
  p.poly(gota(1, 0), '#ff9a34', 5 * s); p.poly(gota(.7, -2 * s), '#ffd95a', 0); p.poly(gota(.38, -4 * s), '#fffbe0', 0); };
export const PAVIO = (vy) => vy - 104;   // altura da chama no encapuzado, a partir da mão

/**
 * encapuzado(p, { giro, lado, fase, vela, mao, olhos, dono, fita, onda, cor, curva })
 * giro 0 = olhando para o lado `lado` (-1 esquerda, 1 direita); 1 = de frente para nós. Dentro do capuz não há nada.
 * costas 1 = visto por trás (só o pano: use no ombro da câmera)
 * vela 0/1; mao = [x, y] onde fica a mão da vela (padrão no peito); dono = rosto dela dentro do capuz (Maricota); onda = barra da túnica
 */
export const encapuzado = (p, { giro = 0, lado = 1, fase = 0, vela = 1, mao = null, olhos = 0, dono = null, onda = 0, cor = '#4b3f58', curva = 0, aberta = 0, costas = 0 } = {}) => {
  const esc = K.shade(cor, .46), cl = K.mix(cor, '#a99cc4', .5), [mx, my] = mao || [300 + lado * 26 * (1 - giro), 590], quente = vela ? 1 : 0;
  p.rot = curva ? [curva * Math.PI / 180, 300, 960] : null;
  const barra = []; for (let i = 0; i <= 12; i++) barra.push([478 - i * 29.6, 958 + 13 * Math.sin(i * 1.5 + onda * 6.2832) + (i % 2 ? 8 : 0)]);
  const tun = [...suave([[214, 372], [168, 500], [146, 720], [122, 958]].reverse(), 6, false), ...suave([[386, 372], [432, 500], [454, 720], [478, 958]], 6, false), ...barra];
  p.poly(tun, linGrad(p, 130, 0, 480, 0, [[0, esc], [.22, cor], [.55, K.mix(cor, cl, .25)], [1, esc]]), 11);
  p.clip(tun, () => { for (const [x0, x1, w] of [[214, 176, 7], [258, 240, 5], [342, 362, 5], [388, 424, 7], [300, 300, 4]]) p.stroke(suave([[x0, 440], [(x0 + x1) / 2 - 4, 700], [x1, 960]], 8, false), w, esc);
    p.g.fillStyle = linGrad(p, 0, 700, 0, 980, [[0, 'rgba(10,8,24,0)'], [1, 'rgba(10,8,24,.62)']]); p.g.fillRect(60, 380, 480, 620);
    if (quente) { p.g.fillStyle = radGrad(p, mx, my - 80, 250, [[0, 'rgba(255,184,92,.62)'], [.5, 'rgba(255,140,60,.24)'], [1, 'rgba(255,120,40,0)']]); p.g.fillRect(0, 300, 600, 500); } });
  // mangas largas: a do lado da vela vai até a mão
  const manga = (s, X, Y) => { const ox = 300 + s * 84, d = Math.atan2(Y - 440, X - ox), n = [-Math.sin(d), Math.cos(d)], boca = 46, q = suave([[ox - s * 6, 396], [L(ox, X, .55) - n[0] * 26, L(440, Y, .55) - n[1] * 26], [X - n[0] * 26, Y - n[1] * 26], [X + n[0] * boca, Y + n[1] * boca], [L(ox, X, .5) + n[0] * 62, L(440, Y, .5) + n[1] * 62], [ox + s * 20, 520]], 7);
    p.poly(q, linGrad(p, ox, 0, X, 0, [[0, cor], [1, K.mix(cor, quente ? '#d08a4a' : cl, .34)]]), 9); p.ell(X + n[0] * 9, Y + n[1] * 9, 13, 36, '#120c1a', 6, 0, 360, d * 180 / Math.PI); };
  if (!costas) {
  const ladoV = mao ? (mx < 300 ? -1 : 1) : lado; if (!mao) manga(-ladoV, mx - ladoV * 16, my + 26); manga(ladoV, mx, my + 12);
  if (vela) { p.poly([[mx - 12, my + 34], [mx - 12, my - 84], [mx + 12, my - 84], [mx + 12, my + 34]], linGrad(p, mx - 12, 0, mx + 12, 0, [[0, '#fff6dc'], [1, '#d9c08c']]), 6); p.poly(suave([[mx - 12, my - 84], [mx - 15, my - 56], [mx - 8, my - 40], [mx - 5, my - 82]], 5), '#fff6dc', 4); p.stroke([[mx, my - 84], [mx, my - 100]], 5); chama(p, mx, my - 98, 1, fase); }
  if (aberta) for (let i = 0; i < 4; i++) p.line([[mx, my + 14], [mx + ladoV * (30 + 9 * (i % 2)), my - 8 + i * 13]], PALIDA, 11);
  p.ell(mx, my + 12, 19, 16, PALIDA, 6); if (!aberta) for (let i = 0; i < 3; i++) p.stroke([[mx - 13, my + 5 + i * 8], [mx + 11, my + 6 + i * 8]], 3); }
  // capuz
  const fx = 300 + lado * (1 - giro) * 58, S = lado * (1 - giro) * 20;
  const cap = suave([[300 - S * 1.4, 84], [372 - S, 104], [424 - S * .4, 184], [440, 300], [424, 392], [366, 436], [300, 446], [234, 436], [176, 392], [160, 300], [176 - S * .4, 184], [228 - S, 104]], 6);
  p.poly(cap, linGrad(p, 160, 90, 440, 440, [[0, cl], [.35, cor], [1, esc]]), 11);
  if (costas) { p.stroke(suave([[300, 96], [306, 250], [298, 438]], 8, false), 6, esc); for (const s of [-1, 1]) p.stroke(suave([[300 + s * 60, 130], [300 + s * 96, 280], [300 + s * 70, 430]], 8, false), 5, esc); p.rot = null; return; }
  const rx = 62 + 24 * giro, vz = suave([[fx, 146], [fx + rx * .78, 186], [fx + rx, 272], [fx + rx * .74, 356], [fx, 392], [fx - rx * .74, 356], [fx - rx, 272], [fx - rx * .78, 186]], 6);
  p.poly(suave([[fx, 128], [fx + rx * .98, 174], [fx + rx * 1.24, 272], [fx + rx * .94, 374], [fx, 414], [fx - rx * .94, 374], [fx - rx * 1.24, 272], [fx - rx * .98, 174]], 6), K.mix(cor, quente ? '#c98a5a' : cl, .42), 6);
  p.poly(vz, '#07050d', 7);
  p.clip(vz, () => { if (quente) { p.g.fillStyle = radGrad(p, fx, 430, 120, [[0, 'rgba(255,150,70,.42)'], [1, 'rgba(255,120,40,0)']]); p.g.fillRect(0, 280, 600, 160); }
    if (dono) { p.ell(fx, 292, 66, 88, dono.pele, 5); p.poly(suave([[fx - 84, 250], [fx - 40, 190], [fx, 178], [fx + 40, 190], [fx + 84, 250], [fx + 60, 120], [fx - 60, 120]], 6), dono.lenco, 5);
      for (const s of [-1, 1]) { p.ell(fx + s * 25, 278, 19, 23, '#ffffff', 5); p.ell(fx + s * 25 + 9 * (dono.olha || 0), 280, 8.5, 9.5, INK, 0); } p.ell(fx, 338, 9, 5, '#5a1e28', 4); p.g.fillStyle = 'rgba(10,8,30,.34)'; p.g.fillRect(fx - 90, 120, 180, 300); }
    if (olhos > 0) for (const s of [-1, 1]) { p.g.fillStyle = radGrad(p, fx + s * 27, 268, 26, [[0, `rgba(210,240,255,${.95 * olhos})`], [.3, `rgba(150,205,255,${.7 * olhos})`], [1, 'rgba(120,180,255,0)']]); p.g.fillRect(fx + s * 27 - 28, 238, 56, 60); } });
  p.rot = null; };

/** mão que chega pelo parapeito, palma para cima. fecha 0..1 = dedos chamando */
export const maoPedinte = (p, { fecha = 0, cor = '#4b3f58', vela = 0, fase = 0 } = {}) => { const esc = K.shade(cor, .46);
  p.poly(suave([[118, 16], [182, 16], [238, 84], [262, 196], [150, 214], [38, 196], [62, 84]], 6), linGrad(p, 40, 0, 260, 0, [[0, esc], [.45, cor], [1, esc]]), 9); for (const [a, b] of [[122, 84], [150, 150], [178, 218]]) p.stroke([[a, 40], [b, 190]], 5, esc);
  p.ell(150, 200, 108, 30, '#0c0814', 8); p.poly(suave([[112, 200], [188, 200], [204, 262], [190, 306], [150, 316], [110, 306], [98, 262]], 6), PALIDA, 8);
  for (let i = 0; i < 4; i++) { const x0 = 112 + 25 * i, x1 = 88 + 42 * i, y1 = L(404, 344, fecha) + (i === 0 || i === 3 ? -16 : 6), xm = L(x0, x1, .55); p.line([[x0, 296], [xm, L(352, 360, fecha)], [L(x1, x0, fecha * .6), y1]], PALIDA, 19); p.stroke([[L(x1, x0, fecha * .6) - 5, y1 - 2], [L(x1, x0, fecha * .6) + 5, y1 + 2]], 4, '#8a8270'); }
  p.line([[106, 256], [70, 286], [58, 322 - 20 * fecha]], PALIDA, 19); for (const q of [[[124, 262], [150, 276], [178, 266]], [[128, 284], [156, 292], [180, 286]]]) p.stroke(suave(q, 5, false), 4, '#8a8270');
  if (vela) { p.poly([[138, 300], [138, 130], [162, 130], [162, 300]], '#fff0cc', 6); p.stroke([[150, 130], [150, 114]], 5); chama(p, 150, 116, 1, fase); } };

/** vela sozinha, em pé. acesa 0/1; fumo 0..1 = fio de fumaça depois de apagar */
export const vela = (p, { acesa = 1, fase = 0, fumo = 0, alto = 130 } = {}) => { p.ell(150, 432, 52, 14, '#8a6a34', 6); p.poly([[136, 430], [136, 430 - alto], [164, 430 - alto], [164, 430]], linGrad(p, 136, 0, 164, 0, [[0, '#fff6dc'], [1, '#d9c08c']]), 6); p.poly(suave([[136, 430 - alto], [132, 466 - alto], [141, 484 - alto], [146, 432 - alto]], 5), '#fff6dc', 4);
  p.stroke([[150, 430 - alto], [150, 414 - alto]], 5); if (acesa) chama(p, 150, 416 - alto, 1.1, fase); if (fumo > 0) { const q = []; for (let i = 0; i <= 10; i++) q.push([150 + 16 * Math.sin(i * .9 + fase * 6.28) * i / 10, 408 - alto - i * 22 * fumo]); p.stroke(q, 7, `rgba(214,222,240,${.7 * (1 - fumo * .7)})`); } };

// ---------------- lobisomem ----------------
const pelo = (cx, cy, rx, ry, n, amp, sem) => { const o = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.2832, k = i % 2 ? 1 : 1 + amp * (.55 + .9 * r1(i, sem)); o.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } return o; };
/**
 * lobo(p, { boca 0..1, maos: [[x,y],[x,y]], xale 0..1, calca, olhar -1..1, bafo, salto, ergue }) — de frente, curvado. A calça rasgada é a mesma do marido: pista.
 */
export const lobo = (p, { boca = .3, maos = [[130, 760], [470, 760]], xale = 0, calca = '#4f6a94', olhar = 0, salto = 0, uivo = 0, t = 0, sombra = 0 } = {}) => {
  const PEL = sombra ? '#120e1c' : '#54424a', ESC = sombra ? '#0c0914' : '#33262f', CLA = sombra ? '#1a1526' : '#8a6f68', FU = sombra ? '#120e1c' : '#3f3038', ow = 10;
  // pernas
  for (const s of [-1, 1]) { const px = 300 + s * (96 + 40 * salto), py = 958 - 70 * salto * (s > 0 ? 1 : .5); p.line(suave([[300 + s * 62, 690], [300 + s * (122 + 20 * salto), 790], [300 + s * 74, 870], [px, py]], 6, false), FU, 48); p.ell(px + s * 10, py, 46, 19, FU, 8); for (let i = -1; i <= 1; i++) p.poly([[px + s * 10 + i * 24 - 7, py + 4], [px + s * 10 + i * 24 + 7, py + 4], [px + s * 14 + i * 26, py + 25]], '#efe6cf', 4); }
  // calça rasgada
  const cal = [[196, 640], [404, 640], [432, 770], [404, 806], [386, 776], [362, 824], [340, 770], [300, 716], [262, 772], [238, 822], [216, 776], [194, 808], [168, 770]]; p.poly(cal, sombra ? '#15121f' : calca, ow); if (!sombra) p.clip(cal, () => { for (let i = 0; i < 9; i++) p.stroke([[186 + i * 28, 630], [180 + i * 30, 840]], 5, K.shade(calca, .7)); p.poly([[352, 690], [396, 684], [400, 734], [356, 738]], '#a8743a', 5); });
  p.stroke([[206, 652], [394, 652]], 13, sombra ? '#0c0914' : '#5a3a22');
  // tronco
  const tr = pelo(300, 540, 152, 142, 26, .10, 3); p.poly(tr, radGrad(p, 280, 480, 260, [[0, K.mix(PEL, CLA, .35)], [.6, PEL], [1, ESC]]), ow); p.poly(pelo(300, 560, 82, 96, 16, .13, 5), CLA, 0);
  // braços
  for (const [i, s] of [[0, -1], [1, 1]]) { const [hx, hy] = maos[i], ox = 300 + s * 118, oy = 470, ex = L(ox, hx, .5) + s * 44, ey = L(oy, hy, .5) + 10; p.line(suave([[ox, oy], [ex, ey], [hx, hy]], 8, false), PEL, 56); for (let k = 1; k < 6; k++) { const x = L(ox, hx, k / 6) + s * 44 * Math.sin(k / 6 * 3.14), y = L(oy, hy, k / 6) + 10; p.stroke([[x + s * 20, y - 12], [x + s * 38, y + 10]], 8, ESC); }
    p.ell(hx, hy, 38, 34, PEL, 9); const d = Math.atan2(hy - ey, hx - ex); for (let k = -1.5; k <= 1.5; k++) { const a = d + k * .42, bx = hx + Math.cos(a) * 30, by = hy + Math.sin(a) * 30, n = [-Math.sin(a) * 9, Math.cos(a) * 9]; p.poly([[bx + n[0], by + n[1]], [bx - n[0], by - n[1]], [bx + Math.cos(a) * 42, by + Math.sin(a) * 42]], '#f4ead2', 5); } }
  // cabeça
  const cy = 300 - 24 * uivo, B = 26 + 118 * boca; p.rot = [(-14 * uivo + 5 * olhar) * Math.PI / 180, 300, 420];
  for (const s of [-1, 1]) { p.poly([[300 + s * 52, cy - 70], [300 + s * 126, cy - 196], [300 + s * 132, cy - 30]], PEL, ow); p.poly([[300 + s * 74, cy - 78], [300 + s * 114, cy - 156], [300 + s * 116, cy - 52]], sombra ? '#1d1626' : '#a86a68', 0); }
  p.poly(pelo(300, cy, 134, 112, 24, .15, 8), radGrad(p, 270, cy - 40, 190, [[0, K.mix(PEL, CLA, .3)], [.6, PEL], [1, ESC]]), ow);
  // queixo + goela + dentes
  const my = cy + 58; p.poly(suave([[300 - 78, my + 2], [300 - 70, my + B * .7], [300 - 30, my + B + 22], [300 + 30, my + B + 22], [300 + 70, my + B * .7], [300 + 78, my + 2]], 6), PEL, ow); const gl = suave([[300 - 64, my], [300 - 54, my + B * .66], [300 - 22, my + B], [300 + 22, my + B], [300 + 54, my + B * .66], [300 + 64, my]], 6); p.poly(gl, '#5a0f1c', 6);
  p.clip(gl, () => { p.ell(300, my + B * .86, 38, 16 + 26 * boca, '#e0566a', 5); }); const dente = (x, y, w, h) => p.poly([[x - w, y], [x + w, y], [x, y + h]], '#fff8e4', 4);
  for (const x of [-44, 44]) dente(300 + x, my + 2, 11, 24 + 32 * boca); for (const x of [-22, 0, 22]) dente(300 + x, my + 2, 8, 12 + 10 * boca); for (const x of [-34, 34]) dente(300 + x * .9, my + B * .84, 9, -(18 + 24 * boca)); for (const x of [-12, 12]) dente(300 + x, my + B * .97, 7, -(9 + 9 * boca));
  // focinho
  p.poly(suave([[300 - 92, my + 6], [300 - 74, cy + 8], [300 - 36, cy - 26], [300 + 36, cy - 26], [300 + 74, cy + 8], [300 + 92, my + 6], [300 + 40, my - 4], [300, my + 12], [300 - 40, my - 4]], 6), K.mix(PEL, CLA, sombra ? 0 : .7), 8); p.poly(suave([[300 - 32, cy - 14], [300 + 32, cy - 14], [300 + 14, cy + 20], [300 - 14, cy + 20]], 5), '#140e18', 5); if (!sombra) p.ell(300 - 10, cy - 4, 9, 5, 'rgba(255,255,255,.55)', 0); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.stroke([[300 + s * 40, cy - 14 + i * 9], [300 + s * 60, cy - 24 + i * 10]], 4, ESC);
  // olhos em brasa
  for (const s of [-1, 1]) { const x = 300 + s * 62, y = cy - 44, q = suave([[x - s * 34, y + 14], [x - s * 4, y - 16], [x + s * 36, y - 14], [x + s * 14, y + 16]], 6); p.poly(q, '#ffd23a', 7); p.clip(q, () => { p.g.fillStyle = radGrad(p, x, y, 34, [[0, '#fff6b0'], [.6, '#ffc92e'], [1, '#e0701a']]); p.g.fillRect(x - 50, y - 40, 100, 80); p.ell(x + 11 * olhar, y, 6, 17, '#120c14', 0); }); p.poly([[x - s * 46, y + 6], [x + s * 44, y - 40], [x + s * 48, y - 22], [x - s * 32, y + 16]], ESC, 5); }
  if (xale > 0) { const o = (k) => 10 * Math.sin(t * 7 + k), q = suave([[236, my + 12], [300, my + 24], [366, my + 10], [404 + o(1), my + 110], [448 + o(2), my + 250 * xale + 60], [372 + o(3), my + 300 * xale + 70], [300 + o(4), my + 250 * xale + 60], [214 + o(5), my + 310 * xale + 70], [160 + o(6), my + 240 * xale + 50], [206 + o(7), my + 110]], 6); for (let i = 0; i < 12; i++) { const a = q[Math.floor(q.length * (.36 + .4 * i / 12))]; p.stroke([a, [a[0] + 4, a[1] + 30]], 6, '#8a1a20'); } p.poly(q, linGrad(p, 150, my, 450, my + 300, [[0, '#ee3b3e'], [.55, '#cc2230'], [1, '#8a1424']]), 9); p.clip(q, () => { for (let i = 0; i < 5; i++) p.stroke([[150, my + 80 + i * 62], [300, my + 116 + i * 62], [460, my + 76 + i * 62]], 6, i % 2 ? '#8a1424' : '#ff8a70'); });
    for (const x of [-44, 44]) dente(300 + x, my + 2, 11, 40); for (const x of [-22, 0, 22]) dente(300 + x, my + 2, 8, 16); }
  p.rot = null; };
/** só os olhos na escuridão; abre 0..1 */
export const olhosNaMoita = (p, { abre = 1, olhar = 0 } = {}) => { if (abre <= .04) return; for (const s of [-1, 1]) { const x = 150 + s * 46, y = 300, q = suave([[x - s * 34, y + 12 * abre], [x - s * 4, y - 17 * abre], [x + s * 36, y - 15 * abre], [x + s * 14, y + 17 * abre]], 6); p.poly(q, '#ffcf34', 7); p.clip(q, () => p.ell(x + 10 * olhar, y, 6, 17, '#120c14', 0)); } };

/** xale solto no ar: onda em voltas; w 0..1 = aberto */
export const xaleSolto = (p, { onda = 0, rasgo = 0 } = {}) => { const o = (k, a = 16) => a * Math.sin(onda * 6.2832 + k), cima = [], baixo = []; for (let i = 0; i <= 8; i++) { cima.push([18 + i * 33, 176 + o(i * .9)]); baixo.push([276 - i * 32, 372 + o((8 - i) * .9 + .7, 22) - 70 * Math.abs(i / 4 - 1) + (rasgo && i > 5 ? -60 - 20 * (i % 2) : 0)]); }
  for (let i = 0; i <= 16; i++) { const a = suave(baixo, 2, false)[i]; if (a) p.stroke([a, [a[0] + o(i, 5), a[1] + 26]], 6, '#8a1424'); } const q = [...suave(cima, 5, false), ...suave(baixo, 5, false)]; p.poly(q, linGrad(p, 20, 170, 280, 380, [[0, '#f04244'], [.5, '#cc2230'], [1, '#8a1424']]), 9); p.clip(q, () => { for (let k = 0; k < 4; k++) { const l = cima.map(([x, y], i) => [x, y + 34 + k * 40 + o(i * .9, 4)]); p.stroke(suave(l, 5, false), 6, k % 2 ? '#8a1424' : '#ff8a70'); } }); };

/** rosto enorme de quem dorme de boca aberta. boca 0..1 (respira), fiapo 0..1, olho 0..1 = o olho direito abre, amarelo */
export const bocaDormindo = (p, { boca = .8, fiapo = 0, olho = 0, bal = 0, pele = '#d9a47c', cabelo = '#2b1d18' } = {}) => { const esc = K.shade(pele, .72), g = p.g, RY = 96 + 92 * boca, C = 640 + (RY - 110) * .62, RX = 168;
  p.poly(suave([[300, 40], [470, 80], [560, 250], [566, 560], [500, 850], [300, 960], [100, 850], [34, 560], [40, 250], [130, 80]], 8), radGrad(p, 250, 330, 640, [[0, K.mix(pele, '#ffe2c0', .35)], [.55, pele], [1, esc]]), 13);
  p.poly(suave([[60, 250], [90, 120], [200, 36], [300, 24], [410, 36], [514, 124], [544, 256], [470, 170], [380, 150], [310, 176], [240, 148], [140, 176]], 7), cabelo, 11);
  for (const s of [-1, 1]) { const x = 300 + s * 118, ab = s > 0 ? olho : 0; p.poly(suave([[x - 74, 246 - 6 * ab], [x, 214 - 18 * ab], [x + 74, 246 - 6 * ab], [x, 232 - 14 * ab]], 6), cabelo, 6); if (ab > .06) { const q = suave([[x - 60, 312], [x, 312 - 46 * ab], [x + 60, 312], [x, 312 + 36 * ab]], 8); p.poly(q, '#fff3c0', 9); p.clip(q, () => { p.ell(x - 8, 308, 32, 34, '#ffc21e', 5); p.ell(x - 8, 308, 7, 26, '#120c14', 0); p.ell(x - 18, 296, 7, 8, '#ffffff', 0); }); } else { p.stroke(suave([[x - 56, 304], [x, 330], [x + 56, 304]], 8, false), 12); for (const k of [-34, 0, 34]) p.stroke([[x + k, 324 - Math.abs(k) * .3], [x + k * 1.16, 344 - Math.abs(k) * .3]], 7); } }
  p.poly(suave([[262, 300], [240, 384], [226, 424], [262, 446], [300, 438], [338, 446], [374, 424], [360, 384], [338, 300]], 7), K.mix(pele, '#e8785a', .18), 0); p.stroke(suave([[232, 398], [226, 432], [262, 448], [300, 438], [338, 448], [374, 432], [368, 398]], 7, false), 10); for (const s of [-1, 1]) p.ell(300 + s * 34, 432, 13, 7, '#4a2420', 0);
  // boca
  const b = suave([[300 - RX, C - 10], [300 - RX * .7, C - RY * .8], [300, C - RY * .86], [300 + RX * .7, C - RY * .8], [300 + RX, C - 10], [300 + RX * .74, C + RY * .74], [300, C + RY], [300 - RX * .74, C + RY * .74]], 9); p.poly(b.map(([x, y]) => [300 + (x - 300) * 1.13, C + (y - C) * 1.14]), '#b8604e', 9); p.poly(b, '#3a0a14', 9);
  p.clip(b, () => { g.fillStyle = radGrad(p, 300, C + 10, 170, [[0, '#14040a'], [.7, 'rgba(20,4,10,.4)'], [1, 'rgba(20,4,10,0)']]); g.fillRect(100, 440, 400, 420); p.ell(300, C + RY * .98, 112, 62, '#d9566a', 8); p.stroke([[300, C + RY * .5], [300, C + RY]], 6, '#a83a50');
    const y0 = C - RY * .92; for (let i = -3; i <= 3; i++) { const can = Math.abs(i) === 2, w = 21.5, x = 300 + i * 45, h = can ? 86 : 58 - Math.abs(i) * 4, cv = 14 * i * i * .6; p.poly(can ? suave([[x - w, y0 + cv], [x + w, y0 + cv], [x + w * .8, y0 + h * .55 + cv], [x, y0 + h + cv], [x - w * .8, y0 + h * .55 + cv]], 5) : suave([[x - w, y0 + cv], [x + w, y0 + cv], [x + w * .92, y0 + h * .8 + cv], [x, y0 + h + cv], [x - w * .92, y0 + h * .8 + cv]], 5), '#f6eccf', 7); }
    for (let i = -2; i <= 2; i++) p.poly(suave([[300 + i * 42 - 19, C + RY * 1.02], [300 + i * 42 + 19, C + RY * 1.02], [300 + i * 42 + 16, C + RY * .72 + 4 * i * i], [300 + i * 42 - 16, C + RY * .72 + 4 * i * i]], 5), '#eadfc0', 6); });
  if (fiapo > 0) { const y0 = C - RY * .92, x = 368, w = 10 * Math.sin(bal * 6.2832), q = [[x - 6, y0 + 40], [x + 6 + w * .3, y0 + 92], [x - 12 + w * .7, y0 + 146], [x + 10 + w, y0 + 200]]; p.stroke(suave(q, 8, false), 21, INK); p.stroke(suave(q, 8, false), 12, '#e02a34'); for (let i = 0; i < 9; i++) { const a = suave(q, 8, false)[2 + i * 2.5 | 0]; if (a) p.stroke([a, [a[0] + (i % 2 ? 17 : -17), a[1] + 8]], 4, '#ff6a60'); } for (const d of [-11, 0, 11]) p.stroke([[x + 10 + w, y0 + 198], [x + 10 + w + d, y0 + 226]], 5, '#e02a34'); p.stroke([[x - 20, y0 + 52], [x + 16, y0 + 40]], 13, '#e02a34'); }
  // bigode por cima do lábio
  p.poly(suave([[300, 470], [350, 456], [430, 474], [496, 530], [424, 514], [360, 506], [300, 496], [240, 506], [176, 514], [104, 530], [170, 474], [250, 456]], 7), cabelo, 9); };

/** folhas arrancadas do mato; k 0..1 */
export const folhas = (p, { k = 0, sem = 1 } = {}) => { for (let i = 0; i < 13; i++) { const a = r1(i, sem) * 6.2832, d = (24 + 128 * r1(i, sem + 1)) * (1 - (1 - k) ** 2), x = 150 + Math.cos(a) * d, y = 300 + Math.sin(a) * d * 1.3 + 130 * k * k, s = (15 + 9 * r1(i, sem + 2)) * (1 - .45 * k) * Math.min(1, (1 - k) / .22), b = a + k * 9 * (i % 2 ? 1 : -1), c = Math.cos(b), n = Math.sin(b); p.poly(suave([[x + c * s, y + n * s], [x - n * s * .45, y + c * s * .45], [x - c * s, y - n * s], [x + n * s * .45, y - c * s * .45]], 4), ['#5f8f46', '#3f6a3c', '#86a84a'][i % 3], 4); } };

// objetos de mão para o person(): prop: { kind: 'velaMao' | 'lampiao', side, heat: fase }
K.PROPS.velaMao = (p, h, u, ang, fase) => { p.poly([[h[0] - 5 * u, h[1] + 9 * u], [h[0] - 5 * u, h[1] - 34 * u], [h[0] + 5 * u, h[1] - 34 * u], [h[0] + 5 * u, h[1] + 9 * u]], '#fff0cc', 2.6 * u); p.stroke([[h[0], h[1] - 34 * u], [h[0], h[1] - 40 * u]], 2 * u); chama(p, h[0], h[1] - 39 * u, .42 * u, fase); };
K.PROPS.velaApagada = (p, h, u) => { p.poly([[h[0] - 5 * u, h[1] + 9 * u], [h[0] - 5 * u, h[1] - 34 * u], [h[0] + 5 * u, h[1] - 34 * u], [h[0] + 5 * u, h[1] + 9 * u]], '#fff0cc', 2.6 * u); p.stroke([[h[0], h[1] - 34 * u], [h[0], h[1] - 40 * u]], 2 * u); };
K.PROPS.lampiao = (p, h, u, ang, fase) => { const x = h[0], y = h[1] + 8 * u; p.arc(x, y + 6 * u, 12 * u, 14 * u, 180, 360, 2.6 * u, '#3a3a44'); p.poly([[x - 11 * u, y + 8 * u], [x + 11 * u, y + 8 * u], [x + 8 * u, y + 2 * u], [x - 8 * u, y + 2 * u]], '#6a5a3a', 2.4 * u); p.poly(suave([[x - 9 * u, y + 8 * u], [x + 9 * u, y + 8 * u], [x + 13 * u, y + 24 * u], [x + 9 * u, y + 40 * u], [x - 9 * u, y + 40 * u], [x - 13 * u, y + 24 * u]], 5), '#ffe08a', 2.6 * u); chama(p, x, y + 37 * u, .4 * u, fase); p.poly([[x - 13 * u, y + 40 * u], [x + 13 * u, y + 40 * u], [x + 15 * u, y + 50 * u], [x - 15 * u, y + 50 * u]], '#6a5a3a', 2.4 * u); };
K.PROPS.xicara = (p, h, u) => { const [x, y] = h; p.poly([[x - 12 * u, y - 14 * u], [x + 12 * u, y - 14 * u], [x + 9 * u, y + 6 * u], [x - 9 * u, y + 6 * u]], '#f4efe2', 2.4 * u); p.arc(x + 14 * u, y - 5 * u, 6 * u, 6 * u, -90, 90, 2.6 * u); p.band([[x - 11 * u, y - 8 * u], [x + 11 * u, y - 8 * u]], '#3a6ab0', 3 * u, 0); };
