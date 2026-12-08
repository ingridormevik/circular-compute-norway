// The continuous journey (1 Dec 2026, Ingrid's correction): ONE scroll-driven film through all twelve rooms and the offshore journey, in narrative
// order. Nobody has to open a room or pick a chapter; the menu is only a shortcut. Scrolling back plays the film backwards.
//
// The film is a list of segments. A segment is either a room (its own camera keys, rp 0..1) or a stretch of the offshore journey (the drone
// route, sp). Between two segments the camera FLIES from the last pose of one to the first pose of the next (through waypoints where the
// landscape is in the way), while the light of the one dissolves into the light of the other; where the camera enters a closed world (the
// mountain hall, the micro world) it CUTS through black. Scroll distance is measured in screens (1 = one window height).
//
// Order: the land part tells the existing industry and the existing technology (nature, mill, power station, kiosks, Valsemøllen, the mountain
// data centre, inside the computer, the heat and its second life); the camera then leaves the fjord for the North Sea, where the PROPOSAL is
// told (the platforms, three futures, the compute deck, the heat pipe, the life on the steel, the micro world, the financing, the synthesis).
//
// Lifecycle: only the rooms of the current segment (and of the next one during a transition) are visible and animated; all others are hidden
// and suspended. The offshore set is hidden while the camera is on land and the landscape while it is at sea. The rooms ahead are built and
// their shaders compiled in idle time, before the camera reaches them.
import * as THREE from 'three';
import { clamp, lerp, sstep, V } from './util.js';
import { SEQ, seqAt } from './subtitles.js';
import { NARRATION, activeNarration, routeName } from './narration.js';
import { readingTimeline, progressAt, timelineFraction, sentenceAt } from './narrative_timing.js';

const LANDV = V(1500, 0, -1500);                                   // = rooms_land.js LAND (kept here so the reel does not build the landscape)
const L = (x, y, z) => V(LANDV.x + x, LANDV.y + y, LANDV.z + z);

// env: the chapter look (time of day) of a room segment, overriding the room's own, so the land part runs from dawn to dusk in order.
// seq: the narration sequence (subtitles.js) shown over the room's opening, `seqTo` = up to which rp.  tr: length of the transition INTO the segment.
export const REEL = [
  { key: 'R1', room: 1, len: 5.4, env: .2, world: 'land' },
  { key: 'R2', room: 2, len: 3.0, env: .2, world: 'land', tr: .9, pitchSec: 9 },
  { key: 'R3', room: 3, len: 3.0, env: 2.6, world: 'land', tr: .9, pitchSec: 10 },
  { key: 'R4', room: 4, len: 3.8, env: 7.0, world: 'land', tr: 1.0, pitchSec: 7 },
  { key: 'R5', room: 5, len: 3.8, env: 6.4, world: 'land', tr: 1.1 },     // 3 Dec (Claude, after Codex's Hegreneset reconstruction): warm low afternoon light instead of the North Sea overcast (2.5); geometry unchanged
  { key: 'R7', room: 7, len: 4.4, env: 7.4, world: 'land', tr: 1.1 },
  { key: 'R8', room: 8, len: 3.8, world: 'hall', tr: .55, pitchSec: 12 },
  { key: 'R9', room: 9, len: 4.4, env: 7.8, world: 'land', tr: .55, cut: true },
  { key: 'J0', sp: [0, 1.74], len: 3.8, world: 'sea', tr: 3.0, via: [L(0, 150, 700), L(-80, 170, 1300), V(400, 160, 600)] },
  { key: 'R6', room: 6, len: 4.2, world: 'sea', tr: .9, hold: 1.6 },
  { key: 'R13', room: 13, len: 8.6, world: 'sea', tr: 1.0, hold: 2.0, minSec: 160, pitchSec: 30 },     // the construction needs calm: its subtitles are pinned to the steps
  { key: 'J1', sp: [3.30, 5.70], len: 6.2, world: 'sea', tr: 1.0 },
  { key: 'R10', room: 10, len: 4.0, world: 'sea', tr: 1.0, minSec: 150, pitchSec: 20 },      // her research passage is pinned to the growth, the close-up, the fish and the lift
  { key: 'JM', sp: [5.72, 6.08], len: 1.8, world: 'micro', tr: .5, cut: true, pitchSec: 13 },
  { key: 'R11', room: 11, len: 2.4, world: 'micro', tr: .7, pitchSkip: true },
  { key: 'J3', sp: [6.14, 7.10], len: 3.8, world: 'sea', tr: .5, cut: true },
  { key: 'R12', room: 12, len: 4.6, env: 7.0, world: 'sea', tr: .8 },
  { key: 'J4', sp: [7.10, 8.0], len: 3.4, world: 'sea', tr: .8, minSec: 40, pitchSec: 22 },     // her closing words and the title need room
];const TR = .8;

// Lay the segments end to end: [transition into k][segment k] ...
// a segment is at least as long as its narration needs: reading time (narration.js) at a calm scroll of SCROLL screens per second
const SCROLL = .17;                                                // screens per second of reading: about one screen per six seconds
function needLen(key) {
  const pitch = routeName() === 'pitch', def = REEL.find(s => s.key === key) || {}, minS = (pitch ? def.pitchSec ?? def.minSec : def.minSec) || 0;
  const cues = activeNarration().filter(c => c.key === key); if (!cues.length) return minS * SCROLL;
  // reading time plus the rests, over the stretch of the segment the narration spans
  const span = Math.min(1, Math.max(...cues.map(c => c.to))) - Math.min(...cues.map(c => c.from)), T = cues.reduce((a, c) => a + (c.dur || 4) + (c.rest || 0), 0);
  return Math.max(T / Math.max(.2, span), minS) * SCROLL;
}
export function layout(reel = REEL) {
  let g = 0; const segs = [];
  // the pitch (routeName() 'pitch'): scenes as long as their selected subtitles need (or their montage time), room 11 left out
  const pitch = routeName() === 'pitch';
  reel = reel.filter(s => !(pitch && s.pitchSkip)).map(s => ({ ...s, len: pitch ? Math.max(Math.min(s.len, 2.2), needLen(s.key)) : Math.max(s.len, needLen(s.key)), minSec: pitch ? (s.pitchSec ?? s.minSec) : s.minSec }));
  reel.forEach((s, k) => {
    s.reading = readingTimeline(s.key, s.len);
    s.len = s.reading.length;
    const tr = k === 0 ? 0 : (s.tr ?? TR);
    segs.push({ ...s, k, t0: g, g0: g + tr, g1: g + tr + s.len }); g += tr + s.len;
  });
  return { segs, total: g };
}

const easeIO = u => u * u * (3 - 2 * u);
const _m = new THREE.Matrix4(), _up = V(0, 1, 0);
const quatLook = (pos, look, q) => q.setFromRotationMatrix(_m.lookAt(pos, look, _up));

export function buildReel({ route, rooms, journeyEnv = sp => sp }) {
  const { segs, total } = layout();
  // the journey position while a room plays (it moves the offshore set: the topside, the compute deck): from the end of the journey stretch
  // before the room to the start of the one after it, so the platforms never jump
  segs.forEach((s, k) => {
    if (s.sp) return;
    let a = null, b = null;
    for (let i = k - 1; i >= 0; i--) if (segs[i].sp) { a = segs[i].sp[1]; break; }
    for (let i = k + 1; i < segs.length; i++) if (segs[i].sp) { b = segs[i].sp[0]; break; }
    s.jsp = [a ?? 0, b ?? a ?? 0]; if (a === null) s.jsp = [0, 0];
    if (s.hold != null) s.jsp = [s.hold, s.hold];
  });
  const A = { pos: V(), look: V(), fov: 40 }, B = { pos: V(), look: V(), fov: 40 };
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qT = new THREE.Quaternion(), tmpV = V(), tmpL = V();
  const flights = new Map();                                     // the flight path of each transition, built when first needed

  const segAt = g => { let k = 0; while (k < segs.length - 1 && g >= segs[k + 1].t0) k++; return segs[k]; };
  const roomEnv = s => rooms.envOf(s.room);
  // the pose and state of a segment at its own parameter p (0..1)
  function poseOf(s, p, t, out) {
    if (s.room) {
      const rp = clamp(p, 0, 1); out.fov = rooms.sample(s.room, rp, out.pos, out.look);
      const e = roomEnv(s);
      return { rp, envSp: s.env ?? e.sp, micro: e.micro ? 1 : 0, room: e.isolated ? 1 : 0, sea: e.sea ?? 1, lamp: e.lamp ?? 1, flash: 0, jsp: lerp(s.jsp[0], s.jsp[1], rp) };
    }
    const sp = lerp(s.sp[0], s.sp[1], clamp(p, 0, 1)), r = route.sample(sp, t, out);
    return { sp, envSp: journeyEnv(sp), micro: r.micro, room: 0, sea: 1, lamp: 1, flash: r.flash, jsp: sp };
  }
  function flightOf(s0, s1, t) {
    if (flights.has(s1.k)) return flights.get(s1.k);
    poseOf(s0, 1, 0, A); poseOf(s1, 0, 0, B);
    const d = A.pos.distanceTo(B.pos), fa = V().subVectors(A.look, A.pos).normalize(), fb = V().subVectors(B.look, B.pos).normalize();
    const h = Math.min(d * .12, 12);
    const pts = [A.pos.clone(), A.pos.clone().addScaledVector(fa, h)];
    if (s1.via) pts.push(...s1.via);
    else if (d > 60) pts.push(V().lerpVectors(A.pos, B.pos, .5).add(V(0, Math.min(d * .14, 90), 0)));
    pts.push(B.pos.clone().addScaledVector(fb, -h), B.pos.clone());
    const f = { curve: new THREE.CatmullRomCurve3(pts, false, 'centripetal'), d };
    flights.set(s1.k, f); return f;
  }

  // Everything the frame needs at film position g (screens). Fills cam (pos, quat, fov).
  const cam = { pos: V(), quat: new THREE.Quaternion(), fov: 40 };
  function at(g, t) {
    g = clamp(g, 0, total);
    const s = segAt(g), out = { cam, rooms: new Map(), worlds: new Set([s.world]), seg: s, fade: 0, snap: false };
    if (g >= s.g0 || s.k === 0) {                                  // inside a segment
      const p = progressAt(s, (g - s.g0) / s.len), st = poseOf(s, p, t, A);
      cam.pos.copy(A.pos); quatLook(A.pos, A.look, cam.quat); cam.fov = A.fov;
      if (s.room) { out.rooms.set(s.room, st.rp); out.fade = rooms.dipOf(s.room, st.rp); }
      // Show the hall through the tunnel mouth before crossing the segment boundary.
      if (s.room === 7 && st.rp >= .70) out.rooms.set(8, 0);
      // Room 08 starts inside room 07's approach tunnel, before the hall mouth.
      // Retain that enclosing geometry until the camera is safely inside the hall.
      if (s.room === 8 && st.rp < .16) out.rooms.set(7, 1);
      Object.assign(out, { p, envSp: st.envSp, sp2: null, w2: 0, micro: st.micro, room: st.room, sea: st.sea, lamp: st.lamp, fade: Math.max(out.fade, st.flash), sp: st.sp, rp: st.rp, jsp: st.jsp, primary: s });
      return out;
    }
    // Keep narration inside its matching environment; flights are picture-only.
    out.transition = true;
    // in the transition from the previous segment into s
    const s0 = segs[s.k - 1], u = (g - s.t0) / (s.g0 - s.t0), e = easeIO(u);
    const a = poseOf(s0, 1, t, A), b = poseOf(s, 0, t, B);
    out.worlds.add(s0.world);
    if (s0.room) out.rooms.set(s0.room, 1); if (s.room) out.rooms.set(s.room, 0);
    if (s.cut) {                                                   // through black: hold A, cut at the middle, hold B
      const second = u >= .5, P = second ? B : A;
      cam.pos.copy(P.pos); quatLook(P.pos, P.look, cam.quat); cam.fov = P.fov;
      const st = second ? b : a;
      Object.assign(out, { p: second ? 0 : 1, envSp: st.envSp, sp2: null, w2: 0, micro: st.micro, room: st.room, sea: st.sea, lamp: st.lamp, fade: sstep(.1, .5, u) * (1 - sstep(.5, .9, u)), snap: true, sp: st.sp, rp: st.rp, jsp: st.jsp, primary: second ? s : s0 });
      return out;
    }
    const f = flightOf(s0, s, t);
    f.curve.getPointAt(e, cam.pos);
    // the end poses breathe with the drone; follow them exactly at the ends
    cam.pos.add(tmpV.copy(A.pos).sub(f.curve.points[0]).multiplyScalar(1 - e)).add(tmpL.copy(B.pos).sub(f.curve.points[f.curve.points.length - 1]).multiplyScalar(e));
    quatLook(A.pos, A.look, qA); quatLook(B.pos, B.look, qB);
    cam.quat.slerpQuaternions(qA, qB, e);
    if (f.d > 80) {                                                // on a long flight, look where we are going in the middle
      f.curve.getPointAt(Math.min(1, e + .02), tmpL); tmpL.y = lerp(tmpL.y, cam.pos.y, .6);
      quatLook(cam.pos, tmpL, qT); cam.quat.slerp(qT, sstep(0, .3, u) * (1 - sstep(.7, 1, u)) * Math.min(1, f.d / 300));
    }
    cam.fov = lerp(A.fov, B.fov, e);
    Object.assign(out, { p: e < .5 ? 1 : 0, envSp: a.envSp, sp2: b.envSp, w2: e, micro: e < .5 ? a.micro : b.micro, room: e < .5 ? a.room : b.room, sea: lerp(a.sea, b.sea, e), lamp: lerp(a.lamp, b.lamp, e), fade: 0, sp: e < .5 ? a.sp : b.sp, rp: e < .5 ? a.rp : b.rp, jsp: lerp(a.jsp, b.jsp, e), primary: e < .5 ? s0 : s });
    if(s.room===5 || s0.room===5){
      // These two shores occupy separate sets. Keep flying while the sets change at black.
      const visible=u<.5?s0:s;out.rooms.clear();out.rooms.set(visible.room,u<.5?1:0);
      out.fade=sstep(.35,.50,u)*(1-sstep(.50,.65,u));
    }
    return out;
  }

  // Navigation stops (the arrows and the "Hopp til" list): the start of every segment and every narration sequence.
  const gOfRoom = id => { const s = segs.find(x => x.room === id); return s ? s.g0 + .02 : null; };
  function gOfSeq(id, SEQ) {
    for (const s of segs) if (s.seq) { const i = s.seq.indexOf(id); if (i >= 0) { const from = i === 0 ? 0 : s.seqTo[i - 1]; return s.g0 + timelineFraction(s, from + .02) * s.len; } }
    const q = SEQ.find(x => x.id === id); if (!q) return null;
    // 8 Dec (Ingrid: fix "Hopp til"): a sequence bound to a room (01-05, 08-12) has no journey window; it starts where its room starts
    if (!q.win) return q.room ? gOfRoom(q.room) : null;
    const mid = (q.win[0] + q.win[1]) / 2;
    for (const s of segs) if (s.sp && mid >= s.sp[0] && mid <= s.sp[1]) return s.g0 + timelineFraction(s, (q.win[0] + .02 - s.sp[0]) / (s.sp[1] - s.sp[0])) * s.len;
    // a window between two journey segments: in the film that stretch is a room. P1 "Forslaget" (the steel stays, the deck is rebuilt) is room 13, "Fra oljeplattform til datasenter"
    const GAP_ROOM = { P1: 13 };
    if (GAP_ROOM[id] && gOfRoom(GAP_ROOM[id]) !== null) return gOfRoom(GAP_ROOM[id]);
    let best = null, bd = Infinity;
    for (const s of segs) if (s.sp) { const d = mid < s.sp[0] ? s.sp[0] - mid : mid > s.sp[1] ? mid - s.sp[1] : 0; if (d < bd) { bd = d; best = s; } }
    if (best) return best.g0 + timelineFraction(best, Math.max(0, Math.min(1, (mid - best.sp[0]) / (best.sp[1] - best.sp[0]))) + (mid < best.sp[0] ? .002 : -.002)) * best.len;
    return null;
  }
  // which narration a segment shows at p: a sequence id bound to the room's opening, or null (then the room's own words, or the journey's windows)
  function seqOf(s, p) { if (!s.seq) return null; for (let i = 0; i < s.seq.length; i++) if (p < s.seqTo[i]) return s.seq[i]; return null; }

  // Rooms ahead and behind are built and compiled in idle time, in film order (the next three first).
  const order = segs.filter(s => s.room).map(s => s.room);
  let preparing = false;
  function prepareAround(g, coreRef, camera) {
    if (preparing) return;
    const s = segAt(g), here = segs.indexOf(s);
    const want = [];
    for (let d = 0; d <= 4; d++) for (const k of [here + d, here - d]) { const x = segs[k]; if (x && x.room && !want.includes(x.room)) want.push(x.room); }
    for (const id of order) if (!want.includes(id)) want.push(id);
    const next = want.find(id => !(rooms.mods[id] && rooms.mods[id].__warm));
    if (next === undefined) return;
    preparing = true;
    const go = () => rooms.prepare(next, coreRef, camera).finally(() => { preparing = false; });
    if (typeof requestIdleCallback !== 'undefined') requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 50);
  }

  // the subtitle that belongs to the picture: a room's opening carries a narration sequence, then the room's own words; the journey has its windows
  function cueOf(R, shown = -1) {
    if (R.transition) return { key: '', transitioning: true };
    const s = R.primary, n = sentenceAt(s.key, s.room ? (R.rp ?? 0) : (R.p ?? (s.sp ? (R.sp - s.sp[0]) / (s.sp[1] - s.sp[0]) : 0)));
    if (n) return { key: 'n:' + n.id, narr: n };
    if (NARRATION.some(c => c.key === s.key)) return { key: '' };      // a rest in her narration: picture only, no other words fill it
    if (s.room) {
      const rp = R.rp ?? 0, id = seqOf(s, rp); if (id) return { key: 'seq:' + id, seq: id };
      const inf = rooms.infoOf(s.room, rp); return { key: `room:${s.room}:${inf.title}`, room: s.room, info: inf };
    }
    const i = seqAt(R.sp, shown); return i < 0 ? { key: '' } : { key: 'seq:' + SEQ[i].id, seq: SEQ[i].id };
  }
  return { segs, total, at, segAt, seqOf, cueOf, gOfRoom, gOfSeq, prepareAround, flights };
}
