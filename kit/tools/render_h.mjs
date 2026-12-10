// render_h.mjs — PERFIL HORIZONTAL (vídeos longos 16:9). Não substitui o render.mjs (vertical, Shorts), que continua intocado.
// Uso (na pasta do projeto): node ../../kit/tools/render_h.mjs <saida_dir> "a-b" [--w 1920 --h 1080] [--workers 2] [--per-page 120] [--warm 90]
// Diferenças em relação ao render.mjs:
//  • tamanho do quadro por parâmetro (padrão 1920x1080) e repassado ao motor (?w=&h=);
//  • cada página nova "aquece" o estado da história com window.probe nos N quadros anteriores ao próximo quadro (emenda entre blocos);
//  • gravação atômica (arquivo .tmp + rename) e, com RESUME=1, só pula JPEG íntegro (começa em FFD8 e termina em FFD9);
//  • cada worker pega um trecho CONTÍNUO de quadros (em vez de intercalar), o que combina com o aquecimento.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import http from 'http';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const args = process.argv.slice(2), out = args[0], spec = args[1];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const W = +opt('--w', 1920), H = +opt('--h', 1080), workers = +opt('--workers', 2), PER_PAGE = +opt('--per-page', 120), WARM = +opt('--warm', 90);
const scale = +opt('--scale', 1), root = process.cwd();
const frames = spec.split(',').flatMap((s) => { const [a, b] = s.split('-').map(Number); return b === undefined ? [a] : Array.from({ length: b - a + 1 }, (_, i) => a + i); });
fs.mkdirSync(out, { recursive: true });
const fname = (f) => path.join(out, `f${String(f).padStart(4, '0')}.jpg`);
const intact = (p) => { try { const b = fs.readFileSync(p); return b.length > 1000 && b[0] === 0xff && b[1] === 0xd8 && b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9; } catch { return false; } };
const todo = frames.filter((f) => !(process.env.RESUME && intact(fname(f))));
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle'] });
let done = 0; const t0 = Date.now(); const N = todo.length;
const VW = Math.round(W * scale), VH = Math.round(H * scale);
const openPage = async (next) => {
  const page = await browser.newPage({ viewport: { width: VW, height: VH } });
  page.on('pageerror', (e) => { console.log('ERRO na página:', e.message); process.exitCode = 1; });
  page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
  await page.goto(`http://127.0.0.1:${port}/web/index.html?w=${W}&h=${H}&scale=${scale}`);
  await page.waitForFunction('window.ready === true', null, { timeout: 180000 });
  if (WARM > 0 && next > 0) await page.evaluate(([a, b]) => { for (let f = a; f < b; f++) window.probe(f); }, [Math.max(0, next - WARM), next]);
  return page;
};
const work = async (list) => {
  let page = await openPage(list[0]), n = 0;
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (n >= PER_PAGE) { await page.close(); page = await openPage(f); n = 0; }
    try {
      const [url, lost, dark] = await page.evaluate((f) => {
        window.renderFrame(f); const cv = document.querySelector('canvas');
        const gl = cv.getContext('webgl2') || cv.getContext('webgl');
        const t = document.createElement('canvas'); t.width = 32; t.height = 32; const g = t.getContext('2d'); g.drawImage(cv, 0, 0, 32, 32);
        const d = g.getImageData(0, 0, 32, 32).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += d[i] + d[i + 1] + d[i + 2];
        return [cv.toDataURL('image/jpeg', 0.95), gl ? gl.isContextLost() : true, m / (d.length / 4 * 3) < 3];
      }, f);
      if (lost || dark) throw new Error(lost ? 'contexto WebGL perdido' : 'quadro preto');
      const p = fname(f), tmp = p + '.tmp'; fs.writeFileSync(tmp, Buffer.from(url.split(',')[1], 'base64')); fs.renameSync(tmp, p); n++;
    } catch (e) {
      console.log(`aviso: quadro ${f} falhou (${e.message.split('\n')[0]}); reabrindo a página`);
      try { await page.close(); } catch {}
      page = await openPage(f); n = 0; i--; if (list._retry === f) throw e; list._retry = f; continue;
    }
    done++; if (done % 20 === 0 || done === N) { const el = (Date.now() - t0) / 1000; console.log(`quadro ${done}/${N}  ${(el / done).toFixed(2)} s/quadro  faltam ~${Math.round((N - done) * el / done / 60)} min`); }
  }
  await page.close();
};
const per = Math.ceil(todo.length / workers);
const chunks = Array.from({ length: workers }, (_, i) => todo.slice(i * per, (i + 1) * per));
await Promise.all(chunks.filter((c) => c.length).map(work));
await browser.close(); srv.close(); console.log(`FIM: ${N} quadros em ${Math.round((Date.now() - t0) / 1000)} s`);
