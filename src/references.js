// References in Chicago Author-Date style (Norwegian punctuation), kept apart on several axes:
//   bib    = bibliographic verification: are title, authors, year, volume, number, DOI right? ('verified' | 'partial' | 'unverified')
//   evid   = what kind of evidence the source is: STA official statistics and fact pages, ANA commissioned analysis (consultancy report
//            for a ministry), REG regulation, FOR peer-reviewed research, PRE preprint (not peer reviewed), OPR reported by the
//            operator or company itself, POL announced policy, MED secondary news reporting. A source can be bibliographically
//            verified and still be an operator's own claim: the two are shown separately and never merged.
//   role   = 'primary' (the document that makes the statement) or 'secondary' (reporting about it). A secondary source is never the
//            only support for a number in the narrative.
//   opened = was the source itself opened and read in THIS project (30 November 2026)? An access date ("Lest ...") is printed only for
//            sources that were opened, and only for web pages, reports, preprints and statistics; journal articles with a DOI carry none.
//            `opened:false` = not opened here. `via` then says what the entry rests on (Ingrid's own audit, a search result, the
//            consolidated text). Such an entry stays marked incomplete. No title, author, date or address is filled in from memory.
//   use    = where the source is used: 'pitch' (cited in the written pitch), 'reflection' (cited in the academic reflection),
//            'archive' (the expanded interactive research archive, which includes the chapter texts). Unopened leads are in LEADS.
// Project assumptions and the fictional conditions of the examination case are NOT references. They are ASSUMPTIONS (below).
// The written pitch and reflection are not edited by this project. Where they cite a source in a form that this file cannot match, the
// difference is recorded in `gap`, not smoothed over.

const READ = '30. november 2026', READ2 = '1. desember 2026';

export const REFS = {
  // the communication research behind the medium (verified 3 Dec 2026, ACADEMIC_REFERENCE_VERIFICATION.md); used in the reflection
  MANOVICH: {
    type: 'article', evid: 'FOR', role: 'primary', bib: 'verified', opened: true, use: ['reflection', 'archive'], text: 'Manovich 2011',
    author: 'Manovich, Lev', year: '2011', title: 'What Is Visualisation?', journal: 'Visual Studies', vol: '26', issue: '1', pages: '36–49', url: 'https://doi.org/10.1080/1472586X.2011.548488',
    note: 'Visualisering som reduksjon av data og bruk av rom, og «direct visualization» som bevarer det opprinnelige materialet (forfatterens manuskript s. 5, 12 og 20).',
    limit: 'Analyserer former og prinsipper; måler ikke virkning på et publikum. Sidetallene er manuskriptets, ikke tidsskriftets.',
  },
  MURRAY: {
    type: 'book', evid: 'FOR', role: 'primary', bib: 'verified', opened: false, use: ['archive'], text: 'Murray 1998',
    author: 'Murray, Janet H.', year: '1998', title: 'Hamlet on the Holodeck: The Future of Narrative in Cyberspace', container: 'Cambridge, MA: MIT Press',
    note: 'Supplerende forskning i det utvidede arkivet; ikke sitert i den endelige skriftlige refleksjonen. Interaktiv digital fortelling har egne estetiske egenskaper: innlevelse (immersion), handlingsrom (agency) og forvandling (transformation).',
    limit: 'Førsteutgaven kom på Free Press i 1997; 1998 er MIT Press-utgaven. Boken er ikke lest i dette prosjektet, og sidetall er ikke kontrollert.',
  },
  SKAALAND: {
    type: 'article', evid: 'FOR', role: 'primary', bib: 'verified', opened: false, use: ['reflection', 'archive'], text: 'Skaaland og Pitera 2021',
    author: 'Skaaland, Eivind, og Kelly Pitera', year: '2021', title: 'Investigating the Use of Visualization to Improve Public Participation in Infrastructure Projects: How Are Digital Approaches Used and What Value Do They Bring?', journal: 'Urban, Planning and Transport Research', vol: '9', issue: '1', pages: '171–185', url: 'https://doi.org/10.1080/21650020.2021.1887757',
    note: 'Hvordan visualiseringer brukes for å vise infrastrukturprosjekter til publikum i norsk infrastrukturbransje (open access, CC BY 4.0).',
    limit: 'Fulltekst ikke lest i dette prosjektet (forlaget avviser automatisk tilgang); ingen sitater eller sidetall herfra.',
  },
  GAWLIKOWSKA: {
    type: 'article', evid: 'FOR', role: 'primary', bib: 'verified', opened: true, use: ['reflection', 'archive'], text: 'Gawlikowska mfl. 2018',
    author: 'Gawlikowska, Anna P., Marcello Marini, Ndoana Chokani og Reza S. Abhari', year: '2018', title: 'Visualisation and Immersion Dome Experience for Inspired Participation', journal: 'Journal of Sustainable Development of Energy, Water and Environment Systems', vol: '6', issue: '1', pages: '67–77', url: 'https://doi.org/10.13044/j.sdewes.d5.0165',
    note: 'En immersiv 360-graders visualisering av vindkraft ble laget for å formidle fordeler og risiko og styrke deltakelsen (s. 69). «57% of the interviewed participants» fikk et mer positivt syn etter demonstrasjonen (s. 67, 73).',
    limit: 'Selvrapportert, én demonstrasjon, ingen kontrollgruppe; gjelder vindkraft, ikke datasentre. Publikum syntes forestillingen var «too long» (s. 73).',
  },
  STADTMANN: {
    type: 'chapter', evid: 'FOR', role: 'primary', bib: 'verified', opened: true, use: ['archive'], text: 'Stadtmann mfl. 2023',
    author: 'Stadtmann, Florian, Henrik Andreas Gusdal Wassertheurer og Adil Rasheed', year: '2023', title: 'Demonstration of a Standalone, Descriptive, and Predictive Digital Twin of a Floating Offshore Wind Turbine', container: 'I Proceedings of the ASME 2023 42nd International Conference on Ocean, Offshore and Arctic Engineering (OMAE2023), bd. 8, V008T09A039. American Society of Mechanical Engineers', url: 'https://doi.org/10.1115/OMAE2023-103112',
    note: 'Supplerende forskning i det utvidede arkivet; ikke sitert i den endelige skriftlige refleksjonen. Definerer en digital tvilling og en skala fra 0 (frittstående) til 5 (autonom). Circular Compute Norway er en interaktiv konseptuell visualisering uten data fra en fysisk installasjon, ikke en operativ digital tvilling.',
    limit: 'Sitater og sidetall fra forfatterversjonen på arXiv (2304.01093). Sammendraget sier «prescriptive», tittelen «predictive».',
  },
  SSB: {
    type: 'statistics', evid: 'STA', role: 'primary', bib: 'verified', opened: true, read: READ, use: ['pitch', 'archive'], text: 'Statistisk sentralbyrå 2026',
    author: 'Statistisk sentralbyrå', year: '2026', title: 'Avfallsregnskapet', date: 'Oppdatert 24. mars 2026',
    url: 'https://www.ssb.no/natur-og-miljo/avfall/statistikk/avfallsregnskapet',
    note: 'Tall for 2024: 10 969 000 tonn avfall i alt, 1 911 000 fra industri, 2 812 000 fra bygge- og anleggsvirksomhet, 564 000 tonn metall.',
  },
  // OSPAR (3 Dec, Ingrid's decision): three entries, kept apart. The two OFFICIAL decisions (retrieved and read 3 Dec 2026) and the
  // consolidated text, which OSPAR itself marks as non-official. Pitch and reflection cite «OSPAR Commission 1998» and «2024»: those are the
  // official entries OSPAR_1998 and OSPAR_2024.
  OSPAR_1998: {
    type: 'report', evid: 'REG', role: 'primary', bib: 'verified', opened: true, read: '3. desember 2026', use: ['pitch', 'reflection', 'archive'], text: 'OSPAR Commission 1998',
    author: 'OSPAR Commission', year: '1998', title: 'OSPAR Decision 98/3 on the Disposal of Disused Offshore Installations', container: 'Ministerial Meeting of the OSPAR Commission, Sintra, 22–23 juli 1998 (OSPAR 98/14/01, Annex 33). Offisielt vedtak',
    url: 'https://www.ospar.org/documents?v=6875',
    note: 'Punkt 1: «"disused offshore installation" means an offshore installation, which is neither a. serving the purpose of offshore activities for which it was originally placed within the maritime area, nor b. serving another legitimate purpose in the maritime area authorised or regulated by the competent authority of the relevant Contracting Party». Punkt 2: «The dumping, and the leaving wholly or partly in place, of disused offshore installations within the maritime area is prohibited.» En installasjon som tjener et annet legitimt formål, godkjent eller regulert av myndighetene, regnes altså ikke som «disused».',
    limit: 'Gjenbruk forutsetter en slik godkjenning; den er ikke automatisk tillatt, og et offshore datasenter har ingen slik godkjenning.',
  },
  OSPAR_2024: {
    type: 'report', evid: 'REG', role: 'primary', bib: 'verified', opened: true, read: '3. desember 2026', use: ['pitch', 'reflection', 'archive'], text: 'OSPAR Commission 2024',
    author: 'OSPAR Commission', year: '2024', title: 'OSPAR Decision 2024/01 amending OSPAR Decision 98/3 on the Disposal of Disused Offshore Installations', container: 'OSPAR 24/15/01, Annex 15. Offisielt vedtak, i kraft 14. januar 2025',
    url: 'https://www.ospar.org/documents?v=57706',
    note: 'Endrer bare definisjonen av «concrete installation» (innholdet i cellene i understellet er ikke en del av installasjonen). Punkt 1(b) og punkt 2 i vedtak 98/3 er uendret.',
  },
  OSPAR: {
    type: 'report', evid: 'REG', role: 'secondary', bib: 'verified', opened: true, read: READ, use: ['archive'], text: 'OSPAR Commission u.å.',
    author: 'OSPAR Commission', year: 'u.å.', title: 'OSPAR Decision 98/3 on the Disposal of Disused Offshore Installations (as amended by OSPAR Decision 2024/01), consolidated text', container: 'Konsolidert tekst, av OSPAR selv merket «non-official»',
    url: 'https://www.ospar.org/documents?v=57705',
    via: 'Den konsoliderte teksten innarbeider vedtak 2024/01 i vedtak 98/3 for å gjøre det lettere å lese. Den er ikke et offisielt dokument: de offisielle vedtakene er OSPAR_1998 og OSPAR_2024 over. Ordlyden i punkt 1(b) og punkt 2 er den samme i begge.',
  },
  PETROL: {
    type: 'law', evid: 'REG', role: 'primary', bib: 'verified', opened: true, read: READ, use: ['pitch', 'archive'], text: 'petroleumsloven 1996',
    author: '', year: '1996', title: 'Lov om petroleumsvirksomhet (petroleumsloven)', container: 'Lov av 29. november 1996 nr. 72', site: 'Lovdata',
    url: 'https://lovdata.no/dokument/NL/lov/1996-11-29-72',
    note: 'Lest: § 5-1 og § 5-3. Siden viser ikke dato for gjeldende versjon.',
  },
  LEFDAL: {
    type: 'web', evid: 'OPR', role: 'primary', bib: 'verified', opened: true, read: READ, use: ['pitch', 'archive'], text: 'Lefdal Mine Data Centers u.å.',
    author: 'Lefdal Mine Data Centers', year: 'u.å.', title: 'Cooling', site: 'Lefdal Mine Data Centers',
    url: 'https://www.lefdalmine.com/data-center/cooling',
    note: 'Operatørens egen side. Opplysningene om fjorden, PUE 1,08 til 1,15 og miljøvirkningen er operatørens egne og ikke uavhengig målt.',
  },
  GREENMOUNTAIN: {
    type: 'web', evid: 'OPR', role: 'primary', bib: 'verified', opened: true, read: READ, use: ['pitch', 'archive'], text: 'Green Mountain u.å.',
    author: 'Green Mountain', year: 'u.å.', title: 'Heat reuse', site: 'Green Mountain',
    url: 'https://greenmountain.no/sustainability/heat-reuse/',
    note: 'Operatørens egen side.',
  },
  MICROSOFT: {
    type: 'web', evid: 'OPR', role: 'primary', bib: 'verified', opened: true, read: READ, use: ['pitch', 'archive'], text: 'Microsoft u.å.',
    author: 'Microsoft', year: 'u.å.', title: 'Project Natick', site: 'Microsoft Research',
    url: 'https://www.microsoft.com/en-us/research/project/natick/',
    via: 'Adressen er den som ble åpnet. Den eldre adressen natick.research.microsoft.com sender videre hit.',
    note: 'Siden oppgir feilraten «one-eighth that of the land-based control group» og viser «after its North Sea mission». Den oppgir ikke 9. juli 2020, antall servere, dyp eller varighet, og har ingen oppdateringsdato.',
  },
  GATES: {
    type: 'article', evid: 'FOR', role: 'primary', bib: 'verified', opened: true, use: ['pitch', 'archive'], text: 'Gates et al. 2019',
    author: 'Gates, Andrew R., Tammy Horton, Amanda Serpell-Stevens, Chester Chandler, Laura J. Grange, Katleen Robert, Alexander Bevan og Daniel O. B. Jones',
    year: '2019', title: 'Ecological Role of an Offshore Industry Artificial Structure', journal: 'Frontiers in Marine Science', vol: '6', pages: '675',
    url: 'https://doi.org/10.3389/fmars.2019.00675',
    note: 'Fagfellevurdert. En beskyttelseskonstruksjon på 3,6 × 3,6 m ble undersøkt etter 860 dager på 147 m dyp vest for Shetland. Hydroidedekningen var i snitt 44,2 % på øvre paneler og 15,9 % på nedre paneler (Gates mfl. 2019, tabell 5).',
    limit: 'Studien gjelder en liten konstruksjon. Artikkelen etablerer ikke en årsakssammenheng mellom konstruksjonen og fiskemengden. Virkningene av en hel plattform med kjøling og varme besvares ikke av studien.',
  },
  MARCHETTI: {
    type: 'article', evid: 'FOR', role: 'primary', bib: 'verified', opened: true, use: ['archive'], text: 'Marchetti, Corvaro og Rossi 2025',
    author: 'Marchetti, Barbara, Francesco Corvaro og Marta Rossi',
    year: '2025', title: 'Energy Implications and Environmental Analysis of Oil Rigs Decommissioning Options Using LCA Methodology', journal: 'Energies', vol: '18', issue: '13', pages: '3372',
    url: 'https://doi.org/10.3390/en18133372',
    note: 'Fagfellevurdert, publisert 26. juni 2025 (MDPI). Livsløpsanalyse av én plattform. Resultatene avhenger av antatt gjenvinningsgrad.',
  },
  CHERTOW: {
    type: 'article', evid: 'FOR', role: 'primary', bib: 'verified', opened: false, use: ['pitch', 'reflection'], text: 'Chertow 2000',
    author: 'Chertow, Marian R.', year: '2000', title: 'Industrial Symbiosis: Literature and Taxonomy', journal: 'Annual Review of Energy and the Environment', vol: '25', issue: '1', pages: '313–337',
    url: 'https://doi.org/10.1146/annurev.energy.25.1.313',
    via: 'Bibliografiske opplysninger kontrollert mot Crossref (DOI-registeret) 30. november 2026.',
    gap: 'Hovedteksten er ikke lest, fordi forlagets side (Annual Reviews) svarte med HTTP 403. Sammendraget er lest 7. desember 2026 i OpenAlex-oppføringen for DOI-en: tradisjonelt atskilte virksomheter utveksler materialer, energi, vann og biprodukter, og geografisk nærhet er en nøkkel.',
    note: 'Teoretisk grunnlag for industriell symbiose. Ikke empirisk belegg for dette prosjektet.',
  },
  HEEREMA: {
    type: 'press', evid: 'OPR', role: 'primary', bib: 'partial', opened: true, read: READ, use: ['archive'], text: 'Heerema 2021',
    author: 'Heerema Marine Contractors', year: '2021', title: 'Heerema Wins Equinor Removal, Dismantling, and Recycling Contract', date: 'Pressemelding, 18. mars 2021, Leiden',
    url: 'https://heerema.com/news/heerema-wins-equinor-removal-dismantling-and-recycling-contract',
    note: 'Entreprenørens og operatørens egne opplysninger, kontrollert mot siden 3. desember 2026: kontrakten gjelder Heimdal-feltets hovedplattform med understell (stigerørsplattformen med forbehold om en karensperiode) og brønnhodeplattformen Veslefrikk A; «approximately 98 percent of the material will be recycled primarily into steel».',
  },
  REGJ: {
    type: 'press', evid: 'POL', role: 'primary', bib: 'verified', opened: true, read: READ, use: ['pitch', 'reflection', 'archive'], text: 'Digitaliserings- og forvaltningsdepartementet og Energidepartementet 2026',
    author: 'Digitaliserings- og forvaltningsdepartementet og Energidepartementet', year: '2026',
    title: 'Regjeringen vil ha en kontrollert vekst av samfunnsnyttige datasentre i Norge', date: 'Pressemelding, 9. november 2026', site: 'regjeringen.no',
    url: 'https://www.regjeringen.no/no/aktuelt/regjeringen-vil-ha-en-kontrollert-vekst-av-samfunnsnyttige-datasentre-i-norge/id3192054/',
    note: 'Pressemeldingen har ikke eget nummer. «Regjeringen tar sikte på å innføre en konsesjonsordning for eksisterende og framtidige datasentre». Ordningen er varslet, ikke vedtatt eller utformet. «Hovedprinsippene» skal komme «til høsten»: året står ikke i setningen.',
  },
  MENON: {
    type: 'report', evid: 'ANA', role: 'primary', bib: 'verified', opened: true, read: READ, use: ['archive'], text: 'Menon Economics 2026',
    author: 'Menon Economics', year: '2026', title: 'Økonomiske aspekter ved den norske datasenternæringen', container: 'Menon-publikasjon nr. 129. På oppdrag for Digitaliserings- og forvaltningsdepartementet. Forord datert september 2026. Lagt ut på regjeringen.no 29. oktober 2026',
    url: 'https://www.regjeringen.no/contentassets/7d1bb1a439c049adbbad8073f5b3e10f/menon-rapport-okonomiske-aspekter-ved-den-norske-datasenternaringen.pdf',
    via: 'Hele PDF-en (115 PDF-sider, trykt paginering 1 til 113) er hentet og lest som tekst. Dokumentsiden er https://www.regjeringen.no/no/dokumenter/okonomiske-aspekter-ved-den-norske-datasenternaringen/id3186923/.',
    note: 'Bestilt utredning for departementet, ikke fagfellevurdert. Forbrukstallet er Menons beregning fra Elhubs døgnrapporterte data (hentet 24.06.2026); med timesrapporterte data blir tallet 3,1 TWh.',
  },
  REGJ_NEWS: {
    type: 'press', evid: 'POL', role: 'secondary', bib: 'partial', opened: true, read: READ, use: ['archive'], text: 'Digitaliserings- og forvaltningsdepartementet 2026a',
    author: 'Digitaliserings- og forvaltningsdepartementet', year: '2026a', title: 'Ny rapport: Økonomiske sider ved datasenternæringen', date: 'Nyhet, 29. oktober 2026', site: 'regjeringen.no',
    url: 'https://www.regjeringen.no/id3186921/',
    note: 'Departementets sammendrag av Menon-rapporten. Tallene i kapitteltekstene er kontrollert mot selve rapporten (se Menon Economics 2026).',
    gap: 'Tittelens stavemåte er gjengitt slik oppslagsverktøyet leste den («datasentersenternæringen» i ett svar, «datasenternæringen» i kapitteltekstens kildelinje). Kontroller mot siden.',
  },
  CHIN: {
    type: 'preprint', evid: 'PRE', role: 'primary', bib: 'verified', opened: true, read: READ, use: ['archive'], text: 'Chin, Zhang og Venkateshkumar 2026',
    author: 'Chin, Cheng Siong, Jianhua Zhang og M. Venkateshkumar', year: '2026',
    title: 'Computing at Sea: Floating and Offshore Data Centres as a Pathway to Sustainable AI Infrastructure', container: 'arXiv:2609.12511v1, innsendt 11. september 2026',
    url: 'https://arxiv.org/abs/2609.12511',
    note: 'Upublisert preprint, ikke fagfellevurdert. «Thermal effluent from seawater cooling loops, typically 3–5°C above ambient, is comparable to existing industrial marine discharges» (kapittel V) står uten måling, modell eller henvisning, og artikkelen har ikke et metodekapittel. Tallet er en generell påstand om «seawater cooling loops» og «open-water sites» og gjelder ikke et bestemt anlegg, en dybde eller et sted. I samme kapittel: «negligible perturbation relative to natural ocean heat fluxes at open-water sites», med forbehold om lokale temperaturavvik i lukkede og halvlukkede vannmasser.',
  },
  // ---- historical documentation read on 1 December 2026 (the telephone kiosk and Hæggernes Valsemølle) ----
  TELENOR_FORM: {
    type: 'web', evid: 'HIS', role: 'primary', bib: 'verified', opened: true, read: READ2, use: ['archive'], text: 'Telenor Kulturarv 2016a',
    author: 'Telenor Kulturarv', year: '2016a', title: 'Telefonkioskens form', site: 'Telenor Kulturarv',
    url: 'https://telenorkulturarv.no/telefonkioskene/form/',
    via: 'Tegningene lastet ned fra siden og åpnet: «tegninger 1933–38» (24 tegneark; TV-950 «Telefonkiosk» og TV-978 «Tak for telefonkiosk», Telegrafverkets hovedverksted, Oslo).',
    note: 'Telenors egen historiske dokumentasjon. Siden oppgir 1933–1938-utgaven til om lag 2500 mm og 850 kg, med tak av jern sveiset i skjøtene og ytterplater bøyd rundt skjelettet, og ordet TELEFON i platen. Siden viser ingen publiseringsdato (© 2016 Telenor ASA) og er selv uenig med seg selv om siste periode (1959–1973 mot 1970–1973).',
  },
  TELENOR_IKON: {
    type: 'web', evid: 'HIS', role: 'primary', bib: 'verified', opened: true, read: READ2, use: ['archive'], text: 'Telenor Kulturarv 2016b',
    author: 'Telenor Kulturarv', year: '2016b', title: 'Å designe et ikon', site: 'Telenor Kulturarv',
    url: 'https://telenorkulturarv.no/telefonkioskene/designe-et-ikon',
    note: 'Arkitekt Georg Fredrik Fasting, konkurranse høsten 1932 (forslaget «RIKS», 93 bidrag), opprinnelig «en kraftig rød farge, men ikke så skinnende som signalrød», lyst TELEFON-skilt synlig fra alle fire sider. Siden nevner ingen ombruk som bibliotek.',
  },
  FOLKEMUSEUM: {
    type: 'web', evid: 'HIS', role: 'primary', bib: 'verified', opened: true, read: READ2, use: ['archive'], text: 'Norsk Folkemuseum u.å.',
    author: 'Norsk Folkemuseum', year: 'u.å.', title: 'Byens infrastruktur', site: 'Norsk Folkemuseum',
    url: 'https://norskfolkemuseum.no/byens-infrastruktur',
    note: 'Kiosken «Riks», Oslo 1933, tegnet av Georg Fredrik Fasting (1903–1987); de eldste var «funkisrøde» med blåsvart interiør og trådglass; i 2007 ble 100 kiosker vernet etter avtale mellom Riksantikvaren og Telenor.',
  },
  NRK_LEFDAL: {
    type: 'web', evid: 'MED', role: 'secondary', bib: 'verified', opened: true, read: '2. desember 2026', use: ['pitch', 'archive'], text: 'Djukastein og Løset 2021',
    author: 'Djukastein, Bjørne Østrem, og Oddleif Løset', year: '2021', title: 'Nasjonale superdatamaskiner skal inn i gruver', date: 'Publisert 5. november 2021', site: 'NRK Vestland',
    url: 'https://www.nrk.no/vestland/nasjonale-superdatamaskiner-skal-inn-i-gruver-1.15718635',
    note: '«Det ligg i gamle Lefdal gruve mellom Måløy og Nordfjordeid i Vestland fylke.» «Tidlegare har gruva vore nytta til utvinning av mineralet olivin.»',
    gap: 'Journalistisk kilde, ikke en geologisk eller historisk fagkilde. Lefdals egen side sier bare «The mine was already in place» og adressen 6700 Måløy.',
  },
  LEFDAL_ABOUT: {
    type: 'web', evid: 'OPR', role: 'primary', bib: 'partial', opened: true, read: '2. desember 2026', use: ['archive'], text: 'Lefdal Mine Data Centers u.å.b',
    author: 'Lefdal Mine Data Centers', year: 'u.å.', title: 'The Norwegian Solution', date: 'Ingen dato oppgitt', site: 'lefdalmine.com',
    url: 'https://www.lefdalmine.com/about/',
    note: '«The mine was already in place, and the material required to build out capacity is limited.» Adresse: 6700 Måløy.',
    gap: 'Operatørens egen side. Nevner ikke olivin eller Nordfjord.',
  },
  NRK_KIOSK: {
    type: 'web', evid: 'MED', role: 'secondary', bib: 'partial', opened: true, read: READ2, use: ['archive'], text: 'NRK 2023',
    author: 'NRK', year: '2023', title: 'Telefonkiosken fyller 90 år – snart kan den få lyden tilbake', date: 'Publisert 25. november 2023', site: 'NRK',
    url: 'https://www.nrk.no/dokumentar/xl/telefonkiosken-fyller-90-ar-_-snart-kan-den-fa-lyden-tilbake-1.16623249',
    note: '«Det ble bestemt at 100 kiosker i landet skulle vernes og ivaretas.» «På fire år har 125 lesekiosker dukket opp over hele landet.» Hver lesekiosk kobles til en «fadder».',
    gap: 'Tekstforfatter er ikke oppgitt på siden (fotojournalist Kristoffer Søvik er oppført). Lesekioskene er ikke oppgitt å være de vernede kioskene alle sammen.',
  },
  SELHISTORIE: {
    type: 'web', evid: 'MED', role: 'secondary', bib: 'partial', opened: true, read: READ2, use: ['archive'], text: 'Bakke u.å.',
    author: 'Bakke, Per Erling', year: 'u.å.', title: 'Telefonkiosken ble lesekiosk', site: 'Selhistorie',
    url: 'https://www.selhistorie.no/artikkel.php?id=626',
    note: 'Kiosken ved Otta skysstasjon åpnet som lesekiosk fredag 1. oktober 2021 (Ottamartnan): «Sett fra deg en bok du har lest, og ta med en ny hjem.»',
    gap: 'Publiseringsdato er ikke oppgitt (hendelsen er 1. oktober 2021). Artikkelen sier ikke om ombruket kan tilbakeføres.',
  },
  BYANTIKVAREN: {
    type: 'report', evid: 'HIS', role: 'primary', bib: 'verified', opened: true, read: READ2, use: ['archive'], text: 'Byantikvaren i Bergen 2006',
    author: 'Byantikvaren i Bergen', year: '2006', title: 'Kulturminnegrunnlag for Kommunedelplan Bergen Havn', container: 'Bergen kommune, 124 PDF-sider',
    url: 'https://www.bergen.kommune.no/api/rest/filer/V91391',
    via: 'Lest: s. 68 (PDF-side 69: den første dampmøllebygningen i Norge, Hegreneset, 1868) og s. 94 til 96 (PDF-side 95 til 97: Hæggernes Valsemølle, bygg A til J, Krutthuset).',
    note: '«Tidligere Høggernes Valsemølle består til sammen av 10 bygninger oppført over et tidsrom på nesten 200 år. Den eldste bygningen er fra ca 1800 og den sist oppførte bygningen er fra 1982.» Anlegget «var i drift like til 1992». Bygg A til J er oppgitt med år og materiale (se revisjonspunkt A40).',
    gap: 'Skannet tekst har ødelagte æ, ø og å i utdraget. Kildene er uenige om enkelte årstall og om nedleggelsen (se A40). Tegninger og plan er ikke lest.',
  },
  WIKI_VALSEMOLLE: {
    type: 'web', evid: 'MED', role: 'secondary', bib: 'partial', opened: true, read: READ2, use: ['archive'], text: 'Wikipedia 2025',
    author: 'Wikipedia', year: '2025', title: 'Hæggernes valsemølle', date: 'Sist redigert 16. februar 2025', site: 'no.wikipedia.org',
    url: 'https://no.wikipedia.org/wiki/H%C3%A6ggernes_valsem%C3%B8lle',
    note: 'Tertiærkilde. Oppgir nedleggelse i 1992 og andre årstall for flere bygninger enn Byantikvaren (Gamle mølle 1860, Gamle kornsilo 1899, Nye kornsilo 1943 til 1952, Nye mølle 1970).',
    gap: 'Forfatter er ikke oppgitt. Bruk bare til å vise uenigheten mellom kildene.',
  },  // ---- 7 Dec 2026: EQUINOR opened (docs/portfolio-2026-12-05/package/SOURCE_VERIFICATION_2026-12-07.md); the rest not opened here ----
  EQUINOR: {
    type: 'press', evid: 'OPR', role: 'primary', bib: 'verified', opened: true, read: '7. desember 2026', use: ['archive'], text: 'Equinor 2021',
    author: 'Equinor', year: '2021', title: 'Life of Heimdal gas centre extended to 2023', date: 'Nyhet, 17. juni 2021', site: 'equinor.com',
    url: 'https://www.equinor.com/news/archive/20210617-heimdal-extended-2023',
    note: 'Lest på siden 7. desember 2026: kontraktene for fjerning gikk til Heerema, «the same company that installed the Heimdal platform on the field in 1985». Driften ble forlenget «to 2023», og plattformene skulle fjernes «in the period 2025-2027».',
    gap: 'Operatørens egen opplysning fra 2021. Store norske leksikon (oppdatert 2. september 2026) oppgir at plattformene planlegges fjernet innen utløpet av 2028.',
  },
  NORSKPETROLEUM_VALHALL: {
    type: 'web', evid: 'STA', role: 'primary', bib: 'verified', opened: true, read: '3. desember 2026', use: ['archive'], text: 'Norsk Petroleum u.å.',
    author: 'Norsk Petroleum', year: 'u.å.', title: 'Field: Valhall', site: 'norskpetroleum.no',
    url: 'https://www.norskpetroleum.no/en/facts/field/valhall/',
    note: 'Lest på siden 3. desember 2026: «The production started in 1982» (produksjonsstart 30.09.1982); feltet ble «developed with three facilities for accommodation (QP), drilling (DP), and processing and compression (PCP)». Siden har ingen oppdateringsdato (bare «Data last synchronized»).',
    gap: 'Siden sier ingenting om avvikling eller fjerning av QP, DP og PCP, eller om en frist. Den tidligere oppføringen hadde en frist fra et søkeresultat; den er fjernet her (Ingrids beslutning 3. desember 2026).',
  },
  DCD_ORCADIAN_JUL: {
    type: 'web', evid: 'MED', role: 'secondary', bib: 'unverified', opened: false, use: ['archive'], text: 'DatacenterDynamics 2026a',
    author: 'DatacenterDynamics', year: '2026a', title: 'UK oil and gas firm plots 200MW gas powered offshore data center in North Sea', date: 'Juli 2026', site: 'DatacenterDynamics',
    url: 'https://www.datacenterdynamics.com/en/news/uk-oil-and-gas-firm-plots-200mw-gas-powered-offshore-data-center-in-north-sea/',
    via: 'Kontrollert i Ingrids egen gjennomgang: planen om et gassdrevet offshore datasenter ble lagt fram i juli 2026. Tittel og adresse er hentet fra et søkeresultat 7. desember 2026. Siden svarte HTTP 403 og er ikke åpnet her.',
    gap: 'Forfatter og eksakt dato er ikke hentet. Den foreslåtte kapasiteten på 200 MW er en foreslått kapasitet, ikke installert eller i drift. Selskapet har ikke tatt en investeringsbeslutning.',
  },
  DCD_ORCADIAN_OKT: {
    type: 'web', evid: 'MED', role: 'secondary', bib: 'unverified', opened: false, use: ['archive'], text: 'DatacenterDynamics 2026b',
    author: 'DatacenterDynamics', year: '2026b', title: 'Orcadian Energy terminates data center agreement for North Sea gas field - report', date: 'Oktober 2026', site: 'DatacenterDynamics',
    url: 'https://www.datacenterdynamics.com/en/news/orcadian-energy-terminates-data-center-agreement-for-north-sea-gas-field-report/',
    via: 'Kontrollert i Ingrids egen gjennomgang: Orcadian Energy avsluttet i oktober 2026 avtalen med en ikke navngitt amerikansk operatør. Tittel og adresse er hentet fra et søkeresultat 7. desember 2026. Siden svarte HTTP 403 og er ikke åpnet her.',
    gap: 'Forfatter og eksakt dato er ikke hentet. Selskapets børsmelding «Termination of joint development agreement» (5. oktober 2026) er bare sett som søkesammendrag: der er avtalen inngått 2. september 2026, og omfang og tidsplan passet ikke partnerens prioriteringer. Én sekundærkilde oppgir juli.',
  },
  TECHRADAR_AIKIDO: {
    type: 'web', evid: 'MED', role: 'secondary', bib: 'unverified', opened: false, use: ['archive'], text: 'TechRadar 2026',
    author: 'TechRadar', year: '2026', title: '[tittel ikke hentet]', site: 'TechRadar', url: '',
    via: 'Kontrollert i Ingrids egen gjennomgang: selskapet planla å teste en prototype på 100 kW utenfor norskekysten i Nordsjøen. Sekundærkilde, ikke åpnet her.',
    gap: 'Tittel, forfatter, dato og adresse er ikke hentet. Et søk 7. desember 2026 fant ingen TechRadar-artikkel om Aikido. Den opprinnelige reportasjen er IEEE Spectrum (Alexander C. Kaufman, «This Offshore Wind Turbine Will House a Data Center», 3. mars 2026), åpnet 7. desember 2026. Ingen kilde sier at prototypen er satt ut.',
  },
  TECHSPOT_AIKIDO: {
    type: 'web', evid: 'MED', role: 'secondary', bib: 'unverified', opened: false, use: ['archive'], text: 'TechSpot 2026',
    author: 'TechSpot', year: '2026', title: '[tittel ikke hentet]', site: 'TechSpot', url: '',
    via: 'Nevnt i Ingrids egen gjennomgang som sekundærkilde for Aikido. Ikke åpnet her.',
    gap: 'Tittel, forfatter, dato og adresse er ikke hentet.',
  },
  // ---- post-exam research, 7 Dec 2026 (Ingrid approved decision 8; docs/portfolio-2026-12-05/package/SOURCE_VERIFICATION_2026-12-07.md §6).
  //      Kept apart: regulation (OSPAR_*, PETROL) / peer-reviewed history (JORGENSEN_2012) / legal interpretation, not binding (JUR) /
  //      open questions and the project's proposed use (ASSUMPTIONS, groups 'open' and 'project'). Not part of the submitted exam. ----
  OWIC_2026: {
    type: 'report', evid: 'JUR', role: 'primary', bib: 'verified', opened: true, read: '7. desember 2026', use: ['archive'], text: 'OWIC 2026',
    author: 'Offshore Wind Industry Council (OWIC)', year: '2026', title: '1d Offshore Structure Repurposing Roadmap', container: 'OWEC Strategic Compensation Studies, rapport nr. 08. Utarbeidet av GoBe Consultants og Pinsent Masons LLP for programmet Offshore Wind Evidence and Change, ledet av The Crown Estate. Endelig utkast 20. februar 2026',
    url: 'https://owic.org.uk/media/sgdjgcpk/18754_offshore-ans-repurposing_v4-1.pdf',
    note: 'Lagt til etter eksamen, kildeverifisering 7. desember 2026. Kapittel 4.1 (trykte s. 23–25) siterer forbudet i punkt 2 og definisjonen i punkt 1 i OSPAR 98/3: en installasjon er «disused» bare hvis den ikke tjener «another legitimate purpose in the maritime area authorised or regulated by the competent authority». Forfatternes juridiske vurdering er at en plattform som tas i bruk til et nytt, godkjent formål (her kunstige hekkestrukturer for sjøfugl), ikke vil være en «disused offshore installation», og at et dispensasjonsvedtak etter vedtaket da ikke blir aktuelt. En aktuell industriell og juridisk parallell til Circular Compute Norways spørsmål om alternativ bruk.',
    limit: 'En juridisk tolkning fra et advokatfirma i et britisk program, ikke en rettsavgjørelse og ikke OSPARs eget standpunkt. Dokumentet er et utkast, og første fase i veikartet er nettopp å bekrefte tolkningen. Gjenbruken gjelder naturkompensasjon, ikke datasentre. Kilden sier ingenting om at et offshore datasenter vil regnes som et godkjent formål.',
  },
  JORGENSEN_2012: {
    type: 'article', evid: 'FOR', role: 'primary', bib: 'verified', opened: true, read: '7. desember 2026', use: ['archive'], text: 'Jørgensen 2012',
    author: 'Jørgensen, Dolly', year: '2012', title: 'OSPAR’s Exclusion of Rigs-to-Reefs in the North Sea', journal: 'Ocean & Coastal Management', vol: '58', pages: '57–61',
    url: 'https://doi.org/10.1016/j.ocecoaman.2011.12.012',
    via: 'Lest i forfatterens aksepterte manuskript (dolly.jorgensenweb.net). Bibliografiske opplysninger kontrollert mot OpenAlex 7. desember 2026.',
    note: 'Lagt til etter eksamen, kildeverifisering 7. desember 2026. Historisk studie: Greenpeaces protest mot senkingen av Brent Spar i 1995 førte til OSCOM-vedtak 95/1, som Norge og Storbritannia ikke sluttet seg til, og deretter til OSPAR 98/3 i juli 1998. Norge og Storbritannia godtok 98/3 fordi unntakene gjorde forbudet akseptabelt. Forfatteren argumenterer for en vurdering fra sak til sak av gjenbruk som kunstige rev.',
    limit: 'Fagfellevurdert, men fra 2012. Handler om å etterlate konstruksjoner som rev, ikke om ny aktiv bruk som et datasenter. Gir bakgrunn for hvorfor gjenbruk av installasjoner i havet er politisk følsomt.',
  },
  THOMMESSEN_2022: {
    type: 'web', evid: 'JUR', role: 'secondary', bib: 'verified', opened: true, read: '7. desember 2026', use: ['archive'], text: 'Thommessen 2022',
    author: 'Advokatfirmaet Thommessen', year: '2022', title: 'Legal Framework of Petroleum Activity on the Norwegian Continental Shelf', date: 'Artikkel, 5. april 2022', site: 'thommessen.no',
    url: 'https://www.thommessen.no/en/news/legal-framework-of-petroleum-activity-on-the-norwegian-continental-shelf',
    note: 'Lagt til etter eksamen, kildeverifisering 7. desember 2026. Departementet kan beslutte «further use of the facilities as host infrastructure for other license groups or for other non-petroleum specific uses», og fastsetter vedtak om disponering og frist. Etter et salg av en lisensandel blir den tidligere rettighetshaveren sekundært ansvarlig for avviklingskostnadene («will remain secondarily liable for decommissioning costs»).',
    limit: 'Et advokatfirmas oversikt, ikke selve loven (se petroleumsloven 1996). Drøfter ikke hva som skjer når en tredjepart overtar en innretning til bruk utenfor petroleumsvirksomheten, eller hvem som da bærer fjerningsansvaret.',
  },
};

// Project assumptions and the conditions of the examination case. They are not sources and carry no bibliographic data.
// group 'case'      = fictional conditions given by the examination case.
// group 'project'   = the project's own assumptions and proposals. The numbers below are illustrative, not measured results and not
//                     confirmed engineering specifications.
// group 'benchmark' = a figure from someone else, used only for comparison, with the reference that carries it.
// `value: null` means no value has been set. None is assumed.
export const ASSUMPTIONS = [
  { id: 'case-capital', group: 'case', label: 'Fem millioner dollar i betinget privat kapital', text: 'Fiktivt vilkår i eksamenscaset: ikke et tilsagn og ikke en kilde. I prosjektets fasemodell blir kapitalen tilgjengelig først når nødvendige konsesjoner og bevilgninger er på plass.' },
  { id: 'case-pilot', group: 'case', label: 'Én mulighetsstudie og ett avgrenset pilotprosjekt', text: 'Fiktivt vilkår i eksamenscaset: ikke en kilde.' },
  { id: 'fin-phases', group: 'project', label: 'Foreslått finansiering i tre faser', text: 'Fase 1: en separat finansiert mulighetsstudie, miljøundersøkelser, teknisk planlegging og avklaring av regelverket. Fase 2: den betingede kapitalen på fem millioner dollar blir tilgjengelig når nødvendige konsesjoner og bevilgninger er på plass. Fase 3: evaluering av piloten, ny kapitalinnhenting og kommersiell utvidelse. Et forslag, ikke avtalt. Den betingede kapitalen finansierer ikke arbeidet som kreves for å utløse den.' },
  { id: 'pilot-it', group: 'project', label: 'Pilotens IT-kapasitet', value: '250 kW', text: 'Illustrerende prosjektforutsetning. Ikke målt og ikke en bekreftet teknisk spesifikasjon.' },
  { id: 'pue', group: 'project', label: 'Antatt PUE', value: '1,2', text: 'Illustrerende prosjektforutsetning. Ikke målt og ikke en bekreftet teknisk spesifikasjon.' },
  { id: 'pilot-power', group: 'project', label: 'Samlet effektbehov ved full last', value: '300 kW', text: 'Utledet: 250 kW × 1,2 = 300 kW. Illustrerende.' },
  { id: 'pilot-energy', group: 'project', label: 'Årlig strømforbruk ved kontinuerlig full last', value: '2,628 GWh', text: 'Utledet: 300 kW × 8 760 timer = 2 628 000 kWh = 2,628 GWh. Illustrerende, ikke en prognose for driften.' },
  { id: 'bench-pue', group: 'benchmark', label: 'Lefdals oppgitte PUE 1,08 til 1,15', value: '1,08 til 1,15', ref: 'LEFDAL', text: 'Sammenligningsgrunnlag fra en operatør, oppgitt av operatøren selv og ikke uavhengig målt. Ikke en forutsetning for dette prosjektet.' },
  { id: 'commercial', group: 'project', label: 'Prognoser for kommersielle scenarioer', value: null, text: 'Konseptuell forretningsmodell. Inntekter, kostnadsbesparelser og lønnsomhet er ennå ikke beregnet.' },
  // 7 Dec 2026, post-exam (decision 8): the project's proposed use and the questions only a feasibility study can answer.
  // group 'open' = an open question. Not a source, not an assumption with a value.
  { id: 'proposed-use', group: 'project', label: 'Foreslått anvendelse: et datasenter i en eksisterende offshoreinstallasjon', text: 'Prosjektets eget forslag. Regelverket gir grunnlag for å undersøke godkjent alternativ bruk (OSPAR 98/3 punkt 1, petroleumsloven § 5-1). Ingen kilde bekrefter at et datasenter vil bli godkjent som slik bruk.' },
  { id: 'open-approval', group: 'open', label: 'Godkjenning', text: 'Vil myndighetene regne et datasenter som «another legitimate purpose», slik at installasjonen ikke er «disused» etter OSPAR 98/3? OWIC 2026 tolker definisjonen slik for et annet formål, men tolkningen er ikke bekreftet.' },
  { id: 'open-ownership', group: 'open', label: 'Overdragelse av eierskap', text: 'Hvordan kan en innretning overdras fra rettighetshaverne til en virksomhet utenfor petroleumsvirksomheten, og på hvilke vilkår?' },
  { id: 'open-environment', group: 'open', label: 'Miljøansvar', text: 'Hvem har ansvaret for miljøovervåking og for virkningene av varme og drift i havet, og hvordan skal det dokumenteres?' },
  { id: 'open-removal', group: 'open', label: 'Ansvaret for endelig fjerning', text: 'Hvem bærer kostnaden og ansvaret for å fjerne installasjonen når den nye bruken tar slutt? Thommessen 2022 beskriver tidligere rettighetshaveres sekundære ansvar etter et salg, men ikke en overtakelse til annen bruk.' },
];

// Unverified research leads: found through search or cited in the chapter texts, but the source itself was NOT opened.
// No access date. No claim in the narrative rests on them alone.
export const LEADS = [
  { id: 'abo-silo', label: 'ABO Plan og Arkitektur, «Møllekvartalet, Gamle silo» (oppslag, PDF, 1. november 2021)', url: 'https://abo-ark.no/wp-content/uploads/2022/01/211101-mollekvartalet-gamle-silo-oppslag.pdf', note: 'Adressen svarte 404 (ikke funnet) 1. desember 2026. Ikke åpnet.' },
  { id: 'bergen-hegreneset', label: 'Bergen kommune, «Hegreneset, reguleringsplan»', url: 'https://www.bergen.kommune.no/hvaskjer/kunngjoringer/hegreneset-reguleringsplan', note: 'Fra et søkeresultat: bystyret skal ha vedtatt en detaljregulering 29.04.2025 som omdanner næringsareal til bolig, og Møllekvartalet og Gamle silo skal bestå. Siden svarte 404 1. desember 2026 og er ikke åpnet.' },
  { id: 'aikido-original', label: 'Aikido, selskapets egen kunngjøring av prototypen på 100 kW', url: '', note: 'Ikke hentet. TechRadar og TechSpot er sekundærkilder. Kunngjøringen skal hentes før noe om Aikido regnes som dokumentert.' },
  { id: 'nexstep', label: 'Nexstep, Re-use and decommissioning report 2024 (PDF)', url: 'https://www.nexstep.nl/wp-content/uploads/2024/06/NEXSTEP-Re-use-Decommissioning-report-2024.pdf', note: 'Presedenssøk, søkesammendrag.' },
  { id: 'chalmers', label: 'Chalmers, livsløpsstudie av plattformfjerning', url: '', note: 'Bare omtalt i et sammendrag. Ingen adresse ført inn, ikke åpnet.' },
  { id: 'dck', label: 'Data Center Knowledge, om Lefdal i en tidligere olivingruve', url: 'https://www.datacenterknowledge.com/sustainability/massive-six-story-data-center-in-a-norwegian-mine-comes-online', note: 'Sammendrag. Gruvehistorikken og åpningsåret 2017 er ikke kontrollert mot Lefdal selv.' },
  { id: 'offshorenorge', label: 'Offshore Norge, årsrapport Heimdal 2025', url: '', note: 'Sitert i kapittel 2. Ikke åpnet i dette prosjektet.' },
  { id: 'snl', label: 'Store norske leksikon, «Heimdal: petroleumsfelt»', url: '', note: 'Sitert i kapittel 2 for «2028: planlagt fjerning fullført». Ikke åpnet. Datoen må sammenholdes med fristen utgangen av 2026 for Valhall QP, PCP og DP.' },
  { id: 'allseas', label: 'Allseas, «Valhall QP platform removal»', url: '', note: 'Sitert i kapittel 2 for årene 2019 og 2021. Ikke åpnet i dette prosjektet.' },
  { id: 'windowscentral', label: 'Windows Central, «Microsoft waves goodbye to underwater data centers»', url: '', note: 'Sitert i kapittel 3 for at Microsoft ikke har aktive undervannsdatasentre. Sekundærkilde, ikke åpnet.' },
  { id: 'dcforum', label: 'Datacenter Forum, om Green Mountain og Hima Seafood', url: 'https://www.datacenter-forum.com/green-mountain-data-centers/green-mountain-and-hima-seafood-launch-groundbreaking-heat-reuse-project', note: 'Sitert i kapittel 4. Ikke åpnet i dette prosjektet.' },
  { id: 'tu', label: 'Teknisk Ukeblad, «Får gratis spillvarme fra datasenteret: Lønner seg likevel ikke»', url: '', note: 'Sitert i kapittel 4. Ikke åpnet i dette prosjektet.' },
  { id: 'plymouth', label: 'Dialogue Earth / Eco-Business, «Concerns raised as data centres go underwater in China»', url: '', note: 'Sitert i kapittel 5 for uttalelsen fra Plymouth Marine Laboratory. Ikke åpnet i dette prosjektet.' },
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const it = s => `<i>${esc(s)}</i>`;
export const inText = id => (REFS[id] ? REFS[id].text : id);
export const BIB = { verified: 'Bibliografi kontrollert', partial: 'Bibliografi delvis kontrollert', unverified: 'Bibliografi ikke kontrollert' };
export const USE = { pitch: 'pitch', reflection: 'refleksjonen', archive: 'det interaktive arkivet' };
export const EVID = {
  HIS: 'Historisk dokumentasjon',
  STA: 'Offisiell statistikk', ANA: 'Bestilt analyse', REG: 'Regelverk', FOR: 'Fagfellevurdert forskning', PRE: 'Preprint, ikke fagfellevurdert',
  OPR: 'Operatørens egne opplysninger', POL: 'Annonsert politikk', MED: 'Sekundær pressedekning', JUR: 'Juridisk tolkning, ikke bindende',
};

// The reference-list line, by publication type: journal names and standalone report titles in italics, article, page and news titles in guillemets.
function body(r, showUrl = true) {
  const a = r.author ? `${esc(r.author)}${/[.]$/.test(r.author) ? '' : '.'}` : '', y = r.year.endsWith('.') ? esc(r.year) : `${esc(r.year)}.`, read = r.opened && r.read ? ` Lest ${esc(r.read)}.` : '';
  const link = r.url && showUrl ? ` <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.url)}</a>` : '';
  const dt = r.date ? ` ${esc(r.date)}.` : '', site = r.site ? ` ${esc(r.site)}.` : '';
  switch (r.type) {
    case 'article': return `${a} ${y} «${esc(r.title)}». ${it(r.journal)} ${esc(r.vol)}${r.issue ? ` (${esc(r.issue)})` : ''}: ${esc(r.pages)}.${link}`;
    case 'report': return `${a} ${y} ${it(r.title)}. ${esc(r.container)}.${read}${link}`;
    case 'preprint': return `${a} ${y} «${esc(r.title)}». Preprint, ${esc(r.container)}.${read}${link}`;
    case 'book': return `${a} ${y} ${it(r.title)}. ${esc(r.container)}.${link}`;
    case 'chapter': return `${a} ${y} «${esc(r.title)}». ${esc(r.container)}.${link}`;
    case 'law': return `${esc(r.title)}. ${y} ${esc(r.container)}. ${esc(r.site)}.${read}${link}`;   // a statute's name is not italicised
    case 'press': return `${a} ${y} «${esc(r.title)}».${dt}${site}${read}${link}`;
    case 'statistics': return `${a} ${y} «${esc(r.title)}». ${esc(r.date)}.${read}${link}`;
    default: return `${a} ${y} «${esc(r.title)}».${dt}${site}${read}${link}`;
  }
}

// One entry. Bibliographic verification, kind of evidence and primary/secondary role are separate labels; gaps are stated, not hidden.
// the reference line without the raw address (the editorial Archive shows a descriptive link instead)
export const refLine = id => REFS[id] ? body(REFS[id], false) : '';
export function chicagoHtml(id) {
  const r = REFS[id]; if (!r) return '';
  const tags = `<span class="rt"><span class="ev ev-${r.evid}">${EVID[r.evid]}</span> · ${r.role === 'secondary' ? 'sekundærkilde' : 'primærkilde'} · ${BIB[r.bib]}${r.opened ? '' : ' · ikke åpnet i dette prosjektet'} · brukt i ${r.use.map(u => USE[u]).join(', ')}</span>`;
  return `<p class="ref${r.bib === 'verified' && r.opened !== false ? '' : ' inc'}" id="ref-${id}" tabindex="-1">${body(r)}${tags}${r.via ? `<span class="rn">${esc(r.via)}</span>` : ''}${r.note ? `<span class="rn">${esc(r.note)}</span>` : ''}${r.gap ? `<span class="rg">Ufullstendig: ${esc(r.gap)}</span>` : ''}</p>`;
}

export function assumptionHtml(a) {
  const kind = a.group === 'case' ? 'Fiktivt vilkår i eksamenscaset' : a.group === 'benchmark' ? 'Sammenligningsgrunnlag' : a.group === 'open' ? 'Åpent spørsmål for mulighetsstudien' : a.id === 'proposed-use' ? 'Prosjektets forslag' : 'Prosjektforutsetning, illustrerende';
  const val = a.value === null ? '<span class="lv">verdi ikke satt</span>' : a.value ? `<span class="lv">${esc(a.value)}</span>` : '';
  return `<article class="cl as" id="as-${a.id}" tabindex="-1"><div class="cl-h"><span class="st st-ASM">${kind}</span>${val}</div><p><b>${esc(a.label)}.</b> ${esc(a.text)}</p>${a.ref ? `<p class="cv">Kilde for sammenligningen: <a href="#ref-${a.ref}" data-ref="${a.ref}">${esc(inText(a.ref))}</a></p>` : ''}</article>`;
}
export const leadHtml = l => `<p class="ref lead" id="ld-${l.id}" tabindex="-1">${l.url ? `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a>` : esc(l.label)}<span class="rn">Ikke åpnet. ${esc(l.note)}</span></p>`;

// In-text citations: a discreet button that opens the Archive at that entry.
export const citeButton = (id, label) => `<button type="button" class="cite" data-ref="${id}" aria-label="Kilde: ${esc(label || inText(id))}. Åpner Archive">${esc(label || inText(id))}</button>`;

// Groups for the reference list: cited in the written pitch, then the reflection only, then the expanded interactive archive only.
// Each source appears once, in the first group it belongs to.
export function refGroups() {
  const key = i => REFS[i].author || REFS[i].title;
  const ids = Object.keys(REFS).sort((a, b) => key(a).localeCompare(key(b), 'nb') || REFS[a].year.localeCompare(REFS[b].year));
  return [
    { key: 'pitch', title: 'Sitert i den skriftlige pitchen', ids: ids.filter(i => REFS[i].use.includes('pitch')) },
    { key: 'reflection', title: 'Brukt i den akademiske refleksjonen (ikke i pitchen)', ids: ids.filter(i => !REFS[i].use.includes('pitch') && REFS[i].use.includes('reflection')) },
    { key: 'archive', title: 'Bare i det utvidede interaktive arkivet', ids: ids.filter(i => REFS[i].use.length === 1 && REFS[i].use[0] === 'archive') },
  ];
}
