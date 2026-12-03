// Machine kit for the industrial rooms: a water wheel with its axle and piers, timber gears, a lantern pinion, a millstone, a Francis-type turbine casing, a
// generator, a flywheel, ceramic insulator stacks, bus bars, a switchboard, a timber truss and a Norwegian-style red telephone kiosk.
// Everything is built from turned, extruded and merged primitives with plausible dimensions and materials (painted iron, brass, oak, stone, porcelain). These are
// historically INSPIRED reconstructions, not copies of documented machines: the rooms that use them say so.
// Each builder returns a THREE.Group; moving parts are listed in group.userData.spin = [{ obj, axis, ratio }] so a room turns them from one angle.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, TAU, lerp, NOISE } from './util.js';

const std = (r, g, b, rough = .7, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(r, g, b), roughness: rough, metalness: metal, ...extra });
export const MAT = {
  oak: std(.32, .19, .095, .86), oakDark: std(.17, .105, .06, .88), iron: std(.07, .07, .075, .5, .85), ironOld: std(.1, .085, .07, .62, .75), brass: std(.55, .36, .1, .32, .95),
  stone: std(.2, .19, .17, .96), copper: std(.6, .27, .15, .35, .95), porcelain: std(.62, .6, .55, .25, .05), red: std(.5, .04, .035, .38, .25, { emissive: new THREE.Color(.09, .006, .005) }), redDark: std(.24, .02, .02, .45, .2),
  glass: std(.5, .62, .64, .05, .1, { transparent: true, opacity: .26, depthWrite: false }), marble: std(.5, .5, .48, .3, .05), steel: std(.3, .31, .32, .35, .9),
  rubber: std(.03, .03, .03, .85),
};
// 3 Dec (material depth, no new geometry): world-space surface detail in the shader. Oak gets grain, dark seams and weathering; iron gets rust
// patches (rougher than the bare metal); brass and copper tarnish; stone a speckle. One extension per material kind, so the shader count stays small.
const DETAIL = {
  wood: `float gr = sin((vWP.x * .7 + vWP.z * .7 + vWP.y * .15) * 38. + fbm(vWP.xz * 3. + vWP.y) * 7.); float wx = fbm(vWP.xz * .9 + vWP.y * 1.3);
    diffuseColor.rgb *= (.82 + .18 * gr) * (.75 + .45 * wx); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.7, .72, .75), smoothstep(.55, .8, fbm(vWP.xz * .4 + 9.)));`,
  iron: `float ru = smoothstep(.48, .72, fbm(vWP.xz * 1.6 + vWP.y * 2.1 + 3.)); float pit = fbm(vWP.xz * 14. + vWP.y * 11.);
    diffuseColor.rgb = mix(diffuseColor.rgb * (.85 + .3 * pit), vec3(.16, .075, .035) * (.7 + .5 * pit), ru * .75);`,
  tarnish: `float ta = smoothstep(.4, .8, fbm(vWP.xz * 2.2 + vWP.y * 2.4 + 5.)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.45, .5, .42), ta * .6);`,
  stone: `float sp = fbm(vWP.xz * 6. + vWP.y * 5.); diffuseColor.rgb *= .78 + .44 * sp;`,
};
const ROUGH = { iron: `roughnessFactor = mix(roughnessFactor, .92, smoothstep(.48, .72, fbm(vWP.xz * 1.6 + vWP.y * 2.1 + 3.)) * .8);`, wood: '', tarnish: '', stone: '' };
function detail(mat, kind) {
  mat.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = 'varying vec3 vWP;\n' + NOISE + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + DETAIL[kind]).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + ROUGH[kind]);
  };
  mat.customProgramCacheKey = () => 'ccn-detail-' + kind;
}
for (const [k, kind] of [['oak', 'wood'], ['oakDark', 'wood'], ['iron', 'iron'], ['ironOld', 'iron'], ['brass', 'tarnish'], ['copper', 'tarnish'], ['stone', 'stone']]) detail(MAT[k], kind);
const merge = list => mergeGeometries(list.map(g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; }));
const M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const along = (o, axis) => { if (axis === 'x') o.rotation.z = Math.PI / 2; else if (axis === 'z') o.rotation.x = Math.PI / 2; return o; };   // turn a Y-axis primitive onto an axis

/* a shaft along `axis` with collars */
export function shaft(len, r = .12, axis = 'z', mat = MAT.iron) {
  const g = new THREE.Group(); const s = along(M(new THREE.CylinderGeometry(r, r, len, 20), mat), axis); g.add(s);
  for (const f of [-.35, .35]) { const c = along(M(new THREE.CylinderGeometry(r * 1.5, r * 1.5, r * 1.2, 20), MAT.ironOld), axis); c.position[axis] = len * f; g.add(c); }
  return g;
}

/* a gear: a flat disc with a bore, spokes, a rim and teeth; axis along z */
export function gear(R, teeth, width, mat = MAT.oak, bore = .14, spokes = 6) {
  const parts = [];
  const rim = new THREE.Shape(); rim.absarc(0, 0, R * .93, 0, TAU, false); const hole = new THREE.Path(); hole.absarc(0, 0, R * .78, 0, TAU, true); rim.holes.push(hole);
  const rimG = new THREE.ExtrudeGeometry(rim, { depth: width, bevelEnabled: false, curveSegments: 40 }); rimG.translate(0, 0, -width / 2); parts.push(rimG);
  const hub = new THREE.CylinderGeometry(R * .2, R * .2, width * 1.3, 20); hub.rotateX(Math.PI / 2); parts.push(hub);
  for (let i = 0; i < spokes; i++) { const sp = new THREE.BoxGeometry(R * .8, R * .09, width * .7); sp.translate(R * .4, 0, 0); sp.rotateZ(i / spokes * TAU); parts.push(sp); }
  const toothW = TAU * R * .93 / teeth * .46;
  for (let i = 0; i < teeth; i++) { const t = new THREE.BoxGeometry(R * .11, toothW, width * .96); t.translate(R * .93 + R * .035, 0, 0); t.rotateZ(i / teeth * TAU); parts.push(t); }
  const g = new THREE.Group(); g.add(M(merge(parts), mat));
  return g;
}

/* a lantern pinion: two discs and a ring of staves, axis along y */
export function lanternPinion(R, h, staves = 10) {
  const g = new THREE.Group();
  for (const y of [-h / 2, h / 2]) g.add(M(new THREE.CylinderGeometry(R * 1.12, R * 1.12, .07, 24), MAT.oak, 0, y, 0));
  const sg = []; for (let i = 0; i < staves; i++) { const a = i / staves * TAU, c = new THREE.CylinderGeometry(R * .13, R * .13, h, 8); c.translate(Math.cos(a) * R, 0, Math.sin(a) * R); sg.push(c); }
  g.add(M(merge(sg), MAT.oakDark));
  return g;
}

/* a water wheel: two shrouds, spokes, paddles, hub, on an axle that runs along z. Radius r, width w. */
export function waterWheel(r = 2.9, w = 1.7, paddles = 18) {
  const g = new THREE.Group(), wheel = new THREE.Group(); g.add(wheel);
  const shroud = new THREE.CylinderGeometry(r, r, .16, 56, 1, true); shroud.rotateX(Math.PI / 2);
  for (const z of [-w / 2, w / 2]) { const s = M(shroud, MAT.oak, 0, 0, z); s.material = MAT.oak.clone(); s.material.side = THREE.DoubleSide; wheel.add(s); const ring = M(new THREE.TorusGeometry(r * .985, .035, 6, 56), MAT.iron, 0, 0, z); wheel.add(ring); const inner = M(new THREE.TorusGeometry(r * .8, .05, 6, 40), MAT.oakDark, 0, 0, z); wheel.add(inner); }
  const pg = [];
  for (let i = 0; i < paddles; i++) { const a = i / paddles * TAU; const b = new THREE.BoxGeometry(.07, r * .2, w); b.translate(r * .93, 0, 0); b.rotateZ(a + .18); pg.push(b); const b2 = new THREE.BoxGeometry(.05, r * .12, w); b2.translate(r * .86, 0, 0); b2.rotateZ(a - .1); pg.push(b2); }
  wheel.add(M(merge(pg), MAT.oak));
  const sp = []; for (let z of [-w * .38, w * .38]) for (let i = 0; i < 8; i++) { const s = new THREE.BoxGeometry(r * .92, .14, .09); s.translate(r * .46, 0, z); s.rotateZ(i / 8 * TAU + (z > 0 ? .2 : 0)); sp.push(s); }
  wheel.add(M(merge(sp), MAT.oak));
  const hub = along(M(new THREE.CylinderGeometry(.42, .42, w * 1.1, 24), MAT.ironOld), 'z'); wheel.add(hub);
  const axle = along(M(new THREE.CylinderGeometry(.2, .2, w * 3.4, 20), MAT.iron), 'z'); wheel.add(axle);
  for (const z of [-1, 1]) { const band = M(new THREE.TorusGeometry(.43, .04, 6, 24), MAT.iron, 0, 0, z * w * .52); wheel.add(band); }
  // piers: a stone block each side with a timber pillow block under the axle
  for (const z of [-1, 1]) { const pier = M(new THREE.BoxGeometry(.9, r * 1.15, .8), MAT.stone, 0, -r * .5 - .3, z * w * 1.35); g.add(pier); const blk = M(new THREE.BoxGeometry(.7, .32, .62), MAT.oakDark, 0, -.34, z * w * 1.35); g.add(blk); }
  g.userData.wheel = wheel; g.userData.spin = [{ obj: wheel, axis: 'z', ratio: 1 }]; g.userData.r = r; g.userData.w = w;
  return g;
}

/* a millstone in a wooden vat, with a hopper; axis y */
export function millstone(R = .95) {
  const g = new THREE.Group(), vat = new THREE.CylinderGeometry(R * 1.2, R * 1.2, .5, 36, 1, true), vm = M(vat, MAT.oak, 0, .05, 0); vm.material = MAT.oak.clone(); vm.material.side = THREE.DoubleSide; g.add(vm);
  const bed = M(new THREE.CylinderGeometry(R * 1.2, R * 1.2, .08, 36), MAT.oakDark, 0, -.2, 0); g.add(bed);
  const runner = new THREE.Group(); runner.add(M(new THREE.CylinderGeometry(R, R, .26, 40), MAT.stone, 0, .02, 0));
  const furrows = []; for (let i = 0; i < 12; i++) { const f = new THREE.BoxGeometry(R * .85, .02, .035); f.translate(R * .5, .16, 0); f.rotateY(i / 12 * TAU); furrows.push(f); } runner.add(M(merge(furrows), MAT.oakDark));
  g.add(runner); const hop = M(new THREE.CylinderGeometry(.12, .5, .6, 4, 1, true), MAT.oak, 0, 1.0, 0); hop.material = MAT.oak.clone(); hop.material.side = THREE.DoubleSide; hop.rotation.y = Math.PI / 4; g.add(hop);
  g.userData.runner = runner; return g;
}

/* a Francis-type turbine casing (spiral volute) with the shaft out along z, and a heavy flywheel */
export function turbine(R = 1.7) {
  const g = new THREE.Group();
  const vol = new THREE.TorusGeometry(R, R * .36, 24, 56, TAU * .88); vol.rotateZ(Math.PI * .56); g.add(M(vol, MAT.ironOld));
  g.add(M(new THREE.CylinderGeometry(R * .62, R * .62, R * .5, 36).rotateX(Math.PI / 2), MAT.iron, 0, 0, -R * .1));
  const inlet = new THREE.CylinderGeometry(R * .32, R * .4, R * 1.4, 24); inlet.rotateZ(Math.PI / 2); inlet.translate(-R * 1.9, -R * .55, 0); g.add(M(inlet, MAT.ironOld));
  const fl = new THREE.CylinderGeometry(R * .38, R * .38, .14, 24); fl.rotateZ(Math.PI / 2); fl.translate(-R * 2.65, -R * .55, 0); g.add(M(fl, MAT.iron));
  for (let i = 0; i < 12; i++) { const bolt = new THREE.CylinderGeometry(.045, .045, .09, 6); bolt.rotateZ(Math.PI / 2); const a = i / 12 * TAU; bolt.translate(-R * 2.7, -R * .55 + Math.cos(a) * R * .31, Math.sin(a) * R * .31); g.add(M(bolt, MAT.brass)); }
  const runner = new THREE.Group(); runner.add(M(new THREE.CylinderGeometry(R * .55, R * .55, R * .34, 24).rotateX(Math.PI / 2), MAT.brass)); g.add(runner); g.userData.runner = runner;
  return g;
}
export function flywheel(R = 1.6, w = .34) {
  const g = new THREE.Group(), body = gear(R, 0, w, MAT.iron, .12, 8); g.add(body);
  g.add(M(new THREE.TorusGeometry(R * .96, .11, 10, 56), MAT.ironOld)); return g;
}

/* a generator drum on a bed, axis along z, with brass bands and a terminal box */
export function generator(R = 1.1, L = 2.6) {
  const g = new THREE.Group(), drum = new THREE.Group(); g.add(drum);
  drum.add(along(M(new THREE.CylinderGeometry(R, R, L, 40), MAT.redDark), 'z'));
  for (const z of [-.42, 0, .42]) drum.add(M(new THREE.TorusGeometry(R * 1.005, .035, 8, 40), MAT.brass, 0, 0, z * L));
  for (const z of [-1, 1]) drum.add(along(M(new THREE.CylinderGeometry(R * .55, R * .55, .22, 28), MAT.iron, 0, 0, z * (L / 2 + .1)), 'z'));
  drum.add(along(M(new THREE.CylinderGeometry(.16, .16, L + 1.2, 16), MAT.steel), 'z'));
  g.add(M(new THREE.BoxGeometry(R * 2.3, .24, L * 1.2), MAT.iron, 0, -R - .1, 0));
  g.add(M(new THREE.BoxGeometry(.5, .32, .4), MAT.iron, 0, R + .12, 0)); g.userData.drum = drum; g.userData.spin = [{ obj: drum, axis: 'z', ratio: 1 }];
  return g;
}

/* ceramic insulator stack on a bar, and a copper bus bar */
export function insulator(n = 4, R = .17) {
  const g = new THREE.Group(); g.add(M(new THREE.CylinderGeometry(.04, .04, n * R * 1.1, 8), MAT.iron, 0, n * R * .55, 0));
  for (let i = 0; i < n; i++) g.add(M(new THREE.CylinderGeometry(R * (.7 + .3 * (i % 2)), R * .55, R * .5, 20), MAT.porcelain, 0, R * .3 + i * R * .9, 0));
  g.add(M(new THREE.SphereGeometry(R * .35, 12, 8), MAT.brass, 0, n * R * .95 + .05, 0)); return g;
}
export const busbar = (len) => M(new THREE.BoxGeometry(len, .09, .05), MAT.copper);

/* a switchboard: tall marble panels with dials, switches and a lit gauge each */
export function switchboard(panels = 4) {
  const g = new THREE.Group(), glow = [];
  for (let i = 0; i < panels; i++) {
    const x = (i - (panels - 1) / 2) * .95;
    g.add(M(new THREE.BoxGeometry(.9, 2.6, .12), MAT.marble, x, 1.3, 0)); g.add(M(new THREE.BoxGeometry(.96, .08, .16), MAT.oakDark, x, 2.62, 0));
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .05, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, .6), toneMapped: false })); dial.position.set(x, 1.95, .09); g.add(dial); glow.push(dial);
    g.add(M(new THREE.TorusGeometry(.2, .025, 8, 28), MAT.brass, x, 1.95, .09));
    const needle = M(new THREE.BoxGeometry(.015, .15, .02), MAT.iron, x, 1.95, .12); needle.rotation.z = .4 + i * .35; g.add(needle);
    for (let k = 0; k < 2; k++) { g.add(M(new THREE.CylinderGeometry(.05, .05, .13, 10).rotateX(Math.PI / 2), MAT.brass, x - .22 + k * .44, 1.2, .1)); g.add(M(new THREE.BoxGeometry(.05, .24, .03), MAT.iron, x - .22 + k * .44, 1.2, .17)); }
    g.add(M(new THREE.BoxGeometry(.5, .06, .06), MAT.copper, x, .55, .1));
  }
  g.userData.glow = glow; return g;
}

/* a king-post timber truss across `span`, with its tie beam, rafters, king post and struts */
export function truss(span = 9, rise = 2.8) {
  const g = new THREE.Group(), beam = (a, b, t = .22) => { const d = V().subVectors(b, a), m = M(new THREE.BoxGeometry(t, t, d.length()), MAT.oakDark); m.position.copy(a).addScaledVector(d, .5); m.lookAt(b); return m; };
  const L = V(-span / 2, 0, 0), Rr = V(span / 2, 0, 0), T = V(0, rise, 0), B = V(0, 0, 0);
  g.add(beam(L, Rr, .28), beam(L, T), beam(Rr, T), beam(B, T, .2), beam(V(-span * .25, 0, 0), V(0, rise * .5, 0), .16), beam(V(span * .25, 0, 0), V(0, rise * .5, 0), .16));
  return g;
}

/* The Norwegian red telephone kiosk, after Telegrafverkets hovedverksted's drawings TV-950 "Telefonkiosk" and TV-978 "Tak" (the 1933-38 variant, Georg Fredrik Fasting's
   design "RIKS", 1932), as read from the drawings on telenorkulturarv.no on 1 Dec 2026:
   - total height 2500 mm; a plain square body of about 1030 mm on a thin base plate on four feet;
   - a very low four-sided roof, 1132 x 1132 mm, rising only 80 mm over 984 mm, with a 30 mm turned-down edge, overhanging the body on all four sides;
   - under the roof a 350 mm band with the cut-out letters TELEFON, lit from inside, on all four sides (sans-serif capitals);
   - then 1070 mm of glass in a frame (one large pane per side; the door on one side with its hinges at the right and a pull bar along the lower edge of the glass);
   - and a 990 mm lower panel of sheet iron with horizontal grooved fields (ribs about 45 mm at about 110 mm spacing);
   - the original colour "en kraftig rød farge, men ikke så skinnende som signalrød", the interior blue-black, wired glass, an oak shelf and the apparatus on the back wall.
   Not read from the drawings: the exact door width, the hinge and lock hardware, the exact corner posts (here about 60 mm square), the rivet and seam detail (the 1933-38 plates are
   bent round the skeleton, so none is drawn). `library: true` is the documented adaptive reuse as a lesekiosk (shelves of books instead of the apparatus). */
let _telefonTex = null;
function telefonTexture() {
  if (_telefonTex || typeof document === 'undefined') return _telefonTex;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 340; const x = c.getContext('2d');
  x.fillStyle = '#3a0907'; x.fillRect(0, 0, 1024, 340);
  x.fillStyle = '#fff4dc'; x.font = '700 238px "Arial Narrow", Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (x.letterSpacing !== undefined) x.letterSpacing = '14px';
  x.fillText('TELEFON', 512, 176, 940);
  _telefonTex = new THREE.CanvasTexture(c); _telefonTex.colorSpace = THREE.SRGBColorSpace; _telefonTex.anisotropy = 4;
  return _telefonTex;
}
export function redKiosk({ library = false } = {}) {
  const g = new THREE.Group(), W = 1.03, h = W / 2, yG0 = 1.0, yG1 = 2.07, yTop = 2.42, post = .06;
  const interior = std(.015, .02, .035, .8, .1);
  g.add(M(new THREE.BoxGeometry(W + .02, .06, W + .02), MAT.iron, 0, .09, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(M(new THREE.BoxGeometry(.12, .06, .12), MAT.iron, x * (h - .08), .03, z * (h - .08)));
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(M(new THREE.BoxGeometry(post, yTop - .12, post), MAT.red, x * (h - post / 2), .12 + (yTop - .12) / 2, z * (h - post / 2)));
  const ribs = [], rails = [];
  for (const [nx, nz, ry] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) {
    const side = new THREE.Group(); side.rotation.y = ry; g.add(side);
    // lower sheet-iron panel with horizontal grooved fields
    side.add(M(new THREE.BoxGeometry(W - .04, yG0 - .12, .02), MAT.red, 0, .12 + (yG0 - .12) / 2, h - .012));
    for (let i = 0; i < 9; i++) { const r = new THREE.BoxGeometry(W - .1, .045, .016); r.translate(0, .19 + i * .098, h + .002); r.rotateY(ry); ribs.push(r); }
    // glass in a frame: one large pane per side
    const glassY = (yG0 + yG1) / 2, gh = yG1 - yG0;
    const pane = M(new THREE.PlaneGeometry(W - .16, gh - .1), MAT.glass, 0, glassY, h - .02); side.add(pane);
    side.add(M(new THREE.PlaneGeometry(W - .16, gh - .1), std(.02, .025, .03, .9, 0, { side: THREE.BackSide, transparent: true, opacity: .0 }), 0, glassY, h - .019));
    for (const [bw, bh, bx, by] of [[W - .08, .045, 0, yG0 + .02], [W - .08, .045, 0, yG1 - .02], [.05, gh, -(W / 2 - .06), glassY], [.05, gh, W / 2 - .06, glassY]]) { const r = new THREE.BoxGeometry(bw, bh, .035); r.translate(bx, by, h - .02); r.rotateY(ry); rails.push(r); }
    // the interior wall behind the glass, blue-black
    side.add(M(new THREE.PlaneGeometry(W - .1, gh), interior, 0, glassY, -h + .02 + (nz === 1 ? 0 : 0)));
  }
  g.add(M(merge(ribs), MAT.red)); g.add(M(merge(rails), MAT.red));
  // the door side (+z): a pull bar along the lower edge of the glass, hinges at the right
  g.add(M(new THREE.CylinderGeometry(.014, .014, W - .22, 8).rotateZ(Math.PI / 2), MAT.steel, 0, yG0 + .09, h + .03));
  for (const y of [yG0 + .12, yG1 - .12]) g.add(M(new THREE.CylinderGeometry(.02, .02, .09, 8), MAT.iron, h - .035, y, h));
  // the lit band with the letters, on all four sides
  const tex = telefonTexture();
  const letterMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.3, 1.0), map: tex || null, toneMapped: false });
  const bandMats = [];
  for (const [nx, nz, ry] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) {
    const m = M(new THREE.BoxGeometry(W - .02, yTop - yG1, .03), MAT.redDark, 0, (yG1 + yTop) / 2, h - .005); const side = new THREE.Group(); side.rotation.y = ry; side.add(m);
    const L = M(new THREE.PlaneGeometry(W - .08, yTop - yG1 - .04), letterMat, 0, (yG1 + yTop) / 2, h + .012); side.add(L); g.add(side);
  }
  // the roof: a four-sided pyramid 1132 mm square rising 80 mm, with a 30 mm turned-down edge
  const roof = new THREE.ConeGeometry(1.132 * Math.SQRT1_2, .08, 4); roof.rotateY(Math.PI / 4); g.add(M(roof, MAT.red, 0, yTop + .04, 0));
  for (const [x, z, ry] of [[0, 1, 0], [0, -1, 0], [1, 0, Math.PI / 2], [-1, 0, Math.PI / 2]]) { const e = M(new THREE.BoxGeometry(1.132, .03, .012), MAT.red, x * .566, yTop - .01, z * .566); e.rotation.y = ry; g.add(e); }
  g.add(M(new THREE.BoxGeometry(W + .02, .03, W + .02), MAT.redDark, 0, yTop - .015, 0));
  // inside: an oak shelf and the apparatus, or, as a lesekiosk, shelves of books
  const lamp = M(new THREE.BoxGeometry(.5, .04, .5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .9, .45), toneMapped: false }), 0, yG1 - .05, 0); g.add(lamp);
  if (!library) { g.add(M(new THREE.BoxGeometry(.5, .04, .22), MAT.oakDark, 0, 1.1, -h + .17)); g.add(M(new THREE.BoxGeometry(.16, .28, .1), MAT.iron, 0, 1.4, -h + .08)); }
  else {
    const cols = [[.55, .15, .12], [.12, .3, .45], [.6, .5, .15], [.2, .35, .2], [.5, .25, .1], [.15, .18, .3]];
    for (let r = 0; r < 4; r++) { const y = 1.05 + r * .26; g.add(M(new THREE.BoxGeometry(W - .16, .025, .22), MAT.oakDark, 0, y, -h + .15));
      let x = -(W - .2) / 2; for (let i = 0; i < 14 && x < (W - .2) / 2 - .04; i++) { const bw = .03 + ((i * 7 + r * 3) % 4) * .012, bh = .15 + ((i * 5 + r) % 4) * .025, c = cols[(i + r * 2) % cols.length]; g.add(M(new THREE.BoxGeometry(bw, bh, .15), std(c[0], c[1], c[2], .8), x + bw / 2, y + .0125 + bh / 2, -h + .15)); x += bw + .004; } }
  }
  g.userData.lamp = lamp; g.userData.letters = letterMat; g.userData.height = 2.5;
  const warm = new THREE.Color(1.5, .9, .45), cyan = new THREE.Color(.35, 1.3, 1.5), lw = new THREE.Color(1.5, 1.3, 1.0), lc = new THREE.Color(.5, 1.4, 1.5), tmp = new THREE.Color();
  g.userData.setGlow = (k, flicker = 1) => { lamp.material.color.copy(tmp.lerpColors(warm, cyan, k)).multiplyScalar(flicker); letterMat.color.copy(tmp.lerpColors(lw, lc, k)).multiplyScalar(flicker); };
  return g;
}
/* turn everything listed in spin by `angle` (radians on the first listed part; `ratio` multiplies it) */
export function applySpin(list, angle) { for (const s of list) s.obj.rotation[s.axis] = angle * s.ratio; }
export { lerp };
