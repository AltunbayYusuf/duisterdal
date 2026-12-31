import * as THREE from 'three';
import '@fontsource/jersey-15/latin-400.css';
import './style.css';
import { Stage, QUALITY } from './gfx/stage.js';
import { View } from './gfx/view.js';
import { Self } from './gfx/self.js';
import { Overworld } from './world/overworld.js';
import { WATER } from './world/terrain.js';
import { Game } from './game/game.js';
import { EYE } from './game/player.js';
import { moodFor } from './game/mood.js';
import { Sound } from './core/audio.js';
import { Input } from './core/input.js';
import { copyDue, loadOptions, saveOptions, saveSlot } from './core/save.js';
import { Hud } from './ui/hud.js';
import { Panels } from './ui/panels.js';
import { Title } from './ui/title.js';
import { mapOf } from './ui/map.js';
import { WORLD } from './data/zones.js';
import { explore } from './game/fog.js';
import { vuurwerk } from './game/feest.js';
import { seaAt } from './game/diep.js';
import { shared } from './gfx/material.js';
import { clamp, lerp } from './core/util.js';

const $ = (id) => document.getElementById(id), query = new URLSearchParams(location.search);
const options = loadOptions();
let stage, world, game, hud, panels, view, self, input, audio, slot = 0;

// ---------- Bewaren ----------
const save = () => {
  if (!game) return;
  const { me, p, dungeon } = game;
  p.at = dungeon || me.dead || game.trans ? null : { land: game.world.land.id, x: Math.round(me.x * 10) / 10, y: Math.round(me.y * 10) / 10, z: Math.round(me.z * 10) / 10, yaw: me.yaw };
  saveSlot(slot, p);
};

// ---------- Beeldkwaliteit ----------
// Op 'auto' meten we hoe vlot het gaat en zakken we een stap als het te traag is.
const STEPS = ['laag', 'middel', 'hoog'];
let speed = { sum: 0, n: 0, skip: 40 };
const quality = () => (options.quality === 'auto' ? options.auto || 'hoog' : options.quality);
function applyQuality() { stage.setQuality(query.get('q') || quality(), world, game?.isle); speed = { sum: 0, n: 0, skip: 40 }; }
function measure(ms) {
  if (options.quality !== 'auto' || query.has('q') || document.hidden) return;
  if (speed.skip-- > 0 || ms > 250) return; // opstarten en haperingen tellen niet mee
  speed.sum += ms;
  if (++speed.n < 70) return;
  const avg = speed.sum / speed.n, i = STEPS.indexOf(quality());
  speed = { sum: 0, n: 0, skip: 0 };
  if (avg <= (game ? 27 : 23)) return;
  // Eerst alleen de weerspiegeling in gewoon water: dat scheelt veel en valt het minst op
  if (stage.mirrors && QUALITY[quality()].all) { stage.mirrors = options.mirrors = false; saveOptions(options); return; }
  if (i > 0) {
    options.auto = STEPS[i - 1];
    saveOptions(options);
    applyQuality();
    hud?.msg(`Graphics op ${QUALITY[options.auto].name.toLowerCase()} gezet, zo loopt het vlotter.`, '#bcd4ea');
  }
}

// ---------- Tekenen ----------
const cam = { fall: 0, bob: 0, fov: 72, trauma: 0 };
function drawGame(dt, paused) {
  const { me, d } = game, c = stage.camera, u = stage.post.final.uniforms;
  cam.fall = me.dead ? Math.min(1, cam.fall + dt * 2.4) : 0;
  me.bump = Math.max(0, (me.bump || 0) - dt * 1.1);
  cam.bob = lerp(cam.bob, me.moving && me.grounded && !me.dead ? 1 : 0, Math.min(1, dt * 8));
  cam.up = lerp(cam.up || 0, me.horse ? 0.85 : 0, Math.min(1, dt * 7));
  const step = me.walk * (me.horse ? 0.9 : 2.1), shake = game.shakeV * game.shakeV * 0.5 * options.shake, t = game.t * 34, sh = (k) => (Math.sin(t * k + k * 9) + Math.sin(t * k * 1.7)) * shake * 0.5;
  const y = me.camY + EYE + cam.up - cam.fall * 1.25 - (me.bump || 0) - (me.dashT > 0 ? 0.28 : 0) + Math.abs(Math.sin(step)) * (me.horse ? 0.11 : 0.055) * cam.bob + (me.swim ? Math.sin(game.t * 2) * 0.05 : 0);
  c.position.set(me.x + sh(1), y + sh(1.3), me.z + sh(0.8));
  cam.lean = lerp(cam.lean || 0, me.glide ? -(me.lean || 0) * 0.06 : 0, Math.min(1, dt * 4));
  c.rotation.set(input.pitch * (1 - cam.fall) + sh(0.5) * 0.12, input.yaw, cam.fall * 1.15 + sh(0.7) * 0.1 + cam.lean);
  const fov = (options.fov + (me.dashT > 0 || me.rush ? 11 : 0) + (me.glide ? clamp(me.gs - 8, 0, 12) * 0.8 : me.plunge ? 9 : 0) + (me.horse && me.moving ? 7 : 0)) * (1 - me.zoom * 0.34);
  cam.fov = lerp(cam.fov, fov, Math.min(1, dt * 13));
  if (Math.abs(c.fov - cam.fov) > 0.02) { c.fov = cam.fov; c.updateProjectionMatrix(); }
  c.updateMatrixWorld();

  view.equip(game.p);
  view.update(paused ? 0 : dt, game, input);
  stage.viewScene.visible = !me.dead;

  // Sfeer en effecten over het hele beeld
  const low = me.dead ? 1 : clamp((0.32 - me.hp / d.maxHp) / 0.32, 0, 1);
  u.hurt.value = (game.hurt || 0) * 0.8 + low * (0.3 + Math.sin(game.t * 5) * 0.12);
  u.fade.value = Math.max(game.fade || 0, me.dead ? clamp(cam.fall - 0.5, 0, 0.45) : 0);
  u.sat.value = me.dead ? 0.25 : me.hidden > game.t ? 0.45 : 1.08;
  // Onder water: een ander licht, een andere mist en gedempt geluid
  const { land } = game.world, sea = seaAt(game, me.x, y, me.z), sub = sea !== null ? y < sea : y < WATER - 0.02 && !game.dungeon && !land.float && !land.deep;
  u.under.value = sub ? 1 : 0;
  if (sub !== !!game.sub) { game.sub = sub; game.snap = true; audio.muffle(sub); }
  shared.uSea.value.set(sea !== null || (land.deep && !game.dungeon) ? 1 : 0, sea ?? WATER, sub ? 1 : 0, game.dungeon ? 0.5 : 0.75 * (1 - game.night * 0.7));
  u.time.value = game.t % 1000;
  const st = me.st, edge = me.hidden > game.t ? ['#2a1c4a', 1] : st.freeze?.until > game.t || st.slow?.until > game.t ? ['#8fdcff', 0.5] : st.burn?.until > game.t ? ['#ff6a1f', 0.45] : st.poison?.until > game.t ? ['#6ab02a', 0.45] : game.buff.power ? ['#ff7a3a', 0.16] : null;
  if (edge) u.edge.value.set(edge[0]);
  u.edgeK.value = lerp(u.edgeK.value, edge ? edge[1] : 0, Math.min(1, dt * 6));
  stage.update(paused ? 0 : dt, game.p.clock, moodFor(game, game.snap));
  game.snap = false;
  self.update(paused ? 0 : dt, game, input.pitch);
  stage.render();
  hud.frame(dt, c, paused);
}

/** Achter het startscherm draait de camera rond het dorp. */
let tour = 0;
const lookAt = new THREE.Vector3();
function drawTitle(dt) {
  tour += dt * 0.035;
  const c = stage.camera, r = 58 + Math.sin(tour * 0.7) * 8;
  c.position.set(Math.sin(tour) * r, 17 + Math.sin(tour * 1.3) * 3, Math.cos(tour) * r);
  c.lookAt(lookAt.set(0, 5, 0));
  c.updateMatrixWorld();
  const mood = moodFor({ zone: 'weide', night: 0 }, true);
  stage.viewScene.visible = false;
  world.update(dt, stage.time, c.position, 0);
  stage.update(dt, 0.29 + (tour % 6.28) * 0.012, mood);
  stage.render();
  audio.update(dt, { song: 'titel', zone: 'weide', night: 0 });
}

function sounds(dt, paused) {
  const { me, zone, dungeon } = game, fight = game.mobs.some((m) => m.awake && !m.dead && Math.hypot(m.x - me.x, m.z - me.z) < 24);
  const { terrain, land } = game.world, sea = clamp((Math.hypot(me.x, me.z) - land.shore + 66) / 60, 0, 1);
  audio.update(paused ? 0 : dt, { song: game.boss ? 'baas' : dungeon ? 'kerker' : game.safe ? 'dorp' : zone, key: game.boss || dungeon ? (WORLD.indexOf(zone) % 7) - 3 : 0, zone, dungeon, night: game.night, weather: game.weather?.kind, sea, fly: me.glide ? clamp((me.gs - 3) / 16, 0.1, 1) : me.plunge ? 1 : 0, tension: fight ? 1 : 0, floor: dungeon ? 'steen' : game.indoors ? 'hout' : terrain.onRoad(me.x, me.z) ? 'steen' : undefined });
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last || 0, dt = Math.min(0.05, ms / 1000);
  last = now;
  measure(ms);
  if (!game) return drawTitle(dt);
  // Is de muis even los, dan staat het spel stil tot je klikt.
  const loose = !panels.name && input.loose, paused = !!panels.name || loose;
  $('resume').hidden = !loose;
  if (paused) { input.moved.x = input.moved.y = 0; panels.update(dt); warm = 0; } else {
    if (++warm > 60) slowest = Math.max(slowest, ms);
    game.update(dt, input.read(dt, ms, 1 - game.me.zoom * 0.35));
    vuurwerk(game, dt);
  }
  drawGame(dt, paused);
  sounds(dt, paused);
}
let warm = 0, slowest = 0;

// ---------- Beginnen ----------
const TOGGLES = { i: 'tas', tab: 'tas', k: 'held', j: 'logboek', m: 'kaart' };
const ACTIONS = { f: () => game.drink('hp'), g: () => game.drink('mana'), e: () => game.interact(), r: () => game.quickEquip(), h: () => game.toggleHorse(), t: () => game.portalHome(), v: () => (game.merc ? panels.open('huurling', game.p.hire.id) : hud.msg('Je hebt geen huurling bij je. Ze zitten in het dorp, bij het vuur achter de smidse.', '#ffcf8a')) };

function start(n, player) {
  slot = n;
  options.slot = n;
  saveOptions(options);
  audio.unlock();
  audio.play('open');
  $('title').hidden = true;
  $('hud').hidden = false;
  document.activeElement?.blur();

  input = new Input($('game'), {
    playing: () => !!game && !panels.name,
    key(k) {
      if (!game) return;
      if (k === 'escape') return panels.open(panels.name ? null : 'menu');
      if (TOGGLES[k] && !game.me.dead) return panels.toggle(TOGGLES[k]);
      if (panels.name) { if (k === 'e' || (k === 'v' && panels.name === 'huurling')) panels.close(); return; }
      ACTIONS[k]?.();
    },
    lost() { if (!panels.name) panels.open('menu'); }, // Esc geeft de muis vrij en pauzeert
    click() { audio.unlock(); if (!panels.name) return false; panels.close(); return true; },
  });
  input.sens = options.sens;

  // Het spel praat met het scherm via dit doorgeefluik.
  const ui = new Proxy({}, { get: (_, k) => (k === 'open' ? (name, data) => panels.open(name, data) : k === 'changed' ? () => { panels?.refresh(); save(); } : (...a) => { hud?.[k](...a); }) });
  game = new Game({ stage, player, ui, audio, world, look: (yaw, pitch) => { input.yaw = yaw; input.pitch = pitch; } });
  game.resume(player.at);
  hud = new Hud(game, { options });
  panels = new Panels(game, {
    options,
    opened: () => { input.clear(); input.unlock(); audio.play('open'); },
    closed: () => { audio.play('close'); input.clear(); input.lock(); },
    save,
    quit: () => { save(); game = null; location.reload(); },
    fullscreen: () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); },
    report: () => `Muis vast: ${input.couldLock ? 'ja' : 'nee'}. Sprongen tegengehouden: ${input.turnX.jumps + input.turnY.jumps} (grootste ${Math.max(input.turnX.biggest, input.turnY.biggest)}). Traagste beeldje: ${Math.round(slowest)} ms. Graphics: ${QUALITY[stage.quality].name.toLowerCase()}.`,
    option(k, v) {
      options[k] = v;
      saveOptions(options);
      if (k === 'sens') input.sens = v;
      if (k === 'volume') { audio.setVolume(v); audio.play('coin'); }
      if (k === 'music') audio.setMusic(v);
      if (k === 'quality') { options.auto = options.mirrors = null; stage.mirrors = true; saveOptions(options); applyQuality(); }
    },
  });
  view = new View(stage);
  self = new Self(stage);
  game.load(500);
  game.snap = true;
  explore(player, game.me.x, game.me.z, game.world.land);
  speed = { sum: 0, n: 0, skip: 90 };
  if (player.fresh3) panels.open('nieuw'); else input.lock(); // eerst de nieuwe regels, en dan pas de muis vast
  setTimeout(() => { if (!input.locked && !panels.name) hud.msg('Draaien: beweeg de muis naar de zijkant, of gebruik de pijltjes.', '#ffe08a'); }, 1400);
  if (!player.quests.done.length && !Object.keys(player.quests.active).length) {
    hud.banner('Duisterdal', 'Praat met burgemeester Alva, bij het grote huis recht voor je', '#ffe08a');
    game.tip('start', 'Loop met ZQSD, spring met spatie en duik weg met Shift. Slaan doe je met de linkermuisknop. Met E praat je met mensen.');
  } else hud.banner(`Welkom terug, ${player.name}`, player.points + player.skillPoints ? 'Je hebt nog punten te verdelen. Druk op K.' : '', '#ffe08a');
  setInterval(() => { if (game) { if (!game.dungeon && !game.trans) explore(game.p, game.me.x, game.me.z, game.world.land); } }, 700);
  setInterval(save, 10000);
  save();
  navigator.storage?.persist?.().catch(() => {}); // vraagt de browser om dit spel niet zelf op te ruimen
  if (copyDue(player)) setTimeout(() => { if (game && !panels.name) hud.tip('Je spel staat alleen in deze browser. Druk op Esc en bewaar een reservekopie, dan raak je het nooit kwijt.'); }, 16000);
}
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { audio?.hush(document.hidden); if (document.hidden) save(); });
addEventListener('pointerdown', () => audio?.unlock(), { once: true });

function boot() {
  audio = new Sound(options);
  stage = new Stage($('game'));
  stage.mirrors = options.mirrors !== false;
  world = new Overworld({ scene: stage.scene, lights: stage.lights, particles: stage.particles });
  stage.useSea(world);
  world.buildFar();
  mapOf(world);
  const resize = () => { stage.resize(innerWidth, innerHeight); hud?.resize(); if (panels?.name === 'kaart') panels.render(); };
  stage.w = innerWidth; stage.h = innerHeight;
  applyQuality();
  resize();
  addEventListener('resize', resize);
  world.focus(0, 0);
  world.work(700);
  $('title').classList.add('ready');
  const title = new Title($('title'), start);
  requestAnimationFrame(frame);
  if (query.has('debug')) window.duisterdal = { get game() { return game; }, get hud() { return hud; }, get panels() { return panels; }, get input() { return input; }, get view() { return view; }, stage, world, options, title, audio, start, draw: drawGame, THREE };
}
// Eerst het startscherm laten verschijnen, dan pas het zware werk.
const go = () => requestAnimationFrame(() => setTimeout(() => {
  try { boot(); } catch (e) {
    console.error(e);
    $('title').innerHTML = `<h1>Duisterdal</h1><p>Het spel kon niet starten. Je browser heeft WebGL nodig. Probeer het in een andere browser of zet hardwareversnelling aan.</p><small>${String(e.message).replace(/</g, '&lt;')}</small>`;
  }
}, 30));
document.fonts.load('24px "Jersey 15"').then(go, go);
