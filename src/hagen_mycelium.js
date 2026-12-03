// Mycelium of light: branching random-walk threads of additive points with a pulse running out along every thread.
// ADAPTED from Hagen (read-only; Hagen itself is not modified): HAGEN_ENGINE.html in C:\Users\Ingrid\HAGEN_PUBLISH_CLONE at commit ac937f2 ("Fullscreen everywhere and cinematic
// mode below: the approved release", Hagen realm 88f12ac, file dated 27 Nov 2026), lines 25686-25699 (the generator and its shader) and `earthlineHash`, line 3547.
// Kept from Hagen: the stack-based random walk with a 7 % chance of a branch at every step, three jittered points per step, up to 27 000 points, the per-point `u` (distance
// along the thread) and `seed`, the pulse exp(-((fract(u*5 - time*.32 + seed*.3) - .5)*9)^2), amber points with a few pale blue ones, additive blending.
// Changed: the volume is passed in (`inside`) instead of Hagen's glass shape, the world scale is a parameter (Hagen works in a space about 0.2 units across), the point size follows
// the pixel scale of this project, and the colour fades with distance in the micro world's own way. Source and version are recorded in src/provenance.js ('hagen-myc').
import * as THREE from 'three';
import { U, PX, LOW } from './shared.js';

const hash = seed => { let v = (seed >>> 0) + 0x6d2b79f5; v = Math.imul(v ^ (v >>> 15), v | 1); v ^= v + Math.imul(v ^ (v >>> 7), v | 61); return ((v ^ (v >>> 14)) >>> 0) / 4294967296; };

export function buildMycelium({ inside, seeds = 9, maxPoints = LOW ? 12000 : 27000, scale = 300, spread = .03, base = .02, size = .45, fade = .04 } = {}) {
  const MP = [], MU = [], MS = [], stack = [];
  const S = v => v * scale;
  for (let i = 0; i < seeds; i++) { const a = hash(i * 31 + 7) * 6.283; stack.push({ p: new THREE.Vector3(Math.cos(a) * spread, base + hash(i * 17) * .04, Math.sin(a) * spread), d: new THREE.Vector3((hash(i * 5) - .5) * .8, 1, (hash(i * 9) - .5) * .8).normalize(), u: 0, life: 40 + hash(i) * 40, s: hash(i * 23) }); }
  let guard = 0;
  while (stack.length && MP.length < maxPoints * 3 && guard++ < 4000) {
    const b = stack.pop(), p = b.p.clone(), d = b.d.clone(); let u = b.u;
    for (let k = 0; k < b.life; k++) {
      d.x += (hash(guard * 97 + k * 3) - .5) * .5; d.y += (hash(guard * 89 + k * 5) - .5) * .5; d.z += (hash(guard * 83 + k * 7) - .5) * .5; d.normalize();
      const n = p.clone().addScaledVector(d, .0032);
      if (!inside(S(n.x), S(n.y), S(n.z))) { d.x = -d.x * .6 - n.x * 8; d.z = -d.z * .6 - n.z * 8; d.normalize(); continue; }
      p.copy(n); u += .0032;
      for (let f = 0; f < 3; f++) { MP.push(S(p.x + (hash(MP.length * 3 + 1) - .5) * .0016), S(p.y + (hash(MP.length * 3 + 2) - .5) * .0016), S(p.z + (hash(MP.length * 3 + 3) - .5) * .0016)); MU.push(u); MS.push(b.s); }
      if (hash(guard * 71 + k * 13) < .07 && stack.length < 60) stack.push({ p: p.clone(), d: d.clone().applyAxisAngle(new THREE.Vector3(hash(k) - .5, hash(k + 1) - .5, hash(k + 2) - .5).normalize(), .9), u, life: 20 + hash(guard + k) * 35, s: hash(guard * 7 + k) });
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MP), 3)); g.setAttribute('u', new THREE.BufferAttribute(new Float32Array(MU), 1)); g.setAttribute('seed', new THREE.BufferAttribute(new Float32Array(MS), 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { time: U.time, audio: U.audio, uPx: PX, uSize: { value: size }, uScale: { value: 1 / scale }, uFade: { value: fade } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float u,seed;uniform float time,audio,uPx,uSize,uScale,uFade;varying float vA,vS;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=-mv.z;float pulse=exp(-pow((fract(u*5.-time*.32+seed*.3)-.5)*9.,2.));vA=(.45+pulse*2.6)*(1.+audio*1.8)*exp(-d*uFade);vS=seed;gl_PointSize=clamp(uSize*uPx/max(d,.5),1.2,6.);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying float vA,vS;void main(){float a=smoothstep(.5,.0,length(gl_PointCoord-.5))*vA;if(a<.01)discard;vec3 c=mix(vec3(1.,.7,.32),vec3(.85,.9,1.),step(.82,vS));gl_FragColor=vec4(c*a,1.);}',
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 3; pts.userData.count = MP.length / 3;
  return pts;
}