// conferir_direcao.mjs — mede uma cena dirigida sem renderizar. Uso, na pasta do projeto: node ../../kit/tools/conferir_direcao.mjs [quadro final]
// Mede: mão que devia tocar e não toca, braço/tronco/cabeça que saltam entre quadros, personagem alvo do plano com a cabeça cortada, e se o quadro sai igual fora de ordem.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import http from 'http';
const { chromium } = createRequire(import.meta.url)('playwright'), root = process.cwd(), MIME = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d); }));
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: 270, height: 480 } }); let ruim = 0; pg.on('pageerror', (e) => { console.log('FALHA na página:', e.message); ruim++; });
await pg.goto(`http://127.0.0.1:${srv.address().port}/web/index.html?scale=.25`); await pg.waitForFunction('window.ready === true', null, { timeout: 60000 });
const N = +(process.argv[2] || await pg.evaluate('window.FRAMES')) , M = await pg.evaluate((N) => Array.from({ length: N }, (_, f) => window.DIRECAO.mede(f)), N), volta = await pg.evaluate((N) => { const a = [7, N - 3, 31, N >> 1].filter((f) => f < N); return a.map((f) => [f, JSON.stringify(window.DIRECAO.mede(f))]); }, N);
await b.close(); srv.close();
const fora = volta.filter(([f, s]) => s !== JSON.stringify(M[f])); console.log(fora.length ? `FALHA  fora de ordem muda o quadro ${fora.map((x) => x[0])}` : 'ok     fora de ordem dá o mesmo quadro'); ruim += fora.length ? 1 : 0;
const G = {}; for (const m of M) for (const c of m.contatos) (G[`${c.quem} ${c.acao} ${c.alvo} (${c.mao})`] ||= []).push(c.falta * 100);
for (const [k, v] of Object.entries(G)) { v.sort((a, b) => a - b); const md = v[v.length >> 1], ok = md < 4; if (!ok) ruim++; console.log(`${ok ? 'ok    ' : 'FALHA '} contato ${k}: falta ${md.toFixed(1)} cm (${v.length} quadros)`); }
let saltos = 0; for (let f = 1; f < N; f++) if (M[f].corte === M[f - 1].corte) for (const [n, A] of Object.entries(M[f].atores)) { const B = M[f - 1].atores[n]; if (!B) continue; const d = Math.max(...A.a.map((x, i) => Math.abs(((x - B.a[i]) % 360 + 540) % 360 - 180))), i = Math.abs(A.tilt - B.tilt); if (d > 75 || i > 14) { saltos++; if (saltos < 8) console.log(`AVISO  salto de ${n} no quadro ${f}: braço ${d.toFixed(0)}°, tronco ${i.toFixed(0)}°`); } }
console.log(saltos ? `AVISO  ${saltos} salto(s) entre quadros vizinhos` : 'ok     nenhum salto entre quadros vizinhos');
const P = {}; for (const m of M) for (const n of m.alvo) { const A = m.atores[n]; if (!A) continue; const p = (P[`${m.corte} ${m.plano}`] ||= { n: 0, fora: 0 }); p.n++; if (!A.frente || A.cabeca[0] < .02 || A.cabeca[0] > .98 || A.cabeca[1] < .015 || A.cabeca[1] > .72) p.fora++; }
for (const [k, p] of Object.entries(P)) { const ok = p.fora <= p.n * .1; if (!ok) ruim++; console.log(`${ok ? 'ok    ' : 'FALHA '} plano ${k}: cabeça de quem importa fora da área segura em ${p.fora} de ${p.n}`); }
console.log(ruim ? `${ruim} problema(s)` : 'tudo certo'); process.exitCode = ruim ? 1 : 0;
