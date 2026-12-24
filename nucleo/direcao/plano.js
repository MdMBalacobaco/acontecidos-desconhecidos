/* Plano de direção: gera o rascunho a partir do roteiro editorial e confere antes de animar. Sem engine e sem rede. */
'use strict';
const DIR = require('./diretor.js'), { norm } = DIR;

/* emoção escrita pelo roteirista → uma das emoções comuns; a fábrica traduz para o rosto dela em editorial/atuacao.json */
const EMO = [['medo', /medo|pavor|frio na espinha|tenso|tensao|suspense|sussurro|alarme|urgenc|panico/], ['raiva', /raiva|indignad|ofendid|irritad/], ['tristeza', /trist|magoa|decepc|resignad|cansad|humilha/],
  ['alegria', /alegr|feliz|eufor|sonho|vitoria|orgulho|triunfo|caloros|generos|alivio|paraiso|relaxad|carinh|admira|esperanc|grafino/], ['surpresa', /surpres|flagrante|descobert|ficha caindo|incredul|virada|intrigad|desarmad/],
  ['desconfianca', /desconfi|suspeit|esperto|esperteza|cumplice|provoca|desafio|negoci|cara de pau/], ['curiosidade', /curios|tentac|tentador|convite|confidencial/], ['constrangimento', /constrang|gelo|simpatia forcada|incomodo|desdem/], ['calma', /calm|seren|seco|tecnic|didatic|burocrat|experient|serio|solene|reverent|constata|sentenca|explica|aviso|silencio|grave|pausa/]];
const emocao = s => { const n = String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); for (const [k, r] of EMO) if (r.test(n)) return k; return null; };
/* função da fala → intenção, plano e movimento de câmera (ponto de partida, não receita) */
const FUNCAO = { gancho: ['abrir a pergunta com a imagem mais estranha', 'medio', 'aproxima'], contexto: ['situar sem parar a história', 'geral', 'segue'], regra: ['deixar a regra clara num objeto', 'detalhe', 'fica'],
  complicacao: ['criar o problema na frente do espectador', 'medio', 'aproxima'], escalada: ['aumentar o tamanho do problema', 'geral', 'afasta'], virada: ['mudar o sentido do que se viu', 'reacao', 'fica'], dado: ['mostrar o dado acontecendo', 'detalhe', 'aproxima'],
  piada: ['preparar e soltar a piada', 'medio', 'fica'], reacao: ['deixar o rosto contar', 'close', 'fica'], payoff: ['entregar e segurar', 'medio', 'fica'], cta: ['encerrar olhando para quem assiste', 'close', 'fica'] };

/** rascunho: tempos estimados, sujeito, emoção, plano e continuidade. Ações, objetos e reações são decisão de quem dirige ("?") */
function gerar(rot, at) {
  const elenco = Object.keys(at.characters || {}), acha = s => elenco.filter(e => (at.characters[e].names || [e]).some(n => (' ' + norm2(s) + ' ').includes(' ' + norm2(n))));
  let anterior = null, plano0 = null;
  return { channel: rot.canal, script: rot.id, script_bible: rot.biblia, status: 'rascunho', timing: 'estimated', pace: at.pace, acting: Object.fromEntries(elenco.map(e => [e, at.characters[e].timing || {}])), cast: elenco.filter(e => rot.linhas.some(l => acha(l.fala + ' ' + (l.visual || '') + ' ' + (l.reacao || '')).includes(e))),
    beats: rot.linhas.map((l, i) => {
      const quem = acha((l.visual || '') + ' ' + l.fala), S = quem[0] || at.lead, c = emocao(l.emocao), e = c && ((at.emotions || {})[c] || c), F = FUNCAO[l.funcao] || FUNCAO.contexto; let shot = F[1]; if (shot === plano0) shot = shot === 'medio' ? 'reacao' : 'medio'; plano0 = shot;
      const b = { beat_id: `b${i + 1}`, line: i + 1, text: l.fala, narrative_intent: F[0], subject: S, secondary: quem.filter(x => x !== S), emotion: { initial: anterior || 'neutro', final: e || '?', intensity: .7 }, action: { do: '?', at: 0, dur: .6 }, look_at: { target: '?', at: 0 }, secondary_actions: [],
        reactions: l.reacao ? [{ cast: quem.slice(1).concat(quem.length < 2 ? [S] : []).map((w, j) => ({ who: w, role: j ? 'atrasado' : 'percebe' })), note: l.reacao }] : [], camera: { shot, target: '?', move: F[2], why: F[0] }, continuity: { start: {}, changes: [] }, visual: l.visual || '' };
      if (l.lado) b.side = l.lado; if (!e) b.todo = `emoção "${l.emocao || ''}" sem tradução`; anterior = e || anterior; return b;
    }) };
}
const norm2 = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** devolve {erros, avisos, D}. `rot` e `palavras` são opcionais */
function conferir(p, at, { rot = null, palavras = null, fps = 30 } = {}) {
  const E = [], A = [], lista = x => x ? [].concat(x) : []; let D = null;
  const EMOS = new Set(Object.keys(at.expressions || {})), ACOES = at.actions || {}, PLANOS = new Set(Object.keys(at.shots || {})), CAST = new Set(p.cast || []), ALVOS = new Set([...(p.cast || []), ...(p.objects || []), 'camera', 'frente']);
  if (!p.beats || !p.beats.length) return { erros: ['plano sem beats'], avisos: A, D };
  if (JSON.stringify(p).includes('"?"')) E.push('ainda há "?" no rascunho: ação, olhar ou alvo por decidir');
  // cada fala do plano precisa estar inteira no roteiro e na mesma ordem; o plano pode cobrir só um trecho (prévia), com aviso
  if (rot) { const full = rot.linhas.map(l => norm(l.fala)).join(' '); let de = 0, usado = 0; for (const b of p.beats.filter(b => b.text)) { const a = norm(b.text), i = full.indexOf(a, de); if (i < 0) { E.push(`${b.beat_id}: a fala do plano não é a do roteiro (o diretor não reescreve texto)`); continue; } de = i + a.length; usado += a.length + 1; }
    if (usado && usado < full.length * .97) A.push(`o plano cobre ${Math.round(usado / full.length * 100)}% do texto do roteiro (prévia)`); }
  for (const b of p.beats) {
    const id = b.beat_id, dizQuem = w => { if (w && !CAST.has(w)) E.push(`${id}: "${w}" não está no elenco do plano`); };
    for (const c of ['narrative_intent', 'subject', 'emotion', 'camera']) if (!b[c]) E.push(`${id}: falta ${c}`);
    dizQuem(b.subject); lista(b.secondary).forEach(dizQuem);
    for (const x of [b.emotion?.initial, b.emotion?.final, ...lista(b.faces).map(f => f.exp), ...lista(b.reactions).flatMap(r => r.cast.map(c => c.exp))]) if (x && x !== 'neutro' && !EMOS.has(x)) E.push(`${id}: emoção "${x}" não existe em atuacao.json`);
    for (const a of [...lista(b.action), ...lista(b.secondary_actions), ...lista(b.reactions).flatMap(r => r.cast.filter(c => c.do))]) { dizQuem(a.who); const cat = ACOES[a.do]; if (!cat) { E.push(`${id}: ação "${a.do}" não existe em atuacao.json`); continue; }
      if (cat.object && !a.object) E.push(`${id}: "${a.do}" precisa dizer em qual objeto (object)`); if (a.object && !ALVOS.has(a.object)) E.push(`${id}: objeto "${a.object}" não está em objects`); if (cat.only && a.who && !cat.only.includes(a.who)) E.push(`${id}: "${a.do}" é de ${cat.only.join(', ')}, não de ${a.who}`); }
    for (const l of lista(b.look_at)) { const alvo = typeof l === 'string' ? l : l.target; dizQuem(l.who); if (!ALVOS.has(alvo)) E.push(`${id}: olhar para "${alvo}", que não está em objects nem no elenco`); }
    for (const c of lista(b.camera)) { if (!PLANOS.has(c.shot)) E.push(`${id}: plano "${c.shot}" não existe em atuacao.json`); if (!c.why) E.push(`${id}: câmera sem motivo (why)`); for (const x of lista(c.target)) if (!ALVOS.has(x)) E.push(`${id}: câmera mira "${x}", que não está em objects nem no elenco`); }
    for (const r of lista(b.reactions)) for (const c of r.cast) { dizQuem(c.who); if (!(c.role in DIR.PAPEL)) E.push(`${id}: papel de reação "${c.role}" desconhecido`); }
    if (at.evidence && !['documentado', 'ilustracao'].includes(b.evidence)) E.push(`${id}: diga se a encenação é "documentado" ou "ilustracao"`);
    if (at.evidence && b.evidence === 'documentado' && !b.source) E.push(`${id}: encenação documentada precisa de source`);
    if (at.effects_need_reason) for (const x of lista(b.effect)) if (!x.explains) E.push(`${id}: efeito "${x.do}" sem dizer o que explica (explains)`);
  }
  if (E.length) return { erros: E, avisos: A, D };
  try { D = DIR.compilar(p, { palavras, fps }); } catch (e) { return { erros: [e.message], avisos: A, D }; }
  /* continuidade: o que o beat diz que encontra tem de ser o que os anteriores deixaram */
  const mundo = {}, mao = {}; let cena;
  for (const b of D.beats) {
    if (b.scene !== undefined && cena !== undefined && b.scene !== cena) for (const m in mao) delete mao[m]; cena = b.scene;   // outra cena: a mão começa livre
    for (const [q, s] of Object.entries(b.continuity?.start || {})) { if (q in mundo && mundo[q] !== s) E.push(`${b.beat_id}: começa com ${q} = "${s}", mas ele ficou "${mundo[q]}"`); mundo[q] = s; }
    const ev = [...(b.continuity?.changes || []).map(c => ({ t: D.estados.find(e => e.quem === c.who && e.est === c.to)?.t ?? 0, c })), ...D.acoes.filter(a => a.beat === b.beat_id && ACOES[a.do]).map(a => ({ t: a.t, a }))].sort((x, y) => x.t - y.t);
    for (const { c, a } of ev) {
      if (c) { if (c.from && mundo[c.who] !== undefined && mundo[c.who] !== c.from) E.push(`${b.beat_id}: ${c.who} passa de "${c.from}" para "${c.to}", mas estava "${mundo[c.who]}"`); mundo[c.who] = c.to; }
      else { const h = ACOES[a.do].hand, m = `${a.who}:${a.hand || 'D'}`; if (h === 'pega') { if (mao[m]) E.push(`${b.beat_id}: ${a.who} pega ${a.object} com a mão que já segura ${mao[m]}`); mao[m] = a.object; } if (h === 'solta') { if (mao[m] !== a.object) E.push(`${b.beat_id}: ${a.who} solta ${a.object}, que não estava nessa mão`); delete mao[m]; } }
    }
    for (const [q, s] of Object.entries(b.continuity?.end || {})) if (mundo[q] !== s) E.push(`${b.beat_id}: deveria terminar com ${q} = "${s}", termina "${mundo[q]}"`);
  }
  /* conflito: duas ações no mesmo canal, com a mesma prioridade, ao mesmo tempo */
  const cenaDe = Object.fromEntries(p.beats.map(b => [b.beat_id, b.scene]));   // gesto não atravessa troca de cena: lá ele já acabou
  D.acoes.forEach((a, i) => D.acoes.slice(i + 1).filter(b => cenaDe[a.beat] === cenaDe[b.beat]).forEach(b => { const ca = ACOES[a.do].channel || 'corpo', cb = ACOES[b.do].channel || 'corpo'; if (a.who === b.who && ca === cb && (a.hand || '') === (b.hand || '') && a.priority === b.priority && !a.hold && b.t < a.ate - .05) E.push(`${b.beat}: "${a.do}" e "${b.do}" de ${a.who} disputam ${ca} ao mesmo tempo; dê prioridade ou afaste`); }));
  /* ninguém congelado, ninguém em coro */
  for (const b of D.beats) { if (b.end - b.start < 2.2) continue; for (const q of lista(b.secondary)) { const vivo = D.acoes.some(a => a.who === q && a.beat === b.beat_id) || D.reacoes.some(r => r.who === q && r.beat === b.beat_id) || D.olhares.some(o => o.who === q && o.t >= b.start - .1 && o.t < b.end) || lista(b.reactions).some(r => r.cast.some(c => c.who === q && c.role === 'ignora')); if (!vivo) A.push(`${b.beat_id}: ${q} está em cena e não faz nem ignora nada`); } }
  const R = D.reacoes; R.forEach((r, i) => R.slice(i + 1).forEach(s => { if (r.who !== s.who && Math.abs(r.t - s.t) < 1 / fps) A.push(`${s.beat}: ${r.who} e ${s.who} reagem no mesmo quadro`); }));
  /* câmera: corte curto demais, repetido, ou no meio de um contato que precisa ser visto */
  D.cortes.forEach((c, i) => { const n = D.cortes[i + 1], dur = c.ate - c.t; if (dur < .7) A.push(`${c.beat}: plano de ${dur.toFixed(1)} s, curto demais para ler`); if (dur > (at.shot_max || 4.2)) A.push(`${c.beat}: plano de ${dur.toFixed(1)} s; confira se a cena sustenta`);
    if (n && n.shot === c.shot && String(n.target) === String(c.target) && n.yaw === c.yaw) A.push(`${n.beat}: repete o plano ${n.shot} em ${n.target}: o corte não mostra nada novo`);
    if (i) for (const a of D.acoes) { const P = { ...(DIR.PERFIL[a.curve] || DIR.PERFIL.suave), ...a }; if (a.protect && ACOES[a.do].channel !== 'pernas' && c.t > a.t - P.vai && c.t < a.t + .12 && !c.on_action) A.push(`${c.beat}: corte em cima do contato de "${a.do}" (${a.who}); espere 0,12 s ou marque on_action`); } });
  if (at.balance) { const s = { a: 0, b: 0 }; D.beats.forEach(b => { if (b.side in s) s[b.side] += b.end - b.start; }); if (s.a && s.b && Math.max(s.a, s.b) / Math.min(s.a, s.b) > 1.35) A.push(`uma opção tem ${Math.max(s.a, s.b).toFixed(1)} s e a outra ${Math.min(s.a, s.b).toFixed(1)} s de cena`); }
  return { erros: E, avisos: A, D };
}

/** ficha legível, para ler antes de animar */
const tabela = D => D.beats.map(b => { const n = L => L.filter(x => x.beat === b.beat_id), s = x => x.toFixed(2).padStart(5);
  return [`${s(b.start)}–${s(b.end)}  ${b.beat_id}  ${b.narrative_intent}`, `   fala: ${b.text || '(sem fala)'}`, `   ${b.subject}: ${b.emotion.initial} → ${b.emotion.final}`,
    ...n(D.cortes).map(c => `   ${s(c.t)} câmera ${c.shot} em ${c.target || b.subject}, ${c.move}: ${c.why}`), ...n(D.acoes).map(a => `   ${s(a.t)} ${a.who} ${a.do}${a.object ? ' ' + a.object : ''}${a.protect ? ' (protegida)' : ''}`), ...n(D.reacoes).map(r => `   ${s(r.t)} ${r.who} ${r.role}${r.exp ? ': ' + r.exp : ''}`)].join('\n'); }).join('\n\n');
module.exports = { gerar, conferir, tabela, emocao, FUNCAO };
