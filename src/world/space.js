// Botsingen en hoogtes. Een Space kent de grond (functie) en losse obstakels: cirkels en gedraaide rechthoeken.
export class Space {
  constructor(ground, cell = 6) {
    this.ground = ground;
    this.cell = cell;
    this.map = new Map();
    this.stamp = 0;
    this.firm = null; // grond voor wie niet over een afgrond mag; in een kerker is die daar zo hoog als een muur
    this.low = null; // onderkant van zwevend land: daaronder is er geen grond
    this.none = () => -6; // en dan val je tot hier
    this.roof = null; // hoogte van het plafond, voor wie een hoofd heeft dat hij kan stoten (e.head)
  }

  /** c: { x, z, r } of { x, z, hw, hd, rot } met top en (optioneel) bottom. */
  add(c) {
    c.bottom ??= -99;
    if (c.hw !== undefined) { c.co = Math.cos(c.rot || 0); c.si = Math.sin(c.rot || 0); }
    const R = c.r ?? Math.hypot(c.hw, c.hd), q = this.cell;
    c.R = R;
    c.cells = [];
    for (let i = Math.floor((c.x - R) / q); i <= Math.floor((c.x + R) / q); i++) for (let j = Math.floor((c.z - R) / q); j <= Math.floor((c.z + R) / q); j++) {
      const k = i * 100003 + j;
      if (!this.map.has(k)) this.map.set(k, []);
      this.map.get(k).push(c);
      c.cells.push(k);
    }
    return c;
  }

  remove(c) {
    for (const k of c.cells || []) { const l = this.map.get(k), i = l ? l.indexOf(c) : -1; if (i >= 0) l.splice(i, 1); }
  }

  /** Roept fn aan voor elk obstakel in de buurt; stopt zodra fn true teruggeeft. */
  near(x, z, r, fn) {
    const q = this.cell, s = ++this.stamp;
    for (let i = Math.floor((x - r) / q); i <= Math.floor((x + r) / q); i++) for (let j = Math.floor((z - r) / q); j <= Math.floor((z + r) / q); j++) {
      const l = this.map.get(i * 100003 + j);
      if (l) for (const c of l) if (c.stamp !== s) { c.stamp = s; if (fn(c)) return true; }
    }
    return false;
  }

  /** Hoogste vlak waarop je kunt staan, niet hoger dan y. */
  floorAt(x, z, y) {
    let best = this.low && y < this.low(x, z) ? this.none() : this.ground(x, z);
    this.near(x, z, 0.01, (c) => {
      if (c.top <= y && c.top > best && this.inside(c, x, z, 0.12)) best = c.top;
    });
    return best;
  }

  inside(c, x, z, pad = 0) {
    const dx = x - c.x, dz = z - c.z;
    if (c.r !== undefined) return dx * dx + dz * dz < (c.r + pad) ** 2;
    return Math.abs(dx * c.co - dz * c.si) < c.hw + pad && Math.abs(dx * c.si + dz * c.co) < c.hd + pad;
  }

  /** Is er een muur, boom of grond op dit punt? Door de spijlen van een leuning kun je heen kijken en schieten. */
  hit(x, y, z, pad = 0) {
    if (this.ground(x, z) > y && !(this.low && y < this.low(x, z))) return true;
    return this.near(x, z, pad + 0.01, (c) => c.top > y && c.bottom < y && !c.slats && this.inside(c, x, z, pad));
  }

  /** Vrij zicht tussen twee punten? */
  sees(ax, ay, az, bx, by, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.8);
    for (let i = 1; i < n; i++) { const t = i / n; if (this.hit(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t)) return false; }
    return true;
  }

  /**
   * Verplaatst e { x, y, z, r, h } en schuift langs muren. step = zo hoog mag een trede zijn, e.fit = hoe smal hij zich maakt tussen meubels.
   * Alleen wie `over` heeft (de speler en wie vliegt) komt boven een afgrond. Geeft terug of er iets in de weg stond.
   */
  move(e, dx, dz, step = 0.6) {
    const len = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(len / 0.4));
    const solid = (!e.over && this.firm) || this.ground, fit = e.fit ?? e.r, ground = this.low ? (x, z) => (e.y + (e.h || 1.7) < this.low(x, z) ? -99 : solid(x, z)) : solid;
    let bumped = false;
    for (let s = 0; s < n; s++) {
      const r = Math.min(e.r, 0.9), lim = e.y + step, q = r * 0.62;
      const x0 = e.x, z0 = e.z, top = e.head && this.roof ? Math.min(e.y + e.head, this.roof(x0, z0) - 0.3) : -99, low = (x, z) => top > -99 && this.roof(x, z) < top; // boven een deur is de muur gewoon dicht
      let nx = e.x + dx / n, nz = e.z + dz / n;
      if (dx) { const ex = nx + Math.sign(dx) * r; if (ground(ex, e.z - q) > lim || ground(ex, e.z) > lim || ground(ex, e.z + q) > lim || low(ex, e.z)) { nx = e.x; bumped = true; } }
      if (dz) { const ez = nz + Math.sign(dz) * r; if (ground(nx - q, ez) > lim || ground(nx, ez) > lim || ground(nx + q, ez) > lim || low(nx, ez)) { nz = e.z; bumped = true; } }
      e.x = nx;
      e.z = nz;
      this.near(e.x, e.z, fit + 0.01, (c) => {
        if (c.top <= lim || c.bottom >= e.y + (e.h || 1.7)) return;
        if (this.push(e, c, fit)) bumped = true;
      });
      if (ground(e.x, e.z) > lim && ground(x0, z0) <= lim) { e.x = x0; e.z = z0; bumped = true; } // een voorwerp duwt niemand een muur in
    }
    return bumped;
  }

  push(e, c, r = e.r) {
    const dx = e.x - c.x, dz = e.z - c.z;
    if (c.r !== undefined) {
      const R = c.r + r, d2 = dx * dx + dz * dz;
      if (d2 >= R * R) return false;
      const d = Math.sqrt(d2) || 0.001;
      e.x = c.x + (dx / d) * R;
      e.z = c.z + (dz / d) * R;
      return true;
    }
    const lx = dx * c.co - dz * c.si, lz = dx * c.si + dz * c.co, ox = c.hw + r - Math.abs(lx), oz = c.hd + r - Math.abs(lz);
    if (ox <= 0 || oz <= 0) return false;
    let px = 0, pz = 0;
    if (ox < oz) px = ox * (lx < 0 ? -1 : 1); else pz = oz * (lz < 0 ? -1 : 1);
    e.x += px * c.co + pz * c.si;
    e.z += -px * c.si + pz * c.co;
    return true;
  }

  /** Past iemand met straal r hier zonder ergens in te staan? */
  free(x, z, r, y, h = 1.7) {
    const ground = this.firm || this.ground;
    for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (ground(x + a, z + b) > y + 0.6 && !(this.low && y + h < this.low(x + a, z + b))) return false;
    return !this.near(x, z, r + 0.01, (c) => c.top > y + 0.6 && c.bottom < y + h && this.inside(c, x, z, r));
  }
}

/** Maakt obstakels van de blokken van een bouwwerk. Dunne en scheve onderdelen tellen niet mee. */
export function solidsOf(parts, x = 0, y = 0, z = 0, quarter = 0) {
  const out = [], co = [1, 0, -1, 0][quarter & 3], si = [0, 1, 0, -1][quarter & 3];
  for (const [w, h, d, px, py, pz, , , o] of parts) {
    if (o?.c === 0 || (o?.leaf && !o.c)) continue;
    if (o?.r && (o.r[0] || o.r[2]) && !o.c) continue;
    if (!o?.c && (Math.min(w, d) < 0.14 && Math.max(w, d) < 0.5 || h < 0.24 && Math.min(w, d) < 0.8)) continue;
    out.push({ x: px * co + pz * si + x, z: -px * si + pz * co + z, hw: w / 2, hd: d / 2, rot: (o?.r?.[1] || 0) + (quarter * Math.PI) / 2, bottom: py - h / 2 + y, top: py + h / 2 + y });
  }
  return out;
}
