#!/usr/bin/env node
/* Do storyboard aprovado ao rascunho técnico. Rode na raiz da fábrica. Guia: nucleo/DIRECAO.md
 *   node nucleo/tools/cena.cjs acoes [nome]                ações compostas: quando usar, o que precisa, plano B
 *   node nucleo/tools/cena.cjs conjuntos                   cenários e objetos prontos desta fábrica; falha se o arquivo citado sumiu
 *   node nucleo/tools/cena.cjs montar <storyboard.json> [--saida pasta] [--forcar]
 *                                                          escreve direcao.json (rascunho técnico) e diz o que ficou provisório
 *   node nucleo/tools/cena.cjs pronto <pasta do projeto>   sai com 1 se ainda houver caixa cinza ou status de rascunho */
'use strict';
const fs = require('fs'), path = require('path'), R = require('../direcao/receitas.js');
const ler = p => JSON.parse(fs.readFileSync(p, 'utf8')), a = process.argv.slice(2), op = n => { const i = a.indexOf(n); return i > 0 ? a[i + 1] : null; }, raiz = path.resolve(__dirname, '..', '..');
const arq = n => { const p = path.join(raiz, 'editorial', n); return fs.existsSync(p) ? ler(p) : null; };
if (a[0] === 'acoes') {
  for (const [n, r] of Object.entries(R.RECEITAS)) { if (a[1] && a[1] !== n) continue; console.log(`${n.padEnd(11)}${r.para}`); if (a[1]) console.log(`  precisa: ${r.precisa.join('; ')}\n  contato: ${r.contato}\n  duração: ${r.dur.join(' a ')} s\n  jeitos: ${r.variacoes.join(', ')}\n  âncora: ${r.ancora}\n  plano B: ${r.plano_b}\n  custo de montagem: ${r.custo} (ordem de grandeza, sem medida)`); } process.exit(0);
}
if (a[0] === 'conjuntos') {
  const inv = arq('conjuntos.json'); if (!inv) { console.log('esta fábrica não tem editorial/conjuntos.json'); process.exit(1); } let ruim = 0;
  for (const g of ['conjuntos', 'objetos']) { console.log(g.toUpperCase()); for (const [n, x] of Object.entries(inv[g] || {})) { const p = path.join(raiz, x.arquivo), ok = fs.existsSync(p) && (!x.funcao || new RegExp(`\\b${x.funcao}\\b`).test(fs.readFileSync(p, 'utf8'))); if (!ok) ruim++; console.log(`  ${ok ? '✓' : '✗'} ${n.padEnd(22)}${x.para || ''}  [${x.arquivo}${x.funcao ? ' · ' + x.funcao : ''}]`); } }
  console.log(ruim ? `${ruim} item(ns) apontam para arquivo ou função que não existe` : 'tudo no lugar'); process.exit(ruim ? 1 : 0);
}
if (a[0] === 'pronto') { let p = a[1] || ''; if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'direcao.json'); if (!fs.existsSync(p)) { console.log(`não achei ${p || 'o plano: diga a pasta do projeto'}`); process.exit(2); } const L = R.impede(ler(p)); L.forEach(x => console.log('✗ ' + x)); console.log(L.length ? 'não pode virar vídeo final' : '✓ sem provisórios'); process.exit(L.length ? 1 : 0); }
if (a[0] !== 'montar' || !a[1]) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].replace(/^#!.*\n|^\/\*| \* ?/gm, '')); process.exit(2); }
const sb = ler(a[1]), at = arq('atuacao.json'), dir = op('--saida') || path.dirname(a[1]), alvo = path.join(dir, 'direcao.json'), rp = path.resolve(raiz, sb.arquivo_do_roteiro || ''); if (!at) { console.log('esta fábrica não tem editorial/atuacao.json'); process.exit(1); } if (!sb.arquivo_do_roteiro || !fs.existsSync(rp)) { console.log('storyboard sem "arquivo_do_roteiro" válido'); process.exit(1); }
const r = R.montar(sb, ler(rp), at, arq('conjuntos.json') || {}); r.erros.forEach(x => console.log('[FAIL] ' + x)); r.avisos.forEach(x => console.log('[WARN] ' + x)); if (r.erros.length) { console.log(`[BLOQUEADO] ${r.erros.length} problema(s); nada foi escrito`); process.exit(1); }
const corpo = p => JSON.stringify({ ...p, gerado_sha256: undefined }), novo = { ...r.plano, gerado_sha256: R.sha(corpo(r.plano)) };
if (fs.existsSync(alvo) && !a.includes('--forcar')) { const v = ler(alvo); if (v.gerado_sha256 !== R.sha(corpo(v))) { console.log(`${alvo} foi mexido à mão: não sobrescrevo. Leve a mudança para "ajuste" no storyboard ou use --forcar`); process.exit(1); } }
fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(alvo + '.tmp', JSON.stringify(novo, null, 1) + '\n'); fs.renameSync(alvo + '.tmp', alvo);
const m = R.medidas(r.plano, r.D); console.log(`${alvo}\n  ${m.segundos} s estimados, ${m.planos} planos, ${m.cenas} cena(s), ${m.pessoas} no elenco, ${m.contatos} contatos de mão`); r.provisorios.forEach(p => console.log(`  provisório: ${p.tipo} ${p.nome}: ${p.falta}`)); console.log('  status: rascunho técnico (não vira vídeo final enquanto houver provisório)');
