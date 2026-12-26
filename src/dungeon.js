// Maakt van een plattegrond een kerker met muren, fakkels, mobs, kisten en een eindbaas.
import * as THREE from 'three';
import { ZONES } from './data.js';
import { dungeonMap } from './dungeonmap.js';
import { pick, randInt, noise } from './util.js';
import * as M from './models.js';

export const TILE = 2;
const HEIGHT = 5.6; // hoog genoeg voor de grootste baas

export function buildDungeon(zoneId, playerLevel, cleared) {
  const zone = ZONES[zoneId], def = zone.dungeon;
  // Een kerker die je al verslagen hebt, groeit mee met jouw level.
  const bonus = cleared ? Math.max(0, playerLevel - def.bossLevel) : 0;
  const map = dungeonMap(Math.floor(Math.random() * 1e9));
  const { w, h, open } = map;
  const isOpen = (tx, ty) => tx >= 0 && ty >= 0 && tx < w && ty < h && open[ty * w + tx] === 1;
  const tile = (v) => Math.floor(v / TILE);
  const blocked = (x, z, r) => {
    for (let tx = tile(x - r); tx <= tile(x + r); tx++) for (let ty = tile(z - r); ty <= tile(z + r); ty++) if (!isOpen(tx, ty)) return true;
    return false;
  };
  const los = (ax, az, bx, bz) => {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az));
    for (let i = 1; i < n; i++) if (!isOpen(tile(ax + ((bx - ax) * i) / n), tile(az + ((bz - az) * i) / n))) return false;
    return true;
  };

  const group = new THREE.Group();
  const floors = [], walls = [], torches = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (isOpen(x, y)) { floors.push([x, y]); continue; }
    let edge = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) edge ||= isOpen(x + dx, y + dy);
    if (!edge) continue;
    walls.push([x, y]);
    if (isOpen(x, y + 1) && (x * 7 + y * 3) % 5 === 0) torches.push([x, y]);
  }
  const c = new THREE.Color(), o = new THREE.Object3D();
  const instanced = (geo, list, color, y) => {
    const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), list.length);
    list.forEach(([tx, ty], i) => {
      o.position.set((tx + 0.5) * TILE, y, (ty + 0.5) * TILE);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, c.set(color).multiplyScalar(0.82 + noise(tx * 5.3, ty * 4.7, 2) * 0.36));
    });
    im.receiveShadow = true;
    group.add(im);
    return im;
  };
  instanced(new THREE.BoxGeometry(TILE, 0.4, TILE), floors, def.floor, -0.2);
  instanced(new THREE.BoxGeometry(TILE, HEIGHT, TILE), walls, def.wall, HEIGHT / 2);
  instanced(new THREE.BoxGeometry(TILE, 0.4, TILE), floors, def.wall, HEIGHT + 0.2);
  if (torches.length) {
    const im = new THREE.InstancedMesh(M.boxes([[0.14, 0.6, 0.14, 0, 2, 1.1, '#5a3a1c'], [0.26, 0.32, 0.26, 0, 2.45, 1.1, '#ffb03e']]), new THREE.MeshBasicMaterial({ vertexColors: true }), torches.length);
    torches.forEach(([x, y], i) => {
      o.position.set((x + 0.5) * TILE, 0, (y + 0.5) * TILE);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    group.add(im);
  }

  const center = (r) => [(r.x + 0.5) * TILE, (r.y + 0.5) * TILE];
  const things = [], packs = [];
  let bossSpot;
  for (const room of map.rooms) {
    const [x, z] = center(room);
    const level = () => randInt(...def.levels) + bonus;
    if (room.type === 'start') {
      // De uitgang ligt achter je als je binnenkomt.
      const [nx, nz] = center(map.rooms[1]);
      const ex = x - Math.sign(nx - x) * 4, ez = z - Math.sign(nz - z) * 4;
      const m = M.mesh(M.exitParts(), false);
      m.position.set(ex, 0, ez);
      group.add(m);
      things.push({ type: 'exit', x: ex, z: ez, r: 2, label: 'Uitgang', prompt: 'terug naar buiten' });
    } else if (room.type === 'mobs') {
      const count = randInt(4, 6);
      for (let i = 0; i < count; i++) {
        let mx, mz;
        do {
          mx = x + (Math.random() * 2 - 1) * (room.hw - 1) * TILE;
          mz = z + (Math.random() * 2 - 1) * (room.hh - 1) * TILE;
        } while (blocked(mx, mz, 0.9));
        packs.push({ x: mx, z: mz, type: pick(zone.mobs), level: level(), elite: i === 0 && Math.random() < 0.3 });
      }
    } else if (room.type === 'treasure') {
      const m = M.mesh(M.chestParts(false));
      m.position.set(x, 0, z);
      group.add(m);
      things.push({ type: 'chest', x, z, r: 2.4, label: 'Schatkist', prompt: 'openen', level: def.levels[1] + bonus, mesh: m });
      packs.push({ x: x + 2.5, z, type: pick(zone.mobs), level: level(), elite: true });
    } else {
      bossSpot = { x, z };
      packs.push({ x, z, boss: def.boss, level: def.bossLevel + bonus });
    }
  }
  const [sx, sz] = center(map.rooms[0]), [nx, nz] = center(map.rooms[1]);
  return { kind: 'dungeon', zone: zoneId, group, heightAt: () => 0, blocked, los, things, packs, bossSpot, map, seen: new Uint8Array(w * h), spawn: { x: sx, z: sz, face: Math.atan2(nx - sx, nz - sz) } };
}
