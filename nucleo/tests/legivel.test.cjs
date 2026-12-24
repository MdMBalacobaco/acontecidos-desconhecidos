/* Texto na tela. Rode: node nucleo/tests/legivel.test.cjs   (o test_direcao.py chama este arquivo) */
'use strict';
const assert = require('assert'), L = require('../direcao/legivel.js'), medir = (t, s) => t.length * s * .66;
const T = {
  'texto curto fica no tamanho pedido': () => assert.deepStrictEqual([L.cabe(medir, 'VAZIO', { larg: 250, max: 62 }).tamanho, L.cabe(medir, 'VAZIO', { larg: 250, max: 62 }).coube], [62, true]),
  'a placa das 3.000 TONELADAS: antes passava, agora cabe': () => { assert(medir('TONELADAS', 50) > 250); const r = L.cabe(medir, 'TONELADAS', { larg: 250, max: 50 }); assert(r.coube && r.tamanho < 50 && r.tamanho > 38); },
  'texto impossível avisa em vez de fingir que coube': () => { const r = L.cabe(medir, 'PARALELEPIPEDOS E OTORRINOLARINGOLOGISTAS', { larg: 250, max: 50, min: 24 }); assert.equal(r.tamanho, 24); assert.equal(r.coube, false); },
  'área segura conta o giro e vale em qualquer resolução': () => { const c = { x: 540, y: 700, w: 860, h: 100 }; assert(L.dentro({ ...c, x: 510 })); assert(!L.dentro({ ...c, x: 510, giro: .5, w: 1100 })); assert(!L.dentro({ ...c, x: 600 })); const m = { x: 255, y: 350, w: 430, h: 50 }; assert(L.dentro(m, [540, 960])); assert(!L.dentro({ ...m, x: 300 }, [540, 960])); },
  'DESLIGOU espera a palavra e espera o acontecimento': () => { assert(!L.estado(39.6, 39.6, 40.06)); assert(L.estado(40.03, 39.6, 40.06)); assert(!L.estado(40.03, 40.5, 40.06)); assert(L.estado(40.5, 40.5, 40.06)); },
  'confere hora, placa e área de uma vez': () => { const r = L.conferir([{ texto: 'DESLIGOU', aparece: 39.6, fala: 40.06 }, { texto: 'OK', aparece: 5, fala: 5.05 }, { texto: 'TARDE', aparece: 6, fala: 5 }, { texto: 'TONELADAS', largura: 297, placa: { larg: 250 } }, { texto: 'X', caixa: { x: 1000, y: 700, w: 200, h: 50 } }]); assert.deepStrictEqual(r.map(x => x.regra), ['TEXTO_ANTES_DA_FALA', 'TEXTO_ATRASADO', 'TEXTO_FORA_DA_PLACA', 'FORA_DA_AREA_SEGURA']); assert.equal(r[0].s, .46); },
};
let n = 0; for (const [k, f] of Object.entries(T)) { f(); n++; } console.log(`${n} testes de texto na tela OK`);
