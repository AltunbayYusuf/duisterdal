// Opdrachten, het prikbord en prestaties.
import * as R from './rules.js';
import { QUESTS, NPCS, ACHIEVEMENTS } from '../data/quests.js';
import { MOBS, BOSSES, GIANTS } from '../data/mobs.js';
import { ZONES, OUTPOSTS, STORY } from '../data/zones.js';
import { HARD } from '../data/hard.js';
import { FISH } from '../data/fish.js';
import { cleared, countHard } from './hard.js';
import { bondRank } from './hire.js';
import { count as built } from './village.js';
import { GIANT_SPOTS, VILLAGE } from '../world/layout.js';
import { fmt, pick, polar, randInt } from '../core/util.js';

export const questDef = (p, id) => QUESTS[id] || p.quests.offers[id];

export function goalLabel(goal) {
  switch (goal.type) {
    case 'boss': return `Versla ${BOSSES[ZONES[goal.zone].dungeon.boss].name}`;
    case 'visit': return `Vind ${OUTPOSTS[goal.zone].name}`;
    case 'giant': return `Versla ${GIANTS[goal.id].name}`;
    case 'rune': return 'Vind runenstenen';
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
  const have = { village: () => built(p), bond: () => +Object.keys(p.mercs).some((k) => bondRank(p, k) > 1), riddles: () => Object.keys(p.riddles).length, pages: () => p.pages.length, boss: () => +p.bosses.includes(goal.zone), visit: () => +p.visited.includes(goal.zone), giant: () => +p.giants.includes(goal.id), rune: () => p.runes.length, level: () => p.level, abyss: () => p.abyss, hard: () => countHard(p, goal.level), routes: () => Object.keys(p.routes).length, house: () => +!!p.house, rooms: () => Object.keys(p.house?.items || {}).length, species: () => Object.keys(p.fishBook).length, oldfish: () => Object.keys(p.fishBook).filter((k) => FISH[k]?.rare === 3).length }[goal.type];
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

/** Waar moet je heen? { x, z, label } of null. */
export function questGoal(g, id) {
  const { p } = g;
  if (!id) return null;
  const q = questDef(p, id);
  if (isReady(p, id)) { const n = g.npcs.find((e) => e.id === q.giver); return n ? { x: n.x, z: n.z, label: n.def.name } : q.bounty ? { x: 5.6, z: -11, label: 'Prikbord' } : null; }
  const door = (zone) => { const d = ZONES[zone].dungeon; return { x: d.door?.x ?? d.x, z: d.door?.z ?? d.z, label: d.name }; };
  for (let i = 0; i < q.goals.length; i++) {
    const [a, b] = goalState(p, id, i), goal = q.goals[i];
    if (a >= b) continue;
    if (goal.type === 'boss') return door(goal.zone);
    if (goal.type === 'pages') return door(STORY.find((z) => !p.pages.includes(z)));
    if (goal.type === 'hire' || (['duo', 'bond'].includes(goal.type) && !p.hire)) return { x: VILLAGE.mercs[0], z: VILLAGE.mercs[1], label: 'Huurlingen' };
    if (['secret', 'riddle', 'riddles', 'duo'].includes(goal.type)) return door(STORY.filter((z) => p.level >= ZONES[z].dungeon.levels[0] - 1).at(-1) || 'weide');
    if (goal.type === 'visit') return { ...pickXZ(OUTPOSTS[goal.zone]), label: OUTPOSTS[goal.zone].name };
    if (goal.type === 'giant') return { ...pickXZ(GIANT_SPOTS[goal.id]), label: GIANTS[goal.id].name };
    if (goal.type === 'upgrade' || goal.type === 'craft') { const n = g.npcs.find((e) => e.id === 'bram'); return n && { x: n.x, z: n.z, label: n.def.name }; }
    if (goal.type === 'sell') { const n = g.npcs.filter((e) => e.def.does === 'shop').sort((a, b) => Math.hypot(a.x - g.me.x, a.z - g.me.z) - Math.hypot(b.x - g.me.x, b.z - g.me.z))[0]; return n && { x: n.x, z: n.z, label: n.def.name }; }
    if (goal.type === 'routes') { const w = g.world.winds.filter((o) => !p.routes[o.id]).sort((a, b) => Math.hypot(a.x - g.me.x, a.z - g.me.z) - Math.hypot(b.x - g.me.x, b.z - g.me.z))[0]; return w ? { x: w.x, z: w.z, label: w.name } : null; }
    if (goal.type === 'hard') { const z = STORY.filter((k) => cleared(p, k) >= goal.level - 1 && cleared(p, k) < goal.level).at(-1); return z ? door(z) : null; }
    if (['fish', 'species', 'oldfish'].includes(goal.type)) { const n = g.npcs.find((e) => e.id === 'teun'); return n && { x: n.x, z: n.z, label: n.def.poi }; }
    if (goal.type === 'cook') { const c = g.world.interact.filter((o) => o.kind === 'kook').sort((a, b) => Math.hypot(a.x - g.me.x, a.z - g.me.z) - Math.hypot(b.x - g.me.x, b.z - g.me.z))[0]; return { x: c.x, z: c.z, label: 'Kookvuur' }; }
    if (goal.type === 'village') { const n = g.npcs.find((e) => e.id === 'alva'); return n && { x: n.x, z: n.z, label: n.def.name }; }
    if (goal.type === 'house' || goal.type === 'rooms') return { ...g.world.home.front, label: p.house ? 'Jouw huis' : 'Huis te koop' };
    if (goal.type === 'abyss') return { x: 27, z: -52, label: 'De Afgrond' };
    if (goal.type === 'kill' && goal.mobs) {
      const zone = STORY.find((z) => goal.mobs.some((m) => ZONES[z].mobs[m]));
      if (!zone || zone === g.zone) return null;
      return zone === 'weide' ? { x: 0, z: 70, label: ZONES.weide.name } : { ...polar(ZONES[zone].deg, 170), label: ZONES[zone].name };
    }
    return null;
  }
  return null;
}
const pickXZ = (o) => ({ x: o.x, z: o.z });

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
  if (r.item) { item = R.makeItem(q.grow ? p.level : Math.max(q.level, Math.min(p.level, q.level + 3)), r.item.rarity, { type: r.item.type, cls: p.cls }); g.give(item); }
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
export const onEvent = (g, type, n = 1) => bump(g, (goal) => goal.type === type, n);

// ---------- Prikbord ----------
const BOUNTY_TEXT = ['De beloning is echt. De vijanden helaas ook.', 'Vraag niet waarom. Doe het gewoon.', 'Vorige held is niet teruggekomen. Succes!', 'Spoed! En graag met bewijs.', 'Betaald door de gezamenlijke boeren.'];
const TITLES = ['Opruimen', 'Jachtseizoen', 'Overlast', 'Plaag', 'Grote schoonmaak'];

/** Zorgt dat er altijd drie premies op het bord hangen die bij je level passen. */
export function refreshBounties(p, force = false) {
  const open = Object.keys(p.quests.offers).filter((id) => !p.quests.active[id]);
  if (force) for (const id of open) delete p.quests.offers[id];
  while (Object.keys(p.quests.offers).filter((id) => !p.quests.active[id]).length < 3) {
    const zones = STORY.filter((z) => ZONES[z].levels[0] <= p.level + 1), zone = zones[Math.max(0, zones.length - 1 - (Math.random() < 0.35 ? 1 : 0))], level = Math.min(p.level + 1, ZONES[zone].levels[1] + 1), id = `p${Date.now().toString(36)}${randInt(0, 1e6).toString(36)}`;
    if (Math.random() < 0.25) p.quests.offers[id] = { bounty: true, level, name: 'Elitejacht', text: pick(BOUNTY_TEXT), goals: [{ type: 'kill', zone, n: 2, label: `Dood elites in ${ZONES[zone].name}` }], reward: { xp: 0.45, gold: 5, essence: 6 + level } };
    else {
      const kind = pick(Object.keys(ZONES[zone].mobs)), n = randInt(6, 10);
      if (Object.values(p.quests.offers).some((o) => o.goals[0].mobs?.[0] === kind)) continue;
      p.quests.offers[id] = { bounty: true, level, name: `${pick(TITLES)}: ${MOBS[kind].name}`, text: pick(BOUNTY_TEXT), goals: [{ type: 'kill', mobs: [kind], n, label: `Dood: ${MOBS[kind].name}` }], reward: { xp: 0.35, gold: 3.5, essence: Math.random() < 0.5 ? 3 + Math.round(level / 2) : 0, ...(Math.random() < 0.35 ? { item: { rarity: 'zeldzaam' } } : {}) } };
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
