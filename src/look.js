const PER_PIXEL = 0.0014; // radialen per muispixel bij gevoeligheid 1
const FREE = 2.4; // pixels per ms die altijd mogen (ongeveer 190 graden per seconde)
const LONGEST = 33; // na een hapering telt hoogstens zoveel ms beweging mee
export const MAX_PITCH = 1.2; // zo ver kun je omhoog en omlaag kijken

/**
 * Haalt plotse sprongen uit de muisbeweging. Browsers geven soms een paar beeldjes lang veel te
 * grote waarden door, of alles tegelijk na een hapering. We vergelijken de snelheid daarom met de
 * mediaan van de laatste vijf beeldjes: een echte snelle draai houdt aan, een sprong niet.
 */
export function steady() {
  const recent = [0, 0, 0, 0, 0];
  const turn = (pixels, ms, sens) => {
    const speed = pixels / Math.max(ms, 4);
    recent.push(speed);
    recent.shift();
    const median = [...recent].sort((a, b) => a - b)[2];
    const max = Math.max(FREE / sens, 2.2 * median * Math.sign(speed));
    if (Math.abs(speed) > max) {
      turn.jumps++;
      turn.biggest = Math.max(turn.biggest, Math.round(Math.abs(pixels)));
    }
    return Math.max(-max, Math.min(max, speed)) * Math.min(Math.max(ms, 4), LONGEST) * PER_PIXEL * sens;
  };
  turn.jumps = turn.biggest = 0;
  return turn;
}
