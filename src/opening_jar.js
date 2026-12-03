import * as THREE from 'three';
import { seed, rnd } from './util.js';

export function openingJar(scene, camera) {
  const group = new THREE.Group();
  scene.add(group);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xd5e7e3, roughness: .08, metalness: .05, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false });
  const metal = new THREE.MeshStandardMaterial({ color: 0xbfc4c6, metalness: .65, roughness: .27, emissive: 0x485052, emissiveIntensity: .8 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.39, .35, .95, 48, 1, true), glass);
  group.add(body);
  for (const y of [-.48, .48]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(y > 0 ? .39 : .35, .018, 8, 48), glass);
    rim.rotation.x = Math.PI / 2; rim.position.y = y; group.add(rim);
  }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .025, 48), glass);
  base.position.y = -.47; group.add(base);
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, .045, .085, 0, Math.PI * 2, false, 0);
  for (const [y, r] of [[.031, .025], [-.037, .018]]) {
    const hole = new THREE.Path(); hole.absellipse(0, y, r, r * 1.2, 0, Math.PI * 2, true, 0); shape.holes.push(hole);
  }
  const tab = new THREE.ExtrudeGeometry(shape, { depth: .006, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 1, steps: 1, curveSegments: 16 });
  seed(101);
  for (let i = 0; i < 74; i++) {
    const ring = new THREE.Mesh(tab, metal), angle = rnd(0, Math.PI * 2), radius = Math.sqrt(rnd()) * .26;
    ring.position.set(Math.cos(angle) * radius, -.42 + Math.floor(i / 13) * .045, Math.sin(angle) * radius);
    ring.rotation.set(Math.PI / 2 + rnd(-.35, .35), rnd(-.35, .35), angle); group.add(ring);
  }
  const wood = new THREE.Mesh(new THREE.CylinderGeometry(.65, .65, .035, 48), new THREE.MeshStandardMaterial({ color: 0x2a2119, roughness: .88 }));
  wood.position.y = -.51; group.add(wood);
  return function update(info) {
    const p = info?.primary?.key === 'R1' ? info.rp : 1;
    group.visible = p < .47;
    if (!group.visible) return;
    group.position.set(0, -.04, -2.3 - Math.max(0, p - .28) * 13).applyQuaternion(camera.quaternion).add(camera.position);
    group.quaternion.copy(camera.quaternion);
    group.rotateY(-.35 + p * .9);
    group.scale.setScalar(1 - Math.max(0, p - .36) * 6);
  };
}
