// story.js — LONGO 01 "Centralia" (16:9, 8:10). Tomadas DECLARATIVAS (tomadas.js): cada uma diz em que frase começa, em que cenário,
// com que câmera e que elenco. Reaproveita do EP15 o mundo (rua, aterro, corte da mina, repartição), o elenco e os efeitos desenhados.
// Tudo é função pura do quadro (sem estado entre quadros), então o render por blocos não precisa de memória do passado.
import { THREE, scene, camera, post, placeCard, beginCards, endCards, cards, drawCanvas, cardTint } from './engine.js';
import * as K from './toon.js';
import { build as buildWorld, worldAt, applyLight, LIGHTS, MINE, WORLD } from './world.js';
import { clamp, lerp, seg, smooth, easeOut, easeIn, backOut, spring, rnd, q, camFromKeys, blinkAt } from './motion.js';
import * as TM from './tomadas.js';

export let FRAMES = 14698;
let PH = [], SHOTS = [];
const T = (f) => f / 30, LA = -2.1, INKC = '#241726';
const DX = 100, MX = -100, OX = 200, BX = 300, TX = 400, YX = 500, RX = 600;
const P = (i) => PH[i].f0;
// ---------------- cartões ----------------
const card = (id, o, x, z, opts, extra = {}) => {
  const res = extra.res || 'hi', [w, h] = res === 'hi' ? [720, 1200] : res === 'lo' ? [240, 400] : [420, 700];
  placeCard({ id, x, z, y: extra.y || 0, s: extra.s || 1, roll: extra.roll || 0, w, h, blob: extra.blob, flip: extra.flip,
    key: `${id.replace(/\d+$/, '')}|${o.jacket}|${o.hat}|${o.skin}|${res}|${JSON.stringify(opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`,
    draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...opts }) });
};
const alive = (f, seed, o = {}) => ({ ...o, seed, t: o.t ?? q(f / 30, 6), tilt: (o.tilt || 0) + 1.8 * Math.sin(f / 30 * 1.4 + seed), headTilt: (o.headTilt || 0) + 3 * Math.sin(f / 30 * 1.1 + seed * 2),
  blink: o.blink ?? blinkAt(f, seed), look: (o.look || 0) + 0.15 * Math.sin(f / 30 * 0.7 + seed) });
let FT = 0; // quadro atual (balanço sutil dos gráficos; placas e saco no chão são cenário e ficam firmes)
const SWAY = (id) => (/^(bag|vd|s1|s2)/.test(id) ? 0 : 0.035 * Math.sin(FT * 0.09 + id.length * 1.7));
const BREATH = (id) => (/^(bag|vd|s1|s2)/.test(id) ? 1 : 1 + 0.025 * Math.sin(FT * 0.11 + id.length));
const fx = (id, cx, cy, cz, s0, key, draw, roll = 0) => { const s = s0 * BREATH(id); return placeCard({ id: 'x_' + id, x: cx, y: cy - 0.84 * s, z: cz, s, w: 300, h: 500, key, blob: false, roll: roll + SWAY(id),
  draw: (g) => { g.scale(2, 2); draw(new K.Pen(g)); } }); };
const walkLegs = (t, sp = 1.8, amp = 0.35) => { const w = Math.sin(t * sp * 6.283); return { legs: { l: Math.max(0, w) * amp, r: Math.max(0, -w) * amp }, bob: 0.025 * Math.abs(w) }; };
const hotFeet = (t) => { const w = Math.sin(t * 14); return { legs: { l: Math.max(0, w) * 0.7, r: Math.max(0, -w) * 0.7 }, bob: 0.08 * Math.abs(w) }; };

// ---------------- desenhos de efeito (300x500) ----------------
const smokeFx = (p, t, dense = 1) => { for (let i = 0; i < 6; i++) { const ph = (t * 0.45 + i / 6) % 1, x = 150 + 40 * Math.sin(i * 2.3 + t * 1.2) * ph, y = 470 - 400 * ph, r = (26 + 60 * ph) * (0.7 + 0.3 * dense);
    p.g.save(); p.g.globalAlpha = Math.max(0, 0.85 * (1 - ph) * dense); p.ell(x, y, r, r * 0.85, ph < 0.3 ? '#bfb8b0' : '#d8d4ce', 0); p.g.restore(); } };
const columnFx = (p, k, t) => { const h = 460 * easeOut(Math.min(1, k * 1.6)); for (let i = 0; i < 9; i++) { const y = 480 - h * i / 8, r = 34 + 50 * (i / 8) + 10 * Math.sin(t * 4 + i);
    p.g.save(); p.g.globalAlpha = 0.8; p.ell(150 + 22 * Math.sin(i * 1.7 + t * 2), y, r * 1.25, r, ['#8a847e', '#a8a098', '#bdb6ae', '#d0ccc6'][Math.min(3, i >> 1)], 0); p.ell(150 + 22 * Math.sin(i * 1.7 + t * 2) - r * 0.3, y - r * 0.25, r * 0.6, r * 0.5, 'rgba(240,236,230,0.6)', 0); p.g.restore(); }
  for (let i = 0; i < 4; i++) p.ell(150 + (i - 1.5) * 34, 470 - 30 * Math.abs(Math.sin(t * 9 + i)), 14, 26, '#ff9a3a', 4); };
const flameFx = (p, t, o = {}) => { const s = o.s ?? 1, w = Math.sin(t * 11), w2 = Math.sin(t * 7 + 1); p.g.save(); p.g.translate(150, 420); p.g.scale(s, s);
  p.poly([[-70, 0], [-82, -90 + 8 * w], [-40, -60], [-30, -180 + 12 * w2], [0, -110], [26, -220 + 10 * w], [44, -100], [78, -150 + 10 * w2], [70, 0]], '#ff7a2a', 7);
  p.poly([[-40, 0], [-44, -60], [-14, -40], [4, -140 + 8 * w], [24, -50], [46, -80], [42, 0]], '#ffd04a', 0);
  if (o.face) { const ch = o.chew ?? 0; p.ell(-18, -64, 9, 12, '#ffffff', 4); p.ell(18, -64, 9, 12, '#ffffff', 4); p.dot(-16, -62, 5); p.dot(20, -62, 5);
    if (o.wink) p.arc(18, -60, 10, 7, 200, 340, 4);
    p.ell(0, -30, 18, 6 + 10 * Math.abs(Math.sin(ch * 6.283)), '#7a1e2c', 4); if (o.coal) p.ell(30, -26, 16, 13, '#1b1512', 4); }
  p.g.restore(); };
const rulerFx = (p, k, label) => { const h = 380 * easeOut(k); p.poly([[120, 60], [180, 60], [180, 60 + h], [120, 60 + h]], '#e8c45a', 6);
  for (let y = 80; y < 60 + h; y += 38) p.stroke([[120, y], [150, y]], 5, INKC);
  if (k > 0.6) K.drawText(p, label, 150, 60 + h + 40, 54, '#ffffff', 'bold', 10); };
const arrowR = (p, label, k = 1) => { p.g.save(); p.g.translate(150 - 40 * (1 - k), 300); p.poly([[-120, -24], [40, -24], [40, -56], [120, 0], [40, 56], [40, 24], [-120, 24]], '#ffe27a', 8); p.g.restore();
  K.drawText(p, label, 150, 210, 46, '#ffffff', 'bold', 10); };
const calFx = (p, year) => { p.poly([[50, 160], [250, 160], [250, 420], [50, 420]], '#f4efe2', 8); p.poly([[50, 160], [250, 160], [250, 220], [50, 220]], '#c0302a', 8);
  for (const x of [100, 200]) p.ell(x, 160, 10, 14, '#5a5e64', 4); K.drawText(p, String(year), 150, 320, 78, INKC, 'bold', 0); };
const counterFx = (p, n) => { p.poly([[24, 240], [276, 240], [276, 360], [24, 360]], '#f4f2ea', 7); K.drawText(p, 'POP. ' + n, 150, 302, 48, '#2f6a4a', 'bold', 0); };
const stampTxt = (p, k, txt, col = '#c0302a', size = 50, w = 290) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(-0.12); const s = 1 + 0.6 * (1 - k); p.g.scale(s, s); p.g.globalAlpha = Math.min(1, k * 2);
  p.g.strokeStyle = col; p.g.lineWidth = 10; p.g.strokeRect(-w / 2, -48, w, 96); K.drawText(p, txt, 0, 4, size, col, 'bold', 0); p.g.restore(); };
const qmark = (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(0.1); K.drawText(p, '?', 0, 0, 200, '#ffe27a', 'bold', 14); p.g.restore(); };
const billFx = (p, rot) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(rot); p.poly([[-70, -34], [70, -34], [70, 34], [-70, 34]], '#8ac08a', 6); p.ell(0, 0, 22, 22, '#5a9a5a', 4); K.drawText(p, '$', 0, 2, 34, '#2f5a2f', 'bold', 0); p.g.restore(); };
const tumbleFx = (p, rot) => { p.g.save(); p.g.translate(150, 380); p.g.rotate(rot); for (let i = 0; i < 7; i++) p.arc(0, 0, 40 + 6 * i, 34 + 5 * i, i * 50, i * 50 + 260, 5, '#8a6a3a'); p.g.restore(); };
const steamFx = (p, t) => { for (let i = 0; i < 5; i++) { const ph = (t * 0.8 + i / 5) % 1; p.g.save(); p.g.globalAlpha = 0.8 * (1 - ph); p.ell(150 + 30 * Math.sin(i * 2 + t * 3), 460 - 380 * ph, 20 + 40 * ph, 18 + 30 * ph, '#f4f6f8', 0); p.g.restore(); }
  if (t % 2 < 1.2) K.drawText(p, 'TSSSS…', 150, 120, 44, '#f4f6f8', 'bold', 8); };
const dotsFx = (p, t) => { for (let i = 0; i < 6; i++) { const ph = (t * 1.4 + i / 6) % 1; p.ell(120 + 60 * Math.sin(i * 1.9), 440 - 160 * ph, 6, 6, i % 2 ? '#ffd04a' : '#ff7a2a', 0); } };


const smokes = (t, list, s = 0.9) => list.forEach(([x, z, sc], i) => fx('sm' + i, x, 0.9 * (sc ?? s) + 0.5, z, sc ?? s, `sm|${q(t + i * 0.7, 10)}`, (p) => smokeFx(p, q(t + i * 0.7, 10))));
const STREET_SMOKE = [[-0.2, 0.3, 0.9], [2.6, -0.8, 0.8], [-3.4, 0.9, 0.8], [5.5, 0.4, 0.9]];
const walker = (f, t, x, o = {}) => { const hf = hotFeet(t); card('bob', K.TOWN(1), x, o.z ?? 0.9, alive(f, 3, { expr: o.expr || 'frantic', look: o.look ?? 0.3, legs: o.calm ? walkLegs(t).legs : hf.legs, arms: o.arms || [{ a: 120 + 20 * Math.sin(t * 14), e: 40 }, { a: 120 - 20 * Math.sin(t * 14), e: 40 }] }), { y: o.calm ? 0 : hf.bob }); };
const flamesInTunnels = (f, t, k, x1max = 1) => { let i = 0;
  for (const [y, x0, x1] of MINE.tunnels) { const xe = lerp(x0, x0 + (x1 - x0) * x1max, k); for (let x = x0 + 0.5; x < xe; x += 1.5) { fx('ft' + i, MX + x, y + 0.45, -0.9, 0.3, `fl|${q(t + i * 0.37, 12)}`, (p) => flameFx(p, q(t + i * 0.37, 12))); i++; } } };

// ---------------- efeitos novos (300x500) ----------------
const thermoFx = (p, k, label) => { p.poly([[126, 40], [174, 40], [174, 380], [126, 380]], '#f4f6f8', 7); p.ell(150, 410, 44, 44, '#f4f6f8', 7);
  const h = 320 * easeOut(k); p.poly([[136, 380 - h], [164, 380 - h], [164, 390], [136, 390]], '#e0302a', 0); p.ell(150, 410, 34, 34, '#e0302a', 0);
  for (let y = 70; y < 380; y += 40) p.stroke([[126, y], [146, y]], 4, INKC); if (k > 0.5) K.drawText(p, label, 150, 480, 50, '#ffffff', 'bold', 10); };
const gasFx = (p, t, col = '#9ad08a', a = 0.5) => { for (let i = 0; i < 7; i++) { const ph = (t * 0.25 + i / 7) % 1, x = 60 + 180 * ((i * 0.37 + t * 0.08) % 1), y = 420 - 260 * ph;
  p.g.save(); p.g.globalAlpha = a * Math.sin(Math.PI * ph); p.g.setLineDash([10, 10]); p.g.strokeStyle = col; p.g.lineWidth = 6; p.g.beginPath(); p.g.ellipse(x, y, 40 + 30 * ph, 28 + 20 * ph, 0, 0, 6.283); p.g.stroke(); p.g.restore(); } };
const airFx = (p, t) => { for (let i = 0; i < 5; i++) { const ph = (t * 0.6 + i / 5) % 1; p.g.save(); p.g.globalAlpha = 0.8 * Math.sin(Math.PI * ph); p.g.translate(30 + 240 * ph, 200 + 30 * Math.sin(i * 2 + t * 2));
  p.stroke([[-30, 0], [20, 0]], 6, '#dff4ff'); p.stroke([[8, -12], [22, 0], [8, 12]], 6, '#dff4ff'); p.g.restore(); } };
const coalFx = (p, t, glow = 0) => { p.poly([[70, 330], [110, 250], [190, 230], [240, 290], [220, 380], [130, 400]], '#1b1d24', 7); p.poly([[115, 270], [180, 252], [200, 280], [140, 300]], '#4a5060', 0);
  if (glow > 0) { p.g.save(); p.g.globalAlpha = glow * (0.6 + 0.4 * Math.sin(t * 5)); p.poly([[130, 360], [170, 330], [215, 352], [200, 378], [140, 390]], '#ff7a2a', 0); p.g.restore(); } };
const sparkFx = (p, t) => { for (let i = 0; i < 9; i++) { const a = i * 0.7 + t * 2, r = 30 + 60 * ((t * 1.5 + i / 9) % 1); p.ell(150 + r * Math.cos(a), 300 + r * Math.sin(a) * 0.8, 7, 7, i % 2 ? '#ffe27a' : '#ff9a3a', 0); }
  p.ell(150, 300, 16, 16, '#fff6c0', 0); };
const dropsFx = (p, t, col = '#8a7a6a') => { for (let i = 0; i < 8; i++) { const ph = (t * 1.2 + i / 8) % 1; p.ell(120 + 60 * Math.sin(i * 2.1), 40 + 440 * ph, 9, 14, col, 3); } };
const snowFx = (p, t) => { for (let i = 0; i < 22; i++) { const ph = (t * 0.25 + rnd(i, 1)) % 1; p.ell(rnd(i, 2) * 300 + 14 * Math.sin(t * 2 + i), 500 * ph, 5, 5, '#ffffff', 0); } };
const dustFx = (p, k) => { for (let i = 0; i < 8; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 7), r = 40 + 160 * easeOut(k); p.g.save(); p.g.globalAlpha = Math.max(0, 1 - k);
  p.ell(150 + r * Math.cos(a), 430 + r * Math.sin(a) * 0.6, 30 + 30 * k, 24 + 24 * k, '#b8a890', 0); p.g.restore(); } };
const labelFx = (p, txt, col = '#ffe27a', size = 54) => K.drawText(p, txt, 150, 300, size, col, 'bold', 10);
const pinFx = (p) => { p.ell(150, 250, 40, 40, '#e0302a', 7); p.ell(140, 238, 12, 10, '#ff9a90', 0); p.stroke([[150, 290], [150, 420]], 8, '#8a8f96'); };
const meterFx = (p, k) => { p.poly([[70, 120], [230, 120], [230, 400], [70, 400]], '#e8c45a', 7); p.poly([[90, 150], [210, 150], [210, 260], [90, 260]], '#f4f6f8', 5);
  const a = Math.PI * (1 - 0.95 * k); p.stroke([[150, 250], [150 + 60 * Math.cos(a), 250 - 60 * Math.sin(a)]], 6, '#e0302a'); p.arc(150, 250, 64, 64, 180, 360, 4);
  K.drawText(p, 'CO', 150, 320, 54, INKC, 'bold', 0); if (k > 0.85) K.drawText(p, '!!', 150, 70, 70, '#e0302a', 'bold', 8); };
const bagFx = (p, t) => { p.poly([[90, 440], [80, 300], [120, 240], [180, 240], [220, 300], [210, 440]], '#2b2c32', 7); p.poly([[130, 240], [150, 200], [170, 240]], '#2b2c32', 6);
  p.stroke([[120, 250], [180, 250]], 5, '#5a5e64'); };
const signFx = (p, txt, col = '#c0302a') => { p.stroke([[150, 300], [150, 480]], 12, '#7a5a3a'); p.poly([[40, 180], [260, 180], [260, 310], [40, 310]], '#f4f2ea', 7); K.drawText(p, txt, 150, 248, txt.length > 7 ? 38 : 50, col, 'bold', 0); };
const qmarkFx = (p) => { p.g.save(); p.g.translate(150, 300); p.g.rotate(0.1); K.drawText(p, '?', 0, 0, 200, '#ffe27a', 'bold', 14); p.g.restore(); };

// ---------------- papéis do quadro (planos fixos na parede, textura desenhada por estado) ----------------
const papers = new Map();
const PPU = 190; // pixels por unidade
const paper = (id, x, y, w, h, key, draw, roll = 0) => {
  let m = papers.get(id);
  if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true })); m.userData.nd = 'card'; scene.add(m); papers.set(id, m);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshToonMaterial({ color: '#d0302a' })); pin.position.set(0, h / 2 - 0.15, 0.06); m.add(pin); }
  const t = drawCanvas('pp|' + id + '|' + key, Math.round(w * PPU), Math.round(h * PPU), (g) => { const W = Math.round(w * PPU), H = Math.round(h * PPU); g.scale(600 / W, 1000 / H); draw(g, W, H); });
  if (m.material.map !== t) { m.material.map = t; m.material.needsUpdate = true; }
  m.material.color.copy(cardTint); m.position.set(BX + x, y, -1.34); m.rotation.set(0, 0, roll); m.visible = true; m.seen = true;
};
const beginPapers = () => { for (const m of papers.values()) m.seen = false; };
const endPapers = () => { for (const m of papers.values()) if (!m.seen) m.visible = false; };
// layout do quadro (centro x, y, largura, altura)
const LAY = { mapa: [-7, 4.3, 5, 3.4], linha: [0, 5.95, 8, 1.5], doc: [0.6, 2.8, 3, 3.8], placar: [4.2, 3.35, 3.4, 3.4], custo: [8, 5.0, 3.4, 2.4], pop: [8, 2.2, 3.4, 2.4],
  noticia: [-3.0, 3.9, 2.8, 2.2], cheque: [-3.0, 1.4, 2.8, 1.3], cep: [-7.5, 1.3, 3, 1.5] };
const L = (k) => LAY[k];
const at = (k, dy = 0) => [BX + LAY[k][0], LAY[k][1] + dy, -1.34];
// texto em canvas cru
const tx = (g, s, x, y, size, col = '#241726', font = 'bold', align = 'center') => { g.font = `${font} ${size}px sans-serif`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };
const bg = (g, w, h, col = '#f6f1e4') => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); };
// contorno simplificado da Pensilvânia (lon, lat)
const PA = [[-80.52, 42.0], [-80.52, 39.72], [-75.79, 39.72], [-75.4, 39.8], [-74.9, 40.06], [-74.72, 40.15], [-75.1, 40.55], [-75.2, 40.65], [-75.07, 40.85], [-75.13, 41.0], [-74.69, 41.36], [-75.36, 41.95], [-75.36, 42.0], [-79.76, 42.0], [-80.08, 42.15], [-80.52, 42.27]];
const drawMapa = (g, w, h, k = 1) => { bg(g, w, h, '#eef2e4'); const X = (lo) => 50 + (lo + 80.7) / 6.2 * (w - 100), Y = (la) => h - 70 - (la - 39.6) / 2.8 * (h - 150);
  g.beginPath(); PA.forEach(([lo, la], i) => (i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la)))); g.closePath(); g.fillStyle = '#c9d8a8'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#241726'; g.stroke();
  tx(g, 'PENSILVÂNIA', X(-78.6), Y(40.4), 52, '#5a6a4a'); const cx = X(-76.34), cy = Y(40.8), r = 14 + 26 * k;
  g.fillStyle = 'rgba(224,48,42,0.25)'; g.beginPath(); g.arc(cx, cy, r * 1.8, 0, 6.283); g.fill(); g.fillStyle = '#e0302a'; g.beginPath(); g.arc(cx, cy, 16, 0, 6.283); g.fill(); g.lineWidth = 5; g.stroke();
  tx(g, 'CENTRÁLIA', cx, cy - 58, 56, '#e0302a'); tx(g, 'ESTADOS UNIDOS', w / 2, 50, 40, '#5a6a4a'); };
const drawLinha = (g, w, h, ano) => { bg(g, w, h); const A = [[1962, 'FOGO'], [1969, '3 FAMÍLIAS'], [1979, 'POSTO'], [1981, 'TODD'], [1983, '663 MI'], [1984, 'US$ 42 MI'], [1992, 'DESAPROPRIAÇÃO'], [2002, 'SEM CEP'], [2013, 'ACORDO'], [2020, '5 MORADORES']];
  const X = (y) => 70 + (y - 1960) / 62 * (w - 140), y0 = h * 0.5; g.lineWidth = 10; g.strokeStyle = '#241726'; g.beginPath(); g.moveTo(40, y0); g.lineTo(w - 40, y0); g.stroke();
  g.lineWidth = 14; g.strokeStyle = '#e0302a'; g.beginPath(); g.moveTo(40, y0); g.lineTo(X(Math.max(1960, ano)), y0); g.stroke();
  A.forEach(([y, lab], i) => { const on = y <= ano, cur = y === ano; g.fillStyle = cur ? '#e0302a' : on ? '#241726' : '#a8a49a'; g.beginPath(); g.arc(X(y), y0, cur ? 20 : 12, 0, 6.283); g.fill();
    if (cur || y === 1962 || y === 2020) tx(g, String(y), X(y), y0 + (i % 2 ? 62 : -62), cur ? 46 : 32, g.fillStyle); if (cur) tx(g, lab, X(y), y0 + (i % 2 ? -62 : 62), 38, '#e0302a'); }); };
const drawDoc = (g, w, h, k) => { bg(g, w, h, '#f4f0e2'); tx(g, 'U.S. BUREAU OF MINES', w / 2, 70, 38, '#241726', 'bold', 'center'); tx(g, 'REPORT OF INVESTIGATIONS 8799 · 1983', w / 2, 118, 24, '#5a5048');
  tx(g, 'The Centralia Mine Fire', w / 2, 170, 34, '#241726', 'italic bold');
  for (let i = 0; i < 16; i++) { const y = 240 + i * 34; if (i === 9) continue; g.fillStyle = '#b8b0a0'; g.fillRect(50, y, w - 100 - (i % 3) * 60, 12); }
  const y = 240 + 9 * 34; g.fillStyle = 'rgba(255,226,58,0.85)'; g.fillRect(40, y - 22, (w - 80) * easeOut(k), 44);
  tx(g, 'No effective control had been achieved.', w / 2, y, 27, '#241726', 'bold', 'center');
  if (k > 0.6) { tx(g, '"Nenhum controle efetivo."', w / 2, h - 70, 32, '#c0302a', 'bold'); } };
const drawPlacar = (g, w, h, st) => { bg(g, w, h); tx(g, 'TENTATIVAS', w / 2, 60, 46); const rows = [['A', 'CAVAR'], ['B', 'ENTUPIR'], ['C', 'VALA']];
  rows.forEach(([l, s], i) => { const y = 160 + i * 130; tx(g, `PLANO ${l}: ${s}`, 40, y, 44, '#241726', 'bold', 'left'); if (st.x > i) { g.save(); g.translate(w - 90, y); g.rotate(-0.2); g.lineWidth = 16; g.strokeStyle = '#e0302a';
    g.beginPath(); g.moveTo(-36, -36); g.lineTo(36, 36); g.moveTo(36, -36); g.lineTo(-36, 36); g.stroke(); g.restore(); } });
  if (st.tally) { tx(g, 'ATÉ 1978:', 40, h - 90, 36, '#241726', 'bold', 'left'); for (let i = 0; i < st.tally; i++) { g.lineWidth = 10; g.strokeStyle = '#241726'; g.beginPath(); g.moveTo(250 + i * 34, h - 120); g.lineTo(250 + i * 34, h - 60); g.stroke(); } } };
const money = (v) => v >= 1e6 ? `US$ ${(v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: v >= 1e8 ? 0 : 1 })} MILHÕES` : `US$ ${Math.round(v).toLocaleString('pt-BR')}`;
const drawCusto = (g, w, h, st) => { bg(g, w, h); tx(g, 'QUANTO CUSTA APAGAR?', w / 2, 50, 36);
  tx(g, '1962', 70, 140, 36, '#5a5048'); tx(g, money(st.a), w - 40, 140, 40, '#241726', 'bold', 'right');
  if (st.b !== undefined) { tx(g, st.by || '1983', 70, 250, 36, '#5a5048'); tx(g, money(st.b), w - 40, 250, 46, '#e0302a', 'bold', 'right');
    g.fillStyle = '#e0302a'; g.fillRect(40, 300, (w - 80) * clamp(st.bar ?? 1), 60); g.fillStyle = '#241726'; g.fillRect(40, 300, 3, 60); tx(g, 'a barrinha de 1962 nem aparece', w / 2, 400, 24, '#5a5048', 'italic'); } };
const drawPop = (g, w, h, k) => { bg(g, w, h); tx(g, 'MORADORES (CENSO DOS EUA)', w / 2, 46, 30); const D = [[1960, 1435], [1980, 1012], [1990, 63], [2000, 21], [2010, 10], [2020, 5]];
  D.forEach(([y, n], i) => { const x = 60 + i * (w - 120) / 5.4, bh = (h - 190) * n / 1435 * clamp(k * 1.4 - i * 0.12), on = k * 1.4 - i * 0.12 > 0.05;
    g.fillStyle = i === 5 ? '#e0302a' : '#5a7a9a'; g.fillRect(x, h - 70 - bh, 70, Math.max(bh, on ? 4 : 0)); tx(g, String(y), x + 35, h - 40, 26, '#5a5048'); if (on) tx(g, n.toLocaleString('pt-BR'), x + 35, h - 92 - bh, i === 5 ? 46 : 28, i === 5 ? '#e0302a' : '#241726'); }); };
const drawNoticia = (g, w, h, k) => { bg(g, w, h, '#2b2c32'); g.fillStyle = '#9ab8cc'; g.fillRect(40, 40, w - 80, h - 140); g.fillStyle = '#5a3a24'; g.beginPath(); g.ellipse(w / 2, h * 0.45, 80, 30, 0, 0, 6.283); g.fill();
  for (let i = 0; i < 4; i++) { g.save(); g.globalAlpha = 0.7; g.fillStyle = '#f4f6f8'; g.beginPath(); g.ellipse(w / 2 + 20 * Math.sin(i * 2 + k * 6), h * 0.45 - 40 - i * 34, 30 + i * 8, 20 + i * 5, 0, 0, 6.283); g.fill(); g.restore(); }
  g.fillStyle = '#e0302a'; g.fillRect(40, h - 150, w - 80, 56); tx(g, '1981 · O PAÍS INTEIRO VIU', w / 2, h - 122, 32, '#ffffff'); tx(g, '● AO VIVO', 120, 80, 26, '#e0302a'); };
const drawCheque = (g, w, h, k) => { bg(g, w, h, '#dff0e0'); tx(g, 'CONGRESSO DOS EUA · 1984', 40, 50, 28, '#2f5a2f', 'bold', 'left'); tx(g, 'US$ 42 MILHÕES', w / 2, h / 2 + 10, 62, '#241726');
  tx(g, 'para comprar as casas de quem quisesse sair', w / 2, h - 40, 22, '#2f5a2f', 'italic'); if (k > 0.5) { g.save(); g.translate(w - 150, 70); g.rotate(-0.15); g.strokeStyle = '#2f6a4a'; g.lineWidth = 6; g.strokeRect(-110, -30, 220, 60); tx(g, 'APROVADO', 0, 2, 34, '#2f6a4a'); g.restore(); } };
const drawCep = (g, w, h, k) => { bg(g, w, h, '#f4ead4'); g.strokeStyle = '#c9b48a'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.55); g.lineTo(w, 0); g.stroke();
  tx(g, 'CENTRALIA, PA', w / 2, h * 0.62, 44); tx(g, 'CEP 17927', w / 2, h * 0.8, 50, '#241726');
  if (k > 0) { g.save(); g.translate(w / 2, h / 2); g.rotate(-0.18); const s = 1 + 0.6 * (1 - clamp(k * 2)); g.scale(s, s); g.globalAlpha = clamp(k * 2); g.strokeStyle = '#c0302a'; g.lineWidth = 10; g.strokeRect(-230, -50, 460, 100); tx(g, 'CANCELADO · 2002', 0, 2, 44, '#c0302a'); g.restore(); } };
const drawTempo = (g, w, h, k) => { bg(g, w, h); tx(g, 'ATÉ QUANDO?', w / 2, 60, 50); const R = [['+ 1 SÉCULO?', 0.2], ['250 ANOS?', 0.45], ['NÚMERO CONFIÁVEL: NENHUM', 0.75]];
  R.forEach(([s, a], i) => { if (k > a) tx(g, s, w / 2, 170 + i * 110, i === 2 ? 34 : 48, i === 2 ? '#e0302a' : '#241726'); }); };
const drawDezenas = (g, w, h, k) => { bg(g, w, h); tx(g, 'INCÊNDIOS EM MINAS NA PENSILVÂNIA', w / 2, 46, 28); const n = Math.round(38 * clamp(k * 1.3));
  for (let i = 0; i < n; i++) { const x = 60 + (i % 10) * (w - 120) / 9, y = 130 + Math.floor(i / 10) * 70; g.fillStyle = i === 0 ? '#e0302a' : '#ff8a2a'; g.beginPath(); g.moveTo(x, y + 26); g.quadraticCurveTo(x - 22, y, x, y - 26); g.quadraticCurveTo(x + 22, y, x, y + 26); g.fill(); }
  if (k > 0.8) tx(g, 'dezenas (cerca de 38, segundo a History.com)', w / 2, h - 40, 22, '#5a5048', 'italic'); };
const drawVersoes = (g, w, h, k) => { bg(g, w, h); tx(g, 'COMO COMEÇOU?', w / 2, 60, 46); const V = [['1', 'QUEIMA DE LIXO (versão oficial)'], ['2', 'CINZA QUENTE'], ['3', 'FOGO DE 1932: LENDA']];
  V.forEach(([n, s], i) => { if (k > i * 0.25) { tx(g, n, 50, 160 + i * 100, 50, '#e0302a', 'bold', 'center'); tx(g, s, 90, 160 + i * 100, 30, '#241726', 'bold', 'left'); } }); };

// ---------------- quadro inteiro: o conteúdo de cada papel depende de ONDE a história está (continuidade), não da tomada ----------------
const board = (f, t) => {
  const k = (a, b) => clamp((f - a) / Math.max(1, b - a));
  const ano = f < P(127) ? 1962 : f < P(135) ? 1969 : f < P(147) ? 1979 : f < P(169) ? 1981 : f < P(175) ? 1983 : f < P(189) ? 1984 : f < P(195) ? 1992 : f < P(201) ? 2002 : f < P(208) ? 2013 : 2020;
  let [x, y, w, h] = L('mapa');
  if (f < P(237)) paper('mapa', x, y, w, h, `m|${q(k(P(4), P(4) + 40), 10)}`, (g, W, H) => drawMapa(g, W, H, k(P(4), P(4) + 40)));
  else paper('mapa', x, y, w, h, `dz|${q(k(P(238), P(240)), 12)}`, (g, W, H) => drawDezenas(g, W, H, k(P(238), P(240))));
  [x, y, w, h] = L('linha'); paper('linha', x, y, w, h, `l|${ano}`, (g, W, H) => drawLinha(g, W, H, ano));
  [x, y, w, h] = L('doc'); paper('doc', x, y, w, h, `d|${q(k(P(106), P(107) + 20), 10)}`, (g, W, H) => drawDoc(g, W, H, k(P(106), P(107) + 20)));
  [x, y, w, h] = L('placar');
  if (f < P(83)) paper('placar', x, y, w, h, `v|${q(k(P(58), P(66)), 8)}`, (g, W, H) => drawVersoes(g, W, H, f < P(58) ? 0 : k(P(58), P(66))));
  else { const st = { x: (f >= P(96) ? 1 : 0) + (f >= P(105) ? 1 : 0) + (f >= P(112) ? 1 : 0), tally: f >= P(116) ? Math.min(8, 3 + Math.floor(k(P(116), P(117) + 30) * 5)) : 0 };
    paper('placar', x, y, w, h, `p|${st.x}|${st.tally}`, (g, W, H) => drawPlacar(g, W, H, st)); }
  [x, y, w, h] = L('custo');
  const cst = f < P(86) ? { a: 0 } : f < P(116) ? { a: 30000 * easeOut(k(P(86), P(87) + 25)) } : f < P(171) ? { a: 30000, b: 3.3e6 * easeOut(k(P(117), P(117) + 40)), by: '1962–78', bar: 0.005 }
    : { a: 30000, b: f < P(173) ? 3.3e6 : 663e6 * easeOut(k(P(173), P(173) + 50)), by: f < P(173) ? '1962–78' : '1983', bar: f < P(173) ? 0.005 : easeOut(k(P(173), P(173) + 50)) };
  paper('custo', x, y, w, h, `c|${Math.round(cst.a)}|${cst.b === undefined ? '-' : Math.round(cst.b / 1e4)}|${cst.by}|${q(cst.bar ?? 0, 30)}`, (g, W, H) => drawCusto(g, W, H, cst));
  [x, y, w, h] = L('pop'); if (f >= P(208)) paper('pop', x, y, w, h, `po|${q(k(P(208), P(210) + 10), 14)}`, (g, W, H) => drawPop(g, W, H, k(P(208), P(210) + 10)));
  [x, y, w, h] = L('noticia');
  if (f >= P(164) && f < P(228)) paper('noticia', x, y, w, h, `n|${q(t, 6)}`, (g, W, H) => drawNoticia(g, W, H, q(t, 6)));
  else if (f >= P(228)) paper('noticia', x, y, w, h, `tp|${q(k(P(231), P(233) + 20), 8)}`, (g, W, H) => drawTempo(g, W, H, k(P(231), P(233) + 20)));
  [x, y, w, h] = L('cheque'); if (f >= P(175)) paper('cheque', x, y, w, h, `ch|${f >= P(176) + 20 ? 1 : 0}`, (g, W, H) => drawCheque(g, W, H, f >= P(176) + 20 ? 1 : 0));
  [x, y, w, h] = L('cep'); if (f >= P(195)) paper('cep', x, y, w, h, `cp|${q(k(P(196) + 10, P(196) + 24), 8)}`, (g, W, H) => drawCep(g, W, H, k(P(196) + 10, P(196) + 24)));
};

// ---------------- ajudantes de elenco ----------------
const TODD = { ...K.KID_PERCY, jacket: '#3a6ab0', cap: '#c9373a' }, ERIC = { ...K.KID_PERCY, jacket: '#c9373a', cap: '#2b2c32', skin: K.KID_PERCY.skin };
const person = (id, o, x, z, f, seed, opts = {}, extra = {}) => card(id, o, x, z, alive(f, seed, opts), extra);
const walking = (id, o, x0, x1, z, f, a, b, seed, opts = {}, extra = {}) => { const k = seg(f, a, b), wl = k > 0 && k < 1 ? walkLegs(f / 30 + seed, 1.8, 0.4) : { legs: {}, bob: 0 };
  card(id, o, lerp(x0, x1, k), z, alive(f, seed, { ...opts, legs: wl.legs }), { ...extra, y: (extra.y || 0) + wl.bob, flip: extra.flip ?? x1 < x0 }); };
const fire = (id, x, y, z, s, t, o = {}) => fx(id, x, y, z, s, `fl|${q(t, 12)}|${o.face ? 1 : 0}`, (p) => flameFx(p, q(t, 12), o));
const smokeAt = (id, x, y, z, s, t, d = 1) => fx(id, x, y, z, s, `sm|${q(t, 10)}|${q(d, 4)}`, (p) => smokeFx(p, q(t, 10), d));
const steamAt = (id, x, y, z, s, t) => fx(id, x, y, z, s, `st|${q(t, 10)}`, (p) => steamFx(p, q(t, 10)));
const stampAt = (id, x, y, z, s, f, f0, txt, col = '#c0302a', size = 40, w = 290) => { if (f < f0) return; const k = seg(f, f0, f0 + 8); fx(id, x, y, z, s, `stp|${txt}|${q(k, 10)}`, (p) => stampTxt(p, k, txt, col, size, w)); };
const label = (id, x, y, z, s, txt, col, size) => fx(id, x, y, z, s, `lb|${txt}|${col}|${size}`, (p) => labelFx(p, txt, col, size));
const popIn = (f, f0, n = 10) => spring(seg(f, f0, f0 + n), 8, 4);
const teacher = (f, x, expr = 'smile', pointUp = false) => person('tc', K.TEACHER, x, 0.9, f, 71, { expr, look: -0.4, prop: { kind: 'ruler', side: 1 }, arms: [{ a: 8, e: 6 }, { a: pointUp ? 150 : 110, e: 20, front: true }] }, { flip: true });
const residents = (f, t, n, x0 = -8, opts = {}) => { for (let i = 0; i < n; i++) { const dir = i % 2 ? -1 : 1, sp = 0.6 + 0.2 * rnd(i, 1), x = x0 + i * 3.2 + dir * ((f / 30 * sp) % 6), wl = walkLegs(t + i, 1.7, 0.35);
  card('rs' + i, K.TOWN(i + 2), x, 0.8 - 1.4 * (i % 3) + (opts.dz || 0), alive(f, 20 + i, { expr: opts.expr || ['smile', 'grin', 'neutral'][i % 3], look: dir * 0.4, legs: wl.legs, prop: opts.props?.[i] }), { y: wl.bob, flip: dir < 0, res: 'mid' }); } };

// ---------------- LISTA DE TOMADAS (declarativa) ----------------
// set: rua | aterro | mina | escritorio | quadro | tanque | quintal | estrada.   cam: órbita (ver tomadas.js).
const RUA = 'rua', ATE = 'aterro', MIN = 'mina', ESC = 'escritorio', QD = 'quadro', TQ = 'tanque', QT = 'quintal', ES = 'estrada';
const SET = { rua: { luz: 'town', c: [1, 0] }, aterro: { luz: 'dump', c: [DX, 0] }, mina: { luz: 'mine', c: [MX, 0] }, escritorio: { luz: 'office', c: [OX, 0] },
  quadro: { luz: 'board', c: [BX, 0] }, tanque: { luz: 'mine', c: [TX, 0] }, quintal: { luz: 'winter', c: [YX, 0] }, estrada: { luz: 'town', c: [RX, 0] } };
const SMK = [[-0.2, 0.3, 0.9], [2.6, -0.8, 0.8], [-3.4, 0.9, 0.8], [5.5, 0.4, 0.9]];
const mineTop = [MX + 3, 10, -1];
const LISTA = [
  // ===== ABERTURA =====
  { id: 'A01', de: 0, set: RUA, cam: { alvo: [0.3, 1.0, 0.2], d: [4.4, 6.4], yaw: [14, 4], alt: [6, 10], fov: 34 }, kicks: [[0, 0.4], [1, 0.9]], dof: 7, nota: 'rua rachada fumegando, morador pulando; coluna de fumaça estoura',
    el: (f, t, u, s) => { walker(f, t, lerp(-0.4, 0.8, u), { expr: 'frantic', look: 0.4 }); smokes(t, SMK); const fc = P(0) + 30; if (f >= fc - 6) { const k = seg(f, fc - 6, fc + 22); fx('col', 0.1, 2.4, -0.4, 1.7, `col|${q(k, 14)}|${q(t, 10)}`, (p) => columnFx(p, k, q(t, 10))); } } },
  { id: 'A02', de: 2, set: RUA, cam: { alvo: [1, 1.3, -2.2], d: [17, 15], yaw: [-24, -10], alt: [12, 9], fov: 34 }, dof: 3, nota: 'a rua toda fumegando; dois moradores olham',
    el: (f, t) => { smokes(t, [...SMK, [-6, -1.8, 1.3], [7.2, -1.0, 1.2], [-10, 0.6, 1.1], [11, -0.4, 1.2]]); person('m1', K.TOWN(2), -2.2, -2.2, f, 21, { expr: 'shock', look: 0.4 }); person('m2', K.TOWN(3), 4.2, -2.0, f, 22, { expr: 'nervous', look: -0.3 }); walker(f, t, 0.9); } },
  { id: 'A03', de: 4, set: QD, cam: { alvo: [at('mapa')[0], 4.3, -1.34], d: [4.6, 3.9], yaw: [-8, 4], alt: [2, 0], fov: 34 }, dof: 4, nota: 'mapa: Centrália, Pensilvânia, EUA', el: (f, t) => {} },
  { id: 'A04', de: 6, set: MIN, cam: { alvo: [MX + 0.6, 6.0, -1], d: [12.5, 10.5], yaw: [0, 3], alt: [2, 1], fov: 34 }, dof: 2, nota: 'corte do subsolo: os túneis queimando hoje', el: (f, t) => flamesInTunnels(f, t, 1, 1) },
  { id: 'A05', de: 9, set: ATE, cam: { alvo: [DX + 10.5, 1.6, 4.5], d: [8, 7], yaw: [34, 24], alt: [10, 8], fov: 34 }, kicks: [[9, 0.5]], dof: 5, nota: 'cavou: escavadeira', el: (f, t) => { worldExc = t * 0.35; } },
  { id: 'A06', de: 10, set: MIN, cam: { alvo: [MX + 1.6, 8.6, -1], d: [8.4, 7.8], yaw: [6, 0], alt: [3, 2], fov: 34 }, kicks: [[10, 0.4]], dof: 4, nota: 'inundou: furos despejando lama', bores: true,
    el: (f, t) => { [-2.0, 1.0, 4.0].forEach((x, i) => fx('dr' + i, MX + x, 9.2, -0.8, 0.9, `dr|${q(t + i * 0.3, 10)}`, (p) => dropsFx(p, q(t + i * 0.3, 10)))); flamesInTunnels(f, t, 1, 0.8); } },
  { id: 'A07', de: 11, set: MIN, cam: { alvo: [MX + 3.2, 10.8, -1.4], d: [7.8, 7.0], yaw: [-6, 2], alt: [4, 3], fov: 34 }, kicks: [[11, 0.4]], dof: 4, nota: 'abriu valas', trench: true,
    el: (f, t) => { for (let i = 0; i < 2; i++) person('dg' + i, K.DIGGER(i), MX + 2.4 + i * 1.6, -1.6, f, 50 + i, { expr: 'stern', prop: { kind: 'shovel', side: 1 }, arms: [{ a: 30 + 30 * Math.sin(t * 5 + i), e: 60 }, { a: 60 + 30 * Math.sin(t * 5 + i), e: 40, front: true }] }, { y: 12 }); flamesInTunnels(f, t, 1, 1); } },
  { id: 'A08', de: 12, set: ESC, cam: { alvo: [OX + 0.4, 1.7, -1.2], d: [4.2, 3.6], yaw: [10, 2], alt: [6, 4], fov: 34 }, kicks: [[12, 0.5]], dof: 6, nota: 'gastou milhões',
    el: (f, t, u, s) => { person('of', K.OFFICIAL, OX + 0.4, -1.5, f, 14, { expr: 'shock', prop: { kind: 'bills', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 140, e: 40, front: true }] });
      for (let i = 0; i < 7; i++) { const a = s.a + i * 3, k = seg(f, a, a + 26); if (f < a) continue; fx('b' + i, OX + 0.4 + (i - 3) * 0.4 * k, 1.6 + 1.5 * Math.sin(Math.PI * Math.min(1, k * 0.8)) - 0.5 * k, -0.4, 0.28, `bill|${i}`, (p) => billFx(p, i * 0.7), k * 4 + i); } } },
  { id: 'A09', de: 13, set: RUA, demol: [0, 0.45], cam: { alvo: [2, 1.2, -1.5], d: [12, 10.5], yaw: [16, 8], alt: [8, 7], fov: 34 }, dof: 4, nota: 'a cidade vai embora (casas sumindo, gente com malas)',
    el: (f, t, u) => { smokes(t, SMK, 0.7); for (let i = 0; i < 3; i++) walking('lv' + i, K.TOWN(2 + i), -2 + i * 1.6, 6 + i * 1.6, 0.6 - 0.5 * i, f, PH[13].f0 - 10, PH[15].f0 + 20, 30 + i, { expr: 'sheepish', look: 0.6, prop: { kind: 'suitcase', side: 1 } }); } },
  { id: 'A10', de: 15, set: RUA, cam: { alvo: [2.2, 1.4, -2.9], d: [5.4, 4.3], yaw: [-6, 0], alt: [6, 5], fov: 34 }, dof: 6, nota: 'alguns se recusaram a sair: a vovó na varanda',
    el: (f, t) => { person('gr', K.GRANNY, 2.2, -2.9, f, 40, { expr: 'stubborn', look: 0.1, arms: [{ a: 30, e: 140, front: true }, { a: 30, e: 140, front: true }] }, { y: 0.25 }); smokes(t, [[0.0, -0.6, 0.7], [4.4, -0.4, 0.7]]); } },
  { id: 'A11', de: 16, set: MIN, cam: { alvo: [MX + 1.0, 5.6, -1], d: [4.2, 3.2], yaw: [0, 0], alt: [2, 1], fov: 34 }, dof: 8, nota: 'o fogo tem cara: ninguém consegue apagar',
    el: (f, t) => { fx('chef', MX + 1.0, 5.85, -0.7, 0.85, `ch|${q(t, 12)}`, (p) => flameFx(p, q(t, 12), { face: true, chew: q(t * 2, 12) % 1, wink: Math.sin(t * 2) > 0.9 })); flamesInTunnels(f, t, 1, 0.4); } },
  { id: 'A12', de: 18, set: RUA, cam: { alvo: [-1.6, 0.6, -2.4], d: [3.6, 2.6], yaw: [24, 12], alt: [10, 6], fov: 34 }, dof: 8, nota: 'uma coisa que você joga fora toda semana: o saco de lixo na calçada',
    el: (f, t, u) => { fx('bag', -1.6, 0.42, -2.3, 0.5, 'bag', (p) => bagFx(p, 0)); walking('vz', K.TOWN(5), -6.5, -4.2, -4.0, f, P(18) - 30, P(18) + 30, 60, { expr: 'smile', look: 0.3 }); } },
  // ===== CAP 1: UMA CIDADE EM CIMA DE CARVÃO =====
  { id: 'B01', de: 19, set: RUA, era: 'antes', cam: { alvo: [-3.2, 1.6, 2.4], d: [5.0, 6.4], yaw: [-30, -10], alt: [4, 10], fov: 34 }, dof: 6, nota: 'placa CENTRALIA (1962, sem fumaça)',
    el: (f, t) => residents(f, t, 3, -6) },
  { id: 'B02', de: 21, set: RUA, era: 'antes', cam: { alvo: [0, 1.3, -2], d: [18, 16], yaw: [-8, 6], alt: [10, 9], fov: 34 }, dof: 2, nota: 'a cidade viva: ~1.100 moradores', el: (f, t) => residents(f, t, 7, -10) },
  { id: 'B03', de: 23, set: RUA, era: 'antes', cam: { alvo: [[-6, 5.5, -26], [-6, 4, -14]], d: [26, 20], yaw: [0, 6], alt: [8, 6], fov: 34 }, dof: 2, nota: 'igreja no morro, escola, bar', el: (f, t) => residents(f, t, 5, -8) },
  { id: 'B04', de: 26, set: RUA, era: 'antes', cam: { alvo: [20.5, 1.8, -3.4], d: [9.5, 8.2], yaw: [-22, -14], alt: [6, 5], fov: 34 }, dof: 5, nota: 'o posto de gasolina',
    el: (f, t) => { person('fr', K.NEIGHBOR(1), 19.2, -3.4, f, 61, { expr: 'smile', look: 0.4, arms: [{ a: 8, e: 6 }, { a: 150, e: 20 }] }); residents(f, t, 2, 14); } },
  { id: 'B05', de: 27, set: RUA, era: 'antes', cam: { alvo: [2.2, 1.2, -2.6], d: [7, 5.2], yaw: [10, 2], alt: [8, 2], fov: 34 }, dof: 5, nota: 'cidadezinha normal… com um detalhe (câmera desce)',
    el: (f, t) => { person('gr', K.GRANNY, 2.2, -2.9, f, 40, { expr: 'smile', look: 0.3, prop: { kind: 'mug', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 40, e: 110, front: true }] }, { y: 0.25 });
      const kk = walkLegs(t, 2.4, 0.5); card('kid', TODD, lerp(-1, 4, (t * 0.2) % 1), 0.5, alive(f, 62, { expr: 'grin', legs: kk.legs, arms: [{ a: 120, e: 30 }, { a: 120, e: 30 }] }), { y: kk.bob }); } },
  { id: 'B06', de: 29, set: MIN, cam: { alvo: [[MX + 3, 13.6, -2.6], [MX + 1, 6.8, -1]], d: [12, 13], yaw: [0, 0], alt: [14, 2], fov: 34 }, dof: 2, nota: 'em cima de carvão: a câmera desce das casas para as camadas', el: () => {} },
  { id: 'B07', de: 30, set: MIN, cam: { alvo: [MX - 1.2, 5.6, -0.8], d: [3.6, 3.0], yaw: [-6, 4], alt: [2, 1], fov: 34 }, dof: 8, nota: 'antracito: o mais duro, queima devagar',
    el: (f, t) => { fx('coal', MX - 1.2, 5.6, -0.6, 1.1, `co|${q(t, 8)}|${f >= P(33) ? 1 : 0}`, (p) => coalFx(p, q(t, 8), f >= P(33) ? 1 : 0)); if (f >= P(31)) { const g2 = popIn(f, P(31)); label('lb', MX - 1.2, 6.25, -0.5, 0.7 * g2, 'ANTRACITO', '#ffe27a', 54); } } },
  { id: 'B08', de: 34, set: MIN, cam: { alvo: [MX + 0.4, 5.6, -1], d: [6.4, 5.6], yaw: [8, -4], alt: [2, 2], fov: 34 }, dof: 5, nota: 'mineiros trabalhando: o carvão pagava as contas',
    el: (f, t) => { for (let i = 0; i < 3; i++) person('mn' + i, K.DIGGER(i), MX - 1.6 + i * 1.7, -0.7, f, 80 + i, { expr: ['grin', 'stern', 'smile'][i], prop: { kind: 'hammer', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 90 + 50 * Math.abs(Math.sin(t * 4 + i)), e: 40, front: true }] }, { y: 5.25, s: 0.4, blob: false }); } },
  { id: 'B09', de: 36, set: MIN, cam: { alvo: [MX + 1, 7.6, -1], d: [15, 14], yaw: [-4, 4], alt: [6, 4], fov: 34 }, dof: 2, nota: 'casas em cima, túneis embaixo',
    el: (f, t) => { for (let i = 0; i < 4; i++) { const y = MINE.tunnels[i % 3][0] + 0.05, x = MX - 5 + ((t * 0.5 + i * 3) % 11); person('mm' + i, K.DIGGER(i), x, -0.7, f, 85 + i, { expr: 'stern', legs: walkLegs(t + i).legs }, { y, s: 0.38, blob: false }); } } },
  { id: 'B10', de: 38, set: MIN, cam: { alvo: [MX + 0.6, 6.4, -1], d: [9.5, 8.4], yaw: [0, -4], alt: [2, 2], fov: 34 }, dof: 3, vig: 0.4, nota: 'a mina fecha: os mineiros vão embora, a luz cai',
    el: (f, t, u) => { for (let i = 0; i < 3; i++) person('mm' + i, K.DIGGER(i), MX - 1 + i * 1.4 + 6 * easeIn(u), -0.7, f, 85 + i, { expr: 'sheepish', legs: walkLegs(t + i).legs }, { y: 5.25, s: 0.38, blob: false }); } },
  { id: 'B11', de: 42, set: MIN, cam: { alvo: [[MX - 4, 7.9, -1], [MX + 4, 7.9, -1]], d: [3.4, 3.4], yaw: [0, 0], alt: [2, 2], fov: 34 }, dof: 8, vig: 0.45, nota: 'labirinto de túneis vazios com ar circulando',
    el: (f, t) => { for (let i = 0; i < 3; i++) fx('air' + i, MX - 5 + i * 4.5, 8.05, -0.7, 0.7, `air|${q(t + i, 10)}`, (p) => airFx(p, q(t + i, 10))); } },
  { id: 'B12', de: 44, set: MIN, cam: { alvo: [MX + 0.4, 6.4, -1], d: [11, 10], yaw: [4, -2], alt: [3, 2], fov: 34 }, dof: 2, nota: 'tudo que um fogo precisa: COMIDA + AR',
    el: (f, t) => { if (f >= P(46)) { label('lc', MX - 3.6, 5.95, -0.5, 0.9 * popIn(f, P(46)), 'COMIDA', '#ff9a3a', 56); } if (f >= P(47)) { label('la', MX + 3.6, 8.35, -0.5, 0.9 * popIn(f, P(47)), 'AR', '#dff4ff', 64); for (let i = 0; i < 2; i++) fx('air' + i, MX + 1.6 + i * 3.5, 8.05, -0.7, 0.6, `air|${q(t + i, 10)}`, (p) => airFx(p, q(t + i, 10))); } } },
  { id: 'B13', de: 48, set: ATE, cam: { alvo: [DX - 0.6, 1.2, -1.2], d: [3.6, 3.0], yaw: [-10, 6], alt: [22, 16], fov: 34 }, dof: 9, nota: 'só faltava a faísca', el: (f, t) => { fx('sp', DX - 0.6, 1.0, -1.0, 0.5, `sp|${q(t, 12)}`, (p) => sparkFx(p, q(t, 12))); } },
  // ===== CAP 2: O LIXO DE MAIO DE 1962 =====
  { id: 'C01', de: 49, set: QD, cam: { alvo: [[BX - 1.5, 5.95, -1.34], [BX - 2.6, 5.95, -1.34]], d: [4.6, 4.2], yaw: [-4, 2], alt: [0, 0], fov: 34 }, dof: 4, nota: 'linha do tempo: MAIO DE 1962', el: (f) => teacher(f, BX - 5.6, 'think', true) },
  { id: 'C02', de: 50, set: ATE, cam: { alvo: [DX - 4, 1.2, -5], d: [14, 12], yaw: [-30, -22], alt: [10, 8], fov: 34 }, dof: 3, nota: 'na beira da cidade, perto do cemitério', el: (f, t) => smokeAt('sm', DX - 1, 1.4, -1.6, 0.6, t, 0.3) },
  { id: 'C03', de: 52, set: MIN, cam: { alvo: [MX + MINE.shaftX, 10.4, -1], d: [6.4, 5.4], yaw: [8, 0], alt: [6, 4], fov: 34 }, dof: 5, nota: 'o buraco: ~20 m de largura, ~15 m de fundo',
    el: (f, t) => { if (f >= P(54)) { const k = seg(f, P(54), P(54) + 30); fx('rul', MX + MINE.shaftX + 1.4, 9.6, -0.6, 2.6, `rul|${q(k, 14)}`, (p) => rulerFx(p, k, '15 M')); } } },
  { id: 'C04', de: 55, set: ATE, cam: { alvo: [DX + 0.2, 1.3, -0.6], d: [8.0, 7.0], yaw: [-14, -6], alt: [12, 9], fov: 34 }, dof: 5, nota: 'a prefeitura usava como lixão',
    el: (f, t, u) => { for (let i = 0; i < 2; i++) person('wk' + i, K.NAVVY(i), DX + 0.4 + i * 1.3, 1.4, f, 90 + i, { expr: 'grin', arms: [{ a: 120, e: 30 }, { a: 120, e: 30 }] }); const k = (t * 0.7) % 1; fx('bg', DX + 1.6 - 2.2 * k, 2.2 + 1.2 * Math.sin(Math.PI * k), -1.2, 0.35, 'bag', (p) => bagFx(p, 0), k * 6); } },
  { id: 'C05', de: 56, set: ATE, cam: { alvo: [DX - 0.6, 1.4, -1.6], d: [6.4, 5.2], yaw: [-6, 4], alt: [18, 14], fov: 34 }, kicks: [[57, 0.6]], dof: 6, nota: 'o lixo pegou fogo',
    el: (f, t) => { const k = seg(f, P(57) - 4, P(57) + 30); if (f >= P(57) - 4) { fire('f0', DX - 1.2, 1.4, -0.4, 0.4 + 0.7 * k, t); fire('f1', DX - 0.2, 1.0, -0.8, 0.3 + 0.5 * k, t + 0.4); smokeAt('sm', DX - 1, 3.0, -1.4, 1.2, t, k); } } },
  { id: 'C06', de: 58, set: QD, cam: { alvo: [at('placar')[0], 3.75, -1.34], d: [5.0, 4.4], yaw: [6, -2], alt: [0, 0], fov: 34 }, dof: 4, nota: 'como começou? três versões', el: (f) => teacher(f, BX + 1.6, 'think') },
  { id: 'C07', de: 61, set: ATE, cam: { alvo: [DX - 0.4, 1.3, -0.6], d: [5.4, 4.6], yaw: [12, 4], alt: [12, 9], fov: 34 }, dof: 6, nota: 'versão oficial: queima de lixo de propósito',
    el: (f, t) => { person('fm', K.FIREMAN(0), DX + 0.3, 0.3, f, 11, { expr: 'proud', look: -0.6, prop: { kind: 'torch', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 110, e: 30, front: true }] }, { flip: true }); fire('f0', DX - 1.2, 1.3, -0.4, 0.7, t); smokeAt('sm', DX - 1, 2.8, -1.2, 1.0, t, 0.8); } },
  { id: 'C08', de: 63, set: ATE, cam: { alvo: [DX - 0.2, 1.2, -0.6], d: [5.0, 4.4], yaw: [-14, -4], alt: [12, 9], fov: 34 }, dof: 6, nota: 'outra versão: cinza quente',
    el: (f, t, u) => { person('ash', K.NAVVY(2), DX + 0.6, 0.2, f, 95, { expr: 'whistle', look: -0.5, prop: { kind: 'bucket', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 60 + 60 * u, e: 30, front: true }] }, { flip: true }); if (u > 0.5) fx('ash', DX - 0.4, 1.0, -0.4, 0.5, `sp|${q(t, 12)}`, (p) => sparkFx(p, q(t, 12))); } },
  { id: 'C09', de: 64, set: MIN, cam: { alvo: [MX - 2, 6.4, -1], d: [7, 6.2], yaw: [-4, 4], alt: [2, 2], fov: 34 }, dof: 4, sepia: true, nota: '"o fogo já estava lá desde os anos 30": LENDA',
    el: (f, t) => { fx('cal', MX - 3.6, 7.4, -0.6, 0.7, 'cal|1932', (p) => calFx(p, '1932?')); stampAt('stp', MX - 1, 6.6, -0.5, 0.9, f, P(66), 'LENDA', '#c0302a', 56, 240); } },
  { id: 'C10', de: 67, set: ATE, cam: { alvo: [DX - 0.4, 1.3, -0.8], d: [7.4, 6.4], yaw: [16, 8], alt: [14, 10], fov: 34 }, dof: 5, nota: 'jogaram água',
    el: (f, t) => { for (let i = 0; i < 2; i++) person('fm' + i, K.FIREMAN(i), DX + 1.0 + i * 1.4, 0.4 + 0.3 * i, f, 12 + i, { expr: 'stern', look: -0.5, prop: { kind: 'hose', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 80, e: 10, front: true }] }, { flip: true }); steamAt('st', DX - 1.0, 1.8, -0.8, 1.1, t); fire('f0', DX - 1.4, 1.1, -0.5, 0.4, t); } },
  { id: 'C11', de: 70, set: ATE, cam: { alvo: [DX - 0.4, 1.2, -1.0], d: [6.6, 5.8], yaw: [-10, -2], alt: [14, 10], fov: 34 }, dof: 5, nota: 'cobriram com argila; parecia apagado',
    el: (f, t, u) => { for (let i = 0; i < 2; i++) person('dg' + i, K.DIGGER(i), DX + 0.8 + i * 1.5, 0.3, f, 50 + i, { expr: f >= P(71) ? 'proud' : 'stern', look: -0.5, prop: { kind: 'shovel', side: 1 }, arms: [{ a: 30 + 30 * Math.sin(t * 5 + i), e: 60 }, { a: 60 + 30 * Math.sin(t * 5 + i), e: 40, front: true }] }, { flip: true });
      if (f < P(71)) smokeAt('sm', DX - 1, 1.8, -1.2, 0.8, t, 0.5); } },
  { id: 'C12', de: 72, set: MIN, cam: { alvo: [MX + MINE.shaftX, 10.9, -1], d: [6.0, 4.8], yaw: [0, 0], alt: [4, 2], fov: 34 }, kicks: [[72, 0.8]], dof: 6, nota: 'NÃO ESTAVA: a brasa embaixo do monte',
    el: (f, t) => fire('f0', MX + MINE.shaftX, 11.4, -0.6, 0.45, t, { face: true, wink: true }) },
  { id: 'C13', de: 73, set: MIN, cam: { alvo: [MX + MINE.shaftX + 1, 9.4, -1], d: [8.6, 7.8], yaw: [6, 0], alt: [3, 2], fov: 34 }, dof: 4, nota: 'paredes sem proteção davam para os túneis: o fogo desce',
    el: (f, t) => { const d = easeIn(seg(f, P(73), P(76))), y = lerp(11.6, 7.9, d); fire('f0', MX + MINE.shaftX, y, -0.6, 0.45, t, { face: true }); if (f >= P(76)) flamesInTunnels(f, t, seg(f, P(76), P(76) + 40), 0.4); } },
  { id: 'C14', de: 77, set: MIN, cam: { alvo: [MX + 0, 7.6, -1], d: [9, 8.2], yaw: [-4, 4], alt: [2, 2], fov: 34 }, dof: 3, nota: 'dois meses depois: ~60 m',
    el: (f, t, u) => { flamesInTunnels(f, t, 1, lerp(0.3, 0.7, u)); if (f >= P(78)) { const g2 = popIn(f, P(78)); fx('arr', MX + 1.6, 8.9, -0.5, 0.6 * g2, 'arr60', (p) => arrowR(p, '60 M')); } } },
  { id: 'C15', de: 79, set: MIN, cam: { alvo: [MX + 3.6, 5.6, -1], d: [4.6, 4.0], yaw: [0, 4], alt: [2, 1], fov: 34 }, dof: 6, nota: 'gases chegam às minas ativas',
    el: (f, t) => { for (let i = 0; i < 2; i++) person('mn' + i, K.DIGGER(i), MX + 3.0 + i * 1.3, -0.7, f, 80 + i, { expr: f >= P(79) + 20 ? 'gag' : 'stern', look: -0.4, arms: [{ a: 8, e: 6 }, { a: 140, e: 150 }] }, { y: 5.25, s: 0.4, blob: false });
      fx('gas', MX + 2.2, 5.9, -0.6, 0.9, `gas|${q(t, 10)}`, (p) => gasFx(p, q(t, 10))); } },
  { id: 'C16', de: 80, set: MIN, cam: { alvo: [MX + MINE.shaftX, 12.4, -1.5], d: [7.6, 6.6], yaw: [14, 6], alt: [6, 5], fov: 34 }, dof: 5, nota: '23 minas fechadas, 140 sem emprego',
    el: (f, t, u) => { for (let i = 0; i < 3; i++) walking('mw' + i, K.DIGGER(i), MX + MINE.shaftX - 0.5 + i * 0.9, MX + MINE.shaftX + 4 + i * 0.9, -2.0, f, P(80), P(82), 86 + i, { expr: 'sheepish' }, { y: 12 }); stampAt('stp', MX + MINE.shaftX, 13.6, -1.6, 0.9, f, P(80) + 10, 'FECHADA', '#c0302a', 48, 280); } },
  { id: 'C17', de: 82, set: ESC, cam: { alvo: [OX + 0.4, 1.7, -1.2], d: [4.4, 3.6], yaw: [-8, 0], alt: [6, 4], fov: 34 }, dof: 6, nota: 'o lixo virou problema do estado (saco fumegando na mesa)',
    el: (f, t) => { person('of', K.OFFICIAL, OX + 0.6, -1.5, f, 14, { expr: f >= P(82) + 30 ? 'shock' : 'neutral', look: -0.3 }); fx('bag', OX - 0.3, 1.45, -0.9, 0.32, 'bag', (p) => bagFx(p, 0)); smokeAt('sm', OX - 0.3, 1.9, -0.95, 0.4, t, 0.6); } },
  // ===== CAP 3: TRINTA MIL DÓLARES =====
  { id: 'D01', de: 83, set: ESC, cam: { alvo: [OX + 0.4, 1.7, -1.2], d: [5.2, 4.2], yaw: [14, 6], alt: [8, 6], fov: 34 }, dof: 6, nota: 'o estado faz as contas: plano simples',
    el: (f, t) => { person('of', K.OFFICIAL, OX + 0.4, -1.5, f, 14, { expr: 'proud', look: 0.2, prop: { kind: 'plan', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 70, e: 60, front: true }] }); person('en', K.NAVVY(1), OX - 1.4, -1.2, f, 96, { expr: 'think', look: 0.5 }); } },
  { id: 'D02', de: 86, set: QD, cam: { alvo: [at('custo')[0], 5.0, -1.34], d: [4.7, 4.1], yaw: [-6, 2], alt: [0, 0], fov: 34 }, dof: 4, nota: 'US$ 30 mil', el: (f) => teacher(f, BX + 5.2, 'grin') },
  { id: 'D03', de: 89, set: QD, cam: { alvo: [at('custo')[0] + 0.1, 5.1, -1.34], d: [4.0, 3.5], yaw: [-10, -2], alt: [0, 0], fov: 34 }, dof: 6, nota: 'guarda esse número', el: (f) => teacher(f, BX + 5.6, 'smug', true) },
  { id: 'D04', de: 90, set: ATE, cam: { alvo: [DX + 10.0, 1.4, 4.5], d: [10, 8.6], yaw: [44, 30], alt: [10, 8], fov: 34 }, dof: 4, nota: 'PLANO A: cavar (escavadeiras, 40 mil m³)', exc: true,
    el: (f, t) => { for (let i = 0; i < 4; i++) { const k = (t * 0.4 + i * 0.25) % 1; fx('dirt' + i, DX + 8.0 + 2 * k, 1.4, 3.2 - i * 0.3, 0.4, `dt|${q(t + i, 8)}`, (p) => dustFx(p, k)); } } },
  { id: 'D05', de: 93, set: ATE, cam: { alvo: [DX + 8.6, 1.4, 5.8], d: [6.2, 5.4], yaw: [40, 30], alt: [8, 6], fov: 34 }, dof: 6, nota: 'em outubro pararam; os técnicos olham',
    el: (f, t) => person('tc2', K.OFFICIAL, DX + 8.2, 6.2, f, 97, { expr: 'think', look: -0.6, prop: { kind: 'notepad', side: 1 } }, { flip: true }) },
  { id: 'D06', de: 96, set: MIN, cam: { alvo: [MX + 1.6, 8.4, -1], d: [9, 8], yaw: [-6, 2], alt: [3, 2], fov: 34 }, dof: 3, nota: 'o fogo já tinha passado da escavação: PLANO A ✗',
    el: (f, t, u) => { const xf = lerp(1.0, 5.0, easeOut(u)); for (let i = 0; i < 4; i++) fire('fa' + i, MX + xf - i * 1.0, 7.95, -0.8, 0.5 - 0.06 * i, t + i * 0.3, { face: i === 0, chew: q(t * 2, 12) % 1 }); stampAt('stp', MX - 2.4, 10.4, -0.5, 1.0, f, P(97), 'PLANO A ✗', '#c0302a', 48, 290); } },
  { id: 'D07', de: 98, set: MIN, bores: true, cam: { alvo: [MX + 1.2, 8.6, -1], d: [9.6, 8.6], yaw: [8, 0], alt: [5, 3], fov: 34 }, dof: 3, nota: 'PLANO B: 80 furos, despejar rejeito para tirar o ar',
    el: (f, t) => { [-2.0, -0.5, 1.0, 2.5, 4.0, 5.5].forEach((x, i) => fx('dr' + i, MX + x, 9.4, -0.8, 0.8, `dr|${q(t + i * 0.2, 10)}`, (p) => dropsFx(p, q(t + i * 0.2, 10)))); flamesInTunnels(f, t, 1, 0.8); } },
  { id: 'D08', de: 102, set: ATE, luz: 'winter', cam: { alvo: [DX + 0.6, 1.3, -0.4], d: [5.6, 4.8], yaw: [-12, -4], alt: [12, 9], fov: 34 }, dof: 6, nota: 'falta água, inverno, o dinheiro acaba',
    el: (f, t) => { for (let i = 0; i < 2; i++) person('fm' + i, K.FIREMAN(i), DX + 0.2 + i * 1.5, 0.3, f, 12 + i, { expr: f >= P(104) ? 'pained' : 'nervous', look: -0.4, tilt: 4 * Math.sin(t * 30 + i), prop: { kind: 'hose', side: 1 } });
      for (let i = 0; i < 3; i++) fx('sn' + i, DX - 1.5 + i * 2.2, 2.4, 0.6, 1.4, `sn|${q(t + i, 10)}`, (p) => snowFx(p, q(t + i, 10))); if (f >= P(104)) { for (let i = 0; i < 3; i++) { const k = seg(f, P(104) + i * 4, P(104) + 30 + i * 4); fx('b' + i, DX + 1 + 1.5 * k, 1.6 + 1.6 * k, 0.2, 0.25, `bill|${i}`, (p) => billFx(p, i), k * 5); } } } },
  { id: 'D09', de: 105, set: QD, cam: { alvo: [[at('doc')[0], 2.8, -1.34], [at('doc')[0], 2.6, -1.34]], d: [3.6, 2.9], yaw: [4, -2], alt: [0, 0], fov: 34 }, dof: 5, nota: 'relatório oficial: "No effective control"', el: () => {} },
  { id: 'D10', de: 108, set: MIN, trench: true, cam: { alvo: [MX + 3.2, 11.0, -1.4], d: [8.4, 7.4], yaw: [-8, 0], alt: [6, 4], fov: 34 }, dof: 4, nota: 'PLANO C: uma vala enorme',
    el: (f, t) => { for (let i = 0; i < 3; i++) person('dg' + i, K.DIGGER(i), MX + 2.2 + i * 1.1, -1.8, f, 50 + i, { expr: 'stern', prop: { kind: 'shovel', side: 1 }, arms: [{ a: 30 + 30 * Math.sin(t * 5 + i), e: 60 }, { a: 60 + 30 * Math.sin(t * 5 + i), e: 40, front: true }] }, { y: 12, s: 0.8 }); flamesInTunnels(f, t, 1, 0.45); } },
  { id: 'D11', de: 111, set: MIN, trench: true, cam: { alvo: [MX + 3.2, 8.2, -1], d: [6.6, 5.8], yaw: [4, -2], alt: [3, 2], fov: 34 }, kicks: [[112, 0.6]], dof: 5, nota: 'fogo dos dois lados da vala: PLANO C ✗',
    el: (f, t) => { fire('l', MX + 2.0, 7.95, -0.8, 0.5, t); if (f >= P(112)) fire('r', MX + 4.6, 7.95, -0.8, 0.5 * popIn(f, P(112)), t + 0.5, { face: true, wink: true }); fire('l2', MX + 1.4, 5.55, -0.8, 0.4, t + 0.2); stampAt('stp', MX + 3.2, 10.4, -0.5, 1.0, f, P(112) + 15, 'PLANO C ✗', '#c0302a', 48, 290); } },
  { id: 'D12', de: 113, set: QD, cam: { alvo: [[at('placar')[0] - 0.4, 3.35, -1.34], [at('custo')[0] - 1.6, 4.4, -1.34]], d: [5.6, 5.0], yaw: [0, -6], alt: [0, 0], fov: 34 }, dof: 4, nota: 'mais furos, barreiras: 8 tentativas e US$ 3,3 mi até 1978', el: (f) => teacher(f, BX + 6.2, 'tired') },
  { id: 'D13', de: 118, set: MIN, cam: { alvo: [[MX - 3, 6.6, -1], [MX + 3, 6.6, -1]], d: [7, 7], yaw: [24, 18], alt: [4, 4], fov: 34 }, dof: 2, nota: 'e o fogo continuava lá embaixo', el: (f, t) => flamesInTunnels(f, t, 1, 1) },
  { id: 'D14', de: 120, set: RUA, cam: { alvo: [0, 1.1, -1.2], d: [9.4, 8.2], yaw: [-14, -6], alt: [8, 6], fov: 34 }, dof: 4, nota: 'na rua ninguém via chama: só fumacinha de bueiro e rachadura',
    el: (f, t) => { residents(f, t, 3, -6); smokes(t, [[-0.2, 0.3, 0.4], [2.6, -0.8, 0.35]]); } },
  { id: 'D15', de: 123, set: RUA, cam: { alvo: [-4.6, 1.4, -3.4], d: [5.0, 4.4], yaw: [12, 4], alt: [6, 5], fov: 34 }, dof: 6, nota: 'o problema estava longe (vizinhos dão de ombros)',
    el: (f, t) => { person('v1', K.TOWN(4), -5.4, -3.6, f, 23, { expr: 'smile', look: 0.5, arms: [{ a: 40, e: 90 }, { a: 40, e: 90 }] }); person('v2', K.NEIGHBOR(0), -3.6, -3.4, f, 24, { expr: 'grin', look: -0.5, arms: [{ a: 8, e: 6 }, { a: 100, e: 10, front: true }] }, { flip: true }); } },
  { id: 'D16', de: 126, set: MIN, cam: { alvo: [MX + 3.2, 10.6, -1.6], d: [6, 5], yaw: [0, 0], alt: [2, 0], fov: 34 }, kicks: [[126, 0.8]], dof: 5, nota: 'NÃO ESTAVA: chamas logo embaixo das casas',
    el: (f, t) => { for (let i = 0; i < 4; i++) fire('h' + i, MX + 1.0 + i * 1.3, 10.0, -0.8, 0.4, t + i * 0.3, { face: i === 1, wink: true }); } },
  // ===== CAP 4: EMBAIXO DAS CASAS =====
  { id: 'E01', de: 127, set: MIN, bores: true, cam: { alvo: [MX + 1, 9.2, -1], d: [8, 7], yaw: [-6, 2], alt: [4, 3], fov: 34 }, dof: 4, nota: '1969: termômetros passam de 400 °C',
    el: (f, t) => { flamesInTunnels(f, t, 1, 1); if (f >= P(129)) { const k = seg(f, P(129), P(130) + 40); fx('th', MX + 2.5, 9.6, -0.5, 1.6, `th|${q(k, 16)}`, (p) => thermoFx(p, k, '400 °C')); } } },
  { id: 'E02', de: 131, set: RUA, cam: { alvo: [-4.6, 1.2, -4.0], d: [7.2, 6.2], yaw: [-16, -8], alt: [6, 5], fov: 34 }, dof: 5, nota: 'porão sem oxigênio, monóxido de carbono: sem cor, sem cheiro',
    el: (f, t) => { fx('gas', -4.6, 1.2, -3.4, 1.4, `gas|${q(t, 10)}`, (p) => gasFx(p, q(t, 10), '#c8d0d8', 0.6)); if (f >= P(133)) { label('co', -4.6, 2.25, -2.6, 0.8 * popIn(f, P(133)), 'SEM COR', '#ffffff', 46); if (f >= P(133) + 14) label('co2', -4.6, 1.95, -2.6, 0.8 * popIn(f, P(133) + 14), 'SEM CHEIRO', '#ffffff', 46); } person('m1', K.TOWN(4), -2.8, -3.0, f, 23, { expr: 'nervous', look: -0.4 }); } },
  { id: 'E03', de: 134, set: RUA, cam: { alvo: [0, 1.2, -0.6], d: [9, 7.8], yaw: [-10, -2], alt: [6, 5], fov: 34 }, dof: 4, nota: '1969: três famílias saem de casa',
    el: (f, t) => { for (let i = 0; i < 3; i++) { walking('fa' + i, K.TOWN(2 + i), -4 + i * 2.2, 2 + i * 2.2, 0.4, f, P(134) - 6, P(135) + 30, 30 + i, { expr: 'pained', prop: { kind: 'suitcase', side: 1 } }); walking('fk' + i, i % 2 ? ERIC : TODD, -4.8 + i * 2.2, 1.2 + i * 2.2, 0.9, f, P(134) - 6, P(135) + 30, 33 + i, { expr: 'sheepish' }, { s: 0.8 }); } smokes(t, SMK, 0.6); } },
  { id: 'E04', de: 135, set: RUA, cam: { alvo: [20.2, 1.3, -3.8], d: [7.4, 6.4], yaw: [-16, -8], alt: [6, 5], fov: 34 }, dof: 5, nota: '1979: o dono do posto (e prefeito) confere o tanque',
    el: (f, t) => person('ow', K.NEIGHBOR(1), 19.6, -3.6, f, 61, { expr: 'neutral', look: 0.4, prop: { kind: 'ruler', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 60, e: 30, front: true }] }) },
  { id: 'E05', de: 139, set: RUA, cam: { alvo: [19.6, 1.6, -3.6], d: [3.0, 2.4], yaw: [-10, -2], alt: [3, 2], fov: 34 }, kicks: [[139, 0.5]], dof: 8, nota: 'a vareta volta quente; ele baixa um termômetro',
    el: (f, t) => { person('ow', K.NEIGHBOR(1), 19.6, -3.6, f, 61, { expr: f >= P(139) + 8 ? 'shock' : 'neutral', look: 0.4, prop: { kind: 'ruler', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 100, e: 30, front: true }] }); steamAt('st', 20.2, 1.6, -3.4, 0.5, t); } },
  { id: 'E06', de: 141, set: TQ, cam: { alvo: [TX - 0.2, 5.6, -1], d: [9.4, 8.2], yaw: [0, 0], alt: [3, 2], fov: 34 }, dof: 5, nota: 'corte: tanque enterrado, gasolina a 78 °C, fogo embaixo',
    el: (f, t, u) => { const k = seg(f, P(141), P(141) + 40); fx('th', TX + 0.6, 6.2, -0.5, 1.6, `th|${q(k, 16)}`, (p) => thermoFx(p, k * 0.55, '78 °C')); for (let i = 0; i < 4; i++) fire('cf' + i, TX - 4 + i * 2.4, 1.9, -0.8, 0.45, t + i * 0.3); } },
  { id: 'E07', de: 142, set: RUA, cam: { alvo: [16, 1.4, -3], d: [14, 12.5], yaw: [-12, -4], alt: [8, 7], fov: 34 }, dof: 3, nota: 'gasolina quente, embaixo de um posto, no meio da cidade',
    el: (f, t) => { residents(f, t, 3, 10, { expr: 'nervous' }); smokes(t, [[18, -1.0, 0.6], [14, 0.4, 0.6]]); } },
  { id: 'E08', de: 145, set: QT, cam: { alvo: [YX + 0.8, 1.0, 1.2], d: [4.6, 3.6], yaw: [-20, -6], alt: [4, 3], fov: 34 }, dof: 7, nota: 'RE-GANCHO: um menino de doze anos',
    el: (f, t) => { const wl = walkLegs(t, 1.8, 0.4); card('todd', TODD, YX + 2.4 - 0.4 * Math.sin(t * 0.6), 1.2, alive(f, 62, { expr: 'smile', look: -0.4, legs: wl.legs }), { y: wl.bob, flip: true }); } },
  { id: 'E09', de: 147, set: QT, cam: { alvo: [YX + 0.2, 0.9, 0.2], d: [7.4, 6.4], yaw: [14, 6], alt: [8, 6], fov: 34 }, dof: 5, nota: '14/02/1981: vapor saindo do chão do quintal',
    el: (f, t) => { steamAt('st', YX, 0.9, 0, 0.6, t); person('todd', TODD, YX + 2.0, 1.0, f, 62, { expr: 'think', look: -0.5 }, { flip: true }); } },
  { id: 'E10', de: 149, set: QT, hole: 150, cam: { alvo: [YX + 0.4, 0.8, 0.2], d: [5.4, 4.6], yaw: [10, 4], alt: [10, 8], fov: 34 }, kicks: [[150, 1.0]], dof: 6, nota: 'chega perto; o chão abre',
    el: (f, t) => { const a = P(150) + 4, k = seg(f, a, a + 10); const x = f < a ? lerp(YX + 2.0, YX + 0.2, seg(f, P(149), a)) : YX + 0.1; const wl = f < a ? walkLegs(t, 1.6, 0.35) : { legs: {}, bob: 0 };
      card('todd', TODD, x, 0.05, alive(f, 62, { expr: f >= a ? 'shock' : 'think', look: -0.3, legs: wl.legs, arms: f >= a ? [{ a: 170, e: 10 }, { a: 170, e: 10 }] : undefined }), { y: wl.bob - 1.3 * easeIn(k), flip: true, blob: f < a });
      if (f >= a) fx('dust', YX, 0.3, 0.4, 1.0, `du|${q(seg(f, a, a + 20), 12)}`, (p) => dustFx(p, seg(f, a, a + 20))); } },
  { id: 'E11', de: 151, set: QT, hole: 0, cam: { keys: [[0, [YX + 0.2, 3.2, 1.6], [YX, -0.2, 0], 34], [0.55, [YX + 0.1, 2.4, 0.9], [YX, -1.5, 0], 34], [1, [YX + 0.05, 1.0, 0.25], [YX, -4.5, 0], 38]] }, dof: 4, nota: 'pouco mais de 1 m de largura. E era fundo. Muito fundo.',
    el: (f, t) => { steamAt('st', YX, 0.4, 0.1, 0.6, t); card('todd', TODD, YX + 0.05, 0.1, alive(f, 62, { expr: 'shock', look: 0, arms: [{ a: 170, e: 10 }, { a: 170, e: 10 }] }), { y: -1.25, blob: false }); } },
  { id: 'E12', de: 154, set: QT, hole: 0, cam: { alvo: [YX - 0.1, -0.7, 0.0], d: [2.6, 2.2], yaw: [16, 8], alt: [62, 56], fov: 34 }, dof: 8, nota: 'agarrado na raiz, gritando',
    el: (f, t) => { card('todd', TODD, YX - 0.15, 0.05, alive(f, 62, { expr: 'shock', look: 0.3, tilt: 6 * Math.sin(t * 9), arms: [{ a: 165, e: 15 }, { a: 175, e: 5 }] }), { y: -1.15, blob: false }); steamAt('st', YX + 0.3, 0.4, -0.1, 0.5, t); } },
  { id: 'E13', de: 155, set: QT, hole: 0, cam: { alvo: [YX + 0.2, 0.8, 0.2], d: [6.0, 5.2], yaw: [-16, -8], alt: [9, 7], fov: 34 }, dof: 5, nota: 'o primo Eric (14) corre e puxa o menino',
    el: (f, t) => { const a = P(158), k = easeOut(seg(f, a, a + 30)); walking('eric', ERIC, YX - 4.4, YX - 0.6, 0.3, f, P(155), a - 4, 64, { expr: 'frantic', look: 0.5 });
      card('todd', TODD, YX + 0.05, 0.1, alive(f, 62, { expr: k > 0.9 ? 'relief' : 'shock', arms: [{ a: 165, e: 15 }, { a: 175, e: 5 }] }), { y: lerp(-1.15, 0, k), blob: k > 0.9 }); } },
  { id: 'E14', de: 159, set: QT, hole: 0, cam: { alvo: [YX + 0.2, 1.0, 0.0], d: [5.0, 4.4], yaw: [10, 2], alt: [7, 5], fov: 34 }, dof: 6, nota: 'mediram o vapor: monóxido em nível mortal',
    el: (f, t) => { steamAt('st', YX, 0.6, 0, 0.8, t); person('tc', K.OFFICIAL, YX + 1.4, 0.4, f, 97, { expr: f >= P(161) ? 'shock' : 'stern', look: -0.6 }, { flip: true }); fx('mt', YX + 0.8, 1.2, 0.7, 0.45, `mt|${q(seg(f, P(160), P(161) + 10), 12)}`, (p) => meterFx(p, seg(f, P(160), P(161) + 10))); } },
  { id: 'E15', de: 162, set: QT, hole: 0, cam: { alvo: [YX + 0.4, 1.1, -3.0], d: [5.6, 5.0], yaw: [-8, -2], alt: [5, 4], fov: 34 }, dof: 6, nota: 'mais alguns minutos… (calma, respeito): a avó abraça os dois',
    el: (f, t) => { person('gr', K.GRANNY, YX + 0.4, -2.8, f, 40, { expr: 'relief', look: 0, arms: [{ a: 60, e: 120, front: true }, { a: 60, e: 120, front: true }] }); person('todd', TODD, YX - 0.3, -2.4, f, 62, { expr: 'dazed', look: 0.2 }, { s: 0.9 }); person('eric', ERIC, YX + 1.2, -2.3, f, 64, { expr: 'relief', look: -0.3 }, { s: 0.95 }); } },
  { id: 'E16', de: 164, set: QD, cam: { alvo: [at('noticia')[0], 3.9, -1.34], d: [3.4, 2.9], yaw: [8, -2], alt: [0, 0], fov: 34 }, dof: 5, nota: 'a notícia correu o país', el: () => {} },
  { id: 'E17', de: 166, set: ESC, cam: { alvo: [OX + 0.2, 1.7, -1.2], d: [5.0, 4.0], yaw: [-10, 0], alt: [6, 4], fov: 34 }, dof: 6, nota: 'como apagar? → quanto custa apagar?',
    el: (f, t) => { person('of', K.OFFICIAL, OX + 0.6, -1.5, f, 14, { expr: 'think', look: -0.2, arms: [{ a: 8, e: 6 }, { a: 140, e: 150 }] }); person('o2', K.NAVVY(1), OX - 1.2, -1.2, f, 96, { expr: 'nervous', look: 0.4 }); if (f >= P(168)) fx('q', OX + 0.2, 2.9, -1.0, 0.5 * popIn(f, P(168)), 'q', qmarkFx, 0.06 * Math.sin(t * 4)); } },
  // ===== CAP 5: A CONTA DE 663 MILHÕES =====
  { id: 'F01', de: 169, set: ESC, cam: { alvo: [OX + 0.4, 1.5, -1.0], d: [4.8, 4.0], yaw: [12, 4], alt: [8, 6], fov: 34 }, kicks: [[170, 0.5]], dof: 6, nota: '1983: o estudo federal (relatório grosso na mesa)',
    el: (f, t) => person('of', K.OFFICIAL, OX + 0.4, -1.5, f, 14, { expr: 'stern', look: 0, prop: { kind: 'book', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 60, e: 80, front: true }] }) },
  { id: 'F02', de: 171, set: QD, cam: { alvo: [[at('custo')[0], 5.0, -1.34], [at('custo')[0], 5.0, -1.34]], d: [4.7, 4.1], yaw: [-4, 4], alt: [0, 0], fov: 34 }, kicks: [[173, 0.7]], dof: 4, nota: 'US$ 30 mil → US$ 663 milhões', el: (f) => teacher(f, BX + 5.4, f >= P(173) + 10 ? 'shock' : 'think') },
  { id: 'F03', de: 174, set: RUA, cam: { alvo: [0, 1.2, -1.4], d: [10, 9], yaw: [12, 4], alt: [7, 6], fov: 34 }, dof: 4, nota: 'mais barato tirar a cidade de cima do fogo',
    el: (f, t) => { for (let i = 0; i < 3; i++) walking('bx' + i, K.TOWN(2 + i), -3 + i * 2, 4 + i * 2, 0.3 - 0.4 * i, f, P(174) - 4, P(175) + 20, 30 + i, { expr: 'neutral', prop: { kind: 'suitcase', side: 1 } }); smokes(t, SMK, 0.6); } },
  { id: 'F04', de: 175, set: QD, cam: { alvo: [at('cheque')[0], 1.6, -1.34], d: [3.2, 2.7], yaw: [-8, 2], alt: [2, 1], fov: 34 }, dof: 5, nota: '1984: Congresso, US$ 42 milhões', el: () => {} },
  { id: 'F05', de: 177, set: RUA, cam: { alvo: [-3, 1.3, -3.0], d: [7, 6], yaw: [26, 16], alt: [6, 5], fov: 34 }, dof: 5, nota: 'e a maioria quis: placas VENDIDA, aperto de mão',
    el: (f, t) => { person('of', K.OFFICIAL, -2.2, -2.6, f, 14, { expr: 'smile', look: -0.4, arms: [{ a: 8, e: 6 }, { a: 70, e: 10, front: true }] }, { flip: true }); person('m1', K.TOWN(3), -3.6, -2.8, f, 22, { expr: 'smile', look: 0.4, arms: [{ a: 8, e: 6 }, { a: 70, e: 10, front: true }] });
      [-6.5, -0.6, 4.4].forEach((x, i) => { if (f >= P(177) + i * 8) fx('vd' + i, x, 0.75, -3.4, 0.5 * popIn(f, P(177) + i * 8), 'vd', (p) => signFx(p, 'VENDIDA')); }); } },
  { id: 'F06', de: 178, set: RUA, cam: { alvo: [0, 1.3, -3], d: [19, 17], yaw: [-6, 4], alt: [12, 10], fov: 34 }, dof: 2, nota: 'até 1991: 545 imóveis, mais de mil pessoas',
    el: (f, t) => { [-17.5, -11, -4.6, 8.6, 14.8, -23.5].forEach((x, i) => fx('vd' + i, x, 0.75, -3.4, 0.5, 'vd', (p) => signFx(p, 'VENDIDA'))); for (let i = 0; i < 4; i++) walking('lv' + i, K.TOWN(2 + i), -12 + i * 4, -4 + i * 4, 0.6 - 0.4 * (i % 2), f, P(178), P(181), 30 + i, { expr: 'neutral', prop: { kind: 'suitcase', side: 1 } }, { res: 'mid' }); } },
  { id: 'F07', de: 181, set: RUA, demol: [0, 0.75], cam: { alvo: [0, 1.4, -5], d: [18, 16.5], yaw: [8, -2], alt: [10, 9], fov: 34 }, dof: 2, nota: 'casas derrubadas, uma por uma',
    el: (f, t, u) => { const N = WORLD.houses.length; for (let i = 0; i < N; i++) { const k = 0.75 * u * (N + 2) - i; if (k > 0 && k < 1.2 && !WORLD.stay.includes(WORLD.houses[i])) { const h = WORLD.houses[i]; fx('du' + (i % 4), h.position.x, 1.2, h.position.z + 1.6, 2.0, `du|${q(clamp(k / 1.2), 12)}`, (p) => dustFx(p, clamp(k / 1.2))); } } } },
  { id: 'F08', de: 183, set: RUA, demol: 0.75, cam: { alvo: [2.2, 1.4, -2.9], d: [5.8, 4.8], yaw: [8, 2], alt: [6, 5], fov: 34 }, dof: 6, nota: 'nem todo mundo aceitou: a vovó fica',
    el: (f, t) => { person('gr', K.GRANNY, 2.2, -2.9, f, 40, { expr: f >= P(185) ? 'proud' : 'stubborn', look: 0.1, prop: f >= P(185) ? { kind: 'mug', side: 1 } : undefined, arms: f >= P(185) ? [{ a: 8, e: 6 }, { a: 40, e: 110, front: true }] : [{ a: 30, e: 140, front: true }, { a: 30, e: 140, front: true }] }, { y: 0.25 });
      person('st0', K.NEIGHBOR(0), 0.4, -2.4, f, 41, { expr: 'stubborn', look: 0.5, arms: [{ a: 30, e: 140, front: true }, { a: 30, e: 140, front: true }] }); } },
  { id: 'F09', de: 186, set: RUA, demol: 0.75, cam: { alvo: [0, 1.0, 0], d: [9.4, 8.4], yaw: [0, 0], alt: [16, 13], fov: 34 }, dof: 3, nota: 'a cidade rachou: quem vendeu de um lado, quem ficou do outro',
    el: (f, t) => { for (let i = 0; i < 3; i++) person('sl' + i, K.TOWN(2 + i), -3.4 - i * 1.1, 0.6 - 0.5 * i, f, 30 + i, { expr: 'stern', look: 0.6, prop: { kind: 'suitcase', side: 1 } }, { res: 'mid' });
      for (let i = 0; i < 2; i++) person('sy' + i, i ? K.GRANNY : K.NEIGHBOR(0), 3.0 + i * 1.1, 0.4 - 0.5 * i, f, 40 + i, { expr: 'stubborn', look: -0.6, arms: [{ a: 30, e: 140, front: true }, { a: 30, e: 140, front: true }] }, { flip: true, res: 'mid' }); smokeAt('sm', -0.2, 1.0, 0.3, 0.8, t, 0.9); } },
  { id: 'F10', de: 189, set: RUA, demol: 0.75, cam: { alvo: [2.6, 1.5, -2.8], d: [6, 5], yaw: [-10, -2], alt: [6, 5], fov: 34 }, dof: 5, nota: '1992: desapropriação',
    el: (f, t) => { const ent = easeOut(seg(f, P(189), P(190) + 6)), wl = ent < 1 ? walkLegs(t, 2.0, 0.4) : { legs: {}, bob: 0 };
      person('of', K.OFFICIAL, lerp(5.2, 3.4, ent), -2.2, f, 14, { expr: 'stern', look: -0.6, prop: { kind: 'lawpaper', side: 1 }, legs: wl.legs, arms: [{ a: 8, e: 6 }, { a: 70, e: 60, front: true }] }, { y: wl.bob, flip: true });
      person('gr', K.GRANNY, 1.6, -2.9, f, 40, { expr: f >= P(190) + 10 ? 'shock' : 'smile', look: 0.6 }, { y: 0.25 }); stampAt('stp', 2.3, 2.5, -2.4, 0.9, f, P(190) + 10, 'DESAPROPRIADA', '#c0302a', 34, 280); } },
  { id: 'F11', de: 194, set: ESC, cam: { alvo: [OX + 0.2, 1.6, -1.2], d: [5.2, 4.4], yaw: [8, 0], alt: [6, 5], fov: 34 }, dof: 5, nota: 'foram à justiça e perderam',
    el: (f, t) => { person('jd', K.JUDGE, OX + 0.4, -1.6, f, 99, { expr: 'stern', look: 0, prop: { kind: 'hammer', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 100 + 40 * Math.abs(Math.sin(t * 6)) * (f >= P(194) + 30 ? 1 : 0), e: 40, front: true }] });
      person('gr', K.GRANNY, OX - 1.6, -0.6, f, 40, { expr: f >= P(194) + 34 ? 'pained' : 'stubborn', look: 0.6 }); } },
  { id: 'F12', de: 195, set: QD, cam: { alvo: [at('cep')[0], 1.4, -1.34], d: [3.3, 2.8], yaw: [6, -2], alt: [2, 1], fov: 34 }, dof: 5, nota: '2002: CEP 17927 cancelado', el: () => {} },
  { id: 'F13', de: 199, set: RUA, demol: 0.75, cam: { alvo: [2.2, 1.4, -3.0], d: [9, 7.4], yaw: [14, 4], alt: [6, 5], fov: 34 }, dof: 4, nota: 'mas eles continuavam lá',
    el: (f, t) => { person('gr', K.GRANNY, 2.2, -2.9, f, 40, { expr: 'proud', look: 0.1, prop: { kind: 'mug', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 40, e: 110, front: true }] }, { y: 0.25 }); smokes(t, [[0.0, -0.6, 0.7], [5.4, -0.4, 0.7]]); } },
  // ===== CAP 6: O QUE SOBROU =====
  { id: 'G01', de: 201, set: ESC, cam: { alvo: [OX + 0.2, 1.6, -1.2], d: [5.0, 4.2], yaw: [-10, -2], alt: [6, 5], fov: 34 }, dof: 5, nota: '2013: acordo (ficar até o fim da vida)',
    el: (f, t) => { person('of', K.OFFICIAL, OX + 1.0, -1.4, f, 14, { expr: 'smile', look: -0.5, arms: [{ a: 8, e: 6 }, { a: 70, e: 10, front: true }] }, { flip: true }); person('gr', K.GRANNY, OX - 0.4, -1.2, f, 40, { expr: f >= P(204) ? 'relief' : 'stern', look: 0.5, arms: [{ a: 8, e: 6 }, { a: 70, e: 10, front: true }] }); } },
  { id: 'G02', de: 208, set: QD, cam: { alvo: [at('pop')[0], 2.2, -1.34], d: [3.8, 3.1], yaw: [-6, 2], alt: [1, 0], fov: 34 }, kicks: [[210, 0.6]], dof: 5, nota: 'censo: 1.435 → 5', el: () => {} },
  { id: 'G03', de: 212, set: RUA, era: 'hoje', luz: 'cold', cam: { alvo: [0, 1.4, -2], d: [17, 15], yaw: [-10, 2], alt: [8, 7], fov: 34 }, dof: 2, nota: 'hoje: manhã fria, rua vazia, um visitante',
    el: (f, t) => walking('vis', K.VIEWER(0), -8, -2, 0.6, f, P(212), P(214), 66, { expr: 'think', look: 0.4 }) },
  { id: 'G04', de: 214, set: RUA, era: 'hoje', luz: 'cold', cam: { alvo: [[-6, 0.5, -3], [4, 0.5, -3]], d: [5, 5], yaw: [14, 14], alt: [10, 10], fov: 34 }, dof: 6, nota: 'asfalto rachado, calçadas que levam a nada, mato', el: (f, t) => smokes(t, [[-0.2, 0.3, 0.5], [2.6, -0.8, 0.4]]) },
  { id: 'G05', de: 216, set: RUA, era: 'hoje', luz: 'cold', cam: { alvo: [4.8, 1.0, -3.4], d: [3.6, 3.0], yaw: [-10, -2], alt: [4, 3], fov: 34 }, dof: 8, nota: 'vapor dos tubos de medição',
    el: (f, t) => { steamAt('s1', 4.8, 1.7, -3.4, 0.6, t); steamAt('s2', -6.5, 1.7, -3.6, 0.6, t + 0.4); smokes(t, [[2.6, -0.8, 0.5]]); } },
  { id: 'G06', de: 218, set: ES, cam: { alvo: [RX, 0.6, 0], d: [14, 12], yaw: [12, 4], alt: [16, 13], fov: 34 }, dof: 3, nota: 'estrada do grafite',
    el: (f, t) => { for (let i = 0; i < 3; i++) person('gv' + i, K.VIEWER(i), RX - 3 + i * 3, 1.2 - i, f, 66 + i, { expr: ['grin', 'laugh', 'smile'][i], look: 0.3, prop: { kind: 'brush', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 60 + 30 * Math.sin(t * 6 + i), e: 30, front: true }] }); } },
  { id: 'G07', de: 223, set: ES, dirt: true, cam: { alvo: [RX, 0.6, 0], d: [16, 14], yaw: [-6, 2], alt: [34, 28], fov: 34 }, dof: 3, nota: '2020: enterraram tudo', el: () => {} },
  { id: 'G08', de: 225, set: MIN, cam: { alvo: [MX + 0.6, 6.2, -1], d: [12, 10.5], yaw: [-3, 3], alt: [2, 2], fov: 34 }, dof: 2, nota: 'o fogo continua, dezenas de metros abaixo',
    el: (f, t) => { flamesInTunnels(f, t, 1, 1); if (f >= P(227)) { const k = seg(f, P(227), P(227) + 30); fx('rul', MX + 6.6, 7.4, -0.6, 4.0, `rul|${q(k, 14)}`, (p) => rulerFx(p, k, 'DEZENAS DE M')); } } },
  { id: 'G09', de: 228, set: QD, cam: { alvo: [at('noticia')[0], 3.75, -1.34], d: [5.2, 4.6], yaw: [-6, 4], alt: [0, 0], fov: 34 }, dof: 5, nota: 'até quando? 1 século? 250 anos? sem número confiável', el: (f) => teacher(f, BX - 0.8, 'think', true) },
  { id: 'G10', de: 234, set: RUA, era: 'hoje', luz: 'cold', cam: { alvo: [4.2, 1.2, -3.2], d: [5.2, 4.4], yaw: [-8, -14], alt: [6, 5], fov: 34 }, dof: 6, nota: 'todo ano os técnicos medem',
    el: (f, t) => { person('tc', K.OFFICIAL, 3.6, -3.0, f, 97, { expr: 'stern', look: -0.5, prop: { kind: 'notepad', side: 1 } }, { flip: true }); steamAt('s1', 4.8, 1.7, -3.4, 0.5, t); fx('mt', 4.2, 1.4, -2.6, 0.35, `mt|${q(0.5 + 0.2 * Math.sin(t), 12)}`, (p) => meterFx(p, 0.5 + 0.2 * Math.sin(t))); } },
  { id: 'G11', de: 237, set: QD, cam: { alvo: [at('mapa')[0], 4.3, -1.34], d: [5.8, 5.2], yaw: [6, -2], alt: [0, 0], fov: 34 }, dof: 4, nota: 'dezenas de minas pegando fogo na Pensilvânia', el: () => {} },
  // ===== FINAL =====
  { id: 'H01', de: 241, set: RUA, cam: { alvo: [0.3, 1.0, 0.2], d: [6.4, 5.0], yaw: [4, 12], alt: [10, 7], fov: 34 }, dof: 7, nota: 'de volta à rua do começo (bookend)', el: (f, t) => { walker(f, t, 0.4, { expr: 'think', look: 0.2 }); smokes(t, SMK); } },
  { id: 'H02', de: 244, set: ATE, cam: { alvo: [DX - 0.8, 1.0, -0.8], d: [4.2, 3.6], yaw: [-8, 2], alt: [24, 18], fov: 34 }, dof: 8, nota: 'fogo pequeno, dinheiro pequeno',
    el: (f, t) => { fire('f0', DX - 1.0, 0.9, -0.6, 0.3, t); if (f >= P(247)) fx('b0', DX - 0.1, 0.8, -0.5, 0.18 * popIn(f, P(247)), 'bill|0', (p) => billFx(p, 0.2)); } },
  { id: 'H03', de: 248, set: MIN, cam: { alvo: [MX + 1.6, 8.4, -1], d: [8.4, 7.6], yaw: [-4, 4], alt: [3, 2], fov: 34 }, dof: 3, nota: 'cada tentativa chegou atrasada',
    el: (f, t, u) => { const xf = lerp(0.6, 5.6, easeOut(u)); for (let i = 0; i < 3; i++) fire('fa' + i, MX + xf - i * 1.0, 7.95, -0.8, 0.5 - 0.06 * i, t + i * 0.3, { face: i === 0, chew: q(t * 2, 12) % 1 }); walking('dg', K.DIGGER(0), MX - 3, MX + xf - 3.2, -0.7, f, P(248), P(249), 50, { expr: 'frantic', prop: { kind: 'shovel', side: 1 } }, { y: 7.65, s: 0.4, blob: false }); } },
  { id: 'H04', de: 249, set: MIN, cam: { alvo: [MX + 0.6, 6.4, -1], d: [12.5, 11.0], yaw: [2, -2], alt: [2, 2], fov: 34 }, dof: 2, nota: 'carvão para décadas e ar de sobra', el: (f, t) => { flamesInTunnels(f, t, 1, 1); for (let i = 0; i < 2; i++) fx('air' + i, MX - 4 + i * 6, 8.05, -0.7, 0.6, `air|${q(t + i, 10)}`, (p) => airFx(p, q(t + i, 10))); } },
  { id: 'H05', de: 251, set: QD, cam: { alvo: [at('custo')[0], 5.0, -1.34], d: [4.6, 4.1], yaw: [4, -4], alt: [0, 0], fov: 34 }, dof: 4, nota: '30 mil → 663 milhões', el: (f) => teacher(f, BX + 5.4, 'pained') },
  { id: 'H06', de: 253, set: RUA, cam: { alvo: [-1.6, 0.6, -2.4], d: [4.2, 2.8], yaw: [-20, -8], alt: [10, 6], fov: 34 }, dof: 8, nota: 'uma coisa que você joga fora toda semana (o saco de lixo, a fumaça atrás)',
    el: (f, t) => { fx('bag', -1.6, 0.42, -2.3, 0.5, 'bag', (p) => bagFx(p, 0)); smokeAt('sm', -2.6, 1.3, -3.2, 0.7, t, 0.8); } },
  { id: 'H07', de: 254, set: RUA, demol: 0.75, cam: { alvo: [2.2, 1.4, -2.7], d: [6.6, 5.2], yaw: [6, 0], alt: [6, 5], fov: 34 }, dof: 6, nota: 'CTA: você vendia… ou ficava, em cima do fogo?',
    el: (f, t) => { person('gr', K.GRANNY, 2.2, -2.9, f, 40, { expr: f >= P(257) ? 'smug' : 'proud', look: 0.1, prop: { kind: 'mug', side: 1 }, arms: [{ a: 8, e: 6 }, { a: 40, e: 110, front: true }] }, { y: 0.25 }); smokes(t, [[0.0, -0.6, 0.7], [4.4, -0.4, 0.7], [-0.2, 0.3, 0.8]]);
      if (f >= P(256)) fx('s1', 0.4, 0.75, -2.0, 0.5 * popIn(f, P(256)), 'vd1', (p) => signFx(p, 'VENDIA?', '#2f6a4a')); if (f >= P(257)) fx('s2', 4.0, 0.75, -2.0, 0.5 * popIn(f, P(257)), 'vd2', (p) => signFx(p, 'FICAVA?', '#c0302a')); } },
];
let worldExc = 0;

// ---------------- quadro a quadro ----------------
export const build = async () => {
  const D = await TM.carregar('../work'); PH = D.phrases; FRAMES = D.frames;
  SHOTS = TM.montar(LISTA, PH, FRAMES); buildWorld(); window.SHOTS = SHOTS; window.TABELA = TM.tabela(SHOTS, PH);
  window.__dbg = { WORLD, THREE, scene, camAt: (f) => TM.camera(shotAt(f), f, PH).pos, shotAt: (f) => shotAt(f).id };
};
const shotAt = (f) => TM.tomadaEm(SHOTS, f);
export const shotId = (f) => shotAt(f).id;
export const frame = (f) => { FT = f;
  const s = shotAt(f), t = T(f), u = TM.prog(s, f), st = SET[s.set];
  applyLight(LIGHTS[s.luz || st.luz], st.c);
  const dm = s.demol === undefined ? 0 : Array.isArray(s.demol) ? lerp(s.demol[0], s.demol[1], u) : s.demol;
  worldExc = s.exc ? t * 0.35 : 0.1;
  worldAt(f, { t, glow: s.set === RUA ? 0.7 : 0.6, era: s.era || (s.set === RUA ? 'fumaca' : 'fumaca'), demol: dm, exc: s.exc || s.id === 'A05' ? t * 0.35 : 0.1, bores: s.bores || s.id === 'A06' || s.id === 'D07' || s.id === 'E01',
    trench: s.trench || s.id === 'A07', dirt: s.dirt ? seg(f, P(224), P(224) + 20) > 0 : false, hole: s.hole !== undefined && f >= (s.hole ? P(s.hole) + 4 : 0) });
  if (s.dirt && WORLD.dirt) WORLD.dirt.scale.setScalar(Math.max(0.01, easeOut(seg(f, P(224), P(224) + 24))));
  const c = TM.camera(s, f, PH);
  camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(THREE.MathUtils.degToRad(c.roll || 0)); camera.updateProjectionMatrix();
  post.cInf = s.dof ?? 5; post.focus = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  post.flash = 0; post.vignette = s.vig ?? (s.set === MIN || s.set === TQ ? 0.3 : 0.2); if (s.sepia) { post.sat = 0.45; post.warm = 0.6; }
  beginCards(); beginPapers(); board(f, t); s.el(f, t, u, s); endCards(); endPapers();
  for (const [k, cc] of cards) if (k.startsWith('x_')) cc.m.castShadow = false;
};
