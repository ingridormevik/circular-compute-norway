// Offshore installations built from real Three.js geometry: jackets, topsides, truss bridges, the seabed capsule,
// the cooling pipe and the heat-use node. New code: no earlier installation or cooling code was found in the archive
// (see PROVENANCE). Lights use the bead shader from submerged_v6.html (l.380-398).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, PX, FLOOR, seabedHeight, LOW } from './shared.js';
import { flowLine } from './flows.js';
import { FOG, NOISE, VS_FOG, V, rnd, TAU, lerp, sstep, vn3, cyl, box, paint, flat, plain } from './util.js';

export const DECK_Y = 16;                          // underside of the cellar deck, metres above the sea surface
const JT = [FLOOR - 3, -36, -20, -7, 6, DECK_Y - 1.5];
export const JACKET_Y = [JT[0], JT[JT.length - 1]];
export const half = y => lerp(15, 8.5, (y - JT[0]) / (JT[JT.length - 1] - JT[0]));
export const hz = y => half(y) * .8;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const corner = (y, sx, sz) => V(sx * half(y), y, sz * hz(y));

/* ---------- light points (submerged_v6 beadMaterial l.380-398; added uGain for fade-in and a blink variant) ---------- */
export function beadMaterial({ base = .9, pulse = 0, blink = false, gain, fogD } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, uPx: PX, uBase: { value: base }, uPulse: { value: pulse }, uFogD: fogD || U.fogD, uGain: gain || { value: 1 } },
    vertexShader: `attribute float aSize;attribute float aPhase;attribute vec3 aColor;
uniform float uTime,uPx,uBase,uPulse,uFogD,uGain;varying vec3 vC;varying float vStar;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;
float tw=${blink ? 'step(.5,fract(uTime*.5+aPhase))' : '.6+.4*sin(uTime*(1.2+aPhase*2.5)+aPhase*50.)'};
float wave=pow(.5+.5*sin(position.y*.7-uTime*.8),12.);
float fog=exp(-pow(uFogD*d,2.));
vC=aColor*(tw*uBase+wave*uPulse)*fog*uGain;vStar=step(.02,aSize);
gl_PointSize=clamp(aSize*uPx/max(d,.1),1.5,48.);}`,
    fragmentShader: `varying vec3 vC;varying float vStar;
void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;
float core=exp(-d*d*10.);float halo=exp(-d*d*3.)*.3;
float star=vStar*(exp(-abs(p.x)*70.-abs(p.y)*7.)+exp(-abs(p.y)*70.-abs(p.x)*7.));
float a=(core+halo+star*.7)*(1.-smoothstep(.75,1.,d));gl_FragColor=vec4(vC*a,a);}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}
export function beadPoints(list, mat) {
  const pos = [], size = [], phase = [], col = [];
  for (const b of list) { pos.push(b.p[0], b.p[1], b.p[2]); size.push(b.s); phase.push(rnd()); col.push(b.c[0], b.c[1], b.c[2]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
  g.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1));
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  const p = new THREE.Points(g, mat); p.frustumCulled = false; return p;
}

function steelTexture() {
  if (typeof document === 'undefined') return null;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.fillStyle = '#b2b4b2'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { const g = 110 + rnd(0, 60) | 0; x.fillStyle = `rgba(${g},${g},${g - 4},${rnd(.05, .22)})`; x.fillRect(rnd(0, S), rnd(0, S), rnd(1, 9), rnd(1, 9)); }
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(70,48,30,${rnd(.04, .12)})`; x.fillRect(rnd(0, S), rnd(0, S), rnd(1, 4), rnd(20, 120)); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- jacket: four tapered legs, X-braced bays, horizontal frames, risers, mud mats ---------- */
function jacketGeometry() {
  const P = [], rLeg = y => lerp(1.9, 1.15, (y - JT[0]) / (JT[JT.length - 1] - JT[0]));
  for (let k = 0; k < JT.length - 1; k++) {
    const y0 = JT[k], y1 = JT[k + 1];
    for (const [sx, sz] of CORNERS) P.push(cyl(corner(y0, sx, sz), corner(y1, sx, sz), rLeg(y0), rLeg(y1), 12));
    for (let f = 0; f < 4; f++) {
      const [ax, az] = CORNERS[f], [bx, bz] = CORNERS[(f + 1) % 4];
      P.push(cyl(corner(y0, ax, az), corner(y1, bx, bz), .42, .42, 6), cyl(corner(y0, bx, bz), corner(y1, ax, az), .42, .42, 6));
    }
  }
  for (let k = 1; k < JT.length; k++) for (let f = 0; f < 4; f++) {
    const [ax, az] = CORNERS[f], [bx, bz] = CORNERS[(f + 1) % 4];
    P.push(cyl(corner(JT[k], ax, az), corner(JT[k], bx, bz), .5, .5, 6));
  }
  for (const [sx, sz] of CORNERS) P.push(box(sx * half(JT[0]), JT[0] + .6, sz * hz(JT[0]), 7, 1.2, 7));
  for (const rx of [-4.5, 0, 4.5]) {                       // risers on the +z face, clamped at each level
    P.push(cyl(V(rx, JT[0] + 3, hz(JT[0]) + 1.7), V(rx, DECK_Y + 1, hz(DECK_Y - 1.5) + 1.7), .38, .38, 8));
    for (let k = 1; k < JT.length; k++) P.push(box(rx, JT[k], hz(JT[k]) + 1.2, 1.1, .9, 1.4));
  }
  const col = (x, y, z) => {
    const n = vn3(x * .5, y * .35, z * .5), n2 = vn3(x * 2.3, y * 1.1, z * 2.3);
    if (y > 7) { const k = .7 + .6 * n; return [.36 * k, .37 * k, .36 * k]; }                    // painted steel
    if (y > -3) { const k = .55 + .9 * n2; return [.32 * k, .14 * k, .07 * k]; }                 // splash zone: rust
    const grow = sstep(-3, -22, y) * (1 - sstep(-45, -60, y) * .6), o = .6 + .8 * n;             // marine growth, heaviest in the upper water
    const m = Math.min(1, grow * .9 + .15 * n2);
    const c = [lerp(.26, .13 * o, m), lerp(.26, .14 * o, m), lerp(.24, .07 * o, m)];
    if (n2 > .76) return [.6 * m + c[0] * (1 - m), .54 * m + c[1] * (1 - m), .44 * m + c[2] * (1 - m)]; // pale patches of encrusting life
    return c;
  };
  return mergeGeometries(P.map(g => plain(paint(g, col))), false);
}

/* ---------- topside: decks, modules, accommodation, derrick, crane, flare boom, helideck ---------- */
export const SERVER_FACES = [];
// tags (1 Dec 2026, construction sequence): 'base' (decks, accommodation, crane, flare, helideck), 'process' (the old process modules, tanks, pipe racks,
// vents), 'derrick', 'containers' (the three dark server containers of the journey). topsideGeometry() builds all; topsideGeometry(['base']) only the hull.
export function topsideGeometry(tags = null) {
  let TAG = 'base';
  const G = [], add = (g, c, j = .1) => { if (!tags || tags.includes(TAG)) G.push(plain(flat(g, c, j))); };
  const post = (a, b, r, c) => add(cyl(a, b, r, r, 6), c, .05);
  const Y0 = 24.25;
  add(box(0, DECK_Y + 1.2, 0, 34, 2.4, 26), [.22, .23, .23], .06);
  for (const px of [-15, -8, 0, 8, 15]) for (const pz of [-11, 0, 11]) post(V(px, 18.4, pz), V(px, 23.75, pz), .45, [.26, .26, .25]);
  add(box(0, 24, 0, 34, .5, 26), [.30, .31, .31], .06);
  // accommodation block with roof plant
  add(box(-11, Y0 + 7.5, -5, 10, 15, 12), [.62, .60, .55], .05);
  add(box(-11, Y0 + 15.4, -5, 8, 1.6, 9), [.36, .38, .4], .05);
  // process modules
  TAG = 'process';
  add(box(1, Y0 + 3.2, -3, 9, 6.4, 8), [.52, .53, .52]);
  add(box(12, Y0 + 2.2, -11, 7, 4.4, 4), [.5, .5, .48]);
  add(box(-1, Y0 + 1.6, -11, 8, 3.2, 4), [.46, .47, .46]);
  for (const x of [12.5, 15]) add(new THREE.CylinderGeometry(1.2, 1.2, 8, 14).translate(x, Y0 + 4, 1.5), [.5, .48, .42]);
  // three dark server containers on the +z edge (their LED strips are added in buildPlatform)
  TAG = 'containers';
  for (const x of [-3.5, 4.2, 12]) add(box(x, Y0 + 2.4, 8.2, 7.4, 4.8, 7), [.09, .11, .12], .12);
  // upper deck (process: it stands over the area the data centre modules take, so it leaves with the process equipment)
  TAG = 'process';
  add(box(0.5, 30.5, -3, 22, .5, 15), [.3, .31, .31], .06);
  for (const [px, pz] of [[-9, -9], [10, -9], [-9, 3], [10, 3]]) post(V(px, Y0, pz), V(px, 30.25, pz), .4, [.26, .26, .25]);
  add(box(4, 32.4, -4, 6, 3.4, 5), [.5, .5, .48]);
  // derrick: tapered lattice
  TAG = 'derrick';
  const dx = 9, dz = -7, DT = 31;
  const dc = (y, s) => CORNERS.map(([a, b]) => V(dx + a * s, y, dz + b * s));
  const levels = [0, 1, 2, 3, 4, 5].map(i => ({ y: Y0 + 6.5 + (DT / 6) * i, s: lerp(3.5, 1.1, i / 5) }));
  for (let k = 0; k < levels.length - 1; k++) {
    const a = dc(levels[k].y, levels[k].s), b = dc(levels[k + 1].y, levels[k + 1].s);
    for (let i = 0; i < 4; i++) { post(a[i], b[i], .3, [.5, .22, .12]); post(a[i], b[(i + 1) % 4], .12, [.45, .2, .12]); post(a[(i + 1) % 4], b[i], .12, [.45, .2, .12]); post(b[i], b[(i + 1) % 4], .14, [.45, .2, .12]); }
  }
  for (const [a, b] of [[V(dx - 3.5, Y0, dz - 3.5), V(dx - 3.5, Y0 + 6.5, dz - 3.5)], [V(dx + 3.5, Y0, dz - 3.5), V(dx + 3.5, Y0 + 6.5, dz - 3.5)], [V(dx + 3.5, Y0, dz + 3.5), V(dx + 3.5, Y0 + 6.5, dz + 3.5)], [V(dx - 3.5, Y0, dz + 3.5), V(dx - 3.5, Y0 + 6.5, dz + 3.5)]]) post(a, b, .35, [.45, .2, .12]);
  // crane
  TAG = 'base';
  add(box(-12, Y0 + 2.2, 10, 2.6, 4.4, 2.6), [.4, .42, .4]);
  post(V(-12, Y0 + 4.4, 10), V(-27, 41, 25), .42, [.55, .5, .25]);
  post(V(-12, Y0 + 4.4, 10), V(-6, Y0 + 9, 5), .3, [.55, .5, .25]);
  add(box(-6, Y0 + 8.4, 5, 2.4, 1.4, 2.4), [.3, .3, .3]);
  // flare boom
  post(V(15, 27, -11), V(31, 57, -27), .55, [.4, .4, .4]);
  // helideck on struts from the accommodation block
  // 3 Dec (Ingrid's walkthrough: "the helipad intersecting the building"): the deck stood at 37.5 m, below the accommodation roof (39.25 m),
  // and reached 1.2 m into the block. It now sits just above the roof (41 m) and wholly outside the block (edge at x = -16.6, the wall at -16).
  add(new THREE.CylinderGeometry(8.2, 8.2, .6, 40).translate(-24.8, 41, -5), [.18, .2, .2], .05);
  add(new THREE.TorusGeometry(8.2, .12, 6, 40).rotateX(Math.PI / 2).translate(-24.8, 41.4, -5), [.5, .5, .3], .05);
  for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4; post(V(-16, 30, -5 + Math.sin(a) * 4.5), V(-24.8 + Math.cos(a + 3.14) * 6.5, 40.7, -5 + Math.sin(a) * 7.5), .22, [.3, .3, .3]); }
  // lifeboats
  for (const z of [-8.5, -1.5]) add(box(-16.9, 29.5, z, 1.8, 1.8, 3.6), [.62, .2, .08], .05);
  // pipe rack
  TAG = 'process';
  for (const y of [25.1, 25.9, 26.7]) post(V(-16, y, -12.3), V(16, y, -12.3), .45, [.5, .45, .2]);
  // detail that makes it read as a working platform: handrails round the main deck, vents and pipe runs on the modules,
  // stair towers, a lattice crane boom, and a ladder up the derrick
  TAG = 'base';
  const rail = [.62, .5, .08];
  for (const [a, b] of [[V(-17, Y0, 13), V(17, Y0, 13)], [V(-17, Y0, -13), V(17, Y0, -13)], [V(17, Y0, -13), V(17, Y0, 13)], [V(-17, Y0, -13), V(-17, Y0, 13)]]) {
    const len = a.distanceTo(b), n = Math.round(len / 2.2);
    for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); post(p, p.clone().setY(Y0 + 1.15), .05, rail); }
    post(a.clone().setY(Y0 + 1.15), b.clone().setY(Y0 + 1.15), .05, rail); post(a.clone().setY(Y0 + .6), b.clone().setY(Y0 + .6), .04, rail);
  }
  TAG = 'process';
  for (const [x, z] of [[1, -3], [-3, -11], [14, -11], [-1, -11]]) { post(V(x, Y0 + 6.4, z), V(x, Y0 + 8.4, z), .35, [.45, .46, .45]); add(new THREE.CylinderGeometry(.7, .35, .5, 10).translate(x, Y0 + 8.65, z), [.4, .4, .4]); }
  for (const z of [-7.2, -.1]) for (let k = 0; k < 3; k++) post(V(-4, Y0 + 2 + k * .9, z), V(6, Y0 + 2 + k * .9, z), .22, [.5, .46, .22]);
  TAG = 'base';
  { const a = V(-12, Y0 + 4.4, 10), b = V(-27, 41, 25), d = b.clone().sub(a), nrm = V(0, 1, 0), steps = 9;
    for (let i = 0; i < steps; i++) { const p0 = a.clone().addScaledVector(d, i / steps), p1 = a.clone().addScaledVector(d, (i + 1) / steps); const o = (1 - i / steps * .6) * 1.4;
      post(p0.clone().add(V(0, o, 0)), p1.clone().add(V(0, o * .96, 0)), .12, [.55, .5, .25]); post(p0.clone().add(V(0, -o, 0)), p1.clone().add(V(0, -o * .96, 0)), .12, [.55, .5, .25]);
      post(p0.clone().add(V(0, o, 0)), p1.clone().add(V(0, -o * .96, 0)), .08, [.55, .5, .25]); } }
  return mergeGeometries(G, false);
}

function lightsFor() {
  const warm = [1, .82, .5], white = [1, .92, .78], red = [1, .12, .08], list = [], nav = [];
  for (let r = 0; r < 7; r++) for (let c = 0; c < 8; c++) { if (rnd() < .18) continue; list.push({ p: [-15 + c * 1.1, 26.6 + r * 1.9, 1.05], s: .22, c: warm.map(v => v * rnd(.5, .95)) }); }
  for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) { if (rnd() < .2) continue; list.push({ p: [-16.05, 26.6 + r * 1.9, -10.2 + c * 1.1], s: .22, c: warm.map(v => v * rnd(.5, .95)) }); }
  for (let x = -16; x <= 16; x += 2.5) { list.push({ p: [x, 24.8, 13], s: .3, c: white.map(v => v * .5) }); list.push({ p: [x, 24.8, -13], s: .3, c: white.map(v => v * .5) }); }
  for (let z = -11; z <= 11; z += 2.5) { list.push({ p: [17, 24.8, z], s: .3, c: white.map(v => v * .5) }); list.push({ p: [-17, 24.8, z], s: .3, c: white.map(v => v * .5) }); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; list.push({ p: [-23 + Math.cos(a) * 8.2, 37.9, -5 + Math.sin(a) * 8.2], s: .32, c: [.4, 1, .55].map(v => v * .8) }); }
  nav.push({ p: [9, 57.6, -7], s: .6, c: red }, { p: [31, 57.4, -27], s: .6, c: red }, { p: [-27, 41.4, 25], s: .5, c: red }, { p: [17, 25, 13], s: .45, c: red }, { p: [-17, 25, -13], s: .45, c: red });
  return { list, nav };
}

function foamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `${NOISE}uniform float time,light;varying vec2 vUv;varying vec3 vP;
    void main(){float r=length(vP.xz);float e=1.-smoothstep(1.4,2.6,abs(r-2.4));float n=fbm(vP.xz*1.6+time*.35);
      float a=e*smoothstep(.35,.75,n)*.5*(.15+light);gl_FragColor=vec4(vec3(.8,.85,.85)*a,a);}`,
  });
}

/* ---------- truss bridge between two points (world space) ---------- */
function trussBridge(p0, p1, w = 3.6, h = 3.2) {
  const P = [], d = p1.clone().sub(p0), L = d.length(); d.normalize();
  const s = new THREE.Vector3().crossVectors(d, V(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(s, d).normalize();
  const off = (sx, su) => s.clone().multiplyScalar(sx * w / 2).add(u.clone().multiplyScalar(su * h / 2));
  for (const [sx, su] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(cyl(p0.clone().add(off(sx, su)), p1.clone().add(off(sx, su)), .35, .35, 6));
  const n = Math.max(4, Math.round(L / 6));
  for (let i = 0; i <= n; i++) {
    const c = p0.clone().addScaledVector(d, L * i / n), cn = p0.clone().addScaledVector(d, L * Math.min(n, i + 1) / n), o = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => off(a, b));
    for (let k = 0; k < 4; k++) P.push(cyl(c.clone().add(o[k]), c.clone().add(o[(k + 1) % 4]), .16, .16, 5));
    if (i < n) { P.push(cyl(c.clone().add(o[0]), cn.clone().add(o[1]), .13, .13, 5), cyl(c.clone().add(o[3]), cn.clone().add(o[2]), .13, .13, 5)); }
  }
  for (let k = -1; k <= 1; k++) P.push(cyl(p0.clone().add(off(k * .6, -1.6)), p1.clone().add(off(k * .6, -1.6)), .6, .6, 8));
  return mergeGeometries(P.map(g => plain(paint(g, (x, y, z) => { const k = .7 + .6 * vn3(x * .15, y * .3, z * .15); return [.34 * k, .35 * k, .34 * k]; }))), false);
}

/* ---------- the whole installation set ---------- */
// 3 Dec (Ingrid's walkthrough: "at the relevant energy-release moment, a clearly visible cinematic fireball or flare-like release of energy ...
// do not imply an actual industrial accident"): her narration in J0 begins «På en fjelltur på Sotra fikk jeg øye på det som fremstod som en stor
// flamme ute i det fjerne». The distant platforms burn a gas flare at the tip of their flare booms (routine flaring in operation, not an accident):
// a camera-facing flame of turbulent noise, white-gold core, orange edge, a soft halo; it breathes with the soundscape's low band. FLARE (0..1) is
// set by main.js: on in J0 and room 06 only, so the later rooms and the approved final scene are unchanged.
export const FLARE = { value: 0 };
const flareMat = new THREE.ShaderMaterial({
  uniforms: { time: U.time, bands: U.bands, uGain: FLARE, fogD: U.fogD }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vUv;varying float vD;void main(){vUv=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);
    c.xy+=vec2(position.x*11.,position.y*30.)*s;vD=-c.z;gl_Position=projectionMatrix*c;}`,
  fragmentShader: `uniform float time,uGain,fogD;uniform vec3 bands;varying vec2 vUv;varying float vD;
    void main(){if(uGain<.003)discard;float y=vUv.y,x=(vUv.x-.5)*2.;
      x+=sin(y*7.-time*8.3)*.1*y+sin(y*15.-time*12.1)*.05*y+sin(y*3.1-time*2.7)*.06*y;
      float w=pow(max(1.-y,0.),.55)*.5*(.85+.15*sin(time*9.+y*11.)),d=abs(x)/max(w,.001);
      float body=smoothstep(1.,.15,d)*smoothstep(1.,.62,y)*smoothstep(0.,.05,y),core=pow(body,2.4);
      float halo=exp(-length(vec2(x*.55,(y-.28)*1.25))*2.6)*.5;
      float lo=bands.x,k=uGain*(1.+.9*lo)*(.9+.1*sin(time*17.));
      vec3 c=(vec3(1.,.36,.06)*body*2.2+vec3(1.,.86,.55)*core*3.2+vec3(1.,.45,.12)*halo)*k*exp(-pow(fogD*vD*.55,2.));
      gl_FragColor=vec4(c,1.);}`,
});
function flare() { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, .5, 0); const m = new THREE.Mesh(g, flareMat); m.position.set(31, 56.6, -27); m.frustumCulled = false; m.renderOrder = 12; return m; }
export function buildPlatforms(scene) {
  const tex = steelTexture();
  // The steel was almost black in daylight (dark texture times dark vertex colours); the colour factor lifts it to painted steel.
  const steel = new THREE.MeshStandardMaterial({ color: new THREE.Color(1.7, 1.7, 1.7), vertexColors: true, map: tex, roughness: .62, metalness: .22 });
  const jGeo = jacketGeometry(), tGeo = topsideGeometry(), lights = lightsFor();
  const gain = { value: 1 }, ledGain = { value: 0 };
  const lightMat = beadMaterial({ base: .9, gain }), navMat = beadMaterial({ base: 1.6, blink: true, gain });
  const foamGeo = new THREE.RingGeometry(1.2, 4.2, 28, 1); foamGeo.rotateX(-Math.PI / 2);
  const foamMat = foamMaterial();

  function platform(x, z, rot, sc, full) {
    const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = rot; root.scale.setScalar(sc);
    const jacket = new THREE.Mesh(jGeo, steel); root.add(jacket);
    const top = new THREE.Group(); root.add(top);
    top.add(new THREE.Mesh(tGeo, steel));
    top.add(beadPoints(lights.list, lightMat), beadPoints(lights.nav, navMat));
    for (const [sx, sz] of CORNERS) { const f = new THREE.Mesh(foamGeo, foamMat); f.position.set(sx * half(0), .35, sz * hz(0)); f.renderOrder = 11; root.add(f); }
    scene.add(root);
    return { root, top, jacket };
  }
  const A = platform(0, 0, 0, 1, true);
  const B = platform(-88, -62, .5, .86), Cc = platform(72, -92, -.35, .8);
  const far = [platform(-210, -190, 1.2, .9), platform(175, -235, .2, .9), platform(-20, -330, .8, .9)];
  for (const f of far) f.top.add(flare());   // the gas flares (FLARE above)

  // Server LED strips on the three dark containers (instanced, HDR colours so the bloom picks them up).
  const stripGeo = new THREE.BoxGeometry(.2, 3.4, .08), NSTR = 3 * 2 * 7;
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const strips = new THREE.InstancedMesh(stripGeo, stripMat, NSTR); const dm = new THREE.Object3D(); let si = 0;
  for (const cx of [-3.5, 4.2, 12]) for (const side of [1, -1]) for (let i = 0; i < 7; i++) { dm.position.set(cx - 3 + i * 1, 24.25 + 2.4, 8.2 + side * 3.55); dm.updateMatrix(); strips.setMatrixAt(si++, dm.matrix); }
  strips.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NSTR * 3), 3); strips.frustumCulled = false;
  A.top.add(strips);

  // Truss bridge between B and C and pipeline bundles (static; stays when A's topside leaves).
  const b0 = V(-88 + 16, 26.8, -62 - 2), b1 = V(72 - 14, 26.4, -92 + 4);
  const bridge = new THREE.Mesh(trussBridge(b0, b1), steel); scene.add(bridge);

  /* ---------- the marine heat exchanger (1 Dec 2026: was a sealed "data centre" capsule, which looked like Microsoft's Natick; Ingrid's correction) ----------
     An ILLUSTRATIVE plate heat exchanger on a steel skid on the seabed: a fixed frame and a pressure plate with a pack of vertical plates between them,
     held by tie rods; the closed cooling loop from the servers on the platform enters and leaves through the four nozzles on the fixed frame; the
     seawater passes between the plates. Not a design: the type, size and placement are not assessed. */
  const CP = V(32, 0, 20); CP.y = seabedHeight(CP.x, CP.z) + 4.4;
  const capsule = new THREE.Group(); capsule.position.copy(CP);
  {
    const P = [], R = 3.2;
    // 2 Dec (approved): the housing in the language of the old capsule: the same rounded body and domed ends, but opened by four long slots along its sides,
    // so the seawater can pass through and the plate pack inside can be seen. The closed loop from the platform enters through the dome at -x.
    const SL = 4, gap = .42;                                                                                     // four shell bands with a slot between each
    for (let k = 0; k < SL; k++) { const a0 = k / SL * TAU + gap / 2, band = new THREE.CylinderGeometry(R, R, 9, 10, 1, true, a0, TAU / SL - gap); band.rotateZ(Math.PI / 2); P.push(band); }
    for (const s of [-1, 1]) { const cap = new THREE.SphereGeometry(R, 32, 16, 0, TAU, 0, Math.PI / 2); cap.rotateZ(-s * Math.PI / 2); cap.translate(s * 4.5, 0, 0); P.push(cap); }
    for (const x of [-3, 0, 3]) P.push(new THREE.TorusGeometry(R + .06, .12, 8, 40).rotateY(Math.PI / 2).translate(x, 0, 0));           // stiffening rings
    // 3 Dec (industrial realism): the plate pack as real plate heat exchangers are built: 60 thin stainless plates with a dark gasket between each
    // (seen edge-on through the slots, as real packs are), a thick fixed frame plate and pressure plate at the ends, four tie rods with nuts
    const PL = [], GK = [], BT = [];
    for (let i = 0; i < 60; i++) { const x = -4.13 + i * .14, gx = x + .07; PL.push(box(x, 0, 0, .05, 4.2, 3.9));
      if (i < 59) { GK.push(box(gx, 1.97, 0, .09, .12, 3.76), box(gx, -1.97, 0, .09, .12, 3.76), box(gx, 0, 1.82, .09, 3.82, .12), box(gx, 0, -1.82, .09, 3.82, .12)); } }   // the gasket is a seal round the edge: the channel between two plates stays open
    for (const x of [-4.36, 4.36]) PL.push(box(x, 0, 0, .16, 4.5, 4.2));
    for (const y of [-1.95, 1.95]) for (const z of [-1.82, 1.82]) { BT.push(new THREE.CylinderGeometry(.05, .05, 9.1, 8).rotateZ(Math.PI / 2).translate(0, y, z)); for (const x of [-4.52, 4.52]) BT.push(new THREE.CylinderGeometry(.09, .09, .12, 6).rotateZ(Math.PI / 2).translate(x, y, z)); }
    for (const z of [-1.1, 1.1]) P.push(new THREE.CylinderGeometry(.42, .42, 1.4, 16).rotateZ(Math.PI / 2).translate(-8.1, .6, z));    // nozzles of the closed loop
    for (const z of [-1.4, 1.4]) P.push(new THREE.CylinderGeometry(.42, .42, 6, 14).translate(-6.5, 1.9 + 3, z));                   // the loop rising toward the platform
    // 2 Dec (subsea practice): bolted flanges where pipe meets nozzle, saddle supports under the body, anodes against corrosion, lifting padeyes
    for (const z of [-1.1, 1.1]) for (const x of [-7.4, -8.7]) P.push(new THREE.CylinderGeometry(.62, .62, .14, 20).rotateZ(Math.PI / 2).translate(x, .6, z));
    for (const z of [-1.4, 1.4]) for (const y of [2.2, 4.6, 7.4]) P.push(new THREE.CylinderGeometry(.62, .62, .14, 20).translate(-6.5, y, z));
    for (const x of [-3, 3]) { P.push(box(x, -R + .2, 0, .5, 1.2, 5.2)); const cr = new THREE.CylinderGeometry(R + .25, R + .25, .5, 28, 1, true, Math.PI * .6, Math.PI * .8); cr.rotateZ(Math.PI / 2); cr.translate(x, 0, 0); P.push(cr); }
    for (let i = 0; i < 8; i++) { const a = -1.2 + (i % 4) * .8, x = i < 4 ? -2 : 1.5; P.push(box(x, Math.sin(a) * (R + .14), Math.cos(a) * (R + .14), .9, .18, .18)); }
    for (const x of [-3.6, 3.6]) for (const z of [-1, 1]) P.push(box(x, R + .25, z, .14, .5, .5));
    for (const z of [-2.4, 2.4]) P.push(box(0, -R - .5, z, 16, .6, .8));
    for (const x of [-6, -2, 2, 6]) P.push(box(x, -R - .5, 0, .8, .6, 5.6));
    for (const x of [-6.5, 6.5]) for (const z of [-2.4, 2.4]) P.push(box(x, -R - 2.2, z, 1, 3.6, 1));
    for (const dy of [1.0, -1.1]) P.push(new THREE.CylinderGeometry(1.1, 1.1, .8, 18).rotateZ(Math.PI / 2).translate(8.6, dy, 0));
    // bolting: 12 studs with a nut on each side on every flange (nozzles: axis x; risers: axis y); weld beads where the domes meet the shell and
    // around the nozzles; the skid stands on a stiffened mud mat on the seabed (subsea practice)
    const studs = (cx, cy, cz, axis) => { for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, u = Math.cos(a) * .52, v = Math.sin(a) * .52;
      const s = new THREE.CylinderGeometry(.03, .03, .34, 6), nA = new THREE.CylinderGeometry(.055, .055, .06, 6).translate(0, .14, 0), nB = new THREE.CylinderGeometry(.055, .055, .06, 6).translate(0, -.14, 0);
      for (const g of [s, nA, nB]) { if (axis === 'x') g.rotateZ(Math.PI / 2).translate(cx, cy + u, cz + v); else g.translate(cx + u, cy, cz + v); BT.push(g); } } };
    for (const z of [-1.1, 1.1]) for (const x of [-7.4, -8.7]) studs(x, .6, z, 'x');
    for (const z of [-1.4, 1.4]) for (const y of [2.2, 4.6, 7.4]) studs(-6.5, y, z, 'y');
    for (const x of [-4.5, 4.5]) P.push(new THREE.TorusGeometry(R + .01, .035, 6, 48).rotateY(Math.PI / 2).translate(x, 0, 0));
    for (const z of [-1.1, 1.1]) P.push(new THREE.TorusGeometry(.44, .04, 6, 20).rotateY(Math.PI / 2).translate(-7.55, .6, z));
    P.push(box(0, -R - 4.08, 0, 18, .16, 7.6)); for (const x of [-8, -4, 0, 4, 8]) P.push(box(x, -R - 3.9, 0, .14, .36, 7.4)); for (const z of [-3.6, 0, 3.6]) P.push(box(0, -R - 3.9, z, 17.8, .36, .14));
    // weathering (3 Dec): the coating darkens toward the seabed, and patches of marine growth (grey-green, brown) take the lower shell and the skid
    const col = (x, y, z) => { const n = vn3(x * .6, y * .6, z * .6), g = Math.min(1, Math.max(0, (-y + 1.5) / 6)); const k = .75 + .5 * n;
      const c = [lerp(.5, .14, g) * k, lerp(.51, .15, g) * k, lerp(.47, .08, g) * k], gr = Math.max(0, vn3(x * 2.3 + 7, y * 2.3, z * 2.3) - .45) * 2 * Math.min(1, Math.max(0, (-y + .5) / 3));
      return [lerp(c[0], .2, gr), lerp(c[1], .22, gr), lerp(c[2], .14, gr)]; };
    capsule.add(new THREE.Mesh(mergeGeometries(P.map(g => plain(paint(g, col))), false), new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: .62, metalness: .4, side: THREE.DoubleSide })));
    capsule.add(new THREE.Mesh(mergeGeometries(PL.map(plain), false), new THREE.MeshStandardMaterial({ color: new THREE.Color(.55, .57, .58), roughness: .32, metalness: .85 })));
    capsule.add(new THREE.Mesh(mergeGeometries(GK.map(plain), false), new THREE.MeshStandardMaterial({ color: new THREE.Color(.03, .03, .03), roughness: .8 })));
    capsule.add(new THREE.Mesh(mergeGeometries(BT.map(plain), false), new THREE.MeshStandardMaterial({ color: new THREE.Color(.16, .15, .14), roughness: .55, metalness: .7 })));
    // (3 Dec: the row of glowing beads from the old capsule is gone: a heat exchanger has no lights)
    // 3 Dec (the cooling principle, illustrative): two different waters. The CLOSED LOOP from the servers (flows.js: amber warm return coming down,
    // teal cooled supply going up) inside its pipes and nozzles; the SEAWATER outside, a separate stream of fine pale particles that the current
    // carries through the open slots and between the plates, taking on a faint warmth on the way and rising a little as it leaves. Not a calculation.
    capsule.add(flowLine([V(-6.5, 7.9, -1.4), V(-6.5, 1.9, -1.4), V(-6.5, .6, -1.1), V(-8.1, .6, -1.1)], .46, 'warm'));
    capsule.add(flowLine([V(-8.1, .6, 1.1), V(-6.5, .6, 1.1), V(-6.5, 1.9, 1.4), V(-6.5, 7.9, 1.4)], .46, 'cold'));
    { const NSW = LOW ? 900 : 1800, a = new Float32Array(NSW * 3);
      let s0 = 4242; const r = () => ((s0 = (s0 * 16807) % 2147483647) - 1) / 2147483646;
      for (let i = 0; i < NSW; i++) { const gap = (r() * 59) | 0; a[i * 3] = -4.06 + gap * .14 + (r() - .5) * .04; a[i * 3 + 1] = (r() - .5) * 3.8; a[i * 3 + 2] = r(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
      const swMat = new THREE.ShaderMaterial({ uniforms: { time: U.time, uPx: PX, fogD: U.fogD }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `uniform float time,uPx,fogD;varying vec3 vC;varying float vA;
          void main(){float u=fract(position.z+time*.045);float z=mix(-7.,7.,u);float w=smoothstep(-2.,2.,z);
            vec3 p=vec3(position.x,position.y+w*w*1.2*smoothstep(2.,7.,z),z);
            vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;
            vC=mix(vec3(.55,.7,.78),vec3(.85,.62,.42),w*.55);vA=smoothstep(0.,.08,u)*(1.-smoothstep(.9,1.,u))*exp(-pow(fogD*d,2.));
            gl_PointSize=clamp(.06*uPx/max(d,.1),1.,6.);}`,
        fragmentShader: `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-d*d*4.)*vA*.55,1.);}` });
      const sw = new THREE.Points(g, swMat); sw.frustumCulled = false; capsule.add(sw); }
    scene.add(capsule);
  }

  /* ---------- supply pipe (hot) and return pipe (cold) between the capsule and the heat-use node ---------- */
  const NODE = V(122, 0, 44); NODE.y = seabedHeight(NODE.x, NODE.z) + 11;
  const startS = V(CP.x + 9.2, CP.y + 1.0, CP.z), endS = V(NODE.x - 9, NODE.y, NODE.z);
  const supplyPts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, x = lerp(startS.x, endS.x, t), z = lerp(startS.z, endS.z, t) + Math.sin(t * TAU) * 6 * (1 - t * .3); supplyPts.push(V(x, lerp(startS.y, endS.y, t) + Math.sin(t * Math.PI) * 1.5, z)); }
  const supplyCurve = new THREE.CatmullRomCurve3(supplyPts, false, 'centripetal');
  const returnPts = supplyPts.map((p, i) => V(p.x, Math.max(seabedHeight(p.x, p.z) + 2.4, p.y - 5.5), p.z + 7)); returnPts[0] = V(CP.x + 9.2, CP.y - 1.1, CP.z + 1.5); returnPts[8] = V(NODE.x - 8, NODE.y - 3, NODE.z + 4);
  const returnCurve = new THREE.CatmullRomCurve3(returnPts, false, 'centripetal');

  const PIPE_R = 2.0, pipeLen = supplyCurve.getLength();
  const pipeMat = new THREE.ShaderMaterial({
    uniforms: { ...U, uLen: { value: pipeLen } }, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;varying vec3 vN;${VS_FOG}void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${FOG}${NOISE}uniform float time,light,heat,uLen;varying vec2 vUv;varying vec3 vN;${VS_FOG}
    void main(){float along=vUv.x*uLen;
      if(gl_FrontFacing){
        float k=.45+.55*max(dot(normalize(vN),normalize(vec3(.3,1.,.2))),0.);
        float seam=smoothstep(.93,1.,abs(fract(along/9.)-.5)*2.);   // flange seams
        float g=smoothstep(.35,.75,fbm(vec2(along*.25,vUv.y*7.)));
        vec3 c=mix(vec3(.2,.2,.19),vec3(.08,.11,.05),g*.8)*k*(.35+.65*light)+vec3(.12,.07,.04)*seam;
        c+=vec3(1.,.4,.12)*heat*.12*(.5+.5*sin(along*.25-time*1.5));
        gl_FragColor=vec4(fog(c,vD),1.);
      }else{
        float s=abs(fract(along/6.)-.5)*2.,seam=smoothstep(.93,1.,s);
        // dark steel lit by the warm water around the camera; streaks of flow run along the length; the far end glows
        float lit=exp(-vD*.09);
        float streak=pow(.5+.5*sin(vUv.y*37.7+fbm(vec2(along*.18-time*.5,vUv.y*6.))*5.),5.);
        float pulse=pow(.5+.5*sin(along*.22-time*2.2),10.);
        vec3 hot=mix(vec3(1.,.42,.14),vec3(.95,.62,.3),vUv.x);
        vec3 c=vec3(.012,.010,.009)+hot*(.05+.55*streak*(.4+.6*pulse))*lit*(1.+heat*.5)+vec3(.9,.5,.25)*seam*.35*lit;
        float haze=1.-exp(-vD*.035);
        c=mix(c,vec3(.55,.2,.06),haze*.7);
        gl_FragColor=vec4(c,1.);}}`,
  });
  const supplyMesh = new THREE.Mesh(new THREE.TubeGeometry(supplyCurve, 260, PIPE_R, 20, false), pipeMat); scene.add(supplyMesh);
  const returnMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.16, .2, .21), map: tex, roughness: .6, metalness: .3 });
  const returnMesh = new THREE.Mesh(new THREE.TubeGeometry(returnCurve, 200, 1.1, 14, false), returnMat); scene.add(returnMesh);

  // Stands under the supply pipe
  const stands = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1, 1.4), steel, 8);
  // 5 Dec (portfolio): a stand never reaches above the pipe's underside (where the pipe ran low, the 1 m minimum pushed the box up through the
  // pipe wall: dark squares inside the pipe); each stand is turned with the pipe and sunk into the seabed instead
  for (let i = 0; i < 8; i++) { const p = supplyCurve.getPointAt((i + 1) / 9), tg = supplyCurve.getTangentAt((i + 1) / 9), sb = seabedHeight(p.x, p.z), topY = p.y - PIPE_R - .08, botY = sb - .8, hgt = Math.max(.2, topY - botY);
    dm.position.set(p.x, botY + hgt / 2, p.z); dm.rotation.set(0, Math.atan2(-tg.z, tg.x), 0); dm.scale.set(1, hgt, 1); dm.updateMatrix(); stands.setMatrixAt(i, dm.matrix); }
  stands.frustumCulled = false; scene.add(stands);
  // flanged collars where the pipe leaves the heat exchanger and where it meets the heat-use node: the open mouth reads as a fitted joint
  // (the camera still flies through it) instead of a cut tube end glowing orange
  { const collarGeo = new THREE.CylinderGeometry(PIPE_R + .22, PIPE_R + .22, 1.6, 28, 1, true), flangeGeo = new THREE.TorusGeometry(PIPE_R + .26, .16, 8, 28), up = V(0, 1, 0);
    const collarMat = pipeMat;   // the pipe's own underwater shading and fog (a standard material drew pale white down here)
    for (const [u, dir] of [[0, 1], [1, -1]]) { const p = supplyCurve.getPointAt(u), tg = supplyCurve.getTangentAt(u), q = new THREE.Quaternion().setFromUnitVectors(up, tg);
      const collar = new THREE.Mesh(collarGeo, collarMat);
      collar.quaternion.copy(q); collar.position.copy(p).addScaledVector(tg, .5 * dir); scene.add(collar);
      for (const off of [-.3, 1.3]) { const f = new THREE.Mesh(flangeGeo, collarMat); f.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), tg)); f.position.copy(p).addScaledVector(tg, off * dir); scene.add(f); } } }

  // Warm particles carried along the supply pipe (path in a uniform array, so the motion costs no CPU).
  const NP = 33, path = []; for (let i = 0; i < NP; i++) path.push(supplyCurve.getPointAt(i / (NP - 1)));
  const NPART = LOW ? 400 : 900, ar = new Float32Array(NPART * 4); let _s = 98765; for (let i = 0; i < ar.length; i++) ar[i] = ((_s = (_s * 16807) % 2147483647) - 1) / 2147483646;
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NPART * 3), 3)); pg.setAttribute('aR', new THREE.BufferAttribute(ar, 4));
  const partMat = new THREE.ShaderMaterial({
    uniforms: { ...U, pxs: PX, uPath: { value: path } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aR;uniform vec3 uPath[33];uniform float time,pxs,heat;varying float vA;
    void main(){float s=fract(aR.x+time*(.01+aR.y*.012))*32.;int i=int(floor(s));vec3 p=mix(uPath[i],uPath[min(i+1,32)],fract(s));
      p+=(aR.yzw-.5)*2.7;vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;
      gl_PointSize=clamp(.1*pxs/max(d,.3),1.,9.);vA=smoothstep(0.,2.,d)*(.5+.5*aR.w)*(1.+heat*.6);}`,
    fragmentShader: `varying float vA;void main(){float a=smoothstep(.5,0.,length(gl_PointCoord-.5))*vA;gl_FragColor=vec4(vec3(1.,.6,.28)*a,a);}`,
  });
  const flowParts = new THREE.Points(pg, partMat); flowParts.frustumCulled = false; scene.add(flowParts);

  // Heat-use node: a glass-like sphere with a steel frame; the 2D loop's "FISKEANLEGG" end.
  const nodeMat = new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN;${VS_FOG}void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${NOISE}uniform float time,heat;varying vec3 vN;${VS_FOG}
    void main(){vec3 v=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(normalize(vN),v)),2.);
      float sw=.7+.3*fbm(vW.xz*.3+vW.y*.2+time*.1);
      vec3 c=vec3(1.,.5,.18)*(gl_FrontFacing?(.04+.7*f):(.1+.25*f))*sw*(1.+heat*.5);
      gl_FragColor=vec4(c*exp(-vD*.004),1.);}`,
  });
  const node = new THREE.Group(); node.position.copy(NODE);
  node.add(new THREE.Mesh(new THREE.SphereGeometry(9, 48, 24), nodeMat));
  for (const r of [[0, 0, 0], [Math.PI / 2, 0, 0], [0, 0, Math.PI / 2]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(9.05, .22, 8, 64), steel); t.rotation.set(...r); node.add(t); }
  scene.add(node);

  /* ---------- per-frame ---------- */
  const ledA = new THREE.Color(.45, .9, 1), ledB = new THREE.Color(1, .55, .2), tmp = new THREE.Color();
  function update(t, remove, compute, heat) {
    A.top.position.y = remove * 95;
    A.top.rotation.z = remove * .06 * Math.sin(t * .4);
    A.top.rotation.x = remove * .04 * Math.cos(t * .33);
    gain.value = 1 - sstep(.55, .95, remove) * 0;                         // lights stay on while the deck is lifted away
    stripMat.color.setScalar(compute);
    ledGain.value = compute;
    for (let i = 0; i < NSTR; i++) { const k = (.55 + .45 * Math.sin(t * (3 + i % 5) + i * 1.7)) * 1.1; tmp.lerpColors(ledA, ledB, heat).multiplyScalar(k); strips.setColorAt(i, tmp); }
    strips.instanceColor.needsUpdate = true;
    strips.visible = compute > .01;
  }

  return {
    // geometry and materials the museum rooms reuse (same jacket, same topside, same lights)
    assets: { jGeo, tGeo, steel, lights, lightMat, navMat, tex, tGeoBase: topsideGeometry(['base']), tGeoProcess: topsideGeometry(['process']), tGeoDerrick: topsideGeometry(['derrick']) },
    A, B, C: Cc, far, bridge, capsule, CP, NODE, node, supplyCurve, returnCurve, pipeLen, steel,
    labels: { capsule: V(CP.x, CP.y + 7, CP.z), node: V(NODE.x, NODE.y + 12, NODE.z) },
    update,
  };
}
