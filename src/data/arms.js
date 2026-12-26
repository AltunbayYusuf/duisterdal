// De wapenvaardigheden op toets C: elk soort wapen heeft er één, boven op de vier van je class.
// `text(r)` beschrijft haar op rang r; wat ze doet, staat in game/arms.js.
import { MAX_RANK, rankUp } from './classes.js';

/** Vanaf dit level heb je er een. Om de acht levels wordt ze vanzelf een rang sterker, zonder punten. */
export const ARM_AT = 2, ARM_STEP = 8;
export const armRank = (level) => (level < ARM_AT ? 0 : Math.min(MAX_RANK, 1 + Math.floor(level / ARM_STEP)));
const up = (v, r) => `${Math.round(rankUp(v, r) * 100)}%`;

// dmg telt per klap; hoeveel klappen het zijn, staat in de tekst.
export const ARMS = {
  zwaard: { id: 'maansikkel', name: 'Maansikkel', mana: 20, cd: 9, dmg: 2, text: (r) => `Slinger een sikkel van licht weg, die 18 meter ver door alles heen snijdt voor ${up(2, r)} schade.` },
  bijl: { id: 'boemerang', name: 'Boemerangbijl', mana: 20, cd: 10, dmg: 1.3, text: (r) => `Gooi je bijl weg. Alles onderweg krijgt ${up(1.3, r)} schade, en nog eens als de bijl terugkomt.` },
  hamer: { id: 'donderslag', name: 'Donderslag', mana: 26, cd: 13, dmg: 2.1, text: (r) => `Vang de bliksem met je hamer en sla toe. Vijanden binnen 9 meter krijgen elk een inslag van ${up(2.1, r)} schade en zijn even verdoofd.` },
  speer: { id: 'harpoen', name: 'Harpoen', mana: 18, cd: 9, dmg: 2.5, text: (r) => `Werp je speer aan een ketting voor ${up(2.5, r)} schade en trek je vijand naar je toe. Een baas is te zwaar, die trekt jou naar zich toe.` },
  dolk: { id: 'flitsworp', name: 'Flitsworp', mana: 20, cd: 9, dmg: 0.7, text: (r) => `Gooi je dolk voor ${up(0.7, r)} schade. Raakt hij, dan sta je meteen achter die vijand en steek je drie keer in de rug.` },
  boog: { id: 'drakenpijl', name: 'Drakenpijl', mana: 26, cd: 12, dmg: 3.4, text: (r) => `Span je boog tot het uiterste en schiet één reuzenpijl dwars door alles heen voor ${up(3.4, r)} schade.` },
  kruisboog: { id: 'ballista', name: 'Ballista', mana: 32, cd: 22, dmg: 0.5, text: (r) => `Zet een kleine ballista neer. Ze schiet 10 seconden lang vanzelf op vijanden, elke bout ${up(0.5, r)} schade.` },
  staf: { id: 'toverstraal', name: 'Toverstraal', mana: 30, cd: 13, dmg: 0.4, text: (r) => `Twee seconden lang komt er een straal uit je staf, die je met je muis stuurt: tien keer ${up(0.4, r)} schade aan alles wat hij raakt.` },
};
for (const s of Object.values(ARMS)) s.at = ARM_AT;
