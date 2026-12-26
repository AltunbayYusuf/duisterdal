// Browsers sturen met een vastgezette muis soms plots veel te grote bewegingen door, ook
// meerdere na elkaar en vaak in de omgekeerde richting. Een echte hand versnelt geleidelijk:
// elke stap mag daarom maar beperkt groter zijn dan de vorige, en nooit groter dan `max` pixels.
const START = 25;

export function limiter(max) {
  let last = 0;
  return (v) => {
    const same = Math.sign(v) === Math.sign(last);
    const allowed = Math.min(max, START + (same ? Math.abs(last) * 2 : 0));
    last = Math.max(-allowed, Math.min(allowed, v));
    return last;
  };
}
