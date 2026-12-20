import * as THREE from 'three';
import { V } from './util.js';
import { M0 } from './micro.js';
import { buildMycelium } from './hagen_mycelium.js';
import { rootBundle } from './hagen_roots.js';

export function buildRoom11(scene) {
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  const K = [
    [0.00, [-14, 8, 16], [0, 10, 0], 54], [0.20, [-16, 4, 6], [0, 6, 0], 56], [0.40, [-8, 3, -12], [6, 5, 0], 56], [0.60, [8, 3, -13], [-2, 6, 2], 56],
    [0.80, [14, 5, 2], [0, 8, 0], 56], [1.00, [6, 12, 16], [0, 14, 0], 54],
  ].map(([sp, p, l, f]) => ({ sp, pos: V(...p), look: V(...l), fov: f }));
  const myc = buildMycelium({ inside: (x, y, z) => Math.hypot(x, z) < (y < 4 ? 30 : 30 - (y - 4) * 1.4) && y > .3 && y < 20, seeds: 9, scale: 320, spread: .02, base: .003, size: .5, fade: .03 });
  myc.position.copy(M0); group.add(myc);
  const rca = rootBundle({ starts: [{ p: V(0, 0, 0), dir: V(.3, .6, -.4) }, { p: V(.3, 0, .2), dir: V(-.4, .5, .3) }], seed: 1111, roots: 5, len: [2, 4], r0: [.03, .06], cables: 6, threads: .8, down: -.02 });
  rca.group.scale.setScalar(1.35); rca.group.position.set(M0.x - 4, M0.y + 1.2, M0.z + 6); group.add(rca.group);
  const update = () => {};
  const info = rp => rp < .55
    ? { title: 'Naturens ingeniørkunst', text: 'Kan biologiske strukturer inspirere fremtidens industrielle materialer? Holdbarhet. Reparasjon. Gjenvinning.', claims: [] }
    : { title: 'Foreslått forskningsområde', text: 'Alger, cellulose, biologiske komposittstrukturer og mycelium kan inngå i separate materialvitenskapelige forskningsprosjekter. Dette er ikke ferdig utviklede løsninger for offshoreinstallasjoner, men potensielle forskningsområder.', claims: [] };
  const sound = () => ({ water: .25, rotation: 0, machinery: 0, electrical: .15, wind: 0, sources: [{ kind: 'mycelium', at: M0 }] });
  return { group, update, sound, info, keys: K, origin: M0, env: { sp: 5.9, isolated: false, micro: true } };
}
