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
import { rand } from '../core/util.js';

const COIN = [[0.22, 0.22, 0.05, 0, 0, 0, '#ffcf3e', T.METAL, { glow: 0.5 }], [0.1, 0.12, 0.07, 0, 0, 0, '#ffe98a', T.METAL, { glow: 0.5 }]];
const FLASK = (c) => [[0.2, 0.2, 0.2, 0, 0, 0, c, T.CRYSTAL, { glow: 0.7 }], [0.1, 0.1, 0.1, 0, 0.14, 0, '#d8e8f0', T.ICE], [0.12, 0.05, 0.12, 0, 0.21, 0, '#8a5a30', T.BARK]];
const MEAT = [[0.32, 0.2, 0.2, 0, 0, 0, '#a8482e', T.FUR], [0.2, 0.07, 0.07, 0.22, 0, 0, '#f0e6d0', T.BONE], [0.08, 0.12, 0.1, 0.32, 0, 0, '#f0e6d0', T.BONE]];
const ESSENCE = [[0.18, 0.26, 0.18, 0, 0, 0, '#7affe0', T.CRYSTAL, { r: [0.4, 0.6, 0.2], glow: 1 }]];
const KEY = [[0.3, 0.3, 0.08, 0, 0.2, 0, '#ffcf3e', T.METAL, { glow: 0.8 }], [0.08, 0.5, 0.08, 0, -0.15, 0, '#ffcf3e', T.METAL, { glow: 0.8 }], [0.18, 0.07, 0.08, 0.1, -0.34, 0, '#ffcf3e', T.METAL, { glow: 0.8 }], [0.14, 0.07, 0.08, 0.08, -0.22, 0, '#ffcf3e', T.METAL, { glow: 0.8 }]];
const PARTS = { gold: COIN, hp: FLASK('#ff3a4a'), mana: FLASK('#4f7aff'), meat: MEAT, essence: ESSENCE, key: KEY };

export const itemColor = (i) => (i.set ? SET_COLOR : RARITIES[i.rarity].color);

/** Laat iets op de grond vallen: { type: gold|hp|mana|meat|essence|key|item, n, item }. */
export function drop(g, x, y, z, o) {
  const grp = new THREE.Group(), m = o.type === 'item' ? mesh(itemParts(o.item), false) : new THREE.Mesh(sharedGeo(PARTS[o.type]), solid);
  if (o.type === 'item') m.scale.setScalar(o.item.slot === 'weapon' ? 0.62 : 0.55);
  if (o.type === 'gold') m.scale.setScalar(o.n > 40 ? 1.5 : 1);
  grp.add(m);
  const a = Math.random() * 6.28, s = o.still ? 0 : rand(1, 2.6);
  const e = { ...o, x, y: y + 0.2, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: o.still ? 0 : rand(3, 5), t: 0, mesh: grp, spin: m, r: 0.2, h: 0.4, okX: x, okZ: z };
  if (o.type === 'item') {
    const c = itemColor(o.item), rank = RARITY_ORDER.indexOf(o.item.rarity);
    if (rank > 0 || o.item.set) { e.beam = g.fx.pillar(c, 1.2 + rank * 0.9 + (o.item.set ? 1 : 0), 0.08 + rank * 0.02); grp.add(e.beam); e.beam.visible = false; }
    if (rank >= 3 || o.item.set) e.light = g.lights.add({ x, y: y + 1, z, color: c, power: 6 + rank * 3, range: 8 });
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
    const small = e.type !== 'item', reach = Math.max(pull, small ? 4.2 : 1.9), full = e.type === 'item' && g.p.bag.length >= R.BAG_SIZE;
    if (e.t > 0.55 && D < reach && Math.abs(dy) < 4 && !me.dead && !full) {
      const s = 9 + e.t * 2;
      e.x += (dx / (D || 1)) * s * dt; e.z += (dz / (D || 1)) * s * dt; e.y += dy * Math.min(1, dt * 7);
      if (D < 0.7) { if (g.pickup(e) !== false) { removeDrop(g, e); continue; } }
    } else {
      if (full && D < 2 && !(g.fullMsg > g.t)) { g.fullMsg = g.t + 4; g.ui.msg('Je tas is vol. Verkoop iets of breek het af bij de smid.', '#ff9a6a'); }
      let f = g.area.floor(e.x, e.z, e.y + 0.4) + 0.34;
      if (f > e.y + 1.5) { e.x = e.okX; e.z = e.okZ; e.vx = e.vz = 0; f = g.area.floor(e.x, e.z, e.y + 0.4) + 0.34; } else { e.okX = e.x; e.okZ = e.z; } // onderweg in een muur blijven steken: terug naar de laatste vrije plek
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

/** Wat een verslagen vijand laat vallen. */
export function dropLoot(g, m) {
  const { p, d } = g, H = HARD[g.hard], luck = d.magic + (g.abyss ? g.abyss * 4 : 0) + (H.luck || 0), at = [m.x, m.y + 0.5, m.z], ctx = { cls: p.cls, luck, zone: m.zone, hard: g.hard };
  const item = (table, lvl, c = ctx) => drop(g, ...at, { type: 'item', item: R.lootItem(table, Math.min(lvl, p.level + 3) + (H.ilvl || 0), c) });
  if (m.boss) {
    const table = m.giant ? 'elite' : m.kind === 'schaduwkoning' ? 'final' : 'boss';
    for (let i = 0; i < (m.giant ? 2 : 3); i++) item(table === 'elite' ? (i ? 'elite' : 'boss') : i === 0 && H.loot ? H.loot : table, m.level, { ...ctx, boss: true });
    for (let i = 0; i < 4; i++) drop(g, ...at, { type: i % 2 ? 'mana' : 'hp', n: 1 });
    drop(g, ...at, { type: 'essence', n: Math.round((5 + m.level * 0.7) * (1 + g.hard * 0.7)) });
    const pet = Object.keys(PETS).find((k) => PETS[k].from === m.zone);
    if (!m.giant && pet && !p.pets.includes(pet) && (Math.random() < 0.3 || (p.kills[m.kind] || 0) >= 3)) g.gainPet(pet);
    return;
  }
  if (m.kind === 'schatgoblin') { for (let i = 0; i < 2; i++) item('elite', m.level + 1); for (let i = 0; i < 8; i++) g.gold(...at, Math.round(m.gold / 5)); drop(g, ...at, { type: 'essence', n: 4 + Math.round(m.level / 3) }); return; }
  if (m.elite) { item('elite', m.level + 1); if (Math.random() < 0.6) drop(g, ...at, { type: 'essence', n: 2 + Math.round(m.level / 6) }); }
  else if (Math.random() < 0.13 * (1 + luck / 260)) item('mob', m.level);
  if (Math.random() < 0.09) drop(g, ...at, { type: 'hp', n: 1 });
  if (Math.random() < 0.06) drop(g, ...at, { type: 'mana', n: 1 });
  if (Math.random() < 0.05) drop(g, ...at, { type: 'essence', n: 1 + Math.round(m.level / 9) });
}

/** Inhoud van een schatkist. */
export function chestLoot(g, c) {
  const { p, d } = g, H = HARD[c.dungeon ? g.hard : 0], ctx = { cls: p.cls, luck: d.magic + (c.big ? 40 : 0) + (g.abyss ? g.abyss * 4 : 0) + (H.luck || 0), zone: c.zone, boss: c.big, hard: c.dungeon ? g.hard : 0 }, lvl = Math.min(c.level, p.level + 3) + (H.ilvl || 0), y = c.y + 0.9;
  const n = c.big ? 3 : Math.random() < 0.35 ? 2 : 1;
  for (let i = 0; i < n; i++) g.after(i * 0.16, () => drop(g, c.x, y, c.z, { type: 'item', item: R.lootItem(c.big ? (i === 0 && H.loot) || 'boss' : 'chest', lvl, ctx) }));
  const gold = Math.round((14 + lvl * 7) * (c.big ? 3 : 1) * (1 + d.gold / 100));
  for (let i = 0; i < 6; i++) g.after(i * 0.07, () => g.gold(c.x, y, c.z, Math.ceil(gold / 6)));
  drop(g, c.x, y, c.z, { type: Math.random() < 0.6 ? 'hp' : 'mana', n: 1 });
  if (c.big || Math.random() < 0.5) drop(g, c.x, y, c.z, { type: 'essence', n: (c.big ? 6 : 1) + Math.round(lvl / 5) });
}
