// Muziek die zichzelf schrijft: per gebied een toonsoort, tempo en instrumenten. Wordt het spannend, dan vallen de trommels in.
import { mulberry } from './util.js';
import { looks } from '../isles/index.js';

const SCALES = {
  majeur: [0, 2, 4, 5, 7, 9, 11], lydisch: [0, 2, 4, 6, 7, 9, 11], dorisch: [0, 2, 3, 5, 7, 9, 10], mineur: [0, 2, 3, 5, 7, 8, 10], harmonisch: [0, 2, 3, 5, 7, 8, 11], hijaz: [0, 1, 4, 5, 7, 8, 10], frygisch: [0, 1, 3, 5, 7, 8, 10],
};
/** chords = trappen per maat. density = kans op een noot. lead/arp = instrument. */
const SONGS = {
  titel: { bpm: 76, root: 50, scale: 'dorisch', chords: [0, 5, 3, 4, 0, 2, 6, 4], pad: 0.7, arp: 'harp', arpV: 0.8, lead: 'fluit', leadV: 0.8, bass: 0.6 },
  dorp: { bpm: 104, root: 50, scale: 'majeur', chords: [0, 4, 5, 3, 0, 4, 3, 4], pad: 0.35, arp: 'luit', arpV: 0.9, lead: 'fluit', leadV: 0.9, bass: 0.7, beat: 'dans' },
  weide: { bpm: 84, root: 55, scale: 'majeur', chords: [0, 3, 0, 4, 5, 3, 0, 4], pad: 0.5, arp: 'luit', arpV: 0.7, lead: 'fluit', leadV: 0.8, bass: 0.5 },
  bos: { bpm: 72, root: 45, scale: 'dorisch', chords: [0, 0, 3, 0, 6, 3, 0, 4], pad: 0.7, arp: 'harp', arpV: 0.55, lead: 'fluit', leadV: 0.65, bass: 0.5 },
  moeras: { bpm: 60, root: 40, scale: 'frygisch', chords: [0, 1, 0, 6, 0, 1, 3, 0], pad: 0.8, arp: 'bel', arpV: 0.25, lead: 'laag', leadV: 0.6, bass: 0.7 },
  woestijn: { bpm: 92, root: 50, scale: 'hijaz', chords: [0, 0, 1, 0, 3, 1, 0, 0], pad: 0.45, arp: 'luit', arpV: 0.8, lead: 'fluit', leadV: 0.9, bass: 0.6, beat: 'hand' },
  sneeuw: { bpm: 66, root: 53, scale: 'lydisch', chords: [0, 1, 0, 4, 5, 1, 3, 4], pad: 0.75, arp: 'bel', arpV: 0.7, lead: 'bel', leadV: 0.7, bass: 0.35 },
  vulkaan: { bpm: 78, root: 36, scale: 'mineur', chords: [0, 0, 5, 4, 0, 0, 3, 4], pad: 0.8, arp: 'laag', arpV: 0.4, lead: 'hoorn', leadV: 0.55, bass: 0.9, beat: 'diep' },
  schaduw: { bpm: 58, root: 47, scale: 'harmonisch', chords: [0, 5, 0, 6, 3, 0, 5, 4], pad: 0.85, arp: 'bel', arpV: 0.45, lead: 'hoorn', leadV: 0.5, bass: 0.6 },
  kerker: { bpm: 64, root: 45, scale: 'mineur', chords: [0, 0, 5, 0, 3, 0, 1, 4], pad: 0.8, arp: 'harp', arpV: 0.28, lead: 'bel', leadV: 0.35, bass: 0.7 },
  baas: { bpm: 138, root: 45, scale: 'harmonisch', chords: [0, 0, 5, 6, 0, 0, 3, 4], pad: 0.55, arp: 'jacht', arpV: 0.7, lead: 'hoorn', leadV: 0.9, bass: 1, beat: 'strijd' },
  ...looks('song'),
};
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export class Music {
  constructor(ctx, out, white) {
    this.ctx = ctx;
    this.white = white;
    this.level = ctx.createGain();
    this.level.gain.value = 0;
    this.level.connect(out);
    // Een beetje echo maakt de losse noten ruimtelijk.
    const d = ctx.createDelay(1), f = ctx.createGain(), lp = ctx.createBiquadFilter();
    d.delayTime.value = 0.36;
    f.gain.value = 0.36;
    lp.frequency.value = 1900;
    this.echo = ctx.createGain();
    this.echo.gain.value = 0.4;
    this.echo.connect(d);
    d.connect(lp).connect(f).connect(d);
    lp.connect(this.level);
    this.tension = 0;
  }

  update(dt, place) {
    const want = place.song in SONGS ? place.song : 'weide', key = `${want}${place.key || 0}`;
    this.tension += ((place.tension || 0) - this.tension) * Math.min(1, dt * 0.8);
    const t = this.ctx.currentTime;
    if (key !== this.key) {
      // Eerst wegsterven, dan het nieuwe stuk.
      if (this.key && !this.fadeEnd) { this.level.gain.cancelScheduledValues(t); this.level.gain.setTargetAtTime(0, t, want === 'baas' ? 0.15 : 0.5); this.fadeEnd = t + (want === 'baas' ? 0.6 : 1.8); }
      if (this.fadeEnd && t < this.fadeEnd) return;
      this.fadeEnd = 0;
      this.key = key;
      this.song = SONGS[want];
      this.shift = place.key || 0;
      this.step = 0;
      this.at = t + 0.1;
      this.rng = mulberry((Math.random() * 1e9) | 0);
      this.motif = null;
      this.level.gain.cancelScheduledValues(t);
      this.level.gain.setValueAtTime(0, t);
      this.level.gain.linearRampToValueAtTime(1, t + (want === 'baas' ? 0.4 : 3));
    }
    if (this.at < t - 0.5) this.at = t + 0.05; // het tabblad sliep even
    while (this.at < t + 0.3) { this.play(this.at, this.step++); this.at += 60 / this.song.bpm / 4; }
  }

  /** Toon op een trap van de toonladder. */
  note(deg, oct = 0) { const s = SCALES[this.song.scale], n = s.length, o = Math.floor(deg / n); return this.song.root + this.shift + s[deg - o * n] + 12 * (o + oct); }

  play(t, step) {
    const s = this.song, { rng } = this, bar = Math.floor(step / 16), i = step % 16, chord = s.chords[bar % s.chords.length], beat = 60 / s.bpm, hot = this.tension;
    if (i === 0) {
      if (s.pad) for (const d of [0, 2, 4]) this.pad(this.note(chord + d, s.root < 44 ? 1 : 0), t, beat * 4.4, 0.05 * s.pad);
      if (bar % 4 === 0 || !this.motif) this.write(bar);
    }
    if (s.bass && (i === 0 || i === 10 || (s.beat === 'strijd' && i % 2 === 0) || (hot > 0.4 && i % 4 === 2))) this.bass(this.note(chord, s.root > 48 ? -2 : -1), t, beat * (i ? 0.5 : 1.6), 0.13 * s.bass * (i ? 0.7 : 1));
    // Gebroken akkoorden
    const spread = s.arp === 'jacht' ? 1 : 2;
    if (i % spread === 0 && (s.arp === 'jacht' || rng() < 0.35 + 0.45 * s.arpV)) this.voice(s.arp, this.note(chord + [0, 2, 4, 7, 4, 2, 9, 4][(step / spread) & 7], s.root < 44 ? 1 : 0), t, beat * 0.9, 0.055 * s.arpV * (i % 8 === 0 ? 1.25 : 0.9));
    // Melodie: een motief van vier maten dat terugkeert, met af en toe een rustpauze.
    if (bar % 16 >= 4 && bar % 8 < 7) for (const n of this.motif) if (n.bar === bar % 4 && n.i === i) this.voice(s.lead, this.note(n.deg + (n.follow ? chord : 0), s.root < 44 ? 2 : 1), t, beat * n.len, 0.075 * s.leadV);
    this.drums(t, i, bar, s.beat, hot);
  }

  write() {
    const { rng } = this, out = [];
    let deg = 4 + Math.floor(rng() * 3);
    for (let bar = 0; bar < 4; bar++) for (let i = 0; i < 16;) {
      const len = [2, 4, 4, 6, 8][Math.floor(rng() * 5)];
      if (rng() < 0.72) { deg = Math.max(0, Math.min(10, deg + [-2, -1, -1, 1, 1, 2, 3][Math.floor(rng() * 7)])); out.push({ bar, i, deg: bar === 3 && i >= 8 ? [0, 4, 7][Math.floor(rng() * 3)] : deg, len: len / 4 + 0.2, follow: i === 0 && rng() < 0.4 }); }
      i += len;
    }
    this.motif = out;
  }

  drums(t, i, bar, kind, hot) {
    hot *= 0.55;
    if (kind === 'dans') { if (i === 0 || i === 6) this.kick(t, 0.16); if (i === 4 || i === 12) this.hat(t, 0.05, 2600); if (i % 4 === 2) this.hat(t, 0.025); }
    if (kind === 'hand') { if ([0, 6, 10].includes(i)) this.tom(t, i ? 150 : 96, 0.2); if ([3, 4, 12, 14].includes(i)) this.tom(t, 260, 0.08); }
    if (kind === 'klok') { if (i % 4 === 0) this.hat(t, i % 8 ? 0.03 : 0.05, i % 8 ? 2200 : 3600); if (i === 0) this.tom(t, 74, 0.14); }
    if (kind === 'diep' && (i === 0 || i === 3 || (i === 11 && bar % 2))) this.tom(t, 62, 0.22);
    if (kind === 'strijd') { if (i % 4 === 0) this.kick(t, 0.22); if (i === 4 || i === 12) this.snare(t, 0.13); if (i % 2 === 0) this.hat(t, i % 4 ? 0.05 : 0.03); if (bar % 4 === 3 && i > 11) this.tom(t, 220 - i * 8, 0.15); return; }
    // Vijanden in de buurt: trommels eronder.
    if (hot > 0.08) { if (i === 0 || i === 6 || i === 8) this.tom(t, i === 6 ? 92 : 68, 0.36 * hot); if (i === 4 || i === 12) this.snare(t, 0.09 * hot); if (i % 2 === 0) this.hat(t, 0.028 * hot); }
  }

  // Instrumenten
  env(v, t, a, dur) { const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); return g; }
  osc(type, f, t, dur, to, detune = 0) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(to); o.start(t); o.stop(t + dur + 0.05); return o; }
  filter(f, q = 0.5) { const b = this.ctx.createBiquadFilter(); b.frequency.value = f; b.Q.value = q; return b; }

  pad(m, t, dur, v) {
    const { ctx } = this, g = ctx.createGain(), b = this.filter(700), f = hz(m);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    this.osc('sawtooth', f, t, dur, b, -7);
    this.osc('sawtooth', f, t, dur, b, 6);
    b.connect(g).connect(this.level);
  }
  bass(m, t, dur, v) { const g = this.env(v, t, 0.01, dur), b = this.filter(420); this.osc('triangle', hz(m), t, dur, g); this.osc('sawtooth', hz(m), t, dur, b); b.connect(g); g.connect(this.level); }

  voice(kind, m, t, dur, v) {
    const f = hz(m), send = (g) => { g.connect(this.level); g.connect(this.echo); };
    if (kind === 'fluit') {
      const g = this.env(v * 1.1, t, 0.05, dur * 1.5), o = this.osc('triangle', f, t, dur * 1.5, g), l = this.ctx.createOscillator(), k = this.ctx.createGain();
      this.osc('sine', f * 2, t, dur * 1.5, g).detune.value = 3;
      l.frequency.value = 5.2;
      k.gain.setValueAtTime(0, t);
      k.gain.linearRampToValueAtTime(f * 0.008, t + 0.3);
      l.connect(k).connect(o.frequency);
      l.start(t);
      l.stop(t + dur * 1.5);
      send(g);
    } else if (kind === 'luit' || kind === 'harp' || kind === 'jacht') {
      const g = this.env(v * (kind === 'jacht' ? 0.8 : 1.3), t, 0.004, kind === 'harp' ? 1.3 : kind === 'jacht' ? 0.18 : 0.55), b = this.filter(kind === 'harp' ? 2000 : 2700, 1.2);
      b.frequency.setValueAtTime(kind === 'harp' ? 2400 : 3600, t);
      b.frequency.exponentialRampToValueAtTime(500, t + 0.4);
      this.osc(kind === 'harp' ? 'triangle' : 'sawtooth', f, t, 1.3, b);
      b.connect(g);
      send(g);
    } else if (kind === 'bel') { const g = this.env(v, t, 0.003, 2.1), h = this.env(v * 0.35, t, 0.002, 0.7); this.osc('sine', f * 2, t, 2.1, g); this.osc('sine', f * 5.42, t, 0.7, h); send(g); send(h); } else {
      const g = this.env(v, t, 0.09, dur * 1.4), b = this.filter(kind === 'laag' ? 520 : 950, 1);
      this.osc('sawtooth', kind === 'laag' ? f / 2 : f, t, dur * 1.4, b, 5);
      this.osc('sawtooth', kind === 'laag' ? f / 2 : f, t, dur * 1.4, b, -6);
      b.connect(g);
      send(g);
    }
  }
  kick(t, v) { const g = this.env(v, t, 0.003, 0.22), o = this.osc('sine', 120, t, 0.22, g); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.16); g.connect(this.level); }
  tom(t, f, v) { const g = this.env(v, t, 0.004, 0.32), o = this.osc('sine', f, t, 0.32, g); o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.09); g.connect(this.level); }
  puff(t, type, f, v, dur) { const s = this.ctx.createBufferSource(), b = this.filter(f), g = this.env(v, t, 0.002, dur); b.type = type; s.buffer = this.white; s.connect(b).connect(g).connect(this.level); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  hat(t, v, f = 7000) { this.puff(t, 'highpass', f, v, 0.05); }
  snare(t, v) { this.puff(t, 'bandpass', 1900, v * 1.6, 0.16); this.puff(t, 'highpass', 4200, v * 0.6, 0.1); }
}
