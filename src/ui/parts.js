// Bouwstenen voor de schermen: vakjes met voorwerpen en de uitleg die erbij verschijnt.
import * as R from '../game/rules.js';
import { AFFIXES, OFFHANDS, RARITIES, SETS, TYPE_NAMES, UNIQUES, WEAPONS } from '../data/items.js';
import { CRAFTS, SPOILS, spoilSource, spoilValue } from '../data/spoils.js';
import { BOSSES, GIANTS, MOBS } from '../data/mobs.js';
import { CLASSES } from '../data/classes.js';
import { ARMS, armRank } from '../data/arms.js';
import { itemColor } from '../game/loot.js';
import { sellFactor } from '../game/village.js';
import { itemIcon, spoilIcon, thingIcon } from '../gfx/icons.js';
import { escapeHtml as esc, fmt } from '../core/util.js';

export const num = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');
export const dps = (d) => (d.dmg / d.weapon.speed) * d.hasteMult * (1 + d.crit * (d.critMult - 1));

/**
 * Vakje met een voorwerp. o: { do, arg, sel, up, p }. Met de speler `p` erbij komt er een pijltje op als je er sterker van wordt,
 * en zie je of je het level al hebt om het te dragen.
 */
export function slot(item, o = {}) {
  if (!item) return `<div class="slot empty">${o.empty || ''}</div>`;
  const high = o.p && !R.canWear(o.p, item), up = o.up ?? (o.p && R.wouldHelp(o.p, item));
  return `<button class="slot r-${item.rarity}${o.sel ? ' sel' : ''}${item.lock ? ' lock' : ''}${high ? ' high' : ''}" style="--c:${itemColor(item)}" data-item="${item.id}"${o.do ? ` data-do="${o.do}" data-arg="${o.arg ?? item.id}"` : ''}><img src="${itemIcon(item)}" alt="${esc(item.name)}">${item.plus ? `<i>+${item.plus}</i>` : ''}${up ? '<em></em>' : ''}<small>${item.ilvl}</small></button>`;
}

/** Vakje met buit. o: { do, n } */
export const spoilSlot = (p, id, o = {}) => `<button class="slot${p.kept[id] ? ' lock' : ''}" style="--c:${RARITIES[SPOILS[id].rare].color}" data-spoil="${id}"${o.do ? ` data-do="${o.do}" data-arg="${o.arg ?? id}"` : ''}><img src="${spoilIcon(id)}" alt="${esc(SPOILS[id].name)}"><i>${o.n ?? p.spoils[id]}</i></button>`;
/** Uitleg van een stuk buit: waar het vandaan komt, wat het waard is en wat je ermee kunt. */
export function describeSpoil(p, id, hint = '') {
  const s = SPOILS[id], n = p.spoils[id] || 0, from = spoilSource(id).map((m) => MOBS[m].name), t = s.trophy, v = spoilValue(id) * sellFactor(p), makes = Object.keys(CRAFTS).filter((c) => CRAFTS[c].need[id]);
  return `<h4 style="color:${RARITIES[s.rare].color}">${esc(s.name)}</h4><small>${RARITIES[s.rare].name}, ${t ? `trofee van ${esc((GIANTS[t] || BOSSES[t]).name)}` : from.length ? `van: ${esc(from.join(', '))}` : 'uit schatkisten en van schatgoblins'}</small>
    <p class="price">${coin(Math.floor(v + 1e-6))}${n > 1 ? `<small> per stuk, samen ${fmt(Math.floor(v * n + 1e-6))}</small>` : ''}</p>${makes.length ? `<p>Bram maakt er dit van: ${makes.map((c) => `<b>${esc(craftName(c))}</b>`).join(', ')}.</p>` : '<p class="dim">Alleen goed om te verkopen.</p>'}
    ${p.kept[id] ? '<p class="dim">Op slot: gaat niet mee als je alles verkoopt.</p>' : ''}${hint ? `<p class="dim">${hint}</p>` : ''}`;
}
/** Naam van een recept, los van je class. */
export const craftName = (id) => { const c = CRAFTS[id]; return c.set ? `set ${SETS[c.set].name}` : c.of ? `${{ weapon: 'wapen', offhand: 'linkerhand' }[c.slot]} ${c.of}` : c.name; };

const row = (k, v) => {
  const a = AFFIXES[k], n = `+${num(v)}${a.pct ? '%' : ''}`;
  return `<li>${n} ${a.name}</li>`;
};
const base = (item) => {
  const s = R.itemStats(item), out = [];
  if (s.dmg) { const w = WEAPONS[item.kind]; out.push(`<b>${Math.round(s.dmg)}</b> schade per klap`, `${num(1 / w.speed)} klappen per seconde`); }
  if (s.armor) out.push(`<b>${Math.round(s.armor)}</b> pantser`);
  if (s.hp) out.push(`<b>${Math.round(s.hp)}</b> leven`);
  if (s.mana) out.push(`<b>${Math.round(s.mana)}</b> mana`);
  if (s.spell) out.push(`<b>+${num(s.spell)}%</b> schade van vaardigheden`);
  if (s.haste) out.push(`<b>+${num(s.haste)}%</b> aanvalssnelheid`);
  if (s.critdmg) out.push(`<b>+${num(s.critdmg)}%</b> kritieke schade`);
  if (s.dmgPct) out.push(`<b>+${num(s.dmgPct)}%</b> schade`);
  return out.map((x) => `<li>${x}</li>`).join('');
};

/** Verschil als je dit voorwerp zou dragen in plaats van wat je nu draagt. */
export function compare(p, item) {
  const at = R.slotFor(p, item), a = R.derive(p), b = R.derive({ ...p, gear: { ...p.gear, [at]: item } });
  return [['schade per seconde', dps], ['kracht van vaardigheden', (d) => d.power], ['leven', (d) => d.maxHp], ['mana', (d) => d.maxMana], ['pantser', (d) => d.armor], ['kritieke kans', (d) => d.crit * 100, '%'], ['afkoeltijd', (d) => -(1 - d.cdMult) * 100, '%'], ['loopsnelheid', (d) => (d.moveSpeed / 6.6) * 100, '%']]
    .map(([n, f, u = '']) => { const v = f(b) - f(a); return Math.abs(v) < (u ? 0.05 : 0.5) ? '' : `<li class="${(n === 'afkoeltijd' ? -v : v) > 0 ? 'up' : 'down'}">${v > 0 ? '+' : '-'}${u ? num(Math.abs(v)) : fmt(Math.abs(v))}${u} ${n}</li>`; }).join('');
}

/** Vanaf welk level je het draagt, en hoe sterk het is vergeleken met gewone gear. Zeldzaam is mooi, maar het level telt het zwaarst. */
function strength(p, item) {
  const need = R.needLevel(item), v = Math.round(R.itemPower(item, p.cls)), plain = item.rarity === 'gewoon' && !item.plus && !item.ench;
  return `<p class="need${p.level < need ? ' bad' : ''}">Vanaf level <b>${need}</b>${p.level < need ? `, jij bent level ${p.level}` : ''}</p>${plain ? '' : `<p class="power">Zo sterk als een gewoon stuk van level <b>${v}</b></p>`}`;
}

/** Volledige uitleg van een voorwerp. o: { worn, price, essence, hint } */
export function describe(p, item, o = {}) {
  const r = RARITIES[item.rarity], u = UNIQUES[item.unique], s = SETS[item.set], w = WEAPONS[item.kind], own = !w || CLASSES[p.cls].affinity.includes(item.kind), n = s ? R.setCounts(p)[item.set] || 0 : 0;
  return `<h4 style="color:${itemColor(item)}">${esc(item.name)}${item.plus ? ` +${item.plus}` : ''}</h4>
    <small>${r.name}${s ? ', setdeel' : ''} · ${(w || OFFHANDS[item.kind])?.name || TYPE_NAMES[item.slot]}</small>${strength(p, item)}
    <ul>${base(item)}</ul><ul class="affix">${Object.entries(item.affixes).map(([k, v]) => row(k, v)).join('')}${item.ench ? row(item.ench.key, item.ench.val).replace('<li>', '<li class="ench">Betovering: ') : ''}</ul>
    ${u ? `<p class="unique">${u.text}</p>` : ''}
    ${w && !o.of ? `<p class="arm"><b>${ARMS[item.kind].name}</b> <kbd>C</kbd> ${ARMS[item.kind].text(Math.max(1, armRank(p.level)))}</p>` : ''}
    ${s ? `<p class="set"><b>${s.name} (${n}/5)</b>${Object.entries(s.text).map(([k, t]) => `<span class="${n >= k ? 'on' : ''}">${k} delen: ${t}</span>`).join('')}</p>` : ''}
    ${item.craft ? '<p class="dim">Gemaakt door Smid Bram, van je eigen buit.</p>' : ''}
    ${w && !own ? `<p class="down">Een ${CLASSES[p.cls].name.toLowerCase()} is hier minder goed mee.</p>` : ''}
    ${o.worn ? `<p class="dim">${o.of ? `${o.of} draagt dit nu.` : 'Dit draag je nu.'}</p>` : `<ul class="cmp">${compare(p, item) || '<li class="dim">Even goed als wat je nu draagt</li>'}</ul>`}
    ${o.price ? `<p class="price">${coin(o.price)}</p>` : o.worth ? `<p class="price"><small>Waard bij verkoop</small> ${coin(R.cash(p, R.sellPrice(item)))}</p>` : ''}${item.lock ? '<p class="dim">Op slot: wordt niet verkocht of afgebroken.</p>' : ''}${o.hint ? `<p class="dim">${o.hint}</p>` : ''}`;
}
export const coin = (n) => `<span class="coin"><img src="${thingIcon('goud')}" alt="">${fmt(n)}</span>`;
export const ess = (n) => `<span class="coin ess"><img src="${thingIcon('essentie')}" alt="">${fmt(n)}</span>`;
export const cost = (gold, essence, p) => `<span class="${p && (p.gold < gold || p.essence < (essence || 0)) ? 'poor' : ''}">${coin(gold)}${essence ? ess(essence) : ''}</span>`;
export const button = (label, act, arg = '', o = {}) => `<button class="btn ${o.cls || ''}" data-do="${act}" data-arg="${arg}"${o.off ? ' disabled' : ''}${o.tip ? ` data-tip="${esc(o.tip)}"` : ''}>${label}</button>`;
export const meter = (a, b) => `<div class="meter" style="--v:${Math.min(1, a / b)}"><span>${fmt(a)} / ${fmt(b)}</span></div>`;
