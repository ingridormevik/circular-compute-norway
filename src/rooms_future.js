// Rooms 07, 08, 09 and 12, rebuilt 1-2 Dec 2026 (the first prototypes, a pipe arch on grass, a dark corridor, basins on a lawn and rings in fog,
// are in git history). Ingrid's direction: History Channel x National Geographic x Black Mirror x Hagen x Norskehavet #39; one continuous film.
//   07 Datakraft inne i fjellet: an old open-pit mine on the fjord (landkit.js QUARRY), a portal in its rock face, seawater pipes from the fjord,
//      power and cables into a tunnel. Existing technology, told as Lefdal tells it (operator information); the place is an illustration.
//   08 Anatomi av kunstig intelligens: the tunnel leads into a hall inside the mountain (the same place, 60-120 m of rock above): rows of server
//      modules, one server pulled out, and then the chip itself, a landscape of transistors and copper where the heat begins.
//   09 Energiens andre liv: a data centre and a land-based fish farm by the fjord, joined by insulated pipes; the camera follows the warm water
//      from the heat exchanger to the tanks. An illustration of the principle at Rjukan (Green Mountain and Hima Seafood, operator information).
//   12 Norges neste industrielle kapittel: the converted platform at dusk; Hagen's roots, old cables and golden threads grow from its jacket into
//      the sea; the fish; the whole film's visual languages in one place.
// All are illustrations. No point lights are added (a new light makes every material recompile).
import * as THREE from 'three';
import { U } from './shared.js';
import { V, rnd, seed, TAU, vn3, lerp, NOISE } from './util.js';
import { beadMaterial, beadPoints, half, hz, DECK_Y } from './platform.js';
import { LAND, shoreX, ground, show, land } from './rooms_land.js';
import { QUARRY } from './landkit.js';
import { seg, makeFish, pipe, bar } from './roomkit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flowLine, flowCurve } from './flows.js';
import { fishGeometry, fishMaterial } from './fish.js';
import { rootBundle, laidCables, tube } from './hagen_roots.js';
import { insulator } from './machine_kit.js';
import { pooled } from './lightpool.js';
import { rackDoorMat, floorTileMat, trayMat } from './racks.js';
// a seeded generator for procedural textures (3 Dec): identical pictures on every load, so before/after stills compare like with like
let _ps = 1234567; const prng = () => { _ps = (_ps * 16807) % 2147483647; return (_ps - 1) / 2147483646; };

const keys = list => list.map(([sp, p, l, f]) => ({ sp, pos: V(...p), look: V(...l), fov: f }));
const M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const box = (w, h, d, mat, x, y, z) => M(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const STEEL = new THREE.MeshStandardMaterial({ color: new THREE.Color(.16, .17, .18), roughness: .45, metalness: .75 });
const DARK = new THREE.MeshStandardMaterial({ color: new THREE.Color(.035, .04, .045), roughness: .6, metalness: .5 });
const CONC = new THREE.MeshStandardMaterial({ color: new THREE.Color(.34, .33, .31), roughness: .92, metalness: 0 });
const PIPE_C = new THREE.MeshStandardMaterial({ color: new THREE.Color(.14, .27, .34), roughness: .45, metalness: .5 });
const PIPE_W = new THREE.MeshStandardMaterial({ color: new THREE.Color(.44, .25, .12), roughness: .45, metalness: .5 });
const COPPER = new THREE.MeshStandardMaterial({ color: new THREE.Color(.6, .34, .18), roughness: .3, metalness: .95 });

// rock: flat-shaded facets with vertex colours (grey, a faint green, darker seams), seen from inside or outside
const ROCK = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, flatShading: true, side: THREE.DoubleSide });
// 3 Dec (material depth): the facets keep their form; the surface gets world-space detail: bedding strata, a fine grain and patches of grey-green
// lichen on the faces that look up (none in the tunnel and the hall, where the vertex colours are darker anyway)
ROCK.onBeforeCompile = s => {
  s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;');
  s.fragmentShader = 'varying vec3 vWP;\n' + NOISE + '\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    float st = .5 + .5 * sin(vWP.y * 1.7 + fbm(vWP.xz * .08) * 6.);
    float gr = fbm(vWP.xz * .9 + vWP.y * .7);
    float li = smoothstep(.62, .8, fbm(vWP.xz * .35 + vWP.y * .2 + 7.)) * smoothstep(.2, .7, normalize(cross(dFdx(vWP), dFdy(vWP))).y);
    diffuseColor.rgb *= (.8 + .2 * st) * (.86 + .28 * gr);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .32, .22), li * .4);`);
};
// 3 Dec (Ingrid's walkthrough: "the mountain entrance and cave are particularly unconvincing; the tunnel needs substantially better rock"): room 07
// only (the hall in room 08 is approved and keeps ROCK). Smooth shading over a much finer mesh, and a two-scale bump from world-space noise, so the
// face reads as fractured, weathered rock instead of facets; the same strata, grain and lichen as ROCK.
const ROCK7 = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, side: THREE.DoubleSide });
ROCK7.onBeforeCompile = s => {
  s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;');
  s.fragmentShader = 'varying vec3 vWP;\n' + NOISE + '\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    float st = .5 + .5 * sin(vWP.y * 1.7 + fbm(vWP.xz * .08) * 6.);
    float gr = fbm(vWP.xz * .9 + vWP.y * .7);
    float li = smoothstep(.62, .8, fbm(vWP.xz * .35 + vWP.y * .2 + 7.)) * smoothstep(.2, .7, abs(normalize(cross(dFdx(vWP), dFdy(vWP))).y));
    diffuseColor.rgb *= (.78 + .22 * st) * (.82 + .36 * gr);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .32, .22), li * .4);`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { float hb = fbm(vWP.xz * .45 + vWP.y * .38) * .7 + fbm(vWP.zy * 2.1 + vWP.x * 1.3) * .3;
      vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
      vec3 grad = sign(det) * (dFdx(hb) * r1 + dFdy(hb) * r2) * .24; normal = normalize(abs(det) * normal - grad); }`);
};
ROCK7.customProgramCacheKey = () => 'ccn-rock7';
function rockColour(g, k = 1) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = vn3(x * .15, y * .2, z * .15), o = vn3(x * .03, y * .05, z * .03);
    const g0 = (.2 + .16 * n) * k; c[i * 3] = g0 * (1 + .25 * (o - .5)); c[i * 3 + 1] = g0 * (1.04 + .18 * o); c[i * 3 + 2] = g0 * .92; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
// a horseshoe tunnel or hall along -x from x0 to x1, floor at y0: two rough walls, a rough vault, a concrete floor
function cavern(x0, x1, y0, r, wallH, z0, mat = ROCK, det = 1) {
  const L = x0 - x1, grp = new THREE.Group(), nx = Math.max(6, Math.round(L / 2.5 * det));
  const vault = new THREE.PlaneGeometry(L, Math.PI * r, nx, Math.round(24 * det)), q = vault.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), a = (q.getY(i) / (Math.PI * r) + .5) * Math.PI, d = 1 + .07 * (vn3(x * .25, a * 3, 1) - .5) + .035 * (vn3(x * 1.1, a * 9, 2) - .5) + (det > 1 ? .03 * (vn3(x * 3.1, a * 26, 3) - .5) : 0);
    q.setXYZ(i, x1 + L / 2 + x, y0 + wallH + Math.sin(a) * r * d, z0 + Math.cos(a) * r * d); }
  rockColour(vault); vault.computeVertexNormals(); grp.add(new THREE.Mesh(vault, mat));
  for (const s of [-1, 1]) { const w = new THREE.PlaneGeometry(L, wallH, nx, Math.round(3 * det * 2) || 3), p = w.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x1 + L / 2 + x, y0 + wallH / 2 + y, z0 + s * r * (1 + .05 * (vn3(x * .3, y * .3, s) - .5) + (det > 1 ? .025 * (vn3(x * 2.7, y * 2.9, s + 4) - .5) : 0))); }
    rockColour(w); w.computeVertexNormals(); grp.add(new THREE.Mesh(w, mat)); }
  grp.add(box(L, .3, r * 2, CONC, x1 + L / 2, y0 - .15, z0));
  return grp;
}

const QX = QUARRY.x, QZ = QUARRY.z, FY = QUARRY.floor;              // the quarry floor (LAND-local)
const PORTAL_X = QX - 58, TUN_END = QX - 124, HALL0 = TUN_END, HALL1 = HALL0 - 72;

/* ============================ Room 07 · Datakraft inne i fjellet ============================ */
export function buildRoom07(scene) {
  land(scene); seed(707);
  const group = new THREE.Group(); group.position.copy(LAND); group.visible = false; scene.add(group);
  // the rock face at the back of the pit: an arc of benches (an old mine is worked in steps), with the portal cut into its foot
  { const NA = 175, NY = 66, P = [], I = [], hole = (a, y) => Math.abs(a) < .1 && y < FY + 11.5;   // 3 Dec: 2.5 x finer (was 70 x 26), one more octave of fracture
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NA; i++) { const a = lerp(-1.25, 1.25, i / NA), y = FY + j / NY * 56, bench = (y - FY) / 9 * 2.4, n = 2.2 * vn3(a * 6, y * .2, 1) + .8 * vn3(a * 30, y, 2) + .45 * vn3(a * 95, y * 3.1, 3);
      P.push(QX - Math.cos(a) * (58 + bench + n), y, QZ + Math.sin(a) * (52 + bench + n)); }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const a = lerp(-1.25, 1.25, (i + .5) / NA), y = FY + (j + .5) / NY * 56; if (hole(a, y)) continue; const k = j * (NA + 1) + i; I.push(k, k + 1, k + NA + 1, k + 1, k + NA + 2, k + NA + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); rockColour(g, 1.1); g.computeVertexNormals(); group.add(new THREE.Mesh(g, ROCK7)); }
  // the portal: a concrete arch frame with wing walls
  { const s = new THREE.Shape(); s.moveTo(-7, 0); s.lineTo(-7, 11); s.lineTo(7, 11); s.lineTo(7, 0); s.lineTo(4.3, 0); s.lineTo(4.3, 5); s.absarc(0, 5, 4.3, 0, Math.PI, false); s.lineTo(-4.3, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: false, curveSegments: 24 }); g.rotateY(-Math.PI / 2); const pm = new THREE.Mesh(g, CONC); pm.position.set(PORTAL_X + .7, FY, QZ); group.add(pm);
    for (const sz of [-1, 1]) { const w = box(12, 6, .8, CONC, PORTAL_X + 6, FY + 3, QZ + sz * 7.4); w.rotation.y = sz * .25; group.add(w); } }
  // the tunnel, its lamps and the cables on its wall (Hagen's cables, the gold pulse is the power)
  group.add(cavern(PORTAL_X + .2, TUN_END, FY, 4.3, 3.2, QZ, ROCK7, 2.6));
  const lamps = []; for (let x = PORTAL_X - 4; x > TUN_END; x -= 6) lamps.push({ p: [x, FY + 7.3, QZ], s: .5, c: [1, .82, .55] });
  group.add(beadPoints(lamps, beadMaterial({ base: 1.4 })));
  group.add(laidCables([0, 1, 2, 3].map(i => ({ pts: [V(TUN_END - 2, FY + 4.6 - i * .22, QZ + 3.9), V(PORTAL_X - 2, FY + 4.6 - i * .22, QZ + 3.9), V(PORTAL_X + 6, FY + .3, QZ + 5.5 + i * .3), V(QX + 10, FY + .3, QZ + 40), V(QX + 30, FY + 6, QZ + 70)], r: .07, col: [1, 0, 5, 1][i] })), { seed: 71, thread: 'gold' }));
  // 3 Dec (Ingrid: "reuse the actual systems responsible for [the final scene's] aesthetic"): Hagen's roots, cables and gold threads from room 12,
  // where the old mine meets its new use: draped over the portal frame outside the opening (|z| > 4.8, the arch is 4.3), and along the tunnel walls
  // (z = 3.3 to 3.6, growing towards the wall; the camera runs down the middle)
  { const starts = []; for (const sz of [-1, 1]) for (let k = 0; k < 3; k++) starts.push({ p: V(PORTAL_X + 1.6, FY + 10.7 - k * .5, QZ + sz * (4.9 + k * .8)), dir: V(.5, -.55, sz * .25) });
    group.add(rootBundle({ starts, seed: 7070, roots: 16, len: [3, 8], r0: [.05, .13], cables: 8, threads: .7, down: .2 }).group);
    for (let x = PORTAL_X - 10, i = 0; x > TUN_END + 6; x -= 17, i++) { const sz = i % 2 ? 1 : -1;
      group.add(rootBundle({ starts: [{ p: V(x, FY + 7.2, QZ + sz * 3.3), dir: V(-.3, -.5, sz * .4) }, { p: V(x - 1.5, FY + 6.8, QZ + sz * 3.6), dir: V(.3, -.6, sz * .3) }], seed: 7100 + i, roots: 6, len: [2, 5], r0: [.03, .08], cables: 4, threads: .7, down: .25 }).group); } }
  // seawater from the fjord to the hall and back: two pipes along the pit floor, down into the water
  const shore = shoreX(QZ, -1);
  const run = s => [V(HALL0 - 6, FY + 1, QZ - 2.6 + s * .9), V(PORTAL_X - 3, FY + 1, QZ - 2.6 + s * .9), V(PORTAL_X + 12, FY + .9, QZ - 5 + s * 1.2), V(QX + 40, FY + .9, QZ - 8 + s * 1.2), V(shore + 6, 1.6, QZ - 10 + s * 1.2), V(shore + 40, -6, QZ - 12 + s * 1.2), V(shore + 90, -22, QZ - 16 + s * 1.2)];
  const pipes = [-1, 1].map(s => { const t = tube(run(s), .7, .7, 14, { round: true, flex: 0, step: .6 }); group.add(new THREE.Mesh(t.g, s < 0 ? PIPE_C : PIPE_W)); return t.curve; });
  // 3 Dec, the living network (src/flows.js) in the same language as the platform and the hall: cold seawater from the fjord into the mountain,
  // warm water back out (the curves are drawn hall -> fjord, so both are reversed: cold pulses run in drawing order, warm against it)
  pipes.forEach((c, k) => group.add(flowCurve(new THREE.CatmullRomCurve3([...c.points].reverse(), false, 'centripetal'), .78, k ? 'warm' : 'cold', 220)));
  for (let i = 1; i < 9; i++) { const p = pipes[0].getPointAt(i / 12); if (p.y > 1.2) group.add(box(.5, p.y - 1, 3.4, STEEL, p.x, (p.y + 1) / 2 - .4, p.z + .6)); }
  const flowMat = beadMaterial({ base: 1.5 }), NF = 46, flows = pipes.map((c, k) => { const b = beadPoints(Array.from({ length: NF }, () => ({ p: [0, 0, 0], s: .6, c: k ? [1, .55, .2] : [.35, .85, 1] })), flowMat); group.add(b); return { b, c, dir: k ? 1 : -1 }; });
  // the transformer yard: power from the grid into the mountain
  for (let k = 0; k < 2; k++) { const x = QX + 10 + k * 9, z = QZ + 38; group.add(box(3.4, 3, 2.6, STEEL, x, FY + 1.5, z)); for (let f = 0; f < 9; f++) group.add(box(.06, 2.4, 1.4, STEEL, x - 1.9, FY + 1.6, z - 1.2 + f * .3)); for (let b = 0; b < 3; b++) { const ins = insulator(4); ins.position.set(x - .9 + b * .9, FY + 3, z); group.add(ins); } }
  const tmp = V();
  // The terrain now has a real tunnel opening; keep the landscape stable through entry.
  function update(t, rp) { show(scene, true); for (const f of flows) { const pa = f.b.geometry.attributes.position; for (let i = 0; i < NF; i++) { f.c.getPointAt(((i / NF + t * .05 * f.dir) % 1 + 1) % 1, tmp); pa.setXYZ(i, tmp.x, tmp.y, tmp.z); } pa.needsUpdate = true; } }
  const KEYS = keys([
    [0.00, [QX + 160, 34, QZ + 90], [QX - 20, 14, QZ], 42], [0.28, [QX + 85, 15, QZ + 30], [QX - 40, 8, QZ - 4], 42], [0.52, [QX + 25, 7, QZ + 12], [PORTAL_X, 7, QZ], 44],
    [0.76, [PORTAL_X + 14, 5.4, QZ + 1.5], [PORTAL_X - 10, 5.6, QZ], 50], [1.00, [PORTAL_X - 30, 5.2, QZ], [TUN_END - 10, 5.2, QZ], 56],
  ]);
  const info = rp => ({ title: 'Datakraft inne i fjellet', text: 'Et gammelt gruvebrudd som illustrasjon av prinsippet: sjøvann fra fjorden og strøm inn i fjellet.', claims: ['c07-lefdal'] });
  const sound = rp => ({ water: .7 - .5 * rp, rotation: 0, machinery: .3 + .4 * rp, electrical: .4 * rp, wind: .4 * (1 - rp), sources: [{ kind: 'portal', at: V(LAND.x + PORTAL_X, FY + 4, LAND.z + QZ) }] });
  return { group, update, leave: () => show(scene, false), info, sound, keys: KEYS, origin: LAND, env: { sp: 7.4, isolated: false, sea: .15 } };
}

/* ============================ Room 08 · Anatomi av kunstig intelligens ============================ */
const ledMat = new THREE.ShaderMaterial({
  uniforms: { time: U.time, audio: U.audio },
  vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float time,audio;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 g=vUv*vec2(9.,72.);vec2 c=fract(g)-.5,id=floor(g);float r=h(id);float on=step(.55,fract(time*(.3+r*1.7)+r*9.));float d=smoothstep(.16,.05,length(c*vec2(1.,1.8)));
    vec3 col=mix(vec3(.25,.85,1.),vec3(1.,.62,.25),step(.82,r));gl_FragColor=vec4(vec3(.012,.014,.016)+step(.06,fract(vUv.y*20.))*.04+col*d*on*(.9+audio*1.6)*2.2,1.);}`,
});
// the chip: silicon with a warm glow where the transistors switch; the glow follows the activity and the sound
const dieMat = new THREE.ShaderMaterial({
  uniforms: { time: U.time, audio: U.audio, heat: { value: 0 } },
  vertexShader: `varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float time,audio,heat;varying vec2 vP;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 cell=floor(vP/9.);float r=h(cell),act=step(.55,fract(time*(.2+r*.9)+r*7.));vec2 f=fract(vP/9.)-.5;float street=step(.44,max(abs(f.x),abs(f.y)));
    float grid=step(.92,fract(vP.x*.9))+step(.92,fract(vP.y*.9));vec3 c=vec3(.02,.022,.03)+vec3(.05,.07,.09)*grid*.3+vec3(.03,.025,.02)*street;
    c+=vec3(1.,.42,.12)*act*(1.-street)*heat*(.45+audio*.6)*(.6+.4*sin(time*3.+r*20.));gl_FragColor=vec4(c,1.);}`,
});
export function buildRoom08(scene) {
  seed(808);
  const group = new THREE.Group(); group.position.copy(LAND); group.visible = false; scene.add(group);
  const dm = new THREE.Object3D();
  group.add(cavern(HALL0 + .5, HALL1, FY, 10, 4, QZ));
  // ten server modules along the walls, their long side open to the aisle (racks facing the aisle)
  const XS = [0, 1, 2, 3, 4].map(i => HALL0 - 7.5 - i * 12.6), NR = 19;
  const rackGeo = new THREE.BoxGeometry(.58, 2.2, .78), rackMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.025, .027, .03), roughness: .4, metalness: .7 });
  const racks = new THREE.InstancedMesh(rackGeo, rackMat, 10 * NR), faces = new THREE.InstancedMesh(new THREE.PlaneGeometry(.52, 2.06), rackDoorMat, 10 * NR);
  let k = 0;
  for (const s of [-1, 1]) for (const x of XS) {
    const z = QZ + s * 6.6;
    group.add(box(12.2, .3, 2.44, STEEL, x, FY + .15, z), box(12.2, .08, 2.44, STEEL, x, FY + 2.9, z), box(12.2, 2.6, .06, DARK, x, FY + 1.6, z + s * 1.19));
    for (const e of [-1, 1]) group.add(box(.06, 2.6, 2.44, DARK, x + e * 6.07, FY + 1.6, z));
    for (let i = 0; i < NR; i++) { const rx = x - 5.4 + i * .6; dm.position.set(rx, FY + .3 + 1.1, z + s * .2); dm.rotation.set(0, 0, 0); dm.updateMatrix(); racks.setMatrixAt(k, dm.matrix); dm.position.z = z - s * .2 - s * .4; dm.rotation.y = s > 0 ? Math.PI : 0; dm.updateMatrix(); faces.setMatrixAt(k++, dm.matrix); }
    for (const [dz, mat] of [[.5, PIPE_C], [.8, PIPE_W]]) group.add(M(new THREE.CylinderGeometry(.09, .09, 12.2, 10).rotateZ(Math.PI / 2), mat, x, FY + 3.15, z + s * dz));
  }
  group.add(racks, faces);
  // 3 Dec ("racks, cable management, lighting and cooling physically connected"): the hall's own infrastructure. Behind each row two cooling
  // headers (cold supply, warm return) on steel supports, with a branch down into every module's roof pipes; over the aisle edge of each row a
  // cable ladder on hangers, with the power and fibre dropping into every module; linear luminaires over the aisle; painted walkway lines.
  { const bins = new Map(), put = (mat, g) => { if (!bins.has(mat)) bins.set(mat, []); bins.get(mat).push(g.index ? g.toNonIndexed() : g); };
    const LUM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.92, .96, 1).multiplyScalar(1.6) }), PAINT = new THREE.MeshStandardMaterial({ color: new THREE.Color(.7, .55, .08), roughness: .7 });
    const xa = HALL0 + .5, xb = XS[4] - 7;
    const run = (mat, pts, r) => { for (let i = 0; i < pts.length - 1; i++) { put(mat, pipe(pts[i], pts[i + 1], r)); const L = pts[i].distanceTo(pts[i + 1]);
      for (let f = 0; f < L; f += 4) { const a = V().lerpVectors(pts[i], pts[i + 1], f / L), b = V().lerpVectors(pts[i], pts[i + 1], Math.min(1, (f + .1) / L)); put(STEEL, pipe(a, b, r * 1.35)); } }
      pts.slice(1, -1).forEach(p => put(mat, new THREE.SphereGeometry(r * 1.02, 12, 8).translate(p.x, p.y, p.z)));
      group.add(flowLine(pts, r * 1.12, mat === PIPE_W ? 'warm' : 'cold')); };     // the living network (flows.js)
    for (const s of [-1, 1]) {
      const zc = QZ + s * 8.7, zw = QZ + s * 9.2, yc = FY + 4.4, yw = FY + 4.9;
      run(PIPE_C, [V(xa, yc, zc), V(xb, yc, zc)], .22); run(PIPE_W, [V(xa, yw, zw), V(xb, yw, zw)], .22);
      for (let x = xa - 2; x > xb; x -= 6) { put(STEEL, new THREE.BoxGeometry(.2, 5.4, .2).translate(x, FY + 2.7, QZ + s * 9.6)); put(STEEL, bar(V(x, FY + 4.15, QZ + s * 9.6), V(x, FY + 4.15, QZ + s * 8.4), .16)); put(STEEL, bar(V(x, FY + 4.65, QZ + s * 9.6), V(x, FY + 4.65, QZ + s * 8.9), .16)); }
      for (const x of XS) { const z = QZ + s * 6.6, xe = x + 5.6;
        run(PIPE_C, [V(xe, yc, zc), V(xe, yc, z + s * .5), V(xe, FY + 3.15, z + s * .5)], .09);
        run(PIPE_W, [V(xe + .4, yw, zw), V(xe + .4, yw, z + s * .8), V(xe + .4, FY + 3.15, z + s * .8)], .09); }
      // the cable ladder over the aisle edge of the row, on hangers from the rock
      const zl = QZ + s * 4.7, yl = FY + 3.7, nrm = V(0, 0, .3);
      put(trayMat, bar(V(xa, yl, zl + .3), V(xb, yl, zl + .3), .04, .12)); put(trayMat, bar(V(xa, yl, zl - .3), V(xb, yl, zl - .3), .04, .12));
      for (let x = xa; x > xb; x -= .45) put(trayMat, new THREE.BoxGeometry(.04, .03, .6).translate(x, yl - .05, zl));
      put(DARK, new THREE.BoxGeometry(xa - xb, .12, .46).translate((xa + xb) / 2, yl + .02, zl));
      for (let x = xa - 1; x > xb; x -= 3) for (const dz of [-.3, .3]) put(STEEL, new THREE.CylinderGeometry(.02, .02, 7, 5).translate(x, yl + 3.5, zl + dz));
      for (const x of XS) for (let k = 0; k < 3; k++) put(DARK, pipe(V(x + 5.2 - k * .25, yl, zl), V(x + 5.2 - k * .25, FY + 2.95, QZ + s * 5.6), .04, 6));
      group.add(flowLine([V(xa, yl + .1, zl + .1), V(xb, yl + .1, zl + .1)], .06, 'power'), flowLine([V(xa, yl + .1, zl - .12), V(xb, yl + .1, zl - .12)], .03, 'data'));
      for (const x of XS) group.add(flowLine([V(x + 5.7, yl + .1, zl + .1), V(x + 5.2, yl, zl), V(x + 5.2, FY + 2.95, QZ + s * 5.6)], .045, 'power'), flowLine([V(x + 5.5, yl + .1, zl - .12), V(x + 4.7, yl, zl), V(x + 4.7, FY + 2.95, QZ + s * 5.6)], .045, 'data'));
      put(PAINT, new THREE.BoxGeometry(xa - xb, .01, .12).translate((xa + xb) / 2, FY + .012, QZ + s * 4.6));
      // linear luminaires over the aisle, every 4 m, on two hangers each
      for (let x = xa - 2; x > xb; x -= 4) { put(STEEL, new THREE.BoxGeometry(2.4, .08, .22).translate(x, FY + 5.6, QZ + s * 2.4)); put(LUM, new THREE.BoxGeometry(2.3, .02, .14).translate(x, FY + 5.55, QZ + s * 2.4));
        for (const dx of [-1, 1]) put(STEEL, new THREE.CylinderGeometry(.015, .015, 6, 4).translate(x + dx, FY + 8.6, QZ + s * 2.4)); }
    }
    for (const [mat, geos] of bins) group.add(new THREE.Mesh(mergeGeometries(geos), mat)); }
  group.add(laidCables([0, 1, 2, 3, 4, 5].map(i => ({ pts: [V(HALL0, FY + 7.5 - i * .2, QZ + (i % 2 ? 4.4 : -4.4)), V((HALL0 + HALL1) / 2, FY + 7.2 - i * .2, QZ + (i % 2 ? 4.6 : -4.6)), V(HALL1 + 2, FY + 7.5 - i * .2, QZ + (i % 2 ? 4.4 : -4.4))], r: i < 3 ? .08 : .035, col: [1, 0, 5, 2, 3, 6][i] })), { seed: 88, thread: 'gold' }));
  group.add(laidCables([0, 1].map(i => ({ pts: [V(HALL0, FY + 6.6, QZ + (i ? 3.6 : -3.6)), V(HALL1 + 2, FY + 6.6, QZ + (i ? 3.6 : -3.6))], r: .03, col: 2 })), { seed: 89, thread: 'data' }));
  const lamps = []; for (let x = HALL0 - 3; x > HALL1; x -= 5) lamps.push({ p: [x, FY + 12.6, QZ], s: .45, c: [.85, .92, 1] });
  group.add(beadPoints(lamps, beadMaterial({ base: 1.2 })));
  // one server pulled out into the aisle: the tray, the board, eight accelerators under copper cold plates, coolant tubes, memory, fans
  const SX = XS[2] + .3, SY = FY + 1.32, SZ = QZ - 6.6 + 1.6, server = new THREE.Group(); server.position.set(SX, SY, SZ); group.add(server);
  // 3 Dec (realism pass): a liquid-cooled accelerator tray. Steel chassis with side walls; a circuit board with fine traces; eight accelerators,
  // each a package under a copper cold plate with two quick-disconnect fittings; black coolant hoses from every plate to a supply manifold (blue)
  // and a return manifold (warm) that leave along the side wall toward the rack's rear connectors; two banks of memory with heat spreaders;
  // a wall of five fans with grilles and blades. Merged per material.
  const gpus = [];
  { const bins = new Map(), put = (mat, g) => { if (!bins.has(mat)) bins.set(mat, []); bins.get(mat).push(g.index ? g.toNonIndexed() : g); };
    const bx = (mat, w, h, d, x, y, z) => put(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
    const pcbMap = typeof document === 'undefined' ? null : (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#0c3324'; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) { x.strokeStyle = `rgba(${60 + prng() * 40},${120 + prng() * 50},80,${.25 + prng() * .35})`; x.lineWidth = prng() < .8 ? 1 : 2; x.beginPath(); let px = prng() * 512, py = prng() * 512; x.moveTo(px, py); for (let k = 0; k < 3; k++) { if (prng() < .5) px += (prng() - .5) * 120; else py += (prng() - .5) * 120; x.lineTo(px, py); } x.stroke(); }
      for (let i = 0; i < 500; i++) { x.fillStyle = prng() < .5 ? '#c9a04a' : prng() < .5 ? '#1a1a1a' : '#d8d8d0'; const s = 2 + prng() * 6; x.fillRect(prng() * 512, prng() * 512, s, s * (.4 + prng())); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
    const PCB = new THREE.MeshStandardMaterial({ color: 0xffffff, map: pcbMap, roughness: .55, metalness: .1 }), PKG = new THREE.MeshStandardMaterial({ color: new THREE.Color(.03, .03, .03), roughness: .35, metalness: .4 });
    const HOSE = new THREE.MeshStandardMaterial({ color: new THREE.Color(.015, .015, .016), roughness: .55, metalness: 0 }), ALU = new THREE.MeshStandardMaterial({ color: new THREE.Color(.55, .56, .57), roughness: .35, metalness: .9 });
    bx(STEEL, .56, .012, .86, 0, .006, 0); for (const s of [-1, 1]) bx(STEEL, .006, .05, .86, s * .277, .03, 0); bx(STEEL, .56, .05, .006, 0, .03, .427);
    put(PCB, new THREE.PlaneGeometry(.52, .7).rotateX(-Math.PI / 2).translate(0, .0135, .04));
    for (let i = 0; i < 8; i++) { const x = -.18 + (i % 4) * .12, z = -.2 + Math.floor(i / 4) * .2; gpus.push(V(x, .07, z));
      bx(PKG, .1, .006, .12, x, .017, z); bx(COPPER, .086, .018, .096, x, .029, z); for (let f = 0; f < 9; f++) bx(COPPER, .003, .006, .09, x - .036 + f * .009, .041, z);
      for (const [dz, mz] of [[-.025, .135], [.025, .16]]) { put(ALU, new THREE.CylinderGeometry(.006, .006, .016, 10).translate(x, .05, z + dz));
        const cv = new THREE.CatmullRomCurve3([V(x, .056, z + dz), V(x, .075, z + dz + .01), V(x + .02, .08, (z + dz + mz) / 2 + .02), V(x + .03, .072, mz)]); put(HOSE, new THREE.TubeGeometry(cv, 14, .0045, 6, false)); } }
    put(PIPE_C, new THREE.CylinderGeometry(.008, .008, .5, 10).rotateZ(Math.PI / 2).translate(.0, .072, .135)); put(PIPE_W, new THREE.CylinderGeometry(.008, .008, .5, 10).rotateZ(Math.PI / 2).translate(.0, .072, .16));
    for (const [mz, mat] of [[.135, PIPE_C], [.16, PIPE_W]]) put(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.25, .072, mz), V(.262, .072, mz - .04), V(.262, .072, -.3), V(.262, .05, -.425)]), 16, .008, 8, false));
    for (const bank of [-1, 1]) for (let i = 0; i < 8; i++) { const x = bank * .14 + (i - 3.5) * .016; bx(PKG, .006, .006, .13, x, .016, .3); bx(PCB, .0025, .03, .128, x, .034, .3); bx(ALU, .0042, .026, .12, x, .034, .3); }
    for (let i = 0; i < 5; i++) { const x = -.2 + i * .1, z = -.375; for (const s of [-1, 1]) { bx(PKG, .006, .07, .04, x + s * .044, .048, z); bx(PKG, .094, .006, .04, x, .048 + s * .032, z); }
      put(PKG, new THREE.CylinderGeometry(.012, .012, .03, 14).rotateX(Math.PI / 2).translate(x, .048, z));
      for (let b = 0; b < 7; b++) { const a = b / 7 * Math.PI * 2; put(PKG, new THREE.BoxGeometry(.03, .008, .002).rotateX(.5).translate(.022, 0, 0).rotateZ(a).translate(x, .048, z)); }
      for (const r of [.02, .032]) put(ALU, new THREE.TorusGeometry(r, .0012, 4, 24).translate(x, .048, z + .022)); }
    for (const [mat, geos] of bins) server.add(new THREE.Mesh(mergeGeometries(geos), mat)); }
  server.add(beadPoints(gpus.map(g => ({ p: [g.x, .09, g.z], s: .03, c: [1, .55, .2] })), beadMaterial({ base: 1.2 })));
  // the chip: a landscape of transistors and copper in the dark, reached through a cut (a separate place deeper in the mountain)
  const C0 = V(HALL1 - 260, FY, QZ), chip = new THREE.Group(); chip.position.copy(C0); group.add(chip);
  chip.add(M(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), dieMat));
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, 3, 7), new THREE.MeshStandardMaterial({ color: new THREE.Color(.18, .2, .24), roughness: .35, metalness: .8 }), 2600);
  const gates = new THREE.InstancedMesh(new THREE.BoxGeometry(14, .9, .7), new THREE.MeshStandardMaterial({ color: new THREE.Color(.45, .4, .32), roughness: .35, metalness: .9 }), 1100);
  let nf = 0, ng = 0;
  for (let bx = -12; bx < 12; bx++) for (let bz = -12; bz < 12; bz++) { if (rnd() < .25) continue; const cx = bx * 9 + 4.5, cz = bz * 9 + 4.5, n = 5 + (rnd() * 5 | 0);
    for (let i = 0; i < n && nf < 2600; i++) { dm.position.set(cx - 3 + i * .8, 1.5, cz); dm.rotation.set(0, 0, 0); dm.scale.set(1, .6 + rnd() * .5, 1); dm.updateMatrix(); fins.setMatrixAt(nf++, dm.matrix); }
    for (let j = 0; j < 2 && ng < 1100; j++) { dm.position.set(cx, 3.4, cz - 2 + j * 4); dm.scale.set(1, 1, 1); dm.updateMatrix(); gates.setMatrixAt(ng++, dm.matrix); } }
  fins.count = nf; gates.count = ng; chip.add(fins, gates);
  const wire = (y, dir, n, w) => { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(dir ? 220 : w, w * .7, dir ? w : 220), COPPER, n); for (let i = 0; i < n; i++) { const o = -108 + i * (216 / n); dm.position.set(dir ? 0 : o, y, dir ? o : 0); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); } chip.add(im); };
  wire(9, 1, 60, .9); wire(16, 0, 34, 1.6); wire(27, 1, 16, 3.2);
  const vias = new THREE.InstancedMesh(new THREE.CylinderGeometry(.35, .35, 14, 8), COPPER, 500); for (let i = 0; i < 500; i++) { dm.position.set(rnd(-105, 105), 16, rnd(-105, 105)); dm.scale.set(1, 1, 1); dm.updateMatrix(); vias.setMatrixAt(i, dm.matrix); } chip.add(vias);
  const NB = 260, cur = beadPoints(Array.from({ length: NB }, () => ({ p: [0, 0, 0], s: .9, c: [1, .78, .4] })), beadMaterial({ base: 1.8 })); chip.add(cur);
  const lanes = Array.from({ length: NB }, () => ({ dir: rnd() < .5, o: Math.round(rnd(-25, 25)) * 3.6, y: rnd() < .6 ? 9.7 : 16.9, sp: rnd(6, 18), ph: rnd(0, 220) }));
  const NH = 900, heatP = beadPoints(Array.from({ length: NH }, () => ({ p: [0, 0, 0], s: 1.1, c: [1, .45, .15] })), beadMaterial({ base: 1.4 })); chip.add(heatP);
  const hs = Array.from({ length: NH }, () => ({ x: rnd(-100, 100), z: rnd(-100, 100), sp: rnd(2, 6), ph: rnd(0, 40) }));
  const env = { sp: 7.5, isolated: true, sea: 1 };
  function update(t, rp) {
    show(scene, false);                                                    // inside the mountain: the landscape outside is not drawn
    const inChip = rp > .55 && rp < .86; chip.visible = inChip; dieMat.uniforms.heat.value = seg(rp, .6, .8);
    if (inChip) {
      const pa = cur.geometry.attributes.position; for (let i = 0; i < NB; i++) { const l = lanes[i], u = ((l.ph + t * l.sp) % 220) - 110; pa.setXYZ(i, l.dir ? u : l.o, l.y, l.dir ? l.o : u); } pa.needsUpdate = true;
      const hp = heatP.geometry.attributes.position, hk = seg(rp, .62, .82); for (let i = 0; i < NH; i++) { const h = hs[i], y = ((h.ph + t * h.sp) % 40) * hk; hp.setXYZ(i, h.x + Math.sin(t + i) * .8, 2 + y, h.z); } hp.needsUpdate = true;
    }
  }
  // two cuts through black, each with a fully black plateau of ±.005 in which the camera changes place
  const cut = (rp, c) => Math.min(1, Math.max(0, 1 - (Math.abs(rp - c) - .005) / .014));
  const dip = rp => Math.max(cut(rp, .555), cut(rp, .86));
  const KEYS = keys([
    [0.00, [HALL0 + 18, FY + 5.2, QZ], [HALL0 - 20, FY + 4.5, QZ], 56], [0.16, [HALL0 - 6, FY + 4.4, QZ + 1.2], [HALL0 - 40, FY + 2.8, QZ - 2], 54], [0.32, [XS[2] + 4, FY + 2.6, QZ - 1.6], [XS[2], FY + 1.8, QZ - 5.6], 50],
    [0.46, [SX + .55, SY + .55, SZ + .6], [SX, SY + .05, SZ - .05], 40], [0.551, [SX + .16, SY + .2, SZ + .14], [SX - .02, SY + .07, SZ - .06], 36],
    [0.559, [C0.x + 120, C0.y + 40, C0.z + 120], [C0.x, C0.y + 4, C0.z], 46], [0.66, [C0.x + 30, C0.y + 6, C0.z + 40], [C0.x - 20, C0.y + 2, C0.z], 50], [0.76, [C0.x - 10, C0.y + 12.5, C0.z + 6], [C0.x - 60, C0.y + 18, C0.z], 54], [0.856, [C0.x - 40, C0.y + 34, C0.z - 20], [C0.x - 100, C0.y + 10, C0.z], 52],
    [0.864, [XS[0] + 2, FY + 3.4, QZ + 2], [XS[0], FY + 3.1, QZ - 6], 50], [1.00, [XS[3], FY + 6, QZ + 1], [XS[1], FY + 2.2, QZ - 3], 54],
  ]);
  const info = rp => ({ title: 'Anatomi av kunstig intelligens', text: 'Serverne, brikken og varmen. Illustrasjon.', claims: ['c08-menon'] });
  const sound = rp => ({ water: .2, rotation: 0, machinery: .6, electrical: .9, wind: 0, sources: [{ kind: 'racks', at: V(LAND.x + XS[2], FY + 1.5, LAND.z + QZ) }] });
  return { group, update, dip, info, sound, keys: KEYS, origin: LAND, env, leave: () => {} };
}

/* ============================ Room 09 · Energiens andre liv ============================ */
export function buildRoom09(scene) {
  land(scene); seed(909);
  const group = new THREE.Group(); group.position.copy(LAND); group.visible = false; scene.add(group);
  const Z1 = -440, Z2 = -545, sx = z => shoreX(z, 1);
  // the data centre: a long low hall on a concrete pad, dark ribbed walls, dry coolers on the roof; the heat exchanger and the heat pump beside it
  const DX = sx(Z1) + 34, DY = ground(DX, Z1) + .2, dc = new THREE.Group(); dc.position.set(DX, DY, Z1); group.add(dc);
  dc.add(box(36, 3, 18, CONC, 0, -1.4, 0), box(30, 7, 13, DARK, 0, 3.5, 0), box(30.4, .4, 13.4, STEEL, 0, 7.2, 0));
  for (let i = 0; i < 26; i++) dc.add(box(.12, 7, .2, STEEL, -14.8 + i * 1.18, 3.5, 6.55));
  for (let i = 0; i < 6; i++) { dc.add(box(3.6, 1.2, 2.4, STEEL, -11 + i * 4.4, 8, -2.2)); dc.add(M(new THREE.CylinderGeometry(.9, .9, .12, 20), DARK, -11 + i * 4.4, 8.66, -2.2)); }
  const winL = []; for (let i = 0; i < 12; i++) winL.push({ p: [-13 + i * 2.4, 5.6, 6.7], s: .35, c: [.4, .9, 1] }); dc.add(beadPoints(winL, beadMaterial({ base: 1.1 })));
  const hx = new THREE.Group(); hx.position.set(-20, 0, 2); dc.add(hx);
  for (let i = 0; i < 22; i++) hx.add(box(.05, 2.2, 1.6, STEEL, -1.2 + i * .11, 1.4, 0)); hx.add(box(.4, 2.8, 2, STEEL, -1.5, 1.4, 0), box(.4, 2.8, 2, STEEL, 1.3, 1.4, 0));
  hx.add(M(new THREE.CylinderGeometry(.8, .8, 3.4, 18).rotateZ(Math.PI / 2), STEEL, 0, 1, -2.6), M(new THREE.CylinderGeometry(.55, .6, 1.2, 16), DARK, 1.6, .6, -2.6));
  // the fish farm: an open steel hall with a roof, four round tanks, trout circling
  const FX = sx(Z2) + 30, FY2 = ground(FX, Z2) + .2, farm = new THREE.Group(); farm.position.set(FX, FY2, Z2); group.add(farm);
  farm.add(box(40, 2.6, 34, CONC, 0, -1.2, 0));
  for (const x of [-18, -6, 6, 18]) for (const z of [-15, 15]) farm.add(box(.4, 8, .4, STEEL, x, 4, z));
  for (const x of [-18, -6, 6, 18]) farm.add(box(.35, .6, 30.4, STEEL, x, 8.2, 0));
  for (const s of [-1, 1]) { const r = box(38, .2, 17, new THREE.MeshStandardMaterial({ color: new THREE.Color(.18, .19, .19), roughness: .6, metalness: .4, side: THREE.DoubleSide }), 0, 9.6, s * 8); r.rotation.x = s * .18; farm.add(r); }
  // 5 Dec (portfolio): clear tank water, the trout visible through it; slow rings of current and fine ripples (world space) catch the hall lamps.
  // Was an opaque dark mirror disc that hid the fish and read as plastic.
  const water = new THREE.MeshStandardMaterial({ color: new THREE.Color(.05, .16, .16), roughness: .06, metalness: .1, transparent: true, opacity: .58, depthWrite: false });
  water.onBeforeCompile = sh => {
    sh.uniforms.time = U.time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq;').replace('#include <project_vertex>', '#include <project_vertex>\nvWq=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float time;varying vec3 vWq;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 q=vWq.xz;
        float h=sin(q.x*3.1+time*1.1)*.35+sin(q.y*2.7-time*.9+q.x*.6)*.35+sin((q.x+q.y)*7.3-time*2.3)*.12;
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 grad=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*.35; normal=normalize(abs(det)*normal-grad); }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      { float f=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.); gl_FragColor.a=mix(.58,.92,f); }`);
  };
  water.customProgramCacheKey = () => 'ccn-tankwater';
  // 3 Dec: farmed rainbow trout (src/fish.js 'trout'), about 0.5 m, instead of stretched spheres
  const fishGeo = fishGeometry('trout'), fishMat = fishMaterial('trout', U.time);
  const tanks = [[-10, -7.5], [10, -7.5], [-10, 7.5], [10, 7.5]], NFI = 60, fish = new THREE.InstancedMesh(fishGeo, fishMat, tanks.length * NFI); fish.frustumCulled = false; farm.add(fish);
  const fo = Array.from({ length: tanks.length * NFI }, (_, i) => ({ tk: Math.floor(i / NFI), r: rnd(1.2, 5), y: rnd(-.9, -.15), a: rnd(0, TAU), k: rnd(.7, 1.3) }));
  for (const [x, z] of tanks) { farm.add(M(new THREE.CylinderGeometry(6, 6, 1.8, 56, 1, true), new THREE.MeshStandardMaterial({ color: new THREE.Color(.3, .31, .3), roughness: .5, metalness: .4, side: THREE.DoubleSide }), x, .9, z)); farm.add(M(new THREE.TorusGeometry(6, .1, 8, 56).rotateX(Math.PI / 2), STEEL, x, 1.8, z)); farm.add(M(new THREE.CircleGeometry(5.95, 56).rotateX(-Math.PI / 2), water, x, 1.55, z)); }
  // the twin pipe: warm water from the heat exchanger to the farm, cooled water back (the operator: it "is returned to us and integrated back into our cooling process")
  const run = s => { const a = V(DX - 20, DY + 1.2, Z1 + 2 + s * .7), b = V(FX - 18, FY2 + 1.2, Z2 - 9 + s * .7), pts = [a]; for (let i = 1; i < 10; i++) { const u = i / 10, x = lerp(a.x, b.x, u) - Math.sin(u * Math.PI) * 14, z = lerp(a.z, b.z, u); pts.push(V(x, Math.max(ground(x, z) + 1.4, 1.6), z + s * .7)); } pts.push(b); return pts; };
  const curves = [-1, 1].map(s => { const t = tube(run(s), .32, .32, 12, { round: true, flex: 0, step: .5 }); group.add(new THREE.Mesh(t.g, s > 0 ? PIPE_W : PIPE_C)); return t.curve; });
  // 3 Dec, the living network: warm water from the data centre to the fish farm, cooled water back (curves drawn data centre -> farm; reversed)
  curves.forEach((c, k) => group.add(flowCurve(new THREE.CatmullRomCurve3([...c.points].reverse(), false, 'centripetal'), .36, k ? 'warm' : 'cold', 200)));
  for (let i = 1; i < 14; i++) { const p = curves[0].getPointAt(i / 14), g0 = ground(p.x, p.z); group.add(box(.25, Math.max(.3, p.y - g0), 2, STEEL, p.x, (p.y + g0) / 2 - .2, p.z + .7)); }
  const flowMat = beadMaterial({ base: 1.6 }), NB = 60, flows = curves.map((c, k) => { const b = beadPoints(Array.from({ length: NB }, () => ({ p: [0, 0, 0], s: .5, c: k ? [1, .55, .2] : [.35, .85, 1] })), flowMat); group.add(b); return { b, c, dir: k ? 1 : -1 }; });
  // two lamps under the roof of the fish hall, borrowed from the fixed light pool (slots 2 and 3; room 03 is never on screen at the same time)
  const hallLamps = [-8, 8].map((x, i) => { const L = pooled(2 + i, 0xffd2a0, 0, 26, 1.4); L.position.set(x, 8.6, 0); farm.add(L); return L; });
  farm.add(beadPoints([-8, 8].map(x => ({ p: [x, 8.4, 0], s: .7, c: [1, .85, .6] })), beadMaterial({ base: 2 })));
  const dm = new THREE.Object3D(), tmp = V();
  function update(t) {
    show(scene, true); hallLamps.forEach(L => { L.intensity = 40; });
    for (const f of flows) { const pa = f.b.geometry.attributes.position; for (let i = 0; i < NB; i++) { f.c.getPointAt(((i / NB + t * .035 * f.dir) % 1 + 1) % 1, tmp); pa.setXYZ(i, tmp.x, tmp.y, tmp.z); } pa.needsUpdate = true; }
    fo.forEach((f, i) => { const [x, z] = tanks[f.tk], a = f.a + t * .35 * f.k; dm.position.set(x + Math.cos(a) * f.r, 1.55 + f.y, z + Math.sin(a) * f.r); dm.rotation.set(0, -a, 0); dm.scale.setScalar(.5 * f.k); dm.updateMatrix(); fish.setMatrixAt(i, dm.matrix); }); fish.instanceMatrix.needsUpdate = true;
  }
  const mid = curves[1].getPointAt(.5);
  const KEYS = keys([
    [0.00, [DX + 40, DY + 24, Z1 + 46], [DX - 6, DY + 3, Z1], 44], [0.22, [DX - 8, DY + 4, Z1 + 16], [DX - 20, DY + 1.6, Z1 + 2], 46],
    [0.42, [mid.x + 9, mid.y + 3.4, mid.z + 14], [mid.x, mid.y + .6, mid.z - 10], 46], [0.62, [FX - 26, FY2 + 6, Z2 + 6], [FX - 6, FY2 + 1.4, Z2 - 4], 46],
    [0.82, [FX - 2, FY2 + 6, Z2 + 23], [FX + 4, FY2 + 1.2, Z2 - 2], 50], [1.00, [FX - 45, FY2 + 22, Z2 + 42], [FX, FY2 + 2, Z2], 44],      // out through the open side, never through the roof
  ]);
  const info = rp => ({ title: 'Energiens andre liv', text: 'Illustrasjon av prinsippet på Rjukan: varme fra et datasenter til et landbasert oppdrettsanlegg.', claims: ['c09-rjukan'] });
  const sound = rp => ({ water: .7, rotation: .1, machinery: .4, electrical: .2, wind: .3, sources: [{ kind: 'tanks', at: V(LAND.x + FX, FY2 + 1, LAND.z + Z2) }] });
  return { group, update, leave: () => { hallLamps.forEach(L => { L.intensity = 0; }); show(scene, false); }, info, sound, keys: KEYS, origin: LAND, env: { sp: 7.8, isolated: false, sea: .15 } };
}

/* ============================ Room 12 · Norges neste industrielle kapittel ============================ */
export function buildRoom12(scene, sea) {
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  // roots, old cables and threads grow from the jacket of the converted platform into the sea (Hagen, Norskehavet #39, at the scale of the steel)
  const anchors = [];
  for (const y of [DECK_Y - 2, 6, -7]) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) anchors.push({ p: V(sx * half(y), y, sz * hz(y)), out: V(sx, 0, sz).normalize() });
  anchors.forEach((a, i) => {
    const b = rootBundle({ starts: [{ p: V(0, 0, 0), dir: a.out.clone().multiplyScalar(.6).add(V(0, -.8, 0)) }], seed: 1200 + i, roots: 4, len: [5, 11], r0: [.06, .16], cables: 4, threads: .7, water: 0, down: .14 });
    b.group.scale.setScalar(3.2); b.group.position.copy(a.p); group.add(b.group);
  });
  const fishA = sea ? makeFish(group, sea, 70, V(0, -22, 0), 26) : null, fishB = sea ? makeFish(group, sea, 40, V(10, -40, 14), 18) : null;
  function update(t, rp) { if (fishA) { fishA.update(t, 1); fishB.update(t, seg(rp, .1, .4)); } }
  const KEYS = keys([
    [0.00, [30, -42, 32], [8, -34, 8], 50], [0.25, [26, -16, 24], [8, 0, 8], 50], [0.45, [42, 12, 38], [0, 24, 0], 44],
    [0.65, [44, 30, 42], [0, 24, -4], 42], [0.82, [80, 46, 74], [0, 22, 0], 40], [1.00, [120, 60, 110], [0, 26, 0], 38],
  ]);
  const info = rp => ({ title: 'Norges neste industrielle kapittel', text: '', claims: ['c12-regj'] });
  const sound = rp => ({ water: .6, rotation: 0, machinery: .2, electrical: .3, wind: .5, sources: [{ kind: 'sea', at: V(0, 0, 0) }] });
  return { group, update, info, sound, keys: KEYS, origin: V(0, 0, 0), env: { sp: 7.0, isolated: false, sea: 1 }, leave: () => {} };
}

export const FUTURE_ROOMS = { 7: buildRoom07, 8: buildRoom08, 9: buildRoom09 };
