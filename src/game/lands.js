// Meer dan één eiland. Duisterdal staat er altijd; daarnaast is er hooguit één eiland over zee tegelijk.
import { HOME, ISLE, ISLES } from '../isles/index.js';
import { BOSSES } from '../data/mobs.js';
import { FIRE, ZONES } from '../data/zones.js';
import { LANDS } from '../world/layout.js';
import { Overworld } from '../world/overworld.js';
import { Terrain } from '../world/terrain.js';
import { placeHunt } from './hunt.js';
import { checkAchievements, checkReady } from './quests.js';

/** Zoveel tellen duurt een overtocht met De Natte Meeuw. */
export const CROSSING = 3.2;

/** Zorgt dat eiland `id` te zien is. Ruim het gebied waar je was eerst leeg met g.clearArea(). */
export function goTo(g, id) {
  const from = g.world, { stage, main } = g;
  if (from.land.id === id) return;
  let to = id === HOME ? main : g.isle?.land.id === id ? g.isle : null;
  if (!to) {
    if (g.isle) { delete g.people[g.isle.land.id]; g.isle.remove(); }
    to = g.isle = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles, terrain: new Terrain(null, LANDS[id]), radius: main.radius });
    to.grassRange = main.grassRange;
    if (stage.renderer) to.buildFar();
  }
  from.show(false);
  to.show(true);
  to.center = [999, 999]; // welke stukken je ziet, moet opnieuw bepaald worden
  stage.useSea(to);
  stage.lights.statics = to.lights;
  g.world = g.area = to;
  g.settle();
  placeHunt(g);
}

/** Mag je hierheen varen? Elk volgend eiland gaat open als het vuur op het vorige weer brandt. */
export function canSail(p, id) {
  const i = ISLES.findIndex((o) => o.id === id);
  return i < 1 || p.vuren.includes(ISLES[i - 1].id);
}

/** Vaart naar een ander eiland. Je komt aan op de steiger, met je rug naar het schip. */
export function sail(g, id) {
  const { p, me } = g, from = g.world.land.id;
  if (from === id || !LANDS[id] || !canSail(p, id) || g.dungeon || g.boss || me.dead || g.locked) return false;
  g.tally('sailed');
  g.sound('bel');
  g.ui.sail(from, id, CROSSING);
  g.transition(() => {
    g.clearArea();
    goTo(g, id);
    ashore(g);
    if (id === HOME) p.home = 'dorp'; else if (p.visited.includes(id)) p.home = id;
    g.load();
    g.after(CROSSING, () => { g.sound('meeuwen'); g.announce(); });
    g.changed();
  }, CROSSING);
  return true;
}
/**
 * Steekt het grote vuur van een eiland aan. Dat lukt pas als de eindbaas verslagen is, en dan brandt het voor altijd:
 * je wordt er sterker van, het onweer wordt rustiger, en op de zeekaart gaat het volgende eiland open.
 */
export function lightFire(g, o) {
  const { p, world } = g, { dungeon } = ZONES[o.id], i = ISLES.findIndex((l) => l.id === o.id), next = ISLES[i + 1];
  if (p.vuren.includes(o.id)) return;
  if (!p.bosses.includes(o.id)) {
    g.sound('sizzle', o);
    g.particles.burst(o.x, o.y + 1.6, o.z, { n: 14, color: ['#ffb84a', '#8a8a90'], speed: 1.2, up: 1.6, size: 0.12, life: 0.9, gravity: -0.4 });
    return g.ui.msg(`Boven flakkert even een vlam, en dan waait hij weer uit. Zolang ${BOSSES[dungeon.boss].name} er is, blijft het hier donker.`, '#ffb08a');
  }
  p.vuren.push(o.id);
  world.setFire(true);
  const { x, y, z } = world.beacon.position;
  g.sound('flame', o);
  g.after(0.7, () => {
    g.fx.boom(x, y, z, 6, '#ffcf6a');
    for (let k = 0; k < 4; k++) g.after(k * 0.4, () => g.particles.burst(x, y + 1, z, { n: 60, color: ['#ffcf6a', '#fff2c0', '#ff8a2e'], speed: 9, up: 5, size: 0.26, life: 1.8, gravity: 0.3, glow: 3 }));
    g.sound('legend');
    g.stage.sky.flash = 0.6;
    g.shake(0.3);
  });
  g.weather = { kind: 'helder', left: 240 };
  g.after(1.6, () => g.ui.banner(`Het vuur van ${ISLE[o.id].the}${world.land.name} brandt weer`, `Voor altijd: ${FIRE.hpPct}% meer leven en ${FIRE.dmgPct}% meer schade.`, '#ffcf6a'));
  if (next) g.after(6.5, () => g.ui.msg(`In de verte wordt een donkere vlek zichtbaar. ${next.name} staat nu op de zeekaart.`, '#8fe8ff'));
  else if (ISLE[o.id].lit) g.after(6.5, () => g.ui.msg(ISLE[o.id].lit, '#ffe45a'));
  checkReady(g);
  checkAchievements(g);
  g.changed();
}
export function ashore(g) {
  const [x, z, rot] = g.world.land.harbour.step;
  g.put(x, z, rot);
  g.enter();
}
