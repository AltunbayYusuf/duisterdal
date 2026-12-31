// Huurlingen: vier vechtersbazen bij het vuur achter de smidse. Ze doen niets voor niets.

/** Een dag van een huurling, in tellen. In het dorp en in kampen staat de klok stil. */
export const HIRE_DAY = 840;
/** Zoveel dagen kun je hoogstens vooruit betalen. */
export const HIRE_MAX = 5;

/** Hoe goed jullie elkaar kennen: vanaf zoveel samen verslagen vijanden. Elke stap is goedkoper en sterker. */
export const BONDS = [
  { at: 0, name: 'Vreemden' },
  { at: 60, name: 'Bekenden' },
  { at: 250, name: 'Kameraden' },
  { at: 700, name: 'Vrienden voor het leven' },
];
export const BOND_PRICE = 0.08, BOND_POWER = 0.07;

/** Wat een huurling kan dragen. */
export const WEARS = ['weapon', 'helm', 'armor', 'gloves', 'pants', 'boots', 'cape'];

/**
 * price: keer de gewone dagprijs. hp, dmg: keer wat jij zou hebben met dezelfde gear. lure: kans dat een vijand op hem afgaat.
 * points: hoe de punten van zijn level verdeeld zijn. near / far: zo ver blijft een schutter van zijn doel.
 */
export const MERCS = {
  dirk: {
    name: 'Dirk de Muur', short: 'Dirk', role: 'Schildvechter', cls: 'krijger', weapon: 'hamer', price: 1, hp: 1.9, dmg: 0.3, lure: 0.72, color: '#9ec2f0',
    does: 'Daagt vijanden uit, zodat ze hem slaan en niet jou. Met zijn schild deelt hij stoten uit die verdoven.',
    points: { str: 0.4, vit: 0.35, def: 0.25 }, gift: 'ring',
    look: { skin: '#d8a078', cloth: '#4a5a7a', plate: '#8e98a8', legs: '#4a4038', beard: '#8a3a1c', bulky: true, shield: '#5f78a0', scale: 1.03 },
    story: [
      ['Ik heb twaalf jaar een deur bewaakt in Zilverhaven. Niemand kwam erdoor. Niemand.', 'Op mijn laatste dag heb ik gekeken wat erachter zat. Een bezemkast.'],
      ['Mijn broer zat bij de Laatste Wacht, in de Schaduwvelden. Hij hield de poort open tot iedereen binnen was. Iedereen behalve hij.', 'Daarom sta ik vooraan. Iemand moet het doen.'],
      ['Ik heb nog nooit gezegd dat ik iets leuk vond. Dit vond ik leuk.', 'Hier, deze was van mijn broer. Nee, ik huil niet. Er zit een draak in mijn oog.'],
    ],
    lines: {
      hire: ['Goed. Jij loopt, ik sta in de weg.', 'Afgesproken. Blijf achter mij.', 'Ik ben geen man van veel woorden. Dit waren ze.'],
      again: ['Nog een dag. Goed.', 'Je betaalt netjes. Dat zie je niet vaak.'],
      bye: ['De dag zit erop. Ik ga zitten.', 'Klaar voor vandaag. Je weet waar het vuur is.'],
      soon: ['Nog een minuut, dan ben ik weg.'],
      stay: ['De tijd is om. Maar ik laat niemand achter in een kerker.'],
      fight: ['Hier! Sla mij maar!', 'Kom maar op.', 'Is dat alles?', 'Achter mij!'],
      boss: ['Grote. Goed. Die mis ik tenminste niet.', 'Ik hou hem bezig. Jij doet de rest.'],
      down: ['Even... liggen.', 'De muur... is om.'],
      up: ['Ik stond al bijna.', 'Bedankt. Vertel het niet door.'],
      low: ['Achteruit, jij! Drink iets!', 'Je bloedt. Dat hoort niet.'],
      dead: ['Nee! Sta op!'],
      wall: ['Die muur daar klinkt hol. Ik ken muren.'],
      riddle: ['Een raadsel. Ik wacht wel.', 'Mag ik de tralies niet gewoon verbuigen?'],
      night: ['Donker. Goed. Dan zien ze mij ook niet.'],
      level: ['Je wordt sterker. Ik zag het.'],
      idle: ['Stil hier. Goed.', 'Ik heb ooit een hele zin gezegd. Hij viel tegen.', 'Mijn schild heet Greet.', 'Als je moe bent, leun maar.', 'Er zit een steentje in mijn laars. Al drie jaar.'],
      zones: { weide: 'Gras. Prima.', bos: 'Bomen. Dat zijn ook een soort muren.', moeras: 'Mijn laarzen zijn vol. Ik zeg niet waarmee.', woestijn: 'Zand in het harnas. Overal zand.', sneeuw: 'Koud. Lekker.', vulkaan: 'Hier smelt mijn schild. Greet vindt het niks.', schaduw: 'Hier stond mijn broer.', storm: 'Ik kan niet zwemmen. Greet wel, die zinkt gewoon.', zwam: 'Een bos van hoeden. En er zit geen hoofd onder.', koper: 'Iedereen staat stil en houdt zijn mond. Fijne stad.', zout: 'Mijn spiegelbeeld keek me aan. We hebben geknikt.', wolk: 'Diep. Niet kijken. Greet kijkt ook niet.', diep: 'Greet drijft niet. Ik ook niet. Dat scheelt.', einde: 'Dit land is van papier. Ik let op waar ik Greet neerzet.' },
    },
  },
  jet: {
    name: 'Jet Raakschot', short: 'Jet', role: 'Boogschutter', cls: 'jager', weapon: 'boog', price: 1.1, hp: 1, dmg: 0.46, lure: 0.2, near: 5, far: 13, color: '#f0a0c0',
    does: 'Schiet van ver en doet de meeste schade van allemaal. Om de paar tellen lost ze drie pijlen tegelijk.',
    points: { agi: 0.65, vit: 0.3, def: 0.05 }, gift: 'amulet',
    look: { skin: '#8a5a3c', cloth: '#8a3f5a', hair: '#1c1210', legs: '#4a3428', cape: '#5a2a3f' },
    story: [
      ['Ze noemen me Raakschot omdat ik ooit een appel van het hoofd van een koe schoot. Van honderd passen ver!', 'De koe heeft er niets van gemerkt. Een heel goede koe.'],
      ['Goed, eerlijk. Het was geen appel, het was een pet. En hij zat op een boer. En ik mikte op de koe.', 'Zeg het niet tegen Finn van het jagerskamp. Die gelooft het nog altijd.'],
      ['Ik hield een lijstje bij van schoten die er echt toe deden. Het waren er drie. Sinds ik met jou meeloop, ben ik gestopt met tellen.', 'Hier. Dit bracht mij altijd geluk. Nu jij.'],
    ],
    lines: {
      hire: ['Slimme keuze. Dirk raakt nog geen schuur van binnenuit.', 'Betaald is betaald! Wijs maar aan wat om moet.', 'Ik mis nooit. Behalve op dinsdag.'],
      again: ['Nog een dag? Je kunt gewoon niet zonder mij.', 'Ik wist het. Niemand huurt Jet maar één keer.'],
      bye: ['Mijn dag zit erop. Probeer niet te sterven zonder mij!', 'Ik ga naar het vuur. Daar zit nog soep.'],
      soon: ['Nog een minuutje, baas. Wil je langer, dan kost dat iets.'],
      stay: ['Mijn tijd is om, maar ik loop niet alleen terug door dit gat.'],
      fight: ['Die links is van mij! En die rechts ook!', 'Raak! Zag je dat? Zeg dat je het zag.', 'Bukken!', 'Te langzaam!'],
      boss: ['Zo groot, die mis ik zelfs met mijn ogen dicht. Zal ik?', 'Kijk, een doelwit met een kroon op. Attent.'],
      down: ['Au! Wie schiet er nou terug?', 'Zeg tegen Finn... dat ik won...'],
      up: ['Dat was een slimme truc van mij. Doen alsof.', 'Bedankt. We zeggen dat ik uitgleed.'],
      low: ['Jij ziet er slecht uit. Slechter dan anders!', 'Drinken! Nu! Ik heb nog geld van je tegoed!'],
      dead: ['Hé! Wie betaalt mij nu?'],
      wall: ['Zie je die barsten? Sla daar eens op, ik voel tocht.'],
      riddle: ['Ooh, een raadsel. Ik weet het antwoord. Ik zeg het alleen niet.', 'Kan ik er een pijl in schieten? Nee? Jammer.'],
      night: ['Schieten in het donker. Eindelijk een uitdaging.'],
      level: ['Kijk jou eens groeien! Dat komt door mij.'],
      idle: ['Wist je dat ik een keer een vlieg uit de lucht schoot? De vlieg weet het nog.', 'Zullen we wedden wie de volgende raakt? Om tien goud?', 'Mijn boog is ouder dan Dirk. En buigzamer.', 'Ik zing ook. Zal ik? Nee? Je weet niet wat je mist.', 'Als je een pijl vindt: die is van mij.'],
      zones: { weide: 'De koeien kijken weer naar mij. Ze weten het nog.', bos: 'Finn zit hier ergens. Doe alsof je me niet kent.', moeras: 'Ik ruik niets. Ik wíl niets ruiken.', woestijn: 'Eindelijk vrij zicht. Hier kan ik een hele dag ver schieten.', sneeuw: 'Mijn vingers! Ik heb die nodig!', vulkaan: 'Gratis brandende pijlen. Ik klaag niet.', schaduw: 'Hier maak ik geen grapjes. Nou ja. Eentje dan.', storm: 'Een pijl tegen deze wind in? Let op en leer.', zwam: 'Niet op de paarse dingen schieten. Ik weet waarom. Vraag niet hoe.', koper: 'Een pop die beweegt als ik knipper? Dan doe ik één oog dicht. Het andere heb ik nodig om te mikken.', zout: 'Ik schoot op zo’n ridder en kreeg mijn eigen pijl terug. Keurig in het midden, dat wel.', wolk: 'Als ik hier mis, valt mijn pijl op iemands moestuin. Ik mis dus niet.', diep: 'Een pijl onder water komt drie meter ver. De mijne vier.', einde: 'Iemand heeft mijn neus te groot getekend. Kijk dan. Veel te groot.' },
    },
  },
  linde: {
    name: 'Zuster Linde', short: 'Linde', role: 'Genezer', cls: 'magier', weapon: 'staf', price: 1.25, hp: 1, dmg: 0.24, lure: 0.14, near: 5, far: 11, color: '#ffe9a0',
    does: 'Geneest je zodra je gewond raakt en zet een schild van licht om je heen als het echt misgaat.',
    points: { int: 0.55, vit: 0.4, def: 0.05 }, gift: 'cape',
    look: { skin: '#f0d0b8', cloth: '#efe8d8', hair: '#d8a040', robe: true, chain: true, legs: '#c8bca0', cape: '#d8b45a' },
    story: [
      ['In het klooster moest je altijd fluisteren. Negen jaar lang heb ik gefluisterd.', 'DAAR BEN IK NU VAN AAN HET BIJKOMEN.'],
      ['Ik ben weggegaan toen de overste zei dat je monsters niet mag slaan. Ik vroeg: ook niet een beetje?', 'Toen lag er al een op de vloer. Het was een lastig gesprek.'],
      ['Ik ken de naam van iedereen die ik niet kon redden. Het zijn er elf. Jij staat er niet bij, en dat blijft zo.', 'Draag dit. Dat was geen vraag.'],
    ],
    lines: {
      hire: ['Ik genees alles, behalve domheid. Ga maar voor.', 'Goed, ik ga mee. Iemand moet op je letten.', 'Heb je gegeten? Nee? Dat dacht ik al.'],
      again: ['Nog een dag. Je bent nog niet beter.', 'Ik blijf. Je hebt nog blauwe plekken van gisteren.'],
      bye: ['Mijn dag is voorbij. Drink water en slaap genoeg.', 'Ik ga terug naar het vuur. Blijf heel, alsjeblieft.'],
      soon: ['Nog een minuut, dan moet je weer op jezelf passen.'],
      stay: ['Mijn tijd is om, maar ik laat geen patiënt achter in een kerker.'],
      fight: ['Het licht is met ons. En ik ook.', 'Dit doet jou meer pijn dan mij!', 'Voorzichtig met je knieën!', 'Sla eens met je andere arm!'],
      boss: ['Adem in. Adem uit. En ga dan opzij.', 'Dat wordt een grote rekening voor de dokter.'],
      down: ['Nu heb ík... een zuster nodig...', 'Niet schrikken... even rusten...'],
      up: ['Dat was heel lief van je. En slordig verbonden.', 'Dank je. Nu jij weer.'],
      low: ['Stilstaan! Ik ben ermee bezig!', 'Dat zijn wonden waar ik niet blij van word!'],
      dead: ['Niet jij ook!'],
      wall: ['Hoor je dat gruis vallen? Die muur heeft een zwakke plek.'],
      riddle: ['Rustig aan. Een raadsel loopt niet weg.', 'In het klooster hadden we ook zoiets. Maar dan met soep.'],
      night: ['Het is laat. Je hoort eigenlijk in bed.'],
      level: ['Ik zie het aan je houding. Je groeit.'],
      idle: ['Je loopt scheef. Laat me straks je enkel zien.', 'Een appel per dag, en een drankje per gevecht.', 'Ik heb gewonnen met kaarten van Dirk. Hij weet nog niet dat we speelden.', 'Neurie ik te hard? Mooi.', 'Rechtop lopen. Je bent een held, geen garnaal.'],
      zones: { weide: 'Kamille, madeliefjes... een hele apotheek.', bos: 'Niet aan de spinnen zitten. Ook niet aan de zachte.', moeras: 'Als je hier iets drinkt, zeg ik het maar één keer.', woestijn: 'Hoofd bedekken. Nee, een helm telt niet.', sneeuw: 'Handen in je mouwen. Je hebt er maar twee.', vulkaan: 'Alles hier is slecht voor je longen. Alles.', schaduw: 'Blijf dicht bij het licht. Dat ben ik.', storm: 'Zout water in een wond. Dat wordt gillen vandaag.', zwam: 'Drie soorten hier zijn eetbaar. Eén daarvan maar één keer.', koper: 'Tweehonderd jaar stilgestaan, en nergens een doorligplek. Ik wil het adres van hun dokter.', zout: 'Zout in de wonde, zeggen ze altijd. Ik zeg dan: begin maar bij jezelf.', wolk: 'Zestig jaar niet geslapen? Daar bestaat geen kruid voor. Wel een liedje.', diep: 'Alles hier is nat. Zelfs mijn droge kruiden.', einde: 'Papier snijdt. Handschoenen aan. Ja, jij ook.' },
    },
  },
  snik: {
    name: 'Snik', short: 'Snik', role: 'Buitzoeker', cls: 'schurk', weapon: 'dolk', price: 0.6, hp: 0.9, dmg: 0.27, lure: 0.3, color: '#9be05a', after: 'weide',
    does: 'Zat vroeger bij de bende van Grom. Vindt meer goud en soms een extra stuk buit, raapt alles op en steekt vijanden in de rug.',
    points: { agi: 0.6, vit: 0.3, def: 0.1 }, gift: 'gloves',
    look: { skin: '#6fae3d', cloth: '#5a4a8a', legs: '#4a3428', ears: true, nose: true, sack: true, scale: 0.8 },
    story: [
      ['Grom zei: Snik te klein voor bende. Snik mag pannen tellen.', 'Er waren elf pannen. Snik was heel goed in pannen.'],
      ['Snik vond ooit hele grote schatkist. Kon hem niet dragen. Snik is er drie dagen op gaan zitten.', 'Toen kwam eigenaar. Dat was geen fijne dag.'],
      ['Jij bent eerste baas die Snik niet schopt. Snik heeft iets voor jou bewaard.', 'Snik heeft het NIET gestolen. Snik weet gewoon niet van wie het is. Dat is heel iets anders.'],
    ],
    lines: {
      hire: ['Goud! Snik gaat mee! Snik ging al bijna mee!', 'Snik niet stelen. Snik vinden.', 'Baas betaalt, Snik draagt zak.'],
      again: ['Meer goud! Baas is beste baas!', 'Snik blijft! Snik had zijn zak al ingepakt, maar nu niet meer!'],
      bye: ['Dag om. Snik gaat goud tellen. Het is niet veel. Snik telt het vaak.', 'Snik moet gaan. Baas niet doodgaan, ja?'],
      soon: ['Snik ziet zon zakken. Nog één minuutje!'],
      stay: ['Tijd is om, maar Snik gaat niet alleen door die gang. Daar zijn dingen.'],
      fight: ['Snik prikt!', 'Van achter! Altijd van achter!', 'Niet Snik slaan! Baas slaan!', 'Heeft die goud? Die heeft vast goud!'],
      boss: ['Oei oei oei. Groot. Heel groot. Snik staat achter baas.', 'Die heeft vast grote schatkist!'],
      down: ['Snik is dood. Echt waar. Loop maar door.', 'Au au au au.'],
      up: ['Baas kwam terug! Niemand komt ooit terug!', 'Snik deed alsof. Bijna.'],
      low: ['Baas lekt! Baas lekt!', 'Niet doodgaan! Snik kan jou niet dragen!'],
      dead: ['Baas? Baas! ... Mag Snik jouw laarzen?'],
      wall: ['Snik ruikt goud! Achter die muur! Daar, met de barsten!'],
      riddle: ['Snik snapt het niet. Snik snapt wel de kist.', 'Kunnen we het raadsel niet gewoon omkopen?'],
      night: ['Donker is fijn. In donker is iedereen klein.'],
      level: ['Baas wordt groot! Snik blijft klein. Is goed.'],
      idle: ['Wat zit er in die kist? En in die? En in die?', 'Snik had vroeger een steen. Het was een goede steen.', 'Als Snik rijk is, koopt Snik een deur. En dan een huis eromheen.', 'Mag Snik die knoop hebben? Die daar. Van jouw jas.', 'Grom rook naar soep. Snik mist soep.'],
      zones: { weide: 'Hier woonde Snik! In een gat! Was goed gat.', bos: 'Spinnen kietelen. En dan bijten ze.', moeras: 'Oh! Ruikt naar thuis!', woestijn: 'Veel zand. Geen goud. Snik heeft gekeken.', sneeuw: 'Snik ziet zijn voeten niet meer. Heeft Snik nog voeten?', vulkaan: 'Rode soep! Niet drinken, Snik. Niet drinken.', schaduw: 'Snik houdt baas zijn mantel vast. Is dat goed?', storm: 'Boot ging op en neer. Snik zijn ontbijt ook.', zwam: 'Boing! Baas! Snik doet boing!', koper: 'Sleuteltjes! Knoopjes! Schroefjes! Snik heeft te weinig zakken!', zout: 'Twee Snikken! Eentje staat op zijn kop! Die krijgt niks van mijn buit!', wolk: 'Snik heeft een wolk geproefd. Smaakt naar natte sok!', diep: 'Snik kan niet zwemmen! ... Snik kan wel zwemmen!', einde: 'Snik is een tekening! Snik is best goed gelukt!' },
    },
  },
};
/** Kansen van Snik: zoveel meer goud van vijanden, en zo vaak een extra stuk buit. */
export const SNIK_GOLD = 0.15, SNIK_SPOIL = 0.1;
