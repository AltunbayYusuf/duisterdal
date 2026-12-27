// Drie manieren om een eindbaas te verslaan: met kracht, met een list of met genade.
// `trick` is het soort list, dat staat in game/tricks.js. `gift` krijg je voor altijd als je hem spaart.
import { all } from '../isles/index.js';

export const KINDS = {
  kracht: { name: 'Met kracht', text: 'Vecht door tot de laatste klap.', prize: 'extra essentie' },
  list: { name: 'Met een list', text: '', prize: 'een episch stuk gear' },
  genade: { name: 'Met genade', text: 'Knielt de baas? Druk dan op E.', prize: '' },
};
export const WAY_IDS = Object.keys(KINDS);
/** Hoeveel van de drie manieren iemand bij deze kerker al heeft gehaald. */
export const stars = (p, zone) => WAY_IDS.filter((w) => p.ways?.[zone]?.[w]).length;
export const allStars = (p) => Object.keys(p.ways || {}).reduce((n, z) => n + stars(p, z), 0);
/** Zo vaak moet een list lukken in één gevecht. */
export const TRICKS_NEEDED = 3;

export const WAYS = {
  goblinkoning: {
    trick: 'rots', hint: 'Er hangen losse rotsen boven zijn troon. Lok Grom eronder en hak het touw door.', hit: 'De rots valt boven op zijn kroon!',
    mercy: 'Genade! Neem mijn goud! Nou ja... de helft.', spared: 'Grom sluipt weg met zijn kroon onder zijn arm.', gift: { name: 'Vriend van de goblins', text: '5% meer goud', bonus: { gold: 5 } },
  },
  spinnenkoningin: {
    trick: 'vuur', hint: 'Spinrag brandt goed. Steek een fakkel aan bij een vuurkorf en sla haar van dichtbij, voordat hij dooft.', hit: 'Haar web staat in brand!',
    mercy: 'Ssspaar mij... Mijn kinderen hebben mij nodig.', spared: 'Arax kruipt weg in het donker, en haar kinderen gaan mee.', gift: { name: 'Zijden draad', text: '3% sneller aanvallen', bonus: { haste: 3 } },
  },
  moerasmoeder: {
    trick: 'zwam', hint: 'Slibora hapt naar alles. Pluk een stinkzwam en gooi die in haar bek als ze hem openspert.', hit: 'Ze slikt de stinkzwam door!',
    mercy: 'Kwaak... Ik ben zo moe. Laat mij in mijn modder.', spared: 'Slibora zakt weg in haar poel en blaast een belletje.', gift: { name: 'Zegen van het moeras', text: '3% meer leven', bonus: { hpPct: 3 } },
  },
  farao: {
    trick: 'spiegel', hint: 'Nefkar heeft drieduizend jaar geen zon gezien. Raak een spiegel aan en kijk daarbij naar hem: daar komt de zonnestraal.', hit: 'De zon brandt door zijn zwachtels!',
    mercy: 'Laat mij weer slapen, sterveling. Dan vertel ik je wat ik weet.', spared: 'Nefkar gaat liggen en sluit zijn kist van binnenuit.', gift: { name: 'Wijsheid van de farao', text: '5% meer XP', bonus: { xp: 5 } },
  },
  ijskoningin: {
    trick: 'schalen', hint: 'Langs de muren staan vier vuurschalen. Laat ze alle vier tegelijk branden, dan smelt haar pantser.', hit: 'Haar pantser smelt!',
    mercy: 'Wat is dit? Het is... warm. Hou op, alsjeblieft.', spared: 'Sylva veegt een traan weg. Hij bevriest niet.', gift: { name: 'Koel hoofd', text: 'vaardigheden 3% sneller klaar', bonus: { cdr: 3 } },
  },
  vuurdraak: {
    trick: 'harpoen', hint: 'Zijn schubben houden alles tegen, behalve als hij vuur spuwt. Schiet dan een harpoen af.', hit: 'De harpoen zit vast in zijn borst!',
    mercy: 'Genoeg, klein mens. Geen draak heeft ooit geknield. Tot vandaag.', spared: 'Ignarok vouwt zijn vleugels en knikt naar je.', gift: { name: 'Drakenbloed', text: '3% meer schade', bonus: { dmgPct: 3 } },
  },
  schaduwkoning: {
    trick: 'zon', hint: 'Morvath gooit een zwarte zon naar je toe. Sla hem precies op tijd terug.', hit: 'De zwarte zon slaat in op zijn eigen meester!',
    mercy: 'Maak het af. Of... zou er nog iets van mij over zijn?', spared: 'Morvath legt zijn kroon neer. Voor het eerst in jaren is hij gewoon een mens.', gift: { name: 'Het laatste licht', text: '3% minder schade krijgen', bonus: { takenPct: 3 } },
  },
  ...all('ways'),
};
