// De sfeer van een plek: kleur van de lucht, mist, wolken, weer en wat er rondzweeft.
import { ZONES } from '../data/zones.js';
import { blend, shade } from '../gfx/build.js';
import { clamp, rand } from '../core/util.js';
import { ISLE, ISLES, looks } from '../isles/index.js';
import { onPaper, paper, tint } from './kleur.js';

// [helder tot, mist vanaf, bewolking, grondmist, in de lucht]
const PLACE = {
  weide: [55, 330, 0.38, 0, { pluis: 0.8 }],
  bos: [22, 170, 0.55, 0.3, { blad: 1 }],
  moeras: [10, 110, 0.6, 0.62, { spoor: 1 }],
  woestijn: [70, 330, 0.2, 0, { zand: 0.35 }],
  sneeuw: [40, 260, 0.45, 0.1, { sneeuw: 1 }],
  vulkaan: [24, 190, 0.6, 0.25, { as: 1 }],
  schaduw: [18, 140, 0.55, 0.5, { schaduw: 1 }],
  ...looks('place'),
};
const CLOUD = { vulkaan: '#6a4a46', schaduw: '#5a4a86', moeras: '#b8c0a0', bos: '#c8d8d0', ...looks('cloud') };

/** Weer per gebied: kans dat het omslaat en wat er dan komt. */
const WEATHER = {
  weide: { regen: 0.22, onweer: 0.06 }, bos: { regen: 0.28, onweer: 0.08 }, moeras: { regen: 0.38, onweer: 0.12 },
  woestijn: { zandstorm: 0.25 }, sneeuw: { sneeuwstorm: 0.32 }, vulkaan: { asregen: 0.3 }, schaduw: { onweer: 0.25 },
  ...looks('weather'),
};
export const WEATHER_NAME = { regen: 'Het begint te regenen', onweer: 'Er komt onweer aan', zandstorm: 'Een zandstorm steekt op', sneeuwstorm: 'Een sneeuwstorm steekt op', asregen: 'Het regent as', ...Object.fromEntries(ISLES.flatMap((i) => Object.entries(i.look.skies || {}).map(([k, s]) => [k, s.say]))) };

/** Hoeveel licht er vanzelf is in een kerker; donkere muren hebben meer nodig. */
const INDOOR = { cave: 1.7, nest: 2.9, temple: 1.8, tomb: 1.4, ice: 1.05, fire: 2.7, shadow: 2.8, ...Object.fromEntries(ISLES.map((i) => [i.zone.dungeon.theme, i.look.indoor])) };

/** Laat het weer af en toe veranderen. */
export function updateWeather(g, dt) {
  const w = (g.weather ||= { kind: 'helder', left: 160 });
  if (g.dungeon) return;
  w.left -= dt;
  if (w.left <= 0 || (w.kind !== 'helder' && !(w.kind in WEATHER[g.zone]))) {
    const was = w.kind;
    let r = Math.random();
    if (g.p.vuren.includes(g.zone)) r *= 2.2; // het grote vuur houdt de storm op afstand
    w.kind = 'helder';
    if (was === 'helder') for (const [k, p] of Object.entries(WEATHER[g.zone])) if ((r -= p) < 0) { w.kind = k; break; }
    w.left = w.kind === 'helder' ? rand(120, 260) : rand(60, 130);
    if (w.kind !== 'helder') g.ui.msg(WEATHER_NAME[w.kind], '#bcd4ea');
  }
  if (w.kind === 'onweer' && (w.bolt = (w.bolt ?? 6) - dt) <= 0) {
    w.bolt = rand(5, 16);
    g.stage.sky.flash = 1;
    g.after(rand(0.4, 1.8), () => g.sound('thunder'));
  }
}

export function moodFor(g, snap = false) {
  const m = moodOf(g, snap);
  if (!onPaper(g)) return m;
  // Zonder potlood is de lucht papier. Pas met blauw wordt het echt lucht
  m.paper = paper(g);
  if (!m.indoor) { const b = tint(g, 2), a = (tint(g, 0) + tint(g, 1) + b) / 3; m.sky = blend('#e9e0cc', m.sky, b); m.fog = blend('#efe8d8', m.fog, a); m.cloud = blend('#ffffff', m.cloud, a); }
  return m;
}
function moodOf(g, snap) {
  const dry = !g.sub && !g.dungeon && g.world?.land.deep && g.hero.y < -3.4; // in de stolp
  if (dry || (g.sub && (g.dungeon ? g.dungeon.flood : g.world.land.deep))) { // onder water
    const n = g.dungeon ? 0.1 : g.night, d = clamp(-g.hero.y / 14, 0, 1);
    return { sky: blend('#6ae4e8', '#0e3458', n), fog: blend(blend('#3ab4c4', '#1f86a2', d), '#0a2a46', n), cloud: '#ffffff', near: 2, far: g.dungeon ? 44 : 66 - n * 18, cover: 0, mist: [0, 0, 1], light: 0.85, rain: 0, air: dry ? { stof: 0.3 } : { plankton: 1, luchtbel: 1 }, wind: dry ? 0.5 : 1.7, snap, ...(g.dungeon && { indoor: true, ambient: 2.4 }) };
  }
  if (g.dungeon) {
    const { def, theme, dim = 1 } = g.dungeon, boss = g.inBossRoom;
    return { sky: theme.sky || blend(def.light, '#ffffff', 0.5), fog: shade(def.wall, 0.1), near: 9, far: boss ? 62 : 48, light: 1, cover: 0, mist: [0, 0, 1], indoor: true, ambient: INDOOR[def.theme] * (boss ? 1.25 : 1) * (g.mods.has('donker') ? 0.45 : 1) * dim, dim, air: theme.air, lamp: theme.lamp ?? 1.05, mirror: boss ? g.dungeon.mirror : undefined, snap: true };
  }
  const z = ZONES[g.zone], [near, far, cover, mist, air] = PLACE[g.zone], w = g.weather?.kind, out = { ...air };
  const own = ISLE[g.zone]?.look.skies?.[w] || {}; // weer dat alleen op dat eiland bestaat
  Object.assign(out, own.air);
  const wet = w === 'regen' || w === 'onweer' ? 1 : 0, storm = w === 'sneeuwstorm' || w === 'zandstorm' || w === 'asregen' ? 1 : 0;
  if (wet) { out.regen = w === 'onweer' ? 1 : 0.75; delete out.pluis; }
  if (w === 'sneeuwstorm') { out.storm = 1; out.sneeuw = 0; }
  if (w === 'zandstorm') out.zand = 1;
  if (w === 'asregen') out.as = 1;
  if (g.night > 0.4) { delete out.pluis; if (!wet && (g.zone === 'weide' || g.zone === 'bos')) out.vuurvlieg = 1; }
  if (g.indoors) for (const k of Object.keys(out)) delete out[k]; // binnen regent het niet
  if (g.world?.land.float && !g.world.frozen && g.hero.y < -1.4) return { sky: '#ffffff', fog: '#f4f9ff', cloud: '#ffffff', near: 0.4, far: 13, cover: 1, mist: [0, 0, 1], light: 1, rain: 0, air: {}, wind: 1, snap: true }; // midden in een wolk
  return {
    sky: own.sky || z.sky, fog: own.fog || z.fog, cloud: CLOUD[g.zone], near: near * (storm ? 0.25 : own.near ?? 1), far: far * (storm ? 0.42 : own.far ?? 1), cover: cover + storm * 0.25, mist: [mist, -1, 5],
    light: g.zone === 'sneeuw' ? 0.85 : g.zone === 'woestijn' ? 0.92 : 1, rain: wet, air: out, wind: wet || storm ? 2 : 1, snap,
  };
}
