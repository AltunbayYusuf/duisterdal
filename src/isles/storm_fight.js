// De gevechten van de Stormkust: het anker en de golven van Zoutklauw, de kanonnen in zijn kamer, de krachten van de gear
// die je hier vindt, en de bliksem die bij onweer om je heen inslaat.
import * as THREE from 'three';
import { mesh, shade, sharedGeo } from '../gfx/build.js';
import { ghostly, glowing, solid } from '../gfx/material.js';
import { projectileModel } from '../gfx/fx.js';
import { T } from '../gfx/textures.js';
import { angleTo, clamp, dist, lerp, rand } from '../core/util.js';
import * as R from '../game/rules.js';
import { addAlly } from '../game/allies.js';
import { act, ringShot } from '../game/bosses.js';
import { gone } from '../game/bossroom.js';
import { afflict, chain, hurtMob, hurtPlayer } from '../game/combat.js';
import { swing, turn } from '../game/mobs.js';
import { danger, fire } from '../game/shots.js';
import { storm } from './storm.js';

const { sin, cos, abs, PI } = Math, IRON = '#4f6472', WOOD = '#5a3a22', HALF = 12;
const ANCHOR = [
  [0.2, 1.8, 0.2, 0, 0, 0, IRON, T.METAL], [1.3, 0.18, 0.18, 0, 0.6, 0, '#7a5a3a', T.BARK], [0.42, 0.42, 0.12, 0, 1.02, 0, '#8a9aa4', T.METAL],
  ...[-1, 1].flatMap((k) => [[0.24, 0.9, 0.22, k * 0.36, -0.72, 0, IRON, T.METAL, { r: [0, 0, k * 0.95] }], [0.2, 0.56, 0.24, k * 0.8, -0.32, 0, shade(IRON, 1.3), T.METAL, { r: [0, 0, k * 0.1] }]]),
];
const LINK = [[0.17, 0.09, 0.46, 0, 0, 0, '#8a9aa4', T.METAL]];
const SMOKE = ['#d8dce0', '#a8acb4', '#ffd27a'];

/** Een anker aan een ketting die van zijn hand naar het anker loopt. */
function anchorRig() {
  const g = new THREE.Group(), hook = new THREE.Mesh(sharedGeo(ANCHOR), solid), links = Array.from({ length: 18 }, () => new THREE.Mesh(sharedGeo(LINK), solid));
  hook.castShadow = true;
  hook.scale.setScalar(1.25);
  g.add(hook, ...links);
  /** a = zijn hand, b = het anker, lie = hoe plat het ligt. */
  const set = (a, b, yaw, lie) => {
    hook.position.set(b.x, b.y, b.z);
    hook.rotation.set(0, yaw, 0);
    hook.rotateX(-lie);
    links.forEach((l, i) => {
      const k = (i + 0.5) / links.length;
      l.position.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k) - sin(k * PI) * 0.35, lerp(a.z, b.z, k));
      l.lookAt(b.x, b.y, b.z);
      if (i % 2) l.rotateZ(PI / 2);
    });
  };
  return { g, set };
}

// ---------- Aanvallen van Kapitein Zoutklauw ----------
export const SPECIALS = {
  /** Hij slingert zijn anker rond en gooit het in een rechte lijn. Raakt het je, dan trekt hij je naar zich toe. */
  haak(g, m) {
    const a = angleTo(m, g.me), s = sin(a), c = cos(a), len = clamp(dist(m, g.me) + 5, 10, 18), rig = anchorRig(), wind = 1, { space } = g.area;
    let far = 0, state = 'zwaait', since = 0, struck = false;
    m.yaw = a;
    danger(g, { shape: 'line', x: m.x, z: m.z, y: m.base, len, w: 2.3, angle: a, time: wind, dmg: 0, level: 1, color: '#7affd8', cancel: () => m.dead });
    g.sound('ketting', m);
    g.stage.scene.add(rig.g);
    const next = (st, t) => { state = st; since = t; };
    act(m, 5, (dt, t) => {
      const { me } = g, hand = { x: m.x + cos(m.yaw) * -m.r * 0.6 + sin(m.yaw) * 0.5, y: m.base + m.h * 0.6, z: m.z + sin(m.yaw) * m.r * 0.6 + cos(m.yaw) * 0.5 }, at = () => ({ x: m.x + s * far, y: m.base + 0.9, z: m.z + c * far });
      if (state === 'zwaait') {
        const q = a + t * 10, up = { x: m.x + sin(q) * 2, y: m.base + m.h + 0.7, z: m.z + cos(q) * 2 };
        rig.set(hand, up, q, PI / 2);
        if (t >= wind) { next('vliegt', t); far = m.r + 0.4; g.sound('throw', m); g.sound('ketting', m); }
      } else if (state === 'vliegt') {
        const was = far;
        far = Math.min(len, far + 32 * dt);
        const dx = me.x - m.x, dz = me.z - m.z, along = dx * s + dz * c, side = abs(dx * c - dz * s), p = at();
        rig.set(hand, p, a, PI / 2);
        if (along > was - 1 && along < far + 0.7 && side < 1.3 && me.y - m.base < 1.6 && ['geraakt', 'block'].includes(hurtPlayer(g, m.dmg * 0.75, m.level, { from: m, kind: 'area' }) || 'block')) { next('trekt', t); me.vy = 0; g.sound('ketting', me); return; }
        if (far >= len || space.hit(p.x, m.base + 1.2, p.z, 0.2)) { next('vast', t); g.sound('thud', p); g.shake(0.2); g.popup('Zijn anker zit vast!', '#ffe95a'); g.particles.burst(p.x, m.base + 0.3, p.z, { n: 14, color: ['#8a7a68', '#b8a888'], speed: 3, up: 3, size: 0.14, life: 0.6 }); }
      } else if (state === 'trekt') {
        const D = dist(m, me), back = angleTo(me, m), pull = Math.min(Math.max(0, D - m.r - 1.5), 17 * dt);
        far = Math.max(m.r + 0.6, D - 0.5);
        if (pull > 0) space.move(me, sin(back) * pull, cos(back) * pull, 1.1);
        rig.set(hand, at(), a, PI / 2);
        if ((pull <= 0.001 || t - since > 1.1) && !struck) {
          struck = true;
          swing(m, 1.25, () => {});
          danger(g, { shape: 'circle', x: m.x, z: m.z, y: m.base, r: m.r + 3, time: 0.8, dmg: m.dmg * 1.5, level: m.level, from: m, hit: 'slow', boom: true, color: '#ff4a3a', cancel: () => m.dead });
          g.popup('Weg bij hem!', '#ff8a6a');
          next('klaar', t);
        }
      } else if (state === 'vast') {
        const u = t - since, p = { ...at(), y: m.base + 0.35 };
        turn(m, a, dt * 6);
        if (u > 1.5) far = Math.max(m.r + 0.6, far - 26 * dt);
        rig.set(hand, u > 1.5 ? at() : { ...p, x: p.x + sin(t * 40) * 0.03 }, a, u > 1.5 ? PI / 2 : 1.1);
        if (u > 1.5 && far <= m.r + 0.7) return true;
      } else { rig.g.visible = false; return t - since > 1; }
    });
    m.act.end = () => g.stage.scene.remove(rig.g);
    g.tip('anker', 'Zoutklauw gooit zijn anker in een rechte lijn. Stap opzij, dan zit het even vast in de vloer.');
  },

  /** Hij springt naar het midden en roept de zee. Een muur van water trekt door de kamer, met één gat erin. */
  golf(g, m) {
    const k = g.dungeon?.trick;
    if (!k?.own.flood) return ringShot(g, m, 18), act(m, 1.4);
    const x0 = m.x, z0 = m.z, mid = k.P(0, 0), far = dist(m, mid) > 2.5, up = far ? 0.9 : 0.05, waves = m.phase > 2 ? 2 : 1;
    let sent = 0;
    if (far) m.yaw = angleTo(m, mid);
    act(m, up + 4.7 + (waves - 1) * 2, (dt, t) => {
      if (t < up) { const q = t / up; m.leap = sin(q * PI) * 3.4; m.x = lerp(x0, mid.x, q); m.z = lerp(z0, mid.z, q); return; }
      m.leap = 0;
      turn(m, angleTo(m, g.hero), dt * 3);
      if (sent < waves && t > up + 0.1 + sent * 2.1) { sent++; swing(m, 1.3, () => {}, 'shot'); k.own.flood(k, g, m, sent); }
    });
    m.act.end = () => { m.leap = 0; };
    g.tip('golf', 'De zee komt binnen! Ga in de baan staan waar de vloer niet oplicht. Zolang de golven rollen, blijft Zoutklauw in het midden staan. Daar wijzen alle kanonnen naartoe.');
  },
};

/** Zijn schepen liggen buiten en schieten dwars door de kamer. Tussen de banen ben je veilig. In de laatste fase volgt er meteen een tweede salvo, dwars op het eerste. */
export const ROOMS = {
  zoutklauw: { say: 'Zijn schepen schieten door de wand! Ga tussen de banen staan.', go(g, m, k) {
    const a = rand(0, PI), stop = gone(m);
    salvo(g, m, a, k > 1 ? 5 : 3);
    if (k > 1) g.after(1.2, () => { if (!stop() && !m.kneel) salvo(g, m, a + PI / 2, 3); });
  } },
};
/** Een rij kogels naast elkaar, met de middelste recht op jou. */
function salvo(g, m, a, n) {
  const { me } = g, s = sin(a), c = cos(a), L = 30;
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * 4.7, x = me.x + c * off - (s * L) / 2, z = me.z - s * off - (c * L) / 2;
    danger(g, { shape: 'line', x, z, y: 0, len: L, w: 2.2, angle: a, time: 1.5 + abs(off) * 0.04, dmg: m.dmg * 0.8, level: m.level, color: '#ffb02e', name: 'een kanonskogel', cancel: gone(m), fx: () => { ball(g, x, z, a, L, 0.3); if (!i) { g.sound('kanon', me); g.shake(0.25); } } });
  }
}

/** Een kogel die langs een baan vliegt. */
function ball(g, x, z, a, len, time, y = 1.1) {
  const o = projectileModel('bomb', '#4a4c58', 1.7), s = sin(a), c = cos(a);
  g.fx.add(o, time, (k) => {
    o.position.set(x + s * len * k, y, z + c * len * k);
    g.particles.burst(o.position.x, y, o.position.z, { n: 1, color: SMOKE, speed: 0.6, up: 0.4, size: 0.2, life: 0.5, gravity: -0.4, spread: 0.2 });
  });
}

// ---------- De list: drie scheepskanonnen ----------
const FUSE = 2, RELOAD = 9;
const GUN = [
  [0.62, 0.62, 1.1, 0, 0, -0.35, '#3a3e48', T.METAL], [0.52, 0.52, 1.5, 0, 0, 0.7, '#444853', T.METAL], [0.66, 0.66, 0.24, 0, 0, 1.45, '#3a3e48', T.METAL], [0.34, 0.34, 0.06, 0, 0, 1.58, '#0c0d10', T.PLAIN],
  [0.7, 0.7, 0.14, 0, 0, 0.12, '#a8884a', T.METAL], [0.7, 0.7, 0.14, 0, 0, -0.8, '#a8884a', T.METAL], [0.24, 0.24, 0.26, 0, 0, -1.02, '#3a3e48', T.METAL], [0.1, 0.16, 0.1, 0, 0.36, -0.62, '#c8a868', T.THATCH],
];
const CART = [
  [0.22, 0.44, 1.7, -0.44, 0.52, -0.1, WOOD, T.PLANK], [0.22, 0.44, 1.7, 0.44, 0.52, -0.1, WOOD, T.PLANK], [1, 0.16, 1.5, 0, 0.4, -0.1, shade(WOOD, 0.8), T.PLANK],
  ...[-0.62, 0.62].flatMap((x) => [-0.7, 0.5].flatMap((z) => [[0.16, 0.5, 0.5, x, 0.26, z, '#4a3020', T.LOG], [0.2, 0.14, 0.14, x, 0.26, z, '#a8884a', T.METAL]])),
];
const DASH = Array.from({ length: 11 }, (_, i) => [0.16, 0.03, 0.9, 0, 0.03, 2.6 + i * 1.75, '#ffffff', T.PLAIN, { flat: true }]);
const WATER = (n) => Array.from({ length: n }, (_, i) => i).flatMap((i) => { const x = (i - (n - 1) / 2) * 1.2, h = 2.5 + ((i * 7) % 5) * 0.16; return [[1.22, h, 1, x, h / 2, 0, i % 2 ? '#3f98b8' : '#358aac', T.CRYSTAL], [1.22, 0.3, 1.3, x, h, 0.2, '#e4f6fa', T.CLOTH], [1.22, 0.24, 0.7, x, 0.16, 0.8, '#d0ecf4', T.CLOTH]]; });

export const TRICKS = {
  kanon: {
    build(k) {
      k.floods = [];
      // Ver genoeg van de wand om erachter te kunnen staan: zo komt hij vanzelf voor de loop
      for (const [u, v] of [[-8.5, 0], [8.5, 0], [0, 8.5]]) {
        const p = k.P(u, v), to = k.P(-u, -v), root = new THREE.Group(), gun = new THREE.Group(), spark = new THREE.Mesh(sharedGeo([[0.18, 0.18, 0.18, 0, 0, 0, '#ffffff']]), glowing('#ffcf5a', 3));
        root.rotation.y = Math.atan2(-u, v);
        gun.add(new THREE.Mesh(sharedGeo(GUN), solid));
        gun.children[0].castShadow = true;
        gun.position.y = 0.95;
        root.add(new THREE.Mesh(sharedGeo(CART), solid), gun);
        const lane = (mat) => { const o = new THREE.Mesh(sharedGeo(DASH), mat); root.add(o); return o; };
        k.put(root, u, 0, v);
        // Een kist met kogels ernaast
        const side = u ? [0, 1.7] : [1.7, 0];
        k.fixed.push([0.9, 0.4, 0.9, u + side[0], 0.2, -(v + side[1]), WOOD, T.PLANK], ...[[-0.2, 0.2], [0.2, 0.2], [0, -0.2]].map(([a, b], i) => [0.34, 0.34, 0.34, u + side[0] + a, 0.52, -(v + side[1]) + b, i ? '#3a3e48' : '#4a4e58', T.METAL]));
        k.solid(u, v, 0.95, 1.5);
        k.solid(u + side[0], v + side[1], 0.5, 0.7);
        k.lamp(u * 0.92, 2.6, v * 0.92, '#ffb05a', 7, 7);
        k.touch(u, v, 'Steek de lont aan', 2.9);
        spark.position.set(0, 0.5, -0.62);
        spark.visible = false;
        gun.add(spark);
        k.list.push({ ...p, y: 1, a: angleTo(p, to), gun, spark, kick: 0, lit: null, dim: lane(glowing('#ffcf6a', 0.6, 0.3)), bright: lane(glowing('#ffcf3e', 2)) });
      }
    },
    /** Staat dit in de baan van het kanon? */
    lane(q, o, wide = 0) {
      const dx = o.x - q.x, dz = o.z - q.z, s = sin(q.a), c = cos(q.a), along = dx * s + dz * c;
      return along > 1.2 && along < 2 * HALF - 3 && abs(dx * c - dz * s) < 1.1 + wide ? along : 0;
    },
    use(k, g, q) {
      q.lit = k.t;
      q.at = k.t + FUSE + RELOAD;
      g.sound('fuse', q);
      g.after(0.6, () => q.lit !== null && g.sound('fuse', q));
      g.popup('De lont brandt!', '#ffcf5a');
      g.tip('kanon', 'De lont brandt twee tellen. Lok Zoutklauw in de baan voor de loop, en ga er zelf uit!');
    },
    tick(k, g, m, dt) {
      this.rollFloods(k, g, dt);
      for (const q of k.list) {
        const loaded = (q.at || 0) <= k.t && k.rest <= 0, under = m && this.lane(q, m, m.r * 0.6) > 0;
        q.bright.visible = (loaded || q.lit !== null) && !!under;
        q.dim.visible = (loaded || q.lit !== null) && !under;
        q.kick = Math.max(0, q.kick - dt * 1.6);
        q.gun.position.z = -q.kick * 0.8;
        q.gun.rotation.x = loaded || q.lit !== null ? 0 : -0.34 * Math.min(1, ((q.at || k.t + k.rest) - k.t) / 1.2);
        q.spark.visible = q.lit !== null;
        if (q.lit === null) continue;
        q.spark.scale.setScalar(0.7 + Math.random() * 0.8);
        const s = sin(q.a), c = cos(q.a);
        g.particles.burst(q.x - s * 0.6, 1.5, q.z - c * 0.6, { n: 2, color: ['#ffcf5a', '#ff8a2e', '#ffffff'], speed: 1.6, up: 1.4, size: 0.07, life: 0.4, glow: 3 });
        if (k.t - q.lit >= FUSE) this.shoot(k, g, m, q);
      }
    },
    shoot(k, g, m, q) {
      const s = sin(q.a), c = cos(q.a), x = q.x + s * 1.6, z = q.z + c * 1.6;
      q.lit = null;
      q.kick = 1;
      g.sound('kanon', q);
      g.shake(0.5);
      g.particles.burst(x, 1, z, { n: 40, color: ['#ffcf5a', '#ff8a2e', ...SMOKE], speed: 3, up: 1, size: 0.3, life: 0.9, glow: 1.6, dir: [s * 6, 0.6, c * 6], spread: 0.3 });
      const clear = (o) => g.area.space.sees(x, 1.1, z, o.x, 1.1, o.z), at = m && this.lane(q, m, m.r * 0.6), hit = at && clear(m);
      ball(g, x, z, q.a, hit ? at - 1 : 2 * HALF - 5, hit ? at / 46 : 0.45);
      for (const n of [...g.mobs]) if (n !== m && !n.dead && this.lane(q, n, n.r) && clear(n)) hurtMob(g, n, n.maxHp * 0.8, { kind: 'list' });
      if (m && this.lane(q, g.hero, 0.2) && clear(g.hero) && (!hit || this.lane(q, g.hero) < at)) hurtPlayer(g, m.dmg * 1.2, m.level, { kind: 'area', from: { x: q.x, z: q.z, name: 'je eigen kanon' } });
      if (hit) g.after(at / 46, () => { if (g.boss !== m || m.dead || m.kneel) return; g.fx.boom(m.x, m.base + m.h * 0.3, m.z, 3, '#ffb02e', { smoke: SMOKE }); k.hit(g, m); });
      else if (m && !m.kneel) g.popup('Mis! Zorg dat hij voor de loop staat.', '#c9c9c9');
    },

    // De golven horen bij de kamer, zodat ze ook weg zijn als je weggaat.
    flood(k, g, m, n) {
      // d = de richting waarin de golf rolt, in de maten van de kamer; w = daar dwars op
      const d = n > 1 ? [k.floods.at(-1)?.d[1] ? 1 : 0, k.floods.at(-1)?.d[1] ? 0 : 1] : Math.random() < 0.5 ? [0, -1] : [Math.random() < 0.5 ? 1 : -1, 0], w = [-d[1], d[0]], [hu, hv] = k.local(g.hero), at = hu * w[0] + hv * w[1];
      let gap = at + (Math.random() < 0.5 ? 1 : -1) * rand(3.4, 6.5);
      if (abs(gap) > 8.4) gap = at - Math.sign(gap) * rand(3.4, 6.5);
      const root = new THREE.Group(), angle = angleTo(k.P(0, 0), k.P(d[0], d[1])), GAP = 2.3;
      for (const [a, b] of [[-HALF, gap - GAP], [gap + GAP, HALF]]) {
        const wide = b - a, mid = (a + b) / 2;
        if (wide < 0.8) continue;
        const p = k.P(w[0] * mid - d[0] * HALF, w[1] * mid - d[1] * HALF), wall = new THREE.Mesh(sharedGeo(WATER(Math.max(1, Math.round(wide / 1.2)))), ghostly(0.86));
        danger(g, { shape: 'line', ...p, y: 0, len: 2 * HALF, w: wide, angle, time: 1.45, dmg: 0, level: 1, color: '#4fc0e8', cancel: gone(m) });
        wall.scale.x = wide / (Math.max(1, Math.round(wide / 1.2)) * 1.2);
        wall.position.set(w[0] * mid, 0, -w[1] * mid);
        wall.rotation.y = Math.atan2(d[0], -d[1]);
        root.add(wall);
      }
      root.visible = false;
      k.root.add(root);
      g.sound('golf', m);
      k.floods.push({ d, w, gap, GAP, root, m, at: -HALF - 1.5, wait: 1.45, hit: false, dmg: m.dmg * 1.35, level: m.level });
    },
    rollFloods(k, g, dt) {
      for (const f of [...k.floods]) {
        f.wait -= dt;
        if (f.wait > 0) continue;
        f.at += 7.4 * dt;
        f.root.visible = true;
        f.root.position.set(f.d[0] * f.at, clamp((f.at + HALF + 1.5) * 1.6 - 2.6, -2.6, 0) - clamp((f.at - HALF + 2) * 1.6, 0, 2.6), -f.d[1] * f.at);
        const { hero } = g, [u, v] = k.local(hero), along = u * f.d[0] + v * f.d[1], side = u * f.w[0] + v * f.w[1];
        for (let i = 0; i < 2; i++) { const q = rand(-HALF, HALF); if (abs(q - f.gap) > f.GAP) { const p = k.P(f.w[0] * q + f.d[0] * f.at, f.w[1] * q + f.d[1] * f.at); g.particles.burst(p.x, rand(0.3, 2.6), p.z, { n: 2, color: ['#e4f6fa', '#8fd8ec'], speed: 2, up: 2, size: 0.14, life: 0.5, spread: 0.4 }); } }
        if (!f.hit && abs(along - f.at) < 0.9 && abs(side - f.gap) > f.GAP && hero.y < 2.3) {
          f.hit = true;
          if (hurtPlayer(g, f.dmg, f.level, { kind: 'area', hit: 'slow', from: { ...k.P(u - f.d[0] * 3, v - f.d[1] * 3), name: 'een vloedgolf' } }) !== 'ontweken') g.push(angleTo(k.P(0, 0), k.P(f.d[0], f.d[1])), 11);
          g.sound('splash');
        }
        if (f.at > HALF + 1.5 || f.m.dead) { k.root.remove(f.root); k.floods.splice(k.floods.indexOf(f), 1); }
      }
    },
    reset(k) {
      for (const f of k.floods) k.root.remove(f.root);
      k.floods.length = 0;
      for (const q of k.list) { q.lit = null; q.at = 0; }
    },
  },
};

// ---------- Krachten van gear ----------
const CREW = { ...storm.mobs.piraat.model, cloth: '#2f6f6a', eyes: '#ffe95a', scale: 1 };
const awake = (g, r) => g.mobs.filter((m) => !m.dead && !m.buried && m.awake && dist(m, g.me) < r + m.r);
/** Een bliksemschicht recht van boven. */
const skyBolt = (g, x, y, z, color = '#fff2b0') => g.fx.bolt({ x: x + rand(-1.5, 1.5), y: y + (g.dungeon ? 5 : 26), z: z + rand(-1.5, 1.5) }, { x, y, z }, color, 0.3, 0.14);

export const POWERS = {
  tempest: { tick(g) {
    if (g.tempestAt > g.t || g.safe || g.me.dead) return;
    const m = awake(g, 11).sort((a, b) => dist(a, g.me) - dist(b, g.me))[0];
    if (!m) return;
    g.tempestAt = g.t + 5;
    skyBolt(g, m.x, m.y + m.h * 0.5, m.z);
    g.sound('zap', m);
    hurtMob(g, m, g.d.power * 1.2, { kind: 'skill', type: 'shock', area: true });
    chain(g, m, g.d.power * 0.7, 2);
  } },
  anchor: { hit(g, m, o) {
    if (o.kind !== 'melee' || o.echo || (g.anchorN = (g.anchorN || 0) + (o.proc ?? 1)) < 4) return;
    g.anchorN = 0;
    const { me } = g;
    g.fx.ring(me.x, me.y + 0.15, me.z, 9, { color: '#7affd8', time: 0.35, size: 0.3 });
    g.sound('ketting');
    for (const n of awake(g, 9)) if (!n.boss) { const D = dist(n, me), a = angleTo(n, me), v = Math.max(0, D - me.r - n.r - 0.9) * 7.4; n.kx = sin(a) * v; n.kz = cos(a) * v; afflict(g, n, 'slow', 1.5); }
  } },
  /** Elke derde bout is een kanonskogel. */
  cannon: { shot(g, base, to) {
    if ((g.cannonN = (g.cannonN || 0) + 1) % 3) return false;
    fire(g, { ...base, to, kind: 'bomb', color: '#4a4c58', size: 1.25, speed: base.speed * 0.8, gravity: 2.4, heavy: true, knock: 6, dmg: base.dmg * 0.6, boom: 4, boomDmg: base.dmg * 1.6 });
    g.sound('kanon');
    g.shake(0.12);
    return true;
  } },
  /** In het oog van de storm is het stil: sta even stil en je slaat harder. */
  calm: {
    tick(g) {
      const { me } = g, was = me.still || 0;
      me.still = Math.hypot(me.vx, me.vz) < 0.6 && !me.dead ? was + 0.5 : 0;
      if (me.still === 1) { g.fx.ring(me.x, me.y + 0.1, me.z, 1.6, { color: '#8fe8ff', time: 0.5, size: 0.16 }); g.sound('ring'); }
    },
    deal: (g) => (g.me.still >= 1 ? 1.15 : 1),
    take: (g) => (g.hero.still >= 1 ? 0.85 : 1),
  },
  crew: { kill(g, m) {
    if (Math.random() > 0.2 || g.allies.filter((a) => a.crew).length > 3) return;
    const a = addAlly(g, CREW, { crew: true, summon: true, dmg: g.d.dmg * 0.6, reach: 14, every: 1.1, until: g.t + 8, speed: 7, knock: 2 });
    a.x = m.x; a.z = m.z; a.y = m.base;
    g.particles.burst(a.x, a.y + 0.8, a.z, { n: 24, color: ['#7affd8', '#ffffff'], speed: 3, up: 2, size: 0.13, life: 0.8, glow: 2 });
    g.sound('summon', m);
  } },
};

// ---------- Onweer ----------
/** Bij onweer slaat de bliksem vlak bij je in. Vijanden die in de kring staan, krijgen hem ook. */
export function air(g, dt) {
  const { me } = g;
  if (g.weather?.kind !== 'onweer' || g.indoors || g.safe || me.dead || me.glide) { g.strikeIn = Math.max(g.strikeIn ?? 0, 2.5); return; }
  if ((g.strikeIn = (g.strikeIn ?? 4) - dt) > 0) return;
  g.strikeIn = rand(3.5, 7.5) * (g.p.vuren.includes('storm') ? 1.8 : 1);
  const a = rand(0, 2 * PI), r = Math.random() < 0.5 ? rand(0, 1.4) : rand(2, 6);
  strike(g, me.x + me.vx * 0.5 + sin(a) * r, me.z + me.vz * 0.5 + cos(a) * r);
  g.tip('bliksem', 'De grond licht op waar de bliksem gaat inslaan. Stap eruit! Vijanden die blijven staan, raakt hij ook.');
}
export function strike(g, x, z) {
  const level = g.world.levelAt(x, z), y = g.world.floor(x, z, g.me.y + 3);
  danger(g, { shape: 'circle', x, z, y, r: 2.7, time: 1.35, dmg: R.mobStats({ hp: 1, dmg: 1 }, level).dmg * 1.2, level, color: '#ffe95a', name: 'de bliksem', boom: true, fx: () => {
    skyBolt(g, x, y, z);
    g.stage.sky.flash = 0.7;
    g.sound('thunder', { x, z });
    for (const m of [...g.mobs]) if (!m.dead && !m.buried && Math.hypot(m.x - x, m.z - z) < 2.7 + m.r) { hurtMob(g, m, m.maxHp * (m.boss ? 0.02 : 0.4), { kind: 'list', type: 'shock' }); if (!m.dead) afflict(g, m, 'stun', 1.2); }
  } });
}
