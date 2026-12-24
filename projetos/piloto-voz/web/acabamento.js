// acabamento.js (opt-in, Fase 2) — "Cinematic Illustrated Toon": pintura em camadas, profundidade de ar, cenário desenhado e borrão sem rastro.
// Só entra com ?perfil=A|B|C (render.mjs --perfil B). Sem o parâmetro, main.js nem carrega este arquivo e o quadro sai igual ao de antes.
//   A = original refinado   B = ilustrado em camadas (recomendado)   C = ilustrado carregado (experimental)
// Continua 2D: personagem é o mesmo desenho; nada de PBR. A cor de cada peça não muda, só como a luz e o pincel a tratam.
import { THREE, scene, camera, sky, cards, post, renderFrameCore, renderMotionBlur, W, H } from './engine.js';

export const PERFIS = {
  A: { borda: .05, tons: 0, tinta: .55, pincel: 0, ar: 0, figura: 0, cenario: false },
  B: { borda: .10, tons: 1, tinta: 1, pincel: 1, ar: .30, figura: 1, cenario: true },
  H: { borda: .07, tons: 1, tinta: 1, pincel: 1, ar: .30, figura: 1, cenario: true },   // HERO: B + paisagem.js
  C: { borda: .22, tons: 1, tinta: 1, pincel: 1.6, ar: .48, figura: 1.6, cenario: true },
};
/** pincel: padrão de pintura · sombra: cor que multiplica a sombra · pe: escurecido onde encosta no chão */
export const TIPOS = {
  neutro: { pincel: 'aquarela', sombra: '#d9d2ee', pe: .5 }, grama: { pincel: 'grama', sombra: '#c4d8ea', pe: 0 }, colina: { pincel: 'campo', sombra: '#c4d2ea', pe: 0 },
  copa: { pincel: 'folha', sombra: '#b8d0ea', pe: .8 }, madeira: { pincel: 'madeira', sombra: '#dcc4dc', pe: .5 }, metal: { pincel: 'metal', sombra: '#c4cdf0', pe: .2 }, tecido: { pincel: 'pano', sombra: '#e2c6e6', pe: 0 },
  pedra: { pincel: 'aquarela', sombra: '#cfcbea', pe: .8 }, telha: { pincel: 'aquarela', sombra: '#dcbcdc', pe: 0 }, terra: { pincel: 'terra', sombra: '#d4c4e0', pe: 0 }, papel: { pincel: 'aquarela', sombra: '#e0d4e4', pe: 0 },
};
const N3 = `float bH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(bH(i), bH(i+vec3(1,0,0)), f.x), mix(bH(i+vec3(0,1,0)), bH(i+vec3(1,1,0)), f.x), f.y), mix(mix(bH(i+vec3(0,0,1)), bH(i+vec3(1,0,1)), f.x), mix(bH(i+vec3(0,1,1)), bH(i+vec3(1,1,1)), f.x), f.y), f.z); }
float bD(vec3 p, float q){ vec3 w = fwidth(p) * q; return 1. - smoothstep(.3, .7, max(w.x, max(w.y, w.z))); }`;
// degrau de pincel: 3 tons com borda irregular, como tinta em camadas
const CAMADAS = 'float cam(float v){ return .5 * smoothstep(.36, .40, v) + .5 * smoothstep(.60, .64, v); }';
const PINCEL = {
  aquarela: 'vec3 pinta(vec3 c, vec3 p){ float v = bN(p * 1.3) * .6 + bN(p * 4.7) * .4; return c * (.95 + .10 * v); }',
  grama: `vec3 pinta(vec3 c, vec3 p){ float g = bN(vec3(p.x * .16, 1., p.z * .42)) * .6 + bN(vec3(p.x * .5, 2., p.z * 1.1)) * .4, t = bN(vec3(p.x * 3.4, 3., p.z * 1.5 + bN(p * 2.) )) * bD(p, 3.4) + .5 * (1. - bD(p, 3.4));
    vec3 k = mix(vec3(.80, .88, .84), vec3(1.10, 1.07, .92), cam(g)); return c * k * mix(.93, 1.05, smoothstep(.45, .55, t)); }`,
  campo: 'vec3 pinta(vec3 c, vec3 p){ float g = bN(vec3(p.x * .11, p.y * .5, p.z * .11)) * .65 + bN(p * .34) * .35; return c * mix(vec3(.84, .90, .92), vec3(1.08, 1.05, .92), cam(g)); }',
  folha: 'vec3 pinta(vec3 c, vec3 p){ float g = bN(p * vec3(2.2, 3.2, 2.2)) * .62 + bN(p * 6.4) * .38; return c * mix(vec3(.74, .82, .92), vec3(1.30, 1.20, .92), cam(g + .03)); }',
  madeira: 'vec3 pinta(vec3 c, vec3 p){ float v = bN(vec3(p.x * 34., p.y * 2.4, p.z * 34.)); return c * mix(vec3(.80, .77, .78), vec3(1.14, 1.10, 1.02), smoothstep(.35, .65, v)); }',
  metal: 'vec3 pinta(vec3 c, vec3 p){ float v = bN(p * 9.); return c * (.92 + .16 * v); }',
  pano: 'vec3 pinta(vec3 c, vec3 p){ float v = bN(vec3(p.x * 2.2 + p.y * .8, p.y * .7, p.z * 2.)); return c * mix(vec3(.86, .84, .90), vec3(1.05), smoothstep(.36, .56, v)); }',
  terra: 'vec3 pinta(vec3 c, vec3 p){ float v = bN(vec3(p.x * .8, 1., p.z * .35)) * .6 + bN(vec3(p.x * 2.6, 1., p.z * 1.4)) * .4; return c * mix(vec3(.88, .86, .90), vec3(1.07, 1.05, 1.), cam(v)); }',
};
const uG = { uAr: { value: new THREE.Color('#b8d0ec') }, uArK: { value: 0 } };

const pintaMundo = (m, tipo, P) => { const T = TIPOS[tipo], antes = m.onBeforeCompile, chave = m.customProgramCacheKey.bind(m);
  const u = { uTinta: { value: new THREE.Color(1, 1, 1).lerp(new THREE.Color(T.sombra), P.tinta) }, uP: { value: new THREE.Vector4(P.borda, P.tons, P.pincel, T.pe * P.pincel) }, ...uG };
  m.onBeforeCompile = (s, r) => { antes.call(m, s, r); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vMu;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n vMu = (modelMatrix * q).xyz; }');
    s.fragmentShader = s.fragmentShader
      .replace('#include <gradientmap_pars_fragment>', `varying vec3 vMu; uniform vec3 uTinta, uAr; uniform vec4 uP; uniform float uArK; ${N3} ${CAMADAS} ${PINCEL[T.pincel]}
        vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) { float d = dot(normal, lightDirection) + (bN(vMu * 2.6) - .5) * .22 * uP.y, w = max(uP.x, fwidth(d));
          float v = .353 + .647 * smoothstep(-w, w, d);                                       // os 2 tons de sempre…
          v = mix(v, .353 + .30 * smoothstep(-w - .12, w - .12, d) + .235 * smoothstep(.20 - w, .20 + w, d) + .112 * smoothstep(.62 - w, .62 + w, d), uP.y);   // …ou 4, em camadas de tinta
          return v * mix(uTinta, vec3(1.), smoothstep(.36, .95, v)); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n if (uP.z > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, pinta(diffuseColor.rgb, vMu), min(uP.z, 1.35));')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { float lado = 1. - smoothstep(.5, .9, abs(inverseTransformDirection(normal, viewMatrix).y)); float a = uP.w * lado * (1. - smoothstep(0., 1.1, vMu.y + .35 * bN(vMu * 3.)));   // pé da peça
          vec3 k = mix(vec3(1.), vec3(.66, .62, .80), clamp(a, 0., 1.)); reflectedLight.directDiffuse *= k; reflectedLight.indirectDiffuse *= k; }`)
      .replace('#include <opaque_fragment>', `{ float z = length(vViewPosition), k = uArK * smoothstep(14., 120., z), L = dot(outgoingLight, vec3(.3, .6, .1)); outgoingLight = mix(outgoingLight, mix(uAr, uAr * (.55 + .6 * L), .6), k); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `${chave()}|pinta-${T.pincel}`; m.needsUpdate = true; };

// Figura (cartão): mesma arte; ganha grão de papel preso ao desenho e um degradê leve dos pés para cima (assenta no chão).
const pintaFigura = (m, P) => { const antes = m.onBeforeCompile, chave = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => { antes.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${N3}\nvoid main() {`).replace('#include <opaque_fragment>', `#ifdef USE_MAP
      { vec3 p = vec3(vMapUv * vec2(60., 100.), 0.); float g = bN(p * 2.2) * .5 + bN(vec3(p.x * 5., p.y * 1.6, 4.)) * .5; float claro = smoothstep(.02, .25, dot(outgoingLight, vec3(.33)));
        outgoingLight *= 1. + (g - .5) * ${(0.13 * P.figura).toFixed(3)} * claro; outgoingLight *= mix(vec3(1.), mix(vec3(.80, .77, .92), vec3(1.), smoothstep(.03, .42, vMapUv.y)), ${Math.min(1, .7 * P.figura).toFixed(2)}); }
      #endif\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `${chave()}|fig${P.figura}`; m.needsUpdate = true; };

/** céu: o mesmo degradê, com nuvens pintadas em 2 tons paradas no lugar (não piscam nem andam entre cortes) */
const ceu = (P) => { const m = sky.material; m.uniforms.uNuv = { value: P.pincel ? 1 : 0 };
  m.fragmentShader = m.fragmentShader.replace('varying vec3 vD;', `varying vec3 vD; uniform float uNuv; ${N3}
    float cH(float n){ return fract(sin(n * 91.7) * 43758.5453); }
    // nuvem de desenho: bolas sobre uma base reta. x = dentro, y = quanto está no topo iluminado
    vec2 nuvem(vec2 p, float passo, float s){ vec2 r = vec2(0.); float c0 = floor(p.x / passo); for (int k = -1; k <= 1; k++) { float c = c0 + float(k), h = cH(c + s); if (h < .30) continue; float cx = (c + .3 + .4 * cH(c + s + 7.)) * passo, cy = .20 + .34 * cH(c + s + 3.), e = .055 + .05 * h;
        for (int i = 0; i < 6; i++) { float u = (float(i) - 2.5) / 2.5, rr = e * (.95 - .55 * u * u) * (.8 + .5 * cH(c * 7. + float(i) + s)); vec2 q = p - vec2(cx + u * e * 2.1, cy + rr * .45); float d = 1. - length(q * vec2(1., 1.12)) / rr; float corte = smoothstep(cy - .006, cy + .008, p.y); float m = smoothstep(0., .07, d) * corte; if (m > 0.) { float l = smoothstep(.30, .42, (p.y - cy) / e + .16 * sin(p.x * 60. + c * 5.)); r.y = mix(r.y, l, step(r.x, m)); r.x = max(r.x, m); } } } return r; }`)
    .replace('if (stars > 0.)', `if (uNuv > 0.) { vec3 d = normalize(vD); vec2 p = vec2(atan(d.x, -d.z), asin(d.y)), n1 = nuvem(p, .62, 2.), n2 = nuvem(p * 1.9 + vec2(.3, .16), .80, 31.);
        vec3 so = mix(hor, top, .34), cl = mix(hor, vec3(1.), .62); c = mix(c, mix(so, cl, n2.y), n2.x * .42); c = mix(c, mix(so, cl, n1.y), n1.x * .74); }
      if (stars > 0.)`); m.needsUpdate = true; };

// ---------- cenário ----------
const r1 = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
/** copa em 4 saias irregulares, na mesma altura e raio do cone original */
const copa = (r, h, sem) => { const n = 22, anel = [[1, 0], [.60, .30], [.80, .27], [.42, .54], [.60, .51], [.24, .77], [.38, .74], [.0, 1]], p = [], idx = [];
  anel.forEach(([k, y], j) => { for (let i = 0; i <= n; i++) { const a = i % n / n * 6.2832, ab = j % 2 === 0 && j < 7 ? 1 : .35, q = 1 + ab * (.16 * (r1(i % n, sem + j) - .5) + .07 * Math.sin(a * 7 + sem + j)); p.push(Math.cos(a) * r * k * q, (y - .5 - (j % 2 === 0 && j < 7 ? .035 * r1(i % n, sem + j + 9) : 0)) * h, Math.sin(a) * r * k * q); } });
  for (let j = 0; j < anel.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
/** tufos e pedrinhas em volta de um centro; `livre(x, z)` = onde pode nascer. Mesma semente, mesmo jardim. */
export const tufos = (pai, { n = 700, raio = 22, cor = '#6d9a50', livre = () => true, sem = 1, centro = [0, 0] } = {}) => {
  const f = []; for (let k = 0; k < 5; k++) { const a = -0.55 + k * .275, w = .022, x = (k - 2) * .035, h = .16 + .08 * r1(k, 3); f.push(x - w, 0, 0, x + w, 0, 0, x + Math.sin(a) * h, h * Math.cos(a), .02); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(f.map((_, i) => [0, .9, .44][i % 3]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(f.length / 3 * 2), 2));
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: true }), I = new THREE.InstancedMesh(g, m, n), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color(); let k = 0;
  for (let i = 0; k < n && i < n * 6; i++) { const d = raio * Math.pow(r1(i, sem), .7), a = r1(i, sem + 1) * 6.2832, x = centro[0] + Math.cos(a) * d, z = centro[1] + Math.sin(a) * d; if (!livre(x, z)) continue; const s = .75 + .9 * r1(i, sem + 2);
    M4.compose(new THREE.Vector3(x, 0, z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (r1(i, sem + 4) - .5) * 1.2), new THREE.Vector3(s, s * (.8 + .5 * r1(i, sem + 5)), s)); I.setMatrixAt(k, M4); I.setColorAt(k, c.set(cor).multiplyScalar(.78 + .5 * r1(i, sem + 3))); k++; }
  I.count = k; I.userData.nd = 'hide'; I.frustumCulled = false; I.castShadow = false; pai.add(I); return I; };

/** o chão é verde? (paralelepípedo, areia e neve também são planos grandes com textura repetida e NÃO podem virar grama) */
const verde = (m) => { let [r, g, b] = [m.color.r, m.color.g, m.color.b]; const im = m.map?.image; if (im?.width) { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; r *= d[0]; g *= d[1]; b *= d[2]; } return g > r * 1.06 && g > b * 1.15; };
const auto = (o, m) => o.userData.tipo || m.userData.tipo || (o.geometry.type === 'ConeGeometry' && o.geometry.parameters.radialSegments === 7 ? 'copa' : o.geometry.type === 'SphereGeometry' && o.geometry.parameters.radius >= 10 ? 'colina'
  : o.geometry.type === 'PlaneGeometry' && m.map && m.map.repeat.x >= 30 && o.geometry.parameters.width > 100 ? (verde(m) ? 'grama' : 'pedra') : o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.widthSegments === 8 ? 'tecido' : o.geometry.type === 'PlaneGeometry' && m.map && o.geometry.parameters.height > 30 ? 'terra' : 'neutro');

let P = null; const feitos = new WeakSet();
/** chame uma vez, depois de montar o mundo */
export const instalar = (perfil) => { P = PERFIS[perfil]; if (!P) throw new Error('perfil desconhecido: ' + perfil + ' (A, B ou C)'); ceu(P); let n = 0;
  scene.traverse((o) => { const m = o.material; if (!o.isMesh || !m?.isMeshToonMaterial) return; const t = auto(o, m);
    if (t === 'grama' || t === 'terra') { const { width, height } = o.geometry.parameters; o.geometry = new THREE.PlaneGeometry(width, height, Math.ceil(width / 6), Math.ceil(height / 6)); if (P.cenario && t === 'grama') { if (!feitos.has(m)) { m.map = null; m.color.set(m.userData.cor || '#7aa060'); } } }
    if (P.cenario && t === 'copa') { const { radius, height } = o.geometry.parameters; o.geometry = copa(radius, height, n++); }
    if (t === 'colina') { const q = o.geometry.parameters; o.geometry = new THREE.SphereGeometry(q.radius, 64, 40); }
    if (!feitos.has(m)) { feitos.add(m); pintaMundo(m, t, P); } }); };

const v = new THREE.Vector3();
const naTela = () => { camera.updateMatrixWorld(); const r = new Map(); for (const [id, c] of cards) if (c.m.visible) { v.copy(c.m.position); v.y += c.m.scale.y; v.project(camera); if (Math.abs(v.x) < 1.4 && Math.abs(v.y) < 1.4 && v.z < 1) r.set(id, [v.x * W / 2, v.y * H / 2]); } return r; };
/**
 * Borrão de movimento sem rastro:
 *  - o DESENHO é um só por quadro (o do instante f); só posição e câmera andam dentro do obturador — acaba a mistura de dois rostos;
 *  - a quantidade de amostras vem do que de fato se move na tela (câmera ou objeto), uma a cada ~1,6 px (largura 540), teto de 26; plano parado custa 1 amostra.
 */
export const quadro = (S, f) => { const sh = S.SHUTTER ?? .5, id = S.shotId?.(f), ok = (t) => (id == null || S.shotId(t) === id ? t : f);
  post.congela = null; S.frame(f); const D = new Map(); for (const [k, c] of cards) if (c.m.visible) D.set(k, c.pedido);
  post.congela = D; S.frame(ok(f - sh / 2)); const a = naTela(); S.frame(ok(f + sh / 2)); const b = naTela(); let px = 0; for (const [k, p] of b) if (a.has(k)) { const q = a.get(k), d = Math.hypot(p[0] - q[0], p[1] - q[1]); px = Math.max(px, d); }
  const n = Math.min(26, Math.ceil(px * 540 / W / 1.6)); uG.uArK.value = P.ar; uG.uAr.value.copy(scene.fog.color).lerp(new THREE.Color('#9fbfe4'), .35);
  const figuras = () => { for (const c of cards.values()) if (P.figura && !feitos.has(c.m.material)) { feitos.add(c.m.material); pintaFigura(c.m.material, P); } };
  if (n <= 1) { S.frame(f); figuras(); renderFrameCore(); } else renderMotionBlur((k) => { S.frame(ok(f + sh * ((k + .5) / n - .5))); figuras(); }, n);
  post.congela = null; window.AMOSTRAS = n; };
