// Sky, sea surface, seabed, sun shafts, marine snow and fish.
// Reused and adapted from Norskehavet (HAGEN_FIX_2026-11-29/norskehavet/index.html): seaMat l.387-418, skyMat l.420-424,
// rockMat l.467-470, rayMat l.528-532, marine snow l.533-536, fishMat + fishGeo l.540-552. See PROVENANCE in main.js for what changed.
import * as THREE from 'three';
import { U, PX, SKY_FN, FLOOR, seabedHeight, LOW } from './shared.js';
import { fishGeometry, fishMaterial } from './fish.js';
import { FOG, NOISE, VS_FOG, softTex, V, rnd, TAU, clamp, sstep } from './util.js';

// The swell, with the calm around the camera (U.calm, see env.js): the same function is used by the vertices and by the fragment test that
// decides which side of the surface the camera is on, so the two always agree.
const WAVES = `uniform float calm,sea;
float cw(vec2 p){return sea*mix(calm,1.,smoothstep(30.,160.,length(p-cameraPosition.xz)));}
float wv(vec2 p,vec2 d,float f,float s,float a){return a*cw(p)*sin(dot(p,normalize(d))*f+time*s);}
vec2 wg(vec2 p,vec2 d,float f,float s,float a){vec2 n=normalize(d);return n*(a*cw(p)*f*cos(dot(p,n)*f+time*s));}`;

export function buildSea(scene) {
  /* ---------- sky dome (Norskehavet skyMat, rewritten around a sun direction) ---------- */
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { ...U }, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `${NOISE}${SKY_FN}uniform float time,light,uw;uniform vec3 fogC;varying vec3 vP;
    void main(){vec3 d=normalize(vP);vec3 c=skyCol(d);
      float band=.85+.3*fbm(vec2(atan(d.z,d.x)*3.,d.y*7.)+time*.01);c*=mix(1.,band,smoothstep(0.,.3,d.y));
      // clouds: a flat layer seen in perspective, lit from the sun's side, thinning toward the horizon haze
      vec2 cu=d.xz/(max(d.y,0.)+.16)*1.3+vec2(time*.006,0.);float cl=smoothstep(.48,.86,fbm(cu)*.7+fbm(cu*2.7+4.)*.3);cl*=smoothstep(.0,.22,d.y)*(1.-smoothstep(.55,.95,d.y)*.4);
      float sunSide=pow(max(dot(d,normalize(sunDir)),0.),2.5);
      vec3 cc=mix(skyHor*.85+vec3(.04),sunCol*.95+skyHor*.25,sunSide*.85)*(.6+.55*light);
      c=mix(c,cc,cl*.6*(1.-.85*sunSide));
      float st=step(.9988,hh(floor(d.xz/(abs(d.y)+.9)*260.)))*smoothstep(.12,.5,d.y)*clamp(1.-light*2.4,0.,1.);c+=vec3(.8,.85,1.)*st;
      c=mix(c,skyHor*.5,1.-smoothstep(-.12,0.,d.y));
      c=mix(c,fogC,smoothstep(.5,.99,uw));      // under water the sky fades into the water's own colour, so switching the dome off (below) is never a pop
      gl_FragColor=vec4(c,1.);}`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 32, 16), skyMat);
  sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);

  /* ---------- sea surface (Norskehavet seaMat: same wave sum and crest foam; world-space waves, natural colours, a sky window from below) ---------- */
  const seaMat = new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float time;${VS_FOG}varying float vH;varying vec3 vNw;${WAVES}
    void main(){vec4 wp=modelMatrix*vec4(position,1.);vec2 q=wp.xz;
      float k=1.-smoothstep(60.,220.,length(q-cameraPosition.xz));
      float h=wv(q,vec2(1,.3),.13,.9,.7)+wv(q,vec2(-.4,1),.23,1.3,.35)+wv(q,vec2(.55,.9),.31,1.7,.2)+wv(q,vec2(-.85,.35),.07,.7,.5)+k*(wv(q,vec2(.7,-.7),.5,2.,.12)+wv(q,vec2(-1,-.2),1.1,2.9,.05)+wv(q,vec2(.2,1),2.3,4.,.02));
      vec2 gr=wg(q,vec2(1,.3),.13,.9,.7)+wg(q,vec2(-.4,1),.23,1.3,.35)+wg(q,vec2(.55,.9),.31,1.7,.2)+wg(q,vec2(-.85,.35),.07,.7,.5)+k*(wg(q,vec2(.7,-.7),.5,2.,.12)+wg(q,vec2(-1,-.2),1.1,2.9,.05)+wg(q,vec2(.2,1),2.3,4.,.02));
      vNw=vec3(-gr.x,1.,-gr.y);wp.y=h;vH=h;vW=wp.xyz;vec4 mv=viewMatrix*wp;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${FOG}${NOISE}${SKY_FN}uniform float time,light,uWTop;uniform vec3 seaBody;varying float vH;varying vec3 vNw;${VS_FOG}${WAVES}
    void main(){
      vec2 qc=cameraPosition.xz;
      float hc=wv(qc,vec2(1,.3),.13,.9,.7)+wv(qc,vec2(-.4,1),.23,1.3,.35)+wv(qc,vec2(.55,.9),.31,1.7,.2)+wv(qc,vec2(-.85,.35),.07,.7,.5)+wv(qc,vec2(.7,-.7),.5,2.,.12)+wv(qc,vec2(-1,-.2),1.1,2.9,.05)+wv(qc,vec2(.2,1),2.3,4.,.02);
      float dy=cameraPosition.y-hc, wTop=uWTop;   // dy = how far above the real surface the camera is (decides which faces are drawn); wTop = the cross-fade between the two looks, eased over time in env.js
      if(abs(dy)>=.5&&gl_FrontFacing!=(dy>0.))discard;             // away from the surface only the side that faces the camera (Norskehavet, 23 Nov); within half a metre both looks are drawn and cross-faded, so the waterline is never a cut
      vec3 n=normalize(vNw),v=normalize(cameraPosition-vW);
      float nearK=1.-smoothstep(12.,160.,vD);
      vec2 rp=vW.xz*.55+vec2(time*.21,time*.13);float r0=fbm(rp),rx=fbm(rp+vec2(.15,0.)),rz=fbm(rp+vec2(0.,.15));
      n=normalize(n+vec3(r0-rx,0.,r0-rz)*1.2*nearK);
      vec2 rq=vW.xz*.07+vec2(time*.03,-time*.02);float q0=fbm(rq);n=normalize(n+vec3(q0-fbm(rq+vec2(.4,0.)),0.,q0-fbm(rq+vec2(0.,.4)))*.42);   // broad, uneven swell so the crests never form tidy rows
      vec3 cT=vec3(0.),cB=vec3(0.);float aB=1.;
      if(wTop>0.){                                                                                       // the sea seen from above
        vec3 r=reflect(-v,n);r.y=abs(r.y);r=normalize(r);
        float fr=.02+.98*pow(1.-max(dot(n,v),0.),5.);
        cT=mix(seaBody,skyCol(r),fr);
        cT+=vec3(.78,.82,.82)*(.35+.65*light)*smoothstep(.55,1.05,vH)*smoothstep(.5,.78,fbm(vW.xz*1.7+time*.3))*smoothstep(.3,.6,fbm(vW.xz*.11+time*.02))*.5;   // broken whitecaps on the crests, in patches (3 Dec: a North Sea in wind; was .28 on every crest)
        cT+=sunCol*pow(max(dot(r,normalize(sunDir)),0.),1400.)*14.*nearK;                                  // glitter on the ripples
      }
      if(wTop<1.){                                                                                       // the surface seen from below
        float up=max(-v.y,0.);
        float win=smoothstep(.60,.74,up);                                                                // the bright circle of sky seen from below
        vec3 d=normalize(vec3(-v.x*.75,up,-v.z*.75));
        vec3 wc=fogC;
        vec3 mirror=wc*.75+wc*.5*caus(vW.xz*.4,time*.5);
        cB=mix(mirror,skyCol(d)*.75+wc*.55,win);
        cB*=.78+.5*fbm(vW.xz*.6+time*.1);
        cB+=sunCol*light*caus(vW.xz*.7,time*.45)*win*.4;
        aB=mix(.97,.5,win);
      }
      vec3 c=mix(cB,cT,wTop);float a=mix(aB,1.,wTop);
      gl_FragColor=vec4(fog(c,vD),a);}`,
  });
  const NIN = LOW ? 220 : 340, INR = 340;
  const gIn = new THREE.PlaneGeometry(INR * 2, INR * 2, NIN, NIN); gIn.rotateX(-Math.PI / 2);
  const gOut = new THREE.RingGeometry(INR - 1, 2400, 64, 6); gOut.rotateX(-Math.PI / 2);
  const seaIn = new THREE.Mesh(gIn, seaMat), seaOut = new THREE.Mesh(gOut, seaMat);
  for (const m of [seaIn, seaOut]) { m.renderOrder = 10; m.frustumCulled = false; scene.add(m); }
  const SEA_STEP = INR * 2 / NIN;

  /* ---------- everything below the surface ---------- */
  const under = new THREE.Group(); scene.add(under);

  // Seabed (Norskehavet rockFrag l.467-468 with sand colours; the height function is Norskehavet's seabedHeight).
  const SB_FRAG = `${FOG}${NOISE}uniform float time,light;varying vec3 vN;${VS_FOG}
    void main(){float dl=exp(-max(0.,-vW.y)*.024)*light;
      float rip=sin(vW.x*.8+fbm(vW.xz*.3)*6.)*.5+.5;
      vec3 c=vec3(.2,.19,.15)*(.55+.6*fbm(vW.xz*.35))*(.85+.15*rip);
      c*=dl+.09;
      float cz=smoothstep(.5,.9,fbm(vW.xz*.22+vec2(time*.03,-time*.02)))*(.6+.6*fbm(vW.xz*.09));   // soft dappled light (the tiled swirl is gone)
      c+=vec3(.30,.38,.34)*cz*dl*.8*smoothstep(.2,.9,vN.y);
      gl_FragColor=vec4(fog(c,vD),1.);}`;
  const sbVert = inst => `varying vec3 vN;${VS_FOG}void main(){mat4 M=modelMatrix${inst ? '*instanceMatrix' : ''};vN=normalize(mat3(M)*normal);vec4 w=M*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`;
  const seabedMat = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: sbVert(false), fragmentShader: SB_FRAG });
  const rockMat = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: sbVert(true), fragmentShader: SB_FRAG });
  const fg = new THREE.PlaneGeometry(1100, 1100, LOW ? 160 : 260, LOW ? 160 : 260); fg.rotateX(-Math.PI / 2);
  // 5 Dec (portfolio): a dip (up to 3 m, deep enough that depth precision at 50 m cannot make the two surfaces fight) only round the Gates structure (room 10, world -260/210 = local -300/210, as the mesh sits
  // at x + 40 while its heights are sampled unshifted). There the drawn floor rose up to 0.9 m through room 10's silt patch as large black slabs.
  // Everywhere else the floor is unchanged.
  { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x + 300, z - 210);
      p.setY(i, seabedHeight(x, z) - 3 * (1 - THREE.MathUtils.smoothstep(r, 26, 44))); } fg.computeVertexNormals(); }
  const seabed = new THREE.Mesh(fg, seabedMat); seabed.position.x = 40; under.add(seabed);

  // Rocks: displaced icosahedra, same shader as the seabed (Norskehavet l.475-477 recipe, now actually instanced).
  const rg = new THREE.IcosahedronGeometry(1, 3), rq = rg.attributes.position;
  for (let k = 0; k < rq.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(rq, k); const n = 1 + .28 * Math.sin(v.x * 3) * Math.cos(v.y * 3.3) + .12 * Math.sin(v.z * 7); v.multiplyScalar(n); rq.setXYZ(k, v.x, v.y * .7, v.z); }
  rg.computeVertexNormals();
  const NR = LOW ? 40 : 90, rocks = new THREE.InstancedMesh(rg, rockMat, NR), dm = new THREE.Object3D();
  for (let i = 0; i < NR; i++) {
    const ang = rnd(0, TAU), rad = rnd(12, 150), x = 20 + Math.cos(ang) * rad * 1.3, z = Math.sin(ang) * rad, s = rnd(.8, 4.2);
    dm.position.set(x, seabedHeight(x, z) + s * .15, z); dm.rotation.set(rnd(0, 1), rnd(0, TAU), rnd(0, 1)); dm.scale.set(s * rnd(.8, 1.4), s * rnd(.6, 1), s * rnd(.8, 1.4)); dm.updateMatrix(); rocks.setMatrixAt(i, dm.matrix);
  }
  rocks.frustumCulled = false; under.add(rocks);

  // Sun shafts (Norskehavet rayMat l.528-532): strength follows the sun and the depth through U.rayK.
  const rayMat = new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;${VS_FOG}void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${NOISE}uniform float time,audio,rayK;uniform vec3 sunCol;varying vec2 vUv;${VS_FOG}
    void main(){float x=abs(vUv.x-.5)*2.;float s=vn(vec2(vUv.x*6.+time*.15,vUv.y*.6));
      float a=exp(-x*x*6.)*smoothstep(0.,.9,vUv.y)*(1.-smoothstep(.85,1.,vUv.y))*s*s*.16*rayK*(1.+audio*.6)*exp(-vD*.012)*smoothstep(1.,6.,vD);
      gl_FragColor=vec4(mix(vec3(.5,.7,.7),sunCol,.4)*a,1.);}`,
  });
  const NRAY = LOW ? 14 : 30, rays = [];
  for (let i = 0; i < NRAY; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(rnd(6, 16), 110), rayMat);
    m.position.set(rnd(-130, 150), -52, rnd(-130, 130)); m.rotation.set(rnd(-.12, .12), rnd(0, TAU), 0);
    m.rotateZ(rnd(-.32, -.1)); m.renderOrder = 12; m.frustumCulled = false; under.add(m); rays.push(m);
  }

  // Marine snow: Norskehavet l.533-536 held a fixed cloud; this wraps a box around the camera so the whole dive is covered.
  const NS = LOW ? 2500 : 6000, sp = new Float32Array(NS * 3); let _s = 98765; for (let i = 0; i < NS * 3; i++) sp[i] = ((_s = (_s * 16807) % 2147483647) - 1) / 2147483646;
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const snowMat = new THREE.ShaderMaterial({
    uniforms: { ...U, pxs: PX }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float time,uw,light,pxs;uniform vec3 camPos;varying float vA;
    void main(){vec3 q=fract(position+vec3(time*.004,-time*.006,time*.003));vec3 wp=camPos+(q-.5)*vec3(70.,50.,70.);
      vec4 mv=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;
      gl_PointSize=clamp(.07*pxs/max(d,.5),1.,5.);
      vA=uw*smoothstep(0.,5.,d)*(1.-smoothstep(25.,35.,d))*step(wp.y,-.6)*(.3+.5*light);}`,
    fragmentShader: `uniform vec3 bands;varying float vA;void main(){float a=smoothstep(.5,0.,length(gl_PointCoord-.5))*vA*(1.+.9*bands.z);gl_FragColor=vec4(vec3(.45,.58,.56)*a,a);}`,   // the high band lifts the marine snow (3 Dec)
  });
  const snow = new THREE.Points(sg, snowMat); snow.frustumCulled = false; snow.renderOrder = 13; scene.add(snow);

  // Fish (Norskehavet l.540-552, geometry and tail beat unchanged; light level added).
  const FN = LOW ? 70 : 150;
  // 3 Dec: generic background fish (illustrative, not a documented species): the small silver schooling fish of src/fish.js, lit like everything else
  const fishMat = fishMaterial('pelagic', U.time), fishGeo = fishGeometry('pelagic');
  const fish = new THREE.InstancedMesh(fishGeo, fishMat, FN); fish.frustumCulled = false; under.add(fish);
  // schools: centre, orbit radius, depth wobble, speed
  const SCHOOLS = [
    { c: V(18, -24, 14), r: 30, h: 8, s: .06, n: .3 }, { c: V(-40, -34, 10), r: 22, h: 6, s: -.05, n: .25 },
    { c: V(36, -44, 24), r: 14, h: 4, s: .09, n: .25 }, { c: V(122, -40, 40), r: 18, h: 6, s: -.07, n: .2 },
  ];
  const fishOff = Array.from({ length: FN }, (_, i) => ({ s: i % SCHOOLS.length, a: rnd(0, TAU), r: rnd(.4, 1), y: rnd(-1, 1), k: rnd(.8, 1.2), p: rnd(0, TAU) }));
  const dummy = new THREE.Object3D(), pa = new THREE.Vector3(), pb = new THREE.Vector3();
  const fishPos = (f, t, out) => {
    const S = SCHOOLS[f.s], ang = f.a + t * S.s * f.k;
    out.set(S.c.x + Math.cos(ang) * S.r * f.r + Math.sin(t * .31 + f.p) * 2, S.c.y + f.y * S.h + Math.sin(t * .2 + f.p) * 1.5, S.c.z + Math.sin(ang) * S.r * f.r * .8 + Math.cos(t * .27 + f.p) * 2);
    return out;
  };

  const FISH_BASE = Math.round(FN * .55);
  function update(camera, t) {
    const cp = camera.position;
    U.camPos.value.copy(cp);
    for (const m of [seaIn, seaOut]) m.position.set(Math.round(cp.x / SEA_STEP) * SEA_STEP, 0, Math.round(cp.z / SEA_STEP) * SEA_STEP);
    sky.position.copy(cp);
    const inMicro = U.micro.value > .5 || U.room.value > .5;   // the micro world and the museum rooms are separate stages
    sky.visible = U.uw.value < .995 && !inMicro;           // under water the horizon is the water's own fog colour (the dome has faded into it by then)
    seaIn.visible = seaOut.visible = !inMicro;
    under.visible = !inMicro && (U.uw.value > .02 || cp.y < 3);
    snow.visible = U.uw.value > .02 && !inMicro;
    fish.visible = !inMicro;
    if (!under.visible) return;
    fish.count = Math.round(FISH_BASE + (FN - FISH_BASE) * U.eco.value);
    for (let i = 0; i < fish.count; i++) {
      const f = fishOff[i]; fishPos(f, t, pa); fishPos(f, t + .4, pb);
      dummy.position.copy(pa); dummy.lookAt(pb); dummy.scale.setScalar(.42 * f.k); dummy.updateMatrix(); fish.setMatrixAt(i, dummy.matrix);
    }
    fish.instanceMatrix.needsUpdate = true;
    for (const r of rays) r.visible = U.rayK.value > .003;
  }
  return { sky, seaMat, seabedMat, fishMat, fishGeo, under, update, schools: SCHOOLS };
}
