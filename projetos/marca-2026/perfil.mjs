// Foto de perfil: node perfil.mjs → out/perfil_1600.png (na pasta do projeto)
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import http from 'http';
const { chromium } = createRequire(import.meta.url)('playwright'), root = process.cwd();
const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': q.url.includes('.js') ? 'text/javascript' : 'text/html' }); r.end(d); })); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1600, height: 1600 } }); pg.on('pageerror', (e) => console.log('ERRO:', e.message));
await pg.goto(`http://127.0.0.1:${srv.address().port}/web/perfil.html`); await pg.waitForFunction('window.done === true', null, { timeout: 30000 });
fs.writeFileSync('out/perfil_1600.png', Buffer.from((await pg.evaluate(() => document.getElementById('c').toDataURL('image/png'))).split(',')[1], 'base64')); await b.close(); srv.close(); console.log('ok');
