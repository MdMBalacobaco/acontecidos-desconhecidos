// som.js — direção sonora: a cena declara O QUE toca em O QUÊ e em qual QUADRO; o núcleo escolhe arquivo, volume e lado (guia: nucleo/SOM.md).
// Não desenha nada e não é carregado pelo render: só pelo exportador (node ../../kit/tools/eventos_som.mjs, na pasta do projeto).
//   export const som = (S, { F, SHOTS, FRAMES }) => { S.tomada('H1', 'noite'); S.contato(F.oito, 'hammer', 'wood', { em: [x, y, z], priority: 'essential' }); };
export const direcaoSom = (SHOTS, FRAMES) => {
  const cenas = [], eventos = [], n = {}, s = (f) => +(f / 30).toFixed(4), fimDe = (i) => Math.min(FRAMES, i + 1 < SHOTS.length ? SHOTS[i + 1].a : FRAMES);
  const S = {
    cenas, eventos,
    tomada(id, ambiente, o = {}) { const i = SHOTS.findIndex((x) => x.id === id); if (i < 0) throw new Error('tomada não existe: ' + id);
      const { silencio, ...r } = o; cenas.push({ id, ini: s(SHOTS[i].a), fim: s(fimDe(i)), ambiente, ...r, ...(silencio ? { silencio: silencio.map(([a, b, motivo]) => ({ ini: s(a), fim: s(b), motivo })) } : {}) }); return S; },
    contato(f, action, material, { em = null, id = null, dur = null, ...o } = {}) { const k = `${action}_${material || 'geral'}`; n[k] = (n[k] || 0) + 1; const c = cenas.find((x) => f / 30 >= x.ini - 1e-6 && f / 30 < x.fim) || cenas[cenas.length - 1];
      eventos.push({ event_id: id || `${k}_${String(n[k]).padStart(2, '0')}`, scene_id: c.id, source: 'animation_event', anchor: { type: 'frame', value: +(+f).toFixed(2), fps_num: 30, fps_den: 1 }, action, material: material || null, role: 'foley', priority: 'support', intensity: 2, confidence: 'high', ...(dur ? { duration_s: s(dur) } : {}), ...o, _em: em, _f: f }); return S; },
    // passos de walkL(t, sp): o pé encosta quando sin(t * sp) passa por zero
    passos(a, b, sp, material, { em = null, defasa = 0, ...o } = {}) { let u = Math.ceil(((a / 30 + defasa) * sp) / Math.PI); for (;;) { const f = ((u * Math.PI) / sp - defasa) * 30; if (f >= b) break; S.contato(f, 'footstep', material, { em: em ? em(f) : null, intensity: 1, group: `passos_${Math.round(a)}_${defasa}`, ...o }); u++; } return S; },
  };
  return S;
};
