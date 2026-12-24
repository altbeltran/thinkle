// Mo's Garden: a mushroom cottage among giant flowers. Mo gets dressed here.
void big(vec3 p, float h, float s, int m) {
  add(cap(p, vec3(0), vec3(0, h, 0), .032 * s), LEAF); add(egg(rz(p - vec3(.10, h * .4, 0) * vec3(s, 1, s), .5), vec3(.13, .025, .06) * s), LIME);
  vec3 q = rx(p - vec3(0, h, 0), .55); vec3 k = polar(q, 7.); add(egg(k - vec3(.19, 0, 0) * s, vec3(.13, .04, .08) * s), m); add(egg(q - vec3(0, .02, 0), vec3(.12, .07, .12) * s), SUNNY);
}
void scene(vec3 p) {
  add(cyl(p - vec3(0, .04, 0), .07, 1.0, .04), STONE); add(cyl(p - vec3(0, .1, 0), .05, .92, .03), GRASS);
  p.y -= .13; vec3 h = p - vec3(.05, 0, -.14);
  add(cone(h, .74, .50, .40, .08), CREAM);
  float capd = egg(h - vec3(0, .66, 0), vec3(.86, .66, .80)); capd = smax(capd, .62 - h.y, .10); add(capd, CORAL);
  add(cyl(h - vec3(0, .64, 0), .03, .66, .03), PAPER);
  // Dots on the cap
  for (int i = 0; i < 9; i++) { float f = float(i), an = f * 2.4, el = .35 + .13 * f; vec3 n = normalize(vec3(cos(an) * cos(el), sin(el), sin(an) * cos(el))); add(ball(h - vec3(0, .66, 0) - n * vec3(.82, .63, .76), .105 - .004 * f), WHITE); }
  vec3 d = h - vec3(0, 0, .49); add(arch(d, .17, .26, .08, .02), GOLD); add(arch(d - vec3(0, 0, .03), .125, .25, .075, .015), PURPLE); add(ball(d - vec3(.07, .17, .11), .02), GOLD);
  vec3 w = ry(h, .75) - vec3(0, .36, .46); vec3 wr = rx(w, 1.5708); add(cyl(wr, .05, .11, .02), GOLD); add(cyl(wr - vec3(0, .02, 0), .05, .078, .015), GLOW);
  w = ry(h, -.75) - vec3(0, .36, .46); wr = rx(w, 1.5708); add(cyl(wr, .05, .11, .02), GOLD); add(cyl(wr - vec3(0, .02, 0), .05, .078, .015), GLOW);
  vec3 c = h - vec3(.36, 1.12, -.22); add(cyl(c, .2, .085, .02), STONE); add(cyl(c - vec3(0, .2, 0), .03, .115, .02), DARK);
  big(p - vec3(-.80, 0, .16), .86, 1.1, SUNNY); big(p - vec3(.86, 0, .12), .66, 1., PINK); big(p - vec3(-.66, 0, .56), .44, .85, GRAPE);
  flower(p - vec3(.52, 0, .66), 1., SKY); flower(p - vec3(.70, 0, .50), 1.1, WHITE); flower(p - vec3(-.30, 0, .76), .9, CORAL); bush(p - vec3(-.86, 0, -.20), 1., LEAF);
  vec3 st = p - vec3(.05, -.02, .58); add(cyl(st, .03, .14, .015), PATHM); add(cyl(st - vec3(.02, 0, .22), .03, .12, .015), PATHM);
}
vec4 paint(int m, vec3 p, vec3 n) { return vec4(baseColor(m), m == GLOW ? 1. : 0.); }
