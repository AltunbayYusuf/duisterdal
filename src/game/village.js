// Rekenregels van het groeiende dorp: wat er al staat, wat het kost en wat het oplevert. Zonder wereld of scherm.
import { BLESSINGS, BOUNTY, DAY, FORGE, MARKET, PARTS, PROJECTS, QUIZ, RANKS, TAX, TAX_DAYS, TAX_HOMES } from '../data/village.js';

export const IDS = Object.keys(PROJECTS);
/** Hoeveel van de vier delen betaald zijn. */
export const parts = (p, id) => p?.village?.paid[id] || 0;
export const built = (p, id) => parts(p, id) >= PARTS;
export const count = (p) => IDS.filter((id) => built(p, id)).length;
/** Waar nu gebouwd wordt: begonnen, maar nog niet klaar. */
export const busy = (p) => IDS.filter((id) => parts(p, id) > 0 && !built(p, id));
export const partPrice = (id) => PROJECTS[id].price / PARTS;
/** Zoveel bouwwerken moeten er nog bij voordat je hieraan kunt beginnen. */
export const missing = (p, id) => Math.max(0, PROJECTS[id].need - count(p));
export const canPay = (p, id) => !built(p, id) && !missing(p, id);

export const rank = (p) => RANKS.filter((r) => r.at <= count(p)).length - 1;
export const rankName = (p) => RANKS[rank(p)].name;
/** In een zin: 'een groot dorp'. Met more = 1 de naam die daarna komt. */
export const rankTitle = (p, more = 0) => `een ${RANKS[Math.min(RANKS.length - 1, rank(p) + more)].name.toLowerCase()}`;

// ---------- Wat het je oplevert ----------
export const sellFactor = (p) => (built(p, 'markt') ? MARKET : 1);
export const smithFactor = (p) => (built(p, 'oven') ? FORGE : 1);
export const bountyFactor = (p) => (built(p, 'toren') ? BOUNTY : 1);
export const safeGold = (p) => built(p, 'muur');
/** Vaste bonussen voor je held, in dezelfde vorm als die van eten. */
export function bonus(p) {
  const b = {};
  if (built(p, 'school')) b.xp = 8;
  if (built(p, 'beeld')) { b.dmgPct = 5; b.takenPct = 5; }
  return b;
}

// ---------- Belasting ----------
export const taxPerDay = (p) => Math.round(TAX * p.level * count(p) * (built(p, 'huizen') ? TAX_HOMES : 1));
/** Wat er nu in de kas zit. */
export const taxNow = (p) => (count(p) ? Math.floor(taxPerDay(p) * Math.max(0, Math.min(TAX_DAYS, (p.time - p.village.tax) / DAY))) : 0);
export const taxFull = (p) => count(p) > 0 && p.time - p.village.tax >= TAX_DAYS * DAY;

// ---------- Zegen en raadsels ----------
export const blessing = (p, id) => ({ id, name: BLESSINGS[id].name, bonus: BLESSINGS[id].bonus, until: p.time + DAY, time: DAY });
/** Mag je vandaag nog een raadsel proberen? */
export const quizReady = (p) => p.time >= (p.village.quiz || 0);
/** Het raadsel van vandaag, met de antwoorden door elkaar maar telkens in dezelfde volgorde. */
export function question(p) {
  const i = (p.village.asked || 0) % QUIZ.length, [q, ...answers] = QUIZ[(i * 7 + 3) % QUIZ.length], turn = (i * 5 + 1) % 3;
  return { q, right: answers[0], answers: answers.map((_, k) => answers[(k + turn) % 3]) };
}
export const quizReward = (level) => ({ xp: 0.12, essence: 4 + Math.round(level * 0.8) });
