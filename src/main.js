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
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color();
scene.fog = new THREE.Fog('#a9d6ee', 34, 78);
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 140);
const sky = new THREE.HemisphereLight('#dcecff', '#6a5a48', 1.7);
const sun = new THREE.DirectionalLight('#fff0cf', 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
sun.shadow.bias = -0.002;
sun.shadow.normalBias = 0.05;
const lamp = new THREE.PointLight('#ffb866', 0, 24, 1.1);
scene.add(sky, sun, sun.target, lamp);

function resize() {
  // Lage resolutie, daarna scherp uitvergroot: dat geeft de pixelstijl.
  const px = Math.max(1, Math.round(innerHeight / 400));
  renderer.setSize(Math.ceil(innerWidth / px), Math.ceil(innerHeight / px), false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---------- Spel ----------
const ui = new UI();
const saved = load();
let started = false;
const game = new Game(scene, saved || newPlayer(), {
  toast: (...a) => ui.toast(...a),
  banner: (...a) => { if (started) ui.banner(...a); },
  open: (name) => ui.open(name),
  changed: () => save(),
});
ui.bind(game, {
  mute: toggleMute,
  reset: () => { resetting = true; localStorage.removeItem(SAVE); location.reload(); },
});

// ---------- Besturing ----------
// Lopen gaat op de plaats van de toets (WASD = ZQSD op azerty), de rest op de letter.
const held = new Set();
const mouse = { x: innerWidth / 2, y: innerHeight / 2, down: false, drag: false };
const cam = { yaw: 0, pitch: 0.7, dist: 17 };
const queue = { dodge: false };

addEventListener('keydown', (e) => {
  if (!started) { if (e.key === 'Enter') start(); return; }
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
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
addEventListener('blur', () => { held.clear(); mouse.down = mouse.drag = false; });
$('game').addEventListener('mousedown', (e) => {
  if (ui.panel) return ui.open(null);
  if (e.button === 0) mouse.down = true;
  if (e.button === 2) mouse.drag = true;
});
addEventListener('mouseup', (e) => { if (e.button === 0) mouse.down = false; if (e.button === 2) mouse.drag = false; });
addEventListener('mousemove', (e) => {
  if (mouse.drag) {
    cam.yaw -= e.movementX * 0.006;
    cam.pitch = clamp(cam.pitch + e.movementY * 0.004, 0.45, 1.25);
  }
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});
addEventListener('contextmenu', (e) => e.preventDefault());
$('game').addEventListener('wheel', (e) => { cam.dist = clamp(cam.dist + Math.sign(e.deltaY) * 1.5, 9, 24); }, { passive: true });
$('btn-bag').onclick = () => ui.toggle('inventory');
$('btn-map').onclick = () => ui.toggle('map');
$('btn-help').onclick = () => ui.toggle('help');

const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0)), hit = new THREE.Vector3();
function readInput() {
  const on = (...c) => c.some((k) => held.has(k));
  const f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), r = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
  const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
  ray.setFromCamera({ x: (mouse.x / innerWidth) * 2 - 1, y: 1 - (mouse.y / innerHeight) * 2 }, camera);
  plane.constant = -(game.me.y + 0.9);
  const aim = ray.ray.intersectPlane(plane, hit) ? Math.atan2(hit.x - game.me.x, hit.z - game.me.z) : game.me.face;
  const input = { x: r * c - f * s, z: -r * s - f * c, attack: mouse.down, aim, dodge: queue.dodge };
  queue.dodge = false;
  return input;
}

// ---------- Tekenen ----------
const fog = new THREE.Color();
function draw(dt) {
  const { me, area } = game;
  const inside = area.kind === 'dungeon';
  fog.set(inside ? '#0a080e' : ZONES[zoneAt(me.x, me.z)].fog);
  const k = game.lastArea === area ? Math.min(1, dt * 2) : 1;
  game.lastArea = area;
  scene.fog.color.lerp(fog, k);
  scene.background.copy(scene.fog.color);
  sky.intensity = inside ? 1.1 : 1.7;
  sun.intensity = inside ? 0.5 : 2.4;
  lamp.intensity = inside ? 55 : 0;
  lamp.position.set(me.x, me.y + 6, me.z);
  sun.position.set(me.x + 16, me.y + 34, me.z + 14);
  sun.target.position.set(me.x, me.y, me.z);

  // In een kerker kijkt de camera steiler, zodat muren je niet verbergen.
  const pitch = inside ? Math.max(cam.pitch, 0.95) : cam.pitch;
  const flat = Math.cos(pitch) * cam.dist, sh = () => (Math.random() - 0.5) * game.shake;
  camera.position.set(me.x + Math.sin(cam.yaw) * flat + sh(), me.y + 1.2 + Math.sin(pitch) * cam.dist + sh(), me.z + Math.cos(cam.yaw) * flat);
  camera.lookAt(me.x, me.y + 1.2, me.z);
  camera.updateMatrixWorld();
  renderer.render(scene, camera);
  if (started) { ui.hud(); ui.overlay(camera); }
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (!started) cam.yaw += dt * 0.08;
  else if (!ui.panel) game.update(dt, readInput());
  draw(dt);
}

function start() {
  if (started) return;
  unlock();
  started = true;
  cam.yaw = 0;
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
requestAnimationFrame(frame);
