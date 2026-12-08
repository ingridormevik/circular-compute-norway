// A fixed pool of point lights (performance, 2 Dec 2026). Three.js counts only the lights of visible objects, and a change in that count makes every
// material compile a new shader on the next frame: the film used to stall the first time it showed a room with lamps (the mill, the power station,
// the road lamps of the kiosks). Now four point lights always exist in the scene, dark until a room borrows one. A room makes a placeholder with
// pooled(slot, ...) in its own group, positions it and sets .intensity as before; sync() copies the visible placeholders onto the pool each frame.
import * as THREE from 'three';

const N = 4, POOL = [], HOLDERS = Array.from({ length: N }, () => []);
export function initLightPool(scene) {
  for (let i = 0; i < N; i++) { const L = new THREE.PointLight(0xffffff, 0, 20, 1.5); scene.add(L); POOL.push(L); }
}
// slot 0-3; the placeholder behaves like a PointLight for the room's own code (position, intensity, color, distance, decay)
export function pooled(slot, color, intensity, distance, decay) {
  const o = new THREE.Object3D(); o.isPooledLight = true; o.slot = slot;
  o.color = new THREE.Color(color); o.intensity = intensity; o.distance = distance; o.decay = decay;
  HOLDERS[slot].push(o); return o;
}
const visibleUp = o => { let attached = false; for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p.isScene) attached = true; } return attached; };
const _p = new THREE.Vector3();
export function syncLightPool() {
  for (let i = 0; i < POOL.length; i++) {
    const L = POOL[i]; let best = null;
    for (const h of HOLDERS[i]) if (h.intensity > 0 && visibleUp(h) && (!best || h.intensity > best.intensity)) best = h;
    if (!best) { L.intensity = 0; continue; }
    best.updateWorldMatrix(true, false); L.position.copy(_p.setFromMatrixPosition(best.matrixWorld));
    L.color.copy(best.color); L.intensity = best.intensity; L.distance = best.distance; L.decay = best.decay;
  }
}
