// Springzwammen: dikke, veerkrachtige hoeden in de grond. Kom je erop terecht, dan schiet je de lucht in.
// Een springzwam is { x, y, z, r, power, mesh }, met y = de bovenkant van de hoed. Ze staan in `springs` van een gebied.

const under = (g, me) => (g.area.springs || []).find((s) => Math.hypot(me.x - s.x, me.z - s.z) < s.r + 0.15 && Math.abs(me.y - s.y) < 0.2 && (!s.on || s.on(g.t)));

/** Sta je op een springzwam, dan veer je omhoog. Wie zo springt, valt daarna niet hard. */
export function springUp(g) {
  const { me } = g, s = me.dead || me.rush || g.casting ? null : under(g, me);
  if (!s) return false;
  me.vy = s.power;
  me.y = s.y + 0.03;
  me.grounded = false;
  me.air = 1;
  me.want = 0;
  me.soft = true;
  me.flips = g.d.powers.has('double') ? 1 : 0;
  s.mesh?.userData.squash?.();
  g.sound(s.steam ? 'stoom' : 'boing', s);
  g.tally('bounces');
  g.particles.burst(s.x, s.y + 0.1, s.z, { n: 16, color: [s.color || '#ff9ad0', '#ffffff'], speed: 2.6, up: 2.4, size: 0.1, life: 0.7, glow: 2, spread: s.r * 0.7 });
  if (s.steam) g.tip('stoom', 'Een stoomrooster! Om de paar tellen blaast het. Sta er dan op en je vliegt omhoog.'); else g.tip('veer', 'Een springzwam! Stuur in de lucht bij om ergens bovenop te landen. Met zweefvleugels houd je spatie vast en vlieg je meteen door.');
  return true;
}
