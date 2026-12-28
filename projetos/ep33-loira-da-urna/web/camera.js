/* CÂMERA E MONTAGEM — núcleo comum das quatro fábricas (sem engine, sem desenho, sem estado). Guia: nucleo/CAMERA.md
 * Lê a lista de planos do episódio (direcao.json → camera.shots) e as caixas dos assuntos ao longo do tempo; devolve, para cada t, onde a
 * câmera fica. O enquadramento é resolvido projetando a caixa de verdade em vários instantes, não por tabela de distâncias.
 * Também confere (assunto cortado, coberto, eixo, corte quase igual, pressa, corte em cima do contato) e lista o motivo de cada corte.
 *   <script src>: CAMERA.compilar(...)   ·   ES module: import '…/camera.js'; globalThis.CAMERA   ·   node/TS: require() */
(function (g) {
  'use strict';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, RAD = Math.PI / 180;
  const quintica = u => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
  const som = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], esc = (a, k) => [a[0] * k, a[1] * k, a[2] * k], mix = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mod = a => Math.hypot(...a), uni = a => esc(a, 1 / (mod(a) || 1));
  const norm = w => String(w).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

  /* ---------- tipos de plano: função, não enfeite. az: giro (0 = de frente); el: altura; ocupa: quanto da janela segura o assunto toma ---------- */
  const TIPO = {
    establishing: { az: 18, el: 9, fov: 46, ocupa: .92, min: 1.1 }, medium_action: { az: 14, el: 3, fov: 42, ocupa: .9, min: .8 }, medium_close: { az: 9, el: 1, fov: 36, ocupa: .86, min: .7 },
    insert_detail: { az: 16, el: 12, fov: 34, ocupa: .62, min: .6 }, reaction: { az: 6, el: 0, fov: 33, ocupa: .84, min: .5 }, over_shoulder: { az: 150, el: 10, fov: 42, ocupa: .7, min: .8 },
    tracking: { az: 20, el: 4, fov: 42, ocupa: .8, min: .9 }, comparative: { az: 0, el: 2, fov: 40, ocupa: .94, min: 1.2 }, top_down_demonstration: { az: 0, el: 62, fov: 40, ocupa: .85, min: 1 }, reveal: { az: 12, el: 6, fov: 42, ocupa: .88, min: .9 },
  };
  const INTENT = ['hook', 'setup', 'cause', 'action', 'reveal', 'reaction', 'payoff', 'cta'], MOTIVO = ['informacao', 'acao', 'reacao', 'lugar', 'revelacao', 'pausa', 'contraste'], TRANSICAO = ['direto', 'whip', 'escuro', 'cartela', 'alternativa'];
  /* janela segura em fração da tela [esquerda, topo, direita, base]: margem de aplicativo no celular; legenda mora na faixa de baixo */
  const JANELA = [.08, .1, .92, .8];
  /* perfil.legenda [x0, y0, x1, y1]: faixa onde a legenda do canal mora; a conferência mede quanto do rosto ela cobre */
  const PADRAO = { janela: JANELA, vel_max: 1.1, curto: .5, longo: 5, folga_evento: 4, balanco: 0 };

  const caixa = s => { const o = s.min ? s : { min: s.c.map((x, i) => x - (Array.isArray(s.r) ? s.r[i] : s.r)), max: s.c.map((x, i) => x + (Array.isArray(s.r) ? s.r[i] : s.r)) }; return { min: o.min, max: o.max }; };
  const cantos = b => [0, 1, 2, 3, 4, 5, 6, 7].map(k => [k & 1 ? b.max[0] : b.min[0], k & 2 ? b.max[1] : b.min[1], k & 4 ? b.max[2] : b.min[2]]);
  const centro = b => esc(som(b.min, b.max), .5);
  const direcao = (az, el) => [Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), Math.cos(az * RAD) * Math.cos(el * RAD)];
  const base = (pos, alvo) => { const f = uni(sub(alvo, pos)), r = uni(Math.abs(f[1]) > .999 ? [1, 0, 0] : cruz(f, [0, 1, 0])); return { f, r, u: cruz(r, f) }; };
  /** ponto do mundo → [x, y] na tela (0 a 1, y para baixo) e profundidade. */
  const projeta = (p, c, aspecto) => { const B = base(c.pos, c.alvo), d = sub(p, c.pos), z = dot(d, B.f), h = Math.tan(c.fov * RAD / 2) * Math.max(z, 1e-3); return { x: .5 + dot(d, B.r) / (h * aspecto) / 2, y: .5 - dot(d, B.u) / h / 2, z }; };
  const naTela = (P, c, a) => { let x0 = 9, y0 = 9, x1 = -9, y1 = -9, z = 1e9; for (const p of P) { const q = projeta(p, c, a); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); z = Math.min(z, q.z); } return { x0, y0, x1, y1, z }; };

  /** distância e alvo para a caixa caber na janela ocupando `ocupa`; `folgado` (contexto) só precisa ficar na tela inteira. */
  const enquadra = ({ pontos, folgado = [], az, el, fov, ocupa, aspecto, janela, lugar }) => {
    const dir = direcao(az, el), W = janela[2] - janela[0], H = janela[3] - janela[1], cx = lugar ? lugar[0] : janela[0] + W / 2, cy = lugar ? lugar[1] : janela[1] + H / 2;
    let alvo = esc(pontos.reduce(som, [0, 0, 0]), 1 / pontos.length), dist = 6, c;
    for (let k = 0; k < 40; k++) {
      c = { pos: som(alvo, esc(dir, dist)), alvo, fov }; const B = base(c.pos, alvo), b = naTela(pontos, c, aspecto), t = Math.tan(fov * RAD / 2) * dist * 2;
      if (b.z < .15) { dist *= 1.5; continue; }
      let s = Math.max((b.x1 - b.x0) / (W * ocupa), (b.y1 - b.y0) / (H * ocupa));
      if (folgado.length) { const m = naTela(folgado, c, aspecto); if (m.z < .15) s = Math.max(s, 1.3); else s = Math.max(s, (m.x1 - m.x0) / .98, (m.y1 - m.y0) / .98, k > 6 ? 1 + Math.max(0, -m.x0 - .01, m.x1 - 1.01, -m.y0 - .01, m.y1 - 1.01) : 0); }
      alvo = som(alvo, som(esc(B.r, ((b.x0 + b.x1) / 2 - cx) * t * aspecto * .9), esc(B.u, -((b.y0 + b.y1) / 2 - cy) * t * .9)));
      dist = Math.max(.2, dist * (1 + (s - 1) * .8));
    }
    return { dir, alvo, dist, fov };
  };

  /* ---------- tempo ---------- */
  /** âncora: segundos, "palavra", ["palavra", vez, deslocamento] → segundos no relógio da narração. */
  const instante = (a, palavras) => {
    if (typeof a === 'number') return a; const [w, n = 1, d = 0] = Array.isArray(a) ? a : [a]; let k = 0;
    for (const p of palavras) if (norm(p.w) === norm(w) && ++k === n) return p.t0 + d; throw new Error(`palavra "${w}" (vez ${n}) não está na narração`);
  };
  /** onde dá para cortar: pausa, começo de frase, palavra de peso, fim de ação. Nota de 0 a 1 e motivo; é ajuda para decidir, não juiz. */
  const janelasDeCorte = ({ palavras, eventos = [], dur, fps = 30 }) => {
    const J = [], poe = (t, tipo, nota, porque) => { if (t > .2 && t < dur - .3) J.push({ t: Math.round(t * fps) / fps, tipo, nota, porque }); };
    palavras.forEach((p, i) => { const q = palavras[i - 1]; if (!q) return; const vao = p.t0 - q.t1, fim = /[.!?…]$/.test(q.w), meio = /[,:;]$/.test(q.w);
      if (fim) poe(p.t0 - Math.min(.1, vao / 2), 'frase', .85, `começa a frase de "${p.w}"`); else if (meio || vao > .18) poe(p.t0 - Math.min(.08, vao / 2), 'pausa', .65, `respiro antes de "${p.w}"`); else poe(p.t0 - 1 / fps, 'palavra', norm(p.w).length > 3 ? .4 : .2, `entra "${p.w}"`); });
    eventos.forEach(e => { poe(e.t - 8 / fps, 'antes_da_acao', .6, `prepara ${e.id}`); poe(e.t + 10 / fps, 'depois_da_acao', .7, `consequência de ${e.id}`); });
    for (const j of J) for (const e of eventos) { const d = (j.t - e.t) * fps; if (e.essencial !== false && d > -3 && d < 6) { j.nota *= .3; j.porque += `; mas corta o contato ${e.id}`; } }
    return J.sort((a, b) => a.t - b.t);
  };

  /* ---------- raio contra caixa: cobre o assunto? ---------- */
  const barra = (o, p, b) => { const d = sub(p, o); let a = 0, z = .97; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (o[i] < b.min[i] || o[i] > b.max[i]) return false; continue; } let x = (b.min[i] - o[i]) / d[i], y = (b.max[i] - o[i]) / d[i]; if (x > y) [x, y] = [y, x]; a = Math.max(a, x); z = Math.min(z, y); if (a > z) return false; } return true; };

  /** ajusta(câmera) → câmera: última palavra da fábrica sobre cada quadro (ex.: não mostrar além da borda do desenho); a conferência já mede o resultado dela.
   *  plano = {shots, perfil?}; ctx = {palavras, fps, dur, aspecto, limites?: {min, max} (até onde a câmera pode ir), sujeitos: {id: t => caixa}, solidos?: [ids], donos?: {parte: [solidos de que ela faz parte ou que a seguram]}, eventos?: [{id, t, essencial?}]} */
  const compilar = (plano, ctx) => {
    const { palavras = [], fps = 30, dur, aspecto = 9 / 16, sujeitos, solidos = [], donos = {}, eventos = [], limites = null, ajusta = null } = ctx, P = { ...PADRAO, ...(plano.perfil || {}) }, nTotal = Math.round(dur * fps);
    const erro = (id, m) => { throw new Error(`plano ${id}: ${m}`); };
    if (!plano.shots?.length) throw new Error('sem planos (camera.shots)');
    const Q = plano.shots.map(s => ({ ...s, f0: Math.max(0, Math.round(instante(s.de, palavras) * fps)) }));
    Q.forEach((s, i) => {
      const T = TIPO[s.tipo] || erro(s.id, `tipo "${s.tipo}" não existe (${Object.keys(TIPO).join(', ')})`); if (!INTENT.includes(s.intent)) erro(s.id, `intent "${s.intent}" não existe`); if (i && !MOTIVO.includes(s.motivo)) erro(s.id, `corte sem motivo (motivo: ${MOTIVO.join(', ')})`); if (!s.porque) erro(s.id, 'falta "porque": o que o público ganha com este plano');
      if (s.transicao && !TRANSICAO.includes(s.transicao)) erro(s.id, `transição "${s.transicao}" não existe`);
      for (const f of [...(s.foco || []), ...(s.contexto || [])]) if (!sujeitos[f]) erro(s.id, `assunto "${f}" não existe na cena (${Object.keys(sujeitos).join(', ')})`); if (!s.foco?.length && !s.manual) erro(s.id, 'falta foco');
      s.f1 = i + 1 < Q.length ? Q[i + 1].f0 : nTotal; if (s.f1 <= s.f0) erro(s.id, 'termina antes de começar'); if (!i && s.f0 !== 0) erro(s.id, 'o primeiro plano começa no quadro 0');
      s.t0 = s.f0 / fps; s.t1 = s.f1 / fps; for (const k of ['az', 'el', 'fov', 'ocupa']) s[k] = s[k] ?? T[k]; s.janela = s.janela || P.janela;
      s.ev = eventos.filter(e => e.t >= s.t0 - 1e-6 && e.t < s.t1);
    });
    const amostras = s => { const L = new Set([s.f0, s.f1 - 1]); for (let f = s.f0; f < s.f1; f += 4) L.add(f); s.ev.forEach(e => L.add(clamp(Math.round(e.t * fps), s.f0, s.f1 - 1))); return [...L].sort((a, b) => a - b).map(f => f / fps); };
    const pts = (ids, T, desl) => T.flatMap(t => ids.flatMap(id => { const b = sujeitos[id](t); if (!b) return []; const c = cantos(caixa(b)); return desl ? c.map(p => sub(p, desl(t))) : c; }));
    const trilho = s => { // centro do assunto, amaciado: a câmera acompanha sem tremer com ele
      const n = Math.max(1, Math.round((s.suaviza ?? .2) * fps)), C = []; for (let f = s.f0 - 2 * n; f <= s.f1 + 2 * n; f++) { const t = clamp(f, s.f0, s.f1 - 1) / fps, L = s.foco.map(id => sujeitos[id](t)).filter(Boolean).map(b => centro(caixa(b))); C.push(L.length ? esc(L.reduce(som, [0, 0, 0]), 1 / L.length) : C[C.length - 1] || [0, 0, 0]); }
      const eixo = s.segue === true ? [1, 1, 1] : s.segue, S = f => { let r = [0, 0, 0], w = 0; for (let k = -2 * n; k <= 2 * n; k++) { const p = Math.exp(-(k * k) / (n * n)); r = som(r, esc(C[f - s.f0 + 2 * n + k], p)); w += p; } return r.map((x, i) => x / w * eixo[i]); }, M = []; for (let f = s.f0; f < s.f1; f++) M.push(S(f));
      return t => { const x = clamp(t * fps - s.f0, 0, M.length - 1), i = Math.floor(x); return mix(M[i], M[Math.min(M.length - 1, i + 1)], x - i); }; };
    for (const s of Q) {
      const T = amostras(s), m = s.move || {}, q = m.q ?? .06; s.ini = s.t0 + (m.espera ?? 0); const ess = s.ev.filter(e => e.essencial !== false && e.t > s.ini + .35)[0]; s.fim = m.ate != null ? instante(m.ate, palavras) : ess ? ess.t - P.folga_evento / fps : s.t1;
      if (s.manual) { s.p0 = s.manual[0]; s.p1 = s.manual[1] || s.manual[0]; continue; }
      s.des = s.segue ? trilho(s) : null; const o = { az: s.az, el: s.el, fov: s.fov, ocupa: s.ocupa, aspecto, janela: s.janela, lugar: s.lugar };
      const cabe = e => !limites ? true : [0, 1, 2].every(i => { const x = e.alvo[i] + e.dir[i] * e.dist; return x >= (limites.min[i] ?? -1e9) && x <= (limites.max[i] ?? 1e9); });
      // cômodo fechado: se a câmera cairia atrás da parede, a lente abre (até 58°) e ela chega mais perto, com o assunto do mesmo tamanho
      const resolve = q => { let e = enquadra(q); for (let f = q.fov + 2; !cabe(e) && f <= (s.fov_max ?? 58); f += 2) e = enquadra({ ...q, fov: f }); return e; };
      const R = (ids, L) => pts(ids, L, s.des), monta = (e, k = 1) => ({ pos: som(e.alvo, esc(e.dir, e.dist * k)), alvo: e.alvo, fov: e.fov });
      if (m.tipo === 'pan') { // dois enquadramentos: começo e fim do plano (foco pode mudar: m.para)
        const a = resolve({ ...o, pontos: R(s.foco, T.slice(0, Math.max(1, Math.ceil(T.length * .35)))), folgado: R(s.contexto || [], T.slice(0, 1)) }), b = resolve({ ...o, az: m.az ?? s.az, el: m.el ?? s.el, ocupa: m.ocupa ?? s.ocupa, pontos: R(m.para || s.foco, T.slice(Math.floor(T.length * .65))) }); s.p0 = monta(a); s.p1 = monta(b);
      } else {
        let e; try { e = resolve({ ...o, pontos: R(s.foco, T), folgado: R(s.contexto || [], T) }); } catch (x) { erro(s.id, x.message); }
        if (!isFinite(e.dist)) erro(s.id, 'não há enquadramento possível'); const g2 = m.giro || 0;
        s.p0 = monta(e, m.tipo === 'pull' ? 1 : m.tipo === 'push' ? 1 + q : 1); s.p1 = monta(e, m.tipo === 'pull' ? 1 + q : 1);
        if (g2) { const G = k => { const d = direcao(s.az + k, s.el); return pos => som(e.alvo, esc(d, mod(sub(pos.pos, e.alvo)))); }; s.p0.pos = G(-g2 / 2)(s.p0); s.p1.pos = G(g2 / 2)(s.p1); }
        s.dist = e.dist;
      }
    }
    const em = t => { const f = clamp(Math.floor(t * fps + 1e-4), 0, nTotal - 1); let s = Q[0]; for (const x of Q) if (f >= x.f0) s = x; const u = quintica((t - s.ini) / Math.max(1 / fps, s.fim - s.ini)), d = s.des ? s.des(t) : [0, 0, 0], c = { pos: som(mix(s.p0.pos, s.p1.pos, u), d), alvo: som(mix(s.p0.alvo, s.p1.alvo, u), d), fov: lerp(s.p0.fov, s.p1.fov, u), rolagem: (s.rolagem || 0) * RAD };
      return { ...(ajusta ? ajusta(c) : c), plano: s, i: Q.indexOf(s), u, d: t - s.t0 }; };

    /* ---------- conferência ---------- */
    const conferir = () => {
      const A = [], diz = (s, nivel, regra, m) => A.push({ plano: s.id, nivel, regra, recado: m }), jan = janelasDeCorte({ palavras, eventos, dur, fps }), L = [];
      Q.forEach((s, i) => {
        const T = amostras(s), v = Q[i - 1]; let vis = 1, dentro = 1, leg = P.legenda && /rosto|cabeca/.test((s.foco || []).join()) ? 0 : null, cob = 0, n = 0, face = 0, cs = [], vmax = 0, ant = null, fora = 0;
        for (const t of T) { const c = em(t), pan = s.move?.tipo === 'pan', movendo = pan && c.u > .02 && c.u < .98, B = ((pan && c.u >= .5 && s.move.para) || s.foco || []).map(id => [id, sujeitos[id](t)]).filter(x => x[1]).map(([id, b]) => [id, caixa(b)]); if (!B.length) { vis = 0; continue; } if (s.entra && t < s.t0 + s.entra) continue;   // entra: segundos em que o assunto ainda está chegando
          const b = naTela(B.flatMap(x => cantos(x[1])), c, aspecto), ar = Math.max(1e-6, (b.x1 - b.x0) * (b.y1 - b.y0)), cort = (x0, y0, x1, y1) => Math.max(0, Math.min(b.x1, x1) - Math.max(b.x0, x0)) * Math.max(0, Math.min(b.y1, y1) - Math.max(b.y0, y0)) / ar;
          if (b.z < .1) vis = 0; if (!movendo) { vis = Math.min(vis, cort(0, 0, 1, 1)); dentro = Math.min(dentro, cort(...s.janela)); if (leg !== null) leg = Math.max(leg, cort(...P.legenda)); } cs.push(ar);
          if (!movendo) for (const [id, x] of B) { const alvos = [centro(x), mix(centro(x), x.max, .55), mix(centro(x), x.min, .55)]; for (const p of alvos) { n++; if (solidos.some(k => k !== id && !id.startsWith(k + '_') && !(donos[id] || []).includes(k) && !(s.foco || []).includes(k) && !(s.ignora || []).includes(k) && sujeitos[k](t) && barra(c.pos, p, caixa(sujeitos[k](t))))) cob++; } }
          if (/rosto|cabeca/.test(s.foco.join()) && c.fov > 48) face = Math.max(face, c.fov); }
        for (let f = s.f0; f < s.f1; f++) { const c = em(f / fps); if (limites && [0, 1, 2].some(i => c.pos[i] < (limites.min[i] ?? -1e9) - 1e-3 || c.pos[i] > (limites.max[i] ?? 1e9) + 1e-3)) fora++; const L = Math.tan(c.fov * RAD / 2) * mod(sub(s.p0.pos, s.p0.alvo)), q = [s.p0.alvo, som(s.p0.alvo, [0, L * .6, 0])].map(z => projeta(s.des ? som(z, s.des(f / fps)) : z, c, aspecto)); if (ant) q.forEach((p, k) => { vmax = Math.max(vmax, Math.hypot((p.x - ant[k].x) * aspecto, p.y - ant[k].y) * fps); }); ant = q; }
        const d = s.t1 - s.t0, min = s.min ?? Math.max(P.curto, TIPO[s.tipo].min * .8), j = jan.filter(x => Math.abs(x.t - s.t0) <= 3.5 / fps).sort((a, b) => b.nota - a.nota)[0], melhor = jan.filter(x => Math.abs(x.t - s.t0) < .4).sort((a, b) => b.nota - a.nota)[0];
        if (!s.manual) { if (vis < .92) diz(s, 'erro', 'cortado', `${Math.round((1 - vis) * 100)}% do assunto sai do quadro`); else if (dentro < .8 && !s.sangra) diz(s, 'aviso', 'margem', `${Math.round((1 - dentro) * 100)}% do assunto fora da área segura`); if (n && cob / n > .34) diz(s, 'erro', 'coberto', `algo tampa ${Math.round(cob / n * 100)}% do assunto`); }
        // continuidade: quem muda de lugar de um quadro para o outro tem de mudar no corte, não dentro do plano
        for (const k of new Set([...solidos, ...(s.foco || [])])) { let a = null; for (let f = s.f0; f < s.f1; f++) { const x = sujeitos[k](f / fps), c = x && centro(caixa(x)); if (a && c && mod(sub(c, a)) > (P.salto_max ?? .35)) { const v = naTela([a, c], em(f / fps), aspecto); if (v.z > .1 && v.x1 > 0 && v.x0 < 1 && v.y1 > 0 && v.y0 < 1) { diz(s, 'erro', 'salto', `${k} muda de lugar no quadro ${f - s.f0} do plano, à vista`); break; } } a = c; } }
        if (fora) diz(s, 'erro', 'parede', `a câmera sai do cenário em ${fora} quadro(s)`);
        if (d < min) diz(s, 'aviso', 'curto', `${d.toFixed(2)} s; este tipo pede ${min.toFixed(2)} s`); if (d > (s.max ?? P.longo)) diz(s, 'aviso', 'longo', `${d.toFixed(1)} s sem mudar de informação`);
        if (vmax > (s.vel_max ?? P.vel_max)) diz(s, 'aviso', 'pressa', `câmera corre ${vmax.toFixed(2)} telas por segundo`); if (face) diz(s, 'aviso', 'lente', `rosto com lente de ${face}°`);
        if (v) { const dA = Math.acos(clamp(dot(uni(sub(v.p1.pos, v.p1.alvo)), uni(sub(s.p0.pos, s.p0.alvo))), -1, 1)) / RAD, abre = c => Math.tan(c.fov * RAD / 2) * mod(sub(c.pos, c.alvo)), tam = (abre(v.p1) / abre(s.p0)) ** 2, raiz = q => [...new Set((q.foco || []).map(x => x.replace(/_(rosto|busto|cabeca)$/, '')))].sort().join(), mesmo = raiz(v) === raiz(s); if (mesmo && dA < 25 && tam > .55 && tam < 1.8) diz(s, 'aviso', 'quase_igual', `muda só ${dA.toFixed(0)}° e ${Math.round((tam - 1) * 100)}% de tamanho: parece erro de corte`);
          for (const e of eventos) { const q = s.f0 - Math.ceil(e.t * fps - 1e-6); if (e.essencial !== false && q > 0 && q < 5) diz(s, 'erro', 'corta_contato', `corta ${q} quadro(s) depois de ${e.id}`); }
          if (s.eixo && v.eixo && s.eixo.join() === v.eixo.join() && !s.reorienta) { const lado = x => { const t = x.t0, a = centro(caixa(sujeitos[x.eixo[0]](t))), b = centro(caixa(sujeitos[x.eixo[1]](t))), p = em(t).pos; return Math.sign((b[0] - a[0]) * (p[2] - a[2]) - (b[2] - a[2]) * (p[0] - a[0])); }; if (lado(s) !== lado(v)) diz(s, 'erro', 'eixo', 'a câmera pulou para o outro lado do eixo sem reorientar'); } }
        s._area = cs[cs.length - 1];
        L.push({ id: s.id, beat: s.beat ?? null, choice_id: s.choice_id ?? null, start_frame: s.f0, end_frame: s.f1, t0: +s.t0.toFixed(3), t1: +s.t1.toFixed(3), dur_s: +d.toFixed(2), type: s.tipo, intent: s.intent, subject_ids: s.foco || [], context_ids: s.contexto || [], cut_reason: s.motivo ?? 'abertura', why: s.porque, transition: s.transicao || 'direto', move: s.segue ? 'tracking' : s.move?.tipo || 'hold', window: j ? j.porque : 'fora das janelas sugeridas', window_score: +(j?.nota ?? 0).toFixed(2), better_window: melhor && melhor.nota > (j?.nota ?? 0) + .15 ? { t: melhor.t, why: melhor.porque } : null, visible: +vis.toFixed(3), in_safe_area: +dentro.toFixed(3), roi_share: +((cs.reduce((a, b) => a + Math.min(1, b), 0) / Math.max(1, cs.length))).toFixed(3), max_speed: +vmax.toFixed(2), caption_overlap: leg === null ? null : +leg.toFixed(3), events: s.ev.map(e => e.id) });
      });
      return { avisos: A, edl: L, estado: A.some(a => a.nivel === 'erro') ? 'blocked' : 'ready_for_review' };
    };
    return { em, planos: Q, cortes: Q.map(s => s.t0), conferir, dur, fps, perfil: P };
  };
  /** peso dos dois lados (Escolhas): tempo, planos, tamanho na tela e revelações. Diferença é para justificar, não para zerar. */
  const equilibrio = edl => { const L = {}; for (const p of edl) if (p.choice_id) { const x = L[p.choice_id] = L[p.choice_id] || { segundos: 0, planos: 0, area: 0, revelacoes: 0, reacoes: 0 }; x.segundos += p.dur_s; x.planos++; x.area += p.roi_share * p.dur_s; x.revelacoes += +(p.intent === 'reveal' || p.intent === 'payoff'); x.reacoes += +(p.type === 'reaction'); } for (const x of Object.values(L)) { x.area = +(x.area / x.segundos).toFixed(3); x.segundos = +x.segundos.toFixed(2); } return L; };
  const API = { versao: '1.0.0', TIPO, INTENT, MOTIVO, TRANSICAO, JANELA, compilar, enquadra, projeta, naTela, instante, janelasDeCorte, equilibrio, caixa, cantos, quintica };
  g.CAMERA = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
