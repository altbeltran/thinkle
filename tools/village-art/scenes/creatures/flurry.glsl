// Flurry: a spiky snowball that is warm inside. Grows a scarf, then a ring of ice crystals.
vec3 tint(int i) { return srgb(i == 0 ? 0xFFE27A : i == 1 ? 0xFFC93C : i == 2 ? 0xF0962E : 0xFFF3C4); }
vec4 face() { return vec4(0, .60, 1., .31); }
void body(vec3 p) {
  vec3 c = p - vec3(0, .72, 0); add(ball(c, .47), SKIN);
  vec3 a = polar(ry(c.xzy, .0), 10.), b = polar(ry((c + vec3(0, 0, .16)).xzy, .3142), 10.);
  float d = cone(vec3(a.y, a.x - .40, a.z), .34, .155, .03, .025); d = min(d, cone(vec3(b.y, b.x - .34, b.z), .34, .15, .03, .025)); add(d, SKIN2);
  feet(p, .22, .20, .14, SKIN3); eyes(p - vec3(0, .80, .42), .20, .118);
  if (LOOK >= 2) scarf(p - vec3(0, .36, .02), .37, .085, SKY);
  if (LOOK == 3) { vec3 q = polar(ry((c + vec3(0, 0, .05)).xzy, .3142), 10.); add(gem(vec3(q.y, q.x - .78, q.z), .065, .16), CRYSTAL); add(star(p - vec3(0, 1.20, .30), .15, .03), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) { if (m == SKY && LOOK >= 2) return fract(atan(p.x, p.z) * 2.2) < .3 ? vec3(1) : c; return c; }
