// The museum rooms: a layer of zoom-in exhibits reached from the pitch chapters. A room is a separate stage far from the garden
// of platforms, entered with a short cut to black. Scrolling inside a room walks through it; Esc or the back button returns.
import * as THREE from 'three';
import { clamp } from './util.js';
import { U } from './shared.js';
import { monotoneMap, mapAt } from './monotone_map.js';
import { buildRoom06 } from './room06.js';
import { buildRoom10 } from './room10.js';
import { LAND_ROOMS, show as showLand } from './rooms_land.js';
import { HYDRO_ROOMS } from './rooms_hydro.js';
import { FUTURE_ROOMS, buildRoom12 } from './rooms_future.js';
import { buildRoom11 } from './room11.js';
import { buildRoom05 } from './room05.js';
import { buildConstruction } from './construction.js';
import { STATUS, ROOMS, CLAIMS } from './knowledge.js';
import { ROOM_SUBS } from './subtitles.js';
import { inText } from './references.js';

export const CRIT = [
  ['Teknikk og konstruksjon', ['OPR', 'Heerema oppgir fjerning og transport til Stord'], ['REG', 'Unntaket gjelder bare fot, uten toppside'], ['UAV', 'Ingen presedens funnet']],
  ['Rensing av kjemikalier', ['UAV', 'Ikke undersøkt'], ['UAV', 'Ikke undersøkt'], ['UAV', 'Ikke undersøkt']],
  ['Sikkerhet', ['UAV', 'Ikke undersøkt'], ['UAV', 'Ikke undersøkt'], ['UAV', 'Ikke undersøkt']],
  ['Marint miljø', ['FOR', 'Fjerning kan ta bort etablert hardbunnsliv (liten konstruksjon)'], ['FOR', 'Kolonisering dokumentert; svamper manglet (liten konstruksjon)'], ['UAV', 'Virkning av kjøling, varme og støy er ikke dokumentert']],
  ['Ressurser og energi', ['OPR', 'Operatøren oppgir gjenvinning i hovedsak til stål'], ['UAV', 'Ikke undersøkt'], ['UAV', 'Ikke undersøkt']],
  ['Økonomi', ['UAV', 'Ikke undersøkt'], ['UAV', 'Ikke undersøkt'], ['SPE', 'Preprint uten kostnadsmodell']],
  ['Livsløp (LCA)', ['FOR', 'Én plattform: størst gjenvinningsfordel'], ['FOR', 'Én plattform: mindre gjenvinningsfordel enn full fjerning'], ['UAV', 'Ingen studie funnet']],
  ['Kumulative virkninger', ['UAV', 'Ikke undersøkt'], ['UAV', 'Ikke undersøkt'], ['UAV', 'Ikke undersøkt']],
  ['Overvåking', ['UAV', 'Ikke vurdert'], ['REG', 'Annex 2 punkt 11: omfanget av overvåking skal vurderes'], ['SPE', 'Foreslått, ikke utredet']],
];

export const chip = k => `<span class="st st-${k}" title="${STATUS[k].note}">${STATUS[k].label}</span>`;
export const claimHtml = c => `<article class="cl" id="cl-${c.id}" tabindex="-1"><div class="cl-h">${chip(c.status)}<span class="lv lv-${c.src.level === 'primær' ? 'p' : 's'}">${c.src.level === 'primær' ? 'Primærkilde lest' : 'Bare sammendrag'}</span></div><p>${c.text}</p>${c.caveat ? `<p class="cv">${c.caveat}</p>` : ''}<a href="${c.src.url}" target="_blank" rel="noopener noreferrer">${c.src.label}</a>${c.ref ? ` <a href="#ref-${c.ref}" data-ref="${c.ref}">${inText(c.ref)}</a>` : ''}${c.lead ? ` <a href="#ld-${c.lead}" data-lead="${c.lead}">forskningsspor, ikke åpnet</a>` : ''}<div class="vz">Vises som: ${c.visual}</div></article>`;

// The comparison table of room 06, also shown in Archive. Exported so Archive builds it without the room open.
export function compareHtml() {
  return `<table><thead><tr><th>Kriterium (OSPAR Annex 2, metodisk inspirasjon)</th><th>A · Demontering</th><th>B · Etterlatelse</th><th>C · Omdisponering</th></tr></thead><tbody>${CRIT.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(c => `<td>${chip(c[0])}<span>${c[1]}</span></td>`).join('')}</tr>`).join('')}</tbody></table><p class="cv">Ingen poeng og ingen rangering. Annex 2 er ikke et krav ved omdisponering. Et felt uten kilde står som uavklart, ikke som svakt.</p>`;
}

export function createRooms(scene, core, P, sea) {
  // Rooms 06 and 10 are built at start. The others are built when first asked for (a room that is not marked built in knowledge.js is reachable only for tests and stills),
  // so unseen rooms cost nothing at start-up.
  const FACTORIES = { 13: () => buildConstruction(scene, P), 12: () => buildRoom12(scene, sea), 6: () => buildRoom06(scene, P, sea), 10: () => buildRoom10(scene, sea), 11: () => buildRoom11(scene), 5: () => buildRoom05(scene), ...Object.fromEntries(Object.entries({ ...LAND_ROOMS, ...HYDRO_ROOMS, ...FUTURE_ROOMS }).map(([id, f]) => [id, () => f(scene)])) };
  const EAGER = typeof location !== 'undefined' && new URLSearchParams(location.search).has('manual') ? [] : [6, 10], mods = {}, tracks = {};
  function ensure(id) {
    if (mods[id]) return mods[id];
    const make = FACTORIES[id]; if (!make) return null;
    const m = mods[id] = make();
    tracks[id] = { keys: m.keys, pos: new THREE.CatmullRomCurve3(m.keys.map(k => k.pos.clone().add(m.origin)), false, 'centripetal'), look: new THREE.CatmullRomCurve3(m.keys.map(k => k.look.clone().add(m.origin)), false, 'centripetal'), timeMap: null, fovMap: null };
    // Centripetal segments have unequal physical speeds even at equal curve parameters. Use distance along the same curve; preserve every key pose.
    // Codex (4-5 Dec) did this for rooms 5 and 7; portfolio pass (5 Dec): every room with a moving camera, so no room jolts at its keys.
    // A camera that does not move (total length ~0) or keys out of order keep the old mapping.
    { const tr = tracks[id], steps = 512, times = m.keys.map(k => k.sp);
      if (m.keys.length > 2 && times.every((t, i) => !i || t > times[i - 1])) {
        tr.pos.arcLengthDivisions = (m.keys.length - 1) * steps;
        const lengths = tr.pos.getLengths(), L = lengths.at(-1);
        if (L > 1e-3) { tr.timeMap = monotoneMap(times, m.keys.map((_, i) => lengths[i * steps] / L)); tr.fovMap = monotoneMap(times, m.keys.map(k => k.fov)); }
      } }
    return m;
  }
  EAGER.forEach(ensure);
  const hideRoom = id => { const m = mods[id]; if (!m) return; m.group.visible = false; if (m.leave) m.leave(); };
  const S = { id: null, rp: 0, rpT: 0, fade: 0, phase: 'idle', pending: null, key: '' };
  const el = id => document.getElementById(id);
  const root = el('room'), scrub = el('roomScrub'), back = el('roomBack');
  // Archive or the menu on top of a room: the room must not take the wheel, the touch or the keys from it, and Esc closes them first.
  const overlay = () => document.body.dataset.mode === 'archive' || el('menu').classList.contains('open');
  const inPanel = t => !!(t && t.closest && t.closest('#archive,#menu'));

  function open(id) { if (!FACTORIES[id] || S.phase !== 'idle' || id === S.id) return; ensure(id); S.pending = id; S.phase = 'out'; }
  function close() { if (S.id === null || S.phase !== 'idle') return; S.pending = null; S.phase = 'out'; }
  addEventListener('openroom', e => open(e.detail));
  back.onclick = close;
  // previous / next room in the chronology: a built room opens, an unbuilt one says so
  const step = d => { const to = ROOMS.find(r => r.id === S.id + d); if (!to) return; if (to.built) open(to.id); else dispatchEvent(new CustomEvent('toast', { detail: `Rom ${String(to.id).padStart(2, '0')} · ${to.title} er ikke bygget ennå` })); };
  el('roomPrev').onclick = () => step(-1); el('roomNext').onclick = () => step(1);
  addEventListener('keydown', e => {
    if (S.id === null) return;
    if (e.key === 'Escape') { if (!overlay()) close(); return; }
    if (overlay() || e.ctrlKey || e.metaKey || e.altKey) return;
    const onControl = !!(e.target && e.target.closest && e.target.closest('button,input,a,select,textarea'));   // Space and Enter belong to the focused control
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !onControl)) { S.rpT = clamp(S.rpT + .04, 0, 1); e.preventDefault(); }
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') { S.rpT = clamp(S.rpT - .04, 0, 1); e.preventDefault(); }
  });
  addEventListener('wheel', e => { if (S.id === null || inPanel(e.target)) return; S.rpT = clamp(S.rpT + e.deltaY * .0004, 0, 1); e.preventDefault(); }, { passive: false });
  let ty = null;
  addEventListener('touchstart', e => { ty = S.id !== null && !inPanel(e.target) ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('touchmove', e => { if (S.id === null || ty === null) return; const y = e.touches[0].clientY; S.rpT = clamp(S.rpT + (ty - y) * .002, 0, 1); ty = y; e.preventDefault(); }, { passive: false });
  scrub.oninput = () => { S.rpT = +scrub.value / 1000; };

  // The room's words are shown by the interface as a subtitle (event `roomtext`), its claims and the comparison table are in Archive.
  function refresh(info, id) {
    const key = id + '|' + info.title + '|' + (info.compare ? 1 : 0);
    if (key === S.key) return; S.key = key;
    const sub = ROOM_SUBS[info.title];
    dispatchEvent(new CustomEvent('roomtext', { detail: { id, title: info.title, lines: sub ? sub.lines : [info.text], claims: info.claims, compare: !!info.compare } }));
  }

  function update(dt, t) {
    if (S.phase === 'out') {
      S.fade += dt / .35;
      if (S.fade >= 1) {
        S.fade = 1;
        if (S.id !== null) hideRoom(S.id);
        S.id = S.pending; S.rp = S.rpT = 0; S.key = ''; scrub.value = 0;
        if (S.id !== null) { mods[S.id].group.visible = true; root.hidden = false; document.body.classList.add('inroom'); const m = ROOMS.find(r => r.id === S.id); el('roomName').textContent = `Rom ${String(S.id).padStart(2, '0')} av 12 · ${m.title}`; el('roomPrev').disabled = S.id <= 1; el('roomNext').disabled = S.id >= 12; }
        else { root.hidden = true; document.body.classList.remove('inroom'); }
        dispatchEvent(new CustomEvent('roomstate', { detail: S.id }));
        S.phase = 'in';
      }
    } else if (S.phase === 'in') { S.fade -= dt / .45; if (S.fade <= 0) { S.fade = 0; S.phase = 'idle'; } }
    if (S.id === null) return;
    S.rp += (S.rpT - S.rp) * (1 - Math.exp(-dt * 3));
    mods[S.id].update(t, S.rp);
    refresh(mods[S.id].info(S.rp), S.id);
    scrub.value = Math.round(S.rpT * 1000);
  }
  const tmpP = new THREE.Vector3(), tmpL = new THREE.Vector3();
  function applyCamera(camera, dt) {
    const tr = tracks[S.id], K = tr.keys, n = K.length; let k = 0;
    while (k < n - 2 && S.rp >= K[k + 1].sp) k++;
    const a = K[k], b = K[k + 1], t = clamp((S.rp - a.sp) / (b.sp - a.sp), 0, 1), u = tr.timeMap ? tr.pos.getUtoTmapping(mapAt(tr.timeMap, S.rp)) : (k + t) / (n - 1);
    tr.pos.getPoint(u, tmpP); tr.look.getPoint(u, tmpL);
    camera.position.copy(tmpP); camera.lookAt(tmpL);
    const fov = tr.fovMap ? mapAt(tr.fovMap, S.rp) : a.fov + (b.fov - a.fov) * t; if (Math.abs(camera.fov - fov) > .01) { camera.fov += (fov - camera.fov) * clamp(dt * 3, 0, 1); camera.updateProjectionMatrix(); }
  }
  // For stills and tests: enter a room at once at a given position, without the cut.
  function force(id, rp = 0) {
    if (S.id !== null) hideRoom(S.id);
    if (id !== null) ensure(id);
    S.id = id; S.rp = S.rpT = rp; S.fade = 0; S.phase = 'idle'; S.pending = null; S.key = '';
    U.room.value = id !== null && mods[id].env.isolated ? 1 : 0;
    if (id !== null && mods[id].env.micro) U.micro.value = 1;          // a room inside the micro world starts there at once (stills and tests)
    if (id === null) { root.hidden = true; document.body.classList.remove('inroom'); dispatchEvent(new CustomEvent('roomstate', { detail: null })); return; }
    mods[id].group.visible = true; root.hidden = false; document.body.classList.add('inroom');
    el('roomName').textContent = `Rom ${String(id).padStart(2, '0')} av 12 · ${ROOMS.find(r => r.id === id).title}`;
    dispatchEvent(new CustomEvent('roomstate', { detail: id }));
  }
  // After start-up, rooms that are marked built (and are not built at start) are built and their shaders compiled one by one, so entering them does not stall.
  async function warm(coreRef, camera) {
    for (const r of ROOMS) {
      if (!r.built || !FACTORIES[r.id] || EAGER.includes(r.id)) continue;
      const m = ensure(r.id), was = m.group.visible; m.group.visible = true; m.update(0, 0);
      try { await coreRef.renderer.compileAsync(scene, camera); } catch (e) { console.warn('warm room', r.id, e); }
      m.group.visible = was; if (m.leave) m.leave();
    }
  }
  // ---- driven by the continuous journey (reel.js): no modal room, no own scroll. ----
  // The camera pose of room `id` at rp, without smoothing: fills pos and look, returns the fov.
  function sample(id, rp, pos, look) {
    ensure(id);
    const tr = tracks[id], K = tr.keys, n = K.length; let k = 0;
    while (k < n - 2 && rp >= K[k + 1].sp) k++;
    const a = K[k], b = K[k + 1], t = clamp((rp - a.sp) / (b.sp - a.sp), 0, 1), u = tr.timeMap ? tr.pos.getUtoTmapping(mapAt(tr.timeMap, rp)) : (k + t) / (n - 1);
    tr.pos.getPoint(u, pos); tr.look.getPoint(u, look);
    return tr.fovMap ? mapAt(tr.fovMap, rp) : a.fov + (b.fov - a.fov) * t;
  }
  // Show and animate exactly the rooms in `want` (Map id -> rp); every other built room is hidden and suspended. Leaving rooms are handled
  // first, so a land room that leaves cannot hide the landscape another land room still needs.
  const live = new Set();
  function drive(want, t) {
    for (const id of [...live]) if (!want.has(id)) { hideRoom(+id); live.delete(id); }
    for (const [id, rp] of want) { const m = ensure(id); if (!m) continue; m.group.visible = true; m.update(t, rp); live.add(id); }
    // The mine approach and hall share one physical tunnel. Decide the shared
    // landscape after both updates, so the hall cannot switch it off mid-entry.
    if (want.has(7)) showLand(scene, true);
  }
  const infoOf = (id, rp) => ensure(id).info(rp);
  const dipOf = (id, rp) => { const m = ensure(id); return m.dip ? m.dip(rp) : 0; };
  const envOf = id => ensure(id).env;
  // Build a room (if needed) and compile its shaders in the background, so reaching it does not stall.
  async function prepare(id, coreRef, camera) {
    if (mods[id] && mods[id].__warm) return;
    const m = ensure(id); if (!m) return;
    const was = m.group.visible; m.group.visible = true; m.update(0, 0);
    const p = coreRef.renderer.compileAsync(scene, camera);           // the scene is traversed now; the promise only waits for the driver
    if (!live.has(id)) { m.group.visible = was; if (m.leave) m.leave(); }
    try { await p; } catch (e) { console.warn('prepare room', id, e); }
    m.__warm = true;
  }
  // (the sound getter below says what the room sounds like, for the sound-design phase: levels and source positions; nothing plays yet)
  return { sample, drive, infoOf, dipOf, envOf, prepare, ensure, live, get active() { return S.id !== null; }, get fade() { return Math.max(S.fade, S.id !== null && mods[S.id].dip ? mods[S.id].dip(S.rp) : 0); }, get env() { return S.id !== null ? mods[S.id].env : null; }, get sound() { return S.id !== null && mods[S.id].sound ? mods[S.id].sound(S.rp, U.time.value) : null; }, get id() { return S.id; }, get rp() { return S.rp; }, set rp(v) { S.rp = S.rpT = v; }, open, close, force, update, applyCamera, mods, warm };
}
