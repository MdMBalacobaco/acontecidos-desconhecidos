// placa.js — carimbo de destaque que mede o texto antes de escrever (para episódio novo; os aprovados continuam com o desenho deles).
// Mesmo desenho do carimbo dos episódios anteriores (caixa 300×500, centro 150,300): só o tamanho da letra obedece à largura útil.
import '../../nucleo/direcao/legivel.js';
import { drawText } from './toon.js';
const UTIL = 280 - 2 * 5 - 2 * 10;   // placa de 280 menos a borda e um respiro de cada lado
const medir = (g) => (s, px) => { g.save(); g.font = `bold ${px}px sans-serif`; const w = g.measureText(s).width; g.restore(); return w; };
/** tamanhos que serão usados: [linha 1, linha 2]; as duas linhas ficam iguais quando cabem iguais */
export const tamanhos = (g, a, b = '') => { const max = b ? 50 : 62, r = [a, b].filter(Boolean).map((s) => globalThis.LEGIVEL.cabe(medir(g), s, { larg: UTIL, max, min: 26 })); const ruim = r.findIndex((x) => !x.coube); if (ruim >= 0) throw new Error(`carimbo: "${[a, b][ruim]}" não cabe nem na menor letra; encurte ou quebre em duas linhas`); return r.map((x) => x.tamanho); };
export const carimbo = (p, a, b = '', k = 1, col = '#c9373a') => { const g = p.g; g.save(); g.translate(150, 300); g.rotate(-0.22); g.scale(k, k); const [ta, tb] = tamanhos(g, a, b);
  g.fillStyle = 'rgba(246,240,222,0.88)'; g.fillRect(-140, -70, 280, 140); g.strokeStyle = col; g.lineWidth = 10; g.strokeRect(-140, -70, 280, 140);
  if (b) { drawText(p, a, 0, -22, ta, col, 'bold', 0); drawText(p, b, 0, 34, tb, col, 'bold', 0); } else drawText(p, a, 0, 8, ta, col, 'bold', 0); g.restore(); };
