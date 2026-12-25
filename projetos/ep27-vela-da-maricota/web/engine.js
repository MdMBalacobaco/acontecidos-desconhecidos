// engine.js — motor genérico da fábrica de desenhos (three.js r160, sem Remotion).
// Passes: cor (MSAA 4, HalfFloat linear) → normal+profundidade → tinta + grade → desfoque de lente (DOF) → tela (sRGB).
// Cartões (personagens) são planos com CanvasTexture voltados para a câmera; NÃO recebem a tinta do mundo.
import * as THREE from '../vendor/three.module.js';
export { THREE };

const Q = new URLSearchParams(location.search);
export const SCALE = +(Q.get('scale') || 1);
export const W = Math.round((+Q.get('w') || 1080) * SCALE), H = Math.round((+Q.get('h') || 1920) * SCALE); // ?w=2560&h=1440 para banner
export const FPS = 30;

export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 2000);
scene.fog = new THREE.Fog(0xb8d0ec, 25, 300);

// ---------- toon materials ----------
const grad = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]), 2, 1, THREE.RGBAFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
export const toon = (opts = {}) => { const m = new THREE.MeshToonMaterial({ gradientMap: grad, ...opts }); if (m.map) m.map.colorSpace = THREE.SRGBColorSpace; return m; };
export const canvasTex = (cv, rep = [1, 1]) => {
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 8; return t;
};

// ---------- ink contract ----------
// userData.nd: 'world' (default) | 'card' | 'hide'   (sky, blobs, clouds, fx = hide)
export const add = (obj, parent = scene) => { parent.add(obj); obj.traverse((o) => { if (o.isMesh) { if (!o.userData.nd) o.userData.nd = 'world'; if (o.userData.nd === 'world') { o.castShadow = o.castShadow ?? true; o.receiveShadow = true; } } }); return obj; };

/** box with constant texel density: uv in metres / texMetres on every face */
export const tbox = (w, h, d, mat, texMetres = 1) => {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / texMetres, uv.getY(k) * dims[f][1] / texMetres); }
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
};

// ---------- sky ----------
export const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color('#3e7fd2') }, hor: { value: new THREE.Color('#b8d0ec') }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
    sunCol: { value: new THREE.Color('#fff2c0') }, sunSize: { value: 0.0 }, stars: { value: 0 } },
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
  fragmentShader: `uniform vec3 top, hor, sunCol, sunDir; uniform float sunSize, stars; varying vec3 vD;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
    void main(){ float y = clamp(vD.y, -0.2, 1.); vec3 c = mix(hor, top, pow(smoothstep(-0.02, 0.75, y), 0.7));
      float s = dot(normalize(vD), normalize(sunDir)); c += sunCol * smoothstep(1. - sunSize, 1. - sunSize*0.6, s) * 1.4 + sunCol * 0.25 * pow(max(s,0.),18.) * step(0.0001, sunSize);
      if (stars > 0.) { vec3 q = floor(vD * 260.); float st = step(0.9965, h(q)) * smoothstep(0.05, 0.4, y); c += vec3(st) * stars; }
      gl_FragColor = vec4(c, 1.); }`,
}));
sky.userData.nd = 'hide'; sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

// ---------- lights ----------
export const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 1; sc.far = 250;
scene.add(sun, sun.target);
export const hemi = new THREE.HemisphereLight(0x9fb8e0, 0x6a5a48, 0.9); scene.add(hemi);
export const setShadowCenter = (x, z, half = 26) => { sun.target.position.set(x, 0, z); sc.left = sc.bottom = -half; sc.right = sc.top = half; sc.updateProjectionMatrix(); };

// ---------- cards ----------
// Character card: plane 600x1000 design units, soles at y=975 → 1 unit = CARD_H/1000 m. Origin at the soles.
export const CARD_H = 2.25;
// O cache tem teto de memória (não de quantidade) e nunca descarta uma figura do quadro atual.
const texCache = new Map(), TETO_PX = 60e6; let texTick = 0, texPx = 0, texQuadro = 0;
export const drawCanvas = (key, w, h, draw) => { // shared, cached canvas textures (identical key = identical drawing)
  let e = texCache.get(key);
  if (!e) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    g.save(); g.scale(w / 600, h / 1000); draw(g); g.restore();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true;
    e = { t, cv, px: w * h, used: ++texTick, q: texQuadro }; texCache.set(key, e); texPx += e.px;
    if (texPx > TETO_PX) for (const [k, v] of [...texCache.entries()].sort((a, b) => a[1].used - b[1].used)) {
      if (texPx < TETO_PX * 0.7) break; if (v.q === texQuadro) continue;
      v.t.dispose(); texCache.delete(k); texPx -= v.px; v.cv.width = v.cv.height = 0;
    }
  }
  e.used = ++texTick; e.q = texQuadro; return e.t;
};
const cardGeo = new THREE.PlaneGeometry(CARD_H * 0.6, CARD_H); cardGeo.translate(0, CARD_H * 0.5 - CARD_H * 0.025, 0);
export const cardTint = new THREE.Color(1, 1, 1);
const cardMat = () => {
  const m = new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, fog: true, color: cardTint });
  return m;
};
const blobTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(20,14,30,0.55)'); gr.addColorStop(0.55, 'rgba(20,14,30,0.4)'); gr.addColorStop(1, 'rgba(20,14,30,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(cv); return t; })();
const blobGeo = new THREE.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
export const cards = new Map();
/** a: {id, x, y?, z, s? (scale), key, w?, h? (canvas px), draw(g), yawOff?, blob?:bool, tilt?} */
export const placeCard = (a) => {
  if (post.congela) { const g = post.congela.get(a.id); if (g) a = { ...a, key: g.key, draw: g.draw, w: g.w, h: g.h }; }   // acabamento.js: um desenho só por quadro
  let c = cards.get(a.id);
  if (!c) {
    const m = new THREE.Mesh(cardGeo, cardMat()); m.userData.nd = 'card'; m.castShadow = true; m.receiveShadow = false;
    m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5 });
    const b = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    b.userData.nd = 'hide'; b.renderOrder = 1;
    scene.add(m, b); c = { m, b }; cards.set(a.id, c);
  }
  const t = drawCanvas(a.key, a.w || 600, a.h || 1000, a.draw);
  c.m.material.color.copy(cardTint);
  if (c.m.material.map !== t) { c.m.material.map = t; c.m.material.needsUpdate = true; c.m.customDepthMaterial.map = t; c.m.customDepthMaterial.needsUpdate = true; }
  c.pedido = a; const s = a.s || 1, y = a.y || 0;
  c.m.position.set(a.x, y, a.z); c.m.scale.set(s * (a.flip ? -1 : 1) * (a.sx ?? 1), s * (a.sy ?? 1), s);
  const dx = camera.position.x - a.x, dz = camera.position.z - a.z;
  c.m.rotation.set(0, Math.atan2(dx, dz) + (a.yawOff || 0), a.roll || 0, 'YXZ');
  c.b.visible = a.blob !== false && y < 0.6; c.b.position.set(a.x, 0.02, a.z + 0.02); const bs = (0.85 - Math.min(0.5, y)) * s; c.b.scale.set(bs, 1, bs * 0.7);
  c.b.material.opacity = 1 - Math.min(1, y * 1.5);
  c.m.visible = true; c.seen = true;
};
export const beginCards = () => { texQuadro++; for (const c of cards.values()) c.seen = false; };
export const endCards = () => { for (const c of cards.values()) if (!c.seen) { c.m.visible = false; c.b.visible = false; } };

// ---------- render targets / post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const rtND = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const ndWorld = new THREE.ShaderMaterial({
  vertexShader: `#include <common>
    varying vec3 vN; varying float vZ;
    void main(){
      #include <beginnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <project_vertex>
      vN = normalize(transformedNormal); vZ = -mvPosition.z; }`,
  fragmentShader: `varying vec3 vN; varying float vZ; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*0.5+0.5, vZ); }`,
  side: THREE.DoubleSide,
});
const ndCards = new Map();
const ndCard = (map) => { let m = ndCards.get(map); if (!m) { m = new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vZ; void main(){ if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.,0.,0., vZ); }` }); ndCards.set(map, m); } return m; };
const ndWater = new THREE.ShaderMaterial({ vertexShader: `varying float vZ; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying float vZ; void main(){ gl_FragColor = vec4(0.5,1.0,0.5, vZ); }` });

const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quadScene.add(quad);
const VQ = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
export const post = {
  ink: new THREE.Color('#050406'), inkNear: 5.1, inkFar: 3.3, sat: 1.08, gain: 1.0, lift: new THREE.Color(0, 0, 0), vignette: 0.22, flash: 0,
  fogCol: new THREE.Color('#b8d0ec'), focus: 5, cInf: 0, exposure: 1.0, warm: 0,
  congela: null, // acabamento.js: Map(id → desenho do quadro) enquanto o obturador está aberto
  passe: null, // luz.js: (rtInk, rtND) => alvo já iluminado. null = quadro igual ao de sempre
};
const inkMat = new THREE.ShaderMaterial({
  uniforms: { tC: { value: rtColor.texture }, tND: { value: rtND.texture }, res: { value: new THREE.Vector2(W, H) }, ink: { value: post.ink },
    rN: { value: 2.5 }, rF: { value: 1.6 }, sat: { value: 1 }, gain: { value: 1 }, lift: { value: new THREE.Color() }, vig: { value: .2 }, flash: { value: 0 },
    fogC: { value: new THREE.Color() }, expo: { value: 1 }, warm: { value: 0 } },
  vertexShader: VQ,
  fragmentShader: `uniform sampler2D tC, tND; uniform vec2 res; uniform vec3 ink, lift, fogC; uniform float rN, rF, sat, gain, vig, flash, expo, warm; varying vec2 vUv;
    bool isCard(vec4 s){ return dot(s.rgb, vec3(1.)) < 0.01; }
    void main(){
      vec3 col = texture2D(tC, vUv).rgb * expo;
      vec4 c = texture2D(tND, vUv);
      float e = 0.;
      if (!isCard(c)) {
        float z = c.a, r = mix(rN, rF, smoothstep(6., 90., z));
        vec3 n = c.rgb*2.-1.;
        for (int i = 0; i < 8; i++) {
          float a = float(i) * 0.785398;
          vec2 o = vec2(cos(a), sin(a)) * r / res;
          vec4 s = texture2D(tND, vUv + o);
          float zs = s.a;
          if (isCard(s)) { if (zs > z * 1.02) e = max(e, 1.); continue; }
          if (zs > z * 1.012 + 0.04) e = max(e, smoothstep(z*1.012+0.04, z*1.05+0.12, zs));
          vec3 ns = s.rgb*2.-1.;
          if (abs(zs - z) < z * 0.08 + 0.2 && dot(n, ns) < 0.82) e = max(e, 0.8 * smoothstep(0.82, 0.6, dot(n, ns)));
        }
        e *= 1. - smoothstep(140., 520., z);
        vec3 ic = mix(ink, fogC, 0.3 * smoothstep(60., 300., z));
        col = mix(col, ic, clamp(e, 0., 1.));
      }
      float L = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(L), col, sat);
      col = col * gain + lift;
      col *= mix(vec3(1.), vec3(1.06, 1.0, 0.9), warm);
      vec2 q = vUv - 0.5; q.x *= res.x / res.y;
      col *= 1. - vig * smoothstep(0.25, 0.85, length(q) * 1.3);
      col = mix(col, vec3(1.), flash);
      gl_FragColor = vec4(col, c.a);
    }`,
});
const dofMat = new THREE.ShaderMaterial({
  uniforms: { tI: { value: rtInk.texture }, tND: { value: rtND.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cInf: { value: 0 }, lin: { value: 0 } },
  vertexShader: VQ,
  fragmentShader: `uniform sampler2D tI, tND; uniform vec2 res; uniform float focus, cInf, lin; varying vec2 vUv;
    vec4 outC(vec3 c){ return lin > 0.5 ? vec4(c, 1.) : linearToOutputTexel(vec4(c, 1.)); }
    float coc(float z){ return cInf * abs(1. - focus / max(z, 0.05)); }
    void main(){
      vec3 c0 = texture2D(tI, vUv).rgb;
      if (cInf < 0.3) { gl_FragColor = outC(c0); return; }
      float z0 = texture2D(tND, vUv).a, r0 = min(coc(z0), cInf * 1.6);
      vec3 acc = c0; float wsum = 1.;
      float R = cInf * 1.6;
      for (int i = 1; i < 48; i++) {
        float fi = float(i), rr = sqrt(fi / 48.) * R, a = fi * 2.39996;
        vec2 o = vec2(cos(a), sin(a)) * rr;
        vec2 uv = vUv + o / res;
        float zs = texture2D(tND, uv).a, rs = min(coc(zs), R);
        float w = smoothstep(rr - 1.5, rr + 0.5, rs);   // the sample's own blur reaches us
        if (zs > z0 + 0.3) w *= smoothstep(rr - 1.5, rr + 0.5, r0);  // background can't bleed onto a sharp foreground
        acc += texture2D(tI, uv).rgb * w; wsum += w;
      }
      gl_FragColor = outC(acc / wsum);
    }`,
});

const swapForNd = () => {
  const saved = [];
  scene.traverse((o) => {
    if (!o.isMesh && !o.isPoints && !o.isLine) return;
    const k = o.userData.nd || 'world';
    saved.push([o, o.material, o.visible]);
    if (k === 'hide') o.visible = false;
    else if (k === 'card') o.material = ndCard(o.material.map);
    else if (k === 'water') o.material = ndWater;
    else o.material = ndWorld;
  });
  return () => { for (const [o, m, v] of saved) { o.material = m; o.visible = v; } };
};

export const renderFrameCore = (target = null, linear = false) => {
  const s = SCALE;
  sky.position.copy(camera.position);
  renderer.setRenderTarget(rtColor); renderer.render(scene, camera);
  const fog = scene.fog, sh = renderer.shadowMap.enabled, bg = scene.background;
  scene.fog = null; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  const restore = swapForNd();
  renderer.setRenderTarget(rtND); renderer.setClearColor(new THREE.Color(0.5, 0.5, 0.5), 1e4); renderer.clear(); renderer.render(scene, camera);
  restore(); scene.fog = fog; renderer.shadowMap.enabled = sh; renderer.shadowMap.autoUpdate = true; renderer.setClearColor(0x000000, 1);
  const u = inkMat.uniforms;
  u.ink.value.copy(post.ink); u.rN.value = post.inkNear * 0.5 * s; u.rF.value = post.inkFar * 0.5 * s; u.sat.value = post.sat; u.gain.value = post.gain;
  u.lift.value.copy(post.lift); u.vig.value = post.vignette; u.flash.value = post.flash; u.fogC.value.copy(post.fogCol); u.expo.value = post.exposure; u.warm.value = post.warm;
  quad.material = inkMat; renderer.setRenderTarget(rtInk); renderer.render(quadScene, quadCam);
  dofMat.uniforms.tI.value = (post.passe ? post.passe(rtInk, rtND) : rtInk).texture;
  dofMat.uniforms.focus.value = post.focus; dofMat.uniforms.cInf.value = post.cInf * s; dofMat.uniforms.lin.value = linear ? 1 : 0;
  quad.material = dofMat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam);
};

// ---------- motion blur por subquadros (opt-in) ----------
// renderMotionBlur(draw, n): chama draw(k) n vezes (cada uma posiciona a cena num instante do obturador),
// renderiza cada subquadro em linear e tira a média; a conversão para sRGB acontece uma vez, no fim.
let rtSub = null, rtAcc = null;
const accMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, w: { value: 1 } }, vertexShader: VQ,
  fragmentShader: `uniform sampler2D t; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb * w, 1.); }`,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true });
const outMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: VQ,
  fragmentShader: `uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = linearToOutputTexel(vec4(texture2D(t, vUv).rgb, 1.)); }` });
export const renderMotionBlur = (draw, n) => {
  if (!rtSub) { rtSub = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }); rtAcc = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType }); }
  renderer.setRenderTarget(rtAcc); renderer.setClearColor(0x000000, 1); renderer.clear();
  for (let k = 0; k < n; k++) {
    draw(k); renderFrameCore(rtSub, true);
    accMat.uniforms.t.value = rtSub.texture; accMat.uniforms.w.value = 1 / n;
    quad.material = accMat; renderer.setRenderTarget(rtAcc); renderer.autoClear = false; renderer.render(quadScene, quadCam); renderer.autoClear = true;
  }
  outMat.uniforms.t.value = rtAcc.texture; quad.material = outMat; renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);
};
