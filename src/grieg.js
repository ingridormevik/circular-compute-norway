export const GRIEG_URL = 'assets/audio/Grieg_Mountain_King_original.mp3', GRIEG_DURATION = 249.2;
export const GRIEG_CUES = [
  [0, 'R1', 0], [18, 'R1', .6], [30, 'R2', .5], [42, 'R3', .6], [54, 'R4', .5], [66, 'R5', .3], [84, 'R5', .9],
  [100, 'R7', 0], [128, 'R7', .55], [140, 'R7', .85],
  [150, 'R8', .1], [158, 'R8', .4], [164, 'R9', .6],
  [170, 'J0', .3], [177, 'R6', .55], [184, 'R13', .25], [192, 'R13', .6], [198, 'J1', .2], [206, 'J1', .7],
  [211, 'R10', .2], [222, 'R10', .55], [230, 'JM', .5], [236, 'R12', .6], [244, 'J4', .65], [249.2, 'J4', 1],
];
export function griegKeys(segs) {
  return GRIEG_CUES.map(([t, key, u]) => { const s = segs.find(x => x.key === key); if (!s) throw Error('grieg cue: no segment ' + key); return [t, s.g0 + (s.g1 - s.g0) * u]; });
}
export function griegG(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, g0] = keys[i], [t1, g1] = keys[i + 1]; if (t <= t1) { const u = (t - t0) / (t1 - t0); return g0 + (g1 - g0) * u; } }
  return keys[keys.length - 1][1];
}
