import * as THREE from 'three';
import { openingJar } from './opening_jar.js';
import { U, LOW } from './shared.js';
import { createCore, updateEnv } from './env.js';
import { buildSea } from './sea.js';
import { buildPlatforms, beadMaterial, beadPoints, FLARE } from './platform.js';
import { buildMicro } from './micro.js';
import { buildOverlays } from './overlays.js';
import { buildCamera } from './camera.js';
import { createRooms } from './rooms.js';
import { initUI, S, RM } from './ui.js';
import { buildReel } from './reel.js';
import { createReadingProgression } from './reading_progression.js';
import { setRoute } from './narration.js';
import { FLOW_SRC } from './flows.js';
import { initSoundscape } from './soundscape.js';
import { griegKeys, griegG } from './grieg.js';
let griegKeysCache = null;
import { initVoice } from './voice.js';
import { R6 } from './room06.js';
import { initLightPool, syncLightPool } from './lightpool.js';
import { land } from './rooms_land.js';
import { SEQ, seqAt } from './subtitles.js';
import { V, rnd, TAU, clamp, lerp, sstep } from './util.js';

const canvas = document.getElementById('scene');
let core;
try { core = createCore(canvas); }
catch (e) { document.body.classList.add('nogl'); console.error('WebGL unavailable', e); throw e; }
const { scene, camera, composer, renderer } = core;

const sea = buildSea(scene);
const updateOpeningJar = openingJar(scene, camera);
initLightPool(scene);
const before = new Set(scene.children);
const P = buildPlatforms(scene);
const micro = buildMicro(scene);
const ov = buildOverlays(scene, P);
const route = buildCamera(P);
const journeyObjs = scene.children.filter(c => !before.has(c) && c !== micro.group);
const rooms = createRooms(scene, core, P, sea);
if (new URLSearchParams(location.search).has('pitch')) setRoute('pitch');
const GRIEG_MODE = new URLSearchParams(location.search).has('grieg'); if (GRIEG_MODE) setRoute('grieg');
const reel = buildReel({ route, rooms });
const ui = initUI({ reel });
const readingProgression = createReadingProgression(reel);
const voice = initVoice();

const shoreGain = { value: 0 }, shoreList = [];
for (let c = 0; c < 8; c++) {
  const cx = rnd(-650, 650), cz = -760 - rnd(0, 120), n = 18 + (rnd() * 50 | 0), spread = rnd(14, 40);
  for (let i = 0; i < n; i++) { const k = rnd(.45, 1); shoreList.push({ p: [cx + (rnd() + rnd() + rnd() - 1.5) * spread * 2, rnd(1, 34), cz + rnd(-30, 30)], s: rnd(3, 7), c: [1 * k, (.7 + rnd() * .2) * k, .4 * k] }); }
}
const shore = beadPoints(shoreList, beadMaterial({ base: 1.3, gain: shoreGain, fogD: { value: .0004 } })); scene.add(shore);

const gold = new THREE.Color(.69, .5, .24).multiplyScalar(2.2);
const clock = new THREE.Group(); clock.position.set(0, 80, 0);
clock.add(new THREE.Mesh(new THREE.TorusGeometry(14, .14, 8, 96), new THREE.MeshBasicMaterial({ color: gold, toneMapped: false })));
const hand = new THREE.Mesh(new THREE.BoxGeometry(.16, 11, .1), new THREE.MeshBasicMaterial({ color: gold, toneMapped: false })); hand.geometry.translate(0, 5.5, 0); clock.add(hand);
clock.visible = false; scene.add(clock);
const frame = new THREE.Group(); {
  const pts = [], R = 52, y0 = -54, y1 = 82;
  for (const y of [y0, 0, 60, y1]) for (let i = 0; i < 96; i++) { const a = i / 96 * TAU, b = (i + 1) / 96 * TAU; pts.push(V(Math.cos(a) * R, y, Math.sin(a) * R * .85), V(Math.cos(b) * R, y, Math.sin(b) * R * .85)); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pts.push(V(Math.cos(a) * R, y0, Math.sin(a) * R * .85), V(Math.cos(a) * R, y1, Math.sin(a) * R * .85)); }
  const mat = new THREE.LineBasicMaterial({ color: gold, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mat); lines.frustumCulled = false; frame.add(lines); frame.userData.mat = mat;
}
frame.visible = false; scene.add(frame);

const labDC = document.getElementById('lab-dc'), labFish = document.getElementById('lab-fish');
const _v = new THREE.Vector3(), tmpSun = new THREE.Vector3();
function place(el, world, k) {
  _v.copy(world).project(camera);
  const vis = k > .02 && _v.z < 1 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1;
  el.style.opacity = vis ? k : 0;
  if (vis) el.style.transform = `translate(${(_v.x * .5 + .5) * innerWidth}px,${(-_v.y * .5 + .5) * innerHeight}px) translate(-50%,-50%)`;
}

const LIVING = { flows: .4, eco: 0 };
const MANUAL = new URLSearchParams(location.search).has('manual');
const nodeLamp = () => { const N = P.labels && P.labels.node; if (!N) return 1; const d = Math.hypot(camera.position.x - N.x, camera.position.y - (N.y - 12), camera.position.z - N.z); return .1 + .9 * sstep(10, 16, d); };
const soundscape = initSoundscape(); addEventListener('soundtoggle', e => { if (e.detail) soundscape.start(); else if (soundscape.on) soundscape.toggle(); });
const subsEl = document.getElementById('subs'); const NOBURN = new URLSearchParams(location.search).get('subburn') === '0';
let gS = 0, last0 = performance.now(), last = performance.now(), t = 0, spS = S.force !== null ? S.force : S.sp, algo = 0, eco = 0, heat = 0, acc = 0, nFrames = 0, prs = core.PR;
function loop(now) { tick(now); if (!MANUAL) requestAnimationFrame(loop); }
function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; t += RM ? dt * .25 : dt;
  if (!MANUAL) perf((now - last0) / 1000), last0 = now;
  U.time.value = t;
  const tgt = S.force !== null ? S.force : S.sp;
  spS += (tgt - spS) * (S.force !== null ? 1 : 1 - Math.exp(-dt * 2.4));
  S.side += (S.sideT - S.side) * (1 - Math.exp(-dt * 2.5));
  algo = LIVING.flows; U.algo.value = algo;
  eco = LIVING.eco; U.eco.value = eco;
  U.heat.value = heat = 0;

  rooms.update(dt, t);
  let r, cue = null, jsp = spS, envO;
  const instant = MANUAL || S.force !== null || S.gForce !== null;
  if (camera.view && camera.view.enabled) camera.clearViewOffset();
  if (rooms.active) {
    rooms.applyCamera(camera, dt); r = { micro: rooms.env && rooms.env.micro ? 1 : 0, flash: 0 };
    const rv = rooms.env;
    envO = { sp: rv.sp, camY: rv.isolated ? 50 : camera.position.y, micro: r.micro, dt, room: rv.isolated ? 1 : 0, instant, sea: rv.sea ?? 1 };
  } else if (S.force !== null) {
    r = route.apply(camera, spS, t, dt);
    envO = { sp: spS, camY: camera.position.y, micro: r.micro, dt, room: 0, instant, sea: 1 };
    const i = seqAt(spS, ui.shownSeq); cue = i < 0 ? { key: '' } : { key: 'seq:' + SEQ[i].id, seq: SEQ[i].id };
  } else {
    const gT = S.gForce !== null ? S.gForce : S.g;
    const proposedG = instant ? gT : gS + (gT - gS) * (1 - Math.exp(-dt * 2.4));
    gS = readingProgression.advance(gS, proposedG, gT, now, { disabled: instant || GRIEG_MODE, active: !document.hidden && S.mode === 'cinematic', seekRevision: S.seekRevision });
    const R = reel.at(gS, t);
    const converted = R.rooms.has(13) || (R.jsp >= 2.6 && (R.worlds.has('sea')));
    if (converted && !R.rooms.has(13)) R.rooms.set(13, 1);
    P.A.root.visible = !converted;
    rooms.drive(R.rooms, t);
    camera.position.copy(R.cam.pos); camera.quaternion.copy(R.cam.quat);
    const fov = instant ? R.cam.fov : camera.fov + (R.cam.fov - camera.fov) * clamp(dt * 6, 0, 1);
    if (Math.abs(camera.fov - fov) > .005) { camera.fov = fov; camera.updateProjectionMatrix(); }
    r = { micro: R.micro, flash: R.fade };
    jsp = R.jsp;
    const journey = R.worlds.has('sea') || R.worlds.has('micro');
    for (const o of journeyObjs) o.visible = journey;
    P.A.root.visible = journey && !converted;
    envO = { sp: R.envSp, sp2: R.sp2, w2: R.w2, camY: R.room ? 50 : camera.position.y, micro: R.micro, dt, room: R.room, instant, sea: R.sea, snap: R.snap, lamp: (R.lamp ?? 1) * nodeLamp() };
    cue = reel.cueOf(R, ui.shownSeq);
    if (!MANUAL && nFrames % 30 === 0) reel.prepareAround(gS, core, camera);
    S.reelInfo = R;
  }
  camera.updateMatrixWorld();
  core.updatePx();
  updateEnv(core, envO);
  core.grade.uniforms.fade.value = 1 - Math.max(r.flash, rooms.fade);
  let gl = 0;
  if (!rooms.active && !(S.reelInfo && S.reelInfo.primary.room)) {
    const cutInDist = Math.abs(jsp - 5.72), cutOutDist = Math.abs(jsp - 6.10);
    if (cutInDist < .14) gl = Math.max(gl, (1 - cutInDist / .14) * .35);
    if (cutOutDist < .14) gl = Math.max(gl, (1 - cutOutDist / .14) * .35);
  } else if ((S.reelInfo && S.reelInfo.primary.room === 4) && S.reelInfo.rp > .54 && S.reelInfo.rp < .68) {
    gl = (1 - Math.abs(S.reelInfo.rp - .61) / .07) * .24;
  } else if (S.reelInfo && S.reelInfo.primary.room === 13 && S.reelInfo.rp > .82) {
    const r13 = S.reelInfo.rp; gl = Math.max(1 - Math.abs(r13 - .85) / .025, 1 - Math.abs(r13 - .92) / .02, 0) * .3;
  }
  U.glitch.value = gl * (.7 + U.audio.value * .6);
  core.grade.uniforms.glitch.value = MANUAL || S.force !== null ? 0 : U.glitch.value;
  {
    const sd = U.sunDir.value; tmpSun.copy(camera.position).addScaledVector(sd, 3000).project(camera);
    core.grade.uniforms.uSun.value.set(tmpSun.x * .5 + .5, tmpSun.y * .5 + .5);
    const jarK = S.reelInfo && S.reelInfo.primary && S.reelInfo.primary.key === 'R1' ? sstep(.40, .465, S.reelInfo.rp) : 1;
    core.grade.uniforms.uShaft.value = jarK * (tmpSun.z < 1 ? 1 : 0) * (1 - U.uw.value) * (1 - U.micro.value) * (1 - U.room.value) * clamp(sd.y * 5 + .5, 0, 1) * .16;
  }

  const rem = sstep(1.7, 2.55, jsp) * (1 - sstep(2.9, 3.3, jsp));
  const comp = sstep(2.9, 3.4, jsp);
  P.update(t, rem, comp, heat);
  P.node.visible = false;
  sea.update(camera, t);
  micro.update(t); micro.group.visible = r.micro > 0;
  ov.update(t, algo, eco, jsp);

  shoreGain.value = Math.pow(clamp(1 - U.light.value, 0, 1), 1.4) * 1.5 * sstep(.2, 1.1, jsp) * (1 - sstep(1.6, 2.3, jsp));
  shore.visible = shoreGain.value > .01;
  const kc = sstep(6.4, 7.0, jsp) * (1 - sstep(7.7, 8.2, jsp)), kf = sstep(5.9, 6.5, jsp) * (1 - sstep(7.0, 7.6, jsp));
  clock.visible = kc > .01; if (clock.visible) { clock.lookAt(camera.position); clock.scale.setScalar(.6 + .4 * kc); hand.rotation.z = -t * .8; hand.material.color.copy(gold).multiplyScalar(kc); clock.children[0].material.color.copy(gold).multiplyScalar(kc); }
  frame.visible = kf > .01; frame.userData.mat.opacity = kf * .5;

  place(labDC, P.labels.capsule, sstep(3.2, 3.6, jsp) * (1 - sstep(3.7, 3.85, jsp)));
  place(labFish, P.labels.node, sstep(4.2, 4.5, jsp) * (1 - sstep(4.9, 5.2, jsp)));

  if (GRIEG_MODE && !MANUAL && soundscape.on && soundscape.music && !soundscape.music.paused) S.gForce = griegG(griegKeysCache || (griegKeysCache = griegKeys(reel.segs)), soundscape.music.currentTime); else if (GRIEG_MODE && !MANUAL && S.gForce !== null && soundscape.music && soundscape.music.ended) S.gForce = null;
  syncLightPool();
  voice.frame();
  { const on = window.__subK ?? (subsEl && subsEl.querySelector('p.on') && !document.body.classList.contains('clean') ? 1 : 0), gu = core.grade.uniforms.uSub;
    gu.value = NOBURN ? 0 : MANUAL ? on : gu.value + (on - gu.value) * Math.min(1, dt * 2.2); }
  { const R = S.reelInfo, mod = R && R.primary.room ? rooms.mods[R.primary.room] : null, snd = mod && mod.sound ? mod.sound(R.rp ?? 0, U.time.value) : null;
    const src = snd && snd.sources ? (snd.sources.find(s => s.kind === 'racks') || snd.sources[0]) : null;
    if (src && src.at) FLOW_SRC.value.copy(src.at); else FLOW_SRC.value.copy(camera.position);
    soundscape.frame({ snd, world: R && R.primary ? R.primary.world : 'sea', uw: U.uw.value, src: src && src.at ? src.at : null, cam: camera }, dt); }
  { const k = S.reelInfo && S.reelInfo.primary ? S.reelInfo.primary.key : '', on = k === 'J0' || k === 'R6' ? 1 : 0; FLARE.value = MANUAL ? on : FLARE.value + (on - FLARE.value) * Math.min(1, dt * 1.2); }
  ui.frame(U.uw.value, jsp, cue);
  updateOpeningJar(S.reelInfo);

  acc += dt; nFrames++;
  if (!MANUAL && nFrames >= 90) { const avg = acc / nFrames; acc = 0; nFrames = 0; if (avg > .034 && prs > .96) { prs = Math.max(.95, prs * .9); renderer.setPixelRatio(prs); composer.setPixelRatio(prs); core.resize(); } else if (avg < .017 && prs < core.PR - .01) { prs = Math.min(core.PR, prs * 1.08); renderer.setPixelRatio(prs); composer.setPixelRatio(prs); core.resize(); } }
  composer.render();
}
const perfEl = document.getElementById('perf'), bootEl = document.getElementById('boot');
let gpuName = '';
try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); gpuName = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { }
renderer.debug.onShaderError = (gl, program) => { const logs = (gl.getAttachedShaders(program) || []).map(s => gl.getShaderInfoLog(s)).filter(Boolean).join(' | ');
  const msg = 'SHADER-FEIL ' + (gl.getProgramInfoLog(program) || '').slice(0, 240) + ' ' + logs.slice(0, 600); perfEl.textContent = msg; console.error(msg); };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); perfEl.textContent = 'Grafikkortet mistet kontakten med siden. Last siden på nytt.'; });
let fpsE = 30, fpsN = 0;
function perf(dt) { fpsE += (1 / Math.max(dt, .001) - fpsE) * .05; if (++fpsN % 20 === 0) perfEl.textContent = `${fpsE.toFixed(0)} bilder/s · ${renderer.getPixelRatio().toFixed(2)}× · ${gpuName.replace(/ANGLE \(|\)$/g, '').slice(0, 70)}`; }
async function start() {
  if (S.force === null && !rooms.active) for (const s of reel.segs) if (s.room) { rooms.ensure(s.room); await new Promise(r => setTimeout(r, 0)); }
  const hidden = []; scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  const prevTarget = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(composer.readBuffer);
    await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 60000))]);
  } catch (e) { console.warn('precompile', e); }
  try { const c2 = camera.clone(); c2.position.set(R6.x + 160, 50, R6.z + 160); c2.lookAt(R6.x, 0, R6.z); c2.updateMatrixWorld(); renderer.setRenderTarget(composer.readBuffer); renderer.render(scene, c2); } catch (e) { console.warn('warm room 06', e); }
  try { const culled = []; scene.traverse(o => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
    renderer.setRenderTarget(composer.readBuffer); renderer.render(scene, camera); for (const o of culled) o.frustumCulled = true; } catch (e) { console.warn('upload pass', e); }
  renderer.setRenderTarget(prevTarget);
  for (const o of hidden) o.visible = false;
  for (const m of Object.values(rooms.mods)) m.__warm = true;
  bootEl.classList.add('gone');
  requestAnimationFrame(loop);
}
if (MANUAL) {
  let fake = +(new URLSearchParams(location.search).get('t0') || performance.now()); window.__ccn_step = (n = 3, dtMs = 33) => { for (let i = 0; i < n; i++) { fake += dtMs; tick(fake); } return renderer.info.programs.length; };
  if (new URLSearchParams(location.search).has('film')) { (async () => { for (const s of reel.segs) if (s.room) rooms.ensure(s.room); const parts = [micro.group, land(scene).root, ...Object.values(rooms.mods).map(m => m.group)], was = parts.map(g => g.visible); parts.forEach(g => g.visible = true); try { await renderer.compileAsync(scene, camera); } catch (e) { } parts.forEach((g, i) => g.visible = was[i]); window.__ccn_ready = true; bootEl.classList.add('gone'); })(); }
  else bootEl.classList.add('gone');
} else start();
window.__ccn = { S, U, scene, camera, P, core, rooms, ui, reel, soundscape, get sp() { return spS; } };
document.body.classList.add('ready');
