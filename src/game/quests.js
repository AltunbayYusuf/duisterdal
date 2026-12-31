// Opdrachten, het prikbord en prestaties.
import * as R from './rules.js';
import { QUESTS, NPCS, ACHIEVEMENTS } from '../data/quests.js';
import { MOBS, BOSSES, GIANTS } from '../data/mobs.js';
import { ZONES, OUTPOSTS, STORY, WORLD, reached, runesOf } from '../data/zones.js';
import { HOME, landOf } from '../isles/index.js';
import { HARD } from '../data/hard.js';
import { PENS } from './kleur.js';
import { FISH } from '../data/fish.js';
import { cleared, countHard } from './hard.js';
import { bondRank } from './hire.js';
import { count as built } from './village.js';
import { ABYSS, LANDS, VILLAGE } from '../world/layout.js';
import { clamp, dist, fmt, pick, polar, randInt } from '../core/util.js';

export const questDef = (p, id) => QUESTS[id] || p.quests.offers[id];

export function goalLabel(goal) {
  switch (goal.type) {
    case 'boss': return `Versla ${BOSSES[ZONES[goal.zone].dungeon.boss].name}`;
    case 'visit': return `Vind ${OUTPOSTS[goal.zone].name}`;
    case 'giant': return `Versla ${GIANTS[goal.id].name}`;
    case 'rune': return goal.land ? `Vind runenstenen op ${LANDS[goal.land].name}` : 'Vind runenstenen';
    case 'vuur': return `Steek het grote vuur van ${LANDS[goal.zone].name} aan`;
    case 'level': return `Bereik level ${goal.n}`;
    case 'hard': return `${goal.n > 1 ? `Speel ${goal.n} verschillende kerkers` : 'Speel een kerker'} uit op ${HARD[goal.level].name}`;
    case 'fish': return 'Vang vissen';
    case 'species': return 'Vang verschillende vissoorten';
    case 'oldfish': return 'Vang een legendarische vis';
    case 'cook': return 'Maak gerechten boven een kookvuur';
    case 'house': return 'Koop een eigen huis';
    case 'rooms': return 'Zet nieuwe dingen in je huis';
    case 'riddles': return 'Los elk soort raadsel op';
    case 'pages': return 'Vind de bladzijden van het dagboek';
    case 'village': return goal.n > 1 ? 'Laat bouwwerken zetten in het dorp' : 'Laat iets bouwen in het dorp';
    case 'routes': return goal.n > 1 ? 'Vlieg verschillende routes uit' : 'Vlieg een route uit';
    case 'abyss': return `Bereik verdieping ${goal.n} van de Afgrond`;
    default: return goal.label;
  }
}

/** [gedaan, nodig] voor doel i van een opdracht. */
export function goalState(p, id, i) {
  const goal = questDef(p, id).goals[i], n = goal.n || 1;
  const have = { village: () => built(p), bond: () => +Object.keys(p.mercs).some((k) => bondRank(p, k) > 1), riddles: () => Object.keys(p.riddles).length, pages: () => p.pages.length, briefje: () => p.briefjes.length, kleur: () => p.kleuren.length, boss: () => +p.bosses.includes(goal.zone), visit: () => +p.visited.includes(goal.zone), giant: () => +p.giants.includes(goal.id), vuur: () => +p.vuren.includes(goal.zone), rune: () => runesOf(p, goal.land).length, level: () => p.level, abyss: () => p.abyss, hard: () => countHard(p, goal.level), routes: () => Object.keys(p.routes).length, house: () => +!!p.house, rooms: () => Object.keys(p.house?.items || {}).length, species: () => Object.keys(p.fishBook).length, oldfish: () => Object.keys(p.fishBook).filter((k) => FISH[k]?.rare === 3).length }[goal.type];
  return [Math.min(n, have ? have() : p.quests.active[id]?.[i] || 0), n];
}
export const isReady = (p, id) => questDef(p, id).goals.every((_, i) => { const [a, b] = goalState(p, id, i); return a >= b; });

export function questState(p, id) {
  const q = questDef(p, id);
  if (p.quests.done.includes(id)) return 'done';
  if (p.quests.active[id]) return isReady(p, id) ? 'ready' : 'active';
  if ((q.after && !p.quests.done.includes(q.after)) || (q.when && !q.when(p))) return 'locked';
  return p.level >= q.level - (q.main ? 4 : 3) || q.level <= 5 ? 'open' : 'locked';
}
/** Opdrachten van een personage, klare eerst. */
export function questsOf(p, npc) {
  const order = { ready: 0, open: 1, active: 2 };
  return Object.keys(QUESTS).filter((id) => QUESTS[id].giver === npc).map((id) => ({ id, q: QUESTS[id], state: questState(p, id) })).filter((x) => x.state in order).sort((a, b) => order[a.state] - order[b.state]);
}
/** Teken boven iemands hoofd: ! voor nieuw, ? voor klaar. */
export function npcMark(p, npc) {
  const l = questsOf(p, npc);
  if (l.some((x) => x.state === 'ready')) return '?';
  return l.some((x) => x.state === 'open') ? (l.some((x) => x.state === 'open' && x.q.main) ? '!!' : '!') : l.length ? '...' : '';
}

/** De opdrachten die in beeld staan: de gevolgde eerst, dan het verhaal. */
export function tracked(p) {
  const ids = Object.keys(p.quests.active);
  return ids.sort((a, b) => (b === p.quests.track) - (a === p.quests.track) || !!questDef(p, b).main - !!questDef(p, a).main).slice(0, 3);
}

/** Waar moet je heen? { x, z, label } of null. Ligt het doel over zee, dan wijst het naar het schip van kapitein Mare. */
export function questGoal(g, id) {
  const { p, world } = g, here = world.land.id;
  if (!id) return null;
  const q = questDef(p, id), at = (o, label) => ({ x: o.x, z: o.z, label });
  const on = (land, spot) => (land === here ? spot() : at(world.land.harbour, `Schip naar ${LANDS[land].name}`));
  const nearest = (list) => list.sort((a, b) => dist(a, g.me) - dist(b, g.me))[0], things = (kind) => nearest(world.interact.filter((o) => o.kind === kind));
  const person = (who, label = NPCS[who].name) => { const n = g.npcs.find((e) => e.id === who); return n ? at(n, label) : on(NPCS[who].land || HOME, () => null); };
  const door = (zone) => on(landOf(zone), () => { const d = ZONES[zone].dungeon; return at(d.door || d, d.name); });
  if (isReady(p, id)) return q.bounty ? on(q.land || HOME, () => at(things('board'), 'Prikbord')) : person(q.giver);
  for (let i = 0; i < q.goals.length; i++) {
    const [a, b] = goalState(p, id, i), goal = q.goals[i];
    if (a >= b) continue;
    if (goal.type === 'boss') return door(goal.zone);
    if (goal.type === 'pages') return door(STORY.find((z) => !p.pages.includes(z)));
    if (goal.type === 'hire' || (['duo', 'bond'].includes(goal.type) && !p.hire)) return on(HOME, () => ({ x: VILLAGE.mercs[0], z: VILLAGE.mercs[1], label: 'Huurlingen' }));
    if (['secret', 'riddle', 'riddles', 'duo'].includes(goal.type)) return door(STORY.filter((z) => p.level >= ZONES[z].dungeon.levels[0] - 1).at(-1) || 'weide');
    if (goal.type === 'visit') return on(landOf(goal.zone), () => at(OUTPOSTS[goal.zone], OUTPOSTS[goal.zone].name));
    if (goal.type === 'giant') { const land = landOf(GIANTS[goal.id].zone); return on(land, () => at(LANDS[land].giants[goal.id], GIANTS[goal.id].name)); }
    if (goal.poi) return on(goal.land, () => at(world.land.pois.find((o) => o.name === goal.poi), goal.poi));
    if (goal.type === 'barst') return on(goal.land, () => { const b = nearest([...world.breakables]); return b && at(b, b.type === 'wekker' ? 'Wekker' : 'Stuifzwam'); });
    if (goal.type === 'vuur') return on(goal.zone, () => { const o = things('vuur'); return o && at(o, 'Het grote vuur'); });
    if (goal.type === 'lichten') return on(HOME, () => at(world.vuren.spot, 'Kijk over zee'));
    if (goal.land && goal.land !== here) return on(goal.land, () => null);
    if (goal.type === 'kleur' || goal.type === 'briefje') { const o = nearest(world.interact.filter((e) => e.use === goal.type && !(goal.type === 'kleur' ? p.kleuren.includes(PENS[e.i]) : p.briefjes.includes(e.i)))); return o ? at(o, goal.type === 'kleur' ? 'Reuzenpotlood' : 'Briefje van de Maker') : null; }
    if (goal.type === 'upgrade' || goal.type === 'craft') return person('bram');
    if (goal.type === 'sell') { const n = nearest(g.npcs.filter((e) => e.def.does === 'shop')); return n ? at(n, n.def.name) : null; }
    if (goal.type === 'routes') { const w = nearest(world.winds.filter((o) => !p.routes[o.id])); return w ? at(w, w.name) : null; }
    if (goal.type === 'hard') { const z = WORLD.filter((k) => cleared(p, k) >= goal.level - 1 && cleared(p, k) < goal.level).at(-1); return z ? door(z) : null; }
    if (['fish', 'species', 'oldfish'].includes(goal.type)) return here === HOME ? person('teun', NPCS.teun.poi) : null; // over zee kun je overal langs de kust vissen
    if (goal.type === 'cook') { const c = things('kook'); return c ? at(c, 'Kookvuur') : null; }
    if (goal.type === 'village') return person('alva');
    if (goal.type === 'house' || goal.type === 'rooms') return on(HOME, () => at(world.home.front, p.house ? 'Jouw huis' : 'Huis te koop'));
    if (goal.type === 'abyss') return on(HOME, () => at(ABYSS, 'De Afgrond'));
    if (goal.type === 'kill' && goal.mobs) {
      const zone = WORLD.find((z) => goal.mobs.some((m) => ZONES[z].mobs[m]));
      if (!zone || zone === g.zone) return null;
      return on(landOf(zone), () => (zone === 'weide' ? { x: 0, z: 70, label: ZONES.weide.name } : { ...polar(ZONES[zone].deg, 170), label: ZONES[zone].name }));
    }
    return null;
  }
  return null;
}

/** Doelen waarvoor je ergens moet gaan kijken: die tellen zodra je er bent. */
export function lookAround(g) {
  const { land } = g.world, found = (goal) => goal.type === 'find' && goal.land === land.id && land.pois.some((o) => o.name === goal.poi && dist(o, g.me) < o.r + 2 && (!goal.high || g.me.y - g.world.terrain.height(o.x, o.z) > goal.high));
  for (const id of Object.keys(g.p.quests.active)) if (questDef(g.p, id).goals.some((goal, i) => found(goal) && !g.p.quests.active[id][i])) return bump(g, found);
}

export function accept(g, id) {
  const { p } = g, q = questDef(p, id);
  if (p.quests.active[id]) return;
  p.quests.active[id] = q.goals.map(() => 0);
  p.quests.track = id;
  g.sound('quest');
  g.ui.msg(`Nieuwe opdracht: ${q.name}`, '#ffe08a');
  checkReady(g);
  g.changed();
}

export function finish(g, id) {
  const { p } = g, q = questDef(p, id);
  if (!p.quests.active[id] || !isReady(p, id)) return null;
  const r = R.questReward(q.grow ? { ...q, level: Math.max(q.level, p.level) } : q, p);
  delete p.quests.active[id];
  g.told.delete(id);
  if (q.bounty) { delete p.quests.offers[id]; p.quests.bounties++; } else p.quests.done.push(id);
  if (p.quests.track === id) p.quests.track = null;
  p.gold += r.gold;
  p.tally.gold = (p.tally.gold || 0) + r.gold;
  if (r.potions) p.potions.hp += r.potions;
  if (r.essence) p.essence += r.essence;
  if (r.skill) { p.skillPoints += r.skill; p.bonusSkill += r.skill; }
  if (r.horse && !p.horse) { p.horse = '#8a5a34'; g.ui.banner('Je hebt een paard!', 'Druk op H om op te stappen'); }
  if (r.glider && !p.glider) { p.glider = '#c8402e'; g.ui.banner('Je hebt zweefvleugels!', 'Spring ergens vanaf en houd spatie vast', '#bff0ff'); }
  if (r.rod && p.rod < r.rod) { p.rod = r.rod; g.ui.banner('Je hebt een hengel!', 'Ga aan het water staan, kijk ernaar en druk op E', '#8fdcff'); }
  let item = null;
  if (r.item) { item = R.makeItem(q.grow ? p.level : clamp(p.level, q.level - 1, q.level + 3), r.item.rarity, { type: r.item.type, cls: p.cls }); g.give(item); }
  g.gainXp(r.xp);
  g.sound('reward');
  g.changed();
  return { ...r, item };
}

function bump(g, test, n = 1) {
  const { p } = g;
  for (const id of Object.keys(p.quests.active)) {
    const q = questDef(p, id);
    q.goals.forEach((goal, i) => {
      if (!test(goal)) return;
      const [have, need] = goalState(p, id, i);
      if (have >= need) return;
      p.quests.active[id][i] = have + n;
      g.ui.progress(`${goalLabel(goal)}: ${Math.min(need, have + n)}/${need}`);
    });
  }
  checkReady(g);
}
/** Meldt één keer dat een opdracht klaar is. */
export function checkReady(g) {
  const { p } = g;
  for (const id of Object.keys(p.quests.active)) {
    if (g.told.has(id) || !isReady(p, id)) continue;
    g.told.add(id);
    const q = questDef(p, id);
    g.ui.msg(`${q.name} is klaar! Ga naar ${q.bounty ? 'het prikbord' : NPCS[q.giver].name}.`, '#ffe95a');
    g.sound('questdone');
  }
}

export function onKill(g, m) { bump(g, (goal) => goal.type === 'kill' && (goal.mobs ? goal.mobs.includes(m.kind) : m.elite && (!goal.zone || goal.zone === m.zone))); }
/** type: 'chest', 'upgrade', 'fish', 'cook', 'sell', 'craft', 'secret' of 'riddle'; andere doelen worden afgelezen van de speler. */
export const onEvent = (g, type, n = 1) => bump(g, (goal) => goal.type === type && (!goal.land || goal.land === g.world.land.id), n);

// ---------- Prikbord ----------
const BOUNTY_TEXT = ['De beloning is echt. De vijanden helaas ook.', 'Vraag niet waarom. Doe het gewoon.', 'Vorige held is niet teruggekomen. Succes!', 'Spoed! En graag met bewijs.', 'Betaald door de gezamenlijke boeren.'];
const TITLES = ['Opruimen', 'Jachtseizoen', 'Overlast', 'Plaag', 'Grote schoonmaak'];

/** De premies op het bord van een eiland. Elk eiland heeft zijn eigen prikbord, met premies voor de vijanden die daar leven. */
export const offersAt = (p, land = HOME) => Object.keys(p.quests.offers).filter((id) => (p.quests.offers[id].land || HOME) === land);
/** Zorgt dat er altijd drie premies op het bord hangen die bij je level passen. */
export function refreshBounties(p, force = false, land = HOME) {
  const open = () => offersAt(p, land).filter((id) => !p.quests.active[id]);
  if (force) for (const id of open()) delete p.quests.offers[id];
  while (open().length < 3) {
    const zones = land === HOME ? reached(p).filter((z) => STORY.includes(z) && ZONES[z].levels[0] <= p.level + 1) : LANDS[land].zones, zone = zones[Math.max(0, zones.length - 1 - (Math.random() < 0.35 ? 1 : 0))], level = Math.min(p.level + 1, ZONES[zone].levels[1] + 1), id = `p${Date.now().toString(36)}${randInt(0, 1e6).toString(36)}`;
    if (Math.random() < 0.25) p.quests.offers[id] = { bounty: true, land, level, name: 'Elitejacht', text: pick(BOUNTY_TEXT), goals: [{ type: 'kill', zone, n: 2, label: `Dood elites in ${ZONES[zone].name}` }], reward: { xp: 0.45, gold: 5, essence: 6 + level } };
    else {
      const kind = pick(Object.keys(ZONES[zone].mobs)), n = randInt(6, 10);
      if (Object.values(p.quests.offers).some((o) => o.goals[0].mobs?.[0] === kind)) continue;
      p.quests.offers[id] = { bounty: true, land, level, name: `${pick(TITLES)}: ${MOBS[kind].name}`, text: pick(BOUNTY_TEXT), goals: [{ type: 'kill', mobs: [kind], n, label: `Dood: ${MOBS[kind].name}` }], reward: { xp: 0.35, gold: 3.5, essence: Math.random() < 0.5 ? 3 + Math.round(level / 2) : 0, ...(Math.random() < 0.25 ? { item: { rarity: 'ongewoon' } } : {}) } };
    }
  }
}
export function dropQuest(g, id) {
  delete g.p.quests.active[id];
  g.told.delete(id);
  if (g.p.quests.offers[id]) delete g.p.quests.offers[id];
  g.changed();
}

// ---------- Prestaties ----------
export const achievementState = (p, id) => { const a = ACHIEVEMENTS[id]; return [Math.min(a.n, a.check ? a.check(p) : p.tally[a.stat] || 0), a.n]; };
export function checkAchievements(g) {
  const { p } = g;
  for (const id of Object.keys(ACHIEVEMENTS)) {
    if (p.achievements.includes(id)) continue;
    const [a, b] = achievementState(p, id);
    if (a < b) continue;
    p.achievements.push(id);
    const gold = 40 + p.level * 15;
    p.gold += gold;
    p.essence += 3;
    g.ui.achievement(ACHIEVEMENTS[id], `+${fmt(gold)} goud en 3 essentie`);
    g.sound('reward');
    g.changed();
  }
}
