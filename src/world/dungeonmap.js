// Bouwt de plattegrond van een kerker: een pad van kamers naar de eindbaas, met zijkamers met kisten,
// kamers met een raadsel en geheime kamertjes achter een dunne muur.
import { mulberry, pick, randInt } from '../core/util.js';

const CELL = 18; // tegels per kamervak

export function dungeonMap(seed, length = 6, sides = 2, puzzles = 0, secrets = 0) {
  const rng = mulberry(seed);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const key = (x, y) => `${x},${y}`;
  let rooms, used;

  const grow = (from, type) => {
    const free = dirs.filter(([dx, dy]) => !used.has(key(from.cx + dx, from.cy + dy)));
    if (!free.length) return null;
    const [dx, dy] = pick(free, rng);
    const room = { cx: from.cx + dx, cy: from.cy + dy, from, type };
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

  const minX = Math.min(...rooms.map((r) => r.cx)), minY = Math.min(...rooms.map((r) => r.cy));
  const w = (Math.max(...rooms.map((r) => r.cx)) - minX + 1) * CELL;
  const h = (Math.max(...rooms.map((r) => r.cy)) - minY + 1) * CELL;
  const open = new Uint8Array(w * h);
  const carve = (x0, y0, x1, y1) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) open[y * w + x] = 1;
  };

  for (const r of rooms) {
    r.x = (r.cx - minX) * CELL + CELL / 2;
    r.y = (r.cy - minY) * CELL + CELL / 2;
    const size = () => ({ boss: 7, raadsel: 4, geheim: 2 }[r.type] || (r.type === 'mobs' ? randInt(4, 6, rng) : 3));
    r.hw = size();
    r.hh = size();
    if (r.type === 'geheim') { // vlak achter de muur van de buurkamer, met één tegel als doorgang
      const f = r.from, dx = r.cx - f.cx, dy = r.cy - f.cy;
      r.x = f.x + dx * (f.hw + r.hw + 3);
      r.y = f.y + dy * (f.hh + r.hh + 3);
      r.door = { x: f.x + dx * (f.hw + 1), y: f.y + dy * (f.hh + 1), dx, dy };
    }
    carve(r.x - r.hw, r.y - r.hh, r.x + r.hw, r.y + r.hh);
    // Zuilen geven dekking tegen schutters.
    if (r.type === 'mobs' && r.hw > 4 && r.hh > 4) {
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) open[(r.y + sy * 3) * w + r.x + sx * 3] = 0;
    }
  }
  for (const r of rooms) {
    if (!r.from) continue;
    const a = r, b = r.from, s = r.type === 'geheim' ? 0 : 1;
    carve(Math.min(a.x, b.x) - s, Math.min(a.y, b.y) - s, Math.max(a.x, b.x) + s, Math.max(a.y, b.y) + s);
  }
  return { w, h, open, rooms };
}
