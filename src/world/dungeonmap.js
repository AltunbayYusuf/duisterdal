// Bouwt de plattegrond van een kerker: een pad van kamers naar de eindbaas, met zijkamers met kisten.
import { mulberry, pick, randInt } from '../core/util.js';

const CELL = 18; // tegels per kamervak

export function dungeonMap(seed, length = 6, sides = 2) {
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
    let made = 0;
    for (let t = 0; t < 30 && made < sides; t++) {
      if (grow(pick(rooms.filter((r) => r.type === 'mobs'), rng), 'treasure')) made++;
    }
    if (made === sides) break;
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
    const size = () => (r.type === 'boss' ? 7 : r.type === 'mobs' ? randInt(4, 6, rng) : 3);
    r.hw = size();
    r.hh = size();
    carve(r.x - r.hw, r.y - r.hh, r.x + r.hw, r.y + r.hh);
    // Zuilen geven dekking tegen schutters.
    if (r.type === 'mobs' && r.hw > 4 && r.hh > 4) {
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) open[(r.y + sy * 3) * w + r.x + sx * 3] = 0;
    }
  }
  for (const r of rooms) {
    if (!r.from) continue;
    const a = r, b = r.from;
    carve(Math.min(a.x, b.x) - 1, Math.min(a.y, b.y) - 1, Math.max(a.x, b.x) + 1, Math.max(a.y, b.y) + 1);
  }
  return { w, h, open, rooms };
}
