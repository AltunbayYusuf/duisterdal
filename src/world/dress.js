// De aankleding van een kerker: welke meubels en decorstukken horen bij welke verdieping, en waar komen ze te staan.
// De stukken zelf staan in furniture.js. Paden tussen de deuren blijven altijd vrij.
import * as THREE from 'three';
import { DEEP, TS } from './dungeonmap.js';
import { SIDES } from './masonry.js';
import { PIECES, RELIEFS } from './furniture.js';
import { Builder, shade, sharedGeo } from '../gfx/build.js';
import { glowing, solid } from '../gfx/material.js';
import { T } from '../gfx/textures.js';
import { gear } from '../gfx/gears.js';
import { hash, rand, randInt, shuffle } from '../core/util.js';
import * as isles from '../isles/rooms.js';
import { puff } from '../gfx/skykit.js';

/** Naar welke kant een stuk gedraaid wordt als het tegen muur 0 tot 3 staat. */
const QUARTER = [0, 2, 1, 3], { abs, hypot } = Math;

/**
 * Per soort verdieping: wat er tegen de muur staat, wat vrij in de zaal staat, wat er los bij ligt, wat er aan de muur
 * hangt, wat er op de vloer ligt en wat er aan het plafond hangt. Bij elk stuk staat hoeveel er ongeveer komen.
 */
const SETS = {
  mijn: { muur: { erts: [1, 3], stapel: [1, 1], gereedschap: [1, 1] }, vrij: { mijnkar: [1, 1] }, los: { mijnlamp: [1, 1], staander: [1, 2] }, plafond: { druip: [2, 4] } },
  kamp: { muur: { wapens: [1, 1], stapel: [0, 1], trommel: [0, 1], slaapplek: [1, 2] }, vrij: { kampvuur: [1, 1], tent: [1, 2] }, los: { totem: [1, 1] }, hangt: { banier: [1, 3] }, plafond: { kooi: [0, 1], druip: [1, 2] } },
  hof: { muur: { goud: [1, 2], wapens: [1, 1], schedels: [1, 2] }, vrij: { totem: [0, 1] }, los: { vuurkorf: [1, 2] }, hangt: { banier: [3, 4] }, plafond: { kooi: [1, 2], druip: [1, 2] } },

  boom: { muur: { bankje: [2, 3], varens: [2, 3] }, vrij: { maanstraal: [1, 1] }, plafond: { wortel: [3, 6] } },
  web: { muur: { prooi: [1, 1], bankje: [1, 2] }, vrij: { eieren: [0, 1] }, hangt: { web: [3, 5] }, plafond: { cocon: [2, 4], spin: [1, 2], wortel: [1, 2] } },
  eieren: { muur: { prooi: [1, 2], bankje: [1, 1] }, vrij: { eieren: [2, 3] }, hangt: { web: [2, 4] }, plafond: { cocon: [3, 5], spin: [1, 3] } },

  voorhof: { muur: { waterval: [0, 1], varens: [2, 3] }, vrij: { kikker: [1, 1], omgevallen: [0, 1], zonnestraal: [1, 1] }, los: { zuilstomp: [0, 1] }, hangt: { klimop: [3, 5] }, plafond: { lianen: [2, 4] } },
  water: { muur: { waterval: [1, 2], varens: [1, 2], zuilstomp: [0, 1] }, vrij: { kikker: [1, 2] }, los: { offerschaal: [1, 2] }, hangt: { klimop: [2, 4] }, plafond: { lianen: [1, 3] } },
  heilig: { muur: { goud: [1, 1], waterval: [0, 1] }, vrij: { altaar: [1, 1], kikker: [0, 1] }, los: { offerschaal: [2, 2], kaarsen: [1, 2] }, hangt: { banier: [2, 3], klimop: [1, 2] }, plafond: { lianen: [1, 2] } },

  graf: { muur: { mummiekist: [2, 3], urnen: [1, 2], zandhoop: [1, 2] }, vrij: { sarcofaag: [1, 2] }, los: { kaarsen: [1, 1] }, hangt: { web: [1, 2] } },
  wacht: { muur: { wachter: [2, 4], urnen: [1, 1], zandhoop: [1, 1] }, vrij: { obelisk: [1, 2] }, los: { vuurkorf: [1, 1] }, hangt: { banier: [1, 2] }, plafond: { ketting: [0, 1] } },
  zon: { muur: { wachter: [1, 2], goud: [1, 2], mummiekist: [1, 1] }, vrij: { sarcofaag: [1, 1], zonnestraal: [1, 1] }, los: { obelisk: [1, 1], vuurkorf: [1, 1] }, hangt: { banier: [1, 2] } },

  crypte: { muur: { ijsridder: [1, 2], sneeuwhoop: [1, 2] }, vrij: { graf: [2, 3] }, los: { kaarsen: [1, 2] }, hangt: { flard: [0, 1] }, plafond: { pegels: [2, 4] } },
  schip: { muur: { orgel: [1, 1], engel: [0, 1], sneeuwhoop: [0, 1] }, vrij: { bank: [3, 6] }, los: { kaarsen: [1, 2] }, hangt: { glasraam: [2, 4] }, plafond: { luchter: [1, 2], pegels: [0, 1] } },
  koepel: { muur: { ijsridder: [1, 1], engel: [1, 1] }, vrij: { engel: [0, 1], bank: [0, 2] }, los: { kaarsen: [1, 2] }, hangt: { glasraam: [2, 4], banier: [1, 1] }, plafond: { luchter: [1, 2], pegels: [1, 1] } },

  post: { muur: { wapens: [1, 2], stapel: [0, 1], basalt: [0, 1] }, vrij: { tafel: [1, 1] }, los: { vuurkorf: [1, 2] }, hangt: { banier: [2, 3] }, plafond: { ketting: [2, 3], kooi: [0, 1] } },
  smidse: { muur: { oven: [1, 1], lavaval: [0, 1], wapens: [1, 1], stapel: [0, 1] }, vrij: { aambeeld: [1, 2] }, plafond: { ketting: [3, 5], kooi: [0, 1] } },
  hol: { muur: { lavaval: [1, 1], goud: [1, 2], basalt: [1, 2], schedels: [0, 1] }, vrij: { drakenei: [1, 2], ribben: [0, 1], schedeldraak: [0, 1] }, plafond: { ketting: [1, 2] } },

  cellen: { muur: { cel: [2, 3], schedels: [0, 1] }, vrij: { tafel: [0, 1] }, los: { kaarsen: [1, 2] }, hangt: { geketend: [1, 2], flard: [1, 1] }, plafond: { ketting: [2, 3], kooi: [1, 1] } },
  spiegels: { muur: { spiegel: [2, 4], boeken: [1, 2] }, vrij: { runecirkel: [1, 1] }, los: { kristal: [1, 1] }, hangt: { flard: [0, 1] }, plafond: { zweefsteen: [1, 2] } },
  troon: { muur: { boeken: [1, 1], spiegel: [1, 1], schedels: [1, 1] }, vrij: { runecirkel: [1, 1] }, los: { kristal: [1, 2], vuurkorf: [1, 1] }, hangt: { flard: [2, 4] }, plafond: { zweefsteen: [1, 3], ketting: [0, 1] } },

  dek: { muur: { stapel: [1, 2], anker: [0, 1] }, vrij: { stuurrad: [0, 1] }, los: { touw: [1, 2] }, hangt: { banier: [0, 1] }, plafond: { scheepslamp: [1, 2], takel: [1, 3], net: [0, 1] } },
  kanonnen: { muur: { kanon: [2, 3], hangmat: [1, 1] }, vrij: { tafel: [0, 1] }, los: { touw: [1, 1], stapel: [0, 1] }, plafond: { scheepslamp: [1, 2], net: [1, 1], takel: [0, 1] } },
  ruim: { muur: { lek: [1, 2], anker: [0, 1], goud: [1, 1] }, vrij: { koraal: [1, 2] }, los: { wier: [2, 3], stapel: [0, 1] }, plafond: { kwal: [1, 3], scheepslamp: [1, 1], takel: [0, 1] } },

  ...isles.SETS,
};
/** De kleine kamers: de ingang en de schatkamers krijgen maar een paar dingen. */
const SMALL = { muur: 1, vrij: 0, los: 1, hangt: 2, plafond: 1 };
/** Wat er hoog in een bazenkamer hangt: aan de zijmuren en aan het plafond. */
const HALLS = {
  cave: [['banier', 1.9], ['kooi', 'druip', 'ketting']], nest: [['web', 1.2], ['cocon', 'wortel', 'cocon']], temple: [['banier', 1.9], ['lianen', 'lianen']], tomb: [['banier', 1.9], ['ketting']],
  ice: [['glasraam', 1.4], ['luchter', 'pegels']], fire: [['banier', 1.9], ['ketting', 'kooi', 'ketting']], shadow: [['flard', 1.9], ['zweefsteen', 'ketting']], wrak: [['banier', 1.9], ['scheepslamp', 'takel', 'net']],
  ...isles.HALLS,
};
/** Wat er in de gangen hangt. */
const ABOVE = { mijn: 'druip', kamp: 'druip', boom: 'wortel', web: 'wortel', eieren: 'wortel', voorhof: 'lianen', water: 'lianen', crypte: 'pegels', schip: 'pegels', ...isles.ABOVE };
/** Een loper op de vloer van de gangen. */
const RUNNER = new Set(['heilig', 'zon', 'schip', 'koepel', 'spiegels', 'troon', ...Object.keys(isles.SETS).filter((k) => isles.SETS[k].loper)]);

class Dresser {
  constructor(D, floor) {
    const look = D.look(floor), { theme } = D;
    Object.assign(this, { D, look, theme, high: [] });
    this.c = { rng: D.rng, look, stone: look.wall, trim: look.trim, wallT: look.wallT, trimT: theme.trimT, torch: theme.torch, flame: theme.flame || '#ffd88a', cloth: theme.cloth || ['#8a3a2e', '#e8bd4a'], emblem: theme.emblem || T.RUNE };
  }

  // ---------- Neerzetten ----------
  /** Zet een stuk neer op plek p { x, y, z, k }, een aantal kwartslagen gedraaid. */
  place(name, p, q = 0, { y = 0, from = PIECES } = {}) {
    const { D } = this, s = from[name]({ ...this.c, h: D.map.ceil[p.k] - p.y, y }), co = [1, 0, -1, 0][q], si = [0, 1, 0, -1][q], at = (x, z) => [p.x + x * co + z * si, p.z - x * si + z * co], b = new Builder().parts(s.parts);
    for (const [w, h, x, v, z, color, tex] of s.cross || []) b.cross(w, h, x, v, z, color, tex, 0.3);
    D.deco.add(b, p.x, p.y, p.z, q);
    for (const [x, z, ...n] of s.solid || []) {
      const [X, Z] = at(x, z), o = n.length > 2 ? { x: X, z: Z, hw: n[q & 1], hd: n[1 - (q & 1)], top: p.y + n[2] } : { x: X, z: Z, r: n[0], top: p.y + n[1] };
      D.space.add(o);
      if (o.top > p.y + 1) this.avoid(o);
    }
    for (const [x, v, z, color, power, range, fire] of s.lights || []) {
      const [X, Z] = at(x, z);
      D.lights.push({ x: X, y: p.y + v, z: Z, color, power, range, flicker: !!fire, low: !fire && power < 9 });
      if (fire) D.fires.push({ x: X, y: p.y + fire + 0.2, z: Z, color });
    }
    if (s.beam) this.beam(p, s.beam);
    for (const o of s.spin || []) this.spin(o, ...at(o.x, o.z), p.y + o.y, (q * Math.PI) / 2);
    return s;
  }
  /** Een onderdeel dat echt draait, of met `swing` heen en weer zwaait. s = grootte. */
  spin({ parts, s = 1, axis = 'z', speed, swing }, x, z, y, rot) {
    const { D } = this, g = new THREE.Group(), m = new THREE.Mesh(sharedGeo(parts), solid);
    m.receiveShadow = true;
    m.scale.setScalar(s);
    g.position.set(x, y, z);
    g.rotation.y = rot;
    g.add(m);
    g.userData.tick = (dt, t) => { m.rotation[axis] = swing ? Math.sin(t * speed) * swing : m.rotation[axis] + dt * speed; };
    D.group.add(g);
    D.moving.push(g);
  }
  /** Hier kun je niet doorheen, dus vijanden lopen eromheen. */
  avoid({ x, z, r, hw, hd }) {
    const { D } = this, m = D.map, t = D.tile(x, z);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const k = t + a + b * m.w, dx = abs(D.X(k % m.w) - x), dz = abs(D.Z(Math.floor(k / m.w)) - z); if (r ? hypot(dx, dz) < r + 0.25 : dx < hw + 0.25 && dz < hd + 0.25) D.paths.block[k] = 1; }
  }
  /** Een straal licht door een gat in het plafond. */
  beam(p, { color, w }) {
    const { D } = this, h = D.map.ceil[p.k] - p.y;
    for (const [s, o] of [[1, 0.05], [0.62, 0.07]]) { const g = new THREE.Mesh(new THREE.CylinderGeometry(w * s * 0.7, w * s * 1.1, h, 6, 1, true), glowing(color, 0.9, o)); g.position.set(p.x, p.y + h / 2, p.z); g.rotation.y = 0.4; D.group.add(g); }
    D.deco.box([w * 1.7, 0.06, w * 1.5, p.x, p.y + h - (D.theme.style === 'rots' ? 0.9 : 0.05), p.z, color, T.PLAIN, { glow: 1.1 }]);
  }

  // ---------- Plekken zoeken ----------
  plots(r) { return shuffle([...this.D.plots(r)], this.D.rng); }
  /** Hangt of staat er nog niets aan deze kant van tegel p? */
  bare(p, d) { const { D } = this, [dx, dz] = SIDES[d]; return p && p.walls.includes(d) && !D.plain.has(p.k * 4 + d) && !D.hiddenAt(p.k + dx + dz * D.map.w, dx, dz); }

  /** Tegen een muur, met zoveel tegels links en rechts ook vrij. */
  wall(r, name, n) {
    const { D } = this, { w } = D.map, wide = name === 'orgel' || name === 'hangmat' ? 1 : 0, by = new Map(D.plots(r).map((p) => [p.k, p]));
    for (const p of this.plots(r)) {
      if (n <= 0) return;
      const d = p.walls[0];
      if (p.walls.length !== 1 || p.drops.length) continue;
      const step = SIDES[d][0] ? w : 1, row = Array.from({ length: 2 * wide + 1 }, (_, i) => by.get(p.k + (i - wide) * step));
      if (!row.every((q) => this.bare(q, d) && !q.lane && q.y === p.y && D.vacant(q))) continue;
      if (this.stands(p, 1.6)) continue;
      for (const q of row) { D.claim(q); D.plain.add(q.k * 4 + d); D.bare.add(q.k * 4 + d); }
      D.bare.add((p.k + (wide + 1) * step * (d === 1 || d === 2 ? -1 : 1)) * 4 + d);
      this.high.push(p);
      this.place(name, this.out(p, d), QUARTER[d]);
      n--;
    }
  }
  /** Een rotswand is scheef: daar moet alles een stukje naar voren. */
  out(p, d) { const [dx, dz] = SIDES[d], far = this.theme.style === 'rots' ? 0.2 : 0; return { ...p, x: p.x - dx * far, z: p.z - dz * far }; }
  stands(p, far) { return this.high.some((q) => abs(q.x - p.x) + abs(q.z - p.z) < far); }

  /** Vrij in de zaal. pad = zoveel tegels eromheen moeten ook leeg zijn. */
  open(r, name, n, pad, q = null) {
    const { D } = this, { w } = D.map, by = new Map(D.plots(r).map((p) => [p.k, p]));
    for (const p of this.plots(r)) {
      if (n <= 0) return;
      let ok = pad > 0 || p.walls.length < 2;
      for (let a = -pad; a <= pad && ok; a++) for (let b = -pad; b <= pad && ok; b++) { const o = by.get(p.k + a + b * w); ok = !!o && !o.lane && o.y === p.y && !D.used[o.k]; }
      if (!ok || p.drops.length) continue;
      D.claim(p, pad);
      this.place(name, p, q ?? (p.walls.length ? QUARTER[p.walls[0]] : randInt(0, 3, D.rng)));
      n--;
    }
  }

  /** Aan de muur, boven de hoofden: dat mag ook boven een pad. */
  hang(r, name, n) {
    for (const p of this.plots(r)) {
      if (n <= 0) return;
      const d = p.walls[0];
      if (p.walls.length !== 1 || !this.bare(p, d) || this.stands(p, 2.6) || this.D.map.ceil[p.k] - p.y < (name === 'glasraam' ? 4.9 : 3.6)) continue;
      this.D.plain.add(p.k * 4 + d);
      this.high.push(p);
      this.place(name, this.out(p, d), QUARTER[d]);
      n--;
    }
  }

  /** Aan het plafond, nooit lager dan tweeënhalve meter. Boven een afgrond kan ook. */
  ceiling(r, name, n, taken) {
    const { D } = this, m = D.map, list = this.plots(r).filter((p) => !p.walls.length);
    if (r.plan === 'kloof') for (let j = r.y - r.hh + 1; j < r.y + r.hh; j++) for (let i = r.x - r.hw + 1; i < r.x + r.hw; i++) { const k = j * m.w + i; if (m.open[k] === DEEP) list.push({ i, j, k, x: D.X(i), z: D.Z(j), y: m.y[k] }); }
    for (const p of shuffle(list, D.rng)) {
      if (n <= 0) return;
      if (m.ceil[p.k] - p.y < 3.8 || taken.some((q) => hypot(q.x - p.x, q.z - p.z) < 2.9)) continue;
      taken.push(p);
      this.place(name, p, randInt(0, 3, D.rng));
      n--;
    }
  }
}

/** Kleedt een kamer aan. away wijst van de ingang naar achteren. */
export function dressRoom(D, r, away) {
  const d = new Dresser(D, r.floor), set = SETS[d.look.dress], { rng } = D;
  if (!set) return;
  if (r.type === 'boss') return hall(d, r, away);
  const small = r.type !== 'mobs', many = (kind, [a, b], i) => (small ? (i < SMALL[kind] ? Math.min(1, b) : 0) : randInt(a, b, rng)), face = away[1] < 0 ? 0 : away[1] > 0 ? 2 : away[0] < 0 ? 1 : 3, taken = [], each = (kind, fn) => (small ? shuffle(Object.entries(set[kind] || {}), rng) : Object.entries(set[kind] || {})).forEach(([name, n], i) => { const c = many(kind, n, i); if (c > 0 && !(name === 'orgel' && D.organ)) fn(name, c); });
  each('muur', (name, n) => { d.wall(r, name, n); if (name === 'orgel') D.organ = true; });
  each('vrij', (name, n) => d.open(r, name, n, 1, name === 'bank' ? (face + 2) % 4 : null));
  each('hangt', (name, n) => d.hang(r, name, n));
  each('los', (name, n) => d.open(r, name, n, 0));
  each('plafond', (name, n) => d.ceiling(r, name, n, taken));
  if (r.plan === 'kloof') depths(d, r);
  D.paths.forget(); // er staan nu dingen in de weg
}

/** Een bazenkamer: alles hangt hoog, zodat de strijd blijft zoals hij was. */
function hall(d, r, away) {
  const { D } = d, m = D.map, theme = D.def.theme, [[flag, y], above] = HALLS[theme] || HALLS.cave, spot = (i, j) => ({ i, j, k: j * m.w + i, x: D.X(i), z: D.Z(j), y: r.base });
  SIDES.forEach(([dx, dz], s) => {
    if (dx === away[0] && dz === away[1]) return d.place(theme, { ...spot(r.x + dx * r.hw, r.y + dz * r.hh), y: r.base - 0.7 }, QUARTER[s], { from: RELIEFS });
    for (const t of [-5, 0, 5]) { const i = r.x + dx * r.hw + (dz ? t : 0), j = r.y + dz * r.hh + (dx ? t : 0); if (!m.open[(j + dz) * m.w + i + dx]) d.place(flag, d.out(spot(i, j), s), QUARTER[s], { y }); }
  });
  [[-4, -4], [4, 4], [4, -4], [-4, 4], [0, 0]].forEach(([a, b], i) => { if (above[i % above.length] && (i < 4 || above.length > 2)) d.place(above[i % above.length], spot(r.x + a, r.y + b), i % 4); });
  if (theme === 'shadow' || theme === 'cave' || theme === 'ice') runner(d, spot(r.x, r.y), away[0] ? 1 : 0, r.hh * TS * 1.7, 3);
}
function runner({ D, c, theme }, p, q, long, wide) {
  const [a, b] = c.cloth, box = (w, x, y, col, tex) => D.deco.box(q ? [long, 0.03, w, p.x, p.y + y, p.z + x, col, tex, { flat: true }] : [w, 0.03, long, p.x + x, p.y + y, p.z, col, tex, { flat: true }]);
  box(wide, 0, 0.012, theme.carpet ? '#ffffff' : a, theme.carpet ? T.CARPET : T.CLOTH);
  for (const s of [-1, 1]) box(0.12, (s * wide) / 2, 0.014, b, T.CLOTH);
}

/** Wat er in een afgrond gebeurt: vallend water of lava, rotsen, ijsschotsen en drijvend hout. */
const FALLS = { water: ['#8fe8e4', T.FALL, '#4fe0d0', 0.12], gif: ['#a8e85a', T.FALL, '#8fe84a', 0.2], lava: ['#ffffff', T.LAVA, '#ff6a1f', 0], zee: ['#7ae0d8', T.FALL, '#5fffe0', 0.14], leegte: ['#9a5cf0', T.FALL, '#a85aff', 0.5], mist: ['#a8dcf8', T.ICE, '#8fd8ff', 0.1], raderen: ['#fff0dc', T.FALL, '#ffc88a', 0.3], spiegels: ['#e4dcff', T.FALL, '#d0c8ff', 0.4], stekels: ['#e0b070', T.SAND, '#ffb45a', 0], wolken: ['#ffffff', T.CLOTH, '#cfe0ff', 0.4] };
const COGS = ['#a8784a', '#8a6248', '#6f8a78'].map((c, i) => gear(1, 0.24, c, { axis: 'y', n: 12 + i * 4 }));
function depths(d, r) {
  const { D, c } = d, m = D.map, kind = D.theme.deep || 'water', [color, tex, light, glow] = FALLS[kind], spots = [], floor = [];
  for (let j = r.y - r.hh; j <= r.y + r.hh; j++) for (let i = r.x - r.hw; i <= r.x + r.hw; i++) {
    const k = j * m.w + i;
    if (m.open[k] !== DEEP) continue;
    floor.push([D.X(i), m.y[k] - D.down, D.Z(j)]);
    SIDES.forEach(([dx, dz], s) => { const u = dx ? m.w : 1; if ([-u, 0, u].every((q) => m.open[k + q] === DEEP && !m.open[k + q + dx + dz * m.w])) spots.push({ k, s, x: D.X(i), z: D.Z(j), y: m.y[k] }); });
  }
  const used = [];
  for (const p of shuffle(spots, D.rng)) {
    if (used.length > 1) break;
    if (used.some((q) => abs(q.x - p.x) + abs(q.z - p.z) < 7)) continue;
    used.push(p);
    const [dx, dz] = SIDES[p.s], w = rand(1.1, 2.2, D.rng), top = rand(1.6, 3, D.rng), H = top + D.down, x = p.x + dx * 0.56, z = p.z + dz * 0.56, box = (a, h, b, off, y, col, t, o) => D.deco.box(dx ? [b, h, a, x - dx * off, y, z, col, t, o] : [a, h, b, x, y, z - dz * off, col, t, o]);
    box(w, H, 0.12, 0, p.y + top - H / 2, color, tex, { flat: true, glow });
    box(w * 0.5, H * 0.96, 0.1, 0.1, p.y + top - H * 0.52, kind === 'lava' ? '#ffd890' : '#ffffff', tex, { flat: true, glow: glow * 1.5 });
    box(w + 0.8, 0.5, 0.7, 0, p.y + top + 0.16, shade(c.stone, 0.9), D.theme.wall);
    for (const s of [-1, 1]) D.deco.box([0.5, 0.8, 0.5, x + (dx ? 0 : s * (w / 2 + 0.2)), p.y + top - 0.2, z + (dx ? s * (w / 2 + 0.2) : 0), shade(c.stone, 0.95), D.theme.wall, { r: [0.1, 0.4, 0.1] }]);
    for (const q of [top - 1, -D.down * 0.6]) D.lights.push({ x: x - dx, y: p.y + q, z: z - dz, color: light, power: kind === 'lava' ? 15 : 9, range: 11, low: true });
  }
  for (const [x, y, z] of shuffle(floor, D.rng).slice(0, 14)) {
    const s = rand(0.6, 1.2, D.rng), a = D.rng() * 3;
    if (kind === 'water' || kind === 'gif') D.deco.box([s, 0.04, s * 0.9, x, y + 0.05, z, '#4f9a45', T.LEAVES, { leaf: true, flat: true, r: [0, a, 0] }]);
    else if (kind === 'lava') D.deco.box([s, 0.4, s * 0.8, x, y + 0.08, z, '#3a2c2c', T.MAGMA, { r: [0.1, a, 0.1] }]);
    else if (kind === 'zee') D.deco.box([s * 1.4, 0.12, 0.34, x, y + 0.05, z, '#7a5a3a', T.PLANK, { r: [0.05, a, 0.08] }]);
    else if (kind === 'mist') D.deco.box([s * 1.3, 0.3, s, x, y + 0.1, z, '#c8ecff', T.ICE, { r: [0.08, a, 0.06] }]);
    else if (kind === 'raderen') { if (s > 0.9) d.spin({ parts: COGS[Math.floor(a)], s: s * 1.7, axis: 'y', speed: a - 1.5 }, x, z, y + 0.5 + s, 0); }
    else if (kind === 'spiegels') D.deco.box([s * 0.7, s * 2, 0.1, x, y + s * 0.7, z, a > 1.5 ? '#dce8fa' : '#f4d4e8', a > 1.5 ? T.MIRROR : T.FACET, { r: [0.3, a, 0.4], glow: 0.3 }]);
    else if (kind === 'wolken') D.deco.parts(puff(x, y + 0.35 * s, z, s * 0.8, a > 1.5 ? '#ffffff' : '#e2ecfb').map((q) => [...q.slice(0, 8), { glow: 0.12 }]));
    else if (kind === 'stekels') D.deco.add(new Builder().parts(PIECES.schedels(c).parts), x, y, z, Math.floor(a), 0.8);
  }
}

/** Gangen: rails in de mijn, een loper in een paleis, en hier en daar iets aan het plafond. */
export function dressHall(D, l, flat) {
  const d = new Dresser(D, l.b.floor), kind = d.look.dress, { dx, dy } = l, q = dx ? 1 : 0, m = D.map, p = (t, side = 0) => { const i = l.x + dx * t + (dy ? side : 0), j = l.y + dy * t + (dx ? side : 0), k = j * m.w + i; return { i, j, k, x: D.X(i), z: D.Z(j), y: m.y[k] }; };
  if (!SETS[kind]) return;
  if (kind === 'mijn') for (const t of flat) d.place('rails', p(t), q);
  if (RUNNER.has(kind)) for (const t of flat) runner(d, p(t), q, TS, 1.5);
  if (ABOVE[kind]) for (const t of flat) if (D.rng() < 0.3) d.place(ABOVE[kind], p(t, randInt(-1, 1, D.rng)), 0);
  if (kind === 'web' || kind === 'eieren') for (const t of flat) if (D.rng() < 0.4) d.place('web', { ...p(t, 1), y: p(t).y - 0.2 }, dx ? 2 : 3);
}

/** Zet iets in de nissen die de metselaar heeft uitgespaard. */
export function dressWalls(D) {
  for (const n of D.niches) {
    const { x, y, z, seed: w } = n, q = n.nx ? (n.nx > 0 ? 1 : 3) : n.nz > 0 ? 0 : 2, b = new Builder(), kind = D.def.theme, flame = D.theme.flame || '#ffd88a', put = (parts) => b.parts(parts), skull = (s) => [[0.3 * s, 0.26 * s, 0.3 * s, 0, 0.19 * s, 0, '#e4d8bc', T.BONE], [0.2 * s, 0.1 * s, 0.22 * s, 0, 0.05 * s, 0.05, '#c8bca0', T.BONE], [0.08 * s, 0.08 * s, 0.05, -0.08 * s, 0.2 * s, 0.14 * s, '#1c1512'], [0.08 * s, 0.08 * s, 0.05, 0.08 * s, 0.2 * s, 0.14 * s, '#1c1512']], candles = [[-0.24, 0.3], [0.2, 0.42], [0.3, 0.2]].flatMap(([a, h]) => [[0.1, h, 0.1, a, h / 2, 0, '#efe6d2', T.BONE], [0.05, 0.11, 0.05, a, h + 0.06, 0, flame, T.PLAIN, { glow: 2.2 }]]);
    if (isles.NICHES[kind]) put(isles.NICHES[kind](w, candles));
    else if (kind === 'ice') put(w < 0.6 ? candles : [[0.34, 0.5, 0.26, 0, 0.25, 0, '#c8dcec', T.STONE], [0.2, 0.22, 0.2, 0, 0.6, 0, '#c8dcec', T.STONE], [0.6, 0.4, 0.06, 0, 0.5, -0.1, '#d8ecfa', T.FEATHER]]);
    else if (kind === 'tomb') put(w < 0.5 ? [[0.36, 0.5, 0.34, 0, 0.25, 0, '#d8c49a', T.SANDSTONE], [0.38, 0.1, 0.36, 0, 0.3, 0, '#3f7fb8', T.CLOTH], [0.26, 0.26, 0.26, 0, 0.62, 0, '#ffcf3e', T.METAL]] : candles);
    else if (kind === 'temple') put(w < 0.5 ? [[0.4, 0.3, 0.34, 0, 0.16, 0, '#ffcf3e', T.METAL, { glow: 0.2 }], [0.44, 0.18, 0.3, 0, 0.38, 0.03, '#ffcf3e', T.METAL, { glow: 0.2 }], [0.1, 0.1, 0.1, -0.14, 0.5, 0.04, '#2f8a7a'], [0.1, 0.1, 0.1, 0.14, 0.5, 0.04, '#2f8a7a']] : candles);
    else if (kind === 'shadow') put(w < 0.4 ? [...skull(1.2), ...candles.slice(4)] : w < 0.7 ? [[0.74, 0.42, 0.28, 0, 0.21, 0, '#ffffff', T.BOOKS]] : candles);
    else put(w < 0.5 ? skull(1.3) : [[0.4, 0.36, 0.38, 0, 0.3, 0, '#8a909c', T.METAL], [0.42, 0.08, 0.4, 0, 0.14, 0, '#c9a24a', T.METAL], [0.28, 0.06, 0.05, 0, 0.3, 0.19, '#1c1512'], [0.08, 0.3, 0.3, 0, 0.6, -0.02, '#c8402e', T.FEATHER]]);
    D.deco.add(b, x, y, z, q);
    if (hash(Math.round(x * 7), Math.round(z * 7), 9) < 0.8) D.lights.push({ x: x + n.nx * 0.3, y: y + 0.6, z: z + n.nz * 0.3, color: kind === 'fire' ? D.theme.torch : flame, power: 3.4, range: 5, low: true });
  }
}
