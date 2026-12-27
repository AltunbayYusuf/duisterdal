// Jezelf in de spiegel. Je kijkt altijd door je eigen ogen, dus alleen daar kun je zien hoe je erbij loopt.
import * as THREE from 'three';
import { heroModel } from './gear.js';
import { makeModel } from './models.js';
import { dispose, mesh } from './build.js';
import { GHOST, layer } from './mirror.js';
import { wingParts } from './view.js';
import { EYE } from '../game/player.js';
import { clamp, lerp } from '../core/util.js';

/** Verandert zodra je iets anders draagt. */
export const outfit = (p) => [p.cls, p.horse, p.glider, ...Object.values(p.gear).map((i) => i && `${i.id}${i.plus}`)].join();

export class Self {
  constructor(stage) {
    this.stage = stage;
    this.root = new THREE.Group();
    this.root.rotation.order = 'YXZ';
    stage.scene.add(this.root);
    this.move = 0;
  }

  dress(p) {
    const worn = outfit(p);
    if (worn === this.worn) return;
    this.worn = worn;
    dispose(this.root);
    this.root.clear();
    this.rig = makeModel(heroModel(p));
    this.horse = p.horse ? makeModel({ kind: 'beast', look: 'horse', skin: typeof p.horse === 'string' ? p.horse : '#8a5a34', cloth: '#3a2418', saddle: true, scale: 1.12 }) : null;
    this.wing = p.glider ? mesh(wingParts(p.glider), false) : null;
    if (this.wing) { this.wing.position.set(0, EYE - 0.02, 0.62); this.wing.rotation.y = Math.PI; }
    for (const o of [this.rig.group, this.horse?.group, this.wing]) if (o) this.root.add(o);
    layer(this.root, GHOST);
  }

  update(dt, g, pitch) {
    const { me, p } = g, on = this.stage.mirror.y != null && !me.dead;
    this.root.visible = on;
    if (!on) return;
    this.dress(p);
    const { rig, horse, wing } = this, a = me.atk, ride = !!me.horse;
    this.move = lerp(this.move, me.moving && (me.grounded || me.swim) ? 1 : 0, Math.min(1, dt * 8));
    this.root.position.set(me.x, me.y, me.z);
    this.root.rotation.set(0, me.yaw + Math.PI, 0);
    rig.group.position.y = ride ? 0.62 : 0;
    rig.group.rotation.set(me.glide ? 1.1 : me.dashT > 0 ? 0.5 : 0, me.spin > 0 ? (1 - me.spin / 0.45) * 6.28 : 0, 0);
    const swing = a ? (a.k < a.at ? (0.6 * a.k) / a.at : 0.6 + (0.4 * (a.k - a.at)) / (1 - a.at)) : me.slam > 0 ? 1 - me.slam / 0.5 : me.cast > 0 ? 1 - me.cast / 0.4 : me.pose ? me.pose.t / me.pose.dur : 0;
    rig.animate({ t: g.t, walk: me.walk, move: ride || me.glide ? 0 : this.move, atk: swing, look: clamp(pitch, -0.8, 0.8), block: me.block, sit: ride });
    if (me.glide) for (const [n, k] of [['armL', 1], ['armR', -1]]) rig.j[n].rotation.set(-2.7, 0, k * 0.2);
    if (horse) { horse.group.visible = ride; if (ride) horse.animate({ t: g.t, walk: me.walk, move: this.move, atk: 0 }); }
    if (wing) wing.visible = !!me.glide;
  }
}
