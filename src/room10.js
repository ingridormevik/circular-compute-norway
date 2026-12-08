// Room 10, "Når stålet blir levende": a reconstruction of the one structure Gates et al. (2019) actually studied, on the seabed of the journey.
// Source: Gates, Horton, Serpell-Stevens, Chandler, Grange, Robert, Bevan and Jones 2019, Frontiers in Marine Science 6:675.
//   - a pyramid-shaped protection structure over a wellhead, 3.6 x 3.6 m (12.96 m2), 147 m depth, Lancaster field west of Shetland, 860 days on the seabed
//   - four sides (SE, SW, NW, NE), each with seven panels of steel grating: one at the top, a row of three, a lower row of three
//   - hydroid turf (Obelia, Halecium) cover per side and height from Table 5 (row means, read from the PDF; the pattern inside a panel is procedural)
//   - drill cuttings to 65 m and later more than 90 m, 55 cm at 8 m north, about 25 cm at 12 m east (page 6), drawn at full size
// Not from the paper: the height of the model (2.6 m), the look of the animals (stylised from the species list), the growth curve between the two
// documented time points (9 months, 860 days), and the exact positions of animals. These are marked in the captions.
// The room is a stretch of the journey's own seabed, lit by the drone's lamp like the ROV pictures in the paper. No box, no glass.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, LOW, seabedHeight } from './shared.js';
import { FOG, NOISE, VS_FOG, V, rnd, TAU, lerp, clamp, addTube, plain } from './util.js';
import { seg, makeFish } from './roomkit.js';
import { makeSchool } from './fish.js';

export const R10 = V(-260, seabedHeight(-260, 210) + 1.8, 210);

// Table 5, mean % hydroid cover per side and height (SE, SW, NW, NE). Row means as printed; see docs/RESEARCH_NOTES.
export const COVER = {
  top: [21.4, 23.8, 8.0, 10.8],
  upper: [45.84, 53.5, 40.3, 37.0],
  lower: [3.171, 43.0, 10.3, 6.89],
};
const SIDES = [{ n: V(1, 0, 1).normalize(), name: 'SE' }, { n: V(-1, 0, 1).normalize(), name: 'SW' }, { n: V(-1, 0, -1).normalize(), name: 'NW' }, { n: V(1, 0, -1).normalize(), name: 'NE' }];
const BASE = 1.8, TOP = .5, HGT = 2.6;      // half-width of the base and the top, height (model)
const dist = y => lerp(BASE, TOP, y / HGT);
const ROWS = [{ y0: 0, y1: .87, k: 'lower', n: 3 }, { y0: .87, y1: 1.73, k: 'upper', n: 3 }, { y0: 1.73, y1: HGT, k: 'top', n: 1 }];
// 3 Dec (lighting pipeline): the custom shaders are lit by THE drone lamp (U.lampI = core.lamp.intensity, colour 0xcfeaff, cutoff 80 m, decay 1.4),
// with the same distance falloff and Lambert response as three.js gives the standard materials (frame, grating, animals). Before, they had their
// own fixed-strength lamp (exp(-d*.28)) that ignored the room's lamp setting, so the hydroids and the silt could not be exposed with the steel.
const LAMP = `uniform float lampI;uniform vec3 lampP;vec3 lampL(vec3 n){vec3 v=lampP-vW;float d=max(length(v),.05);float f=abs(dot(normalize(n),v/d));
  float fo=1./max(pow(d,1.4),.01)*pow(clamp(1.-pow(d/80.,4.),0.,1.),2.);return vec3(.62,.82,1.)*lampI*fo*f/3.14159;}`;

export function buildRoom10(scene, sea) {
  const group = new THREE.Group(); group.position.copy(R10); group.visible = false; scene.add(group);
  // a flat, silty patch of seabed under the structure, lit around the drone's lamp
  const siltMat = new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: `varying vec3 vN;varying float vR;${VS_FOG}void main(){vN=normalize(mat3(modelMatrix)*normal);vR=length(position.xz);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    // 8 Dec (Ingrid: "her er det rart"): seen from the pull-back at the end of the room, the patch's rim was a hard, stair-stepped dark edge on
    // the pale sea floor. The patch now thins out between 20 and 60 m from the structure, so the sea floor takes over without an edge.
    fragmentShader: `${FOG}${NOISE}varying vec3 vN;varying float vR;${VS_FOG}${LAMP}
    void main(){vec3 c=vec3(.13,.12,.10)*(.55+.8*fbm(vW.xz*.8));c*=vec3(.3)+lampL(vN);
      gl_FragColor=vec4(fog(c,vD),1.-smoothstep(20.,60.,vR));}`,
    transparent: true, depthWrite: false,
  });
  // 5 Dec (portfolio): the patch is flat round the structure and then follows the drawn sea floor (+25 cm) outward if that floor rises above it.
  // The black slabs after the lift were the shared sea floor rising through the flat patch; the main fix is the dip in sea.js.
  const patchGeo = new THREE.RingGeometry(.01, 140, 96, 48).rotateX(-Math.PI / 2);
  { const pa = patchGeo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), r = Math.hypot(x, z), w = THREE.MathUtils.smoothstep(r, 9, 26);
      pa.setY(i, w * Math.max(0, seabedHeight(R10.x + x - 40, R10.z + z) - R10.y + .25)); }   // the drawn floor (sea.js: mesh at x + 40, dipped near here)
    patchGeo.computeVertexNormals(); }
  siltMat.polygonOffset = true; siltMat.polygonOffsetFactor = -1; siltMat.polygonOffsetUnits = -4;   // the patch wins over the sea floor below it
  const patch = new THREE.Mesh(patchGeo, siltMat); group.add(patch);
  const pyramid = new THREE.Group(); group.add(pyramid); pyramid.position.y = .05;

  /* ---------- panels: one merged geometry, with the documented cover as a vertex attribute ---------- */
  const P = [], N = [], UV = [], CV = [], SD = [], panelInfo = [];
  SIDES.forEach((s, si) => {
    const t = new THREE.Vector3(0, 1, 0).cross(s.n).normalize();
    ROWS.forEach(row => {
      for (let k = 0; k < row.n; k++) {
        const a = k / row.n, b = (k + 1) / row.n;
        const pt = (y, f) => { const w = dist(y); return V().copy(s.n).multiplyScalar(dist(y)).addScaledVector(t, lerp(-w, w, f)).setY(y); };
        const c = [pt(row.y0, a), pt(row.y0, b), pt(row.y1, b), pt(row.y1, a)];
        const nrm = V().subVectors(c[1], c[0]).cross(V().subVectors(c[3], c[0])).normalize(); if (nrm.dot(s.n) < 0) nrm.negate();
        const slope = Math.hypot(1, (BASE - TOP) / HGT);
        for (const i of [0, 1, 2, 0, 2, 3]) { P.push(c[i].x, c[i].y, c[i].z); N.push(nrm.x, nrm.y, nrm.z); UV.push(c[i].dot(t), c[i].y * slope); CV.push(COVER[row.k][si] / 100); SD.push(rnd()); }
        panelInfo.push({ side: si, row: row.k, k, c, nrm, cover: COVER[row.k][si] / 100 });
      }
    });
  });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  pg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); pg.setAttribute('aCover', new THREE.Float32BufferAttribute(CV, 1)); pg.setAttribute('aSeed', new THREE.Float32BufferAttribute(SD, 1));
  const age = { value: 0 };           // 0 = installed, 1 = 860 days
  const AGE = `float ageCurve(float a){return a<.32?mix(0.,.06,a/.32):mix(.06,1.,(a-.32)/.68);}`;   // illustrative between the two documented points
  // 3 Dec ("hydroid colonies with organic depth, not flat paper"): the turf is drawn as five shells lifted off the grating (0 to about 3 cm, more where
  // the cover is higher); every higher shell keeps fewer, thinner strands, lighter at the tips and darker at the base, and sways a little in the current
  const mkPanelMat = k => new THREE.ShaderMaterial({
    uniforms: { ...U, uAge: age, uShell: { value: k } }, side: THREE.DoubleSide,
    vertexShader: `uniform float time,uShell;attribute float aCover;attribute float aSeed;varying vec2 vUv;varying float vC;varying float vSeed;varying vec3 vN;${VS_FOG}
    void main(){vUv=uv;vC=aCover;vSeed=aSeed;vN=normalize(mat3(modelMatrix)*normal);vec3 ps=position+normal*uShell*.032*(.35+.65*aCover)+vec3(sin(time*.7+position.y*4.+aSeed*6.),0.,cos(time*.6+position.x*3.))*.006*uShell*uShell;vec4 w=modelMatrix*vec4(ps,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${FOG}${NOISE}${AGE}uniform float time,uAge,light,uShell;varying vec2 vUv;varying float vC;varying float vSeed;varying vec3 vN;${VS_FOG}${LAMP}
    void main(){
      // 2 Dec, after the paper's ROV photographs (figure 4): the grating itself is real geometry (bars about 10 cm apart, below); this layer is only
      // the hydroid turf, a porous grey-olive fur that fills the grating where the cover is (Table 5), never a solid plate
      float cover=vC*ageCurve(uAge);
      float t0=fbm(vUv*5.+vSeed*3.)*1.15,fine=fbm(vUv*130.+vSeed*2.),hair=fbm(vUv*vec2(420.,95.)+vSeed);
      float turf=smoothstep(1.-cover-.05,1.-cover+.05,t0);turf*=step(.001,cover);
      if(turf<.5||fine>.68-uShell*.16||hair<.32+uShell*.3)discard;
      vec3 hy=mix(vec3(.25,.18,.075),vec3(.48,.37,.17),smoothstep(.25,.85,fine));
      hy=mix(hy,vec3(.10,.085,.04),smoothstep(.55,.9,fbm(vUv*14.+3.)));
      vec3 c=hy*(.5+.25*hair)*(.5+.62*uShell)+vec3(.05,.05,.035)*uShell*uShell;
      vec3 nl=vec3(.18+.3*max(dot(normalize(vN),normalize(vec3(-.4,.7,.6))),0.)*light)+lampL(vN);
      gl_FragColor=vec4(fog(c*nl,vD),1.);}`,
  });
  const panelMat = mkPanelMat(0); [0, .25, .5, .75, 1].forEach(k => pyramid.add(new THREE.Mesh(pg, k ? mkPanelMat(k) : panelMat)));
  // frame (2 Dec, after the ROV photographs, figure 4): broad square-section steel painted yellow, worn and silted toward the seabed (vertex colours),
  // corner posts, the base rail, the rail between the lower and the upper row, the top rail and the panel dividers. Matte, so it does not glow.
  const frameMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .15 });
  { const beams = [];
    const beam = (a, b, w) => { const L = a.distanceTo(b), g = new THREE.BoxGeometry(w, L, w); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V().subVectors(b, a).normalize())); g.translate(a.x, a.y, a.z); beams.push(g); };
    const corner = (i, y) => { const a = i * Math.PI / 2, d = dist(y) * Math.SQRT2; return V(Math.sin(a) * d, y, Math.cos(a) * d); };
    for (let i = 0; i < 4; i++) { beam(corner(i, 0), corner(i, HGT), .14); for (const y of [0, .87, 1.73, HGT]) beam(corner(i, y), corner((i + 1) % 4, y), y ? .1 : .16); }
    SIDES.forEach(s => { const t = V(0, 1, 0).cross(s.n).normalize(); for (const f of [1 / 3, 2 / 3]) { const p = y => V().copy(s.n).multiplyScalar(dist(y)).addScaledVector(t, lerp(-dist(y), dist(y), f)).setY(y); beam(p(0), p(1.73), .07); } });
    const g = mergeGeometries(beams.map(plain), false), pa = g.attributes.position, col = new Float32Array(pa.count * 3);
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), n = (Math.sin(pa.getX(i) * 7.1) * Math.sin(pa.getZ(i) * 6.3) + Math.sin(y * 9.7)) * .5, silt = 1 - THREE.MathUtils.smoothstep(y, 0, .45);
      const k = .75 + .2 * n; col[i * 3] = lerp(.78, .3, silt) * k; col[i * 3 + 1] = lerp(.44, .26, silt) * k; col[i * 3 + 2] = lerp(.02, .12, silt) * k; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); pyramid.add(new THREE.Mesh(g, frameMat)); }
  // the grating: black steel bars about 10 cm apart, vertical bars heavier than the cross bars, in every panel (instanced, real depth)
  { const barMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.035, .036, .034), roughness: .55, metalness: .5 });
    const vb = [], hb = [];
    for (const p of panelInfo) { const [c0, c1, c2, c3] = p.c, w = c0.distanceTo(c1), n = Math.max(5, Math.round(w / .1)), m = Math.max(5, Math.round(c0.distanceTo(c3) / .12));
      for (let i = 1; i < n; i++) { const u = i / n; vb.push([V().lerpVectors(c0, c1, u), V().lerpVectors(c3, c2, u), p.nrm]); }
      for (let j = 1; j < m; j++) { const v = j / m; hb.push([V().lerpVectors(c0, c3, v), V().lerpVectors(c1, c2, v), p.nrm]); } }
    const inst = (list, r) => { const geo = new THREE.BoxGeometry(r, 1, r * 1.8), im = new THREE.InstancedMesh(geo, barMat, list.length); const dm2 = new THREE.Object3D();
      list.forEach(([a, b, nrm], i) => { dm2.position.lerpVectors(a, b, .5); const d = V().subVectors(b, a); dm2.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); dm2.scale.set(1, d.length(), 1); dm2.updateMatrix(); im.setMatrixAt(i, dm2.matrix); });
      im.frustumCulled = false; pyramid.add(im); };
    inst(vb, .018); inst(hb, .011); }

  /* ---------- animals (stylised; counts follow the ratios in Table 6, positions are illustrative) ---------- */
  // a hydroid colony (3 Dec, after the ROV photographs, Figure 4 b, c, g): Obelia grows as fine zig-zag stems; at every bend a short stalk carries a
  // tiny open bell (the hydrotheca, about 1-2 mm), alternating left and right. Three stems from one holdfast, leaning apart. Was: five thick stems with
  // a ball on every tip, which at 0.7 m read as white plastic.
  const spray = (() => {
    const list = [], up = V(0, 1, 0);
    const bell = (p, dir) => { const c = new THREE.CylinderGeometry(.0017, .0007, .0034, 6, 1, true); c.translate(0, .0017, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir)); c.translate(p.x, p.y, p.z); list.push(c); };
    for (let s = 0; s < 3; s++) {
      const a = s / 3 * TAU + .4, lean = V(Math.cos(a) * (.18 + s * .08), 1, Math.sin(a) * (.18 + s * .08)).normalize(), perp = V(-lean.z, 0, lean.x).normalize();
      const pts = [V(0, 0, 0)]; let p = V(0, 0, 0); const nodes = 7 + s;
      for (let k = 1; k <= nodes; k++) { const side = k % 2 ? 1 : -1; p = p.clone().addScaledVector(lean, .011).addScaledVector(perp, side * .0028); pts.push(p.clone());
        const pd = lean.clone().multiplyScalar(.55).addScaledVector(perp, side).normalize(), e = p.clone().addScaledVector(pd, .0065);
        addTube(new THREE.CatmullRomCurve3([p.clone(), e]), .00045, list, { segs: 1, sides: 3 }); bell(e, pd); }
      addTube(new THREE.CatmullRomCurve3(pts), .0008, list, { segs: nodes * 2, sides: 3 }); }
    return mergeGeometries(list.map(plain), false);
  })();
  const sprayMat = new THREE.ShaderMaterial({
    uniforms: { ...U, uAge: age }, side: THREE.DoubleSide,
    vertexShader: `attribute float aT;uniform float uAge,time;varying vec3 vN;varying float vH;${AGE}${VS_FOG}
    void main(){mat4 M=modelMatrix*instanceMatrix;float ag=ageCurve(uAge);float s=smoothstep(aT*.9,aT*.9+.12,ag)*(.6+.4*ag);
      vec3 p=position*(.001+s);vH=clamp(position.y/.1,0.,1.);p.xz+=vec2(sin(time*.8+instanceMatrix[3].x*9.),cos(time*.7+instanceMatrix[3].z*9.))*.012*vH*vH*s;vN=normalize(mat3(M)*normal);vec4 w=M*vec4(p,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${FOG}uniform float light;varying vec3 vN;varying float vH;${VS_FOG}${LAMP}
    void main(){vec3 nl=vec3(.2+.25*max(dot(normalize(vN),normalize(vec3(-.4,.7,.6))),0.)*light)+lampL(vN);gl_FragColor=vec4(fog(mix(vec3(.12,.10,.05),vec3(.44,.38,.21),vH)*nl,vD),1.);}`,
  });
  const sprays = [], aT = [];
  for (const p of panelInfo) {
    const n = Math.round(p.cover * (LOW ? 150 : 280));                     // 2 Dec: finer and denser, like the fur in the ROV photographs
    for (let i = 0; i < n; i++) { const u = rnd(.05, .95), v = rnd(.05, .95); const base = V().copy(p.c[0]).lerp(p.c[1], u), top = V().copy(p.c[3]).lerp(p.c[2], u); const pos = base.lerp(top, v).addScaledVector(p.nrm, .005); const tt = Math.pow(rnd(), 1 / (1 + p.cover * 2)); sprays.push({ pos, nrm: p.nrm }); aT.push(tt); }
  }
  const dm = new THREE.Object3D();
  spray.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(aT), 1));
  const sprayMesh = new THREE.InstancedMesh(spray, sprayMat, sprays.length);
  sprays.forEach((s, i) => { dm.position.copy(s.pos); dm.quaternion.setFromUnitVectors(V(0, 1, 0), V().copy(s.nrm).add(V(rnd(-.4, .4), rnd(-.2, .5), rnd(-.4, .4))).normalize()); dm.scale.setScalar(rnd(.55, 1.0)); dm.updateMatrix(); sprayMesh.setMatrixAt(i, dm.matrix); });
  sprayMesh.frustumCulled = false; pyramid.add(sprayMesh);
  // saddle oysters (Pododesmus), scale worms (Harmothoe) and anemones (Actinauge) in the Table 6 ratio 914 : 327 : ~20
  const small = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; pyramid.add(m); return m; };
  const shells = small(new THREE.SphereGeometry(.0065, 8, 6).scale(1, .35, 1), new THREE.MeshStandardMaterial({ color: new THREE.Color(.3, .27, .22), roughness: .6 }), 230);
  const worms = small(new THREE.CapsuleGeometry(.004, .03, 3, 6), new THREE.MeshStandardMaterial({ color: new THREE.Color(.32, .22, .14), roughness: .6 }), 82);
  // anemones as in the ROV photographs (figure 4 d-f, Actinauge richardi): a column and a crown of tentacles, white to pale pink, about 10-14 cm across
  const anemGeo = (() => { const parts = [new THREE.CylinderGeometry(.03, .04, .07, 14).translate(0, .035, 0), new THREE.CylinderGeometry(.045, .03, .012, 18).translate(0, .072, 0)];
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = .036 + (i % 2) * .008, tent = new THREE.ConeGeometry(.0055, .055, 5); tent.translate(0, .0275, 0); tent.rotateZ(1.05 + (i % 2) * .25); tent.rotateY(-a); tent.translate(Math.cos(a) * r, .074, Math.sin(a) * r); parts.push(tent); }
    return mergeGeometries(parts.map(plain), false); })();
  const anem = small(anemGeo, new THREE.MeshStandardMaterial({ color: new THREE.Color(.46, .38, .32), roughness: .8 }), 14);   // 3 Dec: no emissive (it made them glow)
  // starfish (figure 4 i, j: Stichastrella rosea; Porania pulvillus is not modelled): five arms, orange, on the grating
  const starGeo = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .016 : .075; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    const g = new THREE.ExtrudeGeometry(s, { depth: .01, bevelEnabled: true, bevelThickness: .006, bevelSize: .008, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); return g; })();
  const stars = small(starGeo, new THREE.MeshStandardMaterial({ color: new THREE.Color(.55, .2, .11), roughness: .9 }), 16);
  const place = (mesh, n, scaleRange) => { const withCover = panelInfo.filter(p => p.cover > .05); for (let i = 0; i < n; i++) { const p = withCover[(rnd() * withCover.length) | 0], u = rnd(.1, .9), v = rnd(.1, .9); const base = V().copy(p.c[0]).lerp(p.c[1], u), top = V().copy(p.c[3]).lerp(p.c[2], u); dm.position.copy(base.lerp(top, v)).addScaledVector(p.nrm, .02); dm.quaternion.setFromUnitVectors(V(0, 1, 0), p.nrm); dm.rotation.z += rnd(0, 6); dm.scale.setScalar(rnd(...scaleRange)); dm.updateMatrix(); mesh.setMatrixAt(i, dm.matrix); } };
  place(shells, 230, [.8, 1.4]); place(worms, 82, [.5, .8]); place(anem, 14, [.8, 1.2]); place(stars, 16, [.55, .85]);
  // the seabed around the base (figure 2): coarse sand with scattered boulders
  { const rock = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: new THREE.Color(.2, .18, .15), roughness: .95, flatShading: true }), 60);
    for (let i = 0; i < 60; i++) { const a = rnd(0, TAU), r = rnd(3.2, 16); dm.position.set(Math.cos(a) * r, -.05, Math.sin(a) * r); dm.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); const s = rnd(.08, .45); dm.scale.set(s * rnd(.8, 1.4), s * rnd(.5, .9), s); dm.updateMatrix(); rock.setMatrixAt(i, dm.matrix); }
    rock.frustumCulled = false; group.add(rock); }

  /* ---------- the data columns: 12 bars, height = Table 5 cover (top / upper / lower per side) ---------- */
  const wall = new THREE.Group(); wall.position.set(-6, 0, 0); group.add(wall);
  const barGeo = new THREE.BoxGeometry(.28, 1, .28); barGeo.translate(0, .5, 0);
  const bars = [];
  ['top', 'upper', 'lower'].forEach((k, ri) => SIDES.forEach((s, si) => { const m = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: ri === 1 ? new THREE.Color(.69, .5, .24).multiplyScalar(1.6) : ri === 2 ? new THREE.Color(.35, .6, .6).multiplyScalar(1.4) : new THREE.Color(.55, .55, .5), toneMapped: false })); m.position.set(-.9 + si * .55, 0, ri * 1.0 - 1.0); m.scale.y = .001; wall.add(m); bars.push({ m, v: COVER[k][si] / 100 * 3.2 }); }));

  /* ---------- fish, the current, the removal and the cuttings (full size) ---------- */
  // 3 Dec: the fish documented around the structure (Gates et al. 2019, p. 1 and p. 11): cod low round the base, saithe higher and wider (src/fish.js).
  // They steer round the structure's real shape (a solid frustum: the grating is too fine for them) and keep off the seabed; the structure's
  // lift is followed. Was: 40 identical fish on a fixed orbit that passed through the cage and under the seabed.
  const SQ2 = Math.SQRT2, py = () => pyramid.position.y;
  const sdf = p => { const y = p.y - py(), h = (Math.abs(p.x) + Math.abs(p.z)) / SQ2 - dist(Math.min(HGT, Math.max(0, y))); return Math.max(h, y - HGT, -y); };
  const grad = (p, out) => { const e = .02, a = sdf(p); const gx = sdf(V(p.x + e, p.y, p.z)) - a, gy = sdf(V(p.x, p.y + e, p.z)) - a, gz = sdf(V(p.x, p.y, p.z + e)) - a; return out.set(gx, gy, gz).normalize(); };
  const cod = makeSchool(group, { kind: 'cod', n: 6, home: V(0, 0, 0), radius: [2.1, 3.6], height: [.5, 1.6], speed: .35, size: .6, sdf, grad, floorY: 0, time: U.time, seed: 3 });
  const saithe = makeSchool(group, { kind: 'saithe', n: 18, home: V(0, 0, 0), radius: [2.8, 6], height: [1.4, 4.6], speed: .55, size: .5, sdf, grad, floorY: 0, time: U.time, seed: 7 });
  const fish = { update(t, vis) { cod.update(t, vis); saithe.update(t, vis); }, schools: [cod, saithe] };
  const arrowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, .8, .85).multiplyScalar(1.2), transparent: true, opacity: 0, toneMapped: false });
  const arrows = []; for (let i = 0; i < 6; i++) { const a = new THREE.Mesh(new THREE.ConeGeometry(.12, .5, 8).rotateZ(-Math.PI / 2), arrowMat); a.position.set(-6 + (i % 3) * 1.2, 1 + Math.floor(i / 3) * 2.4, -5.8); group.add(a); arrows.push(a); }
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 40, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(.8, .8, .75), transparent: true, opacity: 0 })); wire.position.set(0, 20, 0); group.add(wire);
  const scour = new THREE.Mesh(new THREE.RingGeometry(.2, 2.2, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, .22, .18), transparent: true, opacity: 0, side: THREE.DoubleSide })); scour.position.y = .05; group.add(scour);
  // the monkfish (Lophius piscatorius, documented p. 1) resting on the sediment: a broad flat head with a wide mouth line, a tapering body, the
  // tail fin, two fan-shaped pectoral fins; mottled brown (vertex colours). Was a squashed sphere.
  const monk = (() => { const parts = [
      new THREE.SphereGeometry(.3, 20, 12).scale(1.05, .3, 1.15).translate(.18, 0, 0),
      new THREE.CylinderGeometry(.13, .05, .62, 14).rotateZ(Math.PI / 2).scale(1, .55, 1).translate(-.3, .01, 0),
      new THREE.BoxGeometry(.16, .01, .2).translate(-.66, .01, 0),
      new THREE.SphereGeometry(.12, 10, 6).scale(.7, .08, 1.3).translate(-.02, -.02, .3),
      new THREE.SphereGeometry(.12, 10, 6).scale(.7, .08, 1.3).translate(-.02, -.02, -.3),
      new THREE.TorusGeometry(.2, .012, 6, 18, Math.PI * .9).rotateX(Math.PI / 2).rotateY(Math.PI * .55).translate(.24, .03, 0)];
    const g = mergeGeometries(parts.map(plain), false), pa = g.attributes.position, col = new Float32Array(pa.count * 3);
    for (let i = 0; i < pa.count; i++) { const n = .5 + .5 * Math.sin(pa.getX(i) * 31) * Math.sin(pa.getZ(i) * 27), k = .14 + .1 * n; col[i * 3] = k * 1.25; col[i * 3 + 1] = k; col[i * 3 + 2] = k * .7; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 })); })();
  monk.position.set(.2, .08, .3); monk.rotation.y = .6; group.add(monk);
  // drill cuttings at full size: rings at 65 m and >90 m, 55 cm at 8 m N, about 25 cm at 12 m E. The rings are simplified circles.
  const cut = new THREE.Group(); group.add(cut);
  const ringLine = (r, col) => { const pts = []; for (let i = 0; i < 128; i++) { const a = i / 128 * TAU, b = (i + 1) / 128 * TAU; pts.push(V(Math.cos(a) * r, .08, Math.sin(a) * r), V(Math.cos(b) * r, .08, Math.sin(b) * r)); } return new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: new THREE.Color(...col).multiplyScalar(2), transparent: true, opacity: 0, toneMapped: false })); };
  const ring65 = ringLine(65, [1, .8, .4]), ring90 = ringLine(90, [1, .6, .25]); cut.add(ring65, ring90);
  const disc = (r, col) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false })); m.position.y = .06; cut.add(m); return m; };
  const d90 = disc(90, new THREE.Color(.3, .27, .21)), d65 = disc(65, new THREE.Color(.4, .35, .27));
  const pile = (x, z, h, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.6, .8, h, 14), new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: 0 })); m.position.set(x, h / 2, z); cut.add(m); return m; };
  const p1 = pile(0, -8, .55, new THREE.Color(1, .6, .25).multiplyScalar(1.6)), p2 = pile(12, 0, .25, new THREE.Color(1, .8, .4).multiplyScalar(1.6));

  // 2 Dec: the data columns, the glowing current arrows and the glowing cuttings rings are off (her narration no longer carries the figures; they are in
  // Archive). The cuttings stay as quiet grey sediment, the piles as sediment mounds.
  wall.visible = false; ring65.visible = ring90.visible = false;
  for (const p of [p1, p2]) { p.material.color.setRGB(.24, .22, .19); p.material.toneMapped = true; }
  // the drone lamp: at most a fifth of the journey's (the ROV photographs are evenly lit); update() sets it from the distance to the subject
  const env = { sp: 3.2, isolated: false, lamp: .2 };
  function update(t, rp) {
    // timed to her narration (2 Dec): .00-.30 the structure and the growth ("Vest for Shetland..."), .32-.50 close to the colonised panels ("...omkring ti
    // kilo biomasse"), .52-.72 the fish ("Rundt konstruksjonen hadde det også samlet seg fisk"), .78-.88 the lift, .88-1 the seabed it leaves
    age.value = seg(rp, .05, .30);
    // 3 Dec: the lamp is set the way an ROV pilot sets it: the subject (the camera's look point) receives the same light at every distance.
    // Light falls off as d^1.4 (env.js), so the power follows (d / 6 m)^1.4, capped at the wide-shot setting she approved (0.2). Was a fixed
    // 0.2 -> 0.06, which at 0.7 m still put about 15 times too much light on the panels.
    env.lamp = .2 * Math.min(1, Math.pow(subjDist(rp) / 6, 1.4));
    fish.update(t, seg(rp, .50, .56) * (1 - seg(rp, .74, .78)));
    for (let i = 0; i < arrows.length; i++) arrows[i].material.opacity = 0;
    monk.visible = rp > .52 && rp < .8;
    const rem = seg(rp, .78, .88);
    pyramid.position.y = .05 + rem * 12; pyramid.rotation.z = Math.sin(t * .6) * .03 * rem; wire.material.opacity = .8 * rem * (1 - seg(rp, .88, .9)); wire.visible = rem > .01;
    scour.material.opacity = .6 * seg(rp, .8, .88);
    const cu = seg(rp, .88, .96); d65.material.opacity = .35 * cu; d90.material.opacity = .25 * cu; p1.material.opacity = p2.material.opacity = cu;
  }
  function info(rp) {
    if (rp < .10) return { title: 'Når stålet blir levende', text: 'En virkelig konstruksjon som er målt: en pyramideformet beskyttelse over et brønnhode, 3,6 × 3,6 m, på 147 m dyp vest for Shetland. Studien gjelder ikke en plattform.', claims: ['c10-what'] };
    if (rp < .30) return { title: 'Stål uten liv', text: 'Syv gitterpaneler på hver av fire sider. Gul ramme rundt gitterpaneler av stål. Rekonstruert fra artikkelens beskrivelse. Høyden (2,6 m) er modellert, ikke oppgitt.', claims: ['c10-what'] };
    if (rp < .52) return { title: 'Fra 0 til 860 dager', text: 'Små Obelia-kolonier etter 9 måneder (konstruksjon B), tykt hydroideteppe etter 860 dager (konstruksjon A). Alt mellom disse er interpolasjon i modellen.', claims: ['c10-time', 'c10-cover'] };
    if (rp < .62) return { title: 'Begroingen er ikke jevn', text: 'Søylene viser gjennomsnittlig hydroidedekning per side og høyde (Tabell 5): øvre paneler 44,2 %, nedre 15,9 %. Sørvestsiden skiller seg ut med høy dekning også nederst. Mønsteret i hvert panel er prosedyregenerert.', claims: ['c10-cover'] };
    if (rp < .72) return { title: 'Teppet har innbyggere', text: 'Sadelskjell (Pododesmus), skjellormer (Harmothoe) og sjøanemoner (Actinauge) i forholdene fra artslisten (Tabell 6). Plasseringen er illustrasjon.', claims: ['c10-bio'] };
    if (rp < .82) return { title: 'Fisk og strøm', text: 'Fiskene var «most likely» tiltrukket, ikke produsert. Strømmen er tidevannsstyrt og skifter retning. Økningen ble registrert i én undersøkelse i september 2016.', claims: ['c10-fish'] };
    if (rp < .90) return { title: 'Fjernet etter 860 dager', text: 'Konstruksjonen ble løftet opp 2. november 2016. 18 måneder senere var fiskemengden «reduced to earlier levels». Det viser ikke i seg selv en årsakssammenheng.', claims: ['c10-fish', 'c10-missing'] };
    return { title: 'Skaden og spørsmålet', text: 'Borekaks dekket havbunnen ut til 65 m og senere over 90 m, her tegnet i full størrelse. Sirklene er forenklinger og viser ikke den faktiske, uregelmessige formen (artikkelens figur 1). Hva som skjer med et slikt samfunn på en hel plattform, svarer studien ikke på.', claims: ['c10-cuttings', 'c10-open'] };
  }
  const KEYS = [
    [0.00, [6, 9, 34], [0, 1.5, 0], 44], [0.10, [3.6, 3.2, 8.5], [0, 1.4, 0], 40], [0.20, [-2.2, 2.4, 5.6], [0, 1.3, 0], 42], [0.30, [3.4, 1.6, 4.6], [0, 1.2, 0], 44],
    [0.38, [2.0, 1.5, 2.0], [.8, 1.3, .8], 40], [0.46, [1.3, 1.3, 1.3], [.81, 1.3, .81], 34],
    [0.56, [5.4, 2.6, 7.2], [0, 1.6, 0], 44], [0.68, [-4.2, 2.2, 5.0], [0, 1.4, 0], 44], [0.78, [-4.8, 3.6, 7.6], [0, 3, 0], 44], [0.88, [6, 8.5, 15], [2, 6, 0], 42], [0.95, [20, 34, 40], [4, 0, -2], 50], [1.00, [30, 44, 52], [6, 0, -2], 52],
  ].map(([sp, p, l, f]) => ({ sp, pos: V(...p), look: V(...l), fov: f }));
  // the distance from the camera to what it looks at, between the keys (for the lamp)
  function subjDist(rp) { let i = 0; while (i < KEYS.length - 2 && rp > KEYS[i + 1].sp) i++; const a = KEYS[i], b = KEYS[i + 1], u = clamp((rp - a.sp) / Math.max(1e-6, b.sp - a.sp), 0, 1);
    return lerp(a.pos.distanceTo(a.look), b.pos.distanceTo(b.look), u); }
  const sound = () => ({ water: .85, rotation: 0, machinery: 0, electrical: 0, wind: 0, sources: [{ kind: 'underwater', at: R10 }] });
  // env: underwater daylight of the journey; the drone's lamp does the rest
  return { group, update, info, sound, keys: KEYS, origin: R10, env, fish, sdf };
}
