// The construction sequence (1 Dec 2026, Ingrid's brief): how the proposal would turn platform A into a platform-mounted modular data centre
// with a separate marine heat exchanger. ILLUSTRATIVE: no step here is an engineering design, and nothing is assessed or approved.
//   rp .00-.08  1 the existing installation
//   rp .08-.22  2 obsolete equipment removed: the derrick, then the process block (with the upper deck), lifted onto a heavy-lift vessel
//   rp .22-.36  3 the vessel leaves; inspection of the structure (a scan ring down the jacket, an ROV on the leg, inspection points)
//   rp .36-.44  4 the vessel returns with four modules (three for servers, one for power and cooling)
//   rp .44-.60  5 the crane lifts the modules onto the deck where the process block stood
//   rp .60-.66  6 secured (set down the last half metre, the fastenings light up)
//   rp .66-.76  7 power cables, fibre and the closed cooling loop are laid; the loop runs down the leg to the heat exchanger on the seabed
//   rp .76-.84  8 the camera enters the middle module through its doors
//   rp .84-.93  9 inside: the racks, then the computational world (roots, old cables and golden and cyan threads grow out of the racks; endless rows)
//   rp .93-1.0 10 the camera follows the cooling loop out and down the leg toward the heat exchanger (step 11 is the journey that follows)
// It stands where platform A stands (origin), built from the same jacket and topside (platform.js, tagged parts), and replaces A in the film from
// here on (main.js hides A). No point lights are added (a new light makes every material recompile: a stall).
import * as THREE from 'three';
import { U, seabedHeight, FLOOR } from './shared.js';
import { V, lerp, clamp, TAU } from './util.js';
import { beadMaterial, beadPoints, half, hz, DECK_Y } from './platform.js';
import { seg, arc, makeVessel, bar, pipe, windowBlock, deckPlate } from './roomkit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flowLine, flowCurve } from './flows.js';
import { rootBundle, laidCables, tube, mats } from './hagen_roots.js';
import { rackDoorMat, floorTileMat, trayMat } from './racks.js';
import { pooled } from './lightpool.js';

const Y0 = 24.25;                                         // top of the main deck (platform.js)
const MODS = [                                            // where the modules stand (platform-local), and where they ride on the vessel (vessel-local)
  { x: 5.5, z: -10.6, L: 12.2, kind: 'it', slot: [-14, -7] },
  { x: 5.5, z: -6.8, L: 12.2, kind: 'it', slot: [-14, 7], inside: true },
  { x: 5.5, z: -3.0, L: 12.2, kind: 'it', slot: [6, -7] },
  { x: 15.0, z: -6.8, L: 6.1, kind: 'cool', slot: [6, 7], rot: Math.PI / 2 },
];
const VZ = -46;                                           // the vessel's berth: alongside, south of the platform
const CRANE = V(8, 6.6, 13);                              // the vessel crane's pedestal (vessel-local)

// corrugated steel (the walls of the modules): a normal map of vertical ribs
function ribNormal() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 64; c.height = 4; const x = c.getContext('2d'), im = x.createImageData(64, 4);
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, nx = Math.cos(a) * .55; for (let j = 0; j < 4; j++) { const k = (j * 64 + i) * 4; im.data[k] = (nx * .5 + .5) * 255; im.data[k + 1] = 128; im.data[k + 2] = 255 * Math.sqrt(1 - nx * nx); im.data[k + 3] = 255; } }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// the LED faces of the servers: a grid of small lights that blink at their own pace; the sound makes them brighter
const ledMat = new THREE.ShaderMaterial({
  uniforms: { time: U.time, audio: U.audio, uGain: { value: 1 } },
  vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float time,audio,uGain;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 g=vUv*vec2(9.,72.);vec2 c=fract(g)-.5,id=floor(g);float r=h(id);
    float on=step(.55,fract(time*(.3+r*1.7)+r*9.));float dot1=smoothstep(.16,.05,length(c*vec2(1.,1.8)));
    vec3 col=mix(vec3(.25,.85,1.),vec3(1.,.62,.25),step(.82,r));
    float slot=step(.06,fract(vUv.y*20.))*.04;
    gl_FragColor=vec4(vec3(.012,.014,.016)+slot+col*dot1*on*(.9+audio*1.6)*uGain*2.2,1.);}`,
});

export function buildConstruction(scene, P) {
  const A = P.assets, group = new THREE.Group(); group.visible = false; scene.add(group);
  const tmp = V(), dm = new THREE.Object3D();
  // offshore modules are painted light grey (2 Dec, after the platform references); the corrugation stays in the normal map
  const steelDark = new THREE.MeshStandardMaterial({ color: new THREE.Color(.5, .52, .52), roughness: .62, metalness: .35, normalMap: ribNormal(), normalScale: new THREE.Vector2(.9, .9) });
  if (steelDark.normalMap) steelDark.normalMap.repeat.set(30, 1);
  const frameMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.2, .21, .2), roughness: .5, metalness: .7 });
  const inner = new THREE.MeshStandardMaterial({ color: new THREE.Color(.05, .055, .06), roughness: .7, metalness: .3 });
  const pipeBlue = new THREE.MeshStandardMaterial({ color: new THREE.Color(.16, .3, .38), roughness: .45, metalness: .5 });
  const pipeWarm = new THREE.MeshStandardMaterial({ color: new THREE.Color(.42, .24, .12), roughness: .45, metalness: .5 });

  /* ---------- 1 the installation: the same jacket and the topside hull; the derrick and the process block are separate, so they can leave ---------- */
  const jacket = new THREE.Mesh(A.jGeo, A.steel); group.add(jacket);
  const top = new THREE.Group(); group.add(top);
  top.add(new THREE.Mesh(A.tGeoBase, A.steel));
  top.add(beadPoints(A.lights.list, A.lightMat), beadPoints(A.lights.nav, A.navMat));
  const derrick = new THREE.Group(); derrick.add(new THREE.Mesh(A.tGeoDerrick, A.steel)); group.add(derrick);
  const process = new THREE.Group(); process.add(new THREE.Mesh(A.tGeoProcess, A.steel)); group.add(process);
  const OLD = [{ o: derrick, base: V(9, Y0, -7), h: 40, slot: V(-16, 6.6, -4) }, { o: process, base: V(1, Y0, -4), h: 9, slot: V(16, 6.6, 0) }];

  /* ---------- the vessel and its crane ---------- */
  const vessel = makeVessel(); vessel.position.set(-320, 0, VZ); group.add(vessel);
  // the main crane (3 Dec): an offshore pedestal crane in crane yellow; a slewing house with the operator's cab and an A-frame turns toward
  // the load, a tapered lattice boom (four chords, lacing on all four faces), a luffing wire from the A-frame to the boom tip, a hoist block
  const craneMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.75, .5, .04), roughness: .5, metalness: .35 });
  const craneWhite = new THREE.MeshStandardMaterial({ color: new THREE.Color(.62, .63, .6), roughness: .5, metalness: .15 });
  const glass = new THREE.MeshStandardMaterial({ color: new THREE.Color(.05, .08, .1), roughness: .15, metalness: .6 });
  const wireMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.08, .08, .08), roughness: .5, metalness: .6 });
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.1, 7, 20), craneMat); pedestal.position.copy(CRANE).add(V(0, 3.5, 0)); vessel.add(pedestal);
  const slewRing = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, .5, 24), wireMat); slewRing.position.copy(CRANE).add(V(0, 7.05, 0)); vessel.add(slewRing);
  const house = new THREE.Group(); group.add(house);         // local: +x toward the load
  { const hg = [new THREE.BoxGeometry(6.5, 3.4, 4.6).translate(-1.6, 1.9, 0), new THREE.BoxGeometry(3.2, .4, 4.8).translate(-3.2, 3.8, 0)]; house.add(new THREE.Mesh(mergeGeometries(hg), craneWhite));
    house.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.3, 1.8).translate(1.4, 2.2, -3.1), craneMat));
    house.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 1.82).translate(1.9, 2.6, -3.1), glass));
    const af = []; for (const s of [1, -1]) { af.push(bar(V(-3.8, 3.6, s * 1.9), V(-2.2, 11.5, s * .6), .45)); af.push(bar(V(.8, 3.6, s * 1.9), V(-2.2, 11.5, s * .6), .35)); }
    af.push(bar(V(-2.2, 11.5, -.8), V(-2.2, 11.5, .8), .5)); house.add(new THREE.Mesh(mergeGeometries(af.map(g => g.toNonIndexed())), craneMat)); }
  const boomGeo = (() => { const g = [], N = 16, s0 = .95, s1 = .42, sAt = y => s0 + (s1 - s0) * y, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [a, b] of C) g.push(bar(V(a * s0, 0, b * s0), V(a * s1, 1, b * s1), .2));
    for (let i = 0; i < N; i++) { const y0 = i / N, y1 = (i + 1) / N;
      for (let f = 0; f < 4; f++) { const [a0, b0] = C[f], [a1, b1] = C[(f + 1) % 4], k = i % 2; const p0 = V(a0 * sAt(y0), y0, b0 * sAt(y0)), p1 = V(a1 * sAt(y1), y1, b1 * sAt(y1));
        g.push(k ? bar(V(a1 * sAt(y0), y0, b1 * sAt(y0)), V(a0 * sAt(y1), y1, b0 * sAt(y1)), .08) : bar(p0, p1, .08)); } }
    g.push(new THREE.BoxGeometry(1.2, .06, 1.2).translate(0, 1, 0));
    return mergeGeometries(g.map(x => x.toNonIndexed())); })();
  const boom = new THREE.Mesh(boomGeo, craneMat); group.add(boom);
  const luff = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 1, 6).translate(0, .5, 0), wireMat); group.add(luff);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1, 6).translate(0, -.5, 0), wireMat); group.add(rope);
  const hook = new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(1.3, 1.5, .9).translate(0, .4, 0), new THREE.TorusGeometry(.4, .14, 8, 16, Math.PI * 1.4).rotateZ(-Math.PI * .2).translate(0, -.6, 0)].map(x => x.toNonIndexed())), craneMat); group.add(hook);
  const craneBase = V(), boomTip = V(), aTop = V(), up = V(0, 1, 0), q = new THREE.Quaternion();
  // a real crane: the boom has ONE length (44 m); it slews toward the load and luffs so that its tip stands over it, the hoist wire hangs
  // straight down from the tip. At rest (target null) the boom lies forward over the deck at 12 degrees.
  const LB = 44, rest = V();
  function aimCrane(target, w = 1) {                         // w: 0 = boom in its rest, 1 = tip over the target (blended in between)
    craneBase.copy(CRANE).add(V(0, 7, 0)); vessel.localToWorld(craneBase); group.worldToLocal(craneBase);
    const heel = V().copy(craneBase).add(V(0, 1.2, 0)), a = 12 * Math.PI / 180;
    rest.copy(heel).add(V(Math.cos(a) * LB, Math.sin(a) * LB, 0));
    if (target && w > 0) { const h = Math.hypot(target.x - heel.x, target.z - heel.z), hc = clamp(h, LB * Math.cos(1.43), LB * .97), k = hc / Math.max(h, 1e-3);
      boomTip.set(heel.x + (target.x - heel.x) * k, heel.y + Math.sqrt(LB * LB - hc * hc), heel.z + (target.z - heel.z) * k); boomTip.lerpVectors(rest, boomTip, w); }
    else boomTip.copy(rest);
    const d = V().subVectors(boomTip, heel).normalize(); boomTip.copy(heel).addScaledVector(d, LB);
    house.position.copy(craneBase).add(V(0, .3, 0)); house.rotation.set(0, Math.atan2(-d.z, d.x), 0);
    boom.position.copy(heel); boom.quaternion.copy(q.setFromUnitVectors(up, d)); boom.scale.set(1, LB, 1);
    aTop.set(-2.2, 11.5, 0).applyEuler(house.rotation).add(house.position); const wv = V().subVectors(boomTip, aTop);
    luff.position.copy(aTop); luff.quaternion.copy(q.setFromUnitVectors(up, wv.clone().normalize())); luff.scale.set(1, wv.length(), 1);
    const drop = target && w > 0 ? lerp(3.5, Math.max(3.5, boomTip.y - target.y - .8), w) : 3.5;   // the hook hangs straight under the tip
    hook.position.set(boomTip.x, boomTip.y - drop, boomTip.z); rope.position.copy(boomTip); rope.scale.set(1, Math.max(.1, drop - 1.15), 1);
  }  // sea-fastening on the vessel deck: low welded stoppers at the module corners (they stay when
  // the modules have been lifted off, as on a real cargo deck)
  { const sf = [], sfMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.32, .33, .3), roughness: .6, metalness: .5 });
    for (const m of MODS) { const hx = (m.rot ? 2.44 : m.L) / 2 + .2, hz2 = (m.rot ? m.L : 2.44) / 2 + .2, [sx, sz] = m.slot;
      for (const a of [-1, 1]) for (const b of [-1, 1]) { sf.push(new THREE.BoxGeometry(.9, .45, .25).translate(sx + a * (hx - .45), 6.82, sz + b * hz2)); sf.push(new THREE.BoxGeometry(.25, .45, .9).translate(sx + a * hx, 6.82, sz + b * (hz2 - .45))); }
    }
    vessel.add(new THREE.Mesh(mergeGeometries(sf.map(g => g.toNonIndexed())), sfMat)); }

  /* ---------- 3 inspection: a scan ring down the jacket, an ROV, inspection points ---------- */
  const ringPts = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, c = Math.cos(a), s = Math.sin(a); ringPts.push(V(Math.sign(c) * Math.pow(Math.abs(c), .25), 0, Math.sign(s) * Math.pow(Math.abs(s), .25) * .8)); }
  const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: new THREE.Color(.69, .5, .24).multiplyScalar(2.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.frustumCulled = false; group.add(ring);
  const JY = [FLOOR - 3, -36, -20, -7, 6, DECK_Y - 1.5], nodes = [];
  for (const y of JY) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) nodes.push({ p: [sx * half(y) * 1.04, y, sz * hz(y) * 1.04], s: .5, c: [.4, 1, .75] });
  const nodeBeads = beadPoints(nodes, beadMaterial({ base: 1.6, gain: { value: 0 } })); group.add(nodeBeads);
  const rov = new THREE.Group(); { const y = new THREE.MeshStandardMaterial({ color: new THREE.Color(.75, .55, .05), roughness: .5 }); rov.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 1.3), y)); rov.add(new THREE.Mesh(new THREE.BoxGeometry(1.9, .25, 1.4), frameMat).translateY(.68));
    rov.add(beadPoints([{ p: [.95, .1, .4], s: .6, c: [1, .95, .8] }, { p: [.95, .1, -.4], s: .6, c: [1, .95, .8] }], beadMaterial({ base: 2.2 })));
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 9, 20, 1, true).rotateZ(Math.PI / 2).translate(5.4, 0, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, .3, .28), transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); rov.add(cone); }
  group.add(rov);

  /* ---------- 4-6 the modules ---------- */
  const modules = MODS.map((m, i) => {
    const g = new THREE.Group(), W = 2.44, H = m.kind === 'it' ? 2.9 : 2.6, L = m.L;
    const wall = (w, h, d, x, y, z, mat = steelDark) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); g.add(o); return o; };
    wall(L, .3, W, 0, .15, 0, frameMat);                                                     // skid
    wall(L, .08, W, 0, H, 0, frameMat);                                                       // roof
    for (const s of [-1, 1]) wall(L, H - .3, .06, 0, .15 + (H - .3) / 2, s * (W / 2 - .03));   // long walls (corrugated)
    wall(.06, H - .3, W, -L / 2 + .03, .15 + (H - .3) / 2, 0);                                // far end wall
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) wall(.16, H, .16, sx * (L / 2 - .08), H / 2, sz * (W / 2 - .08), frameMat);   // corner posts
    const doors = [];
    for (const s of [-1, 1]) { const d = new THREE.Group(); d.position.set(L / 2 - .02, .15, s * (W / 2 - .04)); const leaf = new THREE.Mesh(new THREE.BoxGeometry(.06, H - .32, W / 2 - .04), steelDark); leaf.position.set(0, (H - .32) / 2, -s * (W / 4 - .02)); d.add(leaf);
      for (const z of [-.3, .1]) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, H - .5, 6), frameMat); bar.position.set(.05, (H - .32) / 2, -s * (W / 4) + z * s); d.add(bar); } g.add(d); doors.push({ d, s }); }
    if (m.kind === 'cool') { for (let k = 0; k < 3; k++) wall(1.4, .5, 1.6, -1.8 + k * 1.8, H + .3, 0, frameMat); }     // pumps and the coolant distribution on the roof
    for (let k = 0; k < 4; k++) wall(.4, .18, .4, -L / 2 + 1.2 + k * .5, H + .1, -W / 2 + .4, frameMat);                  // cable glands
    if (m.kind === 'it') for (let k = 0; k < 14; k++) wall(.05, .07, W * .72, -L / 2 - .03, .7 + k * .12, 0, frameMat).rotation.z = .5;   // air intake louvres on the end wall (3 Dec)
    // 2 Dec (Ingrid: "avoid generic rectangular buildings"): no glowing strips; small stencilled identity plates instead, as on offshore modules
    for (const s of [-1, 1]) wall(.9, .32, .01, -L / 2 + 1.1, H - .55, s * (W / 2 + .005), new THREE.MeshStandardMaterial({ color: new THREE.Color(.75, .55, .08), roughness: .6 }));
    const home = V(m.x, Y0, m.z); g.rotation.y = m.rot || 0; group.add(g);
    return { ...m, g, H, home, doors };
  });
  // the outfit that makes the modules part of the platform (offshore practice; references in CCN_VISUAL_REFERENCES_2026-12-02): a steel grillage
  // under each module, grating walkways with yellow handrails and a stair along the long sides, and a pipe rack of steel portals between the
  // cooling module and the server modules. It appears once the modules are fastened (rp .64).
  const outfit = new THREE.Group(); group.add(outfit);
  { const yellow = new THREE.MeshStandardMaterial({ color: new THREE.Color(.72, .55, .07), roughness: .55, metalness: .3 });
    const grate = new THREE.MeshStandardMaterial({ color: new THREE.Color(.24, .25, .24), roughness: .7, metalness: .6 });
    const B = (w, h, d, mat, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); outfit.add(o); return o; };
    for (const m of MODS.filter(m => m.kind === 'it')) {
      for (let k = 0; k < 5; k++) B(.22, .3, 3.0, frameMat, m.x - 5.6 + k * 2.8, Y0 + .02, m.z);                     // the grillage beams under the skid
      const wz = m.z + 1.22 + .45;                                                                                // a walkway on the +z side of each module
      if (m.z < -4) { B(11.6, .05, .85, grate, m.x, Y0 + .32, wz);
        for (let k = 0; k <= 8; k++) B(.05, 1.05, .05, yellow, m.x - 5.7 + k * 1.425, Y0 + .85, wz + .4);
        for (const y of [.62, 1.35]) B(11.4, .045, .045, yellow, m.x, Y0 + y, wz + .4);
        for (let k = 0; k < 4; k++) B(.7, .04, .25, grate, m.x + 6.2 + k * .22, Y0 + .3 - k * .075, wz); }       // a short stair down to the deck
    }
    // the pipe rack: three steel portals over the gap between the cooling module (x 15) and the server modules' ends (x 11.6)
    for (const z of [-10.6, -6.8, -3.0]) { B(.18, 3.4, .18, frameMat, 12.6, Y0 + 1.7, z - 1.0); B(.18, 3.4, .18, frameMat, 12.6, Y0 + 1.7, z + 1.0); B(.2, .2, 2.2, frameMat, 12.6, Y0 + 3.35, z); }
    B(.2, .2, 9.2, frameMat, 12.6, Y0 + 3.35, -6.8);
    // 3 Dec ("the physical integration of the data centre modules"): the cooling water visibly connects the modules. Cold supply (blue) and warm
    // return pipes leave the pumps on the cooling module, climb onto the pipe rack (two headers, the warm one above), branch to every server
    // module and run along its roof to the in-row coolers; flanges every few metres, elbows at the bends, small pipe shoes on the roof.
    const bins = new Map(), put = (mat, g) => { if (!bins.has(mat)) bins.set(mat, []); bins.get(mat).push(g.index ? g.toNonIndexed() : g); };
    const run = (mat, pts, r) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = a.distanceTo(b); put(mat, pipe(a, b, r));
        for (let f = 0; f <= L; f += 3) { const p = V().lerpVectors(a, b, f / Math.max(L, 1e-3)), q2 = V().lerpVectors(a, b, Math.min(1, (f + .08) / Math.max(L, 1e-3))); if (p.distanceTo(q2) > .01) put(frameMat, pipe(p, q2, r * 1.38, 12)); } }
      pts.slice(1, -1).forEach(p => put(mat, new THREE.SphereGeometry(r * 1.02, 12, 8).translate(p.x, p.y, p.z)));
      outfit.add(flowLine(pts, r * 1.12, mat === pipeWarm ? 'warm' : 'cold')); };     // the living network (flows.js)
    const yB = Y0 + 3.62, yW = Y0 + 3.98;
    run(pipeBlue, [V(12.35, yB, -11.2), V(12.35, yB, -2.4)], .16); run(pipeWarm, [V(12.85, yW, -11.2), V(12.85, yW, -2.4)], .16);
    run(pipeBlue, [V(14.4, Y0 + 2.95, -7.2), V(14.4, yB, -7.2), V(12.35, yB, -7.2)], .14); run(pipeWarm, [V(15.6, Y0 + 2.95, -6.3), V(15.6, yW, -6.3), V(12.85, yW, -6.3)], .14);   // drawn from the pumps: cold leaves them, warm returns to them
    for (const m of MODS.filter(m => m.kind === 'it')) {
      run(pipeBlue, [V(12.35, yB, m.z + .3), V(11.2, yB, m.z + .3), V(11.2, Y0 + 3.12, m.z + .3), V(.4, Y0 + 3.12, m.z + .3)], .1);
      run(pipeWarm, [V(12.85, yW, m.z + .7), V(11.5, yW, m.z + .7), V(11.5, Y0 + 3.12, m.z + .7), V(.4, Y0 + 3.12, m.z + .7)], .1);
      for (let x = 1.4; x < 11; x += 2.4) put(frameMat, new THREE.BoxGeometry(.18, .14, 1).translate(x, Y0 + 2.97, m.z + .5));
    }
    // power and fibre on a cable ladder (2.4 m above the deck, on posts) from the switch room to the cable glands on each module's roof
    { const xL = -2.2, yL = Y0 + 3.5;
      for (const z of [-12, -8.6, -5.2, -1.8]) put(frameMat, new THREE.BoxGeometry(.14, 3.5, .14).translate(xL, Y0 + 1.75, z));
      const ladder = (a, b) => { const d = V().subVectors(b, a), L = d.length(), n = V(-d.z, 0, d.x).normalize().multiplyScalar(.3);
        put(trayMat, bar(V().addVectors(a, n), V().addVectors(b, n), .04, .12)); put(trayMat, bar(V().subVectors(a, n), V().subVectors(b, n), .04, .12));
        for (let f = .2; f < L; f += .4) { const p = V().lerpVectors(a, b, f / L); put(trayMat, bar(V().addVectors(p, n), V().subVectors(p, n), .04, .03)); }
        put(inner, bar(V(a.x, a.y + .07, a.z), V(b.x, b.y + .07, b.z), .42, .1)); };
      ladder(V(xL, yL, -12.4), V(xL, yL, -1.4)); ladder(V(-6, yL, -6.5), V(xL - .3, yL, -6.5));
      for (const m of MODS.filter(m => m.kind === 'it')) { const z = m.z - .82; outfit.add(flowLine([V(-6, yL + .14, -6.5 + .08), V(xL, yL + .14, -6.5 + .08), V(xL, yL + .14, z + .08), V(1.4, yL + .14, z + .08), V(1.4, Y0 + 3.0, z + .08)], .05, 'power'), flowLine([V(-6, yL + .14, -6.5 - .1), V(xL, yL + .14, -6.5 - .1), V(xL, yL + .14, z - .1), V(.6, yL + .14, z - .1), V(.6, Y0 + 3.0, z - .1)], .025, 'data')); }
      for (const m of MODS.filter(m => m.kind === 'it')) { const z = m.z - .82; ladder(V(xL + .3, yL, z), V(1.4, yL, z));
        for (let k = 0; k < 4; k++) put(inner, pipe(V(.6 + k * .5, yL, z), V(.6 + k * .5, Y0 + 3.0, z), .05, 6)); }
      put(frameMat, new THREE.BoxGeometry(.14, 3.5, .14).translate(-6, Y0 + 1.75, -6.5)); }
    for (const [mat, geos] of bins) outfit.add(new THREE.Mesh(mergeGeometries(geos), mat)); }
  // the platform's own surfaces at close range (3 Dec): the accommodation tower gets white plating with a window row per storey, the main
  // deck the same worn steel plates as the vessel (both only in the construction, where the camera is within metres of them)
  top.add(windowBlock(10.12, 15, 12.12, -11, Y0 + 7.5, -5), deckPlate(10.1, 12.1, -11, Y0 + 15.03, -5), deckPlate(34, 26, 0, Y0 + .02, 0));
  outfit.visible = false;
  const bolts = beadPoints(MODS.flatMap(m => { const L = m.L / 2 - .1; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ p: m.rot ? [m.x + b * 1.12, Y0 + .1, m.z + a * L] : [m.x + a * L, Y0 + .1, m.z + b * 1.12], s: .35, c: [1, .75, .3] })); }), beadMaterial({ base: 2, gain: { value: 0 } }));
  group.add(bolts);

  /* ---------- 8-9 inside the middle module: racks, aisle, overhead cooling and cable tray ---------- */
  const M2 = modules[1], interior = new THREE.Group(); M2.g.add(interior);
  const RX = [], NR = 17; for (let i = 0; i < NR; i++) RX.push(-5.4 + i * .6);
  const rackGeo = new THREE.BoxGeometry(.58, 2.2, .75), rackMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.025, .027, .03), roughness: .4, metalness: .7 });
  const racks = new THREE.InstancedMesh(rackGeo, rackMat, NR * 2), faces = new THREE.InstancedMesh(new THREE.PlaneGeometry(.52, 2.06), rackDoorMat, NR * 2);
  { let k = 0; for (const s of [-1, 1]) for (const x of RX) { dm.position.set(x, .3 + 1.1, s * .775); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); racks.setMatrixAt(k, dm.matrix);
    dm.position.set(x, .3 + 1.1, s * .395); dm.rotation.set(0, s > 0 ? Math.PI : 0, 0); dm.updateMatrix(); faces.setMatrixAt(k++, dm.matrix); } }
  interior.add(racks, faces);
  // 2 Dec, after the NERSC photograph: a light raised floor of 60 cm tiles (perforated in the cold aisle), an aluminium cable tray with a yellow fibre
  // runner above the racks, and two lamps over the aisle borrowed from the light pool (slots 0 and 1: no land room is on screen at sea)
  interior.add(new THREE.Mesh(new THREE.BoxGeometry(12, .04, 2.3), floorTileMat()).translateY(.32));
  for (const s of [-1, 1]) { const tray = new THREE.Mesh(new THREE.BoxGeometry(11.4, .07, .3), trayMat); tray.position.set(0, 2.5, s * .78); interior.add(tray);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(11.4, .09, .02), trayMat); lip.position.set(0, 2.53, s * .78 - s * .15); interior.add(lip); }
  { const runner = new THREE.Mesh(new THREE.BoxGeometry(11.4, .06, .12), new THREE.MeshStandardMaterial({ color: new THREE.Color(.75, .6, .06), roughness: .5 })); runner.position.set(0, 2.62, .3); interior.add(runner); }
  const aisleLamps = [-2.8, 2.8].map((x, i) => { const L = pooled(i, 0xf2f4ff, 0, 7, 1.6); L.position.set(x, 2.55, 0); interior.add(L); return L; });
  const ceilLight = new THREE.Mesh(new THREE.BoxGeometry(11, .02, .08), new THREE.MeshBasicMaterial({ color: new THREE.Color(.9, .95, 1).multiplyScalar(.9), toneMapped: false })); ceilLight.position.set(0, 2.74, 0); interior.add(ceilLight);
  for (const [z, mat] of [[-.55, pipeBlue], [.55, pipeWarm]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 11.6, 10).rotateZ(Math.PI / 2), mat); p.position.set(0, 2.58, z); interior.add(p); }
  interior.add(laidCables([0, .08, -.08, .16].map((dz, i) => ({ pts: [V(-5.8, 2.66, dz), V(-2, 2.64, dz + .02), V(2, 2.66, dz - .02), V(5.8, 2.64, dz)], r: .028, col: [0, 1, 4, 6][i] })), { seed: 81, thread: 'data' }));
  // the computational world: roots, old cables and threads grow out of the racks and through the walls (Hagen, Norskehavet #39); endless rows beyond
  const compute = new THREE.Group(); compute.visible = false; M2.g.add(compute);
  const starts = []; for (let i = 0; i < NR; i += 2) for (const s of [-1, 1]) starts.push({ p: V(RX[i], 2.5, s * .775), dir: V(0, .9, s * .6) });
  const bundle = rootBundle({ starts, seed: 808, roots: 22, len: [3, 9], r0: [.025, .07], cables: 18, threads: .6, down: -.05 });
  compute.add(bundle.group);
  // 3 Dec (Ingrid's walkthrough: "the ceiling wiring towards the end needs improvement. Reuse the intertwined cables, roots and illuminated pathways
  // from the final scene"): room 12's system along the ceiling, roots wandering along it in both directions and sagging between the trays, old
  // cables wrapped round them with their plugs hanging, gold threads pulsing with the sound; they sway (the roots' own material). Only in the
  // computational world at the end of the room, so the approved interior before it is unchanged.
  { const cs = []; for (let x = -5.4; x <= 5.5; x += 1.35) for (const z of [-.24, .22]) cs.push({ p: V(x, 2.7, z), dir: V(z < 0 ? 1 : -1, -.04, (z < 0 ? .25 : -.25)) });
    compute.add(rootBundle({ starts: cs, seed: 8181, roots: 18, len: [2.2, 5], r0: [.018, .045], cables: 14, threads: .85, down: .05 }).group); }
  { const dataStarts = starts.map(s => ({ p: s.p.clone().setY(.35), dir: V(0, -.2, s.dir.z) })); const data = rootBundle({ starts: dataStarts, seed: 909, roots: 14, len: [2, 6], r0: [.012, .03], cables: 0, threads: 1, down: .02, fibres: false });
    data.group.children.forEach(m => { if (m.material === mats().thread) m.material = mats().data; }); compute.add(data.group); }
  const ghostN = 14 * 2 * 22, ghosts = new THREE.InstancedMesh(rackGeo, rackMat, ghostN), ghostF = new THREE.InstancedMesh(new THREE.PlaneGeometry(.52, 2.06), rackDoorMat, ghostN);
  { let k = 0; for (let row = 1; row <= 14; row++) for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const x = -6.6 + i * .6, z = s * (row * 3.2 + .775);
    dm.position.set(x, 1.4 - row * .05, z); dm.rotation.set(0, 0, 0); dm.updateMatrix(); ghosts.setMatrixAt(k, dm.matrix); dm.position.z = z - s * .38; dm.rotation.y = s > 0 ? 0 : Math.PI; dm.updateMatrix(); ghostF.setMatrixAt(k++, dm.matrix); } }
  ghosts.frustumCulled = ghostF.frustumCulled = false; compute.add(ghosts, ghostF);

  /* ---------- 7 power, fibre and the cooling loop ---------- */
  const CPp = V(32, seabedHeight(32, 20) + 4.4, 20);                                         // the heat exchanger (platform.js)
  const cables = [];
  const lay = (pts, r, col, thread) => { const o = laidCables([{ pts, r, col }], { seed: cables.length + 11, thread }); group.add(o); cables.push(o); return o; };
  for (const m of MODS.filter(m => m.kind === 'it')) {
    lay([V(-6, Y0 + .3, -6.5), V(-4, Y0 + .12, m.z + .4), V(-1.2, Y0 + .12, m.z + .4), V(-.6, Y0 + .9, m.z + .4)], .07, 1, 'gold');     // power from the switch room
    lay([V(-6, Y0 + .5, -2.6), V(-3, Y0 + .1, m.z - .5), V(-1.2, Y0 + .1, m.z - .5), V(-.6, Y0 + 1.6, m.z - .5)], .025, 2, 'data');     // fibre
    lay([V(13.8, Y0 + 1.2, m.z), V(12.4, Y0 + 1.2, m.z), V(11.9, Y0 + 1.6, m.z)], .12, 4, null);                                       // cooling loop branch
  }
  // the loop runs down the (+x, -z) leg: the journey's close-ups of the marine growth study the (+x, +z) leg, and the loop must not stand in front of them
  const loop = s => [V(15.6, Y0 + .6, -9.7 + s * .5), V(16.4, Y0 - .5, -11 + s * .5), V(half(DECK_Y) + 1.4, DECK_Y - 1, -hz(DECK_Y) - 1.4 + s * .6), V(half(0) + 1.4, 0, -hz(0) - 1.4 + s * .6), V(half(-30) + 1.4, -30, -hz(-30) - 1.4 + s * .6), V(half(-48) + 1.6, -48, -hz(-48) - 1.8 + s * .6), V(CPp.x - 10, CPp.y + 8.5, CPp.z - 12 + s * 1.4), V(CPp.x - 6.5, CPp.y + 7.9, CPp.z + s * 1.4)];
  const risers = [-1, 1].map(s => { const t = tube(loop(s), .34, .34, 12, { round: true, flex: 0, step: .4 }); const m = new THREE.Mesh(t.g, s < 0 ? pipeBlue : pipeWarm); group.add(m); cables.push(m); return { m, curve: t.curve }; });
  const flowMat = beadMaterial({ base: 1.5 }), FLOW = 40;
  // the network continues down the leg to the heat exchanger: the cold supply rises from the sea, the warm return descends (curves drawn platform -> seabed)
  risers.forEach((r, k) => { const s = flowCurve(new THREE.CatmullRomCurve3([...r.curve.points].reverse(), false, 'centripetal'), .4, k ? 'warm' : 'cold', 160); r.m.add(s); r.flow = s; });
  const flows = risers.map((r, k) => { const b = beadPoints(Array.from({ length: FLOW }, () => ({ p: [0, 0, 0], s: .55, c: k ? [1, .55, .2] : [.35, .85, 1] })), flowMat); group.add(b); return b; });

  /* ---------- the walk ---------- */
  const env = { sp: 2.4, isolated: false, sea: 1 };
  function update(t, rp) {
    group.visible = true;
    // 1-2: the old equipment stands, then leaves on the vessel
    const arrive1 = seg(rp, .05, .11), leave1 = seg(rp, .21, .29), arrive2 = seg(rp, .36, .44), leave2 = seg(rp, .66, .75);
    let vx = rp < .3 ? lerp(-320, 0, arrive1) + lerp(0, 360, leave1) : lerp(-320, 0, arrive2) + lerp(0, 360, leave2);
    vessel.position.set(vx, 0, VZ); vessel.visible = (rp > .04 && rp < .3) || (rp > .34 && rp < .76);
    let craneTarget = null;
    OLD.forEach((o, i) => {
      const a = i === 0 ? .11 : .16, b = i === 0 ? .16 : .21, u = seg(rp, a, b);
      const slotW = V().copy(o.slot).add(vessel.position);
      if (rp < a) o.o.position.set(0, 0, 0); else { arc(tmp, o.base, slotW, u, 26); o.o.position.copy(tmp).sub(o.base); }
      o.o.visible = rp < .3;
      if (rp >= a && rp < b + .01) craneTarget = V().copy(o.base).add(o.o.position).add(V(0, o.h, 0));
    });
    // 3: inspection
    const ins = seg(rp, .23, .35), ry = lerp(DECK_Y, FLOOR - 2, ins);
    ring.visible = rp > .22 && rp < .37; ring.material.opacity = .8 * Math.sin(Math.PI * clamp((rp - .22) / .15, 0, 1));
    ring.position.y = ry; ring.scale.set(half(ry) * 1.1, 1, hz(ry) * 1.1 / .8);
    nodeBeads.visible = rp > .22 && rp < .66; nodeBeads.material.uniforms.uGain.value = rp < .37 ? clamp((DECK_Y - ry) / 30, 0, 1) : 1 - seg(rp, .4, .5);
    rov.visible = rp > .24 && rp < .37; { const y = lerp(-18, -46, seg(rp, .25, .36)); rov.position.set(half(y) + 3.2, y, hz(y) + 3.2); rov.lookAt(half(y), y - 2, hz(y)); }
    // 4-6: the modules ride in, are lifted one by one, set down and fastened
    modules.forEach((m, i) => {
      const a = .44 + i * .04, b = a + .04, u = seg(rp, a, b), settle = seg(rp, .6, .64);
      const slotW = V(m.slot[0], 6.6, m.slot[1]).add(vessel.position);
      const homeUp = m.home.clone().add(V(0, .5 * (1 - settle), 0));
      if (rp < a) m.g.position.copy(slotW); else { arc(tmp, slotW, homeUp, u, 22); m.g.position.copy(tmp); }
      m.g.visible = rp > .34; if (rp < .36 && vx < -200) m.g.visible = false;
      if (rp >= a && rp < b + .01) craneTarget = m.g.position.clone().add(V(0, m.H, 0));
    });
    if (rp > .6) modules.forEach(m => m.g.position.copy(m.home).add(V(0, .5 * (1 - seg(rp, .6, .64)), 0)));
    outfit.visible = rp > .64;
    bolts.visible = rp > .6 && rp < .8; bolts.material.uniforms.uGain.value = seg(rp, .61, .64) * (1 - seg(rp, .7, .78)) * (.7 + .3 * Math.sin(t * 6));
    // the crane works only while the vessel lies alongside; at rest the boom stands up over the vessel's own deck
    boom.visible = rope.visible = hook.visible = luff.visible = house.visible = vessel.visible;
    if (vessel.visible) {                                    // the boom rises from its rest before the first lift and lies down after the last
      const w = rp < .3 ? seg(rp, .075, .11) * (1 - seg(rp, .21, .235)) : seg(rp, .405, .44) * (1 - seg(rp, .6, .635));
      let tg = craneTarget;
      if (!tg && w > 0) tg = rp < .3 ? (rp < .16 ? V().copy(OLD[0].base).add(V(0, OLD[0].h, 0)) : V().copy(OLD[1].slot).add(vessel.position).add(V(0, OLD[1].h, 0)))
        : (rp < .52 ? V(modules[0].slot[0], 6.6 + modules[0].H, modules[0].slot[1]).add(vessel.position) : modules[3].home.clone().add(V(0, modules[3].H, 0)));
      aimCrane(tg, w);
    }
    // 7: the cables and the loop are laid out, one after another
    const lays = seg(rp, .66, .76);
    cables.forEach((c, i) => { const k = clamp(lays * cables.length * 1.2 - i * 1.2, 0, 1); c.visible = k > 0; c.traverse(o => { if (o.isMesh && o.geometry.index) o.geometry.setDrawRange(0, Math.floor(o.geometry.index.count * k / 6) * 6); }); });
    flows.forEach((f, k) => { f.visible = rp > .74; if (!f.visible) return; const pa = f.geometry.attributes.position; for (let i = 0; i < FLOW; i++) { const u = ((i / FLOW + t * .04 * (k ? -1 : 1)) % 1 + 1) % 1; risers[k].curve.getPointAt(u, tmp); pa.setXYZ(i, tmp.x, tmp.y, tmp.z); } pa.needsUpdate = true; });
    // 8: the doors of the middle module open
    const open = seg(rp, .73, .79); M2.doors.forEach(({ d, s }) => { d.rotation.y = s * open * 1.9; });
    // 9: inside, then the computational world (the walls give way; the room goes dark; the rows repeat into the dark)
    const inside = rp > .78 && rp < .935, comp = seg(rp, .845, .87) * (1 - seg(rp, .91, .93));
    interior.visible = inside || (rp > .72 && rp < .8);
    compute.visible = comp > .01; compute.scale.setScalar(1);
    env.isolated = comp > .5;
    aisleLamps.forEach(L => { L.intensity = interior.visible && !compute.visible ? 9 : 0; });
  }
  const dip = rp => Math.min(1, Math.max(0, 1 - (Math.abs(rp - .935) - .005) / .012));     // fully black for ±.005: the camera leaves the module there
  const T = (title, claims = []) => ({ title, text: '', claims });
  const info = rp => rp < .22 ? T('Det som ikke lenger trengs') : rp < .36 ? T('Inspeksjon') : rp < .62 ? T('Modulene kommer') : rp < .76 ? T('Strøm, fiber og kjølevann') : rp < .84 ? T('Inne i modulen') : rp < .935 ? T('Inne i regnekraften') : T('Kjølekretsen');
  const sound = (rp, t) => ({ water: .5, rotation: 0, machinery: .3 + .5 * seg(rp, .1, .6), electrical: seg(rp, .66, .9), wind: .5 * (1 - seg(rp, .78, .82)), sources: [{ kind: 'vessel', at: vessel.position.clone() }, { kind: 'racks', at: V(5.5, Y0 + 1.5, -6.8) }] });
  // the camera (platform-local = world, platform A stands at the origin)
  const KEYS = [
    [0.00, [-120, 52, 140], [0, 26, 0], 40], [0.07, [-70, 42, 70], [2, 30, -6], 40], [0.13, [-62, 46, 26], [4, 30, -20], 40], [0.20, [-58, 34, 8], [-2, 16, -44], 42],
    [0.265, [-10, 30, 70], [170, 4, -46], 46],                                  // the vessel sails away with the removed equipment (the supply-chain subtitle)
    [0.30, [34, -6, 40], [14, -14, 12], 44], [0.33, [26, -32, 26], [13, -40, 10], 46], [0.36, [22, -44, 21], [10, -48, 6], 48],
    // the vessel arrives with the modules ("Nye moduler fraktes ut")
    [0.40, [-60, 24, 10], [-150, 6, -46], 42], [0.43, [-50, 34, 22], [-40, 8, -46], 42],
    // 3 Dec: these three keys had been commented out by an appended comment since 2 Dec, so the camera drew one long curve from .43 to .70 through
    // the new crane boom (pitch film, 230 s). Restored, and kept on the platform's north side, clear of the boom (whose tip now stands about 50 m
    // high over the modules): the lift seen across from the north-west, then from the north-east as the modules are set down
    [0.50, [-48, 54, 18], [6, 30, -10], 42], [0.58, [40, 48, 20], [8, 28, -12], 42], [0.64, [34, 38, 6], [6, 26, -7], 42],
    [0.70, [30, 31, 4], [8, 25.4, -6], 44], [0.735, [26, 31, -20], [17, 4, -14], 46],   // "Under oss ligger en potensiell kjøleressurs. Havet.": down the cooling loop to the sea
    [0.76, [21, 26.6, -6.8], [11.6, 26.3, -6.8], 50], [0.80, [11.2, 26.2, -6.8], [4, 26.1, -6.8], 58], [0.84, [9.2, 26.1, -6.8], [0, 26.1, -6.8], 60],
    [0.88, [6.2, 26.3, -6.9], [2, 26.9, -6.4], 62], [0.931, [2.8, 26.4, -6.8], [-1, 26.8, -6.8], 62],
    [0.939, [20, 27.5, -14], [15.5, 24.5, -10], 46], [0.97, [21, 12, -17], [16, -4, -13], 48], [1.00, [26, -14, -12], [28, -40, 10], 50],
  ].map(([sp, p, l, f]) => ({ sp, pos: V(...p), look: V(...l), fov: f }));
  return { group, update, info, dip, sound, keys: KEYS, origin: V(0, 0, 0), env, leave: () => { group.visible = false; } };
}
