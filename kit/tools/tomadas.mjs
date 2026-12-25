// Exporta tomadas e palavras-chave do story.js sem abrir o navegador. Na pasta do projeto: node ../../kit/tools/tomadas.mjs → work/shots.json
import fs from 'fs';
const s = fs.readFileSync('web/story.js', 'utf8'), WD = JSON.parse(fs.readFileSync('work/words.json')), N = JSON.parse(fs.readFileSync('work/phrases.json')).frames;
const ini = s.indexOf('const norm ='), a = s.indexOf('const seq ='), b = s.indexOf('buildWorld(); window.F'); if (ini < 0 || a < 0 || b < 0) throw new Error('story.js fora do molde (norm/seq/buildWorld)');
const cab = s.slice(ini, s.indexOf('export const build')); const r = new Function('WD', `let F = {}, SHOTS = []; ${cab} ${s.slice(a, b)} return { F, SHOTS };`)(WD);
fs.writeFileSync('work/shots.json', JSON.stringify({ SHOTS: r.SHOTS.map((x) => [x.id, x.a, Math.min(N, x.b)]), F: r.F })); console.log(r.SHOTS.length, 'tomadas,', N, 'quadros'); console.log(r.SHOTS.map((x) => `${x.id}@${x.a}`).join(' '));
