// De regels van de raadsels in de kerkers, los van hoe ze eruitzien. rang 0 is het makkelijkst, 6 het moeilijkst.
import { pick, randInt, shuffle } from '../core/util.js';

export const RIDDLES = {
  lied: { name: 'De zingende kristallen', text: 'Raak de steen in het midden aan en luister goed. Speel daarna hetzelfde lied op de kristallen.' },
  licht: { name: 'De lichtstraal', text: 'Draai de spiegels, tot het licht op het stenen oog valt.' },
  vuur: { name: 'De vuurkring', text: 'Laat alle schalen branden. Raak je er een aan, dan veranderen de twee ernaast mee.' },
  tegels: { name: 'De stille stap', text: 'Begin op de ster en loop over elke tegel. Kom nooit twee keer op dezelfde.' },
  pad: { name: 'Het verborgen pad', text: 'De stenen tafel laat zien waar je veilig loopt. Onthoud het, want de andere tegels bijten.' },
};
export const NOTES = 4;

/** Het raadsel dat deze speler het minst vaak heeft opgelost. */
export function nextRiddle(p, rng = Math.random) {
  const least = Math.min(...Object.keys(RIDDLES).map((k) => p.riddles[k] || 0));
  return pick(Object.keys(RIDDLES).filter((k) => (p.riddles[k] || 0) === least), rng);
}

// ---------- De zingende kristallen ----------
class Song {
  constructor(rank, rng) {
    const total = [4, 4, 5, 5, 5, 6, 6][rank];
    this.notes = [];
    while (this.notes.length < total) { const n = randInt(0, NOTES - 1, rng); if (this.notes.at(-1) !== n || this.notes.at(-2) !== n) this.notes.push(n); }
    this.len = total - 2; // het lied wordt twee keer één toon langer
    this.at = 0;
    this.phase = 'rust'; // rust, speelt of jij
  }
  get song() { return this.notes.slice(0, this.len); }
  listen() { this.phase = 'speelt'; this.at = 0; }
  ready() { this.phase = 'jij'; this.at = 0; }
  press(i) {
    if (this.phase !== 'jij') return null;
    if (this.notes[this.at] !== i) { this.phase = 'rust'; return 'fout'; }
    if (++this.at < this.len) return 'goed';
    if (this.len < this.notes.length) { this.len++; this.listen(); return 'ronde'; }
    this.phase = 'rust';
    this.solved = true;
    return 'klaar';
  }
}

// ---------- De lichtstraal ----------
/** Stand 0 is een spiegel als / en stand 1 een als \\, gezien van boven met de kist aan de bovenkant. */
const bounce = (s, dc, dr) => (s ? [-dr, -dc] : [dr, dc]);
class Light {
  constructor(rank, rng) {
    this.cols = 5;
    this.rows = 4;
    const turns = [2, 2, 3, 3, 4, 4, 5][rank], extra = [1, 1, 1, 2, 2, 3, 3][rank];
    while (!this.layout(turns, extra, rng));
  }
  inside(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows; }
  at(c, r) { return this.mirrors.findIndex((m) => m.c === c && m.r === r); }
  layout(turns, extra, rng) {
    const left = rng() < 0.5, key = (c, r) => r * 9 + c, path = new Set();
    this.mirrors = [];
    this.from = { c: left ? -1 : this.cols, r: randInt(0, this.rows - 1, rng), dc: left ? 1 : -1, dr: 0 };
    let { c, r, dc, dr } = this.from;
    for (let t = 0; t <= turns; t++) {
      const free = [];
      let k = 1;
      for (; this.inside(c + dc * k, r + dr * k) && this.at(c + dc * k, r + dr * k) < 0; k++) if (!path.has(key(c + dc * k, r + dr * k))) free.push(k);
      if (t === turns) { // de laatste bocht gaat rechtdoor naar het oog in de muur
        if (this.inside(c + dc * k, r + dr * k)) return false;
        this.eye = { c: c + dc * k, r: r + dr * k };
        for (let i = 1; i < k; i++) path.add(key(c + dc * i, r + dr * i));
        break;
      }
      if (!free.length) return false;
      const d = pick(free, rng), s = rng() < 0.5 ? 0 : 1;
      for (let i = 1; i <= d; i++) path.add(key(c + dc * i, r + dr * i));
      c += dc * d; r += dr * d;
      this.mirrors.push({ c, r, s, want: s });
      [dc, dr] = bounce(s, dc, dr);
    }
    // Niet bij de ingang, niet achter de kist en niet waar het licht begint
    const { eye, from } = this;
    if (eye.r < 0 || (eye.r >= this.rows && eye.c === 2) || (eye.c === from.c && eye.r === from.r)) return false;
    const rest = shuffle([...Array(this.cols * this.rows).keys()].map((i) => [i % this.cols, Math.floor(i / this.cols)]).filter(([a, b]) => !path.has(key(a, b))), rng);
    for (const [a, b] of rest.slice(0, extra)) this.mirrors.push({ c: a, r: b, s: 0, want: null });
    for (const m of this.mirrors) m.s = rng() < 0.5 ? 0 : 1;
    this.solved = false;
    return this.mirrors.filter((m) => m.want !== null && m.want !== m.s).length >= (turns > 3 ? 3 : 2) && !this.beam().hit;
  }
  /** De weg van het licht: de punten waar het afbuigt, en of het op het oog valt. */
  beam() {
    let { c, r, dc, dr } = this.from;
    const points = [[c, r]];
    for (let i = 0; i < 200; i++) {
      c += dc; r += dr;
      if (!this.inside(c, r)) break;
      const m = this.mirrors[this.at(c, r)];
      if (m) { points.push([c, r]); [dc, dr] = bounce(m.s, dc, dr); }
    }
    points.push([c, r]);
    return { points, hit: c === this.eye.c && r === this.eye.r };
  }
  press(i) {
    if (this.solved) return null;
    this.mirrors[i].s ^= 1;
    if (!this.beam().hit) return 'goed';
    this.solved = true;
    return 'klaar';
  }
}

// ---------- De vuurkring ----------
class Fire {
  constructor(rank, rng) {
    const n = [4, 4, 5, 5, 5, 7, 7][rank], turns = [2, 2, 2, 3, 3, 3, 4][rank];
    this.lit = Array(n).fill(true);
    for (const i of shuffle([...Array(n).keys()], rng).slice(0, turns)) this.flip(i);
  }
  flip(i) { const n = this.lit.length; for (const k of [i, (i + 1) % n, (i + n - 1) % n]) this.lit[k] = !this.lit[k]; }
  press(i) {
    if (this.solved) return null;
    this.flip(i);
    this.solved = this.lit.every(Boolean);
    return this.solved ? 'klaar' : 'goed';
  }
}

// ---------- De stille stap ----------
class Steps {
  constructor(rank, rng) {
    [this.cols, this.rows] = [[3, 3], [3, 3], [4, 3], [4, 3], [4, 4], [4, 4], [5, 4]][rank];
    const need = [7, 8, 10, 11, 13, 14, 17][rank];
    // Een wandeling die nooit terugkomt: daarom is er altijd een oplossing.
    for (let walk; !this.tiles;) {
      walk = [[randInt(0, this.cols - 1, rng), randInt(0, this.rows - 1, rng)]];
      while (walk.length < need) {
        const [c, r] = walk.at(-1), next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [c + a, r + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < this.cols && b < this.rows && !walk.some(([x, y]) => x === a && y === b));
        if (!next.length) break;
        walk.push(pick(next, rng));
      }
      if (walk.length === need) this.tiles = walk;
    }
    this.lit = new Set();
    this.at = -1;
  }
  reset() { this.lit.clear(); this.at = -1; }
  /** k is de tegel onder je voeten, of -1 als je ernaast staat. */
  step(k) {
    if (this.solved || k === this.at) return null;
    if (this.at < 0) { if (k !== 0) return null; } else if (k < 0) { this.reset(); return 'weg'; } else if (this.lit.has(k)) { this.reset(); if (!k) { this.lit.add(0); this.at = 0; } return 'fout'; } // op de ster sta je meteen weer aan het begin
    this.lit.add(k);
    this.at = k;
    this.solved = this.lit.size === this.tiles.length;
    return this.solved ? 'klaar' : 'goed';
  }
}

// ---------- Het verborgen pad ----------
class Trail {
  constructor(rank, rng) {
    this.cols = [4, 4, 5, 5, 5, 5, 5][rank];
    this.rows = [4, 4, 4, 5, 5, 5, 5][rank];
    const most = [6, 7, 8, 9, 10, 11, 12][rank];
    this.tiles = [...Array(this.cols * this.rows).keys()].map((i) => [i % this.cols, Math.floor(i / this.cols)]);
    do {
      let c = randInt(0, this.cols - 1, rng);
      this.path = [];
      for (let r = 0; r < this.rows; r++) {
        const to = r === this.rows - 1 ? c : randInt(0, this.cols - 1, rng);
        for (let q = c; ; q += Math.sign(to - c)) { this.path.push(r * this.cols + q); if (q === to) break; }
        c = to;
      }
    } while (this.path.length < most - 2 || this.path.length > most);
    this.lit = new Set();
  }
  step(k) {
    if (this.solved || k < 0) return null;
    if (!this.path.includes(k)) { this.lit.clear(); return 'fout'; }
    if (this.lit.has(k)) return null;
    this.lit.add(k);
    this.solved = this.lit.size === this.path.length;
    return this.solved ? 'klaar' : 'goed';
  }
}

const KINDS = { lied: Song, licht: Light, vuur: Fire, tegels: Steps, pad: Trail };
export const makeRiddle = (kind, rank, rng) => new KINDS[kind](Math.max(0, Math.min(6, rank)), rng);
