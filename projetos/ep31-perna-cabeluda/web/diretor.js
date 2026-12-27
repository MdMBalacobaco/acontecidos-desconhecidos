/* DIRETOR VIRTUAL — núcleo comum das quatro fábricas (sem engine, sem desenho, sem estado).
 * Lê um plano de direção (direcao.json) e responde, para qualquer instante t: quem age, em que fase, para onde olha, que rosto faz,
 * que plano de câmera vale e em que estado está cada objeto. Cada fábrica tem um tradutor que leva isso às funções que ela já tinha.
 * Tudo é função pura de t: quadros podem ser renderizados fora de ordem. Guia: nucleo/DIRECAO.md
 *   <script src>: DIRETOR.compilar(...)   ·   ES module: import '…/diretor.js'; const D = globalThis.DIRETOR   ·   node: require() */
(function (g) {
  'use strict';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
  const suave = (a, b, t) => { const x = b <= a ? +(t >= b) : clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  const norm = w => String(w).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  /* sorteio determinístico: mesma semente, mesmo valor em qualquer processo */
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const sorte = (...s) => { let x = hash(s.join('|')); x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };
  const entre = (par, ...s) => lerp(par[0], par[1], sorte(...s));

  /* ---------- curvas: o peso do movimento mora aqui ---------- */
  const mola = (d, tau, w) => d <= 0 ? 0 : Math.exp(-d / tau) * Math.sin(d * w);
  const CURVA = {
    suave: u => suave(0, 1, u),
    rapida: u => 1 - (1 - clamp(u)) ** 3,                                                   // ataque forte, chegada macia
    pesada: u => { const x = clamp(u); return x < .62 ? .5 * (x / .62) ** 2.4 : 1 - .5 * ((1 - x) / .38) ** 2; },   // demora a sair do lugar
    reacao: u => { const x = clamp(u); return x >= 1 ? 1 : 1 - Math.exp(-3 * x) * Math.cos(4.7 * x) * (1 - x); },       // passa do ponto e assenta
    seca: u => +(u > 0),
  };
  /* fases de um gesto: preparo (vai ao contrário) → ação → contato/sustentação → recuperação. Tudo em 0..1 */
  const PERFIL = { rapida: { pre: .1, vai: .16, volta: .26 }, suave: { pre: .16, vai: .3, volta: .35 }, pesada: { pre: .3, vai: .5, volta: .5 }, reacao: { pre: .07, vai: .34, volta: .4 }, seca: { pre: 0, vai: .001, volta: .001 } };
  /** a = {t, ate, curve, pre?, vai?, volta?, hold?}: `t` é o instante que o público percebe (contato, saída do chão, palavra) */
  const fase = (a, t) => {
    const p = { ...(PERFIL[a.curve] || PERFIL.suave), ...a }, chega = a.t, sai = chega - p.vai, prep = sai - p.pre;
    const vai = (CURVA[a.curve] || CURVA.suave)((t - sai) / p.vai), volta = a.hold ? 0 : suave(a.ate, a.ate + p.volta, t);
    return { preparo: p.pre > 0 ? suave(prep, sai, t) * (1 - suave(sai, sai + p.vai * .5, t)) : 0, k: vai * (1 - volta), contato: t >= chega && (a.hold || t <= a.ate), recupera: volta * (1 - suave(a.ate + p.volta, a.ate + 2 * p.volta, t)), viva: t >= prep && (a.hold || t <= a.ate + p.volta) };
  };

  /* ---------- geometria ---------- */
  /** dois ossos por lei dos cossenos. Devolve dobra do cotovelo/joelho e o desvio do primeiro osso, com alcance limitado */
  const ik2 = (a, b, d) => {
    const alc = a + b - 1e-4, D = clamp(d, Math.abs(a - b) + 1e-4, alc);
    return { d: D, alcanca: d <= alc && d >= Math.abs(a - b), ombro: Math.acos(clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1)), dobra: Math.PI - Math.acos(clamp((a * a + b * b - D * D) / (2 * a * b), -1, 1)) };
  };
  /** no plano: ombro o, alvo p, ossos a e b, lado = +1/-1 (para que lado o cotovelo dobra; mantenha fixo na cena) */
  const ik2d = (o, p, a, b, lado = 1) => {
    const dx = p[0] - o[0], dy = p[1] - o[1], k = ik2(a, b, Math.hypot(dx, dy) || 1e-6), g0 = Math.atan2(dy, dx), g1 = g0 - lado * k.ombro;
    return { cot: [o[0] + a * Math.cos(g1), o[1] + a * Math.sin(g1)], mao: [o[0] + k.d * Math.cos(g0), o[1] + k.d * Math.sin(g0)], alcanca: k.alcanca, dobra: k.dobra };
  };
  /** distância para a caixa (largura, altura em metros) caber na fração `ocupa` do quadro. fov vertical em graus */
  const distancia = ({ larg = 0, alt }, fov, aspecto = 9 / 16, ocupa = .6) => { const tg = Math.tan(fov * Math.PI / 360); return Math.max(alt / 2 / (tg * ocupa), larg / 2 / (tg * aspecto * ocupa)); };
  /** zoom 2D para a caixa ocupar a fração pedida do quadro */
  const zoom2d = ({ larg = 0, alt }, W = 1080, H = 1920, ocupa = .6) => Math.min(ocupa * H / alt, larg ? ocupa * W / larg : 1e9);
  /** suavização independente de FPS e da ordem dos quadros: média do alvo no passado com peso exp(-dt/tau), reiniciada no corte t0.
   *  Equivale a alpha = 1 - exp(-dt/tau) integrado desde t0, mas sem guardar estado. alvo(t) devolve número ou vetor */
  const seguir = (alvo, t, t0 = 0, tau = .2, n = 36) => {
    const L = Math.min(t - t0, 6 * tau); if (L <= 0) return alvo(Math.max(t, t0));
    const soma = [], um = !Array.isArray(alvo(t)); let W = 0;
    const resto = Math.exp(-L / tau), pt = (tt, w) => { const v = um ? [alvo(tt)] : alvo(tt); v.forEach((x, i) => { soma[i] = (soma[i] || 0) + x * w; }); W += w; };
    for (let i = 0; i < n; i++) { const a = L * i / n, b = L * (i + 1) / n; pt(t - (a + b) / 2, Math.exp(-a / tau) - Math.exp(-b / tau)); }
    pt(t - L, resto); const r = soma.map(x => x / W); return um ? r[0] : r;
  };

  /* ---------- piscada: cada personagem com a sua, sem sincronia ---------- */
  const agendaPisca = {};
  const pisca = (quem, t, { intervalo = [2, 4.6], dur = .15, extras = [], evita = [] } = {}) => {
    const ch = quem + '|' + intervalo, A = agendaPisca[ch] ||= [entre([.3, intervalo[1]], quem, 'p0')];
    while (A[A.length - 1] < t + 1) A.push(A[A.length - 1] + entre(intervalo, quem, A.length));
    const um = c => { const u = (t - c) / dur; return u <= 0 || u >= 1 ? 0 : u < .35 ? suave(0, .35, u) : 1 - suave(.45, 1, u); };
    let k = 0; for (const c of A) if (Math.abs(c - t) < 1 && !evita.some(([a, b]) => c > a && c < b)) k = Math.max(k, um(c));
    for (const c of extras) k = Math.max(k, um(c)); return k;
  };
  /* respiração e troca de peso: canal aditivo, nunca substitui a ação. animo: 0 calmo, 1 agitado */
  const vivo = (quem, t, animo = .3) => { const f = sorte(quem, 'f') * 6.28, w = lerp(1.7, 4.2, animo); return { resp: Math.sin(t * w + f) * lerp(1, 1.9, animo), peso: Math.sin(t * .55 + f * 2) * .7 + Math.sin(t * .23 + f) * .3, cab: Math.sin(t * .8 + f * 3) * .6 + Math.sin(t * 1.7 + f) * .25 }; };

  /* ---------- reação em cadeia: a função de cada um decide quando e como reage ---------- */
  const PAPEL = { percebe: [.08, .16], resolve: [.22, .38], surpreso: [.3, .5], complica: [.4, .65], atrasado: [.7, 1.1], ignora: null };
  const cadeia = (t0, elenco, semente = '') => elenco.map((e, i) => { const j = PAPEL[e.role]; return { ...e, t: j ? t0 + (e.delay ?? entre(j, semente, e.who, i)) : null }; });

  /* ---------- tempo ---------- */
  const tokens = s => String(s).split(/\s+/).filter(w => norm(w));
  /** palavras previstas antes de existir voz: ritmo do canal, palavra longa dura mais, pontuação respira */
  const estimar = (texto, t0, pps) => {
    const W = tokens(texto), peso = W.map(w => .55 + .075 * norm(w).length), pausa = W.map(w => /[.!?…]["”]?$/.test(w) ? .55 : /[,;:]$/.test(w) ? .25 : 0), alvo = W.length / pps;
    const k = alvo / (peso.reduce((a, b) => a + b, 0) + pausa.reduce((a, b) => a + b, 0)); let t = t0;
    return W.map((w, i) => { const r = { w, t0: t, t1: t + peso[i] * k }; t += (peso[i] + pausa[i]) * k; return r; });
  };
  /** plano → tempos absolutos. `relogio` = beats do relogio.json (nucleo/voz), para trechos sem fala. `palavras` = [{w, t0, t1}] da narração real; sem elas, tempo ESTIMADO (D.tempo diz qual) */
  const compilar = (plano, { palavras = null, fps = 30, pps = plano.pace || 2.6, relogio = null, inicio = 0 } = {}) => {
    const B = []; let cur = 0, k = 0;
    plano.beats.forEach((b, i) => {
      const n = tokens(b.text || '').length, prev = estimar(b.text || '', 0, pps); let W;
      if (palavras) {
        W = palavras.slice(k, k + n); k += n;
        tokens(b.text || '').forEach((w, j) => { if (!W[j] || norm(W[j].w) !== norm(w)) throw new Error(`direção: ${b.beat_id} espera "${w}" e a narração tem "${W[j] ? W[j].w : 'fim'}"`); });
      } else W = estimar(b.text || '', cur + (b.lead || 0), pps);
      const mudo = !prev.length && relogio ? relogio.find(r => r.id === b.beat_id) : null;   // beat só de imagem: o silêncio aberto no áudio manda
      const start = mudo ? mudo.t0 : i === 0 ? inicio : W.length ? Math.max(B[i - 1].start + .1, W[0].t0 - .06) : B[i - 1].end;
      const previsto = (b.lead || 0) + (prev.length ? prev[prev.length - 1].t1 : 0) + (b.tail ?? .25), end = W.length ? W[W.length - 1].t1 + (b.tail ?? .25) : mudo ? mudo.t1 : start + (b.hold || 1);
      B.push({ ...b, i, start, end, palavras: W, previsto }); cur = end;
    });
    B.forEach((b, i) => { if (B[i + 1]) b.end = B[i + 1].start; b.escala = relogio && !b.text && relogio.some(r => r.id === b.beat_id) ? 1 : (b.end - b.start) / Math.max(.2, b.previsto); });   // trecho mudo: "at" já é segundo de verdade
    const quando = (b, x) => {
      const q = x.at ?? 0, mais = x.plus || 0; if (typeof q === 'number') return b.start + q * b.escala + mais;
      const [w, n] = Array.isArray(q) ? q : [q, 1]; let c = 0; for (const p of b.palavras) if (norm(p.w) === norm(w) && ++c === n) return p.t0 + mais;
      throw new Error(`direção: ${b.beat_id} usa a palavra "${w}" (${n}ª), que não está na fala`);
    };
    /* duração: o que é físico ou cômico (protect) fica como foi dirigido; o resto acompanha a fala, sem passar de ±35% */
    const dura = (b, x, padrao) => (x.dur ?? padrao) * (x.protect ? 1 : clamp(b.escala, .65, 1.35));
    const acoes = [], olhares = [], rostos = {}, reacoes = [], cortes = [], estados = [], efeitos = [];
    const poe = (quem, t, exp, dur, w, extra) => (rostos[quem] ||= []).push({ t, exp, dur, w, extra });
    for (const b of B) {
      const e = b.emotion, S = b.subject;
      if (e && S) { const I = e.intensity ?? .8; if (e.initial && !(rostos[S] && rostos[S].length && rostos[S][rostos[S].length - 1].exp === e.initial)) poe(S, b.start, e.initial, .25, I);
        if (e.final && e.final !== e.initial) poe(S, quando(b, { at: e.turn ?? (b.end - b.start) * .5 / b.escala, plus: e.plus }), e.final, e.dur ?? .25, I); }
      for (const a of [...(b.action ? [].concat(b.action) : []), ...(b.secondary_actions || [])]) { const t = quando(b, a); acoes.push({ curve: 'suave', priority: 1, ...a, who: a.who || S, t, ate: t + dura(b, a, .6), beat: b.beat_id }); }
      for (const x of b.faces || []) poe(x.who || S, quando(b, x), x.exp, x.dur ?? .22, x.intensity ?? .8, x.extra);
      for (const l of b.look_at ? [].concat(b.look_at) : []) { const o = typeof l === 'string' ? { target: l } : l, t = quando(b, o); olhares.push({ ...o, who: o.who || S, t, ate: o.dur ? t + dura(b, o) : Infinity }); }
      for (const r of b.reactions || []) { const t0 = quando(b, r.to || {}); for (const x of cadeia(t0, r.cast, b.beat_id)) { if (x.t == null) continue; reacoes.push({ ...x, t0, beat: b.beat_id }); if (x.exp) poe(x.who, x.t, x.exp, .16, x.intensity ?? .9); if (x.look) olhares.push({ who: x.who, target: x.look, t: x.t - .06, ate: Infinity }); if (x.do) acoes.push({ curve: 'reacao', priority: 2, ...x, t: x.t + .16, ate: x.t + .16 + (x.dur ?? .5), beat: b.beat_id }); } }
      for (const c of b.camera ? [].concat(b.camera) : []) cortes.push({ move: 'fica', ...c, t: c.at == null ? b.start : quando(b, c), beat: b.beat_id });
      for (const [quem, est] of Object.entries((b.continuity || {}).start || {})) if (b.i === 0) estados.push({ t: -1, quem, est });
      for (const s of (b.continuity || {}).changes || []) estados.push({ t: quando(b, s), quem: s.who, est: s.to, dur: s.dur || 0 });
      for (const x of b.effect ? [].concat(b.effect) : []) efeitos.push({ ...x, t: quando(b, x), beat: b.beat_id });
    }
    const porT = (a, b) => a.t - b.t; [acoes, olhares, reacoes, cortes, estados, efeitos, ...Object.values(rostos)].forEach(L => L.sort(porT));
    const fim = B[B.length - 1].end; cortes.forEach((c, i) => { c.i = i; c.ate = cortes[i + 1] ? cortes[i + 1].t : fim; });
    const at = plano.acting || {}, traço = q => ({ olho: [.05, .12], cabeca: [.18, .3], pisca: [2, 4.6], animo: .3, ...(at['*'] || {}), ...(at[q] || {}) });

    /* troca de cenário corta o gesto: a mão que estava na cabeça num lugar não chega na cabeça no outro */
    const trecho = {}; let u = null; for (const b of B) { if (!u || u.cena !== b.scene) u = { cena: b.scene, de: u ? b.start : -Infinity, ate: Infinity }; const ant = Object.values(trecho).pop(); if (ant && ant !== u) ant.ate = b.start; trecho[b.beat_id] = u; }
    const naCena = (a, t) => { const z = trecho[a.beat]; return !z || (t >= z.de && t < z.ate); };
    const D = {
      plano, fps, fim, beats: B, acoes, olhares, reacoes, cortes, estados, efeitos, rostos, tempo: palavras ? 'narracao' : 'estimado',
      quadro: t => Math.round(t * fps) / fps,
      beat: t => B.find(b => t < b.end) || B[B.length - 1],
      palavra: (beat, w, n = 1) => quando(B.find(b => b.beat_id === beat), { at: [w, n] }),
      /** ações vivas de um personagem, da menor para a maior prioridade: aplique nessa ordem, a última vence no mesmo canal */
      agindo: (quem, t) => acoes.filter(a => a.who === quem && naCena(a, t)).map(a => ({ a, ...fase(a, t) })).filter(x => x.viva).sort((x, y) => x.a.priority - y.a.priority),
      acao: (quem, nome, t) => { let m = { preparo: 0, k: 0, contato: false, recupera: 0, viva: false, a: null }; for (const a of acoes) if (a.who === quem && a.do === nome && naCena(a, t)) { const f = fase(a, t); if (f.viva && f.k + f.preparo >= m.k + m.preparo) m = { a, ...f }; } return m; },
      /** rosto: expressão anterior, atual e quanto já trocou. Olhos e sobrancelha chegam antes da boca (kOlho > kBoca) */
      rosto: (quem, t) => { const L = rostos[quem] || []; let i = -1; while (i + 1 < L.length && t >= L[i + 1].t) i++; if (i < 0) return { de: null, para: L[0] ? L[0].exp : null, kOlho: 1, kBoca: 1, w: L[0] ? L[0].w : 1 };
        const c = L[i], d = t - c.t; return { de: i ? L[i - 1].exp : c.exp, para: c.exp, kOlho: CURVA.rapida(d / (c.dur * .8)), kBoca: CURVA.suave((d - .05) / c.dur), w: c.w, desde: d }; },
      /** olhar: pesos por alvo. O olho sai primeiro; a cabeça, `olho` segundos depois (50 a 120 ms, sorteado por personagem e por virada) */
      olhar: (quem, t) => { const T = traço(quem), L = olhares.filter(o => o.who === quem); let atual = [{ alvo: 'frente', olho: 1, cabeca: 1 }];
        L.forEach((o, j) => { if (t < o.t) return; const adianta = entre(T.olho, quem, 'olho', j), dc = entre(T.cabeca, quem, 'cab', j), ko = CURVA.rapida((t - o.t) / .08), kc = CURVA.suave((t - o.t - adianta) / dc);
          const mist = (n, a, b) => { atual = atual.map(x => ({ ...x, olho: x.olho * (1 - a), cabeca: x.cabeca * (1 - b) })).filter(x => x.olho + x.cabeca > .001); atual.push({ alvo: n, olho: a, cabeca: b * (o.head ?? 1), so: o.head }); };
          mist(o.target, ko, kc); if (t > o.ate) mist('frente', CURVA.rapida((t - o.ate) / .1), CURVA.suave((t - o.ate - adianta) / dc)); });
        return atual; },
      /** pisca sozinho e também quando a cabeça vira de verdade (é o que gente faz) */
      pisca: (quem, t, evita = []) => { const T = traço(quem); return pisca(quem, t, { intervalo: T.pisca, evita, extras: olhares.filter((o, j) => o.who === quem && o.t > .3 && o.head !== 0 && sorte(quem, 'pv', j) < .55).map(o => o.t + .03) }); },
      vivo: (quem, t) => vivo(quem, t, traço(quem).animo),
      /** tranco aditivo de corpo por reação: 1 no susto, assenta sozinho */
      tranco: (quem, t) => reacoes.reduce((s, r) => r.who === quem && t > r.t ? s + (r.force ?? .6) * mola(t - r.t, .2, 13) : s, 0),
      camera: t => { let c = cortes[0]; for (const x of cortes) if (t >= x.t) c = x; return c && { ...c, u: clamp((t - c.t) / Math.max(.1, c.ate - c.t)), d: t - c.t }; },
      /** estado contínuo de um objeto ou personagem: {de, para, k} */
      estado: (quem, t) => { const L = estados.filter(e => e.quem === quem && t >= e.t); if (!L.length) return { de: null, para: null, k: 1 }; const e = L[L.length - 1]; return { de: L.length > 1 ? L[L.length - 2].est : e.est, para: e.est, k: e.dur ? suave(0, e.dur, t - e.t) : 1, d: t - e.t }; },
      efeito: t => efeitos.filter(e => t >= e.t && t < e.t + (e.dur ?? .8)).map(e => ({ ...e, u: (t - e.t) / (e.dur ?? .8) })),
    };
    return D;
  };
  const API = { versao: '1.0.0', compilar, estimar, fase, cadeia, pisca, vivo, seguir, ik2, ik2d, distancia, zoom2d, CURVA, PERFIL, PAPEL, mola, suave, clamp, lerp, sorte, entre, norm };
  g.DIRETOR = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
