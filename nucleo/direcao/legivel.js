/* TEXTO NA TELA — núcleo comum das quatro fábricas (sem engine, sem desenho). Guia: nucleo/DIRECAO.md, seção "Texto na tela"
 * cabe(): o tamanho de letra que cabe na placa, medido com a fonte de verdade. dentro(): a caixa, já girada, fica na área segura?
 * estado(): o rótulo só muda quando a coisa aconteceu E a palavra foi dita. conferir(): lista o que saiu da placa, da área ou da hora.
 *   <script src>: LEGIVEL.cabe(...)   ·   ES module: import '…/legivel.js'; globalThis.LEGIVEL   ·   node: require() */
(function (g) {
  'use strict';
  const AREA = { x0: 60, y0: 120, x1: 960, y1: 1500 };   // 1080×1920: fora daqui ficam os botões e a legenda dos aplicativos
  const TOL = { antes: .08, depois: .25 };                // s: antes da palavra estraga a surpresa, muito depois parece erro
  /** medir(texto, tamanho) → largura. Devolve { tamanho, largura, coube }. Nunca passa de max nem desce de min. */
  function cabe(medir, texto, { larg, max, min = 24 }) {
    const L = s => medir(texto, s); let s = max;
    if (!(larg > 0) || !(max >= min)) throw new Error('LEGIVEL.cabe: largura e tamanhos precisam ser positivos, com max ≥ min');
    if (L(s) > larg) s = Math.max(min, Math.floor(max * larg / L(max)));
    while (s > min && L(s) > larg) s--;
    return { tamanho: s, largura: L(s), coube: L(s) <= larg };
  }
  /** caixa {x, y, w, h, giro}: x e y no centro. Devolve a caixa reta que a contém. */
  function volta({ x, y, w, h, giro = 0 }) { const c = Math.abs(Math.cos(giro)), s = Math.abs(Math.sin(giro)), W = w * c + h * s, H = w * s + h * c; return { x0: x - W / 2, y0: y - H / 2, x1: x + W / 2, y1: y + H / 2 }; }
  function dentro(caixa, tela = [1080, 1920], area = AREA) { const k = [tela[0] / 1080, tela[1] / 1920], b = volta(caixa); return b.x0 >= area.x0 * k[0] && b.x1 <= area.x1 * k[0] && b.y0 >= area.y0 * k[1] && b.y1 <= area.y1 * k[1]; }
  /** t em que o rótulo pode mudar: nem antes do acontecimento, nem antes da palavra (menos a folga de quem lê). */
  const vira = (tEvento, tFala, folga = .04) => Math.max(tEvento, tFala - folga);
  const estado = (t, tEvento, tFala, folga) => t >= vira(tEvento, tFala, folga);
  /** itens: [{ texto, aparece, fala, caixa, placa: { larg }, largura }] */
  function conferir(itens, { tol = TOL, tela, area } = {}) {
    const o = [];
    for (const i of itens) {
      if (i.fala != null) { const d = i.aparece - i.fala; if (d < -tol.antes - 1e-9) o.push({ regra: 'TEXTO_ANTES_DA_FALA', texto: i.texto, s: +(-d).toFixed(2) }); if (d > tol.depois + 1e-9) o.push({ regra: 'TEXTO_ATRASADO', texto: i.texto, s: +d.toFixed(2) }); }
      if (i.placa && i.largura > i.placa.larg) o.push({ regra: 'TEXTO_FORA_DA_PLACA', texto: i.texto, sobra: Math.ceil(i.largura - i.placa.larg) });
      if (i.caixa && !dentro(i.caixa, tela, area)) o.push({ regra: 'FORA_DA_AREA_SEGURA', texto: i.texto });
    }
    return o;
  }
  const API = { versao: '1.0.0', AREA, TOL, cabe, volta, dentro, vira, estado, conferir };
  g.LEGIVEL = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
