// Alle schermen: tas, eigenschappen, logboek, kaart, menu, gesprekken en diensten.
import * as R from '../game/rules.js';
import * as town from '../game/town.js';
import * as Q from '../game/quests.js';
import { CLASSES, MAX_RANK, FORM_RANKS } from '../data/classes.js';
import { ARMS, ARM_STEP, armRank } from '../data/arms.js';
import { MASTERY, MASTER_AT, MASTER_MAX } from '../data/mastery.js';
import { MILES, MILESTONES, RARITIES, SETS, SLOTS, STATS, UNIQUES, WEAPONS } from '../data/items.js';
import { HARD, MODS } from '../data/hard.js';
import { DISH_TIME, FISH, GOODS, RARE, RECIPES, RODS } from '../data/fish.js';
import * as kitchen from '../game/cooking.js';
import * as trade from '../game/trade.js';
import { buyMap, mapPrice } from '../game/hunt.js';
import { BAG_STEP, CRAFTS, DROPS, ELIXIRS, ELIXIR_POINTS, FEATHER_MAX, SPOILS, TROPHY, spoilValue } from '../data/spoils.js';
import { copyAge, saveCopy } from '../core/save.js';
import { PAGES } from '../data/pages.js';
import { BONDS, HIRE_DAY, MERCS, WEARS } from '../data/mercs.js';
import * as team from '../game/hire.js';
import { goHome, hire, mercModel } from '../game/merc.js';
import { canEnter, cleared, clockTime, hardDef, modsFor } from '../game/hard.js';
import { ACHIEVEMENTS, NPCS, PETS, QUESTS } from '../data/quests.js';
import { BOSSES, MOBS } from '../data/mobs.js';
import { KINDS, WAYS, WAY_IDS, stars } from '../data/ways.js';
import { OUTPOSTS, STORY, WORLD, ZONES, reached } from '../data/zones.js';
import { HOME, ISLES, ISLE, landOf } from '../isles/index.js';
import { LANDS } from '../world/layout.js';
import { canSail, sail } from '../game/lands.js';
import { abyssStarts, abyssLevel } from '../game/game.js';
import { setPet } from '../game/allies.js';
import { bossTable, dungeonLuck, itemColor } from '../game/loot.js';
import { QUALITY } from '../gfx/stage.js';
import { heroModel } from '../gfx/gear.js';
import { dishIcon, drawModel, elixirIcon, fishIcon, homeIcon, houseIcon, projectIcon, rodIcon, skillColor, skillIcon, spoilIcon, thingIcon } from '../gfx/icons.js';
import { HOME_PRICE, REST, ROOMS } from '../data/home.js';
import { BLESSINGS, DAY, PARTS, PROJECTS, RANKS } from '../data/village.js';
import * as V from '../game/village.js';
import { answer, bless, invest } from '../game/mayor.js';
import { drawDungeon, goals, icon, knowledge, label, mapOf, places, pointer } from './map.js';
import { drawSea, isleAt } from './sea.js';
import { fogSize, known } from '../game/fog.js';
import { button, coin, cost, describe, describeSpoil, dps, ess, meter, num, slot, spoilSlot } from './parts.js';
import { clamp, escapeHtml as esc, fmt, pick } from '../core/util.js';
import { NOTES } from '../isles/einde_stad.js';

const TITLES = { tas: 'Tas', held: 'Jouw held', logboek: 'Logboek', zeekaart: 'De zeekaart van kapitein Mare', menu: 'Menu', opslag: 'Opslagkist', bord: 'Prikbord', afgrond: 'De Afgrond', reizen: 'Reissteen', poort: 'De poort', koken: 'Koken', huis: 'Jouw huis', bed: 'Slapen', werkbank: 'Werkbank', blad: 'Een oude bladzijde', briefje: 'Op een speld', huurling: 'Huurling', dorp: 'Het dorp laten groeien', nieuw: 'Groeien werkt voortaan anders' };
export const KEYS = [['ZQSD / WASD', 'lopen'], ['Muis', 'rondkijken'], ['Linkermuisknop', 'aanvallen, en in de lucht een duikaanval'], ['Rechtermuisknop', 'blokken, of richten met boog en staf'], ['Spatie', 'springen, en vasthouden om te zweven'], ['Shift', 'wegduiken'], ['1 2 3 4', 'vaardigheden'], ['C', 'vaardigheid van je wapen'], ['F', 'levensdrank'], ['G', 'manadrank'], ['E', 'praten, openen, plukken en vissen'], ['R', 'betere gear meteen aantrekken'], ['H', 'op je paard'], ['T', 'stadsportaal naar het dorp'], ['I', 'tas'], ['V', 'je huurling'], ['K', 'eigenschappen en vaardigheden'], ['J', 'logboek'], ['M', 'kaart'], ['Esc', 'menu']];
const DOES = { shop: ['Kopen en verkopen', 'kopen'], smith: ['Gear verbeteren, of maken van je buit', 'smid'], enchant: ['Gear betoveren', 'betover'], inn: ['Eten en slapen', 'herberg'], stable: ['Paarden bekijken', 'stal'], trainer: ['Opnieuw leren of van class wisselen', 'leer'], fish: ['Vis verkopen en hengels kopen', 'vissen'], hire: ['Inhuren, gear geven en verhalen', 'huur'], town: ['Het dorp laten groeien', 'dorp'], bless: ['Een zegen vragen', 'zegen'], quiz: ['Het raadsel van vandaag', 'raadsel'], sail: ['Bekijk de zeekaart', 'zeekaart'] };
/** Deze diensten hebben een eigen scherm. */
const SCREENS = ['dorp', 'zeekaart'];

export class Panels {
  /** on: { closed(), opened(name), quit(), option(key, value), report(), fullscreen() } */
  constructor(g, on) {
    Object.assign(this, { g, on, el: document.getElementById('panel'), hover: document.getElementById('hover'), name: null, tab: {}, angle: 0.5 });
    const { el, hover } = this;
    el.addEventListener('click', (e) => this.click(e));
    el.addEventListener('contextmenu', (e) => { const s = e.target.closest('[data-spoil]'); if (s && g.p.spoils[s.dataset.spoil]) { trade.keep(g.p, s.dataset.spoil); g.audio?.play('click'); this.render(); return; } const b = e.target.closest('[data-item]'); if (b && ['tas', 'praat', 'opslag', 'werkbank', 'huurling'].includes(this.name)) this.lock(b.dataset.item); });
    el.addEventListener('mousemove', (e) => this.point(e));
    el.addEventListener('mouseleave', () => { hover.hidden = true; });
    el.addEventListener('input', (e) => { const o = e.target.dataset.opt; if (o) { this.on.option(o, e.target.type === 'range' ? Number(e.target.value) : e.target.value); const out = e.target.parentElement.querySelector('output'); if (out) out.textContent = this.optText(o, e.target.value); } });
  }

  // ---------- Openen en sluiten ----------
  open(name, data) {
    if (!name) return this.close();
    const fresh = this.name !== name;
    if (this.name === 'nieuw') delete this.g.p.fresh3;
    this.name = name;
    this.data = data;
    if (name === 'praat') { this.view = 'begin'; this.line = pick(NPCS[data].lines); this.did = null; }
    if (name === 'reizen' || name === 'afgrond') this.pickFloor = 1;
    this.sel = null;
    this.el.hidden = false;
    document.body.classList.add('paneel');
    this.el.className = name;
    this.el.scrollTop = 0;
    this.render();
    if (fresh) this.on.opened(name);
  }
  close() {
    if (!this.name) return;
    if (this.name === 'nieuw') delete this.g.p.fresh3;
    this.name = null;
    this.el.hidden = this.hover.hidden = true;
    document.body.classList.remove('paneel');
    this.el.innerHTML = '';
    this.on.closed();
  }
  toggle(name, data) { if (this.name === name) this.close(); else this.open(name, data); }
  /** Opnieuw tekenen als er iets veranderd is, met behoud van waar je was. */
  refresh() { if (this.name) this.render(); }

  render() {
    const scroll = [...this.el.querySelectorAll('.scroll')].map((x) => x.scrollTop), { p } = this.g;
    this.items = new Map();
    for (const i of [...p.bag, ...p.stash, ...Object.values(p.gear), ...this.g.sold, ...Object.values(p.mercs).flatMap((m) => Object.values(m.gear))]) if (i && !i.spoil) this.items.set(i.id, i);
    this.hover.hidden = true;
    const title = this.name === 'poort' ? ZONES[this.data].dungeon.name : this.name === 'kaart' ? (this.g.dungeon ? esc(this.g.dungeon.name) : `Kaart van ${this.g.world.land.name}`) : this.name === 'praat' || this.name === 'huurling' ? `${NPCS[this.data].name} <small>${NPCS[this.data].role}</small>` : TITLES[this.name];
    this.el.innerHTML = `<header><h2>${title}</h2><div class="purse">${coin(p.gold)}${ess(p.essence)}</div><button class="close" data-do="sluit">Sluiten <kbd>Esc</kbd></button></header><div class="body">${this[this.name]()}</div>`;
    this.el.querySelectorAll('.scroll').forEach((x, i) => { x.scrollTop = scroll[i] || 0; });
    this.canvases = [...this.el.querySelectorAll('canvas[data-model]')];
    if (this.name === 'kaart') this.drawMap();
    if (this.name === 'zeekaart') { const c = document.getElementById('seamap'), css = Math.min((innerHeight - 170) * 1.36, innerWidth - 440, 900), k = Math.min(devicePixelRatio || 1, 2); drawSea(c, this.g, css * k); c.style.width = `${css}px`; }
    this.update(0);
  }

  /** Draaiende modellen in het scherm. */
  update(dt) {
    if (!this.name) return;
    this.angle += dt * 0.6;
    for (const c of this.canvases || []) {
      const [kind, id] = c.dataset.model.split(':'), { p } = this.g;
      if (kind === 'held') drawModel(c, heroModel(p), `held${Object.values(p.gear).map((i) => i?.id).join()}${p.cls}`, Math.sin(this.angle) * 0.6 + 0.3);
      else if (kind === 'npc') drawModel(c, MERCS[id] ? mercModel(p, id) : { kind: 'humanoid', ...NPCS[id].look }, `npc${id}${MERCS[id] ? Object.values(team.known(p, id).gear).map((i) => i.id).join() : ''}`, Math.sin(this.angle * 0.7) * 0.3 + 0.15, { talk: true });
      else if (kind === 'pet') drawModel(c, { ...PETS[id].model, scale: 1 }, `pet${id}`, this.angle);
      else { const def = MOBS[id] || BOSSES[id]; drawModel(c, def.model, `mob${id}`, this.angle, { hover: def.ai?.fly ? 0.3 : 0 }); }
    }
  }

  // ---------- Muis ----------
  click(e) {
    const b = e.target.closest('[data-do]');
    if (this.name === 'kaart' && e.target.id === 'bigmap') return this.flag(e);
    if (e.target.id === 'seamap') { const r = e.target.getBoundingClientRect(), id = isleAt(this.g, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); if (id) this.act.vaar.call(this, id); return; }
    if (!b || b.disabled) return;
    const fn = this.act[b.dataset.do];
    if (!fn) return;
    this.g.audio?.play('click');
    fn.call(this, b.dataset.arg, e);
    if (this.name) this.render();
  }
  point(e) {
    const { hover } = this, item = e.target.closest('[data-item]'), tip = e.target.closest('[data-tip]'), spoil = e.target.closest('[data-spoil]');
    let html = '';
    if (item) {
      const i = this.items.get(item.dataset.item), { p } = this.g, worn = Object.values(p.gear).includes(i), act = item.dataset.do, price = { koop: R.buyPrice, topstuk: trade.warePrice }[act];
      const merc = (act === 'mercAan' || act === 'mercUit') && this.data, who = merc ? { ...p, ...team.asPlayer(p, merc) } : p;
      if (merc && i) html = describe(who, i, { worn: act === 'mercUit', worth: true, of: MERCS[merc].short, hint: act === 'mercUit' ? 'Klik om terug te nemen.' : `Klik om aan ${MERCS[merc].short} te geven. Rechtsklik: op slot.` });
      else if (i) html = describe(p, i, { worn, price: price?.(i), worth: !['verkoop', 'terug', 'koop', 'topstuk'].includes(act), hint: { topstuk: 'Klik om te kopen.', kijk: 'Dit maakt Bram ervan.', draag: R.canWear(p, i) ? 'Klik om aan te trekken. Rechtsklik: op slot. Shift en klik: afbreken.' : `Bewaar dit tot je level ${R.needLevel(i)} bent. Rechtsklik: op slot. Shift en klik: afbreken.`, uit: 'Klik om uit te doen.', koop: 'Klik om te kopen.', verkoop: `Klik om te verkopen voor ${fmt(R.cash(p, R.sellPrice(i)))} goud.`, terug: `Klik om terug te kopen voor ${fmt(R.uncash(p, R.sellPrice(i)))} goud.`, breek: `Klik om af te breken: ${R.salvageValue(i)} essentie.`, bewaar: 'Klik om op te bergen.', haal: 'Klik om in je tas te stoppen.' }[item.dataset.do] });
    } else if (spoil) html = describeSpoil(this.g.p, spoil.dataset.spoil, { buit: 'Klik: alles verkopen. Shift en klik: één stuk. Rechtsklik: op slot.', buitTerug: 'Klik om terug te kopen.' }[spoil.dataset.do] || (this.name === 'tas' ? 'Rechtsklik: op slot, dan gaat het niet mee als je alles verkoopt.' : ''));
    else if (this.name === 'kaart' && e.target.id === 'bigmap') html = this.mapTip(e);
    else if (tip) html = tip.dataset.tip;
    hover.hidden = !html;
    if (!html) return;
    if (hover._h !== html) hover.innerHTML = hover._h = html;
    const w = hover.offsetWidth, h = hover.offsetHeight;
    hover.style.left = `${e.clientX + 22 + w > innerWidth ? Math.max(6, e.clientX - w - 16) : e.clientX + 22}px`;
    hover.style.top = `${clamp(e.clientY - 20, 6, Math.max(6, innerHeight - h - 6))}px`;
  }
  tooHigh(i) { this.g.sound('nope'); this.g.ui.msg(`${i.name}: pas te dragen vanaf level ${R.needLevel(i)}. Jij bent level ${this.g.p.level}.`, '#ff9a6a'); }
  lock(id) { const i = this.items.get(id); if (i && !Object.values(this.g.p.gear).includes(i)) { i.lock = !i.lock; this.g.audio?.play('click'); this.render(); } }

  // ---------- Wat knoppen doen ----------
  act = {
    huur(arg) { const [id, days] = arg.split(':'); if (hire(this.g, id, Number(days)) && this.name === 'praat') this.close(); },
    houding(v) { this.g.p.hire.close = v === 'dicht'; },
    naarhuis() { const { g } = this, id = g.p.hire.id; this.close(); goHome(g); g.ui.msg(`${MERCS[id].short} gaat terug naar het vuur.`, '#ffcf8a'); },
    mercAan(id) { const { g } = this, i = this.items.get(id); if (team.giveItem(g.p, this.data, id)) { g.sound('equip'); g.changed(); } else if (i && !R.canWear(g.p, i)) this.tooHigh(i); },
    mercUit(slotName) { const { g } = this; if (team.takeItem(g.p, this.data, slotName)) { g.sound('equip'); g.changed(); } else g.ui.msg('Je tas is vol.', '#ff8a6a'); },
    mercBest() { const { g } = this, n = team.giveBest(g.p, this.data); if (!n) return; g.sound('equip'); g.changed(); g.ui.msg(`${MERCS[this.data].short} trekt ${n} ${n > 1 ? 'stukken' : 'stuk'} aan.`, '#9be88a'); },
    sluit() { this.close(); },
    bouw(id) { if (invest(this.g, id) === PARTS) this.close(); },
    zegen(id) { bless(this.g, id); },
    raad(text) { const quiz = answer(this.g, text); if (quiz) this.did = { quiz }; },
    tab(t) { this.tab[this.name + (this.data ?? '')] = t; this.sel = null; },
    open(n) { this.open(n); },
    draag(id, e) {
      const { g } = this, i = this.items.get(id);
      if (e.shiftKey) { if (i.lock) return g.ui.msg('Dit voorwerp zit op slot.', '#c9c9c9'); return town.salvage(g, id); }
      if (R.equip(g.p, id)) { g.sound('equip'); g.changed(); } else if (i && !R.canWear(g.p, i)) this.tooHigh(i);
    },
    uit(s) { const { g } = this; if (R.unequip(g.p, s)) { g.sound('equip'); g.changed(); } else g.ui.msg('Je tas is vol.', '#ff8a6a'); },
    sorteer() { const { p } = this.g; p.bag.sort((a, b) => R.canWear(p, b) - R.canWear(p, a) || R.itemPower(b, p.cls) - R.itemPower(a, p.cls)); },
    besteAan() { const { g } = this; let n = 0; for (let again = true; again && n < 30;) { again = false; const best = g.p.bag.filter((i) => R.isUpgrade(g.p, i)).sort((a, b) => R.itemPower(b, g.p.cls) - R.itemPower(a, g.p.cls))[0]; if (best) { R.equip(g.p, best.id); again = true; n++; } } g.sound(n ? 'equip' : 'nope'); g.changed(); },
    rommel(upTo) { town.salvageJunk(this.g, upTo); },
    punt(k, e) { const { p } = this.g; for (let i = 0; i < (e.shiftKey ? 5 : 1) && p.points > 0; i++) { p.stats[k]++; p.points--; } this.g.changed(); },
    rang(id) { const { g } = this, { p } = g; if (!R.rankSkill(p, id)) return; const s = CLASSES[p.cls].skills.find((x) => x.id === id), n = s ? FORM_RANKS.indexOf(R.activeRank(p, s)) : 0; if (n > 0) { g.sound('rune'); g.ui.msg(`Nieuwe variant: ${s.forms[n - 1].name}`, '#ffcf3e'); } if (MASTERY[id] && R.masterRank(p, id) >= MASTER_MAX) { g.sound('legend'); g.ui.msg(`Meesterkracht: ${MASTERY[id].top}`, '#ffcf3e'); } g.changed(); },
    vorm(arg) { const [id, n] = arg.split(':'); if (R.setForm(this.g.p, id, +n)) { this.g.sound('equip'); this.g.changed(); } },
    volg(id) { this.g.p.quests.track = this.g.p.quests.track === id ? null : id; },
    stop(id) { Q.dropQuest(this.g, id); },
    dier(id) { const { g } = this; g.p.pet = g.p.pet === id ? null : id; setPet(g); g.changed(); },
    beest(id) { this.sel = id; },
    // Gesprek
    zicht(v) { this.view = v; this.sel = null; this.did = null; },
    opdracht(id) { this.view = 'opdracht'; this.sel = id; },
    neem(id) { Q.accept(this.g, id); if (this.name === 'praat') { this.view = 'begin'; this.line = 'Succes. Ik wacht hier op je.'; } },
    lever(id) { const q = Q.questDef(this.g.p, id), r = Q.finish(this.g, id); if (r) { this.did = { q, r }; if (this.name === 'praat') { this.view = 'klaar'; } } },
    koop(id) { town.buy(this.g, this.data, id); },
    verkoop(id) { const i = this.items.get(id); if (i.lock) return this.g.ui.msg('Dit voorwerp zit op slot.', '#c9c9c9'); town.sell(this.g, id); },
    terug(id) { town.buyBack(this.g, id); },
    drank(a) { const [k, n] = a.split(':'); town.buyPotion(this.g, k, Number(n)); },
    verkoopRommel(upTo) { town.sellJunk(this.g, upTo); },
    buit(id, e) { trade.sellSpoil(this.g, id, e.shiftKey ? 1 : Infinity); },
    alleBuit() { trade.sellSpoils(this.g); },
    buitTerug(id) { trade.buyBackSpoil(this.g, id); },
    maak(id) { if (trade.canCraft(this.g.p, id)) trade.craft(this.g, id); },
    topstuk(id) { trade.buyWare(this.g, this.data, id); },
    groteTas() { trade.buyBag(this.g); },
    veer() { trade.buyFeather(this.g); },
    elixer(k) { trade.buyElixir(this.g, k); },
    essentie() { trade.buyEssence(this.g); },
    schatkaart() { buyMap(this.g); },
    kies(id) { this.sel = id; },
    verbeter(id) { town.upgrade(this.g, id); },
    breek(id) { const i = this.items.get(id); if (i.lock) return this.g.ui.msg('Dit voorwerp zit op slot.', '#c9c9c9'); town.salvage(this.g, id); },
    betover(id) { town.enchant(this.g, id); },
    eet(id) { town.eat(this.g, id); },
    kook(id) { kitchen.cook(this.g, id, this.data === 'thuis'); },
    koophuis() { if (town.buyHouse(this.g)) this.close(); },
    kamer(id) { town.buyRoom(this.g, id); },
    bed(c) { this.close(); town.sleepHome(this.g, Number(c)); },
    hap(id) { kitchen.eatDish(this.g, id); },
    vis(a) { const [id, n] = a.split(':'); kitchen.sellFish(this.g, id, +n); },
    vangst() { kitchen.sellCatch(this.g); },
    hengel(n) { kitchen.buyRod(this.g, +n); },
    slaap(c) { this.close(); town.sleep(this.g, Number(c)); },
    paard(c) { town.buyHorse(this.g, c); },
    leer(cls) { if (cls === this.g.p.cls || this.sure === cls) { if (town.respec(this.g, cls)) { this.sure = null; this.open('held'); } } else this.sure = cls; },
    bewaar(id) { town.store(this.g, id); },
    haal(id) { town.fetch(this.g, id); },
    nieuw() { const { g } = this, price = 10 * g.p.level; if (g.p.gold < price) { g.sound('nope'); return; } g.p.gold -= price; Q.refreshBounties(g.p, true, g.world.land.id); g.changed(); },
    verdieping(n) { this.pickFloor = Number(n); },
    kerker(n) { const zone = this.data; if (!canEnter(this.g.p, zone, +n)) return; this.close(); this.g.enterDungeon(zone, +n); },
    daal() { const n = this.pickFloor; this.close(); this.g.enterAbyss(n); },
    reis(id) { this.close(); this.g.travel(id); },
    vaar(id) { if (id === this.g.world.land.id) return; this.close(); sail(this.g, id); },
    vlagWeg() { this.g.p.flag = null; },
    // Menu
    kwaliteit(q) { this.on.option('quality', q); },
    schermvullend() { this.on.fullscreen(); },
    getallen() { this.on.option('numbers', !this.on.options.numbers); },
    stoppen() { this.on.quit(); },
    kopie() { this.on.save(); saveCopy(this.g.p); this.on.save(); this.refresh(); },
  };

  // ---------- Tas ----------
  tas() {
    const { g } = this, { p, d } = g, gear = (s) => (p.gear[s] ? slot(p.gear[s], { do: 'uit', arg: s }) : `<div class="slot empty" data-tip="${SLOTS[s].name}: leeg"><small>${SLOTS[s].name}</small></div>`);
    const sets = Object.entries(d.sets).filter(([, n]) => n > 1).map(([s, n]) => `<span style="color:${SETS[s].trim}">${SETS[s].name} ${n}/5</span>`).join('');
    const bag = Array.from({ length: R.bagSize(p) }, (_, i) => (p.bag[i] ? slot(p.bag[i], { do: 'draag', p }) : '<div class="slot empty"></div>')).join('');
    return `<div class="cols bagcols"><section><div class="doll"><div>${['helm', 'armor', 'gloves', 'pants', 'boots'].map(gear).join('')}</div><canvas data-model="held" width="230" height="330"></canvas><div>${['amulet', 'cape', 'ring', 'ring2'].map(gear).join('')}</div></div>
      <div class="hands">${gear('weapon')}${gear('offhand')}</div><div class="sets">${sets}</div>
      <dl class="mini"><dt>Schade per seconde</dt><dd>${fmt(dps(d))}</dd><dt>Leven</dt><dd>${fmt(d.maxHp)}</dd><dt>Pantser</dt><dd>${fmt(d.armor)}</dd><dt>Kritieke kans</dt><dd>${num(d.crit * 100)}%</dd></dl></section>
      <section><h3>${p.bag.length} van de ${R.bagSize(p)} vakjes vol</h3><div class="bag">${bag}</div>
      <div class="row">${button('Beste aantrekken', 'besteAan', '', { cls: 'gold' })}${button('Sorteren', 'sorteer')}${button('Rommel afbreken', 'rommel', 'ongewoon', { tip: 'Breekt gewone en ongewone gear af die niet beter is dan wat je draagt. Je krijgt er essentie voor.' })}</div>
      <p class="dim">Klik: aantrekken. Rechtsklik: op slot. Shift en klik: afbreken voor essentie. Het getal is het level dat je nodig hebt. Groen pijltje: beter dan wat je draagt. Oranje pijltje: beter zodra je dat level hebt.</p>${this.loot()}${this.food()}</section></div>`;
  }

  /** Buit van vijanden en uit kisten, met wat ze samen waard is. */
  loot() {
    const { p } = this.g, list = trade.spoilsOf(p);
    return `<h3>Buit${list.length ? ` <small>samen ${fmt(trade.worth(p))} goud waard</small>` : ''}</h3>${list.length ? `<div class="bag wide">${list.map((id) => spoilSlot(p, id)).join('')}</div>` : ''}<p class="dim">${list.length ? 'Verkoop je buit in een winkel, of laat Smid Bram er gear van maken.' : 'Nog niets. Vijanden en schatkisten laten buit vallen die je kunt verkopen of gebruiken.'}${p.feathers ? ` Je hebt ${p.feathers} ${p.feathers > 1 ? 'feniksveren' : 'feniksveer'} bij je.` : ''}</p>`;
  }

  /** Zelfgemaakte gerechten en wat je aan ingrediënten bij je hebt. */
  food() {
    const { p } = this.g, list = Object.keys(p.dishes), n = kitchen.have(p, 'vis'), stock = [...Object.keys(GOODS).filter((k) => p.pantry[k]).map((k) => `${p.pantry[k]} ${GOODS[k].name.toLowerCase()}`), ...(n ? [`${n} ${n > 1 ? 'vissen' : 'vis'}`] : [])];
    if (!list.length && !stock.length) return '';
    return `<h3>Proviand</h3>${list.length ? `<div class="bag wide">${list.map((id) => `<button class="slot dish" style="--c:${RECIPES[id].color}" data-do="hap" data-arg="${id}" data-tip="${esc(`<h4>${RECIPES[id].name}</h4>${RECIPES[id].text(p.level)}, ${DISH_TIME / 60} minuten lang. Geneest ook 30% van je leven.<p class='dim'>Klik om op te eten.</p>`)}"><img src="${dishIcon(id)}" alt="${RECIPES[id].name}"><i>${p.dishes[id]}</i></button>`).join('')}</div>` : ''}${stock.length ? `<p class="dim">Om te koken: ${stock.join(', ')}.</p>` : ''}`;
  }

  // ---------- Held ----------
  held() {
    const { p, d } = this.g, c = CLASSES[p.cls];
    // Wat drie punten erbij je nu opleveren, zodat je ziet waarom verdelen telt
    const gain = (k) => { const b = R.derive({ ...p, stats: { ...p.stats, [k]: p.stats[k] + R.POINTS_PER_LEVEL } }); return [['schade per seconde', dps], ['kracht van vaardigheden', (x) => x.power], ['leven', (x) => x.maxHp], ['pantser', (x) => x.armor], ['mana', (x) => x.maxMana]].map(([n, f]) => [n, f(b) - f(d)]).filter(([, v]) => v >= 1).slice(0, 2).map(([n, v]) => `+${fmt(v)} ${n}`).join(' en ') || 'bijna niets'; };
    const stat = (k) => {
      const own = R.ownStat(p, k), i = MILES.findIndex((n) => own < n), list = MILES.map((n, j) => `<li class="${own >= n ? 'ok' : 'dim'}">Bij ${n}: ${MILESTONES[k][j].text}</li>`).join('');
      return `<li data-tip="${esc(`<h4>${STATS[k].name}</h4><p>${STATS[k].info} per punt.</p><p>${R.POINTS_PER_LEVEL} punten erbij geeft jou nu ${gain(k)}.</p><ul>${list}</ul>`)}"><span>${STATS[k].name}${k === c.main ? ' <em>belangrijkst</em>' : ''}<small>${STATS[k].info}</small><span class="miles">${MILES.map((n) => `<i class="${own >= n ? 'on' : ''}"></i>`).join('')}<small>${i < 0 ? 'alle mijlpalen gehaald' : `bij ${MILES[i]}: ${MILESTONES[k][i].text}`}</small></span></span><b>${Math.round(d.total[k])}</b>${p.points ? `<button class="plus" data-do="punt" data-arg="${k}">+</button>` : ''}</li>`;
    };
    const more = [['Schade per klap', fmt(d.dmg)], ['Schade per seconde', fmt(dps(d))], ['Leven', fmt(d.maxHp)], ['Mana', fmt(d.maxMana)], ['Mana per seconde', num(d.manaRegen)], ['Pantser', `${fmt(d.armor)} (${Math.round(R.armorReduction(d.armor, p.level) * 100)}% minder schade)`], ['Kritieke kans', `${num(d.crit * 100)}%`], ['Kritieke schade', `${Math.round(d.critMult * 100)}%`], ['Aanvalssnelheid', `+${Math.round((d.hasteMult - 1) * 100)}%`], ['Kortere afkoeltijd', `${Math.round((1 - d.cdMult) * 100)}%`], ['Loopsnelheid', `${Math.round((d.moveSpeed / 6.6) * 100)}%`], ...[['leech', 'Levensdiefstal', '%'], ['regen', 'Leven per seconde', ''], ['thorns', 'Doornenschade', ''], ['gold', 'Meer goud', '%'], ['magic', 'Betere buit', '%'], ['xp', 'Meer XP', '%']].filter(([k]) => d[k]).map(([k, n, u]) => [n, `${num(d[k])}${u}`])];
    const pips = (r, max = MAX_RANK) => `<div class="pipsrow${max > MAX_RANK ? ' veel' : ''}">${Array.from({ length: max }, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('')}</div>`;
    const forms = (s, r) => `<div class="forms">${[s, ...s.forms].map((f, n) => { const open = r >= FORM_RANKS[n]; return `<button class="${R.formOf(p, s) === n ? 'on' : ''}${open ? '' : ' lock'}"${open ? ` data-do="vorm" data-arg="${s.id}:${n}"` : ''} data-tip="${esc(open ? f.text(Math.max(1, r)) : `${f.text(FORM_RANKS[n])} Komt vrij op rang ${FORM_RANKS[n]}.`)}">${f.name}${open ? '' : ` <small>rang ${FORM_RANKS[n]}</small>`}</button>`; }).join('')}</div>`;
    const skill = (base, i) => { const s = R.skillNow(p, base), r = R.activeRank(p, s), can = R.canRank(p, s.id); return `<div class="skillcard${r ? '' : ' off'}"><img src="${skillIcon(s.id)}" style="--bg:${skillColor(s.id)}" alt=""><div><b><kbd>${i + 1}</kbd> ${s.name}</b>${r ? pips(r) : `<small class="bad">Vanaf level ${s.at}</small>`}<p>${s.text(Math.max(1, r))}</p>${can ? `<p class="next">Volgende rang: ${s.text(r + 1)}</p>` : ''}<small>${s.mana} mana, ${num(s.cd * d.cdMult)} tellen afkoelen</small>${r ? forms(base, r) : ''}</div>${can ? `<button class="plus" data-do="rang" data-arg="${s.id}">+</button>` : ''}</div>`; };
    const arm = (kind) => {
      const s = ARMS[kind], r = armRank(p.level), next = Math.max(r, 1) * ARM_STEP;
      return `<div class="skillcard${r ? '' : ' off'}"><img src="${skillIcon(s.id)}" style="--bg:${skillColor(s.id)}" alt=""><div><b><kbd>C</kbd> ${s.name} <em>${WEAPONS[kind].name.toLowerCase()}</em></b>${r ? pips(r) : `<small class="bad">Vanaf level ${s.at}</small>`}<p>${s.text(Math.max(1, r))}</p><small>${s.mana} mana, ${num(s.cd * d.cdMult)} tellen afkoelen.${r && r < MAX_RANK ? ` Wordt vanzelf sterker op level ${next}.` : ''}</small></div></div>`;
    };
    const others = Object.entries(ARMS).filter(([k]) => k !== d.kind).map(([k, s]) => `<img src="${skillIcon(s.id)}" style="--bg:${skillColor(s.id)}" alt="${s.name}" data-tip="${esc(`<h4>${s.name}</h4><small>Met een ${WEAPONS[k].name.toLowerCase()}</small><p>${s.text(Math.max(1, armRank(p.level)))}</p>`)}">`).join('');
    const passive = (s) => { const r = R.skillRank(p, s.id); return `<div class="passive"><b>${s.name}</b>${pips(r)}<small>${s.text}</small>${R.canRank(p, s.id) ? `<button class="plus" data-do="rang" data-arg="${s.id}">+</button>` : ''}</div>`; };
    const master = ([id, m]) => { const r = R.masterRank(p, id), full = r >= MASTER_MAX; return `<div class="passive meester${full ? ' vol' : ''}"><img src="${skillIcon(`m_${id}`)}" style="--bg:${skillColor(`m_${id}`)}" alt=""><div><b>${m.name}</b>${pips(r, MASTER_MAX)}<small>${m.text}</small><small class="${full ? 'gold' : ''}">Rang ${MASTER_MAX}: ${m.top}</small></div>${R.canRank(p, id) ? `<button class="plus" data-do="rang" data-arg="${id}">+</button>` : ''}</div>`; };
    const mastery = p.level < MASTER_AT ? `<p class="dim">Vanaf level ${MASTER_AT} kun je hier ook vaardigheidspunten in kwijt.</p>` : `<p class="dim">Zitten je vaardigheden en talenten vol? Dan word je hier met elk punt nog wat beter. Elke rang geeft de bonus die erbij staat, en op rang ${MASTER_MAX} krijg je een meesterkracht.</p><div class="passives">${Object.entries(MASTERY).map(master).join('')}</div>`;
    return `<div class="cols"><section><h3>${esc(p.name)}, ${c.name.toLowerCase()} van level ${p.level}</h3><p class="${p.points ? 'gold' : 'dim'}">${p.points} eigenschapspunten over${p.points > 4 ? ' <small>(shift en klik voor 5 tegelijk)</small>' : ''}</p><p class="dim">Gear geeft je geen kracht of vitaliteit: die komen alleen van je punten. Bij ${MILES.slice(0, -1).join(', ')} en ${MILES.at(-1)} krijg je een extra bonus.</p><ul class="stats">${['str', 'agi', 'int', 'vit', 'def'].map(stat).join('')}</ul><dl class="mini long">${more.map(([n, v]) => `<dt>${n}</dt><dd>${v}</dd>`).join('')}</dl></section>
      <section><h3>Vaardigheden</h3><p class="${p.skillPoints ? 'gold' : 'dim'}">${p.skillPoints} vaardigheidspunten over</p>${c.skills.map(skill).join('')}<h3>Vaardigheid van je wapen</h3>${d.kind ? arm(d.kind) : '<p class="dim">Je hebt nu geen wapen vast.</p>'}<div class="armrow"><span>Met een ander wapen</span>${others}</div><h3>Talenten</h3><div class="passives">${c.passives.map(passive).join('')}</div></section></div><section class="meesters"><h3>Meesterschap</h3>${mastery}</section>`;
  }

  // ---------- Logboek ----------
  tabs(list, fallback) {
    const k = this.name + (this.data ?? ''), t = (this.tab[k] ||= fallback);
    return `<nav class="tabs">${list.map(([id, n]) => `<button class="${id === t ? 'on' : ''}" data-do="tab" data-arg="${id}">${n}</button>`).join('')}</nav>`;
  }
  reward(q) {
    const r = R.questReward(q, this.g.p), out = [`${fmt(r.xp)} XP`, coin(r.gold)];
    if (r.essence) out.push(ess(r.essence));
    if (r.potions) out.push(`${r.potions} levensdrankjes`);
    if (r.skill) out.push(`<b class="gold">${r.skill} ${r.skill > 1 ? 'vaardigheidspunten' : 'vaardigheidspunt'}</b>`);
    if (r.horse) out.push('<b class="gold">een paard</b>');
    if (r.glider) out.push('<b class="gold">zweefvleugels</b>');
    if (r.rod) out.push('<b class="gold">een hengel</b>');
    if (r.item) out.push(`<span style="color:${RARITIES[r.item.rarity].color}">${RARITIES[r.item.rarity].name}${r.item.type ? ` (${SLOTS[r.item.type].name.toLowerCase()})` : ' voorwerp'}</span>`);
    return `<div class="reward">${out.join('')}</div>`;
  }
  goalsOf(id) { const { p } = this.g, q = Q.questDef(p, id), on = p.quests.active[id]; return `<ul class="goals">${q.goals.map((x, i) => { const [a, b] = Q.goalState(p, id, i); return `<li class="${on && a >= b ? 'ok' : ''}">${esc(Q.goalLabel(x))}${b > 1 ? ` <b>${on ? a : 0}/${b}</b>` : ''}</li>`; }).join('')}</ul>`; }
  logboek() {
    const { g } = this, { p } = g, seen = [...Object.keys(MOBS), ...Object.keys(BOSSES)].filter((k) => p.kills[k] || p.seen[k]).length, nav = this.tabs([['opdrachten', `Opdrachten (${Object.keys(p.quests.active).length})`], ['bestiarium', `Bestiarium (${seen})`], ['prestaties', `Prestaties (${p.achievements.length}/${Object.keys(ACHIEVEMENTS).length})`], ['dieren', `Huisdieren (${p.pets.length}/${Object.keys(PETS).length})`], ['buit', `Buitboek (${Object.keys(p.found).length}/${Object.keys(SPOILS).length})`], ['vissen', `Visboek (${Object.keys(p.fishBook).length}/${Object.keys(FISH).length})`], ...(p.pages.length ? [['dagboek', `Dagboek (${p.pages.length}/${STORY.length})`]] : [])], 'opdrachten'), t = this.tab.logboek;
    if (t === 'bestiarium') return nav + this.beasts();
    if (t === 'vissen') return nav + this.fishBook();
    if (t === 'dagboek') return `${nav}<div class="scroll">${STORY.map((z) => (p.pages.includes(z) ? this.sheet(z) : `<p class="dim">Een bladzijde ontbreekt. Zoek in: ${ZONES[z].dungeon.name}, achter een muur met barsten.</p>`)).join('')}</div>`;
    if (t === 'buit') return nav + this.lootBook();
    if (t === 'prestaties') return `${nav}<div class="scroll grid2">${Object.entries(ACHIEVEMENTS).map(([id, a]) => { const [n, m] = Q.achievementState(p, id), ok = p.achievements.includes(id); return `<div class="card${ok ? ' done' : ''}"><b>${a.name}</b><small>${a.text}</small>${meter(n, m)}</div>`; }).join('')}</div>`;
    if (t === 'dieren') return `${nav}<p class="dim">Huisdieren vallen soms uit eindbazen. Ze lopen met je mee en bijten van zich af.</p><div class="scroll grid4">${Object.entries(PETS).map(([id, a]) => (p.pets.includes(id) ? `<div class="card pet${p.pet === id ? ' done' : ''}"><canvas data-model="pet:${id}" width="150" height="130"></canvas><b>${a.name}</b>${button(p.pet === id ? 'Loopt met je mee' : 'Neem mee', 'dier', id, { cls: p.pet === id ? 'gold' : '' })}</div>` : `<div class="card pet off"><div class="unknown">?</div><b>Nog niet gevonden</b><small>${ZONES[a.from].dungeon.name}</small></div>`)).join('')}</div>`;
    const list = Object.keys(p.quests.active).sort((a, b) => !!Q.questDef(p, b).main - !!Q.questDef(p, a).main), main = Object.keys(QUESTS).filter((id) => QUESTS[id].main), next = main.find((id) => Q.questState(p, id) === 'open'), wait = main.find((id) => !p.quests.done.includes(id));
    return `${nav}<div class="scroll">${list.map((id) => { const q = Q.questDef(p, id), ready = Q.isReady(p, id); return `<div class="quest${q.main ? ' main' : ''}"><h3>${esc(q.name)} <small>level ${q.level}${q.bounty ? ', premie' : q.main ? ', hoofdverhaal' : `, van ${NPCS[q.giver].name}`}</small></h3><p>${esc(q.text)}</p>${this.goalsOf(id)}${ready ? `<p class="ok">Klaar! Haal je beloning bij ${q.bounty ? 'het prikbord' : NPCS[q.giver].name}.</p>` : ''}${this.reward(q)}<div class="row">${button(p.quests.track === id ? 'Wordt gevolgd' : 'Volgen', 'volg', id, { cls: p.quests.track === id ? 'gold' : '' })}${q.main ? '' : button('Opgeven', 'stop', id, { cls: 'bad' })}</div></div>`; }).join('') || '<p class="dim">Je hebt nu geen opdrachten. Mensen met een uitroepteken boven hun hoofd hebben er een voor je.</p>'}
      ${!list.some((id) => Q.questDef(p, id).main) && wait ? `<p class="gold">${next ? `${NPCS[QUESTS[next].giver].name} heeft een nieuwe opdracht voor je.` : `Het verhaal gaat verder vanaf level ${Math.max(1, QUESTS[wait].level - 4)}.`}</p>` : ''}<p class="dim">${p.quests.done.length} opdrachten en ${p.quests.bounties} premies voltooid.</p></div>`;
  }
  sheet(z) { const { day, text } = PAGES[z]; return `<div class="sheet"><h3>${day}</h3>${text.map((t) => `<p>${t}</p>`).join('')}<small>Gevonden in: ${ZONES[z].dungeon.name}</small></div>`; }
  briefje() { const { p } = this.g, [title, ...text] = NOTES[this.data]; return `<div class="sheet geeltje"><h3>${esc(title)}</h3>${text.map((t) => `<p>${esc(t)}</p>`).join('')}<small>Briefje van de Maker</small></div><div class="row">${button('Verder', 'sluit', '', { cls: 'gold' })}<span class="dim">Briefje ${p.briefjes.length} van ${NOTES.length}.</span></div>`; }
  blad() { const { p } = this.g; return `${this.sheet(this.data)}<div class="row">${button('Verder', 'sluit', '', { cls: 'gold' })}<span class="dim">Bladzijde ${p.pages.length} van ${STORY.length}. Je leest hem terug in je logboek (J).</span></div>`; }
  beasts() {
    const { p } = this.g, sel = this.sel, def = sel && (MOBS[sel] || BOSSES[sel]), drops = DROPS[sel] || (TROPHY[sel] ? [TROPHY[sel]] : []);
    const ai = (d) => { const a = d.ai || {}, out = []; if (a.fly) out.push('vliegt'); if (a.shot || d.range > 6) out.push('valt van ver aan'); if (a.pack) out.push('jaagt in een groep'); if (a.charge) out.push('stormt op je af'); if (a.leap) out.push('springt'); if (a.shield) out.push('blokt van voren'); if (a.explode) out.push('blaast zichzelf op'); if (a.burrow) out.push('graaft zich in'); if (a.blink) out.push('verplaatst zich in een flits'); if (a.heal) out.push('geneest anderen'); if (a.summon) out.push('roept hulp'); if (a.split) out.push('splitst zich'); if (a.dodge) out.push('ontwijkt'); if (a.leech) out.push('drinkt bloed'); const h = { poison: 'vergiftigt', burn: 'steekt je in brand', slow: 'vertraagt je' }[a.hit || d.hit]; if (h) out.push(h); return out.join(', ') || 'vecht van dichtbij'; };
    const homes = (id) => WORLD.filter((z) => ZONES[z].mobs[id] || ZONES[z].night?.[id] || ZONES[z].dungeon.mobs[id] || ZONES[z].dungeon.boss === id).map((z) => ZONES[z].name).join(', ') || 'Overal op het eiland';
    const cell = (id) => { const d = MOBS[id] || BOSSES[id], known = p.kills[id] || p.seen[id]; return known ? `<button class="beast${BOSSES[id] ? ' boss' : ''}${sel === id ? ' sel' : ''}" data-do="beest" data-arg="${id}"><b>${d.name}</b><small>${fmt(p.kills[id] || 0)} verslagen</small></button>` : '<div class="beast off"><b>???</b><small>nog niet verslagen</small></div>'; };
    return `<div class="cols beasts"><div class="scroll">${reached(p).map((z) => `<h3>${ZONES[z].name}</h3><div class="grid3">${[...new Set([...Object.keys(ZONES[z].mobs), ...(landOf(z) === HOME ? [] : Object.keys(ZONES[z].night || {})), ZONES[z].dungeon.boss])].map(cell).join('')}</div>`).join('')}</div><section>${def ? `<canvas data-model="mob:${sel}" width="300" height="300"></canvas><h3>${def.name}</h3><p>Woont in: ${homes(sel)}</p><p>Let op: ${ai(def)}.</p><p>${fmt(p.kills[sel] || 0)} keer verslagen.</p>${drops.length ? `<p>Laat vallen:</p><div class="bag wide">${drops.map((k) => (p.found[k] ? spoilSlot(p, k, { n: p.spoils[k] || 0 }) : '<div class="slot empty" data-tip="Nog niet gevonden">?</div>')).join('')}</div>` : ''}${def.line ? `<p class="unique">"${def.line}"</p>` : ''}` : '<p class="dim">Kies een vijand die je al eens verslagen hebt.</p>'}</section></div>`;
  }

  /** Alle soorten buit; wat je nog niet hebt, is een schim. */
  lootBook() {
    const { p } = this.g, group = (z) => Object.keys(SPOILS).filter((id) => (z === 'schat' ? SPOILS[id].value : SPOILS[id].zone === z));
    const card = (id) => { const s = SPOILS[id], n = p.found[id]; return n ? `<div class="card fish loot done" data-spoil="${id}"><img src="${spoilIcon(id)}" alt=""><b style="color:${RARITIES[s.rare].color}">${s.name}</b><small>${n} gevonden, ${fmt(R.cash(p, spoilValue(id)))} goud</small></div>` : `<div class="card fish loot off"><img src="${spoilIcon(id)}" alt=""><b>???</b><small>${RARITIES[s.rare].name.toLowerCase()}${s.trophy ? ', van een reus of baas' : ''}</small></div>`; };
    return `<div class="scroll">${[...reached(p).map((z) => [z, ZONES[z].name]), ['schat', 'Schatten uit kisten']].map(([z, n]) => `<h3>${n}</h3><div class="grid4">${group(z).map(card).join('')}</div>`).join('')}</div>`;
  }
  fishBook() {
    const { p } = this.g, where = [...STORY.map((z) => (z === 'vulkaan' ? ['lava', `${ZONES[z].name}, in de lava`] : [z, ZONES[z].name])), ['zee', 'De zee'], ...(reached(p).includes('wolk') ? [['wolken', 'Boven de wolken']] : []), ...(reached(p).includes('diep') ? [['diepzee', 'Boven het Verdronken Rijk']] : []), ...(reached(p).includes('einde') ? [['inkt', 'In de inkt']] : [])], legend = Object.keys(FISH).filter((k) => FISH[k].rare === 3);
    const card = (id) => { const f = FISH[id], b = p.fishBook[id]; return b ? `<div class="card fish done"><img src="${fishIcon(id)}" alt=""><b style="color:${RARE[f.rare][1]}">${f.name}</b><small>${b.n} gevangen, grootste ${b.best} cm</small></div>` : `<div class="card fish off"><img src="${fishIcon(id)}" alt=""><b>???</b><small>${RARE[f.rare][0].toLowerCase()}${f.night ? ', alleen in het donker' : ''}</small></div>`; };
    return `${p.rod ? '' : '<p class="gold">Visser Teun, op de steiger ten noordwesten van het dorp, leert je vissen.</p>'}<div class="scroll">${where.map(([z, n]) => `<h3>${n}</h3><div class="grid4">${Object.keys(FISH).filter((k) => FISH[k].in[0] === z && FISH[k].rare < 3).map(card).join('')}</div>`).join('')}<h3>Uit de verhalen</h3><div class="grid4">${legend.map(card).join('')}</div></div>`;
  }

  // ---------- Kaart ----------
  kaart() {
    const { p, world } = this.g;
    if (this.g.dungeon) return this.floors();
    return `<div class="mapwrap"><canvas id="bigmap"></canvas><div class="scroll legend"><h3>${world.main ? 'Gebieden' : 'Dit eiland'}</h3>${world.land.zones.map((z) => { const d = ZONES[z], ok = p.bosses.includes(z), hard = p.level < d.levels[0] - 1; return `<p><b style="color:${z === 'vulkaan' ? '#ff9a7a' : z === 'schaduw' ? '#b89aff' : z === 'moeras' ? '#b8c070' : z === 'bos' ? '#7ac06a' : d.map}">${d.name}</b> <small class="${hard ? 'bad' : ''}">level ${d.levels[0]} tot ${d.levels[1]}</small><br><small>${d.dungeon.name}: ${ok ? `<span class="ok">baas verslagen</span>${p.hard[z]?.best ? `, <span style="color:${HARD[p.hard[z].best].color}">${HARD[p.hard[z].best].name}</span>` : ''}` : `${BOSSES[d.dungeon.boss].name}, level ${d.dungeon.bossLevel}`}</small></p>`; }).join('')}<p class="dim">Klik op de kaart om een vlag te zetten. Die zie je op je kompas.</p>${p.flag ? button('Vlag weghalen', 'vlagWeg') : ''}</div></div>`;
  }
  /** In een kerker: de verdiepingen, en wat er nog te doen is. */
  floors() {
    const { g } = this, { dungeon: D, storeys, me } = g, here = D.storey(me.x, me.z), { map: m } = D, state = knowledge(D, (D.seen ||= new Set())), rooms = m.rooms.filter((r) => r.type !== 'geheim' || r.found), chests = D.interact.filter((o) => o.kind === 'chest' && !o.hidden && !o.big && D.seen.has(D.roomAt(o.x, o.z)?.id));
    const list = Array.from({ length: m.floors }, (_, f) => { const { name } = D.look(f), known = storeys.has(f) || f === here; return `<p><b class="${f === here ? 'gold' : known ? '' : 'dim'}">${f + 1}. ${known ? esc((!g.abyss && name) || 'Verdieping') : '???'}</b>${f === here ? '<br><small>Hier ben je nu</small>' : ''}</p>`; });
    return `<div class="mapwrap"><canvas id="bigmap" style="cursor:default"></canvas><div class="scroll legend"><h3>Verdiepingen</h3><p class="dim">${m.up ? 'Hier klim je omhoog naar de baas.' : 'Hier daal je af naar de baas.'}</p>${list.join('')}<h3>Jouw tocht</h3><p>Kamers gezien: ${rooms.filter((r) => state[r.id] === 2).length} van ${rooms.length}</p><p>Kisten open: ${chests.filter((o) => o.used).length} van ${chests.length} die je zag</p><p>${D.done ? '<span class="ok">De baas is verslagen</span>' : D.opened ? 'Het hek naar de baas is open' : g.key ? '<span class="ok">Je hebt de sleutel van het hek</span>' : 'Een van de vijanden heeft de sleutel van het hek'}</p><p class="dim">Hoe lichter de vloer, hoe hoger ze ligt. Strepen zijn trappen.</p></div></div>`;
  }
  drawMap() {
    const c = document.getElementById('bigmap'), { g } = this, { p } = g, { land } = g.world, HALF = land.size / 2, css = Math.min(innerHeight - 150, innerWidth - 420, 860), k = Math.min(devicePixelRatio || 1, 2), W = Math.round(css * k), x = c.getContext('2d'), s = W / land.size;
    c.style.width = c.style.height = `${css}px`;
    if (g.dungeon) { this.spots = []; return drawDungeon(c, g, W); }
    c.width = c.height = W;
    x.imageSmoothingEnabled = false;
    x.drawImage(mapOf(g.world), 0, 0, W, W);
    // Onbekend gebied blijft in schaduw
    const n = fogSize(land), q = W / n, step = land.size / n;
    x.fillStyle = '#120e1a';
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (!known(p, (i + 0.5) * step - HALF, (j + 0.5) * step - HALF, land)) { x.globalAlpha = 0.5; x.fillRect(Math.floor(i * q), Math.floor(j * q), Math.ceil(q), Math.ceil(q)); }
    x.globalAlpha = 1;
    const at = (o) => [(o.x + HALF) * s, (o.z + HALF) * s], u = clamp(W / 760, 0.7, 1.7);
    this.spots = places(g).filter((o) => o.always || known(p, o.x, o.z, land));
    for (const o of this.spots) if (o.icon !== 'punt') icon(x, o.icon, ...at(o), o.size * u, o.color);
    if (g.world.main) for (const z of STORY) { const o = z === 'weide' ? { x: 0, z: 62 } : OUTPOSTS[z], [a, b] = at({ x: o.x * 1.32, z: o.z * 1.32 }); label(x, ZONES[z].name, a, b, 25 * u, '#ffffff'); label(x, `${ZONES[z].levels[0]} tot ${ZONES[z].levels[1]}`, a, b + 18 * u, 18 * u, p.level < ZONES[z].levels[0] - 1 ? '#ff8a7a' : '#d8e8c8'); }
    for (const o of goals(g).reverse()) icon(x, o.icon || 'ruit', ...at(o), 11 * u, o.color);
    pointer(x, ...at(g.me), g.me.yaw, u);
  }
  mapAt(e) { const r = e.target.getBoundingClientRect(), { size } = this.g.world.land; return { x: ((e.clientX - r.left) / r.width - 0.5) * size, z: ((e.clientY - r.top) / r.height - 0.5) * size, m: size / r.width }; }
  mapTip(e) {
    if (this.g.dungeon) return '';
    const q = this.mapAt(e), o = (this.spots || []).map((s) => [Math.hypot(s.x - q.x, s.z - q.z) / q.m, s]).filter(([d]) => d < 16).sort((a, b) => a[0] - b[0])[0];
    return o ? `<h4>${esc(o[1].name)}</h4>${o[1].info ? `<small>${esc(o[1].info)}</small>` : ''}` : '';
  }
  flag(e) { if (this.g.dungeon) return; const q = this.mapAt(e), { p } = this.g; p.flag = p.flag && landOf(p.flag.land) === this.g.world.land.id && Math.hypot(p.flag.x - q.x, p.flag.z - q.z) < 14 ? null : { x: Math.round(q.x), z: Math.round(q.z), land: this.g.world.land.id }; this.g.audio?.play('click'); this.render(); }

  // ---------- Zeekaart ----------
  zeekaart() {
    const { p, world } = this.g, here = world.land.id, dark = ISLES.filter((i) => !canSail(p, i.id));
    const trip = (id) => {
      const o = ISLE[id], z = ZONES[id], low = o && p.level < z.levels[0] - 1;
      return `<div class="card trip${id === here ? ' done' : ''}"><b>${LANDS[id].name}</b>${o ? `<small class="${low ? 'bad' : 'ok'}">level ${z.levels[0]} tot ${z.dungeon.bossLevel}</small>` : ''}<p>${o ? o.chart.text : 'Je eigen dorp, je huis, en een put zonder bodem.'}</p>${o ? `<small>${low ? `Jij bent level ${p.level}. Bijna alles daar kan je met één klap doden. Kijken mag.` : o.chart.warn}</small>` : ''}${id === here ? '<small class="ok">Je bent hier</small>' : button(o ? `Vaar naar ${o.name}` : 'Vaar naar huis', 'vaar', id, { cls: low ? '' : 'gold' })}</div>`;
    };
    return `<div class="mapwrap"><canvas id="seamap"></canvas><div class="scroll legend">${[HOME, ...ISLES.map((i) => i.id)].filter((id) => canSail(p, id)).map(trip).join('')}<p class="dim">${dark.length ? `Steek het vuur op ${ISLES[ISLES.indexOf(dark[0]) - 1].name} aan, dan trekt de mist voor het volgende eiland op.` : 'Verderop ligt nog dichte mist. Mare zoekt een weg erdoorheen.'}</p></div></div>`;
  }

  // ---------- Menu ----------
  optText(k, v) { v = Number(v); return k === 'fov' ? `${v} graden` : k === 'sens' ? num(v) : `${Math.round(v * 100)}%`; }
  menu() {
    const o = this.on.options, range = (k, name, a, b, step) => `<label><span>${name}</span><input type="range" data-opt="${k}" min="${a}" max="${b}" step="${step}" value="${o[k]}"><output>${this.optText(k, o[k])}</output></label>`;
    return `<div class="cols"><section><div class="row">${button('Verder spelen', 'sluit', '', { cls: 'gold big' })}${button('Volledig scherm', 'schermvullend', '', { cls: 'big' })}</div><h3>Instellingen</h3><div class="opts">${range('sens', 'Muisgevoeligheid', 0.2, 3, 0.1)}${range('volume', 'Geluid', 0, 1, 0.05)}${range('music', 'Muziek', 0, 1, 0.05)}${range('fov', 'Kijkhoek', 60, 100, 1)}${range('shake', 'Schudden van het beeld', 0, 1, 0.1)}
      <label><span>Graphics</span><span class="seg">${[['auto', 'Automatisch'], ...Object.entries(QUALITY).map(([k, q]) => [k, q.name])].map(([k, n]) => `<button class="${o.quality === k ? 'on' : ''}" data-do="kwaliteit" data-arg="${k}">${n}</button>`).join('')}</span></label>
      <label><span>Schadegetallen</span><span class="seg"><button class="${o.numbers ? 'on' : ''}" data-do="getallen">${o.numbers ? 'Aan' : 'Uit'}</button></span></label></div>
      <div class="row">${button('Reservekopie maken', 'kopie')}${button('Bewaren en stoppen', 'stoppen', '', { cls: 'bad' })}</div><p class="dim">Je spel wordt vanzelf bewaard, maar alleen in deze browser. Een reservekopie komt als bestand bij je downloads. Je laadt die in op het startscherm, ook op een andere computer. ${this.g.p.copied ? `De laatste is ${copyAge(this.g.p)}.` : 'Je hebt er nog geen.'}<br>Versie ${__VERSION__}. ${this.on.report()}</p></section>
      <section><h3>Toetsen</h3><ul class="keys">${KEYS.map(([k, t]) => `<li><kbd>${k}</kbd><span>${t}</span></li>`).join('')}</ul></section></div>`;
  }

  // ---------- Praten ----------
  praat() {
    const { g } = this, { p } = g, id = this.data, n = NPCS[id], list = Q.questsOf(p, id), serve = DOES[n.does];
    const who = `<section class="who"><canvas data-model="npc:${id}" width="210" height="300"></canvas></section>`;
    let html = '';
    if (this.view === 'begin') {
      const quests = list.map(({ id: q, q: d, state }) => `<button class="line ${state}" data-do="opdracht" data-arg="${q}"><i>${state === 'ready' ? '?' : state === 'open' ? '!' : '...'}</i><span>${esc(d.name)}<small>${state === 'ready' ? 'Klaar, haal je beloning' : state === 'open' ? `Nieuwe opdracht, level ${d.level}${d.main ? ', hoofdverhaal' : ''}` : 'Mee bezig'}</small></span></button>`).join('');
      html = `<p class="say">"${esc(this.line)}"</p>${quests}${n.does === 'shop' && trade.loose(p).length ? `<button class="line serve" data-do="alleBuit"><i>&gt;</i><span>Verkoop al mijn buit<small>${fmt(trade.worth(p, trade.loose(p)))} goud, trofeeën hou je</small></span></button>` : ''}${serve ? `<button class="line serve" data-do="${SCREENS.includes(serve[1]) ? 'open' : 'zicht'}" data-arg="${serve[1]}"><i>&gt;</i><span>${serve[0]}</span></button>` : ''}<button class="line" data-do="sluit"><i>x</i><span>Tot ziens</span></button>`;
    } else if (this.view === 'opdracht') {
      const q = Q.questDef(p, this.sel), state = Q.questState(p, this.sel);
      html = `<h3>${esc(q.name)} <small>level ${q.level}</small></h3><p class="say">"${esc(q.text)}"</p>${this.goalsOf(this.sel)}<h3>Beloning</h3>${this.reward(q)}<div class="row">${state === 'open' ? button('Aannemen', 'neem', this.sel, { cls: 'gold big' }) : state === 'ready' ? button('Beloning ophalen', 'lever', this.sel, { cls: 'gold big' }) : ''}${button('Terug', 'zicht', 'begin')}</div>${p.level < q.level - 1 && state === 'open' ? '<p class="bad">Dit is nog zwaar voor je level. Je kunt de opdracht wel alvast aannemen.</p>' : ''}`;
    } else if (this.view === 'klaar') {
      const { q, r } = this.did, more = list.find((x) => x.state === 'open');
      if (r.item) this.items.set(r.item.id, r.item);
      html = `<h3>${esc(q.name)}</h3><p class="say">"${esc(q.done || 'Goed gedaan!')}"</p>${this.reward(q)}${r.item ? `<div class="got">${slot(r.item)}<span style="color:${itemColor(r.item)}">${esc(r.item.name)}</span></div>` : ''}<div class="row">${more ? button(`Volgende: ${esc(more.q.name)}`, 'opdracht', more.id, { cls: 'gold' }) : ''}${button('Terug', 'zicht', 'begin')}</div>`;
    } else return `<div class="service">${button('Terug', 'zicht', 'begin')}${this[`d_${this.view}`]()}</div>`;
    return `<div class="talk">${who}<section>${html}</section></div>`;
  }

  // ---------- Het dorp dat meegroeit ----------
  /** Bij een bouwplaats staat dat bouwwerk vooraan, bij Alva gewoon de hele lijst. */
  dorp() {
    const { p } = this.g, n = V.count(p), next = RANKS[V.rank(p) + 1], tax = V.taxPerDay(p), first = PROJECTS[this.data] ? this.data : null, at = (id) => (id === first ? -1 : V.built(p, id) ? 1 : 0);
    const card = (id) => {
      const q = PROJECTS[id], k = V.parts(p, id), done = k >= PARTS, miss = V.missing(p, id), price = V.partPrice(id);
      return `<div class="card room lot${done ? ' done' : miss ? ' off' : ''}${id === first ? ' sel' : ''}"><img src="${projectIcon(id)}" alt=""><div><b style="color:${q.color}">${q.name}</b><span class="pipsrow">${Array.from({ length: PARTS }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</span><small>${q.text}</small><small class="gives">${q.gives}.</small></div>${done ? '<small class="ok">Staat in het dorp</small>' : miss ? `<small class="bad">Maak eerst nog ${miss} ${miss > 1 ? 'andere bouwwerken' : 'ander bouwwerk'} af</small>` : button(`${k ? `Betaal deel ${k + 1} van ${PARTS}` : 'Begin met bouwen'} ${cost(price, 0, p)}`, 'bouw', id, { cls: 'gold', off: p.gold < price })}</div>`;
    };
    return `<div class="town"><section><h3>Duisterdal is ${V.rankTitle(p)}</h3>${meter(n, V.IDS.length)}<small>${next ? `Nog ${next.at - n} ${next.at - n > 1 ? 'bouwwerken' : 'bouwwerk'} en het is ${V.rankTitle(p, 1)}.` : 'Groter wordt het niet. Mooier ook niet.'}</small></section><section><h3>${n ? `${fmt(tax)} goud belasting per dag` : 'Nog geen belasting'}</h3><small>${n ? `In de kas naast het dorpshuis zit nu ${fmt(V.taxNow(p))} goud. Een dag duurt ${DAY / 60} minuten, en na twee dagen is de kas vol.` : 'Elk bouwwerk brengt belasting op. Die haal je op uit de kas naast het dorpshuis.'}</small></section></div>
      <div class="scroll grid3 rooms">${[...V.IDS].sort((a, b) => at(a) - at(b)).map(card).join('')}</div>`;
  }
  d_zegen() {
    const { p } = this.g, on = p.bless;
    return `<h3>Een zegen vragen</h3><p>Broeder Anselm vraagt er niets voor. Een zegen werkt een dag lang, dat is ${DAY / 60} minuten, en je kunt er één tegelijk hebben.</p>${on ? `<p class="ok">${on.name}: nog ${Math.ceil((on.until - p.time) / 60)} minuten.</p>` : ''}<div class="grid3">${Object.entries(BLESSINGS).map(([id, b]) => `<div class="card${on?.id === id ? ' done' : ''}"><b style="color:${b.color}">${b.name}</b><small>${b.text}</small>${button(on?.id === id ? 'Opnieuw vragen' : 'Vraag deze zegen', 'zegen', id, { cls: 'gold' })}</div>`).join('')}</div>`;
  }
  d_raadsel() {
    const { p } = this.g, was = this.did?.quiz, r = V.quizReward(p.level);
    if (was) return was.ok ? `<h3>Goed geraden!</h3><p class="say">"${pick(['Zie je wel. Lezen helpt.', 'Heel goed. Ik zet je naam op het bord.', 'Dat had zelfs Dirk niet geweten. Nou ja, Dirk weet niets.'])}"</p><div class="reward"><b>+${fmt(was.xp)} XP</b>${ess(was.essence)}</div>` : `<h3>Dat is het niet</h3><p class="say">"Het goede antwoord was: ${was.right.charAt(0).toLowerCase()}${was.right.slice(1)}. Morgen heb ik een nieuw raadsel voor je."</p>`;
    if (!V.quizReady(p)) return `<h3>Tot morgen</h3><p class="say">"Eén raadsel per dag. Anders gaat het te hard."</p><p class="dim">Over ${Math.ceil((p.village.quiz - p.time) / 60)} minuten heeft Juf Roza een nieuw raadsel.</p>`;
    const { q, answers } = V.question(p);
    return `<h3>Het raadsel van vandaag</h3><p class="say">"${q}"</p>${answers.map((x) => `<button class="line" data-do="raad" data-arg="${esc(x)}"><i>?</i><span>${x}</span></button>`).join('')}<p class="dim">Je mag één keer raden. Het goede antwoord levert ${fmt(Math.round(r.xp * R.xpWorth(p.level)))} XP en ${r.essence} essentie op.</p>`;
  }

  // ---------- Huurlingen ----------
  huurling() { return this.g.p.hire ? this.d_huur() : '<p class="dim">Je hebt geen huurling bij je.</p>'; }
  /** Contract, gear en verhalen. In het dorp via het gesprek, onderweg met V. */
  d_huur() {
    const { p } = this.g, id = this.data, M = MERCS[id], s = team.mercStats(p, id), rank = team.bondRank(p, id), k = team.known(p, id), next = BONDS[rank + 1], best = team.spare(p, id);
    const nav = this.tabs([['contract', 'Contract'], ['gear', `Gear${best.length ? ` (${best.length} beter)` : ''}`], ['verhaal', `Verhalen (${rank}/3)`]], 'contract'), t = this.tab[this.name + this.data];
    const side = `<section class="who merc"><canvas data-model="npc:${id}" width="210" height="300"></canvas><dl class="mini"><dt>Level</dt><dd>${p.level}</dd><dt>Schade per seconde</dt><dd>${fmt(s.dps)}</dd><dt>Leven</dt><dd>${fmt(s.maxHp)}</dd><dt>Pantser</dt><dd>${fmt(s.armor)}</dd></dl><b class="gold">${BONDS[rank].name}</b>${next ? meter(k.bond - BONDS[rank].at, next.at - BONDS[rank].at) : '<small class="dim">Beter dan dit wordt het niet.</small>'}</section>`;
    return `<div class="talk">${side}<section>${nav}${this[`merc_${t}`](id, M, { s, rank, k, next, best })}</section></div>`;
  }
  merc_contract(id, M) {
    const { p } = this.g, on = p.hire?.id === id, other = p.hire && !on ? MERCS[p.hire.id] : null, min = HIRE_DAY / 60;
    const deal = (days, name, text) => { const price = team.hirePrice(p, id, days), room = team.roomFor(p, id, days); return `<div class="ware"><span>${name}<small>${text}</small></span>${room ? button(cost(price, 0, p), 'huur', `${id}:${days}`, { cls: 'gold', off: p.gold < price }) : '<small class="ok">Verder vooruit betalen kan niet</small>'}</div>`; };
    return `<p>${M.does}</p>${on ? `<p class="say">${M.short} loopt met je mee. Nog ${p.hire.left > 0 ? `${team.clock(p.hire.left)} minuten` : 'tot je de kerker uit bent'}.</p>` : ''}
      <h3>${on ? 'Langer laten blijven' : 'Inhuren'}</h3><div class="grid2">${deal(1, on ? 'Een dag erbij' : 'Een dag', `${min} minuten onderweg`)}${deal(3, on ? 'Drie dagen erbij' : 'Drie dagen', `${min * 3} minuten, 13% goedkoper`)}</div>
      <p class="dim">In het dorp en in de kampen staat de tijd stil. Als de tijd om is, gaat ${M.short} naar huis. Langer blijven gebeurt nooit vanzelf.${other ? '' : ` In een kerker blijft ${M.short} altijd tot je buiten bent.`}</p>
      ${other ? `<p class="bad">Je bent nu op pad met ${other.short}. Huur je ${M.short} in, dan gaat ${other.short} naar huis en ben je de rest van die tijd kwijt.</p>` : ''}
      ${on ? `<h3>Wat moet ${M.short} doen?</h3><div class="row">${button('Overal meevechten', 'houding', 'vrij', { cls: p.hire.close ? '' : 'gold' })}${button('Dicht bij mij blijven', 'houding', 'dicht', { cls: p.hire.close ? 'gold' : '' })}${button('Naar huis sturen', 'naarhuis', '', { tip: 'Je krijgt geen goud terug.' })}</div>` : ''}`;
  }
  merc_gear(id, M, { k, best }) {
    const { p } = this.g, list = p.bag.filter((i) => team.canWear(id, i)), of = (s) => (k.gear[s] ? slot(k.gear[s], { do: 'mercUit', arg: s }) : `<div class="slot empty" data-tip="${SLOTS[s].name}: eigen spullen"><small>${s === 'gloves' ? 'Handen' : SLOTS[s].name}</small></div>`);
    return `<h3>${M.short} draagt</h3><div class="bag wide">${WEARS.map(of).join('')}</div>
      <div class="row">${button(best.length ? `Geef het beste uit je tas (${best.length})` : list.some((i) => team.betterFor(p, id, i)) ? 'De rest kun je zelf ook gebruiken' : 'Niets beters in je tas', 'mercBest', '', { cls: 'gold', off: !best.length, tip: 'Alleen wat beter is dan wat hij draagt, en wat je zelf niet nodig hebt. Wat op slot staat, blijft in je tas.' })}</div>
      <h3>In je tas <small>klik om te geven</small></h3><div class="bag wide">${list.map((i) => slot(i, { do: 'mercAan', p, up: team.betterFor(p, id, i) })).join('')}</div>${list.length ? '' : `<p class="dim">Je hebt niets bij je dat ${M.short} kan dragen.</p>`}
      <p class="dim">Alles wat je geeft, blijft van jou. Klik erop om het terug te nemen, ook als ${M.short} niet met je meeloopt.</p>`;
  }
  merc_verhaal(id, M, { rank, k }) {
    return `<p>Hoe meer vijanden jullie samen verslaan, hoe beter jullie elkaar kennen. ${M.short} wordt dan sterker en vraagt minder goud.</p>${M.story.map((text, n) => (rank > n ? `<div class="sheet"><h3>${BONDS[n + 1].name}</h3>${text.map((x) => `<p>"${esc(x)}"</p>`).join('')}</div>` : `<div class="sheet dicht"><p>${BONDS[n + 1].name}: nog ${fmt(BONDS[n + 1].at - k.bond)} vijanden samen verslaan${n === 2 ? ', en dan krijg je een cadeau' : ''}.</p></div>`)).join('')}`;
  }

  // ---------- Diensten ----------
  d_kopen() {
    const { g } = this, { p } = g, nav = this.tabs([['koop', 'Kopen'], ['waren', 'Bijzondere waren'], ['verkoop', 'Verkopen'], ['terug', `Terugkopen (${g.sold.length})`]], 'koop'), t = this.tab[this.name + this.data], pr = R.potionPrice(p.level);
    if (t === 'waren') return nav + this.wares();
    if (t === 'verkoop') return nav + this.selling();
    if (t === 'terug') return `${nav}<div class="bag wide">${g.sold.map((i) => (i.spoil ? spoilSlot(p, i.spoil, { do: 'buitTerug', arg: i.id, n: i.n }) : slot(i, { do: 'terug' }))).join('') || '<p class="dim">Je hebt niets verkocht.</p>'}</div>`;
    const stock = town.shopStock(g, this.data);
    for (const i of stock) this.items.set(i.id, i);
    const potion = (k, n) => `<div class="ware"><img src="${thingIcon(k)}" alt=""><span>${n}<small>je hebt er ${p.potions[k]}</small></span>${button(`1 stuk ${cost(pr, 0, p)}`, 'drank', `${k}:1`)}${button(`5 stuks ${cost(pr * 5, 0, p)}`, 'drank', `${k}:5`)}</div>`;
    return `${nav}<div class="grid2">${potion('hp', 'Levensdrank')}${potion('mana', 'Manadrank')}</div><div class="shop">${stock.map((i) => `<div>${slot(i, { do: 'koop', p })}<span style="color:${itemColor(i)}">${esc(i.name)}</span>${button(cost(R.buyPrice(i), 0, p), 'koop', i.id, { off: p.gold < R.buyPrice(i) })}</div>`).join('') || '<p class="dim">Uitverkocht. Kom later terug.</p>'}</div><p class="dim">De voorraad verandert na een tijdje. Een groen pijltje betekent: beter dan wat je draagt. Is het pijltje oranje, dan heb je het level nog niet.</p>`;
  }
  /** Verkopen: buit en gear, elk met een knop voor alles tegelijk. */
  selling() {
    const { p } = this.g, list = trade.spoilsOf(p), sum = trade.worth(p, trade.loose(p)), low = town.junk(p), high = town.junk(p, 'episch'), total = (l) => l.reduce((s, i) => s + R.cash(p, R.sellPrice(i)), 0);
    return `<h3>Buit <small>klik verkoopt alles van die soort, shift en klik één stuk</small></h3><div class="bag wide">${list.map((id) => spoilSlot(p, id, { do: 'buit' })).join('') || '<p class="dim">Je hebt geen buit bij je. Vijanden en schatkisten laten die vallen.</p>'}</div>
      ${list.length ? `<div class="row">${button(`Alle buit verkopen ${coin(sum)}`, 'alleBuit', '', { cls: 'gold', off: !sum, tip: 'Trofeeën van reuzen en bazen en wat je op slot zet (rechtsklik) blijven in je tas.' })}</div>` : ''}
      <h3>Gear</h3><div class="bag wide">${p.bag.map((i) => slot(i, { do: 'verkoop', p })).join('') || '<p class="dim">Je tas is leeg.</p>'}</div>
      <div class="row">${button(`Rommel verkopen (${low.length}) ${low.length ? coin(total(low)) : ''}`, 'verkoopRommel', 'ongewoon', { off: !low.length, tip: 'Gewone en ongewone gear die niet beter is dan wat je draagt.' })}${button(`Ook zeldzaam en episch (${high.length}) ${high.length ? coin(total(high)) : ''}`, 'verkoopRommel', 'episch', { off: high.length === low.length, tip: 'Alles tot en met episch dat niet beter is dan wat je draagt. Setdelen, unieke voorwerpen en wat op slot staat, hou je.' })}</div>`;
  }
  /** Dure topstukken en handige dingen voor wie goud over heeft. */
  wares() {
    const { p } = this.g, top = trade.wares(this.g, this.data), left = Math.ceil((p.wares[this.data].until - p.time) / 60), bag = trade.bagPrice(p), el = trade.elixirPrice(p), fp = trade.featherPrice(p.level), ep = trade.essencePrice(p.level);
    for (const i of top) this.items.set(i.id, i);
    const ware = (img, name, text, price, act, arg = '', off = '') => `<div class="ware"><img src="${img}" alt=""><span>${name}<small>${text}</small></span>${off ? `<small class="ok">${off}</small>` : button(cost(price, 0, p), act, arg, { off: p.gold < price })}</div>`;
    return `<h3>Topstukken <small>over ${left} ${left > 1 ? 'minuten' : 'minuut'} liggen er andere</small></h3><div class="shop">${top.map((i) => `<div>${slot(i, { do: 'topstuk', p })}<span style="color:${itemColor(i)}">${esc(i.name)}</span>${button(cost(trade.warePrice(i), 0, p), 'topstuk', i.id, { off: p.gold < trade.warePrice(i) })}</div>`).join('') || '<p class="dim">Alles is verkocht. Morgen ligt er weer iets nieuws.</p>'}</div>
      <h3>Handig</h3><div class="grid2">${ware(thingIcon('tas'), 'Grotere tas', `${BAG_STEP} vakjes erbij, nu heb je er ${R.bagSize(p)}`, bag, 'groteTas', '', bag ? '' : 'Groter kan niet')}${ware(thingIcon('veer'), 'Feniksveer', `Je staat meteen weer op als je sterft, zonder goud te verliezen. Je hebt er ${p.feathers} van de ${FEATHER_MAX}.`, fp, 'veer', '', p.feathers >= FEATHER_MAX ? 'Je hebt er genoeg' : '')}${ware(thingIcon('essentie'), `${trade.ESSENCE_PACK} essentie`, 'Voor de smid en de betoveraar', ep, 'essentie')}${ware(thingIcon('kaart'), 'Schatkaart', p.hunt ? `Zoek eerst het rode kruis in ${ZONES[p.hunt.zone].name}. Het staat op je kaart (M).` : 'Zet een rood kruis op je kaart. Graaf daar een volle schatkist op, maar kijk uit voor bewakers.', mapPrice(p.level), 'schatkaart', '', p.hunt ? 'Gekocht' : '')}</div>
      <h3>Elixers <small>voor altijd sterker, elk volgend elixer kost wat meer</small></h3><div class="grid2">${Object.entries(ELIXIRS).map(([k, e]) => ware(elixirIcon(k), e.name, `+${ELIXIR_POINTS} ${STATS[k].name.toLowerCase()}${p.elixirs[k] ? `, al ${p.elixirs[k]} gedronken` : ''}`, el, 'elixer', k)).join('')}</div>`;
  }
  pickItems(act = 'kies') { const { p } = this.g, one = (i) => slot(i, { do: act, sel: this.sel === i.id, p }); return `<h3>Gedragen</h3><div class="bag wide">${Object.values(p.gear).filter(Boolean).map((i) => slot(i, { do: act, sel: this.sel === i.id })).join('')}</div><h3>In je tas</h3><div class="bag wide">${p.bag.map(one).join('') || '<p class="dim">Je tas is leeg.</p>'}</div>`; }
  d_smid() {
    const { g } = this, { p } = g, nav = this.tabs([['beter', 'Verbeteren'], ['maak', 'Van buit maken'], ['breek', 'Afbreken']], 'beter'), t = this.tab[this.name + this.data];
    if (t === 'maak') return nav + this.crafting();
    if (t === 'breek') { const a = town.junk(p, 'ongewoon'), b = town.junk(p, 'zeldzaam'); return `${nav}<p class="dim">Afgebroken gear geeft essentie. Daarmee kun je verbeteren en betoveren.</p><div class="bag wide">${p.bag.map((i) => slot(i, { do: 'breek', p })).join('') || '<p class="dim">Je tas is leeg.</p>'}</div><div class="row">${button(`Rommel afbreken (${a.length})`, 'rommel', 'ongewoon', { off: !a.length })}${button(`Ook zeldzaam (${b.length})`, 'rommel', 'zeldzaam', { off: !b.length })}</div>`; }
    const i = this.items.get(this.sel);
    let side = '<p class="dim">Kies iets om te verbeteren. Elke plus maakt het stuk 4% sterker, tot +10. Vanaf +4 heb je ook essentie nodig.</p>';
    if (i) {
      const c = R.upgradePrice(i, p), max = i.plus >= R.MAX_PLUS, a = R.itemStats(i), b = R.itemStats({ ...i, plus: i.plus + 1 }), names = { dmg: 'Schade', armor: 'Pantser', hp: 'Leven', mana: 'Mana', spell: 'Vaardigheden %', haste: 'Snelheid %', critdmg: 'Kritieke schade %', dmgPct: 'Schade %' };
      side = `<div class="got">${slot(i)}<h3 style="color:${itemColor(i)}">${esc(i.name)} +${i.plus}</h3></div>${max ? '<p class="gold">Beter dan dit wordt het niet.</p>' : `<dl class="mini">${Object.keys(a).map((k) => `<dt>${names[k]}</dt><dd>${num(a[k])} <span class="up">naar ${num(b[k])}</span></dd>`).join('')}</dl>${button(`Verbeter naar +${i.plus + 1} ${cost(c.gold, c.essence, p)}`, 'verbeter', i.id, { cls: 'gold big' })}`}`;
    }
    return `${nav}<div class="cols"><section class="scroll">${this.pickItems()}</section><section>${side}</section></div>`;
  }
  /** Gear die Bram van je buit maakt, per gebied. Je ziet vooraf precies wat je krijgt. */
  crafting() {
    const { p } = this.g, ids = trade.knownCrafts(p);
    const card = (id) => { const i = R.craftItem(p, id), can = trade.canCraft(p, id), price = R.craftPrice(id, p); this.items.set(i.id, i); return `<div class="card recipe${can ? ' done' : ''}">${slot(i, { do: 'kijk', p })}<div><b style="color:${itemColor(i)}">${esc(i.name)}</b><small>${RARITIES[i.rarity].name}${CRAFTS[id].set ? `, een deel dat je nog mist` : ''}${p.crafted[id] ? ', al eens gemaakt' : ''}</small><ul>${Object.entries(CRAFTS[id].need).map(([k, n]) => { const h = trade.have(p, k); return `<li class="${h >= n ? 'ok' : ''}" data-spoil="${k}"><img src="${spoilIcon(k)}" alt="">${SPOILS[k].name} ${Math.min(h, 99)}/${n}</li>`; }).join('')}</ul></div>${button(cost(price, 0, p), 'maak', id, { cls: can ? 'gold' : '', off: !can || p.gold < price })}</div>`; };
    return `<p class="dim">Breng Bram je buit en hij maakt er iets van. Ga met je muis over het plaatje om te zien wat je krijgt, en over de buit om te zien waar je die vindt.</p><div class="scroll">${WORLD.filter((z) => ids.some((id) => CRAFTS[id].zone === z)).reverse().map((z) => `<h3>${ZONES[z].name} <small>gear van level ${ZONES[z].levels[1] + 1}</small></h3><div class="grid2">${ids.filter((id) => CRAFTS[id].zone === z).map(card).join('')}</div>`).join('')}</div>`;
  }
  d_betover() {
    const { p } = this.g, i = this.items.get(this.sel);
    let side = '<p class="dim">Kies iets om te betoveren. Je krijgt er een willekeurige bonus bij. Opnieuw betoveren vervangt de oude.</p>';
    if (i) { const c = R.enchantPrice(i); side = `<div class="got">${slot(i)}<h3 style="color:${itemColor(i)}">${esc(i.name)}</h3></div>${i.ench ? `<p class="ench">Nu: +${num(i.ench.val)}${R.affixName(i.ench.key)}</p>` : '<p class="dim">Nog geen betovering.</p>'}${button(`${i.ench ? 'Opnieuw betoveren' : 'Betover'} ${cost(c.gold, c.essence, p)}`, 'betover', i.id, { cls: 'gold big' })}`; }
    return `<div class="cols"><section class="scroll">${this.pickItems()}</section><section>${side}</section></div>`;
  }
  d_herberg() {
    const { p } = this.g, pr = town.mealPrice(p.level);
    return `<h3>Eten</h3><p class="dim">Een maaltijd helpt een kwartier lang. Je kunt er één tegelijk hebben.${p.food ? ` Nu: ${p.food.name}, nog ${Math.ceil((p.food.until - p.time) / 60)} minuten.` : ''}</p><div class="grid2">${Object.entries(town.MEALS).map(([id, m]) => `<div class="ware"><span>${m.name}<small>${m.text(p.level)}</small></span>${button(cost(pr, 0, p), 'eet', id)}</div>`).join('')}</div>
      <h3>Slapen</h3><div class="row">${button('Slaap tot de ochtend', 'slaap', 0.29)}${button('Slaap tot de nacht', 'slaap', 0.82)}</div><p class="dim">Slapen is gratis en geneest je helemaal. ’s Nachts zijn er andere en meer vijanden.</p>`;
  }
  d_vissen() {
    const { p } = this.g, nav = this.tabs([['vis', 'Vis verkopen'], ['hengel', 'Hengels']], 'vis'), t = this.tab[this.name + this.data], list = kitchen.fishIn(p).sort((a, b) => FISH[b].price - FISH[a].price);
    if (!p.rod) return '<p class="dim">Help Teun eerst met zijn opdracht. Daarna krijg je je eerste hengel.</p>';
    if (t === 'hengel') return `${nav}<div class="grid3">${RODS.map((r, n) => (r ? `<div class="card"><img class="rod" src="${rodIcon(n)}" alt=""><b style="color:${r.color}">${r.name}</b><small>${r.text}</small>${p.rod === n ? '<small class="ok">Hier vis je mee</small>' : p.rod > n ? '<small class="dim">Je hebt een betere</small>' : p.level < r.level ? `<small class="bad">Vanaf level ${r.level}</small>` : button(cost(r.price, 0, p), 'hengel', n, { cls: 'gold' })}</div>` : '')).join('')}</div>`;
    return `${nav}${list.length ? `<div class="row">${button('Gewone en zeldzame vis verkopen', 'vangst', '', { cls: 'gold', off: !list.some((k) => FISH[k].rare < 2), tip: 'Epische en legendarische vissen blijven in je tas.' })}</div><div class="grid2">${list.map((id) => `<div class="ware fish"><img src="${fishIcon(id)}" alt=""><span style="color:${RARE[FISH[id].rare][1]}">${FISH[id].name}<small>je hebt er ${p.pantry[id]}, per stuk ${R.cash(p, FISH[id].price)} goud</small></span>${button('1', 'vis', `${id}:1`)}${p.pantry[id] > 1 ? button('Alles', 'vis', `${id}:999`) : ''}</div>`).join('')}</div>` : '<p class="dim">Je hebt geen vis bij je. Ga aan het water staan, kijk ernaar en druk op E. In elk gebied zwemmen andere vissen, en ook in de zee.</p>'}<p class="dim">Je kunt vis ook gebruiken om te koken.</p>`;
  }
  /** Kookvuur in het dorp en de kampen. */
  koken() {
    const { p } = this.g, name = (k) => (k === 'vis' ? 'Vis naar keuze' : (GOODS[k] || FISH[k]).name), known = (k) => k === 'vis' || GOODS[k] || p.fishBook[k];
    const need = ([k, n]) => { const h = kitchen.have(p, k); return `<li class="${h >= n ? 'ok' : ''}"><img class="${GOODS[k] ? '' : 'wide'}" src="${GOODS[k] ? thingIcon(k) : k === 'vis' ? thingIcon('vis') : fishIcon(k)}" alt="">${known(k) ? name(k) : 'Onbekende vis'} ${Math.min(h, 99)}/${n}</li>`; };
    const card = ([id, r]) => `<div class="card recipe${kitchen.canCook(p, id) ? ' done' : ''}"><img src="${dishIcon(id)}" alt=""><div><b>${r.name}${p.dishes[id] ? ` <small>je hebt er ${p.dishes[id]}</small>` : ''}</b><small>${r.text(p.level)}</small><ul>${Object.entries(r.need).map(need).join('')}</ul></div>${button('Kook', 'kook', id, { cls: kitchen.canCook(p, id) ? 'gold' : '', off: !kitchen.canCook(p, id) })}</div>`;
    return `<p class="dim">${this.data === 'thuis' ? 'In je eigen keuken blijft er soms een portie extra over. ' : ''}Een gerecht werkt ${DISH_TIME / 60} minuten en neem je mee in je tas (I). ${GOODS.vlees.name} krijg je van dieren, geurkruid herken je aan de lichtgevende bloemen, en vissen leer je bij Teun op de steiger.</p><div class="scroll grid2">${Object.entries(RECIPES).sort((a, b) => kitchen.canCook(p, b[0]) - kitchen.canCook(p, a[0])).map(card).join('')}</div>`;
  }
  // ---------- Jouw huis ----------
  /** Het bordje voor de deur, of de tafel met bouwtekeningen binnen. */
  huis() {
    const { p } = this.g, has = p.house?.items || {}, left = Object.keys(ROOMS).length - Object.keys(has).length;
    if (!p.house) return `<div class="offer"><img src="${houseIcon()}" alt=""><div><h3>Te koop: vrijstaand huis in Duisterdal</h3><p>Rustig gelegen, naast de stal. Met bed, opslagkist en een tafel met bouwtekeningen.</p><ul><li>Slaap in je eigen bed en je krijgt ${REST.time / 60} minuten lang ${REST.xp}% meer XP.</li><li>Zet je trofeeën, je vissen en je dieren binnen.</li><li>Bouw er een keuken, een werkbank of een kruidentuin bij.</li></ul>${button(`Koop het huis ${cost(HOME_PRICE, 0, p)}`, 'koophuis', '', { cls: 'gold big', off: p.gold < HOME_PRICE })}</div></div>`;
    const card = ([id, r]) => `<div class="card room${has[id] ? ' done' : ''}"><img src="${homeIcon(id)}" alt=""><div><b>${r.name}</b><small>${r.text}</small></div>${has[id] ? '<small class="ok">Staat in je huis</small>' : button(cost(r.price, 0, p), 'kamer', id, { cls: 'gold', off: p.gold < r.price })}</div>`;
    return `<p class="dim">${left ? `Wat zet je erbij? Nog ${left} ${left > 1 ? 'dingen' : 'ding'} te gaan.` : 'Alles staat er. Dit is het mooiste huis van Duisterdal.'}</p><div class="scroll grid3 rooms">${Object.entries(ROOMS).map(card).join('')}</div>`;
  }
  bed() {
    const { p } = this.g, fire = p.house?.items.haard;
    return `<p>Slapen geneest je helemaal en maakt je uitgerust: <b class="gold">${fire ? REST.fireXp : REST.xp}% meer XP</b>, ${(fire ? REST.fireTime : REST.time) / 60} minuten lang.${fire ? '' : ' Met een open haard rust je nog beter uit.'}</p>${p.rest ? `<p class="ok">Je bent nog ${Math.ceil((p.rest.until - p.time) / 60)} minuten uitgerust.</p>` : ''}<div class="row">${button('Slaap tot de ochtend', 'bed', 0.29, { cls: 'gold' })}${button('Slaap tot de nacht', 'bed', 0.82)}</div>`;
  }
  werkbank() { return this.d_smid(); }
  d_stal() {
    const { p } = this.g;
    return `<h3>Paarden</h3><p class="dim">Te paard ben je bijna twee keer zo snel. Stap buiten op met H. Als je geraakt wordt, val je eraf.</p><div class="grid3">${Object.entries(town.HORSES).map(([c, n]) => `<div class="ware horse"><i style="background:${c}"></i><span>${n}</span>${p.horse === c ? '<small class="ok">Van jou</small>' : button(cost(town.horsePrice(c), 0, p), 'paard', c)}</div>`).join('')}</div>`;
  }
  d_leer() {
    const { p } = this.g, pr = R.respecPrice(p.level);
    return `<h3>Opnieuw leren</h3><p>Krijg al je punten terug en verdeel ze opnieuw.</p>${button(`Punten terugkrijgen ${pr ? cost(pr, 0, p) : '(gratis tot level 8)'}`, 'leer', p.cls, { cls: 'gold' })}
      <h3>Een andere class</h3><p>Je houdt je level, je gear en je opdrachten. Je punten krijg je terug.</p><div class="grid3">${Object.entries(CLASSES).filter(([c]) => c !== p.cls).map(([c, k]) => `<div class="card"><b style="color:${k.color}">${k.name}</b><small>${k.desc}</small>${button(this.sure === c ? 'Zeker weten? Klik nog eens' : `Word ${k.name.toLowerCase()} ${pr ? cost(pr * 2, 0, p) : '(gratis)'}`, 'leer', c, { cls: this.sure === c ? 'bad' : '' })}</div>`).join('')}</div>`;
  }

  /** Eén keer, voor een held van voor de nieuwe regels: wat er anders is, met een voorbeeld uit de eigen gear. */
  nieuw() {
    const { p } = this.g, all = [...Object.values(p.gear), ...p.bag].filter(Boolean), top = all.filter((i) => ['legendarisch', 'mythisch', 'episch'].includes(i.rarity)).sort((a, b) => Object.keys(RARITIES).indexOf(b.rarity) - Object.keys(RARITIES).indexOf(a.rarity) || b.ilvl - a.ilvl)[0];
    const rule = (icon, head, text) => `<div class="rule"><img src="${thingIcon(icon)}" alt=""><div><b>${head}</b><small>${text}</small></div></div>`;
    return `<p>Al je gear, goud en opdrachten zijn er nog. De regels zijn wel nieuw.</p>${top ? `<div class="got">${slot(top)}<span><span style="color:${itemColor(top)}">${esc(top.name)}</span><small>${RARITIES[top.rarity].name}, level ${top.ilvl}. Nu zo sterk als een gewoon stuk van level ${Math.round(R.itemPower(top, p.cls))}.</small></span></div>` : ''}
      ${rule('tas', 'Het level van gear telt het zwaarst', 'Zeldzaam is nog steeds beter, maar een gewoon stuk van een hoog level verslaat een legendarisch stuk van een laag level.')}
      ${rule('sleutel', 'Je hebt het level nodig om iets te dragen', 'Vind je iets van een hoger level, dan bewaar je het tot je zover bent.')}
      ${rule('vuist', 'Je punten maken het verschil', `Kracht, magie en vitaliteit komen alleen nog van je eigen punten. Bij ${MILES.slice(0, -1).join(', ')} en ${MILES.at(-1)} punten krijg je een extra bonus.`)}
      ${rule('essentie', 'Goede buit is veel zeldzamer', 'Hoe zwaarder de kerker, hoe hoger het level van de buit en hoe meer kans op episch en legendarisch. De poort laat je de kansen zien.')}
      ${rule('hp', 'Eindbazen vechten in drie fases', 'Ze roepen wachters, en hun kamer vecht mee. Kijk naar de vlekken op de grond en blijf bewegen.')}
      <div class="row">${button(p.points ? `Verdeel je ${p.points} punten` : 'Bekijk mijn punten', 'open', 'held', { cls: 'gold big' })}${button('Verder spelen', 'sluit')}</div>`;
  }

  // ---------- Opslag, prikbord, Afgrond en reizen ----------
  opslag() { const { p } = this.g; return `<div class="cols"><section class="scroll"><h3>In de kist (${p.stash.length}/${R.STASH_SIZE})</h3><div class="bag wide">${p.stash.map((i) => slot(i, { do: 'haal', p })).join('') || '<p class="dim">Nog leeg. Klik op iets in je tas om het op te bergen.</p>'}</div></section><section class="scroll"><h3>In je tas (${p.bag.length}/${R.bagSize(p)})</h3><div class="bag wide">${p.bag.map((i) => slot(i, { do: 'bewaar', p })).join('') || '<p class="dim">Je tas is leeg.</p>'}</div></section></div>`; }
  bord() {
    const { p } = this.g, ids = Q.offersAt(p, this.g.world.land.id);
    if (this.did?.r.item) this.items.set(this.did.r.item.id, this.did.r.item);
    return `${this.did ? `<p class="ok">Premie opgehaald: ${esc(this.did.q.name)}</p>${this.did.r.item ? `<div class="got">${slot(this.did.r.item)}<span style="color:${itemColor(this.did.r.item)}">${esc(this.did.r.item.name)}</span></div>` : ''}` : ''}<div class="grid3 notes">${ids.map((id) => { const q = p.quests.offers[id], on = p.quests.active[id], ready = on && Q.isReady(p, id); return `<div class="note${ready ? ' ready' : ''}"><h3>${esc(q.name)}</h3><small>level ${q.level}</small><p>${esc(q.text)}</p>${this.goalsOf(id)}${this.reward(q)}${ready ? button('Beloning ophalen', 'lever', id, { cls: 'gold' }) : on ? '<p class="dim">Mee bezig</p>' : button('Aannemen', 'neem', id)}</div>`; }).join('')}</div><div class="row">${button(`Nieuwe briefjes ${cost(10 * p.level, 0, p)}`, 'nieuw')}</div>`;
  }
  /** De kansen op buit van een eindbaas als gekleurde balk, met de beste soorten in woorden. */
  lootOdds(zone, hard, level) {
    const o = R.odds(bossTable(hard), dungeonLuck(this.g, zone, hard)), one = (r) => `<span style="color:${RARITIES[r].color}">${RARITIES[r].name.toLowerCase()} ${num(o[r])}%</span>`;
    return `<div class="odds"><p>Gear van level <b>${R.lootLevel(this.g.p, level)}</b>, beste stuk:</p><div class="oddsbar">${Object.entries(o).map(([r, v]) => `<i style="--c:${RARITIES[r].color};--w:${v.toFixed(2)}"></i>`).join('')}</div><small>${Object.keys(o).reverse().slice(0, 3).map(one).join(', ')}</small></div>`;
  }
  /** De drie manieren om deze eindbaas te verslaan, en welke je al hebt. */
  waysTo(zone) {
    const got = this.g.p.ways[zone] || {}, w = WAYS[ZONES[zone].dungeon.boss];
    const cell = (k) => `<div class="way${got[k] ? ' did' : ''}"><b><i></i>${KINDS[k].name}<small>${got[k] && k !== 'genade' ? 'gehaald' : KINDS[k].prize || w.gift.text}</small></b><span>${k === 'list' ? w.hint : KINDS[k].text}</span></div>`;
    return `<h3>Drie manieren om te winnen <small>${stars(this.g.p, zone)} van 3 gehaald</small></h3><div class="ways">${WAY_IDS.map(cell).join('')}</div>`;
  }
  /** Bij de poort van een kerker: wat je er vindt, hoe zwaar het is, en als je de baas al kent een zwaardere versie. */
  poort() {
    const { p } = this.g, zone = this.data, done = cleared(p, zone), rec = p.hard[zone] || {};
    const card = (h, i) => {
      const def = hardDef(p, zone, i), open = canEnter(p, zone, i), curses = modsFor(p, zone, i), best = rec[`t${i}`];
      return `<div class="gatecard${open ? '' : ' off'}" style="--c:${h.color}"><h3>${h.name}</h3><small class="${p.level < def.bossLevel - 1 ? 'bad' : ''}">vijanden van level ${def.levels[0]} tot ${def.bossLevel}</small><p>${h.text}</p>${this.lootOdds(zone, i, def.bossLevel + (h.ilvl || 0))}${curses.length ? `<ul>${curses.map((k) => `<li><b>${MODS[k].name}</b> ${MODS[k].text}</li>`).join('')}</ul>` : ''}${best ? `<p class="ok">Gehaald, snelste tijd ${clockTime(best)}</p>` : ''}${open ? button('Ga naar binnen', 'kerker', i, { cls: 'gold' }) : `<p class="bad">Speel eerst ${HARD[i - 1].name} uit</p>`}</div>`;
    };
    const loot = Object.values(UNIQUES).find((u) => u.hard && u.from === zone);
    const boss = BOSSES[ZONES[zone].dungeon.boss].name, at = ZONES[zone].dungeon.bossLevel, todo = p.points ? `<p class="bad">Je hebt nog ${p.points} ${p.points > 1 ? 'eigenschapspunten' : 'eigenschapspunt'} over. Zonder die punten win je dit gevecht bijna niet. ${button('Punten verdelen', 'open', 'held')}</p>` : '';
    const intro = done < 0 ? `<p>Achter de laatste deur wacht <b>${boss}</b>, level ${at}. Een eindbaas vecht in drie fases: hij roept wachters, en zijn kamer vecht mee. Jij bent level ${p.level}${p.level < at - 1 ? ', en dat is nog laag' : ''}.</p>` : `<p>${boss} is hier al eens verslagen${done > 1 ? ', zelfs op Mythisch' : done ? ', ook op Heldhaftig' : ''}. Hoe zwaar mag het worden?</p>`;
    return `${intro}${todo}${this.waysTo(zone)}<div class="gates">${HARD.map(card).join('')}</div>${loot ? `<p>Alleen op Heldhaftig en Mythisch te vinden: <b style="color:${RARITIES.legendarisch.color}">${loot.name}</b>. <small>${loot.text}</small></p>` : ''}`;
  }
  afgrond() {
    const { p } = this.g, list = abyssStarts(p), n = list.includes(this.pickFloor) ? this.pickFloor : (this.pickFloor = list.at(-1)), L = abyssLevel(n);
    return `<p>Een kerker zonder bodem. Elke verdieping is zwaarder dan de vorige, en de buit wordt ook steeds beter. Elke vijfde verdieping wacht er een eindbaas. Sterf je, dan sta je weer boven.</p><p>Diepste verdieping: <b class="gold">${p.abyss || 'nog geen'}</b></p><h3>Waar wil je beginnen?</h3><div class="row wrap">${list.map((x) => button(`Verdieping ${x}`, 'verdieping', x, { cls: x === n ? 'gold' : '' })).join('')}</div><p class="${L > p.level + 2 ? 'bad' : 'dim'}">Vijanden van level ${L}. Jij bent level ${p.level}. Buit tot level ${R.lootLevel(p, L)}.</p><div class="row">${button('Daal af', 'daal', '', { cls: 'gold big' })}</div>`;
  }
  reizen() {
    const { p } = this.g, at = this.data, card = (id, n, z, lv) => (id === 'dorp' || p.visited.includes(id) ? `<button class="card go${id === at ? ' done' : ''}" data-do="reis" data-arg="${id}"${id === at ? ' disabled' : ''}><b>${n}</b><small>${z}</small><small class="${p.level < lv - 1 ? 'bad' : ''}">${lv ? `vanaf level ${lv}` : 'veilig'}</small>${id === at ? '<small class="ok">Je bent hier</small>' : ''}</button>` : `<div class="card off"><b>???</b><small>${z}</small><small>Vind eerst de reissteen</small></div>`);
    return `<p class="dim">Raak een reissteen aan en je kunt er altijd naartoe terug. Als je sterft, word je wakker bij de laatste steen.</p><div class="grid3">${card('dorp', 'Duisterdal', 'Het dorp', 0)}${Object.entries(OUTPOSTS).filter(([id]) => reached(p).includes(id)).map(([id, o]) => card(id, o.name, ZONES[id].name, ZONES[id].levels[0])).join('')}</div>`;
  }
}
