// Roots, old cables with RCA plugs, and golden threads, ADAPTED from Hagen's Norskehavet ending #39 (the scene Ingrid called "perfect"):
//   C:\Users\Ingrid\HAGEN_LINE_2026-11-30\norskehavet\ending39.js (branch norske39-playable-2026-11-30), read only, 1 Dec 2026:
//   tube() l.70-86, sway() l.88-90, grow() l.95-106, the cables l.115-138 (wrapAround, sag, endPiece = RCA plug), materials l.142-151,
//   the golden threads l.154-163 (a pulse travels outward along each thread, brighter with the sound).
//   Bark textures copied unchanged from norskehavet/assets/realm/ to assets/hagen/. Hagen is not modified. Recorded in src/provenance.js ('hagen-roots').
// What is changed here: the roots grow from any list of start points (not the driftwood), the seed and the counts are parameters, the
// work is done at once (the rooms are built in idle time, see reel.js), cables can also be laid along a given path (power and fibre on the
// platform), and a second thread material pulses cyan for data where the golden one carries energy. The fade-in list of the ending is gone.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U } from './shared.js';

const TEX = (() => {
  if (typeof document === 'undefined') return { c: null, n: null };
  const tl = new THREE.TextureLoader(), t = (u, srgb) => { const x = tl.load(u); if (srgb) x.colorSpace = THREE.SRGBColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; return x; };
  return { c: t('assets/hagen/bark_color.jpg', true), n: t('assets/hagen/bark_normal.jpg') };
})();

export const PALE = [new THREE.Color(.78, .72, .62), new THREE.Color(.66, .6, .5), new THREE.Color(.55, .49, .41), new THREE.Color(.84, .8, .72)];
export const CABLE = [[0x121314, .42], [0x0d0d0e, .5], [0xd6cfbd, .38], [0xbfb6a2, .46], [0x5c6064, .44], [0x3a3129, .55], [0x8b8f92, .4], [0x1d1e20, .36]];

// the seeded random of ending39.js (mulberry32)
export function rngOf(s) { let seed = s | 0; return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- the tube builder (ending39.js l.70-86) ----------
export function tube(pts, r0, r1, radial, opt = {}, R = Math.random) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = curve.getLength(), steps = Math.max(4, Math.ceil(L / (opt.step || Math.max(.06, Math.min(.22, r0 * 1.6))))), fr = curve.computeFrenetFrames(steps, false);
  const P = [], N = [], UV = [], C = [], F = [], I = [], sd = opt.seed ?? R() * 99, col = opt.color || new THREE.Color(1, 1, 1), c = V(), tmp = new THREE.Color(), water = opt.water ?? -1e9;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps; curve.getPointAt(u, c); const n = fr.normals[i], b = fr.binormals[i];
    let r = THREE.MathUtils.lerp(r0, r1, Math.pow(u, opt.taperPow || .7)); if (!opt.round) r *= 1 + .12 * Math.sin(u * L * 1.9 + sd) * Math.sin(u * L * .55 + sd * 1.7);
    const wet = c.y < water ? Math.min(1, (water - c.y) / 3) : 0; tmp.copy(col).multiplyScalar(1 - wet * (opt.round ? .3 : .5)); if (!opt.round && wet > 0) tmp.lerp(new THREE.Color(.13, .17, .12), wet * .4);
    const patch = .5 + .5 * Math.sin(u * L * 2.3 + sd) * Math.sin(u * L * .71 + sd * 2.1); tmp.multiplyScalar(opt.round ? 1 - .32 * patch * patch : .82 + .3 * patch);
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2, irr = opt.round ? 1 : 1 + .09 * Math.sin(a * 2 + sd + u * 2.4) + .05 * Math.sin(a * 5 + sd * 2.2), ca = Math.cos(a), sa = Math.sin(a);
      const nx = ca * n.x + sa * b.x, ny = ca * n.y + sa * b.y, nz = ca * n.z + sa * b.z; P.push(c.x + nx * r * irr, c.y + ny * r * irr, c.z + nz * r * irr); N.push(nx, ny, nz);
      UV.push(j / radial * (opt.round ? 1 : Math.max(1, Math.round(r0 * 9))), u * L / (opt.round ? .5 : .7)); C.push(tmp.r, tmp.g, tmp.b); F.push(Math.pow(u, 1.4) * (opt.flex ?? .2));
    }
  }
  if (!opt.round && r1 > .004) {
    const e = curve.getPointAt(1), t = curve.getTangentAt(1), base = P.length / 3, cap = e.clone().addScaledVector(t, r1 * .9); P.push(cap.x, cap.y, cap.z); N.push(t.x, t.y, t.z); UV.push(.5, L / .7); C.push(tmp.r * .8, tmp.g * .8, tmp.b * .8); F.push(opt.flex ?? .2);
    const s0 = steps * (radial + 1); for (let j = 0; j < radial; j++) I.push(s0 + j, s0 + j + 1, base);
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('free', new THREE.Float32BufferAttribute(F, 1)); g.setIndex(I);
  return { g, curve, L, r: u => THREE.MathUtils.lerp(r0, r1, Math.pow(u, opt.taperPow || .7)) };
}

// gentle movement (ending39.js l.88-90): loose ends give to the current; amp 0 for things that must not move (cables on a deck)
export function sway(m, amp = 1, key = 'ccn-sway') {
  m.onBeforeCompile = s => {
    s.uniforms.time = U.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float free;uniform float time;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat fw=free*${amp.toFixed(2)};transformed.x+=sin(time*.55+position.y*.6+position.z*.4)*.22*fw;transformed.z+=cos(time*.43+position.y*.5+position.x*.3)*.18*fw;`);
  };
  m.customProgramCacheKey = () => key + amp; return m;
}

// the shared materials (one set for the whole film, so the shaders are compiled once)
let MATS = null;
export function mats() {
  if (MATS) return MATS;
  const thread = (emissive, key) => {
    const m = new THREE.MeshStandardMaterial({ color: 0x6b4518, metalness: .65, roughness: .28, emissive, emissiveIntensity: 1.7 });
    m.onBeforeCompile = s => {
      s.uniforms.time = U.time; s.uniforms.audio = U.audio;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=uv.y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vD;uniform float time,audio;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat pl=pow(.5+.5*sin(vD*2.2-time*1.6),10.);totalEmissiveRadiance*=(.22+1.5*pl*(.45+audio))*(.35+.65*exp(-vD*.02));');
    };
    m.customProgramCacheKey = () => key; return m;
  };
  MATS = {
    root: sway(new THREE.MeshStandardMaterial({ map: TEX.c, normalMap: TEX.n, normalScale: new THREE.Vector2(1.3, 1.3), vertexColors: true, roughness: .92, color: 0xffffff }), 1, 'ccn-root'),
    fibre: sway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, color: 0xffffff }), 1.2, 'ccn-fibre'),
    cable: CABLE.map(([c, r]) => sway(new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: .35, clearcoatRoughness: .45, vertexColors: true, sheen: .2, sheenColor: new THREE.Color(.3, .3, .3) }), 1, 'ccn-cable')),
    cableStill: CABLE.map(([c, r]) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: .35, clearcoatRoughness: .45, vertexColors: true, sheen: .2, sheenColor: new THREE.Color(.3, .3, .3) })),
    silver: new THREE.MeshStandardMaterial({ color: 0xb9bcbf, metalness: 1, roughness: .28 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd6b36a, metalness: 1, roughness: .25 }),
    plug: [[0xd9a520, .45], [0xa3221c, .45], [0xe4e0d6, .5]].map(([c, r]) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: .5, clearcoatRoughness: .3 })),
    thread: thread(0xffa84e, 'ccn-thread-gold'),            // energy (ending39's golden threads)
    data: thread(0x46d8ff, 'ccn-thread-cyan'),              // data (the same pulse in the journey's water colour)
  };
  return MATS;
}

// ---------- a grown bundle of roots, cables and threads (ending39.js l.95-163) ----------
// starts: [{ p: Vector3, dir: Vector3 }]: the roots grow from these. Returns a Group of merged meshes and the root list.
export function rootBundle({ starts, seed = 39, roots = 20, len = [4, 12], r0 = [.04, .14], cables = 16, threads = .33, water = -1e9, down = .12, fibres = true }) {
  const rng = rngOf(seed), R = (a, b) => a + rng() * (b - a), pick = a => a[Math.floor(rng() * a.length)], M = mats();
  const out = new THREE.Group(), list = [], fibreLines = [];
  function grow(start, dir, rr, ln, depth, col) {
    const seg = rr > .09 ? .42 : .3, n = Math.max(3, Math.round(ln / seg)), pts = [start.clone()], ph = [R(0, 9), R(0, 9), R(0, 9)], wander = depth ? .3 : .2; let p = start.clone(), d = dir.clone().normalize();
    for (let i = 1; i <= n; i++) {
      const u = i / n; d.lerp(V(0, -1, 0), depth ? down * 1.6 : down); d.x += Math.sin(i * .5 + ph[0]) * wander; d.z += Math.sin(i * .41 + ph[1]) * wander; d.y += Math.sin(i * .33 + ph[2]) * .04; d.normalize();
      p = p.clone().addScaledVector(d, seg * R(.75, 1.25)); pts.push(p);
      if (depth < 2 && i > 1 && i < n - 2 && rng() < (depth ? .11 : .17)) grow(p.clone(), d.clone().add(V(R(-1, 1), R(-.25, .35), R(-1, 1))).normalize(), rr * R(.32, .58) * (1 - u * .45), ln * R(.22, .5) * (1 - u * .35), depth + 1, col);
    }
    const broken = depth < 2 && rng() < .16, t = tube(pts, rr, broken ? rr * R(.35, .6) : Math.max(.006, rr * .05), depth ? 5 : 8, { color: col.clone().multiplyScalar(R(.85, 1.1)), flex: depth ? .45 : .12, water }, rng);
    list.push({ ...t, depth, pts });
    if (fibres) {
      const fn = depth === 0 ? Math.round(R(2, 9)) : depth === 1 ? Math.round(R(1, 5)) : Math.round(R(0, 3));
      for (let k = 0; k < fn; k++) {
        const u = R(.15, .95), a = t.curve.getPointAt(u), fl = R(.5, 2.8), q = [a.clone()]; let dd = V(R(-.3, .3), -1, R(-.3, .3)).normalize();
        for (let m = 1; m <= 6; m++) { dd.x += R(-.25, .25); dd.z += R(-.25, .25); dd.normalize(); q.push(q[m - 1].clone().addScaledVector(dd, fl / 6)); }
        fibreLines.push(tube(q, R(.006, .012), .002, 3, { color: col.clone().lerp(new THREE.Color(.9, .86, .78), .4), flex: 1, step: .12, water }, rng).g);
      }
    }
  }
  for (let i = 0; i < roots; i++) { const s = starts[i % starts.length]; grow(s.p, s.dir.clone().add(V(R(-.3, .3), 0, R(-.3, .3))), R(r0[0], r0[1]), R(len[0], len[1]), 0, pick(PALE)); }

  const cableGeo = CABLE.map(() => []), parts = { silver: [], gold: [], plug: [[], [], []] };
  const primaries = list.filter(r => r.depth === 0 && r.L > 2.5);
  const wrapAround = (host, u0, u1, cr, turns, th0) => { const o = [], fr = host.curve.computeFrenetFrames(80, false), c = V(); const n = Math.max(8, Math.round((u1 - u0) * host.L / .05)); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, k = Math.round(u * 80), th = th0 + turns * 6.2832 * i / n, rr = host.r(u) * 1.08 + cr; host.curve.getPointAt(u, c); o.push(c.clone().addScaledVector(fr.normals[k], Math.cos(th) * rr).addScaledVector(fr.binormals[k], Math.sin(th) * rr)); } return o; };
  const sag = (a, b, amount) => { const o = []; for (let i = 1; i <= 12; i++) { const t = i / 12; o.push(a.clone().lerp(b, t).add(V(0, -Math.sin(t * Math.PI) * amount, 0))); } return o; };
  for (let i = 0; i < cables && primaries.length; i++) {
    const col = Math.floor(rng() * CABLE.length), cr = R(.02, .042), h = pick(primaries), u0 = R(0, .45), u1 = Math.min(.95, u0 + R(1.2, 3.4) / h.L); let pts = [];
    pts.push(...wrapAround(h, u0, u1, cr, R(1.2, 3.6) * (rng() < .5 ? -1 : 1), R(0, 6.28)));
    const last = pts[pts.length - 1];
    if (rng() < .45) { const h2 = pick(primaries), u2 = R(.3, .6), b = h2.curve.getPointAt(u2), dd = b.distanceTo(last); if (dd < 4.5 && dd > .4) { pts.push(...sag(last, b, Math.max(.35, dd * R(.3, .55)))); pts.push(...wrapAround(h2, u2, Math.min(.95, u2 + R(.08, .25)), cr, R(.8, 2), R(0, 6.28))); } }
    { const L0 = pts[pts.length - 1]; let d = V(R(-.2, .2), -1, R(-.2, .2)).normalize(), p = L0.clone(); const n = Math.round(R(6, 18));
      for (let k = 0; k < n; k++) { d.x += R(-.3, .3); d.z += R(-.3, .3); d.normalize(); p = p.clone().addScaledVector(d, .22); pts.push(p);
        if (k === 4 && rng() < .35) { const c = p.clone(), r = R(.12, .28); for (let m = 1; m <= 10; m++) { const a = m / 10 * 6.2832; pts.push(c.clone().add(V(Math.sin(a) * r, -Math.cos(a) * r + r, R(-.02, .02)).applyAxisAngle(V(0, 1, 0), R(0, 6.28)))); } p = pts[pts.length - 1]; } } }
    for (let k = 1; k < pts.length; k++) if (pts[k].distanceTo(pts[k - 1]) < .004) pts[k].add(V(.004, 0, 0));
    cableGeo[col].push(tube(pts, cr, cr, 9, { round: true, flex: .55, color: new THREE.Color(1, 1, 1), step: .05 }, rng).g); rcaPlug(pts, cr, parts, rng);
  }
  const threadGeos = [];
  for (const r of list.filter(r => r.depth < 2 && rng() < threads)) {
    const pts = [], c = V(), fr = r.curve.computeFrenetFrames(60, false), turns = R(2, 6);
    for (let i = 0; i <= 60; i++) { const u = i / 60, th = turns * 6.283 * u; r.curve.getPointAt(u, c); const rr = r.r(u) * 1.05 + .004; pts.push(c.clone().addScaledVector(fr.normals[i], Math.cos(th) * rr).addScaledVector(fr.binormals[i], Math.sin(th) * rr)); }
    const t = tube(pts, .013, .009, 6, { round: true, flex: r.depth ? .45 : .12, step: .05 }, rng); const uv = t.g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 4 + uv.getY(i) * .5); threadGeos.push(t.g);
  }
  const add = (geos, mat) => { if (!geos.length) return; const m = new THREE.Mesh(mergeGeometries(geos), mat); out.add(m); return m; };
  add(list.map(r => r.g), M.root); add(fibreLines, M.fibre); cableGeo.forEach((g, i) => add(g, M.cable[i]));
  add(parts.silver, M.silver); add(parts.gold, M.gold); parts.plug.forEach((g, k) => add(g, M.plug[k])); add(threadGeos, M.thread);
  return { group: out, roots: list };
}

// an RCA plug at the end of a cable (ending39.js endPiece l.122-125): body in red, yellow or white, a silver sleeve, a gold pin
export function rcaPlug(pts, cr, parts, rng = Math.random, k = Math.floor(rng() * 3)) {
  const e = pts[pts.length - 1], t = e.clone().sub(pts[pts.length - 2]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), t);
  const body = new THREE.CylinderGeometry(cr * 2.2, cr * 1.6, cr * 8, 14); body.translate(0, cr * 4, 0); const sleeve = new THREE.CylinderGeometry(cr * 1.5, cr * 1.5, cr * 3.4, 14); sleeve.translate(0, cr * 9.6, 0); const pin = new THREE.CylinderGeometry(cr * .45, cr * .45, cr * 2.6, 8); pin.translate(0, cr * 12.4, 0);
  for (const [g, list] of [[body, parts.plug[k]], [sleeve, parts.silver], [pin, parts.gold]]) { g.applyQuaternion(q); g.translate(e.x, e.y, e.z); const f = new Float32Array(g.attributes.position.count).fill(.6); g.setAttribute('free', new THREE.BufferAttribute(f, 1)); g.deleteAttribute('uv'); list.push(g); }
}

// a laid cable along a path (power and fibre on the platform): no sway, optional thread that pulses along it (energy gold, data cyan)
export function laidCables(paths, { seed = 7, thread = null } = {}) {
  const rng = rngOf(seed), M = mats(), out = new THREE.Group(), byCol = CABLE.map(() => []), th = [];
  for (const { pts, r = .05, col = 0 } of paths) {
    byCol[col].push(tube(pts, r, r, 10, { round: true, flex: 0, color: new THREE.Color(1, 1, 1), step: .08 }, rng).g);
    if (thread) { const t = tube(pts.map(p => p.clone().add(V(0, r * 1.05, 0))), r * .28, r * .28, 6, { round: true, flex: 0, step: .08 }, rng); th.push(t.g); }
  }
  byCol.forEach((g, i) => { if (g.length) out.add(new THREE.Mesh(mergeGeometries(g), M.cableStill[i])); });
  if (th.length) out.add(new THREE.Mesh(mergeGeometries(th), thread === 'data' ? M.data : M.thread));
  return out;
}
