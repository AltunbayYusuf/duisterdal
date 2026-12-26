import * as THREE from 'three';
import '@fontsource/jersey-15/latin-400.css';
import './style.css';
import { Game } from './game.js';
import { UI } from './ui.js';
import { ZONES } from './data.js';
import { newPlayer } from './rules.js';
import { zoneAt } from './world.js';
import { unlock, toggleMute } from './audio.js';
import { clamp } from './util.js';
import { steady, MAX_PITCH } from './look.js';
import { handModel, dispose } from './models.js';

const SAVE = 'duisterdal-save-1';
const $ = (id) => document.getElementById(id);

// ---------- Opslaan ----------
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE));
    if (s?.level) return { ...newPlayer(), ...s };
  } catch { /* geen of kapotte save: nieuw spel */ }
  return null;
}
let resetting = false;
const save = () => {
  if (!started || resetting) return;
  try { localStorage.setItem(SAVE, JSON.stringify(game.p)); } catch { /* opslag geblokkeerd */ }
};

// ---------- Beeld ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('game') });
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color();
scene.fog = new THREE.Fog('#a9d6ee', 26, 66);
const camera = new THREE.PerspectiveCamera(72, 1, 0.06, 320);
const sky = new THREE.HemisphereLight('#dcecff', '#6a5a48', 1.7);
const sun = new THREE.DirectionalLight('#fff0cf', 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
sun.shadow.bias = -0.002;
sun.shadow.normalBias = 0.05;
const lamp = new THREE.PointLight('#ffb866', 0, 24, 1.1);
scene.add(sky, sun, sun.target, lamp);

// Je arm en wapen
const handScene = new THREE.Scene(), handCam = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
const handSun = new THREE.DirectionalLight('#fff0cf', 1.8);
handSun.position.set(1, 3, 2);
handScene.add(new THREE.HemisphereLight('#dcecff', '#6a5a48', 1.8), handSun);
let hand;
function setHands(look) {
  if (hand) { handScene.remove(hand); dispose(hand); }
  hand = handModel(look);
  hand.scale.setScalar(0.8);
  handScene.add(hand);
}

function resize() {
  // Lage resolutie, daarna scherp uitvergroot: dat geeft de pixelstijl.
  const px = Math.max(1, Math.round(innerHeight / 400));
  renderer.setSize(Math.ceil(innerWidth / px), Math.ceil(innerHeight / px), false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  handCam.aspect = camera.aspect;
  handCam.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---------- Spel ----------
const ui = new UI();
const saved = load();
let started = false;
// Kijkrichting; staat hier omdat het spel hem bij het starten al zet.
const cam = { yaw: 0, pitch: 0, bob: 0 };
const game = new Game(scene, saved || newPlayer(), {
  toast: (...a) => ui.toast(...a),
  banner: (...a) => { if (started) ui.banner(...a); },
  open: (name) => ui.open(name),
  changed: () => save(),
  hands: setHands,
  look: (face) => { cam.yaw = face - Math.PI; cam.pitch = 0; },
});
ui.bind(game, {
  mute: toggleMute,
  panel: (name) => { if (name) document.exitPointerLock?.(); else if (started) lock(); },
  fullscreen: () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); },
  report: () => `Muis vast: ${couldLock ? 'ja' : 'nee'}. Sprongen tegengehouden: ${turnX.jumps + turnY.jumps} (grootste ${Math.max(turnX.biggest, turnY.biggest)}). Traagste beeldje: ${Math.round(slowest)} ms.`,
  sens: (v) => {
    if (v) { sens = v; try { localStorage.setItem('duisterdal-sens', v); } catch { /* opslag geblokkeerd */ } }
    return sens;
  },
  reset: () => { resetting = true; try { localStorage.removeItem(SAVE); } catch { /* opslag geblokkeerd */ } location.reload(); },
});

// ---------- Besturing ----------
// Lopen gaat op de plaats van de toets (WASD = ZQSD op azerty), de rest op de letter.
const held = new Set();
const queue = { dodge: false, attack: false };
let attacking = false, sens = 1, edge = 0;
try { sens = Number(localStorage.getItem('duisterdal-sens')) || 1; } catch { /* opslag geblokkeerd */ }

const canvas = $('game');
const locked = () => document.pointerLockElement === canvas;
// Kan mislukken vlak na Esc; dan pakt de volgende klik op het beeld de muis weer vast.
// Zonder muisversnelling van Windows is de beweging gelijkmatiger; niet elke browser kan dat.
const lock = async () => {
  try { await canvas.requestPointerLock({ unadjustedMovement: true }); } catch (e) {
    if (e.name === 'NotSupportedError') try { await canvas.requestPointerLock(); } catch { /* niet beschikbaar */ }
  }
};
const moved = { x: 0, y: 0 }; // muisbeweging sinds het vorige beeldje
const turnX = steady(), turnY = steady();
let couldLock = false, slowest = 0;
document.addEventListener('pointerlockchange', () => {
  moved.x = moved.y = 0;
  if (locked()) { couldLock = true; return; }
  attacking = false;
  if (started && !ui.panel) ui.open('help'); // Esc geeft de muis vrij en pauzeert
});

addEventListener('keydown', (e) => {
  if (!started) { if (e.key === 'Enter') start(); return; }
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && e.target.id !== 'sens') e.preventDefault();
  if (e.repeat || e.ctrlKey || e.metaKey) return;
  held.add(e.code);
  const k = e.key.toLowerCase();
  if (k === 'escape') return ui.open(ui.panel ? null : 'help');
  if (k === 'i' || k === 'tab') return ui.toggle('inventory');
  if (k === 'm') return ui.toggle('map');
  if (ui.panel) { if (k === 'e') ui.open(null); return; }
  if (e.code === 'Space') queue.dodge = true;
  if (k === 'f') game.usePotion();
  if (k === 'e') game.interact();
});
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => { held.clear(); attacking = false; });
canvas.addEventListener('mousedown', (e) => {
  if (!started) return;
  if (ui.panel) return ui.open(null);
  if (!locked()) {
    lock();
    if (couldLock) return; // deze klik dient alleen om verder te spelen
  }
  if (e.button === 0) attacking = queue.attack = true;
});
addEventListener('mouseup', (e) => { if (e.button === 0) attacking = false; });
addEventListener('mousemove', (e) => {
  if (!started || ui.panel || (couldLock && !locked())) return;
  // Zonder vastgezette muis draait het beeld ook door zolang de muis aan de zijkant staat.
  const side = (e.clientX / innerWidth) * 2 - 1;
  edge = locked() || e.target !== canvas || Math.abs(side) < 0.7 ? 0 : Math.sign(side) * (Math.abs(side) - 0.7) / 0.3;
  moved.x += e.movementX;
  moved.y += e.movementY;
});
document.addEventListener('mouseleave', () => { edge = 0; });
addEventListener('contextmenu', (e) => e.preventDefault());
$('btn-bag').onclick = () => ui.toggle('inventory');
$('btn-map').onclick = () => ui.toggle('map');
$('btn-help').onclick = () => ui.toggle('help');

function readInput(dt, ms) {
  cam.yaw -= turnX(moved.x, ms, sens);
  cam.pitch = clamp(cam.pitch - turnY(moved.y, ms, sens), -MAX_PITCH, MAX_PITCH);
  moved.x = moved.y = 0;
  const on = (...c) => c.some((k) => held.has(k));
  const f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), r = on('KeyD') - on('KeyA');
  cam.yaw -= (on('ArrowRight') - on('ArrowLeft') + (locked() ? 0 : edge)) * 2.6 * sens * dt;
  const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
  const input = { x: r * c - f * s, z: -r * s - f * c, attack: attacking || queue.attack, aim: cam.yaw + Math.PI, dodge: queue.dodge };
  queue.dodge = queue.attack = false;
  return input;
}

// ---------- Tekenen ----------
const EYE = 1.7;
const fog = new THREE.Color();
let fall = 0;
function draw(dt) {
  const { me, area, d } = game;
  const inside = area.kind === 'dungeon';
  fog.set(inside ? '#0a080e' : ZONES[zoneAt(me.x, me.z)].fog);
  const k = game.lastArea === area ? Math.min(1, dt * 2) : 1;
  game.lastArea = area;
  scene.fog.color.lerp(fog, k);
  scene.fog.near = inside ? 8 : 26;
  scene.fog.far = inside ? 42 : 66;
  scene.background.copy(scene.fog.color);
  sky.intensity = inside ? 1.2 : 1.7;
  sun.intensity = inside ? 0 : 2.4;
  lamp.intensity = inside ? 22 : 0;
  lamp.position.set(me.x, me.y + 2.6, me.z);
  sun.position.set(me.x + 16, me.y + 34, me.z + 14);
  sun.target.position.set(me.x, me.y, me.z);

  // De camera zit in je hoofd: hij deint mee met je stappen en valt om als je sterft.
  const walking = me.moving && !me.dodge && !ui.panel ? 1 : 0;
  cam.bob += dt * 10 * walking;
  fall = me.dead ? Math.min(1, fall + dt * 2.5) : 0;
  const sh = () => (Math.random() - 0.5) * game.shake * 0.35;
  const bobY = Math.abs(Math.sin(cam.bob)) * 0.07;
  camera.position.set(me.x + sh(), me.y + EYE - (me.dodge ? 0.5 : 0) - fall * 1.3 + bobY + sh(), me.z + sh());
  camera.rotation.set(cam.pitch, cam.yaw, fall * 1.2, 'YXZ');
  const fov = me.dodge ? 82 : 72;
  if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 14); camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
  renderer.clear();
  renderer.render(scene, camera);

  if (!started) return;
  if (hand && !me.dead) {
    // Aparte laag, zodat je wapen nooit in een muur verdwijnt.
    const swing = me.swing > 0 ? Math.sin((1 - me.swing) * Math.PI) : 0;
    const bow = d.weapon.ranged;
    hand.position.set(0.44 - (bow ? 0.1 : swing * 0.5) + Math.sin(cam.bob) * 0.02, -0.4 + bobY * 0.3 + (bow ? 0 : swing * 0.1), -0.85 - (bow ? -swing * 0.16 : swing * 0.2));
    hand.rotation.set(bow ? 0 : -swing * 0.75, bow ? 0 : 0.1 + swing * 0.5, bow ? 0 : swing * 0.7);
    renderer.clearDepth();
    renderer.render(handScene, handCam);
  }
  ui.hud();
  ui.overlay(camera);
}

let last = 0, warm = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last || 0, dt = Math.min(0.05, ms / 1000);
  last = now;
  // Kan de muis vastgezet worden maar is hij even los, dan staat het spel stil tot je klikt.
  const loose = started && !ui.panel && couldLock && !locked();
  $('resume').hidden = !loose;
  if (!started) cam.yaw += dt * 0.08;
  else if (ui.panel || loose) { moved.x = moved.y = 0; warm = 0; } else {
    if (++warm > 60) slowest = Math.max(slowest, ms);
    game.update(dt, readInput(dt, ms));
  }
  draw(dt);
}

function start() {
  if (started) return;
  unlock();
  started = true;
  cam.yaw = 0;
  lock();
  setTimeout(() => { if (!locked() && !ui.panel) ui.toast('Draaien: beweeg de muis naar de zijkant, of gebruik de pijltjes'); }, 1200);
  $('title').hidden = true;
  $('hud').hidden = false;
  document.activeElement?.blur();
  ui.banner('Duisterdal', 'Ga het dorp uit en versla je eerste mobs');
}
$('start').onclick = start;
if (saved) {
  $('start').textContent = `Verder spelen (level ${saved.level})`;
}
setInterval(save, 10000);
addEventListener('pagehide', save);

if (new URLSearchParams(location.search).has('debug')) window.duisterdal = { game, ui, cam, draw, start, renderer };
// Eén keer alles tekenen, zodat het spel later niet hapert als je je omdraait.
const culled = [];
scene.traverse((o) => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
draw(0);
for (const o of culled) o.frustumCulled = true;
requestAnimationFrame(frame);
