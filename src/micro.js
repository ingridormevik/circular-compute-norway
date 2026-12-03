// The microscopic environment: a dark root landscape with glowing veins, hyphae and drifting cells.
// Built from the tube generator of submerged_v6 (addTube, l.191-223) and the glowing-line/bead language of
// submerged_v6 + Norskehavet (seaMycMat l.612-615). Vein pattern and cells are new. The look follows the reference image of
// roots with cyan veins and amber light points. It sits far from the garden of platforms (offset M0) and is entered by a cut.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, PX, LOW } from './shared.js';
import { FOG, NOISE, VS_FOG, V, rnd, TAU, addTube, plain, vn3 } from './util.js';
import { beadMaterial, beadPoints } from './platform.js';

export const M0 = V(900, -900, 900);

export function buildMicro(scene) {
  const g = new THREE.Group(); g.position.copy(M0); g.visible = false; scene.add(g);

  // Roots: a flared trunk base and seven radiating roots with two levels of branches (addTube, tapered and knotted).
  const list = [];
  function grow(curve, r, level) {
    addTube(curve, r, list, { taper: true, sides: r > .3 ? 18 : 10, density: 6 });
    if (level >= 2) return;
    const n = level === 0 ? 3 : 2;
    for (let j = 0; j < n; j++) {
      const t = .2 + rnd() * .55, s = curve.getPointAt(t), dir = curve.getTangentAt(t), ang = rnd() * TAU;
      dir.add(V(Math.cos(ang) * (.6 + rnd()), -.05, Math.sin(ang) * (.6 + rnd()))).normalize(); dir.y = Math.min(dir.y, .1);
      const len = r * (level === 0 ? 16 : 14) * (.7 + rnd() * 1.2), pts = [s];
      for (let k = 1; k <= 8; k++) { dir.add(V((rnd() - .5) * .45, -.05, (rnd() - .5) * .45)).normalize(); dir.y = Math.min(dir.y, .08); pts.push(pts[k - 1].clone().addScaledVector(dir, len / 8)); }
      grow(new THREE.CatmullRomCurve3(pts), r * Math.pow(1 - t, .8) * (.3 + rnd() * .3), level + 1);
    }
  }
  const NROOT = 7;
  for (let i = 0; i < NROOT; i++) {
    const a = i / NROOT * TAU + rnd(-.2, .2), pts = [V(Math.cos(a) * 1.5, 7, Math.sin(a) * 1.5)];
    let dir = V(Math.cos(a), -.55, Math.sin(a)).normalize();
    for (let k = 1; k <= 9; k++) { dir.add(V((rnd() - .5) * .4, k > 3 ? .02 : -.1, (rnd() - .5) * .4)).normalize(); dir.y = Math.max(-.7, Math.min(.12, dir.y)); pts.push(pts[k - 1].clone().addScaledVector(dir, 4.2)); }
    pts.forEach(p => { if (p.y < .3) p.y = .3 + (p.y < 0 ? 0 : p.y); });
    grow(new THREE.CatmullRomCurve3(pts), 2.1, 0);
  }
  const trunk = new THREE.LatheGeometry([[6, -1], [5.4, 1], [3.6, 4], [2.6, 9], [2.4, 30]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
  list.push(trunk);
  const rootGeo = mergeGeometries(list.map(plain), false);
  rootGeo.computeBoundingSphere();

  // Bark with a branching network of glowing veins, drawn procedurally on the surface (thin ridged-noise lines).
  const rootMat = new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: `varying vec3 vN;varying vec3 vP;${VS_FOG}void main(){vN=normalize(mat3(modelMatrix)*normal);vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${FOG}${NOISE}uniform float time,audio;varying vec3 vN;varying vec3 vP;${VS_FOG}
    float ridge(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*(1.-abs(2.*vn(p)-1.));p*=2.1;a*=.5;}return v;}
    void main(){vec3 n=normalize(vN);
      vec2 uv=vec2(atan(vP.z,vP.x)*3.2+vP.y*.18,vP.y*.9+vP.x*.05);
      float bark=fbm(vP.xz*1.7+vP.y*.9)*.6+fbm(vec2(atan(vP.z,vP.x)*7.,vP.y*2.4))*.4;
      vec3 c=mix(vec3(.012,.016,.017),vec3(.05,.058,.056),bark)*(.4+.6*max(dot(n,normalize(vec3(.2,1.,.3))),0.));
      float l1=pow(ridge(uv*1.1+vec2(0.,time*.01)),9.);
      float l2=pow(ridge(uv*2.6+17.),11.);
      float vein=clamp(l1*1.4+l2*.9,0.,1.);
      float pulse=.55+.45*sin(vP.x*.4+vP.z*.3-vP.y*.5-time*1.1);
      c+=vec3(.05,.95,1.)*vein*pulse*(.55+audio*.4);
      float amber=pow(ridge(uv*.7+41.),14.)*smoothstep(.5,.9,fbm(vP.xz*.9));
      c+=vec3(1.,.55,.16)*amber*.55;
      gl_FragColor=vec4(fog(c,vD),1.);}`,
  });
  const roots = new THREE.Mesh(rootGeo, rootMat); g.add(roots);

  // Ground: a dark displaced plane strewn with slate pebbles and a little moss.
  const gg = new THREE.PlaneGeometry(260, 260, LOW ? 90 : 150, LOW ? 90 : 150); gg.rotateX(-Math.PI / 2);
  { const p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, vn3(x * .08, 0, z * .08) * 3.2 + vn3(x * .5, 1, z * .5) * .5 - 2.6 + 3); } gg.computeVertexNormals(); }
  const groundMat = new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: `varying vec3 vN;${VS_FOG}void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${FOG}${NOISE}uniform float time;varying vec3 vN;${VS_FOG}
    void main(){float f=fbm(vW.xz*.55);vec3 c=mix(vec3(.01,.013,.014),vec3(.045,.05,.046),f)*(.4+.6*max(vN.y,0.));
      float moss=smoothstep(.62,.8,fbm(vW.xz*1.3+9.))*.7;c=mix(c,vec3(.07,.085,.02),moss*.5);
      float vein=pow(1.-abs(2.*vn(vW.xz*.45)-1.),14.)*smoothstep(.5,.8,f);c+=vec3(.03,.6,.7)*vein*.7*(.6+.4*sin(time*1.1+vW.x*.2));
      gl_FragColor=vec4(fog(c,vD),1.);}`,
  });
  const ground = new THREE.Mesh(gg, groundMat); ground.position.y = 0; g.add(ground);
  const NPEB = LOW ? 250 : 700, pg = new THREE.BoxGeometry(1, .7, .8, 1, 1, 1), pebbles = new THREE.InstancedMesh(pg, new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: `varying vec3 vN;${VS_FOG}void main(){mat4 M=modelMatrix*instanceMatrix;vN=normalize(mat3(M)*normal);vec4 w=M*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${FOG}varying vec3 vN;${VS_FOG}void main(){vec3 c=vec3(.03,.036,.036)*(.35+.65*max(normalize(vN).y,0.));gl_FragColor=vec4(fog(c,vD),1.);}`,
  }), NPEB), dm = new THREE.Object3D();
  for (let i = 0; i < NPEB; i++) { const x = rnd(-100, 100), z = rnd(-100, 100), y = (vn3(x * .08, 0, z * .08) * 3.2 + vn3(x * .5, 1, z * .5) * .5 - 2.6 + 3) + .2, s = rnd(.5, 2.2); dm.position.set(x, y, z); dm.rotation.set(rnd(0, 1), rnd(0, TAU), rnd(0, 1)); dm.scale.set(s, s * rnd(.6, 1), s * rnd(.8, 1.3)); dm.updateMatrix(); pebbles.setMatrixAt(i, dm.matrix); }
  pebbles.frustumCulled = false; g.add(pebbles);

  // Amber light points (the reference's warm motes) and drifting cells.
  const motes = []; for (let i = 0; i < (LOW ? 350 : 900); i++) { const k = rnd(.4, 1); motes.push({ p: [rnd(-70, 70), rnd(.2, 40), rnd(-70, 70)], s: rnd(.03, .12) * (rnd() < .06 ? 3 : 1), c: [1 * k, .55 * k, .18 * k] }); }
  g.add(beadPoints(motes, beadMaterial({ base: 1.2, pulse: .3 })));
  const veinBeads = []; for (let i = 0; i < (LOW ? 200 : 500); i++) veinBeads.push({ p: [rnd(-60, 60), rnd(.1, 8), rnd(-60, 60)], s: rnd(.03, .08), c: [.1, .8, 1].map(v => v * rnd(.4, 1)) });
  g.add(beadPoints(veinBeads, beadMaterial({ base: 1.0, pulse: .5 })));

  const NC = LOW ? 40 : 110, cellGeo = new THREE.SphereGeometry(1, 20, 12);
  const cellMat = new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN;${VS_FOG}void main(){mat4 M=modelMatrix*instanceMatrix;vN=normalize(mat3(M)*normal);vec4 w=M*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float time;varying vec3 vN;${VS_FOG}void main(){vec3 v=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(normalize(vN),v)),2.4);
      vec3 c=mix(vec3(.04,.5,.55),vec3(1.,.6,.2),step(.5,fract(sin(dot(floor(vW.xz*.31),vec2(12.9,78.2)))*43758.5)))*f*(.7+.3*sin(time*1.3+vW.x));gl_FragColor=vec4(c*exp(-vD*.012),1.);}`,
  });
  const cells = new THREE.InstancedMesh(cellGeo, cellMat, NC); cells.frustumCulled = false;
  const cellData = Array.from({ length: NC }, () => ({ p: V(rnd(-45, 45), rnd(.8, 22), rnd(-45, 45)), s: rnd(.15, .7), a: rnd(0, TAU), sp: rnd(.05, .2) }));
  g.add(cells);

  function update(t) {
    if (!g.visible) return;
    for (let i = 0; i < NC; i++) {
      const c = cellData[i];
      dm.position.set(c.p.x + Math.sin(t * c.sp + c.a) * 2.2, c.p.y + Math.sin(t * c.sp * .7 + c.a * 2) * 1.2, c.p.z + Math.cos(t * c.sp + c.a) * 2.2);
      dm.rotation.set(t * c.sp, c.a, 0); dm.scale.set(c.s, c.s * .8, c.s); dm.updateMatrix(); cells.setMatrixAt(i, dm.matrix);
    }
    cells.instanceMatrix.needsUpdate = true;
  }
  return { group: g, update };
}
