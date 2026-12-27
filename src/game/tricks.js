// De list in de kamer van een eindbaas. In elke kamer staat iets waarmee je haar meester te slim af bent:
// een rots aan een touw, een zonnestraal, een harpoen. Wat een gelukte list oplevert, staat in ways.js.
//
// Een list heeft: build (zet alles neer), use (E op nummer q), swing (je haalt uit; true als je klap naar de list ging),
// tick (elke tel, m is de baas of null), en soms special: de aanval van de baas waar je op moet wachten.
import * as THREE from 'three';
import { mesh, shade, sharedGeo } from '../gfx/build.js';
import { glowing, solid } from '../gfx/material.js';
import { T } from '../gfx/textures.js';
import { angleDiff, angleTo, clamp, dist, lerp, pick, rand } from '../core/util.js';
import { RoomKit } from '../world/roomkit.js';
import { afflict, hurtMob, hurtPlayer } from './combat.js';
import { swing } from './mobs.js';
import { aim } from './player.js';
import { trickHit } from './ways.js';
import { find } from '../isles/fights.js';

const REST = 8; // na een gelukte list duurt het even voor de volgende kan
const ROPE = '#c8a868', IRON = '#3a3e48', H = 9.5;
const CUBE = [[1, 1, 1, 0, 0, 0, '#ffffff']];
/** Platte kring van streepjes op de vloer. */
const RING = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [0.52, 0.03, 0.15, Math.cos(a) * 2.2, 0.02, Math.sin(a) * 2.2, '#ffffff', T.PLAIN, { r: [0, Math.PI / 2 - a, 0], flat: true }]; });
const fire = (c) => [[0.56, 0.5, 0.56, 0, 0.2, 0, shade(c, 0.8), T.PLAIN, { glow: 0.9, r: [0, 0.4, 0] }], [0.36, 0.5, 0.36, 0.04, 0.55, 0, c, T.PLAIN, { glow: 1.2, r: [0, 0.9, 0] }], [0.18, 0.4, 0.18, -0.03, 0.9, 0.03, '#fff0c8', T.PLAIN, { glow: 1.5 }]];
/** Stinkzwam: dikke steel, een hoed met wratten. Ook in je hand te zien. */
export const SWAMP_CAP = [[0.26, 0.5, 0.26, 0, 0.25, 0, '#e4dcb8', T.SKIN], [0.36, 0.1, 0.36, 0, 0.06, 0, '#c8bc90', T.SKIN], [0.8, 0.24, 0.8, 0, 0.58, 0, '#8a4a9a', T.SKIN, { glow: 0.12 }], [0.56, 0.18, 0.56, 0, 0.76, 0, '#a45ab4', T.SKIN, { glow: 0.12 }], ...[[-0.24, 0.72, 0.2], [0.26, 0.7, -0.1], [0.05, 0.86, 0.12], [-0.1, 0.72, -0.3], [0.3, 0.6, 0.28]].map(([x, y, z]) => [0.14, 0.1, 0.14, x, y, z, '#c8f04a', T.PLAIN, { glow: 0.9 }])];
export const TORCH = [[0.09, 0.75, 0.09, 0, 0.2, 0, '#6a4a2c', T.BARK], [0.17, 0.2, 0.17, 0, 0.6, 0, '#3a2a1c', T.CLOTH], [0.24, 0.26, 0.24, 0, 0.78, 0, '#ff7a1e', T.PLAIN, { glow: 0.9, r: [0, 0.4, 0] }], [0.15, 0.26, 0.15, 0.02, 0.96, 0, '#ffc23a', T.PLAIN, { glow: 1.2, r: [0, 0.9, 0] }], [0.07, 0.16, 0.07, -0.01, 1.12, 0, '#fff0c8', T.PLAIN, { glow: 1.4 }]];

/** Kijk je naar hem, en is hij dichtbij genoeg? */
const facing = (g, o, r, half = 1) => { const { hero } = g; return dist(hero, o) < r && Math.abs(angleDiff(angleTo(hero, o), hero.yaw + Math.PI)) < half; };
/** Gooit iets uit je hand naar de baas; daarna gebeurt `then`. */
function fling(g, m, parts, then) {
  const { hero } = g, o = mesh(parts, false), a = { x: hero.x, y: hero.y + 1.4, z: hero.z }, y = m.base + m.h * 0.55, time = 0.16 + dist(hero, m) * 0.022;
  o.scale.setScalar(0.5);
  g.carry = null;
  g.sound('throw');
  g.fx.add(o, time, (k) => { o.position.set(lerp(a.x, m.x, k), lerp(a.y, y, k) + Math.sin(k * Math.PI) * 0.9, lerp(a.z, m.z, k)); o.rotation.set(k * 9, k * 5, 0); });
  g.after(time, () => { if (g.boss === m && !m.dead && !m.kneel) then(); });
}
const puffs = (g, q, color, o = {}) => g.particles.burst(q.x, q.y ?? 1, q.z, { n: 16, color, speed: 2, up: 2, size: 0.14, life: 0.8, glow: 1.8, ...o });

const TRICKS = {
  // ---------- Grom: een rots aan een touw ----------
  rots: {
    build(k) {
      const hang = 6.3;
      for (const [u, v, pu, pv] of [[-5.6, 0.4, -10.5, 0.4], [5.6, 0.4, 10.5, 0.4], [0, 6.3, 0, 10.5]]) {
        k.fixed.push([0.3, 1.5, 0.3, pu, 0.75, -pv, '#6a4a2c', T.BARK], [0.46, 0.36, 0.46, pu, 1, -pv, ROPE, T.THATCH], [0.5, 0.12, 0.5, pu, 1.56, -pv, '#4a3626', T.PLANK]);
        k.fixed.push([0.09, H - 1, 0.09, pu, (H + 1) / 2, -pv, ROPE, T.THATCH], [Math.abs(u - pu) + 0.09, 0.09, Math.abs(v - pv) + 0.09, (u + pu) / 2, H - 0.12, -(v + pv) / 2, ROPE, T.THATCH], [0.5, 0.3, 0.5, u, H - 0.15, -v, '#4a3626', T.PLANK]);
        k.solid(pu, pv, 0.28, 1.6);
        k.touch(pu, pv, 'Hak het touw door', 2.5);
        const g = new THREE.Group(), rope = mesh([[0.12, H - hang, 0.12, 0, (H - hang) / 2, 0, ROPE, T.THATCH]], false), ring = (m) => k.put(new THREE.Mesh(sharedGeo(RING), m), u, 0, v);
        g.add(mesh([[1.9, 1.5, 1.8, 0, 0, 0, '#8d857a', T.STONE], [1.4, 1.95, 1.3, 0.12, 0, -0.08, '#7d756a', T.STONE], [2.2, 0.8, 1.2, -0.05, -0.15, 0.1, '#857d72', T.STONE], [0.9, 0.12, 0.8, 0.1, 1, 0, '#6f9a4a', T.GRASS], [2.02, 0.16, 0.2, 0, 0.2, 0, ROPE, T.THATCH], [0.2, 0.16, 1.92, 0, 0.2, 0, ROPE, T.THATCH]]), rope);
        k.list.push({ ...k.P(u, v), g: k.put(g, u, hang, v), rope, y: hang, hang, v: 0, state: 'hangt', dim: ring(glowing('#c9a06a', 0.6, 0.4)), bright: ring(glowing('#ffcf3e', 1.8)) });
      }
    },
    use(k, g, q) { q.state = 'valt'; q.v = 0; q.at = k.t + 14; q.rope.visible = false; g.sound('span', q); },
    tick(k, g, m, dt) {
      for (const q of k.list) {
        const under = m && dist(m, q) < 2 + m.r * 0.7;
        q.bright.visible = q.state === 'hangt' && !!under;
        q.dim.visible = q.state === 'hangt' && !under;
        if (q.state === 'valt') {
          q.v += 30 * dt;
          q.y -= q.v * dt;
          if (q.y <= 0.9) {
            q.state = 'weg';
            g.fx.boom(q.x, 0, q.z, 2.6, '#d8c8a0', { smoke: ['#8d857a', '#b8b0a4'] });
            g.sound('instort', q);
            g.shake(0.5);
            for (const n of [...g.mobs]) if (n !== m && !n.dead && dist(n, q) < 2.4 + n.r) hurtMob(g, n, n.maxHp * 0.7, { kind: 'list' });
            if (m && dist(g.hero, q) < 2.1) hurtPlayer(g, m.dmg, m.level, { kind: 'area', from: { x: q.x, z: q.z, name: 'een vallende rots' } });
            if (under) k.hit(g, m);
          }
        } else if (q.state === 'weg' && k.t > q.at - 1.5) { q.state = 'zakt'; q.y = H + 1; } else if (q.state === 'zakt') { q.y = Math.max(q.hang, q.y - dt * 3); if (q.y === q.hang) q.state = 'hangt'; }
        q.g.visible = q.state !== 'weg';
        if (q.state !== 'valt') q.rope.visible = true;
        q.g.position.y = q.y;
        q.g.rotation.y = q.state === 'valt' ? q.g.rotation.y + dt * 2 : Math.sin(k.t * 0.8 + q.x) * 0.12;
      }
    },
  },

  // ---------- Arax: een fakkel in haar web ----------
  vuur: {
    build(k) {
      for (const u of [-9.5, 9.5]) {
        const flame = new THREE.Mesh(sharedGeo(fire('#ff8a2e')), solid), light = k.lamp(u, 2, 0, '#ff9a3e', 14, 11);
        k.pedestal(u, 0, 0.55, 0.7);
        k.fixed.push([1.1, 0.24, 1.1, u, 0.8, 0, IRON, T.METAL], [1.24, 0.1, 1.24, u, 0.96, 0, '#5a5f68', T.METAL], [0.94, 0.06, 0.94, u, 1, 0, '#3a2018', T.MAGMA]);
        light.flicker = true;
        k.put(flame, u, 1, 0);
        k.touch(u, 0, 'Steek een fakkel aan', 2.6);
        k.list.push({ ...k.P(u, 0), flame, light });
      }
    },
    use(k, g, q) { g.carry = { kind: 'fakkel', name: 'Brandende fakkel', color: '#ff9a2e', time: 7, until: g.t + 7 }; g.sound('flame', q); puffs(g, { ...q, y: 1.5 }, ['#ff9a2e', '#ffe08a']); g.popup('Nu snel naar Arax!', '#ffb05a'); },
    swing(k, g, m) {
      if (g.carry?.kind !== 'fakkel') return false;
      if (!facing(g, m, m.r + 4.4)) { if (facing(g, m, 30)) g.popup('Ze is te ver weg', '#c9c9c9'); return false; }
      fling(g, m, TORCH, () => {
        g.fx.boom(m.x, m.base + m.h * 0.3, m.z, 3, '#ff8a2e');
        g.sound('flame', m);
        g.sound('boom', m);
        if (k.hit(g, m)) afflict(g, m, 'burn', 4, m.maxHp * 0.004);
      });
      return true;
    },
    tick(k) { const low = k.rest > 0 ? 0.25 : 1; for (const q of k.list) { q.flame.scale.set(low, low * (0.95 + Math.sin(k.t * 11 + q.x) * 0.12), low); q.light.power = 14 * low; } },
  },

  // ---------- Slibora: een stinkzwam in haar bek ----------
  zwam: {
    special: 'hap',
    build(k) {
      for (const [u, v] of [[-9.6, 3], [9.6, 3], [0, 9.7]]) {
        const cap = k.put(new THREE.Mesh(sharedGeo(SWAMP_CAP), solid), u, 0.1, v);
        k.fixed.push([1.5, 0.12, 1.5, u, 0.05, -v, '#4a5a2e', T.MUD], [0.9, 0.2, 0.8, u + 0.2, 0.08, -v - 0.1, '#5a6a36', T.MUD]);
        cap.castShadow = true;
        k.lamp(u, 1.2, v, '#c8f04a', 5, 6);
        k.touch(u, v, 'Pluk de stinkzwam', 2.4);
        k.list.push({ ...k.P(u, v), cap });
      }
    },
    use(k, g, q) { g.carry = { kind: 'zwam', name: 'Stinkzwam', color: '#c8f04a', time: 25, until: g.t + 25 }; q.at = k.t + 9; g.sound('pluck', q); g.tip('zwam', 'Wacht tot Slibora haar bek openspert en je naar zich toe zuigt. Haal dan uit, en ze slikt de stinkzwam door.'); },
    swing(k, g, m) {
      if (g.carry?.kind !== 'zwam' || !facing(g, m, m.r + 11)) return false;
      if (!m.act?.mouth) return false;
      fling(g, m, SWAMP_CAP, () => { puffs(g, { x: m.x, y: m.base + m.h * 0.6, z: m.z }, ['#c8f04a', '#8a4a9a', '#e8ff9a'], { n: 40, speed: 4 }); g.sound('blub', m); g.sound('splash', m); k.hit(g, m); });
      return true;
    },
    tick(k, g, m, dt) {
      for (const q of k.list) {
        const grown = clamp(1 - ((q.at || 0) - k.t) / 1.5, 0, 1);
        q.cap.scale.setScalar(0.02 + grown * (1.05 + Math.sin(k.t * 2 + q.x) * 0.04));
        if (grown > 0.9 && Math.random() < dt * 5) g.particles.burst(q.x, 0.9, q.z, { n: 1, color: ['#c8f04a', '#9ac83a'], speed: 0.3, up: 0.8, size: 0.12, life: 1.4, gravity: -0.4, glow: 1.2, spread: 0.3 });
      }
    },
  },

  // ---------- Nefkar: een zonnestraal over een spiegel ----------
  spiegel: {
    build(k) {
      k.sun = 0;
      for (const [u, v, r] of [[-9.6, 0, -Math.PI / 2], [9.6, 0, Math.PI / 2], [0, 9.6, 0]]) {
        const gold = '#c9a24a', g = new THREE.Group(), y = 1.5, light = k.lamp(u, 2.6, v, '#ffe9a0', 0, 13);
        g.add(mesh([[0.14, 0.8, 0.14, 0, 0.75, 0, '#4a4e58', T.METAL], [1.36, 1.36, 0.12, 0, y + 0.1, 0, gold, T.METAL], [1.1, 1.1, 0.18, 0, y + 0.1, 0, '#e4f6ff', T.METAL, { glow: 0.25 }], [0.3, 0.3, 0.2, 0, y + 0.86, 0, gold, T.METAL, { r: [0, 0, 0.785] }]]));
        k.pedestal(u, v, 0.4, 0.8);
        // Een gat in het plafond waar de zon door valt
        k.fixed.push([1.5, 0.2, 1.5, u * 0.99, H - 0.08, -v * 0.99, shade(k.stone, 1.3), k.tex]);
        const shaft = new THREE.Group(), box = sharedGeo(CUBE);
        for (const [w, c, p, o] of [[0.7, '#fff6d0', 1.3, 0.34], [1.25, '#ffd86a', 1, 0.13]]) { const m = new THREE.Mesh(box, glowing(c, p, o)); m.scale.set(w, H - 2.1, w); shaft.add(m); }
        k.put(shaft, u, 2.1 + (H - 2.1) / 2, v);
        g.rotation.y = r;
        k.put(g, u, 0, v);
        k.touch(u, v, 'Stuur de zon naar waar je kijkt', 2.6).around = true;
        k.list.push({ ...k.P(u, v), g, y, want: r, shaft, light });
      }
    },
    ready: (k, i) => i === k.sun && !k.ray,
    use(k, g, q) {
      // Kijk je naar hem, dan draait de spiegel altijd mee, ook als hij er vlak naast staat
      const { me, boss: m } = g, him = m && Math.abs(angleDiff(angleTo(me, m), me.yaw + Math.PI)) < Math.atan2(m.r + 0.3, dist(me, m)), to = him ? m : aim(g, 40, 0.5), a = angleTo(q, to), mid = angleTo(q, { x: k.cx, z: k.cz });
      if (!him && (dist(q, to) < 2 || Math.abs(angleDiff(a, mid)) > 1.45)) { g.sound('nope'); return g.popup('Kijk naar Nefkar, en raak dan de spiegel aan', '#ffe95a'); }
      q.want = a - k.yaw;
      k.ray = { q, a, t: 0 };
      g.sound('span', q);
      g.tip('spiegel', 'De straal komt waar jij naar kijkt, een tel nadat je de spiegel aanraakt.');
    },
    tick(k, g, m, dt) {
      const r = k.ray;
      for (const [i, q] of k.list.entries()) {
        q.g.rotation.y += angleDiff(q.want, q.g.rotation.y) * Math.min(1, dt * 8);
        q.shaft.visible = i === k.sun;
        q.light.power = i === k.sun ? 20 + Math.sin(k.t * 2) * 2 : 0;
        if (i === k.sun && Math.random() < dt * 14) g.particles.burst(q.x, rand(1.5, 5), q.z, { n: 1, color: ['#fff0b8', '#ffd86a'], speed: 0.2, up: 0.2, size: 0.05, life: 1.4, gravity: -0.06, glow: 2, spread: 0.5 });
      }
      if (!r) return;
      r.t += dt;
      if (r.t < 0.6) return;
      const s = Math.sin(r.a), c = Math.cos(r.a), { space } = g.area;
      if (!r.beam) {
        r.len = 1.2;
        while (r.len < 26 && !space.hit(r.q.x + s * r.len, 1.6, r.q.z + c * r.len)) r.len += 0.4;
        r.beam = g.fx.beam('#ffd23e', 0.8);
        g.stage.scene.add(r.beam);
        r.beam.userData.set({ x: r.q.x, y: 1.6, z: r.q.z }, { x: r.q.x + s * r.len, y: 1.6, z: r.q.z + c * r.len });
        g.sound('straal', r.q);
        g.sound('zap', r.q);
      }
      if (m && !r.done) {
        const dx = m.x - r.q.x, dz = m.z - r.q.z, along = dx * s + dz * c, side = Math.abs(dx * c - dz * s);
        if (along > 0 && along < r.len + m.r && side < m.r + 0.5) { r.done = true; puffs(g, { x: m.x, y: m.base + m.h * 0.6, z: m.z }, ['#ffe08a', '#fff6d0', '#ff9a2e'], { n: 40, speed: 4 }); k.hit(g, m); }
      }
      if (r.t > 1.5) { g.stage.scene.remove(r.beam); k.ray = null; k.sun = pick([0, 1, 2].filter((i) => i !== k.sun)); g.sound('draai', k.list[k.sun]); }
    },
    reset(k, g) { if (k.ray?.beam) g.stage.scene.remove(k.ray.beam); k.ray = null; },
  },

  // ---------- Sylva: vier vuurschalen tegelijk ----------
  schalen: {
    build(k) {
      for (const [u, v] of [[-9.6, -5], [9.6, -5], [9.6, 5], [-9.6, 5]]) {
        const flame = new THREE.Mesh(sharedGeo(fire('#ff9a3e')), solid), light = k.lamp(u, 2.1, v, '#ff9a3e', 0, 12);
        k.pedestal(u, v, 0.62, 0.66);
        k.fixed.push([1.16, 0.22, 1.16, u, 0.86, -v, IRON, T.METAL], [1.3, 0.1, 1.3, u, 1, -v, '#5a5f68', T.METAL], [1, 0.05, 1, u, 1.03, -v, '#bfe4f4', T.ICE]);
        light.flicker = true;
        k.put(flame, u, 1.02, v);
        k.touch(u, v, 'Steek de vuurschaal aan', 2.6);
        k.list.push({ ...k.P(u, v), flame, light, until: 0 });
      }
    },
    ready: (k, i) => k.list[i].until <= k.t,
    use(k, g, q, m) {
      q.long = m.phase > 2 ? 12 : 14;
      q.until = k.t + q.long;
      g.sound('flame', q);
      puffs(g, { ...q, y: 1.4 }, ['#ff9a2e', '#ffe08a']);
      const n = k.list.filter((o) => o.until > k.t).length;
      if (n < 4) return g.popup(`${n} van 4 schalen branden`, '#ffb05a');
      for (const o of k.list) { o.until = 0; puffs(g, { ...o, y: 1.6 }, ['#ff9a2e', '#ffe08a', '#ffffff'], { n: 24, speed: 4 }); }
      g.fx.ring(m.x, m.base + 0.4, m.z, 5, { color: '#ff9a3e', time: 0.6, size: 0.4 });
      g.sound('sizzle', m);
      k.hit(g, m);
    },
    tick(k, g) {
      for (const q of k.list) {
        const left = clamp((q.until - k.t) / (q.long || 14), 0, 1), on = left > 0;
        if (q.on && !on && k.rest <= 0) g.sound('sizzle', q);
        q.on = on;
        q.flame.visible = on;
        q.flame.scale.set(0.55 + left * 0.6, (0.4 + left * 0.9) * (1 + Math.sin(k.t * 12 + q.x) * 0.1), 0.55 + left * 0.6);
        q.light.power = on ? 6 + left * 14 : 0;
      }
    },
    reset(k) { for (const q of k.list) q.until = 0; },
  },

  // ---------- Ignarok: een harpoen als hij vuur spuwt ----------
  harpoen: {
    special: 'breath',
    build(k) {
      const wood = '#5a3a22', shot = [[0.1, 0.1, 2.1, 0, 0, 0.3, '#8a8f98', T.METAL], [0.3, 0.1, 0.5, 0, 0, 1.5, '#e4ecf4', T.METAL], [0.14, 0.12, 0.3, 0, 0, 1.85, '#ffffff', T.METAL], [0.26, 0.05, 0.3, 0, 0, -0.7, '#c23a2e', T.FEATHER]];
      for (const u of [-9.4, 9.4]) {
        const g = new THREE.Group(), bow = new THREE.Group(), bolt = mesh(shot, false);
        k.fixed.push([1.3, 0.24, 1.3, u, 0.12, 0, wood, T.PLANK], [0.42, 0.9, 0.42, u, 0.6, 0, wood, T.BARK]);
        k.solid(u, 0, 0.62, 1.7);
        bow.add(mesh([[0.3, 0.26, 2, 0, -0.18, 0, wood, T.PLANK], [2.5, 0.14, 0.18, 0, 0, 0.75, '#4a4e58', T.METAL], [0.5, 0.14, 0.18, -1.35, 0, 0.6, '#4a4e58', T.METAL, { r: [0, -0.5, 0] }], [0.5, 0.14, 0.18, 1.35, 0, 0.6, '#4a4e58', T.METAL, { r: [0, 0.5, 0] }], [0.34, 0.34, 0.2, 0, -0.1, -1, '#c9a24a', T.METAL], [1.5, 0.03, 0.03, -0.75, 0, 0.1, '#e8e4d8', T.CLOTH, { r: [0, 0.75, 0] }], [1.5, 0.03, 0.03, 0.75, 0, 0.1, '#e8e4d8', T.CLOTH, { r: [0, -0.75, 0] }]]), bolt);
        g.add(bow);
        k.put(g, u, 1.3, 0);
        k.lamp(u, 2.4, 0, '#ffb05a', 6, 7);
        k.touch(u, 0, 'Schiet de harpoen af', 2.7);
        k.list.push({ ...k.P(u, 0), g, bow, bolt, shot });
      }
    },
    use(k, g, q, m) {
      const open = !!m.act?.mouth, o = mesh(q.shot, false), y = m.base + m.h * 0.5, time = 0.08 + dist(q, m) / 44, a = angleTo(q, m);
      q.at = k.t + (open ? 6 : 7);
      o.rotation.y = a;
      g.sound('crossbow', q);
      g.sound('ketting', q);
      g.shake(0.2);
      g.fx.add(o, time, (t) => o.position.set(lerp(q.x, m.x, t), lerp(1.4, y, t), lerp(q.z, m.z, t)));
      g.after(time, () => {
        if (m.dead || m.kneel || g.boss !== m) return;
        if (open) { g.fx.boom(m.x, y, m.z, 2, '#ffb05a'); return k.hit(g, m); }
        g.sound('block', m);
        g.particles.burst(m.x, y, m.z, { n: 16, color: ['#ffe9a0', '#ffffff'], speed: 5, size: 0.08, life: 0.4, glow: 2.4 });
        g.popup('De harpoen ketst af op zijn schubben', '#c9c9c9');
        g.tip('harpoen', 'Schiet pas als Ignarok zijn bek opent om vuur te spuwen. Alleen dan ligt zijn borst bloot.');
      });
    },
    tick(k, g, m, dt) {
      for (const q of k.list) {
        const want = m ? angleTo(q, m) - k.yaw : q.g.rotation.y;
        q.g.rotation.y += angleDiff(want, q.g.rotation.y) * Math.min(1, dt * 4);
        q.bolt.visible = (q.at || 0) <= k.t && k.rest <= 0;
      }
    },
  },

  // ---------- Morvath: sla de zwarte zon terug ----------
  zon: {
    special: 'zon',
    build() {},
    /** De baas gooit de zon. Hoe verder het gevecht, hoe vaker hij hem zelf ook terugslaat. */
    cast(k, g, m) {
      const o = new THREE.Group(), box = sharedGeo(CUBE);
      for (const [s, c, p, a] of [[1.05, '#0c0612', 1, 1], [1.4, '#5a1f8a', 1.2, 0.55], [1.85, '#d65cff', 1.4, 0.2]]) { const q = new THREE.Mesh(box, glowing(c, p, a)); q.scale.setScalar(s); o.add(q); }
      g.stage.scene.add(o);
      const s = Math.sin(m.yaw), c = Math.cos(m.yaw);
      k.orb = { o, x: m.x + s * (m.r + 1.2), y: m.base + m.h * 0.6, z: m.z + c * (m.r + 1.2), v: 6.5, left: m.phase - 1, back: false, t: 0, light: g.lights.add({ x: m.x, y: 2, z: m.z, color: '#d65cff', power: 26, range: 13, first: true }) };
      g.sound('summon', m);
    },
    swing(k, g) {
      const s = k.orb;
      if (!s || s.back || !facing(g, s, 3.9, 1.2)) return false;
      return this.strike(g, s);
    },
    strike(g, s) {
      s.back = true;
      s.v = Math.min(17, s.v + 3.5);
      g.sound('parry', s);
      g.shake(0.25);
      g.popup('Terug!', '#ffe95a');
      g.particles.burst(s.x, s.y, s.z, { n: 24, color: ['#ffe95a', '#ffffff', '#d65cff'], speed: 5, size: 0.12, life: 0.5, glow: 2.6 });
      return true;
    },
    tick(k, g, m, dt) {
      const s = k.orb, { hero } = g;
      if (!s) return;
      s.t += dt;
      if (!m || s.t > 16) return this.reset(k, g);
      const to = s.back ? { x: m.x, y: m.base + m.h * 0.55, z: m.z } : { x: hero.x, y: hero.y + 1.2, z: hero.z }, dx = to.x - s.x, dy = to.y - s.y, dz = to.z - s.z, D = Math.hypot(dx, dy, dz) || 1, go = Math.min(D, s.v * dt);
      s.x += (dx / D) * go; s.y += (dy / D) * go; s.z += (dz / D) * go;
      s.o.position.set(s.x, s.y, s.z);
      s.o.children.forEach((q, i) => q.rotation.set(s.t * (3 - i), s.t * (2 + i), 0));
      Object.assign(s.light, { x: s.x, y: s.y, z: s.z });
      g.particles.burst(s.x, s.y, s.z, { n: 2, color: ['#d65cff', '#2a0a3a', '#ff8adf'], speed: 0.8, up: 0.2, size: 0.2, life: 0.6, gravity: 0, glow: 1.6, spread: 0.6 });
      if (!s.back && g.area.space.hit(s.x, s.y, s.z, 0.3)) { this.burst(k, g, s, 3); return; }
      if (s.back) {
        if (D > m.r + 1.1) return;
        if (s.left > 0) { s.left--; s.back = false; s.v = Math.min(17, s.v + 1.5); m.atk = null; swing(m, 0.6, () => {}); g.sound('parry', m); g.popup(`Morvath slaat hem ook terug!`, '#d65cff'); } else { this.burst(k, g, s, 0); k.hit(g, m); }
      } else if (D < 0.9) {
        if (hero.block && g.t - hero.blockAt < 0.35) this.strike(g, s);
        else { this.burst(k, g, s, 0); hurtPlayer(g, m.dmg * 1.5, m.level, { kind: 'area', from: { x: s.x, z: s.z, name: 'de zwarte zon', level: m.level } }); }
      }
    },
    /** Hij klapt uit elkaar. r = hoe dichtbij dat pijn doet als hij tegen een pilaar komt. */
    burst(k, g, s, r) {
      g.fx.boom(s.x, s.y - 0.5, s.z, 3.4, '#d65cff');
      g.sound('boom', s);
      if (r && dist(g.hero, s) < r && g.boss) hurtPlayer(g, g.boss.dmg * 0.6, g.boss.level, { kind: 'area', from: { x: s.x, z: s.z, name: 'de zwarte zon' } });
      this.reset(k, g);
    },
    reset(k, g) { if (!k.orb) return; g.stage.scene.remove(k.orb.o); g.lights.remove(k.orb.light); k.orb = null; },
  },
};

export class TrickRoom extends RoomKit {
  constructor(D, room, kind, away) {
    super(D, room, away);
    Object.assign(this, { kind, own: TRICKS[kind] || find('TRICKS', kind), list: [], spots: [], rest: 0, wait: 6 });
    this.own.build(this);
    this.bakeFixed();
  }
  touch(u, v, label, r) { const o = this.spot('list', u, v, this.spots.length, label, r); this.spots.push(o); return o; }
  /** Kun je hier nu iets mee? */
  ready(o) { return this.rest <= 0 && (this.own.ready ? this.own.ready(this, o.i) : (this.list[o.i].at || 0) <= this.t); }
  use(g, o) { if (g.boss && this.ready(o)) this.own.use(this, g, this.list[o.i], g.boss); }
  /** Je haalt uit. True als die klap naar de list ging en niet naar een vijand. */
  swing(g) { return this.rest <= 0 && !!g.boss && !g.boss.kneel && !!this.own.swing?.(this, g, g.boss); }
  /** De aanval die bij de list hoort, als het daar tijd voor is. */
  special() {
    if (!this.own.special || this.rest > 0 || this.wait > 0) return null;
    this.wait = 9;
    return this.own.special;
  }
  hit(g, m) {
    this.rest = REST;
    g.carry = null;
    return trickHit(g, m);
  }
  /** Haalt weg wat er nog vliegt of brandt, voor als je weggaat of doodgaat. */
  clear(g) { this.own.reset?.(this, g); g.carry = null; }
  update(dt, g) {
    const m = g.boss && !g.boss.dead && !g.boss.kneel ? g.boss : null;
    this.t += dt;
    this.rest = Math.max(0, this.rest - dt);
    if (m) this.wait -= dt;
    else if (this.busy) { this.clear(g); this.wait = 6; this.rest = 0; }
    this.busy = !!m;
    if (g.carry && g.carry.until < g.t) { if (g.carry.kind === 'fakkel') { g.sound('sizzle'); g.popup('Je fakkel dooft', '#c9c9c9'); } g.carry = null; }
    this.own.tick(this, g, m, dt);
  }
}
