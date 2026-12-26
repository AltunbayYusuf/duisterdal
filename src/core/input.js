// Toetsenbord en muis. Lopen, springen en vaardigheden gaan op de plaats van de toets (WASD = ZQSD op azerty), de rest op de letter.
import { steady, MAX_PITCH } from './look.js';
import { clamp } from './util.js';

export class Input {
  /**
   * canvas: het speelbeeld. on: { playing() = mag er gespeeld worden, key(letter, event), lost() = muis losgelaten, click() }
   */
  constructor(canvas, on) {
    Object.assign(this, { canvas, on, yaw: 0, pitch: 0, sens: 1 });
    this.held = new Set();
    this.moved = { x: 0, y: 0 }; // muisbeweging sinds het vorige beeldje
    this.turnX = steady();
    this.turnY = steady();
    this.queue = { jump: false, dash: false, attack: false, skill: -1 };
    this.attacking = this.blocking = this.couldLock = false;
    this.edge = 0;
    this.listen();
  }

  get locked() { return document.pointerLockElement === this.canvas; }
  /** Kan de muis vast, maar is hij even los? Dan staat het spel stil tot de volgende klik. */
  get loose() { return this.couldLock && !this.locked; }

  // Kan mislukken vlak na Esc; dan pakt de volgende klik op het beeld de muis weer vast.
  // Zonder muisversnelling van Windows is de beweging gelijkmatiger; niet elke browser kan dat.
  async lock() {
    try { await this.canvas.requestPointerLock({ unadjustedMovement: true }); } catch (e) {
      if (e.name === 'NotSupportedError') try { await this.canvas.requestPointerLock(); } catch { /* niet beschikbaar */ }
    }
  }
  unlock() { document.exitPointerLock?.(); }
  clear() { this.held.clear(); this.attacking = this.blocking = false; this.moved.x = this.moved.y = 0; Object.assign(this.queue, { jump: false, dash: false, attack: false, skill: -1 }); }

  listen() {
    const { held, moved, queue, canvas, on } = this;
    document.addEventListener('pointerlockchange', () => {
      moved.x = moved.y = 0;
      if (this.locked) { this.couldLock = true; return; }
      this.clear();
      on.lost();
    });
    addEventListener('keydown', (e) => {
      const typing = /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range';
      if (typing) return;
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && e.target.type !== 'range') e.preventDefault();
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      held.add(e.code);
      if (on.playing()) {
        if (e.code === 'Space') queue.jump = true;
        else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') queue.dash = true;
        else if (/^(Digit|Numpad)[1-5]$/.test(e.code)) queue.skill = Number(e.code.slice(-1)) - 1;
        else if (e.code === 'KeyC') queue.skill = 4; // de vaardigheid van je wapen
      }
      on.key(e.key.toLowerCase(), e);
    });
    addEventListener('keyup', (e) => held.delete(e.code));
    addEventListener('blur', () => this.clear());
    canvas.addEventListener('mousedown', (e) => {
      if (on.click()) return;
      if (!this.locked) {
        this.lock();
        if (this.couldLock) return; // deze klik dient alleen om verder te spelen
      }
      if (e.button === 0) this.attacking = queue.attack = true;
      if (e.button === 2) this.blocking = true;
      if (e.button === 1) { e.preventDefault(); queue.dash = true; }
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.attacking = false; if (e.button === 2) this.blocking = false; });
    addEventListener('mousemove', (e) => {
      if (!on.playing() || this.loose) return;
      // Zonder vastgezette muis draait het beeld ook door zolang de muis aan de zijkant staat.
      const side = (e.clientX / innerWidth) * 2 - 1;
      this.edge = this.locked || e.target !== canvas || Math.abs(side) < 0.7 ? 0 : (Math.sign(side) * (Math.abs(side) - 0.7)) / 0.3;
      moved.x += e.movementX;
      moved.y += e.movementY;
    });
    document.addEventListener('mouseleave', () => { this.edge = 0; });
    addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** Invoer voor dit beeldje. ms is de echte tijd sinds het vorige; `slow` maakt richten rustiger. */
  read(dt, ms, slow = 1) {
    const { moved, held, queue } = this, sens = this.sens;
    this.yaw -= this.turnX(moved.x, ms, sens) * slow;
    this.pitch = clamp(this.pitch - this.turnY(moved.y, ms, sens) * slow, -MAX_PITCH, MAX_PITCH);
    moved.x = moved.y = 0;
    const down = (...c) => c.some((k) => held.has(k));
    this.yaw -= (down('ArrowRight') - down('ArrowLeft') + (this.locked ? 0 : this.edge)) * 2.6 * sens * dt;
    const f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'), r = down('KeyD') - down('KeyA'), s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const input = { mx: r * c - f * s, mz: -r * s - f * c, yaw: this.yaw, pitch: this.pitch, attack: this.attacking || queue.attack, block: this.blocking, jump: queue.jump, glide: held.has('Space'), dash: queue.dash, skill: queue.skill };
    queue.jump = queue.dash = queue.attack = false;
    queue.skill = -1;
    return input;
  }
}
