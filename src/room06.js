// Room 06, "Det industrien etterlater": the same platform, three possible futures, in the open sea of the journey (no boxes, no quay).
//   A  Demontering og gjenvinning   (documented: OSPAR 98/3 + operator statements; the steel goes to Stord)
//   B  Etterlatelse etter unntak    (documented rules: only the footings, no topside, Annex 1-3)
//   C  Godkjent omdisponering       (a PROPOSAL: a data centre as "another legitimate purpose"; not approved, no precedent found)
// One platform, one sea: each future plays on the same rig with a short dip to black between them. The platform is the one from the
// main journey (P.assets). Nothing here is a quantity: no weights, no costs, no scores.
import * as THREE from 'three';
import { U } from './shared.js';
import { VS_FOG, V, rnd, TAU, clamp, lerp } from './util.js';
import { beadMaterial, beadPoints, half, hz } from './platform.js';
import { seg, gold, arc, makeRig, makeVessel, makeFish } from './roomkit.js';

export const R6 = V(300, 0, 160);          // a stretch of the same sea, east of the main platforms

export function buildRoom06(scene, P, sea) {
  const group = new THREE.Group(); group.position.copy(R6); group.visible = false; scene.add(group);
  const rig = makeRig(group, P.assets, 0), vessel = makeVessel(); group.add(vessel);
  const DECK = vessel.userData.deckY, TOP_Y = 16, tmp = V(), tmp2 = V(), dm = new THREE.Object3D();

  /* ---------- B: growth on the footings, fish, monitoring, the permission ---------- */
  const NT = 260, tufts = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { ...U, uGrow: { value: 0 } }, transparent: true,
    vertexShader: `uniform float uGrow,time;varying vec3 vN;varying float vSeed;${VS_FOG}
    void main(){mat4 M=modelMatrix*instanceMatrix;vSeed=fract(sin(dot(M[3].xyz,vec3(12.9,78.2,37.7)))*43758.5);
      vec3 p=position*(uGrow*(.6+.8*vSeed));p.x+=sin(time*.6+vSeed*20.)*.05*p.y;vN=normalize(mat3(M)*normal);
      vec4 w=M*vec4(p,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float light;varying vec3 vN;varying float vSeed;${VS_FOG}
    void main(){vec3 v=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(normalize(vN),v)),1.8);
      vec3 c=mix(vec3(.55,.42,.3),vec3(.8,.6,.55),vSeed)*(.35+.5*f);gl_FragColor=vec4(c*(.4+.8*light),.9);}`,
  }), NT);
  for (let i = 0; i < NT; i++) {
    const sx = rnd() < .5 ? -1 : 1, sz = rnd() < .5 ? -1 : 1, y = rnd(-54, -22);
    dm.position.set(sx * half(y) + rnd(-1.9, 1.9), y, sz * hz(y) + rnd(-1.9, 1.9)); dm.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); dm.scale.setScalar(rnd(.3, .9)); dm.updateMatrix(); tufts.setMatrixAt(i, dm.matrix);
  }
  tufts.frustumCulled = false; group.add(tufts);
  const fish = makeFish(group, sea, 46, V(0, -38, 0), 17);
  const monitor = beadPoints([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => ({ p: [sx * (half(-30) + 2.4), -30, sz * hz(-30) + sz * 2.4], s: .7, c: [.4, 1, .6] })), beadMaterial({ base: 1.6, blink: true })); group.add(monitor);
  const frame = (R, y0, y1, n) => { const pts = []; for (const y of (n === 4 ? [y0, y0 + (y1 - y0) / 3, y0 + 2 * (y1 - y0) / 3, y1] : [y0, y1])) for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, b = (i + 1) / 72 * TAU; pts.push(V(Math.cos(a) * R, y, Math.sin(a) * R * .75), V(Math.cos(b) * R, y, Math.sin(b) * R * .75)); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; pts.push(V(Math.cos(a) * R, y0, Math.sin(a) * R * .75), V(Math.cos(a) * R, y1, Math.sin(a) * R * .75)); }
    const m = new THREE.LineBasicMaterial({ color: gold.clone().multiplyScalar(2.3), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), m); l.frustumCulled = false; group.add(l); return { l, m }; };
  const stamp = frame(26, -62, -18, 2), ring = frame(52, -62, 80, 4);

  /* ---------- C: add-ons on the topside, intake, heat out, LEDs ---------- */
  const cyan = new THREE.Color(.3, .85, 1), amber = new THREE.Color(1, .5, .16);
  const addons = new THREE.Group(); rig.top.add(addons); addons.scale.setScalar(.001);
  { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(.5, .52, .54), roughness: .45, metalness: .6 });
    for (let i = 0; i < 12; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.3, 6, 7), m); p.position.set(-14 + i * 1.1, 28, 15.2); addons.add(p); }
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 30, 10), m); c.rotation.z = Math.PI / 2; c.position.set(0, 25.8 + k * 1.2, 17.2); addons.add(c); }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(.18, .3, 12, 8), m); mast.position.set(17, 31, 11); addons.add(mast); }
  const intake = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, 78, 12, 1, true), new THREE.MeshBasicMaterial({ color: cyan.clone().multiplyScalar(.55), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  intake.position.set(half(-20) + 2.4, -18, hz(-20) + 2.4); group.add(intake);
  const node = new THREE.Mesh(new THREE.SphereGeometry(6, 28, 16), new THREE.MeshBasicMaterial({ color: amber.clone().multiplyScalar(.5), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); node.position.set(76, -28, 0); group.add(node);
  const flows = [
    { c: cyan, curve: new THREE.CatmullRomCurve3([V(8, -57, 12), V(half(-20) + 2.4, -50, hz(-20) + 2.4), V(half(-20) + 2.4, -10, hz(-20) + 2.4), V(half(6) + 2.4, 18, hz(6) + 2.4), V(4, 29, 16)]), n: 40, sp: .06 },
    { c: amber, curve: new THREE.CatmullRomCurve3([V(4, 29, 16), V(26, 20, 22), V(50, -8, 14), V(70, -28, 3)]), n: 36, sp: .05 },
    { c: amber, curve: new THREE.CatmullRomCurve3([V(20, 24, 16), V(30, 12, 20), V(34, .5, 22)]), n: 18, sp: .08 },
  ];
  const flowMat = beadMaterial({ base: 1.4 });
  for (const f of flows) { f.pts = beadPoints(Array.from({ length: f.n }, () => ({ p: [0, 0, 0], s: .5, c: [f.c.r, f.c.g, f.c.b] })), flowMat); group.add(f.pts); f.t0 = Array.from({ length: f.n }, (_, i) => i / f.n); }
  const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, 3.4, .08), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 42);
  { let i = 0; for (const x of [-3.5, 4.2, 12]) for (const s of [1, -1]) for (let k = 0; k < 7; k++) { dm.position.set(x - 3 + k, 26.65, 8.2 + s * 3.55); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); leds.setMatrixAt(i++, dm.matrix); } }
  leds.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(42 * 3), 3); leds.frustumCulled = false; rig.top.add(leds);
  const ledC = new THREE.Color();

  /* ---------- the walk ---------- */
  const VX = -62;                                            // the berth, beside the platform
  const syncClip = () => { for (const b of rig.bands) { b.mesh.getWorldPosition(tmp); const s = b.mesh.scale.y; b.mat.clippingPlanes[0].constant = -(tmp.y + b.y0 * s); b.mat.clippingPlanes[1].constant = tmp.y + b.y1 * s; } };
  function reset() {
    for (const b of rig.bands) { b.mesh.position.set(0, 0, 0); b.mesh.scale.setScalar(1); b.mesh.visible = true; }
    rig.top.position.set(0, 0, 0); rig.top.scale.setScalar(1); rig.top.visible = true;
    vessel.visible = false; tufts.material.uniforms.uGrow.value = 0; fish.update(0, 0); monitor.visible = false;
    stamp.m.opacity = 0; ring.m.opacity = 0; addons.scale.setScalar(.001); leds.visible = false; intake.material.opacity = 0; node.material.opacity = 0;
    for (const f of flows) f.pts.visible = false;
  }
  // put the platform's topside and sections on the vessel and sail away (shared by A, B and C)
  function vesselIn(u, a, b) { return Math.max(.001, seg(u, a, b)); }
  function liftTop(u, vsc) {                                  // lift in place, then slide onto the deck
    const lift = seg(u, .1, .22), slide = seg(u, .22, .34);
    rig.top.position.set(lerp(0, vessel.position.x, slide), lerp(0, 18, lift) + lerp(0, (DECK - TOP_Y) * vsc - 18, slide), 0);
    rig.top.scale.setScalar(slide >= 1 ? vsc : 1);
  }
  function carry(i, u0, u1, slot, vsc) {                      // a jacket section: cut, lifted, set on the deck, shrunk with the vessel
    const b = rig.bands[i], k = seg(u0 === null ? 0 : 0, 0, 1) && 0, t = seg(slot.u, u0, u1), s = lerp(1, .32, t) * (t >= 1 ? vsc : 1);
    arc(tmp2, V(0, 0, 0), V(vessel.position.x + slot.x * vsc, (DECK + 1) * vsc - b.y0 * s, slot.z * vsc), t, 40); b.mesh.position.copy(tmp2); b.mesh.scale.setScalar(Math.max(.001, s));
  }
  function sailAway(u, a, b) {                                 // returns the vessel scale; the vessel leaves toward the horizon
    const go = seg(u, a, b); vessel.position.set(VX + lerp(0, 190, go), 0, lerp(0, -60, go)); return Math.max(.001, 1 - .98 * seg(u, a + (b - a) * .55, b));
  }

  function update(t, rp) {
    reset();
    const uA = clamp((rp - .06) / .28, 0, 1), uB = clamp((rp - .38) / .28, 0, 1), uC = clamp((rp - .70) / .30, 0, 1);
    if (rp >= .06 && rp < .36) {                                     // A: everything leaves
      vessel.visible = true; vessel.position.set(VX, 0, 0);
      const vsc = sailAway(uA, .62, .98) * (uA < .5 ? vesselIn(uA, 0, .1) : 1); vessel.scale.setScalar(vsc);
      liftTop(uA, vsc); if (uA >= .34) { rig.top.position.set(vessel.position.x, (DECK - TOP_Y) * vsc, vessel.position.z); rig.top.scale.setScalar(vsc); }
      [[2, .36, .46, { x: -27, z: -8 }], [1, .42, .52, { x: 27, z: -8 }], [0, .48, .58, { x: 27, z: 8 }]].forEach(([i, a, b, slot]) => carry(i, a, b, { ...slot, u: uA }, vsc));
      if (uA > .98) for (const b of rig.bands) b.mesh.visible = false; if (vsc < .02) rig.top.visible = false;
    } else if (rp >= .38 && rp < .68) {                              // B: topside and two sections leave, the footings stay
      vessel.visible = true; vessel.position.set(VX, 0, 0);
      const vsc = sailAway(uB, .55, .92) * (uB < .5 ? vesselIn(uB, 0, .1) : 1); vessel.scale.setScalar(vsc);
      liftTop(uB, vsc); if (uB >= .34) { rig.top.position.set(vessel.position.x, (DECK - TOP_Y) * vsc, vessel.position.z); rig.top.scale.setScalar(vsc); }
      [[2, .36, .46, { x: -27, z: -8 }], [1, .42, .52, { x: 27, z: -8 }]].forEach(([i, a, b, slot]) => carry(i, a, b, { ...slot, u: uB }, vsc));
      if (vsc < .02) { rig.top.visible = false; rig.bands[1].mesh.visible = rig.bands[2].mesh.visible = false; }
      tufts.material.uniforms.uGrow.value = seg(uB, .6, .92); fish.update(t, seg(uB, .68, .96));
      monitor.visible = uB > .78; stamp.m.opacity = .55 * seg(uB, .8, .95);
    } else if (rp >= .70) {                                          // C: the topside is rebuilt and set back (a proposal)
      vessel.visible = true; vessel.position.set(VX, 0, 0);
      const back = seg(uC, .42, .6), depart = seg(uC, .62, .78);
      const vsc = vesselIn(uC, 0, .1) * (1 - .98 * depart); vessel.position.set(VX - lerp(0, 60, depart), 0, 0); vessel.scale.setScalar(Math.max(.001, vsc));
      const lift = seg(uC, .08, .16), slide = seg(uC, .16, .3);
      const onDeck = V(vessel.position.x, (DECK - TOP_Y) * Math.max(vsc, .001), 0);
      if (back > 0) rig.top.position.set(lerp(onDeck.x, 0, back), lerp(onDeck.y, 0, back), 0);
      else rig.top.position.set(lerp(0, onDeck.x, slide), lerp(0, 18, lift) + lerp(0, onDeck.y - 18, slide), 0);
      addons.scale.setScalar(Math.max(.001, seg(uC, .3, .46)));
      const on = seg(uC, .58, .7); leds.visible = on > .01;
      for (let i = 0; i < 42; i++) { const k = (.55 + .45 * Math.sin(t * (3 + i % 5) + i * 1.7)) * 1.1 * on; ledC.setRGB(.45 * k, .9 * k, 1 * k); leds.setColorAt(i, ledC); } leds.instanceColor.needsUpdate = true;
      const fl = seg(uC, .66, .8); intake.material.opacity = .28 * fl; node.material.opacity = .22 * fl * (.8 + .2 * Math.sin(t * 2));
      for (const f of flows) { f.pts.visible = fl > .02; if (!f.pts.visible) continue; const pa = f.pts.geometry.attributes.position; for (let i = 0; i < f.n; i++) { f.curve.getPointAt((f.t0[i] + t * f.sp) % 1, tmp); pa.setXYZ(i, tmp.x, tmp.y, tmp.z); } pa.needsUpdate = true; }
      monitor.visible = fl > .5; ring.m.opacity = .5 * seg(uC, .86, 1);
    } else { vessel.visible = false; }
    syncClip();
  }
  const dip = rp => Math.max(0, 1 - Math.abs(rp - .36) / .03, 1 - Math.abs(rp - .685) / .03);

  function info(rp) {
    if (rp < .06) return { title: 'Samme plattform, tre mulige fremtider', text: 'Tre tilfeller, ett hav, én plattform. A og B beskriver det regelverket allerede rommer. C er et forslag.', claims: ['c06-ban', 'c06-def'] };
    if (rp < .36) return { title: 'A · Demontering og gjenvinning', text: 'Toppsiden løftes av, jacketen kuttes i seksjoner og alt fraktes bort for gjenvinning. Havbunnen står igjen uten konstruksjonen.', claims: ['c06-heimdal', 'c06-ban', 'c06-act'] };
    if (rp < .68) return { title: 'B · Etterlatelse etter unntak', text: 'Bare foten kan bli, ikke toppsiden. Et slikt unntak krever en vurdering (Annex 2) og en konsultasjon (Annex 3). Begroingen på foten er illustrasjon: tettheten er ikke hentet fra en studie.', claims: ['c06-derog', 'c06-consult'] };
    if (rp < .96) return { title: 'C · Foreslått omdisponering', text: 'Toppsiden bygges om og settes tilbake. Sjøvann går opp gjennom beinet, varmen går ut. Datasenteret er et forslag. Det er ikke godkjent og ikke bygget.', claims: ['c06-scenC', 'c06-legit', 'c06-liab', 'c06-act'] };
    return { title: 'Hvordan sammenligne', text: 'Kriteriene fra OSPAR Annex 2 brukes som metodisk inspirasjon. Annex 2 er ikke et krav ved omdisponering.', claims: ['c06-annex2', 'c06-lca'], compare: true };
  }
  const KEYS = [
    [0.00, [230, 70, 330], [0, 10, 0], 40], [0.06, [150, 40, 190], [-12, 16, 0], 40], [0.14, [95, 34, 130], [-6, 24, 0], 40], [0.24, [20, 34, 150], [-40, 14, 0], 40],
    [0.34, [150, 38, 200], [40, 12, 0], 40], [0.38, [230, 50, 300], [0, 12, 0], 40], [0.46, [140, 36, 170], [-10, 18, 0], 40], [0.55, [60, 22, 110], [-6, 8, 0], 42],
    [0.62, [40, -16, 70], [0, -40, 0], 46], [0.67, [90, -6, 110], [0, -34, 0], 46], [0.70, [230, 60, 320], [0, 12, 0], 40], [0.78, [150, 38, 180], [-8, 18, 0], 40],
    [0.86, [70, 30, 130], [0, 22, 0], 40], [0.93, [60, -6, 90], [10, -28, 0], 46], [1.00, [200, 80, 340], [0, 10, 0], 40],
  ].map(([sp, p, l, f]) => ({ sp, pos: V(...p), look: V(...l), fov: f }));
  const sound = rp => ({ water: rp > .55 && rp < .70 ? .7 : .45, rotation: 0, machinery: rp < .36 ? .55 : .2, electrical: rp > .7 ? .45 : 0, wind: .55, sources: [{ kind: 'platform', at: R6 }] });
  // env: the sunset of the journey (chapter 7), in the real sea and sky; not a separate gallery
  return { group, update, info, sound, dip, keys: KEYS, origin: R6, env: { sp: 7.0, isolated: false } };
}
