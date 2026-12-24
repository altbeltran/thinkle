// Brain Academy: a house made of giant books, with a graduation cap for a roof and a pencil tower.
// LV 2 adds a globe, LV 3 a bright idea on top, and LV 4 a second tower and golden stars.
void book(vec3 p, vec3 b, float a, int m) {
  p = ry(p, a); float t = .055;
  add(box(p - vec3(0, b.y - t, 0), vec3(b.x, t, b.z), .04), m); add(box(p + vec3(0, b.y - t, 0), vec3(b.x, t, b.z), .04), m);
  add(box(p - vec3(-b.x + .06, 0, 0), vec3(.08, b.y, b.z), .06), m);
  add(box(p, vec3(b.x - .07, b.y - t, b.z - .07), .02), PAPER);
}
void scene(vec3 p) {
  add(cyl(p - vec3(0, .04, 0), .07, 1.02, .04), STONE); add(cyl(p - vec3(0, .1, 0), .05, .94, .03), PATHM);
  p.y -= .14;
  book(p - vec3(0, .22, 0), vec3(.74, .22, .54), .10, CORAL);
  book(p - vec3(.02, .64, 0), vec3(.68, .20, .50), -.12, SKY);
  book(p - vec3(-.02, 1.02, 0), vec3(.60, .18, .45), .16, MINT);
  // Door through the first two books
  vec3 d = p - vec3(.02, 0, .56);
  add(arch(d, .20, .34, .09, .02), GOLD); add(arch(d - vec3(0, 0, .03), .145, .33, .085, .015), DARKWOOD); add(ball(d - vec3(.08, .22, .12), .022), GOLD);
  add(box(p - vec3(.02, -.02, .74), vec3(.24, .05, .12), .03), CREAM);
  // Round windows in the top book
  vec3 w = ry(p - vec3(-.02, 1.02, 0), .16); w.x = abs(w.x) - .28; vec3 wr = rx(w - vec3(0, 0, .44), 1.5708);
  add(cyl(wr, .05, .115, .02), GOLD); add(cyl(wr - vec3(0, .02, 0), .05, .08, .015), GLOW);
  // Graduation cap
  vec3 h = p - vec3(-.02, 1.22, -.02);
  add(cone(h, .26, .44, .40, .04), PURPLE); vec3 b = ry(h - vec3(0, .29, 0), .78); add(box(b, vec3(.60, .035, .60), .02), PURPLE);
  add(cyl(h - vec3(0, .33, 0), .03, .06, .015), GOLD);
  add(cap(h, vec3(0, .34, 0), vec3(.50, .33, .42), .018), GOLD); add(cap(h, vec3(.50, .33, .42), vec3(.52, .08, .46), .018), GOLD); add(cone(h - vec3(.52, -.08, .46), .18, .055, .025, .01), GOLD);
  // Pencil tower
  vec3 q = p - vec3(.86, 0, -.26); vec3 hx = polar(q, 6.);
  add(max(hx.x - .15, abs(q.y - .62) - .62) - .012, SUNNY); add(cyl(q - vec3(0, .06, 0), .09, .19, .03), CORAL); add(cyl(q - vec3(0, .19, 0), .04, .18, .02), STONE);
  add(cone(q - vec3(0, 1.24, 0), .32, .16, .05, .01), PEACH); add(cone(q - vec3(0, 1.46, 0), .16, .07, .006, .005), DARK);
  bush(p - vec3(-.72, 0, .50), 1., LEAF); if (LV == 1) bush(p - vec3(.60, 0, .58), .75, LIME);
  if (LV >= 2) {
    vec3 k = p - vec3(.68, 0, .50); add(cyl(k - vec3(0, .04, 0), .05, .15, .02), GOLD); add(cap(k, vec3(0, .06, 0), vec3(0, .18, 0), .03), GOLD);
    add(ball(k - vec3(0, .40, 0), .19), WATER); vec3 o = rz(rx(k - vec3(0, .40, 0), 1.5708), .0); add(tor(ry(o, .4), .225, .018), GOLD);
  }
  if (LV >= 3) {
    vec3 u = h - vec3(0, .36, 0); add(cyl(u - vec3(0, .06, 0), .06, .085, .02), GOLD); add(cyl(u - vec3(0, .15, 0), .04, .10, .02), STONE); add(smin(ball(u - vec3(0, .37, 0), .19), cyl(u - vec3(0, .20, 0), .05, .09, .02), .08), GLOW);
  }
  if (LV >= 4) {
    vec3 s = p - vec3(-.86, 0, -.24); vec3 sx = polar(s, 6.);
    add(max(sx.x - .13, abs(s.y - .46) - .46) - .012, SKY); add(cyl(s - vec3(0, .06, 0), .09, .17, .03), CORAL); add(cyl(s - vec3(0, .19, 0), .04, .16, .02), STONE); add(cone(s - vec3(0, .92, 0), .28, .14, .045, .01), PEACH); add(cone(s - vec3(0, 1.11, 0), .14, .06, .006, .005), DARK);
    vec3 e = ry(p - vec3(.02, .64, 0), -.12); e.x = abs(e.x) - .42; add(star(e - vec3(0, 0, .50), .11, .03), GOLD);
  }
 flower(p - vec3(-.50, 0, .76), .8, PINK);
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m); float g = 0.;
  if (m == PAPER) c *= .86 + .14 * smoothstep(.2, .6, abs(fract(p.y * 26.) - .5) * 2.);
  if (m == WATER) c = mix(srgb(0x4C9BFF), srgb(0x6FD66A), smoothstep(.50, .56, noise(p.xy * 6. + p.z * 5.)));
  if (m == GLOW) g = 1.;
  return vec4(c, g);
}
