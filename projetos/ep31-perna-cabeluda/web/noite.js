// noite.js (opt-in) — CENA NOTURNA para o desenho: luzes prontas, lua, névoa em faixas, clarão de vela/lampião e folhas ao vento.
// Regra da casa: a luz vem de uma fonte que existe na cena (lua, vela, lampião) e o assunto continua legível no celular. Nada de filtro escuro por cima.
// Uso: no build → lua(), nevoa(), prepararClaroes(); por quadro → aplicarLuz(LUZES.luar, [x,z]); claroes([{ p, s, k, cor }]); soprar(t).
import { THREE, scene, camera, sun, hemi, sky, post, cardTint, setShadowCenter } from './engine.js';
import { rnd } from './motion.js';

const base = { sunSize: 0, stars: 1, expo: 1, quente: 0 };
export const LUZES = {
  dia: { ...base, sun: [-26, 40, 24], sunCol: '#fff0d0', sunI: 1.75, hs: '#eef0ea', hg: '#7a6a50', hI: 1.15, top: '#4a90d8', hor: '#dcebf4', stars: 0, card: [1.02, 1, .97], sat: 1.12, gain: 1.03, lift: [.004, .004, .008], warm: .16, fogN: 60, fogF: 320, noite: 0, vig: .2 },
  entardecer: { ...base, sun: [-46, 16, 18], sunCol: '#ff9a50', sunI: 1.7, hs: '#e8b89a', hg: '#5a4050', hI: .95, top: '#5a4a8a', hor: '#f0a070', stars: 0, card: [1.04, .9, .86], sat: 1.12, gain: 1.0, lift: [.01, .002, .006], warm: .3, fogN: 34, fogF: 220, noite: .45, vig: .26 },
  luar: { ...base, sun: [18, 34, -16], sunCol: '#a9c0f4', sunI: 1.15, hs: '#6a7cae', hg: '#20243e', hI: .82, top: '#0c1230', hor: '#3c4f80', card: [.78, .84, 1.04], sat: .92, gain: 1.04, lift: [.002, .006, .02], warm: -.12, fogN: 12, fogF: 92, noite: 1, vig: .34 },
  assombro: { ...base, sun: [14, 34, -18], sunCol: '#9ed0c8', sunI: 1.0, hs: '#5a7a86', hg: '#141c26', hI: .74, top: '#07101c', hor: '#33525c', card: [.72, .86, .92], sat: .78, gain: 1.04, lift: [0, .008, .014], warm: -.16, fogN: 8, fogF: 62, noite: 1, vig: .42 },
  lamparina: { ...base, sun: [-10, 24, 18], sunCol: '#ffc07a', sunI: .55, hs: '#8a6a58', hg: '#2c1c24', hI: .72, top: '#141020', hor: '#2c2434', card: [1.02, .86, .72], sat: 1.0, gain: 1.05, lift: [.008, .002, .006], warm: .26, fogN: 20, fogF: 120, noite: 1, vig: .4 },
  breu: { ...base, sun: [10, 26, -14], sunCol: '#8aa0d8', sunI: .5, hs: '#3e4a72', hg: '#0e1020', hI: .6, top: '#060818', hor: '#1e2a48', card: [.56, .62, .84], sat: .8, gain: 1.02, lift: [0, .003, .012], warm: -.16, fogN: 8, fogF: 60, noite: 1, vig: .46 },
};
const cA = new THREE.Color(), cB = new THREE.Color(), mixc = (a, b, k) => '#' + cA.set(a).lerp(cB.set(b), k).getHexString();
export const misturar = (A, B, k) => { const o = {}; for (const c in A) { const a = A[c], b = B[c]; o[c] = typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : mixc(a, b, k); } return o; };
const pintados = [];   // peças de paisagem.js (não recebem luz): escurecem por cor
/** registra um grupo da paisagem para acompanhar a noite; quanto mais longe, mais perto da cor do horizonte */
export const anoitece = (grupo) => { grupo?.traverse((o) => { if (o.isMesh && (o.userData.pintado || o.isInstancedMesh)) pintados.push([o, THREE.MathUtils.clamp(-o.position.z / 110, 0, 1)]); }); return grupo; };
const nc = new THREE.Color(), hc = new THREE.Color();
export const aplicarLuz = (L, centro = [0, 0], meia = 26) => {
  setShadowCenter(centro[0], centro[1], meia); const d = new THREE.Vector3(...L.sun).normalize();
  sun.position.set(centro[0] + d.x * 120, d.y * 120, centro[1] + d.z * 120); sun.color.set(L.sunCol); sun.intensity = L.sunI; hemi.color.set(L.hs); hemi.groundColor.set(L.hg); hemi.intensity = L.hI;
  const u = sky.material.uniforms; u.top.value.set(L.top); u.hor.value.set(L.hor); u.sunDir.value.copy(d); u.sunCol.value.set(L.sunCol); u.sunSize.value = L.sunSize; u.stars.value = L.stars;
  scene.fog.color.set(L.hor); scene.fog.near = L.fogN; scene.fog.far = L.fogF; post.fogCol.set(L.hor); cardTint.setRGB(...L.card);
  post.sat = L.sat; post.gain = L.gain; post.lift.setRGB(...L.lift); post.warm = L.warm; post.exposure = L.expo; post.vignette = L.vig;
  hc.set(L.hor); for (const [o, k] of pintados) { nc.setRGB(...L.card).multiplyScalar(1 - .66 * L.noite).lerp(hc, L.noite * .55 * k); o.material.color.copy(nc); }
  for (const [o, k0] of luas) { o.material.opacity = k0 * L.noite; o.visible = L.noite > .02; }
  for (const o of faixas) o.m.material.color.set(L.hor).lerp(cB.set('#dfe8ff'), .22);
};

// ---- lua ----
const disco = (paradas) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [u, a] of paradas) gr.addColorStop(u, `rgba(255,255,255,${a})`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const TEX = disco([[0, 1], [.12, .62], [.3, .26], [.6, .07], [1, 0]]), luas = [];
export const lua = (pai, { pos = [10, 26, -80], raio = 5, cor = '#f6f0d6', virada = 0 } = {}) => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = cor; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.save(); g.clip();
  for (const [x, y, r, a] of [[180, 170, 62, .16], [330, 230, 84, .13], [220, 350, 52, .15], [360, 380, 34, .16], [130, 280, 30, .14], [300, 110, 26, .15]]) { g.fillStyle = `rgba(120,120,150,${a * 1.7})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = `rgba(255,255,240,${a})`; g.beginPath(); g.arc(x + 5, y + 6, r * .84, 0, 7); g.fill(); } g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const G = new THREE.Group(); G.position.set(...pos); G.rotation.y = virada;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(raio * 9, raio * 9), new THREE.MeshBasicMaterial({ map: TEX, color: '#7f98d8', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const d = new THREE.Mesh(new THREE.CircleGeometry(raio, 48), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false })); d.position.z = .1;
  for (const [o, k] of [[halo, .8], [d, 1]]) { o.userData.nd = 'hide'; o.renderOrder = -5; luas.push([o, k]); G.add(o); } pai.add(G); return G; };

// ---- névoa: faixas largas e baixas, sempre viradas para a câmera ----
const texNevoa = (sem) => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); for (let i = 0; i < 26; i++) { const x = 70 + 372 * rnd(i, sem), y = 128 + 56 * (rnd(i, sem + 1) - .5), r = 40 + 66 * rnd(i, sem + 2), k = Math.min(1, Math.min(x, 512 - x) / 110), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${.17 * k})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256); } return new THREE.CanvasTexture(c); };
const faixas = [];
/** area = [x0, x1, z0, z1]; alfa 0..1 */
export const nevoa = (pai, { n = 9, area = [-14, 14, -14, 4], alfa = .5, alt = 1.1, larg = 9, sem = 1 } = {}) => { const T = [texNevoa(sem), texNevoa(sem + 5)];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(larg * (.8 + .5 * rnd(i, sem + 7)), alt * 2.6), new THREE.MeshBasicMaterial({ map: T[i % 2], transparent: true, opacity: alfa, depthWrite: false, fog: false })); m.userData.nd = 'hide'; m.renderOrder = 6;
    m.position.set(0, alt * (.5 + .5 * rnd(i, sem + 9)), area[2] + (area[3] - area[2]) * (i + .5) / n); pai.add(m); faixas.push({ m, area, x0: rnd(i, sem + 3), v: .18 + .3 * rnd(i, sem + 4), alfa, s: i % 2 ? 1 : -1 }); } };
/** t em segundos; k = quanto de névoa agora (0..1) */
export const soprar = (t, k = 1) => { for (const o of faixas) { const L = o.area[1] - o.area[0], u = (o.x0 + o.s * o.v * t / L * 1.6 + 40) % 1; o.m.position.x = o.area[0] + u * L; o.m.material.opacity = o.alfa * k * Math.min(1, 5 * Math.min(u, 1 - u)); o.m.visible = k > .01;
  const w = o.m.getWorldPosition(new THREE.Vector3()); o.m.rotation.y = Math.atan2(camera.position.x - w.x, camera.position.z - w.z); } };

// ---- clarões: halo somado à cena + até 4 luzes de verdade, que pintam parede e chão ----
const halos = [], pontos = [];
export const prepararClaroes = (n = 40, luzes = 4) => { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: TEX, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.userData.nd = 'hide'; m.renderOrder = 8; m.visible = false; scene.add(m); halos.push(m); }
  for (let i = 0; i < luzes; i++) { const l = new THREE.PointLight('#ffb060', 0, 9, 1.5); scene.add(l); pontos.push(l); } };
/** [{ p: [x,y,z], s: tamanho do halo em m, k: força 0..1, cor, luz: intensidade da luz real (só as 4 primeiras), dist }] */
export const claroes = (L) => { let j = 0; for (const p of pontos) p.intensity = 0; halos.forEach((m, i) => { const o = L[i]; m.visible = !!o && o.k > .01; if (!m.visible) return; m.position.set(...o.p); m.quaternion.copy(camera.quaternion); m.scale.setScalar(o.s); m.material.color.set(o.cor || '#ffb35c').multiplyScalar(o.k);
  }); for (const o of L) if (o.luz && j < pontos.length) { const p = pontos[j++]; p.position.set(...(o.pl || o.p)); p.color.set(o.cor || '#ffb35c'); p.intensity = o.luz; p.distance = o.dist || 8; } };
/** tremor de chama: 0,82 a 1,08, sem piscar em estrobo */
export const tremula = (t, sem = 0) => .95 + .07 * Math.sin(t * 9.3 + sem * 2.1) + .05 * Math.sin(t * 17.1 + sem);
