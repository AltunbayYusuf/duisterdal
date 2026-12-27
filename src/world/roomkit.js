// Gereedschap voor kamers met iets bijzonders erin, zoals een raadsel of de list van een eindbaas.
// Alles staat op een eigen assenstelsel: u is naar rechts en v is van de ingang naar achteren.
import * as THREE from 'three';
import { mesh, shade } from '../gfx/build.js';

export class RoomKit {
  /** D is de kerker, room de kamer, en [ax, az] wijst van de ingang naar achteren. */
  constructor(D, room, [ax, az]) {
    Object.assign(this, { D, room, ax, az, rx: -az, rz: ax, cx: D.X(room.x), cz: D.Z(room.y), y: room.base, yaw: Math.atan2(-ax, -az), t: 0, stone: D.look(room.floor).wall, tex: D.look(room.floor).wallT, fixed: [] });
    this.root = new THREE.Group();
    this.root.position.set(this.cx, this.y, this.cz);
    this.root.rotation.y = this.yaw;
    D.group.add(this.root);
  }
  P(u, v) { return { x: this.cx + u * this.rx + v * this.ax, z: this.cz + u * this.rz + v * this.az }; }
  /** Waar iemand staat, gezien vanuit deze kamer. */
  local(o) { const x = o.x - this.cx, z = o.z - this.cz; return [x * this.rx + z * this.rz, x * this.ax + z * this.az]; }
  solid(u, v, r, top) { return this.D.space.add({ ...this.P(u, v), r, top: this.y + top }); }
  put(obj, u, y, v) { obj.position.set(u, y, -v); this.root.add(obj); return obj; }
  /** Een lamp die nog kan veranderen, dus die niet in het vaste licht van de muren zit. */
  lamp(u, y, v, color, power, range = 8) { const l = { ...this.P(u, v), y: this.y + y, color, power, range, live: true }; this.D.lights.push(l); return l; }
  /** Iets waar je E op drukt. */
  spot(kind, u, v, i, label, r = 2.1) { const o = { kind, i, ...this.P(u, v), y: this.y, r, label }; this.D.interact.push(o); return o; }
  pedestal(u, v, h = 0.6, w = 0.86) {
    this.fixed.push([w, h, w, u, h / 2, -v, this.stone, this.tex], [w + 0.18, 0.14, w + 0.18, u, h + 0.05, -v, shade(this.stone, 1.25), this.tex], [w + 0.18, 0.12, w + 0.18, u, 0.06, -v, shade(this.stone, 0.8), this.tex]);
    this.solid(u, v, w * 0.56, 1.9);
  }
  /** Alles wat vaststaat wordt één geheel. */
  bakeFixed() { if (this.fixed.length) this.root.add(mesh(this.fixed)); this.fixed = null; }
}
