// Je wolf en je huisdier: ze lopen mee, bijten en rapen goud op.
import { PETS } from '../data/quests.js';
import { makeModel } from '../gfx/models.js';
import { dispose } from '../gfx/build.js';
import { angleDiff, angleTo, clamp, dist } from '../core/util.js';
import { hurtMob } from './combat.js';
import { removeDrop } from './loot.js';

function addAlly(g, model, o) {
  const rig = makeModel(model), { me } = g, a = { rig, x: me.x + 1, z: me.z + 1, y: me.y, r: 0.3, h: 1, yaw: 0, walk: 0, move: 0, cd: 1, t: 0, ...o };
  rig.group.position.set(a.x, a.y, a.z);
  g.stage.scene.add(rig.group);
  g.allies.push(a);
  return a;
}
export function removeAlly(g, a) {
  const i = g.allies.indexOf(a);
  if (i >= 0) g.allies.splice(i, 1);
  g.stage.scene.remove(a.rig.group);
  dispose(a.rig.group);
}

export function summonWolf(g, dmg, time) {
  for (const a of g.allies.filter((x) => x.wolf)) removeAlly(g, a);
  const a = addAlly(g, { kind: 'beast', look: 'wolf', skin: '#d8e0ea', cloth: '#7f8fa8', eyes: '#7affd8', scale: 1.15 }, { wolf: true, dmg: dmg * (1 + g.d.pet / 100), until: g.t + time, speed: 9 });
  g.particles.burst(a.x, a.y + 0.6, a.z, { n: 24, color: ['#7affd8', '#ffffff'], speed: 3, up: 2, size: 0.13, life: 0.8, glow: 2 });
  g.sound('growl');
}

/** Zet het gekozen huisdier naast de speler. */
export function setPet(g) {
  for (const a of g.allies.filter((x) => x.pet)) removeAlly(g, a);
  if (g.p.pet) addAlly(g, PETS[g.p.pet].model, { pet: g.p.pet, speed: 8 });
}

export function updateAllies(g, dt) {
  const { me } = g;
  for (const a of [...g.allies]) {
    if (a.until && a.until < g.t) { g.particles.burst(a.x, a.y + 0.6, a.z, { n: 16, color: ['#7affd8', '#ffffff'], speed: 2, up: 2, size: 0.12, life: 0.8, glow: 2, gravity: -1 }); removeAlly(g, a); continue; }
    a.t += dt;
    a.cd -= dt;
    a.atk = Math.max(0, (a.atk || 0) - dt / 0.5);
    const power = a.wolf ? a.dmg : g.d.dmg * 0.22 * (1 + g.d.pet / 100), reach = a.wolf ? 14 : 8;
    let goal = null, want = 1.7;
    if (!me.dead && !g.safe) {
      const m = g.mobs.filter((e) => !e.dead && !e.buried && e.awake && e.hov < 1.8 && dist(e, me) < reach && dist(e, a) < 16).sort((x, y) => dist(x, a) - dist(y, a))[0];
      if (m) { goal = m; want = m.r + 0.8; if (dist(a, m) < want + 0.4 && a.cd <= 0) { a.cd = a.wolf ? 0.9 : 1.5; a.atk = 1; hurtMob(g, m, power, { kind: 'ally', knock: 1, from: a }); } }
    }
    if (!goal && a.pet) { const c = g.drops.find((e) => e.type !== 'item' && e.t > 0.8 && dist(e, a) < 9); if (c) { goal = c; want = 0.3; if (dist(a, c) < 0.6 && g.pickup(c) !== false) { removeDrop(g, c); goal = null; } } }
    const back = dist(a, me) > (goal ? 18 : 3.2);
    if (back || !goal) { goal = me; want = a.wolf ? 2.4 : 1.9; }
    if (dist(a, me) > 26 || Math.abs(a.y - me.y) > 9) { a.x = me.x - 1; a.z = me.z - 1; a.y = me.y; }
    const D = dist(a, goal), ang = angleTo(a, goal);
    if (D > want) {
      const s = Math.min(a.speed * (me.horse ? 1.7 : 1), 2 + D * 2.2) * dt, x = a.x, z = a.z;
      g.area.space.move(a, Math.sin(ang) * s, Math.cos(ang) * s, 1.6);
      const w = Math.hypot(a.x - x, a.z - z);
      a.walk += w / Math.max(0.5, a.rig.scale);
      a.move = Math.min(1.3, w / dt / 5);
    } else a.move *= 0.8;
    a.yaw += clamp(angleDiff(ang, a.yaw), -dt * 9, dt * 9);
    const f = g.area.floor(a.x, a.z, a.y + 1.6);
    a.y += clamp(f - a.y, -12 * dt, 10 * dt);
    a.rig.group.position.set(a.x, a.y, a.z);
    a.rig.group.rotation.y = a.yaw;
    a.rig.animate({ t: a.t, walk: a.walk, move: a.move, atk: a.atk > 0 ? 1 - a.atk : 0, hover: 0, happy: true, hop: a.rig.model.kind === 'slime' && a.move > 0.2 ? (a.t * 1.8) % 1 : 0 });
  }
}
