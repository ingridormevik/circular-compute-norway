// Interface: the scroll/counter logic from havet-som-kjoler.html (the 2D canvas drawing is gone), and since the cinematic revision of 30 Nov 2026 the
// subtitles, the edge-revealed navigation and the Archive (chapters, claims, assumptions, the source audit, the Chicago reference list, the key to the colours).
// On 1 Dec 2026 the menu was cut down at Ingrid's request: one view (no Cinematic/Algorithm/Ecology choice), no Provenance panel, no heat or sound controls.
// src/provenance.js is kept in the repository but is no longer shown; the sea-sound code below has no control until the sound-design phase.
import { U } from './shared.js';
import { ROOMS, CLAIMS, STATUS, DRAFT_ROOMS } from './knowledge.js';
import { chip, claimHtml, compareHtml } from './rooms.js';
import { SEQ, seqAt, activeSeq, ROOM_SUBS } from './subtitles.js';
import { REFS, ASSUMPTIONS, LEADS, chicagoHtml, assumptionHtml, leadHtml, citeButton, refGroups, inText } from './references.js';
import { AUDIT, CLASSES, NOT_CHECKED_WHY } from './audit.js';
import { sourcesHtml, themesNav, technicalHtml } from './archive_editorial.js';
import { NARRATION_ALL, PITCH, LANG } from './narration.js';
// 8 Dec (Ingrid: "the UI is not translated to English"): the interface follows the subtitle language (?lang=en); the Archive's research text stays Norwegian
const EN = LANG === 'en', tr = (nb, en) => EN ? en : nb;
const UI_EN = [
  ['#boot span', 'Loading the sea'], ['#soundBtn', 'Sound off'], ['#menuBtn', 'Menu'], ['#archiveClose', 'Close'], ['#hint', 'Scroll'],
  ['#proto', 'A research communication prototype, not a validated engineering simulation.'], ['#rooms12 .lbl', 'The rooms · from past to future'],
  ['#roomBack', '← Back to the journey'], ['#roomScrubWrap > span', 'Scroll or drag'], ['#lab-dc', 'Heat exchanger · illustration'], ['#lab-fish', 'Possible heat recipient'],
  ['#menu h3:nth-of-type(1)', 'Jump to'], ['#menu h3:nth-of-type(2)', 'Version'], ['#menu h3:nth-of-type(4)', 'Sources'],
  ['#menu .note', 'Keys: A opens Archive, M this menu, N shows the navigation, H hides everything, left and right arrows jump between the sequences, Esc closes. You can also move the pointer to the edge of the screen, or tap the top or bottom of a touch screen.'],
  ['#archive .amast h2', 'Source archive'], ['#sec-refs', 'The sources'], ['#sec-rooms', 'The claims in the rooms'], ['#sec-assume', 'The project assumptions'], ['#sec-compare', 'Comparison, room 06'], ['#sec-seq', 'The narrative'], ['#sec-chapters', 'The chapter texts on the page'], ['#sec-tech', 'Technical research register'], ['#sec-key', 'Key'], ['#sec-audit', 'Source review 30 November 2026'], ['#sec-leads', 'Unopened research leads'], ['#sec-techlog', 'Retrieval log per source'],
];
function translateUI() {
  if (!EN) return;
  document.documentElement.lang = 'en';
  for (const [sel, t] of UI_EN) { const e = document.querySelector(sel); if (e) e.textContent = t; }
  const r = document.querySelectorAll('#routeList button');
  if (r[0]) r[0].innerHTML = 'Pitch<small>about 7 minutes</small>'; if (r[1]) r[1].innerHTML = 'Full documentary<small>about 16.5 minutes</small>';
  const a = document.getElementById('archiveBtn'); if (a) a.innerHTML = 'Archive<small>Texts, sources, assumptions and source review (in Norwegian)</small>';
  const m = document.getElementById('menu'); if (m) m.setAttribute('aria-label', 'Menu');
  const sb = document.getElementById('soundBtn'); if (sb) sb.title = 'Sound (S)';
}
import { sentenceCue } from './narrative_timing.js';

export const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const QS = new URLSearchParams(location.search);
export const S = {
  sp: 0, sceneIdx: 0, sceneMix: 0, side: .5, sideT: .5, seekRevision: 0,
  mode: 'cinematic', clean: false,                          // mode is 'cinematic' or 'archive' (the Archive panel open)
  force: QS.has('sp') ? parseFloat(QS.get('sp')) : null,   // ?sp=3.2 freezes the old journey route at a chapter position (for stills)
  g: 0, gForce: QS.has('g') ? parseFloat(QS.get('g')) : null, // the position in the continuous film, in screens; ?g=12.5 freezes it (stills)
  reelInfo: null,
};
const MANUAL = QS.has('manual');
const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const pad2 = n => String(n).padStart(2, '0');

export function initUI({ reel = null } = {}) {
  translateUI();
  // The continuous film: the page is as long as the film (a spacer after her <main>, which stays in the document for Archive and for browsers
  // without WebGL), and the scroll position in window heights is the film position S.g.
  const REELMODE = !!reel && S.force === null;
  // 8 Dec (Ingrid: "you have to scroll very hard in the beginning"): in the opening (segment R1) one screen of scrolling moves the film twice as far.
  // Reading time is kept by the reading hold (reading_progression.js); only the scroll distance is shorter. The rest of the film is unchanged.
  const R1 = reel && reel.segs.find(x => x.key === 'R1'), G1 = R1 ? R1.g0 + R1.len : 0, K1 = .5;
  const sToG = s => s < G1 * K1 ? s / K1 : s - G1 * K1 + G1, gToS = g => g < G1 ? g * K1 : g - G1 + G1 * K1;
  const goG = g => { if (g === null || g === undefined) return; S.seekRevision++; window.scrollTo({ top: gToS(g) * innerHeight, behavior: 'auto' }); };
  // 8 Dec (Hopp til): a jump sets the scroll position at once; the film then flies there by itself (reading_progression.js lets a navigation
  // through). A smooth page scroll used to drag the film through every sentence in between, each held for its reading time.
  if (REELMODE) { document.body.classList.add('reel'); const sp = $('reel'); if (sp) sp.style.height = ((gToS(reel.total) + 1) * 100) + 'vh'; }
  const sections = [...document.querySelectorAll('main section')];   // only her nine chapters (the Archive panel must never count as a chapter)
  const chapterEl = $('chapter'), prog = $('progress'), hint = $('hint');
  const counted = new WeakSet();
  function countUp(el) {
    if (counted.has(el)) return; counted.add(el);
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), t0 = performance.now(), dur = RM ? 1 : 1600;
    (function step(now) {
      const k = Math.min(1, (now - t0) / dur), v = to * ease(k);
      el.textContent = v.toFixed(dec).replace('.', ',');
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  // Chapter-centre scroll positions -> continuous chapter progress sp (0..8), and back
  let centres = [];
  const measure = () => { centres = sections.map(s => s.offsetTop + s.offsetHeight / 2 - innerHeight / 2); };
  function computeSp(y) {
    if (!centres.length || y <= centres[0]) return 0;
    for (let i = 0; i < centres.length - 1; i++) if (y < centres[i + 1]) return i + (y - centres[i]) / (centres[i + 1] - centres[i]);
    return centres.length - 1;
  }
  function spToScroll(sp) {
    measure();
    const i = Math.max(0, Math.min(centres.length - 2, Math.floor(sp)));
    return centres[i] + (Math.min(sp, centres.length - 1) - i) * (centres[i + 1] - centres[i]);
  }

  // Wayfinding (shown only at the edges): the sequence ("07 / 16 Petroleum") top left, the nine chapter marks on the right edge, the twelve rooms along the bottom.
  const navEls = [...document.querySelectorAll('#nav i')];
  const track = document.querySelector('#rooms12 .track'), toastEl = $('toast');
  let toastT = 0, hereRoom = null, nearChapter = 0, chapterName = 'Nordsjøen';
  const toast = msg => { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2600); };
  addEventListener('toast', e => toast(e.detail));
  const tag = r => !r.built ? ' · kommer' : DRAFT_ROOMS.includes(r.id) ? ' · utkast' : '';   // rooms seen only with ?draft=1 are marked as drafts
  track.innerHTML = ROOMS.map(r => `<button data-room="${r.id}" class="${r.built ? 'built' : 'soon'}" aria-label="Rom ${r.id}: ${r.title}${r.built ? '' : ' (kommer)'}"><i></i>${pad2(r.id)}<span class="tip">${pad2(r.id)} · ${r.title}${tag(r)}</span></button>`).join('');
  const stations = [...track.querySelectorAll('button')];
  stations.forEach(b => b.onclick = () => { const r = ROOMS.find(x => x.id === +b.dataset.room); if (REELMODE) { goG(reel.gOfRoom(r.id)); return; } if (r.built) dispatchEvent(new CustomEvent('openroom', { detail: r.id })); else toast(tr(`Rom ${pad2(r.id)} · ${r.title} er ikke bygget ennå`, `Room ${pad2(r.id)} · ${r.title} is not built yet`)); });
  function markStations() { stations.forEach((b, k) => { const r = ROOMS[k]; b.classList.toggle('here', hereRoom === r.id); b.classList.toggle('near', hereRoom === null && r.chapters.includes(nearChapter)); }); }
  function setChapterLabel(seq) { chapterEl.textContent = seq && seq.n > 0 ? `${pad2(seq.n)} / 16   ${seq.name}` : seq && !seq.title && seq.name ? seq.name : chapterName; }
  function setChapter(i, name) { nearChapter = i; chapterName = name; if (shown < 0) setChapterLabel(null); navEls.forEach((el, k) => { el.classList.toggle('on', k === i); el.title = ''; }); markStations(); }
  function onScroll() {
    if (REELMODE) { const nextG = sToG(scrollY / innerHeight); if (Math.abs(nextG - S.g) > 1.5) S.seekRevision++; S.g = nextG; hint.style.opacity = scrollY > 40 ? 0 : 1; return; }
    if (!centres.length) measure();
    S.sp = S.force !== null ? S.force : computeSp(scrollY);
    prog.style.width = (S.sp / 8 * 100) + '%';
    hint.style.opacity = scrollY > 40 ? 0 : 1;
    S.sideT = .5;   // the camera is always centred: no lateral offset for text any more
    sections.forEach(sec => {
      const r = sec.getBoundingClientRect();
      const card = sec.querySelector('.card');
      if (r.top < innerHeight * .7 && r.bottom > innerHeight * .3) {
        card.classList.add('on');
        card.querySelectorAll('[data-count]').forEach(countUp);
        S.sceneIdx = +sec.dataset.scene;
        setChapter(S.sceneIdx, sec.dataset.ch);
        S.sceneMix = Math.min(1, Math.max(0, (innerHeight * .8 - r.top) / (innerHeight * .9)));
      }
    });
    if (S.force !== null) { const i = Math.max(0, Math.min(8, Math.round(S.force))); S.sceneIdx = i; setChapter(i, sections[i].dataset.ch); sections[i].querySelector('.card').classList.add('on'); }
  }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', () => { measure(); onScroll(); });

  // ---- sea sound: filtered noise with slow swell (as before); the low-pass closes with depth, and the level drives the rays. No control in the menu any more
  // (Ingrid, 1 Dec 2026): this is kept for the sound-design phase, which will decide how and when sound starts. Until then nothing calls it. ----
  // 3 Dec: the sound is the generated soundscape (src/soundscape.js, driven from main.js through the 'soundtoggle' event). It starts on the
  // visitor's first click, key or touch (browsers allow sound only after one), unless the visitor has switched it off; S and «Lyd» switch it.
  let soundOn = false, soundTouched = false;
  const soundBtn = document.getElementById('soundBtn');
  function setSound(v) { soundOn = v; dispatchEvent(new CustomEvent('soundtoggle', { detail: soundOn })); if (soundBtn) { soundBtn.textContent = soundOn ? tr('Lyd på', 'Sound on') : tr('Lyd av', 'Sound off'); soundBtn.setAttribute('aria-pressed', String(soundOn)); } }
  function toggleSound() { soundTouched = true; setSound(!soundOn); }
  if (soundBtn) soundBtn.addEventListener('click', e => { e.stopPropagation(); toggleSound(); });
  const firstGesture = e => { if (e && e.key && e.key.toLowerCase() === 's') return; if (!soundTouched && !soundOn && !MANUAL) setSound(true); removeEventListener('pointerdown', firstGesture); removeEventListener('keydown', firstGesture); removeEventListener('touchstart', firstGesture); };
  addEventListener('pointerdown', firstGesture); addEventListener('keydown', firstGesture); addEventListener('touchstart', firstGesture, { passive: true });

  // ---- the one view, and the Archive on top of it ----
  const archiveEl = $('archive');
  let archiveOpener = null;
  function setMode(m) {
    S.mode = m;
    archiveEl.hidden = m !== 'archive';
    document.body.dataset.mode = m;
  }
  setMode('cinematic');
  // The key to the picture, which used to be the Algorithm and Ecology legends on the screen. Illustration only; the 3–5 °C figure is qualified as in chapter 5.
  const KEY_HTML = `<p class="cv">Flytlinjene og livet i bildet er illustrasjon, ikke en modell. Linjene viser retning, ikke mengde, og ingen tall vises.</p>
    <ul class="key"><li><i style="background:#FFCC6B"></i>Energi</li><li><i style="background:#59D9FF"></i>Vann</li><li><i style="background:#FF8030"></i>Varme</li><li><i style="background:#D1D1C2"></i>Ressurser</li><li><i style="background:#8DB5B2"></i>Marine organismer (ikke artsbestemt)</li><li><i style="background:#D9BD84"></i>Biologiske nettverk</li></ul>
    <p class="cv">Det varme utslippet ved kapselen er illustrasjon uten tall. En upublisert preprint oppgir «typically» 3 til 5 °C over omgivelsene uten måling, modell eller kilde, og kaller utslippet ubetydelig på åpent hav; tallet gjelder ikke dette prosjektets pilot (kapittel 5, revisjonspunkt A18).</p>`;

  // ---- the Archive ----
  // Chapters: the text of each chapter as Ingrid wrote it (cloned, never moved), without her [placeholder] lines. The numbers come from their data attributes.
  function buildChapterSources() {
    return sections.map((sec, i) => {
      const kids = [...sec.querySelector('.card').children].filter(el => !el.classList.contains('yours') && !/^\[[^\]]*\]$/.test(el.textContent.trim()));
      const html = kids.map(el => {
        const c = el.cloneNode(true);
        c.querySelectorAll('[data-count]').forEach(n => { n.textContent = (+n.dataset.count).toFixed(+(n.dataset.dec || 0)).replace('.', ','); });
        c.removeAttribute('id'); c.removeAttribute('style');
        if (c.classList.contains('kicker')) return `<p class="cv">${c.innerHTML}</p>`;
        if (c.classList.contains('big')) return `<p class="cnt">${c.innerHTML}</p>`;
        c.classList.remove('big', 'kicker');
        return c.outerHTML;
      }).join('');
      return `<div class="chap" id="chap-${i}"><h4>Kapittel ${i + 1} · ${esc(sec.dataset.ch)}</h4>${html}</div>`;
    }).join('');
  }
  function sequencesHtml() {
    return `<p class="cv">Sekvensene vises som tekster over bildet bare der bildet viser det teksten sier. Sekvensene 01 til 06 handler om tiden før oljen og er klargjort, men holdes tilbake til miljøene de hører til er bygget og sjekket.</p>` + SEQ.filter(s => !s.title).map(s => `<div class="chap" id="seq-${s.id}"><h4>${s.id} · ${esc(s.name)} <span class="rs ${s.active ? 'on' : ''}">${s.active ? 'vises' : 'klargjort, vises ikke ennå'}</span></h4>${s.lines.map(l => `<p>${esc(l)}</p>`).join('')}${s.active ? '' : `<p class="cv">Venter på: ${esc(s.needs)}.</p>`}${s.edited ? `<p class="cv">${esc(s.edited)}</p>` : ''}${s.cite.length ? `<p class="cv">Kilder: ${s.cite.map(c => c.ref ? `<a href="#ref-${c.ref}" data-ref="${c.ref}">${esc(inText(c.ref))}</a>` : c.assume ? `<a href="#as-${c.assume}" data-assume="${c.assume}">${esc(c.label)}</a>` : esc(c.label)).join('; ')}</p>` : ''}</div>`).join('');
  }
  function auditHtml() {
    const counts = {}; AUDIT.forEach(a => { counts[a.cls] = (counts[a.cls] || 0) + 1; });
    const CH = { here: 'åpnet i dette prosjektet 30.11.2026', ingrid: 'kontrollert i Ingrids egen gjennomgang, ikke åpnet her', earlier: 'åpnet i en tidligere økt, se docs/RESEARCH_NOTES_2026-11-30.md', none: 'ingen kilde åpnet' };
    return `<p class="cv">${Object.keys(CLASSES).map(k => `${CLASSES[k]}: ${counts[k] || 0}`).join(' · ')}. ${esc(NOT_CHECKED_WHY)}</p>` + AUDIT.map(a => `<div class="aud" id="au-${a.id}"><span class="cls cls-${a.cls}">${CLASSES[a.cls]}</span> <b>${a.id} · ${esc(a.where)}</b>
      <span class="al">Opprinnelig ordlyd: ${esc(a.original)}</span><span class="al">Kilde: ${esc(a.source)} (${CH[a.checked]})</span><span class="al">Passasje: ${esc(a.passage)}</span><span class="al">Forbehold: ${esc(a.limits)}</span>
      <span class="al">Rettet ordlyd: ${esc(a.corrected)}</span>${a.refs.length ? `<span class="al">Henvisninger: ${a.refs.map(r => `<a href="#ref-${r}" data-ref="${r}">${esc(inText(r))}</a>`).join('; ')}</span>` : ''}<span class="al">Gjennomført: ${esc(a.impl)}</span></div>`).join('');
  }
  function buildArchive() {
    // 3 Dec: «Fortellingen» is Ingrid's final narration as it runs in the two routes (not the earlier sequence captions of 30 Nov, which stay in
    // subtitles.js but are no longer shown here)
    { const parts = []; for (const c of NARRATION_ALL) { if (c.title) continue; let p = parts[parts.length - 1]; if (!p || p.name !== c.part) parts.push(p = { name: c.part, cues: [] }); p.cues.push(c); }
      $('archiveSeq').innerHTML = `<p class="th-i">Undertekstene ordrett, slik de vises i filmen. Merket «pitch» er med i den korte versjonen; merket «bare dokumentaren» eller «bare pitch» finnes i bare én versjon.</p>` + parts.map(p => `<div class="chap"><h4>${esc(p.name)}</h4>${p.cues.map(c => { const inP = PITCH.includes(c.id) && c.only !== 'full', note = c.only === 'pitch' ? 'bare pitch' : c.only === 'full' ? 'bare dokumentaren' : inP ? 'pitch' : ''; return `<p>${esc(c.lines.join(' '))}${note ? ` <span class="rs">${note}</span>` : ''}</p>`; }).join('')}</div>`).join(''); }
    $('archiveChapters').innerHTML = buildChapterSources();
    $('archiveBody').innerHTML = ROOMS.map(r => {
      const cl = CLAIMS.filter(c => c.room === r.id);
      return `<div class="ar"><h3>Rom ${pad2(r.id)} · ${r.title} <span class="rs ${r.built ? 'on' : ''}">${r.built ? 'bygget' : 'under utvikling'}</span></h3>${cl.length ? cl.map(claimHtml).join('') : `<p class="cv">Forskningsnotater finnes (emne ${r.notes.join(', ') || '–'}). Ingen påstander er ført inn her ennå, og rommet er ikke bygget.</p>`}</div>`;
    }).join('');
    $('archiveCompare').innerHTML = compareHtml();
    $('archiveAssume').innerHTML = `<p class="cv">Forutsetningene er ikke kilder. De fiktive vilkårene fra eksamenscaset, prosjektets egne illustrerende forutsetninger og forslag, sammenligningsgrunnlag og de åpne spørsmålene en mulighetsstudie må besvare står hver for seg.</p>` + ASSUMPTIONS.map(assumptionHtml).join('');
    $('archiveAudit').innerHTML = auditHtml();
    $('archiveRefs').innerHTML = sourcesHtml();   // 3 Dec: the editorial Archive (themes, expandable entries); the old list below is kept for reference
    if (false) $('archiveRefs').innerHTML = `<p class="cv">Chicago, forfatter–år. Bibliografisk kontroll og type belegg står hver for seg: en kilde kan ha riktig bibliografi og likevel være operatørens egne opplysninger. Tilgangsdato står bare på kilder som er åpnet. Ufullstendige oppføringer er merket.</p>` + refGroups().map(g => `<h4 class="grp">${g.title}</h4>${g.ids.map(chicagoHtml).join('') || '<p class="cv">Ingen.</p>'}`).join('');
    $('archiveLeads').innerHTML = `<p class="cv">Funnet, men ikke åpnet. Ingen påstand i fortellingen hviler bare på disse.</p>` + LEADS.map(leadHtml).join('');
    $('archiveLegend').innerHTML = Object.keys(STATUS).map(k => `<li>${chip(k)} ${STATUS[k].note}</li>`).join('');
    $('archiveKey').innerHTML = KEY_HTML;
    $('archiveTech').innerHTML = technicalHtml();
    $('archiveToc').innerHTML = themesNav() + [['rooms', 'Påstandene i rommene'], ['assume', 'Prosjektets forutsetninger'], ['seq', 'Fortellingen'], ['tech', 'Teknisk forskningsregister']].map(([k, t]) => `<button type="button" class="toc" data-section="${k}">${t}</button>`).join('');
  }
  buildArchive();
  function openArchive(o = {}) {
    archiveOpener = o.opener || document.activeElement;
    setMode('archive'); setMenu(false);
    const id = o.claim ? 'cl-' + o.claim : o.ref ? 'ref-' + o.ref : o.assume ? 'as-' + o.assume : o.lead ? 'ld-' + o.lead : o.compare ? 'sec-compare' : o.section ? 'sec-' + o.section : null;
    const t = id && $(id);
    if (t) { for (let d = t; d; d = d.parentElement) if (d.tagName === 'DETAILS') d.open = true;   // an entry (or the technical register) opens when it is the target
      t.scrollIntoView({ block: 'start', behavior: RM || S.force !== null ? 'auto' : 'smooth' });
      t.classList.add('hl'); setTimeout(() => t.classList.remove('hl'), 2600);
      t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
    } else { archiveEl.scrollTop = 0; $('archiveClose').focus({ preventScroll: true }); }
  }
  function closeArchive() { setMode('cinematic'); const o = archiveOpener; archiveOpener = null; if (o && o.isConnected && o.focus) o.focus({ preventScroll: true }); }
  $('archiveClose').onclick = closeArchive;
  archiveEl.addEventListener('click', e => {
    const a = e.target.closest('a[data-ref],a[data-lead],a[data-assume]'), tb = e.target.closest('button.toc');
    if (a) { e.preventDefault(); openArchive({ ref: a.dataset.ref, lead: a.dataset.lead, assume: a.dataset.assume, opener: archiveOpener }); }
    else if (tb) openArchive({ section: tb.dataset.section, opener: archiveOpener });
  });

  // ---- the menu ----
  const menuEl = $('menu'), menuBtn = $('menuBtn');
  function setMenu(open) { menuEl.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); if (open) revealUI(6000); }
  menuBtn.onclick = () => setMenu(!menuEl.classList.contains('open'));
  addEventListener('pointerdown', e => { if (menuEl.classList.contains('open') && !menuEl.contains(e.target) && e.target !== menuBtn) setMenu(false); });

  $('archiveBtn').onclick = () => openArchive({ opener: $('archiveBtn') });

  // ---- edge-revealed navigation: the chrome is hidden while you look; a pointer at an edge, a tap near the top or bottom, or the keyboard shows it ----
  let hideT = 0, dwellT = 0, held = false, overChrome = false;
  const CHROME = '#brand,#chapter,#nav,#rooms12,#roomBar,#roomScrubWrap,#menuBtn,#menu';
  const bodyCl = document.body.classList;
  function focusInChrome() { const a = document.activeElement; return !!(a && a !== document.body && a.closest && a.closest(CHROME)); }
  function maybeHide() {
    if (menuEl.classList.contains('open') || focusInChrome() || held || overChrome) { hideT = setTimeout(maybeHide, 1200); return; }
    bodyCl.remove('edge-ui');
  }
  function revealUI(ms = 3500) { bodyCl.add('edge-ui'); clearTimeout(hideT); hideT = setTimeout(maybeHide, ms); }
  const zone = (x, y) => x < 56 || x > innerWidth - 56 || y < 72 || y > innerHeight - 110;
  addEventListener('pointermove', e => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    overChrome = !!(e.target.closest && e.target.closest(CHROME));
    const hot = zone(e.clientX, e.clientY) || (bodyCl.contains('edge-ui') && overChrome);
    if (hot) {
      if (bodyCl.contains('edge-ui')) { clearTimeout(hideT); hideT = setTimeout(maybeHide, 3500); }
      else if (!dwellT) dwellT = setTimeout(() => { dwellT = 0; revealUI(3500); }, 150);
    } else {
      clearTimeout(dwellT); dwellT = 0;
      if (bodyCl.contains('edge-ui')) { clearTimeout(hideT); hideT = setTimeout(maybeHide, 1600); }
    }
  }, { passive: true });
  addEventListener('pointerdown', e => {
    held = true;
    if (e.pointerType && e.pointerType !== 'mouse' && (e.clientY < 72 || e.clientY > innerHeight - 110)) revealUI(5000);   // touch and pen: a tap near the top or bottom
  }, { passive: true });
  addEventListener('pointerup', () => { held = false; }, { passive: true });
  addEventListener('pointercancel', () => { held = false; }, { passive: true });
  document.addEventListener('focusin', e => { if (e.target.closest && e.target.closest(CHROME)) revealUI(8000); });
  document.addEventListener('focusout', e => { if (e.target.closest && e.target.closest(CHROME)) { clearTimeout(hideT); hideT = setTimeout(maybeHide, 800); } });

  // ---- the subtitles ----
  const subsEl = $('subs'), subP = [...subsEl.querySelectorAll('p')], subCites = subsEl.querySelector('.cites'), bootEl = $('boot');
  const INSTANT = () => S.force !== null || MANUAL;
  let shown = -1, cand = -1, candSince = 0, lastCommit = -1e9, tok = 0, lineTimers = [], roomSub = false;
  const seqs = SEQ;
  function clearLines(fast) {
    lineTimers.forEach(clearTimeout); lineTimers = [];
    subP.forEach(p => { p.classList.remove('on'); p.classList.toggle('off', !fast); });
    subCites.classList.remove('on'); subKick.classList.remove('on');
  }
  // the small tag above a subtitle: what kind of statement it is (existing project, assumption, proposal); empty for her own story
  const subKick = subsEl.querySelector('.kick') || subsEl.insertBefore(Object.assign(document.createElement('span'), { className: 'kick' }), subsEl.firstChild);
  function paint(lines, cites, o = {}) {
    // Keep every word present throughout the cue, including short pinned pitch windows.
    // Delayed mobile pagination could outlive the cue and silently lose its second half.
    if (!o.title && lines.length > 1) lines = [lines.join(' ')];
    subsEl.dataset.shade = o.shade ?? 0; subsEl.classList.toggle('title', !!o.title);
    subKick.textContent = o.tag || ''; subKick.classList.toggle('on', !!o.tag);
    subP.forEach((p, i) => { p.textContent = lines[i] || ''; p.classList.remove('off'); });
    subCites.innerHTML = cites;
    const inst = INSTANT() || RM;
    const show = i => { if (subP[i] && lines[i]) subP[i].classList.add('on'); };
    show(0);
    for (let i = 1; i < lines.length; i++) { if (inst) show(i); else lineTimers.push(setTimeout(() => show(i), 1100 * i)); }
    if (cites) { if (inst) subCites.classList.add('on'); else lineTimers.push(setTimeout(() => subCites.classList.add('on'), 1100 * lines.length + 400)); }
  }
  function citesHtml(s) {
    return (s.cite || []).map(c => c.ref ? citeButton(c.ref) : c.assume ? `<button type="button" class="cite" data-assume="${c.assume}" aria-label="${esc(c.label)}. Åpner Archive">${esc(c.label)}</button>` : `<span class="cite tag">${esc(c.label)}</span>`).join('');
  }
  function renderSeq(i) {
    if (i < 0) { clearLines(true); setChapterLabel(null); return; }
    const s = seqs[i];
    paint(s.lines, citesHtml(s), { shade: s.shade || (s.title ? 0 : 1), title: !!s.title });
    setChapterLabel(s);
  }
  function commit(i) {
    lastCommit = performance.now(); const my = ++tok, prev = shown; shown = i;
    if (INSTANT()) { clearLines(true); renderSeq(i); return; }
    clearLines(false);
    if (prev >= 0 && i >= 0) setTimeout(() => { if (my === tok && !roomSub) renderSeq(i); }, 650);
    else if (i >= 0) renderSeq(i);
    else setChapterLabel(null);
  }
  function updateSubs(sp) {
    if (roomSub || !bootEl.classList.contains('gone')) return;
    const now = performance.now(), want = seqAt(sp, shown);
    if (want !== cand) { cand = want; candSince = now; }
    if (cand === shown) return;
    const settle = INSTANT() ? 0 : 220, gap = INSTANT() ? 0 : (shown >= 0 && cand >= 0 ? 1800 : 0);
    if (now - candSince >= settle && now - lastCommit >= gap) commit(cand);
  }
  // The continuous film: one cue at a time ({ key, seq } a narration sequence, or { key, room, info } a room's own words), with the same rules as
  // before: a new cue must be stable for 220 ms, and follows the previous one by at least 1.8 s, so a fling shows only where it lands.
  let cueShown = '', cueCand = null, cueSince = 0, cueCur = null, displayedNarration = null;
  function renderRoom(c) {
    const d = c.info, sub = ROOM_SUBS[d.title], first = d.claims && d.claims[0];
    const btn = d.compare ? `<button type="button" class="cite" data-compare="1">${tr('Sammenligningen i Archive', 'The comparison in Archive')}</button>` : '';
    const src = first ? `<button type="button" class="cite" data-claim="${first}" aria-label="${tr('Kilder til dette. Åpner Archive', 'Sources for this. Opens Archive')}">${tr('Kilder', 'Sources')}</button>` : '';
    paint(sub ? sub.lines : [d.text], btn + src, { shade: c.room === 6 ? 2 : 1 });
    const m = ROOMS.find(r => r.id === c.room); chapterEl.textContent = m ? `${tr('Rom', 'Room')} ${pad2(c.room)} · ${m.title}` : tr('Byggesekvensen · illustrasjon', 'The construction sequence · illustration');
  }
  function commitCue(c) {
    lastCommit = performance.now(); const my = ++tok, prev = cueShown; cueShown = c.key;
    shown = c.seq ? seqs.findIndex(s => s.id === c.seq) : -1;
    hereRoom = c.room ?? (shown >= 0 ? (seqs[shown].room ?? null) : null); markStations();
    const go = () => { if (my !== tok) return; displayedNarration = c.narr || null; if (!c.key) { clearLines(true); setChapterLabel(null); return; } if (c.narr) { paint(c.narr.lines, citesHtml(c.narr), { shade: c.narr.title ? 2 : 1, title: !!c.narr.title, tag: c.narr.tag }); chapterEl.textContent = c.narr.part; } else if (c.seq) renderSeq(shown); else renderRoom(c); };
    dispatchEvent(new CustomEvent('narration', { detail: c.narr || null }));       // the optional recorded voice (src/voice.js) follows the committed cue
    if (INSTANT()) { clearLines(true); go(); return; }
    clearLines(false);
    if (c.narr) go(); else if (prev && c.key) setTimeout(go, 650); else go();
  }
  function updateCue(c) {
    c = sentenceCue(c);
    // Clear unrelated text immediately while a rapid seek settles.
    if (displayedNarration && (c.transitioning || (c.key && (!c.narr || c.narr.key !== displayedNarration.key)))) {
      clearLines(true); subP.forEach(p => { p.textContent = ''; }); subKick.textContent = ''; subCites.replaceChildren();
      displayedNarration = null; cueShown = ''; shown = -1; ++tok;
    }
    if (!bootEl.classList.contains('gone')) return;
    const now = performance.now();
    if (cueCand === null || c.key !== cueCand) { cueCand = c.key; cueSince = now; cueCur = c; }
    if (cueCand === cueShown) return;
    const settle = INSTANT() ? 0 : 220, gap = INSTANT() || c.narr ? 0 : (cueShown && cueCand ? 1800 : 0);
    if (now - cueSince >= settle && now - lastCommit >= gap) commitCue(cueCur);
  }
  // inside a forced room (stills and tests) the room's own words are the subtitle, with a "Kilder" button that opens Archive at the claim
  addEventListener('roomtext', e => {
    const d = e.detail; roomSub = true; ++tok;
    const first = d.claims && d.claims[0];
    const btn = d.compare ? `<button type="button" class="cite" data-compare="1">${tr('Sammenligningen i Archive', 'The comparison in Archive')}</button>` : '';
    const src = first ? `<button type="button" class="cite" data-claim="${first}" aria-label="${tr('Kilder til dette. Åpner Archive', 'Sources for this. Opens Archive')}">${tr('Kilder', 'Sources')}</button>` : '';
    clearLines(INSTANT());
    const go = () => paint(d.lines, btn + src, { shade: d.id === 6 ? 2 : 1 });   // room 06 is a bright amber sea: measured p95 background 0.51
    if (INSTANT()) go(); else setTimeout(go, 400);
  });
  addEventListener('roomstate', e => {
    hereRoom = e.detail; markStations();
    if (e.detail === null) { roomSub = false; clearLines(true); shown = -1; cand = -2; lastCommit = -1e9; ++tok; }
    else { roomSub = true; clearLines(true); revealUI(4000); }
  });
  subsEl.addEventListener('click', e => {
    const b = e.target.closest('.cite'); if (!b) return;
    openArchive({ ref: b.dataset.ref, assume: b.dataset.assume, claim: b.dataset.claim, compare: b.dataset.compare, opener: b });
  });
  subsEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
  if (INSTANT()) bodyCl.add('instant');
  if (!INSTANT()) { const t = setInterval(() => { if (bootEl.classList.contains('gone')) { clearInterval(t); bodyCl.add('proto-on'); setTimeout(() => bodyCl.remove('proto-on'), 8000); } }, 300); }

  // ---- jump between sequences ----
  const seqListEl = $('seqList');
  seqListEl.innerHTML = SEQ.filter(s => !s.title).map(s => `<button type="button" data-seq="${s.id}" class="${s.active ? '' : 'soon'}" ${s.active ? '' : 'aria-disabled="true"'} title="${s.active ? esc(s.name) : 'Klargjort, vises når bildet er bygget'}">${s.id}</button>`).join('');
  function goSp(sp) { window.scrollTo({ top: spToScroll(sp), behavior: RM || S.force !== null ? 'auto' : 'smooth' }); }
  // in the film: the stops are the starts of every narration sequence and every room, in film order
  const stops = REELMODE ? [...new Set([...SEQ.filter(s => s.active).map(s => reel.gOfSeq(s.id, SEQ)), ...ROOMS.map(r => reel.gOfRoom(r.id))].filter(g => g !== null).map(g => +g.toFixed(3)))].sort((a, b) => a - b) : [];
  function goSeq(delta) {
    if (REELMODE) { const g = S.g; const t = delta > 0 ? stops.find(x => x > g + .08) : [...stops].reverse().find(x => x < g - .3); goG(t ?? (delta > 0 ? reel.total : 0)); return; }
    const list = activeSeq(); if (!list.length) return;
    let i = list.indexOf(seqs[shown]); if (i < 0) i = list.findIndex(s => s.win[0] > S.sp) - (delta > 0 ? 1 : 0);
    const t = list[Math.max(0, Math.min(list.length - 1, i + delta))];
    goSp((t.win[0] + t.win[1]) / 2);
  }
  seqListEl.addEventListener('click', e => {
    const b = e.target.closest('button[data-seq]'); if (!b) return;
    const s = SEQ.find(x => x.id === b.dataset.seq);
    if (!s.active) { toast(tr(`Sekvens ${s.id} · ${s.name} er klargjort, men vises først når bildet er bygget`, `Sequence ${s.id} · ${s.name} is prepared, but appears only when its picture is built`)); return; }
    if (REELMODE) goG(reel.gOfSeq(s.id, SEQ)); else goSp((s.win[0] + s.win[1]) / 2);
    setMenu(false);
  });

  // ---- subtitle language (8 Dec): Norwegian, or English with ?lang=en (src/narration_en.js); switching reloads, like the versions below ----
  const langEl = $('langList');
  if (langEl) {
    const curL = QS.get('lang') === 'en' ? 'en' : 'nb';
    langEl.querySelectorAll('button').forEach(b => { if (b.dataset.lang === curL) b.setAttribute('aria-current', 'true'); });
    langEl.addEventListener('click', e => { const b = e.target.closest('button[data-lang]'); if (!b || b.dataset.lang === curL) { setMenu(false); return; }
      const q = new URLSearchParams(location.search); q.delete('lang'); if (b.dataset.lang === 'en') q.set('lang', 'en');
      location.href = location.pathname + (q.toString() ? '?' + q : ''); });
  }
  // ---- the two versions (2 Dec): the pitch (?pitch=1) and the full documentary, the same page and world; switching reloads from the start ----
  const routeEl = $('routeList');
  if (routeEl) {
    const cur = QS.has('pitch') ? 'pitch' : 'full';
    routeEl.querySelectorAll('button').forEach(b => { if (b.dataset.route === cur) b.setAttribute('aria-current', 'true'); });
    routeEl.addEventListener('click', e => { const b = e.target.closest('button[data-route]'); if (!b || b.dataset.route === cur) { setMenu(false); return; }
      const q = new URLSearchParams(location.search); q.delete('pitch'); if (b.dataset.route === 'pitch') q.set('pitch', '1');
      location.href = location.pathname + (q.toString() ? '?' + q : ''); });
  }

  // ---- keys ----
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(), typing = e.target.closest && e.target.closest('input,textarea,select');
    if (typing) return;
    const inRoom = hereRoom !== null, overlay = S.mode === 'archive' || menuEl.classList.contains('open');
    if (k === 'a') { if (S.mode === 'archive') closeArchive(); else openArchive({ opener: document.activeElement }); }
    else if (k === 'h') { S.clean = !S.clean; bodyCl.toggle('clean', S.clean); }
    else if (k === 'm') setMenu(!menuEl.classList.contains('open'));
    else if (k === 'n') revealUI(6000);
    else if (k === 'p') bodyCl.toggle('perf');
    else if (k === 's') { toggleSound(); toast(soundOn ? tr('Lyd på', 'Sound on') : tr('Lyd av', 'Sound off')); }
    else if (k === 'escape') { if (S.mode === 'archive') closeArchive(); else setMenu(false); }
    else if ((k === 'arrowright' || k === 'arrowleft') && (REELMODE || !inRoom) && !overlay) { goSeq(k === 'arrowright' ? 1 : -1); e.preventDefault(); }
  });

  onScroll();
  measure();

  return {
    // called every frame: depth closes the low-pass; the sound's own level feeds U.audio; the subtitle follows the (smoothed) route position
    frame(uw, spS, cue = null) {
      // (3 Dec: U.bands and U.audio come from the soundscape's analyser on the real output, src/soundscape.js)
      if (cue) updateCue(cue); else updateSubs(spS);
    },
    openArchive, closeArchive, goSeq, revealUI, toast, goG,
    get shown() { return shown; }, get shownSeq() { return shown; },
  };
}
