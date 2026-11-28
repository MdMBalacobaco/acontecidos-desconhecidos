// pop_check.mjs — acha personagens que somem/surgem DENTRO de uma tomada (sem renderizar). Uso (na pasta do projeto): node pop_check.mjs
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import http from 'http';
const { chromium } = createRequire(import.meta.url)('playwright'); const root = process.cwd();
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.json') ? 'application/json' : 'text/html' }); r.end(d); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const pg = await b.newPage({ viewport: { width: 270, height: 480 } });
await pg.goto(`http://127.0.0.1:${srv.address().port}/web/index.html?scale=0.25`); await pg.waitForFunction('window.ready === true');
const N = await pg.evaluate('window.FRAMES'); let prev = null, prevShot = null; const ev = {};
for (let f = 0; f < N; f++) {
  const [ids, shot] = await pg.evaluate((f) => [window.probe(f), window.shotOf(f)], f); const cur = new Set(ids);
  if (prev && shot === prevShot) { const gone = [...prev].filter((x) => !cur.has(x)), born = ids.filter((x) => !prev.has(x));
    if (gone.length || born.length) (ev[shot] ||= []).push(`${f}: -${gone.length} [${gone.slice(0, 6)}] +${born.length} [${born.slice(0, 6)}]`); }
  prev = cur; prevShot = shot;
}
for (const [s, l] of Object.entries(ev)) console.log(`${s}: ${l.length} quadros com mudança\n  ` + l.slice(0, 12).join('\n  '));
await b.close(); srv.close();
