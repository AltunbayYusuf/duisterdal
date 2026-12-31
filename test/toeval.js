// Rolt in elke test dezelfde dobbelstenen. Zonder dit hing het van het lot af of een versie online kwam: het spel zit vol
// toeval, en in 229 tests valt er altijd wel ergens een zes. Andere worpen proberen kan ook: SEED=2 npm test.
let s = Math.imul(+process.env.SEED || 1, 0x9e3779b1) >>> 0;
Math.random = () => {
  s = (s + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// En met dezelfde klok: het land wordt stukje bij beetje gebouwd, zolang er tijd is, en dan telt een snelle computer niet mee.
let klok = 0;
performance.now = () => (klok += 0.25);
