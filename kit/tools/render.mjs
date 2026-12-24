// render.mjs — Playwright + Chromium (WebGL por CPU/SwiftShader) → quadros JPEG.
// Uso: node render.mjs <saida_dir> "0-928" [--scale 0.5] [--workers 3]      (lista: "5,40,90")
// RESUME=1 pula quadros que já existem. Roda dentro da pasta do projeto (serve ./ por HTTP local).
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import http from 'http';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const args = process.argv.slice(2), out = args[0], spec = args[1];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const scale = +opt('--scale', 1), workers = +opt('--workers', 3), root = process.cwd(), png = args.includes('--png');   // --perfil A|B|C: acabamento (kit/web/acabamento.js)
const frames = spec.split(',').flatMap((s) => { const [a, b] = s.split('-').map(Number); return b === undefined ? [a] : Array.from({ length: b - a + 1 }, (_, i) => a + i); });
// visual: --perfil > kit/visual.json (padrão para todo projeto que não é legado). 'nenhum' = visual antigo
const vis = (() => { try { return JSON.parse(fs.readFileSync(new URL('../visual.json', import.meta.url), 'utf8')); } catch (e) { return {}; } })();
const escolhido = opt('--perfil', '') || ((vis.legado || []).includes(path.basename(root)) ? '' : vis.perfil_padrao || ''), perfil = escolhido === 'nenhum' ? '' : escolhido;
console.log(`visual: ${perfil || 'antigo'}`);
fs.mkdirSync(out, { recursive: true });
const todo = frames.filter((f) => !(process.env.RESUME && fs.existsSync(path.join(out, `f${String(f).padStart(4, '0')}.jpg`))));
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
// --navegador proprio (padrão): um navegador por trabalhador. O desenho por software usa um núcleo só por navegador; com um para todos
// (--navegador compartilhado, o jeito antigo) os trabalhadores faziam fila. A imagem é a mesma. Medidas: docs/RENDER_DESEMPENHO.md
const proprio = opt('--navegador', process.env.RENDER_NAVEGADOR || 'proprio') !== 'compartilhado';
const abrir = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle'] });
const browser = proprio ? null : await abrir();
let done = 0; const t0 = Date.now(); const N = todo.length;
const W = Math.round(1080 * scale), H = Math.round(1920 * scale);
const PER_PAGE = +opt('--per-page', 120); // reabre a página de tempos em tempos: a memória do WebGL por CPU não cresce sem limite
const openPage = async (nav) => {
  const page = await nav.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => { console.log('ERRO na página:', e.message); process.exitCode = 1; });
  page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
  await page.goto(`http://127.0.0.1:${port}/web/index.html?scale=${scale}${perfil ? '&perfil=' + perfil : ''}${opt('--camera', '') ? '&camera=' + opt('--camera', '') : ''}${opt('--ritmo', '') ? '&ritmo=' + opt('--ritmo', '') : ''}`);
  await page.waitForFunction('window.ready === true', null, { timeout: 180000 });
  return page;
};
const work = async (list) => {
  const nav = browser || await abrir();
  let page = await openPage(nav), n = 0;
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (n >= PER_PAGE) { await page.close(); page = await openPage(nav); n = 0; }
    try {
      const [url, lost, dark] = await page.evaluate(([f, png]) => {
        window.renderFrame(f); const cv = document.querySelector('canvas');
        const gl = cv.getContext('webgl2') || cv.getContext('webgl');
        // amostra o centro do quadro: contexto perdido grava quadro preto sem dar erro
        const t = document.createElement('canvas'); t.width = 32; t.height = 32; const g = t.getContext('2d'); g.drawImage(cv, 0, 0, 32, 32);
        const d = g.getImageData(0, 0, 32, 32).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += d[i] + d[i + 1] + d[i + 2];
        return [png ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.95), gl ? gl.isContextLost() : true, m / (d.length / 4 * 3) < 3];
      }, [f, png]);
      if (lost || dark) throw new Error(lost ? 'contexto WebGL perdido' : 'quadro preto');
      fs.writeFileSync(path.join(out, `f${String(f).padStart(4, '0')}.${png ? 'png' : 'jpg'}`), Buffer.from(url.split(',')[1], 'base64')); n++;
    } catch (e) { // página travou (memória): reabre e refaz o mesmo quadro uma vez
      console.log(`aviso: quadro ${f} falhou (${e.message.split('\n')[0]}); reabrindo a página`);
      try { await page.close(); } catch {}
      page = await openPage(nav); n = 0; i--; if (list._retry === f) throw e; list._retry = f; continue;
    }
    done++; if (done % 10 === 0 || done === N) { const el = (Date.now() - t0) / 1000; console.log(`quadro ${done}/${N}  ${(el / done).toFixed(1)} s/quadro  faltam ~${Math.round((N - done) * el / done / 60)} min`); }
  }
  await page.close(); if (!browser) await nav.close();
};
const chunks = Array.from({ length: workers }, (_, i) => todo.filter((_, k) => k % workers === i));
await Promise.all(chunks.filter((c) => c.length).map(work));
if (browser) await browser.close(); srv.close(); console.log(`FIM: ${N} quadros em ${Math.round((Date.now() - t0) / 1000)} s`);
