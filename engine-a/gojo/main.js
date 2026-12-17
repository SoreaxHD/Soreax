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
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const P = new URLSearchParams(location.search); const AI = P.get('style') !== 'v1'; const SCRIBBLES = P.get('scribbles') === '1';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
if (AI) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; }
const ENV = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; // reflections for metal (scene.userData.env = strength)
const composer = new EffectComposer(renderer); const rp = new RenderPass(new THREE.Scene(), new THREE.Camera()); composer.addPass(rp);
const bokeh = new BokehPass(new THREE.Scene(), new THREE.PerspectiveCamera(), { focus: 10, aperture: 0.0016, maxblur: 0.006 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.5, 0.7, 0.88); composer.addPass(bloom); composer.addPass(new OutputPass());
const glow = document.createElement('canvas'); glow.width = W / 4; glow.height = H / 4; const gg = glow.getContext('2d');
function plastic(scene) { scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.isMeshStandardMaterial && !m.userData.keep) { m.roughness = 0.5; m.metalness = 0; } }); }
function warmLights(scene) { scene.traverse(o => { if (o.isDirectionalLight) { o.color.lerp(new THREE.Color('#ffc98a'), 0.55); o.intensity *= 1.35; o.shadow.radius = 6; o.shadow.blurSamples = 12; } if (o.isHemisphereLight) { o.intensity *= 0.9; } if (o.isPointLight) o.intensity *= 1.05; }); }
const out = document.getElementById('out'); const g = out.getContext('2d');

const words = await (await fetch('words.json')).json();
const TM = await (await fetch('timemap.json')).json(); // [newTime, oldTime] anchors: scenes were timed on the first recording
function toOld(T) { if (T <= TM[0][0]) return T; for (let i = 1; i < TM.length; i++) if (T <= TM[i][0]) { const [a0, b0] = TM[i - 1], [a1, b1] = TM[i]; return a1 === a0 ? b1 : b0 + (b1 - b0) * (T - a0) / (a1 - a0); } const L = TM[TM.length - 1]; return L[1] + (T - L[0]); }
const NOCAP = P.get('nocap') === '1';
const SPEED = Number(P.get('speed') || 1.29); // voice sped up (pitch + tempo) like the example video
const cap = document.createElement('canvas'); cap.width = W; cap.height = H; const cg = cap.getContext('2d');
window.renderCaption = async (T) => { cg.clearRect(0, 0, W, H); caption(cg, wordAt(T * SPEED), W, H, AI); return cap.toDataURL('image/png'); };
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
  if (i !== curIdx) { if (cur) disposeScene(cur.scene); const n0 = ALL_CHARS.length; cur = SHOTS[i][2](); cur.chars = ALL_CHARS.slice(n0); curIdx = i; bokeh.scene = cur.scene; bokeh.camera = cur.cam; bokeh.uniforms.nearClip.value = cur.cam.near; bokeh.uniforms.farClip.value = cur.cam.far; if (AI) { plastic(cur.scene); warmLights(cur.scene); } if (cur.scene.userData.env) { cur.scene.environment = ENV; cur.scene.environmentIntensity = cur.scene.userData.env; } rp.scene = cur.scene; rp.camera = cur.cam; }
  const lt = t - SHOTS[i][0];
  for (const ch of cur.chars) ch.pose();
  cur.update(lt, t);
  for (const ch of cur.chars) life(ch, t);
  for (const ch of cur.chars) if (ch.apply) ch.apply();
  // gentle handheld camera drift, like a cinematic AI render
  const c = cur.cam; const hs = (f, p) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 1.7 + p * 2) * 0.4;
  c.rotateX(hs(0.9, 1) * 0.004); c.rotateY(hs(0.7, 4) * 0.005); c.rotateZ(hs(0.5, 7) * 0.006); c.updateMatrixWorld();
  bokeh.uniforms.focus.value = c.userData.focus || 10; bokeh.uniforms.aspect.value = W / H;
  if (AI) composer.render(); else renderer.render(cur.scene, cur.cam);
  g.save(); g.filter = (cur.filter || '') + (AI ? ' saturate(1.3) contrast(1.06)' : '') || 'none'; g.drawImage(renderer.domElement, 0, 0, W, H); g.restore();
  if (AI) { // dreamy soft glow like the AI-rendered look
    gg.filter = 'blur(10px)'; gg.clearRect(0, 0, glow.width, glow.height); gg.drawImage(out, 0, 0, glow.width, glow.height); gg.filter = 'none';
    g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.2; g.drawImage(glow, 0, 0, W, H); g.restore();
    g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,170,90,0.22)'; g.fillRect(0, 0, W, H); g.restore();
  }
  vignette(g, W, H, AI ? 0.55 : (cur.vig ?? 0.4));
  if (cur.overlay && (!AI || SCRIBBLES || cur.always)) { g.save(); cur.overlay(g, lt, t); g.restore(); }
  if (!NOCAP) caption(g, wordAt(T * SPEED), W, H, AI);
  return out.toDataURL(fmt, 0.93);
};
window.DURATION = DURATION;
await document.fonts.load('600 40px Inter'); await document.fonts.load('900 40px Inter'); await document.fonts.load('700 40px Inter');
window.ready = true;
