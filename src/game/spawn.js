// Vult de open wereld: losse groepjes vijanden, kampen met bewakers, reuzen en dieren.
import { ZONES } from '../data/zones.js';
import { CRITTERS, GIANTS, MOBS } from '../data/mobs.js';
import { makeModel } from '../gfx/models.js';
import { dispose } from '../gfx/build.js';
import { angleDiff, angleTo, clamp, dist, pick, rand, randInt, weighted } from '../core/util.js';
import { makeMob, removeMob } from './mobs.js';
import { drop } from './loot.js';
import { goalState, questDef } from './quests.js';

const NEAR = 30, FAR = 60, GONE = 92, CAMP_WAIT = 420, GIANT_WAIT = 600;

/** Goede plek om iets neer te zetten? */
function spot(g, x, z, r = 0.6, water = 0.3) {
  const w = g.world, y = w.floor(x, z);
  return Math.hypot(x, z) < w.terrain.edge - 8 && !w.safe(x, z) && w.water(x, z) <= water && !w.hot(x, z, y) && w.space.free(x, z, r, w.terrain.height(x, z)) ? y : null;
}

/** Vijanden die je voor een opdracht zoekt, kom je vaker tegen. Zo is jagen nooit wachten. */
function wanted(g, zone, table) {
  const out = { ...table };
  let elites = false;
  for (const id of Object.keys(g.p.quests.active)) questDef(g.p, id).goals.forEach((goal, i) => {
    if (goal.type !== 'kill') return;
    const [have, need] = goalState(g.p, id, i);
    if (have >= need) return;
    if (goal.mobs) { for (const k of goal.mobs) if (out[k]) out[k] = Math.max(out[k] * 2, 5); } else if (goal.zone === zone) elites = true;
  });
  return [out, elites];
}

function group(g) {
  const { me, world } = g;
  for (let i = 0; i < 8; i++) {
    const a = rand(0, 6.28), r = rand(NEAR, FAR), x = me.x + Math.sin(a) * r, z = me.z + Math.cos(a) * r;
    if ((world.main && Math.hypot(x, z) < 50) || spot(g, x, z) === null) continue;
    // Niet midden in beeld laten verschijnen
    if (r < 44 && Math.abs(angleDiff(a, me.yaw + Math.PI)) < 0.75 && world.space.sees(me.x, me.y + 2, me.z, x, world.floor(x, z) + 1.5, z)) continue;
    const zone = world.zoneAt(x, z), def = ZONES[zone], [table, elites] = wanted(g, zone, g.night > 0.5 ? { ...def.mobs, ...def.night } : def.mobs), level = world.levelAt(x, z);
    if (Math.random() < 0.012 && g.p.level > 2) { makeMob(g, 'schatgoblin', x, z, { level }); g.ui.msg('Je hoort ergens munten rinkelen...', '#ffcf3e'); return; }
    const kind = weighted(table), n = MOBS[kind].ai?.pack ? randInt(2, 4) : pick([1, 1, 2, 2, 3]);
    for (let k = 0; k < n; k++) {
      const px = x + rand(-3, 3) * (k ? 1 : 0), pz = z + rand(-3, 3) * (k ? 1 : 0);
      if (spot(g, px, pz) === null) continue;
      makeMob(g, k && Math.random() < 0.3 ? weighted(table) : kind, px, pz, { level: Math.max(1, level + randInt(-1, 1)), elite: Math.random() < (elites ? 0.2 : 0.055) });
    }
    return;
  }
}

function critter(g) {
  const { me, world } = g, a = rand(0, 6.28), r = rand(24, 52), x = me.x + Math.sin(a) * r, z = me.z + Math.cos(a) * r, list = ZONES[world.zoneAt(x, z)].animals;
  if (!list.length || (world.main && Math.hypot(x, z) < 12) || world.water(x, z) > 0.2 || !world.space.free(x, z, 0.5, world.terrain.height(x, z)) || (world.main && world.safe(x, z) && Math.hypot(x, z) < 38)) return;
  const kind = pick(list), def = CRITTERS[kind];
  for (let i = 0, n = pick([1, 1, 2, 3]); i < n; i++) {
    const rig = makeModel(def.model), c = { kind, def, rig, x: x + rand(-2, 2) * (i ? 1 : 0), z: z + rand(-2, 2) * (i ? 1 : 0), r: rig.radius, h: rig.height, yaw: rand(0, 6.28), walk: 0, move: 0, t: rand(0, 9), wait: rand(0, 4), goal: null };
    c.y = world.floor(c.x, c.z);
    c.home = { x: c.x, z: c.z };
    rig.group.position.set(c.x, c.y, c.z);
    g.stage.scene.add(rig.group);
    g.critters.push(c);
  }
}
export function removeCritter(g, c) {
  const i = g.critters.indexOf(c);
  if (i >= 0) g.critters.splice(i, 1);
  g.stage.scene.remove(c.rig.group);
  dispose(c.rig.group);
}

/** Dieren grazen, dwalen en vluchten als je te dichtbij komt. */
export function updateCritters(g, dt) {
  const { me, world } = g;
  for (const c of [...g.critters]) {
    const D = dist(c, me);
    if (D > GONE || c.dead) { removeCritter(g, c); continue; }
    c.t += dt;
    c.wait -= dt;
    if (D < 4.5 && !me.dead && !me.horse && (c.scared || me.moving) || c.scared > g.t) { const a = angleTo(me, c) + Math.sin(c.t * 3) * 0.4; c.goal = { x: c.x + Math.sin(a) * 5, z: c.z + Math.cos(a) * 5 }; c.run = true; if (!(c.scared > g.t)) c.scared = g.t + 2.4; } else if (c.wait <= 0) { c.run = false; c.wait = rand(3, 9); c.goal = Math.random() < 0.6 ? { x: c.home.x + rand(-6, 6), z: c.home.z + rand(-6, 6) } : null; }
    if (c.goal && dist(c, c.goal) > 0.4) {
      const a = angleTo(c, c.goal), s = c.def.speed * (c.run ? 1 : 0.35) * dt, x = c.x, z = c.z;
      c.yaw += clamp(angleDiff(a, c.yaw), -8 * dt, 8 * dt);
      if (world.water(c.x + Math.sin(a), c.z + Math.cos(a)) > 0.4) c.goal = null; else world.space.move(c, Math.sin(a) * s, Math.cos(a) * s, 1.1);
      const w = Math.hypot(c.x - x, c.z - z);
      if (w < s * 0.3) c.goal = null;
      c.walk += w / Math.max(0.5, c.rig.scale);
      c.move = c.run ? 1.3 : 0.5;
    } else { c.goal = null; c.move *= 0.8; }
    c.y += clamp(world.floor(c.x, c.z, c.y + 1.2) - c.y, -10 * dt, 9 * dt);
    c.rig.group.position.set(c.x, c.y, c.z);
    c.rig.group.rotation.y = c.yaw;
    if (D < 60) c.rig.animate({ t: c.t, walk: c.walk, move: c.move, atk: 0, hover: 0, graze: c.goal ? 0 : clamp(Math.sin(c.t * 0.6) * 2, 0, 1) });
  }
}
export function hitCritter(g, c) {
  if (c.dead) return;
  c.dead = true;
  g.particles.burst(c.x, c.y + 0.5, c.z, { n: 16, color: [c.def.model.skin, '#ffffff'], speed: 3, up: 2.4, size: 0.13, life: 0.7, floor: c.y });
  drop(g, c.x, c.y + 0.4, c.z, { type: 'meat', n: 1 });
  g.sound('hit', c);
  for (const o of g.critters) if (dist(o, c) < 14) o.scared = g.t + 4;
}

/** Loopt elke halve tel en houdt de wereld rond de speler gevuld. */
export function updateSpawns(g, dt) {
  g.spawnT = (g.spawnT || 0) - dt;
  if (g.spawnT > 0 || g.dungeon) return;
  g.spawnT = 0.5;
  const { me, world } = g;
  for (const m of [...g.mobs]) if (dist(m, me) > GONE && !m.dead) { if (m.camp) m.camp.on = false; removeMob(g, m); }
  if (me.dead) return;

  const calm = world.main ? Math.hypot(me.x, me.z) < 62 : world.safe(me.x, me.z), loose = g.mobs.filter((m) => !m.camp && !m.boss).length, want = calm ? 7 : g.night > 0.5 ? 17 : 13;
  if (loose < want) group(g);
  if (g.critters.length < 7) critter(g);

  for (const c of world.camps) {
    if (c.on || dist(c, me) > 74) continue;
    if (g.t < c.wait) continue;
    c.on = true;
    const table = ZONES[c.zone].mobs;
    for (let i = 0; i < c.n; i++) for (let k = 0; k < 14; k++) {
      const a = rand(0, 6.28), r = rand(1, c.r), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r;
      if (spot(g, x, z, 0.6, 0.6) === null) continue;
      makeMob(g, c.name === 'Goblinkamp' ? pick(['goblin', 'goblin', 'goblinschutter', 'bomgoblin']) : weighted(table), x, z, { level: c.level + (i === 0 ? 1 : 0), camp: c, elite: i === 0 });
      break;
    }
  }
  for (const [id, s] of Object.entries(world.land.giants)) {
    if (g.t < (g.giantWait[id] || 0) || dist(s, me) > 80 || g.mobs.some((m) => m.giant === id)) continue;
    for (let k = 0; k < 40; k++) {
      const q = Math.sqrt(k) * 2.4, a = k * 2.4, x = s.x + Math.sin(a) * q, z = s.z + Math.cos(a) * q;
      if (dist({ x, z }, me) < 26 || spot(g, x, z, 1.4, 0.5) === null) continue;
      makeMob(g, id, x, z, { level: GIANTS[id].level });
      break;
    }
  }
}
export const campWait = (g) => g.t + CAMP_WAIT;
export const giantWait = (g) => g.t + GIANT_WAIT;
