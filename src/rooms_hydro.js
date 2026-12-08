// Room 02, "Vannet blir til kraft", and room 03, "Elektrifiseringen": two machines on the same water, in the same valley. In the mill (room 02) the fall fills a flume, the
// flume turns the water wheel, the wheel's axle drives a pit wheel, a lantern pinion and a millstone, and (by a great pulley and a belt) a short line shaft inside the mill
// that drives the mill's own sifter. The hydroelectric hall 58 m away (room 03) is a separate plant: water from its own penstock turns a turbine, and the turbine, a flywheel,
// a generator and an exciter on one shaft make electricity, which leaves through bus bars, a switchboard, cables and a pole line.
// The two are NOT connected: the camera travels from one to the other (cinematic continuity), but no shaft or belt runs between them, so the picture does not say that this
// mill powered this plant (brief of 1 Dec 2026; audit A42). Until 1 Dec the mill's line shaft ran on posts into the hall and onto the generator's shaft; that was removed.
// Both are historically INSPIRED reconstructions built from the machine kit, not documented machines, and the words of both rooms say so.
// Lighting is motivated, not flattened: a hanging lantern in the mill, bulbs on the trusses of the hall, cool dusk through the open arches, the low sun outside.
// Status: draft (DRAFT_ROOMS in knowledge.js); behind ?draft=1 until Ingrid has approved the stills.
import * as THREE from 'three';
import { V, lerp, TAU } from './util.js';
import { beadMaterial, beadPoints } from './platform.js';
import { seg } from './roomkit.js';
import { pooled } from './lightpool.js';
import { buildChute } from './landkit.js';
import { LAND, WHEEL, HALL, ground as gnd, show, land } from './rooms_land.js';
import { flowCurve } from './flows.js';
import { MAT, waterWheel, gear, lanternPinion, millstone, shaft, turbine, flywheel, generator, insulator, busbar, switchboard, truss } from './machine_kit.js';

const M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const box = (w, h, d, mat, x, y, z) => M(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const strap = (a, b, w, mat) => { const d = V().subVectors(b, a), m = new THREE.Mesh(new THREE.BoxGeometry(d.length(), .035, w), mat); m.position.copy(a).addScaledVector(d, .5); m.rotation.z = Math.atan2(d.y, d.x); return m; };   // a flat belt in the x-y plane

/* ============================ room 02 ============================ */
const WR = 2.9, WW = 1.7, PIT_Z = -4.4, PIN = V(2.05, 0, PIT_Z), LINE = V(3.3, 4.2, 0), BIG_Z = -8.2;
const W2 = (x, y, z) => V(WHEEL.x + x, WHEEL.y + y, WHEEL.z + z);
export const KEYS02 = [
  [0.00, [-17, 6, 28], [0, 1, -2], 40], [0.16, [-8.5, 3.6, 13.5], [0, 1, -1], 38], [0.32, [-6.2, 3.0, 8.5], [0, .4, -2.5], 38],
  [0.46, [3.6, 2.2, -.4], [1.6, .2, PIT_Z], 42], [0.58, [4.8, 2.0, -7.6], [2.05, 1.1, PIT_Z], 42], [0.70, [5.8, 3.6, -5.6], [2.05, 2.7, PIT_Z], 42],
  [0.82, [5.0, 4.6, -12.0], [3.3, 3.4, BIG_Z - .6], 42], [1.00, [-10, 6.5, -24], [3, .5, -4], 44],          // the line shaft and the sifter's belt; then back out to see the whole mill
].map(([sp, p, l, f]) => ({ sp, pos: W2(...p), look: W2(...l), fov: f }));

export function buildRoom02(scene) {
  land(scene); const group = new THREE.Group(); group.position.copy(LAND); group.visible = false; scene.add(group);
  const mill = new THREE.Group(); mill.position.copy(WHEEL); group.add(mill);
  const base = -WR - .12;                                                                        // the top of the stone podium, relative to the wheel's centre
  mill.add(box(15, .9, 22, MAT.stone, 3.5, base - .45, -8));
  const ww = waterWheel(WR, WW, 18); mill.add(ww);
  // the flume: a wooden trough on posts from the foot of the fall (17 m inland) to above the top of the wheel, and the water in it
  const flumeFrom = V(17, WR + 1.1, 0), flumeTo = V(.4, WR + .25, 0);
  const tl = flumeFrom.distanceTo(flumeTo), tAng = Math.atan2(flumeTo.y - flumeFrom.y, flumeTo.x - flumeFrom.x);
  const trough = new THREE.Group(); for (const z of [-.9, .9]) trough.add(box(tl, .4, .1, MAT.oak, 0, 0, z)); trough.add(box(tl, .08, 1.8, MAT.oakDark, 0, -.2, 0));
  trough.position.copy(flumeFrom).lerp(flumeTo, .5); trough.rotation.z = tAng; mill.add(trough);
  for (let i = 0; i < 5; i++) { const x = lerp(flumeFrom.x, flumeTo.x, i / 4), y = lerp(flumeFrom.y, flumeTo.y, i / 4) - .25; for (const z of [-1, 1]) mill.add(box(.18, y - base, .18, MAT.oakDark, x, (y + base) / 2, z)); }
  buildChute(mill, V(flumeFrom.x, flumeFrom.y + .12, 0), V(flumeTo.x, flumeTo.y + .12, 0), 1.5);
  buildChute(mill, V(.35, WR + .1, 0), V(-.5, WR - 1.2, 0), 1.5);
  // an open timber frame around the gear pit and the line shaft, with a plank roof on trusses (no solid walls: the machinery is seen from inside and out)
  const frame = new THREE.Group(), TOP = base + 9.6; mill.add(frame);
  for (const [x, z] of [[-1.6, -2.6], [5.6, -2.6], [-1.6, -11.2], [5.6, -11.2], [2, -6.9]]) frame.add(box(.34, 9.6, .34, MAT.oakDark, x, base + 4.8, z));
  for (const z of [-2.6, -6.9, -11.2]) { const t = truss(7.2, 2.2); t.position.set(2, TOP, z); frame.add(t); }
  for (const x of [-1.6, 5.6]) frame.add(box(.3, .3, 8.9, MAT.oakDark, x, TOP - .15, -6.9));
  for (const s of [-1, 1]) { const pl = box(4.15, .08, 9.4, MAT.oak, 2 + s * 1.75, TOP + 1.15, -6.9); pl.rotation.z = -s * .55; frame.add(pl); }
  frame.add(box(4.2, .14, 4.2, MAT.oak, 2.05, 2.15, PIT_Z));                                       // the millstone floor
  // the gear train on the axle: pit wheel, lantern pinion, upright shaft, millstone
  const axle = shaft(7.8, .2, 'z'); axle.position.set(0, 0, -4.9); mill.add(axle);
  const pit = gear(1.5, 28, .42, MAT.oak, .2, 6); pit.position.set(0, 0, PIT_Z); mill.add(pit);
  const pinion = lanternPinion(.55, 1.05, 10); pinion.position.set(PIN.x, 0, PIT_Z); mill.add(pinion);
  const upright = shaft(7, .13, 'y'); upright.position.set(PIN.x, 2.3, PIT_Z); mill.add(upright);
  const stone = millstone(.95); stone.position.set(PIN.x, 2.55, PIT_Z); mill.add(stone);
  // the great pulley on the axle, the belt to the small pulley on the line shaft above; the line shaft hangs from the trusses and ends inside the mill
  const belt = (c1, c2, r1, r2, z) => { const dd = V().subVectors(c2, c1).normalize(), nn = V(-dd.y, dd.x, 0); for (const s of [1, -1]) { const st = strap(V().copy(c1).addScaledVector(nn, s * r1), V().copy(c2).addScaledVector(nn, s * r2), .36, MAT.rubber); st.position.z = z; mill.add(st); } };
  const big = new THREE.Group(); big.add(M(new THREE.CylinderGeometry(1.1, 1.1, .42, 36).rotateX(Math.PI / 2), MAT.oakDark), M(new THREE.TorusGeometry(1.1, .035, 6, 36), MAT.iron, 0, 0, .21)); big.position.set(0, 0, BIG_Z); mill.add(big);
  const small = new THREE.Group(); small.add(M(new THREE.CylinderGeometry(.5, .5, .42, 28).rotateX(Math.PI / 2), MAT.oakDark)); small.position.set(LINE.x, LINE.y, BIG_Z); mill.add(small);
  belt(V(0, 0, 0), V(LINE.x, LINE.y, 0), 1.1, .5, BIG_Z);
  const LZ0 = -6.6, LZ1 = -10.8, SIFT_Z = -10.2;                                                     // the line shaft runs from just south of the great pulley to the last truss
  const line = shaft(LZ0 - LZ1, .11, 'z', MAT.steel); line.position.set(LINE.x, LINE.y, (LZ0 + LZ1) / 2); mill.add(line);
  for (const z of [-7.2, -10.5]) { mill.add(box(.14, TOP - LINE.y, .14, MAT.oakDark, LINE.x, (TOP + LINE.y) / 2, z)); mill.add(box(.5, .2, .24, MAT.iron, LINE.x, LINE.y + .05, z)); }   // hangers and bearings
  // the mill's sifter (a bolter): a long wooden box on legs on the stone floor, its drum turned by a second belt from the line shaft. The line shaft drives this, not anything
  // outside the mill.
  const siftY = base + 1.15, drumY = siftY + .62;
  const sifter = new THREE.Group(); sifter.position.set(LINE.x, siftY, -9.4); sifter.rotation.x = -.06; mill.add(sifter);
  sifter.add(box(.95, .8, 3.2, MAT.oak, 0, 0, 0)); sifter.add(box(1.0, .08, 3.3, MAT.oakDark, 0, .42, 0));
  for (const [x, z] of [[-.4, -1.4], [.4, -1.4], [-.4, 1.4], [.4, 1.4]]) sifter.add(box(.12, .75, .12, MAT.oakDark, x, -.78, z));
  const hopper = M(new THREE.ConeGeometry(.55, .7, 4, 1, true).rotateX(Math.PI).rotateY(Math.PI / 4), MAT.oakDark, 0, .78, 1.1); sifter.add(hopper);
  const pul2 = M(new THREE.CylinderGeometry(.42, .42, .3, 26).rotateX(Math.PI / 2), MAT.oakDark, LINE.x, LINE.y, SIFT_Z); mill.add(pul2);
  const drum = M(new THREE.CylinderGeometry(.25, .25, .3, 20).rotateX(Math.PI / 2), MAT.oakDark, LINE.x, drumY, SIFT_Z); mill.add(drum);
  belt(V(LINE.x, LINE.y, 0), V(LINE.x, drumY, 0), .42, .25, SIFT_Z);
  // motivated light: a hanging lantern with its own small flame
  const lantern = pooled(0, 0xffb36a, 0, 16, 1.5); lantern.position.set(3.4, 3.3, -5.4); mill.add(lantern);
  mill.add(beadPoints([{ p: [3.4, 3.3, -5.4], s: .9, c: [1, .62, .26] }], beadMaterial({ base: 2.2 })));
  mill.add(box(.04, .9, .04, MAT.iron, 3.4, 3.85, -5.4));
  const lamp2 = pooled(1, 0xffb36a, 0, 20, 1.5); lamp2.position.set(-2.4, 4.2, 3.6); mill.add(lamp2);                // a lamp over the wheel pit: the light that makes the wheel readable from the front
  mill.add(beadPoints([{ p: [-2.4, 4.2, 3.6], s: .9, c: [1, .62, .26] }], beadMaterial({ base: 2.2 }))); mill.add(box(.05, 1.1, .05, MAT.iron, -2.4, 4.8, 3.6));
  const G = 28 / 10;                                                                                // pit wheel teeth / pinion staves
  const LS = 1.1 / .5;                                                                              // line shaft speed / wheel speed
  const spin = [[ww.userData.wheel, 'z', 1], [axle, 'z', 1], [pit, 'z', 1], [big, 'z', 1], [small, 'z', LS], [line, 'z', LS], [pul2, 'z', LS], [drum, 'z', LS * .42 / .25], [pinion, 'y', -G], [upright, 'y', -G], [stone.userData.runner, 'y', -G]];
  function update(t) {
    show(scene, true);
    const w = t * .34; for (const [o, ax, r] of spin) o.rotation[ax] = w * r;
    lantern.intensity = 15 * (.92 + .08 * Math.sin(t * 7.3) * Math.sin(t * 3.1)); lamp2.intensity = 22 * (.95 + .05 * Math.sin(t * 5.1));
  }
  // Sound hooks for the sound-design phase (nothing plays): levels 0..1 and where the sources are, local to LAND.
  const sound = (rp, t) => ({ water: .9 - .5 * rp, rotation: .8, machinery: .3 + .6 * Math.max(0, 1 - Math.abs(rp - .62) * 2.2), electrical: 0, wind: .25, sources: [{ kind: 'water', at: WHEEL }, { kind: 'wheel', at: WHEEL, rate: .34 }, { kind: 'gears', at: V(WHEEL.x + 2, WHEEL.y, WHEEL.z - 4.4), ratio: 2.8 }, { kind: 'lineShaft', at: V(WHEEL.x + 3.3, WHEEL.y + 4.2, WHEEL.z - 8.7) }, { kind: 'sifter', at: V(WHEEL.x + 3.3, WHEEL.y + base + 1.2, WHEEL.z - 9.4) }] });
  const info = rp => rp < .78
    ? { title: 'Vannet blir til kraft', text: 'Før elektrisiteten lærte vi å bruke vannets bevegelse. Teknologien forandret seg. Ressursen bestod.', claims: [] }
    : { title: 'Møllen: en illustrasjon', text: 'Møllen er en historisk inspirert rekonstruksjon, ikke et dokumentert anlegg. Den viser prinsippet: vannets bevegelse blir til rotasjon og arbeid.', claims: [] };
  return { group, update, info, sound, keys: KEYS02, origin: LAND, env: { sp: .2, isolated: false, sea: .15 }, leave: () => { lantern.intensity = lamp2.intensity = 0; show(scene, false); } };
}

/* ============================ room 03 ============================ */
const hallPt = (x, y, z) => V(HALL.x + x, HALL.y + y, HALL.z + z);
export const KEYS03 = [
  [0.00, [-14, 9, 36], [0, 2.5, 6], 42], [0.14, [-4.2, 2.2, 15.5], [0, 1.6, 4], 44], [0.30, [-3.4, 2.4, 5.6], [0, 1.4, -2.6], 44], [0.44, [-3.6, 2.6, -2.6], [0, 1.4, -8.6], 44],
  [0.58, [2.6, 1.9, -4.6], [4.6, 1.6, -8.2], 44], [0.70, [3.4, 3.0, -9.6], [0, 4.2, -17], 44], [0.82, [1.8, 4.0, -11.4], [0, 4.9, -27], 46], [1.00, [-16, 10, -46], [1, 4, -22], 44],
].map(([sp, p, l, f]) => ({ sp, pos: hallPt(...p), look: hallPt(...l), fov: f }));

export function buildRoom03(scene) {
  land(scene); const group = new THREE.Group(); group.position.copy(LAND); group.visible = false; scene.add(group);
  const hall = new THREE.Group(); hall.position.copy(HALL); group.add(hall);
  hall.add(box(15, 1.6, 40, MAT.stone, 0, -.8, -6)); hall.add(box(11.6, .08, 34, MAT.oakDark, 0, .04, -4));
  // an arcaded hall: stone piers every 6 m, round arches between them, a low parapet; the openings stay open to the dusk
  const R = 2.45, spr = new THREE.Shape(); spr.moveTo(-2.55, 0); spr.lineTo(-2.55, 3.0); spr.lineTo(2.55, 3.0); spr.lineTo(2.55, 0); spr.lineTo(R, 0); spr.absarc(0, 0, R, 0, Math.PI, false); spr.lineTo(-2.55, 0);
  const spandrel = new THREE.ExtrudeGeometry(spr, { depth: .8, bevelEnabled: false, curveSegments: 20 }); spandrel.translate(0, 0, -.4); spandrel.rotateY(Math.PI / 2);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const z = 10 - i * 6;
    hall.add(box(.9, 6.4, .9, MAT.stone, s * 5.4, 3.2, z));
    if (i < 5) { hall.add(M(spandrel, MAT.stone, s * 5.4, 3.4, z - 3)); hall.add(box(.8, 1.0, 5.1, MAT.stone, s * 5.4, .5, z - 3)); }
    const t = truss(10.8, 2.8); t.position.set(0, 6.5, z); hall.add(t);
  }
  for (const s of [-1, 1]) { const pl = box(6.4, .1, 38, MAT.oak, s * 2.8, 8.65, -4); pl.rotation.z = -s * .5; hall.add(pl); }
  hall.add(box(.4, .4, 38, MAT.oakDark, 0, 9.35, -4));
  // a self-contained plant: the flywheel, the turbine with its own penstock, the generator and a small exciter on one shaft along z, on two end pedestals.
  // Nothing comes in from the mill (see the head of this file): until 1 Dec 2026 the shaft ran 36 m to a pulley at the south end, where the mill's line shaft arrived.
  const lineY = 1.7, drive = shaft(16.2, .12, 'z', MAT.steel); drive.position.set(0, lineY, .8); hall.add(drive);
  for (const z of [8.6, -7.0]) { hall.add(box(.5, lineY - .1, .45, MAT.ironOld, 0, (lineY - .1) / 2 + .05, z)); hall.add(box(.42, .3, .5, MAT.iron, 0, lineY, z)); }
  const fly = flywheel(1.55, .34); fly.position.set(0, lineY, 7.2); hall.add(fly);
  const turb = turbine(1.45); turb.position.set(0, lineY, 2.6); hall.add(turb);
  hall.add(M(new THREE.CylinderGeometry(.55, .55, 9, 20).rotateZ(Math.PI / 2), MAT.ironOld, 6.3, lineY - .8, 2.6));
  for (let i = 0; i < 3; i++) hall.add(M(new THREE.TorusGeometry(.58, .06, 8, 20).rotateY(Math.PI / 2), MAT.iron, 3.4 + i * 1.9, lineY - .8, 2.6));
  const gen = generator(1.15, 2.8); gen.position.set(0, lineY, -3.2); hall.add(gen);
  const exc = generator(.55, 1.0); exc.position.set(0, lineY, -6.4); hall.add(exc);
  // bus bars from the generator's terminal box up to a row of insulators, the switchboard along the east side, and cables out through the north arch
  for (let i = 0; i < 3; i++) { const ins = insulator(4); ins.position.set(-.35 + i * .35, lineY + 1.6, -3.2); hall.add(ins); }
  const bb = busbar(1.2); bb.position.set(0, lineY + 1.95, -3.2); hall.add(bb);
  const sw = switchboard(4); sw.rotation.y = -Math.PI / 2; sw.position.set(4.6, 0, -7.5); hall.add(sw);
  hall.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, lineY + 2.2, -3.2), V(1.6, lineY + 3.2, -4.5), V(4.1, 3.3, -6.8), V(4.6, 3.0, -7.5)]), 40, .05, 6, false), MAT.copper));
  hall.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(4.6, 2.9, -9.2), V(3, 5.6, -11.5), V(0, 5.9, -14), V(0, 5.6, -18.5), V(0, 5.0, -26)]), 60, .06, 6, false), MAT.copper));
  // 3 Dec, the living network: the electricity leaves the generator through the switchboard and out to the pole line (src/flows.js 'power')
  hall.add(flowCurve(new THREE.CatmullRomCurve3([V(0, lineY + 2.2, -3.2), V(1.6, lineY + 3.2, -4.5), V(4.1, 3.3, -6.8), V(4.6, 3.0, -7.5)]), .085, 'power', 40), flowCurve(new THREE.CatmullRomCurve3([V(4.6, 2.9, -9.2), V(3, 5.6, -11.5), V(0, 5.9, -14), V(0, 5.6, -18.5), V(0, 5.0, -26)]), .095, 'power', 60));
  // outside, at the north end: a pole with a crossarm of insulators, three wires into the haze, gold light running along them
  hall.add(box(.3, 9, .3, MAT.oakDark, 0, 4.5, -28)); hall.add(box(5, .22, .22, MAT.oakDark, 0, 8.3, -28));
  const wireCurves = [];
  for (let i = -1; i <= 1; i++) {
    const ins = insulator(3, .13); ins.position.set(i * 1.9, 8.4, -28); hall.add(ins);
    const pts = [V(i * 1.9, 8.9, -28)]; for (let k = 1; k <= 8; k++) pts.push(V(i * 1.9 * (1 + k * .03), 8.9 + Math.sin(k * 1.4) * .5 - k * .2, -28 - k * 22));
    const c = new THREE.CatmullRomCurve3(pts); wireCurves.push(c); hall.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(120)), new THREE.LineBasicMaterial({ color: new THREE.Color(.55, .45, .3), transparent: true, opacity: .6 })));
  }
  const NB = 90, beads = beadPoints(Array.from({ length: NB }, () => ({ p: [0, 0, 0], s: .5, c: [1, .72, .32] })), beadMaterial({ base: 1.6 })); hall.add(beads);
  // lights: warm bulbs on the trusses (beads) and two point lights; the dials of the switchboard glow
  const bulbs = []; for (let i = 0; i < 6; i++) { const z = 10 - i * 6; for (const x of [-3, 3]) bulbs.push({ p: [x, 5.6, z - 1], s: .8, c: [1, .72, .38] }); }
  hall.add(beadPoints(bulbs, beadMaterial({ base: 1.9 })));
  const L1 = pooled(2, 0xffb066, 0, 20, 1.5), L2 = pooled(3, 0xffb066, 0, 20, 1.5);   // borrowed from the fixed light pool (lightpool.js)
  L1.position.set(-2, 5.2, 2); L2.position.set(2, 5.2, -9); hall.add(L1, L2);
  const tmp = V();
  const spin = [[drive, 1], [fly, 1], [turb.userData.runner, 1], [gen.userData.drum, 1], [exc.userData.drum, 1]];
  function update(t, rp) {
    show(scene, true);
    const w = t * 1.9 * (.55 + .45 * seg(rp, .12, .4)); for (const [o, r] of spin) o.rotation.z = w * r;
    const gl = .75 + .25 * seg(rp, .3, .6); sw.userData.glow.forEach((d, i) => d.material.color.setRGB(1.6, 1.15, .6).multiplyScalar(gl * (.92 + .08 * Math.sin(t * 3 + i))));
    L1.intensity = 30 * (.94 + .06 * Math.sin(t * 5.3)); L2.intensity = 28;
    const on = seg(rp, .5, .8); beads.visible = on > .02;
    if (beads.visible) { const pa = beads.geometry.attributes.position; for (let i = 0; i < NB; i++) { wireCurves[i % 3].getPointAt((i / NB * 3 + t * .035) % 1, tmp); pa.setXYZ(i, tmp.x, tmp.y, tmp.z); } pa.needsUpdate = true; }
  }
  const sound = (rp, t) => ({ water: .25, rotation: .7, machinery: .8, electrical: .35 + .55 * seg(rp, .3, .7), wind: .2, sources: [{ kind: 'turbine', at: hallPt(0, 1.7, 2.6) }, { kind: 'flywheel', at: hallPt(0, 1.7, 7.2) }, { kind: 'generator', at: hallPt(0, 1.7, -3.2), hum: 50 }, { kind: 'switchboard', at: hallPt(4.6, 2, -7.5) }, { kind: 'wires', at: hallPt(0, 8.5, -60) }] });
  const info = rp => rp < .6
    ? { title: 'Elektrifiseringen', text: 'Vannkraften gjorde nye industrielle systemer mulige. Hver ny teknologi bygget videre på kunnskapen fra den forrige.', claims: [] }
    : { title: 'Rekonstruksjon, ikke dokumentasjon', text: 'Mølle og kraftstasjon er historisk inspirerte illustrasjoner, ikke dokumenterte anlegg. Overgangen mellom dem er filmisk: møllens maskiner drev ikke denne kraftstasjonen.', claims: [] };
  return { group, update, info, sound, keys: KEYS03, origin: LAND, env: { sp: .2, isolated: false, sea: .15 }, leave: () => { L1.intensity = L2.intensity = 0; show(scene, false); } };
}

export const HYDRO_ROOMS = { 2: buildRoom02, 3: buildRoom03 };
