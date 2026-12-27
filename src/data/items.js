// Alles over uitrusting: zeldzaamheid, wapens, bonussen, unieke voorwerpen en sets.
import { all as isles } from '../isles/index.js';

/** Het level van een stuk bepaalt hoe sterk het is. Zeldzaamheid maakt het een beetje beter (mult) en geeft bonussen (affixes). */
export const RARITIES = {
  gewoon: { name: 'Gewoon', color: '#c9c9c9', mult: 1, affixes: 0, price: 1, essence: 1 },
  ongewoon: { name: 'Ongewoon', color: '#5fd35f', mult: 1.03, affixes: 1, price: 2, essence: 2 },
  zeldzaam: { name: 'Zeldzaam', color: '#4f9dff', mult: 1.06, affixes: 2, price: 4, essence: 5 },
  episch: { name: 'Episch', color: '#c56bff', mult: 1.1, affixes: 3, price: 8, essence: 12 },
  legendarisch: { name: 'Legendarisch', color: '#ff9a2e', mult: 1.15, affixes: 4, price: 18, essence: 30 },
  mythisch: { name: 'Mythisch', color: '#ff4668', mult: 1.21, affixes: 5, price: 40, essence: 80 },
};
export const RARITY_ORDER = Object.keys(RARITIES);
export const SET_COLOR = '#2fe0c0';

/** Kansen op zeldzaamheid. Een zwaardere kerker maakt zeldzaam en beter een stuk waarschijnlijker: zie tierLuck in game/rules.js. */
export const LOOT = {
  mob: { gewoon: 70, ongewoon: 25, zeldzaam: 4.7, episch: 0.27, legendarisch: 0.03 },
  elite: { gewoon: 30, ongewoon: 50, zeldzaam: 18.2, episch: 1.65, legendarisch: 0.15 },
  chest: { gewoon: 36, ongewoon: 46, zeldzaam: 16.6, episch: 1.28, legendarisch: 0.12 },
  boss: { ongewoon: 46, zeldzaam: 47, episch: 6.4, legendarisch: 0.6 },
  held: { zeldzaam: 68, episch: 29, legendarisch: 3 },
  mythe: { zeldzaam: 36, episch: 54, legendarisch: 9.2, mythisch: 0.8 },
  shop: { gewoon: 45, ongewoon: 45, zeldzaam: 10 },
};

// Plekken op je personage. Beide ringen gebruiken voorwerpen van het type 'ring'.
export const SLOTS = {
  weapon: { name: 'Wapen', type: 'weapon' },
  offhand: { name: 'Linkerhand', type: 'offhand' },
  helm: { name: 'Helm', type: 'helm' },
  armor: { name: 'Harnas', type: 'armor' },
  gloves: { name: 'Handschoenen', type: 'gloves' },
  pants: { name: 'Broek', type: 'pants' },
  boots: { name: 'Laarzen', type: 'boots' },
  cape: { name: 'Mantel', type: 'cape' },
  amulet: { name: 'Amulet', type: 'amulet' },
  ring: { name: 'Ring', type: 'ring' },
  ring2: { name: 'Ring', type: 'ring' },
};
export const ITEM_TYPES = [...new Set(Object.values(SLOTS).map((s) => s.type))];
export const TYPE_NAMES = { weapon: 'Wapen', offhand: 'Linkerhand', helm: 'Helm', armor: 'Harnas', gloves: 'Handschoenen', pants: 'Broek', boots: 'Laarzen', cape: 'Mantel', amulet: 'Amulet', ring: 'Ring' };

// dmg = schade per klap, speed = seconden per klap, stat = eigenschap die het wapen sterker maakt.
export const WEAPONS = {
  zwaard: { name: 'Zwaard', dmg: 1, speed: 0.42, range: 3, arc: 1.9, stat: 'str', style: 'slash', info: 'Snel en veelzijdig. Elke derde klap is raak voor meer schade.' },
  bijl: { name: 'Bijl', dmg: 1.55, speed: 0.66, range: 3.1, arc: 2.5, stat: 'str', style: 'slash', info: 'Brede zwaai die groepen raakt.' },
  hamer: { name: 'Hamer', dmg: 2.15, speed: 0.95, range: 3.1, arc: 1.9, stat: 'str', style: 'smash', aoe: 2.6, stun: 0.28, info: 'Traag, maar de schokgolf raakt alles rondom en kan verdoven.' },
  speer: { name: 'Speer', dmg: 1.15, speed: 0.5, range: 4.6, arc: 0.75, stat: 'str', style: 'thrust', info: 'Groot bereik. Doorboort alles op een rij.' },
  dolk: { name: 'Dolk', dmg: 0.6, speed: 0.26, range: 2.5, arc: 1.5, stat: 'agi', style: 'stab', crit: 0.1, back: 0.5, info: 'Razendsnel, meer kritiek en extra schade in de rug.' },
  boog: { name: 'Boog', dmg: 1, speed: 0.55, range: 40, stat: 'agi', style: 'bow', ranged: true, shot: 44, info: 'Raakt van ver. Een schot in het hoofd is altijd kritiek.' },
  kruisboog: { name: 'Kruisboog', dmg: 1.9, speed: 1.05, range: 45, stat: 'agi', style: 'crossbow', ranged: true, shot: 60, pierce: 2, info: 'Traag, maar de bout gaat door meerdere vijanden heen.' },
  staf: { name: 'Staf', dmg: 1.05, speed: 0.5, range: 32, stat: 'int', style: 'staff', ranged: true, magic: true, shot: 26, splash: 1.8, info: 'Magische bollen die naar vijanden toe buigen en ontploffen.' },
};

export const OFFHANDS = {
  schild: { name: 'Schild', info: 'Houd de rechtermuisknop ingedrukt om te blokken.' },
  boek: { name: 'Spreukenboek', info: 'Meer mana en sterkere vaardigheden.' },
  koker: { name: 'Pijlenkoker', info: 'Je valt sneller aan.' },
};

export const STATS = {
  str: { name: 'Kracht', info: '+4% schade met zwaard, bijl, hamer en speer' },
  agi: { name: 'Behendigheid', info: '+4% schade met boog, kruisboog en dolk, +0,2% kritieke kans' },
  int: { name: 'Magie', info: '+4% schade met een staf, +3 mana' },
  vit: { name: 'Vitaliteit', info: '+3% leven' },
  def: { name: 'Verdediging', info: '+4% pantser' },
};
/** Mijlpalen: zoveel eigen punten in één eigenschap geeft een vaste extra. */
export const MILES = [10, 25, 45, 70, 100, 150, 200];
export const MILESTONES = {
  str: [{ bonus: { dmgPct: 5 }, text: '+5% schade' }, { bonus: { critdmg: 20 }, text: '+20% kritieke schade' }, { bonus: { elite: 12 }, text: '+12% schade tegen elites en bazen' }, { bonus: { dmgPct: 15 }, text: '+15% schade' },
    { bonus: { critdmg: 30 }, text: '+30% kritieke schade' }, { bonus: { dmgPct: 12, elite: 10 }, text: '+12% schade, en 10% extra tegen elites en bazen' }, { bonus: { dmgPct: 25 }, text: '+25% schade' }],
  agi: [{ bonus: { crit: 3 }, text: '+3% kritieke kans' }, { bonus: { haste: 7 }, text: '+7% aanvalssnelheid' }, { bonus: { dodge: 7 }, text: '+7% kans om te ontwijken' }, { bonus: { crit: 7, critdmg: 15 }, text: '+7% kritieke kans en +15% kritieke schade' },
    { bonus: { haste: 6 }, text: '+6% aanvalssnelheid' }, { bonus: { crit: 4, critdmg: 15 }, text: '+4% kritieke kans en +15% kritieke schade' }, { bonus: { dodge: 10, haste: 6 }, text: '+10% kans om te ontwijken en +6% aanvalssnelheid' }],
  int: [{ bonus: { spell: 7 }, text: '+7% schade van vaardigheden' }, { bonus: { manaPct: 30 }, text: '+30% manaherstel' }, { bonus: { cdr: 8 }, text: '8% kortere afkoeltijd' }, { bonus: { dmgPct: 8, spell: 14 }, text: '+8% schade en +14% schade van vaardigheden' },
    { bonus: { spell: 20 }, text: '+20% schade van vaardigheden' }, { bonus: { cdr: 8, manaPct: 30 }, text: '8% kortere afkoeltijd en +30% manaherstel' }, { bonus: { dmgPct: 12, spell: 30 }, text: '+12% schade en +30% schade van vaardigheden' }],
  vit: [{ bonus: { hpPct: 5 }, text: '+5% leven' }, { bonus: { takenPct: 4 }, text: '4% minder schade krijgen' }, { bonus: { hpPct: 10 }, text: '+10% leven' }, { bonus: { hpPct: 10, takenPct: 6 }, text: '+10% leven en 6% minder schade krijgen' },
    { bonus: { hpPct: 12 }, text: '+12% leven' }, { bonus: { takenPct: 6 }, text: '6% minder schade krijgen' }, { bonus: { hpPct: 25 }, text: '+25% leven' }],
  def: [{ bonus: { armorPct: 8 }, text: '+8% pantser' }, { bonus: { takenPct: 4 }, text: '4% minder schade krijgen' }, { bonus: { armorPct: 12 }, text: '+12% pantser' }, { bonus: { takenPct: 8 }, text: '8% minder schade krijgen' },
    { bonus: { armorPct: 15 }, text: '+15% pantser' }, { bonus: { takenPct: 6 }, text: '6% minder schade krijgen' }, { bonus: { armorPct: 20, takenPct: 6 }, text: '+20% pantser en 6% minder schade krijgen' }],
};

const all = ITEM_TYPES;
const wearable = ['helm', 'armor', 'gloves', 'pants', 'boots', 'cape', 'offhand'];
const jewel = ['amulet', 'ring', 'cape', 'offhand'];
/**
 * Bonussen op gear: waarde = (a + b × itemlevel) × SIZE van het soort stuk. pct = procent, grow = groeit mee met de kracht van gear.
 * Kracht, magie, vitaliteit en verdediging staan er niet bij: die krijg je alleen met je eigen punten.
 */
export const AFFIXES = {
  dmgPct: { name: 'schade', a: 0.9, b: 0.03, on: all, pct: true, w: 5 },
  hpPct: { name: 'leven', a: 1.1, b: 0.035, on: all, pct: true, w: 4 },
  armorPct: { name: 'pantser', a: 1.8, b: 0.05, on: wearable, pct: true, w: 3 },
  crit: { name: 'kritieke kans', a: 0.8, b: 0.025, on: ['weapon', 'gloves', 'helm', ...jewel], pct: true, w: 2 },
  critdmg: { name: 'kritieke schade', a: 4, b: 0.15, on: ['weapon', 'gloves', ...jewel], pct: true, w: 2 },
  haste: { name: 'aanvalssnelheid', a: 0.9, b: 0.03, on: ['weapon', 'gloves', 'ring'], pct: true, w: 2 },
  spell: { name: 'schade van vaardigheden', a: 1.8, b: 0.06, on: ['weapon', 'helm', 'amulet', 'offhand'], pct: true, w: 2 },
  leech: { name: 'levensdiefstal', a: 0.3, b: 0.01, on: ['weapon', 'ring', 'amulet'], pct: true, w: 1.2 },
  cdr: { name: 'kortere afkoeltijd', a: 1, b: 0.03, on: ['helm', 'amulet', 'offhand'], pct: true, w: 1.5 },
  mana: { name: 'mana', a: 5, b: 0.7, on: ['helm', 'armor', ...jewel], w: 1.5 },
  regen: { name: 'leven per seconde', a: 0.4, b: 0.07, on: ['armor', 'pants', 'amulet', 'ring'], grow: true, w: 1.5 },
  thorns: { name: 'doornenschade', a: 3, b: 1, on: ['armor', 'pants', 'offhand'], grow: true, w: 1 },
  fire: { name: 'vuurschade', a: 0.6, b: 0.14, on: ['weapon', 'ring'], grow: true, w: 1.4 },
  ice: { name: 'ijsschade', a: 0.6, b: 0.12, on: ['weapon', 'ring'], grow: true, w: 1.2 },
  poison: { name: 'gifschade', a: 0.6, b: 0.14, on: ['weapon', 'ring'], grow: true, w: 1.2 },
  shock: { name: 'bliksemschade', a: 0.6, b: 0.14, on: ['weapon', 'ring'], grow: true, w: 1.2 },
  speed: { name: 'loopsnelheid', a: 2.4, b: 0.07, on: ['boots'], pct: true, w: 4 },
  gold: { name: 'meer goud', a: 7, b: 0.35, on: ['gloves', 'boots', ...jewel], pct: true, w: 1 },
  magic: { name: 'betere buit', a: 4, b: 0.2, on: ['boots', ...jewel], pct: true, w: 1 },
  xp: { name: 'meer XP', a: 1.5, b: 0.05, on: ['helm', 'amulet', 'ring'], pct: true, w: 0.8 },
};
/** Hoe zwaar de bonussen van een soort stuk tellen: op je wapen zijn ze het grootst. */
export const SIZE = { weapon: 3, offhand: 1, armor: 1.4, pants: 1.2 };

/** Achtervoegsel in de naam, naar de sterkste bonus. */
export const SUFFIX = {
  dmgPct: 'van de Stier', hpPct: 'van de Beer', armorPct: 'van de Schildpad', crit: 'van de Havik', critdmg: 'van de Beul',
  haste: 'van de Wind', spell: 'van de Magiër', leech: 'van de Vampier', cdr: 'van de Tijd', mana: 'van de Bron', regen: 'van het Leven', thorns: 'van de Egel',
  fire: 'van Vuur', ice: 'van Vorst', poison: 'van Gif', shock: 'van Bliksem', speed: 'van de Haas', gold: 'van de Koopman', magic: 'van het Geluk', xp: 'van de Wijze',
};

export const TIERS = [
  { min: 1, name: 'Versleten', color: '#8a6a48', trim: '#6b4f33' },
  { min: 4, name: 'Leren', color: '#a9713a', trim: '#d9a860' },
  { min: 8, name: 'IJzeren', color: '#aab4c0', trim: '#737c88' },
  { min: 12, name: 'Stalen', color: '#7f93ad', trim: '#dfe8f2' },
  { min: 16, name: 'Vergulde', color: '#e8bd4a', trim: '#a5681c' },
  { min: 20, name: 'Mithril', color: '#8fe3e8', trim: '#4a86b8' },
  { min: 24, name: 'Obsidiaan', color: '#4b3f78', trim: '#b78bff' },
  { min: 28, name: 'Draken', color: '#d8432e', trim: '#ffcf5a' },
  { min: 32, name: 'Hemelse', color: '#f4f0ff', trim: '#ffd23e' },
  // Over zee
  { min: 36, name: 'Stormstalen', color: '#4f7f9a', trim: '#8ff0ff' },
  { min: 44, name: 'Barnstenen', color: '#d88a2a', trim: '#6a3a1a' },
  { min: 52, name: 'Platina', color: '#d8dce8', trim: '#c86a3a' },
  { min: 62, name: 'Kristallen', color: '#9ad8ff', trim: '#ff9ae0' },
  { min: 71, name: 'Runen', color: '#4a5a8a', trim: '#7affe8' },
  { min: 81, name: 'Zielen', color: '#3a5a52', trim: '#9affc0' },
  { min: 91, name: 'Sterren', color: '#2a2450', trim: '#fff0a0' },
];

/**
 * Unieke voorwerpen. `min` is het laagste level waarop ze vallen, `power` de bijzondere kracht
 * (uitgewerkt in game/combat.js en game/player.js), `from` een baas die ze vaker laat vallen.
 */
export const UNIQUES = {
  zonneklinge: { name: 'Zonnekling', type: 'weapon', kind: 'zwaard', min: 6, power: 'sun', color: '#ffb52e', affixes: { fire: 1.4, dmgPct: 1 }, text: 'Elke vierde klap laat een vuurbal ontploffen.' },
  winterbeet: { name: 'Winterbeet', type: 'weapon', kind: 'bijl', min: 12, power: 'frost', color: '#8fdcff', affixes: { ice: 1.4, dmgPct: 1 }, from: 'sneeuw', text: 'Kritieke klappen bevriezen je vijand.' },
  donderhamer: { name: 'Donderhamer', type: 'weapon', kind: 'hamer', min: 10, power: 'thunder', color: '#ffe95a', affixes: { shock: 1.6, dmgPct: 1 }, text: '35% kans dat een klap een kettingbliksem loslaat.' },
  drakentand: { name: 'Drakentand', type: 'weapon', kind: 'speer', min: 22, power: 'dragon', color: '#ff5a2e', affixes: { fire: 1.5, critdmg: 1 }, from: 'vulkaan', text: 'Vijanden die branden, krijgen 30% meer schade.' },
  fluisterdolk: { name: 'Fluisterdolk', type: 'weapon', kind: 'dolk', min: 9, power: 'execute', color: '#b78bff', affixes: { crit: 1.2, dmgPct: 1 }, text: '+70% schade tegen vijanden onder 35% leven.' },
  wolvenboog: { name: 'Wolvenboog', type: 'weapon', kind: 'boog', min: 6, power: 'twin', color: '#a8c4d8', affixes: { dmgPct: 1.2, haste: 1 }, from: 'bos', text: '35% kans om drie pijlen tegelijk te schieten.' },
  kraakbeen: { name: 'Kraakbeen', type: 'weapon', kind: 'kruisboog', min: 14, power: 'blast', color: '#e8dcc0', affixes: { dmgPct: 1.2, critdmg: 1 }, from: 'woestijn', text: 'Bouten ontploffen waar ze inslaan.' },
  sterrenstaf: { name: 'Staf van de Sterren', type: 'weapon', kind: 'staf', min: 9, power: 'stars', color: '#8fa8ff', affixes: { dmgPct: 1.2, spell: 1.2 }, text: 'Elke derde aanval schiet drie sterren af.' },
  bloedmaan: { name: 'Bloedmaan', type: 'weapon', kind: 'zwaard', min: 20, power: 'blood', color: '#ff2e4a', affixes: { leech: 2, dmgPct: 1 }, text: 'Levensdiefstal is verdubbeld als je onder half leven zit.' },
  zielenzeis: { name: 'Zielenoogster', type: 'weapon', kind: 'bijl', min: 27, power: 'souls', color: '#7affc8', affixes: { dmgPct: 1.3, spell: 1 }, from: 'schaduw', text: 'Elke vijand die je doodt, geeft 8% leven en mana terug.' },
  troonbreker: { name: 'Troonbreker', type: 'weapon', kind: 'hamer', min: 30, power: 'doom', color: '#ff4668', affixes: { dmgPct: 1.5, critdmg: 1.4 }, from: 'schaduw', mythic: true, text: 'Elke 4 seconden roept je volgende klap een meteoor op.' },
  spiegelschild: { name: 'Spiegelschild', type: 'offhand', kind: 'schild', min: 11, power: 'mirror', color: '#dff4ff', affixes: { armorPct: 1.4, hpPct: 1 }, text: 'Blokken kaatst projectielen terug.' },
  vlammenboek: { name: 'Boek van Duizend Vlammen', type: 'offhand', kind: 'boek', min: 14, power: 'pyro', color: '#ff7a2e', affixes: { spell: 1.4, dmgPct: 1 }, from: 'vulkaan', text: 'Brandwonden doen dubbele schade en springen over.' },
  eindkoker: { name: 'Eindeloze Koker', type: 'offhand', kind: 'koker', min: 11, power: 'endless', color: '#9be05a', affixes: { haste: 1.5, dmgPct: 1 }, text: 'Je pijlen en bouten gaan door één vijand extra heen.' },
  goblinkroon: { name: 'Kroon van Grom', type: 'helm', min: 5, power: 'greed', color: '#ffcf3e', affixes: { gold: 3, hpPct: 1 }, from: 'weide', text: 'Goud oprapen geneest je.' },
  schaduwmasker: { name: 'Schaduwmasker', type: 'helm', min: 18, power: 'mask', color: '#5a4a86', affixes: { crit: 1.3, cdr: 1.2 }, text: 'Na wegduiken is je volgende klap kritiek.' },
  titanenplaat: { name: 'Titanenplaat', type: 'armor', min: 16, power: 'titan', color: '#b8c4d4', affixes: { hpPct: 1.5, armorPct: 1.3 }, text: 'Je krijgt 12% minder schade.' },
  nefkarhanden: { name: 'Handen van Nefkar', type: 'gloves', min: 16, power: 'curse', color: '#e8bd4a', affixes: { spell: 1.3, crit: 1 }, from: 'woestijn', text: 'Vaardigheden vervloeken: vijanden krijgen 15% meer schade.' },
  spinnenmantel: { name: 'Mantel van Arax', type: 'cape', min: 10, power: 'web', color: '#d65cff', affixes: { dmgPct: 1.2, hpPct: 1 }, from: 'bos', text: 'Wie jou raakt, blijft kleven en wordt traag.' },
  moerasstappers: { name: 'Moerasstappers', type: 'boots', min: 12, power: 'swamp', color: '#7a9a4a', affixes: { speed: 1.6, hpPct: 1 }, from: 'moeras', text: 'Water en modder vertragen je niet, en gif doet je niets.' },
  windlopers: { name: 'Windlopers', type: 'boots', min: 15, power: 'double', color: '#bff0ff', affixes: { speed: 1.4, dmgPct: 1 }, text: 'Je kunt in de lucht nog eens springen.' },
  ijshart: { name: 'IJshart', type: 'amulet', min: 19, power: 'iceheart', color: '#8fdcff', affixes: { hpPct: 1.4, mana: 1.2 }, from: 'sneeuw', text: 'Onder 35% leven bevries je iedereen rondom (elke 40 seconden).' },
  middernacht: { name: 'Klok van Middernacht', type: 'amulet', min: 14, power: 'midnight', color: '#8f7aff', affixes: { cdr: 1.6, spell: 1 }, text: "'s Nachts en in kerkers doe je 15% meer schade." },
  feniksring: { name: 'Ring van de Feniks', type: 'ring', min: 17, power: 'phoenix', color: '#ff8a2e', affixes: { regen: 1.6, hpPct: 1 }, text: 'Je staat één keer per 3 minuten weer op uit de dood.' },
  hebzucht: { name: 'Ring van Hebzucht', type: 'ring', min: 7, power: 'magnet', color: '#ffe95a', affixes: { magic: 2.4, gold: 2 }, text: 'Buit vliegt van ver naar je toe.' },
  // Alleen te vinden in Heldhaftige en Mythische kerkers.
  krijgstrofee: { name: 'Krijgstrofee van Grom', type: 'amulet', min: 7, power: 'trophy', color: '#ffb02e', affixes: { hpPct: 1.4, critdmg: 1.4 }, from: 'weide', hard: true, text: 'Elke elite of baas die je verslaat, geeft 20 seconden 25% meer schade.' },
  gifklauwen: { name: 'Gifklauwen van Arax', type: 'gloves', min: 11, power: 'spread', color: '#9be05a', affixes: { dmgPct: 1.4, haste: 1.4 }, from: 'bos', hard: true, text: 'Sterft een vergiftigde vijand, dan springt het gif over op iedereen dichtbij.' },
  moederhart: { name: 'Hart van Slibora', type: 'amulet', min: 14, power: 'brew', color: '#7affa0', affixes: { regen: 2, hpPct: 1.4 }, from: 'moeras', hard: true, text: 'Een levensdrankje geneest dubbel en geeft 6 seconden 30% minder schade.' },
  zandloper: { name: 'Zandloper van Nefkar', type: 'ring', min: 18, power: 'hourglass', color: '#ffd27a', affixes: { cdr: 1.5, dmgPct: 1.2 }, from: 'woestijn', hard: true, text: '15% kans dat een vaardigheid meteen weer klaar is.' },
  vorstkroon: { name: 'Vorstkroon van Sylva', type: 'helm', min: 22, power: 'shatter', color: '#bfeaff', affixes: { spell: 1.4, hpPct: 1.4 }, from: 'sneeuw', hard: true, text: 'Bevroren vijanden die sterven, spatten uiteen in ijs en bevriezen wie ernaast staat.' },
  drakenschubben: { name: 'Schubben van Ignarok', type: 'armor', min: 26, power: 'ember', color: '#ff6a2e', affixes: { hpPct: 1.6, thorns: 1.6 }, from: 'vulkaan', hard: true, text: 'Wie jou van dichtbij slaat, vat vlam. Per brandende vijand in de buurt doe je 8% meer schade.' },
  schimmenmantel: { name: 'Schimmenmantel van Morvath', type: 'cape', min: 31, power: 'wraith', color: '#a06aff', affixes: { cdr: 1.4, crit: 1.4 }, from: 'schaduw', hard: true, text: 'Elke 12 seconden vecht een schim 6 seconden met je mee.' },
  ...isles('uniques'),
};

/** Sets: helm, harnas, handschoenen, broek en laarzen. De bonus groeit met 2, 3 en 5 delen. */
export const SET_TYPES = ['helm', 'armor', 'gloves', 'pants', 'boots'];
export const SETS = {
  wolf: { name: 'Wolvenjager', of: 'van de Wolvenjager', zone: 'bos', color: '#8f9bb0', trim: '#d8e0ea', bonus: { 2: { crit: 5 }, 3: { haste: 10 }, 5: { power: 'frenzy' } }, text: { 2: '+5% kritieke kans', 3: '+10% aanvalssnelheid', 5: 'Na een kill val je 5 seconden 25% sneller aan' } },
  slang: { name: 'Moerasslang', of: 'van de Moerasslang', zone: 'moeras', color: '#5f8f3e', trim: '#b8e05a', bonus: { 2: { regen: 8 }, 3: { leech: 2.5 }, 5: { power: 'venom' } }, text: { 2: '+8 leven per seconde', 3: '+2,5% levensdiefstal', 5: 'Al je klappen vergiftigen' } },
  farao: { name: 'Erfenis van de Farao', of: 'van de Farao', zone: 'woestijn', color: '#d9a83e', trim: '#2f8fd0', bonus: { 2: { gold: 30, magic: 15 }, 3: { spell: 18 }, 5: { power: 'sand' } }, text: { 2: '+30% goud en +15% betere buit', 3: '+18% schade van vaardigheden', 5: 'Vaardigheden slingeren ook een zandstoot rondom je' } },
  vorst: { name: 'Vorstwacht', of: 'van de Vorstwacht', zone: 'sneeuw', color: '#a8d8f0', trim: '#ffffff', bonus: { 2: { hpPct: 12 }, 3: { armorPct: 20 }, 5: { power: 'nova' } }, text: { 2: '+12% leven', 3: '+20% pantser', 5: 'Als je geraakt wordt, bevriest een ijsgolf iedereen (elke 12 seconden)' } },
  vuur: { name: 'Vuurheer', of: 'van de Vuurheer', zone: 'vulkaan', color: '#c23a1e', trim: '#ffb02e', bonus: { 2: { dmgPct: 10 }, 3: { critdmg: 35 }, 5: { power: 'aura' } }, text: { 2: '+10% schade', 3: '+35% kritieke schade', 5: 'Een vuurkring verbrandt vijanden dicht bij je' } },
  nacht: { name: 'Nachtkoning', of: 'van de Nachtkoning', zone: 'schaduw', color: '#3a2a5e', trim: '#c56bff', bonus: { 2: { cdr: 12 }, 3: { dmgPct: 15 }, 5: { power: 'night' } }, text: { 2: '12% kortere afkoeltijd', 3: '+15% schade', 5: 'Na wegduiken doet je volgende klap dubbele schade' } },
  ...isles('sets'),
};
