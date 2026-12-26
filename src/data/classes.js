// De vier classes. Elke class heeft vier vaardigheden (toets 1 tot 4) en zes talenten.
// `text(r)` beschrijft de vaardigheid op rang r; het effect zelf staat in game/abilities.js.

const pct = (v) => `${Math.round(v * 100)}%`;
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
