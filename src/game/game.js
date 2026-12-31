// Het spel zelf: houdt alles bij elkaar en regelt gebieden, buit, dood, reizen en kerkers.
import * as R from './rules.js';
import { ZONES, OUTPOSTS, STORY, WORLD, runesOf } from '../data/zones.js';
import { HOME, landOf } from '../isles/index.js';
import { NPCS, PETS } from '../data/quests.js';
import { BOSSES, GIANTS, MOBS } from '../data/mobs.js';
import { RARITIES } from '../data/items.js';
import { HARD, MODS } from '../data/hard.js';
import { MERCS } from '../data/mercs.js';
import { CLASSES } from '../data/classes.js';
import { ARMS, ARM_AT } from '../data/arms.js';
import { MASTER_AT } from '../data/mastery.js';
import { Overworld } from '../world/overworld.js';
import { Dungeon } from '../world/dungeon.js';
import { VILLAGE, ABYSS } from '../world/layout.js';
import { makeModel } from '../gfx/models.js';
import { TAU, angleDiff, angleTo, clamp, dist, fmt, pick, rand, randInt, short, smooth, weighted } from '../core/util.js';
import { newBody, move, fight, recover } from './player.js';
import { useSkill } from './abilities.js';
import { clearArms, updateArms } from './arms.js';
import { updateAllies, setPet, removeAlly, summonWraith } from './allies.js';
import { makeMob, removeMob, updateMob, separate, wake } from './mobs.js';
import { callGuards } from './bossroom.js';
import { updateShots, updateDangers, clearShots, danger, fallingRock } from './shots.js';
import { resetPens } from './kleur.js';
import { updateSpawns, updateCritters, hitCritter, removeCritter, campWait, giantWait } from './spawn.js';
import { drop, updateDrops, removeDrop, chestLoot } from './loot.js';
import { checkAchievements, checkReady, lookAround, onEvent, refreshBounties } from './quests.js';
import { gain, useFeather } from './trade.js';
import { digUp, placeHunt } from './hunt.js';
import { foeOf, helpUp, join, mercModel, refit, seatMercs, slipIn, updateMerc } from './merc.js';
import { dayPrice } from './hire.js';
import { Folk } from './folk.js';
import { collect, scope, slowTown, updateTown } from './mayor.js';
import { built, safeGold } from './village.js';
import { explain, hidden, hitWall, readPage, senseWall, solved, stab } from './secrets.js';
import { updateWeather } from './mood.js';
import { canEnter, clockTime, finishHard, hardDef, modsFor } from './hard.js';
import { WAYS } from '../data/ways.js';
import { shortName, spare, won } from './ways.js';
import { canFish, startFish, stopFish, updateFish, useRod } from './fishing.js';
import { makeRoute, startRoute, stopRoute, updateRoute, windLabel } from './glide.js';
import { ashore, goTo, lightFire } from './lands.js';
import { air, find, powers } from '../isles/fights.js';
import { updateRides } from './rides.js';

export const DAY = 840; // tellen per etmaal
const CHEST_WAIT = 720, SHRINE_WAIT = 300, HERB_WAIT = 600;
const SHRINES = [
  ['power', 90, 0.3, 'Kracht', '30% meer schade'], ['haste', 90, 0.3, 'Haast', '30% sneller aanvallen'], ['guard', 90, 0.3, 'Bescherming', '30% minder schade'],
  ['xp', 180, 0.5, 'Wijsheid', '50% meer XP'], ['speed', 120, 0.3, 'Windvoeten', '30% sneller lopen'], ['regen', 90, 12, 'Leven', 'Je geneest voortdurend'],
];

export class Game {
  /** ui, audio en look (camera draaien) mogen ontbreken, zoals in de tests. */
  constructor({ stage, player, ui, audio, look, terrain, world }) {
    const quiet = new Proxy({}, { get: () => () => {} });
    Object.assign(this, { stage, p: player, ui: ui || quiet, audio, look: look || (() => {}), particles: stage.particles, fx: stage.fx, lights: stage.lights });
    this.t = 0;
    this.mobs = []; this.critters = []; this.drops = []; this.shots = []; this.dangers = []; this.pools = []; this.waves = []; this.allies = []; this.floats = []; this.timers = [];
    // me is wie er aan de beurt is om geslagen te worden: bijna altijd de speler zelf, soms zijn huurling
    this.me = this.hero = newBody();
    this.merc = this.trail = null;
    this.buff = {};
    this.cds = [0, 0, 0, 0, 0]; // vier van je class en één van je wapen
    this.cdMax = [1, 1, 1, 1, 1];
    this.arms = [];
    this.shops = {}; this.sold = []; this.shrines = {}; this.giantWait = {}; this.told = new Set();
    this.streak = 0; this.streakT = -99; this.shakeV = 0; this.hitStop = 0; this.fade = 0; this.night = 0; this.abyss = 0; this.hard = 0; this.mods = new Set(); this.embers = 0;
    // main is Duisterdal, isle het eiland over zee dat nu klaarstaat, en world het eiland waar je bent
    this.main = this.world = world || new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles, terrain });
    this.isle = null;
    this.people = {};
    this.area = this.world;
    this.dungeon = null;
    stage.useSea(this.world);
    this.d = R.derive(player);
    this.me.hp = this.d.maxHp;
    this.me.mana = this.d.maxMana;
    this.world.village.set(player);
    this.world.village.hammer = (w) => { this.sound('thunk', w); this.particles.burst(w.x + Math.sin(w.yaw) * 0.8, w.y ?? 0.8, w.z + Math.cos(w.yaw) * 0.8, { n: 5, color: ['#d8c090', '#c8a878'], speed: 1.4, up: 1.6, size: 0.07, life: 0.5, spread: 0.12 }); };
    this.settle();
    this.folk = new Folk(this);
    this.placeAt(player.home || 'dorp');
    this.main.seals?.userData.set(STORY.slice(0, 6).map((z) => player.bosses.includes(z)));
    refreshBounties(player);
    setPet(this);
    if (player.hire) join(this);
    this.main.home.set(player);
    this.main.home.creak = () => this.sound('creak', this.main.home.front);
    this.slow = 0;
    this.zone = this.world.zoneAt(this.me.x, this.me.z);
    placeHunt(this);
    checkReady(this);
  }

  // ---------- Kleine hulpjes ----------
  refresh() {
    const h = this.d ? this.me.hp / this.d.maxHp : 1, m = this.d ? this.me.mana / this.d.maxMana : 1;
    this.d = R.derive(this.p);
    this.me.hp = this.me.dead ? 0 : Math.max(1, Math.min(this.d.maxHp, Math.round(h * this.d.maxHp)));
    this.me.mana = Math.min(this.d.maxMana, m * this.d.maxMana);
  }
  changed() { this.refresh(); refit(this); this.ui.changed(); }
  /** Doet iets over `delay` tellen. Is een vijand nu aan de beurt, dan blijft het zijn aanval, ook straks. */
  after(delay, fn) { this.timers.push({ at: this.t + delay, fn, who: this.acting }); }
  sound(name, at) { this.audio?.play(name, at && { x: at.x - this.me.x, z: at.z - this.me.z, yaw: this.me.yaw }); }
  shake(v) { this.shakeV = Math.max(this.shakeV, v); }
  tally(k, n = 1) { this.p.tally[k] = (this.p.tally[k] || 0) + n; }
  float(m, text, color = '#ffffff', size = 1, sub = '') { if (this.floats.length > 60) this.floats.shift(); this.floats.push({ x: m.x + rand(-0.3, 0.3), y: m.y + (m.h || 1) + 0.25, z: m.z + rand(-0.3, 0.3), text, sub, color, size, t: 0, dx: rand(-0.5, 0.5) }); }
  popup(text, color = '#ffffff') { this.ui.popup(text, color); }
  tip(key, text) { if (!this.p.tips[key]) { this.p.tips[key] = 1; this.ui.tip(text); } }
  heal(n, quiet) { const { me, d } = this, h = Math.min(d.maxHp - me.hp, n); if (me.dead || h <= 0) return; me.hp += h; if (!quiet && h >= 1) this.popup(`+${short(h)}`, '#7aff8a'); }
  mana(n) { this.me.mana = Math.min(this.d.maxMana, this.me.mana + n); }
  setBuff(key, time, v, name) { this.buff[key] = { until: this.t + time, time, v, name: name || this.buff[key]?.name }; }
  push(a, f) { this.me.px = Math.sin(a) * f; this.me.pz = Math.cos(a) * f; }
  hurtFlash(k, from) { this.hurt = Math.min(1, (this.hurt || 0) + 0.35 + k * 2); if (from && from.x !== undefined) this.ui.hurt(angleTo(this.me, from) - this.me.yaw - Math.PI); }
  gold(x, y, z, n) { drop(this, x, y, z, { type: 'gold', n }); }
  smash(b) {
    if (b.type === 'muur') return this.dungeon && hitWall(this, b);
    if (!this.area.smash(b)) return;
    const own = find('BREAK', b.type); // een eiland bepaalt zelf wat er gebeurt als zijn planten breken
    if (own) return own(this, b);
    this.sound(b.type === 'pot' || b.type === 'vaas' ? 'pot' : 'crate', b);
    this.tally('smashed');
    const r = Math.random(), L = this.area.level;
    if (r < 0.45) this.gold(b.x, b.y + 0.5, b.z, randInt(1, 3) + Math.round(L * 0.6)); else if (r < 0.55) drop(this, b.x, b.y + 0.5, b.z, { type: 'hp', n: 1 }); else if (r < 0.62) drop(this, b.x, b.y + 0.5, b.z, { type: 'mana', n: 1 });
  }
  breakAround(x, z, r) { for (const b of [...this.area.breakables]) if (Math.hypot(b.x - x, b.z - z) < r + b.r) this.smash(b); }
  hitCritter(c) { hitCritter(this, c); }
  // De kamers met een raadsel praten zo met het spel
  explain(kind) { explain(this, kind); }
  solved(room) { solved(this, room); }
  stab(o) { stab(this, o); }

  // ---------- Buit ----------
  give(item) {
    if (!R.bagFull(this.p)) this.p.bag.push(item);
    else { const { me } = this; drop(this, me.x, me.y + 1, me.z, { type: 'item', item }); }
  }
  pickup(e) {
    const { p } = this;
    switch (e.type) {
      case 'gold': p.gold += e.n; this.tally('gold', e.n); this.sound('coin'); this.ui.gold(e.n); if (this.d.powers.has('greed')) this.heal(this.d.maxHp * 0.015, true); break;
      case 'hp': case 'mana': p.potions[e.type]++; this.sound('bag'); this.ui.got(e.type === 'hp' ? 'Levensdrank' : 'Manadrank', e.type === 'hp' ? '#ff5a6a' : '#6a9aff'); break;
      case 'meat': this.heal(this.d.maxHp * 0.18); this.sound('eat'); this.stock('vlees', 1, 'Vlees'); this.tip('vlees', 'Vlees geneest je meteen, en er blijft een stuk over om te koken. Dat kan bij het kookvuur in het dorp en in elk kamp.'); break;
      case 'essence': p.essence += e.n; this.sound('essence'); this.ui.got(`${e.n} essentie`, '#7affe0'); break;
      case 'key': break;
      case 'spoil': gain(this, e.id, e.n); break;
      default: {
        if (R.bagFull(p)) return false;
        const help = R.wouldHelp(p, e.item), better = help && R.canWear(p, e.item);
        p.bag.push(e.item);
        if (['legendarisch', 'mythisch'].includes(e.item.rarity)) { this.tally('legendary'); this.sound('legend'); } else this.sound('bag');
        this.ui.loot(e.item, better, help);
        if (better) { this.quick = { id: e.item.id, until: this.t + 9 }; this.tip('snel', 'Betere gear gevonden! Druk op R om die meteen aan te trekken.'); } else if (help) this.tip('later', `Dit stuk is te hoog voor jou. Bewaar het tot je level ${R.needLevel(e.item)} bent, dan word je er sterker van.`);
        this.ui.changed();
      }
    }
    return true;
  }
  /** Ingrediënt erbij. */
  stock(k, n, name) { const { pantry } = this.p; pantry[k] = (pantry[k] || 0) + n; this.ui.got(n > 1 ? `${n} ${name.toLowerCase()}` : name, '#ffcf8a'); }
  /** Trek het laatst gevonden betere voorwerp aan. */
  quickEquip() {
    const q = this.quick, item = q && this.p.bag.find((i) => i.id === q.id);
    if (!item || q.until < this.t) return;
    R.equip(this.p, item.id);
    this.quick = null;
    this.sound('equip');
    this.popup(`${item.name} aangetrokken`, RARITIES[item.rarity].color);
    this.changed();
  }
  drink(kind) {
    const { me, p, d } = this;
    if (me.dead) return;
    if (!p.potions[kind]) { this.sound('nope'); return this.popup(kind === 'hp' ? 'Geen levensdrankjes meer' : 'Geen manadrankjes meer', '#c9c9c9'); }
    if (kind === 'hp') { if (me.potCd > 0 || me.hp >= d.maxHp) return; me.potCd = 7; me.pot = 1.4; this.heal(d.maxHp * (d.powers.has('brew') ? 0.5 : 0.25)); if (d.powers.has('brew')) this.setBuff('guard', 6, Math.max(0.3, this.buff.guard?.v || 0), 'Hart van Slibora'); } else { if (me.manaCd > 0 || me.mana >= d.maxMana) return; me.manaCd = 7; this.mana(d.maxMana * 0.6); }
    p.potions[kind]--;
    me.drink = 0.5;
    this.sound('drink');
  }
  gainXp(n) {
    const { p, me } = this, before = p.level, up = R.addXp(p, n);
    if (!up) return;
    this.refresh();
    me.hp = this.d.maxHp;
    me.mana = this.d.maxMana;
    this.fx.ring(me.x, me.y + 0.1, me.z, 4, { color: '#ffe08a', time: 0.8, size: 0.3 });
    this.particles.burst(me.x, me.y + 0.5, me.z, { n: 50, color: ['#ffe08a', '#fff6d0', '#ffcf3e'], speed: 3, up: 5, size: 0.12, life: 1.4, gravity: 3, glow: 2.4, spread: 0.8 });
    this.sound('level');
    // Ligt er iets in je tas dat je vanaf nu mag dragen?
    const now = p.bag.filter((i) => R.needLevel(i) > before && R.isUpgrade(p, i)).sort((a, b) => R.itemPower(b, p.cls) - R.itemPower(a, p.cls))[0];
    if (now) { this.quick = { id: now.id, until: this.t + 20 }; this.after(1.2, () => this.ui.msg(`Je mag nu ${now.name} dragen. Druk op R.`, RARITIES[now.rarity].color)); }
    const skill = CLASSES[p.cls].skills.find((s) => s.at > before && s.at <= p.level);
    this.ui.banner(`Level ${p.level}!`, skill ? `Nieuwe vaardigheid: ${skill.name}` : `${p.points} punten te verdelen. Druk op K en word sterker.`, '#ffe08a');
    this.tip('punten', 'Je hebt punten te verdelen. Druk op K voor je eigenschappen en vaardigheden.');
    checkReady(this);
    this.ui.changed();
  }
  gainPet(id) { this.p.pets.push(id); this.p.pet ||= id; setPet(this); this.ui.banner(`${PETS[id].name} gaat met je mee!`, 'Een nieuw huisdier. Kies je huisdier in het logboek (J).', '#ff9ad8'); this.sound('reward'); }
  gainKey(m) { this.key = true; this.sound('key'); this.ui.banner('Sleutel gevonden!', 'Open het hek naar de eindbaas', '#ffcf3e'); drop(this, m.x, m.y + 0.6, m.z, { type: 'key', n: 1 }); this.ui.changed(); }
  gone(m) { m.minion = true; }

  // ---------- Bazen en kampen ----------
  bossWakes(m) {
    m.awake = true;
    m.cd.special = 3.2;
    m.cd.atk = 1;
    this.boss = m;
    this.wasHit = false;
    this.p.seen[m.kind] = 1;
    this.sound(m.def.sound, m);
    this.after(0.2, () => this.sound('roar', m));
    this.shake(0.5);
    this.ui.banner(m.name, m.def.line || 'Een reus heeft je gezien!', '#ff6a5a');
  }
  bossPhase(m) {
    m.immune = this.t + 1.4;
    m.cd.special = 1.6;
    m.skin = null;
    this.sound('roar', m);
    this.shake(0.7);
    this.fx.ring(m.x, m.base + 0.2, m.z, 9, { color: '#ff4a3a', time: 0.6, size: 0.5 });
    if (dist(m, this.me) < 7) this.push(angleTo(m, this.me), 9);
    const own = find('PHASES', m.kind); // sommige bazen worden iets heel anders
    if (own) own(this, m); else this.popup(`${m.giant ? m.name : shortName(m)} ${m.phase > 2 ? 'is razend! Laatste fase' : 'wordt woedend!'}`, '#ff6a5a');
    if (!m.giant) callGuards(this, m);
  }
  campCleared(c) {
    c.on = false;
    c.wait = campWait(this);
    const gold = 20 + c.level * 12;
    this.p.gold += gold;
    this.gainXp(Math.round(R.xpWorth(c.level) * 0.05));
    this.tally('camps');
    this.ui.banner(`${c.name} bevrijd`, `+${fmt(gold)} goud`, '#9be88a');
    this.sound('questdone');
  }
  giantDown(m) {
    const { p } = this;
    this.boss = null;
    this.giantWait[m.giant] = giantWait(this);
    if (!p.giants.includes(m.giant)) { p.giants.push(m.giant); p.tally.giants = p.giants.length; }
    this.ui.banner(...(m.def.sleeps || [`${m.name} verslagen!`, 'Een reus minder op het eiland']), '#ffcf3e');
    this.sound('victory');
    checkReady(this);
    this.changed();
  }
  bossDown(m) {
    const { p, dungeon: D } = this;
    this.boss = null;
    this.tally('bosses');
    if (!this.wasHit) this.tally('perfect');
    this.hitStop = 0.25;
    for (const n of [...this.mobs]) if (n.owner === m && !n.dead) { n.hp = 0; n.dead = true; n.deadT = 0; }
    clearShots(this);
    if (!D) return;
    const first = !this.abyss && !p.bosses.includes(this.zone);
    if (first) { p.bosses.push(this.zone); this.main.seals?.userData.set(STORY.slice(0, 6).map((z) => p.bosses.includes(z))); }
    this.sound('victory');
    const run = this.hard && finishHard(p, this.zone, this.hard, this.t - this.began), time = run && clockTime(this.t - this.began);
    if (run) { this.tally(this.hard > 1 ? 'mythic' : 'heroic'); if (run.first && this.hard === 1) this.after(5, () => this.ui.msg('Mythisch staat nu open voor deze kerker.', '#ff5ad0')); }
    if (!this.abyss) won(this, m);
    this.ui.banner(`${m.name} ${m.spared ? 'gespaard' : 'verslagen'}!`, run ? `${HARD[this.hard].name} gehaald in ${time}${run.record && !run.first ? ', een nieuw record' : ''}` : this.abyss ? 'De weg omlaag is open' : m.kind === 'schaduwkoning' ? 'Het licht keert terug in Duisterdal' : first && this.zone !== 'schaduw' && STORY.includes(this.zone) ? 'Je hebt een zegel van Morvath' : m.spared ? WAYS[m.kind].spared : 'Pak je beloning', '#ffcf3e');
    this.after(1.6, () => this.dungeon === D && this.reward());
    if (first) this.after(9, () => this.tip('zwaar', 'Deze kerker kun je nu ook op Heldhaftig spelen, met sterkere vijanden en betere buit. Kies dat aan de poort.'));
    checkReady(this);
    this.changed();
  }
  /** Schat en uitgang in de bazenkamer. */
  reward() {
    const D = this.dungeon;
    if (!D || D.done) return;
    D.done = true;
    D.setGate(true);
    const r = D.boss.room, cx = D.X(r.x), cz = D.Z(r.y), a = angleTo({ x: cx, z: cz }, this.me);
    D.addChest(cx + Math.sin(a) * 1.4, cz + Math.cos(a) * 1.4, a, 'baas', 'baas');
    const q = a + Math.PI;
    D.addPortal(cx + Math.sin(q) * 4, cz + Math.cos(q) * 4, a, this.abyss ? '#c56bff' : '#7ac8ff', this.abyss ? `Verder naar verdieping ${this.abyss + 1}` : 'Terug naar buiten', this.abyss ? 'next' : 'leave');
    if (this.abyss) { D.addPortal(cx + Math.sin(q + 0.9) * 4.6, cz + Math.cos(q + 0.9) * 4.6, a - 0.9, '#7ac8ff', 'Verlaat de Afgrond', 'leave'); if (this.abyss > this.p.abyss) { this.p.abyss = this.abyss; this.ui.msg(`Nieuw record: verdieping ${this.abyss}!`, '#c56bff'); checkReady(this); } }
    this.sound('portal');
    this.changed();
  }

  // ---------- Reizen ----------
  /** Kort zwart beeld, en daartussen gebeurt er iets. hold = zoveel tellen langer zwart, zoals op zee. */
  transition(fn, hold = 0) {
    if (this.trans) return;
    this.locked = true;
    this.trans = { t: 0, fn, hold };
  }
  runTransition(dt) {
    const q = this.trans;
    q.t += dt;
    if (!q.ran) { this.fade = Math.min(1, q.t / 0.3); if (q.t >= 0.32) { q.ran = true; q.t = -q.hold; q.fn(); this.snap = true; } } else { this.fade = clamp(1 - q.t / 0.45, 0, 1); if (q.t > 0.45) { this.trans = null; this.locked = false; this.fade = 0; } }
  }

  /** y is alleen nodig waar meer vloeren boven elkaar liggen, zoals op de uitkijktoren. */
  put(x, z, yaw, y) {
    const { me } = this, H = this.world.home, home = this.area === this.world && H.inside(x, z, 0.6);
    if (home && !H.owned) { x = H.front.x; z = H.front.z - 1.8; } // hier stond in een oud spel nog geen huis
    clearArms(this);
    Object.assign(me, { x, z, vx: 0, vy: 0, vz: 0, px: 0, pz: 0, rush: null, dance: null, atk: null, grounded: true, air: 0, glide: false, plunge: false, high: 0, hurl: null });
    me.y = me.camY = me.top = this.area.floor(x, z, home ? H.y + 1.6 : y !== undefined ? y + 0.8 : 1e9);
    if (yaw !== undefined) this.look(yaw, 0);
    for (const a of this.allies) { a.x = x + 1; a.z = z + 1; a.y = me.y; }
  }
  stoneOf(id) { return this.world.interact.find((o) => o.kind === 'way' && o.id === id); }
  /** Zet de speler bij een reissteen, met de blik naar het midden van het kamp. Ligt die op een ander eiland, dan staat dat er nu. */
  placeAt(id) {
    if (landOf(id) !== this.world.land.id) { goTo(this, landOf(id)); this.placeAt(id); this.enter(); return; }
    if (id === 'dorp' || !OUTPOSTS[id]) { this.area = this.world; this.put(...VILLAGE.spawn, 0); return; }
    const s = this.stoneOf(id), o = OUTPOSTS[id], a = angleTo(s, o);
    this.put(s.x + Math.sin(a) * 2.2, s.z + Math.cos(a) * 2.2, a + Math.PI);
  }
  /** Verdergaan waar je gebleven was. at komt uit het bewaarde spel; oude spellen weten nog niets van andere eilanden. */
  resume(at) {
    if (!at) return;
    if (landOf(at.land) !== this.world.land.id) goTo(this, landOf(at.land));
    if (Math.hypot(at.x, at.z) >= this.world.terrain.edge - 2) return;
    this.put(at.x, at.z, at.yaw, at.y);
    this.enter();
  }
  /** Je bent net op een ander eiland aangekomen: lucht, mist en muziek horen meteen bij dit gebied. */
  enter() { this.zone = this.world.zoneAt(this.me.x, this.me.z); this.nextZone = null; }
  /** Naam en level van het gebied waar je bent. */
  announce(z = this.zone) {
    const [a, b] = ZONES[z].levels, risky = this.p.level < a - 1;
    this.ui.banner(ZONES[z].name, risky ? `Level ${a} tot ${b}. Pas op, dit is nog te gevaarlijk voor jou!` : `Level ${a} tot ${b}`, risky ? '#ff6a5a' : '#ffffff');
  }
  clearArea() {
    for (const m of [...this.mobs]) removeMob(this, m);
    for (const c of [...this.critters]) removeCritter(this, c);
    for (const e of [...this.drops]) removeDrop(this, e);
    for (const a of this.allies.filter((x) => x.summon)) removeAlly(this, a);
    clearShots(this);
    clearArms(this);
    stopRoute(this);
    stopFish(this);
    for (const c of this.world.camps) c.on = false;
    this.boss = null;
    this.quiz = null;
    resetPens(this);
    this.floats.length = 0;
    if (this.me.horse) this.me.horse = false;
  }
  travel(id) {
    this.transition(() => { this.closeDungeon(); this.clearArea(); this.p.home = id; this.placeAt(id); this.load(); });
    this.sound('portal');
  }
  /** Maakt alvast het landschap rond de speler, zodat je niet in de leegte landt. */
  load(ms = 420) { this.world.focus(this.me.x, this.me.z); this.world.work(ms); }

  /** Stadsportaal: even stilstaan, dan ben je in het dorp. De weg terug blijft vijf minuten open. */
  portalHome() {
    if (this.casting || this.me.dead || this.locked) return;
    if (this.boss) return this.popup('Niet tijdens een gevecht met een baas', '#ff8a6a');
    if (Math.hypot(this.me.x, this.me.z) < 43 && !this.dungeon && this.world.main) return this.popup('Je bent al in het dorp', '#c9c9c9');
    if (this.me.horse) this.dismount();
    this.casting = { t: 0, time: 2.4, name: 'Stadsportaal' };
    this.sound('charge');
  }
  updateCast(dt, inp) {
    const c = this.casting, { me } = this;
    c.t += dt;
    if (Math.hypot(inp.mx, inp.mz) > 0.3 || inp.jump || inp.dash || inp.attack || this.t - (me.lastHit ?? -9) < dt * 2) { this.casting = null; return this.popup('Onderbroken', '#c9c9c9'); }
    const a = c.t * 7, r = 1.3 - c.t * 0.3;
    this.particles.burst(me.x + Math.cos(a) * r, me.y + c.t * 0.8, me.z + Math.sin(a) * r, { n: 2, color: ['#7ac8ff', '#ffffff'], speed: 0.4, up: 1, size: 0.1, life: 0.7, gravity: -1, glow: 2.4, spread: 0.05 });
    if (c.t < c.time) return;
    this.casting = null;
    const back = this.dungeon ? null : { x: me.x, z: me.z, land: this.world.land.id };
    this.transition(() => { this.closeDungeon(); this.clearArea(); this.p.home = 'dorp'; this.placeAt('dorp'); this.load(); this.openBack(back); });
    this.sound('portal');
  }
  openBack(at) {
    this.closeBack();
    if (!at) return;
    const o = this.main.addPortal(-2.2, 12.5, 0.5, '#7ac8ff', 'Terug naar waar je was');
    this.back = { ...at, o, until: this.t + 300 };
  }
  closeBack() { if (this.back) this.main.removeThing(this.back.o); this.back = null; }

  // ---------- Kerkers ----------
  enterDungeon(zone, hard = 0) {
    const def = hardDef(this.p, zone, hard), need = def.needs || 0, seals = STORY.slice(0, 6).filter((z) => this.p.bosses.includes(z)).length;
    if (seals < need) { this.sound('nope'); return this.ui.banner('De poort blijft dicht', `Je hebt ${seals} van de ${need} zegels. Versla eerst de andere eindbazen.`, '#c56bff'); }
    if (hard && !canEnter(this.p, zone, hard)) return this.sound('nope');
    this.transition(() => this.buildDungeon(zone, def, { hard }));
    this.sound('portal');
  }
  enterAbyss(n) {
    this.transition(() => this.buildFloor(n));
    this.sound('portal');
  }
  /** Verdieping van de Afgrond: telkens een ander thema, elke vijfde een eindbaas. */
  buildFloor(n) {
    const zone = STORY[(n * 3 + Math.floor(n / 5)) % STORY.length], level = abyssLevel(n), z = ZONES[zone].dungeon;
    this.closeDungeon();
    this.buildDungeon(zone, { ...z, name: `De Afgrond, verdieping ${n}`, levels: [level, level + 1], bossLevel: level + 2 }, { abyss: n, length: 3, sides: 1 });
  }
  buildDungeon(zone, def, o) {
    this.clearArea();
    this.closeBack();
    const { stage } = this;
    this.world.show(false);
    this.mods = new Set(o.hard ? modsFor(this.p, zone, o.hard) : []);
    const D = (this.dungeon = new Dungeon({ scene: stage.scene, lights: stage.lights, particles: stage.particles, def, seed: randInt(1, 1e9), zone, ...hidden(this.p, zone, o), trick: o.abyss ? null : WAYS[def.boss]?.trick, dark: this.mods.has('donker') ? 0.35 : 1, ...o }));
    this.area = D;
    this.zone = zone;
    this.abyss = o.abyss || 0;
    this.hard = o.hard || 0;
    this.began = this.t;
    this.key = false;
    this.me.steady = null;
    this.storeys = new Set([0]);
    if (this.mods.has('menigte')) for (const s of [...D.spawns]) if (!s.key && Math.random() < 0.5) { const x = s.x + rand(-1.4, 1.4), z = s.z + rand(-1.4, 1.4); D.spawns.push(D.open(x, z) && Math.abs(D.ground(x, z) - s.y) < 0.1 && D.space.free(x, z, 0.6, s.y) ? { ...s, x, z, elite: false } : { ...s, elite: false }); }
    if (this.mods.has('elite')) for (const s of D.spawns) if (Math.random() < 0.35) s.elite = true;
    this.put(D.start.x, D.start.z, D.start.yaw + Math.PI, D.start.y);
    const far = Object.fromEntries(Object.entries(def.mobs).filter(([k]) => MOBS[k].ai?.shot)), high = Object.keys(far).length ? far : def.mobs; // op een balkon staan graag schutters
    for (const s of D.spawns) makeMob(this, s.key ? pick(Object.keys(def.mobs)) : weighted(s.high && Math.random() < 0.7 ? high : def.mobs), s.x, s.z, { y: s.y, level: s.level, elite: s.elite, room: s.room, key: s.key, zone });
    for (const m of this.mobs) if (m.key) m.name = `Sleutelbewaarder: ${m.def.name}`;
    const b = D.boss;
    if (!this.abyss || this.abyss % 5 === 0) D.master = makeMob(this, D.bossKind, b.x, b.z, { y: b.y, level: def.bossLevel, room: b.room.id, zone });
    else for (let i = 0; i < 4 + Math.min(4, Math.floor(this.abyss / 6)); i++) makeMob(this, weighted(def.mobs), b.x + rand(-4, 4), b.z + rand(-4, 4), { y: b.y, level: def.levels[1], elite: i < 2, room: b.room.id, zone });
    this.ui.banner(def.name, this.abyss ? (this.abyss % 5 === 0 ? 'Hier wacht een eindbaas' : 'Vind de sleutel en versla de wachters') : this.hard ? `${HARD[this.hard].name}, level ${def.levels[0]} tot ${def.bossLevel}. ${[...this.mods].map((k) => MODS[k].name).join(' en ')}: ${[...this.mods].map((k) => MODS[k].text).join(', ')}.` : `Level ${def.levels[0]} tot ${def.bossLevel}. Vind de sleutel en versla ${BOSSES[def.boss].name}.`, this.hard ? HARD[this.hard].color : def.light);
    if (this.p.tips.vaten && !this.abyss) this.tip('geheimen', 'In elke kerker is een kamer met een raadsel, en ergens zit een geheime kamer achter een muur met barsten.');
    this.tip('vaten', 'Sla vaten en potten kapot, er zit vaak iets in.');
  }
  closeDungeon() {
    if (!this.dungeon) return false;
    this.clearArea();
    this.dungeon.trick?.clear(this);
    this.dungeon.remove();
    this.dungeon = null;
    this.abyss = this.hard = 0;
    this.mods = new Set();
    this.key = false;
    this.carry = null;
    this.area = this.world;
    this.lights.statics = this.world.lights;
    this.world.show(true);
    return true;
  }
  leaveDungeon() {
    const zone = this.zone, abyss = this.abyss;
    this.transition(() => {
      this.closeDungeon();
      if (abyss) this.put(ABYSS.x, ABYSS.z + 7, 0); else { const d = ZONES[zone].dungeon.door; this.put(d.x, d.z, d.yaw + Math.PI); }
      this.load();
    });
    this.sound('portal');
  }
  updateDungeon() {
    const D = this.dungeon, { me } = this, r = D.roomAt(me.x, me.z), m = D.master;
    this.inBossRoom = r?.type === 'boss';
    const f = D.storey(me.x, me.z), { name } = D.look(f);
    if (me.grounded && name && !this.abyss && !this.storeys.has(f)) { this.storeys.add(f); this.ui.banner(name, `Verdieping ${f + 1} van ${D.map.floors}`, D.def.light); this.sound('gate'); }
    if (this.inBossRoom && !D.done && !me.dead) {
      const inside = Math.abs(me.x - D.X(r.x)) < (r.hw - 0.9) * 1.5 && Math.abs(me.z - D.Z(r.y)) < (r.hh - 0.9) * 1.5;
      if (m && !m.dead && !m.awake && inside) { D.setGate(false); slipIn(this, r); this.bossWakes(m); }
      if (!m && inside) { if (!D.fight) { D.fight = true; D.setGate(false); slipIn(this, r); for (const n of this.mobs) if (n.room === r.id) wake(this, n, false); } if (!this.mobs.some((n) => !n.dead && n.room === r.id && !n.minion)) { this.ui.banner('Verdieping gewist!', 'De weg omlaag is open', '#c56bff'); this.sound('questdone'); this.reward(); } }
    }
    if (this.mods.has('puin') && !me.dead && !(this.rubble > this.t) && this.mobs.some((n) => n.awake && !n.dead && dist(n, me) < 14)) {
      this.rubble = this.t + rand(2.4, 4);
      const x = me.x + rand(-1.5, 1.5), z = me.z + rand(-1.5, 1.5), L = D.def.levels[1], y = D.floor(x, z, me.y + 1);
      if (D.open(x, z)) { danger(this, { shape: 'circle', x, z, y, r: 2.1, time: 1.15, color: '#a8481e', dmg: R.mobStats({ hp: 1, dmg: 1 }, L).dmg * 1.1, level: L, boom: true, name: 'vallend puin' }); fallingRock(this, x, y, z, 1.15, 1.6); }
    }
    if (m && !m.awake && !m.dead && this.key && !D.gate.open && !this.inBossRoom && D.opened) D.setGate(true);
  }

  /** In een afgrond gevallen: dat kost leven, maar je gaat er niet aan dood. Je klautert omhoog waar je het laatst stevig stond. */
  sink() {
    const { me, dungeon: D } = this, kind = D.theme.deep || 'water', at = me.steady || D.start, wet = kind === 'water' || kind === 'zee' || kind === 'gif';
    if (this.trans || me.dead) return;
    me.hp = Math.max(1, me.hp - Math.round(this.d.maxHp * 0.12));
    me.inv = this.t + 2;
    this.wasHit = true;
    this.hurtFlash(0.2);
    this.sound(wet ? 'splash' : kind === 'lava' ? 'sizzle' : kind === 'stekels' ? 'spikes' : 'blink', me);
    this.particles.burst(me.x, me.y + 0.4, me.z, { n: 34, color: { lava: ['#ff9a2e', '#ff5a1f'], gif: ['#8fe84a', '#c8ff8a'], leegte: ['#c56bff', '#5a3a8a'], stekels: ['#d8b878'] }[kind] || ['#bfe8ff', '#ffffff'], speed: 3, up: 5, size: 0.13, life: 0.9, spread: 0.5, glow: wet || kind === 'stekels' ? 0 : 2 });
    this.tip('afgrond', 'Je bent in een afgrond gevallen. Dat kost je wat leven, en je begint weer waar je het laatst stevig stond. Vijanden lopen er niet over, maar wie vliegt wel.');
    this.transition(() => { if (this.dungeon === D) { this.put(at.x, at.z, undefined, at.y); me.inv = this.t + 1.5; } });
  }

  // ---------- Dood ----------
  die(from) {
    const { me, p } = this;
    if (me.dead || useFeather(this)) return;
    me.dead = true;
    me.hp = 0;
    me.block = me.glide = me.plunge = false;
    me.horse = false;
    me.st = {};
    this.casting = null;
    const kept = safeGold(p) && p.gold > 0, lost = kept ? 0 : Math.round(p.gold * 0.08), name = from?.name || from?.def?.name;
    p.gold -= lost;
    this.tally('deaths');
    this.sound('death');
    this.ui.dead(name, lost, from?.level && from.level > p.level + 2, kept);
    this.after(3.4, () => this.transition(() => this.respawn()));
  }
  respawn() {
    const { me } = this;
    if (this.abyss) { this.closeDungeon(); this.put(ABYSS.x, ABYSS.z + 7, 0); this.load(); } else if (this.dungeon) { const s = this.dungeon.start; clearShots(this); this.put(s.x, s.z, s.yaw + Math.PI, s.y); for (const m of this.mobs) if (!m.boss && !m.dead) { m.x = m.home.x; m.z = m.home.z; m.base = m.home.y; m.awake = false; } this.dungeon.fight = false; if (this.dungeon.opened) this.dungeon.setGate(true); } else { this.clearArea(); if (landOf(this.p.home) === this.world.land.id) this.placeAt(this.p.home); else ashore(this); this.load(); }
    me.dead = false;
    me.st = {};
    me.guard = 1;
    me.guardBroken = false;
    me.hp = this.d.maxHp;
    me.mana = this.d.maxMana;
    me.inv = this.t + 3;
    this.buff = {};
    if (this.merc) { helpUp(this, 1); this.merc.hp = this.merc.maxHp; }
    this.ui.alive();
    this.ui.changed();
  }

  // ---------- Paard ----------
  toggleHorse() {
    const { me, p } = this;
    if (me.horse) return this.dismount();
    if (me.dead || this.locked) return;
    if (!p.horse) return this.ui.msg('Je hebt nog geen paard. Stalmeester Joris in het dorp kan je helpen.', '#ffcf8a');
    if (this.dungeon) return this.popup('Hier kan je paard niet komen', '#c9c9c9');
    if (me.swim || this.boss) return this.popup('Dat kan nu niet', '#c9c9c9');
    me.horse = true;
    me.atk = null;
    this.sound('neigh');
  }
  dismount() { this.me.horse = false; }

  // ---------- Doen ----------
  chestOpen(c) { return c.dungeon ? !!c.used : this.p.chests[c.id] !== undefined && this.p.time - this.p.chests[c.id] < CHEST_WAIT; }
  usable(o) {
    if (o.off) return false;
    if (o.kind === 'npc' || o.kind === 'bewoner') return !o.away;
    if (o.kind === 'chest') return !this.chestOpen(o);
    if (o.kind === 'rune') return !this.p.runes.includes(o.id);
    if (o.kind === 'kruid') return !(this.p.picked[o.id] > this.p.time - HERB_WAIT);
    if (o.kind === 'shrine') return !(this.shrines[o.id] > this.t);
    if (o.kind === 'wind') return !!this.p.glider && !this.route;
    if (o.kind === 'vuur') return !this.p.vuren.includes(o.id);
    if (o.kind === 'gate') return !this.dungeon.gate.open && !this.boss;
    if (o.kind === 'list') return !!this.boss && !this.boss.kneel && this.dungeon.trick.ready(o);
    if (o.kind === 'raadsel') return !this.dungeon.riddle.done && this.dungeon.riddle.logic.phase !== 'speelt';
    if (o.kind === 'leave' || o.kind === 'next') return !this.boss;
    return true;
  }
  findTarget() {
    const { me } = this, f = me.yaw + Math.PI;
    let best = null, score = 1e9;
    for (const list of [this.area.interact, this.dungeon ? [] : this.npcs, this.dungeon || !this.world.main ? [] : this.folk.list, this.merc?.dead ? [this.merc.help] : []]) for (const o of list) {
      const D = Math.hypot(o.x - me.x, o.z - me.z);
      if (D > o.r || Math.abs(o.y - me.y) > 3 || !this.usable(o)) continue;
      const a = Math.abs(angleDiff(angleTo(me, o), f));
      if (a > 1.15 && D > 1.3 && !o.around) continue;
      const s = D + a * 2;
      if (s < score) { score = s; best = o; }
    }
    // Niets om aan te raken, maar wel water voor je neus
    if (!best && this.p.rod) {
      if (!(this.waterAt > this.t)) { this.waterAt = this.t + 0.2; this.shore = canFish(this); }
      if (this.shore && !this.fish) best = { kind: 'water', ...this.shore, label: this.shore.zone === 'lava' ? 'Vissen in de lava' : 'Vissen' };
    }
    this.target = this.fish ? null : best;
  }
  interact() {
    const o = this.target, { p, me } = this;
    if (this.fish) return useRod(this);
    if (!o || me.dead || this.locked) return;
    if (me.horse && o.kind !== 'way') this.dismount();
    switch (o.kind) {
      case 'huurling': helpUp(this); break;
      case 'npc': this.sound('talk'); this.ui.open('praat', o.id); break;
      case 'bewoner': this.sound('talk'); this.folk.talk(o); break;
      case 'bouw': this.sound('talk'); this.ui.open('dorp', o.id); break;
      case 'kas': collect(this); slowTown(this); break;
      case 'kijker': scope(this); break;
      case 'stash': this.sound('chest'); this.ui.open('opslag'); break;
      case 'board': refreshBounties(p, false, this.world.land.id); this.ui.open('bord'); break;
      case 'abyss': this.ui.open('afgrond'); break;
      case 'way': this.useStone(o); break;
      case 'dungeon': this.ui.open('poort', o.zone); break;
      case 'leave': this.leaveDungeon(); break;
      case 'next': this.enterAbyss(this.abyss + 1); break;
      case 'back': { const b = this.back; this.closeBack(); this.transition(() => { this.clearArea(); if (b.land !== HOME) goTo(this, b.land); this.put(b.x, b.z); this.enter(); this.load(); }); this.sound('portal'); break; }
      case 'gate': if (this.key) { this.dungeon.opened = true; this.dungeon.setGate(true); this.sound('gate'); } else { this.sound('locked'); this.ui.msg('Het hek zit op slot. De sleutelbewaarder heeft de sleutel.', '#ffcf3e'); } break;
      case 'chest': if (o.locked) { this.sound('locked'); explain(this, this.dungeon.riddle.kind); } else this.openChest(o); break;
      case 'raadsel': this.dungeon.riddle.use(this, o); break;
      case 'list': this.dungeon.trick.use(this, o); break;
      case 'spaar': spare(this); break;
      case 'blad': readPage(this, o); break;
      case 'schat': digUp(this); break;
      case 'wind': startRoute(this, o.wind); break;
      case 'water': startFish(this); break;
      case 'schip': this.sound('talk'); this.ui.open('zeekaart'); break;
      case 'eigen': find('USE', o.use)(this, o); break; // iets dat alleen op dat eiland bestaat
      case 'vuur': lightFire(this, o); break;
      case 'kook': this.sound('talk'); this.ui.open('koken', o.home ? 'thuis' : ''); break;
      case 'huis': case 'bed': this.sound('talk'); this.ui.open(o.kind); break;
      case 'werkbank': this.sound('talk'); this.ui.open('werkbank', ''); break;
      case 'trofee': this.sound('equip'); this.ui.msg(`${p.bosses.length} van de ${WORLD.length} eindbazen en ${p.giants.length} van de ${Object.keys(GIANTS).length} reuzen staan in je kast.`, '#ffcf8a'); break;
      case 'kruid': {
        p.picked[o.id] = Math.round(p.time);
        o.mesh.visible = false;
        this.stock('kruid', randInt(1, 2), 'Geurkruid');
        this.tally('herbs');
        this.sound('pluck', o);
        this.particles.burst(o.x, o.y + 0.5, o.z, { n: 16, color: ['#ff9ad8', '#fff0a8', '#6fb84a'], speed: 1.6, up: 2, size: 0.08, life: 0.8, glow: 1.4 });
        this.tip('kruid', 'Geurkruid gebruik je om te koken. Dat kan bij het kookvuur in het dorp en in elk kamp.');
        break;
      }
      case 'rune': {
        p.runes.push(o.id);
        p.skillPoints++; p.bonusSkill++;
        this.gainXp(Math.round(R.xpWorth(Math.max(1, Math.min(p.level, this.area.levelAt(o.x, o.z)))) * 0.15));
        this.ui.banner('Runensteen gevonden', `${runesOf(p, this.world.land.id).length} van de ${this.world.runeCount} op dit eiland. Je krijgt 1 vaardigheidspunt.`, '#7affe8');
        this.particles.burst(o.x, o.y + 2.4, o.z, { n: 40, color: ['#7affe8', '#ffffff'], speed: 3, up: 2, size: 0.12, life: 1.2, gravity: 0, glow: 2.4 });
        this.sound('rune');
        checkReady(this);
        this.changed();
        break;
      }
      case 'shrine': {
        const [key, time, v, name, text] = pick(SHRINES);
        this.shrines[o.id] = this.t + SHRINE_WAIT;
        this.setBuff(key, time, key === 'regen' ? this.d.maxHp * 0.03 : v, name);
        this.heal(this.d.maxHp * 0.3, true);
        this.ui.msg(`Zegen van ${name}: ${text}, ${time} tellen lang.`, '#8fe8ff');
        this.particles.burst(o.x, o.y + 1.6, o.z, { n: 40, color: ['#8fe8ff', '#ffffff'], speed: 4, up: 2, size: 0.12, life: 1, gravity: 0, glow: 2.4 });
        this.sound('shrine');
        this.tally('shrines');
      }
    }
  }
  useStone(o) {
    const { p } = this;
    if (o.id !== 'dorp' && !p.visited.includes(o.id)) { p.visited.push(o.id); this.ui.banner(o.name, 'Reissteen geactiveerd. Je kunt nu hierheen reizen.', '#5fb8ff'); this.sound('rune'); checkReady(this); }
    p.home = o.id;
    this.changed();
    this.ui.open('reizen', o.id);
  }
  openChest(c) {
    if (c.dungeon) c.used = true; else this.p.chests[c.id] = Math.round(this.p.time);
    c.mesh.userData.open(true);
    this.sound('chest', c);
    chestLoot(this, c);
    this.particles.burst(c.x, c.y + 0.9, c.z, { n: 22, color: ['#ffe08a', '#ffcf3e', '#ffffff'], speed: 2.4, up: 3, size: 0.09, life: 0.9, glow: 2 });
    this.tally('chests');
    onEvent(this, 'chest');
    // Soms zit er iets heel anders in
    if (!c.big && !c.rich && Math.random() < 0.05 && this.p.level > 3) this.ambush(c, 'Een hinderlaag!');
  }
  /** Drie vijanden rond een kist, met hoogstens één elite. */
  ambush(c, text, elite = false) {
    this.ui.msg(text, '#ff6a5a');
    this.sound('growl', c);
    for (let i = 0; i < 3; i++) {
      const a = rand(0, TAU), x = c.x + Math.sin(a) * 4, z = c.z + Math.cos(a) * 4;
      if (this.area.space.free(x, z, 0.6, c.y)) makeMob(this, weighted(ZONES[c.zone].mobs), x, z, { level: c.level, awake: true, zone: c.zone, elite: elite && !i });
    }
  }
  skill(i) { return useSkill(this, i); }

  // ---------- Bewoners ----------
  /** Vrije plek naast een bouwwerk, aan de kant van het dorp. */
  beside(q, spot) {
    if (spot) return [...q.at(...spot), q.q * (Math.PI / 2) + (spot[2] || 0), q.base + 1.6]; // een vaste plek, zoals achter een toonbank
    const { space, terrain } = this.world, a0 = Math.atan2(-q.x, -q.z), y = terrain.height(q.x, q.z);
    for (let i = 0; i < 40; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.16, x = q.x + Math.sin(a) * (q.r - 0.9), z = q.z + Math.cos(a) * (q.r - 0.9); if (space.free(x, z, 0.8, y)) return [x, z, a]; }
    return null;
  }
  /** Zet de mensen en de vliegroutes van dit eiland klaar, één keer per eiland. */
  settle() {
    const { world, p } = this, { id } = world.land, fresh = !this.people[id];
    this.npcs = this.people[id] ||= [];
    if (fresh) this.placeNpcs();
    for (const w of world.winds) { w.route ||= makeRoute(world, w); w.stone.label = windLabel(p, w); }
    world.setFire(p.vuren.includes(id));
    world.vuren?.show(p.vuren);
  }
  placeNpcs() {
    const { land } = this.world;
    for (const [id, def] of Object.entries(NPCS)) {
      if (!def.harbour && (def.land || HOME) !== land.id) continue;
      const at = def.harbour ? land.harbour.npc : def.poi ? this.beside(land.pois.find((q) => q.name === def.poi), def.spot) : def.zone ? OUTPOSTS[def.zone].npcAt : def.project ? VILLAGE.town[id] : VILLAGE.npcs[id];
      if (!at) continue;
      const [x, z] = at, rig = makeModel(MERCS[id] ? mercModel(this.p, id) : { kind: 'humanoid', ...def.look }), y = this.world.floor(x, z, at[3] ?? (def.poi || def.zone || def.harbour ? 1e9 : 1)), rot = at[2] ?? angleTo({ x, z }, OUTPOSTS[def.zone] || { x: 0, z: 0 });
      rig.group.position.set(x, y, z);
      this.world.group.add(rig.group);
      const solid = this.world.space.add({ x, z, r: 0.42, top: y + 1.8, bottom: y });
      this.npcs.push({ kind: 'npc', id, def, x, y, z, r: 3, h: rig.height, rig, rot, yaw: rot, t: rand(0, 9), label: `Praat met ${def.name}`, solid, away: false, worn: '' });
    }
    if (this.world.main) { seatMercs(this); this.seat(); }
  }
  /** Nieuwe bewoners staan er pas als hun gebouw klaar is. */
  seat() {
    const { space } = this.main;
    for (const n of this.people[HOME]) {
      const { project } = n.def, away = project && !built(this.p, project);
      if (!project || n.away === away) continue;
      n.away = away;
      n.rig.group.visible = !away;
      space.remove(n.solid);
      if (away) continue;
      n.y = this.main.floor(n.x, n.z, 1);
      n.rig.group.position.y = n.y;
      Object.assign(n.solid, { top: n.y + 1.8, bottom: n.y });
      space.add(n.solid);
    }
  }
  updateNpcs(dt) {
    const { me } = this;
    for (const n of this.npcs) {
      const D = dist(n, me);
      n.rig.group.visible = D < 90 && !n.away;
      if (D > 70 || n.away) continue;
      n.t += dt;
      const want = D < 7 ? angleTo(n, me) : n.rot;
      n.yaw += clamp(angleDiff(want, n.yaw), -4 * dt, 4 * dt);
      n.rig.group.rotation.y = n.yaw;
      n.rig.animate({ t: n.t, walk: 0, move: 0, atk: n.id === 'bram' && D > 5 ? (n.t * 0.8) % 1 : 0, hover: 0, talk: D < 3.2 });
    }
  }

  // ---------- Elke tel ----------
  update(dt, inp) {
    if (this.trans) this.runTransition(dt);
    if (this.hitStop > 0) { this.hitStop -= dt; dt *= 0.12; }
    const { p } = this, me = (this.me = this.hero);
    this.t += dt;
    p.time += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) if (this.timers[i].at <= this.t) { const [x] = this.timers.splice(i, 1); this.acting = x.who; x.fn(); this.acting = null; }
    for (const k in this.buff) if (this.buff[k].until < this.t) { delete this.buff[k]; }
    if (p.food && p.food.until < p.time) { p.food = null; this.ui.msg('Je maaltijd is uitgewerkt.', '#c9c9c9'); this.refresh(); }
    if (p.bless && p.bless.until < p.time) { p.bless = null; this.ui.msg('De zegen van Broeder Anselm is uitgewerkt.', '#c9c9c9'); this.refresh(); }
    if (p.rest && p.rest.until < p.time) { p.rest = null; this.ui.msg('Je bent niet meer uitgerust.', '#c9c9c9'); this.refresh(); }

    // Dag en nacht; de nacht gaat wat sneller voorbij
    const y = Math.sin((p.clock - 0.25) * TAU);
    p.clock = (p.clock + (dt / DAY) * (y < 0 ? 1.5 : 1)) % 1;
    const was = this.night;
    this.night = 1 - smooth(-0.2, 0.08, y);
    if (was < 0.5 && this.night >= 0.5 && !this.dungeon) this.tip('nacht', 'De nacht valt. Nu zijn er meer vijanden, en andere dan overdag.');

    if (this.locked) inp = { ...inp, mx: 0, mz: 0, attack: false, block: false, jump: false, dash: false };
    if (this.casting) this.updateCast(dt, inp);
    if (this.fish) inp = updateFish(this, dt, inp); else if (this.release) { if (inp.attack) inp = { ...inp, attack: false }; else this.release = false; }
    this.safe = !!this.area.safe(me.x, me.z);
    { const { home, village } = this.world; this.room = this.dungeon ? null : home.owned && home.inside(me.x, me.z) && me.y < home.y + 3 ? 'huis' : village.inside(me.x, me.z, me.y); }
    this.indoors = !!this.room;
    if (this.indoors && me.horse) { this.dismount(); this.ui.msg('Je paard wacht buiten.', '#ffcf8a'); }
    updateRides(this, dt);
    move(this, dt, inp);
    fight(this, dt, inp);
    recover(this, dt);
    if (inp.skill >= 0 && inp.skill !== null) this.skill(inp.skill);
    if (me.spin > 0) me.spin -= dt;
    if (me.slam > 0) me.slam -= dt;

    for (const m of [...this.mobs]) if (!m.gone) { this.acting = m; this.me = foeOf(this, m) || me; updateMob(this, m, dt); }
    this.acting = null;
    this.me = me;
    separate(this);
    updateShots(this, dt);
    updateDangers(this, dt);
    updateDrops(this, dt);
    updateAllies(this, dt);
    updateArms(this, dt);
    updateMerc(this, dt);
    updateRoute(this, dt);
    if (this.dungeon) { this.updateDungeon(); this.dungeon.update(dt, this.t, me); this.dungeon.riddle?.update(dt, this); this.dungeon.trick?.update(dt, this); senseWall(this, dt); } else { updateSpawns(this, dt); updateCritters(this, dt); this.updateNpcs(dt); if (this.world.main) { this.folk.update(dt); updateTown(this, dt); } this.world.update(dt, this.t, me, this.night); }
    this.findTarget();

    for (let i = this.floats.length - 1; i >= 0; i--) if ((this.floats[i].t += dt) > 1.1) this.floats.splice(i, 1);
    this.shakeV = Math.max(0, this.shakeV - dt * 1.8);
    this.hurt = Math.max(0, (this.hurt || 0) - dt * 1.6);
    if (this.streak && this.t - this.streakT > 5.5) this.streak = 0;

    updateWeather(this, dt);
    if (!this.dungeon) air(this, dt);
    if ((this.slow -= dt) <= 0) { this.slow = 0.5; this.slowTick(); }
  }

  slowTick() {
    const { me, p, d } = this;
    this.embers = d.powers.has('ember') ? Math.min(5, this.mobs.filter((m) => !m.dead && m.st.burn?.until > this.t && dist(m, me) < 10).length) : 0;
    if (d.powers.has('wraith') && !me.dead && !(this.wraithAt > this.t) && this.mobs.some((m) => m.awake && !m.dead && dist(m, me) < 14)) { this.wraithAt = this.t + 12; summonWraith(this); }
    powers(this, 'tick');
    if (!this.dungeon) {
      lookAround(this);
      if (this.world.main) this.slowHome();
      if (p.level >= ARM_AT && d.kind && !this.safe) this.tip('wapen', `Je ${d.weapon.name.toLowerCase()} heeft een eigen vaardigheid: ${ARMS[d.kind].name}. Druk op C. Elk soort wapen kan iets anders.`);
      const z = this.world.zoneAt(me.x, me.z);
      // Pas na een seconde aan de andere kant telt het, anders springt de naam op de grens heen en weer.
      if (z === this.zone) this.nextZone = null; else if (this.nextZone !== z) this.nextZone = z; else {
        this.zone = z;
        this.nextZone = null;
        this.announce();
      }
      for (const o of this.world.interact) {
        if (o.kind === 'chest') o.mesh.userData.open(this.chestOpen(o));
        else if (o.kind === 'shrine') o.mesh.userData.active(this.usable(o));
        else if (o.kind === 'kruid') o.mesh.visible = dist(o, me) < 80 && this.usable(o);
        else if (o.kind === 'way' && o.id !== 'dorp' && !p.visited.includes(o.id) && dist(o, me) < 9) this.useStoneFirst(o);
      }
      if (this.back && this.back.until < this.t) this.closeBack();
      if (this.world.winds.some((w) => dist(w, me) < 12)) { if (p.glider) this.tip('wind', 'Dit is warme lucht. Spring erin en houd spatie vast, dan stijg je op. Druk op vooruit om weg te vliegen.'); else this.tip('wind0', 'Hier stijgt warme lucht op. Met zweefvleugels kun je je erdoor laten optillen.'); }
    } else for (const o of this.dungeon.interact) if (o.kind === 'shrine') o.mesh.userData.active(this.usable(o));
    if (p.level >= MASTER_AT) this.tip('meester', 'Meesterschap is open! Druk op K en kijk helemaal onderaan. Ook met volle vaardigheden blijf je zo sterker worden met elk punt.');
    if (CLASSES[p.cls].skills.some((s) => R.formOpen(p, s, 1))) this.tip('vormen', 'Je hebt een variant vrijgespeeld. Druk op K en kies onder je vaardigheid welke je gebruikt. Wisselen kan altijd en is gratis.');
    checkAchievements(this);
  }
  /** Wat elke halve tel alleen in Duisterdal zelf gebeurt. */
  slowHome() {
    const { me, p, main } = this;
    seatMercs(this);
    slowTown(this);
    if (dist(main.home, me) < 70) main.home.set(p); // nieuwe trofeeën, vissen of dieren
    if (this.safe && !p.hire && p.level >= 4 && p.gold >= dayPrice(p, 'dirk') * 1.5 && Math.hypot(me.x, me.z) < 40) this.tip('huurling', 'Achter de smidse zit een groepje huurlingen bij het vuur. Voor goud vechten ze een hele dag met je mee. Vanzelf gaan ze nooit mee.');
    if (!p.glider && p.level >= 3 && !p.quests.active.p1) this.tip('pip', 'Uitvinder Pip staat bij de molen, ten zuidwesten van het dorp. Pip zoekt iemand die durft te vliegen.');
    if (!p.rod && p.level >= 2 && !p.quests.active.f1 && dist(me, main.land.pois.find((q) => q.type === 'dock')) < 60) this.tip('teun', 'Op de steiger hier in de buurt zit visser Teun. Hij leert je vissen.');
    if (p.level >= 4 && !p.tally.sailed && dist(me, main.land.harbour) < 60) this.tip('mare', 'Aan de rivier ligt het schip van kapitein Mare. Mare vaart naar eilanden over zee, waar het heel wat zwaarder is dan hier.');
  }
  /** Een kamp telt als gevonden zodra je bij de reissteen komt. */
  useStoneFirst(o) {
    this.p.visited.push(o.id);
    this.p.home = o.id;
    this.ui.banner(o.name, 'Reissteen gevonden. Je kunt nu snel hierheen reizen.', '#5fb8ff');
    this.sound('rune');
    checkReady(this);
    this.changed();
  }
}

export const abyssLevel = (n) => Math.round(6 + n * 1.5);
/** Vanaf welke verdiepingen je mag beginnen: 1 en elke vijfde die je gehaald hebt. */
export const abyssStarts = (p) => [1, ...Array.from({ length: Math.floor(p.abyss / 5) }, (_, i) => (i + 1) * 5 + 1)];
