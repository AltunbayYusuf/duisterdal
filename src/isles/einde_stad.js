// Wat je op Het Einde kunt aanraken en meemaken: de drie kleurpotloden, de stekker van de lamp, de briefjes van de Maker, een
// slok koffie, de verrekijker, de schrijfmachine en het papieren vliegtuig.
import { pick, rand } from '../core/util.js';
import { flow, PENS, PEN_COLOR, pour } from '../game/kleur.js';
import { onEvent } from '../game/quests.js';
import { drop } from '../game/loot.js';

const { PI, abs, hypot } = Math, YELLOW = '#ffe45a', INKT = '#b8c4e8';
/** De briefjes die de Maker overal heeft laten hangen. */
export const NOTES = [
  ['Zondag', 'Idee: een spel. Klein beginnen. Echt klein, deze keer.', 'Eén dorp, één bos, één kerker. Niet meer.'],
  ['Afgekeurd', 'Bloedmaan: NOG NIET. Eerst testen.', 'Meteoren: NOG NIET. Eerst testen.', 'Aanval op het dorp: NOG NIET!', 'Dansende varkens: waarom eigenlijk niet?'],
  ['Schaal 1 op 100', 'Het past niet meer op één tafel. Ik heb er een tafel bij gekocht.', 'De tovenaar uit de toren zag deze maquette. Hij zei niets meer, de hele middag.'],
  ['Handleiding', 'Spring op de toetsen. Wie loopt, typt niet.', 'Woorden die ik ken: ZON, REGEN, NACHT, KOFFIE, VUUR, GOUD, HELD, KAT. En nog twee. Die moet je zelf vinden.'],
  ['Fout', 'Weg is weg, dacht ik. Dus ik gumde hem uit.', 'Maar als je goed kijkt, zie je de lijntjes nog. Alles wat je tekent, blijft een beetje.'],
  ['Laatste bladzijde', 'Als het af is, zet ik er een punt achter.', 'Hij staat al klaar. Hij wacht al heel lang, helemaal alleen achteraan.', 'Ik durf niet. Ik wil niet dat het af is.'],
  ['Even weg', 'Ben koffie halen. Zo terug.', 'PS: de kat mag NIET op de kabel liggen.', 'PPS: ze ligt op de kabel.'],
];
const FLIGHT = [
  'Tante Vouw: "Dames en heren, we vliegen op papier. Roken is verboden. Niezen eigenlijk ook."', 'Tante Vouw: "Links ziet u wit. Rechts ook. Dat wordt nog ingekleurd."', 'Tante Vouw: "Onder uw stoel ligt geen zwemvest. Er is ook geen stoel."',
  'Tante Vouw: "Bij regen landen we iets sneller."', 'Tante Vouw: "Wie iets laat vallen, heeft het vanaf nu op de grond liggen."',
];
const LATER = ['Drie vouwen later...', 'Een kwartier later. Er was tegenwind.', 'Even later. Hij moest nog drogen.'];
const COLORS = [
  ['Rood!', 'De daken, de rozen, de knoop van je jas. En je weet ineens weer hoe warm voelt.'],
  ['Geel!', 'Overal gaat een lampje aan. Zo zag de ochtend er dus uit.'],
  ['Blauw!', 'Kijk omhoog. Al die tijd was dat de lucht.'],
];
/** De woorden die de schrijfmachine kent, en wat er dan gebeurt. */
export const WORDS = {
  ZON: (g) => { g.weather = { kind: 'helder', left: 240 }; if (g.night > 0.4) g.transition(() => { g.p.clock = 0.3; }, 0.4); return 'De wolken gaan opzij. De zon had je woord gelezen.'; },
  REGEN: (g) => { g.weather = { kind: 'regen', left: 90 }; return 'Het begint te druppelen. Snel, de was!'; },
  NACHT: (g) => { g.transition(() => { g.p.clock = 0.86; }, 0.4); return 'En toen werd het donker. Zo makkelijk gaat dat, als je kunt typen.'; },
  KOFFIE: (g) => { coffee(g); return 'De geur alleen al. Je benen willen ineens overal heen.'; },
  VUUR: (g) => { const { hero } = g; g.setBuff('power', 90, 0.15, 'Vurige taal'); g.fx.boom(hero.x, hero.y, hero.z, 4, '#ff8a2e'); g.sound('flame', hero); return 'Vurige taal: 15% meer schade, anderhalve minuut lang.'; },
  GOUD: (g, first) => { const { hero } = g; if (first) for (let i = 0; i < 9; i++) drop(g, hero.x + rand(-1.4, 1.4), hero.y + 2.4, hero.z + rand(0.6, 3), { type: 'gold', n: 600 }); return first ? 'Het regent munten. De drukinkt is nog nat.' : 'Er staat al goud. Twee keer hetzelfde woord, dat noemen ze een herhaling.'; },
  HELD: (g) => { g.heal(g.d.maxHp); return 'Zo staat het er. Zwart op wit. Je voelt je meteen beter.'; },
  KAT: (g) => { g.sound('miauw', { x: g.hero.x + 9, z: g.hero.z }); return 'Ergens op het bureau spitst iets heel groots de oren.'; },
  KOMMA: (g) => { g.setBuff('regen', 60, g.d.maxHp * 0.02, 'Het gaat verder'); return 'Na een komma gaat het verhaal verder. Onthoud dat, voor als je bij de laatste bladzijde bent,'; },
  EINDE: () => 'De machine typt terug: NOG NIET.',
};
function coffee(g) { g.setBuff('speed', 90, 0.25, 'Koffie'); g.setBuff('haste', 90, 0.12, 'Trillende handen'); }

export const USE = {
  /** Een reuzenkleurpotlood. De kleur loopt van hieruit als verf over het hele eiland. */
  kleur(g, o) {
    const { p } = g, key = PENS[o.i];
    if (p.kleuren.includes(key)) return g.popup('Dat zit er al overal op', PEN_COLOR[o.i]);
    if (!p.quests.active.ei3 && !p.quests.done.includes('ei3')) { g.sound('krabbel', o); return g.ui.msg('Je krijgt er geen beweging in. Schets, op Het Kladblok, weet vast hoe je hiermee tekent.', INKT); }
    p.kleuren.push(key);
    g.sound('potlood', o);
    g.shake(0.4);
    for (let i = 0; i < 5; i++) g.after(i * 0.14, () => { g.fx.ring(o.x, o.y + 0.2, o.z, 6 + i * 5, { color: PEN_COLOR[o.i], time: 0.8 }); g.particles.burst(o.x, o.y + 1, o.z, { n: 26, color: [PEN_COLOR[o.i], '#ffffff'], speed: 7, up: 4, size: 0.2, life: 1.2, glow: 1.6 }); });
    pour(g, o.i, o, true);
    g.after(0.7, () => { g.ui.banner(...COLORS[o.i], PEN_COLOR[o.i]); g.sound('legend'); });
    if (p.kleuren.length === 3) g.after(5, () => g.ui.msg('Rood, geel en blauw. En daartussen, zomaar vanzelf: groen, oranje, paars. Meer heb je niet nodig.', YELLOW));
    onEvent(g, 'kleur');
    g.changed();
  },

  /** De stekker van de lamp. */
  stekker(g, o) {
    const { p, world } = g;
    if (world.paper.plug) return g.popup('Hij zit er al in', YELLOW);
    if (!p.quests.active.ei5) { g.sound('nope'); return g.ui.msg(p.giants.includes('kat') ? 'De stekker. Schets wil vast weten dat hij weer vrij is.' : 'Iets heel zwaars ligt op het snoer. De stekker geeft geen millimeter mee.', INKT); }
    world.paper.plug = true;
    g.sound('click', o);
    g.after(0.5, () => { g.sound('zap', o); g.fx.ring(o.x, o.y + 2, o.z, 5, { color: '#fff0a0', time: 0.5 }); g.particles.burst(o.x, o.y + 2.4, o.z, { n: 30, color: ['#fff0a0', '#8ad0ff'], speed: 6, up: 3, size: 0.12, life: 0.7, glow: 2 }); g.ui.msg('Klik. Heel in de verte gaat de lamp even aan, en dan weer uit. Hij zit erin. Nu wil iemand nog niet dat hij brandt.', YELLOW); });
    onEvent(g, 'stekker');
  },

  briefje(g, o) {
    const { p } = g, seen = p.briefjes.includes(o.i);
    if (!seen) { p.briefjes.push(o.i); onEvent(g, 'briefje'); g.changed(); }
    g.sound('blad');
    g.ui.open('briefje', o.i);
  },

  slok(g, o) {
    if (g.sipAt > g.t) return g.popup('Eerst even slikken', '#e8d0a8');
    g.sipAt = g.t + 8;
    g.sound('slurp', o);
    coffee(g);
    g.tally('coffee');
    g.ui.msg(pick(['Zwart, zonder suiker. Je ogen gaan een stuk verder open: 25% sneller, anderhalve minuut lang.', 'Lauw. Hij staat hier al even. Maar hij werkt: 25% sneller, anderhalve minuut lang.', 'Er zit een inktvlek in. Je proeft een heel klein beetje komma. 25% sneller, anderhalve minuut lang.']), '#e8d0a8');
  },

  /** In Duisterdal, naast het schip: de vuren tellen die weer branden. */
  uitkijk(g, o) {
    const { p, world } = g, n = p.vuren.length;
    if (!n) return g.ui.msg('Water, en daarachter nog meer water. Mare kijkt hier elke avond naar. Vroeger brandden er zeven vuren, zegt ze.', INKT);
    if (g.sipAt > g.t) return;
    g.sipAt = g.t + 3 + n * 0.55;
    g.transition(() => {
      if (g.night < 0.9) p.clock = 0.9;
      world.vuren.show(p.vuren, true);
      // Je komt achter de kijker te staan, met je neus naar de zee
      const x = o.x - 1.5, z = o.z + 0.3;
      if (world.space.free(x, z, 0.4, world.floor(x, z))) g.put(x, z);
      g.look(1.69 + PI, 0.1);
    }, 0.5);
    for (let i = 0; i < n; i++) g.after(1.9 + i * 0.55, () => g.sound('rune', o));
    g.after(2.3 + n * 0.55, () => {
      g.ui.banner(n > 6 ? 'Zeven lichten' : n > 1 ? `${n} lichten` : 'Eén licht', n > 6 ? 'Van noord tot zuid, en geen enkel gat ertussen. Dat heb jij gedaan.' : `Aan de horizon. Er ${n > 5 ? 'is' : 'zijn'} nog ${7 - n} donkere ${n > 5 ? 'plek' : 'plekken'}.`, YELLOW);
      if (n > 6) onEvent(g, 'lichten');
    });
  },

  /** Voorbij de rand van het papier. */
  kijker(g, o) {
    const { p } = g, n = p.vuren.length;
    g.sound('click', o);
    g.ui.banner('Voorbij het papier', n > 6 ? 'Er staat een stoel achter het bureau. Er zit iemand op, over het papier gebogen. Je zwaait. Jij zwaait terug.' : 'Een bureau, zo groot als een land. Een raam met sterren. En een stoel. Er zit niemand op.', INKT);
    if (n > 6) g.tally('zwaai');
  },

  /** Wachten op het vliegtuig. Vouwen kost tijd, maar jij hoeft er niet bij te zijn. */
  opstap(g, o) {
    const { plane } = g.world;
    if (plane.now(g.t).stop?.i === o.stop) return g.popup('Het staat er al. Stap maar op!', YELLOW);
    g.sound('blad', o);
    g.transition(() => { plane.call(o.stop, g.t); plane.at = undefined; g.p.clock = (g.p.clock + 0.01) % 1; g.ui.msg(pick(LATER), YELLOW); }, 0.6);
  },
};

/** Een letter erbij op het papier. Kent de machine het woord, dan gebeurt het. */
export function type(g, ch) {
  const { typer } = g.world, { p } = g;
  let text = typer.text + ch;
  g.sound('typ', { x: typer.x, z: typer.z });
  const word = Object.keys(WORDS).find((w) => text.endsWith(w));
  if (!word && text.length > 9) { text = ch; g.sound('ping', { x: typer.x, z: typer.z }); }
  typer.show(text);
  g.tip('typen', 'Je typt! Spring van toets naar toets. Maak je een woord dat de machine kent, dan gebeurt het echt.');
  if (!word) return;
  const first = !p.woorden.includes(word);
  if (first) p.woorden.push(word);
  typer.wait = g.t + 1.2;
  g.after(0.4, () => {
    g.sound('ping', { x: typer.x, z: typer.z });
    g.ui.banner(word, WORDS[word](g, first), YELLOW);
    if (first) { g.sound('achievement'); onEvent(g, 'typ'); }
    g.changed();
  });
  g.after(2.6, () => { if (typer.text === text) typer.show(''); });
}
/** Welke toets staat er onder je voeten? Alleen wie erop springt, typt. */
function typing(g, dt) {
  const { typer } = g.world, { hero } = g;
  if (!typer || hypot(hero.x - typer.x, hero.z - typer.z) > 16) { if (typer) typer.on = null; return; }
  if (!hero.grounded) { typer.air += dt; typer.on = null; return; }
  const k = typer.keys.find((q) => hypot(q.x - hero.x, q.z - hero.z) < 1.05 && abs(hero.y - q.top) < 0.3) || null;
  if (k && typer.air > 0.22 && !(typer.wait > g.t)) type(g, k.ch);
  typer.air = 0;
  typer.on = k;
}
/** De dienst van het papieren vliegtuig. */
function flight(g, dt) {
  const { plane } = g.world, { hero } = g;
  if (!plane) return;
  const now = plane.now(g.t), b = plane.ride.body, D = hypot(hero.x - b.x, hero.z - b.z);
  if (!hero.dead && D < 2.4 && abs(hero.y - b.top) < 0.6) plane.onT = g.t;
  const on = g.t - (plane.onT ?? -9) < 1.6;
  if (!on) plane.from = undefined;
  if (now.stop !== plane.at) {
    const first = plane.at === undefined;
    plane.at = now.stop;
    if (first) return;
    if (now.stop) {
      if (on && plane.from !== undefined && plane.from !== now.stop.i) { g.sound('ping', b); g.ui.msg(`Tante Vouw: "${now.stop.name}. Wilt u bij het uitstappen op de vouw letten?"`, YELLOW); onEvent(g, 'vlucht'); g.tally('flown'); }
    } else if (on) { plane.from = now.last.i; plane.say = rand(4, 7); g.sound('whoosh', b); g.ui.msg(`Tante Vouw: "Volgende halte: ${now.next.name}."`, YELLOW); g.tip('vliegtuig', 'Je vliegt mee op een vel papier. Blijf in het midden staan. Springen mag ook: je hebt vast wel een zweefdoek, en anders val je zacht op papier.'); }
  }
  if (on && !now.stop && (plane.say -= dt) < 0) { plane.say = rand(11, 16); plane.line = ((plane.line ?? -1) + 1) % FLIGHT.length; g.ui.msg(FLIGHT[plane.line], INKT); }
}

export function air(g, dt) {
  const { p, world } = g, S = world.paper;
  if (S) { S.name = p.name; S.got = p.kleuren.map((k) => PENS.indexOf(k)); S.lit = p.vuren; if (!S.plug) S.plug = p.quests.done.includes('ei5') || p.quests.active.ei5?.[0] > 0; }
  flow(g, dt);
  typing(g, dt);
  flight(g, dt);
}
