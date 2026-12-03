// Provenance data: what is reused, where it comes from, how it was changed, and which chapters use it.
// Line numbers refer to the files as they were on 30 Nov 2026. Nothing here is a research claim.
export const BASE = {
  hagen: 'C:\\Users\\Ingrid\\HAGEN_FIX_2026-11-29',
  nh: 'norskehavet/index.html',
  v6: 'Downloads/submerged_v6.html',
  orig: 'Downloads/havet-som-kjoler.html',
};

// kind: gjenbrukt (unchanged) | tilpasset (reused, changed) | konsept (idea only, no code copied) | ny (written new)
export const PROVENANCE = [
  { id: 'base', kind: 'gjenbrukt', name: 'Fundamentet: de ni kapitlene', from: `${BASE.orig}`,
    how: 'Alle kort, tekster, [plassholdere] og kildelinjer er limt inn byte for byte (kontrollert med tools/verify_main.py). Scroll-logikk, tellere, Varme (V) og Lyd (L) er den opprinnelige koden; Canvas-2D-tegningen er erstattet av WebGL, og den ubrukte originalen ligger i source/original.', ch: 'alle' },
  { id: 'sea', kind: 'tilpasset', name: 'Havoverflate (bølger, skum, glitter)', from: `Norskehavet · ${BASE.nh} · seaMat l.387-418`,
    how: 'Samme bølgesum og skum på kammene. Endret: bølgene beregnes i verdensrom og følger kameraet, naturlige havfarger fra himmelen, soleglitter, og undersiden er et «Snell-vindu» mot himmelen.', ch: [0, 1, 2, 3, 6, 7, 8] },
  { id: 'sky', kind: 'tilpasset', name: 'Himmel', from: `Norskehavet · ${BASE.nh} · skyMat l.420-424`,
    how: 'Skrevet om rundt en solretning og en tidsstemning per kapittel (blåtime, natt, dag, skumring).', ch: [0, 1, 2, 6, 7, 8] },
  { id: 'rays', kind: 'tilpasset', name: 'Lysstråler under vann', from: `Norskehavet · ${BASE.nh} · rayMat l.528-532`,
    how: 'Samme stråleshader; styrken følger sol og dybde.', ch: [3, 4, 5, 6] },
  { id: 'seabed', kind: 'tilpasset', name: 'Havbunn og steiner', from: `Norskehavet · ${BASE.nh} · rockFrag l.467-468, seabedHeight l.466`,
    how: 'Samme kaustikk og høydefunksjon, sandfarger, bunnen er grunnere (−52 m) slik at stupet og plattformen får plass i én reise. Steinene er nå instansiert.', ch: [3, 4, 5, 6] },
  { id: 'snow', kind: 'tilpasset', name: 'Marint snø', from: `Norskehavet · ${BASE.nh} · l.533-536`,
    how: 'Var en fast sky; er nå en boks som følger kameraet gjennom hele stupet.', ch: [3, 5, 6] },
  { id: 'fish', kind: 'tilpasset', name: 'Fiskestimer', from: `Norskehavet · ${BASE.nh} · fishMat + fishGeo l.540-552`,
    how: 'Samme fiskegeometri og halebevegelse. Stimene går nå i baner rundt jacketen, kapselen og noden; flere vises i Ecology.', ch: [3, 5] },
  { id: 'hagen-roots', kind: 'tilpasset', name: 'Røtter, gamle kabler med RCA-plugger og gylne tråder (byggesekvensen, rom 08, 12)', from: 'Hagen · C:\\\\Users\\\\Ingrid\\\\HAGEN_LINE_2026-11-30\\\\norskehavet\\\\ending39.js (gren norske39-playable-2026-11-30, Norskehavet #39) · tube l.70-86, sway l.88-90, grow l.95-106, kablene l.115-138, materialene l.142-151, de gylne trådene l.154-163 (lest skrivebeskyttet 1.12.2026); barktekstur norskehavet/assets/realm/bark_color.jpg og bark_normal.jpg kopiert uendret til assets/hagen/',
    how: 'Samme rørbygger, samme vekst av røtter og fibre, samme kabler som vikles rundt røttene og ender i røde, gule og hvite RCA-plugger, samme gylne tråd med en puls som går utover og blir sterkere med lyden. Endret: røttene vokser fra valgfrie startpunkter (serverstativene), antall og frø er parametre, kabler kan også legges langs en gitt bane (strøm og fiber på plattformen), og en andre trådfarge (cyan) viser data der den gylne viser energi. Hagen er ikke endret.', ch: [3, 4] },
  { id: 'hagen-myc', kind: 'tilpasset', name: 'Mycel av lys (partikkeltråder med pulser), rom 11', from: 'Hagen · C:\\\\Users\\\\Ingrid\\\\HAGEN_PUBLISH_CLONE\\\\HAGEN_ENGINE.html · commit ac937f2 («the approved release», Hagen realm 88f12ac, fil datert 27.11.2026) · l.25686-25699 og earthlineHash l.3547 (lest skrivebeskyttet)',
    how: 'Samme stakkbaserte tilfeldige vandring med 7 prosent sjanse for forgrening per steg, opptil 27 000 additive punkter, og pulsen exp(-((fract(u*5 - time*.32 + seed*.3) - .5)*9)^2) langs hver tråd; rav-farget med noen blekblå. Endret: volumet gis som parameter i stedet for Hagens glassform, målestokken er en parameter, punktstørrelsen følger prosjektets pikselskala, og fargen toner ut med avstanden. Hagen er ikke endret. Biologiske strukturer vises som forskningsinspirasjon, ikke som godkjente offshore-materialer.', ch: [5] },
  { id: 'myc', kind: 'tilpasset', name: 'Mycel- og rotnettverk (gull)', from: `Norskehavet · ${BASE.nh} · growSea/seaMycMat l.605-616`,
    how: 'Samme gylne linje og puls; retargetet til jacket-bena og havbunnen rundt kapselen. Vises i Ecology og svakt i kapittel 5.', ch: [5] },
  { id: 'tube', kind: 'tilpasset', name: 'Rør- og rotgenerator (addTube)', from: `submerged_v6 · ${BASE.v6} · l.191-223 og vn3 l.71-79`,
    how: 'Samme avsmalnende, knudrete rør; brukt til røttene i mikromiljøet. Mykt skalert, uten kobberfarge.', ch: [5] },
  { id: 'beads', kind: 'tilpasset', name: 'Lysperler', from: `submerged_v6 · ${BASE.v6} · beadMaterial l.380-398`,
    how: 'Samme punktshader; lagt til gain (innfading) og blink. Brukt til vinduer, dekkslys, navigasjonslys, LED på servere, kystlys og strømmene i Algorithm.', ch: [0, 1, 2, 3, 5, 7, 8] },
  { id: 'rain', kind: 'tilpasset', name: 'Dataregn', from: `submerged_v6 · ${BASE.v6} · rainMat l.415-439`,
    how: 'Algoritmespråket fra den tidligere studien; høydeområde og farger endret. Vises bare i Algorithm.', ch: 'Algorithm' },
  { id: 'post', kind: 'tilpasset', name: 'Etterbehandling (bloom + grade)', from: `Norskehavet · ${BASE.nh} · l.176-177`,
    how: 'Samme oppsett (bloom, grade, OutputPass). Selve graden er skrevet om: kald undervannstone, varm tone i Varme-visning, vignett og korn.', ch: 'alle' },
  { id: 'camera', kind: 'konsept', name: 'Droneflukt', from: 'HAGEN_ENGINE.html · droneBlend l.22654-22934',
    how: 'Bare ideen: en jevn, dempet glidning. Ingen kode er kopiert (Hagen er urørt). Banen er håndnøklet; kameraet bobler svakt og heller i svinger.', ch: 'alle' },
  { id: 'three', kind: 'gjenbrukt', name: 'Three.js r170 (MIT)', from: 'norskehavet/vendor/three (lokal kopi i vendor/)', how: 'Uendret. Ingen CDN.', ch: 'alle' },
  { id: 'font', kind: 'gjenbrukt', name: 'Cormorant Garamond (OFL), ekte kursiv', from: 'assets/fonts i Hagen (lokal kopi i assets/fonts/)', how: 'Uendret. Ingen Georgia.', ch: 'alle' },
  { id: 'jacket', kind: 'ny', name: 'Jacket og topside (generisk installasjon)', from: 'Ingen tidligere installasjonskode funnet i arkivet',
    how: 'Nyskrevet med ekte Three.js-geometri: fire skrå bein, X-avstivere, stigerør, dekk, moduler, boligblokk, boretårn, kran, fakkelbom, helikopterdekk. Generisk, ikke Heimdal eller Valhall.', ch: [0, 1, 2, 7, 8] },
  { id: 'capsule', kind: 'ny', name: 'Havbunnskapsel, kjølerør og varmenode', from: 'Ingen tidligere kjølesimulator funnet (Downloads og Mycelium søkt)',
    how: 'Nyskrevet. Kapselen er en illustrasjon av en forseglet sylinder på stålramme; røret og noden er en visuell metafor for varmegjenbruk (to ender, som i den opprinnelige 2D-løkken).', ch: [3, 4, 5] },
  { id: 'micro', kind: 'ny', name: 'Mikromiljø (røtter, årer, celler)', from: 'Ny; rotgeneratoren er fra submerged_v6',
    how: 'Mørkt rotlandskap med lysende årer og ravgule lyspunkter etter referansebildet. Rent illustrerende, ingen biologisk modell.', ch: [5] },
  { id: 'algo', kind: 'ny', name: 'Strømmer i Algorithm', from: 'Ny',
    how: 'Fire retningsbaner (energi, vann, varme, ressurser) som bevegelige lysperler. Ingen mengder vises; banene viser bare retning.', ch: 'Algorithm' },
];

// What each tag means, and why a chapter carries it. Tags describe the VISUAL, not the research text.
export const TIERS = {
  IND: { label: 'Eksisterende industri', note: 'Finnes i dag og er dokumentert i kildene på kortet.' },
  DOK: { label: 'Dokumentert teknologi', note: 'Testet eller drevet, med kilde på kortet.' },
  SPEK: { label: 'Spekulativt fremtidsscenario', note: 'Illustrerer en idé eller et forslag. Ikke bevist og ikke en prognose.' },
};
export const CHAPTER_TIERS = [
  { tags: ['IND'], why: 'Generisk offshoreinstallasjon. Illustrasjon, ikke en bestemt plattform.' },
  { tags: ['IND'], why: 'Datasentre og strømforbruk står i rapporten på kortet. Kystlysene er illustrasjon.' },
  { tags: ['IND'], why: 'Fjerning av Heimdal og Valhall er dokumentert i kildene på kortet. Modellen er generisk.' },
  { tags: ['DOK', 'SPEK'], why: 'Natick-testen er dokumentert. At en plattform får beregningsmoduler er et forslag.' },
  { tags: ['DOK', 'SPEK'], why: 'Rjukan-anlegget er dokumentert. Røret og noden under havet er en visuell metafor.' },
  { tags: ['SPEK'], why: 'Varmeinnvendingen bygger på en upublisert preprint (ikke fagfellevurdert). Mikromiljøet er illustrasjon.' },
  { tags: ['IND'], why: 'OSPAR 98/3 er eksisterende regelverk. Den gylne rammen er en grafisk metafor.' },
  { tags: ['IND', 'SPEK'], why: 'Konsesjonsvarselet er en nyhetskilde. Orcadian og Aikido er planer, ikke bygget.' },
  { tags: ['SPEK'], why: 'Oppfordringen er ditt forslag.' },
];
