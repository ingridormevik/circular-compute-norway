// The orchestral route (3 Dec 2026, Ingrid: «the strongest musical moments should correspond to the strongest visual revelations»).
// A separate, wordless cinematic experience through the same world, driven by the supplied recording of Grieg's «In the Hall of the Mountain
// King» (assets/audio/Grieg_Mountain_King_original.mp3, 249.2 s; provenance.json; the recording itself, not remixed, not retimed).
// The narration routes (pitch, documentary) are not changed. Only the two title cards are shown: «Circular Compute Norway» at the start and
// the slogan «Bygg videre på det vi har. Ikke bygg ned det vi har igjen.» on the final chords.
// Cue points from the measured recording (docs/GRIEG_ANALYSIS.json: loudness per second, onsets, accents):
//   0-60 s    quiet opening theme (-24 to -19 dB): the fjord, the mills, the first cables, the kiosk
//   60-100 s  the theme climbs: Valsemøllen, the old industry
//   100-140 s rising to the first climax (about -12 dB at 140 s): the quarry and the way to the portal; the ENTRANCE into the mountain at 140 s
//   141-162 s the strongest accents: the server hall lights up, the server, the heat
//   177 s     an accent: the offshore platforms revealed
//   184-197 s the accents of the climax: the crane lifts the modules, the cooling loop; at 197 s the descent into the sea
//   210 s     the sudden quiet (-25 dB): the research structure on the seabed, calm
//   222-249 s the final chords: the fish, the micro world, the culmination, the slogan
// Each cue is [time in s, segment key, position inside the segment 0..1]. Between cues the film moves evenly.
export const GRIEG_URL = 'assets/audio/Grieg_Mountain_King_original.mp3', GRIEG_DURATION = 249.2;
export const GRIEG_CUES = [
  [0, 'R1', 0], [18, 'R1', .6], [30, 'R2', .5], [42, 'R3', .6], [54, 'R4', .5], [66, 'R5', .3], [84, 'R5', .9],
  [100, 'R7', 0], [128, 'R7', .55], [140, 'R7', .85],
  [150, 'R8', .1], [158, 'R8', .4], [164, 'R9', .6],
  // 3 Dec: the platforms appear at 170 s and the 177 s accent falls on the OSPAR room (a topside lifted away), so the camera is no longer rushed
  // through that room on the way to the construction (was 3 screens/s between 177 and 184 s)
  [170, 'J0', .3], [177, 'R6', .55], [184, 'R13', .25], [192, 'R13', .6], [198, 'J1', .2], [206, 'J1', .7],
  [211, 'R10', .2], [222, 'R10', .55], [230, 'JM', .5], [236, 'R12', .6], [244, 'J4', .65], [249.2, 'J4', 1],
];
// film position g (screens) for each cue, from the laid-out segments of the full route
export function griegKeys(segs) {
  return GRIEG_CUES.map(([t, key, u]) => { const s = segs.find(x => x.key === key); if (!s) throw Error('grieg cue: no segment ' + key); return [t, s.g0 + (s.g1 - s.g0) * u]; });
}
// g at music time t (linear between cues: the position is continuous, the camera never stops at a cue)
export function griegG(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, g0] = keys[i], [t1, g1] = keys[i + 1]; if (t <= t1) { const u = (t - t0) / (t1 - t0); return g0 + (g1 - g0) * u; } }
  return keys[keys.length - 1][1];
}
