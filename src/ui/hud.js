// Alles wat je tijdens het spelen in beeld ziet: balken, vaardigheden, kompas, schadegetallen en meldingen.
import * as THREE from 'three';
import { RARITIES, RARITY_ORDER } from '../data/items.js';
import { SPOILS, spoilValue } from '../data/spoils.js';
import { CLASSES } from '../data/classes.js';
import { ARMS } from '../data/arms.js';
import { ZONES } from '../data/zones.js';
import { ELITE } from '../data/mobs.js';
import { TRICKS_NEEDED } from '../data/ways.js';
import { HARD, MODS } from '../data/hard.js';
import { BLESSINGS } from '../data/village.js';
import * as R from '../game/rules.js';
import { aim, DASHES } from '../game/player.js';
import { clock } from '../game/hire.js';
import { rankName } from '../game/village.js';
import { outOfSight } from '../game/quirks.js';
import { itemColor } from '../game/loot.js';
import { medalOf, MEDALS, title } from '../game/glide.js';
import { goalLabel, goalState, isReady, npcMark, questDef, questGoal, tracked } from '../game/quests.js';
import { itemIcon, skillIcon, skillColor, spoilIcon, thingIcon } from '../gfx/icons.js';
import { MiniMap, drawCompass, label } from './map.js';
import { drawSea, shipIcon, spotOf } from './sea.js';
import { LANDS } from '../world/layout.js';
import { TAU, clamp, escapeHtml, fmt, pick } from '../core/util.js';

const $ = (id) => document.getElementById(id);
/** Wat Mare onderweg zegt. */
const SEA_TALK = [
  'Mare: "Dat lek is maar klein. Blijf er gewoon op staan."', 'Mare: "Zie je die wolk? Daar gaan we dwars doorheen."', 'Mare: "Een meeuw! Dat betekent land. Of een boze meeuw."',
  'Mare: "Niet over de rand hangen. De vissen lachen je uit."', 'Mare: "We zijn verdwaald. Grapje. Denk ik."', 'Mare: "Als ik spring, spring jij ook."',
  'Mare: "Die walvis daar? Lijn 12. Altijd te laat, maar wel gratis."', 'Mare: "Er zwom net een badeend voorbij. Ik zeg niks."', 'Mare: "Onder ons ligt een stad. Als je zwaait, zwaaien ze terug."',
  'Mare: "De zee is hier blauw van de inkt. Niet drinken. Ik heb het al geprobeerd."', 'Mare: "Daar houdt de kaart op. Ik vaar gewoon door."', 'Mare: "Er mist een streep aan de horizon. Die hoort daar gewoon te staan."',
];
/** Schrijft alleen naar het scherm als er echt iets veranderd is. */
function put(el, k, v) {
  const c = (el._ ||= {});
  if (c[k] === v) return;
  c[k] = v;
  if (k === 'text') el.textContent = v; else if (k === 'html') el.innerHTML = v; else if (k === 'hidden') el.hidden = v; else if (k === 'class') el.className = v; else el.style.setProperty(k, v);
}
const add = (parent, cls, html, ms, max = 6) => {
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  parent.append(el);
  while (parent.children.length > max) parent.firstChild.remove();
  setTimeout(() => el.classList.add('out'), ms - 350);
  setTimeout(() => el.remove(), ms);
  return el;
};
const BUFFS = { power: ['Kracht', '#ff8a5a'], haste: ['Haast', '#ffe95a'], guard: ['Bescherming', '#8fc0ff'], xp: ['Wijsheid', '#8fe04e'], speed: ['Windvoeten', '#bff0ff'], regen: ['Herstel', '#7aff8a'], leech: ['Bloeddorst', '#ff4668'], cloud: ['Onweerswolk', '#7ac0ff'], poison: ['Vergiftigd', '#9be05a'], burn: ['In brand', '#ff8a2e'], slow: ['Vertraagd', '#8fdcff'], root: ['Vastgezet', '#c9a0ff'] };

/** Tekstballon met de punt op (px, py). De tekst loopt door over zoveel regels als nodig, en alles blijft in beeld. */
function bubble(x, text, px, py, size, W) {
  x.font = `${size}px "Jersey 15"`;
  x.textAlign = 'center';
  const lines = [''];
  for (const w of text.split(' ')) { const s = lines.at(-1); if (s && x.measureText(`${s} ${w}`).width > size * 11) lines.push(w); else lines[lines.length - 1] = s ? `${s} ${w}` : w; }
  const w = Math.max(...lines.map((s) => x.measureText(s).width)) + size, h = lines.length * size * 0.9 + size * 0.5, u = Math.max(2, Math.round(size / 7)), top = Math.max(6, py - h - u * 3), cx = clamp(px, w / 2 + 8, W - w / 2 - 8);
  x.fillStyle = '#fff6e0f0';
  x.fillRect(cx - w / 2, top + u, w, h - u * 2);
  x.fillRect(cx - w / 2 + u, top, w - u * 2, u);
  x.fillRect(cx - w / 2 + u, top + h - u, w - u * 2, u);
  x.fillRect(px - u * 2, top + h, u * 4, u);
  x.fillRect(px - u, top + h + u, u * 2, u);
  x.fillStyle = '#2a2018';
  lines.forEach((s, i) => x.fillText(s, cx, top + size * (0.98 + i * 0.9)));
}

/** Op welke verdieping van de kerker je bent, met de naam erbij. */
const storey = ({ dungeon: D, me, abyss }) => { const f = D.storey(me.x, me.z), { name } = D.look(f); return name && !abyss ? `<br><small>${escapeHtml(name)}, verdieping ${f + 1} van ${D.map.floors}</small>` : ''; };

export class Hud {
  constructor(g, { options }) {
    this.g = g;
    this.o = options;
    this.mini = new MiniMap(document.querySelector('#mini canvas'));
    this.canvas = $('overlay');
    this.x = this.canvas.getContext('2d');
    this.v = new THREE.Vector3();
    this.hits = [];
    this.ghost = 1;
    this.frameN = 0;
    this.resize();
    this.skillbar();
  }

  resize() {
    const k = (this.k = Math.min(devicePixelRatio || 1, 1.5));
    this.canvas.width = Math.round(innerWidth * k);
    this.canvas.height = Math.round(innerHeight * k);
    const c = $('compass'), w = Math.min(560, innerWidth * 0.42);
    c.style.width = `${w}px`;
    c.width = Math.round(w * k);
    c.height = Math.round(46 * k);
  }

  /** De rij met vaardigheden en drankjes. */
  skillbar() {
    const { p, d } = this.g, arm = ARMS[d.kind], key = `${p.cls}${d.kind}`;
    if (this.barKey === key) return;
    this.barKey = key;
    const slot = (k, img, bg, id) => `<div class="skill" data-id="${id}" style="--bg:${bg}"><img src="${img}" alt=""><i></i><b></b><u></u><kbd>${k}</kbd></div>`;
    $('skills').innerHTML = CLASSES[p.cls].skills.map((s, i) => slot(i + 1, skillIcon(s.id), skillColor(s.id), i)).join('') + '<em></em>' + slot('C', arm ? skillIcon(arm.id) : thingIcon('vuist'), arm ? skillColor(arm.id) : '#2a2636', 'wapen') + '<em></em>' + slot('F', thingIcon('hp'), '#4a1c26', 'hp') + slot('G', thingIcon('mana'), '#1c2a5a', 'mana');
    this.slots = [...$('skills').querySelectorAll('.skill')].map((el) => ({ el, cd: el.querySelector('i'), t: el.querySelector('b'), f: el.querySelector('u') }));
  }

  // ---------- Meldingen vanuit het spel ----------
  msg(text, color = '#ffffff') { add($('log'), 'line', `<span style="color:${color}">${escapeHtml(text)}</span>`, 5200, 4); }
  banner(title, sub = '', color = '#ffffff') {
    const b = $('banner');
    b.innerHTML = `<b style="color:${color}">${escapeHtml(title)}</b><span>${escapeHtml(sub)}</span>`;
    b.classList.remove('show');
    void b.offsetWidth;
    b.classList.add('show');
    clearTimeout(this.bannerT);
    this.bannerT = setTimeout(() => b.classList.remove('show'), 3600);
  }
  popup(text, color) { add($('popups'), 'popup', `<span style="color:${color}">${escapeHtml(text)}</span>`, 1300, 4); }
  progress(text) { add($('log'), 'line goal', `<span>${escapeHtml(text)}</span>`, 2600, 4); }
  streak(n) { const el = $('streak'); put(el, 'html', `<b>${n}</b> op rij!<small>+${Math.min(50, (n - 1) * 5)}% XP</small>`); el.hidden = false; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  /** Gear gevonden. better: nu al beter dan wat je draagt. help: dat wordt het zodra je het level hebt. */
  loot(item, better, help) {
    const need = R.needLevel(item), note = better ? ' <em>beter dan je huidige</em>' : help ? ` <em class="later">beter, vanaf level ${need}</em>` : '';
    add($('toasts'), 'toast', `<img src="${itemIcon(item)}" alt=""><span style="color:${itemColor(item)}">${escapeHtml(item.name)}<small>${RARITIES[item.rarity].name}, level ${item.ilvl}, ${fmt(R.cash(this.g.p, R.sellPrice(item)))} goud waard${note}</small></span>`, note ? 7000 : 4600);
  }
  /** Buit: gelijke stukken tellen op in één melding. */
  spoil(id, n, fresh) {
    const now = performance.now(), s = SPOILS[id], old = (this.spoils ||= {})[id];
    const e = old?.el.isConnected && now - old.at < 2600 ? old : (this.spoils[id] = { n: 0, el: add($('toasts'), 'toast small loot', '', RARITY_ORDER.indexOf(s.rare) > 1 ? 6000 : 4200) });
    e.at = now;
    e.n += n;
    e.fresh ||= fresh;
    e.el.innerHTML = `<img src="${spoilIcon(id)}" alt=""><span style="color:${RARITIES[s.rare].color}">${escapeHtml(s.name)}${e.n > 1 ? ` x${e.n}` : ''} <b class="worth">${fmt(R.cash(this.g.p, e.n * spoilValue(id)))} goud</b>${e.fresh ? ' <em>nieuw</em>' : ''}</span>`;
  }
  got(text, color) { add($('toasts'), 'toast small', `<span style="color:${color}">${escapeHtml(text)}</span>`, 3000); }
  gold(n) {
    // Losse munten tellen op in één melding.
    const now = performance.now();
    if (this.goldEl?.isConnected && now - this.goldAt < 1500) this.goldSum += n;
    else { this.goldSum = n; this.goldEl = add($('toasts'), 'toast small', '', 3400); }
    this.goldAt = now;
    this.goldEl.innerHTML = `<img src="${thingIcon('goud')}" alt=""><span class="gold">+${fmt(this.goldSum)} goud</span>`;
  }
  achievement(a, sub) {
    const el = $('award');
    el.innerHTML = `<small>Prestatie behaald</small><b>${escapeHtml(a.name)}</b><span>${escapeHtml(a.text)}. ${escapeHtml(sub)}</span>`;
    el.hidden = false;
    clearTimeout(this.awardT);
    this.awardT = setTimeout(() => { el.hidden = true; }, 5200);
  }
  tip(text) {
    const el = $('tip');
    el.innerHTML = `<b>Tip</b>${escapeHtml(text)}`;
    el.hidden = false;
    clearTimeout(this.tipT);
    this.tipT = setTimeout(() => { el.hidden = true; }, 11000);
  }
  /** Je huurling zegt iets. */
  say(name, text, color) {
    const el = $('say');
    el.innerHTML = `<b>${escapeHtml(name)}:</b>${escapeHtml(text)}`;
    el.style.borderLeft = `5px solid ${color}`;
    el.className = '';
    el.hidden = true;
    void el.offsetWidth;
    el.hidden = false;
    clearTimeout(this.sayT);
    this.sayT = setTimeout(() => { el.className = 'uit'; this.sayT = setTimeout(() => { el.hidden = true; }, 350); }, 2600 + text.length * 45);
  }
  hurt(a) { this.hits.push({ a, t: 0 }); if (this.hits.length > 6) this.hits.shift(); }
  dead(name, lost, hard, kept) {
    const el = $('dead');
    el.innerHTML = `<b>Je bent gevallen</b><span>${name ? `Verslagen door ${escapeHtml(name)}.` : 'Het eiland was je te slim af.'}${lost ? ` Je verliest ${fmt(lost)} goud.` : kept ? ' Je goud ligt veilig achter de stadsmuur.' : ''}</span><small>${hard ? 'Die was veel sterker dan jij. Kom terug met meer levels en betere gear.' : 'Je staat zo weer op.'}</small>`;
    el.hidden = false;
  }
  alive() { $('dead').hidden = true; }
  /** De overtocht: de zeekaart over het hele scherm, met het scheepje dat erover vaart. */
  sail(from, to, time) {
    const el = $('sail'), w = Math.min(innerWidth * 0.8, (innerHeight - 190) * 1.36, 1000), k = Math.min(devicePixelRatio || 1, 2), [a, b] = spotOf(from), [c, d] = spotOf(to), h = w / 1.36;
    el.innerHTML = `<div><canvas></canvas><i></i></div><b>${LANDS[to].name}</b><span>${pick(SEA_TALK)}</span>`;
    const map = el.querySelector('canvas'), ship = el.querySelector('i');
    drawSea(map, this.g, w * k, { moving: true, to });
    map.style.width = `${w}px`;
    ship.append(shipIcon());
    ship.style.cssText = `--x0:${a * w}px;--y0:${b * h}px;--x1:${c * w}px;--y1:${d * h}px;--t:${time}s;--f:${c < a ? -1 : 1}`;
    el.hidden = false;
    el.classList.remove('out');
    clearTimeout(this.sailT);
    this.sailT = setTimeout(() => { el.classList.add('out'); this.sailT = setTimeout(() => { el.hidden = true; }, 600); }, time * 1000 + 250);
  }

  // ---------- Elk beeldje ----------
  frame(dt, camera, paused) {
    const { g } = this, { me, d, p } = g;
    this.frameN++;
    this.skillbar();

    // Leven, mana, XP
    this.ghost = Math.max(me.hp / d.maxHp, this.ghost - dt * 0.45);
    put($('hp'), '--v', (me.hp / d.maxHp).toFixed(3));
    put($('hp'), '--g', this.ghost.toFixed(3));
    put($('hp').querySelector('span'), 'text', `${fmt(Math.ceil(Math.max(0, me.hp)))} / ${fmt(d.maxHp)}`);
    put($('hp'), 'class', `bar${me.hp < d.maxHp * 0.3 ? ' low' : ''}`);
    put($('mana'), '--v', (me.mana / d.maxMana).toFixed(3));
    put($('mana').querySelector('span'), 'text', `${fmt(Math.floor(me.mana))} / ${fmt(d.maxMana)}`);
    const need = R.xpNeeded(p.level), top = p.level >= R.MAX_LEVEL;
    put($('xp'), '--v', (top ? 1 : p.xp / need).toFixed(4));
    put($('xp').querySelector('span'), 'text', top ? 'Hoogste level' : `${fmt(p.xp)} / ${fmt(need)} XP`);
    put($('lvl'), 'text', String(p.level));
    put($('goldtext'), 'text', fmt(p.gold));
    put($('esstext'), 'text', fmt(p.essence));
    const pts = p.points + p.skillPoints;
    put($('points'), 'hidden', !pts);
    if (pts) put($('points'), 'text', p.points > 5 ? `Je kunt veel sterker: verdeel ${p.points} punten (K)` : `${pts} ${pts === 1 ? 'punt' : 'punten'} te verdelen (K)`);
    put($('points'), 'class', p.points > 5 ? 'veel' : '');
    const [a, b] = $('pips').children;
    for (const [i, el] of [a, b].entries()) put(el, '--v', i < me.dashes ? '1' : i === me.dashes ? (me.dashCd / 1.7).toFixed(2) : '0');
    if (DASHES === 2) put($('guard'), 'hidden', !(me.block || me.guard < 0.99));
    put($('guard'), '--v', me.guard.toFixed(2));
    put($('guard'), 'class', `bar${me.guardBroken ? ' broken' : ''}`);

    const { merc } = g, box = $('merc');
    put(box, 'hidden', !merc);
    if (merc) {
      const [name, time, bar] = box.children, { left } = p.hire;
      put(box, 'class', merc.dead ? 'neer' : '');
      put(box, '--c', merc.M.color);
      put(name, 'text', merc.dead ? `${merc.M.short} ligt neer` : merc.M.short);
      put(time, 'text', left > 0 ? clock(left) : 'tijd is om');
      put(time, 'class', left < 60 ? 'weinig' : '');
      put(bar, '--v', (merc.dead ? 0 : merc.hp / merc.maxHp).toFixed(3));
    }
    this.bar();
    if (this.frameN % 6 === 0) this.slow();
    this.boss(dt);
    this.quiz();
    put($('cast'), 'hidden', !g.casting);
    if (g.casting) { put($('cast').firstChild, '--v', (g.casting.t / g.casting.time).toFixed(2)); put($('cast').querySelector('span'), 'text', g.casting.name); }
    this.fishing(paused);
    const o = !paused && !me.dead && g.target;
    put($('prompt'), 'hidden', !o);
    if (o) put($('prompt'), 'html', `<kbd>E</kbd>${escapeHtml(o.label)}`);
    if (!g.streak) $('streak').hidden = true;

    if (this.frameN % 2 === 0) this.mini.draw(g, me.yaw, dt * 2);
    else drawCompass($('compass'), g, me.yaw);
    this.overlay(dt, camera, paused);
  }

  bar() {
    const { g } = this, { me, p } = g, skills = CLASSES[p.cls].skills;
    [...skills.map((base) => R.skillNow(p, base)), ARMS[g.d.kind]].forEach((s, i) => {
      if (!s) return put(this.slots[i].el, 'class', 'skill off');
      const { el, cd, t } = this.slots[i], left = g.cds[i], off = p.level < s.at;
      put(el, 'class', `skill${off ? ' off' : left > 0 ? ' cd' : me.mana < s.mana ? ' dry' : ' on'}`);
      put(cd, '--v', off ? '0' : clamp(left / (g.cdMax[i] || 1), 0, 1).toFixed(3));
      put(this.slots[i].f, 'class', s.form ? `f${s.form}` : '');
      put(t, 'text', off ? `lvl ${s.at}` : left > 0 ? (left < 1 ? left.toFixed(1).replace('.', ',') : String(Math.ceil(left))) : '');
    });
    for (const [i, k, left, n] of [[5, 'hp', me.potCd, p.potions.hp], [6, 'mana', me.manaCd || 0, p.potions.mana]]) {
      const { el, cd, t } = this.slots[i];
      put(el, 'class', `skill pot${n ? '' : ' off'}${left > 0 ? ' cd' : ''}`);
      put(cd, '--v', clamp(left / 7, 0, 1).toFixed(3));
      put(t, 'text', String(n));
      put(el, '--k', k);
    }
  }

  /** Balken tijdens het vissen. */
  fishing(paused) {
    const f = !paused && this.g.fish, el = $('fish');
    put(el, 'hidden', !f);
    if (!f) return;
    const [text, line, tens] = el.children, fight = f.phase === 'strijd';
    put(el, 'class', fight ? (f.pulling ? 'trekt' : 'haal') : f.phase);
    put(text, 'text', fight ? (f.pulling ? 'Laat los, er wordt hard getrokken!' : 'Muisknop ingedrukt houden') : f.phase === 'beet' ? 'Beet! Klik!' : f.phase === 'wacht' ? 'Wacht tot je dobber onderduikt' : '');
    put(line, 'hidden', !fight);
    put(tens, 'hidden', !fight);
    if (!fight) return;
    put(line, '--v', clamp(f.line, 0, 1).toFixed(3));
    put(tens, '--v', clamp(f.tension, 0, 1).toFixed(3));
    put(tens, 'class', `bar${f.tension > 0.72 ? ' hot' : ''}`);
  }

  /** Dingen die niet elk beeldje hoeven. */
  slow() {
    const { g } = this, { me, p } = g, h = Math.floor(p.clock * 24), m = Math.floor(((p.clock * 24) % 1) * 6) * 10;
    put($('clock'), 'html', `<i class="${g.night > 0.5 ? 'moon' : 'sun'}"></i>${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    const z = ZONES[g.zone];
    put($('place'), 'html', g.dungeon ? `${escapeHtml(g.dungeon.name)}${g.hard ? ` <small style="color:${HARD[g.hard].color}">${HARD[g.hard].name}</small><br><small>${[...g.mods].map((k) => MODS[k].name).join(' en ')}</small>` : ''}${storey(g)}` : g.room ? `${{ huis: 'Jouw huis', kapel: 'Kapel', school: 'Bibliotheek' }[g.room]} <small>veilig</small>` : g.safe ? `${Math.hypot(me.x, me.z) < 60 ? rankName(p) : 'Kamp'} <small>veilig</small>` : `${z.name} <small${p.level < z.levels[0] - 1 ? ' class="bad"' : ''}>lvl ${z.levels[0]} tot ${z.levels[1]}</small>`);
    // Zegens, eten en kwalen
    const list = Object.entries(g.buff).map(([k, b]) => [b.name || BUFFS[k]?.[0], BUFFS[k]?.[1] || '#fff', b.until - g.t, b.time]);
    if (g.carry) list.unshift([g.carry.name, g.carry.color, g.carry.until - g.t, g.carry.time]);
    if (p.food) list.push([p.food.name, '#ffcf8a', p.food.until - p.time, p.food.time || 900]);
    if (p.rest) list.push(['Uitgerust', '#bcd4ff', p.rest.until - p.time, p.rest.time]);
    if (p.bless) list.push([p.bless.name, BLESSINGS[p.bless.id].color, p.bless.until - p.time, p.bless.time]);
    for (const [k, s] of Object.entries(me.st)) if (s.until > g.t && BUFFS[k]) list.push([BUFFS[k][0], BUFFS[k][1], s.until - g.t, 5, true]);
    put($('buffs'), 'html', list.map(([n, c, left, time, bad]) => `<div class="buff${bad ? ' bad' : ''}" style="--c:${c};--v:${clamp(left / time, 0, 1).toFixed(2)}">${escapeHtml(n)} <small>${left > 90 ? `${Math.ceil(left / 60)} min` : Math.ceil(left)}</small></div>`).join(''));
    // Opdrachten
    put($('quests'), 'html', tracked(p).map((id) => {
      const q = questDef(p, id), ready = isReady(p, id), goal = questGoal(g, id), D = goal && !g.dungeon ? Math.round(Math.hypot(goal.x - me.x, goal.z - me.z)) : 0;
      return `<div class="${q.main ? 'main' : ''}"><b>${escapeHtml(q.name)}</b>${ready ? `<span class="ok">Klaar! Ga naar ${escapeHtml(goal?.label || 'het prikbord')}${D ? ` (${D} m)` : ''}</span>` : q.goals.map((x, i) => { const [h2, n] = goalState(p, id, i); return `<span class="${h2 >= n ? 'ok' : ''}">${escapeHtml(goalLabel(x))}${n > 1 ? ` ${h2}/${n}` : ''}</span>`; }).join('') + (D > 40 ? `<small>${escapeHtml(goal.label)}, ${D} m</small>` : '')}</div>`;
    }).join('') || (p.quests.done.includes('m1') || g.dungeon ? '' : '<div class="main"><b>Welkom in Duisterdal</b><span>Praat met burgemeester Alva</span></div>'));
    this.event();
    // Snel aantrekken
    const q = g.quick && g.quick.until > g.t && p.bag.find((i) => i.id === g.quick.id);
    if (q && !this.quickEl?.isConnected) { this.quickEl = add($('toasts'), 'toast quick', `<kbd>R</kbd><span>Trek ${escapeHtml(q.name)} aan</span>`, 9000); this.quickId = q.id; }
    if (this.quickEl?.isConnected && (!q || q.id !== this.quickId)) this.quickEl.remove();
  }

  /** Vakje voor iets dat nu bezig is, zoals een vliegroute. */
  event() {
    const { route: r } = this.g, el = $('event'), sec = (t) => t.toFixed(1).replace('.', ',');
    put(el, 'hidden', !r);
    if (!r) return;
    const { gold, silver } = r.w.route, now = Math.max(1, medalOf(r.w, r.t || 0.1)), best = this.g.p.routes[r.w.id];
    put(el, '--c', MEDALS[now][1]);
    put(el, 'html', `<b>${escapeHtml(title(r.w))}</b><i>${sec(r.t)} s</i><span>Ring ${r.next + 1} van ${r.points.length}</span><small>${now === 3 ? `goud tot ${sec(gold)}` : now === 2 ? `zilver tot ${sec(silver)}` : 'brons'}${best ? `, jouw record ${sec(best)}` : ''}</small>`);
  }

  /** De vraag van De Punt: drie antwoorden, en een balk die leegloopt. */
  quiz() {
    const el = $('vraag'), { quiz: q } = this.g, [title, list, bar] = el.children;
    put(el, 'hidden', !q);
    if (!q) return;
    put(title, 'text', q.q);
    q.a.forEach((a, i) => { put(list.children[i], 'html', `<i>${'ABC'[i]}</i>${escapeHtml(a)}`); put(list.children[i], 'class', q.at === i ? 'op' : ''); });
    put(bar, '--v', Math.max(0, q.left).toFixed(2));
  }

  boss(dt) {
    const b = this.g.boss, el = $('boss'), on = b && !b.dead;
    put(el, 'hidden', !on);
    if (!on) { this.bossGhost = 1; return; }
    const v = clamp(b.hp / b.maxHp, 0, 1), bar = el.querySelector('.bar');
    this.bossGhost = Math.max(v, (this.bossGhost ?? 1) - dt * 0.12);
    const n = b.phases; // bij elk streepje begint een nieuwe fase
    const note = b.kneel ? `<small class="beg">smeekt om genade, nog ${Math.max(0, Math.ceil(b.kneel.until - this.g.t))}</small>` : `<small>level ${b.level}, fase ${b.phase} van ${n}${b.tricks ? `, list ${b.tricks >= TRICKS_NEEDED ? 'gelukt' : `${b.tricks} van ${TRICKS_NEEDED}`}` : ''}</small>`;
    put($('bossname'), 'html', `${escapeHtml(b.name)} ${note}`);
    el.querySelectorAll('s').forEach((s, i) => { put(s, 'hidden', i > n - 2); put(s, '--at', `${((i + 1) / n) * 100}%`); });
    put(bar, '--v', v.toFixed(4));
    put(bar, '--g', this.bossGhost.toFixed(4));
    put(bar, 'class', `bar${b.immune > this.g.t ? ' immune' : ''}`);
  }

  /** Punt in de wereld naar plek op het scherm; null als het achter je ligt. */
  project(camera, x, y, z) {
    const v = this.v.set(x, y, z).project(camera);
    return v.z > 1 || v.z < -1 ? null : [(v.x * 0.5 + 0.5) * this.canvas.width, (0.5 - v.y * 0.5) * this.canvas.height];
  }

  // Namen, levensbalken, schadegetallen en het richtkruis.
  overlay(dt, camera, paused) {
    const { g, x, canvas, k } = this, { me, p } = g, W = canvas.width, H = canvas.height, cam = camera.position;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, W, H);
    if (paused) return;
    const aimed = me.dead || me.horse ? null : (this.aimed = this.frameN % 3 && this.aimed && !this.aimed.dead ? this.aimed : aim(g, g.d.weapon.ranged ? 45 : 24, 0.15).mob);
    const rows = [];
    for (const m of g.mobs) {
      if (m.dead || m.buried || m === g.boss || outOfSight(g, m)) continue;
      const D = Math.hypot(m.x - me.x, m.z - me.z), hot = g.t - (m.hitT ?? -99) < 5;
      if (D > (m === aimed ? 45 : hot ? 36 : m.awake ? 20 : m.elite ? 24 : 0)) continue;
      if (!((m.lookT ?? -1) > g.t)) { m.lookT = g.t + 0.2; m.look = g.area.space.sees(cam.x, cam.y, cam.z, m.x, m.y + Math.min(m.h * 0.8, 2.4), m.z); }
      if (!m.look) continue;
      const at = this.project(camera, m.x, m.y + m.h + 0.32, m.z);
      if (at) rows.push([D, m, at, hot]);
    }
    rows.sort((a, b) => b[0] - a[0]);
    for (const [D, m, [px, py], hot] of rows) {
      const s = k * clamp(9 / D, 0.62, 1.05), diff = m.level - p.level, w = (m.elite ? 92 : 68) * s, v = clamp(m.hp / m.maxHp, 0, 1);
      x.globalAlpha = clamp((44 - D) / 8, 0, 1);
      m.showHp = Math.max(v, (m.showHp ?? v) - dt * 0.8);
      if (m.elite || m === aimed || hot || D < 11) label(x, m.name, px, py - 8 * s, (m.elite ? 20 : 18) * s, m.key ? '#ffe95a' : m.elite ? (m.elite[0].color || ELITE.boos.color) : '#fff');
      x.fillStyle = '#0d0a14d0';
      x.fillRect(px - w / 2 - 2 * s, py - 2 * s, w + 4 * s, 10 * s);
      x.fillStyle = '#ffe9a0';
      x.fillRect(px - w / 2, py, w * m.showHp, 6 * s);
      x.fillStyle = m.st.freeze?.until > g.t ? '#8fdcff' : m.st.poison?.until > g.t ? '#8fd04a' : '#e0402e';
      x.fillRect(px - w / 2, py, w * v, 6 * s);
      label(x, String(m.level), px - w / 2 - 6 * s, py + 7 * s, 17 * s, diff > 4 ? '#ff4a3a' : diff > 1 ? '#ffb02e' : diff < -5 ? '#9a9aa6' : '#fff', 'right');
      if (m.st.stun?.until > g.t) label(x, 'verdoofd', px, py + 22 * s, 15 * s, '#ffe95a');
    }
    // Bewoners en buit
    if (!g.dungeon) for (const n of g.npcs) {
      const D = Math.hypot(n.x - me.x, n.z - me.z);
      if (D > 60 || n.away) continue;
      const mark = npcMark(p, n.id), at = (mark || D < 9) && this.project(camera, n.x, n.y + n.h + 0.3, n.z);
      if (!at) continue;
      const s = k * clamp(10 / D, 0.5, 1.1);
      if (D < 9) { label(x, n.def.name, at[0], at[1], 20 * s, '#bff0b0'); label(x, n.def.role, at[0], at[1] + 15 * s, 15 * s, '#cfc8ba'); }
      if (mark) label(x, mark === '...' ? '...' : mark[0], at[0], at[1] - (D < 9 ? 20 : 0) * s - Math.abs(Math.sin(g.t * 3)) * 6 * s, (mark === '!!' ? 54 : 44) * s, mark === '...' ? '#b8b0a0' : mark === '!!' ? '#ffe95a' : mark === '?' ? '#7aff8a' : '#ffd23e');
    }
    // Wat de bewoners zeggen, staat boven hun hoofd
    if (!g.dungeon) for (const f of g.folk.list) {
      const D = Math.hypot(f.x - me.x, f.z - me.z), says = f.say && D < 15, at = !f.away && (says || (D < 5 && g.folk.cheer < g.t)) && this.project(camera, f.x, f.y + f.h + 0.28, f.z);
      if (!at) continue;
      const s = k * clamp(9 / D, 0.55, 1);
      if (D < 7) label(x, f.def.name, at[0], at[1], 19 * s, '#e8e0c8');
      if (says) bubble(x, f.say.text, at[0], at[1] - (D < 7 ? 20 : 4) * s, 21 * s, W);
    }
    const { merc } = g;
    if (merc && !g.indoors) {
      const D = Math.hypot(merc.x - me.x, merc.z - me.z), at = D > 1.6 && D < 60 && this.project(camera, merc.x, merc.y + (merc.dead ? 1 : merc.rig.height + 0.24), merc.z), s = k * clamp(9 / D, 0.6, 1.05);
      if (at) label(x, merc.dead ? `Help ${merc.M.short}!` : merc.M.short, at[0], at[1] - (merc.dead ? Math.abs(Math.sin(g.t * 3)) * 6 * s : 0), (merc.dead ? 26 : 19) * s, merc.dead ? '#ff8a6a' : merc.M.color);
    }
    for (const e of g.drops) {
      if (e.type !== 'item' || e.t < 0.4) continue;
      const D = Math.hypot(e.x - me.x, e.z - me.z), at = D < 13 && this.project(camera, e.x, e.y + 0.55, e.z);
      if (at) label(x, e.item.name, at[0], at[1], 17 * k * clamp(6 / D, 0.7, 1.1), itemColor(e.item));
    }
    // Schadegetallen
    if (this.o.numbers) for (const f of g.floats) {
      const at = this.project(camera, f.x, f.y + f.t * 0.9, f.z);
      if (!at) continue;
      const D = Math.hypot(f.x - cam.x, f.z - cam.z), pop = f.size > 1.2 ? 1 + Math.max(0, 0.12 - f.t) * 6 : 1, s = k * 25 * f.size * pop * clamp(7 / D, 0.62, 1.25);
      x.globalAlpha = clamp((1.1 - f.t) * 2.6, 0, 1);
      label(x, f.text, at[0] + f.dx * f.t * 46 * k, at[1], s, f.color);
      if (f.sub) label(x, f.sub, at[0] + f.dx * f.t * 46 * k, at[1] - s * 0.8, s * 0.62, '#ffe9a0');
    }
    x.globalAlpha = 1;
    this.crosshair(dt, aimed, W / 2, H / 2, k);
  }

  crosshair(dt, aimed, cx, cy, k) {
    const { g, x } = this, { me } = g;
    if (me.dead) return;
    const ranged = g.d.weapon.ranged, gap = (ranged ? 7 - me.zoom * 4 : 4) * k, len = (ranged ? 7 : 4) * k, c = aimed ? '#ff6a5a' : '#ffffff';
    const line = (x0, y0, x1, y1, color, w) => { x.strokeStyle = color; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
    x.globalAlpha = 0.85;
    for (const [w, col] of [[4 * k, '#120e1a90'], [2 * k, c]]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(cx + a * gap, cy + b * gap, cx + a * (gap + len), cy + b * (gap + len), col, w);
    // Kruisje als je iets raakt
    const h = g.hitMark, age = h ? g.t - h.t : 9;
    if (age < 0.18) { const q = (6 + age * 26) * k, e = q + (h.crit ? 9 : 6) * k; x.globalAlpha = 1 - age / 0.2; for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) line(cx + a * q, cy + b * q, cx + a * e, cy + b * e, h.kill ? '#ff4a3a' : h.crit ? '#ffd23e' : '#ffffff', (h.crit || h.kill ? 3.4 : 2.4) * k); }
    // Waar de klap vandaan kwam
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const q = this.hits[i];
      if ((q.t += dt) > 0.9) { this.hits.splice(i, 1); continue; }
      x.globalAlpha = 1 - q.t / 0.9;
      x.strokeStyle = '#ff3a2a';
      x.lineWidth = 8 * k;
      x.beginPath();
      x.arc(cx, cy, 92 * k, -q.a - TAU / 4 - 0.34, -q.a - TAU / 4 + 0.34);
      x.stroke();
    }
    x.globalAlpha = 1;
  }
}
