// gfx: Engine A renderer with the graphics upgrade. Same shot interface as before (shots.js); new on top:
//   supersampling (render 1.5x, scaled down: clean edges), GTAO ambient occlusion (contact shadows where things touch),
//   image-based fill light for every scene, 4K soft sun shadows, and a colour grade shader instead of the flat orange wash.
// ?v=old renders with the old look for a before/after comparison.
import { THREE, ALL_CHARS, life } from './lib.js';
import { loadModel } from './model.js';
await loadModel('LoopKid.fbx');
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { SHOTS, W, H, DURATION } from './shots.js';
import { caption, vignette } from './scribble.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const P = new URLSearchParams(location.search);
const OLD = P.get('v') === 'old', SS = OLD ? 1 : Number(P.get('ss') || 1.5);
const RW = Math.round(W * SS), RH = Math.round(H * SS);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(RW, RH, false); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = OLD ? 1.05 : 1.0;
const ENV = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const composer = new EffectComposer(renderer); composer.setSize(RW, RH);
const rp = new RenderPass(new THREE.Scene(), new THREE.Camera()); composer.addPass(rp);
const gtao = new GTAOPass(new THREE.Scene(), new THREE.PerspectiveCamera(), RW, RH);
gtao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.6, thickness: 1.2, scale: 1.15, samples: 16, distanceFallOff: 1, screenSpaceRadius: false });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
gtao.blendIntensity = 0.85; gtao.enabled = !OLD; composer.addPass(gtao);
const bokeh = new BokehPass(new THREE.Scene(), new THREE.PerspectiveCamera(), { focus: 10, aperture: 0.0016, maxblur: 0.006 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(RW / 2, RH / 2), OLD ? 0.5 : 0.38, 0.6, 0.88); composer.addPass(bloom);
composer.addPass(new OutputPass());
// colour grade in display space: gentle S-curve, cool shadows / warm highlights, saturation, soft vignette
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.12 }, contrast: { value: 1.06 }, shadow: { value: new THREE.Vector3(-0.012, 0.0, 0.028) }, high: { value: new THREE.Vector3(0.035, 0.016, -0.02) }, vig: { value: 0.32 }, aspect: { value: W / H } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, contrast, vig, aspect; uniform vec3 shadow, high; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c += shadow * (1.0 - smoothstep(0.0, 0.5, l)) + high * smoothstep(0.45, 1.0, l);
      c = mix(vec3(l), c, sat); c = (c - 0.5) * contrast + 0.5; c = mix(c, c * c * (3.0 - 2.0 * c), 0.18);
      vec2 d = (vUv - 0.5) * vec2(1.0, 1.0 / aspect) * vec2(1.0, aspect * 0.62); float v = smoothstep(0.75, 0.2, length(d)); c *= mix(1.0 - vig, 1.0, v);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`,
}); grade.enabled = !OLD; composer.addPass(grade);
const glow = document.createElement('canvas'); glow.width = W / 4; glow.height = H / 4; const gg = glow.getContext('2d');
function plastic(scene) { scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.isMeshStandardMaterial && !m.userData.keep) { m.roughness = OLD ? 0.5 : Math.max(0.42, Math.min(0.8, m.roughness)); m.metalness = 0; } }); }
function warmLights(scene) { scene.traverse(o => {
  if (o.isDirectionalLight) { if (!o.userData.keep) { o.color.lerp(new THREE.Color('#ffc98a'), OLD ? 0.55 : 0.3); o.intensity *= OLD ? 1.35 : 1.15; }
    if (o.castShadow && !OLD) { o.shadow.mapSize.set(4096, 4096); o.shadow.radius = 3; o.shadow.blurSamples = 16; o.shadow.bias = -0.0002; o.shadow.normalBias = 0.02; } else { o.shadow.radius = 6; o.shadow.blurSamples = 12; } }
  if (o.isHemisphereLight) o.intensity *= OLD ? 0.9 : 0.7; if (o.isPointLight) o.intensity *= 1.05; }); }
const out = document.getElementById('out'); const g = out.getContext('2d');

const words = await (await fetch('words.json')).json();
const TM = await (await fetch('timemap.json')).json();
function toOld(T) { if (T <= TM[0][0]) return T; for (let i = 1; i < TM.length; i++) if (T <= TM[i][0]) { const [a0, b0] = TM[i - 1], [a1, b1] = TM[i]; return a1 === a0 ? b1 : b0 + (b1 - b0) * (T - a0) / (a1 - a0); } const L = TM[TM.length - 1]; return L[1] + (T - L[0]); }
const NOCAP = P.get('nocap') === '1';
const SPEED = Number(P.get('speed') || 1.29);
const cap = document.createElement('canvas'); cap.width = W; cap.height = H; const cg = cap.getContext('2d');
window.renderCaption = async (T) => { cg.clearRect(0, 0, W, H); caption(cg, wordAt(T * SPEED), W, H, true); return cap.toDataURL('image/png'); };
function wordAt(t) {
  for (let i = 0; i < words.length; i++) {
    const w = words[i], next = words[i + 1];
    const end = next ? (next.s - w.e < 0.7 ? next.s : w.e + 0.35) : w.e + 0.45;
    if (t >= w.s && t < end) return w.w.replace(/^[“"]+/, '').replace(/[.,!?;:”"]+$/, '').replace(/[.,!?;:”"]+$/, '');
  }
  return null;
}
let cur = null, curIdx = -1;
function shotAt(t) { for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i][0] && t < SHOTS[i][1]) return i; return SHOTS.length - 1; }
function disposeScene(s) { s.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }

window.renderFrame = async (T, fmt = 'image/jpeg') => {
  const t = Math.min(toOld(T * SPEED), DURATION - 0.001);
  const i = shotAt(t);
  if (i !== curIdx) { if (cur) disposeScene(cur.scene); const n0 = ALL_CHARS.length; cur = SHOTS[i][2](); cur.chars = ALL_CHARS.slice(n0); curIdx = i;
    bokeh.scene = cur.scene; bokeh.camera = cur.cam; bokeh.uniforms.nearClip.value = cur.cam.near; bokeh.uniforms.farClip.value = cur.cam.far;
    gtao.scene = cur.scene; gtao.camera = cur.cam; gtao.enabled = !OLD && cur.ao !== false;
    plastic(cur.scene); warmLights(cur.scene);
    if (!OLD || cur.scene.userData.env) { cur.scene.environment = ENV; cur.scene.environmentIntensity = cur.scene.userData.env ?? 0.3; }
    rp.scene = cur.scene; rp.camera = cur.cam; }
  const lt = t - SHOTS[i][0];
  for (const ch of cur.chars) ch.pose();
  cur.update(lt, t);
  for (const ch of cur.chars) life(ch, t);
  for (const ch of cur.chars) if (ch.apply) ch.apply();
  const c = cur.cam; const hs = (f, p) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 1.7 + p * 2) * 0.4;
  c.rotateX(hs(0.9, 1) * 0.004); c.rotateY(hs(0.7, 4) * 0.005); c.rotateZ(hs(0.5, 7) * 0.006); c.updateMatrixWorld();
  bokeh.uniforms.focus.value = c.userData.focus || 10; bokeh.uniforms.aspect.value = W / H;
  bokeh.uniforms.aperture.value = c.userData.aperture ?? 0.0016; bokeh.uniforms.maxblur.value = c.userData.maxblur ?? 0.006;
  composer.render();
  g.save(); g.imageSmoothingQuality = 'high'; g.filter = (cur.filter || '') + (OLD ? ' saturate(1.3) contrast(1.06)' : '') || 'none'; g.drawImage(renderer.domElement, 0, 0, W, H); g.restore();
  gg.filter = 'blur(10px)'; gg.clearRect(0, 0, glow.width, glow.height); gg.drawImage(out, 0, 0, glow.width, glow.height); gg.filter = 'none';
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = OLD ? 0.2 : 0.1; g.drawImage(glow, 0, 0, W, H); g.restore();
  if (OLD) { g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,170,90,0.22)'; g.fillRect(0, 0, W, H); g.restore(); vignette(g, W, H, 0.55); }
  if (cur.overlay && cur.always) { g.save(); cur.overlay(g, lt, t); g.restore(); }
  if (!NOCAP) caption(g, wordAt(T * SPEED), W, H, true);
  return out.toDataURL(fmt, 0.93);
};
window.DURATION = DURATION;
await document.fonts.load('600 40px Inter'); await document.fonts.load('900 40px Inter'); await document.fonts.load('700 40px Inter');
window.ready = true;
