// gfx test: 10 s "In this town, everybody looked different." A street at golden hour, a varied cast on the sidewalk, and
// LoopKid walking up the road into the low sun. Times are seconds of the unsped voice (audio/sections.json).
import { THREE, clamp, lerp, v3, makeChar, rng, buildTown, addSun, makeBench, makeStreetLamp, makeTrashCan, addClouds } from './lib.js';
import { skySphere, SKY_NIGHT } from './lib2.js';
import { dust, birds, leaves, night, faceFill } from './ambient.js';
const NIGHT = new URLSearchParams(location.search).get('night') === '1'; // ?night=1: the same scenes by moonlight
const SKY = [[0, '#3d6cc0'], [0.36, '#d99a78'], [0.47, '#ffcf94'], [0.5, '#ffe2b4'], [1, '#c09a74']];
import { LKO } from './ninja.js';
import { person, stand, talk, walk2, lookAt } from './cast.js';

export const W = 1080, H = 1920;
const S = [[0, 2.4], [2.95, 6.07], [6.9, 9.54], [9.82, 11.9]];
export const DURATION = 13.32;
const B = [0, S[1][0] - 0.15, S[2][0] - 0.2, S[3][0] - 0.25, DURATION], C1 = 3.97, C2 = 5.25; // cuts inside shot 2: hair | faces | lives

const ease = (u) => u * u * (3 - 2 * u);
function camera(fov = 40) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 1500); }
function tick(scene, t) { for (const f of scene.userData.tick || []) f(t); }
function camAt(c, p, l, focus) { c.position.copy(p); c.lookAt(l); c.userData.focus = focus ?? p.distanceTo(l); c.updateMatrixWorld(); }

// ---------- the world: the town street at golden hour, sun low at the far end of the road ----------
function world() {
  const scene = new THREE.Scene();
  const sky = skySphere(scene, NIGHT ? SKY_NIGHT : SKY, NIGHT ? 900 : 0); if (sky && sky.material) sky.material.color.setScalar(NIGHT ? 1 : 0.8); // keep the sky under the bloom threshold
  scene.fog = NIGHT ? new THREE.Fog('#0d1433', 60, 320) : new THREE.Fog('#e9b98c', 120, 460);
  buildTown(scene, { night: NIGHT });
  scene.userData.tick = [];
  const lampAt = [[5.6, -8.5], [5.6, 7.6]]; for (const [x, z] of lampAt) { const lamp = makeStreetLamp(false); lamp.position.set(x, 0, z); lamp.rotation.y = Math.PI; scene.add(lamp); }
  if (NIGHT) { night(scene, { moonPos: [70, 80, -60], target: [3, 0, 0], lamps: lampAt.map(([x, z]) => [x - 1.25, 9.0, z]) });
    scene.traverse((o) => { if (o.userData.car && Math.abs(o.position.z) < 30) o.visible = false; });
    const bench = makeBench(); bench.position.set(7.6, 0, 1.6); bench.rotation.y = -Math.PI / 2; scene.add(bench);
    scene.userData.tick.push(dust(scene, [4, 4, 0], [16, 8, 30], 160, '#cfdcff', 0.06)); return scene; }
  const sun = addSun(scene, { color: '#ffcf96', intensity: 3.6, pos: [-38, 24, -120], target: [2, 0, 0], size: 42, hemi: ['#9fc0ff', '#6e5640', 0.85] });
  sun.shadow.camera.far = 260;
  // the low sun itself, a soft glowing disc on the horizon (blooms)
  const sd = v3(-40, 24, -120).normalize().multiplyScalar(380), disc = new THREE.Group(); disc.position.copy(sd); disc.lookAt(0, 0, 0); scene.add(disc);
  for (const [r, op] of [[14, 1], [30, 0.35], [60, 0.14]]) disc.add(new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: op, fog: false, depthWrite: false, toneMapped: false })));
  const fill = new THREE.DirectionalLight('#bcd2ff', 0.55); fill.position.set(30, 20, 60); fill.userData.keep = true; scene.add(fill); // cool sky fill from the camera side
  scene.traverse((o) => { if (o.userData.car && Math.abs(o.position.z) < 30) o.visible = false; });
  // the corner where the cast hangs out: bench, lamp, bin, a flower box
  const bench = makeBench(); bench.position.set(7.6, 0, 1.6); bench.rotation.y = -Math.PI / 2; scene.add(bench);
  const bin = makeTrashCan('#2f6b4f'); bin.position.set(7.7, 0, 5.2); scene.add(bin);
  scene.userData.env = 0.2;
  scene.userData.tick.push(dust(scene, [4, 4, 0], [16, 8, 30], 320), leaves(scene, [3, 0, 0], [18, 12, 34], 30));
  return scene;
}

// ---------- the cast: every one a different build, hair, face and outfit ----------
const CAST = {
  grandpa: { skin: '#e8b996', hair: '#d9d9d9', hairStyle: 'short', face: 10, beard: 2, beardColor: '#d4d4d4', h: 0.97, wide: 1.08, holdR: 'paper', clothes: { top: '#7b5e3b', sleeve: '#7b5e3b', fore: '#7b5e3b', inner: '#94754f', legs: '#4a4a4a', shoes: '#3b2a20' } },
  teen: { skin: '#f6d2b0', hair: '#f2c14e', hairStyle: 'long', face: 3, h: 0.95, headphones: true, phonesColor: '#e53935', holdR: 'phone', print: 'hoodie', printColor: '#f4f4f4', clothes: { top: '#8e24aa', sleeve: '#8e24aa', fore: '#8e24aa', legs: '#3f5f8f', shoes: '#f4f4f4' } },
  kid: { skin: '#8a5636', hair: '#161616', hairStyle: 'afro', face: 9, kid: true, backpack: '#ffb300', print: 'number:7', printColor: '#e6e6e6', clothes: { top: '#43a047', sleeve: '#43a047', legs: '#5d4037', shoes: '#e53935' } },
  boss: { skin: '#f0c29b', hair: '#3b2414', hairStyle: 'bun', face: 6, h: 1.0, wide: 0.94, skirt: '#1f2a44', holdR: 'cup', clothes: { top: '#1f2a44', sleeve: '#1f2a44', fore: '#1f2a44', inner: '#33456b', legs: '#f0c29b', shoes: '#141414' } },
  beanie: { skin: '#d49c6c', hair: '#3b2414', hairStyle: 'short', face: 29, beard: 1, h: 1.04, wide: 1.05, hat: 'beanie', hatColor: '#c62828', clothes: { top: '#5b7fa6', sleeve: '#5b7fa6', fore: '#5b7fa6', inner: '#7397bf', legs: '#2b2b2b', shoes: '#f4f4f4' } },
  runner: { skin: '#f6d2b0', hair: '#b5462a', hairStyle: 'ponytail', tie: '#4fc3f7', face: 21, h: 0.97, print: 'bolt', printColor: '#ffffff', clothes: { top: '#fb8c00', sleeve: '#fb8c00', legs: '#212121', shoes: '#4fc3f7' } },
  tall: { skin: '#6b4126', hair: '#141414', hairStyle: 'short', face: 34, beard: 4, beardColor: '#141414', h: 1.08, hat: 'cap', hatColor: '#1565c0', backwards: true, print: 'text:TOWN', printColor: '#1565c0', clothes: { top: '#f4f4f4', sleeve: '#f4f4f4', legs: '#b8a37a', shoes: '#2b2b2b' } },
};
function cast(scene, name, extra = {}) { const ch = person({ ...CAST[name], ...extra }); scene.add(ch.root); return ch; }
// passers-by for the wide shot
const SKINS = ['#f0c29b', '#e2b088', '#8a5636', '#d49c6c', '#f6d2b0', '#b67b52', '#6b4126'], HAIRS = ['#3b2414', '#141414', '#e0a96d', '#7b3f1d', '#f2c14e', '#5d4037', '#cfcfcf'];
const TOPS = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa', '#00acc1', '#f06292', '#f4f4f4', '#6d4c41', '#37474f'], LEGS = ['#2d3e66', '#212121', '#5d4037', '#9ec3e6', '#455a64', '#b8a37a'];
function passer(seed) { const r = rng(seed), p = (a) => a[Math.floor(r() * a.length)]; const top = p(TOPS), long = r() < 0.5;
  return person({ skin: p(SKINS), hair: p(HAIRS), hairStyle: p(['short', 'curly', 'spiky', 'long', 'bob', 'dad', 'ponytail', 'bun', 'afro']), face: seed, h: 0.92 + r() * 0.16, wide: 0.94 + r() * 0.12, kid: r() < 0.15,
    hat: r() < 0.2 ? p(['beanie', 'cap']) : null, beard: r() < 0.25 ? 1 + Math.floor(r() * 4) : 0, print: r() < 0.5 ? p(['stripes', 'star', 'heart', 'bolt', 'smile', 'plaid', 'number:' + (1 + Math.floor(r() * 9))]) : null, printColor: p(['#ffffff', '#212121', '#ffd54f']), holdL: r() < 0.3 ? 'bag' : null, hatColor: p(['#c62828', '#1565c0', '#2e7d32', '#212121']), backpack: r() < 0.2 ? p(['#ffb300', '#455a64', '#e53935']) : null,
    clothes: { top, sleeve: top, fore: long ? top : 'SKIN', inner: top, legs: p(LEGS), shoes: p(['#f4f4f4', '#212121', '#e53935', '#5d4037']) } }); }

// where the cast stands on the right sidewalk (facing the road = -x)
const SPOT = {
  grandpa: [7.35, 1.6, -Math.PI / 2], teen: [6.0, -2.3, -Math.PI / 2 + 0.45], beanie: [7.0, -5.6, -Math.PI / 2 - 0.25],
  kid: [5.7, 4.7, -Math.PI / 2 - 0.75], runner: [6.4, 6.7, -Math.PI / 2 - 2.2], tall: [7.0, 9.8, -Math.PI / 2 + 0.25], boss: [7.4, 12.8, -Math.PI / 2 - 0.4],
};
const LK_PATH = (t) => v3(1.2, 0, lerp(-32, -9, clamp((t - B[3] + 0.6) / (B[4] - B[3] + 0.6)))); // LoopKid walks up the road toward +z
function hangout(scene, tShot) {
  const P = {}; for (const n of Object.keys(SPOT)) { const ch = cast(scene, n); const [x, z, ry] = SPOT[n]; ch.root.position.set(x, 0, z); ch.root.rotation.y = ry; P[n] = ch; }
  return (t) => {
    const quiet = t > S[2][0] + 0.5, lk = LK_PATH(t).add(v3(0, 4.4, 0));
    const turn = (n, delay) => clamp((t - S[2][0] - 0.3 - delay) / 0.5);
    // grandpa sits on the bench
    const g = P.grandpa; g.body.position.y = -1.05; g.legL.rotation.x = g.legR.rotation.x = -1.45; g.shinL.rotation.x = g.shinR.rotation.x = 1.45; g.armL.rotation.set(-0.3, 0, -0.12); g.foreL.rotation.x = -0.55; g.armR.rotation.set(-0.35, 0, 0.1); g.foreR.rotation.set(-1.2, 0.2, 0); g.chest.rotation.x = 0.06; g.head.rotation.x = 0.22; g.expr = 'smile';
    stand(P.teen, t, 1, 'phone'); P.teen.expr = 'neutral';
    stand(P.beanie, t, 2, 'pockets'); P.beanie.expr = 'smirk';
    stand(P.kid, t, 3); talk(P.kid, t, 3, quiet ? 0 : 1); P.kid.expr = 'talkhappy';
    stand(P.runner, t, 4); talk(P.runner, t + 1.7, 4, quiet ? 0 : 0.7); P.runner.expr = 'happy';
    stand(P.tall, t, 5, 'pockets'); P.tall.expr = 'smile';
    stand(P.boss, t, 6, 'cup'); P.boss.expr = 'smile';
    if (t > S[1][0] + 1.3 && !quiet) P.kid.expr = 'talk';
    // ...and then everyone goes quiet and turns to the road
    const order = { grandpa: 0.25, teen: 0.0, beanie: 0.15, kid: 0.05, runner: 0.1, tall: 0.3, boss: 0.2 };
    for (const n in P) { const u = ease(turn(n, order[n])); if (u > 0) { lookAt(P[n], lk, u); if (n === 'teen') { P.teen.foreR.rotation.x *= 1 - u * 0.7; P.teen.head.rotation.x -= 0.0; } if (u > 0.6) P[n].expr = n === 'teen' ? 'shock' : ['kid', 'beanie'].includes(n) ? 'worried' : 'neutral'; } }
    return P;
  };
}

// ---------- the shots ----------
const SHOTS_ = [];
// 1. wide: the street at golden hour, people walking both sidewalks; the camera cranes down
SHOTS_.push([B[0], B[1], () => {
  const scene = world(), cam = camera(42);
  const fly = birds(scene, 7, { from: [-40, 19, -24], dir: [1, 0.03, 0.15], speed: 11 }); scene.userData.tick.push(fly);
  const walkers = []; for (let i = 0; i < 12; i++) { const ch = passer(100 + i * 7); scene.add(ch.root); const side = i % 2 ? 1 : -1; walkers.push({ ch, x: side * (6.1 + (i % 3) * 0.45), z0: -50 + i * 6.5, dir: (i % 4 < 2 ? 1 : -1), sp: 3.2 + (i % 5) * 0.35, ph: i * 1.3 }); }
  return { scene, cam, update(lt, t) {
    tick(scene, t);
    const u = ease(clamp(lt / (B[1] - B[0])));
    const a = lerp(-0.18, 0.06, u); camAt(cam, v3(Math.sin(a) * 40 - 1.5, lerp(26, 8.5, u), 30 + Math.cos(a) * lerp(16, 2, u)), v3(1.5, lerp(2, 4.5, u), -30), 60);
    cam.userData.aperture = 0.0006;
    for (const w of walkers) { const z = w.z0 + w.dir * w.sp * t; w.ch.root.position.set(w.x, 0, z); w.ch.root.rotation.y = w.dir > 0 ? 0 : Math.PI; walk2(w.ch, t, 0.5, 2.3 * w.sp, w.ph); w.ch.expr = ['smile', 'neutral', 'happy'][Math.floor(w.ph) % 3]; }
  } };
}]);
// 2. "Different hair, different faces, different lives": three close portraits, shallow depth of field
// camera in front of a cast member: d = distance, up = camera height over the eyes, side = sideways offset, push = dolly in
function portrait(name, t0, t1, { d = 7, up = 0.3, side = 1.2, push = 1.2, fov = 30, look = 0, ap = 0.005 } = {}) {
  return [t0, t1, () => {
    const scene = world(), cam = camera(fov); const hang = hangout(scene);
    return { scene, cam, update(lt, t) {
      tick(scene, t);
      const P = hang(t), ch = P[name], r = ch.root, ry = r.rotation.y, f = v3(Math.sin(ry), 0, Math.cos(ry)), sd = v3(f.z, 0, -f.x);
      const u = ease(clamp(lt / (t1 - t0))), eye = r.position.clone().add(v3(0, 4.55 * r.scale.y + ch.body.position.y * r.scale.y, 0));
      const pos = eye.clone().addScaledVector(f, d - push * u).addScaledVector(sd, side).add(v3(0, up, 0));
      camAt(cam, pos, eye.clone().addScaledVector(sd, look).add(v3(0, -0.35, 0)), pos.distanceTo(eye));
      cam.userData.aperture = ap; cam.userData.maxblur = 0.012;
    } };
  }];
}
SHOTS_.push(portrait('teen', B[1], C1, { d: 7.2, up: 0.2, side: -1.3, push: 1.0 }));
SHOTS_.push(portrait('beanie', C1, C2, { d: 6.6, up: -0.2, side: 1.2, push: 0.9 }));
SHOTS_.push(portrait('grandpa', C2, B[2], { d: 9.5, up: 1.0, side: -2.2, push: 1.4, fov: 34, ap: 0.004 }));
// 3. "...went quiet": the whole group, a slow push in; heads turn to the road one by one
SHOTS_.push([B[2], B[3], () => {
  const scene = world(), cam = camera(34); const hang = hangout(scene);
  return { scene, cam, update(lt, t) {
    tick(scene, t);
    hang.P = hang(t); const u = ease(clamp(lt / (B[3] - B[2])));
    camAt(cam, v3(lerp(-6.5, -4.4, u), lerp(4.5, 4.2, u), lerp(1.4, 2.0, u)), v3(6.3, 3.0, 3.0));
    const P = hang.P, rk = ease(clamp((t - S[2][0] - 0.9) / 0.6)); cam.userData.focus = lerp(cam.position.distanceTo(P.grandpa.root.position.clone().setY(3.6)), cam.position.distanceTo(P.kid.root.position.clone().setY(3.6)), rk);
    cam.userData.aperture = 0.0055; cam.userData.maxblur = 0.01;
  } };
}]);
// 4. "when the kid in the green cap walked by": LoopKid walks out of the sun toward a low camera; the cast blurred in front
SHOTS_.push([B[3], B[4], () => {
  const scene = world(), cam = camera(40); const hang = hangout(scene);
  const lk = makeChar({ ...LKO, expr: 'neutral' }); scene.add(lk.root);
  const face = new THREE.PointLight('#ffe2c4', 0, 18, 1.4); scene.add(face); // soft key on his face (the sun is behind him)
  const ff = NIGHT ? faceFill(scene) : null;
  return { scene, cam, update(lt, t) {
    tick(scene, t);
    hang(t); const p = LK_PATH(t);
    lk.root.position.copy(p); lk.root.rotation.y = 0; walk2(lk, t, 0.5, 7.2); lk.head.rotation.x = 0.04;
    face.position.copy(p).add(v3(2.5, 6, 6)); face.intensity = 6;
    const u = ease(clamp(lt / (B[4] - B[3])));
    const L = p.clone().add(v3(0, 4.0, 0)); camAt(cam, v3(lerp(4.3, 3.9, u), lerp(2.2, 2.6, u), 14), L);
    cam.userData.focus = lerp(7, cam.position.distanceTo(L), ease(clamp((lt - 0.25) / 0.9))); // focus pull: the cast in front, then him
    cam.userData.aperture = 0.0034; cam.userData.maxblur = 0.012; if (ff) ff(cam, L);
  } };
}]);
export const SHOTS = SHOTS_;
