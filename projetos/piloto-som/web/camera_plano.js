// camera_plano.js — CÂMERA POR INTENÇÃO (opt-in; guia: nucleo/CAMERA.md). Lê direcao.json → camera.shots do projeto e devolve a câmera de cada quadro.
// Liga com ?camera=plano (render.mjs --camera plano) ou "modo": "ligado" no direcao.json. Sem isso, a história usa as câmeras dela, como sempre.
// Um plano pode começar numa palavra ("de") ou junto com uma tomada da história ("cena": "R"): as trocas de cenário continuam mandando.
import './camera.js';
const CAM = globalThis.CAMERA, P = 2.25 / 1000;
/** caixa de um boneco (cartão 600×1000) com os pés em (x, y, z): inteiro, busto ou rosto, já com o chapéu */
export const boneco = (x, z, y = 0, s = 1) => ({ inteiro: { min: [x - .38 * s, y, z - .04], max: [x + .38 * s, y + 1.86 * s, z + .04] }, busto: { min: [x - .38 * s, y + .72 * s, z - .04], max: [x + .38 * s, y + 1.86 * s, z + .04] }, rosto: { min: [x - .31 * s, y + 1.22 * s, z - .04], max: [x + .31 * s, y + 1.86 * s, z + .04] } });
/** caixa de um adereço desenhado em cartão 300×500 (fx): largura e altura em pixels do desenho */
export const adereco = (x, y, z, s, w, h) => ({ min: [x - w * P * s, y - h * P * s, z - .03], max: [x + w * P * s, y + h * P * s, z + .03] });
export async function cameraPlano({ words, frames, cenas, assuntos, solidos = [], donos, eventos, limites, trancos = [] }) {
  const pede = new URLSearchParams(location.search).get('camera'); if (pede === 'legado') return null;
  const r = await fetch('../direcao.json'); if (!r.ok) { if (pede === 'plano') throw new Error('falta direcao.json no projeto'); return null; }
  const J = await r.json(); if (!J.camera?.shots || (pede !== 'plano' && J.camera.modo !== 'ligado')) return null;
  const ini = Object.fromEntries(cenas.map((c) => [c.id, c.a])), palavras = words.map((w, i) => ({ w: w.w, t0: w.f / 30, t1: (w.g ?? words[i + 1]?.f ?? w.f + 12) / 30 }));
  const shots = J.camera.shots.map((s) => { if (!s.cena) return s; if (!(s.cena in ini)) throw new Error(`plano ${s.id}: tomada "${s.cena}" não existe`); return { ...s, de: ini[s.cena] / 30 }; });
  const C = CAM.compilar({ ...J.camera, shots }, { palavras, fps: 30, dur: frames / 30, aspecto: 9 / 16, sujeitos: assuntos, solidos, donos, eventos, limites });
  const cobre = (c) => C.planos.some((p) => Math.round(p.t0 * 30) === c.a); for (const c of cenas) if (!cobre(c)) throw new Error(`a tomada "${c.id}" muda de cenário no quadro ${c.a}, mas nenhum plano começa ali`);
  return { ...C, quadro: (f) => { const c = C.em(Math.max(0, f / 30)); let [x, y, z] = c.pos, roll = c.rolagem || 0;   // tranco: o mesmo do motion.js
    for (const [kf, amp] of trancos) { const n = f - kf; if (n >= 0 && n < 7) { const s = (n % 2 ? -1 : 1) * amp * (1 - n / 7); roll += s * 1.2; x += s * .03; y += s * .04; } }
    return { pos: [x, y, z], look: c.alvo, fov: c.fov, roll, i: c.i }; }, conferencia: () => ({ fps: 30, duracao_s: C.dur, ...C.conferir() }) };
}
