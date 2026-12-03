// The living network (3 Dec, Ingrid: "the matrix should be perceptible as a living network of data, energy and water flows integrated into the
// physical infrastructure. Sound reactivity should be subtle, spatial and meaningful").
// A flow is a thin additive sleeve laid over a real pipe or cable route. Pulses travel along it in metres, so a long header and a short branch
// carry the same rhythm. Four systems, each with its own colour, spacing and speed:
//   cold   seawater-cooled supply, teal, slow, toward the servers
//   warm   the return carrying the heat away, amber, slow, back toward the sea
//   power  electricity, gold, steady
//   data   fibre, pale cyan, short fast pulses
// Sound: the room's own sound (U.audio, the measured loudness of the soundtrack and the room sounds) brightens the pulses and quickens them a
// little, and only near the sound's source (uSrc, falling off over about 25 m): the network answers where the sound is, not everywhere at once.
import * as THREE from 'three';
import { U } from './shared.js';

export const FLOW_SRC = { value: new THREE.Vector3(0, -1e5, 0) };   // world position of the current room's main sound source (set by main.js)
const KIND = {
  cold: { col: [.22, .72, .78], spacing: 6, speed: 1.1, width: .9 },
  warm: { col: [1, .5, .18], spacing: 6, speed: -1.1, width: .9 },
  power: { col: [1, .76, .3], spacing: 3.5, speed: 2.2, width: .6 },
  data: { col: [.62, .92, 1], spacing: 1.6, speed: 6, width: .25 },
  // 3 Dec: material flows (resources moved by industry: the grain over Hegreneset's conveyor bridge), warm ivory, distinct from power's gold
  material: { col: [.92, .8, .56], spacing: 2.6, speed: 1.5, width: .55 },
};
const mats = {};
export function flowMaterial(kind) {
  if (mats[kind]) return mats[kind];
  const k = KIND[kind];
  return mats[kind] = new THREE.ShaderMaterial({
    uniforms: { time: U.time, audio: U.audio, bands: U.bands, fogD: U.fogD, uSrc: FLOW_SRC, uCol: { value: new THREE.Color(...k.col) }, uSpacing: { value: k.spacing }, uSpeed: { value: k.speed }, uWidth: { value: k.width }, uGain: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute float aS;uniform vec3 uSrc;varying float vS,vD,vNear;
      void main(){vS=aS;vec4 w=modelMatrix*vec4(position,1.);vNear=exp(-distance(w.xyz,uSrc)/25.);vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float time,audio,fogD,uSpacing,uSpeed,uWidth,uGain;uniform vec3 uCol,bands;varying float vS,vD,vNear;
      // 3 Dec, the real soundscape's bands (src/soundscape.js), near the sound's source: the mid band moves the pulses faster, the low band makes them
      // pulse deeper and brighter
      void main(){float a=audio*vNear,lo=bands.x*vNear,mi=bands.y*vNear;
        float ph=(vS-time*uSpeed*(1.+.6*mi))/uSpacing;float p=fract(ph)-.5;
        float pulse=exp(-p*p/(uWidth*uWidth/(uSpacing*uSpacing))*2.);           // a soft pulse uWidth metres long
        float i=(.06+.9*pulse)*(1.+1.5*lo+.4*a)*uGain;float fog=exp(-pow(fogD*vD,2.));
        gl_FragColor=vec4(uCol*i*fog,1.);}`,
  });
}
// a sleeve along a polyline (pts: Vector3 list) of radius r; aS = metres from the start
export function flowLine(pts, r, kind) {
  const path = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  const L = path.getLength(), segs = Math.max(8, Math.round(L * 3)), g = new THREE.TubeGeometry(path, segs, r, 6, false);
  const uv = g.attributes.uv, s = new Float32Array(uv.count); for (let i = 0; i < uv.count; i++) s[i] = uv.getX(i) * L;
  g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const m = new THREE.Mesh(g, flowMaterial(kind)); m.renderOrder = 2; return m;
}
// a sleeve along a curve (CatmullRom from hagen tube(), for the risers and hoses)
export function flowCurve(curve, r, kind, segs = 64) {
  const L = curve.getLength(), g = new THREE.TubeGeometry(curve, segs, r, 6, false), uv = g.attributes.uv, s = new Float32Array(uv.count);
  for (let i = 0; i < uv.count; i++) s[i] = uv.getX(i) * L; g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const m = new THREE.Mesh(g, flowMaterial(kind)); m.renderOrder = 2; return m;
}
