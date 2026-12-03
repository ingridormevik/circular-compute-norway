// Small shared helpers. vn3/hash3 are the value noise from submerged_v6.html (l.71-79), unchanged.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
let _s = 283;
export const seed = n => { _s = n >>> 0; };
export const rnd = (a = 0, b = 1) => { _s = (Math.imul(_s, 1664525) + 1013904223) >>> 0; return a + (b - a) * (_s / 4294967296); };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;

export function hash3(x, y, z) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
export function vn3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), fx), L(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), fx), fy),
           L(L(hash3(ix, iy, iz + 1), hash3(ix + 1, iy, iz + 1), fx), L(hash3(ix, iy + 1, iz + 1), hash3(ix + 1, iy + 1, iz + 1), fx), fy), fz);
}

// GLSL shared by the custom materials (fog, noise, caustics: Norskehavet index.html l.182-187, unchanged).
export const FOG = `uniform vec3 fogC;uniform float fogD;vec3 fog(vec3 c,float d){return mix(c,fogC,clamp(1.-exp(-fogD*fogD*d*d),0.,1.));}`;
// hh: the sine-based hash of Norskehavet l.183 breaks into diagonal bands when the coordinates are large (the museum rooms sit at x=1300),
// so it is replaced by a hash without sine (Hoskins) that stays stable at any distance. The noise functions below it are unchanged.
export const NOISE = `float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p*=2.03;a*=.5;}return v;}
float caus(vec2 p,float t){vec2 q=p;float c=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.7+t),cos(q.x*1.5-t*1.2))*.55;c+=sin(q.x*2.1)*sin(q.y*1.9);}c=clamp(abs(c)/3.,0.,1.);return pow(1.-c,7.);}`;
export const VS_FOG = `varying float vD;varying vec3 vW;`;

// Soft round sprite texture (Norskehavet l.192).
export function softTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.22, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Cylinder between two points; radius r0 at a, r1 at b.
const _up = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _d = new THREE.Vector3();
export function cyl(a, b, r0, r1 = r0, seg = 8) {
  const L = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1, false);
  g.translate(0, L / 2, 0);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * Math.max(1, L / 5));
  _d.subVectors(b, a).normalize();
  _q.setFromUnitVectors(_up, _d);
  g.applyQuaternion(_q);
  g.translate(a.x, a.y, a.z);
  return g;
}
export function box(cx, cy, cz, sx, sy, sz) { const g = new THREE.BoxGeometry(sx, sy, sz); g.translate(cx, cy, cz); return g; }

// Paint vertex colours from a function (x,y,z,i) -> [r,g,b]; geometry is made non-indexed-safe by merge later.
export function paint(g, fn) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const col = fn(p.getX(i), p.getY(i), p.getZ(i), i); c[i * 3] = col[0]; c[i * 3 + 1] = col[1]; c[i * 3 + 2] = col[2]; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
export const flat = (g, col, jit = .08) => paint(g, (x, y, z) => { const k = 1 - jit + jit * 2 * vn3(x * .7, y * .7, z * .7); return [col[0] * k, col[1] * k, col[2] * k]; });

// Drop attributes that differ between geometries so mergeGeometries accepts them.
export function plain(g) {
  const ng = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(ng.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) ng.deleteAttribute(k);
  if (!ng.attributes.uv) ng.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ng.attributes.position.count * 2), 2));
  return ng;
}

// Tapered, knotted tube as in submerged_v6 addTube (l.191-223); used for roots and hyphae.
export function addTube(curve, radius, list, o = {}) {
  const len = curve.getLength();
  const segs = o.segs || Math.max(12, Math.min(110, Math.ceil(len * (o.density || 12))));
  const sides = o.sides || 8;
  const g = new THREE.TubeGeometry(curve, segs, radius, sides, false);
  const p = g.attributes.position;
  if (o.taper) {
    const ph1 = rnd() * 6.28, ph2 = rnd() * 6.28;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, center = curve.getPointAt(t);
      const knot = Math.exp(-Math.pow((t - 0.24) / 0.07, 2)) * 0.25;
      for (let j = 0; j <= sides; j++) {
        const k = i * (sides + 1) + j, ang = j / sides * Math.PI * 2;
        const f = (0.14 + 0.86 * Math.pow(1 - t, 0.5)) *
          (1 + knot + 0.19 * Math.sin(ang * 3 + ph1 + t * 3) + 0.10 * Math.sin(ang * 7 + ph2 + t * 11) + 0.045 * Math.sin(ang * 13 + t * 37) + 0.08 * Math.sin(t * 27 + ph1));
        const v = V(p.getX(k), p.getY(k), p.getZ(k)).sub(center).multiplyScalar(f).add(center);
        p.setXYZ(k, v.x, v.y, v.z);
      }
    }
    g.computeVertexNormals();
  }
  list.push(g);
  return g;
}
