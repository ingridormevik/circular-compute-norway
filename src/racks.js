// The front door of a server rack, after a real data centre (reference: Front_of_server_racks_at_NERSC.jpg, Derrick Coetzee, CC0, in
// C:\Users\Ingrid\CCN_VISUAL_REFERENCES_2026-12-02): matte black steel with a fine perforation that lets the dark interior show through, a slim
// vertical handle, and only a short column of small status lights (green, now and then blue) near the top. Replaces the earlier panel of
// decorative LED dots (2 Dec, Ingrid: "avoid repetitive decorative LED patterns"). The sound lifts the lights a little (U.audio).
import * as THREE from 'three';
import { U } from './shared.js';

// the raised floor of a data centre (the same reference): light grey 60 cm tiles with dark seams, every other tile of the aisle row perforated
let tileTex = null;
function tileTexture() {
  if (tileTex || typeof document === 'undefined') return tileTex;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.fillStyle = '#c9cbc8'; x.fillRect(0, 0, S, S);
  x.strokeStyle = '#6e706d'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, S - 3, S - 3);
  x.fillStyle = 'rgba(40,42,40,.55)'; for (let i = 14; i < S - 10; i += 9) for (let j = 14; j < S / 2 - 6; j += 9) { x.beginPath(); x.arc(i, j, 2.1, 0, 6.283); x.fill(); }   // the perforated half
  tileTex = new THREE.CanvasTexture(c); tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.colorSpace = THREE.SRGBColorSpace; tileTex.anisotropy = 4; return tileTex;
}
export function floorTileMat(lengthM = 12, widthM = 2.3) {
  const t = tileTexture(), m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .62, metalness: .05, map: t ? t.clone() : null });
  if (m.map) { m.map.needsUpdate = true; m.map.repeat.set(lengthM / .6, widthM / 1.2); }
  return m;
}
// aluminium cable tray
export const trayMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.62, .64, .66), roughness: .38, metalness: .85 });

export const rackDoorMat = new THREE.ShaderMaterial({
  uniforms: { time: U.time, audio: U.audio },
  vertexShader: `varying vec2 vUv;varying float vI;void main(){vUv=uv;vI=float(gl_InstanceID);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float time,audio;varying vec2 vUv;varying float vI;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){
    vec2 uv=vUv;
    // perforated steel: a fine staggered grid of holes over most of the door, a solid frame round it
    vec2 g=uv*vec2(46.,170.);g.x+=step(1.,mod(floor(g.y),2.))*.5;vec2 c=fract(g)-.5;
    float hole=smoothstep(.3,.22,length(c))*step(.06,uv.x)*step(uv.x,.94)*step(.05,uv.y)*step(uv.y,.93);
    vec3 col=vec3(.032,.033,.036)*(1.-hole*.55)+vec3(.01,.012,.014)*hole;
    // a soft sheen down the door, and the vertical handle at the right edge
    col+=vec3(.025)*smoothstep(.0,.6,uv.x)*(1.-smoothstep(.6,1.,uv.x));
    float handle=step(.9,uv.x)*step(uv.x,.93)*step(.42,uv.y)*step(uv.y,.62);col=mix(col,vec3(.12,.12,.13),handle);
    // status lights: a short column near the top left, mostly steady green, one blue, a slow occasional blink
    float lights=0.;vec3 lc=vec3(0.);
    for(int i=0;i<5;i++){float fi=float(i);vec2 p=vec2(.1,.86-fi*.045);float d=length((uv-p)*vec2(1.,3.6));float r=h(vec2(vI,fi));
      float on=step(.2,r)*(r>.93?step(.5,fract(time*.7+r*5.)):1.);float s=smoothstep(.012,.004,d)*on;
      lc+=mix(vec3(.25,1.,.45),vec3(.3,.55,1.),step(.85,r))*s;}
    col+=lc*(1.6+audio*1.2);
    gl_FragColor=vec4(col,1.);}`,
});
