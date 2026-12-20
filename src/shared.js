import * as THREE from 'three';

export const LOW = typeof location !== 'undefined' && new URLSearchParams(location.search).get('q') === 'low';

export const U = {
  time: { value: 0 },
  audio: { value: 0 },
  bands: { value: new THREE.Vector3(0, 0, 0) },
  glitch: { value: 0 },
  fogC: { value: new THREE.Color(.3, .35, .37) },
  fogD: { value: .0013 },
  sunDir: { value: new THREE.Vector3(.3, .5, -.8).normalize() },
  sunCol: { value: new THREE.Color(1, .9, .8) },
  skyTop: { value: new THREE.Color(.16, .25, .36) },
  skyHor: { value: new THREE.Color(.56, .62, .64) },
  seaBody: { value: new THREE.Color(.02, .09, .11) },
  uw: { value: 0 },
  light: { value: 1 },
  lampI: { value: 0 },
  lampP: { value: new THREE.Vector3() },
  rayK: { value: 0 },
  heat: { value: 0 },
  algo: { value: 0 },
  eco: { value: 0 },
  micro: { value: 0 },
  room: { value: 0 },
  camPos: { value: new THREE.Vector3() },
  uWTop: { value: 0 },
  calm: { value: 1 },
  sea: { value: 1 },
};
export const PX = { value: 800 };

export const SKY_FN = `uniform vec3 skyTop,skyHor,sunCol,sunDir;
vec3 skyCol(vec3 d){float y=clamp(d.y,-1.,1.);
  vec3 c=mix(skyHor,skyTop,pow(smoothstep(-.02,.75,y),.6));
  float s=max(dot(d,normalize(sunDir)),0.);
  c+=sunCol*(pow(s,400.)*6.+pow(s,24.)*.35+pow(s,4.)*.08);     // the big soft sun of the first stills, restored
  return c;}`;

export const FLOOR = -52;
export const seabedHeight = (x, z) => FLOOR + Math.sin(x * .08) * 1.2 + Math.cos(z * .07 + x * .03) * 1.4 + Math.sin(x * .4 + z * .3) * .25;
