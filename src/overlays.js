// Algorithm mode (energy, water, heat and resource flows as moving light along paths, plus the data-rain language of submerged_v6)
// and Ecology mode (thermal envelope, hyphal networks on the legs and seabed, more life). Both are overlays on the same geometry.
// Schematic: no quantities are shown; the paths illustrate direction only.
import * as THREE from 'three';
import { U, PX, FLOOR, seabedHeight, LOW } from './shared.js';
import { FOG, NOISE, VS_FOG, V, rnd, TAU, lerp } from './util.js';
import { beadMaterial, beadPoints, DECK_Y } from './platform.js';

const half = y => lerp(15, 8.5, (y - (FLOOR - 3)) / (DECK_Y - 1.5 - (FLOOR - 3)));

export function buildOverlays(scene, P) {
  /* ---------- Algorithm ---------- */
  const algo = new THREE.Group(); algo.visible = false; scene.add(algo);
  const CP = P.CP, NODE = P.NODE;
  const legTop = V(half(DECK_Y - 2), DECK_Y, half(DECK_Y - 2) * .8);
  const flows = [
    { name: 'energy', col: [1, .8, .42], n: 46, speed: .035, curve: new THREE.CatmullRomCurve3([V(30, 1.5, -700), V(24, 1.5, -320), V(8, 1.5, -90), V(3, 6, -16), V(0, 22, -12), V(2, 25, -4)]) },
    { name: 'water', col: [.35, .85, 1], n: 52, speed: .05, curve: new THREE.CatmullRomCurve3([V(CP.x - 6, CP.y - 1, CP.z + 6), V(CP.x - 8, -30, CP.z), V(half(-30), -30, half(-30) * .8 + 2), V(half(0), 0, half(0) * .8 + 2), legTop.clone().setY(DECK_Y + 6), V(6, 27, 8)]) },
    { name: 'heat', col: [1, .5, .18], n: 60, speed: .045, curve: P.supplyCurve },
    { name: 'resource', col: [.82, .82, .76], n: 34, speed: .028, curve: new THREE.CatmullRomCurve3([V(-half(-30), -30, -half(-30) * .8), V(-half(0), 0, -half(0) * .8), V(-half(DECK_Y), DECK_Y, -half(DECK_Y) * .8), V(-6, 27, -6), V(8, 27, 2), V(half(DECK_Y), DECK_Y, half(DECK_Y) * .8), V(half(0), 0, half(0) * .8), V(half(-30), -30, half(-30) * .8), V(-half(-30), -30, -half(-30) * .8)], false, 'centripetal') },
  ];
  const plume = { name: 'plume', col: [1, .5, .2], n: 40, speed: .06, curve: new THREE.CatmullRomCurve3([V(CP.x, CP.y + 5, CP.z), V(CP.x + 3, -30, CP.z + 2), V(CP.x + 8, -12, CP.z + 6), V(CP.x + 14, -1, CP.z + 8)]) };
  flows.push(plume);
  const algoMat = beadMaterial({ base: 1.4, gain: U.algo });
  for (const f of flows) {
    const list = Array.from({ length: f.n }, () => ({ p: [0, 0, 0], s: .35, c: f.col }));
    f.pts = beadPoints(list, algoMat); f.t0 = Array.from({ length: f.n }, (_, i) => i / f.n + rnd(-.01, .01));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(f.curve.getPoints(160)), new THREE.LineBasicMaterial({ color: new THREE.Color(...f.col), transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false }));
    line.frustumCulled = false; algo.add(line, f.pts);
  }
  // Data rain around the installation (submerged_v6 rainMat l.415-439; height envelope and colours changed).
  const rain = { pos: [], sp: [], speed: [], col: [] };
  for (let c = 0; c < (LOW ? 40 : 90); c++) {
    const r0 = Math.sqrt(rnd()) * 26, a0 = rnd() * TAU, x0 = Math.cos(a0) * r0, z0 = Math.sin(a0) * r0 * .8, sp = .5 + rnd() * .3, spd = .4 + rnd() * 1.2, warm = rnd() < .2;
    for (let y = FLOOR; y < 70; y += sp) { rain.pos.push(x0, y, z0); rain.sp.push(sp); rain.speed.push(spd); const k = .5 + rnd() * .5; rain.col.push(...(warm ? [.9 * k, .65 * k, .4 * k] : [.55 * k, .8 * k, .78 * k])); }
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rain.pos, 3));
  rg.setAttribute('aSpacing', new THREE.Float32BufferAttribute(rain.sp, 1));
  rg.setAttribute('aSpeed', new THREE.Float32BufferAttribute(rain.speed, 1));
  rg.setAttribute('aColor', new THREE.Float32BufferAttribute(rain.col, 3));
  const rainMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, uPx: PX, uOpacity: U.algo, uFogD: U.fogD },
    vertexShader: `attribute float aSpacing;attribute float aSpeed;attribute vec3 aColor;
uniform float uTime,uPx,uOpacity,uFogD;varying vec3 vC;
void main(){vec3 p=position;p.y-=mod(uTime*aSpeed,aSpacing);
vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;
float env=smoothstep(${FLOOR}.,${FLOOR + 6}.,p.y)*(1.-smoothstep(58.,66.,p.y));
float wave=pow(.5+.5*sin(p.y*.2-uTime*1.1+aSpeed*40.),8.);
vC=aColor*(.22+.9*wave)*env*uOpacity*exp(-pow(uFogD*d,2.));
gl_PointSize=clamp(.12*uPx/max(d,.1),1.,6.);}`,
    fragmentShader: 'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=1.-smoothstep(.3,1.,d);gl_FragColor=vec4(vC*a,a);}',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const rainPts = new THREE.Points(rg, rainMat); rainPts.frustumCulled = false; algo.add(rainPts);

  /* ---------- Ecology ---------- */
  const eco = new THREE.Group(); eco.visible = false; scene.add(eco);
  // Thermal envelope over the capsule: a warm, shimmering volume (illustration of the heat-discharge concern, not a model).
  const plumeMat = new THREE.ShaderMaterial({
    uniforms: { ...U, k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;varying vec3 vN;${VS_FOG}void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${NOISE}uniform float time,k;varying vec2 vUv;varying vec3 vN;${VS_FOG}
    void main(){vec3 v=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(normalize(vN),v)),1.6);
      float sw=fbm(vec2(vUv.x*8.+time*.05,vUv.y*5.-time*.25));
      float a=f*sw*smoothstep(0.,.15,vUv.y)*(1.-vUv.y)*k*exp(-vD*.01);
      gl_FragColor=vec4(vec3(1.,.5,.18)*a*.9,a);}`,
  });
  const plumeGeo = new THREE.CylinderGeometry(11, 4, 50, 28, 8, true);
  const plumeMesh = new THREE.Mesh(plumeGeo, plumeMat); plumeMesh.position.set(CP.x + 3, CP.y + 25, CP.z + 2); plumeMesh.renderOrder = 14; eco.add(plumeMesh);

  // Hyphal network climbing the four legs and spreading over the seabed (Norskehavet growSea l.605-616, retargeted; gold line, same pulse).
  const mP = [], mPh = [];
  const walk = (p, dir, steps, ph, depth) => {
    for (let i = 0; i < steps; i++) {
      const q = p.clone().addScaledVector(dir, .55); mP.push(p.x, p.y, p.z, q.x, q.y, q.z); mPh.push(ph + i, ph + i + 1);
      dir.add(V(rnd(-.5, .5), rnd(-.2, .3), rnd(-.5, .5))).normalize(); p = q;
      if (depth < 2 && rnd() < .07) walk(p.clone(), dir.clone().add(V(rnd(-.8, .8), rnd(-.3, .3), rnd(-.8, .8))).normalize(), steps * .6 | 0, ph + i, depth + 1);
    }
  };
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let k = 0; k < (LOW ? 14 : 30); k++) {
    const y = rnd(-48, -3), ang = rnd(0, TAU), r = 1.55 + (y < -3 ? 0 : .4);
    const c = V(sx * half(y) + Math.cos(ang) * r, y, sz * half(y) * .8 + Math.sin(ang) * r);
    walk(c, V(Math.cos(ang) * .3, rnd(.2, 1), Math.sin(ang) * .3).normalize(), 34 + (rnd() * 26 | 0), 0, 0);
  }
  for (let i = 0; i < (LOW ? 14 : 30); i++) { const a = rnd(0, TAU), rad = rnd(4, 28), x = CP.x + Math.cos(a) * rad, z = CP.z + Math.sin(a) * rad; walk(V(x, seabedHeight(x, z) + .06, z), V(Math.cos(a), 0, Math.sin(a)), 40 + (rnd() * 30 | 0), 0, 0); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(mP, 3)); mg.setAttribute('ph', new THREE.Float32BufferAttribute(mPh, 1));
  const mycMat = new THREE.ShaderMaterial({
    uniforms: { ...U, grow: { value: 400 }, k: { value: 0 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `attribute float ph;varying float vPh;${VS_FOG}void main(){vPh=ph;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float time,grow,k;varying float vPh;${VS_FOG}void main(){if(vPh>grow)discard;
      float p=pow(.5+.5*sin(vPh*.3-time*.9),10.);float a=(.1+.9*p)*k*exp(-vD*vD*.0006);gl_FragColor=vec4(vec3(1.,.78,.44)*a,1.);}`,
  });
  const myc = new THREE.LineSegments(mg, mycMat); myc.frustumCulled = false; eco.add(myc);

  const tmp = new THREE.Vector3();
  // (the offset t0 can be slightly negative, and JS keeps the sign of % : that crashed getPointAt in the first instant. The position is wrapped into 0..1.)
  function update(t, algoAmt, ecoAmt, spS) {
    algo.visible = algoAmt > .01;
    if (algo.visible) {
      for (const f of flows) {
        const pa = f.pts.geometry.attributes.position;
        for (let i = 0; i < f.n; i++) { f.curve.getPointAt((((f.t0[i] + t * f.speed) % 1) + 1) % 1, tmp); pa.setXYZ(i, tmp.x, tmp.y, tmp.z); }
        pa.needsUpdate = true;
      }
    }
    // In chapter 5 ("Havmiljøet") the envelope and the networks are always faintly visible; Ecology mode makes them clear.
    const ch5 = lerp(0, 1, Math.max(0, 1 - Math.abs(spS - 5.1) / .9));
    const k = Math.max(ecoAmt, ch5 * .5);
    eco.visible = k > .01;
    plumeMat.uniforms.k.value = k * 1.6; mycMat.uniforms.k.value = k;
  }
  return { algo, eco, update };
}
