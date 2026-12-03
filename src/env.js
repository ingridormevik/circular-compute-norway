// Renderer, post-processing, lights and the look of each chapter (time of day, water, micro world).
// Pipeline idea from Norskehavet index.html l.176-177 (EffectComposer, bloom, grade pass, OutputPass); the grade itself is rewritten.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { U, PX, LOW } from './shared.js';
import { V, lerp, sstep, clamp } from './util.js';

const C = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const sun = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return V(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };

// One look per chapter (index = data-scene). Linear colours. Natural sea and sky colours; no neon.
const L = (top, hor, az, el, sunCol, sunI, fog, fogD, exposure, bloom) => ({ top: C(...top), hor: C(...hor), dir: sun(az, el), sunCol: C(...sunCol), sunI, fog: C(...fog), fogD, exposure, bloom });
export const LOOKS = [
  /* 0 Nordsjøen: blue hour, low warm sun behind the platform */ L([.045, .07, .11], [.50, .40, .32], 15, 6, [1, .62, .38], 2.0, [.42, .34, .27], .0016, 1.0, .55),
  /* 1 Etterspørselen: night, the shore lights carry the picture */ L([.008, .012, .025], [.07, .075, .09], 15, 3, [.5, .6, .9], .5, [.06, .065, .08], .0022, 1.05, .7),
  // 3 Dec (Ingrid: "the ocean appears too bright and tropical"): North Sea daylight. A high, thin overcast; the sun low (20 degrees) and veiled,
  // a grey-blue sky that is darker overhead, a cold grey haze that swallows the far platforms. Was: clear blue sky, sun at 38 degrees, 2.6.
  /* 2 Plattformene: North Sea overcast */ L([.085, .11, .145], [.40, .44, .46], 25, 20, [.95, .92, .86], 1.7, [.36, .40, .42], .0019, 1.0, .35),
  /* 3 Havet som kjøler */ L([.085, .11, .145], [.40, .44, .46], 25, 20, [.95, .92, .86], 1.7, [.36, .40, .42], .0019, 1.0, .35),
  /* 4 Varmen */ L([.085, .11, .145], [.40, .44, .46], 25, 20, [.95, .92, .86], 1.7, [.36, .40, .42], .0019, 1.0, .35),
  /* 5 Havmiljøet */ L([.085, .11, .145], [.40, .44, .46], 25, 20, [.95, .92, .86], 1.7, [.36, .40, .42], .0019, 1.0, .35),
  /* 6 Loven: the overcast breaking low in the west, a cold light with a little warmth */ L([.09, .115, .16], [.50, .48, .43], 25, 14, [1, .84, .64], 1.9, [.42, .41, .38], .0018, 1.0, .4),
  /* 7 Kairos: dusk */ L([.05, .07, .13], [.78, .46, .24], 15, 2, [1, .5, .25], 1.6, [.66, .39, .20], .0018, 1.05, .6),
  /* 8 Oppfordringen: late dusk */ L([.015, .022, .05], [.34, .20, .13], 15, -1, [.9, .4, .2], .8, [.29, .17, .11], .0022, 1.1, .7),
];

const GRADE = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, uw: { value: 0 }, heat: { value: 0 }, micro: { value: 0 }, fade: { value: 1 }, algo: { value: 0 }, grain: { value: 0 }, glitch: { value: 0 }, uSub: { value: 0 }, uSun: { value: new THREE.Vector2(.5, .5) }, uShaft: { value: 0 } },
  vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float time,uw,heat,micro,fade,algo,grain,glitch,uShaft,uSub;uniform vec2 uSun;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 uv=vUv,d=uv-.5;float r=length(d);float g=glitch;
    if(g>.001){float ft=floor(time*14.);float band=floor(uv.y*38.);if(h(vec2(band,ft))<g*.3)uv.x+=(h(vec2(band,ft+7.))-.5)*.12*g;
      vec2 gs=vec2(26.,15.),bl=floor(uv*gs);if(h(bl+ft*.37)<g*.09)uv=(bl+.5)/gs+(uv-(bl+.5)/gs)*.35;}
    float ca=.0016*r*(1.+micro*2.)+g*.016;
    vec3 c=vec3(texture2D(tDiffuse,uv+d*ca+vec2(g*.005,0.)).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-d*ca-vec2(g*.005,0.)).b);
    if(g>.001){c*=1.-g*.16*step(.5,fract(uv.y*260.));}
    // sun shafts through the haze: the bright parts of the picture smeared toward the sun
    if(uShaft>.001){vec2 dir=(uSun-uv)/18.;vec2 p=uv;float wgt=1.;vec3 sh=vec3(0.);
      for(int i=0;i<18;i++){p+=dir;vec3 s=texture2D(tDiffuse,clamp(p,0.,1.)).rgb;float l=min(max(dot(s,vec3(.3,.5,.2))-1.2,0.),1.6);sh+=s*l*wgt;wgt*=.93;}
      c+=sh*uShaft*vec3(1.,.84,.62)/18.;}
    c=mix(c,c*vec3(.90,1.02,1.05),uw*.5);                 // cool water cast
    c=mix(c,c*vec3(1.07,.96,.86),heat*.28);                // the existing heat view, as a warm cast
    c=mix(c,c*vec3(.82,.92,1.05)+vec3(.0,.004,.008),algo*.6);
    c+=vec3(.007,.009,.009);                              // soft, slightly lifted blacks: the haze she likes
    c*=1.-smoothstep(.2,.78,r)*(.5+.15*micro);            // vignette
    // 3 Dec (subtitle readability, no panel): while a subtitle is on screen, a soft burn low in the frame behind it, as a colourist would grade it
    // adaptive (measured 3 Dec, tools/sub_bg.py: a fixed burn left the sun-glare opening at contrast 1.0): bright pixels behind the text are compressed more than dark ones
    // centred on the page subtitles (22-35 % up) and reaching the film subtitles (11-24 %). The grade runs before tone mapping, so the
    // compression is in proportion to brightness: an HDR sun behind the text is pulled down too, dark water hardly at all
    {float sk=uSub*exp(-(d.x*d.x/.09+(uv.y-.24)*(uv.y-.24)/.018));float lu=dot(c,vec3(.2126,.7152,.0722));c*=(1.-.4*sk)/(1.+sk*6.*lu);}
    c+=(h(uv*vec2(1920.,1080.)+fract(time*7.))-.5)*.026*grain; // film grain: OFF by default (add ?grain=1 to see it). It was on, and it made dark scenes look like sandpaper.
    gl_FragColor=vec4(c*fade,1.);}`,
};

// The scene is drawn into a 4x multisampled half-float buffer. Measured (tools/perf_probe.mjs, 1 Dec 2026): the browser's memory grows by about 190 bytes per pixel
// of canvas, which is the 2 GB Chrome reported on a high-density screen (3840 x 2160 is 8.3 million pixels). So the canvas is capped at a pixel budget; below the
// budget (every normal laptop and desktop window) nothing changes.
export const PIXEL_BUDGET = (typeof location !== 'undefined' && +new URLSearchParams(location.search).get('budget')) || 5.2e6;   // ?budget=1.3e6 lets tools/pr_compare.mjs show what a smaller budget looks like
const prFor = () => Math.min(window.devicePixelRatio || 1, LOW ? 1 : 2, Math.sqrt(PIXEL_BUDGET / Math.max(1, innerWidth * innerHeight)));

export function createCore(canvas) {
  const PR = prFor();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(PR);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.localClippingEnabled = true;       // the museum rooms cut the jacket into bands with clipping planes

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x000000, .001);
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .3, 6000);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x222222, .8);
  const sunLight = new THREE.DirectionalLight(0xffffff, 2);
  const fill = new THREE.DirectionalLight(0x88aabb, .35);
  // The drone's own lamp: only lit under water, so steel and the capsule read at depth (the cheat every underwater film uses).
  const lamp = new THREE.PointLight(0xcfeaff, 0, 80, 1.4);
  scene.add(hemi, sunLight, fill, sunLight.target, lamp);

  // Crisp edges: the whole HDR chain renders into a 4x multisampled target (no more shimmering grating and rails).
  const msaa = new THREE.WebGLRenderTarget(Math.round(innerWidth * PR), Math.round(innerHeight * PR), { type: THREE.HalfFloatType, samples: LOW ? 0 : 4 });
  const composer = new EffectComposer(renderer, msaa);
  // Only renderTarget2 (where RenderPass draws the scene) needs the 4x multisampling and a depth buffer. renderTarget1 only receives full-screen shader output
  // (the grade), so it is a plain target: this halves the multisampled memory and removes a whole depth buffer, with no change to the picture.
  composer.renderTarget1.samples = 0; composer.renderTarget1.depthBuffer = false;
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth * (LOW ? .5 : 1), innerHeight * (LOW ? .5 : 1)), .5, .7, .85);
  composer.addPass(bloom);
  const grade = new ShaderPass(GRADE);
  grade.uniforms.grain.value = typeof location !== 'undefined' && new URLSearchParams(location.search).has('grain') ? 1 : 0;
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  const api = { renderer, scene, camera, composer, bloom, grade, hemi, sunLight, fill, lamp, resize, updatePx, PR };
  function resize() {
    const cap = prFor(); api.PR = cap;                                     // a window dragged larger must not blow the pixel budget
    if (renderer.getPixelRatio() > cap) { renderer.setPixelRatio(cap); composer.setPixelRatio(cap); }
    renderer.setSize(innerWidth, innerHeight, false);
    composer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);

  function updatePx() { PX.value = innerHeight * renderer.getPixelRatio() / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)); }
  updatePx();

  return api;
}

const _a = new THREE.Color(), _b = new THREE.Color(), _w = new THREE.Color();
const WSURF = C(.03, .12, .115), WDEEP = C(.002, .018, .024);     // 3 Dec: North Sea green-grey turbidity (was a clear cyan .04, .26, .30)

// How much of the swell is kept around the camera at height camY (see updateEnv): 0 at the surface, 1 from 2.4 m away. Exported for tools/test_waterline.mjs.
export const calmAt = camY => sstep(.15, 2.4, Math.abs(camY));
// The look of the water (the underwater tint, the sky fading into the water, the cross-fade at the surface) follows the camera's height with a short delay, so a fast
// crossing (a flick of the wheel through the plunge or the ascent, 100 m/s on the route) dissolves over about a quarter of a second instead of changing in one or two frames.
// Resting near the surface is unaffected. Stills and tests (instant) skip the delay. Time constant in seconds:
export const WATER_TAU = .22;
let uwS = 0, wTopS = 1;                     // the page starts high above the water

// The look (sky, sun, fog, exposure, bloom) at a chapter position sp, into `o`. Two looks can be mixed (lookMix): the continuous journey flies from
// the dusk of the land rooms to the dawn of the North Sea, and mixing the two ends avoids passing through every look in between.
const mkLook = () => ({ top: C(0, 0, 0), hor: C(0, 0, 0), sunCol: C(0, 0, 0), dir: V(), sunI: 0, fog: C(0, 0, 0), fogD: 0, exposure: 1, bloom: .5 });
export function lookAt(sp, o = mkLook()) {
  const i = Math.min(7, Math.max(0, Math.floor(sp))), f = sp - i, w = sstep(.25, .95, f);
  const A = LOOKS[i], B = LOOKS[Math.min(8, i + 1)];
  o.top.lerpColors(A.top, B.top, w); o.hor.lerpColors(A.hor, B.hor, w); o.sunCol.lerpColors(A.sunCol, B.sunCol, w); o.dir.lerpVectors(A.dir, B.dir, w).normalize();
  o.sunI = lerp(A.sunI, B.sunI, w); o.fog.lerpColors(A.fog, B.fog, w); o.fogD = lerp(A.fogD, B.fogD, w); o.exposure = lerp(A.exposure, B.exposure, w); o.bloom = lerp(A.bloom, B.bloom, w);
  return o;
}
function lookMix(a, b, w, o) {
  o.top.lerpColors(a.top, b.top, w); o.hor.lerpColors(a.hor, b.hor, w); o.sunCol.lerpColors(a.sunCol, b.sunCol, w); o.dir.lerpVectors(a.dir, b.dir, w).normalize();
  o.sunI = lerp(a.sunI, b.sunI, w); o.fog.lerpColors(a.fog, b.fog, w); o.fogD = lerp(a.fogD, b.fogD, w); o.exposure = lerp(a.exposure, b.exposure, w); o.bloom = lerp(a.bloom, b.bloom, w);
  return o;
}
const _LA = mkLook(), _LB = mkLook(), _LK = mkLook();

// Blend the looks, apply water and micro overrides. Called every frame.
//   o.sp      chapter position of the look (0..8); o.sp2 and o.w2 mix in a second look (0 = only sp)
//   o.camY    camera height (the water), o.micro / o.room targets (eased), o.instant (stills: no easing), o.sea (sea state)
const ROOM_SUN = V(-.45, .6, .65).normalize();
export function updateEnv(core, o) {
  const { sp, camY, micro = 0, dt, room = 0, instant = false, sea = 1, sp2 = null, w2 = 0 } = o;
  const { scene, hemi, sunLight, fill, bloom, renderer } = core;
  const LK = sp2 === null || w2 <= 0 ? lookAt(sp, _LK) : lookMix(lookAt(sp, _LA), lookAt(sp2, _LB), w2, _LK);
  let sunI = LK.sunI;

  U.skyTop.value.copy(LK.top);
  U.skyHor.value.copy(LK.hor);
  U.sunCol.value.copy(LK.sunCol);
  U.sunDir.value.copy(LK.dir);
  if(scene.userData.hegreneset?.visible) U.sunDir.value.set(-.66,.64,-.39).normalize();
  const day = clamp(sunI / 2.6, .12, 1);
  U.light.value = day;
  U.seaBody.value.setRGB(.004 + .012 * day, .011 + .046 * day, .014 + .05 * day);     // 3 Dec: dark slate green-grey (was turquoise up to .024, .112, .136)

  const k = instant ? 1 : 1 - Math.exp(-Math.min(dt, .1) / WATER_TAU);
  uwS += ((1 - sstep(-1.4, .5, camY)) - uwS) * k; wTopS += (sstep(-.5, .5, camY) - wTopS) * k;
  const uw = uwS;
  U.uw.value = uw; U.uWTop.value = wTopS;
  // The swell near the camera is calmed while the camera is within a couple of metres of the surface. The swell is about ±1.9 m, so a camera
  // resting there used to be above and below the real surface in turn, and the whole picture flipped side (up to 11 times in 30 s). With the
  // swell calmed in step with the height (amplitude × 1.94 stays below the height), the camera crosses the surface once, and sea.js cross-fades
  // the two looks over the last half metre. Beyond 2.4 m, and beyond 160 m from the camera, the swell is untouched.
  U.calm.value = calmAt(camY);
  // The sea state (1 = the journey's North Sea). A sheltered fjord or harbour room sets env.sea lower; it only ever scales the swell down, so the
  // waterline rule above still holds. Eased over about a second when a room opens or closes (rooms open behind a fade); stills set it at once.
  U.sea.value += (sea - U.sea.value) * (instant ? 1 : clamp(dt * 1.5, 0, 1));
  const depth = Math.max(0, -camY), dm = 1 - Math.exp(-depth / 40);
  _w.lerpColors(WSURF, WDEEP, dm).multiplyScalar(lerp(.1, 1, day));
  _a.copy(LK.fog);
  U.fogC.value.lerpColors(_a, _w, uw);
  const far=scene.userData.hegreneset?.visible?22000:6000;
  if(core.camera.far!==far){core.camera.far=far;core.camera.updateProjectionMatrix();}
  const harbourFog = scene.userData.hegreneset?.visible ? .21 : 1;
  U.fogD.value = lerp(LK.fogD * harbourFog, lerp(.0145, .0165, dm), uw);     // 3 Dec: a little more particulate (was .0125 to .0145)

  let exposure = LK.exposure, bl = LK.bloom;
  let sunK = (1 - uw) + uw * .55 * Math.exp(-depth * .05);
  let hemiK = lerp(.8, .55, uw);
  const hc = _b.lerpColors(U.skyTop.value, U.skyHor.value, .55);
  hemi.color.lerpColors(hc, _w.clone().multiplyScalar(2.2), uw);
  hemi.groundColor.setRGB(.05, .05, .045);
  U.rayK.value = uw * day * Math.exp(-depth * .035);

  // Micro world: no sun, a dark teal haze (the reference: glowing roots in the dark).
  U.micro.value = o.snap ? micro : U.micro.value + (micro - U.micro.value) * clamp(dt * 3, 0, 1);      // snap: switched at the black of a cut
  const m = U.micro.value;
  if (m > .001) {
    U.fogC.value.lerp(_b.setRGB(.008, .022, .026), m);
    U.fogD.value = lerp(U.fogD.value, .05, m);
    sunK *= 1 - m; hemiK = lerp(hemiK, .22, m);
    bl = lerp(bl, .95, m); exposure = lerp(exposure, 1.15, m);
  }

  // Museum room: gallery light on a near-black ground (Hagen's #0B0D0C), one warm key and a cool fill.
  U.room.value = o.snap ? room : U.room.value + (room - U.room.value) * clamp(dt * 4, 0, 1);
  const rr = U.room.value;
  if (rr > .001) {
    U.fogC.value.lerp(_b.setRGB(.006, .009, .010), rr);
    U.fogD.value = lerp(U.fogD.value, .0035, rr);
    U.sunDir.value.lerp(ROOM_SUN, rr).normalize();
    U.sunCol.value.lerp(_a.setRGB(1, .86, .68), rr);
    U.light.value = lerp(U.light.value, .95, rr);
    U.seaBody.value.lerp(_b.setRGB(.01, .07, .085), rr);
    sunI = lerp(sunI, 3.8, rr); sunK = lerp(sunK, 1, rr); hemiK = lerp(hemiK, 1.0, rr);
    bl = lerp(bl, .5, rr); exposure = lerp(exposure, 1.05, rr);
    hemi.color.lerp(_b.setRGB(.5, .62, .68), rr);
  }
  sunLight.intensity = sunI * sunK;                       // (the flows no longer dim the light: they are part of the one view)
  sunLight.color.copy(U.sunCol.value);
  sunLight.position.copy(U.sunDir.value).multiplyScalar(400);
  hemi.intensity = hemiK * (.35 + .65 * day);
  fill.intensity = lerp(lerp(.35, .1, uw) * (1 - m), 1.1, rr);
  // 3 Dec: the lamp sits on the drone's frame, 0.6 m above and 0.4 m behind the lens, as on an ROV, not in the lens: an animal 0.4 m from the
  // camera was lit as if the lamp touched it and burnt out white whatever its colour (room 10 close-up, 4K stills)
  core.lamp.position.set(0, .6, .4).applyQuaternion(core.camera.quaternion).add(core.camera.position);
  U.lampP.value.copy(core.lamp.position);
  core.lamp.intensity = uw * (1 - m) * 170 * (.35 + .65 * dm) * (o.lamp ?? 1);       // o.lamp: a room close to its subject (room 10, 1-2 m) needs less of the drone lamp
  fill.position.set(-U.sunDir.value.x * 300, 120, -U.sunDir.value.z * 300);
  U.lampI.value = core.lamp.intensity;

  scene.fog.color.copy(U.fogC.value);
  scene.fog.density = U.fogD.value;
  scene.background = scene.background || new THREE.Color();
  scene.background.copy(U.fogC.value);
  renderer.toneMappingExposure = exposure;
  bloom.strength = bl * (1 + .25 * U.bands.value.x);   // the low band: a slow, subtle swell of the atmosphere (3 Dec)
  core.grade.uniforms.uw.value = uw;
  core.grade.uniforms.micro.value = m;
  core.grade.uniforms.heat.value = 0;                      // the heat view and the Algorithm tint are gone from the grade (the shader keeps the inputs)
  core.grade.uniforms.algo.value = 0;
  core.grade.uniforms.time.value = U.time.value;
}
