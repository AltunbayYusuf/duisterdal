// Het dorp dat meegroeit met je goud: wat je kunt laten bouwen, wat het oplevert en wie er komt wonen.

/** Elk bouwwerk betaal je in vier delen; na elk deel staat er meer van. */
export const PARTS = 4;
/** Een dag op het eiland, in tellen. */
export const DAY = 840;

/** price: alles samen. need: zoveel andere bouwwerken moeten er al staan. gives: wat jij eraan hebt. */
export const PROJECTS = {
  tuin: { name: 'Dorpstuin', price: 900, need: 0, color: '#8fdc6a', text: 'Bloemen, een bankje, een bijenkast en bedden vol kruiden.', gives: 'Elke dag drie bosjes geurkruid om mee te koken' },
  markt: { name: 'Marktplein', price: 2000, need: 0, color: '#ff9a5a', text: 'Drie kramen rond de fontein. Koopvrouw Nel trekt erin.', gives: 'Elke winkel betaalt 10% meer als je verkoopt, en Nel heeft haar eigen waren' },
  huizen: { name: 'Nieuwe huizen', price: 3600, need: 0, color: '#ffd23e', text: 'Twee huizen voor mensen die in Duisterdal willen wonen.', gives: 'Vier nieuwe bewoners, en de helft meer belasting' },
  oven: { name: 'Grote smeltoven', price: 5600, need: 1, color: '#ff7a2e', text: 'Een oven met een hoge schoorsteen, naast de smidse.', gives: 'Smid Bram werkt 15% goedkoper' },
  kapel: { name: 'Kapel', price: 8000, need: 2, color: '#9fd0ff', text: 'Een kleine kapel met een klokkentoren, voor Broeder Anselm.', gives: 'Een zegen naar keuze, een dag lang, zo vaak je wilt' },
  toren: { name: 'Uitkijktoren', price: 11000, need: 2, color: '#c8b090', text: 'Hoog, met een trap langs de buitenkant. Je kunt helemaal naar boven, en eraf springen met je vleugels.', gives: 'Een verrekijker die je kaart invult, en 30% meer goud voor premies' },
  school: { name: 'Bibliotheek', price: 15000, need: 4, color: '#c9a0ff', text: 'Planken vol boeken, en Juf Roza die alles weet.', gives: '8% meer XP, en elke dag een raadsel met een beloning' },
  muur: { name: 'Stadsmuur', price: 22000, need: 5, color: '#b8c4d4', text: 'Een muur van steen met vier torens, en een kluis eronder.', gives: 'Je goud ligt veilig: doodgaan kost je geen goud meer' },
  beeld: { name: 'Gouden standbeeld', price: 30000, need: 8, color: '#ffc23a', text: 'Jij, in goud, midden op de fontein. En elke nacht vuurwerk.', gives: 'Je doet 5% meer schade en krijgt 5% minder schade' },
};

/** Hoe de plaats heet, naar het aantal bouwwerken dat klaar is. */
export const RANKS = [
  { at: 0, name: 'Gehucht', text: 'Een paar huizen, een put vol dromen.' },
  { at: 1, name: 'Dorp', text: 'Er staan bloembakken en banken op het plein.' },
  { at: 3, name: 'Groot dorp', text: 'Er hangen vlaggetjes over het plein.' },
  { at: 6, name: 'Stadje', text: 'Langs de straten wapperen vaandels.' },
  { at: 9, name: 'Stad', text: 'Van een gehucht tot een stad. Door jou.' },
];

/** Belasting per dag: zoveel goud keer je level keer het aantal bouwwerken. De kas bewaart hoogstens twee dagen. */
export const TAX = 12, TAX_DAYS = 2, TAX_HOMES = 1.5;
export const MARKET = 1.1, FORGE = 0.85, BOUNTY = 1.3;

export const BLESSINGS = {
  kracht: { name: 'Zegen van kracht', text: '+10% schade', bonus: { dmgPct: 10 }, color: '#ff8a5a' },
  schild: { name: 'Zegen van het schild', text: '10% minder schade', bonus: { takenPct: 10 }, color: '#9fd0ff' },
  geluk: { name: 'Zegen van geluk', text: '+20% goud en +20% betere buit', bonus: { gold: 20, magic: 20 }, color: '#ffd23e' },
};

/** Raadsels van Juf Roza: vraag, goed antwoord, twee foute. */
export const QUIZ = [
  ['Ik heb tanden, maar ik bijt nooit. Wat ben ik?', 'Een kam', 'Een oude wolf', 'Een put'],
  ['Hoe meer je ervan wegneemt, hoe groter het wordt. Wat is het?', 'Een gat', 'Een taart', 'Een draak'],
  ['Het gaat de hele dag naar boven en naar beneden, maar het komt nooit van zijn plaats. Wat is het?', 'Een trap', 'Een vleermuis', 'De zon'],
  ['Wat wordt natter terwijl het droogt?', 'Een handdoek', 'Een vis', 'De regen'],
  ['Ik heb steden zonder huizen, bossen zonder bomen en rivieren zonder water. Wat ben ik?', 'Een kaart', 'Een spook', 'Een droom van Dirk'],
  ['Wat heeft een hals, maar geen hoofd?', 'Een fles', 'Een ridder', 'Een slang'],
  ['Wat is van jou, maar gebruiken anderen vaker dan jij?', 'Je naam', 'Je zwaard', 'Je bed'],
  ['Als je me hebt, wil je me delen. Als je me deelt, heb je me niet meer. Wat ben ik?', 'Een geheim', 'Een brood', 'Een schat'],
  ['Wat staat midden in een dorp, en ook midden in een storm?', 'De letter o', 'Een toren', 'De wind'],
  ['Ik volg je de hele dag, maar in het donker laat ik je alleen. Wie ben ik?', 'Je schaduw', 'Snik', 'Je paard'],
  ['Wat kun je vasthouden zonder het aan te raken?', 'Je adem', 'Een vlam', 'Een vis'],
  ['Twee vaders en twee zonen vangen samen drie vissen, en ieder heeft er een. Hoe kan dat?', 'Ze zijn met drie', 'Een vis was heel groot', 'Teun telde verkeerd'],
  ['Wat heeft een bed, maar slaapt nooit?', 'Een rivier', 'Waard Olle', 'Een nachtwacht'],
  ['Ik ben licht als een veer, maar niemand houdt me tien minuten vast. Wat ben ik?', 'Je adem', 'Een pluisje', 'Een belofte'],
  ['Wat breekt als je het zegt?', 'De stilte', 'Een schild', 'Een ei'],
  ['Hoe ver kun je een bos in lopen?', 'Tot de helft', 'Tot het donker wordt', 'Tot de spinnen'],
  ['Een ridder reed op vrijdag uit, bleef drie dagen weg en kwam op vrijdag terug. Hoe kan dat?', 'Zijn paard heette Vrijdag', 'Hij reed heel traag', 'Hij was verdwaald'],
  ['Wat gaat door het glas en breekt het niet?', 'Licht', 'Een pijl', 'Een tovenaar'],
  ['Welke sleutel past op geen enkel slot?', 'Een muzieksleutel', 'Een roestige sleutel', 'De sleutel van Olle'],
  ['Wat heeft vier poten in de morgen, twee in de middag en drie in de avond?', 'Een mens', 'Een kruk', 'Een goblin'],
  ['Ik spreek zonder mond en hoor zonder oren. Roep, en ik antwoord. Wat ben ik?', 'De echo', 'Een geest', 'Een brief'],
  ['Wat wordt korter als het ouder wordt?', 'Een kaars', 'Een boom', 'Een baard'],
  ['Wat loopt, maar heeft geen benen?', 'Water', 'Een slak', 'Een spook'],
  ['Je ziet me een keer in een minuut, twee keer in een moment, en nooit in een uur. Wat ben ik?', 'De letter m', 'Een vonk', 'Een vlieg'],
];

/** Bewoners die door het dorp lopen. from: het bouwwerk dat hen hierheen bracht (null = woonde er al). */
export const FOLK = [
  { id: 'baltus', name: 'Oude Baltus', from: null, look: { skin: '#e0b08c', cloth: '#6a6258', hair: '#e8e4dc', beard: '#e8e4dc', legs: '#4a4238', scale: 0.95 } },
  { id: 'griet', name: 'Griet', from: null, look: { skin: '#f0d0b8', cloth: '#7a5a8a', hair: '#a8552a', robe: true } },
  { id: 'lotte', name: 'Lotte', from: 'tuin', look: { skin: '#c98f64', cloth: '#5f9a48', hair: '#2d1c10', robe: true, cape: '#8fb84c' } },
  { id: 'saar', name: 'Saar', from: 'markt', look: { skin: '#8a5a3c', cloth: '#c9583a', hair: '#1c1210', robe: true } },
  { id: 'kobe', name: 'Kobe', from: 'markt', look: { skin: '#e8b98f', cloth: '#3f6fa8', hair: '#6b4526', beard: '#6b4526', legs: '#4a3a2a' } },
  { id: 'fien', name: 'Fien', from: 'huizen', kid: true, look: { skin: '#f0c8a8', cloth: '#ff9ad0', hair: '#e8c050', legs: '#7a5a8a', scale: 0.62 } },
  { id: 'siem', name: 'Siem', from: 'huizen', kid: true, look: { skin: '#a8734a', cloth: '#4fa8c8', hair: '#1c1210', legs: '#5a4a3a', scale: 0.6 } },
  { id: 'marga', name: 'Marga', from: 'huizen', look: { skin: '#e8b98f', cloth: '#b8863a', hair: '#8a4a2a', robe: true } },
  { id: 'gijs', name: 'Gijs', from: 'huizen', look: { skin: '#d8a078', cloth: '#5a6a3a', hair: '#3a2a1a', legs: '#3f3830' } },
  { id: 'wout', name: 'Wachter Wout', from: 'toren', look: { skin: '#e0b08c', cloth: '#3f5a8a', plate: '#a8b0bc', helm: '#a8b0bc', legs: '#4a4a54', weapon: 'speer' } },
  { id: 'noor', name: 'Noor', from: 'school', kid: true, look: { skin: '#c98f64', cloth: '#6a4aa8', hair: '#1a1210', legs: '#3a3050', scale: 0.7 } },
  { id: 'hilde', name: 'Wachter Hilde', from: 'muur', look: { skin: '#f0d0b8', cloth: '#7a2f3f', plate: '#c8d0d8', hair: '#e8c050', legs: '#4a4a54', weapon: 'zwaard', shield: '#7a2f3f' } },
];

/** Wat ze zeggen. De sleutels zijn situaties; zie talk() in game/folk.js. */
export const TALK = {
  gewoon: ['Goeiedag, held!', 'Mooi weer om niet opgegeten te worden.', 'Heb je al gegeten? Je ziet er mager uit.', 'Olle zegt dat hij kan koken. Dat zegt hij.', 'Alva werkt te hard. Zeg het niet door.', 'Pas op buiten de poort.', 'Mijn dak lekt alleen als het regent.', 'Ik heb ooit een slijm geaaid. Een keer.'],
  kind: ['Mag ik je zwaard vasthouden? Heel even?', 'Ik word later ook held! Of bakker.', 'Tik! Jij bent hem!', 'Heb jij een draak gezien? Een echte?', 'Mama zegt dat ik niet met vreemden mag praten. Maar jij bent niet vreemd.', 'Ik kan tot honderd tellen. Een, twee, honderd!'],
  oud: ['In mijn tijd waren de goblins nog beleefd.', 'Toen ik jong was, was dit dorp alleen een put. Een lege.', 'Ik heb ook avonturen beleefd. Vooral bij het vissen.'],
  wacht: ['Alles rustig. Zo hebben we het graag.', 'Ik sta hier. Dat is mijn werk. Ik doe het goed.', 'Geen goblin komt hier voorbij. Behalve Snik. Die betaalt.'],
  nacht: ['Wat doe jij nog buiten? Het is laat.', 'Ik hoorde iets achter de muur. Vast de wind. Toch?', 'De sterren zijn mooi vannacht.'],
  regen: ['Goed voor de plantjes.', 'Nat, nat, nat.', 'Kom schuilen bij Olle!'],
  paard: ['Wat een mooi paard!', 'Joris heeft hem goed verzorgd, ik zie het.'],
  huurling: ['Loop je met {huurling}? Dapper. Of duur.', 'Zeg, betaalt {huurling} zijn bier nog?'],
  bouw: ['Ze zijn aan het bouwen! {bouw}, zeggen ze.', 'Al dat gehamer. Maar het wordt mooi.', 'Heb jij dat allemaal betaald?'],
  gehucht: ['Alva heeft grote plannen. Alleen geen goud.', 'Het zou hier leuker zijn met wat bloemen.'],
  tuin: ['Heb je de tuin al geroken?', 'De bijen doen niets. Als jij niets doet.'],
  markt: ['Nel rekent te veel. Maar ze lacht er zo lief bij.', 'Er is markt! Er is elke dag markt!'],
  huizen: ['Ik woon hier nog maar pas. Heerlijk rustig. Op de monsters na.', 'Mijn huis ruikt naar vers hout. Dankjewel.'],
  oven: ['De schoorsteen van Bram zie je tot in het moeras.', 'Bram zingt weer onder het smeden. Vals, maar hij zingt.'],
  kapel: ['De klok luidt altijd als ik net in slaap val.', 'Broeder Anselm zegende mijn schoenen. Ze passen nog steeds niet.'],
  toren: ['Ben je al boven geweest? Ik word al duizelig van de eerste trede.', 'Springen ze echt van die toren? Met vleugels?'],
  school: ['Juf Roza gaf me een raadsel. Ik denk nog.', 'Ik heb een boek geleend. Er stonden letters in.'],
  muur: ['Een muur! Een echte! Nu slaap ik weer.', 'Een stad met een muur. Mijn moeder zou het niet geloven.'],
  beeld: ['Je beeld lijkt goed. Alleen de neus is groter.', 'Elke nacht vuurwerk! Mijn hond is het er niet mee eens.'],
  weide: ['Jij hebt Grom verslagen! Eindelijk weer rustige nachten.'],
  bos: ['Is die spin echt dood? Helemaal dood?'],
  moeras: ['Sinds jij in het moeras was, ruikt het daar beter. Een beetje.'],
  woestijn: ['Mijn neef in de woestijn zegt dat jij een koning hebt verslagen.'],
  sneeuw: ['Je hebt de kou getrotseerd! Ik niet. Ik heb een kachel.'],
  vulkaan: ['Een draak verslaan! En ik ben al bang voor de geit.'],
  schaduw: ['Morvath is verslagen. Ik zeg het elke ochtend hardop, zo fijn is het.', 'Alles wat we hebben, hebben we aan jou te danken.'],
};
