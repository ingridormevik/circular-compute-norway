// Uniforms and switches shared by every material. No DOM access here, so builders can run under Node for tests.
import * as THREE from 'three';

export const LOW = typeof location !== 'undefined' && new URLSearchParams(location.search).get('q') === 'low';

// Same shared-uniform idea as Norskehavet's `U` (index.html l.181), with the sky/sun/underwater state this piece needs.
export const U = {
  time: { value: 0 },
  audio: { value: 0 },
  bands: { value: new THREE.Vector3(0, 0, 0) }, // low, mid, high smoothed audio bands (0..1)
  glitch: { value: 0 },                         // intentional transition glitch (0 at rest)
  fogC: { value: new THREE.Color(.3, .35, .37) },
  fogD: { value: .0013 },
  sunDir: { value: new THREE.Vector3(.3, .5, -.8).normalize() },
  sunCol: { value: new THREE.Color(1, .9, .8) },
  skyTop: { value: new THREE.Color(.16, .25, .36) },
  skyHor: { value: new THREE.Color(.56, .62, .64) },
  seaBody: { value: new THREE.Color(.02, .09, .11) },
  uw: { value: 0 },        // 0 above the surface, 1 fully under it
  light: { value: 1 },     // daylight factor 0..1
  lampI: { value: 0 },
  lampP: { value: new THREE.Vector3() },     // where the drone lamp is (on the frame above and behind the lens; env.js)     // the drone lamp's intensity (env.js, = core.lamp.intensity): custom shaders light with the same lamp as the standard materials
  rayK: { value: 0 },      // strength of the sun shafts under the surface
  heat: { value: 0 },      // heat view 0..1 (the existing "Varme" button)
  algo: { value: 0 },      // Algorithm mode 0..1
  eco: { value: 0 },       // Ecology mode 0..1
  micro: { value: 0 },     // 1 inside the microscopic environment
  room: { value: 0 },      // 1 inside a museum room (a separate stage with gallery light)
  camPos: { value: new THREE.Vector3() },
  uWTop: { value: 0 },     // 0..1: how much of the sea surface is drawn as seen from above (the cross-fade at the waterline), eased over time by env.js
  calm: { value: 1 },      // 1 = full swell around the camera; falls to 0 as the camera reaches the surface, so the surface stops moving across it (see env.js)
  sea: { value: 1 },       // the sea state: 1 = the North Sea swell of the journey; the sheltered fjord and harbour rooms ask for less (env.sea), eased by env.js
};
export const PX = { value: 800 }; // pixel scale for point sprites (set from the camera fov)

// Sky function (GLSL) used by the sky dome and the sea reflection.
export const SKY_FN = `uniform vec3 skyTop,skyHor,sunCol,sunDir;
vec3 skyCol(vec3 d){float y=clamp(d.y,-1.,1.);
  vec3 c=mix(skyHor,skyTop,pow(smoothstep(-.02,.75,y),.6));
  float s=max(dot(d,normalize(sunDir)),0.);
  c+=sunCol*(pow(s,400.)*6.+pow(s,24.)*.35+pow(s,4.)*.08);     // the big soft sun of the first stills, restored
  return c;}`;

// Seabed level (Norskehavet l.465-466 `seabedHeight`; FLOOR is shallower here so a jacket and the dive fit one journey).
export const FLOOR = -52;
export const seabedHeight = (x, z) => FLOOR + Math.sin(x * .08) * 1.2 + Math.cos(z * .07 + x * .03) * 1.4 + Math.sin(x * .4 + z * .3) * .25;
