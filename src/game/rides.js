// Dingen die je meenemen: liften, de gondels van het reuzenrad, draaiende schijven en lopende banden. Ze staan in `rides` van
// een gebied. Een rit is { body, mesh, at, turn, push }: at(t) geeft waar het bovenvlak is, turn draait iedereen erop rond,
// en push duwt je een kant op. Waar iets is, hangt alleen af van de tijd, dus na het laden klopt alles vanzelf weer.
// Er wordt nooit aan je kijkrichting gedraaid: je lichaam gaat mee, je ogen blijven van jou.

/** Maakt een rit van een vlak van hw × hd (of straal r) dat de baan `at` volgt. thick = hoe dik het vlak is. */
export function ride(space, { x, z, y, hw, hd, rad, thick = 0.3, at, turn = 0, push, mesh }) {
  // Het vlak komt in alle vakjes van zijn hele baan te staan, zodat verplaatsen niets kost.
  let x0 = x, x1 = x, z0 = z, z1 = z;
  if (at) for (let t = 0; t < 120; t += 0.5) { const [px, , pz] = at(t); if (!t) { x0 = x1 = px; z0 = z1 = pz; } x0 = Math.min(x0, px); x1 = Math.max(x1, px); z0 = Math.min(z0, pz); z1 = Math.max(z1, pz); }
  const body = space.add({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2 + (rad ?? hw), hd: (z1 - z0) / 2 + (rad ?? hd), rot: 0, top: y ?? 0, bottom: (y ?? 0) - thick });
  if (rad) body.r = rad; else Object.assign(body, { hw, hd });
  const r = { body, mesh, at, turn, push, thick };
  if (at) move(r, at(0));
  return r;
}
function move(r, [x, y, z]) {
  Object.assign(r.body, { x, z, top: y, bottom: y - r.thick });
  r.mesh?.position.set(x, y, z);
}

export function updateRides(g, dt) {
  const { rides, space } = g.area, { hero, merc } = g;
  Object.assign(g.area, { now: g.t, eye: hero }); // voor alles wat in de maat moet lopen met deze ritten
  if (!rides?.length) return;
  for (const r of rides) {
    const { body } = r, x0 = body.x, y0 = body.top, z0 = body.z, on = (o, y) => Math.abs(y - y0) < 0.36 && space.inside(body, o.x, o.z, 0.14);
    const near = Math.abs(hero.x - x0) + Math.abs(hero.z - z0) < 80, me = near && !hero.dead && !hero.glide && !hero.rush && (hero.grounded || hero.air < 0.1) && hero.vy <= 0 && on(hero, hero.y);
    const others = near ? [...g.mobs.filter((m) => !m.dead && !m.buried && !m.leap && m.hov < 0.3 && on(m, m.base)), ...(merc && !merc.dead && on(merc, merc.y) ? [merc] : [])] : [];
    if (r.at) move(r, r.at(g.t));
    r.sync?.(g.t);
    if (!me && !others.length) continue;
    const go = (o, step) => {
      let dx = body.x - x0, dz = body.z - z0;
      if (r.turn) { const a = r.turn * dt, px = o.x - body.x, pz = o.z - body.z, c = Math.cos(a), s = Math.sin(a); dx += px * c + pz * s - px; dz += pz * c - px * s - pz; }
      if (r.push) { dx += r.push[0] * dt; dz += r.push[1] * dt; }
      if (dx || dz) space.move(o, dx, dz, step);
    };
    const dy = body.top - y0;
    if (me) { go(hero, 0.62); if (dy) { hero.y = body.top; hero.camY += dy; hero.top = hero.y; } g.riding = g.t; }
    for (const o of others) { go(o, 1.1); if (dy) { if (o === merc) o.y += dy; else o.base += dy; } }
  }
}

/** De baan van een lift: beneden wachten, rustig omhoog, boven wachten, en weer terug. */
export function shuttle(x, z, y0, y1, { speed = 3.4, wait = 3, from = 0 } = {}) {
  const go = Math.abs(y1 - y0) / speed + 0.8, all = 2 * (wait + go), ease = (v) => v * v * (3 - 2 * v);
  return (t) => {
    const q = (((t + from * all) % all) + all) % all, up = q < wait ? 0 : q < wait + go ? ease((q - wait) / go) : q < 2 * wait + go ? 1 : 1 - ease((q - 2 * wait - go) / go);
    return [x, y0 + (y1 - y0) * up, z];
  };
}
/** De baan van een gondel: rond (x, y, z) in een rechtopstaand vlak dat rot gedraaid staat. */
export const wheel = (x, y, z, R, speed, phase, rot = 0) => (t) => { const a = phase + t * speed, s = Math.sin(a) * R; return [x + s * Math.cos(rot), y - Math.cos(a) * R, z - s * Math.sin(rot)]; };
