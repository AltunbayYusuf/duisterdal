// De open wereld: een eiland met een dorp in het midden en zones die moeilijker worden.
import * as THREE from 'three';
import { ZONES } from './data.js';
import { noise, mulberry, pick, clamp, lerp, angleDiff } from './util.js';
import * as M from './models.js';

export const RADIUS = 195;
const CELL = 2, SEED = 77, VILLAGE = 24;
const WATER_Y = -0.35;

const SECTORS = [['vulkaan', Math.PI / 2], ['bos', (7 / 6) * Math.PI], ['woestijn', (11 / 6) * Math.PI]];

export function zoneAt(x, z) {
  const d = Math.hypot(x, z) + (noise(x / 22, z / 22, 5) - 0.5) * 22;
  if (d < 84) return 'weide';
  const a = Math.atan2(-z, x) + (noise(x / 30, z / 30, 9) - 0.5) * 0.5;
  return SECTORS.reduce((best, s) => (Math.abs(angleDiff(a, s[1])) < Math.abs(angleDiff(a, best[1])) ? s : best))[0];
}

export function levelAt(x, z) {
  const zone = zoneAt(x, z), [lo, hi] = ZONES[zone].levels;
  const d = Math.hypot(x, z);
  const t = zone === 'weide' ? (d - VILLAGE) / 55 : (d - 85) / 85;
  return Math.round(lerp(lo, hi, clamp(t, 0, 1)));
}

const dungeonSpots = Object.values(ZONES).map((z) => z.dungeon);
function cellHeight(cx, cz) {
  const x = (cx + 0.5) * CELL, z = (cz + 0.5) * CELL;
  const d = Math.hypot(x, z);
  let h = 0.5 + noise(x / 26, z / 26, SEED) * 3.4 + noise(x / 9, z / 9, SEED + 1) * 0.9;
  // Dorp en ingangen van kerkers liggen op vlakke grond.
  h = lerp(1.5, h, clamp((d - VILLAGE) / 12, 0, 1));
  for (const s of dungeonSpots) h = lerp(1.5, h, clamp((Math.hypot(x - s.x, z - s.z) - 7) / 8, 0, 1));
  const shore = RADIUS - 14 + (noise(x / 18, z / 18, 3) - 0.5) * 22;
  h = lerp(h, -1.5, clamp((d - shore) / 10, 0, 1));
  return Math.round(h * 2) / 2;
}

const N = Math.ceil(RADIUS / CELL) + 8;
const SIZE = N * 2;
const heights = new Float32Array(SIZE * SIZE);
const at = (cx, cz) => (cx < -N || cz < -N || cx >= N || cz >= N ? -1.5 : heights[(cz + N) * SIZE + cx + N]);
const heightAt = (x, z) => at(Math.floor(x / CELL), Math.floor(z / CELL));

const DECOR = {
  weide: [['eik', 3], ['struik', 3], ['bloem', 5], ['rots', 1]],
  bos: [['den', 9], ['paddenstoel', 3], ['struik', 2], ['rots', 1]],
  woestijn: [['cactus', 3], ['zandrots', 2], ['botten', 1.5]],
  vulkaan: [['dodeboom', 2.5], ['basalt', 3], ['lava', 2.5]],
};
const DENSITY = { weide: 0.05, bos: 0.13, woestijn: 0.035, vulkaan: 0.06 };

function buildTerrain(group) {
  const CH = 24;
  const c = new THREE.Color();
  for (let gz = -N; gz < N; gz += CH) for (let gx = -N; gx < N; gx += CH) {
    const pos = [], norm = [], col = [], idx = [];
    const quad = (a, b, cc, d, n, color) => {
      const i = pos.length / 3;
      pos.push(...a, ...b, ...cc, ...d);
      for (let k = 0; k < 4; k++) { norm.push(...n); col.push(color.r, color.g, color.b); }
      idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
    for (let cz = gz; cz < Math.min(gz + CH, N); cz++) for (let cx = gx; cx < Math.min(gx + CH, N); cx++) {
      const h = at(cx, cz), x0 = cx * CELL, x1 = x0 + CELL, z0 = cz * CELL, z1 = z0 + CELL;
      const mx = x0 + 1, mz = z0 + 1, d = Math.hypot(mx, mz);
      const tones = ZONES[zoneAt(mx, mz)].ground;
      const onPath = d < VILLAGE + 1 ? (Math.abs(mx) < 2.1 || Math.abs(mz) < 2.1 || d < 7)
        : dungeonSpots.some((s) => Math.hypot(mx - s.x, mz - s.z) < 5);
      c.set(h <= 0 ? '#e2cf94' : onPath ? '#b39a6b' : tones[(cx + cz) & 1]);
      c.multiplyScalar(0.94 + noise(cx * 3.1, cz * 3.7, 8) * 0.12);
      quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], [0, 1, 0], c);
      const side = c.clone().multiplyScalar(0.72);
      let n = at(cx, cz + 1);
      if (n < h) quad([x0, n, z1], [x1, n, z1], [x1, h, z1], [x0, h, z1], [0, 0, 1], side);
      n = at(cx, cz - 1);
      if (n < h) quad([x1, n, z0], [x0, n, z0], [x0, h, z0], [x1, h, z0], [0, 0, -1], side);
      n = at(cx + 1, cz);
      if (n < h) quad([x1, n, z1], [x1, n, z0], [x1, h, z0], [x1, h, z1], [1, 0, 0], side);
      n = at(cx - 1, cz);
      if (n < h) quad([x0, n, z0], [x0, n, z1], [x0, h, z1], [x0, h, z0], [-1, 0, 0], side);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, M.mat);
    m.receiveShadow = true;
    group.add(m);
  }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ color: '#3f8fd0', transparent: true, opacity: 0.85 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = WATER_Y;
  group.add(water);
}

export function buildWorld() {
  for (let cz = -N; cz < N; cz++) for (let cx = -N; cx < N; cx++) heights[(cz + N) * SIZE + cx + N] = cellHeight(cx, cz);

  const group = new THREE.Group();
  const rng = mulberry(SEED);
  buildTerrain(group);

  // Botsingen: een rooster van vakken van 4 bij 4.
  const grid = new Map();
  const solid = (x, z, r) => {
    for (let gx = Math.floor((x - r) / 4); gx <= Math.floor((x + r) / 4); gx++)
      for (let gz = Math.floor((z - r) / 4); gz <= Math.floor((z + r) / 4); gz++) {
        const k = gx * 1000 + gz;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push([x, z, r]);
      }
  };
  const blocked = (x, z, r) => {
    if (heightAt(x, z) < 0) return true;
    for (let gx = Math.floor((x - r) / 4); gx <= Math.floor((x + r) / 4); gx++)
      for (let gz = Math.floor((z - r) / 4); gz <= Math.floor((z + r) / 4); gz++) {
        const list = grid.get(gx * 1000 + gz);
        if (list?.some(([ox, oz, or]) => (x - ox) ** 2 + (z - oz) ** 2 < (r + or) ** 2)) return true;
      }
    return false;
  };

  const place = (parts, x, z, rot = 0) => {
    const m = M.mesh(parts);
    m.position.set(x, heightAt(x, z), z);
    m.rotation.y = rot;
    group.add(m);
    return m;
  };
  const things = [];

  // Dorp
  for (const [x, z, rot, roof] of [[-13, -13, 0.6, '#b5482f'], [13, -13, -0.6, '#3f6fa3'], [-15, 12, 2.2, '#7a5a9a'], [15, 12, -2.2, '#b5482f']]) {
    place(M.houseParts(roof), x, z, rot);
    solid(x, z, 4.3);
  }
  place(M.fountainParts(), 0, 0);
  solid(0, 0, 2.4);
  place(M.smithyParts(), -9, -3.5);
  solid(-9, -3.5, 1.3);
  solid(-7, -3.1, 0.6);
  place(M.stallParts(), 9, -3.5);
  solid(8, -3.5, 1); solid(10, -3.5, 1);
  const npc = (look, x, z, rot) => {
    const c = M.character({ kind: 'humanoid', ...look });
    c.position.set(x, heightAt(x, z), z);
    c.rotation.y = rot;
    c.userData.pose(0, 0, 0);
    group.add(c);
    solid(x, z, 0.5);
  };
  npc({ skin: '#c98f64', cloth: '#5a3a24', hair: '#2d1c10', bulky: true, weapon: 'bijl' }, -8.6, -1.6, 0.3);
  npc({ skin: '#e8b98f', cloth: '#3f7a5a', hair: '#c9883a' }, 9, -5, 0);
  things.push({ type: 'smith', x: -8.6, z: -1.6, r: 3, label: 'Smid', prompt: 'gear verbeteren' });
  things.push({ type: 'shop', x: 9, z: -3.5, r: 3.4, label: 'Winkel', prompt: 'kopen en verkopen' });
  things.push({ type: 'fountain', x: 0, z: 0, r: 4.2, label: 'Fontein', prompt: 'genezen' });

  // Kerkers
  for (const [id, zone] of Object.entries(ZONES)) {
    const d = zone.dungeon;
    place(M.gateParts(d.wall, '#ffb03e'), d.x, d.z);
    for (const ox of [-2.2, 2.2]) solid(d.x + ox, d.z, 1.1);
    solid(d.x, d.z - 0.8, 1);
    things.push({ type: 'dungeon', zone: id, x: d.x, z: d.z + 1.2, r: 3, label: d.name, prompt: `binnengaan (level ${d.levels[0]}+)` });
  }

  // Wolken
  const clouds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, fog: false }), 70);
  for (let i = 0; i < 70; i++) {
    const m = new THREE.Matrix4().makeScale(14 + rng() * 22, 2.5, 9 + rng() * 14);
    m.setPosition((rng() - 0.5) * 560, 55 + rng() * 14, (rng() - 0.5) * 560);
    clouds.setMatrixAt(i, m);
  }
  group.add(clouds);

  const free = (x, z, m) => Math.hypot(x, z) > VILLAGE + m && heightAt(x, z) > 0 && dungeonSpots.every((s) => Math.hypot(x - s.x, z - s.z) > 7 + m);
  const randomSpot = (m, r = 0.8) => {
    for (;;) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * (RADIUS - 8);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (free(x, z, m) && !blocked(x, z, r)) return [x, z];
    }
  };

  // Decor
  const lists = {};
  for (let cz = -N; cz < N; cz++) for (let cx = -N; cx < N; cx++) {
    const x = (cx + 0.2 + rng() * 0.6) * CELL, z = (cz + 0.2 + rng() * 0.6) * CELL;
    const zone = zoneAt(x, z);
    if (rng() > DENSITY[zone] || !free(x, z, 2)) continue;
    const kinds = DECOR[zone];
    let r = rng() * kinds.reduce((s, k) => s + k[1], 0);
    const kind = (kinds.find((k) => (r -= k[1]) < 0) || kinds[0])[0];
    const s = 0.8 + rng() * 0.6;
    (lists[kind] ??= []).push([x, heightAt(x, z), z, s, rng() * Math.PI * 2]);
    if (M.PROPS[kind].r) solid(x, z, M.PROPS[kind].r * s);
  }
  const o = new THREE.Object3D();
  for (const [kind, list] of Object.entries(lists)) {
    const im = new THREE.InstancedMesh(M.boxes(M.PROPS[kind].parts), M.mat, list.length);
    list.forEach(([x, y, z, s, rot], i) => {
      o.position.set(x, y, z);
      o.rotation.y = rot;
      o.scale.setScalar(s);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    im.castShadow = im.receiveShadow = true;
    group.add(im);
  }

  // Schatkisten, verspreid over de wereld
  for (let i = 0; i < 22; i++) {
    const [x, z] = randomSpot(8, 1.2);
    const m = place(M.chestParts(false), x, z, rng() * 6);
    solid(x, z, 0.7);
    things.push({ type: 'chest', id: `w${i}`, x, z, r: 2.4, label: 'Schatkist', prompt: 'openen', level: levelAt(x, z), mesh: m });
  }

  // Vaste plekken waar mobs verschijnen
  const spawns = [];
  while (spawns.length < 170) {
    const [x, z] = randomSpot(6);
    if (spawns.some((s) => Math.hypot(s.x - x, s.z - z) < 9)) continue;
    spawns.push({ x, z, type: pick(ZONES[zoneAt(x, z)].mobs, rng), level: levelAt(x, z) });
  }

  return { kind: 'world', group, heightAt, blocked, los: () => true, things, spawns, spawn: { x: 0, z: 6 } };
}

/** Kaart van het hele eiland, één pixel per vak. */
export function worldMapImage() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = SIZE;
  const ctx = cv.getContext('2d');
  for (let cz = -N; cz < N; cz++) for (let cx = -N; cx < N; cx++) {
    const h = at(cx, cz), x = (cx + 0.5) * CELL, z = (cz + 0.5) * CELL;
    ctx.fillStyle = h < 0 ? '#2f6ea5' : h <= 0 ? '#e2cf94' : Math.hypot(x, z) < VILLAGE ? '#c9b07c' : ZONES[zoneAt(x, z)].map;
    ctx.fillRect(cx + N, cz + N, 1, 1);
  }
  return { cv, toPx: (x, z) => [x / CELL + N, z / CELL + N] };
}
