// Het startscherm: drie bewaarplekken, een naam en een class kiezen.
import { CLASSES } from '../data/classes.js';
import { WEAPONS } from '../data/items.js';
import { OUTPOSTS, WORLD } from '../data/zones.js';
import { newPlayer, respec } from '../game/rules.js';
import { SLOTS_N, copyAge, deleteSlot, loadSlot, readCopy, saveCopy, saveSlot } from '../core/save.js';
import { heroModel } from '../gfx/gear.js';
import { drawModel, skillColor, skillIcon } from '../gfx/icons.js';
import { button } from './parts.js';
import { escapeHtml as esc } from '../core/util.js';

const played = (s) => (s < 3600 ? `${Math.max(1, Math.round(s / 60))} min gespeeld` : `${(s / 3600).toFixed(1).replace('.', ',')} uur gespeeld`);

export class Title {
  /** start(nummer, speler) wordt aangeroepen als iemand gaat spelen. */
  constructor(el, start) {
    Object.assign(this, { el, start, view: 'plekken', sure: 0, cls: 'krijger', name: '' });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) { this[b.dataset.do]?.(b.dataset.arg); } });
    el.addEventListener('input', (e) => { if (e.target.id === 'name') this.name = e.target.value; });
    el.addEventListener('change', async (e) => { if (e.target.id === 'copy' && e.target.files[0]) this.read(await e.target.files[0].text()); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && this.view === 'nieuw') this.begin(); });
    this.saves = Array.from({ length: SLOTS_N }, (_, i) => loadSlot(i + 1));
    this.render();
  }

  render() {
    const head = `<h1>Duisterdal</h1>`;
    this.el.innerHTML = head + (this.view === 'nieuw' ? this.create() : this.slots()) + `<small class="ver">Versie ${__VERSION__}</small>`;
    this.canvases = [...this.el.querySelectorAll('canvas[data-hero]')];
    for (const c of this.canvases) this.draw(c);
    if (this.view === 'nieuw' && !this.old) this.el.querySelector('#name')?.focus();
  }
  draw(c) {
    const id = c.dataset.hero, p = CLASSES[id] ? newPlayer(id) : this.saves[id - 1];
    drawModel(c, heroModel(p), `titel${id}${p.cls}`, 0.4);
  }

  slots() {
    return `<p>Eén eiland, een zee vol onbekend land, en een put zonder bodem.</p><div class="slots">${this.saves.map((p, i) => {
      const n = i + 1;
      if (!p) return `<div class="save empty"><b>Plek ${n}</b><span>${this.bad === n ? 'Dit bestand is geen kopie van Duisterdal' : 'Nog leeg'}</span>${button('Nieuw avontuur', 'nieuw', n, { cls: 'gold' })}${button('Reservekopie laden', 'laad', n, { cls: 'plain' })}</div>`;
      const c = CLASSES[p.cls];
      return `<div class="save"><canvas data-hero="${n}" width="150" height="190"></canvas><b>${esc(p.name)}</b><span>Level ${p.level}${p.needsClass ? ', kies nog een class' : ` ${c.name.toLowerCase()}`}</span><small>${p.needsClass ? 'Je spel uit de vorige versie' : `${p.home === 'dorp' ? 'Duisterdal' : OUTPOSTS[p.home]?.name || 'Duisterdal'}, ${p.bosses.length}/${WORLD.length} eindbazen, ${played(p.time)}`}</small><small class="copy">${p.needsClass ? '' : p.copied ? `Reservekopie ${copyAge(p)}` : 'Nog geen reservekopie'}</small>${button('Verder spelen', 'verder', n, { cls: 'gold' })}<div class="pair">${p.needsClass ? '' : button('Kopie bewaren', 'kopie', n, { cls: 'plain' })}${button(this.sure === n ? 'Zeker? Dit kan niet terug' : 'Wissen', 'wis', n, { cls: this.sure === n ? 'bad' : 'plain' })}</div></div>`;
    }).join('')}</div><input id="copy" type="file" accept=".json,application/json" hidden>`;
  }

  create() {
    const c = CLASSES[this.cls];
    return `<p>${this.old ? `Welkom terug! Je bent nog level ${this.old.level} en je hebt al je spullen nog. Kies een class, dan verdeel je daarna je punten.` : 'Kies wie je wilt zijn. Je kunt later in het dorp nog wisselen.'}</p>
      <div class="classes">${Object.entries(CLASSES).map(([id, k]) => `<button class="class${id === this.cls ? ' on' : ''}" data-do="kies" data-arg="${id}" style="--c:${k.color}"><canvas data-hero="${id}" width="150" height="190"></canvas><b>${k.name}</b></button>`).join('')}</div>
      <div class="about"><p>${c.desc}</p><small>Sterk met ${c.affinity.map((w) => WEAPONS[w].name.toLowerCase()).join(', ')}</small><div class="skillrow">${c.skills.map((s) => `<div><img src="${skillIcon(s.id)}" style="--bg:${skillColor(s.id)}" alt=""><span><b>${s.name}</b><small>${s.text(1)}</small></span></div>`).join('')}</div><small>Elk soort wapen geeft je er nog een eigen vaardigheid bij.</small></div>
      <div class="row center"><label class="name">Naam <input id="name" maxlength="16" placeholder="Held" value="${esc(this.name)}" autocomplete="off" spellcheck="false"></label>${button('Begin je avontuur', 'begin', '', { cls: 'gold big' })}${button('Terug', 'terug', '', { cls: 'plain' })}</div>`;
  }

  // Knoppen
  nieuw(n) { this.n = Number(n); this.old = null; this.view = 'nieuw'; this.render(); }
  terug() { this.view = 'plekken'; this.sure = 0; this.render(); }
  kies(c) { this.cls = c; this.render(); }
  verder(n) {
    const p = this.saves[n - 1];
    if (!p.needsClass) return this.start(Number(n), p);
    this.n = Number(n);
    this.old = p;
    this.name = '';
    this.view = 'nieuw';
    this.render();
  }
  /** Reservekopie als bestand bewaren, of er een laden op een lege plek. */
  kopie(n) { const p = this.saves[n - 1]; saveCopy(p); saveSlot(Number(n), p); this.render(); }
  laad(n) { this.n = Number(n); this.bad = 0; this.el.querySelector('#copy').click(); }
  read(text) {
    const p = readCopy(text);
    if (p) { this.saves[this.n - 1] = p; saveSlot(this.n, p); } else this.bad = this.n;
    this.render();
  }
  wis(n) {
    n = Number(n);
    if (this.sure !== n) { this.sure = n; return this.render(); }
    deleteSlot(n);
    this.saves[n - 1] = null;
    this.sure = 0;
    this.render();
  }
  begin() {
    const name = this.name.trim() || 'Held';
    let p = newPlayer(this.cls, name);
    if (this.old) {
      // Oud spel: level, gear en bazen blijven, punten mogen opnieuw verdeeld worden.
      p = this.old;
      const fresh = newPlayer(this.cls, name);
      p.name = name;
      delete p.needsClass;
      respec(p, this.cls);
      if (!p.gear.offhand || p.gear.offhand.ilvl <= 1) p.gear.offhand = fresh.gear.offhand;
      const mine = p.gear.weapon;
      if (!mine || !CLASSES[this.cls].affinity.includes(mine.kind)) { if (mine) p.bag.push(mine); p.gear.weapon = fresh.gear.weapon; p.gear.weapon.ilvl = Math.max(1, Math.min(p.level, mine?.ilvl || 1)); }
    }
    saveSlot(this.n, p);
    this.start(this.n, p);
  }
}
