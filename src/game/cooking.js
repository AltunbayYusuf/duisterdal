// Koken, proviand eten, vis verkopen en hengels kopen.
import * as R from './rules.js';
import { FISH, RECIPES, RODS, DISH_TIME } from '../data/fish.js';
import { pay } from './town.js';
import { checkReady, onEvent } from './quests.js';

export const fishIn = (p) => Object.keys(p.pantry).filter((k) => FISH[k] && p.pantry[k] > 0);
const cheapFirst = (p) => fishIn(p).sort((a, b) => FISH[a].price - FISH[b].price);
/** Hoeveel heb je van een ingrediënt; 'vis' telt elke vis mee. */
export const have = (p, k) => (k === 'vis' ? fishIn(p).reduce((s, f) => s + p.pantry[f], 0) : p.pantry[k] || 0);
export const canCook = (p, id) => Object.entries(RECIPES[id].need).every(([k, n]) => have(p, k) >= n);

const use = (p, k, n) => { p.pantry[k] -= n; if (p.pantry[k] <= 0) delete p.pantry[k]; };
/** home: in je eigen keuken blijft er soms een portie over. */
export function cook(g, id, home = false) {
  const { p } = g, r = RECIPES[id];
  if (!canCook(p, id)) return g.sound('nope');
  for (const [k, n] of Object.entries(r.need)) {
    if (k !== 'vis') { use(p, k, n); continue; }
    // Eender welke vis: neem telkens de goedkoopste, zodat een zeldzame vangst niet in de pan verdwijnt.
    for (let i = 0; i < n; i++) use(p, cheapFirst(p)[0], 1);
  }
  const extra = home && Math.random() < 0.3;
  p.dishes[id] = (p.dishes[id] || 0) + (extra ? 2 : 1);
  const fresh = !p.cooked[id];
  p.cooked[id] = (p.cooked[id] || 0) + 1;
  g.tally('cooked');
  g.gainXp(Math.round(R.xpNeeded(p.level) * (fresh ? 0.04 : 0.012)));
  g.sound('cook');
  g.ui.msg(extra ? `${r.name} is klaar, en er is genoeg voor twee porties!` : `${r.name} is klaar. Eet het op vanuit je tas (I).`, '#ffcf8a');
  onEvent(g, 'cook');
  checkReady(g);
  g.changed();
}
export function eatDish(g, id) {
  const { p } = g, r = RECIPES[id];
  if (!p.dishes[id] || g.me.dead) return;
  if (--p.dishes[id] <= 0) delete p.dishes[id];
  p.food = { id, name: r.name, bonus: r.bonus(p.level), until: p.time + DISH_TIME, time: DISH_TIME };
  g.heal(g.d.maxHp * 0.3, true);
  g.sound('eat');
  g.ui.msg(`${r.name}: ${r.text(p.level)}, twintig minuten lang.`, '#ffcf8a');
  g.changed();
}

// ---------- Bij visser Teun ----------
export function sellFish(g, id, n = 1) {
  const { p } = g, k = Math.min(n, p.pantry[id] || 0);
  if (!FISH[id] || k <= 0) return 0;
  use(p, id, k);
  const sum = R.cash(p, FISH[id].price * k);
  p.gold += sum;
  g.tally('gold', sum);
  g.sound('coin');
  g.changed();
  return sum;
}
/** Verkoopt alles behalve epische en legendarische vissen. */
export function sellCatch(g) {
  let sum = 0;
  for (const id of fishIn(g.p)) if (FISH[id].rare < 2) sum += sellFish(g, id, 999);
  if (sum) g.ui.msg(`Je vangst brengt ${sum} goud op.`, '#ffcf3e');
}
export function buyRod(g, n) {
  const { p } = g, r = RODS[n];
  if (!r?.price || p.rod >= n || p.level < r.level || !pay(g, r.price)) return;
  p.rod = n;
  g.sound('equip');
  g.ui.banner(r.name, r.text, r.color);
  g.changed();
}
