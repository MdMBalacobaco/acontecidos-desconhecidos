// Direção sonora do piloto "O roubo do xarope de bordo": mesmos quadros de story.js.
import { lerp, seg } from './motion.js';
const YX = 0, HX = 300, CX = 500, JX = 700, DX = 900;
export const som = (S, { F, SHOTS, FRAMES }) => {
  const A = Object.fromEntries(SHOTS.map((s) => [s.id, s.a])), fim = (id) => Math.min(FRAMES, SHOTS.find((s) => s.id === id).b), E = { priority: 'essential' };
  S.tomada('H1', 'noite').tomada('R', 'noite').tomada('G', 'galpao').tomada('W', 'cabana').tomada('D', 'cabana').tomada('Bk', 'galpao').tomada('I', 'galpao')
    .tomada('V', 'galpao', { silencio: [[F.v1 + 14, fim('V') - 1, 'o barril soou oco: a cena respira antes da conta do prejuízo']] }).tomada('N', 'galpao').tomada('Pc', 'noite').tomada('J', 'tribunal').tomada('Dv', 'lanchonete').tomada('Z', 'galpao');
  const barril = (f) => [YX + lerp(-0.25, 0.25, seg(f, 0, A.R)), 0.4, 0.3];
  // H1: barril rolando até a lente, caminhão arrancando atrás
  S.contato(0, 'roll', 'metal', { em: barril(0), id: 'barril_rola', dur: A.R, intensity: 2, gain_db: 3 }).contato(10, 'engine', 'metal', { em: (f) => [lerp(-3.5, 10, seg(f, 10, A.R + 20)), 1, -6.5], id: 'caminhao_arranca', dur: F.ficava - 12, intensity: 2, perspective: 'far' })
    .passos(0, A.R, 8, 'gravel', { em: (f) => [barril(f)[0] - 0.55, 0, -0.15] }).contato(F.toneladas - 1, 'impact', 'sheet_metal', { em: [YX + 0.55, 1.45, 1.0], id: 'tres_mil_toneladas', role: 'destaque', ...E, intensity: 3, object_id: 'carimbo' });
  // G: pisam no galpão sem alarme (lanterna)
  S.passos(A.G + 4, A.W, 7, 'stone', { em: (f) => [HX + lerp(-6.6, -3.6, seg(f, A.G, A.W)), 0, -3.6], intensity: 2 });
  for (const [f, x, id] of [[F.câmera, -6, 'sem_camera'], [F.alarme, -2.6, 'sem_alarme']]) S.contato(f + 3, 'click', 'switch', { em: [HX + x, 4.4, -17.2], id, role: 'destaque', intensity: 2, perspective: 'mid' });
  // W: xarope sai grosso, água entra
  S.contato(F.tiravam - 4, 'knock', 'barrel_full', { em: [CX - 0.1, 0.8, -0.3], id: 'barril_cheio', ...E, intensity: 2, confidence: 'medium', object_id: 'barril' })
    .contato(F.tiravam - 2, 'pour', 'syrup', { em: [CX - 0.25, 0.75, -0.15], id: 'xarope_sai', dur: F.enchiam - F.tiravam, intensity: 3, gain_db: 5, object_id: 'xarope' })
    .contato(F.enchiam - 2, 'pour', 'water', { em: [CX + 0.35, 1.45, -0.3], id: 'agua_entra', dur: A.D - F.enchiam, intensity: 2, gain_db: 3, object_id: 'agua' })
    .contato(F.diet - 2, 'knock', 'barrel_full', { em: [CX + 0.35, 0.95, -0.25], id: 'etiqueta_diet', role: 'destaque', ...E, intensity: 2, object_id: 'diet' });
  // Bk: três barris devolvidos rolando
  S.contato(A.Bk + 1, 'roll', 'metal', { em: [HX - 5.8, 0.6, -2.6], id: 'barris_voltam', dur: F.conferia - A.Bk, intensity: 2, gain_db: 2 }).passos(A.Bk + 4, F.conferia, 8, 'stone', { em: () => [HX - 5, 0, -2.6] })
    .contato(F.vez - 3, 'handle', 'paper', { em: [HX - 3.6, 2.4, -1.0], id: 'calendario', role: 'destaque', intensity: 3 });
  // I: sobe na pilha, balança, quase cai
  for (let u = Math.ceil((F.subiu / 30) * 6 / Math.PI), k = 1; ((u * Math.PI) / 6) * 30 < F.br1 + 12; u++, k++) S.contato(((u * Math.PI) / 6) * 30, 'knock', 'barrel_full', { em: [HX, 1 + k * 0.5, -1.25], id: `sobe_${k}`, intensity: 2, group: 'sobe', object_id: `degrau_${k}` });
  S.contato(F.q1 - 1, 'handle', 'metal', { em: [HX, 3.4, -1.25], id: 'pilha_balanca', ...E, intensity: 2, object_id: 'pilha' });
  for (const [i, d] of [0, 6, 12, 18].entries()) S.contato(F.q1 + 2 + d, 'knock', 'barrel_full', { em: [HX + (i % 2 ? 0.3 : -0.3), 3.2, -1.25], id: `pilha_bate_${i + 1}`, intensity: 1, group: 'pilha_bate' });
  // V: toc, toc... oco
  const V1 = A.V + 4, V2 = A.V + Math.round((F.v1 - A.V) * 0.55);
  S.contato(V1, 'knock', 'barrel_empty', { em: [HX + 0.1, 3.6, -1.1], id: 'toc_1', ...E, intensity: 2, object_id: 'toc' }).contato(V2, 'knock', 'barrel_empty', { em: [HX + 0.1, 3.6, -1.1], id: 'toc_2', ...E, intensity: 3, object_id: 'toc' })
    .contato(F.v1 + 10, 'knock', 'barrel_empty', { em: [HX + 0.1, 3.6, -1.1], id: 'vazio_ecoa', intensity: 3, ...E, gain_db: 2, object_id: 'toc' });
  // N: fileiras se apagam; notas caem
  for (const [i, f] of [F.faltavam + 2, F.q2, F.dez, F.b2].entries()) S.contato(f, 'knock', 'barrel_empty', { em: [HX - 3 + (i % 2 ? 3 : -3), 0, -11], id: `fileira_${i + 1}`, intensity: 1, perspective: 'far', group: 'fileiras' });
  for (let i = 0; i < 4; i++) S.contato(F.dólares + 5 + i * 8, 'handle', 'paper', { em: [HX - 9 + i * 3.6, 6, -11], id: `nota_${i + 1}`, intensity: 2, group: 'notas' });
  // Pc: fila de presos, sirene ao fundo
  S.contato(A.Pc + 1, 'siren', null, { em: [YX + 3.4, 1.6, -2.2], id: 'viatura', dur: A.J - A.Pc - 2, intensity: 1, perspective: 'far', gain_db: 2 }).passos(A.Pc + 3, A.J, 6, 'gravel', { em: () => [YX - 0.8, 0, -0.4], intensity: 2 });
  // J: martelo do juiz nos dois golpes do braço
  S.contato(F.oito - 1, 'hammer', 'wood', { em: [JX + 0.3, 1.5, -2.0], id: 'martelo_1', ...E, intensity: 3, object_id: 'martelo' }).contato(F.oito + 6.3, 'hammer', 'wood', { em: [JX + 0.3, 1.5, -2.0], id: 'martelo_2', ...E, intensity: 2, object_id: 'martelo' })
    .contato(F.multa, 'handle', 'paper', { em: [JX + 2.6, 2.1, 0.4], id: 'multa', role: 'destaque', intensity: 3 });
  // Dv: xarope no crepe; prato na mesa
  S.contato(F.doce, 'pour', 'syrup', { em: [DX + 0.08, 1.25, -0.35], id: 'xarope_no_crepe', dur: F.vitória + 16 - F.doce, intensity: 2, gain_db: 4 }).contato(F.p2 - 1, 'place', 'ceramic', { em: [DX, 0.9, -0.3], id: 'garfo_no_prato', intensity: 2, confidence: 'medium' });
  // Z: três batidas do braço; a última responde "vazio?"
  for (let i = 0; i < 3; i++) { const f = F.você + (Math.PI * (0.5 + 2 * i)) / 0.55; if (f < F.você + 30) S.contato(f, 'knock', 'barrel_empty', { em: [HX + 1.3, 0.9, 0.4], id: `bate_${i + 1}`, ...E, intensity: 2, object_id: 'barril_final' }); }
  S.contato(F.v2 + 8, 'knock', 'barrel_empty', { em: [HX + 1.3, 0.9, 0.4], id: 'eco_final', intensity: 1, confidence: 'medium', object_id: 'eco' });
};
