// Browsers sturen met een vastgezette muis soms één losse, veel te grote beweging door.
// Dit filter laat zo'n uitschieter vallen, maar een echte snelle draai komt er wel door.
export function spikeFilter() {
  let recent = 0;
  return (v) => {
    const size = Math.abs(v);
    const spike = size > 90 && size > recent * 4 + 60;
    recent = recent * 0.6 + Math.min(size, 200) * 0.4;
    return spike ? 0 : v;
  };
}
