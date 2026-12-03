// The drone route. `sp` is the chapter-progress number (0 = first chapter centred, 8 = last chapter centred), driven by scroll.
// Concept only from Hagen's cinematic drone (HAGEN_ENGINE.html, droneBlend l.22654-22934): a smooth, damped glide, no collision
// shortcuts; no code was copied. The route here is a hand-keyed Catmull-Rom spline per segment, and the camera never
// passes through the seabed or a platform because every key is placed clear of them.
import * as THREE from 'three';
import { M0 } from './micro.js';
import { V, clamp, lerp, vn3 } from './util.js';

class Track {
  constructor(keys) {
    this.keys = keys;
    this.pos = new THREE.CatmullRomCurve3(keys.map(k => k.pos), false, 'centripetal');
    this.look = new THREE.CatmullRomCurve3(keys.map(k => k.look), false, 'centripetal');
  }
  at(sp, out) {
    const K = this.keys, n = K.length; let k = 0;
    while (k < n - 2 && sp >= K[k + 1].sp) k++;
    const a = K[k], b = K[k + 1], t = clamp((sp - a.sp) / (b.sp - a.sp), 0, 1), u = (k + t) / (n - 1);
    this.pos.getPoint(u, out.pos); this.look.getPoint(u, out.look); out.fov = lerp(a.fov, b.fov, t);
  }
}
const K = (sp, pos, look, fov = 40) => ({ sp, pos: V(...pos), look: V(...look), fov });
const KM = (sp, pos, look, fov = 50) => ({ sp, pos: V(M0.x + pos[0], M0.y + pos[1], M0.z + pos[2]), look: V(M0.x + look[0], M0.y + look[1], M0.z + look[2]), fov });

export const CUT_IN = 5.72, CUT_OUT = 6.10;

export function buildCamera(P) {
  const N = P.NODE, CP = P.CP, pipeKeys = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14, p = P.supplyCurve.getPointAt(Math.min(.995, u)), q = P.supplyCurve.getPointAt(Math.min(1, u + .05));
    pipeKeys.push({ sp: 3.78 + u * .72, pos: p, look: q.clone().lerp(p, i === 14 ? 0 : 0), fov: 62 });
  }
  pipeKeys[0].pos = pipeKeys[0].pos.clone();
  const air = [
    K(0.0, [-230, 52, 300], [-5, 26, 0], 40),
    K(0.5, [-150, 38, 190], [0, 28, 0], 38),
    K(0.9, [-80, 30, 120], [0, 26, -10], 38),
    K(1.0, [22, 26, 75], [-5, 22, -420], 40),
    K(1.5, [10, 30, 35], [-30, 26, -200], 40),
    K(2.0, [62, 34, 58], [0, 34, -4], 40),
    K(2.5, [70, 66, -10], [0, 48, -2], 42),
    K(2.75, [40, 8, 40], [0, -2, 0], 44),
    K(2.9, [30, -3, 34], [4, -14, 0], 46),
    K(3.0, [26, -12, 30], [8, -26, 10], 46),
    K(3.25, [44, -26, 40], [CP.x, -44, CP.z], 46),
    // 3 Dec, the heat exchanger close-up: a side view at slot height (the plate pack seen through the slots, both loop pipes, the seawater passing
    // through), then closer, turning toward the outlet where the supply pipe begins. The pipe entry (3.74) is unchanged.
    K(3.5, [CP.x - 2, CP.y + 3, CP.z + 13], [CP.x - 1.5, CP.y + .4, CP.z], 46),
    K(3.64, [CP.x + 5, CP.y + 1.6, CP.z + 9], [CP.x + 8.5, CP.y + .8, CP.z + 1], 48),
    K(3.74, [CP.x + 6.5, CP.y + .5, CP.z + 4], [CP.x + 12, CP.y + .8, CP.z], 52),
    ...pipeKeys,
    K(4.5, [N.x - 2, N.y, N.z], [N.x + 9, N.y + 4, N.z + 8], 62),
    K(4.7, [N.x + 14, N.y + 6, N.z + 14], [N.x, N.y, N.z], 52),
    K(5.0, [90, -30, 45], [40, -40, 20], 46),
    K(5.25, [CP.x + 16, -28, CP.z + 22], [CP.x - 6, -36, CP.z - 4], 46),
    K(5.45, [24, -30, 20], [12.7, -30, 10.2], 46),
    K(5.65, [16, -29, 13.5], [12.9, -29.5, 10.3], 44),
  ];
  const micro = [
    KM(CUT_IN, [-30, 6, 40], [0, 10, 0], 50),
    KM(5.85, [-14, 4, 22], [0, 8, 0], 52),
    KM(5.95, [-6, 3, 10], [6, 5, -4], 54),
    KM(CUT_OUT - .02, [4, 2.5, 0], [14, 6, -14], 56),
  ];
  const back = [
    K(CUT_OUT + .05, [34, -30, 20], [12, -30, 10], 44),
    K(6.5, [48, -14, 36], [4, -18, 6], 44),
    K(7.0, [54, -4, 40], [0, 6, 0], 44),
    K(7.2, [58, 6, 46], [0, 24, 0], 42),
    K(7.5, [90, 22, 80], [0, 26, 0], 40),
    K(8.0, [110, 48, 100], [0, 34, 0], 38),
    K(8.6, [130, 70, 120], [0, 36, 0], 38),
  ];
  const T = [new Track(air), new Track(micro), new Track(back)];
  const tmp = { pos: V(), look: V(), fov: 40 }, prevYaw = { v: 0 };

  // The pose at sp without touching a camera (the continuous journey in reel.js mixes it with the rooms' poses): out.pos, out.look, out.fov.
  // Returns { micro: 0|1, flash: 0..1 (1 = black at a cut) }.
  function sample(sp, t, out) {
    const seg = sp < CUT_IN ? 0 : sp < CUT_OUT ? 1 : 2;
    T[seg].at(sp, tmp);
    // drone breathing: slow, small, never constant
    const amp = seg === 1 ? .12 : .5;
    const nx = (vn3(t * .11, 1.3, 0) - .5) * amp, ny = (vn3(t * .13, 5.1, 0) - .5) * amp * .7, nz = (vn3(t * .09, 9.7, 0) - .5) * amp;
    out.pos.set(tmp.pos.x + nx, tmp.pos.y + ny, tmp.pos.z + nz);
    out.look.set(tmp.look.x + nx * .3, tmp.look.y + ny * .3, tmp.look.z + nz * .3);
    out.fov = tmp.fov;
    const flash = Math.max(1 - Math.abs(sp - CUT_IN) / .06, 1 - Math.abs(sp - CUT_OUT) / .06, 0);
    return { micro: seg === 1 ? 1 : 0, flash: clamp(flash, 0, 1) };
  }
  const tmpS = { pos: V(), look: V(), fov: 40 };
  // Fills camera, returns { micro: 0|1, flash: 0..1 (1 = black at a cut) }
  function apply(camera, sp, t, dt) {
    const seg = sp < CUT_IN ? 0 : sp < CUT_OUT ? 1 : 2;
    sample(sp, t, tmpS);
    camera.position.copy(tmpS.pos);
    camera.lookAt(tmpS.look);
    const yaw = Math.atan2(tmpS.look.x - tmpS.pos.x, tmpS.look.z - tmpS.pos.z);
    let dy = yaw - prevYaw.v; if (dy > Math.PI) dy -= Math.PI * 2; if (dy < -Math.PI) dy += Math.PI * 2;
    prevYaw.v = yaw;
    const bank = clamp(-dy / Math.max(dt, .008) * .05, -.06, .06);
    camera.rotateZ(bank);
    if (Math.abs(camera.fov - tmpS.fov) > .01) { camera.fov += (tmpS.fov - camera.fov) * clamp(dt * 3, 0, 1); camera.updateProjectionMatrix(); }
    const flash = Math.max(1 - Math.abs(sp - CUT_IN) / .06, 1 - Math.abs(sp - CUT_OUT) / .06, 0);
    return { micro: seg === 1 ? 1 : 0, flash: clamp(flash, 0, 1) };
  }
  return { apply, sample };
}
