// De vier classes. Elke class heeft vier vaardigheden (toets 1 tot 4) en zes talenten.
// `text(r)` beschrijft de vaardigheid op rang r; het effect zelf staat in game/abilities.js.

const pct = (v) => `${Math.round(v * 100)}%`, num = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
/** Vermenigvuldiger per rang: elke extra rang geeft 18% meer. */
export const rankUp = (base, r) => base * (1 + 0.18 * (Math.max(1, r) - 1));

export const CLASSES = {
  krijger: {
    name: 'Krijger', main: 'str', color: '#e0563a', base: { str: 3, vit: 4, def: 2, agi: 1, int: 0 }, weapon: 'zwaard', offhand: 'schild',
    affinity: ['zwaard', 'bijl', 'hamer', 'speer'], desc: 'Sterk van dichtbij, met een schild en veel leven. De makkelijkste class om mee te beginnen.',
    skills: [
      { id: 'wervel', name: 'Wervelslag', at: 1, mana: 16, cd: 6, dmg: 1.7, text: (r) => `Draai rond en raak alles binnen 5 meter voor ${pct(rankUp(1.7, r))} schade.` },
      { id: 'storm', name: 'Stormloop', at: 3, mana: 18, cd: 9, dmg: 1.5, text: (r) => `Ram vooruit door je vijanden: ${pct(rankUp(1.5, r))} schade en ze zijn even verdoofd.` },
      { id: 'kreet', name: 'Strijdkreet', at: 6, mana: 24, cd: 22, dmg: 0, text: (r) => `10 seconden ${pct(0.2 + 0.05 * r)} meer schade en 25% minder schade krijgen. Geneest ook ${pct(0.1 + 0.03 * r)} leven.` },
      { id: 'schok', name: 'Aardschok', at: 10, mana: 42, cd: 24, dmg: 3.4, text: (r) => `Sla op de grond: ${pct(rankUp(3.4, r))} schade in een grote cirkel en 2 seconden verdoofd.` },
    ],
    passives: [
      { id: 'huid', name: 'IJzeren huid', per: { armorPct: 6 }, text: '+6% pantser per rang' },
      { id: 'dorst', name: 'Bloeddorst', per: { leech: 0.8 }, text: '+0,8% levensdiefstal per rang' },
      { id: 'klap', name: 'Zware klappen', per: { critdmg: 12 }, text: '+12% kritieke schade per rang' },
      { id: 'meester', name: 'Wapenmeester', per: { haste: 4 }, text: '+4% aanvalssnelheid per rang' },
      { id: 'reus', name: 'Reuzenkracht', per: { dmgPct: 4 }, text: '+4% schade per rang' },
      { id: 'wil', name: 'Onverzettelijk', per: { takenPct: 3 }, text: '3% minder schade krijgen per rang' },
    ],
  },
  jager: {
    name: 'Jager', main: 'agi', color: '#5fb84a', base: { agi: 4, vit: 3, str: 1, def: 1, int: 1 }, weapon: 'boog', offhand: 'koker',
    affinity: ['boog', 'kruisboog', 'speer'], desc: 'Schiet van ver, blijft in beweging en roept een wolf te hulp.',
    skills: [
      { id: 'waaier', name: 'Waaierschot', at: 1, mana: 15, cd: 5, dmg: 0.85, text: (r) => `Schiet ${4 + r} pijlen in een waaier, elk ${pct(rankUp(0.85, r))} schade.` },
      { id: 'bom', name: 'Explosieve pijl', at: 3, mana: 20, cd: 8, dmg: 2.3, text: (r) => `Een pijl die ontploft voor ${pct(rankUp(2.3, r))} schade rondom.` },
      { id: 'roedel', name: 'Roep de wolf', at: 6, mana: 32, cd: 34, dmg: 0.8, text: (r) => `Een wolf vecht ${22 + r * 3} seconden met je mee en bijt voor ${pct(rankUp(0.8, r))} schade.` },
      { id: 'regen', name: 'Pijlenregen', at: 10, mana: 42, cd: 22, dmg: 0.6, text: (r) => `Vier seconden lang regent het pijlen waar je kijkt: ${pct(rankUp(0.6, r))} schade per golf.` },
    ],
    passives: [
      { id: 'oog', name: 'Scherpschutter', per: { crit: 2.5 }, text: '+2,5% kritieke kans per rang' },
      { id: 'door', name: 'Doorborende pijlen', per: { pierce: 20 }, text: '+20% kans per rang dat een pijl doorgaat' },
      { id: 'voet', name: 'Snelle voeten', per: { speed: 3 }, text: '+3% loopsnelheid per rang' },
      { id: 'dier', name: 'Dierenvriend', per: { pet: 18 }, text: '+18% schade en leven van je wolf en huisdier per rang' },
      { id: 'prooi', name: 'Jachtinstinct', per: { elite: 6 }, text: '+6% schade tegen elites en bazen per rang' },
      { id: 'adem', name: 'Lange adem', per: { manaPct: 12 }, text: '+12% manaherstel per rang' },
    ],
  },
  magier: {
    name: 'Magiër', main: 'int', color: '#5a8cff', base: { int: 5, vit: 3, agi: 1, def: 1, str: 0 }, weapon: 'staf', offhand: 'boek',
    affinity: ['staf'], desc: 'Vuur, ijs en bliksem. Doet de meeste schade, maar kan weinig hebben.',
    skills: [
      { id: 'vuurbal', name: 'Vuurbal', at: 1, mana: 16, cd: 3.5, dmg: 2, text: (r) => `Een vuurbal die ontploft voor ${pct(rankUp(2, r))} schade en vijanden laat branden.` },
      { id: 'ijsnova', name: 'IJsnova', at: 3, mana: 24, cd: 11, dmg: 1.2, text: (r) => `Bevries alles binnen 7 meter ${(2 + r * 0.25).toFixed(1).replace('.', ',')} seconden en doe ${pct(rankUp(1.2, r))} schade.` },
      { id: 'bliksem', name: 'Kettingbliksem', at: 6, mana: 26, cd: 7, dmg: 1.8, text: (r) => `Bliksem die naar ${3 + r} vijanden springt voor ${pct(rankUp(1.8, r))} schade.` },
      { id: 'meteoor', name: 'Meteoor', at: 10, mana: 50, cd: 22, dmg: 4.8, text: (r) => `Laat een meteoor inslaan waar je kijkt: ${pct(rankUp(4.8, r))} schade en een brandende krater.` },
    ],
    passives: [
      { id: 'brand', name: 'Brandwonden', per: { burn: 20 }, text: '+20% brandschade per rang' },
      { id: 'arcaan', name: 'Arcane kracht', per: { spell: 5 }, text: '+5% schade van vaardigheden per rang' },
      { id: 'stroom', name: 'Manastroom', per: { manaPct: 14 }, text: '+14% manaherstel per rang' },
      { id: 'kou', name: 'IJzig hart', per: { chill: 10 }, text: 'Vertragen en bevriezen duurt 10% langer per rang' },
      { id: 'schild', name: 'Manaschild', per: { manashield: 6 }, text: '6% van de schade gaat naar je mana per rang' },
      { id: 'overlading', name: 'Overlading', per: { crit: 2, critdmg: 5 }, text: '+2% kritieke kans en +5% kritieke schade per rang' },
    ],
  },
  schurk: {
    name: 'Schurk', main: 'agi', color: '#b05ce0', base: { agi: 4, vit: 3, str: 2, def: 0, int: 1 }, weapon: 'dolk', offhand: null,
    affinity: ['dolk', 'zwaard', 'kruisboog'], desc: 'Snel en dodelijk. Verschijn achter je vijand, sla toe en verdwijn weer.',
    skills: [
      { id: 'messen', name: 'Messenwaaier', at: 1, mana: 14, cd: 5, dmg: 1, text: (r) => `Gooi rondom je messen voor ${pct(rankUp(1, r))} schade en vergiftig wie je raakt.` },
      { id: 'stap', name: 'Schaduwstap', at: 3, mana: 18, cd: 8, dmg: 2.4, text: (r) => `Verschijn achter de vijand waar je naar kijkt en steek kritiek voor ${pct(rankUp(2.4, r))} schade.` },
      { id: 'rook', name: 'Rookbom', at: 6, mana: 26, cd: 20, dmg: 0, text: (r) => `Word ${(3 + r * 0.4).toFixed(1).replace('.', ',')} seconden onzichtbaar. Je volgende klap doet ${pct(1.5 + 0.25 * r)} extra schade.` },
      { id: 'dans', name: 'Dodendans', at: 10, mana: 42, cd: 22, dmg: 0.75, text: (r) => `Je schaduwen steken 10 keer toe bij vijanden dichtbij, elk ${pct(rankUp(0.75, r))} schade. Intussen raakt niets je.` },
    ],
    passives: [
      { id: 'precisie', name: 'Dodelijke precisie', per: { crit: 2.5 }, text: '+2,5% kritieke kans per rang' },
      { id: 'rug', name: 'Rugsteek', per: { back: 14 }, text: '+14% schade in de rug per rang' },
      { id: 'gif', name: 'Gifmenger', per: { venom: 20 }, text: '+20% gifschade per rang' },
      { id: 'glad', name: 'Ongrijpbaar', per: { dodge: 3 }, text: '+3% kans om te ontwijken per rang' },
      { id: 'buidel', name: 'Buidelsnijder', per: { gold: 10, magic: 6 }, text: '+10% goud en +6% betere buit per rang' },
      { id: 'hand', name: 'Snelle handen', per: { haste: 4 }, text: '+4% aanvalssnelheid per rang' },
    ],
  },
};
export const MAX_RANK = 5;

/** Op welke rang de gewone vaardigheid en haar twee varianten vrijkomen. */
export const FORM_RANKS = [1, 2, 4];
const up = (v, r) => pct(rankUp(v, r));
const VARIANTS = {
  // Krijger
  wervel: [
    { name: 'Tornado', mana: 22, cd: 9, dmg: 0.42, text: (r) => `Je blijft 2,5 tellen ronddraaien terwijl je loopt: 7 keer ${up(0.42, r)} schade binnen 4 meter.` },
    { name: 'Zuigkolk', mana: 22, cd: 9, dmg: 1.8, text: (r) => `Zuig vijanden tot 10 meter ver naar je toe en raak ze daarna voor ${up(1.8, r)} schade.` },
  ],
  storm: [
    { name: 'Sprongaanval', mana: 20, cd: 10, dmg: 2, text: (r) => `Spring naar de plek waar je kijkt en land met een klap: ${up(2, r)} schade rondom en even verdoofd.` },
    { name: 'Vuurspoor', mana: 22, cd: 11, dmg: 1.2, text: (r) => `Ram vooruit voor ${up(1.2, r)} schade en laat een brandend spoor achter.` },
  ],
  kreet: [
    { name: 'Bloedkreet', mana: 24, cd: 24, dmg: 0, text: (r) => `10 seconden sla je ${15 + 5 * r}% sneller en krijg je ${6 + 2 * r}% van je schade terug als leven.` },
    { name: 'Oerbrul', mana: 26, cd: 20, dmg: 0.8, text: (r) => `Vijanden binnen 11 meter schrikken: verdoofd, en 8 seconden 15% extra schade. Jij krijgt 6 seconden 40% minder schade. Doet ${up(0.8, r)} schade.` },
  ],
  schok: [
    { name: 'Aardbeving', mana: 46, cd: 26, dmg: 1.1, text: (r) => `De grond beeft vier keer onder je voeten: elke schok ${up(1.1, r)} schade en vertraging. Je kunt intussen lopen.` },
    { name: 'Lavascheur', mana: 44, cd: 24, dmg: 3.2, text: (r) => `Een scheur van 18 meter recht vooruit: ${up(3.2, r)} schade, even verdoofd, en de lava blijft branden.` },
  ],
  // Jager
  waaier: [
    { name: 'Salvo', mana: 16, cd: 6, dmg: 0.42, text: (r) => `Schiet ${5 + r} pijlen vlak na elkaar recht vooruit, elk ${up(0.42, r)} schade. Sterk tegen één vijand.` },
    { name: 'Vorstwaaier', mana: 20, cd: 9, dmg: 0.6, text: (r) => `Een waaier van ${4 + r} ijspijlen: ${up(0.6, r)} schade en wie geraakt wordt, bevriest even.` },
  ],
  bom: [
    { name: 'Clusterbom', mana: 24, cd: 10, dmg: 1.5, text: (r) => `Ontploft voor ${up(1.5, r)} schade en strooit vijf kleine bommen rond van elk ${up(0.83, r)}.` },
    { name: 'Gifbom', mana: 24, cd: 11, dmg: 1.2, text: (r) => `Ontploft voor ${up(1.2, r)} schade en laat 7 seconden een gifwolk achter.` },
  ],
  roedel: [
    { name: 'De hele roedel', mana: 36, cd: 34, dmg: 0.3, text: (r) => `Drie wolven vechten ${22 + r * 3} seconden met je mee, elk ${up(0.3, r)} schade per beet.` },
    { name: 'Geestenbeer', mana: 38, cd: 36, dmg: 1.7, text: (r) => `Een grote beer vecht ${22 + r * 3} seconden mee. Hij is traag, maar slaat voor ${up(1.7, r)} schade en verdooft.` },
  ],
  regen: [
    { name: 'Brandende regen', mana: 44, cd: 22, dmg: 0.48, text: (r) => `Vier seconden regent het brandende pijlen waar je kijkt: ${up(0.48, r)} schade per golf en alles vat vlam.` },
    { name: 'Oog van de storm', mana: 44, cd: 24, dmg: 0.42, text: (r) => `De pijlenregen loopt 5 seconden met jou mee: ${up(0.42, r)} schade per golf binnen 6 meter, en vertraging.` },
  ],
  // Magiër
  vuurbal: [
    { name: 'Vuurdrieling', mana: 18, cd: 4, dmg: 0.8, text: (r) => `Drie kleinere vuurballen die hun doel zoeken, elk ${up(0.8, r)} schade.` },
    { name: 'Rollende zon', mana: 28, cd: 8, dmg: 0.42, text: (r) => `Een trage, grote zon die alles onderweg verschroeit: ${up(0.42, r)} schade per keer en een knal op het einde.` },
  ],
  ijsnova: [
    { name: 'Sneeuwstorm', mana: 30, cd: 13, dmg: 0.3, text: (r) => `Een storm waar je kijkt, 5 seconden lang: 11 keer ${up(0.3, r)} schade, vertraging en op het einde bevriest alles.` },
    { name: 'IJsharnas', mana: 28, cd: 18, dmg: 0.8, text: (r) => `8 seconden ${35 + 3 * r}% minder schade. Wie jou slaat, bevriest en krijgt ${up(0.8, r)} schade.` },
  ],
  bliksem: [
    { name: 'Onweerswolk', mana: 34, cd: 16, dmg: 0.6, text: (r) => `10 seconden slaat de bliksem telkens in op vijanden bij jou in de buurt voor ${up(0.6, r)} schade.` },
    { name: 'Bliksemstraal', mana: 26, cd: 8, dmg: 2.9, text: (r) => `Eén rechte straal door alles heen: ${up(2.9, r)} schade en even verdoofd.` },
  ],
  meteoor: [
    { name: 'Sterrenregen', mana: 52, cd: 22, dmg: 1.7, text: (r) => `Negen vallende sterren verspreid over de plek waar je kijkt, elk ${up(1.7, r)} schade.` },
    { name: 'Zwart gat', mana: 54, cd: 26, dmg: 4.2, text: (r) => `Zuigt vijanden 2,5 seconden lang naar het midden en ontploft dan voor ${up(4.2, r)} schade.` },
  ],
  // Schurk
  messen: [
    { name: 'Messenkring', mana: 20, cd: 11, dmg: 0.17, text: (r) => `Vijf messen cirkelen 6 seconden om je heen en doen ${up(0.17, r)} schade bij elke aanraking.` },
    { name: 'Gifdolken', mana: 16, cd: 6, dmg: 0.7, text: (r) => `Gooi drie dolken recht vooruit: ${up(0.7, r)} schade per stuk en 9 seconden zwaar gif.` },
  ],
  stap: [
    { name: 'Heen en terug', mana: 20, cd: 8, dmg: 2.6, text: (r) => `Steek kritiek toe voor ${up(2.6, r)} schade en sta een tel later weer waar je begon.` },
    { name: 'Doodsteek', mana: 18, cd: 9, dmg: 1.9, text: (r) => `Kritieke steek voor ${up(1.9, r)} schade, bijna dubbel onder 40% leven. Sterft je doel, dan kun je meteen opnieuw.` },
  ],
  rook: [
    { name: 'Gifrook', mana: 28, cd: 22, dmg: 0.4, text: (r) => `Word ${num(2 + r * 0.25)} seconden onzichtbaar en laat een giftige wolk achter: ${up(0.4, r)} schade per seconde.` },
    { name: 'Flitsbom', mana: 26, cd: 20, dmg: 0.3, text: (r) => `Verblindt alles binnen 9 meter ${num(2 + 0.2 * r)} seconden lang. Jij loopt 7 seconden 35% sneller.` },
  ],
  dans: [
    { name: 'Schaduwleger', mana: 46, cd: 26, dmg: 0.16, text: (r) => `Drie schaduwen van jezelf vechten ${9 + r} seconden mee, elk ${up(0.16, r)} schade per snelle steek.` },
    { name: 'Doodsmerk', mana: 40, cd: 20, dmg: 3.4, text: (r) => `Merk een vijand. Na 5 seconden ontploft het merk voor ${up(3.4, r)} schade plus 30% van alles wat hij intussen kreeg.` },
  ],
};
for (const c of Object.values(CLASSES)) for (const s of c.skills) s.forms = VARIANTS[s.id];
