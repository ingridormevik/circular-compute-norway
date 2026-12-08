// Ingrid's documentary narration (received 1 Dec 2026, word for word). It is the subtitle of the film.
// 2 Dec 2026 (her final brief: "the current text is too heavy to read"): every paragraph is split into short subtitles, one sentence at a time
// (a sentence she broke at a comma stays one subtitle on two lines), at most two short lines, each with reading time in proportion to its length.
// A small tag above a subtitle says what kind of statement it is: an existing project, a project assumption or a proposal.
// Lines marked `mine: true` are NOT hers: short commercial lines her brief asks for (revenue, 300 kW, the separate study, the three requests),
// drafted by Claude from her brief for her to approve or rewrite. Everything else is her text unchanged.
// Each subtitle has a stable id (paragraph id + letter), the film segment it belongs to (reel.js `key`), the stretch of that segment it covers
// (p from..to), the lines, the sources (cite) and an optional audio file for her own recorded voice (null until she records it; src/voice.js).
//   cite: { ref } a reference in references.js, { assume, label } a project assumption or exam-case condition

import { EN_LINES, EN_PARTS, EN_TAGS } from './narration_en.js';
export const CPS = 15, PAD = 1.2;     // the common subtitle guideline for adults (about 15 characters per second), plus a moment to look up                                  // reading speed (characters per second) and the pause after each subtitle
export const readTime = lines => PAD + lines.join(' ').length / CPS;
export const REST_SUB = .5, REST_PARA = 1.6, REST_END = 3.5;     // seconds of picture without text after a subtitle, a paragraph, a part
// at most two lines; a long subtitle breaks at the comma or space nearest its middle
function wrap(text) {
  if (text.length <= 62) return [text];
  const mid = text.length / 2; let best = -1, bs = 1e9;
  for (let i = 1; i < text.length - 1; i++) if (text[i] === ' ') { const s = Math.abs(i - mid) - (text[i - 1] === ',' ? 8 : 0); if (s < bs) { bs = s; best = i; } }
  return best < 0 ? [text] : [text.slice(0, best), text.slice(best + 1)];
}
// her paragraph lines -> subtitles: a line that ends a sentence closes a subtitle; a line broken at a comma joins the next
function splitPara(lines) {
  const subs = []; let cur = '';
  for (const l of lines) { cur = cur ? cur + ' ' + l : l; if (/[.?!»]$/.test(l.trim())) { subs.push(cur); cur = ''; } }
  if (cur) subs.push(cur);
  // a very long sentence becomes two subtitles, split at the comma nearest its middle (her words, in her order)
  const out = [];
  for (const s of subs) {
    if (s.length <= 118) { out.push(s); continue; }
    let best = -1, bs = 1e9; for (let i = 20; i < s.length - 20; i++) if (s[i] === ',' && s[i + 1] === ' ') { const d = Math.abs(i - s.length / 2); if (d < bs) { bs = d; best = i; } }
    if (best < 0) out.push(s); else out.push(s.slice(0, best + 1), s.slice(best + 2));
  }
  return out.map(wrap);
}
const C = (lines, cite = [], o = {}) => ({ lines, cite, ...o });
// the subtitles of one part over a stretch [from, to] of a segment, each stretch in proportion to its reading time
function part(key, from, to, title, paras, prefix, tag = null) {
  const subs = [];
  // ids are stable (the voiceover clips and the pitch list use them): a paragraph numbers itself by its place among the paragraphs WITHOUT an
  // explicit id, so a paragraph added later with its own id (3 Dec: the marine additions K121...) never renumbers the others.
  // only: 'pitch' or 'full' keeps a paragraph to one route (3 Dec: her pitch-only sentence K130; the revised fish line K125 in the full film)
  let n = 0;
  paras.forEach((p, i) => { const base = p.id || `${prefix}${String(++n).padStart(2, '0')}`;
    splitPara(p.lines).forEach((lines, j, all) => subs.push({ id: `${base}${all.length > 1 ? 'abcdefgh'[j] : ''}`, pi: i, part: title, key, lines, cite: p.cite, tag: 'tag' in p ? p.tag : tag, mine: !!p.mine, only: p.only || null, audio: null, paraEnd: j === all.length - 1 })); });
  // visual silence (her brief: "time to appreciate the environments"): after each subtitle a short rest, after each paragraph a longer one, and the
  // part ends with a few seconds of picture only. During a rest no subtitle shows.
  const w = subs.map(s => readTime(s.lines)), rest = subs.map((s, i) => i === subs.length - 1 ? REST_END : s.paraEnd ? REST_PARA : REST_SUB);
  const W = w.reduce((a, b) => a + b, 0) + rest.reduce((a, b) => a + b, 0); let a = from;
  subs.forEach((s, i) => { s.from = a; s.to = a + (to - from) * w[i] / W; a = s.to + (to - from) * rest[i] / W; s.dur = w[i]; s.rest = rest[i]; });
  // a paragraph can be pinned to the stretch where its event happens (the construction: the crane lifts, the cables are laid...): at: [a, b]
  paras.forEach((p, i) => { if (!p.at) return; const mine = subs.filter(s => s.pi === i), ww = mine.map(s => s.dur), tot = ww.reduce((x, y) => x + y, 0); let c = p.at[0];
    mine.forEach((s, k) => { s.pinned = true; s.from = c; c += (p.at[1] - p.at[0]) * ww[k] / tot * .86; s.to = c; c += (p.at[1] - p.at[0]) * ww[k] / tot * .14; }); });
  return subs;
}
const EXIST = 'Eksisterende prosjekt', PROP = 'Forslag · illustrasjon', ASSUME = 'Prosjektforutsetning';

const ALL = [
  { id: 'N00', part: 'Circular Compute Norway', key: 'R1', from: 0, to: .1, title: true, lines: ['Circular Compute Norway', 'Fortidens industri. Fremtidens infrastruktur.'], cite: [], audio: null, dur: 5 },
  ...part('R1', .1, 1, 'Åpningen', [
    C(['Da jeg var liten, samlet jeg på åpningsringer fra brusbokser.', 'Jeg hadde blitt fortalt at de kunne brukes til å lage proteser.']),
    C(['Jeg fikk aldri vite hva som skjedde med dem,', 'men jeg syntes det var fascinerende at noe vi kastet, kunne få en helt ny verdi.']),
    C(['I dag står vi overfor en ny industriell revolusjon.']),
    C(['Kunstig intelligens vil kreve store mengder energi og fysisk infrastruktur.'], [{ ref: 'MENON' }]),
    C(['Tenk om deler av denne infrastrukturen allerede finnes?']),
  ], 'A'),
  ...part('R2', 0, 1, 'Vannet som formet Norge', [
    C(['For å forstå mulighetene vi har i dag, må vi tilbake i tid.']),
    C(['Langs norske elver bygget vi møller som utnyttet energien i vannets bevegelse.']),
    C(['Vi bygget industrien der energien var tilgjengelig.']),
  ], 'B'),
  ...part('R3', 0, 1, 'Vannet som formet Norge', [
    C(['Med utviklingen av turbinen, generatoren og kraftnettet', 'kunne vi etter hvert transportere energien dit vi trengte den.']),
    C(['Så begynte vi å transportere noe annet gjennom ledningene.']),
    C(['Informasjon.']),
  ], 'B1'),
  ...part('R4', 0, 1, 'Da Norge ble koblet sammen', [
    C(['En gang måtte vi oppsøke en telefonkiosk for å få tak i noen.']),
    C(['I dag kan vi kommunisere med nesten hele verden fra en liten maskin vi har i lommen.']),
    C(['Teknologien har utviklet seg, og mye av infrastrukturen fra tidligere generasjoner', 'har mistet sin opprinnelige funksjon.']),
    C(['Men har den nødvendigvis mistet sin verdi?'], [{ ref: 'SELHISTORIE' }]),
  ], 'C'),
  ...part('R5', 0, 1, 'Det vi allerede har bygget', [
    C(['Når jeg går forbi gamle Valsemøllen i Bergen,', 'tenker jeg ofte på ressursene som ligger i disse bygningene.'], [{ ref: 'BYANTIKVAREN' }]),
    C(['Materialene er allerede utvunnet. Bygningene er reist.']),
    C(['Over hele Norge finnes det spor etter tidligere industri.']),
    C(['Kunne etterspørselen etter datakraft gjøre det økonomisk attraktivt', 'å ta noen av disse ressursene i bruk igjen?']),
  ], 'D'),
  ...part('R7', 0, 1, 'Inne i fjellet', [
    C(['Ved Nordfjorden har dette prinsippet allerede fått en praktisk anvendelse.'], [{ ref: 'NRK_LEFDAL' }]),
    C(['I en tidligere olivinmine har Lefdal etablert et datasenter.'], [{ ref: 'NRK_LEFDAL' }, { ref: 'LEFDAL_ABOUT' }]),
    C(['Kaldt sjøvann fra fjorden brukes i kjølesystemet.'], [{ ref: 'LEFDAL' }]),
    C(['Infrastruktur fra én industri har fått en ny funksjon i en annen.']),
    C(['Dette fikk meg til å tenke på hvilke andre muligheter vi har i Norge.'], [], { tag: null }),
  ], 'E', `${EXIST} · Lefdal (operatørens opplysninger)`),
  ...part('R8', 0, 1, 'Hva skjer når vi bruker kunstig intelligens?', [
    C(['Når vi skriver en melding til en kunstig intelligens,', 'er det lett å glemme hva som skjer på den andre siden av skjermen.']),
    C(['Et sted står det en maskin som behandler informasjonen.']),
    C(['Maskinen bruker elektrisitet. Temperaturen stiger, og varmen må transporteres bort.']),
    C(['Jo mer datakraft vi trenger, desto viktigere blir det hvordan vi håndterer denne varmen.']),
  ], 'F'),
  ...part('R9', 0, 1, 'Energiens andre liv', [
    C(['På Rjukan har de koblet sammen to industrier', 'som ved første øyekast har lite med hverandre å gjøre.'], [{ ref: 'GREENMOUNTAIN' }]),
    C(['Spillvarme fra et datasenter brukes i produksjonen av ørret.'], [{ ref: 'GREENMOUNTAIN' }]),
    C(['Det som tidligere kunne vært en kostnad knyttet til kjøling,', 'har fått en funksjon i en annen virksomhet.']),
    C(['Hvorfor skal energi bare brukes én gang?'], [], { tag: null }),
    C(['Og hvor mange slike forbindelser har vi ennå ikke oppdaget?'], [], { tag: null }),
  ], 'G', `${EXIST} · Rjukan (operatørens opplysninger)`),
  ...part('J0', 0, 1, 'Ut i Nordsjøen', [
    C(['På en fjelltur på Sotra fikk jeg øye på det som fremstod som en stor flamme ute i det fjerne.']),
    C(['Jeg begynte å tenke på oljeindustrien og de enorme ressursene', 'vi gjennom flere tiår har investert i den.']),
    C(['Norsk industri har utviklet en unik kompetanse', 'i å bygge og drive avanserte installasjoner ute i havet.']),
    C(['Hva kan vi bruke denne kompetansen til når oljeproduksjonen opphører?']),
    C(['Vi har allerede investert enorme ressurser i norsk offshoreindustri.', 'Kan noen av disse investeringene danne grunnlaget for en ny industri?']),
  ], 'H'),
  // room 06: her OSPAR passage (2 Dec); the legal detail, conditions and limits are in Archive (OSPAR 98/3, petroleumsloven, room 06's comparison)
  ...part('R6', 0, .92, 'Når plattformen tas ut av drift', [
    C(['Når en oljeplattform tas ut av drift, skal den som hovedregel fjernes.'], [{ ref: 'OSPAR_1998' }]),
    C(['Men hva om deler av infrastrukturen fortsatt kan brukes?']),
    C(['Både OSPAR-regelverket og norsk petroleumslovgivning gir grunnlag', 'for å undersøke muligheten for godkjent alternativ bruk.'], [{ ref: 'OSPAR_1998' }, { ref: 'PETROL' }], { tag: 'Regelverk · ikke en godkjenning' }),
    C(['Vi må finne ut hvilke installasjoner som egner seg,', 'og om ombruk kan forsvares økonomisk og miljømessig.']),
    C(['Det er en av oppgavene vi ønsker å løse gjennom mulighetsstudien.']),
  ], 'O'),
  ...part('R13', 0, .84, 'Fra oljeplattform til datasenter', [
    C(['Se for deg at vi finner en offshoreinstallasjon som egner seg for et nytt bruksområde.'], [], { at: [0, .075] }),
    C(['Vi undersøker konstruksjonen og fjerner utstyret vi ikke lenger trenger.'], [], { at: [.09, .2] }),
    C(['Før utstyret blir til avfall, bør vi undersøke hva som kan brukes videre.', 'Noen komponenter kan sertifiseres på nytt, mens andre kan bli råvarer i ny industri.'], [], { at: [.2, .31] }),
    C(['Nye moduler fraktes ut til plattformen.'], [], { at: [.36, .445] }),
    C(['Her skal serverne stå.'], [], { at: [.47, .54] }),
    C(['Herfra ønsker vi å tilby datakraft til teknologiselskaper, forskningsmiljøer og norsk industri.'], [{ assume: 'commercial', label: 'Forretningsmodellen er ikke beregnet' }], { at: [.56, .655] }),
    C(['Vi undersøker muligheten for å benytte eksisterende infrastruktur', 'der den fortsatt er egnet.'], [], { at: [.655, .712] }),
    C(['Under oss ligger en potensiell kjøleressurs.'], [], { at: [.712, .745] }),
    C(['Havet.'], [], { at: [.745, .765] }),
  ], 'I', PROP),
  ...part('R13', .84, 1, 'Havet som kjøler', [
    C(['Circular Compute Norway foreslår å undersøke muligheten for et avgrenset pilotprosjekt.'], [{ assume: 'case-pilot', label: 'Forutsetninger fra eksamenscaset' }], { tag: PROP, at: [.765, .818] }),
    C(['Vi tar utgangspunkt i et datasenter med en IT-effekt på 250 kilowatt.'], [{ assume: 'pilot-it', label: 'Prosjektforutsetninger' }], { at: [.818, .862] }),
    C(['Med kjøling og drift regner vi med et samlet effektbehov på rundt 300 kilowatt.'], [{ assume: 'pilot-power', label: 'Prosjektforutsetninger' }], { tag: 'Illustrerende regnestykke · antatt PUE 1,2', at: [.862, .925] }),
  ], 'J', ASSUME),
  ...part('J1', 0, .62, 'Havet som kjøler', [
    C(['Gjennom et separat kjølesystem undersøker vi', 'hvordan varmen fra serverne kan overføres til sjøvannet.'], [], { tag: PROP }),
    C(['Microsoft har allerede gjennomført forsøk med undersjøiske datasentre.'], [{ ref: 'MICROSOFT' }], { tag: `${EXIST} · Microsoft Natick` }),
    C(['Lefdal bruker sjøvann i sitt kjølesystem.'], [{ ref: 'LEFDAL' }], { tag: `${EXIST} · Lefdal` }),
    C(['Kan vi videreutvikle erfaringene fra slike prosjekter i møte med norsk offshorekompetanse?']),
  ], 'J1'),
  ...part('J1', .66, 1, 'Havet er også natur', [
    C(['Under havoverflaten finner vi et miljø vi fortsatt har mye å lære om.']),
    C(['Forskning har vist hvordan marine organismer kan etablere seg', 'på undersjøiske industrikonstruksjoner.'], [{ ref: 'GATES' }], { tag: 'Forskning · Gates m.fl. 2019' }),
  ], 'K'),
  // her marine research passage (2 Dec), replacing the dense statistics; biomass, cover, method and the two frames stay in Archive (claims c10-*)
  // 3 Dec: her marine additions (K121-K126, her revised wording, checked against the PDF: docs/MARINE_NARRATION_SYNC_2026-12-03.md) and her
  // pitch-only sentence K130. K101-K107 keep their ids. Pinned to the room's events: .00-.30 the structure and the growth, .32-.51 the colonised
  // panels close up, .52-.78 the fish, .78-.89 the lift, .89-1 the seabed it leaves.
  ...part('R10', 0, 1, 'Havet er også natur', [
    C(['Vest for Shetland undersøkte forskere en liten industrikonstruksjon', 'som hadde stått på havbunnen i 860 dager.'], [{ ref: 'GATES' }], { tag: 'Forskning · Gates m.fl. 2019', at: [.02, .14] }),
    C(['Etter drøyt to år hadde hydroidene dannet et tett teppe over store deler av gitteret.'], [{ ref: 'GATES' }], { id: 'K121', only: 'full', tag: 'Forskning · Gates m.fl. 2019', at: [.15, .30] }),
    C(['Da konstruksjonen ble hentet opp, dokumenterte forskerne', 'omkring ti kilo biomasse av virvelløse dyr.'], [{ ref: 'GATES' }], { tag: 'Forskning · Gates m.fl. 2019', at: [.32, .40] }),
    C(['Mellom hydroidene levde små sadelskjell og skjellormer.', 'Forskerne fant også spor som tyder på at sjøstjerner beitet på hydroidene.'], [{ ref: 'GATES' }], { id: 'K122', only: 'full', tag: 'Forskning · Gates m.fl. 2019', at: [.40, .51] }),
    C(['Konstruksjonen skapte nye leveområder, med en annen artssammensetning enn den naturlige havbunnen.'], [{ ref: 'GATES' }], { id: 'K130', only: 'pitch', tag: 'Forskning · Gates m.fl. 2019', at: [.40, .51] }),
    C(['Rundt konstruksjonen hadde det også samlet seg fisk.'], [{ ref: 'GATES' }], { only: 'pitch', tag: 'Forskning · Gates m.fl. 2019', at: [.52, .64] }),
    C(['Rundt konstruksjonen hadde det samlet seg torsk, sei og breiflabb.', 'Forskerne mener at konstruksjonen sannsynligvis tiltrakk seg fisk som allerede levde i området.'], [{ ref: 'GATES' }], { id: 'K125', only: 'full', tag: 'Forskning · Gates m.fl. 2019', at: [.52, .64] }),
    C(['Artssammensetningen skilte seg likevel fra den naturlige havbunnen.', 'Flere av artene som levde i området, blant annet svamper, manglet på konstruksjonen.'], [{ ref: 'GATES' }], { id: 'K123', only: 'full', tag: 'Forskning · Gates m.fl. 2019', at: [.64, .71] }),
    // her 2.4 with one minimal correction (3 Dec, checked against the paper): «erstatte hardbunn» -> «veie opp for tap av hardbunn» (p. 12: the loss
    // «may be partially mitigated»), «boreavfall» -> «borekaks» (p. 12: «drill cuttings and drilling mud»)
    C(['Slike konstruksjoner kan delvis veie opp for tap av hardbunn som er dekket av borekaks,', 'samtidig som de skaper nye leveområder med en annen artssammensetning.'], [{ ref: 'GATES' }], { id: 'K124', only: 'full', tag: 'Forskning · Gates m.fl. 2019', at: [.71, .78] }),
    C(['Dette forteller oss noe interessant om hva som skjer med materialene vi plasserer i havet.'], [], { at: [.78, .82] }),
    C(['Når en installasjon fjernes, forsvinner også leveområdene som har utviklet seg på den.', 'Dette må inngå i vurderingen av både ombruk og fjerning.'], [], { id: 'K126', only: 'full', at: [.82, .89] }),
    C(['Men vi vet fortsatt for lite om hvordan et datasenter vil påvirke livet rundt en slik installasjon.'], [], { at: [.89, .935] }),
    C(['Derfor ønsker vi å samarbeide med uavhengige marine forskningsmiljøer.'], [], { at: [.935, .965] }),
    C(['Kjølingen må utvikles på havmiljøets premisser.'], [], { at: [.965, 1] }),
  ], 'K1'),
  ...part('JM', 0, 1, 'Naturens ingeniørkunst', [
    C(['Kanskje kan livet under havoverflaten også inspirere utviklingen av fremtidens industrielle materialer.']),
    C(['Her finnes komplekse strukturer som evolusjonen har utviklet over millioner av år.']),
  ], 'L'),
  ...part('R11', 0, 1, 'Naturens ingeniørkunst', [
    C(['Vi har fortsatt mye å lære av dem.']),
    C(['Circular Compute Norway ønsker å utforske hvordan biologisk kunnskap', 'kan bidra til utviklingen av mer ressurseffektive teknologier.'], [{ label: 'Foreslått forskningsområde', field: 'biomimetikk' }]),
  ], 'L1', 'Foreslått forskningsområde'),
  ...part('J3', 0, 1, 'Fra idé til virkelighet', [
    C(['For å finne ut om dette er mulig, trenger vi en mulighetsstudie.'], [{ assume: 'fin-phases', label: 'Foreslått finansiering' }]),
    C(['Før vi kan utløse investeringen, trenger vi finansiering', 'til å undersøke om prosjektet lar seg gjennomføre.'], [{ assume: 'fin-phases', label: 'Foreslått finansiering' }]),
    C(['Vi må undersøke hvilke installasjoner som kan være teknisk egnet, hvilke miljøkonsekvenser prosjektet kan få,', 'og om det finnes et juridisk og økonomisk grunnlag for ombruk.']),
    C(['Med nødvendige konsesjoner og bevilgninger kan vi utløse en betinget investering på fem millioner dollar.'], [{ assume: 'case-capital', label: 'Forutsetninger fra eksamenscaset' }], { tag: 'Eksamenscasets vilkår' }),
    C(['Det kan gi oss muligheten til å utvikle og teste et avgrenset pilotprosjekt.']),
  ], 'M'),
  ...part('R12', 0, 1, 'Norges neste industrielle kapittel', [
    C(['Etterspørselen etter kunstig intelligens kommer til å påvirke hvordan vi bygger fremtidens samfunn.']),
    C(['Den kan også skape et marked for ressurser som tidligere har mistet sin verdi.']),
    C(['Gjennom generasjoner har Norge utviklet industriell og vitenskapelig kompetanse i møte med havet.']),
    C(['Denne kunnskapen kan danne grunnlaget for en ny digital industri.']),
    C(['Vi ønsker å invitere myndighetene til en dialog om hvordan vi kan undersøke denne muligheten sammen.'], [{ ref: 'REGJ_NEWS' }]),
    C(['Vi ønsker derfor å etablere en dialog med myndighetene, få tilgang til egnet infrastruktur', 'og avklare hvordan en mulighetsstudie kan finansieres.'], [], { tag: 'Det vi ber om' }),
  ], 'N'),
  ...part('J4', 0, .62, 'Norges neste industrielle kapittel', [
    C(['Norges neste industrielle eventyr trenger ikke begynne med et nytt naturinngrep.']),
    C(['Kanskje det kan begynne med det vi allerede har.']),
  ], 'N1'),
  { id: 'N99', part: 'Circular Compute Norway', key: 'J4', from: .62, to: 1.01, title: true, lines: ['Circular Compute Norway', 'Bygg videre på det vi har. Ikke bygg ned det vi har igjen.'], cite: [], audio: null, dur: 6 },
];
// 8 Dec 2026: English subtitles with ?lang=en (src/narration_en.js; Claude's translation, for Ingrid's approval). The cue ids, order, routes and
// timing rules stay the same; reading times follow the English text. Without ?lang=en (and in the Node tools) everything stays Norwegian.
export const LANG = typeof location !== 'undefined' && new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'nb';
if (LANG === 'en') for (const c of ALL) {
  if (EN_LINES[c.id]) c.lines = EN_LINES[c.id].slice();
  if (typeof c.part === 'string' && EN_PARTS[c.part]) c.part = EN_PARTS[c.part];
  if (typeof c.tag === 'string' && EN_TAGS[c.tag]) c.tag = EN_TAGS[c.tag];
}
// the complete documentary: every subtitle except the pitch-only ones
export const NARRATION = ALL.filter(c => c.only !== 'pitch');
// every subtitle of both routes (the Archive lists them, marked by route)
export const NARRATION_ALL = ALL;

// ---------- the two routes through the same film (Ingrid, 2 Dec: approved) ----------
// 'full'  = the complete interactive documentary (every subtitle above).
// 'pitch' = the cinematic pitch of about 6.4 minutes: only these subtitles (her words; her answers of 2 Dec: keep the Sotra story H01, keep the
//           biomass K102, a short micro-world sequence with L01). Subtitles pinned to an event (the construction, the research structure) keep their
//           place; the others are laid out again within their scene with shorter pauses (REST_PITCH). Scenes without a selected subtitle become
//           short montage shots (reel.js pitchSec), and room 11 is left out (reel.js pitchSkip).
export const PITCH = ['N00', 'A01a', 'A01b', 'A02a', 'A02b', 'A03', 'A04', 'A05', 'B02', 'B102', 'B103', 'D02', 'D04', 'E02', 'E03', 'F03', 'G02', 'G04',
  'H01', 'H05a', 'H05b', 'O01', 'O03', 'I01', 'I02', 'I03a', 'I03b', 'I04', 'I05', 'I06', 'I08', 'I09', 'J01', 'J02', 'J03', 'J101', 'J102',
  'K101', 'K102', 'K130', 'K103', 'K105', 'K107', 'L01', 'M02', 'M04', 'M05', 'N02', 'N06a', 'N06b', 'N101', 'N102', 'N99'];
const REST_PITCH = .6;
let ROUTE = 'full', ACTIVE = NARRATION;
function pitchNarration() {
  const sel = ALL.filter(c => c.only !== 'full' && PITCH.includes(c.id)).map(c => ({ ...c })), keys = [...new Set(sel.map(c => c.key))];
  for (const k of keys) {
    const free = sel.filter(c => c.key === k && !c.pinned && !c.title); if (!free.length) continue;
    const a0 = Math.min(...free.map(c => c.from)), a1 = Math.max(...free.map(c => Math.min(1, c.to))) + .04;
    const w = free.map((c, i) => c.dur + (i === free.length - 1 ? 2 : REST_PITCH)), W = w.reduce((x, y) => x + y, 0); let a = a0;
    free.forEach((c, i) => { c.from = a; c.to = a + (Math.min(1, a1) - a0) * c.dur / W; a += (Math.min(1, a1) - a0) * w[i] / W; c.rest = w[i] - c.dur; });
  }
  return sel;
}
// 'grieg' (3 Dec): the orchestral route (src/grieg.js): only the two title cards, no narration
export function setRoute(route) { ROUTE = route === 'pitch' ? 'pitch' : route === 'grieg' ? 'grieg' : 'full'; ACTIVE = ROUTE === 'pitch' ? pitchNarration() : ROUTE === 'grieg' ? ALL.filter(c => c.title) : NARRATION; }
export const routeName = () => ROUTE;
export const activeNarration = () => ACTIVE;

// the subtitle of segment `key` at its position p (0..1), or null (in the active route)
export function narrationAt(key, p) {
  for (const c of ACTIVE) if (c.key === key && p >= c.from && (p < c.to || (c.to >= 1 && p <= 1.0001))) return c;
  return null;
}
// the reading time a segment needs (seconds), for the length of the scroll (reel.js) and the film's schedule (tools/film.mjs)
export const readingTimeOf = key => NARRATION.filter(c => c.key === key).reduce((a, c) => a + (c.dur || readTime(c.lines)) * (c.to - c.from >= 0 ? 1 : 0), 0);
