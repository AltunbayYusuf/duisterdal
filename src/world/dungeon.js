// Kerkers: een plattegrond met verdiepingen wordt hier een plek om doorheen te lopen, met vijanden, vallen, vaten,
// een sleutel, een kamer met een raadsel, een geheim kamertje achter een muur met barsten en een bazenkamer.
import * as THREE from 'three';
import { DEEP, FLOOR, Paths, STAIR, TS, dungeonMap } from './dungeonmap.js';
import { Space } from './space.js';
import { Blocks, DOWN, Mason, SIDES } from './masonry.js';
import { THEMES } from './themes.js';
import { bakeLight } from './lightmap.js';
import { dressHall, dressRoom, dressWalls } from './dress.js';
import { Builder, rgb, shade, dispose, mesh } from '../gfx/build.js';
import { foliageLit, solid, stoneLit } from '../gfx/material.js';
import { T } from '../gfx/textures.js';
import { prop } from './props.js';
import { chestModel, portal, shrineOrb } from './objects.js';
import { RiddleRoom } from './riddleroom.js';
import { makeRiddle } from '../game/riddles.js';
import { TrickRoom } from '../game/tricks.js';
import { hash, mulberry, pick, rand, randInt, shuffle } from '../core/util.js';

export { THEMES, TS };
const BREAK = new Set(['krat', 'ton', 'pot', 'vaas']), FRAGILE = { pot: ['#b8683a', '#8a4a28'], vaas: ['#f6f0f8', '#f0b0d0', '#e8bf6a'] }, GLOW = { ijskristal: '#8fe0ff', gloedkristal: '#ff8a3e', gloeipaddo: '#7affc8', kristal: '#c56bff' };

const PX = 1 / 16; // één beeldpunt van een muur
/** Barsten in drie stappen, als beeldpunten [kolom, rij, stap, licht] van een muur van 24 bij 44. */
function crackPixels(rng) {
  const seen = new Map(), walk = (x, y, a, n, step) => { for (let i = 0; i < n; i++) { const c = Math.floor(x), r = Math.floor(y), k = r * 24 + c; if (c > 0 && c < 23 && r > 0 && r < 43 && !seen.has(k)) seen.set(k, [c, r, step, step < 1 && i > 2 && rng() < 0.16]); a += (rng() - 0.5) * 1.2; x += Math.cos(a); y += Math.sin(a) * 1.15; if (i === n >> 1 && rng() < 0.65) walk(x, y, a + (rng() < 0.5 ? 1 : -1) * rand(0.5, 1.1, rng), n * 0.55, step); } };
  const x = rand(9, 15, rng), y = rand(17, 25, rng);
  [[4, 20, 0], [4, 15, 1], [7, 22, 2]].forEach(([n, len, step]) => { for (let i = 0; i < n; i++) walk(x, y, ((i + rand(0.1, 0.9, rng)) / n) * 6.28, len, step); });
  return [...seen.values()];
}

export class Dungeon {
  /** def: { theme, wall, floor, light, name, levels, mobs, boss, bossLevel }, riddle: soort raadsel, rank: hoe moeilijk dat is, page: ligt er een bladzijde, trick: de list in de bazenkamer, dark: hoe fel de lampen branden */
  constructor({ scene, lights, particles, def, seed, zone, length = 6, sides = 2, abyss = 0, bossKind = def.boss, riddle = null, rank = 0, secrets = 0, page = false, trick = null, dark = 1 }) {
    const theme = THEMES[def.theme];
    Object.assign(this, { kind: 'dungeon', def, zone, abyss, bossKind, scene, particles, name: def.name, riddleKind: riddle, rank, page, theme, dark });
    this.rng = mulberry(seed);
    const m = (this.map = dungeonMap(seed, { length, sides, puzzles: riddle ? 1 : 0, secrets, floors: abyss ? 2 : 3, up: !!theme.up && !abyss, rough: theme.rough, plans: theme.plans })), s = m.rooms[0];
    this.ox = s.x;
    this.oy = s.y;
    this.shift = abyss ? abyss % 2 : 0; // de Afgrond laat telkens twee van de drie verdiepingen van een kerker zien
    this.down = DOWN[theme.deep] || 6;
    this.hazard = new Uint8Array(m.w * m.h);
    this.used = new Uint8Array(m.w * m.h);
    this.plain = new Set(); // stukken muur waar iets hangt: tegel x 4 + kant
    this.bare = new Set(); // en waar geen halfzuil mag komen
    this.secrets = new Map(m.rooms.filter((r) => r.door).map((r) => [r.door.y * m.w + r.door.x, r]));
    this.space = new Space((x, z) => this.ground(x, z));
    this.space.firm = (x, z) => (this.open(x, z) ? this.ground(x, z) : 50);
    this.space.roof = (x, z) => this.roof(x, z);
    this.paths = new Paths(m, Object.assign((t) => this.X(t), { at: (x) => Math.round(x / TS + this.ox) }), Object.assign((t) => this.Z(t), { at: (z) => Math.round(z / TS + this.oy) }));
    this.group = new THREE.Group();
    this.deco = new Blocks();
    for (const k of ['interact', 'lights', 'fires', 'moving', 'breakables', 'traps', 'spawns', 'niches', 'late', 'springs', 'rides']) this[k] = [];
    this.clearLanes();
    this.furnish(trick);
    this.build();
    lights.statics = this.lights;
    scene.add(this.group);
  }

  // ---------- Waar is wat ----------
  X(tx) { return (tx - this.ox) * TS; }
  Z(ty) { return (ty - this.oy) * TS; }
  tile(x, z) { const i = Math.round(x / TS + this.ox), j = Math.round(z / TS + this.oy); return i < 0 || j < 0 || i >= this.map.w || j >= this.map.h ? -1 : j * this.map.w + i; }
  /** Kun je hier staan? In een afgrond niet. */
  open(x, z) { const t = this.tile(x, z); return t >= 0 && this.map.open[t] === FLOOR; }
  deep(x, z) { const t = this.tile(x, z); return t >= 0 && this.map.open[t] === DEEP; }
  ground(x, z) {
    const t = this.tile(x, z), { map: m } = this;
    if (t < 0 || !m.open[t]) return 50;
    if (m.open[t] === DEEP) return m.y[t] - this.down;
    return m.y[t] + m.gx[t] * (x - this.X(t % m.w)) + m.gz[t] * (z - this.Z(Math.floor(t / m.w)));
  }
  /** Hoe hoog hangt het plafond hier? */
  roof(x, z) { const t = this.tile(x, z); return t >= 0 && this.map.open[t] ? this.map.ceil[t] : 99; }
  /** Boven een afgrond telt de hoogte van de bruggen: daar blijft wie vliegt, en alleen de speler kan er vallen. */
  floor(x, z, y = 1e9) { return this.deep(x, z) ? this.map.y[this.tile(x, z)] : this.space.floorAt(x, z, y); }
  /** Sta je hier stevig, met overal vaste grond om je heen? */
  steady(x, z) { const k = this.tile(x, z), { map: m } = this; return [0, 1, -1, m.w, -m.w].every((d) => m.open[k + d] !== DEEP) && m.open[k] === FLOOR && !this.hazard[k]; }
  /** De dichtstbijzijnde vaste plek. */
  shore(x, z) {
    const { map: m } = this, i = Math.round(x / TS + this.ox), j = Math.round(z / TS + this.oy);
    let best = null, far = 1e9;
    for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) { const k = (j + b) * m.w + i + a, d = a * a + b * b; if (d < far && m.open[k] === FLOOR) { far = d; best = { x: this.X(i + a), y: m.y[k], z: this.Z(j + b) }; } }
    return best || this.start;
  }
  water() { return 0; }
  zoneAt() { return this.zone; }
  levelAt() { return this.level; }
  safe() { return false; }
  hot(x, z, y) { const t = this.tile(x, z); return t >= 0 && this.hazard[t] && y < this.map.y[t] + 0.3 ? this.theme.hazard : false; }
  roomAt(x, z) { return this.map.rooms.find((r) => Math.abs(x - this.X(r.x)) <= (r.hw + 0.5) * TS && Math.abs(z - this.Z(r.y)) <= (r.hh + 0.5) * TS); }
  /** Op welke verdieping ben je? Een gang hoort bij de kamer waar hij heen gaat. */
  storey(x, z) { const t = this.tile(x, z), o = t < 0 ? 0 : this.map.owner[t]; return this.map.rooms[o < 0 ? -1 - o : o]?.floor ?? 0; }
  /** Kleuren en naam van een verdieping. */
  look(f) { const { theme, def } = this, list = theme.tiers || [{}]; return { wall: def.wall, floor: def.floor, trim: theme.trim, accent: def.light, wallT: theme.wall, floorT: theme.floor, ceilT: theme.ceil, ...list[Math.min(list.length - 1, f + this.shift)] }; }
  hiddenAt(k, dx, dy) { const r = this.secrets.get(k); return r && r.door.dx === dx && r.door.dy === dy ? r : null; }
  get level() { return this.def.levels[1]; }

  // ---------- Plekken ----------
  /** De paden tussen de deuren van een kamer blijven vrij; daar zet je niets neer. Naar een geheime muur is het pad maar één tegel breed. */
  clearLanes() {
    const { map: m, paths } = this, lanes = (this.lanes = new Uint8Array(m.w * m.h)), links = paths.links[0], next = [1, -1, m.w, -m.w];
    const lead = (from, end, wide) => {
      const f = paths.field(end);
      lanes[end] = 1;
      for (let k = from, was = 0; f[k] > 0;) {
        for (let a = -wide; a <= wide; a++) for (let b = -wide; b <= wide; b++) lanes[k + a + b * m.w] = 1;
        let d = links[k] & (1 << was) && f[k + next[was]] === f[k] - 1 ? was : -1;
        for (let q = 0; d < 0 && q < 4; q++) if (links[k] & (1 << q) && f[k + next[q]] === f[k] - 1) d = q;
        if (d < 0) break;
        k += next[was = d];
      }
    };
    for (const r of m.rooms) {
      if (r.type === 'geheim') continue;
      const doors = m.links.filter((l) => l.b.type !== 'geheim' && (l.a === r || l.b === r)).map((l) => { const t = l.a === r ? 0 : l.gap - 1; return (l.y + l.dy * t) * m.w + l.x + l.dx * t; });
      for (const end of doors.length > 1 ? doors.slice(1) : [r.y * m.w + r.x]) lead(doors[0], end, 1);
      for (const [k, s] of this.secrets) if (s.from === r) lead(doors[0], k - s.door.dx - s.door.dy * m.w, 0);
    }
  }
  /** Alle vlakke tegels van een kamer: waar ze liggen, aan welke kanten een muur of een diepte is en of het een pad is. */
  plots(r) {
    if (r.plots) return r.plots;
    const { map: m } = this, out = (r.plots = []);
    for (let j = r.y - r.hh; j <= r.y + r.hh; j++) for (let i = r.x - r.hw; i <= r.x + r.hw; i++) {
      const k = j * m.w + i;
      if (m.open[k] !== FLOOR || m.kind[k] === STAIR || m.owner[k] !== r.id) continue;
      const p = { i, j, k, x: this.X(i), z: this.Z(j), y: m.y[k], walls: [], drops: [], lane: !!this.lanes[k], high: m.y[k] > r.base + 1 };
      SIDES.forEach(([dx, dz], d) => { const n = k + dx + dz * m.w; if (!m.open[n]) p.walls.push(d); else if (m.kind[n] !== STAIR && (m.open[n] === DEEP || m.y[n] < p.y - 0.7)) p.drops.push(d); });
      out.push(p);
    }
    return out;
  }
  /** Is deze plek vrij, met zoveel tegels eromheen? */
  vacant(p, pad = 0) { for (let a = -pad; a <= pad; a++) for (let b = -pad; b <= pad; b++) if (this.used[p.k + a + b * this.map.w]) return false; return true; }
  claim(p, pad = 0, big = false) { for (let a = -pad; a <= pad; a++) for (let b = -pad; b <= pad; b++) { const k = p.k + a + b * this.map.w; this.used[k] = 1; if (big && this.map.open[k]) this.paths.block[k] = 1; } return p; }
  /** De vrije plekken van een kamer in willekeurige volgorde, met een eigen voorwaarde. */
  search(r, want, pad = 0) { return shuffle(this.plots(r).filter((p) => !p.lane && want(p)), this.rng).filter((p) => this.vacant(p, pad)); }
  /** Zet iets neer uit gebakken onderdelen, met een botsvorm erbij. */
  stand(type, v, x, y, z, quarter = 0, scale = 1, r = 0.42, top = 1.4) { this.deco.add(prop(type, v), x, y, z, quarter, scale); if (r) this.space.add({ x, z, r, top: y + top }); if (GLOW[type]) this.lights.push({ x, y: y + 1.2, z, color: GLOW[type], power: 7, range: 8 }); }

  // ---------- Inrichting ----------
  furnish(trick) {
    const { map: m, def, rng, theme } = this, fights = m.rooms.filter((r) => r.type === 'mobs'), path = m.path.filter((r) => r.type === 'mobs');
    const keyRoom = path.length > 1 ? path[randInt(1, path.length - 1, rng)] : path[0];
    for (const r of m.rooms) {
      const cx = this.X(r.x), cz = this.Z(r.y), hw = r.hw * TS, hh = r.hh * TS, y = r.base, away = r.from ? [Math.sign(r.x - r.from.x), Math.sign(r.y - r.from.y)] : [0, -1];
      if (r.type === 'raadsel') { this.riddle = new RiddleRoom(this, r, this.riddleKind, makeRiddle(this.riddleKind, this.rank, rng), away); continue; }
      if (r.type === 'geheim') { this.hide(r); continue; }
      if (r.type === 'boss') {
        if (trick) this.trick = new TrickRoom(this, r, trick, away);
        this.boss = { x: cx, y, z: cz - (r.y < r.from.y ? 1 : -1) * hh * 0.4 * (r.x === r.from.x ? 1 : 0), room: r };
        if (!this.trick?.own.bare) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + sx * hw * 0.62, z = cz + sz * hh * 0.62; this.column(x, y, z, r.up, this.look(r.floor)); this.space.add({ x, z, hw: 1, hd: 1, top: y + r.up }); }
      }
      if (r.type === 'treasure') {
        const at = (k, u) => this.plots(r).reduce((a, p) => (Math.hypot(p.x - cx - away[0] * hw * k + away[1] * u, p.z - cz - away[1] * hh * k - away[0] * u) < Math.hypot(a.x - cx - away[0] * hw * k + away[1] * u, a.z - cz - away[1] * hh * k - away[0] * u) ? p : a)), c = this.claim(at(0.66, 0));
        this.addChest(c.x, c.z, Math.atan2(-away[0], -away[1]), 'goud', r.id, {}, c.y);
        if (!this.shrine && !this.abyss && rng() < 0.8) { const p = this.claim(at(0, hw * 0.66)); this.shrine = true; this.addShrine(p.x, p.z, p.y); }
      }
      this.torches(r);
      dressRoom(this, r, away);

      if (r.type === 'mobs') {
        const count = randInt(3, 5, rng) + Math.round((r.hw + r.hh - 8) / 3), depth = fights.indexOf(r) / Math.max(1, fights.length - 1), at = r.type === 'mobs' && path.includes(r) ? path.indexOf(r) / Math.max(1, path.length - 1) : depth, spots = shuffle(this.plots(r).filter((p) => this.vacant(p) && !p.walls.length && this.steps(p) > 4), rng);
        const add = (p, o) => { this.claim(p); this.spawns.push({ x: p.x, y: p.y, z: p.z, room: r.id, high: p.high && r.plan === 'zaal', level: Math.round(def.levels[0] + (def.levels[1] - def.levels[0]) * at), ...o }); };
        if (r === keyRoom) { const mid = [...spots].sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))[0]; if (mid) add(mid, { level: def.levels[1], elite: true, key: true, high: false }); }
        for (const p of spots) { if (this.spawns.filter((s) => s.room === r.id && !s.key).length >= count) break; if (this.vacant(p) && !this.spawns.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 2)) add(p, { elite: rng() < 0.07 + (this.abyss ? 0.05 : 0) }); }
        if (theme.hazard && rng() < 0.75) this.puddle(r);
      }
      this.clutter(r);
    }
    this.corridors();
    // Uitgang bij het begin
    const s = m.rooms[0], n = m.rooms.find((r) => r.from === s), back = [Math.sign(s.x - n.x), Math.sign(s.y - n.y)], yaw = Math.atan2(-back[0], -back[1]);
    this.start = { x: this.X(s.x) - back[0] * 0.4, y: s.base, z: this.Z(s.y) - back[1] * 0.4, yaw: Math.atan2(back[0], back[1]) };
    this.addPortal(this.X(s.x) + back[0] * s.hw * TS, this.Z(s.y) + back[1] * s.hh * TS, yaw, this.abyss ? '#8a5aff' : '#7ac8ff', this.abyss ? 'Verlaat de Afgrond' : 'Terug naar buiten', 'leave', s.base);
  }
  /** Hoeveel stappen het is van deze plek naar het begin; -1 als je er niet kunt komen. */
  steps(p) { const s = this.map.rooms[0]; return this.paths.field(s.y * this.map.w + s.x)[p.k]; }

  /** Fakkels aan de muren, netjes verdeeld en op elke hoogte. */
  torches(r) {
    const n = { boss: 8, start: 2, treasure: 2 }[r.type] ?? (r.drop ? 7 : 5), cx = this.X(r.x), cz = this.Z(r.y), hw = r.hw * TS, hh = r.hh * TS;
    if (r.type === 'boss') { // vaste plekken, want de strijd is daarop afgestemd
      for (let i = 0; i < n; i++) {
        const side = i % 4, t = i < 4 ? -0.5 : 0.5, horiz = side < 2, dir = side % 2 ? 1 : -1, x = horiz ? cx + t * hw : cx + dir * (hw + TS / 2 - 0.12), z = horiz ? cz + dir * (hh + TS / 2 - 0.12) : cz + t * hh;
        if (this.open(horiz ? x : x + dir * 0.6, horiz ? z + dir * 0.6 : z)) continue;
        this.torch(this.deco, x, z, horiz ? 0 : dir, horiz ? dir : 0, r.base + 3.2, true);
      }
      return;
    }
    const walls = shuffle(this.plots(r).filter((p) => p.walls.length === 1), this.rng), done = [];
    for (const gap of [6, 4.2, 3]) for (const p of walls) {
      if (done.length >= n) return;
      const [dx, dz] = SIDES[p.walls[0]];
      if (done.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < gap) || (p.i % 3 === 2 && !dx) || (p.j % 3 === 2 && dx) || this.hiddenAt(p.k + dx + dz * this.map.w, dx, dz)) continue;
      this.plain.add(p.k * 4 + p.walls[0]);
      done.push(p);
      this.torch(this.deco, p.x + dx * (TS / 2 - 0.12), p.z + dz * (TS / 2 - 0.12), dx, dz, p.y + 2.2);
    }
  }

  /** Rommel langs de kanten; vaten en potten kun je stukslaan. */
  clutter(r) {
    const { rng, theme } = this, many = r.type === 'boss' ? 6 : r.type === 'start' ? 3 : randInt(4, 8, rng);
    if (r.type === 'boss') { // hier staat het spul op dezelfde plekken als altijd: tegen de muur, buiten de strijd
      const cx = this.X(r.x), cz = this.Z(r.y), hw = r.hw * TS, hh = r.hh * TS, taken = (this.trick?.spots || []).map((o) => [o.x, o.z]);
      for (let i = 0; i < many; i++) {
        const side = randInt(0, 3, rng), t = rand(-0.86, 0.86, rng), d = side % 2 ? 1 : -1, x = side < 2 ? cx + t * hw : cx + d * (hw - 0.1), z = side < 2 ? cz + d * (hh - 0.1) : cz + t * hh, type = pick(theme.props, rng), k = this.tile(x, z);
        if (this.lanes[k] || this.used[k] || taken.some(([a, c]) => Math.hypot(a - x, c - z) < 1.4)) continue;
        taken.push([x, z]);
        this.litter(type, x, r.base, z);
      }
      return;
    }
    for (const p of this.search(r, (q) => q.walls.length > 0).slice(0, many)) {
      const [dx, dz] = SIDES[p.walls[0]];
      if (!this.vacant(p)) continue;
      this.claim(p);
      this.litter(pick(theme.props, rng), p.x + dx * 0.22 + rand(-0.18, 0.18, rng), p.y, p.z + dz * 0.22 + rand(-0.18, 0.18, rng));
    }
  }
  litter(type, x, y, z) {
    const { rng } = this, v = randInt(0, 3, rng);
    if (BREAK.has(type)) this.addBreakable(type, v, x, z, rng() * 6, y); else this.stand(type, v, x, y, z, randInt(0, 3, rng), rand(0.65, 0.9, rng), type === 'botten' ? 0 : 0.42);
  }

  /** Een gevaarlijke plas, nooit op een pad. */
  puddle(r) {
    const { rng } = this, p = this.search(r, (q) => !q.high && !q.drops.length)[0], R = rand(1.2, 2.3, rng);
    if (!p) return;
    for (const q of this.plots(r)) if (q.y === p.y && !q.lane && !this.used[q.k] && Math.hypot(q.i - p.i, q.j - p.j) < R) { this.hazard[q.k] = 1; this.used[q.k] = 1; }
  }

  /** Gangen: fakkels, stekelvallen en het hek voor de baas. */
  corridors() {
    const { map: m, rng } = this;
    for (const l of m.links) {
      const { a, b, dx, dy, gap, from, many } = l;
      if (b.type === 'geheim') continue;
      const at = (t) => [this.X(l.x + dx * t), this.Z(l.y + dy * t), m.y[(l.y + dy * t) * m.w + l.x + dx * t]], px = dy ? 1 : 0, pz = dx ? 1 : 0, flat = [];
      for (let t = 1; t < gap - 1; t++) if (!many || t < from || t > from + many) flat.push(t);
      for (let t = 1, k = rng() < 0.5 ? 1 : -1; t < gap - 1; t += 3, k = -k) { const [x, z, y] = at(t); if ((dx ? l.x + dx * t : l.y + dy * t) % 3 !== 2) this.torch(this.deco, x + px * k * (1.5 * TS - 0.12), z + pz * k * (1.5 * TS - 0.12), px * k, pz * k, y + 2); }
      if (b.type === 'mobs' && a.type !== 'start' && flat.length > 1 && gap >= 4 && rng() < 0.65) { const [t] = flat.splice(flat.length >> 1, 1), [x, z, y] = at(t); this.addTrap(x, z, dx !== 0, y); }
      dressHall(this, l, flat);
      if (b.type === 'boss') this.addGate(this.X(b.x) - dx * (b.hw + 1) * TS, this.Z(b.y) - dy * (b.hh + 1) * TS, dx !== 0, b.base);
    }
  }

  /** Een losse zuil met voet en kapiteel, tot aan het plafond. */
  column(x, y, z, h, look, w = 1.5) {
    const { theme } = this, c = look.trim, t = theme.trimT, b = this.deco;
    for (let q = 0; q < h; q += 1.6) { const l = Math.min(1.6, h - q); b.box([w, l, w, x, y + q + l / 2, z, shade(look.wall, 1.08), look.wallT]); }
    b.parts([[w * 1.36, 0.5, w * 1.36, x, y + 0.25, z, shade(c, 0.78), t], [w * 1.18, 0.24, w * 1.18, x, y + 0.6, z, c, t], [w * 1.14, 0.16, w * 1.14, x, y + h * 0.5, z, look.accent, t], [w * 1.2, 0.3, w * 1.2, x, y + h - 1, z, c, t], [w * 1.4, 0.5, w * 1.4, x, y + h - 0.6, z, shade(c, 1.1), t], [w * 1.7, 0.36, w * 1.7, x, y + h - 0.2, z, shade(c, 0.9), t]]);
  }

  /** (x, z) is op de muur, (nx, nz) wijst de muur in en y is de hoogte van de vlam. */
  torch(b, x, z, nx, nz, y, big) {
    const c = this.theme.torch, k = c === '#ffa040' || c === '#ffc860' || c === '#ff8a3e' ? 1 : 0.62; // koel licht oogt snel te fel
    b.parts([[0.14, 0.5, 0.14, x - nx * 0.12, y, z - nz * 0.12, '#4a3626', T.BARK, { r: [nz * -0.3, 0, nx * 0.3] }], [0.26, 0.14, 0.26, x - nx * 0.2, y + 0.26, z - nz * 0.2, '#3a3a42', T.METAL], [0.17, 0.24, 0.17, x - nx * 0.2, y + 0.44, z - nz * 0.2, c, T.PLAIN, { glow: 2.2 * k }], [0.09, 0.16, 0.09, x - nx * 0.2, y + 0.6, z - nz * 0.2, '#fff0c8', T.PLAIN, { glow: 2.4 * k }]]);
    const l = { x: x - nx * 0.5, y: y + 0.6, z: z - nz * 0.5, color: c, power: big ? 25 : 13, range: big ? 18 : 13, flicker: true };
    this.lights.push(l);
    this.fires.push(l);
    return l;
  }

  /** Een geheim kamertje: spinnenwebben, goud, een kist en soms een bladzijde. Het licht gaat pas aan als de muur open is. */
  hide(r) {
    const { dx, dy } = r.door, { rng, deco: b } = this, cx = this.X(r.x), cz = this.Z(r.y), Y = r.base, yaw = Math.atan2(-dx, -dy), at = (u, v) => [cx - u * dy + v * dx, cz + u * dx + v * dy], c = at(0, 2.1), stone = shade(this.look(r.floor).wall, 1.1);
    this.addChest(c[0], c[1], yaw, 'geheim', `s${r.id}`, { rich: 2.4, hidden: r, label: 'Open de verborgen schatkist' }, Y);
    r.lamps = [this.lights.pop()];
    for (const [u, v, s] of [[1.7, 2.4, 1], [-1.8, 2.5, 0.8], [2.6, 1.3, 0.6], [-1.1, 3, 0.55]]) { const [x, z] = at(u, v); for (let i = 0; i < 9; i++) { const k = rand(0, 0.5, rng) * s, a = rng() * 6.28, h = (0.62 - k) * 0.5 * s; b.box([rand(0.16, 0.3, rng), h, rand(0.16, 0.3, rng), x + Math.cos(a) * k, Y + h / 2, z + Math.sin(a) * k, i % 3 ? '#ffcf3e' : '#ffe08a', T.METAL, { r: [0, rng() * 3, 0], glow: 0.22 }]); } }
    for (const [u, v, type] of [[2.7, -0.7, 'pot'], [2.5, -1.6, 'pot'], [-2.7, -2.2, 'krat']]) this.addBreakable(type, randInt(0, 3, rng), ...at(u, v), rng() * 6, Y);
    b.add(prop('botten', randInt(0, 3, rng)), at(1.5, 0.2)[0], Y, at(1.5, 0.2)[1], randInt(0, 3, rng), 0.7);
    for (const [u, v] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) b.cross(2.2, 2.2, at(u, v)[0], Y + 1.25, at(u, v)[1], '#d8d8e8', T.WEB, 0);
    for (const [u, v] of [[-3.1, 3.1], [3.1, 3.1]]) { const [x, z] = at(u, v); b.parts([[0.5, 0.9, 0.5, x, Y + 0.45, z, stone, this.theme.wall], [0.14, 0.34, 0.14, x, Y + 1.06, z, '#f0e6d0', T.BONE], [0.08, 0.14, 0.08, x, Y + 1.3, z, '#ffd88a', T.PLAIN, { glow: 2.4 }]]); this.space.add({ x, z, r: 0.34, top: Y + 1 }); r.lamps.push({ x, y: Y + 1.7, z, color: '#ffcf8a', power: 13, range: 9, flicker: true }); }
    if (!this.page) return;
    const [x, z] = at(-2, 0.4), g = new THREE.Group();
    g.add(mesh([[0.5, 0.12, 0.5, 0, 0.06, 0, '#4a3626', T.PLANK], [0.12, 1, 0.12, 0, 0.55, 0, '#5a4028', T.BARK], [0.78, 0.08, 0.6, 0, 1.12, 0, '#5a4028', T.PLANK, { r: [0.42, 0, 0] }]]), mesh([[0.5, 0.03, 0.42, 0, 1.19, 0.02, '#e8d8b0', T.CLOTH, { r: [0.42, 0, 0], glow: 0.08 }], ...[0, 1, 2, 3].map((i) => [0.36, 0.01, 0.025, 0, 1.24 - i * 0.034, -0.1 + i * 0.075, '#5a4a3a', T.PLAIN, { r: [0.42, 0, 0] }])]));
    g.position.set(x, Y, z);
    g.rotation.y = yaw + 0.5;
    this.group.add(g);
    this.space.add({ x, z, r: 0.32, top: Y + 1.2 });
    r.lamps.push({ x, y: Y + 1.9, z, color: '#fff0c8', power: 6, range: 5 });
    this.interact.push({ kind: 'blad', x, y: Y, z, r: 2.2, mesh: g, label: 'Lees de oude bladzijde' });
  }

  /** De muur ervoor lijkt gewoon, op een paar barsten na. (ax, az) tot (bx, bz) is de onderkant op hoogte y, met n naar de kamer toe. */
  addWall(r, look, ax, az, bx, bz, nx, nz, y0) {
    const x = (ax + bx) / 2, z = (az + bz) / 2, { rng, theme } = this, wall = this.look(r.floor).wall, g = new THREE.Group(), ex = (bx - ax) / TS, ez = (bz - az) / TS, px = [new Builder(), new Builder(), new Builder()], dark = rgb('#0c080e'), warm = rgb('#ffd88a'), UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const [c, y, step, light] of crackPixels(rng)) {
      const q = (i, j) => [ax + ex * (c + i) * PX + nx * 0.014, y0 + (y + j) * PX, az + ez * (c + i) * PX + nz * 0.014], b = px[step];
      b.quad(b.s, [q(0, 0), q(1, 0), q(1, 1), q(0, 1)], [nx, 0, nz], [light ? warm : dark], UV, T.PLAIN, light ? 1.5 : 0);
    }
    g.add(new THREE.Mesh(undefined, stoneLit), ...px.map((b) => new THREE.Mesh(b.geometry(), solid)));
    g.children[2].visible = g.children[3].visible = false;
    this.late.push({ look, mesh: g.children[0] }); // het licht erop komt later
    this.group.add(g);
    const stones = (n, d0, d1, size, wide) => Array.from({ length: n }, () => { const k = rand(-1, 1, rng) * wide, d = rand(d0, d1, rng), s = rand(0.5, 1, rng) * size; return [s, s * 0.75, s * 0.9, x + ex * k + nx * d, y0 + s * 0.3, z + ez * k + nz * d, shade(wall, rand(0.85, 1.25, rng)), theme.wall, { r: [rng(), rng() * 6, rng()], c: 0 }]; });
    this.deco.parts(stones(7, 0.08, 0.6, 0.2, 0.75)); // een beetje gruis verraadt de plek
    const rubble = mesh([...stones(9, -0.8, 1.4, 0.34, 0.85), ...[-1, 1].flatMap((k) => stones(5, -0.5, 0.3, 0.46, 0.1).map((p) => [p[0], p[1], p[2], p[3] + ex * k * 0.68, p[4], p[5] + ez * k * 0.68, ...p.slice(6)]))]);
    rubble.visible = false;
    this.group.add(rubble);
    const body = this.space.add({ x: x - nx * 0.25, z: z - nz * 0.25, hw: nx ? 0.25 : TS / 2 + 0.1, hd: nx ? TS / 2 + 0.1 : 0.25, top: y0 + 9 });
    this.breakables.push((r.wall = { type: 'muur', x, y: y0, z, nx, nz, r: 0.95, h: 3.4, hp: 3, room: r, mesh: g, body, rubble }));
  }
  /** Een klap tegen de muur: nog meer barsten, en na de derde stort hij in. Geeft terug of hij open is. */
  crack(w) {
    const { wall } = this.look(w.room.floor), far = --w.hp > 0;
    this.particles.burst(w.x + w.nx * 0.2, w.y + 1.4, w.z + w.nz * 0.2, { n: far ? 16 : 60, color: [shade(wall, 1.2), shade(wall, 0.8), '#b8b0a4'], speed: far ? 2 : 4.4, up: 2, size: far ? 0.13 : 0.24, life: 1, floor: w.y + 0.05, spread: far ? 0.4 : 0.9 });
    if (far) { w.mesh.children[4 - w.hp].visible = true; return false; }
    this.particles.burst(w.x, w.y + 1, w.z, { n: 26, color: ['#a8a098', '#c8c0b4'], speed: 1.4, up: 0.8, size: 0.34, life: 1.8, gravity: -0.3, spread: 1 });
    this.breakables.splice(this.breakables.indexOf(w), 1);
    this.group.remove(w.mesh);
    dispose(w.mesh);
    this.space.remove(w.body);
    w.rubble.visible = w.room.found = true;
    this.lights.push(...w.room.lamps);
    return true;
  }

  addChest(x, z, rot, look, id, extra = {}, y = 0) {
    const g = chestModel(look);
    g.position.set(x, y, z);
    g.rotation.y = rot;
    this.group.add(g);
    this.space.add({ x, z, hw: 0.6, hd: 0.42, rot, top: y + 0.9 });
    this.lights.push({ x, y: y + 1.4, z, color: '#ffd86a', power: 7, range: 6 });
    const o = { kind: 'chest', id: `d${id}`, dungeon: true, big: look === 'baas', x, y, z, r: 2.4, mesh: g, level: this.level, zone: this.zone, label: look === 'baas' ? 'Open de schat van de baas' : 'Open de schatkist', ...extra };
    this.interact.push(o);
    this.moving.push(g);
    return o;
  }

  addShrine(x, z, y = 0) {
    const c = this.look(this.storey(x, z)).trim, g = shrineOrb();
    this.deco.parts([[1.6, 0.3, 1.6, x, y + 0.15, z, shade(c, 0.8), this.theme.trimT], [0.8, 0.8, 0.8, x, y + 0.6, z, c, this.theme.trimT]]);
    g.userData.y = y + 1.7;
    g.position.set(x, y + 1.7, z);
    this.group.add(g);
    this.moving.push(g);
    this.space.add({ x, z, r: 0.6, top: y + 1 });
    this.lights.push({ x, y: y + 1.8, z, color: '#8fe8ff', power: 14, range: 9 });
    this.interact.push({ kind: 'shrine', id: 'ds', x, y, z, r: 2.6, mesh: g, label: 'Raak het altaar aan' });
  }

  addPortal(x, z, yaw, color, label, kind, y = 0) {
    const m = portal(color, 2.3, 3);
    m.position.set(x, y + 1.6, z);
    m.rotation.y = yaw;
    this.group.add(m);
    this.lights.push({ x: x + Math.sin(yaw) * 0.8, y: y + 1.8, z: z + Math.cos(yaw) * 0.8, color, power: 18, range: 11 });
    const o = { kind, x, y, z, r: 2.3, mesh: m, label };
    this.interact.push(o);
    return o;
  }

  addBreakable(type, v, x, z, rot, y = 0) {
    const src = prop(type, v), g = new THREE.Mesh(src.cached ||= src.geometry(), solid);
    src.cached.userData.shared = true;
    g.position.set(x, y, z);
    g.rotation.y = rot;
    g.castShadow = g.receiveShadow = true;
    this.group.add(g);
    const c = this.space.add({ x, z, r: FRAGILE[type] ? 0.26 : 0.42, top: y + (FRAGILE[type] ? 0.66 : 0.86) });
    this.breakables.push({ type, x, y, z, r: FRAGILE[type] ? 0.35 : 0.5, h: 0.9, mesh: g, body: c });
  }
  smash(o) {
    const i = this.breakables.indexOf(o);
    if (i < 0) return false;
    this.breakables.splice(i, 1);
    this.group.remove(o.mesh);
    this.space.remove(o.body);
    this.particles.burst(o.x, o.y + 0.5, o.z, { n: 14, color: FRAGILE[o.type] || ['#a8783e', '#7a5228', '#5a3a1c'], speed: 3, up: 2.6, size: 0.15, life: 0.8, floor: o.y + 0.05 });
    return true;
  }

  /** Stekels die om de paar tellen uit de vloer schieten. */
  addTrap(x, z, alongX, y = 0) {
    const g = new THREE.Group(), p = [];
    for (let i = -4; i <= 4; i++) for (let j = -1; j <= 1; j++) { const a = i * 0.48, c = j * 0.44; p.push([0.1, 0.8, 0.1, alongX ? c : a, 0.4, alongX ? a : c, '#c8d0d8', T.METAL], [0.05, 0.2, 0.05, alongX ? c : a, 0.86, alongX ? a : c, '#f0f4f8', T.METAL]); }
    g.add(mesh(p));
    g.position.set(x, y - 1, z);
    this.group.add(g);
    this.deco.box([alongX ? 1.5 : 4.5, 0.04, alongX ? 4.5 : 1.5, x, y + 0.02, z, '#7a746e', T.GRATE, { flat: true, leaf: true }]);
    this.traps.push({ x, y, z, hw: alongX ? 0.8 : 2.2, hd: alongX ? 2.2 : 0.8, mesh: g, t: this.rng() * 3, up: false });
  }

  /** Hek voor de bazenkamer: gaat open met de sleutel en valt dicht als het gevecht begint. */
  addGate(x, z, alongX, y = 0) {
    const g = new THREE.Group(), p = [];
    for (let i = -4; i <= 4; i++) p.push([0.16, 3.4, 0.16, alongX ? 0 : i * 0.52, 1.7, alongX ? i * 0.52 : 0, '#4a4e58', T.METAL]);
    for (const y of [0.6, 1.8, 3]) p.push([alongX ? 0.2 : 4.6, 0.2, alongX ? 4.6 : 0.2, 0, y, 0, '#3a3e48', T.METAL]);
    p.push([0.5, 0.6, 0.5, 0, 1.6, 0, '#ffcf3e', T.METAL, { glow: 0.3 }]);
    g.add(mesh(p));
    g.position.set(x, y, z);
    this.group.add(g);
    const c = { x, z, hw: alongX ? 0.3 : 2.4, hd: alongX ? 2.4 : 0.3, top: y + 4 };
    this.gate = { x, z, alongX, mesh: g, body: c, open: false, y: 0, base: y };
    this.space.add(c);
    this.interact.push((this.gate.use = { kind: 'gate', x, y, z, r: 3, label: 'Open het hek met de sleutel' }));
  }
  setGate(open) {
    const g = this.gate;
    if (g.open === open) return;
    g.open = open;
    if (open) this.space.remove(g.body); else this.space.add(g.body);
  }

  // ---------- Bouwen ----------
  /** Metselen, de muren aankleden, het licht uitrekenen en er dan pas modellen van maken. */
  build() {
    const { map: m, dark } = this, mason = new Mason(this, [...this.secrets.values()].map(({ door: d }) => ({ x: this.X(d.x - d.dx / 2), z: this.Z(d.y - d.dy / 2) })));
    for (let k = 0; k < m.open.length; k++) if (this.hazard[k]) this.pool(k % m.w, Math.floor(k / m.w), k);
    mason.build();
    dressWalls(this);
    for (const l of this.lights) { l.power *= dark; l.range *= 0.4 + dark * 0.6; }
    const fixed = this.lights.filter((l) => !l.live), boxes = [...this.deco.map.values()];
    bakeLight(this, [...boxes, ...this.late.map((l) => l.look)], fixed, this.down);
    for (const l of fixed) l.baked = true;
    for (const b of boxes) for (const [k, mat] of [['s', stoneLit], ['f', foliageLit]]) { const g = b.geometry(k); if (g) this.group.add(new THREE.Mesh(g, mat)); }
    for (const { look, mesh: o } of this.late) o.geometry = look.geometry();
    this.deco = this.late = null;
    for (const r of m.rooms) r.plots = null;
  }
  /** Lava, gif of leegte op de vloer. */
  pool(i, j, k) {
    const { theme, map: m } = this, x0 = this.X(i) - TS / 2, z0 = this.Z(j) - TS / 2, x1 = x0 + TS, z1 = z0 + TS, y = m.y[k] + 0.03, lava = theme.hazard === 'lava', c = lava ? [1, 1, 1] : rgb(theme.pool || (theme.hazard === 'gif' ? '#4a9026' : '#7a3ac8')), b = this.deco.at(this.X(i), this.Z(j));
    b.quad(b.s, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [0, 1, 0], [c, c, c, c], [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]], lava ? T.LAVA : theme.hazard === 'gif' ? T.WATER : T.CRYSTAL, lava ? 0 : 0.12);
    if (theme.hazard === 'gif') for (let q = 0; q < 4; q++) { const s = 0.09 + hash(i, j, 60 + q) * 0.17; this.deco.box([s, s * 0.7, s, x0 + 0.15 + hash(i, j, 64 + q) * 1.2, y + s * 0.2, z0 + 0.15 + hash(i, j, 68 + q) * 1.2, q % 2 ? '#a8d85a' : '#6fae3c', T.PLAIN, { r: [0, q, 0], glow: 0.1, skip: 'bottom' }]); } // belletjes
    if ((i + j) % 2 === 0) this.lights.push({ x: x0 + 0.7, y: y + 0.6, z: z0 + 0.7, color: lava ? '#ff6a1f' : theme.hazard === 'gif' ? '#8fe84a' : '#b05cff', power: lava ? 6 : 4, range: 6, low: (i + j) % 4 !== 0 });
  }

  update(dt, t, cam) {
    for (const m of this.moving) m.userData.tick?.(dt, t, 1);
    if (this.gate) { const g = this.gate; g.y += ((g.open ? 3.6 : 0) - g.y) * Math.min(1, dt * 3.5); g.mesh.position.y = g.base + g.y; }
    for (const s of this.traps) {
      const was = s.t % 3.2;
      s.t += dt;
      const p = s.t % 3.2, up = p > 2.2;
      s.warn = p > 1.7 && !up;
      s.hit = up && was <= 2.2;
      s.mesh.position.y = s.y + (up ? Math.min(0, -1 + (p - 2.2) * 14) - Math.max(0, (p - 2.9) * 3.4) : s.warn ? -0.86 + Math.sin(s.t * 60) * 0.02 : -1);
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
