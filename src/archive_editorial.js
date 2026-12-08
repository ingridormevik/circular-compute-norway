// The Archive as an editorial research publication (3 Dec 2026, Ingrid: «a premium editorial research publication integrated into the cinematic
// experience»; the previous Archive is preserved at git tag archive-before-redesign-2026-12-03).
// The sources are grouped in seven themes. Each entry shows, closed: the title, the author or institution, the year and one line on WHY it is
// in the Archive (its relevance, written from how the presentation uses it; no new facts). Opened (<details>): the full Chicago reference, a
// descriptive link instead of the raw address, the kind of evidence in plain words, what the source documents, its limitations, and what the
// entry rests on. Retrieval logs (HTTP errors, search results, «not opened here») go to the technical research register at the end, which
// keeps every word of them. Nothing in REFS is changed or dropped.
import { REFS, EVID, BIB, USE, refLine, inText } from './references.js';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export const THEMES = [
  { id: 'history', title: 'Industrihistorie og sirkulær økonomi', intro: 'Det Norge allerede har bygget, og ideen om at ressurser kan få ny verdi.', ids: ['SSB', 'CHERTOW', 'FOLKEMUSEUM', 'TELENOR_FORM', 'TELENOR_IKON', 'NRK_KIOSK', 'SELHISTORIE', 'BYANTIKVAREN', 'WIKI_VALSEMOLLE'] },
  { id: 'offshore', title: 'Offshoreinfrastruktur og avvikling', intro: 'Plattformene som tas ut av drift, og hva som skjer med dem.', ids: ['HEEREMA', 'EQUINOR', 'NORSKPETROLEUM_VALHALL', 'MARCHETTI'] },
  { id: 'cooling', title: 'Sjøvannskjøling og datasentre', intro: 'Datasentre som allerede bruker kaldt sjøvann, og forsøkene med datasentre i havet.', ids: ['LEFDAL', 'LEFDAL_ABOUT', 'NRK_LEFDAL', 'MICROSOFT', 'CHIN', 'DCD_ORCADIAN_JUL', 'DCD_ORCADIAN_OKT', 'TECHRADAR_AIKIDO', 'TECHSPOT_AIKIDO'] },
  { id: 'heat', title: 'Energi og gjenbruk av varme', intro: 'Når varmen fra datasenteret blir en ressurs for en annen virksomhet.', ids: ['GREENMOUNTAIN'] },
  { id: 'marine', title: 'Havmiljø', intro: 'Hva som lever på industrikonstruksjoner i havet, og hva vi ikke vet.', ids: ['GATES'] },
  { id: 'law', title: 'Regelverk og politisk sammenheng', intro: 'Rammene for å fjerne, beholde eller bruke en installasjon på nytt, og politikken for datasentre.', ids: ['OSPAR_1998', 'OSPAR_2024', 'OSPAR', 'PETROL', 'JORGENSEN_2012', 'OWIC_2026', 'THOMMESSEN_2022', 'REGJ', 'MENON', 'REGJ_NEWS'] },
  { id: 'narrative', title: 'Digital fortelling og immersiv kommunikasjon', intro: 'Forskningen bak valget av mediet: en romlig, interaktiv fortelling i stedet for et lysbildeforedrag.', ids: ['MURRAY', 'MANOVICH', 'SKAALAND', 'GAWLIKOWSKA', 'STADTMANN'] },
];

// why each source is in the Archive (one line, from its use in the presentation; facts stay in the source's own fields)
const RELEVANCE = {
  SSB: 'Hvor mye avfall Norge produserer, og hvor mye av det som er metall.',
  CHERTOW: 'Begrepet industriell symbiose: at én virksomhets restressurs blir en annens innsatsfaktor.',
  FOLKEMUSEUM: 'Byens infrastruktur gjennom historien.',
  TELENOR_FORM: 'Telefonkiosken som infrastruktur og som form.',
  TELENOR_IKON: 'Hvordan telefonkiosken ble et norsk designikon.',
  NRK_KIOSK: 'Telefonkiosken i dag, nitti år etter.',
  SELHISTORIE: 'En telefonkiosk som fikk ny bruk.',
  BYANTIKVAREN: 'Kulturminnene i Bergen havn, der Valsemøllen står.',
  WIKI_VALSEMOLLE: 'Valsemøllens historie, fra et oppslagsverk.',
  HEEREMA: 'Fjerningen og gjenvinningen av Heimdal og Veslefrikk A, slik entreprenøren beskriver den.',
  EQUINOR: 'Operatørens egne opplysninger om fjerningen av Heimdal og Veslefrikk.',
  NORSKPETROLEUM_VALHALL: 'Valhall-feltets opprinnelige innretninger og produksjonsstart.',
  MARCHETTI: 'Energibruk og miljøvirkninger når oljeplattformer avvikles.',
  LEFDAL: 'Et norsk datasenter kjølt med sjøvann fra fjorden gjennom varmevekslere og en lukket ferskvannskrets.',
  LEFDAL_ABOUT: 'Datasenteret ligger i en gruve som allerede fantes.',
  NRK_LEFDAL: 'Lefdal-gruven og den tidligere olivinutvinningen, i pressen.',
  MICROSOFT: 'Microsofts forsøk med et datasenter på havbunnen i Nordsjøen.',
  CHIN: 'Forskning på flytende og offshore datasentre.',
  GREENMOUNTAIN: 'Overskuddsvarme fra et datasenter brukes i et fiskeoppdrett på Rjukan.',
  GATES: 'Hvordan en liten industrikonstruksjon på havbunnen ble kolonisert i løpet av 860 dager.',
  OSPAR_1998: 'Hovedregelen om at nedlagte installasjoner skal fjernes, og definisjonen som åpner for annen godkjent bruk.',
  OSPAR_2024: 'Den siste endringen av vedtak 98/3.',
  OSPAR: 'En samlet lesetekst av vedtak 98/3 med endringen fra 2024.',
  PETROL: 'Avslutningsplan og vedtak om disponering: der norsk lov nevner annen bruk av innretninger.',
  JORGENSEN_2012: 'Hvordan Brent Spar-saken førte til forbudet i OSPAR 98/3 (forskning, lagt til etter eksamen).',
  OWIC_2026: 'En juridisk tolkning av når en gjenbrukt plattform ikke regnes som nedlagt (ikke bindende, lagt til etter eksamen).',
  THOMMESSEN_2022: 'Norsk rett om annen bruk av innretninger og ansvaret for fjerning (juridisk oversikt, lagt til etter eksamen).',
  REGJ: 'Regjeringens varslede konsesjonsordning for datasentre.',
  MENON: 'Økonomiske sider ved den norske datasenternæringen.',
  REGJ_NEWS: 'Departementets omtale av Menon-rapporten.',
  MURRAY: 'Hvorfor en interaktiv fortelling: innlevelse, handlingsrom og forvandling.',
  MANOVICH: 'Hva visualisering er: å ordne data i rom.',
  SKAALAND: 'Visualisering i norske infrastrukturprosjekter og i møtet med publikum.',
  GAWLIKOWSKA: 'En immersiv visualisering av energiinfrastruktur som ble brukt til medvirkning.',
  STADTMANN: 'Hva en digital tvilling er, og hvorfor denne presentasjonen ikke er det.',
};
// plain-language kind of source (the classification, without jargon)
const KIND = { HIS: 'Historisk dokumentasjon', STA: 'Offisiell statistikk og faktaside', ANA: 'Bestilt analyse', REG: 'Regelverk', FOR: 'Forskning', PRE: 'Forskning, ikke fagfellevurdert', OPR: 'Virksomhetens egne opplysninger', POL: 'Varslet politikk', MED: 'Pressedekning', JUR: 'Juridisk tolkning, ikke bindende' };
// retrieval logs, not substance: these go to the technical register
const TECHNICAL = /HTTP|\b40[0-9]\b|svarte med|søkeresultat|søkesammendrag|DOI-registeret|ikke åpnet her|Siden er ikke åpnet|ble ikke hentet|ikke hentet/i;
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return 'kilden'; } };
const firstSentence = s => (String(s).match(/^.*?[.!?»](\s|$)/) || [String(s)])[0].trim();

function entry(id) {
  const r = REFS[id]; if (!r) return '';
  const who = r.author || r.site || '', title = r.title.startsWith('[') ? (r.site || who || 'Uten tittel') : r.title;
  const summaryWho = who.includes(' og ') ? who.split(',')[0] + ' mfl.' : who;
  const rel = RELEVANCE[id] || firstSentence(r.note || r.via || '');
  const incomplete = r.bib !== 'verified' || r.opened === false || (r.gap && !TECHNICAL.test(r.gap));
  const techOnly = r.gap && TECHNICAL.test(r.gap);
  const kind = `${KIND[r.evid] || EVID[r.evid]}${r.role === 'secondary' ? ', omtale' : ''}`;
  const link = r.url ? `<a class="src" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Originalkilden på ${esc(host(r.url))}</a>` : '';
  const rows = [
    `<p class="aref">${refLine(id)}</p>`,
    link ? `<p class="alink">${link}</p>` : '',
    r.note ? `<p class="adoc"><span class="lab">Dokumenterer</span>${esc(r.note)}</p>` : '',
    r.limit ? `<p class="alim"><span class="lab">Begrensninger</span>${esc(r.limit)}</p>` : '',
    r.gap && !techOnly ? `<p class="alim"><span class="lab">Ikke fullstendig gjennomgått</span>${esc(r.gap)}</p>` : '',
    techOnly ? `<p class="alim"><span class="lab">Ikke fullstendig gjennomgått</span>Detaljene står i det tekniske forskningsregisteret.</p>` : '',
    r.via && !TECHNICAL.test(r.via) ? `<p class="adoc"><span class="lab">Grunnlag</span>${esc(r.via)}</p>` : '',
    `<p class="ause">Brukt i ${r.use.map(u => USE[u]).join(', ')}${r.opened && r.read ? ` · lest ${esc(r.read)}` : ''}${r.bib !== 'verified' ? ` · ${BIB[r.bib].toLowerCase()}` : ''}</p>`,
  ].join('');
  return `<details class="src-e${incomplete ? ' inc' : ''}" id="ref-${id}" tabindex="-1"><summary><span class="st-t">${esc(title)}</span><span class="st-m">${esc(summaryWho)}${who ? ' · ' : ''}${esc(r.year)}<span class="st-k">${esc(kind)}${incomplete ? ' · ikke fullstendig gjennomgått' : ''}</span></span><span class="st-r">${esc(rel)}</span></summary><div class="src-b">${rows}</div></details>`;
}

export function themesNav() { return THEMES.map(t => `<button type="button" class="toc" data-section="th-${t.id}">${esc(t.title)}</button>`).join(''); }
export function sourcesHtml() {
  const placed = new Set(THEMES.flatMap(t => t.ids));
  const rest = Object.keys(REFS).filter(id => !placed.has(id));          // a source added later and not yet given a theme is never lost
  return THEMES.map(t => `<section class="theme" id="sec-th-${t.id}"><h3 class="th">${esc(t.title)}</h3><p class="th-i">${esc(t.intro)}</p>${t.ids.filter(id => REFS[id]).map(entry).join('')}</section>`).join('')
    + (rest.length ? `<section class="theme"><h3 class="th">Øvrige kilder</h3>${rest.map(entry).join('')}</section>` : '');
}
// the technical research register: every retrieval note and log, word for word
export function technicalHtml() {
  const rows = Object.entries(REFS).filter(([, r]) => (r.gap && TECHNICAL.test(r.gap)) || (r.via && TECHNICAL.test(r.via)) || r.opened === false)
    .map(([id, r]) => `<div class="treg"><b>${esc(inText(id))}</b>${r.opened === false ? '<span>Ikke åpnet i dette prosjektet.</span>' : ''}${r.via ? `<span>Grunnlag: ${esc(r.via)}</span>` : ''}${r.gap ? `<span>Merknad: ${esc(r.gap)}</span>` : ''}</div>`).join('');
  return `<p class="th-i">Hentingsforsøk, feilmeldinger og grunnlaget for hver oppføring, ordrett. Dette er arbeidsnotater, ikke funn.</p>${rows}`;
}
