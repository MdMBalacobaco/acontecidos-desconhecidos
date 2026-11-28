// main.js — liga motor + história. Expõe window.renderFrame(f) e window.ready para o render.mjs.
import { renderFrameCore } from './engine.js';
import * as S from './story.js';
await S.build();
window.FRAMES = S.FRAMES;
window.renderFrame = (f) => { S.frame(f); renderFrameCore(); return true; };
const f0 = new URLSearchParams(location.search).get('f');
if (f0 !== null) window.renderFrame(+f0);
window.ready = true;
