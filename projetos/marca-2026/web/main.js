// main.js — liga motor + história. Expõe window.renderFrame(f) e window.ready para o render.mjs.
import { renderFrameCore, renderMotionBlur, cards } from './engine.js';
import * as S from './story.js';
await S.build();
window.FRAMES = S.FRAMES;
const perfil = new URLSearchParams(location.search).get('perfil'), AC = perfil ? await import('./acabamento.js') : null; if (AC) AC.instalar(perfil);   // acabamento da Fase 2 (opt-in)
// Motion blur opcional: a história exporta MB(f) → nº de subquadros (1 = desligado, comportamento antigo idêntico).
// Os subquadros cobrem o obturador (SHUTTER da história, padrão 0,5 quadro) e nunca atravessam um corte.
window.renderFrame = (f) => {
  if (AC) { AC.quadro(S, f); return true; }
  const n = S.MB ? Math.max(1, Math.round(S.MB(f))) : 1;
  if (n <= 1) { S.frame(f); renderFrameCore(); return true; }
  const sh = S.SHUTTER ?? 0.5, id = S.shotId ? S.shotId(f) : null;
  renderMotionBlur((k) => { let t = f + sh * ((k + 0.5) / n - 0.5); if (id !== null && S.shotId(t) !== id) t = f; S.frame(t); }, n);
  return true;
};
const f0 = new URLSearchParams(location.search).get('f');
if (f0 !== null) window.renderFrame(+f0);
// inspeção sem renderizar: quais cartões ficam visíveis no quadro f (para achar quem some/surge fora dos cortes)
window.probe = (f) => { S.frame(f); return [...cards.entries()].filter(([, c]) => c.m.visible).map(([id]) => id); };
// estado visível de cada cartão (desenho + posição), para achar quem fica congelado
window.probeState = (f) => { S.frame(f); return [...cards.entries()].filter(([, c]) => c.m.visible).map(([id, c]) => [id, c.m.material.map?.uuid + '|' + c.m.position.toArray().map((v) => v.toFixed(3)).join(',') + '|' + c.m.rotation.z.toFixed(3)]); };
window.shotOf = (f) => S.shotId(f);
window.ready = true;
