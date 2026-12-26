// Personages, opdrachten en prestaties.
// Doelen: kill (mobs, n), boss (zone), visit (kamp), chest (n), giant (id), rune (n), level (n),
// upgrade (n), abyss (verdieping). Beloning: xp en goud schalen met het level van de opdracht.

export const NPCS = {
  alva: { name: 'Burgemeester Alva', role: 'Burgemeester', lines: ['Duisterdal rekent op jou.', 'Vroeger was het hier zo rustig...', 'De zegels van de bazen openen de weg naar Koning Morvath.'], look: { skin: '#e8b98f', cloth: '#7a2f4a', hair: '#d8d2c8', robe: true, cape: '#5a1f38', chain: true } },
  bram: { name: 'Smid Bram', role: 'Smid', does: 'smith', lines: ['Een goed zwaard is het halve werk.', 'Breng me iets moois om op te slaan!', 'Breek je oude troep af, dan hou je essentie over.'], look: { skin: '#c98f64', cloth: '#5a3a24', hair: '#2d1c10', beard: '#2d1c10', bulky: true, weapon: 'hamer' } },
  mira: { name: 'Handelaar Mira', role: 'Winkel', does: 'shop', lines: ['Koopjes! Echte koopjes!', 'Drankjes op? Ik heb er genoeg.', 'Geen geld terug bij overlijden.'], look: { skin: '#e8b98f', cloth: '#3f7a5a', hair: '#c9883a' } },
  olle: { name: 'Waard Olle', role: 'Herberg', does: 'inn', lines: ['Stoofpot? Vandaag maar één oog erin.', 'Slapen kan boven. Snurken ook.', "'s Nachts lopen er doden over de weide. Slaap liever."], look: { skin: '#f0c8a0', cloth: '#a8542e', beard: '#b5651d', bulky: true, belly: true } },
  joris: { name: 'Stalmeester Joris', role: 'Stal', does: 'stable', lines: ['Een paard bijt nooit. Bijna nooit.', 'Druk op H en je zit in het zadel.'], look: { skin: '#c98f64', cloth: '#6b7a3a', hair: '#8a5a2a', hat: 'straw' } },
  zeno: { name: 'Leermeester Zeno', role: 'Leermeester', does: 'trainer', lines: ['Kracht zonder kennis is lawaai.', 'Wil je opnieuw beginnen? Dat kan bij mij.'], look: { skin: '#a8704a', cloth: '#2f4a7a', beard: '#e8e4dc', hood: true, robe: true, weapon: 'staf' } },
  lyra: { name: 'Betoveraar Lyra', role: 'Betoveraar', does: 'enchant', lines: ['De runenstenen fluisteren... hoor je ze ook?', 'Essentie is overal. Je moet haar alleen vangen.'], look: { skin: '#d8a888', cloth: '#5a3a9a', hair: '#8a5aff', robe: true, eyes: '#7affd8' } },
  pip: { name: 'Uitvinder Pip', role: 'Woont in de molen', poi: 'Molen van Bas', lines: ['Vallen is ook vliegen. Alleen korter.', 'Mijn vorige proefpiloot was een kip. Die kon het al.', 'Zie je die draaiende lucht? Dat is warmte. Daar kun je op zweven!'], look: { skin: '#e8b98f', cloth: '#4a7a9a', hair: '#e0702e', goggles: true, scale: 0.84, cape: '#c8402e' } },
  finn: { name: 'Jager Finn', role: 'Jagerskamp', does: 'shop', zone: 'bos', lines: ['Blijf op het pad als het donker wordt.', 'De spinnen worden elk jaar groter.'], look: { skin: '#e0b080', cloth: '#3f5a2a', hair: '#8a4a1a', cape: '#2f4a22', weapon: 'boog' } },
  wilma: { name: 'Kruidenvrouw Wilma', role: 'Paaldorp', does: 'shop', zone: 'moeras', lines: ['Ruik je dat? Dat is de lente hier.', 'Niet aan de paddenstoelen zitten. Nee, ook die niet.'], look: { skin: '#d8b090', cloth: '#5a6a3a', hair: '#b8b0a0', hood: true, robe: true } },
  samir: { name: 'Karavaanleider Samir', role: 'Karavaankamp', does: 'shop', zone: 'woestijn', lines: ['Water verkoop ik niet. Dat drink ik zelf.', 'Als het zand beweegt: rennen.'], look: { skin: '#a8703f', cloth: '#e8dcc0', mask: '#3f7ab0', beard: '#1a120c' } },
  ingrid: { name: 'Berggids Ingrid', role: 'Berghut', does: 'shop', zone: 'sneeuw', lines: ['Koud? Dit is zomer.', "Yeti's ruiken je van een kilometer ver."], look: { skin: '#f0d0b8', cloth: '#6b4a34', hair: '#f0d070', cape: '#e8e4dc', fur: true } },
  ferro: { name: 'Alchemist Ferro', role: 'Askamp', does: 'shop', zone: 'vulkaan', lines: ['Mijn wenkbrauwen? Die groeien wel terug.', 'Adem niet te diep in. Of beter: helemaal niet.'], look: { skin: '#b8825a', cloth: '#7a3a1c', hair: '#1a1a1a', goggles: true } },
  elara: { name: 'Paladijn Elara', role: 'Laatste Wacht', does: 'shop', zone: 'schaduw', lines: ['Wij zijn de laatste wacht. Achter ons is niemand meer.', 'Het licht houdt stand zolang wij dat doen.'], look: { skin: '#c98f64', cloth: '#e8e4dc', plate: '#e8bd4a', hair: '#f4e8c0', cape: '#f4f0e6', weapon: 'zwaard', shield: '#e8bd4a' } },
};

const GOBLINS = ['goblin', 'goblinschutter', 'bomgoblin', 'schatgoblin'];

export const QUESTS = {
  // Het verhaal
  m1: { main: true, giver: 'alva', level: 1, name: 'Een plaag van slijm', text: 'Welkom in Duisterdal, vreemdeling. De weide zit vol slijm en de boeren durven hun veld niet meer op. Ruim jij er een paar op?', done: 'Kijk eens aan, je kunt met een wapen overweg. Dan heb ik meer werk voor je.', goals: [{ type: 'kill', mobs: ['slijm'], n: 5, label: 'Dood slijmen' }], reward: { xp: 0.9, gold: 2, potions: 2 } },
  m2: { main: true, giver: 'alva', after: 'm1', level: 2, name: 'Goblins voor de poort', text: 'Goblins stelen ons vee en onze pannen. Vooral die pannen doen pijn. Laat zien dat ze hier niet welkom zijn.', done: 'De pannen zijn terug! Neem deze helm, hij was van mijn grootvader.', goals: [{ type: 'kill', mobs: GOBLINS, n: 7, label: 'Dood goblins' }], reward: { xp: 0.8, gold: 2, item: { type: 'helm', rarity: 'ongewoon' } } },
  m3: { main: true, giver: 'alva', after: 'm2', level: 5, name: 'De Goblingrot', text: 'Hun koning, Grom, zit in een grot ten zuiden van hier. Volg de weg naar het zuiden. Zonder hem valt de bende uiteen.', done: 'Grom verslagen! Hij droeg een zegel van Koning Morvath... Dat is geen toeval. Joris heeft een paard voor je klaarstaan, je zult het nodig hebben.', goals: [{ type: 'boss', zone: 'weide' }], reward: { xp: 0.7, gold: 5, horse: true, item: { type: 'weapon', rarity: 'zeldzaam' } } },
  m4: { main: true, giver: 'alva', after: 'm3', level: 9, name: 'Het Duisterwoud', text: 'Er zijn zes zegels, en ze houden de poort naar Morvath dicht. Het tweede ligt in het Duisterwoud, in het zuidwesten. Zoek jager Finn, en daarna de spinnenkoningin.', done: 'Twee zegels. Het woud ademt weer.', goals: [{ type: 'visit', zone: 'bos' }, { type: 'boss', zone: 'bos' }], reward: { xp: 0.6, gold: 5, item: { type: 'amulet', rarity: 'zeldzaam' } } },
  m5: { main: true, giver: 'alva', after: 'm4', level: 13, name: 'Wat er in het moeras kwaakt', text: 'In het Rottemoeras, recht naar het zuiden, is een oude tempel gezonken. Iets heel groots houdt daar het derde zegel warm.', done: 'Je ruikt verschrikkelijk. Maar je hebt het zegel!', goals: [{ type: 'visit', zone: 'moeras' }, { type: 'boss', zone: 'moeras' }], reward: { xp: 0.6, gold: 5, item: { type: 'cape', rarity: 'zeldzaam' } } },
  m6: { main: true, giver: 'alva', after: 'm5', level: 17, name: 'De vloek van Nefkar', text: 'Karavanen verdwijnen in het Zinderzand. Farao Nefkar is ontwaakt, en hij wil zijn zegel niet afgeven.', done: 'Een farao! Nu ja, een gewezen farao.', goals: [{ type: 'visit', zone: 'woestijn' }, { type: 'boss', zone: 'woestijn' }], reward: { xp: 0.6, gold: 6, item: { type: 'ring', rarity: 'episch' } } },
  m7: { main: true, giver: 'alva', after: 'm6', level: 21, name: 'Een hart van ijs', text: 'De Vorsttoppen waren ooit groen. Sylva heeft ze bevroren. Ga naar het noordoosten en neem warme sokken mee.', done: 'Vijf zegels. Morvath moet je naam nu wel kennen.', goals: [{ type: 'visit', zone: 'sneeuw' }, { type: 'boss', zone: 'sneeuw' }], reward: { xp: 0.6, gold: 6, item: { type: 'armor', rarity: 'episch' } } },
  m8: { main: true, giver: 'alva', after: 'm7', level: 25, name: 'Het hol van de draak', text: 'Het laatste zegel hangt om de hals van een draak. Ja, een echte. In het noorden, onder de vulkaan. Het spijt me.', done: 'Een draak... Ze gaan liederen over je zingen. Slechte, waarschijnlijk, maar toch.', goals: [{ type: 'visit', zone: 'vulkaan' }, { type: 'boss', zone: 'vulkaan' }], reward: { xp: 0.6, gold: 7, item: { type: 'weapon', rarity: 'episch' } } },
  m9: { main: true, giver: 'alva', after: 'm8', level: 30, name: 'De Troon van het Duister', text: 'De zes zegels gloeien. De poort in de Schaduwvelden gaat voor je open. Maak er een einde aan, held.', done: 'Het is voorbij. Duisterdal heeft weer licht, en dat is jouw werk. Hoe moeten we je ooit bedanken?', goals: [{ type: 'visit', zone: 'schaduw' }, { type: 'boss', zone: 'schaduw' }], reward: { xp: 1, gold: 15, item: { type: 'weapon', rarity: 'legendarisch' }, skill: 3 } },

  // Dorp
  s_olle: { giver: 'olle', level: 3, name: 'Wolven bij de herberg', text: 'Mijn gasten worden gebeten nog voor ze betaald hebben. Dat is slecht voor de zaken. Zes wolven, graag.', done: 'Mooi zo. Deze is van het huis!', goals: [{ type: 'kill', mobs: ['wolf'], n: 6, label: 'Dood wolven' }], reward: { xp: 0.6, gold: 3, potions: 3 } },
  s_mira: { giver: 'mira', level: 3, name: 'Verloren kisten', text: 'Mijn karren zijn overvallen en de kisten liggen overal. Maak er een paar open. Wat erin zit, mag je houden.', done: 'Je hebt ze gevonden! Neem dit als dank.', goals: [{ type: 'chest', n: 4, label: 'Open schatkisten' }], reward: { xp: 0.6, gold: 3, item: { type: 'ring', rarity: 'zeldzaam' } } },
  s_bram: { giver: 'bram', level: 4, name: 'Smeed het ijzer', text: 'Gear die je niet verzorgt, laat je in de steek. Laat me iets van jou verbeteren, dan leer je het verschil.', done: 'Voel je dat? Dat is vakwerk.', goals: [{ type: 'upgrade', n: 3, label: 'Verbeter gear bij de smid' }], reward: { xp: 0.5, gold: 4, essence: 20 } },
  p1: { giver: 'pip', level: 4, name: 'Vleugels voor een held', text: 'Psst! Kun jij goed vallen? Mooi zo. Ik heb vleugels gebouwd, maar de wespen prikken steeds gaten in mijn doek. Jaag er een paar weg, dan mag jij als eerste vliegen. Ik heb namelijk hoogtevrees.', done: 'Het doek is weer heel. Hier, trek ze aan! Spring ergens vanaf en houd spatie vast. En vertel me daarna of het werkt.', goals: [{ type: 'kill', mobs: ['wesp'], n: 5, label: 'Dood reuzenwespen' }], reward: { xp: 0.5, gold: 3, glider: true } },
  p2: { giver: 'pip', after: 'p1', level: 5, name: 'De proefvlucht', text: 'Overal op het eiland stijgt warme lucht op, ook hier vlak bij de molen. Ernaast heb ik een windmolentje gezet. Raak het aan, spring in de warme lucht, houd spatie vast en vlieg door mijn ringen.', done: 'Het werkt! Ik bedoel: natuurlijk werkt het. Ik heb nog meer routes uitgezet, over het hele eiland.', goals: [{ type: 'routes', n: 1 }], reward: { xp: 0.5, gold: 4, essence: 15 } },
  p3: { giver: 'pip', after: 'p2', level: 13, name: 'Vogelvrij', text: 'Acht routes heb ik uitgezet, van het moeras tot de vulkaan. Vlieg er vier uit, dan weet ik zeker dat mijn vleugels overal werken.', done: 'Zelfs de meeuwen zijn jaloers. Deze cape heb ik voor je genaaid.', goals: [{ type: 'routes', n: 4 }], reward: { xp: 0.7, gold: 6, item: { type: 'cape', rarity: 'episch' }, skill: 1 } },
  s_zeno: { giver: 'zeno', level: 6, name: 'Bewijs jezelf', text: 'Je hebt aanleg, maar aanleg is niets zonder oefening. Kom terug als je level 6 bent.', done: 'Goed. Dit extra punt heb je verdiend.', goals: [{ type: 'level', n: 6 }], reward: { xp: 0.3, gold: 3, skill: 2 } },
  s_knor: { giver: 'joris', level: 5, name: 'Oude Knor', text: 'Er loopt een everzwijn rond zo groot als een schuur. Oude Knor. Hij heeft mijn hek opgegeten. En de schuur.', done: 'Je hebt Knor verslagen? Dan ben je gekker dan ik dacht!', goals: [{ type: 'giant', id: 'knor' }], reward: { xp: 0.8, gold: 6, item: { type: 'boots', rarity: 'episch' } } },
  s_lyra: { giver: 'lyra', level: 15, name: 'Fluisterende stenen', text: 'Over het hele eiland staan twaalf runenstenen. Raak ze aan en luister. Vind je ze allemaal, dan geef ik je mijn kostbaarste bezit.', done: 'Twaalf stemmen, één lied... Dit is voor jou.', goals: [{ type: 'rune', n: 12 }], reward: { xp: 1, gold: 12, item: { type: 'amulet', rarity: 'legendarisch' }, skill: 2 } },
  s_afgrond: { giver: 'zeno', after: 's_zeno', level: 10, name: 'Kijk in de Afgrond', text: 'Achter het dorp gaapt een gat dat geen bodem heeft. Elke verdieping is erger dan de vorige. Daal af tot verdieping 5, en kom heel terug.', done: 'Je hebt in de Afgrond gekeken. En hij keek terug, zeker?', goals: [{ type: 'abyss', n: 5 }], reward: { xp: 0.8, gold: 8, item: { type: 'gloves', rarity: 'episch' } } },

  // Kampen
  b1: { giver: 'finn', level: 7, name: 'Acht poten te veel', text: 'De bosspinnen komen steeds dichter bij het kamp. Dun ze uit.', done: 'Eindelijk weer slapen zonder web in mijn gezicht.', goals: [{ type: 'kill', mobs: ['spin'], n: 8, label: 'Dood bosspinnen' }], reward: { xp: 0.5, gold: 3, item: { type: 'gloves', rarity: 'zeldzaam' } } },
  b2: { giver: 'finn', after: 'b1', level: 9, name: 'Berenplaag', text: 'Iets maakt de beren gek. Ze vallen iedereen aan. Het doet me pijn, maar het moet.', done: 'Rust zacht, grote jongens. En dank je.', goals: [{ type: 'kill', mobs: ['beer'], n: 5, label: 'Dood beren' }, { type: 'giant', id: 'barg' }], reward: { xp: 0.7, gold: 5, item: { type: 'weapon', rarity: 'episch' } } },
  w1: { giver: 'wilma', level: 11, name: 'Kikkerbillen', text: 'Voor mijn zalf heb ik gifkikkers nodig. Verse. Acht stuks. Niet aflikken.', done: 'Perfect. Je hebt er toch niet aan gelikt?', goals: [{ type: 'kill', mobs: ['kikker'], n: 8, label: 'Dood gifkikkers' }], reward: { xp: 0.5, gold: 3, potions: 4, item: { type: 'boots', rarity: 'zeldzaam' } } },
  w2: { giver: 'wilma', after: 'w1', level: 13, name: 'Boze zussen', text: 'De heksen waren ooit mijn zussen. Nu koken ze mensen. Dat gaat me net te ver.', done: 'Het familiefeest wordt rustig dit jaar.', goals: [{ type: 'kill', mobs: ['heks'], n: 5, label: 'Dood moerasheksen' }, { type: 'giant', id: 'krokomuil' }], reward: { xp: 0.7, gold: 5, item: { type: 'offhand', rarity: 'episch' } } },
  z1: { giver: 'samir', level: 15, name: 'Bandieten', text: 'Elke karavaan betaalt tol aan de bandieten. Vandaag betalen zij.', done: 'De weg is vrij. Mijn kamelen danken je. Op hun manier.', goals: [{ type: 'kill', mobs: ['bandiet'], n: 8, label: 'Dood woestijnbandieten' }], reward: { xp: 0.5, gold: 5, item: { type: 'pants', rarity: 'zeldzaam' } } },
  z2: { giver: 'samir', after: 'z1', level: 17, name: 'Onder het zand', text: 'Zandwormen trillen van honger. Hoor je het gerommel? Ren dan niet weg. Of juist wel.', done: 'Sarluk ook?! Mijn vriend, jij drinkt vandaag gratis.', goals: [{ type: 'kill', mobs: ['zandworm'], n: 5, label: 'Dood zandwormen' }, { type: 'giant', id: 'sarluk' }], reward: { xp: 0.7, gold: 7, item: { type: 'ring', rarity: 'episch' } } },
  v1: { giver: 'ingrid', level: 19, name: 'De roedel', text: 'De ijswolven jagen op mijn klimmers. Tien minder zou al helpen.', done: 'Goed gedaan. Warm je handen aan het vuur.', goals: [{ type: 'kill', mobs: ['ijswolf'], n: 10, label: 'Dood ijswolven' }], reward: { xp: 0.5, gold: 4, item: { type: 'cape', rarity: 'zeldzaam' } } },
  v2: { giver: 'ingrid', after: 'v1', level: 21, name: 'Voetstappen in de sneeuw', text: 'Voetstappen zo groot als een kist. Yeti\'s. En ergens daarboven zit hun koning.', done: 'Hrungar is dood? Dat bouwen we na in sneeuw!', goals: [{ type: 'kill', mobs: ['yeti'], n: 6, label: "Dood yeti's" }, { type: 'giant', id: 'yetikoning' }], reward: { xp: 0.7, gold: 7, item: { type: 'helm', rarity: 'episch' } } },
  a1: { giver: 'ferro', level: 23, name: 'Spelen met vuur', text: 'Ik heb de as van vuurgeesten nodig. Ze ontploffen graag, dus hou je wenkbrauwen in de gaten.', done: 'Prachtige as! En jij hebt je wenkbrauwen nog. Knap.', goals: [{ type: 'kill', mobs: ['vuurgeest'], n: 7, label: 'Dood vuurgeesten' }], reward: { xp: 0.5, gold: 5, item: { type: 'amulet', rarity: 'episch' } } },
  a2: { giver: 'ferro', after: 'a1', level: 25, name: 'Reuzen van lava', text: 'Een golem heeft een hart van magma. Ik wil er zes. Voor de wetenschap.', done: 'Nog warm! Heerlijk.', goals: [{ type: 'kill', mobs: ['golem'], n: 6, label: 'Dood lavagolems' }, { type: 'giant', id: 'magmareus' }], reward: { xp: 0.7, gold: 8, item: { type: 'armor', rarity: 'episch' } } },
  e1: { giver: 'elara', level: 27, name: 'Laat de doden rusten', text: 'De bezweerders wekken onze eigen gevallenen. Stop hen, zodat mijn broeders kunnen slapen.', done: 'Hun zielen zijn vrij. Dank je.', goals: [{ type: 'kill', mobs: ['necromant'], n: 5, label: 'Dood dodenbezweerders' }], reward: { xp: 0.5, gold: 5, item: { type: 'offhand', rarity: 'episch' } } },
  e2: { giver: 'elara', after: 'e1', level: 29, name: 'Wie waakt over ons', text: 'Iets ziet alles wat wij doen. Een oog, zo groot als een huis. Maak het blind.', done: 'Voor het eerst in jaren voel ik me niet bekeken.', goals: [{ type: 'kill', mobs: ['ridder'], n: 8, label: 'Dood schaduwridders' }, { type: 'giant', id: 'alziend' }], reward: { xp: 0.8, gold: 10, item: { type: 'ring', rarity: 'legendarisch' } } },
};

/** Prestaties: `stat` telt mee in p.tally, `check` kijkt naar de speler zelf. */
export const ACHIEVEMENTS = {
  bloed: { name: 'Eerste bloed', text: 'Dood je eerste vijand', stat: 'kills', n: 1 },
  honderd: { name: 'Honderd man sterk', text: 'Dood 100 vijanden', stat: 'kills', n: 100 },
  duizend: { name: 'Legende', text: 'Dood 1000 vijanden', stat: 'kills', n: 1000 },
  elite: { name: 'Elitejager', text: 'Dood 25 elites', stat: 'elites', n: 25 },
  reus: { name: 'Reuzendoder', text: 'Versla alle zeven reuzen', stat: 'giants', n: 7 },
  l10: { name: 'Gevorderd', text: 'Bereik level 10', check: (p) => p.level, n: 10 },
  l20: { name: 'Veteraan', text: 'Bereik level 20', check: (p) => p.level, n: 20 },
  l30: { name: 'Meester', text: 'Bereik level 30', check: (p) => p.level, n: 30 },
  baas: { name: 'Baas boven baas', text: 'Versla je eerste eindbaas', check: (p) => p.bosses.length, n: 1 },
  bazen: { name: 'Redder van Duisterdal', text: 'Versla alle zeven eindbazen', check: (p) => p.bosses.length, n: 7 },
  perfect: { name: 'Onaantastbaar', text: 'Versla een eindbaas zonder geraakt te worden', stat: 'perfect', n: 1 },
  kist: { name: 'Schatzoeker', text: 'Open 40 schatkisten', stat: 'chests', n: 40 },
  runen: { name: 'Steenfluisteraar', text: 'Vind alle runenstenen', check: (p) => p.runes.length, n: 12 },
  reiziger: { name: 'Wereldreiziger', text: 'Bezoek alle kampen', check: (p) => p.visited.length, n: 6 },
  goud: { name: 'Rijk', text: 'Verzamel in totaal 25.000 goud', stat: 'gold', n: 25000 },
  legende: { name: 'Glimmend', text: 'Vind een legendarisch voorwerp', stat: 'legendary', n: 1 },
  legendes: { name: 'Verzamelaar', text: 'Vind 15 legendarische voorwerpen', stat: 'legendary', n: 15 },
  smid: { name: 'Vakwerk', text: 'Verbeter een voorwerp tot +10', stat: 'maxplus', n: 1 },
  parry: { name: 'Muur van staal', text: 'Weer 25 klappen perfect af', stat: 'parries', n: 25 },
  kop: { name: 'Scherpschutter', text: 'Raak 50 vijanden in het hoofd', stat: 'headshots', n: 50 },
  combo: { name: 'Niet te stoppen', text: 'Haal een reeks van 15 kills', stat: 'bestStreak', n: 15 },
  dief: { name: 'Houd de dief', text: 'Vang 3 schatgoblins', stat: 'thieves', n: 3 },
  diep10: { name: 'Diep gevallen', text: 'Bereik verdieping 10 in de Afgrond', check: (p) => p.abyss, n: 10 },
  diep25: { name: 'Bodemloos', text: 'Bereik verdieping 25 in de Afgrond', check: (p) => p.abyss, n: 25 },
  vogel: { name: 'Vogelvrij', text: 'Zweef in totaal 3 kilometer', stat: 'glide', n: 3000 },
  piloot: { name: 'Luchtacrobaat', text: 'Haal goud op drie vliegroutes', stat: 'goldFlights', n: 3 },
  duik: { name: 'Uit de lucht gevallen', text: 'Raak 25 vijanden met een duikaanval', stat: 'plunges', n: 25 },
  helper: { name: 'Behulpzaam', text: 'Voltooi 12 opdrachten', check: (p) => p.quests.done.length, n: 12 },
};

/** Huisdieren vallen zelden uit bazen en lopen met je mee. Ze rapen goud op en bijten mee. */
export const PETS = {
  slijmpje: { name: 'Slijmpje', from: 'weide', model: { kind: 'slime', skin: '#7ae86a', scale: 0.4 } },
  spinnetje: { name: 'Kriebel', from: 'bos', model: { kind: 'spider', skin: '#5a3f7a', cloth: '#ff7ad0', scale: 0.32 } },
  kikkertje: { name: 'Kwaakje', from: 'moeras', model: { kind: 'frog', skin: '#6ad87a', cloth: '#fff07a', scale: 0.45 } },
  scarabee: { name: 'Scarabee', from: 'woestijn', model: { kind: 'spider', look: 'crab', skin: '#e8bd4a', cloth: '#2f8fd0', scale: 0.35 } },
  ijspinguin: { name: 'Meneer Pinguïn', from: 'sneeuw', model: { kind: 'bird', look: 'penguin', skin: '#22283a', cloth: '#f4f4f0', scale: 0.6 } },
  draakje: { name: 'Baby-Ignarok', from: 'vulkaan', model: { kind: 'dragon', skin: '#c23a1e', cloth: '#ffcf5a', scale: 0.22 } },
  schaduwkat: { name: 'Schaduwkat', from: 'schaduw', model: { kind: 'beast', look: 'cat', skin: '#241c33', cloth: '#c56bff', eyes: '#ffe14a', scale: 0.55 } },
};
