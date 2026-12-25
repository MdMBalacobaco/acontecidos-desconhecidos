// paisagem.js (opt-in, Fase 3, perfil H) — cenário ILUSTRADO em camadas, com o mesmo traço de tinta dos personagens.
// Tudo é desenhado uma vez em canvas (semente fixa, nada pisca) e montado como cartões em profundidades diferentes: o paralaxe vem da câmera.
// Camadas, do fundo para a frente: nuvens · serra · cidade · colinas cultivadas · arvoredo · árvores de beira · mato e pedras.
import { THREE, camera, toon, canvasTex } from './engine.js';
const INK = '#241726', r1 = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 11.3) * 43758.5453; return x - Math.floor(x); };
const rng = (s) => { let k = 0; return (a = 1, b = null) => { const v = r1(++k, s); return b === null ? v * a : a + (b - a) * v; }; };
const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const mescla = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const bola = (g, x, y, rx, ry = rx, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 6.2832); g.fill(); };
const pol = (g, pts, f, lw = 0, ink = INK) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } if (lw) { g.lineWidth = lw; g.lineJoin = 'round'; g.strokeStyle = ink; g.stroke(); } };

/** copa: massas agrupadas em 4 tons, traço só por fora e nas dobras. luz = -1 (esquerda) ou 1 (direita) */
const copa = (g, bolas, cor, { ink = INK, lw = 5, luz = 1, sem = 1 } = {}) => {
  const R = rng(sem), [esc, som, lz, br] = [mescla(cor, '#1c2a5a', .50), mescla(cor, '#22386a', .26), mescla(cor, '#ffe88a', .24), mescla(cor, '#fff2a0', .50)];
  // contorno recortado em folhas
  g.fillStyle = ink; for (const [x, y, r] of bolas) { bola(g, x, y, r + lw, r * .92 + lw); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28 + R(); bola(g, x + Math.cos(a) * r, y + Math.sin(a) * r * .92, r * .13 + lw); } }
  g.fillStyle = esc; for (const [x, y, r] of bolas) { bola(g, x, y, r, r * .92); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28 + R(); bola(g, x + Math.cos(a) * r, y + Math.sin(a) * r * .92, r * .13); } }
  for (const [x, y, r] of [...bolas].sort((a, b) => a[1] - b[1])) {
    for (const [c, k, d] of [[som, .90, .10], [cor, .74, .22], [lz, .50, .38], [br, .26, .52]]) { g.fillStyle = c; const X = x + luz * r * d, Y = y - r * d * 1.05; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + R(); bola(g, X + Math.cos(a) * r * k * .55, Y + Math.sin(a) * r * k * .45, r * k * (.34 + R(.16))); } bola(g, X, Y, r * k * .7, r * k * .6); }
    g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = R(6.28), q = R(.85) * r, X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q * .85, t = r * .07; g.strokeStyle = i % 3 ? mescla(esc, ink, .35) : br; g.lineWidth = Math.max(1.5, lw * .45); g.beginPath(); g.moveTo(X - t, Y); g.quadraticCurveTo(X, Y - t * 1.3, X + t, Y); g.stroke(); } } };
const tronco = (g, x, y, w, h, { ink = INK, lw = 5, luz = 1, galhos = true, cor = '#7a5638' } = {}) => {
  const p = [[x - w * .85, y], [x - w * .45, y - h * .3], [x - w * .38, y - h], [x + w * .38, y - h], [x + w * .45, y - h * .3], [x + w * .9, y], [x + w * .3, y - w * .15], [x - w * .3, y - w * .1]]; pol(g, p, cor, lw * 1.6, ink); pol(g, p, cor);
  g.save(); g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.clip(); g.fillStyle = mescla(cor, '#22204a', .42); g.fillRect(luz > 0 ? x - w : x + w * .08, y - h, w * .92, h); g.fillStyle = mescla(cor, '#ffe0a0', .4); g.fillRect(luz > 0 ? x + w * .24 : x - w * .36, y - h, w * .12, h * .9); g.restore();
  if (galhos) { g.strokeStyle = ink; g.lineCap = 'round'; for (const s of [-1, 1]) { g.lineWidth = w * .5; g.beginPath(); g.moveTo(x, y - h * .72); g.quadraticCurveTo(x + s * w * .8, y - h * .95, x + s * w * 1.7, y - h * 1.25); g.stroke(); } } };
/** espécies que existem na planície do Pó. Canvas 512x768, pé em y=752 */
export const ESPECIES = {
  carvalho: (g, o) => { tronco(g, 256, 752, 46, 330, o); copa(g, [[150, 330, 92], [366, 340, 88], [256, 380, 96], [196, 212, 98], [326, 218, 96], [256, 138, 88]], '#4f8f46', o); },
  pinheiro: (g, o) => { tronco(g, 262, 752, 28, 520, o); copa(g, [[108, 262, 66], [192, 222, 80], [282, 200, 88], [370, 226, 78], [430, 268, 58], [262, 268, 70]], '#3f7f4c', o); },   // pinheiro-manso
  cipreste: (g, o) => { tronco(g, 256, 752, 20, 80, { ...o, galhos: false }); copa(g, [[256, 640, 62], [252, 556, 70], [260, 466, 68], [254, 376, 60], [258, 292, 50], [255, 216, 38], [257, 150, 26], [256, 96, 15]], '#2f6b48', o); },
  choupo: (g, o) => { tronco(g, 256, 752, 26, 200, { ...o, galhos: false }); copa(g, [[222, 560, 74], [296, 540, 76], [214, 430, 76], [300, 414, 78], [254, 306, 80], [250, 206, 62], [258, 130, 42]], '#6fa64a', o); },
  moita: (g, o) => { copa(g, [[110, 690, 60], [200, 650, 82], [310, 640, 88], [410, 684, 64], [256, 706, 60]], '#5c9a48', o); },
};

/** colinas com lavoura, sebes e ciprestes miúdos */
const colinas = (g, W, H, y0, amp, cor, sem, { ink, lw = 4, luz = 1, campos = true } = {}) => { const R = rng(sem), f = (x) => y0 - amp * (.55 * Math.sin(x / W * 7.1 + sem) + .3 * Math.sin(x / W * 15.7 + sem * 2) + .15 * Math.sin(x / W * 31 + sem));
  const p = []; for (let x = 0; x <= W; x += 6) p.push([x, f(x)]); const forma = [...p, [W, H], [0, H]]; g.save(); g.beginPath(); forma.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.clip();
  const gr = g.createLinearGradient(0, y0 - amp, 0, H); gr.addColorStop(0, mescla(cor, '#fff2a8', .30)); gr.addColorStop(.35, cor); gr.addColorStop(1, mescla(cor, '#2c4a6a', .28)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (campos) for (let i = 0; i < 11; i++) { const x = R(W), w = R(90, 210), y = f(x) + R(16, 70), h = R(18, 40), c = [mescla(cor, '#f0cf62', .62), mescla(cor, '#3d7f3c', .5), mescla(cor, '#d8b070', .55)][i % 3], q = R(-20, 20); pol(g, [[x - w / 2, y], [x + w / 2, y + q * .5], [x + w * .62, y + h + q], [x - w * .6, y + h]], c); g.strokeStyle = mescla(c, '#2c3a4a', .28); g.lineWidth = 2; for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(x - w / 2 + w * k / 8, y); g.lineTo(x - w * .6 + w * 1.22 * k / 8, y + h); g.stroke(); } }
  g.restore(); g.strokeStyle = ink; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke();
  for (let i = 0; i < 16; i++) { const x = R(W), y = f(x) + R(4, 46), s = R(.8, 1.5); if (i % 2) copa(g, [[x, y - 9 * s, 9 * s], [x + 11 * s, y - 6 * s, 7 * s], [x - 11 * s, y - 6 * s, 7 * s]], mescla(cor, '#2f6b48', .6), { ink, lw: 2, luz, sem: i }); else { g.fillStyle = ink; bola(g, x, y - 16 * s, 6 * s, 19 * s); g.fillStyle = mescla(cor, '#235a44', .72); bola(g, x, y - 16 * s, 4 * s, 17 * s); g.fillStyle = mescla(cor, '#8fc060', .5); bola(g, x + luz * 1.6 * s, y - 18 * s, 1.6 * s, 12 * s); } } };

/** cidade murada de 1300: torres-casa, igreja, casario, muralha. torres = [[x, larg, alt, tipo]] */
const cidade = (g, W, yb, sem, { torres, ink, ar, k = .3, luz = 1, tijolo = '#c4683f', pedra = '#e6d3ae', telha = '#b4492f', muralha = true }) => { const R = rng(sem), A = (c) => mescla(c, ar, k), lw = 3.5;
  const corpo = (x, y, w, h, c) => { pol(g, [[x, y], [x + w, y], [x + w, y - h], [x, y - h]], A(c), lw, ink); g.fillStyle = A(mescla(c, '#2a2358', .40)); g.fillRect(luz > 0 ? x + 2 : x + w * .62, y - h + 2, w * .38 - 2, h - 3); g.strokeStyle = A(mescla(c, '#5a2a20', .35)); g.lineWidth = 1.2; for (let i = 0; i < w * h / 420; i++) { const X = x + R(w * .1, w * .8), Y = y - R(h * .06, h * .94); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + 7, Y); g.stroke(); } };
  const ameias = (x, y, w, c) => { const n = Math.max(3, Math.round(w / 13)), q = w / (n * 2 - 1); for (let i = 0; i < n; i++) pol(g, [[x + i * 2 * q, y], [x + i * 2 * q, y - 11], [x + (i * 2 + .5) * q, y - 7], [x + (i * 2 + 1) * q, y - 11], [x + (i * 2 + 1) * q, y]], A(c), 2.4, ink); };   // merlão gibelino em rabo de andorinha
  const jan = (x, y, w = 7, h = 13) => { g.fillStyle = A('#3a2440'); g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h * .6); g.arc(x, y - h * .6, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y); g.fill(); };
  for (const [x, w, h, tipo] of torres) { const c = tipo === 'branca' ? '#f0e8d8' : tijolo; corpo(x, yb, w, h, c); if (tipo === 'branca') { for (let i = 1; i < 5; i++) pol(g, [[x - 4, yb - h * i / 5], [x + w + 4, yb - h * i / 5], [x + w + 4, yb - h * i / 5 - 6], [x - 4, yb - h * i / 5 - 6]], A('#d8ccb4'), 2, ink); for (let i = 0; i < 5; i++) jan(x + w / 2, yb - h * (i + .4) / 5, 9, 18); corpo(x + w * .14, yb - h, w * .72, 44, c); pol(g, [[x + w * .06, yb - h - 44], [x + w * .94, yb - h - 44], [x + w / 2, yb - h - 150]], A('#e8dfcc'), lw, ink); pol(g, [[x + w * .1, yb - h - 46], [x + w * (luz > 0 ? .5 : .62), yb - h - 46], [x + w / 2, yb - h - 146]], A('#b0a6b8')); }
    else { ameias(x - 3, yb - h, w + 6, c); for (let i = 0; i < h / 90; i++) jan(x + w * .55, yb - h + 34 + i * 74); } }
  const casas = []; for (let x = 10; x < W - 60;) { const w = R(44, 84); casas.push([x, w, R(52, 118)]); x += w * R(.72, 1); }
  casas.sort((a, b) => b[2] - a[2]).forEach(([x, w, h], i) => { const c = [pedra, tijolo, '#e0a860', '#d98a5a'][i % 4]; corpo(x, yb, w, h, c); const t = w * .32; pol(g, [[x - 6, yb - h], [x + w + 6, yb - h], [x + w * .5, yb - h - t]], A(telha), lw, ink); pol(g, luz > 0 ? [[x + w * .5, yb - h - t + 4], [x + w, yb - h - 3], [x + w * .5, yb - h - 3]] : [[x + w * .5, yb - h - t + 4], [x, yb - h - 3], [x + w * .5, yb - h - 3]], A('#dc7848')); for (let j = 0; j < 2; j++) jan(x + w * (.35 + .33 * j), yb - h + 26, 8, 13); });
  if (muralha) { const hm = 46; corpo(-6, yb + 14, W + 12, hm, tijolo); ameias(-4, yb + 14 - hm, W + 8, tijolo); for (let x = 90; x < W; x += 250) { corpo(x, yb + 14, 46, 84, tijolo); ameias(x - 3, yb - 70, 52, tijolo); jan(x + 24, yb - 26, 9, 18); } const px = W * .47; corpo(px, yb + 14, 74, 78, pedra); ameias(px - 3, yb - 64, 80, pedra); g.fillStyle = A('#2c1c30'); g.beginPath(); g.moveTo(px + 18, yb + 14); g.lineTo(px + 18, yb - 18); g.arc(px + 37, yb - 18, 19, Math.PI, 0); g.lineTo(px + 56, yb + 14); g.fill(); } };

const nuvem = (g, x, y, s, sem, ar) => { const R = rng(sem), b = []; for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; b.push([x + u * 190 * s, y - (1 - u * u) * 62 * s * R(.6, 1.2), (58 - 26 * u * u) * s * R(.85, 1.2)]); }
  g.save(); g.beginPath(); g.rect(0, 0, 4096, y + 16 * s); g.clip(); for (const [c, dx, dy, k] of [[mescla('#c4cde6', ar, .35), 0, 0, 1], [mescla('#e6eaf6', ar, .25), 6, -9, .88], ['#fffaf0', 12, -20, .66]]) { g.fillStyle = c; for (const [X, Y, r] of b) bola(g, X + dx * s, Y + dy * s, r * k, r * k * .92); } g.restore(); };

const cartao = (c, w, h, x, y, z, pai, { sombra = false, ry = 0, espelho = false, corte = .4 } = {}) => { const t = canvasTex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: false, alphaTest: corte, side: THREE.DoubleSide, fog: false })); m.position.set(x, y + h / 2, z); m.rotation.y = ry; if (espelho) m.scale.x = -1; m.castShadow = sombra; m.receiveShadow = false; m.userData.nd = 'card'; m.userData.pintado = true;
  if (sombra) m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: .5, map: t, side: THREE.DoubleSide }); pai.add(m); return m; };

const cacheArv = new Map();
const arvore = (tipo, luz, ar, k, sem) => { const id = [tipo, luz, ar, k, sem].join(); if (!cacheArv.has(id)) { const [c, g] = cv(512, 768); ESPECIES[tipo](g, { luz, sem, lw: 6, ink: mescla(INK, ar, k * .8) }); if (k > 0) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = k; g.fillStyle = ar; g.fillRect(0, 0, 512, 768); } cacheArv.set(id, c); } return cacheArv.get(id); };

/** estrada: pedras irregulares, sulco de roda, terra e mato na borda (recortada) */
const estrada = (sem = 4) => { const [c, g] = cv(1024, 2048), R = rng(sem), borda = (y, s) => 60 + 30 * Math.sin(y / 2048 * 6.2832 * 3 + s) + 16 * Math.sin(y / 2048 * 6.2832 * 11 + s * 2);
  g.beginPath(); for (let y = 0; y <= 2048; y += 8) g.lineTo(borda(y, 0), y); for (let y = 2048; y >= 0; y -= 8) g.lineTo(1024 - borda(y, 2), y); g.closePath(); g.save(); g.clip(); g.fillStyle = '#8a6a4c'; g.fillRect(0, 0, 1024, 2048);
  const base = ['#cdb48c', '#bfa27a', '#d8c39c', '#b4a08c', '#c9a888', '#a99a86'], NR = 22, hr = 2048 / NR; for (let l = 0; l < NR; l++) { let x = -R(90); while (x < 1024) { const w = R(74, 150), y = l * hr, sulco = Math.min(Math.abs(x + w / 2 - 330), Math.abs(x + w / 2 - 694)) < 60, cor = mescla(base[Math.floor(R(5.99))], '#7a6048', sulco ? .26 : 0), j = () => R(-5, 5), q = [[x + 6 + j(), y + 7 + j()], [x + w / 2, y + 4 + j()], [x + w - 6 + j(), y + 7 + j()], [x + w - 4 + j(), y + hr / 2], [x + w - 6 + j(), y + hr - 7 + j()], [x + w / 2, y + hr - 4 + j()], [x + 6 + j(), y + hr - 7 + j()], [x + 4 + j(), y + hr / 2]];
      const suave = (d, f) => { g.beginPath(); const m = (a, b) => [(a[0] + b[0]) / 2 + d[0], (a[1] + b[1]) / 2 + d[1]]; const s0 = m(q[7], q[0]); g.moveTo(...s0); q.forEach((a, i) => g.quadraticCurveTo(a[0] + d[0], a[1] + d[1], ...m(a, q[(i + 1) % 8]))); g.fillStyle = f; g.fill(); }; suave([0, 5], '#5a3f38'); suave([0, 0], cor); g.save(); g.clip(); suave([5, 9], mescla(cor, '#fff0c8', .22)); if (R() < .4) { g.fillStyle = mescla(cor, '#5a4a5a', .3); for (let k = 0; k < 4; k++) bola(g, x + R(w), y + R(hr), R(2, 5)); } g.restore(); if (R() < .16) { g.fillStyle = '#7d9a4c'; for (let k = 0; k < 6; k++) bola(g, x + R(-6, 10), y + R(hr), R(4, 9), R(3, 6)); } x += w; } }
  g.restore(); g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 420; i++) { const y = R(2048), e = i % 2, x = e ? 1024 - borda(y, 2) + R(-26, 8) : borda(y, 0) + R(-8, 26); g.fillStyle = ['#6f9a4c', '#86b058', '#587f42'][i % 3]; pol(g, [[x - 5, y + 8], [x + 5, y + 8], [x + R(-8, 8), y - R(12, 26)]], g.fillStyle); } return c; };

/** estandarte com cauda, brasão e debrum. Bolonha: cruz vermelha em campo branco junto à haste; Modena: cruz azul em campo ouro. */
const pano = (cidadeId) => { const [c, g] = cv(768, 480), B = cidadeId === 'bolonha', f = B ? '#c9373a' : '#e8c45a', d = B ? '#e8c45a' : '#2f4a8a', forma = [[0, 0], [768, 0], [610, 240], [768, 480], [0, 480]]; g.save(); g.beginPath(); forma.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.clip(); g.fillStyle = f; g.fillRect(0, 0, 768, 480);
  if (B) { g.fillStyle = '#f6eede'; g.fillRect(0, 0, 290, 480); g.fillStyle = '#c9373a'; g.fillRect(112, 0, 66, 480); g.fillRect(0, 207, 290, 66); g.fillStyle = '#f6eede'; g.fillRect(304, 160, 464, 160); g.fillStyle = d; g.fillRect(290, 0, 14, 480); g.fillRect(304, 154, 464, 8); g.fillRect(304, 318, 464, 8); } else { g.fillStyle = d; g.fillRect(190, 0, 78, 480); g.fillRect(0, 201, 768, 78); }
  g.restore(); pol(g, forma.map(([x, y]) => [x, y]), null, 44, d); pol(g, forma, null, 14, INK); return c; };
const bandeira = (antiga, id) => { antiga.userData.fl.visible = false; antiga.children[0].visible = false; const G = new THREE.Group(), t = canvasTex(pano(id)); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, alphaTest: .5, fog: false }), u = { uT: { value: 0 } };
  // onda presa à haste (amplitude u²) e dobras em 3 tons, calculadas da mesma onda
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); const F = 'uniform float uT; varying vec2 vF; float fase(vec2 p){ return 8.6 * p.x - uT * 5.2 + p.y * 1.5; }'; s.vertexShader = s.vertexShader.replace('void main() {', `${F}\nvoid main() {`).replace('#include <begin_vertex>', '#include <begin_vertex>\n vF = uv;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${F}\nvoid main() {`).replace('#include <opaque_fragment>', '{ float d = cos(fase(vF)) * smoothstep(0., .25, vF.x); outgoingLight *= mix(vec3(.62, .55, .74), vec3(1.), smoothstep(-.42, -.34, d)); outgoingLight *= mix(vec3(1.), vec3(1.20, 1.16, 1.02), smoothstep(.52, .60, d)); outgoingLight *= mix(vec3(.80, .76, .88), vec3(1.), smoothstep(.0, .07, vF.x)); }\n#include <opaque_fragment>'); };
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.05, 44, 10), m); p.position.set(.90, 2.52, 0); p.userData.nd = 'card'; p.castShadow = true; G.add(p);
  const mad = toon({ color: '#7a5230' }); mad.userData.tipo = 'madeira'; const h = new THREE.Mesh(new THREE.CylinderGeometry(.035, .042, 3.25, 12), mad); h.position.y = 1.62; h.castShadow = true; G.add(h); const b = new THREE.Mesh(new THREE.SphereGeometry(.075, 16, 12), toon({ color: '#e8c45a' })); b.position.y = 3.28; G.add(b); const l = new THREE.Mesh(new THREE.ConeGeometry(.045, .2, 12), toon({ color: '#e8c45a' })); l.position.y = 3.42; G.add(l); for (const o of [h, b, l]) o.userData.nd = 'world';
  // a onda fica na malha (não no shader): cor, profundidade e sombra usam a mesma forma e a borda não ganha halo
  const pos = p.geometry.attributes.position, uv = p.geometry.attributes.uv, b0 = pos.array.slice();
  antiga.add(G); return (t) => { u.uT.value = t; for (let i = 0; i < pos.count; i++) { const x = uv.getX(i), y = uv.getY(i), f = 8.6 * x - t * 5.2 + y * 1.5, a = x * x; pos.setXYZ(i, b0[i * 3] - .05 * a, b0[i * 3 + 1] + .07 * a * Math.cos(f * .5) - .10 * a, .24 * a * Math.sin(f) + .05 * x * Math.sin(f * 2.1)); } pos.needsUpdate = true; p.geometry.computeBoundingSphere(); }; };

const ondas = [];
/** monta tudo. R0 = grupo da estrada (x 0), R1 = colina de Modena (x 200). Esconde só cones, esferas de fundo e panos provisórios. */
export const montar = ({ WORLD, RX = 0, HX = 200 }) => {
  const R0 = WORLD.flagB.parent, R1 = WORLD.flagM.parent, AR = '#cfdcec', dentro = (o, p) => o.geometry?.type === 'ConeGeometry' && o.geometry.parameters.radialSegments === 7 || o.geometry?.type === 'SphereGeometry' && o.geometry.parameters.radius === 18;
  for (const R of [R0, R1]) for (const o of R.children) if (dentro(o)) o.visible = false; else if (o.geometry?.type === 'PlaneGeometry' && o.geometry.parameters.width === 200 || o.geometry?.type === 'SphereGeometry' && o.geometry.parameters.radius === 10) { o.userData.nd = 'card'; base.push(o); }   // chão rasante não recebe traço: era a faixa preta no horizonte
  ondas.push(bandeira(WORLD.flagB, 'bolonha'), bandeira(WORLD.flagM, 'modena'));
  // ---- estrada ----
  const velha = R0.children.find((o) => o.geometry?.type === 'PlaneGeometry' && o.geometry.parameters.width === 6); velha.visible = false;
  const te = canvasTex(estrada(), [1, 16]); te.anisotropy = 16; const me = toon({ map: te, alphaTest: .5 }); me.userData.tipo = 'papel'; const e = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 220, 2, 40), me); e.rotation.x = -Math.PI / 2; e.position.set(0, .012, 0); e.receiveShadow = true; e.userData.nd = 'card'; e.userData.tipo = 'papel'; R0.add(e);
  const painel = (Rp, luz, qual) => { const R = new THREE.Group(); Rp.add(R); fundos.push([R, Rp.position.x]); const ink = (k) => mescla(INK, AR, k);
    { const [c, g] = cv(2048, 700); nuvem(g, 420, 420, 1.35, 3, AR); nuvem(g, 1500, 330, 1.7, 8, AR); nuvem(g, 1010, 560, .8, 5, AR); cartao(c, 300, 102, 0, 26, -190, R, { corte: .5 }).userData.nd = 'hide'; }
    { const [c, g] = cv(2048, 360); colinas(g, 2048, 360, 150, 95, '#a9bfdc', 5, { ink: '#8ea6c8', lw: 3, luz, campos: false }); g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, 60, 0, 360); gr.addColorStop(0, 'rgba(207,220,236,.25)'); gr.addColorStop(1, 'rgba(232,232,224,.95)'); g.fillStyle = gr; g.fillRect(0, 0, 2048, 360); cartao(c, 260, 34, 0, -3, -160, R).userData.nd = 'hide'; }
    { const [c, g] = cv(2048, 900); if (qual === 'bolonha') cidade(g, 2048, 860, 6, { torres: [[700, 46, 560], [790, 52, 330], [430, 44, 390], [1130, 48, 430], [1380, 42, 340], [250, 40, 300], [1620, 46, 400], [1010, 40, 300]], ink: ink(.38), ar: AR, k: .30, luz }); else cidade(g, 2048, 860, 9, { torres: [[1060, 92, 440, 'branca'], [600, 42, 280], [1480, 44, 320], [330, 40, 250]], ink: ink(.38), ar: AR, k: .30, luz }); cartao(c, 104, 45.7, qual === 'bolonha' ? 5 : 3, -2, -120, R); }
    { const [c, g] = cv(2048, 420); colinas(g, 2048, 420, 170, 74, '#9cbb7c', qual === 'bolonha' ? 2 : 11, { ink: ink(.30), luz }); cartao(c, 170, 24, 0, -5, -97, R); }
    { const [c, g] = cv(2048, 420); colinas(g, 2048, 420, 230, 58, '#86b062', qual === 'bolonha' ? 7 : 4, { ink: ink(.16), lw: 5, luz }); cartao(c, 130, 19, 0, -6.4, -70, R); } };
  painel(R0, 1, 'bolonha'); painel(R1, -1, 'modena');
  const planta = (R, luz, lista) => lista.forEach(([tipo, x, z, h, k = 0], i) => cartao(arvore(tipo, luz, AR, k, 1 + i % 3), h * 2 / 3, h, x, -.02 * h, z, R, { sombra: z > -34, espelho: false }));
  planta(R0, 1, [['cipreste', -13, -56, 8, .26], ['choupo', -19, -54, 9, .26], ['carvalho', -26, -50, 9, .24], ['pinheiro', 17, -55, 9.5, .26], ['cipreste', 11.5, -57, 8, .26], ['cipreste', 23, -52, 9, .24], ['choupo', 29, -50, 9, .24],
    ['carvalho', -9.5, -36, 7.5, .15], ['cipreste', -6.6, -39, 7, .15], ['pinheiro', 9.5, -34, 8, .14], ['choupo', 14, -37, 8.5, .15], ['cipreste', -15, -33, 7.5, .14], ['carvalho', 18, -30, 8, .12], ['carvalho', -20, -29, 8, .12],
    ['pinheiro', -7.4, -20, 7, .05], ['choupo', 8.2, -21, 7.4, .05], ['cipreste', 6.2, -25, 6.6, .08], ['carvalho', 12.5, -17, 7, .04], ['carvalho', -13, -16, 7, .04], ['moita', -5.4, -14, 2.4], ['moita', 5.6, -12.5, 2.6], ['moita', -6.2, -7.5, 2.1], ['cipreste', 7.6, -9, 5.6], ['choupo', -9.4, -9.5, 6.4], ['moita', 5.2, -5.5, 1.9], ['moita', -4.9, -2.6, 1.6]]);
  planta(R1, -1, [['cipreste', -9, -46, 8, .22], ['carvalho', -15, -44, 8, .22], ['pinheiro', 11, -46, 9, .22], ['choupo', 17, -44, 8.5, .22], ['cipreste', 6, -48, 7.5, .24], ['pinheiro', -6.4, -29, 7.4, .10], ['carvalho', 7.4, -28, 7.2, .10], ['choupo', -11, -26, 7.6, .09], ['cipreste', 11.6, -25, 7, .09], ['cipreste', -4.2, -33, 6.6, .13], ['moita', -5.8, -17.5, 2.4], ['moita', 6.4, -17.5, 2.6], ['moita', 3.2, -19, 2.0, .04]]);
  const hm = (x, z) => { const q = 1 - (x / 14) ** 2 - ((z + 8) / 10) ** 2; return q > .02 ? -.2 + 2 * Math.sqrt(q) - .02 : 0; };
  relva(R1, { n: 2600, area: [-9, 9, -11, 6], alt: hm, sem: 21, flores: 130 });
  relva(R0, { n: 1500, area: [-9, 9, -22, 3], livre: (x) => Math.abs(x) > 3.35, sem: 23, flores: 90 });
  // muro baixo de pedra solta acompanhando a estrada
  const gp = new THREE.IcosahedronGeometry(.5, 2), mp = toon({ color: '#ffffff' }); mp.userData.tipo = 'pedra'; const N = 420, I = new THREE.InstancedMesh(gp, mp, N), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color(), R = rng(17); let n = 0;
  for (const s of [-1, 1]) for (let i = 0; i < 70; i++) for (let l = 0; l < 3; l++) { const z = 1 - i * .42 - (l % 2) * .2, f = s < 0 ? i % 27 > 21 : i % 23 > 17; if (f) continue; M4.compose(new THREE.Vector3(s * 4.55 + R(-.05, .05), .14 + l * .21, z), Q.setFromEuler(E.set(R(-.2, .2), R(6), R(-.15, .15))), new THREE.Vector3(R(.36, .46), R(.23, .28), R(.42, .54))); I.setMatrixAt(n, M4); I.setColorAt(n++, C.set(['#c9bda6', '#b3a795', '#d6c8ac', '#a59c94'][Math.floor(R(3.99))])); }
  I.count = n; I.castShadow = I.receiveShadow = true; I.frustumCulled = false; I.userData.nd = 'world'; R0.add(I);
};
/** mato alto e flores que seguem a altura do terreno; mais claro na ponta, escuro na raiz */
const relva = (pai, { n, area, alt = () => 0, livre = () => true, sem = 1, flores = 0 }) => { const R = rng(sem), f = [], c = [], F = [];
  for (let k = 0; k < 7; k++) { const x = (k - 3) * .03, a = (k - 3) * .16 + (r1(k, 5) - .5) * .2, h = .20 + .14 * r1(k, 3), w = .017, dx = Math.sin(a) * h, y = Math.cos(a) * h; f.push(x - w, 0, 0, x + w, 0, 0, x + dx, y, .02); c.push(.62, .70, .66, .62, .70, .66, 1.25, 1.22, .95); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const faz = (geo, m, q, cor, esc, sobe) => { const I = new THREE.InstancedMesh(geo, m, q), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color(); let k = 0; for (let i = 0; k < q && i < q * 8; i++) { const x = R(area[0], area[1]), z = R(area[2], area[3]); if (!livre(x, z)) continue; const s = R(...esc); M4.compose(new THREE.Vector3(x, alt(x, z) + sobe * s, z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R(-.6, .6)), new THREE.Vector3(s, s, s)); I.setMatrixAt(k, M4); I.setColorAt(k++, C.set(cor[Math.floor(R(cor.length - .01))])); } I.count = k; I.frustumCulled = false; I.userData.nd = 'hide'; pai.add(I); };
  faz(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), n, ['#6f9f4a', '#82b353', '#5f8f46', '#94bf5c'], [.6, 1.3], 0);
  if (flores) { const s = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832, b = a + .5, d = a - .5; s.push(0, 0, 0, Math.cos(d), Math.sin(d), 0, Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0, 0, 0, 0, Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0, Math.cos(b), Math.sin(b), 0); } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(s, 3)); faz(h, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), flores, ['#fff6e2', '#e8443a', '#f2c84a', '#fff6e2'], [.028, .046], 5.2); } };
/** troca o pano liso de uma haste (flagMesh do episódio) pela bandeira pintada de Bolonha ou Modena; ondula com andar(t) */
export const hastear = (antiga, id) => { ondas.push(bandeira(antiga, id)); return antiga; };
let base = []; const fundos = [];
export const andar = (t) => { for (const o of base.splice(0)) if (!o.material.map) { const [c, g] = cv(4, 4); g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); o.material.map = canvasTex(c); o.material.needsUpdate = true; }   // o passe de profundidade recorta pela textura
  for (const [g, x] of fundos) g.visible = Math.abs(camera.position.x - x) < 100;   // cada cenário só com o próprio horizonte
  for (const o of ondas) o(t); };

/** rua de casas e sobrados com telhado, janela e chaminé (do século XVIII ao começo do XX). `predios` = blocos altos de cidade moderna */
const casario = (g, W, base, sem, { ink, ar, k = .3, luz = 1, predios = false }) => { const R = rng(sem), cor = predios ? ['#9fb0c8', '#b7a99a', '#8fa3b4', '#c2b8a6'] : ['#c98f6b', '#d8c39a', '#b5746a', '#a9b3a0', '#cfae84'];
  for (let f = 1; f >= 0; f--) for (let x = -40 + f * 60; x < W + 40;) { const w = predios ? R(110, 190) : R(120, 210), h = (predios ? R(230, 560) : R(130, 250)) + f * 70, c = mescla(cor[Math.floor(R(cor.length))], ar, k + f * .22), y = base - h, t = mescla(predios ? '#7d8796' : '#8a4438', ar, k + f * .22);
    pol(g, [[x, base], [x, y], [x + w, y], [x + w, base]], c, 4, ink); g.fillStyle = mescla(c, '#2a2f5a', .22); g.fillRect(luz > 0 ? x + 2 : x + w * .72, y + 2, w * .28 - 2, h);
    if (predios) pol(g, [[x - 5, y], [x - 5, y - 14], [x + w + 5, y - 14], [x + w + 5, y]], t, 4, ink); else { if (R() > .4) pol(g, [[x + w * .66, y - 8], [x + w * .66, y - 74], [x + w * .8, y - 74], [x + w * .8, y - 8]], mescla(c, '#5a3a3a', .3), 4, ink); pol(g, [[x - 12, y + 3], [x + w / 2, y - w * .42], [x + w + 12, y + 3]], t, 4, ink); }
    const n = predios ? 4 : 3, pw = w / (n + 1); for (let yy = y + 26; yy < base - 40; yy += predios ? 44 : 58) for (let i = 0; i < n; i++) { g.fillStyle = mescla(R() > .75 ? '#ffe39a' : '#4a5a7a', ar, k * .8 + f * .15); g.fillRect(x + pw * (i + .72), yy, pw * .5, predios ? 24 : 32); }
    x += w + (R() > .75 ? R(8, 40) : 0); } };

// ---------- cenário pronto para QUALQUER história nova ----------
/** A ÉPOCA importa: torres de tijolo só em `toscana` e `medieval`; `vila` = casas de 1700 a 1930; `cidade` = prédios do século XX em diante.
 * Cada ambiente: camadas do horizonte (do fundo para a frente), árvores permitidas, cor do mato. Acrescente o seu aqui, não na história. */
export const AMBIENTES = {
  campo: { longe: '#a9bfdc', meio: '#9cbb7c', perto: '#86b062', arvores: ['carvalho', 'choupo', 'moita', 'carvalho'], mato: true },
  toscana: { longe: '#a9bfdc', meio: '#9cbb7c', perto: '#86b062', arvores: ['cipreste', 'pinheiro', 'choupo', 'carvalho', 'moita'], mato: true, cidade: 1 },
  medieval: { longe: '#a9bfdc', meio: '#a9b87f', perto: '#93a968', arvores: ['carvalho', 'moita', 'choupo'], mato: false, cidade: 2 },
  vila: { longe: '#a9bfdc', meio: '#a3b57f', perto: '#93a968', arvores: ['carvalho', 'moita', 'choupo'], mato: true, casas: 'antigas' },
  cidade: { longe: '#b4bfd6', meio: '#b3b3a4', perto: '#a9a797', arvores: ['carvalho', 'moita'], mato: false, casas: 'modernas' },
  neve: { longe: '#b9cbe4', meio: '#dfe8f2', perto: '#eef3f8', arvores: ['pinheiro', 'cipreste', 'pinheiro'], mato: false },
  deserto: { longe: '#c9a98f', meio: '#dcb983', perto: '#e6c78f', arvores: ['moita'], mato: false },
};
/** cor do chão que casa com a última colina (use no plano do chão da história) */
export const corDoChao = (tipo) => AMBIENTES[tipo].perto;
/**
 * montarAmbiente({ pai, tipo: 'campo', x: 0, luz: 1, livre: (x, z) => true, sem: 1, arvores: 22, area: [-9, 9, -22, 3] })
 * Põe nuvens, serra, cidade (se houver), colinas, árvores com perspectiva de ar e mato em volta da cena. `livre` diz onde NÃO nascer nada
 * (rua, casa, palco). Devolve o grupo. Chame andar(t) por quadro, como no piloto. Só com perfil (?perfil=H); sem ele não faz nada.
 */
export const montarAmbiente = ({ pai, tipo = 'campo', x = 0, luz = 1, livre = () => true, sem = 1, arvores = 22, area = [-9, 9, -22, 3], ceu: AR = '#cfdcec' } = {}) => {
  if (!new URLSearchParams(location.search).get('perfil')) return null;
  const T = AMBIENTES[tipo]; if (!T) throw new Error(`ambiente desconhecido: ${tipo} (${Object.keys(AMBIENTES).join(', ')})`);
  const R = new THREE.Group(), Q = rng(sem * 97 + 5), ink = (k) => mescla(INK, AR, k); R.position.x = x; pai.add(R); fundos.push([R, x]);
  { const [c, g] = cv(2048, 700); nuvem(g, 420, 420, 1.35, 3 + sem, AR); nuvem(g, 1500, 330, 1.7, 8 + sem, AR); nuvem(g, 1010, 560, .8, 5 + sem, AR); cartao(c, 300, 102, 0, 26, -190, R, { corte: .5 }).userData.nd = 'hide'; }
  { const [c, g] = cv(2048, 360); colinas(g, 2048, 360, 150, 95, T.longe, 5 + sem, { ink: mescla(T.longe, '#5d6f94', .3), lw: 3, luz, campos: false }); g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, 60, 0, 360); gr.addColorStop(0, 'rgba(207,220,236,.25)'); gr.addColorStop(1, 'rgba(232,232,224,.95)'); g.fillStyle = gr; g.fillRect(0, 0, 2048, 360); cartao(c, 260, 34, 0, -3, -160, R).userData.nd = 'hide'; }
  if (T.cidade) { const [c, g] = cv(2048, 900), torres = Array.from({ length: T.cidade * 5 }, (_, i) => [180 + (i + Q(.1, .7)) * 1700 / (T.cidade * 5), Q(38, 54), Q(230, T.cidade > 1 ? 430 : 520)]); cidade(g, 2048, 860, 6 + sem, { torres, ink: ink(.38), ar: AR, k: .30, luz }); cartao(c, 150, 66, 0, -4, -120, R); }
  if (T.casas) { const [c, g] = cv(2048, 900); casario(g, 2048, 880, 6 + sem, { ink: ink(.38), ar: AR, k: .30, luz, predios: T.casas === 'modernas' }); cartao(c, 120, 52, 0, -3, -88, R); }
  { const [c, g] = cv(2048, 420); colinas(g, 2048, 420, 170, 74, T.meio, 2 + sem, { ink: ink(.30), luz, campos: tipo !== 'neve' && tipo !== 'deserto' }); cartao(c, 170, 24, 0, -5, -97, R); }
  { const [c, g] = cv(2048, 420); colinas(g, 2048, 420, 230, 58, T.perto, 7 + sem, { ink: ink(.16), lw: 5, luz, campos: tipo !== 'neve' && tipo !== 'deserto' }); cartao(c, 130, 19, 0, -6.4, -70, R); }
  let n = 0; for (let i = 0; n < arvores && i < arvores * 12; i++) { const u = n / arvores, z = -56 + 50 * u + Q(-2, 2), lado = i % 2 ? 1 : -1, perto = 1.5 + 4.2 * u, px = lado * Q(perto, perto + 2 + 14 * (1 - u)); if (!livre(px, z)) continue; const t = T.arvores[(i * 7 + sem) % T.arvores.length], h = t === 'moita' ? Q(1.7, 2.6) : Q(6.4, 9.2) * (1 - .22 * u);
    cartao(arvore(t, luz, AR, .27 * (1 - u), 1 + n % 3), h * 2 / 3, h, px, -.02 * h, z, R, { sombra: z > -34, espelho: false }); n++; }
  if (T.mato) relva(R, { n: 1500, area, livre, sem: 20 + sem, flores: 90 });
  return R;
};
