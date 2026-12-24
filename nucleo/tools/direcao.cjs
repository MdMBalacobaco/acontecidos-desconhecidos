#!/usr/bin/env node
/* Direção de cena. Rode na raiz da fábrica. Guia: nucleo/DIRECAO.md
 *   node nucleo/tools/direcao.cjs modo                                        ligado, experimental ou anterior
 *   node nucleo/tools/direcao.cjs rascunho <roteiro_editorial.json> [saida]   beats, emoção, plano e tempo estimado
 *   node nucleo/tools/direcao.cjs conferir <direcao.json> [--roteiro r.json] [--palavras p.json]   sai com 1 se houver FAIL
 *   node nucleo/tools/direcao.cjs ficha <direcao.json> [--palavras p.json]     tempos resolvidos, para ler
 * palavras: [{"w","t0","t1"}] em segundos, da narração real. Sem elas o tempo é ESTIMADO. */
'use strict';
const fs = require('fs'), path = require('path'), P = require('../direcao/plano.js');
const ler = p => JSON.parse(fs.readFileSync(p, 'utf8')), a = process.argv.slice(2), op = n => { const i = a.indexOf(n); return i > 0 ? a[i + 1] : null; };
const raiz = path.resolve(__dirname, '..', '..'), atP = path.join(raiz, 'editorial', 'atuacao.json');
if (!['modo', 'rascunho', 'conferir', 'ficha'].includes(a[0])) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].replace(/^#!.*\n|^\/\*| \* ?/gm, '')); process.exit(2); }
if (!fs.existsSync(atP)) { console.log('esta fábrica não tem editorial/atuacao.json: direção anterior'); process.exit(a[0] === 'modo' ? 0 : 1); }
const at = ler(atP);
if (a[0] === 'modo') { console.log(`direção de cena: ${at.mode} (${at.note || ''})`); process.exit(0); }
if (a[0] === 'rascunho') { const s = JSON.stringify(P.gerar(ler(a[1]), at), null, 1) + '\n'; if (a[2]) { if (fs.existsSync(a[2])) { console.log(`${a[2]} já existe; não sobrescrevo`); process.exit(1); } fs.writeFileSync(a[2], s); console.log(`rascunho em ${a[2]}: troque cada "?" por uma decisão`); } else console.log(s); process.exit(0); }
const pl = ler(a[1]), rp = op('--roteiro'), pp = op('--palavras'), r = P.conferir(pl, at, { rot: rp ? ler(rp) : null, palavras: pp ? ler(pp) : null });
if (a[0] === 'ficha' && r.D) console.log(P.tabela(r.D) + '\n');
r.erros.forEach(x => console.log('[FAIL] ' + x)); r.avisos.forEach(x => console.log('[WARN] ' + x));
if (r.D) console.log(`[INFO] ${r.D.beats.length} beats, ${r.D.cortes.length} planos, ${r.D.fim.toFixed(1)} s (tempo ${r.D.tempo === 'narracao' ? 'da narração' : 'ESTIMADO, sem narração'})`);
console.log(r.erros.length ? `[BLOQUEADO] ${r.erros.length} problema(s)` : '[PASS] plano coerente (isto não diz se a cena ficou boa: olhe os quadros)'); process.exit(r.erros.length ? 1 : 0);
