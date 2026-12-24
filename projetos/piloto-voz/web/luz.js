// luz.js — LUZ DE CINEMA para o desenho 2D (opt-in). Episódio que não importa este arquivo sai igual ao de sempre.
// Uso no story.js, a cada quadro, DEPOIS de applyLight():  luzCinema(f, { sol: L.sun, clima: 'dia', ... })
// Continua desenho: nada de realismo. O que entra:
//   cartões   — contraluz de borda dura do lado do sol e sombra própria em um tom do lado oposto, por dentro do traço de tinta;
//   nuvens    — sombra de nuvem passando devagar pelo chão e pelas paredes (externas);
//   janela    — recorte de esquadria projetado na cena (internas), na direção do sol;
//   feixe     — raios de sol no ar, com poeira lenta;
//   degradê   — o lado do sol mais claro que o oposto, sombras frias e luzes quentes.
import { THREE, renderer, camera, cards, post, W, H, SCALE } from './engine.js';

export const CLIMAS = {
  dia: { borda: '#fff4d6', bordaK: 0.62, propria: '#a9a4d0', propriaK: 0.4, sombra: '#a8aedd', feixe: '#ffeec8', feixeK: 0.3, lado: 0.18, tom: 0.55 },
  tarde: { borda: '#ffd08a', bordaK: 0.85, propria: '#9a84c0', propriaK: 0.52, sombra: '#8f7ec0', feixe: '#ffc67c', feixeK: 0.5, lado: 0.32, tom: 1 },
  interior: { borda: '#ffe2b0', bordaK: 0.6, propria: '#9a8fb8', propriaK: 0.5, sombra: '#857ea8', feixe: '#ffe6ba', feixeK: 0.45, lado: 0.26, tom: 0.9 },
  noite: { borda: '#b4ccff', bordaK: 0.8, propria: '#6a74b4', propriaK: 0.55, sombra: '#6a76b8', feixe: '#a9c0ff', feixeK: 0.25, lado: 0.3, tom: 1 },
  suspense: { borda: '#cdeee0', bordaK: 0.8, propria: '#5e6c90', propriaK: 0.6, sombra: '#5c6c90', feixe: '#e6ecd0', feixeK: 0.4, lado: 0.42, tom: 1 },
  luto: { borda: '#e8d8d0', bordaK: 0.45, propria: '#8088a0', propriaK: 0.45, sombra: '#7a8098', feixe: '#e0d0c8', feixeK: 0.3, lado: 0.3, tom: 0.6 },
};

// ---- cartões: o recorte sai do próprio desenho (transparência), então acompanha qualquer pose ----
const uC = { uLd: { value: new THREE.Vector2(1, 1) }, uBorda: { value: new THREE.Color() }, uProp: { value: new THREE.Color() }, uBk: { value: 0 }, uPk: { value: 0 } };
const feitos = new WeakSet();
const iluminar = (id, m) => {
  if (feitos.has(m)) return; feitos.add(m);
  if (id.startsWith('x_')) return;            // efeitos, carimbos e objetos soltos ficam chapados
  const lado = { value: 1 }; m.userData.lado = lado;
  const antes = m.onBeforeCompile, chave = m.customProgramCacheKey.bind(m)();
  m.onBeforeCompile = (s, r) => { antes.call(m, s, r); Object.assign(s.uniforms, uC, { uLado: lado });
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec2 uLd; uniform vec3 uBorda, uProp; uniform float uBk, uPk, uLado;\nvoid main() {')
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 d = vec2(uLd.x * uLado, uLd.y) * vec2(1., .6); float lum = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)), cor = smoothstep(.015, .05, lum);
        float fora = 1. - min(texture2D(map, vMapUv + d * .040).a, texture2D(map, vMapUv + d * .028).a);   // perto da silhueta do lado da luz
        float costas = 1. - min(texture2D(map, vMapUv - d * .085).a, texture2D(map, vMapUv - d * .05).a); // faixa do lado da sombra
        float dentro = texture2D(map, vMapUv - d * .10).a * texture2D(map, vMapUv - d * .06).a, cheio = max(texture2D(map, vMapUv + d * .10).a * texture2D(map, vMapUv + d * .15).a, dentro); // braço e perna finos não recebem recorte
        fora *= dentro; costas *= cheio;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uProp, costas * uPk * cor);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .9 + uBorda * .26, fora * uBk * cor); }`); };
  m.customProgramCacheKey = () => chave + 'cartao-luz'; m.needsUpdate = true;
};

// ---- passe de quadro ----
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const U = Object.fromEntries(['t', 'nuvens', 'jan', 'feixe', 'lado', 'tom', 'tanY', 'suave', 'forca'].map((k) => [k, { value: 0 }]));
Object.assign(U, { tI: { value: null }, tND: { value: null }, res: { value: new THREE.Vector2(W, H) }, camW: { value: new THREE.Matrix4() }, bU: { value: new THREE.Vector3() }, bV: { value: new THREE.Vector3() }, centro: { value: new THREE.Vector3() },
  tam: { value: new THREE.Vector2(1, 1) }, grade: { value: new THREE.Vector2(1, 1) }, solT: { value: new THREE.Vector2() }, cS: { value: new THREE.Color() }, cF: { value: new THREE.Color() } });
const mat = new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D tI, tND; uniform vec2 res, tam, grade, solT; uniform mat4 camW; uniform vec3 bU, bV, centro, cS, cF; uniform float t, nuvens, jan, feixe, lado, tom, tanY, suave, forca; varying vec2 vUv;
  float ru(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  vec3 mundo(vec2 uv, float z){ vec2 n = (uv*2.-1.) * tanY * vec2(res.x/res.y, 1.); return (camW * vec4(n*z, -z, 1.)).xyz; }
  float recorte(vec3 p){ vec3 q = p - centro; vec2 c = vec2(dot(q, bU), dot(q, bV)); float k = 1.;
    if (nuvens > 0.) { vec2 g = c * .16 + vec2(t * .05, t * .015); float n = n2(g) * .65 + n2(g * 2.3) * .35; k *= mix(1., smoothstep(.40, .50, n), nuvens); }   // borda firme: desenho, não fumaça
    if (jan > 0.) { vec2 a = abs(c) / (tam*.5), s = suave / (tam*.5); float d = smoothstep(1.+s.x, 1.-s.x, a.x) * smoothstep(1.+s.y, 1.-s.y, a.y); vec2 g = (c/tam+.5)*grade, m = abs(fract(g+.5)-.5)/grade*tam;
      float b = smoothstep(.02, .02+suave, m.x) * smoothstep(.02, .02+suave, m.y); k *= mix(1., d * b, jan); }
    return k; }
  void main(){ vec3 c = texture2D(tI, vUv).rgb; float z = texture2D(tND, vUv).a, r = ru(gl_FragCoord.xy); bool ceu = z > 900.;
    if (!ceu && (nuvens > 0. || jan > 0.)) { float k = recorte(mundo(vUv, z)); c *= mix(mix(vec3(1.), mix(cS, vec3(1.), .4) * .9, forca), vec3(1. + .1 * forca), k); }
    if (feixe > 0.) { vec2 d = (solT - vUv) * .6 / 16., u = vUv + d * r; float s = 0.; for (int i = 0; i < 16; i++) { u += d; s += step(60., texture2D(tND, clamp(u, .002, .998)).a) * (1. - float(i)/16.); }
      float ang = atan(vUv.y - solT.y, vUv.x - solT.x), raio = .6 + .8 * smoothstep(.35, .75, n2(vec2(ang * 9., t * .12)));
      c += cF * feixe * pow(s / 8., 1.4) * raio * .34 * smoothstep(1.5, .1, distance(vUv, solT)); }
    vec2 ds = normalize(solT - .5 + 1e-4); c *= 1. + lado * dot(vUv - .5, ds);
    float L = dot(c, vec3(.2126, .7152, .0722)); c *= mix(vec3(1.), mix(mix(cS, vec3(1.), .72), mix(cF, vec3(1.), .7), smoothstep(.05, .6, L)), tom);
    gl_FragColor = vec4(max(c, 0.), 1.); }` });
const cena = new THREE.Scene(), cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; cena.add(quad);
const passe = (rtI, rtND) => { U.tI.value = rtI.texture; U.tND.value = rtND.texture; renderer.setRenderTarget(rt); renderer.render(cena, cam2); return rt; };

const V = new THREE.Vector3(), D = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** f = quadro. sol = direção de onde vem a luz (o `sun` do LIGHTS do episódio). nuvens 0..1; janela { centro, tam, grade, suave }; feixe 0..1; forca 0..1 */
export const luzCinema = (f, { sol = [30, 38, 25], clima = 'dia', nuvens = 0, janela = null, feixe = 1, forca = 1, centro = [0, 0, 0] } = {}) => {
  const C = CLIMAS[clima]; if (!C) throw new Error(`luz.js: clima "${clima}" não existe (${Object.keys(CLIMAS).join(', ')})`);
  camera.updateMatrixWorld(); D.set(...sol).normalize(); V.copy(D).transformDirection(camera.matrixWorldInverse);
  const sx = Math.sign(V.x || 1);
  if (V.z < -0.05) { V.copy(D).multiplyScalar(800).add(camera.position).project(camera); U.solT.value.set(V.x / 2 + 0.5, V.y / 2 + 0.5); } else U.solT.value.set(0.5 + sx * 0.6, 1.1);
  uC.uLd.value.set(sx * 0.8, 0.6); uC.uBorda.value.set(C.borda); uC.uProp.value.set(C.propria); uC.uBk.value = C.bordaK * forca; uC.uPk.value = C.propriaK * forca;
  for (const [id, c] of cards) { iluminar(id, c.m.material); if (c.m.material.userData.lado) c.m.material.userData.lado.value = Math.sign(c.m.scale.x); }
  U.bU.value.crossVectors(UP, D).normalize(); U.bV.value.crossVectors(D, U.bU.value).normalize(); U.centro.value.set(...(janela?.centro || centro));
  U.t.value = f / 30; U.nuvens.value = nuvens; U.jan.value = janela ? 1 : 0; if (janela) { U.tam.value.set(...(janela.tam || [3, 2.6])); U.grade.value.set(...(janela.grade || [2, 2])); }
  U.suave.value = janela?.suave ?? 0.06; U.feixe.value = C.feixeK * feixe * forca; U.lado.value = C.lado * forca; U.tom.value = C.tom * forca; U.forca.value = forca; U.cS.value.set(C.sombra); U.cF.value.set(C.feixe);
  U.tanY.value = Math.tan(camera.fov * Math.PI / 360); U.camW.value.copy(camera.matrixWorld);
  post.passe = passe;
};
/** volta ao quadro de sempre (ex.: mapa, documento) */
export const semLuz = () => { post.passe = null; uC.uBk.value = uC.uPk.value = 0; };
