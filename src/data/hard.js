// Zwaardere kerkers. Wie een eindbaas heeft verslagen, mag terug op Heldhaftig en daarna op Mythisch.
// up = minstens zoveel levels boven de eindbaas, en zoveel boven jezelf. ilvl = extra level van de buit.
export const HARD = [
  { name: 'Normaal', color: '#c9c9c9', text: 'Zoals je de kerker kent.' },
  { name: 'Heldhaftig', color: '#6fb0ff', hp: 1.3, dmg: 1.18, reward: 1.4, luck: 45, ilvl: 1, up: [2, 0], mods: 1, loot: 'held', text: 'Vijanden van jouw level, met meer leven en 1 vloek. Buit van een hoger level, en veel meer kans op episch.' },
  { name: 'Mythisch', color: '#ff5ad0', hp: 1.7, dmg: 1.35, reward: 1.9, luck: 110, ilvl: 2, up: [5, 2], mods: 2, loot: 'mythe', text: 'Vijanden boven jouw level en 2 vloeken. De beste buit van het spel.' },
];

/** Vloeken: elke kerker heeft er twee klaarstaan. Ze wisselen als je de kerker op Heldhaftig of Mythisch uitspeelt. */
export const MODS = {
  snel: { name: 'Haast', text: 'vijanden lopen een stuk sneller' },
  bom: { name: 'Buskruit', text: 'wie sterft, laat een bom achter' },
  bloed: { name: 'Bloeddorst', text: 'vijanden genezen als ze jou raken' },
  vorst: { name: 'Vrieskou', text: 'elke klap vertraagt je' },
  menigte: { name: 'Menigte', text: 'de helft meer vijanden' },
  elite: { name: 'Keurtroepen', text: 'veel meer elites, en dus meer buit' },
  donker: { name: 'Duisternis', text: 'de fakkels branden nauwelijks' },
  razend: { name: 'Razernij', text: 'bijna dode vijanden slaan 40% harder' },
  puin: { name: 'Instorting', text: 'tijdens gevechten valt er puin uit het plafond' },
};
