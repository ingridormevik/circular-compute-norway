// Landscape kit for the rooms that happen on land and by the coast (before the platforms): a fjord with mountains, forest, a waterfall, a mill wheel,
// telephone kiosks and a radio mast. Everything is procedural and lives inside the journey's own light, fog and sea (the sea plane at y = 0 is the fjord),
// like rooms 06 and 10: no box, no glass. Heights and colours are tuned for the hazy golden dawn the journey already has, not for a clear day.
// Nothing here states a fact: these are illustrations of the situations Ingrid's script describes, and every room that uses them says so.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, LOW } from './shared.js';
import { FOG, NOISE, VS_FOG, V, rnd, seed, TAU, sstep, vn3, cyl, plain, lerp } from './util.js';

const fb = (x, z) => { let a = .5, f = 1, s = 0; for (let i = 0; i < 5; i++) { s += a * vn3(x * f, 0, z * f); f *= 2.03; a *= .5; } return s; };   // 0 .. about 0.97

// The land around a fjord that runs along z (local coordinates): water in the middle (below y = 0, so the sea plane covers it), mountains up the sides,
// the head of the fjord closing in at z = -1500. Used by the terrain mesh, by the trees and by the tests that keep the camera above ground.
export function landH(x, z) {
  const side = Math.abs(x), wall = sstep(105, 720, side);
  const ridge = 30 + 560 * fb(x * .0031 + 11, z * .0031 + 7);
  let h = wall * ridge + 16 * fb(x * .021, z * .021) * (.25 + wall);
  h -= 14 * (1 - sstep(0, 135, side));
  h += sstep(-850, -1500, z) * 260;
  return quarry(x, z, h);
}
// Room 07 (1 Dec 2026): an old open-pit mine on the left wall of the fjord, a flat floor at 3 m that opens onto the shore, with a rock face at its
// back where the tunnel to the mountain hall begins (an illustration of a mine reused for a data centre, not a model of Lefdal).
export const QUARRY = { x: -178, z: -290, r: 62, floor: 3 };
function quarry(x, z, h) {
  // an ellipse, stretched toward the shore so the pit opens onto the fjord; nothing outside it changes (the other rooms' ground stays exactly as it was)
  const dx = (x - QUARRY.x) * (x > QUARRY.x ? .62 : .60), dz = z - QUARRY.z, d = Math.hypot(dx, dz);
  if (d >= QUARRY.r || h <= QUARRY.floor) return h;
  return lerp(h, QUARRY.floor, 1 - sstep(QUARRY.r * .78, QUARRY.r, d));
}

/* ---------- terrain: one displaced plane, shaded by height and slope in the journey's light ---------- */
export function buildTerrain(parent, { w = 2600, d = 3100, cz = -650 } = {}) {
  const nx = LOW ? 130 : 230, nz = LOW ? 160 : 280;
  const g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2); g.translate(0, 0, cz);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, landH(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: `varying vec3 vTerrain;varying vec3 vN;${VS_FOG}void main(){vTerrain=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${FOG}${NOISE}uniform float time,light;uniform vec3 sunDir,sunCol,skyHor,skyTop;varying vec3 vN;varying vec3 vTerrain;${VS_FOG}
    void main(){
      // Carve the existing mine tunnel out of the landscape. The tunnel's own
      // floor, walls and vault enclose this void; no camera-dependent set switch.
      float tunnelSide=abs(vTerrain.z-(${QUARRY.z.toFixed(1)}));
      if(vTerrain.x<${(QUARRY.x-58+.2).toFixed(1)} && vTerrain.x>${(QUARRY.x-124-.5).toFixed(1)} && tunnelSide<4.65){
        float tunnelRoof=${(QUARRY.floor+3.2).toFixed(1)}+sqrt(max(0.,4.65*4.65-tunnelSide*tunnelSide));
        if(vTerrain.y<tunnelRoof)discard;
      }
      vec3 n=normalize(vN);float h=vW.y,slope=1.-n.y;
      float v=fbm(vW.xz*.012)*.6+fbm(vW.xz*.07)*.25+fbm(vW.xz*.28)*.15;
      vec3 rock=vec3(.16,.15,.14)*(.68+.65*v), moss=vec3(.075,.098,.052)*(.68+.72*v), heath=vec3(.17,.15,.092)*(.68+.62*v), wet=vec3(.06,.06,.055);
      vec3 c=mix(moss,heath,smoothstep(80.,260.,h+60.*(v-.5)));
      c=mix(c,rock,smoothstep(.20,.48,slope+.26*(v-.5)));
      c=mix(c,wet,1.-smoothstep(-2.,7.,h));                                   // the wet rim at the water
      float snow=smoothstep(300.,420.,h+80.*(v-.5))*(1.-smoothstep(.35,.62,slope));
      c=mix(c,vec3(.78,.82,.86),snow);
      vec3 L=normalize(sunDir);float dif=max(dot(n,L),0.);
      vec3 amb=mix(vec3(.03,.035,.04),skyHor*.55,n.y*.5+.5);
      c*=amb*(.55+.6*light)+sunCol*dif*(.9+.6*light)*.62;
      c+=sunCol*pow(1.-max(dot(n,normalize(cameraPosition-vW)),0.),4.)*.05*light;   // a thin warm rim on the ridges
      gl_FragColor=vec4(fog(c,vD),1.);}`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; parent.add(mesh);
  return mesh;
}

/* ---------- vegetation: branching birch and pine, tiered spruce, shrubs and shore stones, distributed by height, slope and nearness to water ---------- */
// A tree is built once per variant by a recursive branching walk (tapered limbs, leaf or needle clumps at the tips) into one merged geometry with vertex colours, then instanced
// with random scale, lean and tint. No two neighbouring trees share a silhouette: three variants of each species, rotated and scaled.
function limb(a, b, r0, r1, col, parts) { const g = cyl(a, b, r0, r1, 5); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { c[i * 3] = col[0]; c[i * 3 + 1] = col[1]; c[i * 3 + 2] = col[2]; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(plain(g)); }
function clump(c, r, sy, col, parts) { const g = new THREE.IcosahedronGeometry(r, 0); g.scale(1, sy, 1); g.rotateY(rnd(0, TAU)); g.translate(c.x, c.y, c.z); const p = g.attributes.position, cc = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = .8 + .4 * rnd(); cc[i * 3] = col[0] * k; cc[i * 3 + 1] = col[1] * k; cc[i * 3 + 2] = col[2] * k; } g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); parts.push(plain(g)); }
function treeVariant(kind) {
  const parts = [], up = V(0, 1, 0);
  const grow = (p, d, len, rad, depth, maxD) => {
    const q = V().copy(p).addScaledVector(d, len); const bark = kind === 'birch' ? (depth < 2 ? [.5, .48, .43] : [.28, .24, .2]) : [.2, .12, .07];
    limb(p, q, rad, Math.max(.02, rad * .62), bark, parts);
    if (depth >= maxD) { const n = 2; for (let i = 0; i < n; i++) clump(q.clone().add(V(rnd(-.45, .45), rnd(0, .55), rnd(-.45, .45))), kind === 'birch' ? rnd(.65, 1.15) : rnd(.9, 1.6), kind === 'birch' ? .68 : .45, kind === 'birch' ? [.065, .105, .035] : [.045, .09, .045], parts); return; }
    const kids = depth === 0 ? (kind === 'birch' ? 3 : 4) : 2;
    for (let i = 0; i < kids; i++) {
      const ang = rnd(0, TAU), tilt = kind === 'birch' ? rnd(.45, .85) : rnd(.9, 1.35), nd = V(Math.sin(tilt) * Math.cos(ang), Math.cos(tilt) * (kind === 'birch' ? 1 : .35), Math.sin(tilt) * Math.sin(ang)).add(d.clone().multiplyScalar(.7)).normalize();
      grow(depth === 0 ? V().copy(p).addScaledVector(d, len * rnd(.45, 1)) : q, nd, len * rnd(.5, .75), rad * .55, depth + 1, maxD);
    }
  };
  if (kind === 'birch') { const h = rnd(5.5, 8); grow(V(0, 0, 0), V(rnd(-.06, .06), 1, rnd(-.06, .06)).normalize(), h * .62, .17, 0, 3); }
  else { const h = rnd(9, 13); limb(V(0, 0, 0), V(rnd(-.4, .4), h, rnd(-.4, .4)), .24, .08, [.22, .13, .08], parts); for (let i = 0; i < 7; i++) { const y = h * (.45 + i * .075), a = rnd(0, TAU), L = rnd(1.8, 3.4) * (1.15 - i * .08), tip = V(Math.cos(a) * L, y + rnd(.3, 1), Math.sin(a) * L); limb(V(0, y, 0), tip, .07, .03, [.22, .13, .08], parts); clump(tip, rnd(.9, 1.5), .42, [.05, .1, .05], parts); } clump(V(0, h + .5, 0), 1.1, .6, [.05, .1, .05], parts); }
  return mergeGeometries(parts);
}
const SPRUCE = () => { const tier = (r, h, y) => { const c = new THREE.ConeGeometry(r, h, 7, 1, true); c.translate(0, y + h / 2, 0); const p = c.attributes.position, cc = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = .8 + .5 * (p.getY(i) - y) / h; cc[i * 3] = .022 * k; cc[i * 3 + 1] = .04 * k; cc[i * 3 + 2] = .026 * k; } c.setAttribute('color', new THREE.BufferAttribute(cc, 3)); return plain(c); }; const trunk = cyl(V(0, 0, 0), V(0, .3, 0), .12, .1, 5); const tc = new Float32Array(trunk.attributes.position.count * 3).fill(.1); trunk.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  return mergeGeometries([plain(trunk), tier(1, .46, .05), tier(.78, .4, .35), tier(.52, .38, .67)]); };
export function buildForest(parent, { nSpruce = LOW ? 1400 : 3600, nPine = LOW ? 150 : 520, nBirch = LOW ? 150 : 420, nShrub = LOW ? 500 : 2000, hMax = 230, xMax = 900, z0 = 250, z1 = -1500, avoid = [], streams = [] } = {}) {
  seed(909);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U }, vertexColors: true, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vN;varying vec3 vC;varying float vR;${VS_FOG}void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix*instanceMatrix)*normal);vC=color*instanceColor;vR=position.y;vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${FOG}uniform float light;uniform vec3 sunDir,sunCol,skyHor;varying vec3 vN;varying vec3 vC;varying float vR;${VS_FOG}
    void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float dif=max(dot(n,normalize(sunDir)),0.);
      vec3 c=vC*(.75+.5*light)*(.55+.45*smoothstep(0.,10.,vR))+vC*sunCol*dif*.5*light+skyHor*.025;
      gl_FragColor=vec4(fog(c,vD),1.);}`,
  });
  const inst = (geos, n, place) => { const per = Math.ceil(n / geos.length); return geos.map(g => { const m = new THREE.InstancedMesh(g, mat, per); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(per * 3), 3); m.count = 0; m.frustumCulled = false; parent.add(m); return m; }); };
  const nearWater = (x, z, h) => { let d = 1e9; for (const s of streams) d = Math.min(d, Math.hypot(x - s[0], z - s[1])); return Math.min(d, 6 * Math.max(0, h)); };       // distance to a stream, or 6 m per metre of height above the fjord
  const slopeAt = (x, z) => { const e = 3; return Math.hypot(landH(x + e, z) - landH(x - e, z), landH(x, z + e) - landH(x, z - e)) / (2 * e); };
  const sp = [0, 1, 2].map(() => SPRUCE()), pi = [0, 1, 2].map(() => treeVariant('pine')), bi = [0, 1, 2].map(() => treeVariant('birch'));
  const sM = inst(sp, nSpruce), pM = inst(pi, nPine), bM = inst(bi, nBirch);
  const dm = new THREE.Object3D(), col = new THREE.Color(); let tries = 0, ns = 0, np = 0, nb = 0;
  const put = (meshes, k, x, z, h, s, tint) => { const m = meshes[k % meshes.length]; dm.position.set(x, h - .25, z); dm.rotation.set(rnd(-.06, .06), rnd(0, TAU), rnd(-.06, .06)); dm.scale.setScalar(s); dm.updateMatrix(); m.setMatrixAt(m.count, dm.matrix); col.setRGB(tint * rnd(.85, 1.15), tint * rnd(.88, 1.12), tint * rnd(.8, 1.1)); m.instanceColor.setXYZ(m.count, col.r, col.g, col.b); m.count++; };
  while (tries++ < (nSpruce + nPine + nBirch) * 40 && (ns < nSpruce || np < nPine || nb < nBirch)) {
    const x = rnd(-xMax, xMax), z = rnd(z1, z0), h = landH(x, z); if (h < 4 || h > hMax * (.55 + .45 * rnd())) continue;
    const sl = slopeAt(x, z); if (sl > .9) continue; if (avoid.some(a => Math.hypot(x - a.x, z - a.z) < a.r)) continue;
    const wd = nearWater(x, z, h), r = rnd();
    if (wd < 45 && h < 110 && nb < nBirch && r < .75) { put(bM, nb, x, z, h, rnd(.8, 1.35), 1); nb++; }                          // birches by the water and along the streams
    else if (sl > .42 && h > 15 && np < nPine && r < .8) { put(pM, np, x, z, h, rnd(.8, 1.3), 1); np++; }                             // pines on the rocky slopes
    else if (ns < nSpruce) { const s = rnd(4, 11) * (1 - .45 * h / hMax); put(sM, ns, x, z, h, s, 1); ns++; }                          // spruce everywhere else, smaller with height
  }
  // shrubs and ferns along the water, shore stones
  const shrub = new THREE.IcosahedronGeometry(1, 1); shrub.scale(1, .9, 1); { const p = shrub.attributes.position, cc = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = .7 + .6 * Math.abs(Math.sin(p.getX(i) * 7 + p.getZ(i) * 5)); cc[i * 3] = .05 * k; cc[i * 3 + 1] = .08 * k; cc[i * 3 + 2] = .03 * k; } shrub.setAttribute('color', new THREE.BufferAttribute(cc, 3)); }
  const rock = new THREE.IcosahedronGeometry(1, 1); { const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .22 * Math.sin(p.getX(i) * 4) * Math.cos(p.getZ(i) * 5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * .6 * k, p.getZ(i) * k); } const cc = new Float32Array(p.count * 3).fill(.14); rock.setAttribute('color', new THREE.BufferAttribute(cc, 3)); }
  const shM = inst([shrub], nShrub)[0], rkM = inst([rock], Math.round(nShrub * .35))[0];
  for (let i = 0, k = 0; i < nShrub * 12 && shM.count < nShrub; i++) { const x = rnd(-xMax, xMax), z = rnd(z1, z0), h = landH(x, z); if (h < 1.5 || h > 120) continue; if (nearWater(x, z, h) > 38) continue; if (avoid.some(a => Math.hypot(x - a.x, z - a.z) < a.r * .8)) continue; put([shM], 0, x, z, h, rnd(.5, 1.5), 1); }
  for (let i = 0; i < nShrub * 8 && rkM.count < rkM.instanceMatrix.count; i++) { const x = rnd(-xMax, xMax), z = rnd(z1, z0), h = landH(x, z); if (h < .2 || h > 9) continue; if (avoid.some(a => Math.hypot(x - a.x, z - a.z) < a.r * .8)) continue; put([rkM], 0, x, z, h + .1, rnd(.4, 2.2), 1); }
  return { spruce: ns, pine: np, birch: nb, shrubs: shM.count, rocks: rkM.count };
}

/* ---------- a stream: a ribbon of moving water that follows the ground along a polyline (x, z) and ends where it meets the fjord ---------- */
export function buildStream(parent, pts, { width = 3.2, lift = .35 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), N = Math.max(24, pts.length * 14), P = [], UV = [], I = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, c = curve.getPoint(u), tg = curve.getTangent(u), nx = -tg.z, nz = tg.x, w = width * (.8 + .5 * Math.sin(u * 9) * .3 + u * .5);
    for (const s of [-.5, .5]) { const x = c.x + nx * s * w, z = c.z + nz * s * w; P.push(x, Math.max(landH(x, z), -.2) + lift, z); UV.push(s + .5, u * N * .25); }
    if (i) { const a = (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;${VS_FOG}void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${FOG}${NOISE}uniform float time,light;uniform vec3 sunDir,sunCol,skyHor;varying vec2 vUv;${VS_FOG}
    void main(){float edge=smoothstep(0.,.18,vUv.x)*smoothstep(1.,.82,vUv.x);
      float f1=fbm(vec2(vUv.x*4.,vUv.y*2.-time*.9)),f2=fbm(vec2(vUv.x*11.,vUv.y*5.-time*1.7));float sheen=smoothstep(.55,.9,f1*.6+f2*.4)*.7;
      vec3 deep=vec3(.03,.1,.11)*(.4+.8*light),shallow=skyHor*.55;vec3 c=mix(deep,shallow,.35+.4*sheen);
      vec3 v=normalize(cameraPosition-vW);c+=sunCol*pow(max(dot(reflect(-normalize(sunDir),vec3(0.,1.,0.)),v),0.),24.)*.5*sheen*light;
      c+=vec3(.8,.85,.85)*smoothstep(.72,.95,f2)*.35*light;gl_FragColor=vec4(fog(c,vD),edge*.8);}`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 9; parent.add(m); return m;
}
/* ---------- a waterfall: a ribbon that follows the ground from (xTop, z) down to (xFoot, z), light streaks falling along it, and a breath of spray at the foot ---------- */
export function buildFall(parent, { xTop = -300, xFoot = -140, z = 0, width = 7, steps = 40 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const P = [], UV = [], I = [];
  for (let i = 0; i <= steps; i++) {
    const x = xTop + (xFoot - xTop) * i / steps;
    for (const s of [-.5, .5]) { const zz = z + s * width; P.push(x, landH(x, zz) + .7, zz); UV.push(s + .5, 1 - i / steps); }
    if (i) { const a = (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setIndex(I);
  const sheetMat = new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;${VS_FOG}void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${FOG}${NOISE}uniform float time,light;varying vec2 vUv;${VS_FOG}
    void main(){float edge=1.-pow(abs(vUv.x-.5)*2.,3.);
      float s=fbm(vec2(vUv.x*7.,vUv.y*16.+time*2.1))*.65+fbm(vec2(vUv.x*19.,vUv.y*41.+time*3.3))*.35;
      float a=smoothstep(.30,.95,s)*edge*(.25+.75*smoothstep(0.,.2,vUv.y))*(.35+.65*smoothstep(1.,.86,vUv.y));
      vec3 c=vec3(.72,.80,.84)*(.45+.55*light)*a*.7;
      gl_FragColor=vec4(fog(c,vD),1.);}`,
  });
  const sheet = new THREE.Mesh(geo, sheetMat); sheet.frustumCulled = false; sheet.renderOrder = 11; g.add(sheet);
  const fx = xFoot, fy = landH(xFoot, z) + 1;
  const N = LOW ? 160 : 420, pos = new Float32Array(N * 3); let _s = 98765; for (let i = 0; i < N * 3; i++) pos[i] = ((_s = (_s * 16807) % 2147483647) - 1) / 2147483646;
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sprayMat = new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float time;varying float vA;void main(){vec3 q=fract(position+vec3(0.,time*.05,0.));
      vec3 wp=vec3(${fx.toFixed(2)}+(position.x-.5)*${(width * 2).toFixed(1)},${fy.toFixed(2)}+q.y*9.,${z.toFixed(2)}+(position.z-.5)*${(width * 1.8).toFixed(1)});
      vec4 mv=viewMatrix*modelMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(420./max(-mv.z,1.),1.5,10.);vA=(1.-q.y)*.32;}`,
    fragmentShader: `varying float vA;void main(){float a=smoothstep(.5,0.,length(gl_PointCoord-.5))*vA;gl_FragColor=vec4(vec3(.7,.78,.8)*a,a);}`,
  });
  const spray = new THREE.Points(sg, sprayMat); spray.frustumCulled = false; spray.renderOrder = 12; g.add(spray);
  g.userData.foot = V(fx, fy, z); g.userData.top = V(xTop, landH(xTop, z), z);
  return g;
}
/* ---------- a short chute of falling water from a to b (a flume or an overflow), same streaks as the falls ---------- */
export function buildChute(parent, a, b, width = 1.6) {
  const dir = V().subVectors(b, a), len = dir.length();
  const geo = new THREE.PlaneGeometry(width, len, 1, 1); geo.translate(0, len / 2, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;${VS_FOG}void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${FOG}${NOISE}uniform float time,light;varying vec2 vUv;${VS_FOG}
    void main(){float edge=1.-pow(abs(vUv.x-.5)*2.,3.);float s=fbm(vec2(vUv.x*6.,vUv.y*5.-time*2.6))*.65+fbm(vec2(vUv.x*15.,vUv.y*12.-time*3.8))*.35;
      float a=smoothstep(.3,.95,s)*edge;vec3 c=vec3(.72,.8,.84)*(.5+.55*light)*a*.9;gl_FragColor=vec4(fog(c,vD),1.);}`,
  });
  // the sheet's width runs along z (across the flume), its length along a -> b; the normal is whatever is left over
  const d = dir.normalize(), nrm = V().crossVectors(V(0, 0, 1), d).normalize(), side = V().crossVectors(d, nrm).normalize();
  const m = new THREE.Mesh(geo, mat); m.position.copy(a); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, d, nrm)); m.frustumCulled = false; m.renderOrder = 11; parent.add(m);
  return m;
}
/* ---------- a mill wheel on a timber frame, turning slowly ---------- */
export function buildWheel(parent, { r = 2.6 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const wood = new THREE.MeshStandardMaterial({ color: new THREE.Color(.27, .17, .09), roughness: .92, metalness: 0 });
  const dark = new THREE.MeshStandardMaterial({ color: new THREE.Color(.09, .07, .05), roughness: .9 });
  const wheel = new THREE.Group(); g.add(wheel);
  for (const z of [-.55, .55]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(r, .09, 6, 40), wood); rim.position.z = z; wheel.add(rim); }
  const NP = 14;
  for (let i = 0; i < NP; i++) {
    const a = i / NP * TAU, c = Math.cos(a), s = Math.sin(a);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(.9, .06, 1.3), wood); pad.position.set(c * (r - .05), s * (r - .05), 0); pad.rotation.z = a + .5; wheel.add(pad);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(r, .09, .09), wood); spoke.position.set(c * r / 2, s * r / 2, i % 2 ? .55 : -.55); spoke.rotation.z = a; wheel.add(spoke);
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 2.3, 8), dark); axle.rotation.x = Math.PI / 2; wheel.add(axle);
  for (const z of [-1.1, 1.1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.28, r * 1.5, .28), wood); post.position.set(0, -r * .35, z); g.add(post); }
  g.userData.wheel = wheel;
  return g;
}

/* ---------- a small timber house with one lit window (a mill), kept low and far enough away to stay in the haze ---------- */
export function buildHouse(parent, { w = 7, d = 5, h = 3.6 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const wall = new THREE.MeshStandardMaterial({ color: new THREE.Color(.2, .12, .07), roughness: .95 });
  const roofM = new THREE.MeshStandardMaterial({ color: new THREE.Color(.06, .055, .05), roughness: .9 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall); body.position.y = h / 2; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(w * .5 * Math.SQRT2 * 1.06, h * .7, 4), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, d / w); roof.position.y = h + h * .35; g.add(roof);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.0, .5), toneMapped: false })); win.position.set(w / 2 + .01, h * .55, 0); win.rotation.y = Math.PI / 2; g.add(win);
  return g;
}

/* ---------- a telephone kiosk: a thin frame, four panes, a light inside. `glow` is a uniform-like object: 0 warm and fading, 1 cyan and alive ---------- */
export function buildKiosk(glow) {
  const g = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: new THREE.Color(.1, .12, .11), roughness: .55, metalness: .5 });
  const pane = new THREE.MeshStandardMaterial({ color: new THREE.Color(.25, .32, .33), roughness: .1, metalness: .1, transparent: true, opacity: .32 });
  const W = .95, Hh = 2.3;
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.07, Hh, .07), frame); p.position.set(x * W / 2, Hh / 2, z * W / 2); g.add(p); }
  for (const y of [.05, Hh]) { const t = new THREE.Mesh(new THREE.BoxGeometry(W + .1, .08, W + .1), frame); t.position.y = y; g.add(t); }
  for (const [x, z, ry] of [[0, W / 2, 0], [0, -W / 2, 0], [W / 2, 0, Math.PI / 2], [-W / 2, 0, Math.PI / 2]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(W, Hh - .2), pane); q.position.set(x, Hh / 2, z); q.rotation.y = ry; g.add(q); }
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(.5, .06, .5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .9, .45), toneMapped: false })); lamp.position.y = Hh - .12; g.add(lamp);
  g.userData.lamp = lamp;
  const warm = new THREE.Color(1.5, .9, .45), cyan = new THREE.Color(.35, 1.3, 1.5), tmp = new THREE.Color();
  g.userData.setGlow = (k, flicker = 1) => { lamp.material.color.copy(tmp.lerpColors(warm, cyan, k)).multiplyScalar(flicker); };
  return g;
}

/* ---------- a lattice radio mast with a red beacon ---------- */
export function buildMast({ h = 62, base = 4.2 } = {}) {
  const g = new THREE.Group(), parts = [], legs = [0, 1, 2].map(i => { const a = i / 3 * TAU; return [Math.cos(a), Math.sin(a)]; });
  const R = y => base * (1 - .82 * y / h), P = (i, y) => V(legs[i][0] * R(y), y, legs[i][1] * R(y));
  for (let i = 0; i < 3; i++) parts.push(cyl(P(i, 0), P(i, h), .16, .09, 5));
  const NB = 9;
  for (let b = 0; b < NB; b++) {
    const y0 = b / NB * h, y1 = (b + 1) / NB * h;
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; parts.push(cyl(P(i, y0), P(j, y1), .05, .05, 4)); parts.push(cyl(P(i, y0), P(j, y0), .05, .05, 4)); }
  }
  const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.45, .45, .43), roughness: .6, metalness: .45 });
  g.add(new THREE.Mesh(mergeGeometries(parts.map(plain)), mat));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.35, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .25, .15), toneMapped: false })); beacon.position.y = h + .4; g.add(beacon);
  g.userData.beacon = beacon;
  return g;
}

export { fb };
