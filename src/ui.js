// Alles wat over het 3D-beeld heen ligt: balken, kaart, tas, winkel en smid.
import * as THREE from 'three';
import { RARITIES, SLOTS, SLOT_ICONS, WEAPONS, STATS, ZONES } from './data.js';
import * as R from './rules.js';
import { worldMapImage } from './world.js';
import { TILE } from './dungeon.js';
import { play } from './audio.js';

const $ = (id) => document.getElementById(id);
const icon = (i) => (i.slot === 'weapon' ? WEAPONS[i.kind].icon : SLOT_ICONS[i.slot]);
const fmt = (n) => Math.round(n).toLocaleString('nl-BE');

export class UI {
  constructor() {
    this.panel = null; // 'inventory' | 'shop' | 'smith' | 'help' | 'map'
    this.ctx = $('overlay').getContext('2d');
    this.v = new THREE.Vector3();
    $('panel').addEventListener('click', (e) => this.click(e, false));
    $('panel').addEventListener('contextmenu', (e) => { e.preventDefault(); this.click(e, true); });
    $('panel').addEventListener('mousemove', (e) => this.hover(e));
    $('panel').addEventListener('input', (e) => { if (e.target.id === 'sens') this.actions.sens(+e.target.value); });
    $('panel').addEventListener('mouseleave', () => { $('tip').hidden = true; });
  }

  bind(game, actions) {
    this.g = game;
    this.actions = actions;
    this.map = worldMapImage();
  }

  toast(text, color = '#fff') {
    const el = document.createElement('div');
    el.textContent = text;
    el.style.color = color;
    $('toasts').append(el);
    while ($('toasts').children.length > 5) $('toasts').firstChild.remove();
    setTimeout(() => el.remove(), 3200);
  }

  banner(title, sub, danger = false) {
    $('banner').innerHTML = `<b>${title}</b><span>${sub}</span>`;
    $('banner').className = danger ? 'show danger' : 'show';
    clearTimeout(this.bt);
    this.bt = setTimeout(() => { $('banner').className = ''; }, 3000);
  }

  // ---------- Panelen ----------
  open(name) {
    this.panel = name;
    this.actions?.panel(name);
    $('panel').hidden = !name;
    $('tip').hidden = true;
    if (name) this.render();
  }
  toggle(name) { this.open(this.panel === name ? null : name); }

  slot(item, attrs, empty = '') {
    if (!item) return `<div class="slot empty">${empty}</div>`;
    const up = attrs.includes('data-bag') && R.itemPower(item) > (this.g.p.gear[item.slot] ? R.itemPower(this.g.p.gear[item.slot]) : 0);
    return `<button class="slot" ${attrs} style="--c:${RARITIES[item.rarity].color}">${icon(item)}${item.plus ? `<i>+${item.plus}</i>` : ''}${up ? '<em>▲</em>' : ''}</button>`;
  }

  render() {
    if (!this.panel || !this.g) return;
    const { p, d } = this.g;
    const bag = () => `<div class="bag">${Array.from({ length: R.BAG_SIZE }, (_, i) => this.slot(p.bag[i], `data-bag="${p.bag[i]?.id}"`)).join('')}</div>`;
    const head = (t) => `<header><h2>${t}</h2><span class="gold">${fmt(p.gold)} goud</span><button data-close aria-label="Sluiten">✕</button></header>`;
    let html = '';

    if (this.panel === 'inventory') {
      const row = (k) => `<li title="${STATS[k].info}"><span>${STATS[k].name}<small>${STATS[k].info}</small></span><b>${d.total[k]}</b>${p.points ? `<button data-stat="${k}">+</button>` : ''}</li>`;
      html = `${head(`Personage, level ${p.level}`)}<div class="cols"><section>
        <div class="gear">${Object.keys(SLOTS).map((s) => `<div>${this.slot(p.gear[s], `data-gear="${s}"`, SLOT_ICONS[s] || '✊')}<small>${SLOTS[s]}</small></div>`).join('')}</div>
        <p class="points">${p.points ? `Je hebt <b>${p.points}</b> punten te verdelen` : 'Win XP om punten te krijgen'}</p>
        <ul class="stats">${Object.keys(STATS).map(row).join('')}</ul>
        <p class="derived">Schade <b>${fmt(d.dmg)}</b> · Leven <b>${fmt(d.maxHp)}</b> · Pantser <b>${fmt(d.armor)}</b> · Kritiek <b>${fmt(d.crit * 100)}%</b></p>
      </section><section><h3>Tas (${p.bag.length}/${R.BAG_SIZE})</h3>${bag()}<p class="hint">Klik om aan te doen. ▲ is beter dan wat je draagt.</p></section></div>`;
    } else if (this.panel === 'shop') {
      const stock = this.g.shopStock();
      const price = R.potionPrice(p.level);
      html = `${head('Winkel')}<div class="cols"><section><h3>Te koop</h3>
        <button class="row" data-potion ${p.gold < price ? 'disabled' : ''}>🧪 Drankje (je hebt er ${p.potions})<b>${price}</b></button>
        ${stock.map((i, n) => `<button class="row" data-buy="${n}" ${p.gold < R.buyPrice(i) || p.bag.length >= R.BAG_SIZE ? 'disabled' : ''} style="--c:${RARITIES[i.rarity].color}">${icon(i)} <span>${i.name}</span><b>${fmt(R.buyPrice(i))}</b></button>`).join('')}
      </section><section><h3>Jouw tas</h3>${bag()}<p class="hint">Klik op een item om het te verkopen.</p>
        <button class="wide" data-junk>Verkoop alles wat gewoon is</button></section></div>`;
    } else if (this.panel === 'smith') {
      html = `${head('Smid')}<p class="hint">Elke verbetering maakt een item 8% sterker, tot +${R.MAX_PLUS}.</p>
        ${Object.keys(SLOTS).map((s) => {
    const i = p.gear[s];
    if (!i) return `<div class="row off">${SLOTS[s]}: niets aan</div>`;
    const cost = R.upgradePrice(i), max = i.plus >= R.MAX_PLUS;
    return `<button class="row" data-up="${s}" ${max || p.gold < cost ? 'disabled' : ''} style="--c:${RARITIES[i.rarity].color}">${icon(i)} <span>${i.name} +${i.plus}</span><b>${max ? 'max' : `${fmt(cost)} goud`}</b></button>`;
  }).join('')}`;
    } else if (this.panel === 'map') {
      html = `${head('Kaart')}<canvas id="bigmap" width="640" height="640"></canvas>`;
    } else if (this.panel === 'help') {
      html = `${head('Pauze')}<ul class="keys">
        <li><kbd>ZQSD</kbd> lopen, <kbd>◀</kbd> <kbd>▶</kbd> draaien</li><li><kbd>Muis</kbd> rondkijken, <kbd>linkermuisknop</kbd> aanvallen</li>
        <li><kbd>Spatie</kbd> wegduiken: je bent dan even onraakbaar</li><li><kbd>F</kbd> drankje</li><li><kbd>E</kbd> praten, openen, binnengaan</li>
        <li><kbd>I</kbd> personage en tas</li><li><kbd>M</kbd> kaart</li></ul><label class="sens">Muisgevoeligheid <input type="range" id="sens" min="0.3" max="2.5" step="0.1" value="${this.actions.sens()}"></label>
        <button class="wide" data-close>Verder spelen</button><button class="wide" data-full>Volledig scherm aan of uit</button><button class="wide" data-mute>Geluid aan of uit</button><button class="wide bad" data-reset>${this.sure ? 'Zeker? Klik nog eens om alles te wissen' : 'Opnieuw beginnen'}</button><p class="hint">Versie ${__VERSION__}. ${this.actions.report()}</p>`;
    }
    $('panel').innerHTML = html;
    $('panel').className = this.panel;
    if (this.panel === 'map') this.drawMap($('bigmap'), true);
  }

  click(e) {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const { p } = this.g, ds = b.dataset;
    let sure = false;
    if ('close' in ds) return this.open(null);
    if (ds.stat && p.points > 0) { p.points--; p.stats[ds.stat]++; play('coin'); }
    if (ds.bag) {
      const i = p.bag.findIndex((x) => x.id === ds.bag);
      if (this.panel === 'shop') { p.gold += R.sellPrice(p.bag[i]); p.bag.splice(i, 1); play('coin'); } else { R.equip(p, ds.bag); play('loot'); }
    }
    if ('potion' in ds) { p.gold -= R.potionPrice(p.level); p.potions++; play('coin'); }
    if (ds.buy) { const [i] = this.g.stock.splice(+ds.buy, 1); p.gold -= R.buyPrice(i); p.bag.push(i); play('loot'); }
    if ('junk' in ds) { p.bag = p.bag.filter((i) => { if (i.rarity !== 'gewoon') return true; p.gold += R.sellPrice(i); return false; }); play('coin'); }
    if (ds.up) { const i = p.gear[ds.up]; p.gold -= R.upgradePrice(i); i.plus++; play('forge'); }
    if ('full' in ds) this.actions.fullscreen();
    if ('mute' in ds) this.toast(this.actions.mute() ? 'Geluid uit' : 'Geluid aan');
    if ('reset' in ds) { if (this.sure) return this.actions.reset(); sure = true; }
    this.sure = sure;
    $('tip').hidden = true;
    this.g.refresh();
    this.render();
  }

  hover(e) {
    const b = e.target.closest('button'), { p } = this.g;
    const ds = b?.dataset || {};
    const item = ds.bag ? p.bag.find((x) => x.id === ds.bag) : ds.gear ? p.gear[ds.gear] : ds.up ? p.gear[ds.up] : ds.buy ? this.g.stock[+ds.buy] : null;
    $('tip').hidden = !item;
    if (!item) return;
    const worn = p.gear[item.slot];
    const s = R.itemStats(item), ws = worn && worn !== item ? R.itemStats(worn) : null;
    const line = (k, label) => {
      if (!s[k]) return '';
      const diff = ws ? s[k] - (ws[k] || 0) : 0;
      return `<div>${label} <b>${fmt(s[k])}</b>${Math.round(diff) ? ` <span class="${diff > 0 ? 'up' : 'down'}">${diff > 0 ? '+' : ''}${fmt(diff)}</span>` : ''}</div>`;
    };
    $('tip').innerHTML = `<h4 style="color:${RARITIES[item.rarity].color}">${item.name}${item.plus ? ` +${item.plus}` : ''}</h4><small>${RARITIES[item.rarity].name}, item level ${item.ilvl}</small>
      ${line('dmg', 'Schade')}${line('armor', 'Pantser')}${line('hp', 'Leven')}
      ${Object.entries(item.affixes).map(([k, v]) => `<div class="affix">+${v} ${STATS[k].name}</div>`).join('')}
      <div>Kracht van item <b>${R.itemPower(item)}</b>${ws ? ` (je draagt ${R.itemPower(worn)})` : ''}</div>
      ${ds.bag && this.panel === 'shop' ? `<div class="gold">Verkoop voor ${fmt(R.sellPrice(item))} goud</div>` : ''}`;
    const w = $('tip').offsetWidth, h = $('tip').offsetHeight;
    $('tip').style.left = `${Math.min(e.clientX + 16, innerWidth - w - 8)}px`;
    $('tip').style.top = `${Math.min(e.clientY + 16, innerHeight - h - 8)}px`;
  }

  // ---------- Elke frame ----------
  hud() {
    const { p, d, me, area } = this.g;
    const need = R.xpNeeded(p.level);
    const set = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
    $('hp').style.width = `${(me.hp / d.maxHp) * 100}%`;
    $('xp').style.width = `${(p.xp / need) * 100}%`;
    set('hptext', `${Math.ceil(me.hp)} / ${d.maxHp}`);
    set('xptext', `${fmt(p.xp)} / ${fmt(need)} XP`);
    set('lvl', String(p.level));
    set('goldtext', fmt(p.gold));
    set('pots', String(p.potions));
    $('points').hidden = !p.points;
    set('points', `${p.points} punten te verdelen: druk op I`);
    $('vignette').style.opacity = Math.max(me.hurt * 2, me.hp / d.maxHp < 0.3 ? 0.45 : 0);

    const next = Object.entries(ZONES).find(([id]) => !p.bosses.includes(id));
    set('goal', next ? `Doel: versla de baas van ${next[1].dungeon.name} (aanbevolen level ${next[1].dungeon.levels[0]})` : 'Alle bazen verslagen. Kerkers groeien nu met je mee.');

    const t = this.g.near;
    $('prompt').hidden = !t || !!this.panel;
    if (t) $('prompt').innerHTML = `<kbd>E</kbd> ${t.label}: ${t.prompt}`;

    const boss = area.mobs.find((m) => m.boss && m.state !== 'idle');
    $('boss').hidden = !boss;
    if (boss) {
      set('bossname', `${boss.name}, level ${boss.level}`);
      $('bosshp').style.width = `${Math.max(0, boss.hp / boss.maxHp) * 100}%`;
    }
    this.drawMap($('minimap'), false);
  }

  drawMap(cv, big) {
    const { me, area, p } = this.g, c = cv.getContext('2d'), S = cv.width;
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#0e1420';
    c.fillRect(0, 0, S, S);
    const dot = (x, y, r, color) => { c.fillStyle = '#000a'; c.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2); c.fillStyle = color; c.fillRect(x - r, y - r, r * 2, r * 2); };
    let toScreen;
    if (area.kind === 'world') {
      const { cv: img, toPx } = this.map, [px, pz] = toPx(me.x, me.z);
      const view = big ? img.width : 56, k = S / view;
      const ox = big ? 0 : px - view / 2, oz = big ? 0 : pz - view / 2;
      c.drawImage(img, -ox * k, -oz * k, img.width * k, img.height * k);
      toScreen = (x, z) => { const [a, b] = toPx(x, z); return [(a - ox) * k, (b - oz) * k]; };
      if (big) {
        c.font = '24px "Jersey 15"';
        c.textAlign = 'center';
        const label = (t, x, y, col) => { c.lineWidth = 4; c.strokeStyle = '#000c'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
        for (const [zone, x, z] of [['weide', 0, -44], ['bos', -115, 25], ['woestijn', 115, 25], ['vulkaan', 0, -105]]) {
          const Z = ZONES[zone], col = Z.levels[0] > p.level + 1 ? '#ff8a7a' : '#fff';
          label(Z.name, ...toScreen(x, z), col);
          const [a, b] = toScreen(x, z);
          label(`level ${Z.levels[0]} tot ${Z.levels[1]}`, a, b + 23, col);
        }
        label('Dorp', ...toScreen(0, 12), '#ffe08a');
      }
    } else {
      const { map, seen } = area, k = big ? S / Math.max(map.w, map.h) : S / 40;
      const ox = big ? 0 : me.x / TILE - 20, oz = big ? 0 : me.z / TILE - 20;
      c.fillStyle = '#7f8aa3';
      for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (map.open[y * map.w + x] && seen[y * map.w + x]) c.fillRect((x - ox) * k, (y - oz) * k, k + 0.5, k + 0.5);
      toScreen = (x, z) => [(x / TILE - ox) * k, (z / TILE - oz) * k];
    }
    const visible = (o) => area.kind === 'world' || area.seen[Math.floor(o.z / TILE) * area.map.w + Math.floor(o.x / TILE)];
    for (const t of area.things) {
      if (t.type === 'dungeon') dot(...toScreen(t.x, t.z), big ? 6 : 4, p.bosses.includes(t.zone) ? '#6dff7a' : '#c56bff');
      else if (t.type === 'exit' && visible(t)) dot(...toScreen(t.x, t.z), 4, '#7fd0ff');
      else if (t.type === 'chest' && !t.opened && !big && visible(t)) dot(...toScreen(t.x, t.z), 3, '#ffcf3e');
    }
    if (!big) for (const m of area.mobs) if (visible(m)) dot(...toScreen(m.x, m.z), m.boss ? 4 : 2, '#ff4a3a');
    // Jij: een pijl in je kijkrichting.
    const [ax, ay] = toScreen(me.x, me.z), r = big ? 13 : 9;
    c.save();
    c.translate(ax, ay);
    c.rotate(Math.PI - me.face);
    c.beginPath();
    c.moveTo(0, -r); c.lineTo(r * 0.7, r * 0.7); c.lineTo(0, r * 0.3); c.lineTo(-r * 0.7, r * 0.7);
    c.closePath();
    c.lineWidth = 3; c.strokeStyle = '#000'; c.stroke();
    c.fillStyle = '#fff'; c.fill();
    c.restore();
  }

  compass(c, write, cx) {
    const { me, p } = this.g, W = Math.min(210, innerWidth * 0.16);
    c.fillStyle = '#0b0910b0';
    c.fillRect(cx - W, 16, W * 2, 30);
    const put = (a, label, color, size) => {
      const d = Math.atan2(Math.sin(me.face - a), Math.cos(me.face - a)) / 1.4;
      if (Math.abs(d) < 1) write(label, cx + d * (W - 12), 38, size, color);
      return d;
    };
    for (const [l, a] of [['N', Math.PI], ['O', Math.PI / 2], ['Z', 0], ['W', -Math.PI / 2]]) put(a, l, '#cfc8ba', 15);
    const next = Object.entries(ZONES).find(([id]) => !p.bosses.includes(id));
    const goals = [['Dorp', 0, 0, '#7fd0ff']];
    if (next) goals.push([next[1].dungeon.name, next[1].dungeon.x, next[1].dungeon.z, '#d99bff']);
    goals.forEach(([name, x, z, color], i) => {
      const dist = Math.hypot(x - me.x, z - me.z);
      if (dist < 9) return;
      const d = put(Math.atan2(x - me.x, z - me.z), '◆', color, 17), side = d > 1 ? ' ▶' : '';
      write(`${d < -1 ? '◀ ' : ''}${name} ${Math.round(dist)} m${side}`, cx, 66 + i * 21, 15, color);
    });
  }

  overlay(camera) {
    const cv = $('overlay'), c = this.ctx, { g } = this;
    if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
    c.clearRect(0, 0, cv.width, cv.height);
    c.textAlign = 'center';
    c.lineJoin = 'round';
    const project = (x, y, z) => {
      this.v.set(x, y, z).project(camera);
      return this.v.z < 1 ? [(this.v.x * 0.5 + 0.5) * cv.width, (0.5 - this.v.y * 0.5) * cv.height] : null;
    };
    const write = (t, x, y, size, color) => {
      c.font = `${Math.round(size * 1.25)}px "Jersey 15"`;
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(0,0,0,.75)';
      c.strokeText(t, x, y);
      c.fillStyle = color;
      c.fillText(t, x, y);
    };
    for (const m of g.area.mobs) {
      const d = Math.hypot(m.x - g.me.x, m.z - g.me.z);
      if (m.boss || d > 17 || !g.area.los(g.me.x, g.me.z, m.x, m.z)) continue;
      const s = project(m.x, m.y + 2.5 * m.model.scale.y * (m.def.model.kind === 'humanoid' ? 1 : 0.65), m.z);
      if (!s) continue;
      const gap = m.level - g.p.level;
      write(`${gap >= 5 ? '☠ ' : ''}${m.name} ${m.level}`, s[0], s[1] - 6, 14, m.elite ? '#ffcf3e' : gap >= 5 ? '#ff5a4a' : gap >= 2 ? '#ffb05a' : '#ffffff');
      c.fillStyle = 'rgba(0,0,0,.75)';
      c.fillRect(s[0] - 27, s[1] - 1, 54, 7);
      c.fillStyle = '#e5402f';
      c.fillRect(s[0] - 25, s[1] + 1, 50 * Math.max(0, m.hp / m.maxHp), 3);
    }
    for (const t of g.area.things) {
      if (t.opened || Math.hypot(t.x - g.me.x, t.z - g.me.z) > 16) continue;
      if (t.type === 'exit' && !g.area.los(g.me.x, g.me.z, t.x, t.z)) continue;
      const s = project(t.x, g.area.heightAt(t.x, t.z) + (t.type === 'dungeon' ? 6.6 : t.type === 'chest' ? 1.7 : 3.4), t.z);
      if (s) write(t.label, s[0], s[1], 15, '#ffe9b0');
    }
    const { me } = g, cx = cv.width / 2, cy = cv.height / 2;
    if (!this.panel && !me.dead) {
      // Richtkruis
      c.fillStyle = '#000a';
      c.fillRect(cx - 9, cy - 2, 18, 4); c.fillRect(cx - 2, cy - 9, 4, 18);
      c.fillStyle = '#fff';
      c.fillRect(cx - 8, cy - 1, 16, 2); c.fillRect(cx - 1, cy - 8, 2, 16);
      if (g.marks.some((k) => Math.hypot(k.x - me.x, k.z - me.z) < k.r + 0.2)) write('Ontwijk!', cx, cy + 70, 30, '#ff5a3a');
    }
    if (me.hurtFrom) { // rode boog aan de kant waar de klap vandaan kwam
      c.globalAlpha = me.hurtFrom.t;
      c.strokeStyle = '#ff3a2a';
      c.lineWidth = 12;
      c.beginPath();
      const a = me.face - me.hurtFrom.a - Math.PI / 2;
      c.arc(cx, cy, 120, a - 0.4, a + 0.4);
      c.stroke();
      c.globalAlpha = 1;
    }
    if (g.area.kind === 'world') this.compass(c, write, cx);
    for (const t of g.texts) {
      const s = project(t.x, t.y + t.t * 1.6, t.z);
      if (!s) continue;
      c.globalAlpha = Math.min(1, (0.9 - t.t) * 3);
      write(t.str, s[0], s[1], t.size, t.color);
      c.globalAlpha = 1;
    }
  }
}
