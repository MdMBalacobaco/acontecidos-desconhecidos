// main.js — liga motor + história. Expõe window.renderFrame(f) e window.ready para o render.mjs.
import { renderFrameCore, cards } from './engine.js';
import * as S from './story.js';
await S.build();
window.FRAMES = S.FRAMES;
window.renderFrame = (f) => { S.frame(f); renderFrameCore(); return true; };
const f0 = new URLSearchParams(location.search).get('f');
if (f0 !== null) window.renderFrame(+f0);
// inspeção sem renderizar: quais cartões ficam visíveis no quadro f (para achar quem some/surge fora dos cortes)
window.probe = (f) => { S.frame(f); return [...cards.entries()].filter(([, c]) => c.m.visible).map(([id]) => id); };
// estado visível de cada cartão (desenho + posição), para achar quem fica congelado
window.probeState = (f) => { S.frame(f); return [...cards.entries()].filter(([, c]) => c.m.visible).map(([id, c]) => [id, c.m.material.map?.uuid + '|' + c.m.position.toArray().map((v) => v.toFixed(3)).join(',') + '|' + c.m.rotation.z.toFixed(3)]); };
window.shotOf = (f) => S.shotId(f);
window.ready = true;
