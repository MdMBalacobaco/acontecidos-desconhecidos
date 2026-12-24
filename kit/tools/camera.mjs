// camera.mjs — confere a câmera por intenção sem renderizar e grava a lista de cortes (uns 5 s).
// Uso (dentro da pasta do projeto): node ../../kit/tools/camera.mjs [saida.json]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import http from 'http';
const { chromium } = createRequire(import.meta.url)('playwright'), root = process.cwd(), saida = process.argv[2], MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root)) { r.writeHead(403); return r.end(); } fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle'] }), pg = await b.newPage({ viewport: { width: 270, height: 480 } });
let erro = null; pg.on('pageerror', (e) => { erro ??= e.message; });
await pg.goto(`http://127.0.0.1:${srv.address().port}/web/index.html?scale=0.25&camera=plano`);
for (let i = 0; i < 600 && !erro && !(await pg.evaluate('window.ready === true')); i++) await new Promise((r) => setTimeout(r, 100));
const d = erro ? null : await pg.evaluate(() => window.CAMERA_PLANO?.conferencia() ?? null); await b.close(); srv.close();
if (erro) { console.error(erro); process.exit(2); } if (!d) { console.log('sem plano de câmera; vale a câmera da história'); process.exit(0); }
const id = path.basename(root); if (saida) fs.writeFileSync(saida, JSON.stringify({ schema_version: 2, episode_id: id, ...d }, null, 1));
console.log(`${id}: ${d.edl.length} planos, ${d.estado}`); for (const a of d.avisos) console.log(` [${a.nivel}] ${a.plano} · ${a.regra}: ${a.recado}`); process.exit(d.estado === 'blocked' ? 1 : 0);
