// De aankleding van de kerkers over zee. Elk eiland heeft er een eigen bestand voor; dress.js en furniture.js nemen het mee.
import * as zwam from './zwam_rooms.js';
import * as koper from './koper_rooms.js';
import * as zout from './zout_rooms.js';
import * as wolk from './wolk_rooms.js';

const ALL = [zwam, koper, zout, wolk], from = (k) => Object.assign({}, ...ALL.map((o) => o[k]));
export const PIECES = from('PIECES'), SETS = from('SETS'), HALLS = from('HALL'), ABOVE = from('ABOVE'), RELIEFS = from('RELIEFS'), NICHES = from('NICHES');
