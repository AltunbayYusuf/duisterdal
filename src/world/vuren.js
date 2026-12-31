// De zeven vuren, gezien vanuit Duisterdal. Voor elk groot vuur dat over zee weer brandt, staat er 's nachts een licht aan de
// horizon, hoog genoeg om boven de heuvels uit te komen. Naast het schip van kapitein Mare staat een kijker om ze te tellen.
import * as THREE from 'three';
import { mesh } from '../gfx/build.js';
import { T } from '../gfx/textures.js';
import { ISLES } from '../isles/index.js';
import { clamp } from '../core/util.js';

/** Hoeveel graden naast het oosten elk eiland ligt, een beetje uit elkaar gezet zodat je ze goed kunt tellen. */
const AT = { wolk: -46, zout: -33, koper: -20, zwam: -7, diep: 6, storm: 19, einde: 32 }, FAR = 430, WARM = ['#fff0b8', '#ffd68a', '#ffb85a'];
/** De stukken van een licht: [breed, van, tot, hoe fel]. Naar boven toe dooft het uit. */
const PARTS = [[9, 6, 22, 1], [5, 20, 58, 0.62], [4.2, 58, 96, 0.34], [3.4, 96, 134, 0.17], [2.6, 134, 172, 0.08]];

export class Vuren {
  constructor(world, b) {
    this.group = new THREE.Group();
    this.lights = ISLES.map(({ id }) => {
      const a = ((AT[id] ?? 40) * Math.PI) / 180, x = Math.cos(a) * FAR, z = Math.sin(a) * FAR, on = new THREE.Group();
      const mats = PARTS.map(([w, from, to, k], i) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(WARM[Math.min(i, 2)]).multiplyScalar(i ? 1.3 : 2.4), transparent: true, opacity: 0, depthWrite: false, fog: false }), q = new THREE.Mesh(new THREE.BoxGeometry(w, to - from, w), m); q.position.set(x, (from + to) / 2, z); on.add(q); return [m, k]; });
      on.visible = false;
      this.group.add(on);
      return { id, on, mats, lit: false, k: 0, wait: 0 };
    });
    world.group.add(this.group);
    // De kijker op de kade, een paar passen naast de steiger
    const [x, z] = b.at(-6.2, -0.8), y = world.floor(x, z), g = new THREE.Group();
    g.add(mesh([[0.12, 1.3, 0.12, 0, 0.62, 0, '#5a3a20', T.BARK], [0.1, 1.2, 0.1, 0.24, 0.55, 0.1, '#6b4526', T.BARK, { r: [0.1, 0, 0.36] }], [0.1, 1.2, 0.1, -0.24, 0.55, 0.1, '#6b4526', T.BARK, { r: [0.1, 0, -0.36] }], [0.24, 0.24, 0.8, 0, 1.38, 0.1, '#e8bd4a', T.METAL, { r: [-0.12, 0, 0] }], [0.3, 0.3, 0.2, 0, 1.43, 0.52, '#b8862a', T.METAL, { r: [-0.12, 0, 0] }], [0.16, 0.16, 0.2, 0, 1.32, -0.36, '#3a2418', T.METAL, { r: [-0.12, 0, 0] }]]));
    g.position.set(x, y, z);
    g.rotation.y = Math.PI / 2;
    world.group.add(g);
    world.space.add({ x, z, r: 0.34, top: y + 1.4 });
    this.spot = { x, y, z };
    world.thing({ kind: 'eigen', use: 'uitkijk', x, y, z, r: 2.4, label: 'Kijk over zee' });
  }
  /** Welke vuren branden er? again: tel ze opnieuw, één voor één. */
  show(list, again = false) { let n = 0; for (const o of this.lights) { o.lit = list.includes(o.id); if (again && o.lit) { o.k = 0; o.wait = 0.9 + n++ * 0.55; } } }
  /** Ze gaan met de kijker mee, dus ze blijven altijd even ver weg. */
  tick(dt, t, night, cam) {
    this.group.position.set(cam.x, 0, cam.z);
    const dark = clamp((night - 0.25) * 2, 0, 1);
    for (const [i, o] of this.lights.entries()) {
      if (o.wait > 0) o.wait -= dt; else o.k = clamp(o.k + (o.lit ? dt : -dt), 0, 1);
      const v = o.k * dark;
      if (!(o.on.visible = v > 0.01)) continue;
      for (const [m, k] of o.mats) m.opacity = v * k * (0.88 + 0.12 * Math.sin(t * 1.7 + i * 2.1 + k * 4));
    }
  }
}
