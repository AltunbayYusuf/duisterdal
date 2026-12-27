// Hoe elke kerker eruitziet: het gesteente, de kleuren per verdieping, het licht en welke zalen er zijn.
import { T } from '../gfx/textures.js';
import { all } from '../isles/index.js';

/**
 * style = rots (een grot), steen (gehouwen zalen met bogen) of hout (een scheepsromp), up = de kerker gaat omhoog,
 * plans = hoe vaak elke vorm van zaal voorkomt, deep = wat er onder in een afgrond ligt.
 * cloth = kleuren van vlaggen en lopers, emblem = wat erop staat, flame = kleur van de kaarsen.
 * tiers = de verdiepingen van de ingang naar de baas: naam, kleuren en welke aankleding erbij hoort.
 */
export const THEMES = {
  cave: {
    style: 'rots', cloth: ['#8a3a2e', '#e8bd4a'], emblem: T.SKULLS, wall: T.ROCK, floor: T.DIRT, ceil: T.ROCK, trim: '#7a5634', trimT: T.PLANK, torch: '#ffa040', sky: '#93a3cc', rough: true, plans: { vlak: 1.2, kuil: 1.6, kloof: 1.6, balkon: 1.4 }, deep: 'water',
    props: ['krat', 'ton', 'botten', 'mossteen', 'paddo', 'pot'], hazard: null, air: { stof: 1 },
    tiers: [{ name: 'De Oude Mijn', wall: '#a59a8a', floor: '#8a745c', dress: 'mijn' }, { name: 'Het Goblinkamp', wall: '#949480', floor: '#7a6c54', dress: 'kamp' }, { name: 'De Troonzaal van Grom', wall: '#96867e', floor: '#765f52', dress: 'hof' }],
  },
  nest: {
    style: 'rots', cloth: ['#4a3a5e', '#b98aff'], flame: '#b8a0ff', wall: T.BARK, floor: T.MUD, ceil: T.BARK, trim: '#4a3a48', trimT: T.BARK, torch: '#c8a4ff', sky: '#8e94b8', rough: true, plans: { vlak: 1.2, kloof: 2, kuil: 1.6, balkon: 1 }, deep: 'gif',
    props: ['gloeipaddo', 'botten', 'pot', 'gloeipaddo', 'stronk'], webs: true, hazard: 'gif', air: { spoor: 1 },
    tiers: [{ name: 'De Holle Boom', wall: '#94755a', floor: '#6a5844', dress: 'boom' }, { name: 'De Webgangen', wall: '#867882', floor: '#5c5258', dress: 'web' }, { name: 'De Eierkamer', wall: '#80687c', floor: '#584856', dress: 'eieren' }],
  },
  temple: {
    style: 'steen', cloth: ['#2f6a5a', '#ffd24a'], emblem: T.GLYPH, wall: T.MOSSBLOCK, floor: T.SLAB, ceil: T.BLOCK, trim: '#c2bfa2', trimT: T.BLOCK, torch: '#ffd27a', sky: '#8fbfb8', plans: { vlak: 0.8, kuil: 1.8, zuilen: 1.4, kloof: 1.4, balkon: 1 }, deep: 'water', frieze: [T.GLYPH, '#c9b468'],
    props: ['pot', 'pot', 'gloeipaddo', 'mossteen', 'ton'], vines: true, hazard: 'gif', air: { spoor: 1 },
    tiers: [{ name: 'De Voorhof', wall: '#b9b7a0', floor: '#989680', dress: 'voorhof' }, { name: 'De Verdronken Zalen', wall: '#94aaa4', floor: '#78908c', dress: 'water' }, { name: 'Het Heiligdom', wall: '#b8ac84', floor: '#968a68', dress: 'heilig' }],
  },
  tomb: {
    style: 'steen', cloth: ['#2f5f9a', '#ffcf3e'], emblem: T.GLYPH, wall: T.BLOCK, floor: T.SLAB, ceil: T.BLOCK, trim: '#e0b56a', trimT: T.SANDSTONE, torch: '#ffc860', sky: '#a493c4', up: true, plans: { vlak: 0.8, zuilen: 1.8, kloof: 1.4, kuil: 1, balkon: 1 }, deep: 'stekels', frieze: [T.GLYPH, '#5fa8c8'],
    props: ['pot', 'pot', 'botten', 'krat', 'pot'], coffins: true, hazard: null, air: { stof: 1 },
    tiers: [{ name: 'De Grafgangen', wall: '#b49a72', floor: '#96805e', dress: 'graf' }, { name: 'De Zaal der Wachters', wall: '#c4a87a', floor: '#a28c68', dress: 'wacht' }, { name: 'De Zonnekamer', wall: '#d8bc8a', floor: '#b49c72', dress: 'zon' }],
  },
  ice: {
    style: 'steen', cloth: ['#3a5a9a', '#d8ecfa'], flame: '#ffd08a', wall: T.BLOCK, floor: T.MARBLE, ceil: T.BLOCK, trim: '#d6ecfa', trimT: T.ICE, torch: '#a4e2ff', sky: '#a8c8f4', up: true, plans: { vlak: 0.7, zuilen: 2.4, kuil: 1, kloof: 0.9, balkon: 1 }, deep: 'mist',
    props: ['ijskristal', 'ijsblok', 'pot', 'ijskristal', 'krat'], hazard: null, air: { sneeuw: 0.35 },
    tiers: [{ name: 'De Crypte', wall: '#8ba0b8', floor: '#74879e', dress: 'crypte' }, { name: 'Het Middenschip', wall: '#adc2d6', floor: '#92aac2', dress: 'schip' }, { name: 'De Koepel', wall: '#c8dae8', floor: '#a8c2d8', dress: 'koepel' }],
  },
  fire: {
    style: 'steen', cloth: ['#8a1f1a', '#ffb04a'], emblem: T.SKULLS, wall: T.BLOCK, floor: T.SLAB, ceil: T.BLOCK, trim: '#4a3c3e', trimT: T.METAL, torch: '#ff8a3e', sky: '#8f86b4', plans: { vlak: 0.8, kloof: 2.4, kuil: 1.2, zuilen: 0.8, balkon: 1 }, deep: 'lava',
    props: ['gloedkristal', 'botten', 'ton', 'lavasteen', 'krat'], hazard: 'lava', air: { as: 1 },
    tiers: [{ name: 'De Wachtpost', wall: '#857c7e', floor: '#6a6264', dress: 'post' }, { name: 'De Smidse', wall: '#767074', floor: '#5c5658', dress: 'smidse' }, { name: 'Het Drakenhol', wall: '#74666a', floor: '#584a4e', dress: 'hol' }],
  },
  shadow: {
    style: 'steen', cloth: ['#4a2a7a', '#c9a2ff'], flame: '#d08aff', wall: T.BLOCK, floor: T.MARBLE, ceil: T.BLOCK, trim: '#8878b8', trimT: T.MARBLE, torch: '#c98aff', sky: '#8f92bc', up: true, plans: { vlak: 0.7, kloof: 2.2, zuilen: 1.6, kuil: 0.8, balkon: 1 }, deep: 'leegte',
    props: ['kristal', 'pot', 'botten', 'kristal', 'krat'], carpet: true, hazard: 'leegte', air: { schaduw: 1 },
    tiers: [{ name: 'De Kerkers', wall: '#6e6c7e', floor: '#585668', dress: 'cellen' }, { name: 'De Spiegelgangen', wall: '#787292', floor: '#5e5876', dress: 'spiegels' }, { name: 'De Troonzaal', wall: '#80709c', floor: '#5a4a72', dress: 'troon' }],
  },
  ...all('theme'),
};
