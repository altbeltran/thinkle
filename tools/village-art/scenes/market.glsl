// Market: a striped pavilion with a golden balance, crates of goods and coins.
void crate(vec3 p, float s) { add(box(p - vec3(0, .09, 0) * s, vec3(.15, .09, .12) * s, .02), WOOD); add(box(p - vec3(0, .17, 0) * s, vec3(.165, .02, .135) * s, .01), DARKWOOD); }
void scene(vec3 p) {
  add(cyl(p - vec3(0, .04, 0), .07, 1.04, .04), STONE); add(cyl(p - vec3(0, .1, 0), .05, .96, .03), CREAM);
  p.y -= .14; vec3 h = p - vec3(0, 0, -.10);
  // Posts and roof
  vec3 q = polar(ry(h, .7854), 4.); add(cyl(q - vec3(.74, .46, 0), .47, .045, .02), PAPER); add(ball(q - vec3(.74, .06, 0), .075), GOLD);
  add(cone(h - vec3(0, .92, 0), .56, 1.0, .07, .04), STRIPE);
  vec3 s = polar(h, 16.); add(max(egg(s - vec3(.93, .92, 0), vec3(.07, .15, .17)), .0 + (s.y - .96)), STRIPE);
  add(cyl(h - vec3(0, 1.49, 0), .05, .10, .02), GOLD); add(star(h - vec3(0, 1.70, 0), .17, .04), GLOW);
  // Counter with goods
  vec3 c = p - vec3(0, 0, .34); add(box(c - vec3(0, .17, 0), vec3(.60, .17, .15), .03), SKY); add(box(c - vec3(0, .35, .01), vec3(.66, .03, .19), .02), PEACH);
  for (int i = 0; i < 3; i++) add(star(c - vec3(-.36 + .36 * float(i), .17, .15), .07, .02), SUNNY);
  // Balance on the counter
  vec3 b = c - vec3(0, .38, 0); add(cyl(b - vec3(0, .02, 0), .02, .09, .01), GOLD); add(cap(b, vec3(0), vec3(0, .32, 0), .018), GOLD); add(cap(b, vec3(-.21, .27, 0), vec3(.21, .33, 0), .015), GOLD);
  add(cyl(b - vec3(-.21, .14, 0), .015, .09, .01), GOLD); add(cap(b, vec3(-.21, .27, 0), vec3(-.21, .15, 0), .006), GOLD); add(cyl(b - vec3(.21, .20, 0), .015, .09, .01), GOLD); add(cap(b, vec3(.21, .33, 0), vec3(.21, .21, 0), .006), GOLD);
  add(gem(b - vec3(-.21, .21, 0), .035, .11), GRAPE); add(ball(b - vec3(.21, .25, 0), .045), CORAL);
  for (int i = 0; i < 4; i++) add(cyl(c - vec3(.45, .40 + .035 * float(i), .01), .018, .075, .008), GOLD);
  add(gem(c - vec3(-.45, .45, 0), .05, .15), CRYSTAL); add(gem(rz(c - vec3(-.38, .43, .04), -.4), .035, .11), SKY);
  // Crates in front and a barrel
  vec3 k = ry(p - vec3(-.60, 0, .66), .3); crate(k, 1.); for (int i = 0; i < 4; i++) add(ball(k - vec3(-.07 + .14 * float(i % 2), .21, -.05 + .10 * float(i / 2)), .065), i == 1 ? LIME : CORAL);
  k = ry(p - vec3(.60, 0, .66), -.3); crate(k, 1.); for (int i = 0; i < 4; i++) add(ball(k - vec3(-.07 + .14 * float(i % 2), .21, -.05 + .10 * float(i / 2)), .06), i == 2 ? PEACH : SUNNY);
  vec3 ba = p - vec3(.86, .20, .16); add(egg(ba, vec3(.17, .27, .17)) > cyl(ba, .19, .3, .01) ? egg(ba, vec3(.17, .27, .17)) : cyl(ba, .19, .3, .01), WOOD); add(tor(ba - vec3(0, .09, 0), .150, .014), GOLD); add(tor(ba + vec3(0, .09, 0), .150, .014), GOLD);
  // Lanterns hanging from the edge of the roof
  vec3 l = h; l.x = abs(l.x) - .56; l -= vec3(0, .56, .80); add(ball(l, .075), GLOW); add(cap(l, vec3(0, .07, 0), vec3(0, .30, 0), .012), GOLD);
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m);
  if (m == STRIPE) { float a = fract(atan(p.z + .10, p.x) * 8. / 6.28318 + .25); c = mix(srgb(0x2FC79A), srgb(0xFFF9EE), smoothstep(.47, .5, a) - smoothstep(.97, 1., a)); }
  if (m == WOOD) c *= .9 + .15 * noise(vec2(p.x * 12., p.y * 4.));
  return vec4(c, m == GLOW ? 1. : 0.);
}
