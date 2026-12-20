import * as THREE from 'three';

const N = 4, POOL = [], HOLDERS = Array.from({ length: N }, () => []);
export function initLightPool(scene) {
  for (let i = 0; i < N; i++) { const L = new THREE.PointLight(0xffffff, 0, 20, 1.5); scene.add(L); POOL.push(L); }
}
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
