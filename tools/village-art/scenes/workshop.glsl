// Workshop: a plank house with a big gear, a giant hammer and a pile of logs.
float gear(vec3 p, float r, float t) { vec3 q = rx(p, 1.5708); vec3 k = polar(q, 9.); float d = cyl(q, t, r * .82, .015); return min(d, box(k - vec3(r * .86, 0, 0), vec3(r * .17, t, r * .16), .015)); }
void logEnd(vec3 p, float r) { vec3 q = rx(p, 1.5708); add(cyl(q, .24, r, .03), DARKWOOD); add(cyl(q, .25, r * .78, .01), PEACH); }
void scene(vec3 p) {
  add(cyl(p - vec3(0, .04, 0), .07, 1.02, .04), STONE); add(cyl(p - vec3(0, .1, 0), .05, .94, .03), PATHM);
  p.y -= .14; vec3 h = p - vec3(-.10, 0, -.14);
  add(box(h - vec3(0, .08, 0), vec3(.66, .10, .50), .04), STONE);
  add(box(h - vec3(0, .46, 0), vec3(.60, .40, .44), .04), WOOD);
  add(gable(h - vec3(0, .80, 0), .78, .56, .56, .04), CORAL);
  add(gable(h - vec3(0, .80, 0), .60, .43, .59, .02), PAPER);
  // Gear with a lit window in its middle
  vec3 g = h - vec3(0, .97, .60); add(gear(g, .22, .045), GOLD); add(cyl(rx(g - vec3(0, 0, .03), 1.5708), .035, .10, .01), GLOW);
  vec3 d = h - vec3(-.22, 0, .45); add(arch(d, .19, .34, .06, .02), GOLD); add(arch(d - vec3(0, 0, .03), .145, .33, .055, .015), DARKWOOD); add(ball(d - vec3(.09, .24, .09), .022), GOLD);
  vec3 w = h - vec3(.28, .44, .44); add(box(w, vec3(.19, .17, .05), .03), CREAM); add(box(w - vec3(0, 0, .02), vec3(.145, .125, .05), .02), GLOW); add(box(w - vec3(0, 0, .04), vec3(.015, .13, .04), .01), CREAM); add(box(w - vec3(0, 0, .04), vec3(.15, .015, .04), .01), CREAM);
  add(box(h - vec3(.28, .22, .52), vec3(.22, .03, .10), .02), CREAM);
  // Chimney with two puffs
  vec3 c = h - vec3(.44, 1.06, -.26); add(box(c, vec3(.11, .30, .11), .03), STONE); add(box(c - vec3(0, .30, 0), vec3(.145, .045, .145), .02), PURPLE); add(ball(c - vec3(.02, .47, 0), .085), WHITE); add(ball(c - vec3(.11, .62, -.02), .11), WHITE);
  // Giant hammer
  vec3 m = rz(p - vec3(.78, 0, .26), -.10); add(cap(m, vec3(0, .04, 0), vec3(0, .78, 0), .055), PEACH); add(box(m - vec3(0, .82, 0), vec3(.17, .12, .13), .04), DARK); add(cyl(rz(m - vec3(.19, .82, 0), 1.5708), .06, .15, .03), SKY); add(cyl(rz(m - vec3(-.19, .82, 0), 1.5708), .06, .15, .03), SKY); add(box(m - vec3(0, .96, 0), vec3(.05, .03, .05), .015), GOLD);
  logEnd(p - vec3(-.80, .11, .44), .115); logEnd(p - vec3(-.57, .11, .52), .115); logEnd(p - vec3(-.69, .30, .47), .105);
  bush(p - vec3(-.82, 0, -.10), .9, LEAF); flower(p - vec3(.30, 0, .78), .8, SUNNY); flower(p - vec3(.46, 0, .70), .7, PINK);
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m);
  if (m == WOOD) { float row = p.y * 7.; c *= .90 + .12 * noise(vec2(p.x * 3. + floor(row) * 7., p.z * 3.)); c = mix(c, srgb(0x9A5F38), smoothstep(.10, .03, abs(fract(row) - .5) * 2. < .1 ? 0. : 1. - abs(fract(row) - .5) * 2.) * .7); }
  if (m == CORAL && n.y > .3) { float row = length(p.xy) * 9.; c = mix(c, srgb(0xE8445F), smoothstep(.25, .1, fract(p.y * 9.)) * .8); }
  return vec4(c, m == GLOW ? 1. : 0.);
}
