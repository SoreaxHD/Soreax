// Episode 12: a thousand shadow clones, each bringing back a LoopKid. Times are seconds of the unsped voice
// (audio/sections.json). One world: a forest clearing (ninja.js) as a pure function of time. Naruto stands at the
// origin; the army stands in rings around him except a wedge in front (+z); LoopKid's tree is in the forest at +z.
import { THREE, clamp, lerp, ease, v3, makeChar, rng, walk } from './lib.js';
import { makeSmile } from './part3.js';
import { buildForest, makeNaruto, makeKakashi, makeArmy, makePuffs, makeGlows, makeBubbles, makePhone, addScar, LKO, SIGN, TREE, PERCH } from './ninja.js';

export const W = 1080, H = 1920;

// sentence times (unsped s) from audio/sections.json
const S = [[0.05, 1.65], [1.73, 6.69], [7.85, 10.85], [11.72, 14.45], [15.13, 16.89], [17.78, 18.69], [18.77, 19.57], [20.35, 23.25], [24.26, 26.67], [27.17, 28.57],
  [29.17, 31.05], [32.03, 34.03], [34.83, 35.79], [36.33, 37.45], [37.48, 39.61], [40.45, 42.17], [42.74, 44.83], [45.15, 46.75], [47.38, 48.97], [50.21, 51.47],
  [52.33, 54.73], [55.65, 57.89], [58.55, 61.75], [62.49, 64.19], [64.87, 65.75], [66.43, 70.27], [70.84, 72.49], [73.06, 74.11], [74.19, 76.35], [77.13, 78.81]];
export const DURATION = 80.93;
const B = (i) => (i === 0 ? 0 : S[i][0] - 0.12);

// ---------- helpers ----------
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const bump = (a, m, b, x) => (x < m ? sstep(a, m, x) : 1 - sstep(m, b, x));
function camera(fov = 45) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 3000); }
function camMove(c, u, p0, p1, l0, l1) { c.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)); const L = v3(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u)); c.lookAt(L); c.userData.focus = c.position.distanceTo(L); c.updateMatrixWorld(); }
function camAt(c, pos, look) { c.position.copy(pos); c.lookAt(look); c.userData.focus = pos.distanceTo(look); c.updateMatrixWorld(); }
function shake(c, amt, t) { if (amt <= 0.001) return; c.position.x += (Math.sin(t * 61) + Math.sin(t * 37 + 1)) * amt * 0.5; c.position.y += (Math.sin(t * 53 + 2) + Math.sin(t * 29)) * amt * 0.5; c.updateMatrixWorld(); }
const fill = (g, color, a) => { if (a <= 0) return; g.globalAlpha = clamp(a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };
const vign = (g, a, col = '0,0,0') => { const v = g.createRadialGradient(W / 2, H / 2, H * 0.22, W / 2, H / 2, H * 0.62); v.addColorStop(0, `rgba(${col},0)`); v.addColorStop(1, `rgba(${col},${a})`); g.fillStyle = v; g.fillRect(0, 0, W, H); };
const talking = (t, i) => t >= S[i][0] && t <= S[i][1] && Math.sin(t * 23) > -0.25;
const wpos = (o, x = 0, y = 0, z = 0) => { o.updateMatrixWorld(true); return o.localToWorld(v3(x, y, z)); };
const ang = (x, z) => Math.atan2(x, z);

// ---------- the army's places ----------
const FRONT = [-3, -2, -1, 0, 1, 2, 3].map((k) => { const a = Math.PI + k * 0.42; return { k, a, r: 6.5, x: Math.sin(a) * 6.5, z: Math.cos(a) * 6.5 }; });
const SLOTS = (() => { const r = rng(5), out = []; for (let rr = 6.5; rr < 54; rr += 2.75) { const n = Math.floor(2 * Math.PI * rr / 2.75);
  for (let i = 0; i < n; i++) { const a = (i + (rr > 7 ? r() * 0.35 : 0)) / n * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < Math.PI / 4) continue; const R = rr + (rr > 7 ? (r() - 0.5) * 0.5 : 0);
    const x = Math.sin(a) * R, z = Math.cos(a) * R; if (FRONT.some((f) => Math.hypot(f.x - x, f.z - z) < 1.5)) continue; if (Math.hypot(x - 3.6, z - 1.6) < 3) continue;
    out.push({ x, z, r: R, a, ry: Math.atan2(-x, -z), j: r(), j2: r() }); } } return out; })();
const NI = SLOTS.length;
const OUT_R = 74; // in the forest, out of sight
const NAR_SIGN = [S[1][0] + 0.25, S[1][0] + 0.6];
const spawnT = (p) => S[1][0] + 0.85 + p.j * 0.35, outT = (p) => spawnT(p) + 0.35, outSpeed = 24;
const arriveT = (p) => S[2][1] + 0.75 + p.j * 0.9, backSpeed = 19;
const dispelT = (p) => S[3][1] - 0.05 + (p.r / 54) * 0.7 + p.j2 * 0.25;
const signT = (p) => S[25][0] + 0.2 + (p.r / 54) * 2.4 + p.j2 * 0.35;
const finalT = (p) => S[29][1] + 0.05 + (p.r / 54) * 0.25;
const CUT = S[29][1] + 0.5;
const DARK = (t) => 0.5 * sstep(S[21][0] + 0.5, S[22][0] + 1.5, t);
// where a clone is (null = not there) and what it does
function clonePlace(p, t) {
  const ts = spawnT(p), to = outT(p), ta = arriveT(p), td = dispelT(p);
  if (t < ts) return null;
  if (t < to) return { r: p.r, mode: 'stand' };
  const ro = p.r + (t - to) * outSpeed; if (ro < OUT_R && t < S[2][0]) return { r: ro, mode: 'run' };
  const tb = ta - (OUT_R - p.r) / backSpeed; if (t < tb) return null;
  if (t < ta) return { r: OUT_R - (t - tb) * backSpeed, mode: 'carry', back: true };
  if (t < td) return { r: p.r, mode: 'hold' };
  return null;
}
const MEM = rng(9);

// ---------- the world ----------
function world({ chakra = false, bubbles = false, army = true } = {}) {
  const scene = new THREE.Scene(); const F = buildForest(scene, { dark: chakra ? 0.9 : 0 });
  const nar = makeNaruto(scene); const kak = makeKakashi(scene);
  const phone = makePhone('LoopKid'); phone.scale.setScalar(0.8); scene.add(phone);
  // the real LoopKid, up in his tree
  const lk = makeChar({ ...LKO }); scene.add(lk.root); lk.root.position.copy(PERCH); lk.root.rotation.y = -0.5; addScar(lk);
  const lkMouth = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: 0x3b1717 })); lkMouth.position.set(0, 0.3, 0.64); lkMouth.visible = false; lk.headSlot.add(lkMouth);
  const lkPhone = makePhone('Naruto'); lkPhone.scale.setScalar(0.7); scene.add(lkPhone);
  // the front row: real clones and real copies
  const fr = FRONT.map((f) => { const n = makeNaruto(scene); const k = makeChar({ ...LKO }); scene.add(k.root); addScar(k); const sm = makeSmile(); k.headSlot.add(sm); return { ...f, n, kid: k, sm, ry: Math.atan2(-f.x, -f.z), j: (f.k + 3) / 7 * 0.4, j2: 0.1 }; });
  const AN = army ? makeArmy(scene, SLOTS, 'naruto') : null, AK = army ? makeArmy(scene, SLOTS, 'lk', { faces: ['neutral#av', 'copy#av'] }) : null;
  const puffs = makePuffs(scene, NI + FRONT.length + 2, 1.5);
  const glows = chakra ? makeGlows(scene, NI + FRONT.length) : null, bub = bubbles ? makeBubbles(scene, NI + FRONT.length) : null;
  const tmpQ = new THREE.Quaternion();

  // the shared numbers for one person (instanced or real): where, how
  const cloneState = (p, t) => { const cp = clonePlace(p, t); if (!cp) return null; const s = Math.sin(p.a), c = Math.cos(p.a);
    const run = cp.mode === 'run' || cp.mode === 'carry', w = t * (cp.mode === 'run' ? 16 : 13) + p.j * 9, sw = Math.sin(w);
    const st = { x: s * cp.r, z: c * cp.r, ry: cp.mode === 'run' ? p.a : cp.back ? p.ry : p.ry, y: run ? Math.abs(Math.cos(w)) * 0.25 : 0 };
    if (cp.mode === 'run') Object.assign(st, { lean: 0.45, lL: sw * 1.0, lR: -sw * 1.0, aL: [1.1, 0.2], aR: [1.1, 0.2] });
    else if (cp.mode === 'carry') Object.assign(st, { lean: 0.22, lL: sw * 0.8, lR: -sw * 0.8, aL: [0.55, -0.15], aR: [0.55, -0.15] });
    else if (cp.mode === 'hold') Object.assign(st, { aL: [0.45, -0.15], aR: [0.45, -0.15], head: [0, 0.15 * Math.sin(t * 0.7 + p.j * 6)] });
    else Object.assign(st, { aL: [0, 0.05], aR: [0, 0.05] });
    st.carry = cp.mode === 'carry' || cp.mode === 'hold'; return st; };
  const riderOf = (st) => { const s = Math.sin(st.ry), c = Math.cos(st.ry); return { x: st.x - s * 0.98, z: st.z - c * 0.98, y: (st.y || 0) + 1.4, ry: st.ry, lean: -0.05 + (st.lean || 0) * 0.5, lL: -1.35, lR: -1.35, aL: [-1.15, -0.35], aR: [-1.15, -0.35], face: 0 }; };
  const kidState = (p, t, cam) => { const td = dispelT(p); if (t < arriveT(p) - (OUT_R - p.r) / backSpeed) return null;
    if (t < td + 0.05) { const cs = cloneState(p, t); return cs && cs.carry ? riderOf(cs) : null; }
    const drop = sstep(td + 0.05, td + 0.3, t); const sg = sstep(signT(p), signT(p) + 0.35, t);
    const look = t > S[21][0] ? 1 : 0; const hy = look ? 0 : 0.18 * Math.sin(t * 0.6 + p.j * 7), hx = look ? 0.12 : 0.04 * Math.sin(t * 0.8 + p.j2 * 5);
    const st = { x: p.x, z: p.z, y: (1 - drop) * 1.4, ry: p.ry, head: [hx, hy], aL: [lerp(0, SIGN.aL[0], sg), lerp(0.06, SIGN.aL[1], sg)], aR: [lerp(0, SIGN.aR[0], sg), lerp(0.06, SIGN.aR[1], sg)], face: t > S[21][0] + 0.6 ? 1 : 0 };
    if (t > finalT(p) + 0.12) return null; return st; };

  const tick = (t, cam) => {
    F.setDark(chakra ? 0.9 : DARK(t));
    // instanced army
    if (AN) { AN.update(t, (i, tt, p) => cloneState(p, tt)); AK.update(t, (i, tt, p) => kidState(p, tt, cam)); }
    // poofs: clones appearing, clones vanishing, the last jutsu
    const pf = (i, p, y = 2.6) => { const u1 = (t - spawnT(p)) / 1.1, u2 = (t - dispelT(p)) / 1.1, u3 = (t - finalT(p)) / 1.3; const P = v3(p.x, y, p.z);
      if (u1 > 0 && u1 < 1) puffs.set(i, P, u1); else if (u2 > 0 && u2 < 1) puffs.set(i, P, u2); else if (u3 > 0 && u3 < 1) puffs.set(i, P, u3, 1.5); else puffs.set(i, P, 0); };
    SLOTS.forEach((p, i) => pf(i, p)); fr.forEach((f, k) => pf(NI + k, f));
    const ku = (t - (S[6][0] + 0.05)) / 1.1; puffs.set(NI + FRONT.length, v3(3.6, 2.8, 1.6), ku > 0 && ku < 1 ? ku : 0, 0.6); puffs.done();
    if (glows) { SLOTS.forEach((p, i) => glows.set(i, v3(p.x, 3.1, p.z), 1.9 + 0.1 * Math.sin(t * 5 + p.j * 8))); fr.forEach((f, k) => glows.set(NI + k, v3(f.x, 3.1, f.z), 1.9 + 0.1 * Math.sin(t * 5 + k))); glows.done(); }
    if (bub && cam) { tmpQ.copy(cam.quaternion); const near = (p) => (p.r < 15 ? 1 : 0); const pop = (p) => near(p) * sstep(S[9][0] - 0.1 + p.j * 0.6, S[9][0] + 0.3 + p.j * 0.6, t); SLOTS.forEach((p, i) => bub.set(i, v3(p.x + 1.0, 7.9, p.z), 2.4 * pop(p), tmpQ)); fr.forEach((f, k) => bub.set(NI + k, v3(f.x + 1.0, 7.4, f.z), 2.4 * pop(f), tmpQ)); bub.done(); }
    // the real front row
    fr.forEach((f) => { const cs = cloneState(f, t); f.n.root.visible = !!cs; f.n.pose();
      if (cs) { f.n.root.position.set(cs.x, cs.y, cs.z); f.n.root.rotation.y = cs.ry; if (cs.mode === 'carry' || cs.lean > 0.3) walk(f.n, t + f.k, 0.8, 13); f.n.body.rotation.x = cs.lean || 0; if (cs.carry) { f.n.armL.rotation.x = f.n.armR.rotation.x = 0.5; } f.n.expr = 'grin'; }
      const ks = kidState(f, t, null); f.kid.root.visible = !!ks; f.kid.pose(); f.sm.visible = false;
      if (ks) { f.kid.root.position.set(ks.x, ks.y, ks.z); f.kid.root.rotation.y = ks.ry; f.kid.body.rotation.x = ks.lean || 0;
        if (ks.lL < -1) { f.kid.legL.rotation.x = f.kid.legR.rotation.x = -1.35; f.kid.legL.rotation.z = 0.35; f.kid.legR.rotation.z = -0.35; f.kid.armL.rotation.x = f.kid.armR.rotation.x = -1.2; f.kid.armL.rotation.z = -0.3; f.kid.armR.rotation.z = 0.3; }
        else { const sg = (f.k === 0 ? sstep(S[23][0] + 0.3, S[23][0] + 0.9, t) : f.k === 1 ? sstep(S[24][0] + 0.1, S[24][0] + 0.6, t) : 0) || sstep(signT(f), signT(f) + 0.35, t);
          f.kid.armL.rotation.x = f.kid.armR.rotation.x = -1.3 * sg; f.kid.armL.rotation.z = 0.75 * sg; f.kid.armR.rotation.z = -0.75 * sg;
          if (t > S[21][0]) { f.kid.head.rotation.x = 0.1; f.sm.visible = t > S[21][0] + 0.6; } else f.kid.head.rotation.y = 0.18 * Math.sin(t * 0.6 + f.k * 2); } } });
    // Naruto
    nar.pose(); nar.root.position.set(0, 0, 0);
    const turnBack = sstep(S[2][0] - 0.4, S[2][0] + 0.2, t) - sstep(S[4][0] - 0.3, S[4][0] + 0.3, t), turn = sstep(S[21][0] + 0.3, S[21][0] + 2.2, t);
    nar.root.rotation.y = Math.PI * Math.max(turnBack, turn);
    const sg = bump(NAR_SIGN[0], NAR_SIGN[1], S[1][0] + 1.6, t); nar.armL.rotation.x = nar.armR.rotation.x = -1.3 * sg; nar.armL.rotation.z = 0.75 * sg; nar.armR.rotation.z = -0.75 * sg;
    const plat = (a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t)); const ear = Math.max(plat(S[4][0], S[4][0] + 0.5, S[6][1] - 0.2, S[6][1] + 0.3), plat(S[13][0] - 0.15, S[13][0] + 0.3, S[21][0] + 0.6, S[21][0] + 1.2));
    const hand = plat(S[11][0] + 0.1, S[11][0] + 0.6, S[13][0] - 0.2, S[13][0] + 0.2) * (1 - ear);
    phone.visible = ear > 0.05 || hand > 0.05; nar.armR.rotation.x += -1.9 * ear - 1.35 * hand; nar.armR.rotation.z += -0.42 * ear - 0.3 * hand;
    phone.position.copy(wpos(nar.armR, 0, -1.8, 0.35)); phone.lookAt(hand > 0.05 && t < S[12][0] - 0.1 ? v3(-0.5, 5.2, 8) : wpos(nar.headSlot, 0, 0.7, 0)); phone.userData.screen.visible = hand > 0.05;
    if (hand > 0.05 && t < S[12][0]) phone.position.x += 0.04 * Math.sin(t * 90);
    const talk = Math.sin(t * 19) > -0.1;
    nar.expr = talking(t, 5) || talking(t, 6) ? (talk ? 'talkworried' : 'worried') : talking(t, 16) || talking(t, 17) ? (talk ? 'talkworried' : 'worried')
      : t > S[21][0] + 1.2 ? 'shock' : t > S[15][0] + 0.4 ? 'worried' : t > S[11][0] ? 'confused' : t > S[4][0] ? 'worried' : 'grin';
    nar.head.rotation.x += t > S[22][0] ? -0.05 : 0;
    // Kakashi: appears in a poof, looks at the copies, lifts his headband, goes pale
    const kin = t > S[6][0] + 0.25; kak.root.visible = kin; kak.pose(); kak.root.position.set(3.6, 0, 1.6); kak.root.rotation.y = Math.PI - 0.25 * (t < S[7][0]);
    const lift = sstep(S[7][0] + 0.5, S[7][0] + 1.3, t), lh = bump(S[7][0] + 0.2, S[7][0] + 0.7, S[7][0] + 1.6, t); kak.lift(lift); kak.armR.rotation.x = -2.75 * lh; kak.armR.rotation.z = -0.45 * lh;
    kak.sglow.material.opacity = 0.9 * bump(S[7][0] + 1.5, S[7][0] + 1.8, S[7][0] + 2.6, t);
    kak.head.rotation.y = 0.85 * bump(S[27][0] - 0.2, S[27][0] + 0.3, S[29][0], t); kak.pale(sstep(S[26][0] + 0.2, S[26][0] + 1.4, t));
    kak.expr = t > S[26][0] ? 'shock' : t > S[7][0] + 1.4 ? 'angry' : 'neutral';
    // LoopKid in the tree, on the phone
    lk.pose(); lk.body.rotation.x = 0; lk.legL.rotation.x = lk.legR.rotation.x = -1.45; lk.legL.rotation.z = 0.12; lk.legR.rotation.z = -0.12;
    lk.armL.rotation.x = -1.9; lk.armL.rotation.z = 0.59; lkPhone.position.copy(wpos(lk.armL, 0, -1.8, 0.35)); lkPhone.lookAt(wpos(lk.headSlot, 0, 0.7, 0));
    const wsp = t > S[19][0]; if (wsp) { lk.body.rotation.x = 0.14; lk.head.rotation.x = 0.16; }
    lk.head.rotation.y = 0.25 * Math.sin(t * 0.9) * (t < S[18][0] ? 1 : 0.2); lkMouth.visible = talking(t, 13) || talking(t, 14) || talking(t, 20); lkMouth.scale.set(0.17, 0.05 + 0.1 * Math.abs(Math.sin(t * 14)), 1);
  };
  const tick2 = (t, cam) => { tick(t, cam); if (globalThis.DBG) { const P = (o, x=0,y=0,z=0) => wpos(o,x,y,z).toArray().map((v) => v.toFixed(2)).join(','); console.warn('DBG t', t.toFixed(2), 'phone', P(phone), 'head', P(nar.headSlot,0,0.7,0), 'kidHandL', P(fr[3].kid.armL,0,-1.8,0), 'kidHandR', P(fr[3].kid.armR,0,-1.8,0), 'kidHead', P(fr[3].kid.headSlot,0,0.7,0), 'narHandR', P(nar.armR,0,-1.8,0), 'narHandL', P(nar.armL,0,-1.8,0)); } };
  return { scene, tick: tick2, nar, kak, lk, fr, phone, F };
}

// ---------- shots ----------
const shot = (i, f) => [B(i), i + 1 < S.length ? B(i + 1) : DURATION, () => { const Wd = world(f.world || {}); const c = camera(f.fov || 45); return { scene: Wd.scene, cam: c, always: true, filter: f.filter, update(lt, t) { f.cam(c, lt, t, Wd); Wd.tick(t, c); f.cam(c, lt, t, Wd); if (globalThis.DBG) { const P = (o, x=0,y=0,z=0) => wpos(o,x,y,z).toArray().map((v) => v.toFixed(2)).join(','); console.warn('DBG', t.toFixed(2), 'cam', c.position.toArray().map((v)=>v.toFixed(2)).join(','), 'lkHead', P(Wd.lk.headSlot,0,0.7,0), 'kak', P(Wd.kak.headSlot,0,0.7,0), 'phone', P(Wd.phone), 'narHead', P(Wd.nar.headSlot,0,0.7,0)); } if (f.shake) shake(c, f.shake(lt, t), t); }, overlay: f.overlay }; }];
const NH = (y = 4.7) => v3(0, y, 0); // Naruto's head
const KH = v3(3.6, 5.15, 1.6); // Kakashi's head
const LKH = () => PERCH.clone().add(v3(0, 4.3, 0));
const sharinganView = (g, lt) => { vign(g, 0.85, '120,0,0'); g.strokeStyle = 'rgba(200,0,0,0.35)'; g.lineWidth = 14; g.beginPath(); g.arc(W / 2, H / 2, H * 0.46, 0, 7); g.stroke(); };

export const SHOTS = [
  // 0: In this Town...
  shot(0, { fov: 50, cam: (c, lt) => camMove(c, ease(lt / 1.6), [0, 55, 88], [0, 36, 56], [0, 0, -6], [0, 2, -4]), overlay: (g, lt) => fill(g, '#000', 1 - lt / 0.5) }),
  // 1: Naruto sent a thousand shadow clones into the forest to find a missing kid named LoopKid
  shot(1, { fov: 44, cam: (c, lt) => { const u = ease(clamp((lt - 1.2) / 4.4)); camMove(c, u, [0.6, 4.9, 8.5], [0, 32, 44], [0, 4.4, 0], [0, 2, -8]); } }),
  // 2: thirty minutes later, all thousand clones returned
  shot(2, { fov: 42, cam: (c, lt) => camMove(c, ease(lt / 3.9), [2.6, 3.2, 7.5], [2.2, 3.6, 5.5], [-1, 3.4, -40], [-1, 3.6, -30]) }),
  // 3: every single one was carrying a LoopKid
  shot(3, { fov: 48, cam: (c, lt) => camMove(c, ease(lt / 3.4), [-3.8, 6.4, -1.5], [3.4, 6.4, -1.7], [-2.4, 5.2, -7.5], [2.2, 5.2, -7.5]) }),
  // 4: Naruto immediately called Kakashi
  shot(4, { fov: 40, cam: (c, lt) => camMove(c, ease(lt / 2.6), [1.6, 5.0, 6.2], [1.1, 4.9, 5.2], [0, 4.5, 0], [0, 4.6, 0]) }),
  // 5: "Sensei..."
  shot(5, { fov: 34, cam: (c, lt) => camMove(c, ease(lt / 1.0), [-0.8, 4.85, 3.6], [-0.7, 4.85, 3.3], [0, 4.7, 0], [0, 4.7, 0]) }),
  // 6: "we have a problem."
  shot(6, { fov: 42, cam: (c, lt) => camMove(c, ease(lt / 1.6), [1.9, 5.0, 10.5], [1.8, 5.0, 9.6], [1.8, 4.6, 0.8], [1.8, 4.7, 0.8]) }),
  // 7: Kakashi lifted his headband and activated his Sharingan
  shot(7, { fov: 34, cam: (c, lt) => { const u = ease(lt / 3.9); camAt(c, v3(3.6 + lerp(0.5, 0.15, u), 5.3, 1.6 - lerp(3.8, 2.6, u)), KH.clone().add(v3(lerp(0, 0.08, u), 0.05, 0))); } }),
  // 8: all thousand kids had identical chakra
  shot(8, { fov: 50, world: { chakra: true }, cam: (c, lt) => camMove(c, ease(lt / 2.9), [3.2, 5.6, 0.4], [2.8, 6.0, -0.6], [-1, 2.8, -24], [0, 2.8, -26]), overlay: sharinganView }),
  // 9: identical memories
  shot(9, { fov: 48, world: { bubbles: true }, cam: (c, lt) => camMove(c, ease(lt / 2.0), [2.2, 8.4, 3.0], [1.8, 8.8, 2.0], [0, 5, -14], [0, 5.2, -16]), overlay: (g) => vign(g, 0.55, '120,0,0') }),
  // 10: even identical scars
  shot(10, { fov: 38, cam: (c, lt) => { const u = ease(lt / 2.9); const x = lerp(-2.65, 2.65, u); camAt(c, v3(x * 0.92, 4.5, -2.6), v3(x, 4.4, -6.3)); } }),
  // 11: then Naruto's phone started ringing
  shot(11, { fov: 38, shake: () => 0.0, cam: (c, lt) => camMove(c, ease(lt / 2.8), [-0.8, 4.9, 5.6], [-0.6, 4.8, 4.7], [0.3, 4.2, 0.3], [0.3, 4.3, 0.3]) }),
  // 12: it was LoopKid
  shot(12, { fov: 26, cam: (c, lt, t, Wd) => { const p = wpos(Wd.phone); camAt(c, v3(1.8, 5.9, -1.2).lerp(p, 0.3 * ease(lt / 1.5)), p); } }),
  // 13: "Where are you guys?"
  shot(13, { fov: 34, world: { army: false }, cam: (c, lt) => { const h = LKH(); camAt(c, h.clone().add(v3(-1.4 - lt * 0.1, 0.2, 3.0)), h); } }),
  // 14: "I've been hiding in this tree for three hours."
  shot(14, { fov: 44, world: { army: false }, cam: (c, lt) => { const h = LKH(); const u = ease(lt / 3.0); camAt(c, h.clone().add(v3(lerp(-2.2, -9, u), lerp(0, -3, u), lerp(4.2, 17, u))), h.clone().add(v3(0, lerp(0, -2.5, u), 0))); } }),
  // 15: Naruto's smile disappeared
  shot(15, { fov: 32, cam: (c, lt) => camMove(c, ease(lt / 2.3), [-0.9, 4.85, 3.8], [-0.7, 4.8, 3.1], [0, 4.7, 0], [0, 4.7, 0]) }),
  // 16: "LoopKid, listen carefully."
  shot(16, { fov: 38, cam: (c, lt) => camMove(c, ease(lt / 2.4), [-1.4, 4.9, 4.6], [-1.1, 4.9, 4.0], [0, 4.6, 0], [0, 4.6, 0]) }),
  // 17: "What are you hiding from?"
  shot(17, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 2.2), [0, 3.6, 13], [0, 3.9, 10.5], [0, 4.2, -6], [0, 4.4, -6]) }),
  // 18: there was a long silence
  shot(18, { fov: 36, world: { army: false }, cam: (c, lt) => { const h = LKH(); const u = ease(lt / 2.8); camAt(c, h.clone().add(v3(lerp(-3.4, -1.9, u), 0.3, lerp(5.2, 3.2, u))), h); }, overlay: (g) => vign(g, 0.45) }),
  // 19: then LoopKid whispered...
  shot(19, { fov: 40, world: { army: false }, cam: (c, lt) => { const h = LKH(); camAt(c, h.clone().add(v3(-3.4 - lt * 0.05, 0.8, 6.5 - lt * 0.2)), h); }, overlay: (g) => vign(g, 0.5) }),
  // 20: "Something that copies whatever it sees."
  shot(20, { fov: 32, world: { army: false }, cam: (c, lt) => { const h = LKH(); camAt(c, h.clone().add(v3(-2.6, 0.5, 5.2 - lt * 0.2)), h.clone().add(v3(0, -0.1, 0))); }, overlay: (g) => vign(g, 0.6) }),
  // 21: Naruto slowly turned around
  shot(21, { fov: 38, cam: (c, lt) => { const u = ease(lt / 2.9); camAt(c, v3(lerp(-3.0, -2.3, u), 5.2, lerp(5.6, 4.5, u)), NH(4.5)); } }),
  // 22: all thousand LoopKids were staring directly at him
  shot(22, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 3.9), [1.3, 6.2, 4.2], [0.9, 5.9, 2.6], [0, 3.6, -14], [0, 3.8, -12]), overlay: (g) => vign(g, 0.45) }),
  // 23: one of them raised its hands
  shot(23, { fov: 38, cam: (c, lt) => camMove(c, ease(lt / 2.4), [0.6, 5.0, -2.2], [0.45, 4.9, -2.7], [0, 3.7, -6.2], [0, 3.8, -6.2]), overlay: (g) => vign(g, 0.45) }),
  // 24: then another
  shot(24, { fov: 38, cam: (c, lt) => { const f = FRONT[4]; camAt(c, v3(f.x * 0.42 + 0.4, 4.9, f.z * 0.42), v3(f.x * 0.96, 3.7, f.z * 0.96)); }, overlay: (g) => vign(g, 0.45) }),
  // 25: then all thousand of them formed the exact same hand sign
  shot(25, { fov: 46, cam: (c, lt) => camMove(c, ease(lt / 4.4), [1.2, 6.0, 5.0], [0.5, 28, 24], [0, 3.5, -12], [0, 1.5, -22]), overlay: (g) => vign(g, 0.4) }),
  // 26: Kakashi's face went pale
  shot(26, { fov: 32, cam: (c, lt) => camMove(c, ease(lt / 2.2), [3.5, 5.3, -1.7], [3.55, 5.25, -1.1], KH.toArray(), KH.toArray()), overlay: (g) => vign(g, 0.4) }),
  // 27: "Naruto..."
  shot(27, { fov: 36, cam: (c, lt) => camMove(c, ease(lt / 1.1), [4.3, 5.3, -1.8], [4.2, 5.3, -1.5], [3.45, 5.15, 1.6], [3.45, 5.15, 1.6]), overlay: (g) => vign(g, 0.4) }),
  // 28: "how many clones did you teach them to make?"
  shot(28, { fov: 42, cam: (c, lt) => camMove(c, ease(lt / 2.9), [1.8, 6.8, -10.0], [1.8, 6.6, -9.0], [1.8, 4.8, 0.8], [1.8, 4.9, 0.8]), overlay: (g) => vign(g, 0.45) }),
  // 29: "Shadow Clone Jutsu." then the screen cuts to black
  shot(29, { fov: 36, shake: (lt, t) => (t > S[29][1] && t < CUT ? 0.25 : 0), cam: (c, lt) => camMove(c, ease(lt / 1.7), [0.6, 3.6, -2.4], [0.3, 3.7, -3.0], [0, 4.1, -6.5], [0, 4.2, -6.5]),
    overlay: (g, lt, t) => { vign(g, 0.5); fill(g, '#000', t >= CUT ? 1 : 0); } }),
];
