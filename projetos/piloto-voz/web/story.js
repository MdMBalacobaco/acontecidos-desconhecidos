// FASE 6 — EP26 com narração nova (voice/, work/relogio): abertura dirigida (abre.js) + resto do episódio (resto.js). Experimental, não é para publicar.
import * as A from './abre.js';
import * as R from './resto.js';
export let FRAMES = 0;
export const build = async () => { await A.build(); await R.build(); FRAMES = R.FRAMES; };
const de = (f) => (f < A.FIM ? A : R);
export const shotId = (f) => (f < A.FIM ? 'a' : 'r') + de(f).shotId(f);
export const SHUTTER = A.SHUTTER;
export const MB = (f) => de(f).MB(f);
export const frame = (f) => de(f).frame(f);
