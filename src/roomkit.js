// Shared pieces for the museum rooms: timeline helpers, the glass vitrine with a cutaway water volume, and a platform rig whose
// jacket is cut into bands with clipping planes. The jacket and topside are the same geometry as the main journey
// (platform.js, exported through P.assets), so a room shows the very platform the visitor has been flying around.
import * as THREE from 'three';
import { U, FLOOR, seabedHeight } from './shared.js';
import { NOISE, V, rnd, TAU, clamp, lerp, ease, vn3 } from './util.js';
import { beadPoints } from './platform.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// a seeded generator for procedural textures (3 Dec): identical pictures on every load, so before/after stills compare like with like
let _ps = 1234567; const prng = () => { _ps = (_ps * 16807) % 2147483647; return (_ps - 1) / 2147483646; };

export const seg = (a, t0, t1) => { const t = clamp((a - t0) / (t1 - t0), 0, 1); return t * t * (3 - 2 * t); };
export const gold = new THREE.Color(.69, .5, .24);

/* ---------- a glass vitrine with a water cutaway, seabed, and a free sea surface ---------- */
export function makeVitrine(parent, sea, x0, { w = 200, d = 36, yBot = -58, yTop = 78, waterTop = 0, surface = true, relief = 1.4, bedMat = null } = {}) {
  const g = new THREE.Group(); g.position.x = x0; parent.add(g);
  const yMid = (yBot + yTop) / 2, H = yTop - yBot, wt = waterTop, dp = Math.max(1, wt - yBot);
  // front glass of the water: a translucent gradient with moving caustic light; only the part below the surface
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `${NOISE}uniform float time;varying vec3 vP;
    void main(){float depth=clamp((${wt.toFixed(2)}-vP.y)/${dp.toFixed(2)},0.,1.);
      vec3 c=mix(vec3(.04,.30,.34),vec3(.003,.03,.04),pow(depth,.7));
      // soft shafts of light from the surface, not a tiled pattern
      float sh=smoothstep(.35,.95,fbm(vec2(vP.x*${(.9 / dp * 8).toFixed(3)}+vP.y*.04,time*.03)));
      c+=vec3(.12,.34,.36)*sh*(1.-depth)*.55;
      c*=.82+.3*fbm(vec2(vP.x*.07,vP.y*${(.6 / dp * 8).toFixed(3)}));
      gl_FragColor=vec4(c,mix(.34,.6,depth));}`,
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, wt - yBot), waterMat); front.position.set(0, (wt + yBot) / 2, d / 2); g.add(front);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, H), new THREE.ShaderMaterial({
    uniforms: { ...U }, depthWrite: true,
    vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `${NOISE}uniform float time;varying vec3 vP;
    void main(){float y=vP.y+${yMid.toFixed(2)};float depth=clamp((${wt.toFixed(2)}-y)/${dp.toFixed(2)},0.,1.);
      vec3 c=y<${wt.toFixed(2)}?mix(vec3(.02,.15,.17),vec3(.003,.025,.03),pow(depth,.6)):mix(vec3(.06,.085,.095),vec3(.008,.012,.015),smoothstep(${wt.toFixed(2)},${(wt + 70).toFixed(2)},y));
      c*=.85+.3*fbm(vec2(vP.x*.05,y*.05));gl_FragColor=vec4(c,1.);}`,
  })); back.position.set(0, yMid, -d / 2); g.add(back);
  // seabed (the main journey's seabed shader), gently displaced
  const bed = new THREE.PlaneGeometry(w, d, 70, 14); bed.rotateX(-Math.PI / 2);
  { const p = bed.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (vn3(p.getX(i) * .06, 0, p.getZ(i) * .09) * 1.4 - .7) * relief); bed.computeVertexNormals(); }
  const bedM = new THREE.Mesh(bed, bedMat || sea.seabedMat); bedM.position.y = yBot; g.add(bedM);
  // the sea surface (the main journey's sea shader) inside the glass
  if (surface) { const surf = new THREE.PlaneGeometry(w, d, 120, 24); surf.rotateX(-Math.PI / 2); const surfM = new THREE.Mesh(surf, sea.seaMat); surfM.renderOrder = 10; g.add(surfM); }
  // gilt edges and a dark plinth
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, H, d)), new THREE.LineBasicMaterial({ color: gold.clone().multiplyScalar(2), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
  edges.position.y = yMid; g.add(edges);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 8, 5, d + 8), new THREE.MeshStandardMaterial({ color: new THREE.Color(.025, .028, .026), roughness: .5, metalness: .6 }));
  plinth.position.y = yBot - 3; g.add(plinth);
  return { g, w, d, yBot, yTop };
}

/* ---------- a platform rig: jacket in three clipped bands, a topside, lights ---------- */
const BANDS = [[-62, -20], [-20, 6], [6, 17]];     // lower (footings), middle, upper jacket
export function makeRig(parent, assets, x0) {
  const root = new THREE.Group(); root.position.x = x0; parent.add(root);
  const bands = BANDS.map(([y0, y1]) => {
    const mat = assets.steel.clone(); mat.clippingPlanes = [new THREE.Plane(V(0, 1, 0), 0), new THREE.Plane(V(0, -1, 0), 0)];
    const mesh = new THREE.Mesh(assets.jGeo, mat); mesh.frustumCulled = false; root.add(mesh);
    return { mesh, y0, y1, mat, home: V() };
  });
  const top = new THREE.Group(); root.add(top);
  const topMesh = new THREE.Mesh(assets.tGeo, assets.steel); top.add(topMesh);
  const lamps = [beadPoints(assets.lights.list, assets.lightMat), beadPoints(assets.lights.nav, assets.navMat)]; lamps.forEach(l => top.add(l));
  const tmp = new THREE.Vector3();
  function syncClip() {            // clipping planes live in world space, so they follow each band
    for (const b of bands) {
      b.mesh.getWorldPosition(tmp);
      b.mat.clippingPlanes[0].constant = -(tmp.y + b.y0); b.mat.clippingPlanes[1].constant = tmp.y + b.y1;
    }
  }
  return { root, bands, top, topMesh, lamps, syncClip, x0 };
}

/* ---------- a heavy-lift vessel (two hulls, deck, bridge, lifting beams) ---------- */
// An offshore construction vessel (rebuilt 3 Dec after the brief "the currently simplistic deck and industrial equipment"):
// a real ship form (raked stem, flat transom, antifouling below the waterline), a steel cargo deck with plate seams and pad-eyes,
// the accommodation aft with lit windows, the bridge with wings, a mast with radars, a helideck, enclosed lifeboats, a forecastle with
// windlass and a stowed knuckle-boom crane, floodlight masts, railings and containers. Every material is ONE merged mesh (few draw calls).
// Vessel-local: x along the ship (bow +x, 43 m), z across (beam 36 m), the cargo deck at y 6.6 (deckY, unchanged for room 06 and the
// construction: module slots and the main crane pedestal stay where they were).
const canvasTex = (w, h, draw, srgb = true) => { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const _Z = new THREE.Vector3(0, 0, 1), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s1 = new THREE.Vector3(1, 1, 1);
// a straight bar (box section w x h) from a to b
export function bar(a, b, w, h = w) { const d = new THREE.Vector3().subVectors(b, a), L = d.length(); const g = new THREE.BoxGeometry(w, h, L);
  _q.setFromUnitVectors(_Z, d.normalize()); return g.applyMatrix4(_m.compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(.5), _q, _s1)); }
// a box whose UVs are in metres / (uScale, vScale): a repeating texture keeps its size on faces of any size
function boxM(w, h, d, x, y, z, us = 1, vs = 1) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / us, uv.getY(i) * dims[f][1] / vs); }
  return g.translate(x, y, z); }
let VESSEL_ASSETS = null;
function vesselAssets() {
  if (VESSEL_ASSETS) return VESSEL_ASSETS;
  // the cargo deck: worn grey steel plates (2 x 8 m) with weld seams, pad-eyes every 2 m, scuffs and rust bloom; 16 x 16 m per tile
  const deckMap = canvasTex(512, 512, (x, w, h) => { const m = w / 16; x.fillStyle = '#5a605d'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const r = prng(); x.fillStyle = r < .5 ? `rgba(40,44,42,${.05 + prng() * .12})` : r < .8 ? `rgba(120,124,118,${.04 + prng() * .08})` : `rgba(110,62,30,${.05 + prng() * .12})`; const s = 2 + prng() * 26; x.fillRect(prng() * w, prng() * h, s, s * (.2 + prng())); }
    x.strokeStyle = 'rgba(28,30,29,.55)'; x.lineWidth = 1.2; for (let i = 0; i <= 16; i += 2) { x.beginPath(); x.moveTo(0, i * m); x.lineTo(w, i * m); x.stroke(); } for (let j = 0; j <= 16; j += 8) for (let i = 0; i < 16; i += 2) { const o = (i / 2 % 2) * 4 * m; x.beginPath(); x.moveTo(j * m + o, i * m); x.lineTo(j * m + o, (i + 2) * m); x.stroke(); }
    for (let i = 1; i < 16; i += 2) for (let j = 1; j < 16; j += 2) { x.fillStyle = 'rgba(20,22,21,.8)'; x.beginPath(); x.arc(j * m, i * m, 3.2, 0, TAU); x.fill(); x.fillStyle = 'rgba(150,150,140,.5)'; x.fillRect(j * m - 1, i * m - 3, 2, 2); } });
  // accommodation walls: white plating with a row of windows per deck (8 windows per tile; some lit, some with blinds), grime below each window
  const winDraw = lit => (x, w, h) => { const tw = w / 8; x.fillStyle = lit ? '#000' : '#d9dbd6'; x.fillRect(0, 0, w, h);
    if (!lit) { for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(90,92,88,${prng() * .08})`; x.fillRect(prng() * w, prng() * h, 1 + prng() * 3, 4 + prng() * 30); } x.fillStyle = 'rgba(60,60,58,.5)'; x.fillRect(0, h - 3, w, 3); }
    for (let i = 0; i < 8; i++) { const on = [1, 0, 1, 1, 0, 0, 1, 0][i], X = i * tw + tw * .22, W = tw * .56, Y = h * .3, H = h * .36;
      if (lit) { if (on) { const g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, '#ffd9a0'); g.addColorStop(1, '#c88a48'); x.fillStyle = g; x.fillRect(X + 2, Y + 2, W - 4, H - 4); } }
      else { x.fillStyle = '#3a4146'; x.fillRect(X - 2, Y - 2, W + 4, H + 4); const g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, '#5d7484'); g.addColorStop(.5, '#1d2a33'); g.addColorStop(1, '#2c3b44'); x.fillStyle = g; x.fillRect(X, Y, W, H); x.fillStyle = 'rgba(80,60,40,.25)'; x.fillRect(X + W * .5, Y + H, 2, h * .25); } } };
  const winMap = canvasTex(512, 64, winDraw(false)), winGlow = canvasTex(512, 64, winDraw(true));
  // the bridge: a continuous band of tall raked windows
  const bridgeMap = canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#d9dbd6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(0, h * .15, 0, h * .8); g.addColorStop(0, '#7f97a6'); g.addColorStop(.45, '#16222b'); g.addColorStop(1, '#22323c'); x.fillStyle = g; x.fillRect(i * w / 8 + 2, h * .15, w / 8 - 4, h * .62); } });
  // the helideck: dark green non-slip surface, yellow touchdown circle, white H and perimeter line (one tile = the whole deck)
  const heliMap = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#28372c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${prng() < .5 ? '18,26,20' : '60,76,62'},.25)`; x.fillRect(prng() * w, prng() * h, 2, 2); }
    x.strokeStyle = '#e8e4d4'; x.lineWidth = 8; x.beginPath(); for (let i = 0; i <= 8; i++) { const a = (i + .5) / 8 * TAU; x.lineTo(w / 2 + Math.cos(a) * w * .47, h / 2 + Math.sin(a) * h * .47); } x.stroke();
    x.strokeStyle = '#d9b225'; x.lineWidth = 22; x.beginPath(); x.arc(w / 2, h / 2, w * .26, 0, TAU); x.stroke();
    x.fillStyle = '#ecebe2'; x.fillRect(w * .4, h * .36, w * .045, h * .28); x.fillRect(w * .555, h * .36, w * .045, h * .28); x.fillRect(w * .4, h * .48, w * .2, h * .045); });
  // corrugated containers: a normal map of vertical ribs
  const ribs = canvasTex(64, 4, (x, w, h) => { const im = x.createImageData(w, h); for (let i = 0; i < w; i++) { const a = i / w * TAU, nx = Math.cos(a) * .6; for (let j = 0; j < h; j++) { const k = (j * w + i) * 4; im.data[k] = (nx * .5 + .5) * 255; im.data[k + 1] = 128; im.data[k + 2] = 255 * Math.sqrt(1 - nx * nx); im.data[k + 3] = 255; } } x.putImageData(im, 0, 0); }, false);
  const S = (c, r, m, extra = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(...c), roughness: r, metalness: m, ...extra });
  VESSEL_ASSETS = {
    hull: S([1, 1, 1], .42, .35, { vertexColors: true, side: THREE.DoubleSide }),
    deck: S([1, 1, 1], .82, .45, { map: deckMap }),
    white: S([.62, .63, .6], .55, .12),
    wall: S([1, 1, 1], .5, .1, winMap ? { map: winMap, emissiveMap: winGlow, emissive: new THREE.Color(1, .78, .5), emissiveIntensity: .55 } : {}),
    bridge: S([1, 1, 1], .35, .2, bridgeMap ? { map: bridgeMap } : {}),
    heli: S([1, 1, 1], .8, .1, heliMap ? { map: heliMap } : {}),
    steel: S([.18, .19, .19], .55, .7),                       // masts, railings, grating supports
    yellow: S([.75, .5, .04], .5, .3),                        // the knuckle crane, walkway lines, bollard tops
    orange: S([.85, .26, .03], .5, .1),                       // lifeboats
    red: S([.42, .07, .05], .55, .2),                         // windlass, mooring gear
    cont: [[.13, .22, .33], [.55, .2, .07], [.55, .56, .52], [.2, .3, .22]].map(c => S(c, .6, .35, ribs ? { normalMap: ribs, normalScale: new THREE.Vector2(.9, .9) } : {})),
    lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .93, .8).multiplyScalar(2.2) }),
  };
  return VESSEL_ASSETS;
}
// the same offshore surfaces for the platform in the construction (3 Dec): the accommodation's white plating with a window row per storey
// (3 m), and the steel deck plates; both have UVs in metres so the textures keep their real size
export function windowBlock(w, h, d, x, y, z) { return new THREE.Mesh(boxM(w, h, d, x, y, z, 20, 3), vesselAssets().wall); }
export function deckPlate(w, d, x, y, z) { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 16, uv.getY(i) * d / 16); return new THREE.Mesh(g, vesselAssets().deck); }
// a round pipe from a to b
export function pipe(a, b, r, seg = 12) { const d = new THREE.Vector3().subVectors(b, a), L = d.length(); const g = new THREE.CylinderGeometry(r, r, L, seg, 1, true).rotateX(Math.PI / 2);
  _q.setFromUnitVectors(_Z, d.normalize()); return g.applyMatrix4(_m.compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(.5), _q, _s1)); }
export function makeVessel() {
  const A = vesselAssets(), g = new THREE.Group(), bins = new Map(), up = new THREE.Vector3(0, 1, 0);
  const add = (mat, geo) => { if (!bins.has(mat)) bins.set(mat, []); bins.get(mat).push(geo.index ? geo.toNonIndexed() : geo); return geo; };
  const P3 = (x, y, z) => new THREE.Vector3(x, y, z);
  /* the hull: rows from the deck edge down to the keel; each row has its own length (the stem rakes), the beam tapers into the bow */
  const ROWS = [[5.2, 1], [3, 1], [1.1, 1], [.2, 1], [-2.5, .98], [-4.2, .9], [-5, .62], [-5.25, .05]], N = 56, XS = -38, B = 18, SH = 22;
  const xe = y => 43 - (5.2 - y) * .62, half = (x, y, f) => { const e = xe(y), t = x < SH ? 0 : (x - SH) / (e - SH); return B * f * Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.2))); };
  const col = y => y < .2 ? [.3, .06, .045] : y < 1.1 ? [.025, .025, .03] : [.04, .075, .125];
  const pos = [], cols = [], idx = [];
  for (const side of [1, -1]) { const b0 = pos.length / 3;
    for (const [y, f] of ROWS) for (let i = 0; i <= N; i++) { const x = XS + i / N * (xe(y) - XS); pos.push(x, y, side * half(x, y, f)); cols.push(...col(y)); }
    for (let r = 0; r < ROWS.length - 1; r++) for (let i = 0; i < N; i++) { const a = b0 + r * (N + 1) + i, b = a + N + 1; side > 0 ? idx.push(a, b, a + 1, a + 1, b, b + 1) : idx.push(a, a + 1, b, a + 1, b + 1, b); } }
  // the transom (flat stern), dark like the topsides
  { const b0 = pos.length / 3; for (const side of [1, -1]) for (const [y, f] of ROWS) { pos.push(XS, y, side * half(XS, y, f)); cols.push(...col(y)); }
    const n = ROWS.length; for (let r = 0; r < n - 1; r++) { idx.push(b0 + r, b0 + n + r, b0 + r + 1, b0 + r + 1, b0 + n + r, b0 + n + r + 1); } }
  const hull = new THREE.BufferGeometry(); hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hull.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); hull.setIndex(idx); hull.computeVertexNormals();
  g.add(new THREE.Mesh(hull, A.hull));
  /* the cargo deck: the deck-edge outline extruded 1.4 m (top at 6.6); its UVs are in metres, so the 16-m plate texture keeps its scale */
  const edge = []; for (let i = 0; i <= N; i++) { const x = XS + i / N * (xe(5.2) - XS); edge.push([x, half(x, 5.2, 1)]); }
  const shp = new THREE.Shape(); edge.forEach(([x, z], i) => i ? shp.lineTo(x, -z) : shp.moveTo(x, -z)); for (let i = N; i >= 0; i--) shp.lineTo(edge[i][0], edge[i][1]);
  const deck = new THREE.ExtrudeGeometry(shp, { depth: 1.4, bevelEnabled: false }); deck.rotateX(-Math.PI / 2); deck.translate(0, 5.2, 0);
  const uvd = deck.attributes.uv; for (let i = 0; i < uvd.count; i++) uvd.setXY(i, uvd.getX(i) / 16, uvd.getY(i) / 16);
  add(A.deck, deck);
  const edgeAt = x => { let k = edge.findIndex(e => e[0] >= x); if (k <= 0) return edge[Math.max(0, k)][1]; const [x0, z0] = edge[k - 1], [x1, z1] = edge[k]; return z0 + (z1 - z0) * (x - x0) / (x1 - x0); };
  /* railings round the cargo deck (stanchions every 1.8 m, two rails), a low bulwark forward, yellow walkway lines inside the rails */
  for (const s of [1, -1]) { let prev = null;
    for (let x = -22; x <= 30; x += 1.8) { const z = s * (edgeAt(x) - .35); if (Math.abs(z) < 1) break; const p = P3(x, 6.6, z);
      add(A.steel, bar(p, P3(x, 7.7, z), .07)); if (prev) { add(A.steel, bar(P3(prev.x, 7.7, prev.z), P3(x, 7.7, z), .07)); add(A.steel, bar(P3(prev.x, 7.15, prev.z), P3(x, 7.15, z), .05)); } prev = p; }
    add(A.yellow, boxM(52, .02, .14, 2, 6.61, s * 15.4));
    for (let x = 26; x < 41; x += 1) { const z0 = s * (edgeAt(x) - .1), z1 = s * (edgeAt(x + 1) - .1); const y = x >= 31 ? 9.6 : 7.4, hh = x >= 31 ? 1.2 : 1.6; add(A.steel, bar(P3(x, y, z0), P3(x + 1, y, z1), .12, hh)); } }
  /* the forecastle: a raised deck in the bow with windlass, bollards and a stowed knuckle-boom crane */
  { const fs = new THREE.Shape(), fx = edge.filter(e => e[0] >= 31); fs.moveTo(31, -edgeAt(31) + .2); fx.forEach(([x, z]) => fs.lineTo(x, -(z - .2))); for (let i = fx.length - 1; i >= 0; i--) fs.lineTo(fx[i][0], fx[i][1] - .2); fs.lineTo(31, edgeAt(31) - .2);
    const fc = new THREE.ExtrudeGeometry(fs, { depth: 2.4, bevelEnabled: false }); fc.rotateX(-Math.PI / 2); fc.translate(0, 6.6, 0); const u = fc.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 16, u.getY(i) / 16); add(A.deck, fc);
    for (const s of [1, -1]) { add(A.red, new THREE.CylinderGeometry(.9, .9, 1.6, 16).rotateX(Math.PI / 2).translate(37, 9.9, s * 2.6)); add(A.steel, new THREE.CylinderGeometry(.35, .35, 2.2, 10).rotateX(Math.PI / 2).translate(37, 9.9, s * 4)); add(A.red, boxM(1.4, 1.1, .9, 37, 9.55, s * 4.9));
      for (const x of [33, 40]) { add(A.steel, new THREE.CylinderGeometry(.28, .3, .9, 10).translate(x, 9.45, s * (edgeAt(x) - 1.4))); add(A.steel, new THREE.CylinderGeometry(.28, .3, .9, 10).translate(x + .9, 9.45, s * (edgeAt(x) - 1.4))); } }
    add(A.steel, new THREE.CylinderGeometry(1, 1.2, 3.2, 14).translate(32.5, 10.6, -11)); add(A.yellow, boxM(1.1, 1, 9, 32.5, 12.4, -6.8)); add(A.yellow, boxM(.9, .8, 7, 32.5, 13.2, -2.5).rotateX(.0)); add(A.steel, new THREE.CylinderGeometry(.45, .45, 1.4, 10).rotateZ(Math.PI / 2).translate(32.5, 12.4, -11)); }
  /* the accommodation aft: three decks stepping back, the bridge with wings, lifeboats on davits */
  const LV = [[-37.5, -22, 15, 6.6], [-37.5, -23, 14, 9.6], [-36.5, -24, 13, 12.6]];
  for (const [x0, x1, hz, y] of LV) { add(A.wall, boxM(x1 - x0, 3, hz * 2, (x0 + x1) / 2, y + 1.5, 0, 20, 3)); add(A.white, boxM(x1 - x0 + .6, .25, hz * 2 + .6, (x0 + x1) / 2, y + 3.05, 0));
    for (const s of [1, -1]) for (let x = x0 + 1; x <= x1 + .3; x += 1.5) add(A.steel, bar(P3(x, y + 3.2, s * (hz + .25)), P3(x, y + 4.2, s * (hz + .25)), .05)); }
  add(A.bridge, boxM(9.5, 2.8, 26, -30.25, 17, 0, 9.5, 2.8)); add(A.white, boxM(10.5, .35, 36, -30.25, 18.55, 0));
  for (const s of [1, -1]) { add(A.bridge, boxM(5, 2.8, 4.8, -27.5, 17, s * 15.4, 5, 2.8)); add(A.steel, bar(P3(-27.5, 15.6, s * 17.2), P3(-27.5, 13.2, s * 13.1), .2)); }
  for (const s of [1, -1]) { add(A.orange, new THREE.CapsuleGeometry(1.35, 5.5, 6, 14).rotateZ(Math.PI / 2).translate(-30, 11.6, s * 16.4)); add(A.white, boxM(6, .5, 2.4, -30, 12.9, s * 16.4));
    for (const x of [-33, -27]) add(A.steel, bar(P3(x, 9.6, s * 14.6), P3(x, 14.4, s * 16.6), .18)); }
  /* the helideck over the stern: an octagon on struts, a perimeter net frame */
  { const hd = new THREE.CylinderGeometry(10.5, 10.5, .5, 8).rotateY(Math.PI / 8).translate(-37, 20.6, 0); const u = hd.attributes.uv, p = hd.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + 37) / 21 + .5, (p.getZ(i)) / 21 + .5); add(A.heli, hd);
    for (const s of [1, -1]) { add(A.steel, bar(P3(-33, 18.7, s * 7), P3(-34, 20.4, s * 8), .35)); add(A.steel, bar(P3(-37.4, 9.8, s * 9), P3(-44, 20.4, s * 6), .4)); add(A.steel, bar(P3(-37.4, 9.8, s * 9), P3(-40, 20.4, s * 9.5), .3)); }
    for (let i = 0; i < 8; i++) { const a0 = (i + .5) / 8 * TAU, a1 = (i + 1.5) / 8 * TAU; add(A.steel, bar(P3(-37 + Math.cos(a0) * 10.9, 20.95, Math.sin(a0) * 10.9), P3(-37 + Math.cos(a1) * 10.9, 20.95, Math.sin(a1) * 10.9), .09, .6)); } }
  /* the mast over the bridge front: a tapered pole, a yardarm, two radar antennas, an exhaust casing behind it */
  add(A.steel, new THREE.CylinderGeometry(.22, .45, 11, 10).translate(-25.6, 24.3, 0)); add(A.steel, boxM(.3, .3, 9, -25.6, 26, 0)); add(A.steel, boxM(.25, .2, 6, -25.6, 28.2, 0));
  add(A.white, boxM(.6, .2, 5.4, -25.2, 23.4, 0)); add(A.white, boxM(.5, .15, 3.6, -25.2, 25.6, 0));
  /* floodlight masts along the cargo deck (lamp heads glow), containers forward */
  for (const [x, s] of [[-14, 1], [-2, 1], [22, 1], [-14, -1], [6, -1], [22, -1]]) { const z = s * (edgeAt(x) - .8); add(A.steel, new THREE.CylinderGeometry(.12, .16, 7.5, 8).translate(x, 10.35, z)); add(A.steel, boxM(.8, .5, .5, x, 14.1, z - s * .3)); add(A.lamp, boxM(.6, .32, .06, x, 14.05, z - s * .56)); }
  [[26, -10], [26, -3.4], [26, 3.2], [26, 9.8]].forEach(([x, z], i) => add(A.cont[i], boxM(6.06, 2.59, 2.44, x, 7.9, z, 1.2, 2.59)));
  /* bollards and mushroom vents along the deck edge */
  for (const s of [1, -1]) for (const x of [-20, -6, 10, 24]) { add(A.steel, new THREE.CylinderGeometry(.3, .32, .8, 10).translate(x, 7, s * (edgeAt(x) - 1.3))); add(A.steel, new THREE.CylinderGeometry(.3, .32, .8, 10).translate(x + .9, 7, s * (edgeAt(x) - 1.3))); add(A.white, new THREE.CylinderGeometry(.55, .2, .5, 12).translate(x + 4, 7.6, s * (edgeAt(x + 4) - 1.5))); add(A.white, new THREE.CylinderGeometry(.18, .18, 1, 8).translate(x + 4, 7, s * (edgeAt(x + 4) - 1.5))); }
  for (const [mat, geos] of bins) { const m = new THREE.Mesh(mergeGeometries(geos), mat); g.add(m); }
  g.userData.deckY = 6.6;
  return g;
}

/* ---------- placing things along arcs ---------- */
export function arc(out, a, b, t, lift) {       // from a to b with a parabolic lift
  out.lerpVectors(a, b, ease(t)); out.y += Math.sin(Math.PI * ease(t)) * lift; return out;
}

// Free fish for the diorama (the main journey's fish shader and geometry).
export function makeFish(parent, sea, n, centre, radius) {
  const mesh = new THREE.InstancedMesh(sea.fishGeo, sea.fishMat, n); mesh.frustumCulled = false; parent.add(mesh);
  const off = Array.from({ length: n }, () => ({ a: rnd(0, TAU), r: rnd(.4, 1), y: rnd(-1, 1), k: rnd(.8, 1.3), p: rnd(0, TAU) }));
  const d = new THREE.Object3D(), pa = new THREE.Vector3(), pb = new THREE.Vector3();
  const pos = (f, t, o) => { const ang = f.a + t * .18 * f.k; o.set(centre.x + Math.cos(ang) * radius * f.r, centre.y + f.y * 6 + Math.sin(t * .3 + f.p), centre.z + Math.sin(ang) * radius * f.r * .45); return o; };
  return {
    mesh, update(t, vis) { mesh.visible = vis > .01; if (!mesh.visible) return; mesh.count = Math.max(1, Math.round(n * vis)); for (let i = 0; i < mesh.count; i++) { const f = off[i]; pos(f, t, pa); pos(f, t + .4, pb); d.position.copy(pa); d.lookAt(pb); d.scale.setScalar(.42 * f.k); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); } mesh.instanceMatrix.needsUpdate = true; },
  };
}
