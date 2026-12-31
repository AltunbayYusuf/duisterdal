// Kleuren en vormen van het Wolkenrijk die op meer plekken nodig zijn: bij de bouwwerken, het Luchtkasteel en alles wat beweegt.
import { shade } from './build.js';
import { T } from './textures.js';

const free = { c: 0 }, { PI } = Math;
export const WHITE = '#ffffff', SHADE = '#e2ecfb', RED = '#e8584a', CREAM = '#fff2dc', YELLOW = '#ffcf4a', BLUE = '#4a90dc', WOOD = '#a8783e', DARK = '#6b4a2e';
export const STRIPES = [[RED, CREAM], [BLUE, CREAM], [YELLOW, '#f0884a'], ['#5ac08a', CREAM], ['#c86ad0', '#ffe0f4']];
/** Een wolkje van blokken. k = grootte. */
export const puff = (x, y, z, k = 1, c = WHITE, o = free) => [[2.2 * k, 0.9 * k, 1.5 * k, x, y, z, c, T.CLOTH, o], [1.3 * k, 0.9 * k, 1.2 * k, x - 0.4 * k, y + 0.55 * k, z, c, T.CLOTH, o], [1 * k, 0.7 * k, 1 * k, x + 0.6 * k, y + 0.4 * k, z + 0.1 * k, shade(c, 0.96), T.CLOTH, o], [1.2 * k, 0.6 * k, 1.1 * k, x - 1.2 * k, y - 0.1 * k, z, shade(c, 0.94), T.CLOTH, o], [1.1 * k, 0.6 * k, 1 * k, x + 1.3 * k, y - 0.1 * k, z, shade(c, 0.95), T.CLOTH, o]];

/** Het weer dat je zelf kunt kiezen, op de volgorde van de poppen op de schijf. */
export const WEATHERS = ['helder', 'regen', 'vorst', 'onweer'];
/** Een schaap van wolk. */
export const SHEEP = [[0.96, 0.72, 1.2, 0, 0.78, 0, WHITE, T.CLOTH], [0.74, 0.4, 0.9, 0, 1.18, -0.04, WHITE, T.CLOTH], [1.08, 0.42, 0.8, 0, 0.8, 0.04, SHADE, T.CLOTH], [0.42, 0.46, 0.46, 0, 1.12, 0.76, '#4a4458', T.PLAIN], [0.5, 0.22, 0.32, 0, 1.4, 0.68, WHITE, T.CLOTH], ...[-1, 1].flatMap((k) => [[0.2, 0.09, 0.12, k * 0.3, 1.2, 0.68, '#4a4458', T.PLAIN, { r: [0, 0, k * -0.4] }], [0.07, 0.09, 0.04, k * 0.11, 1.18, 1, WHITE, T.PLAIN, { glow: 0.6 }], [0.13, 0.44, 0.13, k * 0.26, 0.22, 0.38, '#4a4458'], [0.13, 0.44, 0.13, k * 0.26, 0.22, -0.38, '#4a4458']])];
/** De kooi: vier hekken met een opening aan de voorkant, en hoe groot hij is. */
export const PEN = { w: 4.4, z: -3, open: 2.1 };
