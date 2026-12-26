// De spelwereld in beweging: speler, mobs, bazen, projectielen, buit en kisten.
import * as THREE from 'three';
import { MOBS, BOSSES, ZONES, RARITIES } from './data.js';
import * as R from './rules.js';
import { buildWorld, zoneAt } from './world.js';
import { buildDungeon, TILE } from './dungeon.js';
import * as M from './models.js';
import { clamp, pick, angleDiff } from './util.js';
import { play } from './audio.js';

const ACTIVE = 56; // mobs verder weg staan stil en zijn onzichtbaar
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Game {
  constructor(scene, player, hooks) {
    this.scene = scene;
    this.p = player;
    this.hooks = hooks; // { toast, banner, open, changed, hands, look }
    this.world = buildWorld();
    this.world.mobs = [];
    this.time = 0;
    this.texts = [];
    this.shake = 0;
    this.me = { x: 0, z: 0, y: 0, vx: 0, vz: 0, face: 0, swing: 0, cooldown: 0, hitAt: 0, dodge: 0, dodgeCd: 0, potionCd: 0, hurt: 0, safe: 0, moving: 0, r: 0.45, dead: 0 };
    this.refresh();
    this.me.hp = this.d.maxHp;
    for (const t of this.world.things) if (t.type === 'chest' && player.chests.includes(t.id)) this.markOpened(t);
    this.enter(this.world, this.world.spawn);
  }

  /** Herberekent stats en uiterlijk nadat gear, punten of level veranderen. */
  refresh() {
    const old = this.d;
    this.d = R.derive(this.p);
    if (old) this.me.hp = clamp(this.me.hp + Math.max(0, this.d.maxHp - old.maxHp), 0, this.d.maxHp);
    const { weapon, armor } = this.p.gear;
    const color = (i) => (i ? R.tierOf(i.ilvl).color : undefined);
    const key = JSON.stringify([weapon?.kind, ...[weapon, armor].map(color)]);
    if (key !== this.lookKey) {
      this.lookKey = key;
      this.hooks.hands({ weapon: weapon?.kind, weaponColor: color(weapon), sleeve: color(armor) || '#3565a8' });
    }
    this.hooks.changed();
  }

  enter(area, at) {
    if (this.area) {
      this.scene.remove(this.area.group);
      for (const o of [...this.shots, ...this.drops, ...this.marks]) this.scene.remove(o.mesh);
      if (this.area.kind === 'dungeon') {
        for (const m of this.area.mobs) { this.scene.remove(m.model); M.dispose(m.model); }
        M.dispose(this.area.group);
      } else for (const m of this.area.mobs) m.model.visible = false;
    }
    this.area = area;
    this.shots = [];
    this.drops = [];
    this.marks = [];
    this.texts = [];
    this.scene.add(area.group);
    this.me.x = at.x;
    this.me.z = at.z;
    this.me.y = area.heightAt(at.x, at.z);
    this.zone = null;
    this.hooks.look(at.face ?? Math.PI);
  }

  enterDungeon(zoneId) {
    const cleared = this.p.bosses.includes(zoneId);
    const area = buildDungeon(zoneId, this.p.level, cleared);
    area.mobs = [];
    this.enter(area, area.spawn);
    for (const s of area.packs) this.spawnMob(s);
    this.hooks.banner(ZONES[zoneId].dungeon.name, 'Versla de eindbaas');
    this.hooks.changed();
  }

  leaveDungeon() {
    const { x, z } = ZONES[this.area.zone].dungeon;
    this.enter(this.world, { x, z: z + 4, face: 0 });
    this.hooks.changed();
  }

  spawnMob(s) {
    const def = s.boss ? BOSSES[s.boss] : MOBS[s.type];
    const elite = s.elite ?? (!s.boss && Math.random() < 0.06);
    const st = R.mobStats(def, s.level, elite);
    const model = M.character(def.model);
    if (elite) model.scale.multiplyScalar(1.3);
    const m = {
      ...st, def, level: s.level, elite, boss: !!s.boss, spot: s, name: (elite ? 'Elite ' : '') + def.name,
      x: s.x, z: s.z, y: this.area.heightAt(s.x, s.z), hp: st.maxHp, face: Math.random() * 6, model,
      r: s.boss ? 1 : 0.5, state: 'idle', t: Math.random() * 3, wind: 0, cd: 1, special: 4, flash: 0, moving: 0, phase: Math.random() * 9,
    };
    if (s.boss) { m.xp *= 12; m.gold *= 12; }
    if (s.minion) { m.xp = Math.round(m.xp * 0.3); m.gold = 0; m.minion = true; }
    s.mob = m;
    this.area.mobs.push(m);
    this.scene.add(model);
    return m;
  }

  removeMob(m) {
    m.gone = true;
    m.spot.mob = null;
    this.scene.remove(m.model);
    M.dispose(m.model);
  }

  text(x, y, z, str, color, size = 15) {
    this.texts.push({ x: x + (Math.random() - 0.5) * 0.7, y, z, str, color, size, t: 0 });
  }

  /** Tekst over jezelf verschijnt vlak voor je, want je ziet je eigen lichaam niet. */
  textMe(str, color, size) {
    const { me } = this;
    this.text(me.x + Math.sin(me.face) * 3, me.y + 1.2, me.z + Math.cos(me.face) * 3, str, color, size);
  }

  move(e, dx, dz) {
    const { blocked } = this.area;
    // Zit iets toch vast, dan mag het altijd bewegen om vrij te komen.
    const stuck = blocked(e.x, e.z, e.r);
    let ok = false;
    if (dx && (stuck || !blocked(e.x + dx, e.z, e.r))) { e.x += dx; ok = true; }
    if (dz && (stuck || !blocked(e.x, e.z + dz, e.r))) { e.z += dz; ok = true; }
    return ok;
  }

  // ---------- Speler ----------
  updatePlayer(dt, input) {
    const { me, d } = this;
    for (const k of ['cooldown', 'dodge', 'dodgeCd', 'potionCd', 'hurt']) me[k] = Math.max(0, me[k] - dt);
    me.swing = Math.max(0, me.swing - dt / Math.min(0.35, d.weapon.speed));
    me.safe += dt;
    if (me.safe > 6) me.hp = Math.min(d.maxHp, me.hp + d.maxHp * 0.03 * dt);

    const len = Math.hypot(input.x, input.z);
    if (input.dodge && !me.dodgeCd) {
      me.dodge = 0.28;
      me.dodgeCd = 0.9;
      me.vx = len ? input.x / len : Math.sin(me.face);
      me.vz = len ? input.z / len : Math.cos(me.face);
      play('dodge');
    }
    if (me.dodge) {
      this.move(me, me.vx * 19 * dt, me.vz * 19 * dt);
    } else if (len) {
      const s = d.speed * (me.swing > 0 ? 0.65 : 1) * dt;
      this.move(me, (input.x / len) * s, (input.z / len) * s);
    }
    me.moving = len || me.dodge ? 1 : 0;
    me.face = input.aim;

    if (input.attack && !me.cooldown && !me.dodge) {
      me.cooldown = d.weapon.speed;
      me.swing = 1;
      me.hitAt = 0.1;
      play(d.weapon.ranged ? 'shoot' : 'swing');
    }
    if (me.hitAt > 0 && (me.hitAt -= dt) <= 0) this.playerHit();

    this.settle(me, dt);
  }

  settle(e, dt) {
    e.y += (this.area.heightAt(e.x, e.z) - e.y) * Math.min(1, dt * 14);
  }

  pose(e, model, dt) {
    this.settle(e, dt);
    model.position.set(e.x, e.y, e.z);
    model.rotation.set(0, model.rotation.y + angleDiff(e.face, model.rotation.y) * Math.min(1, dt * 16), 0);
    model.userData.pose(this.time + (e.phase || 0), e.moving, e.wind > 0 ? 1 : e.swing || 0);
  }

  playerHit() {
    const { me, d } = this;
    if (d.weapon.ranged) {
      this.shoot(me, me.face, 24, '#f4ead0', { mine: true, life: d.weapon.range / 24 });
      return;
    }
    for (const m of this.area.mobs) {
      const reach = d.weapon.range + m.r;
      const a = Math.atan2(m.x - me.x, m.z - me.z);
      const gap = dist(m, me);
      if (gap < reach && (gap < 1.2 || Math.abs(angleDiff(a, me.face)) < d.weapon.arc / 2) && this.area.los(me.x, me.z, m.x, m.z)) this.damageMob(m);
    }
  }

  damageMob(m) {
    if (m.gone) return;
    const crit = Math.random() < this.d.crit;
    const dmg = Math.max(1, Math.round(this.d.dmg * (0.9 + Math.random() * 0.2) * (crit ? 2 : 1) * R.damageDealtFactor(m.level, this.p.level)));
    m.hp -= dmg;
    m.flash = 0.09;
    if (m.state !== 'charge') m.state = 'chase';
    play(crit ? 'crit' : 'hit');
    this.text(m.x, m.y + 2.2 * m.model.scale.y, m.z, crit ? `${dmg}!` : `${dmg}`, crit ? '#ffd23e' : '#ffffff', crit ? 24 : 17);
    if (!m.boss) {
      const a = Math.atan2(m.x - this.me.x, m.z - this.me.z);
      this.move(m, Math.sin(a) * 0.35, Math.cos(a) * 0.35);
    }
    // Vrienden in de buurt helpen mee.
    for (const o of this.area.mobs) if (o.state === 'idle' && dist(o, m) < 6 && this.area.los(o.x, o.z, m.x, m.z)) o.state = 'chase';
    if (m.hp <= 0) this.killMob(m);
  }

  killMob(m) {
    const { p } = this;
    const world = this.area.kind === 'world';
    if (world && !m.minion) m.spot.respawn = this.time + 45;
    this.removeMob(m);
    this.gainXp(Math.max(1, Math.round(m.xp * R.xpFactor(m.level, p.level))), m);
    if (m.gold) this.drop(m.x, m.z, { gold: Math.max(1, Math.round(m.gold * (0.7 + Math.random() * 0.6))) });
    if (m.boss) return this.bossDefeated(m);
    if (m.minion) return;
    if (Math.random() < (m.elite ? 1 : 0.2)) this.drop(m.x, m.z, { item: R.lootItem(m.elite ? 'elite' : 'mob', m.level) });
    if (Math.random() < (m.elite ? 0.5 : 0.09)) this.drop(m.x, m.z, { potion: 1 });
  }

  gainXp(xp, at) {
    this.text(at.x, at.y + 1.4, at.z, `+${xp} XP`, '#b48cff', 14);
    const gained = R.addXp(this.p, xp);
    if (gained) {
      this.refresh();
      this.me.hp = this.d.maxHp;
      play('level');
      this.hooks.banner(`Level ${this.p.level}!`, `${this.p.points} punten te verdelen (druk op I)`);
      this.stock = null;
    }
    this.hooks.changed();
  }

  bossDefeated(m) {
    const { p, area } = this;
    const zone = area.zone;
    for (const o of [...area.mobs]) if (o.minion && !o.gone) this.removeMob(o);
    for (const s of this.shots) s.life = 0;
    for (const k of this.marks) k.t = Infinity;
    const first = !p.bosses.includes(zone);
    if (first) p.bosses.push(zone);
    const { x, z } = area.bossSpot;
    const chest = M.mesh(M.chestParts(true));
    chest.position.set(x, 0, z);
    chest.scale.setScalar(1.4);
    const exit = M.mesh(M.exitParts(), false);
    exit.position.set(x, 0, z - 6);
    area.group.add(chest, exit);
    area.things.push(
      { type: 'chest', reward: true, x, z, r: 3, label: 'Beloningskist', prompt: 'openen', level: m.level + 1, mesh: chest },
      { type: 'exit', x, z: z - 6, r: 2, label: 'Uitgang', prompt: 'terug naar buiten' },
    );
    this.stock = null;
    play('win');
    const all = p.bosses.length === Object.keys(ZONES).length;
    this.hooks.banner(`${m.def.name} verslagen!`, first && all ? 'Alle eindbazen zijn gevallen. Jij hebt Duisterdal gered!' : 'Open de beloningskist');
    this.hooks.changed();
  }

  hurtPlayer(raw, level, from) {
    const { me } = this;
    if (me.dodge || me.dead) return;
    const dmg = R.incomingDamage(raw * (0.9 + Math.random() * 0.2), level, this.p, this.d);
    me.hp -= dmg;
    me.hurt = 0.35;
    if (from) me.hurtFrom = { a: Math.atan2(from.x - me.x, from.z - me.z), t: 1 };
    me.safe = 0;
    this.shake = Math.min(0.6, 0.15 + dmg / this.d.maxHp);
    this.textMe(`-${dmg}`, '#ff5a4a', 20);
    play('hurt');
    if (me.hp <= 0) {
      me.hp = 0;
      me.dead = 2.6;
      const lost = Math.floor(this.p.gold * 0.1);
      this.p.gold -= lost;
      play('death');
      this.hooks.banner('Je bent verslagen', lost ? `Je verliest ${lost} goud` : 'Je wordt wakker in het dorp', true);
      this.hooks.changed();
    }
  }

  usePotion() {
    const { me, p, d } = this;
    if (me.dead || me.potionCd || me.hp >= d.maxHp) return;
    if (!p.potions) return this.hooks.toast('Geen drankjes meer. Koop ze in de winkel.');
    p.potions--;
    me.potionCd = 3;
    const heal = Math.round(d.maxHp * 0.45);
    me.hp = Math.min(d.maxHp, me.hp + heal);
    this.textMe(`+${heal}`, '#6dff7a', 20);
    play('potion');
    this.hooks.changed();
  }

  // ---------- Buit en dingen ----------
  drop(x, z, what) {
    const color = what.item ? RARITIES[what.item.rarity].color : what.gold ? '#ffcf3e' : '#ff4a6a';
    const mesh = new THREE.Group();
    const glow = new THREE.MeshBasicMaterial({ color });
    mesh.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), glow));
    if (what.item && what.item.rarity !== 'gewoon') {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4, 0.12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 }));
      beam.position.y = 2;
      mesh.add(beam);
    }
    let dx = x, dz = z;
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * 6.28, r = 0.6 + Math.random();
      if (!this.area.blocked(x + Math.sin(a) * r, z + Math.cos(a) * r, 0.4)) { dx = x + Math.sin(a) * r; dz = z + Math.cos(a) * r; break; }
    }
    this.scene.add(mesh);
    this.drops.push({ x: dx, z: dz, mesh, t: 0, ...what });
  }

  updateDrops(dt) {
    const { me, p } = this;
    this.drops = this.drops.filter((o) => {
      o.t += dt;
      o.mesh.position.set(o.x, this.area.heightAt(o.x, o.z) + 0.5 + Math.sin(o.t * 4) * 0.12, o.z);
      o.mesh.rotation.y = o.t * 2;
      const near = dist(o, me);
      if (o.t > 0.4 && !me.dead) {
        if (!o.item && near < 4.5) { o.x += (me.x - o.x) * dt * 7; o.z += (me.z - o.z) * dt * 7; }
        if (near < 1.4) {
          if (o.item && p.bag.length >= R.BAG_SIZE) {
            if (!o.warned) this.hooks.toast('Je tas is vol. Verkoop gear in de winkel.');
            o.warned = true;
            return true;
          }
          if (o.item) { p.bag.push(o.item); this.hooks.toast(o.item.name, RARITIES[o.item.rarity].color); play('loot'); }
          if (o.gold) { p.gold += o.gold; this.textMe(`+${o.gold} goud`, '#ffcf3e', 14); play('coin'); }
          if (o.potion) { p.potions += o.potion; this.hooks.toast('Drankje', '#ff6a88'); play('coin'); }
          this.scene.remove(o.mesh);
          M.dispose(o.mesh);
          this.hooks.changed();
          return false;
        }
      }
      return true;
    });
  }

  get near() {
    return this.me.dead ? null : this.area.things.find((t) => !t.opened && dist(t, this.me) < t.r);
  }

  interact() {
    const t = this.near;
    if (!t) return;
    if (t.type === 'fountain') {
      this.me.hp = this.d.maxHp;
      play('potion');
      this.hooks.toast('Je bent helemaal genezen', '#6dff7a');
    } else if (t.type === 'dungeon') this.enterDungeon(t.zone);
    else if (t.type === 'exit') this.leaveDungeon();
    else if (t.type === 'chest') this.openChest(t);
    else this.hooks.open(t.type);
  }

  markOpened(t) {
    t.opened = true;
    t.mesh.geometry.dispose();
    t.mesh.geometry = M.boxes(M.openChestParts());
  }

  openChest(t) {
    this.markOpened(t);
    play('chest');
    const n = t.reward ? 3 : 1;
    for (let i = 0; i < n; i++) this.drop(t.x, t.z, { item: R.lootItem(t.reward ? 'boss' : 'chest', t.level) });
    this.drop(t.x, t.z, { gold: Math.round((15 + t.level * 6) * (t.reward ? 4 : 1)) });
    this.drop(t.x, t.z, { potion: t.reward ? 3 : 1 });
    if (t.id) this.p.chests.push(t.id);
    this.hooks.changed();
  }

  shopStock() {
    this.stock ??= Array.from({ length: 6 }, () => R.lootItem('shop', this.p.level + Math.round(Math.random())));
    return this.stock;
  }

  // ---------- Vijanden ----------
  shoot(from, angle, speed, color, extra) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, extra.mine ? 0.8 : 0.4), new THREE.MeshBasicMaterial({ color }));
    mesh.rotation.y = angle;
    this.scene.add(mesh);
    this.shots.push({ x: from.x + Math.sin(angle) * 0.7, z: from.z + Math.cos(angle) * 0.7, y: from.y + 1.1, vx: Math.sin(angle) * speed, vz: Math.cos(angle) * speed, life: 2, mesh, ...extra });
  }

  updateShots(dt) {
    const { me, area } = this;
    this.shots = this.shots.filter((s) => {
      s.life -= dt;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.y += (area.heightAt(s.x, s.z) + 1.1 - s.y) * Math.min(1, dt * 8);
      s.mesh.position.set(s.x, s.y, s.z);
      let dead = s.life <= 0 || (area.kind === 'dungeon' && area.blocked(s.x, s.z, 0.1));
      if (!dead && s.mine) {
        const m = area.mobs.find((o) => !o.gone && dist(o, s) < o.r + 0.45);
        if (m) { this.damageMob(m); dead = true; }
      } else if (!dead && !me.dodge && dist(me, s) < 0.75) {
        this.hurtPlayer(s.dmg, s.level, { x: s.x - s.vx, z: s.z - s.vz });
        dead = true;
      }
      if (dead) { this.scene.remove(s.mesh); M.dispose(s.mesh); }
      return !dead;
    });
  }

  mark(x, z, r, delay, dmg, level) {
    const mesh = new THREE.Group();
    for (const opacity of [0.28, 0.45]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.06, 24), new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity, depthWrite: false }));
      mesh.add(m);
    }
    // Een lage rand, zodat je het gevaar ook ziet zonder naar je voeten te kijken.
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.9, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ff5a2a', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    rim.position.y = 0.45;
    mesh.add(rim);
    mesh.position.set(x, this.area.heightAt(x, z) + 0.08, z);
    this.scene.add(mesh);
    this.marks.push({ x, z, r, delay, dmg, level, t: 0, mesh });
  }

  updateMarks(dt) {
    this.marks = this.marks.filter((k) => {
      k.t += dt;
      const f = clamp(k.t / k.delay, 0.01, 1);
      k.mesh.children[1].scale.set(f, 1.2, f);
      if (k.t < k.delay) return true;
      if (k.t !== Infinity) {
        play('slam');
        this.shake = Math.max(this.shake, 0.35);
        if (dist(k, this.me) < k.r + 0.2) this.hurtPlayer(k.dmg, k.level, k);
      }
      this.scene.remove(k.mesh);
      M.dispose(k.mesh);
      return false;
    });
  }

  bossSpecial(m) {
    const { me } = this;
    const angry = m.hp < m.maxHp / 2;
    const minions = this.area.mobs.filter((o) => o.minion && !o.gone).length;
    const s = pick(m.def.specials.filter((k) => k !== 'summon' || minions < 3));
    m.special = angry ? 2.8 : 4.2;
    if (s === 'slam') {
      this.mark(me.x, me.z, 3.4, 0.95, m.dmg * 1.5, m.level);
      if (angry) for (let i = 0; i < 3; i++) this.mark(me.x + (Math.random() - 0.5) * 12, me.z + (Math.random() - 0.5) * 12, 2.8, 1.25 + i * 0.2, m.dmg * 1.5, m.level);
    } else if (s === 'ring') {
      const n = angry ? 18 : 12, off = Math.random();
      for (let i = 0; i < n; i++) this.shoot({ ...m, y: m.y }, ((i + off) / n) * Math.PI * 2, 8, m.def.shot, { dmg: m.dmg * 0.8, level: m.level, life: 3 });
      play('shoot');
    } else if (s === 'charge') {
      m.state = 'charge';
      m.wind = 0.7;
      m.t = 0.65;
      m.face = Math.atan2(me.x - m.x, me.z - m.z);
      m.hit = false;
    } else {
      for (let i = 0; i < 2; i++) {
        const a = Math.random() * 6.28, x = m.x + Math.sin(a) * 3, z = m.z + Math.cos(a) * 3;
        if (this.area.blocked(x, z, 0.6)) continue;
        this.spawnMob({ x, z, type: m.def.minion, level: Math.max(1, m.level - 2), elite: false, minion: true }).state = 'chase';
      }
      this.text(m.x, m.y + 5, m.z, 'Dood hem!', '#ff9a5a', 18);
    }
  }

  updateMob(m, dt) {
    const { me, area } = this;
    const gap = dist(m, me);
    m.model.visible = gap < ACTIVE;
    if (gap > ACTIVE) return;
    if (m.flash > 0 || m.flashed) {
      m.flash -= dt;
      m.flashed = m.flash > 0;
      m.model.userData.flash(m.flashed);
    }
    const a = Math.atan2(me.x - m.x, me.z - m.z);
    m.cd -= dt;
    m.swing = Math.max(0, (m.swing || 0) - dt * 4);
    m.moving = 0;
    const walk = (angle, speed) => {
      m.moving = 1;
      return this.move(m, Math.sin(angle) * speed * dt, Math.cos(angle) * speed * dt);
    };

    if (m.state === 'idle' || me.dead) {
      if (!me.dead && gap < (m.boss ? 13 : m.def.shot ? 13 : 9.5) && area.los(m.x, m.z, me.x, me.z)) {
        m.state = 'chase';
        if (m.boss) this.hooks.banner(m.name, `Level ${m.level} eindbaas`, true);
      }
      m.wind = 0;
      m.t -= dt;
      if (m.t < -2) { // slenteren rond de eigen plek
        m.t = 1 + Math.random() * 2;
        m.face = dist(m, m.spot) > 4 ? Math.atan2(m.spot.x - m.x, m.spot.z - m.z) : Math.random() * 6.28;
      }
      if (m.t > 0 && !m.boss) walk(m.face, m.def.speed * 0.35);
    } else if (m.state === 'return') {
      const back = Math.atan2(m.spot.x - m.x, m.spot.z - m.z);
      m.face = back;
      m.hp = Math.min(m.maxHp, m.hp + m.maxHp * dt * 0.4);
      m.t -= dt;
      if (!walk(back, m.def.speed * 1.4) || dist(m, m.spot) < 1.5 || m.t < 0) m.state = 'idle';
    } else if (m.state === 'charge') {
      if (m.wind > 0) m.wind -= dt;
      else {
        m.t -= dt;
        walk(m.face, 21);
        if (!m.hit && gap < 2.4) { m.hit = true; this.hurtPlayer(m.dmg * 1.4, m.level, m); }
        if (m.t <= 0) m.state = 'chase';
      }
    } else if (m.wind > 0) {
      m.wind -= dt;
      if (m.wind <= 0) {
        m.swing = 1;
        if (m.def.shot && !m.boss) {
          this.shoot(m, a, 11, m.def.shot, { dmg: m.dmg, level: m.level });
          play('shoot');
        } else if (gap < m.def.range + 0.7) this.hurtPlayer(m.dmg, m.level, m);
      }
    } else {
      m.face = a;
      if (area.kind === 'world' && dist(m, m.spot) > 30) { m.state = 'return'; m.t = 8; return; }
      if (m.boss && (m.special -= dt) <= 0) return this.bossSpecial(m);
      const sees = !m.def.shot || m.boss || area.los(m.x, m.z, me.x, me.z);
      if (gap < m.def.range && sees) {
        if (m.cd <= 0) { m.wind = m.boss ? 0.55 : 0.42; m.cd = m.def.shot && !m.boss ? 2.1 : 1.35; }
        else if (m.def.shot && !m.boss && gap < 5) { walk(a + Math.PI, m.def.speed * 0.7); }
      } else if (!walk(a, m.def.speed)) walk(a + (m.phase > 4.5 ? 1.4 : -1.4), m.def.speed); // langs een obstakel
    }

    // Niet door elkaar heen staan.
    for (const o of area.mobs) {
      if (o === m || o.gone) continue;
      const dx = m.x - o.x, dz = m.z - o.z, min = m.r + o.r;
      if (Math.abs(dx) < min && Math.abs(dz) < min) {
        const l = Math.hypot(dx, dz) || 0.01;
        if (l < min && !m.boss) this.move(m, (dx / l) * dt * 3, (dz / l) * dt * 3);
      }
    }
    this.pose(m, m.model, dt);
  }

  // ---------- Hoofdlus ----------
  update(dt, input) {
    const { me, area } = this;
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 1.6);
    if (me.hurtFrom && (me.hurtFrom.t -= dt) <= 0) me.hurtFrom = null;
    if (me.dead) {
      if ((me.dead -= dt) <= 0) {
        me.dead = 0;
        me.hp = this.d.maxHp;
        me.safe = 9;
        this.enter(this.world, this.world.spawn);
        this.hooks.changed();
        return;
      }
    } else this.updatePlayer(dt, input);

    if (area.kind === 'world') {
      for (const s of area.spawns) {
        const gap = dist(s, me);
        if (!s.mob && gap < ACTIVE && (!s.respawn || (this.time > s.respawn && gap > 32))) this.spawnMob(s);
        else if (s.mob && gap > ACTIVE + 30 && s.mob.state !== 'chase') { this.removeMob(s.mob); }
      }
      const zone = Math.hypot(me.x, me.z) < 24 ? 'dorp' : zoneAt(me.x, me.z);
      if (zone !== this.zone) {
        this.zone = zone;
        const z = ZONES[zone];
        if (!z) this.hooks.banner('Duisterdal', 'Veilig dorp');
        else {
          const danger = z.levels[0] > this.p.level + 1;
          this.hooks.banner(z.name, danger ? `Levensgevaarlijk: level ${z.levels[0]} tot ${z.levels[1]}` : `Level ${z.levels[0]} tot ${z.levels[1]}`, danger);
        }
      }
    } else this.explore();

    for (const m of [...area.mobs]) if (!m.gone) this.updateMob(m, dt);
    if (this.area !== area) return;
    area.mobs = area.mobs.filter((m) => !m.gone);
    this.updateShots(dt);
    this.updateMarks(dt);
    this.updateDrops(dt);
    this.texts = this.texts.filter((t) => (t.t += dt) < 0.9);
  }

  /** Onthoudt welke delen van de kerker je gezien hebt, voor de kaart. */
  explore() {
    const { map, seen } = this.area;
    const px = Math.floor(this.me.x / TILE), py = Math.floor(this.me.z / TILE);
    for (let y = Math.max(0, py - 8); y <= Math.min(map.h - 1, py + 8); y++)
      for (let x = Math.max(0, px - 8); x <= Math.min(map.w - 1, px + 8); x++) seen[y * map.w + x] = 1;
  }
}
