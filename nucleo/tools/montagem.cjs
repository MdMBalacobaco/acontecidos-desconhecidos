#!/usr/bin/env node
/* Montagem: sugere onde cortar e transforma a lista de cortes em material legível. Não renderiza, não publica.
 *   node nucleo/tools/montagem.cjs janelas <palavras.json> [eventos.json]     onde dá para cortar, com nota e motivo (ajuda, não juiz)
 *   node nucleo/tools/montagem.cjs csv     <edl.json> <saida.csv>             lista de cortes em planilha
 *   node nucleo/tools/montagem.cjs mapa    <edl.json> [saida.md]              mapa dos planos para revisão humana
 *   node nucleo/tools/montagem.cjs gate    <edl.json> [legendas.json]         ensaio do portão: ready_for_review ou blocked, com motivos
 * edl.json sai do conferidor de cada fábrica (guia: nucleo/CAMERA.md). O portão é só ensaio: o publicador não o consulta. */
'use strict';
const fs = require('fs'), CAMERA = require('../direcao/camera.js'), le = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const palavras = d => Array.isArray(d) ? d.map(w => ({ w: w.w ?? w.p, t0: w.t0 ?? w.start ?? w.de, t1: w.t1 ?? w.end ?? w.ate })) : palavras(d.palavras || (d.lines || d.beats).flatMap(b => b.words));
const NOME = { establishing: 'geral', medium_action: 'médio de ação', medium_close: 'médio fechado', insert_detail: 'detalhe', reaction: 'reação', over_shoulder: 'por cima do ombro', tracking: 'acompanha', comparative: 'comparação', top_down_demonstration: 'de cima', reveal: 'revelação' };
const gate = (e, leg) => { const motivos = [...e.avisos.filter(a => a.nivel === 'erro').map(a => `${a.plano}: ${a.recado}`), ...(leg ? leg.avisos.filter(a => a.nivel === 'erro').map(a => `legenda ${a.t}s: ${a.recado}`) : [])], quadros = Math.round(e.duracao_s * e.fps);
  let f = 0; for (const p of e.edl) { if (p.start_frame !== f) motivos.push(`${p.id}: buraco ou sobreposição no quadro ${f}`); f = p.end_frame; } if (f !== quadros) motivos.push(`os planos somam ${f} quadros e o vídeo tem ${quadros}`);
  return { episode_id: e.episode_id, estado: motivos.length ? 'blocked' : 'ready_for_review', motivos, planos: e.edl.length, quadros, avisos: e.avisos.filter(a => a.nivel !== 'erro').length + (leg ? leg.avisos.filter(a => a.nivel !== 'erro').length : 0), dry_run: true, publicador_consulta: false }; };
const csv = e => { const C = ['id', 'choice_id', 'start_frame', 'end_frame', 't0', 't1', 'dur_s', 'type', 'intent', 'subject_ids', 'cut_reason', 'why', 'transition', 'move', 'window', 'window_score', 'visible', 'in_safe_area', 'roi_share', 'max_speed', 'events'], q = v => { const s = Array.isArray(v) ? v.join(' + ') : v == null ? '' : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }; return [C.join(','), ...e.edl.map(p => C.map(k => q(p[k])).join(','))].join('\n') + '\n'; };
const mapa = e => `# Mapa de planos: ${e.episode_id}\n\n${e.edl.length} planos em ${e.duracao_s} s. Estado: ${e.estado}. As colunas de tamanho são medidas pela projeção; "por quê" é a intenção declarada; se funciona, só quem assiste diz.\n\n| # | Quadros | Dura | Plano | Mostra | Por que corta | O que o público ganha | Tamanho na tela |\n|---|---|---|---|---|---|---|---|\n` + e.edl.map((p, i) => `| ${i + 1} | ${p.start_frame}–${p.end_frame - 1} | ${p.dur_s} s | ${NOME[p.type]}${p.choice_id ? ` (${p.choice_id})` : ''} | ${p.subject_ids.join(' + ') || 'quadro fixado à mão'} | ${p.cut_reason} | ${p.why} | ${p.roi_share == null ? '—' : Math.round(p.roi_share * 100) + '%'} |`).join('\n') + '\n' + (e.equilibrio && Object.keys(e.equilibrio).length ? `\n## Peso das duas escolhas\n\n| Escolha | Segundos | Planos | Tamanho médio | Revelações | Reações |\n|---|---|---|---|---|---|\n` + Object.entries(e.equilibrio).map(([k, x]) => `| ${k} | ${x.segundos} | ${x.planos} | ${Math.round(x.area * 100)}% | ${x.revelacoes} | ${x.reacoes} |`).join('\n') + '\n' : '');
module.exports = { gate, csv, mapa, palavras };
if (require.main === module) {
  const [cmd, a, b] = process.argv.slice(2); const sai = (t, p) => p ? (fs.writeFileSync(p, t), console.log(p)) : console.log(t);
  if (cmd === 'janelas') { const P = palavras(le(a)), ev = b ? le(b) : []; for (const j of CAMERA.janelasDeCorte({ palavras: P, eventos: Array.isArray(ev) ? ev : ev.eventos || [], dur: P[P.length - 1].t1 + .5 }).filter(j => j.nota >= .4)) console.log(`${j.t.toFixed(2)} s  ${j.nota.toFixed(2)}  ${j.tipo.padEnd(15)} ${j.porque}`); }
  else if (cmd === 'csv') sai(csv(le(a)), b); else if (cmd === 'mapa') sai(mapa(le(a)), b);
  else if (cmd === 'gate') { const g = gate(le(a), b && le(b)); console.log(JSON.stringify(g, null, 1)); process.exit(g.estado === 'blocked' ? 1 : 0); }
  else { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].slice(26)); process.exit(2); }
}
