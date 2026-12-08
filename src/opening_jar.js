// The opening (portfolio version, 5 Dec 2026, Claude): an intimate close-up of a glass jar of aluminium pull tabs, the memory in her first two
// narration lines. Warm light from one side, gold dust drifting in it, the dark of a room behind; then, while the narration moves on, the dark
// thins, the jar recedes and dissolves, and the existing landscape is already there behind it. Was (3 Dec): a small jar floating over the landscape
// with dark tabs (metal with nothing to reflect) and a hard hide at rp .47.
// Camera-relative by design (the jar stays composed whatever the drone does). Uses the fixed light pool (slot 0), so no shader recompiles.
import * as THREE from 'three';
// a private generator, so the jar never shifts the shared random sequence other scenes are built from
let _s = 1203; const rnd = (a = 0, b = 1) => a + (b - a) * ((_s = (_s * 16807) % 2147483647) - 1) / 2147483646;
import { pooled } from './lightpool.js';
import { seed as gSeed, rnd as gRnd } from './util.js';

const ss = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

// a small warm "room" to reflect: dark walls, a window to the left, a lamp glow to the right; converted to PMREM by the renderer
function warmRoom() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, '#2a2018'); sky.addColorStop(.5, '#16110c'); sky.addColorStop(1, '#0b0806'); g.fillStyle = sky; g.fillRect(0, 0, 512, 256);
  const blob = (x, y, r, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  blob(130, 95, 70, 'rgba(255,214,160,.95)'); blob(130, 95, 22, 'rgba(255,245,225,1)');      // the window
  blob(390, 120, 55, 'rgba(255,170,90,.7)');                                                   // a lamp
  g.fillStyle = 'rgba(255,230,190,.5)'; g.fillRect(90, 60, 80, 4); g.fillRect(126, 60, 4, 72);  // window bars, small crisp highlights in the metal
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function openingJar(scene, camera) {
  // leave the shared generator exactly where the 3 Dec jar left it (seed 101, 74 tabs x 5 draws), so nothing built after it moves
  gSeed(101); for (let i = 0; i < 370; i++) gRnd();
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  const env = warmRoom();
  const fade = [];   // materials that dissolve together: [material, full opacity]

  // the dark of the room behind the jar: a backside sphere drawn over the landscape, thinning to reveal it. Drawn after everything else (render order 60+):
  // the landscape's lamps and beads used to shine through it as a row of lights
  const backMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(.028, .021, .015), side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, fog: false });
  const back = new THREE.Mesh(new THREE.SphereGeometry(7, 32, 16), backMat); back.renderOrder = 60; group.add(back);

  // the table: dark oiled wood, the jar's warm reflection pooled on it
  const woodMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.16, .105, .065), roughness: .55, metalness: 0, envMap: env, envMapIntensity: .5, transparent: true });
  const wood = new THREE.Mesh(new THREE.CircleGeometry(2.4, 64).rotateX(-Math.PI / 2), woodMat); wood.position.y = -.5; wood.renderOrder = 61; group.add(wood); fade.push([woodMat, 1]);

  // the jar: thin glass that shows mostly at its edges (fresnel), a thicker rim and base
  const glassMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uO: { value: 1 } },
    vertexShader: `varying vec3 vN;varying vec3 vV;varying float vY;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vY=position.y;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float uO;varying vec3 vN;varying vec3 vV;varying float vY;void main(){float f=clamp(1.-abs(dot(normalize(vN),normalize(vV))),0.,1.);f=pow(f,2.2);
      float side=.55+.45*smoothstep(-.4,.6,vN.x*-1.);vec3 c=vec3(1.,.82,.58)*(f*.45*side+.02)+vec3(1.,.93,.8)*pow(f,9.)*.3;gl_FragColor=vec4(c*uO,1.);}`,
  });
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(.36, .34, .9, 64, 1, true), glassMat); jar.renderOrder = 63; group.add(jar);
  for (const [y, r, t] of [[.45, .365, .016], [.405, .372, .01], [-.45, .34, .02]]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 64), glassMat); rim.rotation.x = Math.PI / 2; rim.position.y = y; rim.renderOrder = 63; group.add(rim); }
  const baseMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.5, .42, .3), roughness: .05, metalness: 0, envMap: env, transparent: true, opacity: .22, depthWrite: false });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .03, 64), baseMat); base.position.y = -.47; base.renderOrder = 62; group.add(base); fade.push([baseMat, .22]);

  // the pull tabs: the real shape (an oval loop with the big finger hole and the small rivet hole), stamped aluminium with a rolled edge (bevel)
  const shape = new THREE.Shape(); shape.absellipse(0, 0, .021, .036, 0, Math.PI * 2, false, 0);
  { const finger = new THREE.Path(); finger.absellipse(0, .011, .0125, .0145, 0, Math.PI * 2, true, 0); shape.holes.push(finger);
    const rivet = new THREE.Path(); rivet.absellipse(0, -.021, .006, .0045, 0, Math.PI * 2, true, 0); shape.holes.push(rivet); }
  const tabGeo = new THREE.ExtrudeGeometry(shape, { depth: .0012, bevelEnabled: true, bevelSize: .0016, bevelThickness: .0012, bevelSegments: 2, steps: 1, curveSegments: 20 });
  tabGeo.center(); tabGeo.scale(2.1, 2.1, 1.6);   // tab to jar in real proportion (a 2.5 cm tab in a 12 cm jar)
  const metalMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.86, .87, .88), metalness: .92, roughness: .24, envMap: env, envMapIntensity: 2.6, emissive: new THREE.Color(.09, .065, .04), transparent: true });
  fade.push([metalMat, 1]);
  const N = 230, tabs = new THREE.InstancedMesh(tabGeo, metalMat, N), d = new THREE.Object3D(), tint = new THREE.Color();
  for (let i = 0; i < N; i++) {
    // a settled pile: dense at the bottom, a loose slope on top, a few resting against the glass
    const h = Math.pow(rnd(), 1.35), a = rnd(0, Math.PI * 2), wall = rnd() < .18, r = wall ? .29 : Math.sqrt(rnd()) * .27;
    const top = -.42 + .46 * h, slope = .06 * Math.cos(a - .8) * (r / .3);
    d.position.set(Math.cos(a) * r, Math.min(top, -.42 + .46 + slope), Math.sin(a) * r);
    if (wall) d.rotation.set(rnd(-.3, .3), -a + Math.PI / 2, rnd(-.4, .4)); else d.rotation.set(-Math.PI / 2 + rnd(-.6, .6), rnd(-.5, .5), rnd(0, Math.PI * 2));
    d.scale.setScalar(rnd(.92, 1.08)); d.updateMatrix(); tabs.setMatrixAt(i, d.matrix);
    // aluminium varies: bright, slightly golden (anodised), a few darker and older
    const k = rnd(); tint.setRGB(1, 1, 1); if (k < .12) tint.setRGB(1, .86, .62); else if (k < .22) tint.setRGB(.7, .7, .72); tabs.setColorAt(i, tint);
  }
  tabs.renderOrder = 61; group.add(tabs);
  // a few tabs on the table beside the jar, as if just added
  const loose = new THREE.InstancedMesh(tabGeo, metalMat, 5);
  for (let i = 0; i < 5; i++) { d.position.set(.55 + rnd(-.12, .18), -.497, .18 + rnd(-.15, .2)); d.rotation.set(-Math.PI / 2, 0, rnd(0, 6.3)); d.scale.setScalar(1); d.updateMatrix(); loose.setMatrixAt(i, d.matrix); }
  loose.renderOrder = 61; group.add(loose);

  // gold dust in the light (the final scene's drifting motes, warmer): additive points, slow drift, twinkle
  const DN = 340, dp = new Float32Array(DN * 3), ds = new Float32Array(DN);
  for (let i = 0; i < DN; i++) { dp[i * 3] = rnd(-1.6, 1.6); dp[i * 3 + 1] = rnd(-.5, 1.3); dp[i * 3 + 2] = rnd(-1.2, 1.0); ds[i] = rnd(); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aS', new THREE.BufferAttribute(ds, 1));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uO: { value: 1 }, uPx: { value: 1 } },
    vertexShader: `attribute float aS;uniform float uT,uPx;varying float vA;void main(){vec3 p=position;p.y+=mod(uT*.03*(.4+aS)+aS*2.,1.8)-.9;p.x+=sin(uT*.21+aS*20.)*.08;p.z+=cos(uT*.17+aS*13.)*.06;
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float bx=(p.x+.5-p.y*.35)*1.3;float beam=exp(-bx*bx);vA=(.25+.75*beam)*(.5+.5*sin(uT*1.3+aS*40.));gl_PointSize=clamp((1.5+3.5*aS)*uPx*1.6/max(-mv.z,.3),1.,9.);}`,
    fragmentShader: `uniform float uO;varying float vA;void main(){vec2 q=gl_PointCoord-.5;float a=exp(-dot(q,q)*16.)*vA*uO;gl_FragColor=vec4(vec3(1.,.78,.45)*a,1.);}`,
  });
  const dust = new THREE.Points(dg, dustMat); dust.frustumCulled = false; dust.renderOrder = 64; group.add(dust);

  // the warm light from the window side (pool slot 0, borrowed only while the jar is visible)
  const lamp = pooled(0, 0xffc995, 0, 6, 1.3); lamp.position.set(-1.0, .8, 1.3); group.add(lamp);
  const clock = new THREE.Clock();

  return function update(info) {
    const p = info?.primary?.key === 'R1' ? info.rp : 1;
    const out = ss(.30, .46, p);                    // the memory dissolving into the landscape
    group.visible = p < .465;
    if (!group.visible) { lamp.intensity = 0; return; }
    // composition: the jar a little below centre (the subtitle sits under it), seen slightly from above; it recedes as it dissolves
    group.position.set(.05, .2 - out * .05, -2.9 - out * 1.6).applyQuaternion(camera.quaternion).add(camera.position);
    group.quaternion.copy(camera.quaternion); group.rotateX(.3); group.rotateY(-.25 + p * .55);
    group.scale.setScalar(1);
    backMat.opacity = 1 - ss(.27, .43, p);
    for (const [m, o] of fade) m.opacity = o * (1 - out);
    woodMat.opacity = 1 - ss(.27, .4, p);   // the table goes with the room's dark, before the jar
    glassMat.uniforms.uO.value = 1 - out;
    dustMat.uniforms.uO.value = 1 - ss(.36, .465, p);
    dustMat.uniforms.uT.value = clock.getElapsedTime(); dustMat.uniforms.uPx.value = window.innerHeight / 540;
    lamp.intensity = 9 * (1 - out);
  };
}
