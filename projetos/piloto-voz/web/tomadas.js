// tomadas.js — CAMADA DECLARATIVA DE TOMADAS (perfil de vídeo longo). Não é importada pelos Shorts; o motor (engine.js) é o mesmo.
// Uma tomada é um objeto { id, de, set, cam, ... }:
//   de   → índice da frase em work/phrases.json onde a tomada começa (o corte cai `lead` quadros antes da frase; padrão 3)
//   cam  → câmera "em órbita" de um alvo, interpolada do início ao fim da tomada (smootherstep):
//          { alvo: [x,y,z] | [[x,y,z],[x,y,z]], d: [d0,d1], yaw: [graus0,graus1], alt: [graus0,graus1], fov: [v0,v1] | v, roll }
//          yaw 0 = câmera em +z olhando para −z; alt = elevação em graus. Alternativa: cam.keys = [[u, pos, look, fov]] com u de 0 a 1.
//   kicks → [[índice da frase, intensidade]]: tremor curto de câmera no início da frase.
// A história continua escrita no story.js do episódio; esta camada só resolve tempos e câmeras, sem estado (função pura do quadro).
import { camFromKeys, smoother, lerp, clamp } from './motion.js';

export const carregar = async (base = '../work') => {
  const words = await (await fetch(`${base}/words.json`)).json();
  const P = await (await fetch(`${base}/phrases.json`)).json();
  return { words, phrases: P.phrases, frames: P.frames };
};
/** resolve a lista declarativa em tomadas com quadros [a, b) */
export const montar = (lista, phrases, frames) => {
  const S = lista.map((t, i) => ({ ...t, i, a: i === 0 ? 0 : Math.max(0, phrases[t.de].f0 - (t.lead ?? 3)) }));
  S.forEach((t, i) => { t.b = i + 1 < S.length ? S[i + 1].a : frames + 30; t.n = t.b - t.a; });
  for (let i = 1; i < S.length; i++) if (S[i].a <= S[i - 1].a) throw new Error(`tomada ${S[i].id} começa antes da anterior`);
  return S;
};
export const tomadaEm = (S, f) => { let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m].a <= f) lo = m; else hi = m - 1; } return S[lo]; };
/** progresso 0..1 dentro da tomada */
export const prog = (s, f) => clamp((f - s.a) / Math.max(1, s.n));
/** quadro de início de uma frase */
export const fr = (phrases, i) => phrases[i].f0;
const v2 = (x, u) => (Array.isArray(x) ? lerp(x[0], x[x.length - 1], u) : x);
const p3 = (x, u) => (Array.isArray(x[0]) ? [0, 1, 2].map((k) => lerp(x[0][k], x[1][k], u)) : x);
/** câmera da tomada no quadro f */
export const camera = (s, f, phrases) => {
  const c = s.cam, kicks = (s.kicks || []).map(([i, amp]) => [phrases[i].f0, amp]);
  if (c.keys) return camFromKeys(c.keys.map(([u, pos, look, fov, roll]) => ({ f: s.a + u * s.n, pos, look, fov, roll })), f, { kicks });
  const u = smoother(prog(s, f)), T = p3(c.alvo, u), d = v2(c.d, u), yaw = v2(c.yaw ?? 0, u) * Math.PI / 180, alt = v2(c.alt ?? 8, u) * Math.PI / 180;
  const pos = [T[0] + d * Math.sin(yaw) * Math.cos(alt), T[1] + d * Math.sin(alt), T[2] + d * Math.cos(yaw) * Math.cos(alt)];
  const k = camFromKeys([{ f: s.a, pos, look: T, fov: v2(c.fov ?? 34, u), roll: c.roll ?? 0 }, { f: s.b, pos, look: T, fov: v2(c.fov ?? 34, u), roll: c.roll ?? 0 }], f, { kicks });
  return k;
};
/** tabela legível (storyboard) */
export const tabela = (S, phrases) => S.map((s) => `${(s.a / 30).toFixed(1).padStart(6)}s  ${s.id.padEnd(5)} ${String(s.set).padEnd(8)} ${(s.nota || '').slice(0, 70)}  «${phrases[s.de].text.slice(0, 40)}»`).join('\n');
