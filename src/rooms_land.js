// The shared landscape of the first rooms (a fjord, mountains, forest, two falls), and rooms 01 and 04. Rooms 02 and 03 (the mill and the hydroelectric hall) are in
// rooms_hydro.js and stand in the same landscape. The landscape is built once, in the journey's own light and sea.
// These rooms illustrate the situations in Ingrid's script (nature before industry, the telephone kiosk that lost its function); they state no facts and carry no claims.
// What is proposed (room 04, the second half) is marked as a proposal in the words. No box buildings; the forest is cleared 36 m around every camera path.
// Status: draft (DRAFT_ROOMS in knowledge.js); behind ?draft=1 until Ingrid has approved the stills.
import * as THREE from 'three';
import { V, seed, clamp } from './util.js';
import { beadMaterial, beadPoints } from './platform.js';
import { flowLine } from './flows.js';
import { seg } from './roomkit.js';
import { pooled } from './lightpool.js';
import { landH, QUARRY, buildTerrain, buildForest, buildFall, buildStream, buildMast } from './landkit.js';
import { redKiosk } from './machine_kit.js';

export const LAND = V(1500, 0, -1500);
export const ground = (x, z) => Math.max(landH(x, z), 0);
// where the shore is (height 2 m) on one side of the fjord at depth z; sign -1 = left wall, +1 = right wall
export function shoreX(z, sign) { let x = 0; while (landH(sign * x, z) < 2 && x < 900) x += 2; return sign * x; }
const keys = list => list.map(([sp, p, l, f]) => ({ sp, pos: V(...p), look: V(...l), fov: f }));
const above = (x, z, clear) => ground(x, z) + clear;

// the places of the fjord (all local to LAND), computed once from the height function
const zA = -430, sA = -1, shA = shoreX(zA, sA);                         // room 01: the fall on the left wall
const zB = -690, sB = 1, shB = shoreX(zB, sB);                          // rooms 02 and 03: the fall that feeds the mill, on the right wall
export const WHEEL = V(shB + sB * 24, ground(shB + sB * 24, zB) + 3.6, zB);        // the water wheel's centre (room 02)
export const HALL = V(WHEEL.x + 6, 0, WHEEL.z - 58);                                // the hydroelectric hall (room 03)
HALL.y = Math.max(ground(HALL.x, HALL.z), ground(HALL.x + 6, HALL.z + 10), ground(HALL.x - 6, HALL.z - 10)) + .5;
export const SITE5 = V(shoreX(-640, -1), 0, -640);                                          // room 05: Hegreneset's quay on the left wall (local to LAND)
const kz0 = -150, KN = 6, kioskPos = i => { const z = kz0 - i * 30, x = shoreX(z, sB) + 14 + (i % 2) * 5; return V(x, ground(x, z), z); };
const roadX = z => shoreX(z, sB) + 4;                                    // the camera follows the shore road, just beside the kiosks
const mastZ = kz0 - KN * 30 - 30, mastX = shoreX(mastZ, sB) + 60;

const KEYS01 = keys([
  [0.00, [40, 16, 330], [0, 42, -520], 42], [0.22, [-20, 20, 40], [-110, 36, -380], 42],
  [0.42, [shA + 95, 26, zA + 125], [shA - 30, 24, zA], 38], [0.60, [shA + 70, 20, zA + 80], [shA - 70, 28, zA - 10], 38],
  [0.80, [50, 54, -360], [-30, 46, -860], 44], [1.00, [15, 76, -240], [-40, 44, -900], 44],
]);
// the road section of room 04: one key every 22 m along the shore road, the camera 3.6 m above the highest ground within 12 m, looking down the row of kiosks
const roadKey = (sp, z) => { const x = roadX(z), y = Math.max(ground(x, z), ground(roadX(z + 12), z + 12), ground(roadX(z - 12), z - 12)) + 3.6; return [sp, [x, y, z], [kioskPos(Math.min(KN - 1, Math.max(0, Math.round((kz0 - z) / 30) + 2))).x, 3, z - 130], 40]; };
const KEYS04 = keys([
  roadKey(0.00, kz0 + 16), roadKey(0.07, kz0 + 2), roadKey(0.14, kz0 - 14), roadKey(0.21, kz0 - 30), roadKey(0.28, kz0 - 48), roadKey(0.35, kz0 - 70), roadKey(0.42, kz0 - 92),
  [0.47, [kioskPos(3).x - 4.2, ground(kioskPos(3).x - 4.2, kioskPos(3).z + 1) + 1.75, kioskPos(3).z + 1.4], [kioskPos(3).x, ground(kioskPos(3).x, kioskPos(3).z) + 1.45, kioskPos(3).z], 36],
  [0.51, [roadX(kz0 - 130), above(roadX(kz0 - 130), kz0 - 130, 26), kz0 - 130], [mastX, ground(mastX, mastZ) + 30, mastZ], 42],
  [0.55, [roadX(kz0 - 170), above(roadX(kz0 - 170), kz0 - 170, 32), kz0 - 170], [mastX, ground(mastX, mastZ) + 34, mastZ], 42],
  // after the documented reuse: back on the road, looking along the row of kiosks to the mast, while they come alive one after the other (the proposal)
  [0.62, [roadX(kz0 + 12) - 6, above(roadX(kz0 + 12) - 6, kz0 + 12, 7), kz0 + 12], [kioskPos(3).x, ground(kioskPos(3).x, kioskPos(3).z) + 4, kioskPos(3).z - 20], 40],
  [0.74, [roadX(kz0 - 70) - 7, above(roadX(kz0 - 70) - 7, kz0 - 70, 8), kz0 - 70], [mastX, ground(mastX, mastZ) + 42, mastZ], 42],
  [0.86, [roadX(kz0 - 150) - 10, above(roadX(kz0 - 150) - 10, kz0 - 150, 12), kz0 - 150], [mastX, ground(mastX, mastZ) + 40, mastZ], 44],
  [1.00, [roadX(kz0 - 185) - 18, above(roadX(kz0 - 185) - 18, kz0 - 185, 26), kz0 - 185], [mastX - 10, ground(mastX, mastZ) + 32, mastZ + 30], 44],]);
// 36 m clear of trees around every camera path of rooms 01 and 04, and wide clearings round the mill, the hall and the pole line (rooms 02 and 03, rooms_hydro.js)
const pathPoints = ks => { const c = new THREE.CatmullRomCurve3(ks.map(k => k.pos.clone()), false, 'centripetal'); return c.getPoints(120).map(p => ({ x: p.x, z: p.z, r: 36 })); };
const CLEAR = [...pathPoints(KEYS01), ...pathPoints(KEYS04),
  { x: shA + sA * 100, z: zA, r: 60 }, { x: mastX, z: mastZ, r: 30 }, { x: SITE5.x - 50, z: SITE5.z, r: 150 },
  { x: WHEEL.x + 4, z: WHEEL.z - 6, r: 70 }, { x: QUARRY.x + 20, z: QUARRY.z, r: 95 }, { x: HALL.x, z: HALL.z + 2, r: 58 }, { x: HALL.x, z: HALL.z - 34, r: 46 }, { x: HALL.x, z: HALL.z - 70, r: 44 }, { x: WHEEL.x, z: WHEEL.z + 40, r: 50 },
  // 3 Dec (Ingrid's walkthrough: "the camera passes through trees" in room 09): room 09's data centre (z -440), twin pipe and fish farm (z -545)
  // stand on the right shore, and its camera path was not cleared
  { x: shoreX(-440, 1) + 40, z: -420, r: 90 }, { x: shoreX(-490, 1) + 25, z: -490, r: 75 }, { x: shoreX(-545, 1) + 15, z: -520, r: 95 }];

let shared = null;
export function land(scene) {
  if (shared) return shared;
  seed(4242);
  const root = new THREE.Group(); root.position.copy(LAND); root.visible = false; scene.add(root);
  const terrain = buildTerrain(root);
  const fallA = buildFall(root, { xTop: shA + sA * 190, xFoot: shA + sA * 8, z: zA, width: 7 });
  const fallB = buildFall(root, { xTop: shB + sB * 190, xFoot: shB + sB * 41, z: zB, width: 6 });          // ends 17 m from the wheel; a flume carries the water the rest of the way
  // the water system: a stream from the mountain to each fall, the water that leaves the falls and the mill, all running into the fjord. Rooms 01, 02 and 03 share it, so the
  // water that is a landscape in room 01 is the same water that turns the wheel in room 02.
  const STREAMS = [
    [[shA - 440, zA + 50], [shA - 390, zA - 8], [shA - 335, zA + 34], [shA - 285, zA - 6], [shA - 235, zA + 14], [shA - 192, zA]],                       // to fall A
    [[shA - 8, zA], [shA + 6, zA + 4], [shA + 22, zA + 3]],                                                                                          // from fall A into the fjord
    [[shB + 450, zB + 40], [shB + 395, zB - 10], [shB + 340, zB + 30], [shB + 290, zB - 4], [shB + 240, zB + 12], [shB + 192, zB]],                  // to fall B
    [[WHEEL.x - 4, zB], [shB + 8, zB + 2], [shB - 4, zB + 4], [shB - 16, zB + 5]],                                                                   // the mill's tail-race into the fjord
  ];
  const streamMeshes = STREAMS.map(p => buildStream(root, p, { width: 2.8 }));
  const samples = STREAMS.flatMap(p => { const c = new THREE.CatmullRomCurve3(p.map(([x, z]) => V(x, 0, z))); return c.getPoints(Math.max(4, Math.round(c.getLength() / 8))).map(v => [v.x, v.z]); });
  const forest = buildForest(root, { avoid: CLEAR, streams: samples });
  shared = { root, terrain, forest, fallA, fallB, streamMeshes };
  return shared;
}
export const show = (scene, on) => { if (on || shared) land(scene).root.visible = on; };

/* ============================ room 01 · Før industrien ============================ */
export function buildRoom01(scene) {
  land(scene); const group = new THREE.Group(); group.position.copy(LAND); group.visible = false; scene.add(group);
  const update = () => show(scene, true);
  const sound = () => ({ water: .5, rotation: 0, machinery: 0, electrical: 0, wind: .6, sources: [{ kind: 'fall', at: V(shA - 60, 12, zA) }, { kind: 'fjord', at: V(0, 0, -300) }] });   // sound hooks for the later sound-design phase (nothing plays)
  const info = () => ({ title: 'Før industrien', text: 'Hver industrielle revolusjon har etterlatt seg noe. Hva om fremtidens industri kunne begynne med fortidens ressurser?', claims: [] });
  return { group, update, info, sound, keys: KEYS01, origin: LAND, env: { sp: .2, isolated: false, sea: .15 }, leave: () => show(scene, false) };
}

/* ============================ room 04 · Kommunikasjonsrevolusjonen ============================ */
export function buildRoom04(scene) {
  land(scene); const group = new THREE.Group(); group.position.copy(LAND); group.visible = false; scene.add(group);
  // coastal gravel road & stone curbing along the kiosks so they sit in a real landscape, not bare slope
  {
    const rPts = [], rIdx = [];
    for (let i = 0; i <= 40; i++) {
      const z = kz0 + 30 - i * ((kz0 + 30 - (mastZ - 10)) / 40), cx = roadX(z) + 5;
      for (const dx of [-3.4, 3.4]) { const x = cx + dx; rPts.push(x, ground(x, z) + .08, z); }
      if (i) { const a = (i - 1) * 2; rIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rPts, 3));
    rg.setIndex(rIdx); rg.computeVertexNormals();
    group.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: new THREE.Color(.085, .082, .078), roughness: .95, metalness: .04 })));
  }
  const kiosks = [];
  const LIB = new Set([1, 3]);                                                                  // two kiosks as lesekiosker, the documented adaptive reuse
  const plinthMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.13, .125, .12), roughness: .9 });
  for (let i = 0; i < KN; i++) {
    const p = kioskPos(i), k = redKiosk({ library: LIB.has(i) });
    k.position.copy(p); k.rotation.y = -Math.PI / 2 + (i % 2 ? .12 : -.1);
    const pl = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.4, 1.65), plinthMat);
    pl.position.set(p.x, p.y - .66, p.z); pl.rotation.y = k.rotation.y;
    group.add(pl); group.add(k); kiosks.push(k);
  }   // true size, 2.5 m
  // 3 Dec, the living network (src/flows.js 'data'; a visualisation of the telephone lines, which ran in the ground): from kiosk to kiosk and on
  // to the radio mast, following the terrain every 3 m
  { const way = [...kiosks.map((_, i) => kioskPos(i)), V(mastX, ground(mastX, mastZ), mastZ)], pts = [];
    for (let i = 0; i < way.length - 1; i++) { const a = way[i], b = way[i + 1], n = Math.max(2, Math.ceil(a.distanceTo(b) / 3)); for (let s = 0; s < n; s++) { const u = s / n, x = a.x + (b.x - a.x) * u - 1.4, z = a.z + (b.z - a.z) * u; pts.push(V(x, ground(x, z) + .12, z)); } }
    const e = way[way.length - 1]; pts.push(V(e.x, e.y + .12, e.z)); group.add(flowLine(pts, .07, 'data')); }
  // two road lamps: motivated light that shows the red of the kiosks from the front (the sun is behind them, in the north)
  // the two lamps borrow slots 0 and 1 of the fixed light pool (lightpool.js), so the number of lights in the scene never changes
  const lamps = [1.5, 4.5].map((i, slot) => { const p = kioskPos(Math.floor(i)), x = p.x - 7, post = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, 6, 8), new THREE.MeshStandardMaterial({ color: new THREE.Color(.08, .08, .08), roughness: .6, metalness: .6 })); post.position.set(x, ground(x, p.z) + 3, p.z - 15); group.add(post);
    const L = pooled(slot, 0xffc27a, 0, 34, 1.4); L.position.set(x, ground(x, p.z) + 6.2, p.z - 15); group.add(L); group.add(beadPoints([{ p: [x, ground(x, p.z) + 6.2, p.z - 15], s: 1.0, c: [1, .75, .4] }], beadMaterial({ base: 2.4 }))); return L; });
  const mast = buildMast({ h: 62 }); mast.position.set(mastX, ground(mastX, mastZ), mastZ); group.add(mast);
  const top = V(mastX, ground(mastX, mastZ) + 62, mastZ);
  // the proposal: thin lines from every kiosk to the mast, with light running along them
  const lines = kiosks.map(k => { const a = V().copy(k.position).add(V(0, 3, 0)); return new THREE.QuadraticBezierCurve3(a, V((a.x + top.x) / 2, Math.max(a.y, top.y) * .8 + 10, (a.z + top.z) / 2), top); });
  const lineObjs = lines.map(c => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(40)), new THREE.LineBasicMaterial({ color: new THREE.Color(.2, .85, .95), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); group.add(l); return l; });
  const NB = 12 * KN, bead = beadPoints(Array.from({ length: NB }, () => ({ p: [0, 0, 0], s: .5, c: [.35, 1, 1] })), beadMaterial({ base: 1.4 })); group.add(bead);
  const tmp = V();
  function update(t, rp) {
    show(scene, true); for (const L of lamps) L.intensity = 60;
    const lese = seg(rp, .42, .5), new1 = seg(rp, .68, .95);                    // documented reuse first (two kiosks keep a steady warm light and books), then the proposal: the others come alive one after the other
    const live = [0, 2, 4, 5], idx = i => live.indexOf(i);
    kiosks.forEach((k, i) => { const a = LIB.has(i) ? 0 : clamp(new1 * (live.length + 1) - idx(i), 0, 1), flick = LIB.has(i) ? 1 : rp < .42 ? (i % 3 === 1 ? .55 + .45 * Math.sin(t * 5 + i) : .85 + .15 * Math.sin(t * 7 + i * 3)) : (a > 0 ? 1 : .45 + .35 * Math.sin(t * 2.2 + i)); k.userData.setGlow(a, flick * (LIB.has(i) ? .75 + .25 * lese : 1)); });
    lineObjs.forEach((l, i) => { l.material.opacity = LIB.has(i) ? 0 : .5 * clamp(new1 * (live.length + 1) - idx(i), 0, 1); });
    bead.visible = new1 > .05; if (bead.visible) { const pa = bead.geometry.attributes.position; let j = 0; for (let i = 0; i < KN; i++) { const a = LIB.has(i) ? 0 : clamp(new1 * (live.length + 1) - idx(i), 0, 1); for (let b = 0; b < 12; b++, j++) { lines[i].getPointAt(a > .02 ? (b / 12 + t * .12) % 1 : 0, tmp); pa.setXYZ(j, tmp.x, tmp.y, tmp.z); } } pa.needsUpdate = true; }
    mast.userData.beacon.material.color.setRGB(3, .25, .15).multiplyScalar(.5 + .5 * Math.max(0, Math.sin(t * 2.4)));
  }
  const sound = (rp) => ({ water: .3, rotation: 0, machinery: 0, electrical: .2 + .5 * seg(rp, .5, .9), wind: .5, sources: [{ kind: 'kiosks', at: kioskPos(2) }, { kind: 'mast', at: V(mastX, ground(mastX, mastZ) + 30, mastZ) }] });   // sound hooks (nothing plays)
  const info = rp => rp < .42
    ? { title: 'Kommunikasjonsrevolusjonen', text: 'Telefonkiosken mistet sin opprinnelige funksjon. Men må en konstruksjon miste sin verdi når teknologien forandrer seg?', claims: ['c04-form'] }
    : rp < .64
      ? { title: 'Lesekiosk: et nytt liv', text: 'Telefonkiosker er allerede tatt i bruk som lesekiosker. Gi en bok, ta en bok.', claims: ['c04-lese', 'c04-form'] }
      : { title: 'Et forslag, ikke en løsning', text: 'Kunne telefonkiosken fått en ny funksjon som del av et fremtidig beredskapsnettverk? Bildet er en illustrasjon av et forslag.', claims: ['c04-forslag'] };
  return { group, update, info, sound, keys: KEYS04, origin: LAND, env: { sp: 7.0, isolated: false, sea: .15 }, leave: () => { for (const L of lamps) L.intensity = 0; show(scene, false); } };
}

export const LAND_ROOMS = { 1: buildRoom01, 4: buildRoom04 };