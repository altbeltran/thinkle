// Hall of Legends: a bright temple for badges, with a star over the door.
void column(vec3 p, float h) {
  float a = atan(p.z, p.x); float r = .078 + .006 * cos(a * 8.);
  add(cyl(p - vec3(0, h * .5, 0), h * .5, r, .01), WHITE); add(cyl(p - vec3(0, .03, 0), .04, .11, .015), GOLD); add(box(p - vec3(0, h - .02, 0), vec3(.115, .04, .115), .02), GOLD);
}
void scene(vec3 p) {
  add(box(p - vec3(0, .06, 0), vec3(1.0, .07, .82), .05), STONE); add(box(p - vec3(0, .17, -.02), vec3(.90, .06, .70), .04), STONE); add(box(p - vec3(0, .27, -.04), vec3(.80, .06, .58), .04), CREAM);
  add(box(p - vec3(0, .10, .84), vec3(.30, .05, .12), .03), CREAM);
  p.y -= .32;
  add(box(p - vec3(0, .42, -.16), vec3(.60, .44, .36), .04), CREAM);
  add(arch(p - vec3(0, 0, .21), .17, .36, .05, .02), GOLD); add(arch(p - vec3(0, 0, .235), .125, .35, .045, .015), GLOW);
  vec3 s = p; s.x = abs(s.x); column(s - vec3(.24, 0, .42), .86); column(s - vec3(.68, 0, .42), .86); column(s - vec3(.70, 0, -.10), .86); column(s - vec3(.70, 0, -.50), .86);
  add(box(p - vec3(0, .92, -.06), vec3(.84, .07, .62), .03), WHITE);
  add(gable(p - vec3(0, .98, -.06), .90, .46, .64, .03), PURPLE); add(gable(p - vec3(0, 1.0, -.03), .74, .36, .645, .02), CREAM);
  add(star(p - vec3(0, 1.17, .64), .13, .03), GOLD);
  add(cap(p, vec3(0, 1.45, -.70), vec3(0, 1.45, .58), .035), GOLD);
  vec3 t = p - vec3(0, 1.48, .50); add(cap(t, vec3(0), vec3(0, .14, 0), .03), GOLD); add(star(t - vec3(0, .34, 0), .22, .045), GLOW);
  vec3 b = s - vec3(.92, -.10, .66); add(cyl(b, .08, .08, .02), STONE); add(cone(b - vec3(0, .08, 0), .14, .05, .11, .015), GOLD); add(egg(b - vec3(0, .30, 0), vec3(.07, .13, .07)), GLOW);
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m); float g = m == GLOW ? 1. : 0.;
  if (m == PURPLE) { float k = fract(p.z * 5.); c *= .88 + .18 * smoothstep(0., .3, k); }
  return vec4(c, g);
}
