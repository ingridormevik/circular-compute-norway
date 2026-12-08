// Keep text and scene on the same route cursor. No independent subtitle queue.
import { sentenceAt } from './narrative_timing.js';
export function createReadingProgression(reel) {
  const windows = [];
  for (const segment of reel.segs) for (const interval of segment.reading?.intervals || []) {
    const cue = sentenceAt(segment.key, (interval.from + interval.to) / 2);
    if (!cue) continue;
    const from = segment.g0 + interval.start, to = segment.g0 + interval.end;
    const previous = windows.at(-1);
    if (previous?.id === cue.id && Math.abs(previous.to - from) < 1e-8) previous.to = to;
    else windows.push({ id: cue.id, from, to, milliseconds: (cue.dur + .6 + (cue.title ? 1.1 : 0)) * 1000 });
  }
  let lastNow = null, lastTarget = null, revision = 0, seeking = false, currentWindow = null, remaining = 0;
  function reset() { currentWindow = null; remaining = 0; }
  function advance(current, proposed, target, now, options = {}) {
    const elapsed = lastNow === null ? 0 : Math.max(0, Math.min(250, now - lastNow));
    lastNow = now;
    const newRevision = options.seekRevision || 0;
    // Explicit chapter selection, a reverse gesture, or a large fling is navigation.
    // A single latest target is retained; there is no list of pending cues to drain.
    const navigation = newRevision !== revision || (lastTarget !== null && target < lastTarget - .01) || Math.abs(target - current) > 3;
    revision = newRevision; lastTarget = target;
    if (options.disabled) { reset(); seeking = false; return proposed; }
    if (navigation) { reset(); seeking = true; }
    if (options.active === false) return current;
    if (seeking) {
      if (Math.abs(target-current) > .04) return proposed;
      seeking = false;
    }
    if (proposed < current) { reset(); return proposed; }
    const window = windows.find(w => current >= w.from && current < w.to);
    if (window !== currentWindow) { currentWindow = window; remaining = window?.milliseconds || 0; }
    else remaining = Math.max(0, remaining - elapsed);
    let next = proposed;
    if (window && remaining > 0) {
      // Spread remaining camera travel over remaining reading time. Pausing input
      // leaves the scene where it is while still crediting visible reading time.
      const fraction = Math.min(1, elapsed / Math.max(1, remaining + elapsed));
      next = Math.min(next, current + (window.to-current) * fraction);
    }
    const upcoming = windows.find(w => w.from > current + 1e-9 && w.from < next);
    if (upcoming) {
      // Enter the next cue continuously instead of spending a frame stopped on
      // its boundary. Its full reading budget starts here; no cues are queued.
      next = Math.min(next, upcoming.from + (upcoming.to - upcoming.from) * elapsed / upcoming.milliseconds);
      currentWindow = upcoming; remaining = upcoming.milliseconds;
    }
    return next;
  }
  return { advance, windows };
}
