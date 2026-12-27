// De plattegrond van een kerker: een pad van kamers over een paar verdiepingen naar de eindbaas, met zijkamers met kisten,
// een kamer met een raadsel en een geheim kamertje achter een dunne muur. Elke tegel heeft een eigen hoogte: van een balkon
// daal je de zaal in, een kuil ligt dieper en een trap loopt schuin. De bazenkamer ligt altijd op hoogte 0.
import { hash, mulberry, noise, pick, rand, randInt, weighted } from '../core/util.js';

export const CELL = 18; // tegels per kamervak
export const TS = 1.5; // meter per tegel
export const RISE = 0.9; // zoveel meter stijgt een trap per tegel
/** Wat er op een tegel is: niets, een vloer of een afgrond. */
export const WALL = 0, FLOOR = 1, DEEP = 2;
/** Soort vloer: in een kamer, in een gang, een trap of een brug. */
export const ROOM = 0, HALL = 1, STAIR = 2, BRIDGE = 3;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]], { abs, max, min, round, sign } = Math;

// ---------- Vormen van kamers ----------
// Elke vorm geeft voor een tegel (u, v) vanaf het midden een hoogte boven de laagste vloer, of null voor een muur.
// Bij een zaal loopt v van het balkon de diepte in.
const SHAPES = {
  vlak: ({ hw, hh, pillars }) => (u, v) => (pillars && hw > 4 && hh > 4 && abs(u) === 3 && abs(v) === 3 ? null : { y: 0 }),
  zuilen: () => (u, v) => (abs(u) === 3 && (abs(v) === 2 || abs(v) === 4) ? null : { y: 0 }),
  /** Een balkon aan de hoge kant, met trappen in het midden (0) of langs een zijwand (-1 en 1). */
  zaal: ({ hw: s, drop, deep, stairs }) => {
    const n = round(drop / RISE), v0 = deep - s, on = (u) => (stairs.includes(0) && abs(u) < 2) || (stairs.includes(-1) && u < 2 - s) || (stairs.includes(1) && u > s - 2);
    return (u, v) => (v < v0 ? { y: drop } : on(u) && v < v0 + n ? { y: drop - RISE * (v - v0 + 0.5), gv: -RISE / TS } : { y: 0 });
  },
  /** Een rand rondom op de hoogte van de deuren, en in het midden een verzonken vloer met trappen. */
  kuil: ({ hw: s, drop, ways }) => {
    const n = round(drop / RISE), q = s - 2;
    return (u, v) => {
      if (max(abs(u), abs(v)) > q) return { y: drop };
      for (const [a, b] of ways) { const d = q - (u * a + v * b); if (d < n && abs(u * b - v * a) < 2) return { y: drop - RISE * (d + 0.5), gu: (a * RISE) / TS, gv: (b * RISE) / TS }; }
      return { y: 0 };
    };
  },
  /** Een eiland in het midden en bruggen naar de deuren. De rest is een afgrond. */
  kloof: ({ hw: s, ways }) => (u, v) => {
    if (abs(u) < 3 && abs(v) < 3) return { y: 0 };
    for (const [a, b] of ways) { const d = u * a + v * b, w = abs(u * b - v * a); if (d > 0 && w < (d > s - 1 ? 3 : 2)) return d > s - 1 ? { y: 0 } : { y: 0, kind: BRIDGE }; }
    return { y: 0, deep: true };
  },
};

/** Welke kamer is geschikt voor welke vorm? */
function choose(r, rng, plans, rough) {
  const doors = r.doors.map((d) => d.join()), free = DIRS.filter((d) => !doors.includes(d.join()));
  if (r.split) { // hier ga je van de ene verdieping naar de andere
    r.plan = 'zaal';
    r.hw = r.hh = 6;
    const sides = [-1, 1].filter((k) => !doors.includes([k * -r.hi[1] || 0, k * r.hi[0] || 0].join())), high = r.split > 1 && rng() < 0.7;
    r.drop = high ? pick([6.3, 7.2], rng) : pick([3.6, 4.5], rng);
    r.deep = high ? 2 : 3;
    r.stairs = sides.length && rng() < (high ? 0.9 : 0.55) ? (sides.length > 1 && rng() < 0.6 ? sides : [pick(sides, rng)]) : [0];
    r.up = r.drop + 4.2;
    return;
  }
  const can = { vlak: 1, zuilen: 1, kuil: 1, kloof: 1, balkon: free.length ? 1 : 0 }, want = Object.fromEntries(Object.entries(plans).filter(([k, w]) => w && can[k]));
  const plan = Object.keys(want).length ? weighted(want, rng) : 'vlak';
  r.plan = plan;
  r.ways = plan === 'kuil' ? [r.doors[0], r.next] : r.doors;
  if (plan === 'vlak') { r.hw = randInt(4, 6, rng); r.hh = randInt(4, 6, rng); r.pillars = true; r.up = rough ? 5 : 5.4; } else r.hw = r.hh = 6;
  if (plan === 'zuilen') r.up = 7.4;
  if (plan === 'kuil') { r.drop = pick([1.8, 1.8, 2.7], rng); r.up = r.drop + 5; }
  if (plan === 'kloof') r.up = 7;
  if (plan === 'balkon') { r.plan = 'zaal'; r.hi = pick(free, rng); r.drop = pick([1.8, 2.7], rng); r.deep = 3; r.stairs = [pick([-1, 0, 1].filter((k) => !k || !doors.includes([k * -r.hi[1] || 0, k * r.hi[0] || 0].join())), rng)]; r.up = 6.6; }
}
/** Hoogte van de vloer bij de deur in deze richting. */
const doorY = (r, dx, dy) => r.base + (r.plan === 'kuil' || (r.plan === 'zaal' && r.hi[0] === dx && r.hi[1] === dy) ? r.drop : 0);

/**
 * floors = aantal verdiepingen, up = gaat het omhoog, rough = een grot zonder rechte hoeken, plans = { vorm: hoe vaak }.
 */
export function dungeonMap(seed, { length = 6, sides = 2, puzzles = 0, secrets = 0, floors = 3, up = false, rough = false, plans = { vlak: 1 } } = {}) {
  const rng = mulberry(seed), key = (x, y) => `${x},${y}`;
  let rooms, used;

  const grow = (from, type) => {
    const free = DIRS.filter(([dx, dy]) => !used.has(key(from.cx + dx, from.cy + dy)));
    if (!free.length) return null;
    const [dx, dy] = pick(free, rng), room = { cx: from.cx + dx, cy: from.cy + dy, from, type };
    used.add(key(room.cx, room.cy));
    rooms.push(room);
    return room;
  };
  for (;;) { // opnieuw als het pad zichzelf insluit
    rooms = [{ cx: 0, cy: 0, from: null, type: 'start' }];
    used = new Set(['0,0']);
    let last = rooms[0];
    for (let i = 1; i <= length && last; i++) last = grow(last, i === length ? 'boss' : 'mobs');
    if (!last) continue;
    const extra = (n, type, to) => { let made = 0; for (let t = 0; t < 30 && made < n; t++) if (grow(pick(rooms.filter((r) => to.includes(r.type)), rng), type)) made++; return made === n; };
    if (extra(sides, 'treasure', ['mobs']) && extra(puzzles, 'raadsel', ['mobs']) && extra(secrets, 'geheim', ['mobs', 'treasure'])) break;
  }

  // Wie zit aan wie vast, en in welke kamers ga je naar een andere verdieping?
  const path = rooms.slice(0, length + 1), dir = (a, b) => [b.cx - a.cx, b.cy - a.cy];
  rooms.forEach((r, id) => { r.id = id; r.doors = [...(r.from ? [dir(r, r.from)] : []), ...rooms.filter((q) => q.from === r).map((q) => dir(r, q))]; });
  path.forEach((r, i) => { if (path[i + 1]) r.next = dir(r, path[i + 1]); });
  for (let j = 1; j < floors; j++) { const r = path[min(length - 1, round((j * length) / floors))]; if (r.type === 'mobs') r.split = j; }
  let floor = 0;
  for (const r of path) { r.floor = floor; if (r.split) { r.hi = up ? r.next : dir(r, r.from); floor++; if (!up) r.floor = floor; } }
  for (const r of rooms) {
    if (r.type === 'mobs') choose(r, rng, r === path[1] ? { vlak: 1, zuilen: plans.zuilen } : plans, rough);
    else { r.plan = 'vlak'; r.hw = r.hh = { boss: 7, raadsel: 4, geheim: 2 }[r.type] || 3; r.up = { boss: 9.5, raadsel: 5.4, geheim: 3.4 }[r.type] || 4.4; }
  }

  // Hoogtes: van de baas terug naar de ingang, en daarna de zijkamers
  const gapOf = (a, b) => CELL - (a.cx === b.cx ? a.hh + b.hh : a.hw + b.hw) - 1, steps = (gap, most) => randInt(0, max(0, min(most, gap - 2)), rng) * RISE;
  path.at(-1).base = 0;
  for (let i = length - 1; i >= 0; i--) {
    const r = path[i], to = path[i + 1], y = doorY(to, ...dir(to, r)) + (up ? -1 : 1) * (rng() < 0.55 ? steps(gapOf(r, to), 3) : 0);
    r.base = 0;
    r.base = y - doorY(r, ...r.next);
  }
  for (const r of rooms) if (r.base === undefined) {
    r.floor = r.from.floor;
    r.base = doorY(r.from, ...dir(r.from, r)) + (r.type === 'geheim' || rng() < 0.4 ? 0 : pick([-1, 1], rng) * steps(gapOf(r, r.from), 2));
  }

  // De tegels
  const minX = min(...rooms.map((r) => r.cx)), minY = min(...rooms.map((r) => r.cy)), w = (max(...rooms.map((r) => r.cx)) - minX + 1) * CELL, h = (max(...rooms.map((r) => r.cy)) - minY + 1) * CELL, n = w * h;
  const m = { w, h, rooms, path, up, floors: floor + 1, links: [], open: new Uint8Array(n), y: new Float32Array(n), gx: new Float32Array(n), gz: new Float32Array(n), ceil: new Float32Array(n), kind: new Uint8Array(n), owner: new Int16Array(n).fill(-1) };
  const put = (i, j, o) => { const k = j * w + i; m.open[k] = o.deep ? DEEP : FLOOR; m.y[k] = o.y; m.gx[k] = o.gx || 0; m.gz[k] = o.gz || 0; m.ceil[k] = o.ceil; m.kind[k] = o.kind ?? (o.gx || o.gz ? STAIR : ROOM); m.owner[k] = o.owner; };
  for (const r of rooms) {
    r.x = (r.cx - minX) * CELL + CELL / 2;
    r.y = (r.cy - minY) * CELL + CELL / 2;
    if (r.type === 'geheim') { // vlak achter de muur van de buurkamer, met één tegel als doorgang
      const f = r.from, [dx, dy] = dir(f, r);
      r.x = f.x + dx * (f.hw + r.hw + 3);
      r.y = f.y + dy * (f.hh + r.hh + 3);
      r.door = { x: f.x + dx * (f.hw + 1), y: f.y + dy * (f.hh + 1), dx, dy };
    }
    // Het eigen assenstelsel van de kamer: v wijst van de hoge kant af
    const v = r.hi ? [-r.hi[0], -r.hi[1]] : [0, 1], u = [v[1], -v[0]], turn = ([a, b]) => [a * u[0] + b * u[1], a * v[0] + b * v[1]];
    const at = SHAPES[r.plan]({ ...r, ways: r.ways?.map(turn) }), wild = rough && r.plan === 'vlak' && r.type !== 'raadsel' && r.type !== 'geheim' && r.type !== 'boss', cut = !rough && (r.plan === 'kuil' || r.plan === 'kloof');
    for (let j = -r.hh; j <= r.hh; j++) for (let i = -r.hw; i <= r.hw; i++) {
      if (wild && abs(i) > 2 && abs(j) > 2 && (abs(i) / (r.hw + 0.5)) ** 3 + (abs(j) / (r.hh + 0.5)) ** 3 > 0.72 + noise((r.x + i) * 0.45, (r.y + j) * 0.45, seed % 9973) * 0.75) continue;
      if (cut && abs(i) + abs(j) > r.hw + r.hh - 2) continue;
      const c = at(...turn([i, j]));
      if (c) put(r.x + i, r.y + j, { ...c, y: r.base + c.y, gx: (c.gu || 0) * u[0] + (c.gv || 0) * v[0], gz: (c.gu || 0) * u[1] + (c.gv || 0) * v[1], ceil: r.base + r.up, owner: r.id });
    }
    r.top = r.base + (r.drop || 0);
  }
  for (const r of rooms) {
    const f = r.from;
    if (!f) continue;
    const [dx, dy] = dir(f, r), side = r.type === 'geheim' ? 0 : 1, y0 = doorY(f, dx, dy), y1 = doorY(r, -dx, -dy), x = f.x + dx * (f.hw + 1), y = f.y + dy * (f.hh + 1), gap = abs(r.x - f.x) + abs(r.y - f.y) - (dx ? f.hw + r.hw : f.hh + r.hh) - 1, many = round(abs(y1 - y0) / RISE), from = Math.floor((gap - many) / 2), k = sign(y1 - y0);
    for (let t = 0; t < gap; t++) for (let s = -side; s <= side; s++) {
      const on = t >= from && t < from + many, c = t < from ? y0 : on ? y0 + k * RISE * (t - from + 0.5) : y1;
      put(x + dx * t + (dy ? s : 0), y + dy * t + (dx ? s : 0), { y: c, gx: on ? (k * dx * RISE) / TS : 0, gz: on ? (k * dy * RISE) / TS : 0, kind: on ? STAIR : HALL, ceil: c + (on ? 3.75 : 3.4), owner: -1 - r.id });
    }
    m.links.push({ a: f, b: r, dx, dy, x, y, gap, y0, y1, from, many });
  }
  if (rough) tidy(m, path[0]);
  return m;
}

/** Losse hoekjes van een grot waar je niet kunt komen, worden weer steen. */
function tidy(m, s) {
  const seen = new Uint8Array(m.w * m.h), list = [s.y * m.w + s.x];
  seen[list[0]] = 1;
  for (const k of list) for (const d of [1, -1, m.w, -m.w]) if (!seen[k + d] && m.open[k + d]) { seen[k + d] = 1; list.push(k + d); }
  for (let k = 0; k < seen.length; k++) if (!seen[k]) m.open[k] = WALL;
}

// ---------- Lopen ----------
const STEP = 0.65, NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Hoogte van een tegel aan de rand in richting (dx, dz). */
export const edgeY = (m, k, dx, dz) => m.y[k] + ((m.gx[k] * dx + m.gz[k] * dz) * TS) / 2;

/** Weet vanaf elke tegel de weg naar een andere tegel, ook over trappen. Zo komen vijanden en huurlingen overal. */
export class Paths {
  constructor(m, X, Z) {
    Object.assign(this, { m, X, Z, fields: [new Map(), new Map()], links: [new Uint8Array(m.w * m.h), new Uint8Array(m.w * m.h)], block: new Uint8Array(m.w * m.h) });
    for (let k = 0; k < m.open.length; k++) if (m.open[k]) NEAR.forEach(([dx, dz], d) => {
      const n = k + dx + dz * m.w;
      if (!m.open[n]) return;
      if (min(m.ceil[k], m.ceil[n]) - max(m.y[k], m.y[n]) > 1.5) this.links[1][k] |= 1 << d; // vliegen mag overal, als er maar lucht is
      if (m.open[k] === FLOOR && m.open[n] === FLOOR && abs(edgeY(m, k, dx, dz) - edgeY(m, n, -dx, -dz)) < STEP) this.links[0][k] |= 1 << d;
    });
  }
  tile(x, z) { return this.Z.at(z) * this.m.w + this.X.at(x); }
  /** Er is iets neergezet: reken alle routes opnieuw uit. */
  forget() { this.fields = [new Map(), new Map()]; }

  /** Aantal stappen vanaf elke tegel naar tegel k. */
  field(k, fly = false) {
    const memo = this.fields[+fly];
    let f = memo.get(k);
    if (f) return f;
    if (memo.size > 40) memo.clear();
    memo.set(k, (f = new Int16Array(this.m.open.length).fill(-1)));
    const links = this.links[+fly], list = [k], { w } = this.m;
    f[k] = 0;
    for (const c of list) for (let d = 0; d < 4; d++) {
      const n = c + NEAR[d][0] + NEAR[d][1] * w;
      if (f[n] >= 0 || !(links[n] & (1 << (d ^ 1))) || (!fly && this.block[n])) continue;
      f[n] = f[c] + 1;
      list.push(n);
    }
    return f;
  }
  /** Kun je in een rechte lijn van a naar b lopen? r = hoe breed je bent. */
  straight(ax, az, bx, bz, r, fly = false) {
    const D = Math.hypot(bx - ax, bz - az), n = Math.ceil(D / 0.35), sx = ((bz - az) / (D || 1)) * r, sz = ((ax - bx) / (D || 1)) * r, links = this.links[+fly], { w } = this.m;
    for (const q of r ? [-1, 1] : [0]) {
      let k = this.tile(ax + sx * q, az + sz * q);
      if (!links[k]) k = this.tile(ax, az);
      for (let i = 1; i <= n; i++) {
        const t = i / n, c = this.tile(ax + (bx - ax) * t + sx * q, az + (bz - az) * t + sz * q);
        if (c === k) continue;
        const dx = (c % w) - (k % w), dz = Math.floor(c / w) - Math.floor(k / w);
        if (abs(dx) + abs(dz) > 2 || (!fly && this.block[c])) return false;
        const go = (from, x, z) => links[from] & (1 << (x > 0 ? 0 : x < 0 ? 1 : z > 0 ? 2 : 3));
        if (dx && dz ? !(go(k, dx, 0) && go(k + dx, 0, dz) && go(k, 0, dz) && go(k + dz * w, dx, 0)) : !go(k, dx, dz)) return false;
        k = c;
      }
    }
    return true;
  }
  /** Waar moet je nu naartoe lopen om bij `to` te komen? Rechtdoor als dat kan, en anders via de volgende hoek of trap. */
  lead(from, to, r = 0.4, fly = false) {
    if (this.straight(from.x, from.z, to.x, to.z, r, fly)) return to;
    const a = this.tile(from.x, from.z), f = this.field(this.tile(to.x, to.z), fly), links = this.links[+fly], { w } = this.m;
    if (!(f[a] > 0)) return to;
    let best = null, k = a;
    for (let i = 0; i < 14 && f[k] > 0; i++) {
      let n = -1;
      for (let d = 0; d < 4; d++) if (links[k] & (1 << d)) { const c = k + NEAR[d][0] + NEAR[d][1] * w; if (f[c] === f[k] - 1 && (n < 0 || (best && c - k === best.d))) n = c; }
      if (n < 0) break;
      const q = { x: this.X(n % w), z: this.Z(Math.floor(n / w)), d: n - k };
      if (!this.straight(from.x, from.z, q.x, q.z, r, fly)) { // eerst netjes voor de doorgang gaan staan, anders blijf je aan de hoek haken
        const mid = { x: this.X(a % w), z: this.Z(Math.floor(a / w)) };
        if (!best) best = Math.hypot(mid.x - from.x, mid.z - from.z) > 0.15 ? mid : q;
        break;
      }
      best = q;
      k = n;
    }
    return best || to;
  }
}

/** Kleine verschillen per tegel, altijd dezelfde. */
export const vary = (i, j, s, a = 0, b = 1) => a + hash(i, j, s) * (b - a);
export const anyOf = (list, i, j, s) => list[Math.floor(hash(i, j, s) * list.length)];
export { rand };
