// Battle Arena: a round stadium with striped awnings and a star trophy in the middle.
void scene(vec3 p) {
  add(cyl(p - vec3(0, .04, 0), .07, 1.14, .04), STONE); add(cyl(p - vec3(0, .1, 0), .05, 1.07, .03), CREAM);
  p.y -= .14; float r = length(p.xz);
  // Ring with arches all the way round
  float ring = max(abs(r - .82) - .15, abs(p.y - .30) - .30); vec3 a = polar(p, 12.);
  float hole = max(max(abs(a.z) - .115, a.y - .30), -a.y + .04); hole = min(hole, length(a.yz - vec2(.30, 0)) - .115); hole = max(hole, a.x - 1.4);
  add(smax(ring, -hole, .03) - .015, CREAM);
  add(max(abs(r - .84) - .16, abs(p.y - .02) - .03) - .02, STONE);
  add(max(abs(r - .84) - .18, abs(p.y - .63) - .03) - .025, GOLD);
  // Awning
  float aw = abs(p.y - .80 - (.70 - r) * -.28) - .018; add(max(aw, abs(r - .82) - .20) * .8 - .015, STRIPE);
  add(cyl(p - vec3(0, .02, 0), .03, .68, .01), SAND);
  // Front gate with a star shield
  vec3 g = p - vec3(0, 0, .98);
  add(box(g - vec3(0, .42, 0), vec3(.34, .42, .12), .05), PURPLE); add(box(g - vec3(0, .86, 0), vec3(.40, .06, .16), .03), GOLD);
  add(arch(g - vec3(0, 0, .06), .19, .28, .09, .015), DARK); add(arch(g - vec3(0, 0, .02), .235, .29, .115, .015), GOLD);
  vec3 sh = g - vec3(0, 1.08, .02); add(rz(sh, 0.).y > 9. ? 1. : egg(sh, vec3(.22, .24, .07)), CORAL); add(star(sh - vec3(0, 0, .07), .13, .03), GOLD);
  // Trophy
  vec3 t = p - vec3(0, 0, -.12); add(cyl(t - vec3(0, .10, 0), .12, .26, .03), PURPLE); add(cyl(t - vec3(0, .25, 0), .05, .20, .02), GOLD);
  add(cone(t - vec3(0, .28, 0), .16, .07, .05, .01), GOLD); add(smax(egg(t - vec3(0, .66, 0), vec3(.24, .28, .24)), t.y - .74, .03), GOLD);
  vec3 e = t - vec3(0, .62, 0); e.x = abs(e.x) - .25; add(tor(rx(e, 1.5708), .10, .028), GOLD); add(star(t - vec3(0, 1.02, 0), .20, .045), GLOW);
  // Flags
  for (int i = 0; i < 4; i++) {
    float an = .9 + float(i) * 1.5708 + (i > 1 ? .0 : 0.); vec3 q = p - vec3(cos(an) * .86, .66, -sin(an) * .86);
    add(cap(q, vec3(0), vec3(0, .62, 0), .02), GOLD); add(ball(q - vec3(0, .64, 0), .035), GOLD);
    vec3 f = q - vec3(.15, .48, 0); f.z += sin(q.x * 14.) * .02; add(box(f, vec3(.14, .10 * (1. - smoothstep(-.15, .16, f.x) * .7), .016), .01), i % 2 == 0 ? CORAL : SKY);
  }
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m); float g = 0.;
  if (m == STRIPE) { float a = fract(atan(p.z, p.x) * 24. / 6.28318); c = mix(srgb(0xFF5D73), srgb(0xFFF6EE), smoothstep(.46, .5, a) - smoothstep(.96, 1., a)); }
  if (m == GLOW) g = 1.;
  return vec4(c, g);
}
