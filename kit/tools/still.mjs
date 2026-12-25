// still.mjs — um quadro em tamanho livre (banner etc.). Uso (na pasta do projeto): node still.mjs saida.png 2560 1440 [quadro] [perfil]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import http from 'http';
const { chromium } = createRequire(import.meta.url)('playwright'); const root = process.cwd();
const [out, w, h, f = 0, perfil = ''] = process.argv.slice(2);   // perfil (opcional): H = visual aprovado
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.json') ? 'application/json' : 'text/html' }); r.end(d); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: +w, height: +h } }); pg.on('pageerror', (e) => console.log('ERRO:', e.message));
await pg.goto(`http://127.0.0.1:${srv.address().port}/web/index.html?w=${w}&h=${h}${perfil ? '&perfil=' + perfil : ''}`); await pg.waitForFunction('window.ready === true', null, { timeout: 180000 });
const url = await pg.evaluate((f) => { window.renderFrame(+f); return document.querySelector('canvas').toDataURL('image/png'); }, f);
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close(); srv.close(); console.log('ok', out);
