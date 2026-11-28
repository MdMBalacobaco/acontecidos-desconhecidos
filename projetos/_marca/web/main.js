import { renderFrameCore } from './engine.js';
import * as S from './story.js';
await S.build();
window.renderFrame = (f) => { S.frame(f); renderFrameCore(); return true; };
window.ready = true;
