// paint.js — texturas pintadas em Canvas2D: cores chapadas, costuras escuras, leve variação (estilo "storybook").
import { rnd } from './motion.js';
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const tint = (c, k) => { const [r, g, b] = hex(c); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(r)},${f(g)},${f(b)})`; };
const speckle = (g, w, h, base, n, amt, seed) => { for (let i = 0; i < n; i++) { g.fillStyle = tint(base, 1 + (rnd(seed, i) - 0.5) * amt); const s = 2 + rnd(seed, i + 9e3) * 6; g.fillRect(rnd(seed, i + 1e3) * w, rnd(seed, i + 2e3) * h, s, s * 0.6); } };

/** paralelepípedos (chão da praça), 1 repetição = 2 m */
export const cobbles = (base = '#b9a48a', seed = 1) => {
  const [c, g] = cv(512, 512); g.fillStyle = tint(base, 0.55); g.fillRect(0, 0, 512, 512);
  const rows = 8, cols = 6;
  for (let r = 0; r < rows; r++) for (let k = -1; k < cols; k++) {
    const x = (k + (r % 2) * 0.5) * (512 / cols), y = r * (512 / rows), w = 512 / cols - 7, h = 512 / rows - 7;
    g.fillStyle = tint(base, 0.86 + rnd(seed, r * 31 + k) * 0.26);
    g.beginPath(); g.roundRect(x + 3.5, y + 3.5, w, h, 12); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.roundRect(x + 8, y + 6, w * 0.6, h * 0.35, 8); g.fill();
  }
  return c;
};
/** tábuas (palco, portas): veios + juntas escuras; vertical = tábuas em pé */
export const planks = (base = '#b07a48', n = 6, vertical = true, seed = 2, size = 512) => {
  const [c, g] = cv(size, size); g.fillStyle = tint(base, 0.5); g.fillRect(0, 0, size, size);
  const s = size / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = tint(base, 0.88 + rnd(seed, i) * 0.24);
    if (vertical) g.fillRect(i * s + 3, 0, s - 6, size); else g.fillRect(0, i * s + 3, size, s - 6);
    g.strokeStyle = tint(base, 0.72); g.lineWidth = 2;
    for (let k = 0; k < 3; k++) { g.beginPath(); const o = i * s + s * (0.25 + 0.25 * k);
      if (vertical) { g.moveTo(o, 0); g.bezierCurveTo(o + 6, size * 0.3, o - 6, size * 0.6, o + 3, size); } else { g.moveTo(0, o); g.bezierCurveTo(size * 0.3, o + 6, size * 0.6, o - 6, size, o + 3); } g.stroke(); }
    g.fillStyle = tint(base, 0.4);
    for (const y of [0.12, 0.88]) { if (vertical) g.fillRect(i * s + s / 2 - 3, y * size, 6, 6); else g.fillRect(y * size, i * s + s / 2 - 3, 6, 6); }
  }
  return c;
};
/** telhas cerâmicas (telhados alsacianos íngremes) */
export const tiles = (base = '#b5523b', seed = 3) => {
  const [c, g] = cv(512, 512); g.fillStyle = tint(base, 0.5); g.fillRect(0, 0, 512, 512);
  const rows = 12, cols = 10;
  for (let r = 0; r < rows; r++) for (let k = -1; k < cols; k++) {
    const x = (k + (r % 2) * 0.5) * (512 / cols), y = r * (512 / rows), w = 512 / cols - 4, h = 512 / rows + 8;
    g.fillStyle = tint(base, 0.85 + rnd(seed, r * 17 + k) * 0.3);
    g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + 2 + w, y); g.lineTo(x + 2 + w, y + h * 0.7); g.quadraticCurveTo(x + 2 + w / 2, y + h * 1.05, x + 2, y + h * 0.7); g.closePath(); g.fill();
  }
  return c;
};
/** arenito rosa (catedral de Estrasburgo) em blocos */
export const sandstone = (base = '#c98a7a', seed = 4) => {
  const [c, g] = cv(512, 512); g.fillStyle = tint(base, 0.62); g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 4; k++) { const x = (k + (r % 2) * 0.5) * 128, y = r * 64;
    g.fillStyle = tint(base, 0.88 + rnd(seed, r * 9 + k) * 0.2); g.fillRect(x + 3, y + 3, 122, 58); }
  speckle(g, 512, 512, base, 300, 0.25, seed);
  return c;
};
/** pedra cinza (poço, embasamentos) */
export const stone = (base = '#a49a8c', seed = 5) => {
  const [c, g] = cv(256, 256); g.fillStyle = tint(base, 0.5); g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 5; r++) for (let k = -1; k < 4; k++) { const x = (k + (r % 2) * 0.5) * 72, y = r * 52;
    g.fillStyle = tint(base, 0.85 + rnd(seed, r * 5 + k) * 0.28); g.beginPath(); g.roundRect(x + 4, y + 4, 64, 44, 10); g.fill(); }
  return c;
};
export const grass = (base = '#7aa84e', seed = 6) => { const [c, g] = cv(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256); speckle(g, 256, 256, base, 500, 0.3, seed); return c; };
/** listras (toldos das barracas) */
export const stripes = (a = '#d9483b', b = '#f4efe2', n = 6) => { const [c, g] = cv(256, 256); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect((i * 256) / n, 0, 256 / n + 1, 256); } return c; };

/** fachada enxaimel (casas de Estrasburgo): reboco colorido, vigas escuras, janelas com venezianas.
 *  wm x hm em metros, floors andares; door: {x (m do centro)} ; returns canvas at 48 px/m */
export const halfTimber = (wm, hm, o = {}) => {
  const P = 48, [c, g] = cv(Math.round(wm * P), Math.round(hm * P)), W = c.width, H = c.height, seed = o.seed || 7;
  const plaster = o.plaster || '#efe1c0', beam = o.beam || '#5a3a26', floors = o.floors || 3, fh = H / floors;
  g.fillStyle = plaster; g.fillRect(0, 0, W, H); speckle(g, W, H, plaster, W * H / 900, 0.06, seed);
  const bw = 0.2 * P;
  g.fillStyle = beam;
  const beamR = (x, y, w, h) => { g.fillRect(x, y, w, h); };
  // ground floor in stone/plaster darker
  if (o.stoneBase !== false) { g.fillStyle = tint(o.base || '#b8a690', 1); g.fillRect(0, H - fh, W, fh); speckle(g, W, fh, o.base || '#b8a690', 200, 0.15, seed + 1); g.fillStyle = beam; }
  for (let f = 0; f <= floors; f++) beamR(0, Math.min(H - bw, f * fh - bw / 2), W, bw);
  const bays = Math.max(2, Math.round(wm / 2.2)), bwid = W / bays;
  for (let f = 0; f < floors - (o.stoneBase !== false ? 1 : 0); f++) {
    const y0 = f * fh, y1 = y0 + fh;
    for (let b = 0; b <= bays; b++) beamR(Math.min(W - bw, b * bwid - bw / 2), y0, bw, fh);
    for (let b = 0; b < bays; b++) {
      const x0 = b * bwid, x1 = x0 + bwid, k = rnd(seed, f * 10 + b);
      g.strokeStyle = beam; g.lineWidth = bw * 0.8;
      if (k < 0.35) { g.beginPath(); g.moveTo(x0, y1); g.lineTo(x1, y0); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } // X brace
      else if (k < 0.6) { g.beginPath(); g.moveTo(x0, y1); g.lineTo((x0 + x1) / 2, y0); g.lineTo(x1, y1); g.stroke(); }
      // window
      const ww = bwid * 0.42, wh = fh * 0.46, wx = (x0 + x1) / 2 - ww / 2, wy = y0 + fh * 0.24;
      if (k >= 0.35 || f === 0) {
        g.fillStyle = beam; g.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
        g.fillStyle = o.glass || '#36475e'; g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(wx + 4, wy + 4, ww * 0.35, wh * 0.4);
        g.fillStyle = beam; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); g.fillRect(wx, wy + wh / 2 - 2, ww, 4);
        const sh = o.shutter || '#3f7a55';
        g.fillStyle = sh; g.fillRect(wx - ww * 0.5 - 6, wy - 4, ww * 0.42, wh + 8); g.fillRect(wx + ww + 6 + ww * 0.08, wy - 4, ww * 0.42, wh + 8);
        g.strokeStyle = tint(sh, 0.6); g.lineWidth = 2; for (let s = 1; s < 5; s++) { const yy = wy - 4 + s * (wh + 8) / 5; g.beginPath(); g.moveTo(wx - ww * 0.5 - 6, yy); g.lineTo(wx - ww * 0.08 - 6, yy); g.moveTo(wx + ww + 6 + ww * 0.08, yy); g.lineTo(wx + ww + 6 + ww * 0.5, yy); g.stroke(); }
        if (o.flowers) { g.fillStyle = '#7a4b2a'; g.fillRect(wx - 4, wy + wh + 4, ww + 8, 10); for (let i = 0; i < 6; i++) { g.fillStyle = ['#e2453c', '#f0a3c0', '#ffd84a'][i % 3]; g.beginPath(); g.arc(wx + (i + 0.5) * ww / 6, wy + wh + 2, 6, 0, 7); g.fill(); } }
      }
    }
  }
  // ground floor: door + shop window
  const gy = H - fh;
  if (o.door !== null) {
    const dx = W / 2 + (o.door?.x || 0) * P, dw = 1.3 * P, dh = Math.min(fh * 0.86, 2.3 * P);
    g.fillStyle = beam; g.fillRect(dx - dw / 2 - 8, H - dh - 8, dw + 16, dh + 8);
    g.fillStyle = '#1b1512'; g.fillRect(dx - dw / 2, H - dh, dw, dh); // dark doorway (the door leaf is its own mesh when it opens)
    if (!o.doorMesh) { g.fillStyle = o.doorCol || '#7a4b2a'; g.fillRect(dx - dw / 2 + 3, H - dh + 3, dw - 6, dh - 3); g.strokeStyle = tint(o.doorCol || '#7a4b2a', 0.6); g.lineWidth = 3; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(dx - dw / 2 + i * dw / 4, H - dh + 6); g.lineTo(dx - dw / 2 + i * dw / 4, H); g.stroke(); } }
    for (const side of [-1, 1]) { const wx = dx + side * (dw / 2 + 0.9 * P) - 0.45 * P, wy = gy + fh * 0.25; if (wx < 4 || wx + 0.9 * P > W - 4) continue;
      g.fillStyle = beam; g.fillRect(wx - 5, wy - 5, 0.9 * P + 10, fh * 0.42 + 10); g.fillStyle = o.glass || '#36475e'; g.fillRect(wx, wy, 0.9 * P, fh * 0.42); }
  }
  if (o.sign) { g.save(); g.fillStyle = '#2b211b'; g.font = `bold ${0.42 * P}px serif`; g.textAlign = 'center'; g.fillText(o.sign, W / 2, gy - 0.2 * P); g.restore(); }
  return c;
};
/** nuvem pintada (outdoor) */
export const cloud = (seed = 1) => { const [c, g] = cv(600, 300);
  const bl = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of bl) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, 0, 0, 7); g.fill(); }
  g.fillStyle = '#e8eef8'; g.beginPath(); g.ellipse(300, 240, 230, 36, 0, 0, 7); g.fill(); return c; };

// ---------- EP02 (Egito) ----------
/** areia com ondulações */
export const sand = (base = '#e2c48a', seed = 21) => { const [c, g] = cv(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) { g.fillStyle = tint(base, 0.85 + rnd(seed, i) * 0.25); g.fillRect(rnd(seed, i + 1e3) * 512, rnd(seed, i + 2e3) * 512, 3, 2); }
  g.strokeStyle = tint(base, 0.86); g.lineWidth = 3; for (let k = 0; k < 9; k++) { g.beginPath(); for (let x = 0; x <= 512; x += 16) { const y = k * 57 + 10 * Math.sin(x / 40 + k); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  return c; };
/** tijolo de barro (muralhas de Pelúsio) */
export const mudbrick = (base = '#c9a06a', seed = 22) => { const [c, g] = cv(512, 512); g.fillStyle = tint(base, 0.62); g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 12; r++) for (let k = -1; k < 6; k++) { const x = (k + (r % 2) * 0.5) * 96, y = r * 43; g.fillStyle = tint(base, 0.86 + rnd(seed, r * 9 + k) * 0.24); g.fillRect(x + 3, y + 3, 90, 37); }
  return c; };
/** reboco branco com faixa pintada (casas e templo egípcios) */
export const egyWall = (w = 512, h = 512, band = true, seed = 23) => { const [c, g] = cv(w, h); g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 700; i++) { g.fillStyle = tint('#efe6d2', 0.92 + rnd(seed, i) * 0.1); g.fillRect(rnd(seed, i + 1e3) * w, rnd(seed, i + 2e3) * h, 6, 4); }
  if (band) { const y = h * 0.12; g.fillStyle = '#2f6a9a'; g.fillRect(0, y, w, 18); g.fillStyle = '#d9a441'; g.fillRect(0, y + 18, w, 10); g.fillStyle = '#c9373a'; g.fillRect(0, y + 28, w, 8);
    for (let x = 10; x < w; x += 44) { g.fillStyle = '#3f9a8a'; g.beginPath(); g.moveTo(x, y + 70); g.quadraticCurveTo(x + 12, y + 44, x + 22, y + 70); g.quadraticCurveTo(x + 32, y + 44, x + 44, y + 70); g.fill(); } }
  return c; };

// ---------- EP03 (laboratório, 1945) ----------
export const tilesFloor = (a = '#d9d3c4', b = '#7a8a8a') => { const [c, g] = cv(512, 512); for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { g.fillStyle = (r + k) % 2 ? a : b; g.fillRect(k * 64, r * 64, 64, 64); }
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); } return c; };
/** parede de laboratório: barra verde embaixo, creme em cima, rodapé */
export const labWall = (w = 512, h = 256) => { const [c, g] = cv(w, h); g.fillStyle = '#efe6cc'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a9a86'; g.fillRect(0, h * 0.6, w, h * 0.4);
  g.fillStyle = '#5a7a66'; g.fillRect(0, h * 0.6, w, 6); g.fillStyle = '#4a3a30'; g.fillRect(0, h - 10, w, 10); return c; };
/** painel de instrumentos (magnetron/radar): mostradores, botões, grade */
export const panel = (seed = 31) => { const [c, g] = cv(256, 384); g.fillStyle = '#5a6a6a'; g.fillRect(0, 0, 256, 384); g.fillStyle = '#4a5858'; g.fillRect(8, 8, 240, 368);
  for (let i = 0; i < 3; i++) { const x = 50 + i * 78; g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(x, 70, 30, 0, 7); g.fill(); g.strokeStyle = '#1b1512'; g.lineWidth = 4; g.stroke(); g.beginPath(); g.moveTo(x, 70); g.lineTo(x + 18 * Math.cos(-2 + i), 70 + 18 * Math.sin(-2 + i)); g.stroke(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = ['#c9373a', '#e8b53a', '#3f9a8a'][i % 3]; g.beginPath(); g.arc(40 + i * 36, 150, 10, 0, 7); g.fill(); }
  g.fillStyle = '#2b3030'; for (let r = 0; r < 8; r++) g.fillRect(30, 200 + r * 20, 196, 8); return c; };
export const brick = (base = '#a5523b', seed = 32) => mudbrick(base, seed);
export const woodPanel = (base = '#8a5a34') => planks(base, 8, true, 33);
