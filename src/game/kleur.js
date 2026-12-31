// Kleur op Het Einde. Daar is alles nog met potlood geschetst: wit papier en lijnen van inkt. Drie reuzenpotloden geven de
// wereld zijn kleuren terug, en die lopen dan als verf over het land. De Punt zuigt ze er in het laatste gevecht weer uit.
import { clamp } from '../core/util.js';

export const PENS = ['rood', 'geel', 'blauw'];
export const PEN_COLOR = ['#e8303a', '#ffc81e', '#2f6ae8'];
/** Is alles hier van papier? */
export const onPaper = (g) => g.zone === 'einde';
/** Hoeveel er van elke kleur is: 0 is niets, 1 is alles. */
export const pens = (g) => (g.pens ||= PENS.map((k) => +g.p.kleuren.includes(k)));
/** Terug naar wat je zelf al hebt ingekleurd, zonder overgang. */
export const resetPens = (g) => { g.pens = null; g.pours = []; };
/** Laat kleur nummer i over het land lopen vanaf `at`. back: hij komt terug, anders verdwijnt hij. */
export function pour(g, i, at, back = true, { v = 40, max = 400 } = {}) { pens(g); (g.pours ||= []).push({ i, x: at.x, z: at.z, r: 0, v, max, back }); }
/** Elke tel: de kleur loopt verder. De volgende begint pas als de vorige klaar is. */
export function flow(g, dt) {
  const q = g.pours?.[0];
  if (!q) return;
  q.r += q.v * dt;
  if (q.r < q.max) return;
  g.pens[q.i] = +q.back;
  g.pours.shift();
}
/** Wat het scherm moet weten. */
export function paper(g) { const q = g.pours?.[0]; return { pen: pens(g), pour: q ? [q.x, q.z, q.r, (q.i + 1) * (q.back ? 1 : -1)] : null }; }
/** Hoeveel kleur er is op de plek waar je staat; voor de lucht. */
export function tint(g, i) { const q = g.pours?.[0], v = pens(g)[i]; return q?.i !== i ? v : clamp(q.back ? Math.max(v, q.r / 120) : Math.min(v, 1 - q.r / 120), 0, 1); }
