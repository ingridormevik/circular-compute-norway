// The narration of the journey as short subtitles. Texts are the sixteen sequences from Ingrid's script (30 Nov 2026), word for word,
// except sequence 15, whose financing wording was corrected at her request (marked `edited`).
//
// Rule from Ingrid: a subtitle is shown only over a picture that demonstrates what it says. Sequences 01-06 are about the history
// before the offshore story (nature, water power, electrification, telephone kiosks, industrial buildings, waste streams). The
// journey has no such environments yet, so they stay prepared but INACTIVE (`active:false`, no `win`). Give one a `win` and
// `active:true` only after its environment is built and has been checked in rendered stills.
//
// `shade` 0-2 = strength of the soft text shadow (no panels). Set from measured background brightness behind the text (tools/sub_contrast.py):
// the title and sequence 07 sit over the sun and haze (95th percentile luminance 0.85 and 0.87), so they get shade 2; the others default to 1.
// `win` is a window of the chapter progress sp (0..8, the same number the camera route uses), chosen against what the camera shows there.
// `cite` items: { ref } a reference in references.js, { assume, label } a project assumption or case condition, { field, label } a research field.

export const SEQ = [
  { id: 'T', n: 0, name: 'Circular Compute Norway', active: true, room: 1, title: true, shade: 2, lines: ['Circular Compute Norway', 'Fortidens industri. Fremtidens infrastruktur.'], cite: [] },

  { id: '01', n: 1, name: 'Prolog', active: true, room: 1, needs: 'Natur før industrien (rom 01)', lines: ['Hver industrielle revolusjon har etterlatt seg noe.', 'Hva om fremtidens industri kunne begynne med fortidens ressurser?'], cite: [] },
  { id: '02', n: 2, name: 'Industriens begynnelse', active: true, room: 2, needs: 'Vannkraft og første industri (rom 02–03)', lines: ['Før elektrisiteten lærte vi å bruke vannets bevegelse.', 'Teknologien forandret seg. Ressursen bestod.'], cite: [] },
  { id: '03', n: 3, name: 'Elektrifisering', active: true, room: 3, needs: 'Elektrifisering (rom 03)', lines: ['Vannkraften gjorde nye industrielle systemer mulige.', 'Hver ny teknologi bygget videre på kunnskapen fra den forrige.'], cite: [] },
  { id: '04', n: 4, name: 'Kommunikasjon', active: true, room: 4, needs: 'Telefonkiosker og radiomaster (rom 04)', lines: ['Telefonkiosken mistet sin opprinnelige funksjon.', 'Men må en konstruksjon miste sin verdi når teknologien forandrer seg?'], cite: [], field: 'kommunikasjon' },
  { id: '05', n: 5, name: 'Industriell arv', active: true, room: 5, needs: 'Industribygg ved sjøen, blant annet Hæggernes Valsemølle (ikke bygget)', lines: ['Gamle industribygg representerer allerede investerte ressurser.', 'Kan vi gi dem nye funksjoner før vi bygger nye?'], cite: [], field: 'valsemollen' },
  { id: '06', n: 6, name: 'Materialstrømmer', active: true, win: [1.22, 1.70], needs: 'Materialstrømmer fra avfall til kapital (ikke bygget)', lines: ['Norge genererte nærmere elleve millioner tonn avfall i 2024.', 'Hva kan ombrukes før det må gjenvinnes?'], cite: [{ ref: 'SSB' }], field: 'materialstrommer' },

  // From here the camera is over the platforms and under water: the pictures demonstrate the words.
  { id: '07', n: 7, name: 'Petroleum', active: true, win: [0.42, 1.12], shade: 2, lines: ['Norge har brukt generasjoner på å reise disse konstruksjonene i åpent hav.', 'Når oljen tar slutt, hva blir igjen av stålet og stillheten?'], cite: [] },
  { id: '08', n: 8, name: 'Disponering', active: true, room: 6, lines: ['Full demontering er den kjente veien tilbake til land.', 'Skal noe få stå igjen i nytt arbeid, må det tåle både jussen, sikkerheten og havet.'], cite: [{ ref: 'OSPAR' }, { ref: 'PETROL' }] },
  { id: '09', n: 9, name: 'Digital omdisponering', active: true, room: 7, lines: ['I Lefdal ble en nedlagt olivingruve vekket til nytt liv som datasenter.', 'Kan den samme tanken bære ut til plattformene i Nordsjøen?'], cite: [{ ref: 'LEFDAL' }] },
  { id: '10', n: 10, name: 'Kunstig intelligens', active: true, room: 8, lines: ['Bak hver digital tjeneste ligger en tung, fysisk virkelighet.', 'Elektrisitet. Stål. Regnekraft. Varme som må et sted hen.'], cite: [] },
  { id: '11', n: 11, name: 'Kjøling', active: true, room: 9, lines: ['Sjøvann kan transportere varmen stille bort fra servernes lukkede krets.', 'Men kjølingen må skje på havmiljøets premisser, ikke på dets bekostning.'], cite: [{ ref: 'LEFDAL' }] },
  { id: '12', n: 12, name: 'Industriell symbiose', active: true, room: 9, lines: ['På Rjukan blir overskuddsvarme fra datakraft til varme i landbasert oppdrett.', 'Opptil 1,75 MW er i drift. Energien får et liv nummer to.'], cite: [{ ref: 'GREENMOUNTAIN' }] },
  // The offshore PROPOSAL (1 Dec 2026, continuous journey): the documented examples (Lefdal, Rjukan) are told on land in rooms 07-09, so the journey's
  // stretch from the compute deck to the heat node now tells the proposal itself. Wording by Claude from the project assumptions; for Ingrid to rewrite.
  { id: 'P1', n: 0, name: 'Forslaget', active: true, win: [2.64, 3.04], mine: true, lines: ['Her begynner forslaget: stålet blir stående, og dekket bygges om for regnekraft.', 'En idé til utredning. Verken godkjent, prosjektert eller bygget.'], cite: [{ assume: 'case-pilot', label: 'Forutsetninger fra eksamenscaset' }] },
  { id: 'P2', n: 0, name: 'Piloten', active: true, win: [3.10, 3.68], mine: true, lines: ['Forutsetningen er 250 kW IT-last og PUE 1,2: omtrent 300 kW ved full last.', 'Ikke Microsofts Natick: der lå serverne i en kapsel på havbunnen. Her står de på plattformen.'], cite: [{ assume: 'pilot-it', label: 'Prosjektforutsetninger' }, { ref: 'MICROSOFT' }] },
  { id: 'P3', n: 0, name: 'Kjølekretsen', active: true, win: [3.80, 4.46], mine: true, lines: ['En lukket krets bærer varmen bort fra serverne og ned til en varmeveksler i sjøen.', 'Hva varmen gjør med havmiljøet rundt, er ikke undersøkt for piloten.'], cite: [{ assume: 'pue', label: 'Prosjektforutsetninger' }] },
  { id: 'P4', n: 0, name: 'Mottakeren', active: true, win: [4.52, 4.98], mine: true, lines: ['Varmen kan gå videre til en mottaker, som et oppdrettsanlegg.', 'Ingen mottaker er avtalt. Det er et spørsmål for mulighetsstudien.'], cite: [] },
  { id: '13', n: 13, name: 'Marinbiologi', active: true, win: [5.04, 5.64], lines: ['En industriell konstruksjon kan langsomt kles av marint liv.', 'Men et kunstig rev erstatter ikke uten videre det havet selv har skapt.'], cite: [{ ref: 'GATES' }] },
  { id: '14', n: 14, name: 'Materialforskning', active: true, win: [5.80, 6.02], lines: ['Kan biologiske strukturer vise vei til fremtidens materialer?', 'Bygget for å vare. Mulige å reparere. Laget for å gå tilbake i kretsløpet.'], cite: [{ label: 'Foreslått forskningsområde', field: 'biomimetikk' }] },

  // Sequence 15 is the corrected financing sequence: three phases, and the conditional capital does not pay for the work that unlocks it.
  { id: '15', n: 15, name: 'Investeringen', active: true, win: [6.36, 7.10], edited: 'Finansieringen omskrevet 30. november 2026 etter Ingrids korreksjon: tre faser.',
    lines: ['Først en egen finansiert mulighetsstudie for miljø, teknikk og konsesjoner.', 'Når nødvendige konsesjoner og bevilgninger er på plass, utløses fem millioner dollar i betinget privat kapital.', 'Derfra går veien videre mot pilot, evaluering og full drift.'],
    cite: [{ assume: 'case-capital', label: 'Forutsetninger fra eksamenscaset' }, { assume: 'fin-phases', label: 'Foreslått finansiering' }] },

  { id: '16', n: 16, name: 'Epilog', active: true, win: [7.22, 8.00], shade: 2, lines: ['Norges neste industrielle eventyr trenger ikke begynne med et nytt naturinngrep.', 'Bygg videre på det vi har. Ikke bygg ned det vi har igjen.'], cite: [] },
];

// Sequence at chapter progress `sp`. `prev` is the index shown now: it keeps its window a little wider (hysteresis) so the text does not flicker at an edge.
export const HYST = .02;
export function seqAt(sp, prev = -1) {
  for (let i = 0; i < SEQ.length; i++) {
    const s = SEQ[i]; if (!s.active || !s.win) continue;
    const h = i === prev ? HYST : 0;
    if (sp >= s.win[0] - h && sp <= s.win[1] + h) return i;
  }
  return -1;
}
export const activeSeq = () => SEQ.filter(s => s.active && s.win).sort((a, b) => a.win[0] - b.win[0]);   // windows in journey order

// Subtitles inside the rooms (shown instead of the journey's). Documentary voice; technical caveats live in Archive.
export const ROOM_SUBS = {
  'Samme plattform, tre mulige fremtider': { lines: ['Én plattform, ett hav og tre veier videre.', 'A og B følger dagens regelverk. C er et forslag til hva stålet fortsatt kan bli.'] },
  'A · Demontering og gjenvinning': { lines: ['A · Toppsiden løftes av, og bena kuttes i seksjoner under vann.', 'Alt fraktes til land for opphugging og gjenvinning. Havbunnen blir stående tom tilbake.'] },
  'B · Etterlatelse etter unntak': { lines: ['B · Bare den tunge stålunderbygningen blir igjen, etter særskilt vurdering.', 'Livet som fester seg til stålet er her en visuell tolkning av prosessen.'] },
  'C · Foreslått omdisponering': { lines: ['C · Toppsiden vendes mot en ny tid. Sjøvann stiger gjennom beinet og bærer varmen ut.', 'Et forslag på tegnebrettet, ennå verken godkjent eller bygget.'] },
  'Hvordan sammenligne': { lines: ['Skal stål bli stående eller hentes opp, må hvert valg veies mot havet.', 'Kriteriene i OSPAR Annex 2 viser hva som må tåle dagens lys.'] },

  // rooms 01, 02, 04 (src/rooms_land.js)
  'Før industrien': { lines: ['Hver industrielle revolusjon har etterlatt seg spor i landskapet.', 'Hva om fremtidens infrastruktur kunne vokse ut av det vi allerede har?'] },
  'Vannet blir til kraft': { lines: ['Før elektrisiteten lærte vi å lese vannets bevegelse.', 'Maskinene skiftet form. Kraften i elven bestod.'] },
  'Valsemøllen': { lines: ['Gamle industribygg bærer allerede investerte ressurser i stein og betong.', 'Kan vi gi dem nytt arbeid før vi reiser noe nytt?'] },
  'Arkitektonisk rekonstruksjon': { lines: ['Hæggernes Valsemølle slik de ti byggene sto ved fjorden etter 1982.', 'En arkitektonisk rekonstruksjon. Proporsjonene er tilnærmet.'] },
  'Elektrifiseringen': { lines: ['Vannkraften åpnet døren til helt nye industrielle systemer.', 'Hver ny teknologi bygget videre på kunnskapen fra den forrige.'] },
  'Rekonstruksjon, ikke dokumentasjon': { lines: ['Hjul og turbin tilhører to ulike tider langs samme elv.', 'Overgangen er filmisk. Vannet binder dem sammen, ikke akslingen.'] },
  'Møllen: en illustrasjon': { lines: ['Strømmen tar tak i treverket, og tannhjulene svarer.', 'Vannets bevegelse blir til rotasjon, kraft og arbeid.'] },
  'Vannkraft og industri': { lines: ['Vannkraften åpnet døren til helt nye industrielle systemer.', 'Hver ny teknologi bygget videre på kunnskapen fra den forrige.'] },
  'Kommunikasjonsrevolusjonen': { lines: ['Telefonkiosken mistet sin opprinnelige oppgave da mobilnettet tok over.', 'Men mister en konstruksjon sin verdi bare fordi teknologien endrer seg?'] },
  'Lesekiosk: et nytt liv': { lines: ['Rundt om i landet har gamle telefonkiosker allerede våknet opp som lesekiosker.', 'Gi en bok, ta en bok. Samme skall, nytt fellesskap.'] },
  'Et forslag, ikke en løsning': { lines: ['Kunne den gamle telefonkiosken fått nytt liv i et fremtidig beredskapsnettverk?', 'Et åpent spørsmål som fortsatt venter på svar.'] },

  'Naturens ingeniørkunst': { lines: ['Kan biologiske strukturer vise vei til fremtidens materialer?', 'Bygget for å vare. Mulige å reparere. Laget for å gå tilbake i kretsløpet.'] },
  'Foreslått forskningsområde': { lines: ['Alger, cellulose og fine tråder av mycelium er naturens egne byggematerialer.', 'Fremtidige forskningsspor, lenge før de kan møte Nordsjøen.'] },

  'Når stålet blir levende': { lines: ['En virkelig konstruksjon på 147 meters dyp vest for Shetland.', 'En liten beskyttelsesramme over et brønnhode, ikke en hel plattform.'] },
  'Stål uten liv': { lines: ['Syv gitterpaneler på hver side senkes ned i mørket.', 'En rekonstruksjon av rammen fra Gates og medforfatteres studie.'] },
  'Fra 0 til 860 dager': { lines: ['To rammer, to observasjoner: små Obelia-kolonier på den ene etter ni måneder, et tett teppe på den andre etter 860 dager.', 'Veksten mellom dem i bildet er modell, ikke måling.'] },
  'Begroingen er ikke jevn': { lines: ['Øvre paneler samlet i snitt 44,2 % hydroidedekning, nedre bare 15,9 %.', 'Strøm og dybde former hvor livet finner feste.'] },
  'Teppet har innbyggere': { lines: ['Skjell, børstemark og sjøanemoner finner feste der det før bare var stål.', 'Et helt lite samfunn vokser frem i strømmen.'] },
  'Fisk og strøm': { lines: ['Fisken søker ly ved konstruksjonen, trolig tiltrukket og ikke født der.', 'Økningen ble målt i én enkelt undersøkelse i september 2016.'] },
  'Fjernet etter 860 dager': { lines: ['Rammen ble løftet opp. Atten måneder senere var fiskemengden tilbake på tidligere nivå.', 'Fisken var trolig tiltrukket av stålet, ikke født der.'] },
  'Skaden og spørsmålet': { lines: ['Borekaks dekker fortsatt havbunnen i ringer utover fra brønnhodet.', 'Hva som skjer med livet på en hel plattform, vet vi ennå ikke.'] },

  'Datakraft inne i fjellet': { lines: ['Dypt inne i fjellet ved Lefdal henter varmevekslere kulde fra 100 meters dyp.', 'Sjøvannet holdes adskilt fra servernes lukkede ferskvannskrets.'] },
  'Fra fjellhall til offshore pilot': { lines: ['Lefdal oppgir PUE 1,08–1,15. Offshorepiloten regner med 250 kW IT og PUE 1,2.', 'Det gir 300 kW samlet effekt, en forutsetning som må testes til havs.'] },
  'Anatomi av kunstig intelligens': { lines: ['Bak hver digital tjeneste ligger strøm, stål, kobber og kjølevann.', 'Varme er ikke et biprodukt uten adresse. Den er fysikk.'] },
  'Pilotens regnestykke': { lines: ['250 kW IT-kapasitet og antatt PUE på 1,2 gir 300 kW samlet effektbehov.', 'Tallene er illustrerende prosjektforutsetninger, ikke målte resultater.'] },
  'Energiens andre liv': { lines: ['På Rjukan går overskuddsvarme fra Green Mountain inn i landbasert oppdrett.', 'Opptil 1,75 MW er i drift. Én virksomhets avfall blir en annens ressurs.'] },
  'Symbiose krever kobling': { lines: ['Spillvarmen finnes allerede der serverne arbeider.', 'Utfordringen er å koble produsent, mottaker og infrastruktur mellom dem.'] },
  'Norges neste industrielle kapittel': { lines: ['Først en mulighetsstudie og dialog med myndighetene. Deretter betinget privat kapital,', 'når nødvendige konsesjoner og bevilgninger er på plass. Så en avgrenset pilot.'] },
  'Bygg videre på det vi har': { lines: ['Norges neste industrielle eventyr trenger ikke begynne med et nytt naturinngrep.', 'Bygg videre på det vi har. Ikke bygg ned det vi har igjen.'] },
};
