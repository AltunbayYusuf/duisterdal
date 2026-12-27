// Bouwt geometrie uit gekleurde blokjes met een pixeltexture.
// Een onderdeel is [breedte, hoogte, diepte, x, y, z, kleur, texture, opties].
// Opties: r = [rx, ry, rz] draaiing, glow = gloed, sway = wind, fit = texture precies op het vlak,
// leaf = hoort bij het loof (met gaatjes), flat = geen schaduw onderaan.
import * as THREE from 'three';
import { T } from './textures.js';
import { solid, foliage } from './material.js';
import { hash } from '../core/util.js';

const col = new THREE.Color(), eul = new THREE.Euler(), mtx = new THREE.Matrix4(), vec = new THREE.Vector3();
const colors = new Map();
/** Hexkleur naar lineaire waarden, met een geheugen omdat dezelfde kleuren vaak terugkomen. */
export function rgb(hex) {
  if (!colors.has(hex)) { col.set(hex); colors.set(hex, [col.r, col.g, col.b]); }
  return colors.get(hex);
}
export const shade = (hex, f) => {
  col.set(hex).multiplyScalar(f);
  return `#${col.getHexString()}`;
};
export const blend = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

// Per vlak: normaal, vier hoeken (0/1 per as) en welke maten de texture bepalen.
const FACES = [
  [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], 2, 1],
  [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], 2, 1],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], 0, 2],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], 0, 2],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], 0, 1],
  [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], 0, 1],
];
const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];

class Layer {
  constructor() { this.pos = []; this.norm = []; this.col = []; this.uv = []; this.mat = []; this.idx = []; }
  get size() { return this.pos.length / 3; }
}

export class Builder {
  constructor() { this.s = new Layer(); this.f = new Layer(); }

  /** Eén vierhoek: hoeken in tegenwijzerzin gezien van voren. */
  quad(l, p, n, c, uv, tex, glow = 0, sway = [0, 0, 0, 0], both = false) {
    const i = l.size;
    for (let k = 0; k < 4; k++) {
      l.pos.push(p[k][0], p[k][1], p[k][2]);
      l.norm.push(n[0], n[1], n[2]);
      const m = c[k] || c[0];
      l.col.push(m[0], m[1], m[2]);
      l.uv.push(uv[k][0], uv[k][1]);
      l.mat.push(tex, glow, sway[k]);
    }
    l.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    if (both) l.idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
  }

  box([w, h, d, x, y, z, color, tex = T.PLAIN, o = {}]) {
    const l = o.leaf ? this.f : this.s, c = rgb(color), size = [w, h, d], i0 = l.size;
    const low = o.flat || h < 0.25 ? 1 : 0.8, base = c.map((v) => v * low);
    const ou = o.fit ? 0 : Math.floor(hash(x * 13, z * 7, 3) * 16) / 16, ov = o.fit ? 0 : Math.floor(hash(y * 11, x * 5, 4) * 16) / 16;
    if (o.r) mtx.makeRotationFromEuler(eul.set(o.r[0], o.r[1], o.r[2]));
    for (const [n, corners, ua, va] of FACES) {
      if (o.skip === 'bottom' && n[1] < 0) continue;
      const i = l.size, un = o.fit ? 1 : size[ua], vn = o.fit ? 1 : size[va];
      let nx = n[0], ny = n[1], nz = n[2];
      if (o.r) { vec.set(nx, ny, nz).applyMatrix4(mtx); nx = vec.x; ny = vec.y; nz = vec.z; }
      for (let k = 0; k < 4; k++) {
        const q = corners[k];
        let px = (q[0] - 0.5) * w, py = (q[1] - 0.5) * h, pz = (q[2] - 0.5) * d;
        if (o.r) { vec.set(px, py, pz).applyMatrix4(mtx); px = vec.x; py = vec.y; pz = vec.z; }
        l.pos.push(px + x, py + y, pz + z);
        l.norm.push(nx, ny, nz);
        const m = q[1] ? c : base;
        l.col.push(m[0], m[1], m[2]);
        l.uv.push(ou + UV[k][0] * un, ov + UV[k][1] * vn);
        l.mat.push(tex, o.glow || 0, (o.sway || 0) * (o.sway && q[1] ? 1 : o.sway ? 0.5 : 0));
      }
      l.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    return i0;
  }

  parts(list) { for (const p of list) this.box(p); return this; }

  /** Twee gekruiste vlakken: gras, bloemen, riet. */
  cross(w, h, x, y, z, color, tex, sway = 1, glow = 0) {
    const c = rgb(color), dark = c.map((v) => v * 0.72), r = w * 0.36;
    for (const s of [1, -1]) {
      this.quad(this.f, [[x - r, y, z - r * s], [x + r, y, z + r * s], [x + r, y + h, z + r * s], [x - r, y + h, z - r * s]], [0, 1, 0], [dark, dark, c, c], UV, tex, glow, [0, 0, sway, sway], true);
    }
  }

  /** Kopieert een vooraf gebakken model met kwartslagen, schaal en tint. */
  add(baked, x, y, z, quarter = 0, scale = 1, tint = null) {
    const co = [1, 0, -1, 0][quarter & 3], si = [0, 1, 0, -1][quarter & 3];
    for (const k of ['s', 'f']) {
      const a = baked[k], l = this[k], base = l.size;
      for (let i = 0; i < a.pos.length; i += 3) {
        const px = a.pos[i] * scale, pz = a.pos[i + 2] * scale;
        l.pos.push(px * co + pz * si + x, a.pos[i + 1] * scale + y, -px * si + pz * co + z);
        const nx = a.norm[i], nz = a.norm[i + 2];
        l.norm.push(nx * co + nz * si, a.norm[i + 1], -nx * si + nz * co);
        if (tint) l.col.push(a.col[i] * tint[0], a.col[i + 1] * tint[1], a.col[i + 2] * tint[2]);
        else l.col.push(a.col[i], a.col[i + 1], a.col[i + 2]);
        l.mat.push(a.mat[i], a.mat[i + 1], a.mat[i + 2]);
      }
      for (const v of a.uv) l.uv.push(v);
      for (const i of a.idx) l.idx.push(base + i);
    }
    return this;
  }

  geometry(k = 's') {
    const l = this[k];
    if (!l.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(l.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(l.norm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(l.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(l.uv, 2));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(l.mat, 3));
    if (l.light) g.setAttribute('aLight', new THREE.BufferAttribute(l.light, 3)); // vooraf uitgerekend, zie world/lightmap.js
    g.setIndex(l.size > 65535 ? new THREE.Uint32BufferAttribute(l.idx, 1) : new THREE.Uint16BufferAttribute(l.idx, 1));
    return g;
  }

  /** Maakt een groep met de vaste blokken en het loof. */
  build({ shadow = true } = {}) {
    const group = new THREE.Group();
    for (const [k, mat] of [['s', solid], ['f', foliage]]) {
      const g = this.geometry(k);
      if (!g) continue;
      const m = new THREE.Mesh(g, mat);
      m.castShadow = shadow;
      m.receiveShadow = true;
      group.add(m);
    }
    return group;
  }
}

export const bake = (parts, extra) => {
  const b = new Builder().parts(parts);
  extra?.(b);
  return b;
};

/** Losse mesh uit onderdelen (alleen vaste blokken). */
export function mesh(parts, shadow = true) {
  const m = new THREE.Mesh(new Builder().parts(parts).geometry(), solid);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

const cache = new Map();
/** Geometrie met geheugen: gelijke onderdelen delen dezelfde geometrie. Niet weggooien! */
export function sharedGeo(parts) {
  const key = JSON.stringify(parts);
  if (!cache.has(key)) {
    const g = new Builder().parts(parts).geometry();
    g.userData.shared = true;
    cache.set(key, g);
  }
  return cache.get(key);
}

/** Ruimt geometrie op die niet gedeeld wordt. Materialen zijn altijd gedeeld. */
export function dispose(obj) {
  obj.traverse((o) => {
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
}
