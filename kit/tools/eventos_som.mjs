// Exporta os eventos sonoros do projeto (web/som.js) com posição na tela, sem renderizar o vídeo.
// Uso, na pasta do projeto: node ../../kit/tools/eventos_som.mjs   → work/eventos.json
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import http from 'http';
const require = createRequire(import.meta.url); const { chromium } = require('playwright'); const root = process.cwd();
if (!fs.existsSync('web/som.js')) { console.log('projeto sem direção sonora (web/som.js): segue o modo antigo'); process.exit(0); }
if (!fs.existsSync('web/direcao_som.js')) fs.copyFileSync(new URL('../web/som.js', import.meta.url), 'web/direcao_som.js');
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle'] });
const page = await browser.newPage({ viewport: { width: 90, height: 160 } }); page.on('pageerror', (e) => { console.error('ERRO na página:', e.message); process.exitCode = 1; });
await page.goto(`http://127.0.0.1:${port}/web/index.html?scale=0.08`); await page.waitForFunction('window.ready === true', null, { timeout: 60000 });
const d = await page.evaluate(async () => {
  const [st, en, ds, so] = await Promise.all(['./story.js', './engine.js', './direcao_som.js', './som.js'].map((m) => import(new URL(m, location.href).href)));
  const S = ds.direcaoSom(window.SHOTS, st.FRAMES); so.som(S, { F: window.F, SHOTS: window.SHOTS, FRAMES: st.FRAMES }); const lim = (x) => +Math.min(1, Math.max(0, x)).toFixed(3), cam = en.camera, V = en.THREE.Vector3;
  const L = S.eventos.sort((a, b) => a._f - b._f); let ult = -1;
  for (const e of L) { const p = typeof e._em === 'function' ? e._em(e._f) : e._em, f = Math.min(st.FRAMES - 1, Math.max(0, Math.round(e._f)));
    if (p) { if (f !== ult) { st.frame(f); ult = f; } cam.updateMatrixWorld(); const w = new V(...p), k = cam.position.distanceTo(w) * Math.tan((cam.fov * Math.PI) / 360), v = w.clone().project(cam);
      e.position_world = p.map((x) => +x.toFixed(2)); e.screen_position = { x: lim((v.x + 1) / 2), y: lim((1 - v.y) / 2) }; e.perspective ||= k < 1.1 ? 'near' : k < 3.5 ? 'mid' : 'far'; } delete e._em; delete e._f; }
  return { cenas: S.cenas, eventos: L, duracao_s: st.FRAMES / 30, SHOTS: window.SHOTS.map((s) => [s.id, s.a, s.b]), F: window.F };
});
await browser.close(); srv.close(); const { SHOTS, F, ...ev } = d;
fs.mkdirSync('work', { recursive: true }); fs.writeFileSync('work/shots.json', JSON.stringify({ SHOTS, F })); fs.writeFileSync('work/eventos.json', JSON.stringify({ schema_version: 1, projeto: `acontecidos/${path.basename(root)}`, ...ev }, null, 1));
console.log(`${ev.eventos.length} eventos, ${ev.cenas.length} tomadas → work/eventos.json`);
