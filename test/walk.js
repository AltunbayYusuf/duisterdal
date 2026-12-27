// Hulp voor de tests: loopt een kerker helemaal af, over trappen en bruggen heen en langs randen en afgronden.

/** Alle plekken waar je vanaf het begin kunt komen. up = zo hoog kun je stappen, down = zo diep mag je vallen. */
export function roam(D, { up = 0.62, down = 0.62, r = 0.36, q = 0.5, from = D.start } = {}) {
  const W = D.map.w * 6 + 40, x0 = D.X(0) - 5, z0 = D.Z(0) - 5, id = (x, z) => Math.round((z - z0) / q) * W + Math.round((x - x0) / q);
  const X = (k) => (k % W) * q + x0, Z = (k) => Math.floor(k / W) * q + z0, list = [id(from.x, from.z)], seen = new Map([[list[0], D.ground(from.x, from.z)]]);
  for (const a of list) for (const d of [1, -1, W, -W]) {
    const k = a + d, x = X(k), z = Z(k), h = seen.get(a);
    if (seen.has(k) || !D.open(x, z)) continue;
    const y = D.ground(x, z);
    if (y - h > up || h - y > down || !D.space.free(x, z, r, y)) continue;
    seen.set(k, y);
    list.push(k);
  }
  /** Kun je binnen `far` meter van dit ding staan, op ongeveer dezelfde hoogte? */
  const near = (o, far, high = 1.2) => { for (let a = -far; a <= far; a += q) for (let b = -far; b <= far; b += q) if (Math.hypot(a, b) <= far && Math.abs((seen.get(id(o.x + a, o.z + b)) ?? 1e9) - o.y) < high) return true; return false; };
  return { seen, near, X, Z };
}

/** Plekken waar je wel in kunt vallen, maar waar je zelfs springend niet meer uit komt. */
export function pitfalls(D) {
  const walk = roam(D).seen, fall = roam(D, { down: 99 }), out = [];
  for (const [k, y] of fall.seen) if (!walk.has(k)) { const p = { x: fall.X(k), z: fall.Z(k) }, free = roam(D, { up: 1.25, down: 99, from: p }).seen; let ok = false; for (const n of free.keys()) if (walk.has(n)) { ok = true; break; } if (!ok) out.push(`${p.x}, ${y}, ${p.z}`); }
  return out;
}

/** Laat de speler echt lopen, langs de weg die ook de vijanden kennen. Geeft terug of hij er kwam. */
export function hike(g, goal, each = () => {}, seconds = 120) {
  const { me } = g, dt = 1 / 30;
  for (let t = 0; t < seconds; t += dt) {
    const q = g.dungeon.paths.lead(me, goal, 0.4), L = Math.hypot(q.x - me.x, q.z - me.z) || 1;
    if (Math.hypot(goal.x - me.x, goal.z - me.z) < 0.6) return true;
    g.update(dt, { mx: (q.x - me.x) / L, mz: (q.z - me.z) / L, yaw: 0, pitch: 0, skill: -1 });
    me.hp = g.d.maxHp;
    each();
  }
  return false;
}
