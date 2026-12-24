/* AÇÕES COMPOSTAS E RASCUNHO TÉCNICO. Do storyboard aprovado sai um plano de direção (direcao.json) com tempo, gesto, olhar, rosto e câmera
 * já encaixados, e uma lista do que ainda é provisório. Sem engine e sem rede. Guia: nucleo/DIRECAO.md, parte "Do storyboard ao rascunho".
 * Receita é ponto de partida: qualquer campo do quadro escrito em "ajuste" manda no que a receita gerou. */
'use strict';
const crypto = require('crypto'), DIR = require('./diretor.js'), PL = require('./plano.js');

/* mesmo gesto, nome que cada fábrica já usa em editorial/atuacao.json. null = a fábrica não tem; entra o plano B da receita */
const FALA_DO_CANAL = {
  fisica: { tocar: 'tocar', segurar: 'segurar', largar: 'largar', apontar: 'apontar_para', abrir: 'abrir_os_bracos', pensar: 'mao_no_queixo', recuar: 'recuar', inclinar: 'inclinar', espiar: 'espiar', andar: null, bicho_susto: 'levar_susto', bicho_curioso: 'estranhar', comparar: 'comparacao' },
  valdo: { tocar: 'alcancar', segurar: 'segurar', largar: null, apontar: 'apontar_para', abrir: 'apresentar', pensar: 'mao_no_queixo', recuar: 'recuar', inclinar: 'inclinar', espiar: 'espiar', andar: 'andar', comparar: 'comparativo' },
  acontecidos: { tocar: 'alcancar', segurar: 'segurar', largar: 'largar', apontar: 'apontar', abrir: 'abrir_os_bracos', pensar: 'mao_no_queixo', recuar: 'recuar', inclinar: 'espiar', espiar: 'espiar', andar: 'avancar', comparar: 'conjunto' },
  escolha: { tocar: 'alcancar', segurar: 'segurar', largar: 'largar', apontar: 'apontar_para', abrir: 'abrir_os_bracos', pensar: 'mao_no_queixo', recuar: 'recuar', inclinar: 'inclinar', espiar: 'espiar', andar: null, comparar: 'comparativo' },
};

const cam = (x, shot, target, move, why, mais = 0) => ({ shot, target, move, why, at: x.em ?? 0, plus: +((x.mais || 0) + mais).toFixed(2) });
const olha = (who, target, x, mais = 0) => ({ who, target, at: x.em ?? 0, plus: +((x.mais || 0) + mais).toFixed(2) });
const faz = (who, d, x, r = {}) => ({ who, do: d, at: x.em ?? 0, ...r, plus: +((x.mais || 0) + (r.plus || 0)).toFixed(2), dur: r.dur ?? x.dur ?? .6 });

/* custo: o que a receita costuma pedir de montagem. É ordem de grandeza combinada, não medida: o tempo de verdade vem de nucleo/tools/tempo.py */
const RECEITAS = {
  entrar: { para: 'alguém chega, e a chegada já diz por quê', precisa: ['marca de saída e marca de chegada em "marcas"', 'caminho livre'], contato: 'pés no chão durante o passo', dur: [.6, 1.6], variacoes: ['andando', 'correndo', 'de_lado', 'deslizando'], ancora: 'a chegada cai na palavra de "em"', plano_b: 'corta já com a pessoa no lugar', custo: 'medio',
    monta(x, T) { const d = x.dur ?? (x.jeito === 'correndo' ? .6 : 1.1), a = T('andar'); return { action: a ? [faz(x.quem, a, x, { dur: d, plus: -d })] : [], look_at: [olha(x.quem, x.para || x.objeto || 'frente', x, -d)], marcas: [{ who: x.quem, para: x.marca, at: x.em ?? 0, plus: +((x.mais || 0) - d).toFixed(2), dur: d, jeito: x.jeito || 'andando' }], falta: x.marca ? [] : [`entrar: diga a marca de chegada de ${x.quem}`] }; } },
  pegar: { para: 'a mão encontra o objeto e ele muda de dono', precisa: ['rig com mão por IK', 'objeto ao alcance do braço', 'mão livre'], contato: 'a mão fica no objeto até largar', dur: [.35, .8], variacoes: ['uma_mao', 'duas_maos', 'com_esforco'], ancora: 'o contato cai na palavra', plano_b: 'tocar o objeto e cortar para ele já na mão', custo: 'medio',
    monta(x, T) { return { action: [faz(x.quem, T('segurar'), x, { object: x.objeto, hand: x.mao || 'D', ...(x.jeito === 'duas_maos' ? { hands: 2 } : {}), curve: x.jeito === 'com_esforco' ? 'pesada' : 'rapida', dur: x.dur ?? 1.2, protect: true, ...(x.fica ? { hold: true } : {}) })], look_at: [olha(x.quem, x.objeto, x, -.35)] }; } },
  apontar: { para: 'levar o olho de quem assiste até uma coisa só', precisa: ['objeto visível no mesmo plano'], contato: 'nenhum', dur: [.5, 1.2], variacoes: ['para_o_objeto', 'para_quem_assiste'], ancora: 'o braço chega na palavra que nomeia a coisa', plano_b: 'só o olhar', custo: 'baixo',
    monta(x, T) { return { action: [faz(x.quem, T('apontar'), x, { object: x.objeto, hand: x.mao || 'D', dur: x.dur ?? .8 })], look_at: [olha(x.quem, x.objeto, x, -.12)] }; } },
  demonstrar: { para: 'a mão causa o fenômeno e a câmera mostra o efeito', precisa: ['objeto ao alcance', 'o efeito tem de sair do gesto, não da narração'], contato: 'mão no objeto no instante da causa', dur: [.5, 2], variacoes: ['uma_vez', 'repete_para_conferir'], ancora: 'contato na palavra; o efeito aparece 0,25 s depois', plano_b: 'detalhe do efeito, com a mão fora do quadro', custo: 'alto',
    monta(x, T) { return { action: [faz(x.quem, T('tocar'), x, { object: x.objeto, hand: x.mao || 'D', dur: x.dur ?? .7, protect: true })], look_at: [olha(x.quem, x.objeto, x, -.3)], camera: [cam(x, 'medio', [x.quem, x.objeto], 'fica', 'a mão e o que ela causa', -.7), cam(x, 'detalhe', [x.efeito || x.objeto], 'aproxima', x.porque || 'o efeito acontecendo', .25)] }; } },
  reagir: { para: 'o rosto conta o que a coisa significou', precisa: ['quem reage viu o fato'], contato: 'nenhum', dur: [.4, 1], variacoes: ['susto', 'desconfia', 'curioso', 'alivio', 'orgulho', 'triste'], ancora: 'olho 0,08 a 0,5 s depois do fato, nunca todos juntos', plano_b: 'só o rosto', custo: 'baixo',
    monta(x, T, at) { const E = at.emotions || {}, exp = { susto: E.surpresa, desconfia: E.desconfianca, curioso: E.curiosidade, alivio: E.alivio || E.alegria, orgulho: E.orgulho || E.alegria, triste: E.tristeza }[x.jeito || 'susto'], bicho = (at.actions[T('bicho_susto')] || {}).only?.includes(x.quem), d = x.atraso ?? .12;
      const g = bicho ? (x.jeito === 'curioso' || x.jeito === 'desconfia' ? T('bicho_curioso') : T('bicho_susto')) : { susto: T('recuar'), curioso: T('inclinar') }[x.jeito || 'susto'];
      return { secondary_actions: g ? [faz(x.quem, g, x, { plus: d, dur: x.dur ?? .6, ...(x.jeito === 'curioso' ? {} : { curve: 'reacao', protect: true }) })] : [], faces: bicho ? [] : [{ who: x.quem, exp, at: x.em ?? 0, plus: +((x.mais || 0) + d).toFixed(2) }], look_at: [olha(x.quem, x.objeto || 'frente', x, d - .06)] }; } },
  comparar: { para: 'duas coisas, um critério, no mesmo quadro', precisa: ['as duas cabem no mesmo plano', 'mesma escala ou diferença de escala declarada'], contato: 'nenhum', dur: [1.4, 3], variacoes: ['lado_a_lado', 'antes_e_depois'], ancora: 'a segunda coisa entra na palavra que a nomeia', plano_b: 'dois detalhes com o mesmo enquadramento', custo: 'medio',
    monta(x, T) { return { action: x.quem && x.em_b != null ? [faz(x.quem, T('apontar'), x, { object: x.objeto, hand: 'E', dur: .6 }), faz(x.quem, T('apontar'), { ...x, em: x.em_b }, { object: x.com, hand: 'D', dur: .7 })] : [], look_at: x.quem ? [olha(x.quem, x.objeto, x, -.1), ...(x.em_b != null ? [olha(x.quem, x.com, { em: x.em_b }, -.1)] : [])] : [], camera: [cam(x, T('comparar'), [x.objeto, x.com], 'fica', x.porque || 'as duas no mesmo tamanho de quadro', -.2)] }; } },
  revelar: { para: 'mostrar agora o que a cena vinha escondendo', precisa: ['a coisa já estava lá, coberta, fora de quadro ou de costas'], contato: 'nenhum', dur: [.7, 2], variacoes: ['camera', 'olhar_primeiro'], ancora: 'o olhar vai 0,3 s antes; o corte cai depois da palavra, não antes', plano_b: 'corte seco para o detalhe', custo: 'baixo',
    monta(x) { return { look_at: x.quem ? [olha(x.quem, x.objeto, x, -.3)] : [], camera: [cam(x, 'detalhe', [x.objeto], x.jeito === 'camera' ? 'afasta' : 'aproxima', x.porque || 'a coisa que ninguém tinha notado', .02)] }; } },
  transicao: { para: 'passar para a próxima cena sem a história parar', precisa: ['um objeto, gesto ou direção que exista dos dois lados do corte'], contato: 'nenhum', dur: [.3, .8], variacoes: ['mesmo_objeto', 'mesmo_gesto', 'mesma_direcao'], ancora: 'o corte cai no fim da frase, nunca no meio do gesto', plano_b: 'corte simples', custo: 'baixo',
    monta(x) { return { camera: [cam(x, 'detalhe', [x.objeto], 'aproxima', x.porque || 'o objeto que abre a próxima cena', 0)], nota: `corte por ${x.jeito || 'mesmo_objeto'}: ${x.objeto}` }; } },
  largar: { para: 'o objeto deixa a mão, e isso muda alguma coisa', precisa: ['objeto na mão'], contato: 'termina aqui', dur: [.2, .5], variacoes: ['pousar', 'deixar_cair'], ancora: 'a mão abre na palavra', plano_b: 'corta com o objeto já pousado', custo: 'baixo',
    monta(x, T) { const a = T('largar'); return { action: a ? [faz(x.quem, a, x, { object: x.objeto, hand: x.mao || 'D', dur: .3, protect: true })] : [] }; } },
};

const lista = x => x == null ? [] : [].concat(x), sha = s => crypto.createHash('sha256').update(s).digest('hex');
/* ajuste escrito à mão: objeto entra por cima campo a campo; lista substitui a lista inteira */
const porCima = (a, b) => { if (!b || typeof b !== 'object' || Array.isArray(b)) return b; const r = { ...(a && typeof a === 'object' && !Array.isArray(a) ? a : {}) }; for (const k in b) r[k] = porCima(r[k], b[k]); return r; };

/** storyboard + roteiro + bíblia de atuação + inventário → { plano, erros, provisorios, avisos }.
 *  O roteiro é a única fonte do texto: o storyboard cita a fala pelo número e não pode mudar palavra. */
function montar(sb, rot, at, inv = {}) {
  const canal = sb.canal, nomes = FALA_DO_CANAL[canal], erros = [], avisos = [], provisorios = []; if (!nomes) return { erros: [`canal desconhecido: ${canal}`], avisos, provisorios, plano: null };
  if (rot.id !== sb.roteiro) erros.push(`o storyboard é do roteiro "${sb.roteiro}", mas o arquivo é "${rot.id}"`);
  let porMarca = false; const elenco = lista(sb.elenco), objetos = sb.objetos || {}, conj = sb.conjuntos || {}, fala = i => rot.linhas[i - 1], vistos = new Set(), prov = (tipo, nome, falta) => { if (!provisorios.some(p => p.tipo === tipo && p.nome === nome)) provisorios.push({ tipo, nome, falta }); };
  for (const [n, o] of Object.entries(objetos)) if (o.ponto) continue; else if (!o.usar) prov('objeto', n, o.falta || 'não existe na fábrica; entra como caixa cinza'); else if (!(inv.objetos || {})[o.usar]) erros.push(`objeto "${n}" usa "${o.usar}", que não está em editorial/conjuntos.json`);
  for (const [n, c] of Object.entries(conj)) if (!c.usar) prov('cenario', n, c.falta || 'não existe na fábrica; entra como piso e parede cinza'); else if (!(inv.conjuntos || {})[c.usar]) erros.push(`cenário "${n}" usa "${c.usar}", que não está em editorial/conjuntos.json`);
  const beats = lista(sb.quadros).map((q, i) => {
    const l = fala(q.fala), id = q.id || `q${i + 1}`; if (!l) { erros.push(`${id}: a fala ${q.fala} não existe no roteiro`); return null; } if (vistos.has(q.fala)) erros.push(`${id}: a fala ${q.fala} já tem quadro`); vistos.add(q.fala);
    if (!q.cena || !conj[q.cena]) erros.push(`${id}: cena "${q.cena}" não está em conjuntos`); if (!q.mostra) erros.push(`${id}: falta "mostra" (o que se vê)`); if (!q.intencao) erros.push(`${id}: falta "intencao"`);
    const [ini, fim, vira] = lista(q.emocao), sil = q.silencio ?? l.depois_em_silencio?.segundos ?? 0, T = v => (v in nomes ? nomes[v] : null);
    let b = { beat_id: id, scene: q.cena, line: `L${String(q.fala).padStart(2, '0')}`, text: l.fala, tail: +(.25 + sil).toFixed(2), narrative_intent: q.intencao, subject: q.quem, secondary: lista(q.junto), emotion: { initial: ini || 'neutro', final: fim || ini || 'neutro', ...(vira ? { turn: vira } : {}), intensity: .9 }, faces: [], action: [], secondary_actions: [], look_at: [], camera: [], marcas: [], visual: q.mostra, ...(q.evidencia ? { evidence: q.evidencia, ...(q.fonte ? { source: q.fonte } : {}) } : {}), ...(q.lado ? { side: q.lado } : {}) };
    if (q.camera) b.camera.push(...lista(q.camera).map(c => ({ at: 0, move: 'fica', ...c })));
    for (const x of lista(q.faz)) { const r = RECEITAS[x.r]; if (!r) { erros.push(`${id}: receita "${x.r}" não existe`); continue; } const y = { quem: q.quem, ...x }, p = r.monta(y, T, at); lista(p.falta).forEach(f => erros.push(`${id}: ${f}`));
      if (x.jeito && !r.variacoes.includes(x.jeito)) erros.push(`${id}: ${x.r} não tem o jeito "${x.jeito}" (${r.variacoes.join(', ')})`);
      for (const k of ['action', 'secondary_actions', 'faces', 'look_at', 'camera', 'marcas']) b[k].push(...(p[k] || [])); for (const a of [...(p.action || []), ...(p.secondary_actions || [])]) if (!a.do) { prov('gesto', `${id}: ${x.r}`, `esta fábrica não tem o gesto; plano B: ${r.plano_b}`); }
      if (x.r === 'largar' && !T('largar')) prov('gesto', `${id}: largar`, `plano B: ${r.plano_b}`); if (x.r === 'entrar' && !T('andar')) porMarca = true; if (p.nota) b.note = [b.note, p.nota].filter(Boolean).join('; '); }
    b.action = b.action.filter(a => a.do); b.secondary_actions = b.secondary_actions.filter(a => a.do);
    if (q.ajuste) b = porCima(b, q.ajuste);
    if (q.objetos) b.objetos = q.objetos;                      // o que muda de lugar, tamanho ou estado neste quadro: quem monta a cena lê daqui
    if (q.tela) b.tela = lista(q.tela);
    if (!b.camera.length) erros.push(`${id}: sem câmera; escreva "camera" ou use uma receita que traga plano`); else if (!b.camera.some(c => (c.at ?? 0) === 0 && (c.plus || 0) <= .05)) b.camera.unshift({ shot: 'medio', target: [q.quem, ...lista(q.junto).slice(0, 1)], move: 'fica', why: 'abre o quadro com quem importa', at: 0 });
    for (const k of ['faces', 'action', 'secondary_actions', 'look_at', 'marcas']) if (!b[k].length) delete b[k];
    return b;
  }).filter(Boolean);
  const faltam = rot.linhas.map((_, i) => i + 1).filter(i => !vistos.has(i)); if (faltam.length && !sb.trecho) erros.push(`falas sem quadro: ${faltam.join(', ')} (se é só um trecho, escreva "trecho": true)`);
  if (porMarca) avisos.push('as chegadas são por marca no cenário: a fábrica anda por posição, não por gesto');
  const pontos = Object.keys(objetos), plano = { channel: canal, script: rot.id, status: 'rascunho_tecnico', promovivel: false, aviso: 'Gerado do storyboard. Caixa cinza não vai para vídeo: troque cada provisório e mude status antes de pedir voz ou desenho final.', timing: 'estimated', pace: at.pace, storyboard_sha256: sha(JSON.stringify(sb)), provisorios, ...(sb.formato ? { formato: sb.formato } : {}), palco: { conjuntos: conj, objetos, marcas: sb.marcas || {} }, acting: Object.fromEntries(elenco.map(e => [e, at.characters?.[e]?.timing || {}])), cast: elenco, objects: [...pontos, 'publico'], beats };
  if (erros.length) return { plano, erros, avisos, provisorios };
  const c = PL.conferir(plano, at, { rot }); return { plano, erros: c.erros, avisos: [...avisos, ...c.avisos], provisorios, D: c.D };
}

/** o que impede um plano de virar vídeo final */
function impede(plano) { const L = []; if (plano.status === 'rascunho_tecnico' || plano.promovivel === false) L.push('ainda é rascunho técnico'); const v = JSON.stringify(plano).split('"?"').length - 1; if (v) L.push(`falta dirigir: ${v} campo(s) ainda com "?"`); for (const p of plano.provisorios || []) L.push(`${p.tipo} provisório: ${p.nome} (${p.falta})`); return L; }

/** onde o tempo da cena é gasto: por plano, quantas pessoas, contatos e receitas. Serve de entrada para nucleo/tools/capacidade.py */
function medidas(plano, D) { const usa = {}; plano.beats.forEach(b => [...(b.action || []), ...(b.secondary_actions || [])].forEach(a => { usa[a.do] = (usa[a.do] || 0) + 1; })); return { segundos: +D.fim.toFixed(1), planos: D.cortes.length, cenas: new Set(plano.beats.map(b => b.scene)).size, pessoas: plano.cast.length, contatos: D.acoes.filter(a => a.protect && a.object).length, provisorios: (plano.provisorios || []).length, gestos: usa }; }

module.exports = { RECEITAS, FALA_DO_CANAL, montar, impede, medidas, sha };
