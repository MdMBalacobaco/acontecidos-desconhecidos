// pop_check.mjs — acha personagens que somem/surgem DENTRO de uma tomada (sem renderizar). Uso (na pasta do projeto): node pop_check.mjs
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import http from 'http';
const { chromium } = createRequire(import.meta.url)('playwright'); const root = process.cwd();
// mesmo visual do render (kit/visual.json); FAIXA=0-399 confere só esse trecho (dá para rodar em partes)
const vis = (() => { try { return JSON.parse(fs.readFileSync(new URL('../visual.json', import.meta.url), 'utf8')); } catch (e) { return {}; } })(), perfil = (vis.legado || []).includes(path.basename(root)) ? '' : vis.perfil_padrao || '', [fa, fb] = (process.env.FAIXA || '0-').split('-');
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.json') ? 'application/json' : 'text/html' }); r.end(d); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const pg = await b.newPage({ viewport: { width: 270, height: 480 } });
await pg.goto(`http://127.0.0.1:${srv.address().port}/web/index.html?scale=0.25${perfil ? '&perfil=' + perfil : ''}`); await pg.waitForFunction('window.ready === true', null, { timeout: 180000 });
const N = await pg.evaluate('window.FRAMES'); let prev = null, prevShot = null; const ev = {}, still = {}, frozen = {};
const LIM = +(process.env.CONGELADO_QUADROS || 60); // > 2 s parado = problema (exceto cenário/efeitos listados em IGNORAR)
const IGN = new RegExp(process.env.IGNORAR || '^$');
for (let f = +fa; f < Math.min(N, fb ? +fb + 1 : N); f++) {
  const [st, shot] = await pg.evaluate((f) => [window.probeState(f), window.shotOf(f)], f); const ids = st.map((x) => x[0]); const cur = new Set(ids);
  if (shot !== prevShot) for (const k in still) delete still[k];
  for (const [id, sig] of st) { const s0 = still[id]; if (s0 && s0.sig === sig) { s0.n++; if (s0.n === LIM && !IGN.test(id)) (frozen[shot] ||= []).push(`${id} parado desde o quadro ${f - LIM}`); } else still[id] = { sig, n: 1 }; }
  if (prev && shot === prevShot) { const gone = [...prev].filter((x) => !cur.has(x)), born = ids.filter((x) => !prev.has(x));
    if (gone.length || born.length) (ev[shot] ||= []).push(`${f}: -${gone.length} [${gone.slice(0, 6)}] +${born.length} [${born.slice(0, 6)}]`); }
  prev = cur; prevShot = shot;
}
for (const [s, l] of Object.entries(ev)) console.log(`${s}: ${l.length} quadros com mudança\n  ` + l.slice(0, 12).join('\n  '));
const fz = Object.entries(frozen); console.log(fz.length ? 'CONGELADOS (> ' + (LIM / 30).toFixed(1) + ' s sem mexer):' : 'congelados: nenhum cartão parado por mais de ' + (LIM / 30).toFixed(1) + ' s');
for (const [s, l] of fz) console.log(`  ${s}: ` + l.slice(0, 10).join(' · '));
await b.close(); srv.close();
