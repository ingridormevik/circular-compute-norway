// Reading and display timing only. Original narration and camera poses remain authoritative.
import { activeNarration, readTime } from './narration.js';
import { monotoneMap, mapAt, inverseAt } from './monotone_map.js';
const terminal = text => /[.!?][»”"')]*$/.test(text.trim());
let previous = null, groups = [], byId = new Map();
export function sentenceGroups(cues = activeNarration()) {
  if (cues === previous) return groups;
  previous = cues; groups = []; byId = new Map();
  for (const cue of cues) {
    const prior = groups.at(-1);
    const continuation = prior && !prior.title && !cue.title && prior.key === cue.key && prior.part === cue.part && prior.pi !== undefined && prior.pi === cue.pi && !terminal(prior.lines.join(' '));
    if (continuation) {
      prior.lines = [prior.lines.join(' ') + ' ' + cue.lines.join(' ')];
      prior.sourceIds.push(cue.id); prior.to = cue.to; prior.rest = cue.rest;
      prior.cite = [...new Map([...prior.cite, ...(cue.cite || [])].map(c => [JSON.stringify(c), c])).values()];
      prior.dur = readTime(prior.lines);
    } else {
      groups.push({ ...cue, lines: cue.title ? cue.lines.slice() : [cue.lines.join(' ')], cite: (cue.cite || []).slice(), sourceIds: [cue.id], dur: Math.max(cue.dur || 0, readTime(cue.lines)) });
    }
  }
  for (const group of groups) for (const id of group.sourceIds) byId.set(id, group);
  return groups;
}
export function sentenceCue(cue) {
  if (!cue.narr) return cue;
  sentenceGroups();
  const narr = byId.get(cue.narr.id) || cue.narr;
  return { ...cue, key: 'n:' + narr.id, narr };
}
export function sentenceAt(key, progress) {
  return sentenceGroups().find(c => c.key === key && progress >= c.from && (progress < c.to || (c.to >= 1 && progress <= 1.0001))) || null;
}
// Allocate reading time in the actual visual windows, including pinned research/construction cues.
// The old total-duration budget could be sufficient overall but insufficient inside a short window.
export function readingTimeline(key, baseLength, pace = .17) {
  const cues = sentenceGroups().filter(c => c.key === key);
  const points = [...new Set([0, 1, ...cues.flatMap(c => [Math.max(0,c.from), Math.min(1,c.to)])])].filter(p => p >= 0 && p <= 1).sort((a,b) => a-b);
  const spans = points.slice(1).map((to,i) => ({from:points[i],to,cue:cues.find(c => (points[i]+to)/2 >= c.from && (points[i]+to)/2 < c.to)}));
  const widths = new Map();
  for (const span of spans) if (span.cue) widths.set(span.cue, (widths.get(span.cue)||0) + span.to-span.from);
  let length = 0;
  const intervals = spans.map(({from,to,cue}) => {
    const required = cue ? (cue.dur + .6 + (cue.title ? 1.1 : 0)) * pace * (to-from) / widths.get(cue) : 0;
    const span = Math.max(baseLength * (to-from), required), start = length;
    length += span;
    return {from,to,start,end:length};
  });
  return {length, intervals, curve: monotoneMap([0, ...intervals.map(i => i.end)], [0, ...intervals.map(i => i.to)])};
}
export function progressAt(segment, fraction) {
  const timeline = segment.reading;
  if (!timeline || fraction <= 0 || fraction >= 1) return Math.max(0, Math.min(1,fraction));
  return mapAt(timeline.curve, fraction * timeline.length);
}
export function timelineFraction(segment, progress) {
  const timeline = segment.reading;
  if (!timeline) return progress;
  return inverseAt(timeline.curve, progress) / timeline.length;
}
