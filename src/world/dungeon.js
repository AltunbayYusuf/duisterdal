// Kerkers: gangen en kamers op een raster, aangekleed per thema, met vallen, vaten, een sleutel en een bazenkamer,
// een kamer met een raadsel en een geheim kamertje achter een muur met barsten.
import * as THREE from 'three';
import { dungeonMap } from './dungeonmap.js';
import { Space } from './space.js';
import { Builder, rgb, shade, dispose, mesh } from '../gfx/build.js';
import { solid, foliage } from '../gfx/material.js';
import { T } from '../gfx/textures.js';
import { prop } from './props.js';
import { chestModel, portal, shrineOrb } from './objects.js';
import { RiddleRoom } from './riddleroom.js';
import { makeRiddle } from '../game/riddles.js';
import { TrickRoom } from '../game/tricks.js';
import { hash, mulberry, pick, rand, randInt } from '../core/util.js';
import { all } from '../isles/index.js';

export const TS = 1.5; // meter per tegel
export const THEMES = {
  cave: { wall: T.STONE, floor: T.DIRT, ceil: T.STONE, trim: '#5a4028', trimT: T.BARK, torch: '#ffa040', props: ['krat', 'ton', 'botten', 'mossteen', 'paddo', 'pot'], hazard: null, air: { stof: 1 } },
  nest: { wall: T.BARK, floor: T.MUD, ceil: T.BARK, trim: '#2f2838', trimT: T.BARK, torch: '#b98aff', props: ['gloeipaddo', 'botten', 'pot', 'gloeipaddo', 'stronk'], webs: true, hazard: 'gif', air: { spoor: 1 } },
  temple: { wall: T.MOSSY, floor: T.TILE, ceil: T.MOSSY, trim: '#7f8a68', trimT: T.MOSSY, torch: '#9be88a', props: ['pot', 'pot', 'gloeipaddo', 'mossteen', 'ton'], vines: true, hazard: 'gif', air: { spoor: 1 } },
  tomb: { wall: T.SANDSTONE, floor: T.TILE, ceil: T.SANDSTONE, trim: '#d8a858', trimT: T.SANDSTONE, torch: '#ffc860', props: ['pot', 'pot', 'botten', 'krat', 'pot'], coffins: true, hazard: null, air: { stof: 1 } },
  ice: { wall: T.BRICK, floor: T.ICE, ceil: T.BRICK, trim: '#c8ecff', trimT: T.ICE, torch: '#8fe0ff', props: ['ijskristal', 'ijsblok', 'pot', 'ijskristal', 'krat'], hazard: null, air: { sneeuw: 0.35 } },
  fire: { wall: T.BRICK, floor: T.TILE, ceil: T.BRICK, trim: '#3a2a28', trimT: T.STONE, torch: '#ff8a3e', props: ['gloedkristal', 'botten', 'ton', 'lavasteen', 'krat'], hazard: 'lava', air: { as: 1 } },
  shadow: { wall: T.BRICK, floor: T.TILE, ceil: T.BRICK, trim: '#5a4a8a', trimT: T.BRICK, torch: '#c56bff', props: ['kristal', 'pot', 'botten', 'kristal', 'krat'], carpet: true, hazard: 'leegte', air: { schaduw: 1 } },
  ...all('theme'),
};
const BREAK = new Set(['krat', 'ton', 'pot']);

const PX = 1 / 16; // één beeldpunt van een muur
/** Barsten in drie stappen, als beeldpunten [kolom, rij, stap, licht] van een muur van 24 bij 54. */
function crackPixels(rng) {
  const seen = new Map(), walk = (x, y, a, n, step) => { for (let i = 0; i < n; i++) { const c = Math.floor(x), r = Math.floor(y), k = r * 24 + c; if (c > 0 && c < 23 && r > 0 && r < 52 && !seen.has(k)) seen.set(k, [c, r, step, step < 1 && i > 2 && rng() < 0.16]); a += (rng() - 0.5) * 1.2; x += Math.cos(a); y += Math.sin(a) * 1.15; if (i === n >> 1 && rng() < 0.65) walk(x, y, a + (rng() < 0.5 ? 1 : -1) * rand(0.5, 1.1, rng), n * 0.55, step); } };
  const x = rand(9, 15, rng), y = rand(18, 27, rng);
  [[4, 20, 0], [4, 15, 1], [7, 22, 2]].forEach(([n, len, step]) => { for (let i = 0; i < n; i++) walk(x, y, ((i + rand(0.1, 0.9, rng)) / n) * 6.28, len, step); });
  return [...seen.values()];
}

export class Dungeon {
  /** def: { theme, wall, floor, light, name, levels, mobs, boss, bossLevel }, riddle: soort raadsel, rank: hoe moeilijk dat is, page: ligt er een bladzijde, trick: de list in de bazenkamer */
  constructor({ scene, lights, particles, def, seed, zone, length = 6, sides = 2, abyss = 0, bossKind = def.boss, riddle = null, rank = 0, secrets = 0, page = false, trick = null }) {
    Object.assign(this, { kind: 'dungeon', def, zone, abyss, bossKind, scene, particles, name: def.name, riddleKind: riddle, rank, page });
    this.theme = THEMES[def.theme];
    this.rng = mulberry(seed);
    this.map = dungeonMap(seed, length, sides, riddle ? 1 : 0, secrets);
    const m = this.map, s = m.rooms.find((r) => r.type === 'start');
    this.ox = s.x;
    this.oy = s.y;
    this.ceil = new Float32Array(m.w * m.h).fill(3.4);
    this.hazard = new Uint8Array(m.w * m.h);
    this.space = new Space((x, z) => (this.open(x, z) ? 0 : 50));
    this.group = new THREE.Group();
    this.interact = [];
    this.lights = [];
    this.fires = [];
    this.moving = [];
    this.breakables = [];
    this.traps = [];
    this.spawns = [];
    this.floorT = 0;
    this.furnish(trick);
    this.mesh();
    lights.statics = this.lights;
    scene.add(this.group);
  }

  X(tx) { return (tx - this.ox) * TS; }
  Z(ty) { return (ty - this.oy) * TS; }
  tile(x, z) { const i = Math.round(x / TS + this.ox), j = Math.round(z / TS + this.oy); return i < 0 || j < 0 || i >= this.map.w || j >= this.map.h ? -1 : j * this.map.w + i; }
  open(x, z) { const t = this.tile(x, z); return t >= 0 && this.map.open[t] === 1; }
  floor(x, z, y = 1e9) { return this.space.floorAt(x, z, y); }
  water() { return 0; }
  zoneAt() { return this.zone; }
  levelAt() { return this.level; }
  safe() { return false; }
  hot(x, z, y) { if (y > 0.3) return false; const t = this.tile(x, z); return t >= 0 && this.hazard[t] ? this.theme.hazard : false; }
  roomAt(x, z) { return this.map.rooms.find((r) => Math.abs(x - this.X(r.x)) <= (r.hw + 0.5) * TS && Math.abs(z - this.Z(r.y)) <= (r.hh + 0.5) * TS); }
  get level() { return this.def.levels[1]; }

  // ---------- Inrichting ----------
  furnish(trick) {
    const { map: m, def, rng, theme } = this, b = (this.deco = new Builder()), taken = new Set();
    const near = (r, k = 1) => [this.X(r.x) + (rng() - 0.5) * 2 * (r.hw - k) * TS, this.Z(r.y) + (rng() - 0.5) * 2 * (r.hh - k) * TS];
    const free = (x, z, pad = 1.4) => { for (const t of taken) { const [a, c] = t; if (Math.hypot(a - x, c - z) < pad) return false; } return this.open(x, z) && this.open(x + 0.7, z) && this.open(x - 0.7, z) && this.open(x, z + 0.7) && this.open(x, z - 0.7); };
    const corridor = (x, z) => { for (const r of m.rooms) if (r.from) { const [x0, x1] = [Math.min(r.x, r.from.x), Math.max(r.x, r.from.x)], [y0, y1] = [Math.min(r.y, r.from.y), Math.max(r.y, r.from.y)]; if (x > this.X(x0 - 2) && x < this.X(x1 + 2) && z > this.Z(y0 - 2) && z < this.Z(y1 + 2)) return true; } return false; };

    const fights = m.rooms.filter((r) => r.type === 'mobs');
    const keyRoom = fights.length > 1 ? fights[randInt(1, fights.length - 1, rng)] : fights[0];
    let id = 0;
    for (const r of m.rooms) {
      r.id = id++;
      const cx = this.X(r.x), cz = this.Z(r.y), hw = r.hw * TS, hh = r.hh * TS, h = { boss: 9.5, mobs: 5.4, raadsel: 5.4, geheim: 3.4 }[r.type] || 4.2, away = r.from ? [Math.sign(r.x - r.from.x), Math.sign(r.y - r.from.y)] : [0, -1];
      for (let y = r.y - r.hh; y <= r.y + r.hh; y++) for (let x = r.x - r.hw; x <= r.x + r.hw; x++) this.ceil[y * m.w + x] = h;

      // Fakkels aan de muren
      const n = { boss: 8, mobs: 4, raadsel: 0, geheim: 0 }[r.type] ?? 2;
      for (let i = 0; i < n; i++) {
        const side = i % 4, t = r.type === 'boss' ? (i < 4 ? -0.5 : 0.5) : rand(-0.6, 0.6, rng), horiz = side < 2, dir = side % 2 ? 1 : -1;
        const x = horiz ? cx + t * hw : cx + dir * (hw + TS / 2 - 0.12), z = horiz ? cz + dir * (hh + TS / 2 - 0.12) : cz + t * hh;
        const bx = horiz ? x : x + dir * 0.6, bz = horiz ? z + dir * 0.6 : z;
        if (this.open(bx, bz)) continue;
        this.torch(b, x, z, horiz ? 0 : dir, horiz ? dir : 0, r.type === 'boss' ? 3.2 : 2.2, r.type === 'boss');
      }

      if (r.type === 'mobs') {
        const count = randInt(3, 5, rng) + Math.round((r.hw + r.hh - 8) / 2), depth = fights.indexOf(r) / Math.max(1, fights.length - 1);
        for (let i = 0; i < count; i++) for (let t = 0; t < 12; t++) { const [x, z] = near(r); if (free(x, z, 1.1)) { this.spawns.push({ x, z, room: r.id, level: Math.round(def.levels[0] + (def.levels[1] - def.levels[0]) * depth), elite: rng() < 0.07 + (this.abyss ? 0.05 : 0) }); taken.add([x, z]); break; } }
        if (r === keyRoom) this.spawns.push({ x: cx, z: cz, room: r.id, level: def.levels[1], elite: true, key: true });
      }
      if (r.type === 'boss' && trick) { this.trick = new TrickRoom(this, r, trick, away); for (const o of this.trick.spots) taken.add([o.x, o.z]); }
      if (r.type === 'boss') this.boss = { x: cx, z: cz - (r.y < r.from.y ? 1 : -1) * hh * 0.4 * (r.x === r.from.x ? 1 : 0) + 0, room: r };
      if (r.type === 'treasure') {
        const shrineRoom = !this.shrine && !this.abyss;
        this.addChest(cx + away[0] * hw * 0.55, cz + away[1] * hh * 0.55, Math.atan2(-away[0], -away[1]), 'goud', r.id);
        taken.add([cx + away[0] * hw * 0.55, cz + away[1] * hh * 0.55]);
        if (shrineRoom && rng() < 0.8) { this.shrine = true; this.addShrine(cx - away[1] * hw * 0.5, cz + away[0] * hh * 0.5); taken.add([cx - away[1] * hw * 0.5, cz + away[0] * hh * 0.5]); }
      }
      if (r.type === 'raadsel') { this.riddle = new RiddleRoom(this, r, this.riddleKind, makeRiddle(this.riddleKind, this.rank, rng), away); continue; }
      if (r.type === 'geheim') { this.hide(r); continue; }

      // Rommel langs de kanten; vaten en potten kun je stukslaan.
      for (let i = 0, k = r.type === 'boss' ? 6 : r.type === 'start' ? 3 : randInt(4, 8, rng); i < k; i++) {
        const side = randInt(0, 3, rng), t = rand(-0.86, 0.86, rng), d = side % 2 ? 1 : -1, x = side < 2 ? cx + t * hw : cx + d * (hw - 0.1), z = side < 2 ? cz + d * (hh - 0.1) : cz + t * hh, type = pick(theme.props, rng);
        if (!this.open(x, z) || corridor(x, z) || [...taken].some(([a, c]) => Math.hypot(a - x, c - z) < 1.2)) continue;
        taken.add([x, z]);
        const v = randInt(0, 3, rng), s = rand(0.75, 1.05, rng);
        if (BREAK.has(type)) this.addBreakable(type, v, x, z, rng() * 6);
        else { b.add(prop(type, v), x, 0, z, randInt(0, 3, rng), s * 0.85); if (!['botten'].includes(type)) this.space.add({ x, z, r: 0.42, top: 1.4 }); if (type.includes('kristal') || type === 'gloeipaddo') this.lights.push({ x, y: 1.2, z, color: { ijskristal: '#8fe0ff', gloedkristal: '#ff8a3e', gloeipaddo: '#7affc8' }[type] || '#c56bff', power: 6, range: 7 }); }
      }
      if (theme.coffins && r.type === 'mobs') for (const k of [-1, 1]) { const x = cx + k * hw * 0.5, z = cz; if (free(x, z, 1.5)) { b.parts([[1.1, 0.8, 2.3, x, 0.4, z, '#d8a858', T.SANDSTONE], [1.2, 0.2, 2.4, x, 0.9, z, '#c98f50', T.SANDSTONE], [0.5, 0.14, 1.6, x, 1.04, z, '#2f6fb0', T.CLOTH], [0.4, 0.16, 0.4, x, 1.08, z - 0.6, '#ffd23e', T.METAL, { glow: 0.2 }]]); this.space.add({ x, z, hw: 0.6, hd: 1.2, top: 1 }); taken.add([x, z]); } }
      if (theme.webs) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (rng() < 0.7) b.cross(2.6, 2.6, cx + sx * hw, h - 2.7, cz + sz * hh, '#e8e8f8', T.WEB, 0);
      if (theme.webs && r.type !== 'start') for (let i = 0; i < 3; i++) { const [x, z] = near(r); if (free(x, z) && !corridor(x, z)) { b.parts([[0.7, 0.9, 0.7, x, 0.45, z, '#e8e4f0', T.FUR], [0.5, 0.36, 0.5, x, 1.05, z, '#e8e4f0', T.FUR]]); this.space.add({ x, z, r: 0.4, top: 1.2 }); taken.add([x, z]); } }
      if (theme.vines) for (let i = 0; i < 6; i++) { const [x, z] = near(r, 0); b.box([0.14, rand(0.8, 2.4, rng), 0.14, x, h - 0.9, z, '#5f8f3a', T.LEAVES, { leaf: true, sway: 0.4 }]); }
      if (theme.carpet && r.type === 'boss') b.box([4, 0.05, hh * 1.7, cx, 0.03, cz, '#ffffff', T.CARPET, { flat: true }]);
      if (r.type === 'boss') {
        // Pilaren en een troon
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + sx * hw * 0.62, z = cz + sz * hh * 0.62; b.parts([[1.5, h, 1.5, x, h / 2, z, shade(def.wall, 1.05), theme.wall], [2, 0.6, 2, x, 0.3, z, theme.trim, theme.trimT], [2, 0.5, 2, x, h - 0.3, z, theme.trim, theme.trimT]]); this.space.add({ x, z, hw: 1, hd: 1, top: h }); }
      }
      // Gevaarlijke plassen
      if (theme.hazard && r.type === 'mobs' && rng() < 0.75) {
        const px = r.x + randInt(-r.hw + 2, r.hw - 2, rng), py = r.y + randInt(-r.hh + 2, r.hh - 2, rng), R = rand(1.2, 2.2, rng);
        for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const k = (py + y) * m.w + px + x; if (Math.hypot(x, y) < R && m.open[k] && !corridor(this.X(px + x), this.Z(py + y))) this.hazard[k] = 1; }
      }
    }

    // Gangen: fakkels en stekelvallen
    for (const r of m.rooms) {
      if (!r.from || r.type === 'geheim') continue;
      const f = r.from, dx = Math.sign(r.x - f.x), dy = Math.sign(r.y - f.y), gap = 18 - (dx ? r.hw + f.hw : r.hh + f.hh), mx = dx ? f.x + dx * (f.hw + gap / 2) : f.x, my = dy ? f.y + dy * (f.hh + gap / 2) : f.y;
      const x = this.X(mx), z = this.Z(my), px = dy ? 1 : 0, pz = dx ? 1 : 0;
      if (gap > 3) for (const k of [-1, 1]) this.torch(b, x + px * k * (1.5 * TS - 0.12), z + pz * k * (1.5 * TS - 0.12), px * k, pz * k, 2);
      if (r.type === 'mobs' && f.type !== 'start' && gap >= 4 && rng() < 0.65) this.addTrap(x + dx * TS, z + dy * TS, dx !== 0);
      if (r.type === 'boss') this.addGate(this.X(r.x) - dx * (r.hw + 1) * TS, this.Z(r.y) - dy * (r.hh + 1) * TS, dx !== 0);
    }
    // Uitgang bij het begin
    const s = m.rooms[0].type === 'start' ? m.rooms[0] : m.rooms.find((r) => r.type === 'start'), next = m.rooms.find((r) => r.from === s) || s;
    const back = [Math.sign(s.x - next.x), Math.sign(s.y - next.y)], ex = this.X(s.x) + back[0] * (s.hw * TS), ez = this.Z(s.y) + back[1] * (s.hh * TS);
    this.start = { x: this.X(s.x) - back[0] * 0.4, z: this.Z(s.y) - back[1] * 0.4, yaw: Math.atan2(back[0], back[1]) };
    this.addPortal(ex, ez, Math.atan2(-back[0], -back[1]), this.abyss ? '#8a5aff' : '#7ac8ff', this.abyss ? 'Verlaat de Afgrond' : 'Terug naar buiten', 'leave');
  }

  torch(b, x, z, nx, nz, y, big) {
    const c = this.theme.torch, k = c === '#ffa040' || c === '#ffc860' || c === '#ff8a3e' ? 1 : 0.62; // koel licht oogt snel te fel
    b.parts([[0.14, 0.5, 0.14, x - nx * 0.12, y, z - nz * 0.12, '#4a3626', T.BARK, { r: [nz * -0.3, 0, nx * 0.3] }], [0.26, 0.14, 0.26, x - nx * 0.2, y + 0.26, z - nz * 0.2, '#3a3a42', T.METAL], [0.17, 0.24, 0.17, x - nx * 0.2, y + 0.44, z - nz * 0.2, c, T.PLAIN, { glow: 2.2 * k }], [0.09, 0.16, 0.09, x - nx * 0.2, y + 0.6, z - nz * 0.2, '#fff0c8', T.PLAIN, { glow: 2.4 * k }]]);
    const l = { x: x - nx * 0.5, y: y + 0.6, z: z - nz * 0.5, color: c, power: big ? 25 : 13, range: big ? 18 : 13, flicker: true };
    this.lights.push(l);
    this.fires.push(l);
  }

  /** Een geheim kamertje: spinnenwebben, goud, een kist en soms een bladzijde. Het licht gaat pas aan als de muur open is. */
  hide(r) {
    const { dx, dy } = r.door, { rng, deco: b } = this, cx = this.X(r.x), cz = this.Z(r.y), yaw = Math.atan2(-dx, -dy), at = (u, v) => [cx - u * dy + v * dx, cz + u * dx + v * dy], c = at(0, 2.1), stone = shade(this.def.wall, 1.1);
    this.addChest(c[0], c[1], yaw, 'geheim', `s${r.id}`, { rich: 2.4, hidden: r, label: 'Open de verborgen schatkist' });
    r.lamps = [this.lights.pop()];
    for (const [u, v, s] of [[1.7, 2.4, 1], [-1.8, 2.5, 0.8], [2.6, 1.3, 0.6], [-1.1, 3, 0.55]]) { const [x, z] = at(u, v); for (let i = 0; i < 9; i++) { const k = rand(0, 0.5, rng) * s, a = rng() * 6.28, h = (0.62 - k) * 0.5 * s; b.box([rand(0.16, 0.3, rng), h, rand(0.16, 0.3, rng), x + Math.cos(a) * k, h / 2, z + Math.sin(a) * k, i % 3 ? '#ffcf3e' : '#ffe08a', T.METAL, { r: [0, rng() * 3, 0], glow: 0.22 }]); } }
    for (const [u, v, type] of [[2.7, -0.7, 'pot'], [2.5, -1.6, 'pot'], [-2.7, -2.2, 'krat']]) this.addBreakable(type, randInt(0, 3, rng), ...at(u, v), rng() * 6);
    b.add(prop('botten', randInt(0, 3, rng)), at(1.5, 0.2)[0], 0, at(1.5, 0.2)[1], randInt(0, 3, rng), 0.7);
    for (const [u, v] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) b.cross(2.2, 2.2, at(u, v)[0], 1.25, at(u, v)[1], '#d8d8e8', T.WEB, 0);
    for (const [u, v] of [[-3.1, 3.1], [3.1, 3.1]]) { const [x, z] = at(u, v); b.parts([[0.5, 0.9, 0.5, x, 0.45, z, stone, this.theme.wall], [0.14, 0.34, 0.14, x, 1.06, z, '#f0e6d0', T.BONE], [0.08, 0.14, 0.08, x, 1.3, z, '#ffd88a', T.PLAIN, { glow: 2.4 }]]); this.space.add({ x, z, r: 0.34, top: 1 }); r.lamps.push({ x, y: 1.7, z, color: '#ffcf8a', power: 13, range: 9, flicker: true }); }
    if (!this.page) return;
    const [x, z] = at(-2, 0.4), g = new THREE.Group();
    g.add(mesh([[0.5, 0.12, 0.5, 0, 0.06, 0, '#4a3626', T.PLANK], [0.12, 1, 0.12, 0, 0.55, 0, '#5a4028', T.BARK], [0.78, 0.08, 0.6, 0, 1.12, 0, '#5a4028', T.PLANK, { r: [0.42, 0, 0] }]]), mesh([[0.5, 0.03, 0.42, 0, 1.19, 0.02, '#e8d8b0', T.CLOTH, { r: [0.42, 0, 0], glow: 0.08 }], ...[0, 1, 2, 3].map((i) => [0.36, 0.01, 0.025, 0, 1.24 - i * 0.034, -0.1 + i * 0.075, '#5a4a3a', T.PLAIN, { r: [0.42, 0, 0] }])]));
    g.position.set(x, 0, z);
    g.rotation.y = yaw + 0.5;
    this.group.add(g);
    this.space.add({ x, z, r: 0.32, top: 1.2 });
    r.lamps.push({ x, y: 1.9, z, color: '#fff0c8', power: 6, range: 5 });
    this.interact.push({ kind: 'blad', x, y: 0, z, r: 2.2, mesh: g, label: 'Lees de oude bladzijde' });
  }

  /** De muur ervoor lijkt gewoon, op een paar barsten na. (ax, az) tot (bx, bz) is de onderkant, met n naar de kamer toe. */
  addWall(r, look, ax, az, bx, bz, nx, nz) {
    const x = (ax + bx) / 2, z = (az + bz) / 2, { rng, def, theme } = this, g = new THREE.Group(), ex = (bx - ax) / TS, ez = (bz - az) / TS, px = [new Builder(), new Builder(), new Builder()], dark = rgb('#0c080e'), warm = rgb('#ffd88a'), UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const [c, y, step, light] of crackPixels(rng)) {
      const q = (i, j) => [ax + ex * (c + i) * PX + nx * 0.014, (y + j) * PX, az + ez * (c + i) * PX + nz * 0.014], b = px[step];
      b.quad(b.s, [q(0, 0), q(1, 0), q(1, 1), q(0, 1)], [nx, 0, nz], [light ? warm : dark], UV, T.PLAIN, light ? 1.5 : 0);
    }
    g.add(new THREE.Mesh(look.geometry(), solid), ...px.map((b) => new THREE.Mesh(b.geometry(), solid)));
    g.children[2].visible = g.children[3].visible = false;
    this.group.add(g);
    const stones = (n, d0, d1, size, wide) => Array.from({ length: n }, () => { const k = rand(-1, 1, rng) * wide, d = rand(d0, d1, rng), s = rand(0.5, 1, rng) * size; return [s, s * 0.75, s * 0.9, x + ex * k + nx * d, s * 0.3, z + ez * k + nz * d, shade(def.wall, rand(0.85, 1.25, rng)), theme.wall, { r: [rng(), rng() * 6, rng()], c: 0 }]; });
    this.deco.parts(stones(7, 0.08, 0.6, 0.2, 0.75)); // een beetje gruis verraadt de plek
    const rubble = mesh([...stones(9, -0.8, 1.4, 0.34, 0.85), ...[-1, 1].flatMap((k) => stones(5, -0.5, 0.3, 0.46, 0.1).map((p) => [p[0], p[1], p[2], p[3] + ex * k * 0.68, p[4], p[5] + ez * k * 0.68, ...p.slice(6)]))]);
    rubble.visible = false;
    this.group.add(rubble);
    const body = this.space.add({ x: x - nx * 0.25, z: z - nz * 0.25, hw: nx ? 0.25 : TS / 2 + 0.1, hd: nx ? TS / 2 + 0.1 : 0.25, top: 9 });
    this.breakables.push((r.wall = { type: 'muur', x, y: 0, z, nx, nz, r: 0.95, h: 3.4, hp: 3, room: r, mesh: g, body, rubble }));
  }
  /** Een klap tegen de muur: nog meer barsten, en na de derde stort hij in. Geeft terug of hij open is. */
  crack(w) {
    const wall = this.def.wall, far = --w.hp > 0;
    this.particles.burst(w.x + w.nx * 0.2, 1.4, w.z + w.nz * 0.2, { n: far ? 16 : 60, color: [shade(wall, 1.2), shade(wall, 0.8), '#b8b0a4'], speed: far ? 2 : 4.4, up: 2, size: far ? 0.13 : 0.24, life: 1, floor: 0.05, spread: far ? 0.4 : 0.9 });
    if (far) { w.mesh.children[4 - w.hp].visible = true; return false; }
    this.particles.burst(w.x, 1, w.z, { n: 26, color: ['#a8a098', '#c8c0b4'], speed: 1.4, up: 0.8, size: 0.34, life: 1.8, gravity: -0.3, spread: 1 });
    this.breakables.splice(this.breakables.indexOf(w), 1);
    this.group.remove(w.mesh);
    dispose(w.mesh);
    this.space.remove(w.body);
    w.rubble.visible = w.room.found = true;
    this.lights.push(...w.room.lamps);
    return true;
  }

  addChest(x, z, rot, look, id, extra = {}) {
    const g = chestModel(look);
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    this.group.add(g);
    this.space.add({ x, z, hw: 0.6, hd: 0.42, rot, top: 0.9 });
    this.lights.push({ x, y: 1.4, z, color: '#ffd86a', power: 7, range: 6 });
    const o = { kind: 'chest', id: `d${id}`, dungeon: true, big: look === 'baas', x, y: 0, z, r: 2.4, mesh: g, level: this.level, zone: this.zone, label: look === 'baas' ? 'Open de schat van de baas' : 'Open de schatkist', ...extra };
    this.interact.push(o);
    this.moving.push(g);
    return o;
  }

  addShrine(x, z) {
    const c = this.def.wall, g = shrineOrb();
    this.deco.parts([[1.6, 0.3, 1.6, x, 0.15, z, c, this.theme.wall], [0.8, 0.8, 0.8, x, 0.6, z, shade(c, 1.2), this.theme.wall]]);
    g.userData.y = 1.7;
    g.position.set(x, 1.7, z);
    this.group.add(g);
    this.moving.push(g);
    this.space.add({ x, z, r: 0.6, top: 1 });
    this.lights.push({ x, y: 1.8, z, color: '#8fe8ff', power: 14, range: 9 });
    this.interact.push({ kind: 'shrine', id: 'ds', x, y: 0, z, r: 2.6, mesh: g, label: 'Raak het altaar aan' });
  }

  addPortal(x, z, yaw, color, label, kind) {
    const m = portal(color, 2.3, 3);
    m.position.set(x, 1.6, z);
    m.rotation.y = yaw;
    this.group.add(m);
    this.lights.push({ x: x + Math.sin(yaw) * 0.8, y: 1.8, z: z + Math.cos(yaw) * 0.8, color, power: 18, range: 11 });
    const o = { kind, x, y: 0, z, r: 2.3, mesh: m, label };
    this.interact.push(o);
    return o;
  }

  addBreakable(type, v, x, z, rot) {
    const src = prop(type, v), g = new THREE.Mesh(src.cached ||= src.geometry(), solid);
    src.cached.userData.shared = true;
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    g.castShadow = g.receiveShadow = true;
    this.group.add(g);
    const c = this.space.add({ x, z, r: type === 'pot' ? 0.26 : 0.42, top: type === 'pot' ? 0.66 : 0.86 });
    this.breakables.push({ type, x, y: 0, z, r: type === 'pot' ? 0.35 : 0.5, h: 0.9, mesh: g, body: c });
  }
  smash(o) {
    const i = this.breakables.indexOf(o);
    if (i < 0) return false;
    this.breakables.splice(i, 1);
    this.group.remove(o.mesh);
    this.space.remove(o.body);
    this.particles.burst(o.x, 0.5, o.z, { n: 14, color: o.type === 'pot' ? ['#b8683a', '#8a4a28'] : ['#a8783e', '#7a5228', '#5a3a1c'], speed: 3, up: 2.6, size: 0.15, life: 0.8, floor: 0.05 });
    return true;
  }

  /** Stekels die om de paar tellen uit de vloer schieten. */
  addTrap(x, z, alongX) {
    const g = new THREE.Group(), p = [];
    for (let i = -4; i <= 4; i++) for (let j = -1; j <= 1; j++) { const a = i * 0.48, c = j * 0.44; p.push([0.1, 0.8, 0.1, alongX ? c : a, 0.4, alongX ? a : c, '#c8d0d8', T.METAL], [0.05, 0.2, 0.05, alongX ? c : a, 0.86, alongX ? a : c, '#f0f4f8', T.METAL]); }
    g.add(mesh(p));
    g.position.set(x, -1, z);
    this.group.add(g);
    this.deco.box([alongX ? 1.5 : 4.5, 0.04, alongX ? 4.5 : 1.5, x, 0.02, z, '#3a3638', T.TILE, { flat: true }]);
    this.traps.push({ x, z, hw: alongX ? 0.8 : 2.2, hd: alongX ? 2.2 : 0.8, mesh: g, t: this.rng() * 3, up: false });
  }

  /** Hek voor de bazenkamer: gaat open met de sleutel en valt dicht als het gevecht begint. */
  addGate(x, z, alongX) {
    const g = new THREE.Group(), p = [];
    for (let i = -4; i <= 4; i++) p.push([0.16, 3.4, 0.16, alongX ? 0 : i * 0.52, 1.7, alongX ? i * 0.52 : 0, '#4a4e58', T.METAL]);
    for (const y of [0.6, 1.8, 3]) p.push([alongX ? 0.2 : 4.6, 0.2, alongX ? 4.6 : 0.2, 0, y, 0, '#3a3e48', T.METAL]);
    p.push([0.5, 0.6, 0.5, 0, 1.6, 0, '#ffcf3e', T.METAL, { glow: 0.3 }]);
    g.add(mesh(p));
    g.position.set(x, 0, z);
    this.group.add(g);
    const c = { x, z, hw: alongX ? 0.3 : 2.4, hd: alongX ? 2.4 : 0.3, top: 4 };
    this.gate = { x, z, alongX, mesh: g, body: c, open: false, y: 0 };
    this.space.add(c);
    this.interact.push((this.gate.use = { kind: 'gate', x, y: 0, z, r: 3, label: 'Open het hek met de sleutel' }));
  }
  setGate(open) {
    const g = this.gate;
    if (g.open === open) return;
    g.open = open;
    if (open) this.space.remove(g.body); else this.space.add(g.body);
  }

  // ---------- Muren en vloeren ----------
  mesh() {
    const { map: m, def, theme } = this, b = this.deco, l = b.s, wallC = rgb(def.wall), floorC = rgb(def.floor), ceilC = wallC.map((v) => v * 0.5);
    const at = (i, j) => i >= 0 && j >= 0 && i < m.w && j < m.h && m.open[j * m.w + i];
    const tone = (c, i, j, s, k = 1) => { const f = (0.86 + hash(i, j, s) * 0.24) * k; return [c[0] * f, c[1] * f, c[2] * f]; };
    const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], hidden = m.rooms.filter((r) => r.type === 'geheim');
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
      if (!at(i, j)) continue;
      const k = j * m.w + i, x0 = this.X(i) - TS / 2, z0 = this.Z(j) - TS / 2, x1 = x0 + TS, z1 = z0 + TS, h = this.ceil[k];
      const N = !at(i, j - 1), S = !at(i, j + 1), W = !at(i - 1, j), E = !at(i + 1, j), ao = (a, c, d) => 1 - (a ? 0.28 : 0) - (c ? 0.28 : 0) - (!a && !c && d ? 0.2 : 0);
      const q = [ao(W, S, !at(i - 1, j + 1)), ao(E, S, !at(i + 1, j + 1)), ao(E, N, !at(i + 1, j - 1)), ao(W, N, !at(i - 1, j - 1))];
      const uv = [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]];
      const hz = this.hazard[k];
      if (hz) {
        const c = theme.hazard === 'lava' ? [1, 1, 1] : rgb(theme.hazard === 'gif' ? '#5aa82a' : '#7a3ac8');
        b.quad(l, [[x0, 0.03, z1], [x1, 0.03, z1], [x1, 0.03, z0], [x0, 0.03, z0]], [0, 1, 0], [c, c, c, c], uv, theme.hazard === 'lava' ? T.LAVA : T.CRYSTAL, theme.hazard === 'lava' ? 0 : 0.12);
        if ((i + j) % 2 === 0) this.lights.push({ x: x0 + 0.7, y: 0.6, z: z0 + 0.7, color: theme.hazard === 'lava' ? '#ff6a1f' : theme.hazard === 'gif' ? '#8fe84a' : '#b05cff', power: theme.hazard === 'lava' ? 5 : 3, range: 6 });
      } else {
        const c = tone(floorC, i, j, 7, 1.15);
        b.quad(l, [[x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]], [0, 1, 0], q.map((v) => mul(c, v)), uv, theme.floor);
      }
      const cc = tone(ceilC, i, j, 9);
      b.quad(l, [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], [0, -1, 0], [q[3], q[2], q[1], q[0]].map((v) => mul(cc, v)), [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], theme.ceil);
      const wall = (ax, az, bx, bz, nx, nz, y0, salt, own = null, h = this.ceil[k]) => {
        const l = (own || b).s, c = tone(wallC, i, j, salt), low = mul(c, 0.62), top = mul(c, 0.8), ua = nx ? az : ax, ub = nx ? bz : bx, mid = Math.min(y0 + 1.2, h);
        const f = nx + nz > 0 ? 1 : -1;
        b.quad(l, [[ax, y0, az], [bx, y0, bz], [bx, mid, bz], [ax, mid, az]], [nx, 0, nz], [low, low, c, c], [[ua * f, y0], [ub * f, y0], [ub * f, mid], [ua * f, mid]], theme.wall);
        if (h > mid) b.quad(l, [[ax, mid, az], [bx, mid, bz], [bx, h, bz], [ax, h, az]], [nx, 0, nz], [c, c, top, top], [[ua * f, mid], [ub * f, mid], [ub * f, h], [ua * f, h]], theme.wall);
        if (!y0 && !own && hash(i, j, salt + 40) < 0.3) { // steunpilaar tegen de muur
          const mx = (ax + bx) / 2 + nx * 0.14, mz = (az + bz) / 2 + nz * 0.14;
          b.parts([[nx ? 0.3 : 0.5, h, nx ? 0.5 : 0.3, mx, h / 2, mz, theme.trim, theme.trimT], [nx ? 0.44 : 0.7, 0.4, nx ? 0.7 : 0.44, mx, 0.2, mz, theme.trim, theme.trimT], [nx ? 0.44 : 0.7, 0.3, nx ? 0.7 : 0.44, mx, h - 0.15, mz, theme.trim, theme.trimT]]);
        }
      };
      const side = (closed, di, dj, ax, az, bx, bz, nx, nz, s) => {
        if (closed) return wall(ax, az, bx, bz, nx, nz, 0, s);
        const o = this.ceil[(j + dj) * m.w + i + di], r = hidden.find(({ door: d }) => d.x === i + di && d.y === j + dj && d.dx === di && d.dy === dj);
        if (o < h) wall(ax, az, bx, bz, nx, nz, o, s);
        if (r) { const look = new Builder(); wall(ax, az, bx, bz, nx, nz, 0, s, look, o); this.addWall(r, look, ax, az, bx, bz, nx, nz); }
      };
      side(N, 0, -1, x0, z0, x1, z0, 0, 1, 11);
      side(S, 0, 1, x1, z1, x0, z1, 0, -1, 12);
      side(W, -1, 0, x0, z1, x0, z0, 1, 0, 13);
      side(E, 1, 0, x1, z0, x1, z1, -1, 0, 14);
    }
    for (const [k, mat] of [['s', solid], ['f', foliage]]) { const g = b.geometry(k); if (g) this.group.add(new THREE.Mesh(g, mat)); }
    this.deco = null;
  }

  update(dt, t, cam) {
    for (const m of this.moving) m.userData.tick?.(dt, t, 1);
    if (this.gate) { const g = this.gate; g.y += ((g.open ? 3.6 : 0) - g.y) * Math.min(1, dt * 3.5); g.mesh.position.y = g.y; }
    for (const s of this.traps) {
      const was = s.t % 3.2;
      s.t += dt;
      const p = s.t % 3.2, up = p > 2.2;
      s.warn = p > 1.7 && !up;
      s.hit = up && was <= 2.2;
      s.mesh.position.y = up ? Math.min(0, -1 + (p - 2.2) * 14) - Math.max(0, (p - 2.9) * 3.4) : s.warn ? -0.86 + Math.sin(s.t * 60) * 0.02 : -1;
    }
    this.fireT = (this.fireT || 0) - dt;
    if (this.fireT > 0) return;
    this.fireT = 0.08;
    for (const f of this.fires) if (Math.abs(f.x - cam.x) + Math.abs(f.z - cam.z) < 22) this.particles.burst(f.x, f.y - 0.1, f.z, { n: 1, color: [f.color, '#fff0c8'], speed: 0.3, up: 1, size: 0.07, life: 0.5, gravity: -1.2, glow: 2, spread: 0.05 });
  }

  remove() {
    this.scene.remove(this.group);
    dispose(this.group);
    this.group.traverse((o) => { if (o.userData.own) o.material.dispose(); });
  }
}
