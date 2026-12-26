const PER_PIXEL = 0.0014; // radialen per muispixel bij gevoeligheid 1
export const MAX_PITCH = 1.2; // zo ver kun je omhoog en omlaag kijken
export const YAW_SPEED = 10, PITCH_SPEED = 3.5; // hoogste draaisnelheid in radialen per seconde

/**
 * Zet de muisbeweging van één beeldje om in een draaihoek. Hoe snel of schokkerig de muis ook
 * doorkomt, het beeld draait nooit sneller dan `speed`. Wat daarboven komt, vervalt.
 */
export function turn(pixels, sens, speed, dt) {
  const max = speed * dt;
  return Math.max(-max, Math.min(max, pixels * PER_PIXEL * sens));
}
