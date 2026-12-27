// Schatkaarten: koop een kaart in de winkel, loop naar het kruis en graaf de schat op.
import { STORY, ZONES } from '../data/zones.js';
import { landOf } from '../isles/index.js';
import { chestLoot } from './loot.js';
import { onEvent } from './quests.js';
import { pay } from './town.js';
import { pick } from '../core/util.js';

export const mapPrice = (level) => 180 + level * 60;

/** De kaart wijst naar een van de twee gebieden die het best bij je level passen. Koop je hem over zee, dan ligt de schat op dat eiland. */
export function buyMap(g) {
  const { p } = g;
  if (p.hunt || !pay(g, mapPrice(p.level))) return;
  const { world } = g, zone = pick(world.main ? STORY.filter((z) => ZONES[z].levels[0] <= p.level).slice(-2) : world.land.zones), { x, z } = world.spot(zone, Math.random);
  p.hunt = { zone, x, z };
  placeHunt(g);
  g.sound('buy');
  g.ui.msg(`Er staat een rood kruis op je kaart (M), in ${ZONES[zone].name}.`, '#ff8a6a');
  g.changed();
}
/** Zet het kruis op het eiland waar het hoort, ook als je een bewaard spel verdergaat of ergens anders aankomt. */
export function placeHunt(g) {
  const { p, world } = g;
  if (g.cross) g.cross.world.removeThing(g.cross);
  g.cross = p.hunt && landOf(p.hunt.zone) === world.land.id ? Object.assign(world.addCross(p.hunt.x, p.hunt.z), { world }) : null;
}
/** Graven: het kruis verdwijnt, een kist komt boven, en soms wordt die bewaakt. */
export function digUp(g) {
  const { p, world } = g, { x, z, zone } = p.hunt, y = world.terrain.height(x, z);
  p.hunt = null;
  placeHunt(g);
  g.sound('dig', { x, z });
  g.particles.burst(x, y + 0.2, z, { n: 40, color: ['#7a5434', '#5f4028', '#9a7048'], speed: 3, up: 4.5, size: 0.14, life: 1, gravity: 9 });
  const c = world.addTreasure(x, z, zone);
  g.after(0.7, () => {
    c.mesh.userData.open(true);
    g.sound('chest', c);
    chestLoot(g, c);
    g.particles.burst(x, y + 0.9, z, { n: 30, color: ['#ffe08a', '#ffcf3e', '#ffffff'], speed: 2.6, up: 3.4, size: 0.1, life: 1, glow: 2 });
    if (Math.random() < 0.4) g.ambush(c, 'De schat wordt bewaakt!', true);
  });
  g.after(25, () => world.removeThing(c));
  g.tally('dug');
  g.tally('chests');
  onEvent(g, 'chest');
  g.changed();
}
