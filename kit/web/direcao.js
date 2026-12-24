// direcao.js — DIRETOR VIRTUAL no Acontecidos (opt-in). Traduz um plano (direcao.json) para o que o canal já tinha: rosto(), POSE, person() e câmera.
// Não desenha ninguém e não guarda estado: tudo é função pura do quadro. Guia: docs/BIBLIA_ATUACAO.md e nucleo/DIRECAO.md
import './diretor.js';
import { THREE, camera, placeCard, CARD_H } from './engine.js';
import * as K from './toon.js';
import { rosto, POSE } from './atuacao.js';
import { q } from './motion.js';
export const DIR = globalThis.DIRETOR;
const { clamp, lerp, suave, mola, sorte } = DIR, PX = CARD_H / 1000, rad = Math.PI / 180, lado = (h) => (h === 'E' ? 0 : 1);   // E = esquerda da tela, D = direita
const LA = -2.1;

/* medidas do boneco sem desenhar na tela: uma vez por corpo, para o IK saber onde ficam ombro, quadril e cabeça */
const MED = new Map(), rasc = Object.assign(document.createElement('canvas'), { width: 600, height: 1000 }).getContext('2d');
const medida = (o, seed, crouch, facing) => { const c = q(crouch, 8), f = q(facing, 4), k = `${o.build}|${seed}|${c}|${f}`; if (!MED.has(k)) MED.set(k, K.person(new K.Pen(rasc), o, { seed, light: LA, legs: { crouch: c }, facing: f })); return MED.get(k); };
const gira = (p, c, g) => { const a = g * rad, x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]; };
/* pontos do próprio corpo, já com a inclinação do tronco e da cabeça (px do cartão) */
const NO_CORPO = { boca: (M) => [300, M.hc + 24 * M.u, 1], queixo: (M) => [300, M.hc + 44 * M.u, 1], nuca: (M, s) => [300 + s * 44 * M.u, M.hc - 30 * M.u, 1], testa: (M, s) => [300 + s * 26 * M.u, M.hc - 30 * M.u, 1], peito: (M, s) => [300 + s * 6 * M.u, M.chin + .34 * M.HH, 0], chapeu: (M, s) => [300 + s * 60 * M.u, M.hc - 46 * M.u, 1], cintura: (M, s) => [300 + s * 38 * M.u, M.hipY - .12 * M.HH, 0] };

/**
 * dirigir(plano, { palavras, atores, alvos, planos })
 *  atores: { nome: { o: figurino, seed, pos: (t) => [x, y, z], s, flip, res, prop } }     alvos: { nome: [x, y, z] | (t) => [x, y, z] }
 *  planos: editorial/atuacao.json → shots
 */
export const dirigir = (plano, { palavras = null, atores = {}, alvos = {}, planos = {}, fps = 30 } = {}) => {
  const D = DIR.compilar(plano, { palavras, fps }), T = (f) => f / fps, contatos = [];
  const posDe = (n, t) => { const A = atores[n]; return A ? (typeof A.pos === 'function' ? A.pos(t) : A.pos) : null; };
  const ponto = (n, t) => { if (n === 'publico' || n === 'camera') return null; if (atores[n]) { const p = posDe(n, t); return [p[0], p[1] + 1.55 * (atores[n].s || 1), p[2]]; } const a = alvos[n]; if (!a) throw new Error(`direcao.js: alvo "${n}" não existe`); return typeof a === 'function' ? a(t) : a; };
  /* o cartão olha para a câmera: eixo "direita" do cartão no mundo */
  const eixo = (p) => { const y = Math.atan2(camera.position.x - p[0], camera.position.z - p[2]); return [Math.cos(y), -Math.sin(y)]; };

  /** estado completo de um personagem no quadro f: { opts (para person), x, y, z, sx, sy } */
  const ator = (n, f) => {
    const A = atores[n], t = T(f), P = posDe(n, t), s = A.s || 1, dirX = eixo(P), viv = D.vivo(n, t);
    const m = { arms: POSE.parado.arms.map((a) => ({ ...a })), tilt: 0, headTilt: 0, crouch: 0, dx: 0, dy: 0, sx: 1, sy: 1, l: 0, r: 0, face: 0, sobre: [] };
    if (A.pose) { const B = POSE[A.pose]; m.arms = B.arms.map((a) => ({ ...a })); m.tilt = B.tilt; m.headTilt = B.headTilt; m.crouch = B.crouch; }
    m.tilt += 1.1 * viv.peso; m.headTilt += 1.6 * viv.cab; m.arms.forEach((a, i) => { a.a += 1.3 * viv.resp * (i ? 1 : .8); });
    // olhar: o olho chega antes; a cabeça vira de verdade (facing contínuo) e só depois o tronco acompanha um pouco
    let look = 0, face = 0, sobe = 0;
    for (const w of D.olhar(n, t)) { const p = w.alvo === 'frente' ? null : ponto(w.alvo, t); let h = 0, v = 0; if (p) { const dx = p[0] - P[0], dz = p[2] - P[2], r = dx * dirX[0] + dz * dirX[1], pf = Math.abs(dx * dirX[1] - dz * dirX[0]); h = clamp(r / (.35 + .45 * pf + .55 * Math.abs(r)), -1, 1); v = clamp((p[1] - P[1] - 1.55 * s) / (.8 + Math.hypot(r, pf) * .6), -1, 1); }
      look += w.olho * h; face += w.cabeca * h; sobe += w.cabeca * v; }
    if (A.flip) { look = -look; face = -face; }
    m.face = face * .9; m.headTilt += -9 * sobe * (face < -.05 ? -1 : 1) + 2.5 * face; m.tilt += 2.2 * face - 3 * Math.max(0, sobe);
    const nerv = D.tranco(n, t); m.tilt += -7 * nerv; m.headTilt += -5 * nerv; m.sy *= 1 + .06 * nerv; m.sx /= 1 + .03 * nerv;
    // gestos, do menos para o mais importante
    const mira = (i, alvo, k, corpoPt) => { const cabPt = corpoPt && NO_CORPO[corpoPt](medida(A.o, A.seed, 0, 0), 1)[2], M = medida(A.o, A.seed, m.crouch, m.face), sd = i ? 1 : -1; let X, Y;
      if (corpoPt) { const [x, y, cab] = NO_CORPO[corpoPt](M, sd); let c = [x, y]; if (cab) c = gira(c, [300, M.chin], m.headTilt); X = c[0]; Y = c[1]; }   // já no sistema do tronco
      else { const p = ponto(alvo, t), r = ((p[0] - P[0] - m.dx * dirX[0]) * dirX[0] + (p[2] - P[2] - m.dx * dirX[1]) * dirX[1]) * (A.flip ? -1 : 1); [X, Y] = gira([300 + r / (PX * s * m.sx), 975 - (p[1] - P[1] - m.dy) / (PX * s * m.sy)], [300, M.hipY], -m.tilt); }
      const S = M.ombros[i], dx = sd * (X - S[0]), dy = Y - S[1], d = Math.hypot(dx, dy), g = DIR.ik2(M.Lu, M.Lf, d), th = Math.atan2(dx, dy) / rad; const fora = corpoPt === 'chapeu' || corpoPt === 'nuca' || corpoPt === 'testa' || corpoPt === 'cintura' ? -1 : 1; let a = th - fora * g.ombro / rad; const e = fora * g.dobra / rad; if (a < -130) a += 360; if (cabPt && k > .55) m.sobre.push(sd);
      const v = m.arms[i]; v.a = lerp(v.a, a, k); v.e = lerp(v.e, e, k); if (k > .45) v.front = true; return Math.max(0, d - M.Lu - M.Lf) * PX * s; };
    const vai = (i, a, e, k, front = true) => { const v = m.arms[i]; v.a = lerp(v.a, a, k); v.e = lerp(v.e, e, k); if (k > .45) v.front = front; };
    const G = {
      apontar: (x, i) => { const p = ponto(x.a.object, t), r = ((p[0] - P[0]) * dirX[0] + (p[2] - P[2]) * dirX[1]) * (A.flip ? -1 : 1), a = Math.atan2((i ? 1 : -1) * r, -(p[1] - P[1] - 1.25 * s)) / rad; vai(i, Math.min(a, 128) - 26 * x.preparo, 4 + 40 * x.preparo, Math.max(x.k, x.preparo * .4)); m.tilt += 3 * x.k * (i ? 1 : -1); },
      alcancar: (x, i) => { const p = ponto(x.a.object, t), r = ((p[0] - P[0]) * dirX[0] + (p[2] - P[2]) * dirX[1]) * (A.flip ? -1 : 1); m.tilt += (x.a.inclina ?? 5) * x.k * Math.sign(r) - 3 * x.preparo * Math.sign(r); const falta = mira(i, x.a.object, x.k); if (x.contato && x.k > .97 && !x.a.erra) contatos.push({ f, quem: n, mao: i ? 'D' : 'E', acao: x.a.do, alvo: x.a.object, falta }); },
      bater: (x, i) => { vai(i, 168, 24, clamp(x.preparo * 1.2)); m.tilt += -9 * x.preparo + 10 * x.k; m.dy += .05 * x.preparo; const falta = mira(i, x.a.object, x.k); if (x.contato && x.k > .97) contatos.push({ f, quem: n, mao: i ? 'D' : 'E', acao: 'bater', alvo: x.a.object, falta }); },
      arremessar: (x, i) => { vai(i, 185, 60, x.preparo); m.tilt += (-12 * x.preparo + 14 * x.k) * (i ? 1 : -1); vai(i, 82, 6, x.k); },
      mao_na_boca: (x, i) => mira(i, 0, x.k, 'boca'), segurar_na_cabeca: (x, i) => mira(i, 0, x.k, 'chapeu'), mao_no_queixo: (x, i) => { mira(i, 0, x.k, 'queixo'); m.headTilt += 4 * x.k; }, mao_na_cabeca: (x, i) => { mira(i, 0, x.k, 'nuca'); m.arms[i].e += 6 * x.k * Math.sin((t - x.a.t) * 16); }, mao_na_cintura: (x, i) => mira(i, 0, x.k, 'cintura'), mao_no_peito: (x, i) => mira(i, 0, x.k, 'peito'), proteger_os_olhos: (x, i) => mira(i, 0, x.k, 'testa'),
      abrir_os_bracos: (x) => { [0, 1].forEach((i) => vai(i, 74, 22 - 20 * x.preparo, x.k)); m.tilt -= 3 * x.k; }, erguer_os_bracos: (x, i, so) => { const b = Math.sin((t - x.a.t) * 13) * (x.a.bate ?? 8); (so ? [i] : [0, 1]).forEach((j) => { vai(j, 20, 40, x.preparo * .7); vai(j, (x.a.abre ?? 156) + (j ? b : -b), 12, x.k); });   // abre: 138 para chapéu de aba larga não esconder os braços
       m.sy *= 1 - .05 * x.preparo + .03 * x.k; },
      proteger_a_cabeca: (x) => { [0, 1].forEach((i) => vai(i, 128, 78, x.k)); m.headTilt += 6 * x.k; }, bater_o_punho: (x, i) => { const b = Math.abs(Math.sin((t - x.a.t) * 11)); vai(i, 150 - 40 * b, 40, x.k); m.tilt += 4 * b * x.k; },
      susto: (x) => { [0, 1].forEach((i) => vai(i, POSE.susto.arms[i].a, POSE.susto.arms[i].e, x.k)); m.tilt -= 7 * x.k; m.crouch += .2 * x.k; }, rir: (x) => { [0, 1].forEach((i) => vai(i, 34, 104, x.k)); m.tilt += (6 + 3.4 * Math.sin((t - x.a.t) * 17)) * x.k; m.headTilt -= 8 * x.k; m.crouch += .25 * x.k; m.dy += .015 * x.k * Math.abs(Math.sin((t - x.a.t) * 17)); },
      estufar: (x) => { [0, 1].forEach((i) => { if (!x.a.so_corpo) vai(i, 28, 62, x.k); }); m.tilt += 3 * x.preparo - 6 * x.k; m.headTilt -= 6 * x.k; m.sy *= 1 + .04 * x.k; m.sx *= 1 + .03 * x.k; }, encolher: (x) => { m.tilt += 6 * x.k; m.headTilt += 8 * x.k; m.crouch += .9 * x.k; m.sy *= 1 - .07 * x.k; m.sx *= 1 + .03 * x.k; },
      recuar: (x) => { const L = x.a.side ?? 1; m.dx += L * (x.a.dist ?? .3) * x.k; m.tilt += L * (-3 * x.preparo + 7 * (x.k > .02 && !x.contato ? x.k : x.k * .5)); }, avancar: (x) => { const L = x.a.side ?? 1; m.dx += L * (x.a.dist ?? .3) * x.k; m.tilt += L * (-4 * x.preparo + 7 * x.k); }, espiar: (x) => { const L = x.a.side ?? 1; m.tilt += L * 15 * x.k - L * 3 * x.preparo; m.headTilt -= L * 6 * x.k; m.dx += L * .16 * x.k; },
      pular: (x) => { const h = x.a.alto ?? .22, dur = x.a.ate - x.a.t, u = clamp((t - x.a.t) / dur), ar = 4 * u * (1 - u) * (t >= x.a.t && t <= x.a.ate ? 1 : 0), pousa = mola(t - x.a.ate, .1, 20); m.dy += h * ar; m.crouch += .7 * x.preparo + .5 * Math.max(0, pousa); m.sy *= 1 - .1 * x.preparo + .05 * ar - .09 * pousa; m.sx *= 1 + .06 * x.preparo + .05 * pousa; m.l += .3 * ar; m.r += .22 * ar; },
      desabar: (x) => { [0, 1].forEach((i) => vai(i, 5, 3, x.k, i === 1)); m.tilt += 8 * x.k; m.headTilt += 14 * x.k; m.crouch += .35 * x.k; m.sy *= 1 - .05 * x.k; }, abaixar: (x) => { m.dy -= (x.a.dist ?? .5) * x.k; m.crouch += .5 * x.k; }, cambalear: (x) => { const w = Math.sin((t - x.a.t) * 7.5); m.dx += .13 * w * x.k; m.tilt += 9 * Math.sin((t - x.a.t) * 7.5 - .5) * x.k; m.headTilt += 7 * Math.sin((t - x.a.t) * 7.5 - 1.2) * x.k; m.l += .3 * Math.max(0, w) * x.k; m.r += .3 * Math.max(0, -w) * x.k; },
      tremer: (x) => { m.dx += .012 * Math.sin(t * 71) * x.k; m.tilt += .9 * Math.sin(t * 63) * x.k; }, negar: (x) => { const w = Math.sin((t - x.a.t) * 13); m.face = lerp(m.face, .7 * w, x.k); m.headTilt += 2 * w * x.k; }, assentir: (x) => { const w = Math.max(0, Math.sin((t - x.a.t) * 12)); m.headTilt += 7 * w * x.k; m.sy *= 1 - .012 * w * x.k; },
      batida: (x) => { const y = mola(t - x.a.t + .02, .11, 24); m.sy *= 1 - (x.a.forca ?? .26) * y; m.sx *= 1 + (x.a.forca ?? .26) * .55 * y; m.crouch += .6 * Math.max(0, y); m.headTilt += 6 * y; }, bater_o_pe: (x) => { const w = Math.max(0, Math.sin((t - x.a.t) * 15)); m.r += .22 * w * x.k; m.tilt += .8 * w * x.k; },
      marchar: (x) => passo(x, x.a.cadencia ?? 6, .4, 14), correr: (x) => passo(x, x.a.cadencia ?? 13, .62, 22), largar: () => 0,
    }; G.segurar = G.empurrar = G.alcancar;
    const passo = (x, sp, alto, br) => { const w = Math.sin(t * sp + (A.fase || 0)), w2 = Math.sin(t * sp + (A.fase || 0) - .7); m.l += alto * Math.max(0, w) * x.k; m.r += alto * Math.max(0, -w) * x.k; m.dy += .05 * Math.abs(w) * x.k; m.sy *= 1 - .022 * (1 - Math.abs(w)) * x.k; m.tilt += (2.4 * w + (x.a.do === 'correr' ? 7 * (x.a.side ?? 1) : -2)) * x.k; m.headTilt -= 2.2 * w2 * x.k; if (!x.a.so_pernas) { m.arms[0].a += (br * w) * x.k; m.arms[1].a += (br * -w * .5) * x.k; } };
    const vivas = D.agindo(n, t); for (const x of vivas) { const g = G[x.a.do]; if (!g) throw new Error(`direcao.js: ação "${x.a.do}" sem tradução`); const mao = x.a.hand; if (x.a.hands === 2) { g(x, 0, true); if (['alcancar', 'segurar', 'empurrar', 'bater', 'mao_na_boca', 'segurar_na_cabeca', 'mao_na_cabeca', 'mao_na_cintura', 'proteger_os_olhos', 'erguer_os_bracos', 'mao_no_peito'].includes(x.a.do)) { const o2 = x.a.object2; g(o2 ? { ...x, a: { ...x.a, object: o2 } } : x, 1, true); } } else g(x, lado(mao), !!mao); }
    // rosto e pálpebra: a piscada some enquanto o rosto está trocando (o olho arregalado precisa ser visto)
    const L = (D.rostos[n] || []).map((c) => [Math.round(c.t * fps), c.exp, Math.max(3, Math.round(c.dur * fps))]), R0 = D.rosto(n, t), expr = L.length ? rosto(L[0][0] > 1 ? [[0, A.cara || 'neutro'], ...L] : L, f) : A.expr || 'neutral';
    const b = R0.desde != null && R0.desde < .4 ? 0 : D.pisca(n, t), blink = b > .75 ? 1 : b > .25 ? .5 : 0;
    return { opts: { expr, look: q(look, 10), blink, facing: q(clamp(m.face, -1, 1), 8), seed: A.seed, t: q(t, 6), tilt: m.tilt, headTilt: m.headTilt, arms: m.arms, sobre: m.sobre.length ? m.sobre : undefined, legs: { l: clamp(m.l), r: clamp(m.r), crouch: clamp(m.crouch) }, prop: typeof A.prop === 'function' ? A.prop(t) : A.prop }, x: P[0] + m.dx * dirX[0], y: P[1] + m.dy, z: P[2] + m.dx * dirX[1], sx: m.sx, sy: m.sy, s };
  };
  const cartao = (id, o, E, { res = 'hi', flip, blob } = {}) => { const [w, h] = { hi: [720, 1200], mid: [420, 700], lo: [240, 400] }[res];
    placeCard({ id, x: E.x, y: E.y, z: E.z, s: E.s, sx: E.sx, sy: E.sy, w, h, flip, blob, key: `${id}|${o.jacket}|${o.hat}|${res}|${JSON.stringify(E.opts, (k, v) => (typeof v === 'number' ? q(v, 20) : v))}`, draw: (g) => K.person(new K.Pen(g), o, { light: LA, ...E.opts }) }); };
  const poe = (n, f) => { const A = atores[n], E = ator(n, f); cartao(n, A.o, E, A); return E; };
  /** onde está a mão (para o objeto ir junto) ou o topo da cabeça, no mundo */
  const mao = (E, o, h, extra = 0) => { const M = medida(o, E.opts.seed, E.opts.legs.crouch, E.opts.facing), i = lado(h), sd = i ? 1 : -1, S = M.ombros[i], a = E.opts.arms[i], g1 = a.a * rad, g2 = (a.a + a.e) * rad; return mundo(E, gira([S[0] + sd * (Math.sin(g1) * M.Lu + Math.sin(g2) * (M.Lf + extra)), S[1] + Math.cos(g1) * M.Lu + Math.cos(g2) * (M.Lf + extra)], [300, M.hipY], E.opts.tilt)); };
  const mundo = (E, c) => { const e = eixo([E.x, 0, E.z]), r = (c[0] - 300) * PX * E.s * E.sx; return [E.x + r * e[0], E.y + (975 - c[1]) * PX * E.s * E.sy, E.z + r * e[1]]; };
  const topo = (E, o, sobe = 0) => { const M = medida(o, E.opts.seed, E.opts.legs.crouch, E.opts.facing), ch = gira([300, M.chin], [300, M.hipY], E.opts.tilt), g = E.opts.tilt + E.opts.headTilt, h = M.chin - M.hc + M.HH / 2 + sobe / PX; return { p: mundo(E, [ch[0] + Math.sin(g * rad) * h, ch[1] - Math.cos(g * rad) * h]), roll: -g * rad }; };

  /** multidão: cada um com seu tempo. A reação corre como onda a partir de `origem` (r.wave em m/s); parte percebe tarde, parte ignora.
   *  membros: [{ id, o, seed, pos, s, res, prop, anda (0..1), sp }]   vivo: opts extras por membro */
  const multidao = (n, membros, f, { base = ['neutro'], origem = null, andar = null, prop } = {}) => { const t = T(f), R = D.reacoes.filter((r) => r.who === n);
    membros.forEach((b, i) => { const sm = b.seed ?? 40 + i, P = typeof b.pos === 'function' ? b.pos(t) : b.pos, fase = i * .22 + sorte(n, i) * 1.2, rosts = [[0, base[i % base.length], 7]], poses = []; let tr = 0, look = .3 * (sorte(n, i, 'l') - .5), face = 0; const e = eixo(P);
      for (const r of R) { if (sorte(n, i, r.beat, 'ig') < (r.ignora ?? .12)) continue; const o = r.origem ? ponto(r.origem, r.t) : origem || P, t0 = r.t + Math.hypot(P[0] - o[0], P[2] - o[2]) / (r.wave ?? 14) + .16 * sorte(n, i, r.beat, 'at'); const op = [].concat(r.poses || r.pose || []), ps = op.length ? op[Math.floor(sorte(n, i, r.beat, 'po') * op.length)] : null, fs = [].concat(r.caras || r.exp || []);
        if (fs.length) rosts.push([Math.round(t0 * fps), fs[Math.floor(sorte(n, i, r.beat, 'fa') * fs.length)], 4]); if (ps) poses.push([t0 + .05, ps]); tr += t > t0 ? (r.force ?? .6) * mola(t - t0, .2, 13) : 0;
        if (r.look && t > t0) { const p = ponto(r.look, t), h = p ? clamp(((p[0] - P[0]) * e[0] + (p[2] - P[2]) * e[1]) / (.4 + Math.hypot(p[0] - P[0], p[2] - P[2]) * .6), -1, 1) : 0; look = lerp(look, h, DIR.CURVA.rapida((t - t0) / .08)); face = lerp(face, h * .9, suave(.06, .3, t - t0)); } }
      const v = DIR.vivo(n + i, t, .35), pa = poses.filter((p) => t >= p[0]).pop(), kk = pa ? DIR.CURVA.reacao((t - pa[0]) / .4) : 0, A0 = POSE.parado, A1 = pa ? POSE[pa[1]] : A0, an = andar ? andar(i, t) : 0, w = Math.sin(t * (b.sp || 6) + fase), festa = pa && pa[1] === 'comemorar' ? Math.sin((t - pa[0]) * 12) : 0, ri = pa && pa[1] === 'rir' ? Math.sin((t - pa[0]) * 17) : 0;
      const arms = A0.arms.map((a, j) => ({ a: lerp(a.a, A1.arms[j].a, kk) + 1.4 * v.resp + 14 * an * (j ? -w : w) + (j ? 13 : -13) * festa * kk, e: lerp(a.e, A1.arms[j].e, kk), front: kk > .5 ? A1.arms[j].front : a.front })), pul = festa > 0 ? .13 * festa * kk : 0, bl = DIR.pisca(n + i, t, { intervalo: [2, 5] });
      cartao(b.id || n + i, b.o, { x: P[0], y: (P[1] || 0) + .045 * Math.abs(w) * an + pul, z: P[2], s: b.s || 1, sx: 1 + .02 * tr, sy: 1 + .05 * tr - (pa && festa < 0 ? .03 * -festa * kk : 0), opts: { expr: rosto(rosts.sort((x, y) => x[0] - y[0]), f), look: q(look, 6), facing: q(face, 6), blink: pa && t - pa[0] < .4 ? 0 : bl > .75 ? 1 : bl > .25 ? .5 : 0, seed: sm, t: q(t, 6),
        tilt: lerp(0, A1.tilt, kk) + 1.2 * v.peso - 6 * tr + 2 * w * an + 3 * ri * kk, headTilt: lerp(0, A1.headTilt, kk) + 1.8 * v.cab - 2 * Math.sin(t * (b.sp || 6) + fase - .7) * an, legs: { l: .4 * Math.max(0, w) * an, r: .4 * Math.max(0, -w) * an, crouch: clamp(lerp(0, A1.crouch, kk)) }, arms, prop: prop ? prop(i, t) : b.prop } }, b); }); };

  /* câmera: o plano nasce da caixa de quem importa. Cantos de todos os alvos são projetados e a lente recua até caberem, mesmo em profundidades diferentes */
  const cantos = (c, t) => { const P = planos[c.shot] || {}, corpo = c.corpo || P.corpo || [0, 2], out = [];
    for (const w of [].concat(c.target || [])) { const A = atores[w], p = A ? posDe(w, t) : ponto(w, t), s = A ? A.s || 1 : 1, ra = c.raio ?? .3, hw = A ? .42 * s : ra, y0 = A ? p[1] + corpo[0] * s : p[1] - ra, y1 = A ? p[1] + corpo[1] * s : p[1] + ra; out.push(p[0], p[2], hw, y0, y1); }
    return out; };
  const enquadra = (C, yaw, alt, fov, ocupa) => { const y = yaw * rad, a = alt * rad, tg = Math.tan(fov * rad / 2), fw = [-Math.sin(y) * Math.cos(a), -Math.sin(a), -Math.cos(y) * Math.cos(a)], rt = [Math.cos(y), 0, -Math.sin(y)], up = [-Math.sin(y) * Math.sin(a), Math.cos(a), -Math.cos(y) * Math.sin(a)], n = C.length / 5, pts = [];
    for (let i = 0; i < n; i++) { const [x, z, hw, y0, y1] = C.slice(i * 5, i * 5 + 5); for (const s of [-1, 1]) for (const yy of [y0, y1]) pts.push([x + s * hw * rt[0], yy, z + s * hw * rt[2]]); }
    const M = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length), dot = (p, v) => (p[0] - M[0]) * v[0] + (p[1] - M[1]) * v[1] + (p[2] - M[2]) * v[2], V = pts.map((p) => [dot(p, rt), dot(p, up), dot(p, fw)]); let d = 6, cx = 0, cy = 0;
    for (let it = 0; it < 14; it++) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const v of V) { const pf = Math.max(.3, v[2] + d), X = (v[0] - cx) / (pf * tg * 9 / 16), Y = (v[1] - cy) / (pf * tg); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      cx += (x0 + x1) / 2 * d * tg * 9 / 16; cy += (y0 + y1) / 2 * d * tg; d *= .5 + .5 * Math.max(x1 - x0, y1 - y0) / 2 / ocupa; }
    return { alvo: M.map((m, k) => m + cx * rt[k] + cy * up[k]), d, fw, up, tg }; };
  const camera_ = (f) => { const t = T(f), c = D.camera(t), P = planos[c.shot]; if (!P) throw new Error(`direcao.js: plano "${c.shot}" não existe`);
    const segue = c.move === 'segue' || c.segue, C = segue ? DIR.seguir((x) => cantos(c, x), t, c.t, c.tau ?? .2) : cantos(c, c.t + (c.mede ?? 0)), fov = c.fov ?? P.fov ?? 40;
    const E = enquadra(C, (c.yaw || 0) + (c.gira || 0) * suave(0, 1, c.u), c.alt ?? P.alt ?? 3, fov, c.ocupa ?? P.ocupa ?? .5);
    const zoom = { aproxima: 1 + (c.quanto ?? .1) * suave(0, 1, c.u), afasta: 1 + (c.quanto ?? .12) * (1 - suave(0, 1, c.u)), soco: 1 + (c.quanto ?? .14) * DIR.CURVA.rapida(c.d / .16), segue: 1 + .03 * c.u, fica: 1 + .02 * c.u }[c.move] ?? 1;
    const d = E.d / zoom, h = 2 * d * E.tg, alvo = E.alvo.map((v, k) => v - E.up[k] * h * (c.desce ?? .07)), pos = alvo.map((v, k) => v - E.fw[k] * d); pos[1] = Math.max(.2, pos[1]); let roll = c.roll || 0;
    for (const x of D.efeitos) if (x.do === 'tremor' && t >= x.t && t < x.t + .3) { const w = mola(t - x.t, .08, 70) * (x.force ?? 1); roll += 1.1 * w; pos[1] += .035 * w; pos[0] += .02 * w; }
    return { pos, look: alvo, fov, roll, corte: c }; };
  const aplicaCamera = (f) => { const c = camera_(f); camera.position.set(...c.pos); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(c.roll * rad); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return c; };
  /** leva um ponto `d` metros na direção da câmera: objeto na mão passa na frente do corpo sem escorregar de lado */
  const frente = (p, d) => { const v = [camera.position.x - p[0], camera.position.y - p[1], camera.position.z - p[2]], n = Math.hypot(...v) || 1; return p.map((a, i) => a + v[i] / n * d); };
  return { D, T, ator, cartao, poe, mao, topo, frente, multidao, camera: camera_, aplicaCamera, ponto, contatos, atores,
    /** para kit/tools/conferir_direcao.mjs: o que dá para medir de cada personagem num quadro */
    mede: (f) => { contatos.length = 0; const c = aplicaCamera(f), v = new THREE.Vector3(), out = {}; for (const n of Object.keys(atores)) { if (atores[n].visivel && !atores[n].visivel(T(f))) continue; const E = ator(n, f), h = topo(E, atores[n].o).p; v.set(...h).project(camera); out[n] = { cabeca: [v.x / 2 + .5, .5 - v.y / 2], frente: v.z < 1, a: E.opts.arms.flatMap((a) => [a.a, a.a + a.e]), tilt: E.opts.tilt, face: E.opts.facing, x: E.x, y: E.y }; } return { corte: c.corte.i, plano: c.corte.shot, alvo: [].concat(c.corte.target || []), atores: out, contatos: contatos.map((k) => ({ ...k })) }; } };
};
