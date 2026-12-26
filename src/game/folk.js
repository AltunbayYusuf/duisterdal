// Bewoners die door het dorp wandelen, praatjes maken, 's avonds naar huis gaan en komen juichen als er iets klaar is.
import { makeModel } from '../gfx/models.js';
import { dispose } from '../gfx/build.js';
import { FOLK, PROJECTS, TALK } from '../data/village.js';
import { MERCS } from '../data/mercs.js';
import { STORY } from '../data/zones.js';
import { DOORS, SPOTS } from '../world/layout.js';
import { built, busy, count } from './village.js';
import { angleDiff, angleTo, clamp, dist, pick, rand } from '../core/util.js';

const R = 0.45, LINK = 14;

export class Folk {
  constructor(g) {
    Object.assign(this, { g, list: [], nodes: [], version: -1, quiet: 6, cheer: 0 });
    this.set();
  }

  // ---------- Waar je kunt lopen ----------
  free(x, z) { const { space, terrain } = this.g.world; return space.free(x, z, R, terrain.height(x, z)); }
  /** Vrije punten met rechte lijnen ertussen; klopt weer als er iets bijgebouwd is. */
  graph() {
    const free = (x, z) => this.free(x, z);
    const nodes = [...SPOTS, ...DOORS].map(([x, z], i) => ({ i, x, z, door: i >= SPOTS.length, next: [] })).filter((n) => free(n.x, n.z));
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) if (this.clear(nodes[i], nodes[j])) { nodes[i].next.push(nodes[j]); nodes[j].next.push(nodes[i]); }
    // Alleen wat vanaf het plein te bereiken is
    const start = nodes.reduce((a, b) => (Math.hypot(b.x, b.z - 9) < Math.hypot(a.x, a.z - 9) ? b : a)), seen = new Set([start]);
    for (const n of seen) for (const m of n.next) seen.add(m);
    this.nodes = [...seen];
    this.version = this.g.world.village.version;
  }
  /** Kun je in een rechte lijn van a naar b? */
  clear(a, b) {
    const d = dist(a, b), n = Math.ceil(d / 0.35);
    if (d > LINK) return false;
    for (let i = 1; i < n; i++) if (!this.free(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
    return true;
  }
  nearest(o) { return this.nodes.reduce((a, b) => (dist(b, o) < dist(a, o) ? b : a)); }
  /** Kortste weg langs de punten. */
  route(from, to) {
    const prev = new Map([[from, null]]);
    for (const n of prev.keys()) { if (n === to) break; for (const m of n.next) if (!prev.has(m)) prev.set(m, n); }
    if (!prev.has(to)) return [];
    const out = [];
    for (let n = to; n; n = prev.get(n)) out.unshift(n);
    return out;
  }

  // ---------- Wie er woont ----------
  set() {
    const { g } = this;
    if (this.version !== g.world.village.version) this.graph();
    for (const def of FOLK) {
      const here = !def.from || built(g.p, def.from), f = this.list.find((x) => x.id === def.id);
      if (here && !f) this.add(def);
      if (!here && f) { g.world.group.remove(f.rig.group); dispose(f.rig.group); this.list.splice(this.list.indexOf(f), 1); }
    }
    for (const f of this.list) { f.way = []; f.at = this.nearest(f); if (dist(f.at, f) > 1.5) { f.x = f.at.x; f.z = f.at.z; } }
  }
  add(def) {
    const { g } = this, n = pick(this.nodes.filter((x) => !x.door)), rig = makeModel({ kind: 'humanoid', ...def.look }), doors = this.nodes.filter((x) => x.door);
    const f = { kind: 'bewoner', id: def.id, def, rig, h: rig.height, x: n.x, z: n.z, y: 0, r: 2.6, yaw: rand(0, 6), at: n, way: [], wait: rand(0, 4), t: rand(0, 9), gait: 0, speed: def.kid ? 2.9 : def.id === 'baltus' ? 0.9 : rand(1.25, 1.6), home: doors[FOLK.indexOf(def) % doors.length], away: false, guard: !!def.look.weapon, label: `Praat met ${def.name}`, last: '', nextTalk: rand(2, 12) };
    g.world.group.add(rig.group);
    this.list.push(f);
  }

  // ---------- Praten ----------
  /** Kiest iets dat past bij wat er nu is of net gebeurd is. */
  words(f) {
    const { g } = this, { p } = g, pools = [], add = (k, n = 1) => { if (TALK[k]) for (let i = 0; i < n; i++) pools.push(TALK[k]); };
    if (f.def.kid) add('kind', 3); else add(f.id === 'baltus' ? 'oud' : f.guard ? 'wacht' : 'gewoon', 2);
    if (g.night > 0.6) add('nacht', 2);
    if (g.weather?.kind === 'regen') add('regen', 2);
    if (g.me.horse) add('paard', 4);
    if (g.merc) add('huurling', 2);
    const site = busy(p)[0], last = p.village.last, boss = STORY.filter((z) => p.bosses.includes(z)).at(-1);
    if (site) add('bouw', 2);
    if (!count(p)) add('gehucht', 2);
    if (last) add(last, 2);
    if (f.def.from) add(f.def.from);
    if (boss) add(boss, 2);
    let text = '';
    for (let i = 0; i < 8 && (!text || text === f.last); i++) text = pick(pick(pools));
    f.last = text;
    return text.replace('{huurling}', MERCS[g.merc?.id]?.short || 'die daar').replace('{bouw}', site ? PROJECTS[site].name : 'Iets groots');
  }
  talk(f, text = this.words(f)) {
    f.say = { text, until: this.g.t + 2.4 + text.length * 0.05 };
    f.nextTalk = this.g.t + rand(26, 48);
    this.quiet = this.g.t + 7;
  }

  /** Iedereen komt kijken: links en rechts voor de speler. Eerst kijken ze naar het gebouw, dan juichen ze jou toe. */
  gather(at) {
    const { g } = this, face = at.yaw + Math.PI, spots = [];
    this.set();
    for (const [r, a] of [[4.4, 0.62], [5.6, 0.5], [3.6, 0.9], [5, 0.95], [6.6, 0.68], [4.2, 1.3], [6.4, 1], [5.6, 1.35], [3.4, 1.7], [7.4, 0.52]]) for (const k of [1, -1]) { const x = at.x + Math.sin(face + a * k) * r, z = at.z + Math.cos(face + a * k) * r; if (this.free(x, z) && spots.every((s) => Math.hypot(s[0] - x, s[1] - z) > 0.95)) spots.push([x, z]); }
    this.cheer = g.t + 11;
    this.list.forEach((f, i) => { const s = spots[i]; f.away = false; f.way = []; if (!s) return; [f.x, f.z] = s; f.yaw = face; f.face = face; f.wait = 11 + rand(0, 3); f.jump = rand(0, 1); f.at = this.nearest(f); });
    g.after(3.2, () => { for (const f of this.list) if (f.face !== undefined) f.face = angleTo(f, g.me); });
    g.after(2.6, () => { const f = pick(this.list); if (f) this.talk(f, pick(['Hoera voor onze held!', 'Kijk nu toch! Kijk nu toch!', 'Dat het hier ooit zo mooi zou worden...', 'Leve Duisterdal!'])); });
  }

  /** Naast het pad beland omdat jij in de weg stond: verder langs het dichtste punt dat recht te bereiken is. */
  rejoin(f) {
    const goal = f.way.at(-1);
    f.off = false;
    if (!goal || this.clear(f, f.way[0])) return;
    const n = [...this.nodes].sort((a, b) => dist(a, f) - dist(b, f)).find((x) => this.clear(f, x));
    if (n) f.way = [n, ...this.route(n, goal).slice(1)];
  }

  update(dt) {
    const { g } = this, { me } = g, cheer = this.cheer > g.t, late = g.night > 0.62;
    if (Math.hypot(me.x, me.z) > 130) { for (const f of this.list) f.rig.group.visible = false; return; }
    for (const f of this.list) {
      const D = dist(f, me);
      f.t += dt;
      // 's Nachts ligt iedereen in bed, behalve de wacht
      if (f.away) { if (!late) { f.away = false; f.x = f.home.x; f.z = f.home.z; f.at = f.home; f.way = []; f.wait = rand(0, 6); } f.rig.group.visible = false; continue; }
      let move = 0;
      const hear = D < 3 && Math.abs(me.y) < 2.5 && !me.dead, stop = f.say && f.say.until > g.t && D < 4.5;
      if (f.say && f.say.until < g.t) f.say = null;
      if (cheer && f.face !== undefined) f.yaw += clamp(angleDiff(f.face, f.yaw), -4 * dt, 4 * dt);
      else if (stop || (D < 1.5 && !f.def.kid && (f.meet = (f.meet || 0) + dt) < 2.5)) f.yaw += clamp(angleDiff(angleTo(f, me), f.yaw), -5 * dt, 5 * dt);
      else if ((f.wait -= dt) <= 0) {
        f.face = undefined;
        if (!f.way.length) f.way = late && !f.guard ? this.route(f.at, f.home) : this.stroll(f);
        if (f.off && D >= 0.95) this.rejoin(f);
        const to = f.way[0];
        if (to) {
          const a = angleTo(f, to), d = dist(f, to), v = f.speed * (late && !f.guard ? 1.5 : 1), turn = Math.abs(angleDiff(a, f.yaw));
          f.yaw += clamp(angleDiff(a, f.yaw), -6 * dt, 6 * dt);
          const step = turn < 0.9 ? Math.min(d, v * dt) : 0, x = f.x + Math.sin(a) * step, z = f.z + Math.cos(a) * step;
          if (step && (!f.off || this.free(x, z))) { f.x = x; f.z = z; f.gait += step; f.held = 0; move = Math.min(1, v / 2); } else if (f.off && (f.held = (f.held || 0) + dt) > 2) { f.held = 0; f.way = []; continue; }
          // Sta jij net op die plek, dan is dichtbij goed genoeg
          if (d < 0.12 || (d < 1.3 && dist(me, to) < 1.2)) { f.at = to; f.way.shift(); if (d > 0.2) f.off = true; if (!f.way.length) { if (late && !f.guard && to === f.home) f.away = true; f.wait = f.def.kid ? rand(0, 1.6) : rand(1.5, 9); } }
        } else f.wait = 2;
      }
      if (D > 2.4) f.meet = 0;
      // Om de speler heen, niet erdoor
      if (move && D < 0.95 && Math.abs(me.y - f.y) < 1.6 && f.way.length) { const b = angleTo(me, f), a = b + clamp(angleDiff(angleTo(me, f.way[0]), b), -2.4 * dt, 2.4 * dt), x = me.x + Math.sin(a) * 0.96, z = me.z + Math.cos(a) * 0.96; if (this.free(x, z)) { f.x = x; f.z = z; f.off = true; } }
      if (hear && g.t > f.nextTalk && g.t > this.quiet && !cheer) this.talk(f);
      const group = f.rig.group, hop = cheer && f.face !== undefined ? Math.max(0, Math.sin((g.t + f.jump * 3) * (f.def.kid ? 9 : 6.5))) * (f.def.kid ? 0.4 : 0.22) : 0;
      group.visible = D < 62;
      if (!group.visible) continue;
      f.y = g.world.floor(f.x, f.z, f.y + 0.8);
      group.position.set(f.x, f.y + hop, f.z);
      group.rotation.y = f.yaw;
      if (D < 45) f.rig.animate({ t: f.t, walk: f.gait * 2.4, move, atk: 0, hover: 0, talk: !!f.say || (cheer && f.face !== undefined) });
    }
  }
  /** Een wandeling: een paar punten verder, kinderen korter en sneller. */
  stroll(f) { const n = pick(this.nodes.filter((x) => !x.door && x !== f.at && dist(x, f.at) < (f.def.kid ? 16 : 30))); return n ? this.route(f.at, n).slice(1) : []; }
}
