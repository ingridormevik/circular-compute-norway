// Fish (3 Dec 2026, Ingrid: "the fish are currently one of the weakest visual elements"; "fish appear to swim through the structure").
// Three kinds:
//   cod     Gadus morhua: documented around the Gates et al. (2019) structure (p. 1; four cod of about 0.6 m, p. 11). Three dorsal and two anal fins,
//           a square tail, a chin barbel, mottled olive-brown back, pale belly, a pale lateral line
//   saithe  Pollachius virens: documented there too (p. 1, figure 4g). Slimmer, slightly forked tail, dark green-grey back, silver sides
//   pelagic GENERIC background fish for the open water of the journey (illustrative, not a documented species): small, silver, schooling
// The body is lofted from elliptical cross sections (laterally flattened, a slim tail stalk, a rounded head); fins are separate thin surfaces;
// eyes. The material is a MeshStandardMaterial (so the fish are lit by the same sun, sky and drone lamp as everything else), extended in the
// shader: a travelling body wave that grows toward the tail (the swimming motion of cod-like fish), fin flutter, countershading, mottling and the
// lateral line. Swimming does NOT react to the sound (her instruction: fish must stay natural).
// School: steering for room 10 (seek a preferred orbit and depth, separation, gradual turns, varied speed) with avoidance of the structure's real
// shape (a solid frustum: the grating openings, about 10 cm, are too small for these fish) and of the seabed, tested for the whole body
// (head, middle and tail points, plus the fin margin). tools/test_fish.mjs checks the whole sequence.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SPEC = {
  cod: { h: .105, w: .62, peak: .62, stalk: .03, tail: 'square', dorsal: [[.32, .48, .06], [.5, .66, .07], [.69, .83, .055]], anal: [[.3, .46, .05], [.5, .64, .05]], barbel: true },
  saithe: { h: .09, w: .55, peak: .6, stalk: .024, tail: 'fork', dorsal: [[.32, .46, .05], [.49, .63, .06], [.67, .79, .045]], anal: [[.3, .44, .04], [.48, .6, .045]], barbel: false },
  pelagic: { h: .075, w: .5, peak: .58, stalk: .02, tail: 'fork', dorsal: [[.48, .62, .05]], anal: [[.35, .45, .03]], barbel: false },
  // farmed rainbow trout (room 09: Hima Seafood's land-based trout farm, per the operators' information): one dorsal fin, the small adipose fin
  trout: { h: .1, w: .55, peak: .55, stalk: .026, tail: 'square', dorsal: [[.52, .66, .06], [.24, .28, .02]], anal: [[.27, .37, .045]], barbel: false },
};
// geometry: length 1 along z, head at +z (Object3D.lookAt turns +z toward the direction of travel), aU = 0 at the tail .. 1 at the snout,
// aR = region (0 body, 1 fin, 2 pectoral fin, 3 eye)
const GEO = {};
export function fishGeometry(kind) {
  if (GEO[kind]) return GEO[kind];
  const S = SPEC[kind], parts = [];
  const hAt = u => { const a = u < S.peak ? Math.sin(Math.PI / 2 * u / S.peak) : Math.cos(Math.PI / 2 * (u - S.peak) / (1 - S.peak)); return Math.max(.004, S.stalk * (1 - Math.min(1, u / S.peak)) * 0 + S.h * Math.pow(Math.max(0, a), u < S.peak ? .9 : .55)); };
  const stalkAt = u => u < .12 ? S.stalk + (hAt(.12) - S.stalk) * (u / .12) : hAt(u);
  // body: N sections from tail stalk (u .02) to snout (u 1), M points round each
  { const N = 30, M = 14, pos = [], au = [], ar = [], idx = [];
    for (let i = 0; i <= N; i++) { const u = .02 + .98 * i / N, z = u - .5, h = stalkAt(u) * (u > .97 ? Math.sqrt(Math.max(0, (1 - u) / .03)) : 1), w = h * S.w;
      for (let j = 0; j < M; j++) { const a = j / M * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); pos.push(c * w, s * h * (s < 0 ? .88 : 1), z); au.push(u); ar.push(0); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1)); g.setAttribute('aR', new THREE.Float32BufferAttribute(ar, 1));
    g.setIndex(idx); g.computeVertexNormals(); parts.push(g.toNonIndexed()); }
  // a fin: a thin surface in the plane x = 0 (or tilted), from a list of [u, y] outline points (fan from the first)
  const fin = (pts, region = 1, xOff = 0, tilt = 0) => { const pos = [], au = [], ar = [], nrm = [];
    for (let k = 1; k < pts.length - 1; k++) for (const [u, y] of [pts[0], pts[k], pts[k + 1]]) { pos.push(xOff + y * Math.sin(tilt), y * Math.cos(tilt), u - .5); au.push(u); ar.push(region); nrm.push(Math.cos(tilt), -Math.sin(tilt), 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1)); g.setAttribute('aR', new THREE.Float32BufferAttribute(ar, 1)); parts.push(g); };
  // tail (caudal fin)
  const t0 = .02, th = S.h * 1.25;
  if (S.tail === 'square') fin([[t0 + .01, 0], [t0, S.stalk], [-.1, th], [-.12, th * .7], [-.11, 0], [-.12, -th * .7], [-.1, -th], [t0, -S.stalk]]);
  else fin([[t0 + .01, 0], [t0, S.stalk], [-.13, th * 1.05], [-.06, th * .2], [-.045, 0], [-.06, -th * .2], [-.13, -th * 1.05], [t0, -S.stalk]]);
  // dorsal and anal fins: rounded, on the back and the belly
  for (const [a, b, ht] of S.dorsal) { const pts = [[(a + b) / 2, stalkAt((a + b) / 2) * .8]]; for (let k = 0; k <= 8; k++) { const u = a + (b - a) * k / 8; pts.push([u, stalkAt(u) * .95 + ht * Math.sin(Math.PI * k / 8) * (1 - .3 * k / 8)]); } fin(pts); }
  for (const [a, b, ht] of S.anal) { const pts = [[(a + b) / 2, -stalkAt((a + b) / 2) * .75]]; for (let k = 0; k <= 8; k++) { const u = a + (b - a) * k / 8; pts.push([u, -stalkAt(u) * .85 - ht * Math.sin(Math.PI * k / 8)]); } fin(pts); }
  // pectoral fins (behind the gills, angled out) and pelvic fins (under the throat)
  for (const s of [1, -1]) { const u0 = .74, x0 = s * stalkAt(u0) * S.w * .95;
    fin([[u0, 0], [u0 + .02, .02], [u0 - .09, .035], [u0 - .12, .0], [u0 - .08, -.02]], 2, x0, s * 1.15);
    fin([[.8, -stalkAt(.8) * .8], [.81, -stalkAt(.8) * .8 - .005], [.73, -stalkAt(.8) * .8 - .045], [.71, -stalkAt(.8) * .8 - .02]], 1, s * .012, 0); }
  // eyes and (cod) the chin barbel
  for (const s of [1, -1]) { const u = .91, e = new THREE.SphereGeometry(.014, 10, 8).translate(s * stalkAt(u) * S.w * .82, stalkAt(u) * .3, u - .5).toNonIndexed(), n = e.attributes.position.count;
    e.setAttribute('aU', new THREE.Float32BufferAttribute(new Array(n).fill(u), 1)); e.setAttribute('aR', new THREE.Float32BufferAttribute(new Array(n).fill(3), 1)); e.deleteAttribute('uv'); parts.push(e); }
  if (S.barbel) { const bb = new THREE.CylinderGeometry(.002, .0035, .035, 5).rotateX(.5).translate(0, -stalkAt(.97) * .9 - .012, .47).toNonIndexed(), n = bb.attributes.position.count;
    bb.setAttribute('aU', new THREE.Float32BufferAttribute(new Array(n).fill(.97), 1)); bb.setAttribute('aR', new THREE.Float32BufferAttribute(new Array(n).fill(1), 1)); bb.deleteAttribute('uv'); parts.push(bb); }
  for (const p of parts) for (const k of Object.keys(p.attributes)) if (!['position', 'normal', 'aU', 'aR'].includes(k)) p.deleteAttribute(k);
  return GEO[kind] = mergeGeometries(parts, false);
}
// colours (linear): back, side, belly, mottle, line; roughness
const LOOK = {
  cod: { back: [.13, .11, .06], side: [.36, .31, .2], belly: [.62, .6, .52], mottle: .45, line: [.7, .68, .58], rough: .55 },
  saithe: { back: [.05, .07, .065], side: [.32, .35, .35], belly: [.55, .57, .56], mottle: .1, line: [.62, .64, .62], rough: .4 },
  pelagic: { back: [.04, .08, .1], side: [.48, .52, .54], belly: [.66, .68, .68], mottle: 0, line: [.6, .62, .62], rough: .3 },
  trout: { back: [.09, .11, .06], side: [.42, .4, .34], belly: [.6, .58, .55], mottle: .55, line: [.6, .26, .24], rough: .35 },
};
const MAT = {};
export function fishMaterial(kind, time) {
  if (MAT[kind]) return MAT[kind];
  const L = LOOK[kind], m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: L.rough, metalness: kind === 'cod' ? .05 : .25, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.time = time;
    s.vertexShader = 'uniform float time;attribute float aU,aR;varying float vU,vR;varying vec3 vObj;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vU = aU; vR = aR; vObj = position;
      #ifdef USE_INSTANCING
        float ph = float(gl_InstanceID) * 1.73 + instanceMatrix[3].x * .37;
      #else
        float ph = 0.;
      #endif
      float sw = time * 6.2 + ph;                                     // swimming: a wave travelling from head to tail, growing toward the tail
      float amp = .006 + .085 * pow(1. - aU, 2.);
      transformed.x += amp * sin(sw - 7. * (1. - aU)) - .006 * sin(sw - 7.);
      if (aR > 1.5 && aR < 2.5) transformed.y += .012 * sin(time * 4.1 + ph) * (aU < .7 ? 1. : 0.);   // pectoral fins flutter`);
    s.fragmentShader = 'varying float vU,vR;varying vec3 vObj;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {float y = vObj.y / max(.02, ${(SPEC[kind].h).toFixed(3)});              // -1 belly .. +1 back
        vec3 back = vec3(${L.back.join(',')}), side = vec3(${L.side.join(',')}), belly = vec3(${L.belly.join(',')});
        vec3 c = y > 0. ? mix(side, back, smoothstep(.05, .85, y)) : mix(side, belly, smoothstep(.05, .7, -y));
        float mo = sin(vObj.z * 61. + sin(vObj.y * 47.) * 2.) * sin(vObj.y * 53. + vObj.z * 23.); c *= 1. - ${L.mottle.toFixed(2)} * smoothstep(.2, .9, mo) * smoothstep(-.2, .5, y);
        c = mix(c, vec3(${L.line.join(',')}), smoothstep(.012, .0, abs(vObj.y - .18 * ${(SPEC[kind].h).toFixed(3)} - .01 * sin(vU * 6.))) * step(vR, .5) * step(.08, vU) * step(vU, .86));
        if (vR > .5 && vR < 2.5) c = mix(side, back, .5) * .8;                                     // fins
        if (vR > 2.5) c = vec3(.01);                                                                // eyes
        if (vR < .5 && vU > .84) c *= .9 - .2 * smoothstep(.006, 0., abs(vU - .845));                // the gill cover's edge
        diffuseColor.rgb = c;}`);
  };
  return MAT[kind] = m;
}

// ---- room 10: a school with steering and obstacle avoidance ----
// sdf(p) > 0 outside the obstacle (metres); grad(p) points away from it. floorY: the seabed.
export function makeSchool(parent, { kind, n, home, radius, height, speed, size, sdf, grad, floorY, time, seed = 1 }) {
  const geo = fishGeometry(kind), mesh = new THREE.InstancedMesh(geo, fishMaterial(kind, time), n); mesh.frustumCulled = false; parent.add(mesh);
  let s0 = seed * 9973; const r = () => ((s0 = (s0 * 16807) % 2147483647) - 1) / 2147483646;
  const F = Array.from({ length: n }, () => { const a = r() * Math.PI * 2, R = radius[0] + r() * (radius[1] - radius[0]);
    return { p: new THREE.Vector3(home.x + Math.cos(a) * R, height[0] + r() * (height[1] - height[0]), home.z + Math.sin(a) * R), v: new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(speed),
      R, h: height[0] + r() * (height[1] - height[0]), sp: speed * (.75 + .5 * r()), dir: r() < .5 ? 1 : -1, sc: size * (.85 + .3 * r()), ph: r() * 100 }; });
  const d = new THREE.Object3D(), tmp = new THREE.Vector3(), des = new THREE.Vector3(), g = new THREE.Vector3(), look = new THREE.Vector3();
  let lastT = null;
  // the body's test points: head, middle and tail, plus a margin for the fins
  const bodyClear = (f, p, v) => { let m = 1e9; for (const k of [.5, 0, -.5]) { tmp.copy(v).normalize().multiplyScalar(k * f.sc).add(p); m = Math.min(m, sdf(tmp) - .12 * f.sc); } return m; };
  function step(dt, t) {
    for (const f of F) {
      // seek: around the home axis at the preferred radius and depth, with a slow individual wander
      tmp.set(f.p.x - home.x, 0, f.p.z - home.z); const rr = tmp.length() || 1; tmp.divideScalar(rr);
      des.set(-tmp.z * f.dir, 0, tmp.x * f.dir).multiplyScalar(f.sp).addScaledVector(tmp, (f.R - rr) * .35);
      des.y = (f.h + Math.sin(t * .13 + f.ph) * .6 - f.p.y) * .4;
      // separation from the others
      for (const o of F) if (o !== f) { tmp.subVectors(f.p, o.p); const dd = tmp.length(); if (dd < 1.1 * f.sc && dd > 1e-4) des.addScaledVector(tmp, (1.1 * f.sc - dd) / dd * 1.2); }
      // the structure: look ahead; when the body would come within 0.8 m, steer away along the surface normal and slide round
      const ahead = tmp.copy(f.p).addScaledVector(f.v, 1.4), clr = bodyClear(f, ahead, f.v);
      if (clr < .8) { grad(ahead, g); des.addScaledVector(g, (.8 - clr) * 3.5); }
      // the seabed
      if (f.p.y < floorY + .5 + f.sc * .2) des.y += (floorY + .5 + f.sc * .2 - f.p.y) * 2;
      // turn gradually toward the desired velocity, speed between 60 % and 130 % of the fish's own
      des.sub(f.v).clampLength(0, 1.6 * dt * f.sp * 2.2); f.v.add(des); const sp = f.v.length(); f.v.multiplyScalar(Math.min(Math.max(sp, f.sp * .6), f.sp * 1.3) / (sp || 1));
      const next = tmp.copy(f.p).addScaledVector(f.v, dt);
      // a hard guarantee: never step into the structure (the steering above normally keeps far from it)
      if (bodyClear(f, next, f.v) < .02) { grad(f.p, g); f.v.addScaledVector(g, -f.v.dot(g)).addScaledVector(g, f.sp * .5); next.copy(f.p).addScaledVector(f.v, dt); }
      if (bodyClear(f, next, f.v) >= .02) f.p.copy(next);
      f.p.y = Math.max(f.p.y, floorY + .25 + f.sc * .15);
    }
  }
  return {
    mesh, fish: F, step,
    // t: film time (s); vis 0..1 how many are shown. Steps the school in fixed 1/60 s substeps, so the motion is the same at any frame rate.
    update(t, vis) {
      mesh.visible = vis > .01; if (lastT === null || t < lastT || t - lastT > 2) lastT = t - 1 / 60;
      let dtAll = t - lastT; while (dtAll > 1e-6) { const dt = Math.min(1 / 60, dtAll); step(dt, t - dtAll + dt); dtAll -= dt; } lastT = t;
      if (!mesh.visible) return; mesh.count = Math.max(1, Math.round(n * vis));
      for (let i = 0; i < mesh.count; i++) { const f = F[i]; d.position.copy(f.p); look.copy(f.p).add(f.v); d.lookAt(look); d.scale.setScalar(f.sc); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
