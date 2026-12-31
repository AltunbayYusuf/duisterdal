// Buit op de grond: goud, drankjes, vlees, essentie en gear.
import * as THREE from 'three';
import * as R from './rules.js';
import { RARITIES, RARITY_ORDER, SET_COLOR } from '../data/items.js';
import { PETS } from '../data/quests.js';
import { HARD } from '../data/hard.js';
import { mesh, sharedGeo } from '../gfx/build.js';
import { itemParts } from '../gfx/gear.js';
import { solid } from '../gfx/material.js';
import { T } from '../gfx/textures.js';
import { spoilParts } from '../gfx/spoils.js';
import { DROPS, SPOILS, TREASURES, TROPHY, spoilValue } from '../data/spoils.js';
import { WORLD, ZONES } from '../data/zones.js';
import { WATER } from '../world/terrain.js';
import { pick, rand, randInt, weighted } from '../core/util.js';

const COIN = [[0.22, 0.22, 0.05, 0, 0, 0, '#ffcf3e', T.METAL, { glow: 0.5 }], [0.1, 0.12, 0.07, 0, 0, 0, '#ffe98a', T.METAL, { glow: 0.5 }]];
const FLASK = (c) => [[0.2, 0.2, 0.2, 0, 0, 0, c, T.CRYSTAL, { glow: 0.7 }], [0.1, 0.1, 0.1, 0, 0.14, 0, '#d8e8f0', T.ICE], [0.12, 0.05, 0.12, 0, 0.21, 0, '#8a5a30', T.BARK]];
const MEAT = [[0.32, 0.2, 0.2, 0, 0, 0, '#a8482e', T.FUR], [0.2, 0.07, 0.07, 0.22, 0, 0, '#f0e6d0', T.BONE], [0.08, 0.12, 0.1, 0.32, 0, 0, '#f0e6d0', T.BONE]];
const ESSENCE = [[0.18, 0.26, 0.18, 0, 0, 0, '#7affe0', T.CRYSTAL, { r: [0.4, 0.6, 0.2], glow: 1 }]];
const KEY = [[0.3, 0.3, 0.08, 0, 0.2, 0, '#ffcf3e', T.METAL, { glow: 0.8 }], [0.08, 0.5, 0.08, 0, -0.15, 0, '#ffcf3e', T.METAL, { glow: 0.8 }], [0.18, 0.07, 0.08, 0.1, -0.34, 0, '#ffcf3e', T.METAL, { glow: 0.8 }], [0.14, 0.07, 0.08, 0.08, -0.22, 0, '#ffcf3e', T.METAL, { glow: 0.8 }]];
const PARTS = { gold: COIN, hp: FLASK('#ff3a4a'), mana: FLASK('#4f7aff'), meat: MEAT, essence: ESSENCE, key: KEY };

export const itemColor = (i) => (i.set ? SET_COLOR : RARITIES[i.rarity].color);

/** Laat iets op de grond vallen: { type: gold|hp|mana|meat|essence|key|spoil|item, n, item, id }. */
export function drop(g, x, y, z, o) {
  if (g.dungeon?.deep(x, z)) { const q = g.dungeon.shore(x, z); x = q.x; y = Math.max(y, q.y + 0.4); z = q.z; } // niets verdwijnt in een afgrond
  if (!g.dungeon && g.world.land.float && !(g.world.floor(x, z, y + 3) > WATER)) ({ x, y, z } = g.me.perch || g.me); // en ook niet in de wolken
  const grp = new THREE.Group(), m = o.type === 'item' ? mesh(itemParts(o.item), false) : new THREE.Mesh(sharedGeo(PARTS[o.type] || spoilParts(o.id)), solid);
  if (o.type === 'item') m.scale.setScalar(o.item.slot === 'weapon' ? 0.62 : 0.55);
  if (o.type === 'gold') m.scale.setScalar(o.n > 40 ? 1.5 : 1);
  if (o.type === 'spoil') m.scale.setScalar(0.46);
  grp.add(m);
  const a = Math.random() * 6.28, s = o.still ? 0 : rand(1, 2.6);
  const e = { ...o, x, y: y + 0.2, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: o.still ? 0 : rand(3, 5), t: 0, mesh: grp, spin: m, r: 0.2, h: 0.4, okX: x, okZ: z };
  if (o.type === 'item' || o.type === 'spoil') {
    const spoil = o.type === 'spoil', what = o.item || { rarity: SPOILS[o.id].rare }, c = itemColor(what), rank = RARITY_ORDER.indexOf(what.rarity);
    if (rank > (spoil ? 1 : 0) || what.set) { e.beam = g.fx.pillar(c, (spoil ? 0.4 : 1.2) + rank * 0.9 + (what.set ? 1 : 0), 0.08 + rank * 0.02); grp.add(e.beam); e.beam.visible = false; }
    if (rank >= 3 || what.set) e.light = g.lights.add({ x, y: y + 1, z, color: c, power: 6 + rank * 3, range: 8 });
    if (rank >= 4) g.after(0.3, () => g.sound('legend'));
  }
  grp.position.set(x, y, z);
  g.stage.scene.add(grp);
  g.drops.push(e);
  return e;
}

export function removeDrop(g, e) {
  const i = g.drops.indexOf(e);
  if (i >= 0) g.drops.splice(i, 1);
  g.stage.scene.remove(e.mesh);
  if (e.type === 'item') e.spin.geometry.dispose();
  if (e.light) g.lights.remove(e.light);
}

/** Beweegt buit, laat haar naar de speler vliegen en raapt op. */
export function updateDrops(g, dt) {
  const { me, d } = g, pull = d.powers.has('magnet') ? 11 : 0;
  for (let i = g.drops.length - 1; i >= 0; i--) {
    const e = g.drops[i], dx = me.x - e.x, dz = me.z - e.z, dy = me.y + 0.8 - e.y, D = Math.hypot(dx, dz);
    e.t += dt;
    const small = e.type !== 'item', reach = Math.max(pull, small ? 4.2 : 1.9), full = e.type === 'item' && R.bagFull(g.p);
    if (e.t > 0.55 && D < reach && Math.abs(dy) < 4 && !me.dead && !full) {
      const s = 9 + e.t * 2;
      e.x += (dx / (D || 1)) * s * dt; e.z += (dz / (D || 1)) * s * dt; e.y += dy * Math.min(1, dt * 7);
      if (D < 0.7) { if (g.pickup(e) !== false) { removeDrop(g, e); continue; } }
    } else {
      if (full && D < 2 && !(g.fullMsg > g.t)) { g.fullMsg = g.t + 4; g.ui.msg('Je tas is vol. Verkoop iets in een winkel of breek het af bij de smid.', '#ff9a6a'); }
      let f = g.area.floor(e.x, e.z, e.y + 0.4) + 0.34;
      if (f > e.y + 1.5 || (f < WATER - 1 && !g.dungeon && g.world.land.float)) { e.x = e.okX; e.z = e.okZ; e.vx = e.vz = 0; f = g.area.floor(e.x, e.z, e.y + 0.4) + 0.34; } else { e.okX = e.x; e.okZ = e.z; } // onderweg in een muur blijven steken: terug naar de laatste vrije plek
      e.vy -= 14 * dt;
      if (e.vx || e.vz) { g.area.space.move(e, e.vx * dt, e.vz * dt, 0.3); e.vx *= 1 - dt * 2.4; e.vz *= 1 - dt * 2.4; }
      e.y += e.vy * dt;
      if (e.y < f) { e.y = f; e.vy = e.vy < -3 ? -e.vy * 0.4 : 0; if (!e.vy) e.vx = e.vz = 0; }
    }
    if (e.beam) { e.beam.visible = e.t > 0.5; e.beam.position.y = -0.3; }
    if (e.light) { e.light.x = e.x; e.light.y = e.y + 0.8; e.light.z = e.z; }
    e.mesh.position.set(e.x, e.y + Math.sin(e.t * 2.4) * 0.05, e.z);
    e.spin.rotation.y = e.t * 2;
    if (e.t > (e.type === 'item' ? 420 : 120)) removeDrop(g, e);
  }
}

const tier = (own) => ZONES[SPOILS[own[0]].zone].levels;
/** Wat een soort vijand laat vallen. In de Afgrond is die soms veel zwakker dan in zijn eigen gebied; dan is de buit dat ook. */
export function spoilsOf(kind, level) {
  const own = DROPS[kind];
  if (!own || level >= tier(own)[0] - 2) return own;
  return DROPS[pick(Object.keys(ZONES[WORLD.filter((z) => ZONES[z].levels[0] <= Math.max(1, level)).at(-1)].mobs))];
}
/** Buit van het beest zelf: meestal een gewoon stuk, soms een zeldzaam, en van reuzen en bazen een trofee. */
function dropSpoils(g, m, at, luck) {
  const own = spoilsOf(m.kind, m.level), lucky = 1 + luck / 160, put = (id, n = 1) => id && drop(g, ...at, { type: 'spoil', id, n });
  if (m.boss) {
    put(TROPHY[m.giant || m.kind], m.giant ? 1 : 1 + g.hard);
    const near = Object.keys(m.giant ? ZONES[m.zone].mobs : ZONES[m.zone].dungeon.mobs);
    for (let i = 0; i < 2; i++) put(spoilsOf(pick(near), m.level)?.[i ? 1 : 0], i ? 1 : 3);
    return;
  }
  if (!own) return;
  if (m.elite) put(own[0], randInt(2, 3)); else if (Math.random() < 0.62) put(own[0]);
  if (Math.random() < (m.elite ? 0.4 : SPOILS[own[1]].rare === 'episch' ? 0.05 : 0.08) * lucky) put(own[1]);
  // Een zwakke soort op een hoog level heeft wel eens iets beters op zak
  if (m.level > tier(own)[1] + 6 && Math.random() < 0.14) put(treasure(m.level * 5, luck));
}
/** Een schat die ongeveer `gold` waard is, met af en toe een uitschieter. */
export function treasure(gold, luck = 0, rng = Math.random) {
  const more = 1 + luck / 120, goal = gold * Number(weighted({ 0.8: 60, 1.8: 27 * more, 4: 10 * more, 10: 2.4 * more, 40: 0.35 * more }, rng));
  return TREASURES.filter((id) => spoilValue(id) <= goal).at(-1) || TREASURES[0];
}

/** Kans op betere buit: van je gear, en van hoe zwaar deze kerker is. */
export const dungeonLuck = (g, zone, hard = 0) => g.d.magic + (g.abyss ? g.abyss * 4 : zone ? R.tierLuck(zone) : 0) + (HARD[hard].luck || 0);
/** Uit welke tabel het zoveelste stuk van een eindbaas komt: op Heldhaftig en Mythisch is het eerste stuk het beste. */
export const bossTable = (hard, i = 0) => (i === 0 && HARD[hard].loot) || 'boss';

/** Wat een verslagen vijand laat vallen. */
export function dropLoot(g, m) {
  const { p, d } = g, H = HARD[g.hard], luck = dungeonLuck(g, g.dungeon ? m.zone : null, g.hard), at = [m.x, m.y + 0.5, m.z], ctx = { cls: p.cls, luck, zone: m.zone, hard: g.hard };
  const item = (table, lvl, c = ctx) => drop(g, ...at, { type: 'item', item: R.lootItem(table, R.lootLevel(p, lvl + (H.ilvl || 0)), c) });
  dropSpoils(g, m, at, luck);
  if (m.boss) {
    for (let i = 0, n = m.giant ? 1 : 2 + (g.hard > 1) + (m.kind === 'schaduwkoning'); i < n; i++) item(bossTable(g.hard, i), m.level, { ...ctx, boss: true });
    for (let i = 0; i < 4; i++) drop(g, ...at, { type: i % 2 ? 'mana' : 'hp', n: 1 });
    drop(g, ...at, { type: 'essence', n: Math.round((5 + m.level * 0.7) * (1 + g.hard * 0.7)) });
    const pet = Object.keys(PETS).find((k) => PETS[k].from === m.zone);
    if (!m.giant && pet && !p.pets.includes(pet) && (Math.random() < 0.3 || (p.kills[m.kind] || 0) >= 3)) g.gainPet(pet);
    return;
  }
  if (m.kind === 'schatgoblin') { for (let i = 0; i < 3; i++) drop(g, ...at, { type: 'spoil', id: treasure(20 + m.level * 9, luck), n: 1 }); item('elite', m.level + 1); for (let i = 0; i < 8; i++) g.gold(...at, Math.round(m.gold / 5)); drop(g, ...at, { type: 'essence', n: 4 + Math.round(m.level / 3) }); return; }
  if (m.elite) { if (Math.random() < 0.4) item('elite', m.level + 1); if (Math.random() < 0.6) drop(g, ...at, { type: 'essence', n: 2 + Math.round(m.level / 6) }); }
  else if (Math.random() < 0.05 * (1 + luck / 400)) item('mob', m.level);
  if (Math.random() < 0.09) drop(g, ...at, { type: 'hp', n: 1 });
  if (Math.random() < 0.06) drop(g, ...at, { type: 'mana', n: 1 });
  if (Math.random() < 0.05) drop(g, ...at, { type: 'essence', n: 1 + Math.round(m.level / 9) });
}

/** Inhoud van een schatkist. rich = hoeveel keer zoveel waard als een gewone. */
export function chestLoot(g, c) {
  const { p, d } = g, k = c.big ? 2 : c.rich || 1, hard = c.dungeon ? g.hard : 0, H = HARD[hard], ctx = { cls: p.cls, luck: dungeonLuck(g, c.dungeon ? c.zone : null, hard) + (c.rich ? 25 : 0), zone: c.zone, boss: c.big, hard }, lvl = R.lootLevel(p, c.level + (H.ilvl || 0)), y = c.y + 0.9;
  const n = c.big && !(g.abyss % 5) ? 2 : c.big || c.rich || d.powers.has('m_neus') || Math.random() < 0.65 ? 1 : 0; // in de Afgrond ligt de volle schat alleen bij een eindbaas
  for (let i = 0; i < n; i++) g.after(i * 0.16, () => drop(g, c.x, y, c.z, { type: 'item', item: R.lootItem(c.big ? bossTable(hard, i) : c.rich ? 'elite' : 'chest', lvl, ctx) }));
  const gold = Math.round((14 + lvl * 7) * (c.big ? 3 : k) * (1 + d.gold / 100));
  for (let i = 0; i < 6; i++) g.after(i * 0.07, () => g.gold(c.x, y, c.z, Math.ceil(gold / 6)));
  // Schatten om te verkopen, en soms wat de vijanden hier in de buurt verstopt hebben
  for (let i = 0; i < (k > 1 ? 2 : 1); i++) g.after(0.1 + i * 0.2, () => drop(g, c.x, y, c.z, { type: 'spoil', id: treasure((14 + lvl * 7) * k, ctx.luck), n: 1 }));
  const local = spoilsOf(pick(Object.keys(c.dungeon ? ZONES[c.zone].dungeon.mobs : ZONES[c.zone].mobs)), c.level);
  if (local && c.level <= p.level + 5 && Math.random() < (c.big ? 1 : 0.5)) { const rare = Math.random() < (c.big ? 0.4 : 0.15); drop(g, c.x, y, c.z, { type: 'spoil', id: local[+rare], n: rare ? 1 : randInt(2, 3) }); }
  drop(g, c.x, y, c.z, { type: Math.random() < 0.6 ? 'hp' : 'mana', n: 1 });
  if (c.big || Math.random() < 0.5) drop(g, c.x, y, c.z, { type: 'essence', n: (c.big ? 6 : 1) + Math.round(lvl / 5) });
}
