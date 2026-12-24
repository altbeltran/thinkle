// Thinkle Castle. Its dome is a brain, like Mo. It grows with its level: LV 1 to 5.
void tower(vec3 p, float h, float r, int roof) {
  add(cone(p, h, r * 1.12, r, .04), CREAM);
  add(cyl(p - vec3(0, .06, 0), .09, r * 1.25, .04), STONE);
  add(cyl(p - vec3(0, h, 0), .07, r * 1.18, .035), STONE);
  add(cone(p - vec3(0, h + .04, 0), r * 2.5, r * 1.42, .015, .02), roof);
  add(tor(p - vec3(0, h + .06, 0), r * 1.36, .035), GOLD);
  add(ball(p - vec3(0, h + r * 2.5 + .06, 0), .06), GOLD);
}
void windowAt(vec3 p, float s) {
  add(arch(p, .085 * s, .13 * s, .05, .01), GOLD);
  add(arch(p - vec3(0, .0, .025), .06 * s, .13 * s, .045, .008), GLOW);
}
void flag(vec3 p, float h, int m) {
  add(cap(p, vec3(0), vec3(0, h, 0), .018), GOLD);
  vec3 q = p - vec3(.17, h - .1, 0); q.z += sin(p.x * 14.) * .02;
  float w = .10 * (1. - smoothstep(-.17, .19, q.x) * .75);
  add(box(q, vec3(.17, w, .018), .01), m);
}
void wall(vec3 p, vec3 a, vec3 b, float h) {
  vec3 d = b - a; float l = length(d); vec3 q = p - (a + b) * .5; q = ry(q, atan(d.z, d.x));
  add(box(q - vec3(0, h * .5, 0), vec3(l * .5, h * .5, .11), .03), CREAM);
  vec3 c = q - vec3(0, h + .045, 0); c.x = mod(c.x + .13, .26) - .13;
  add(max(box(c, vec3(.075, .075, .12), .02), abs(q.x) - l * .5), STONE);
}
void scene(vec3 p0) {
  vec3 p = p0;
  bool l2 = LV >= 2, l3 = LV >= 3, l4 = LV >= 4, l5 = LV >= 5;
  float R = l4 ? 1.42 : l3 ? 1.3 : l2 ? 1.08 : .92;
  // Terrace
  add(cyl(p - vec3(0, .06, 0), .10, R, .05), STONE);
  add(cyl(p - vec3(0, .15, 0), .06, R - .1, .04), PATHM);
  p.y -= .2;
  // Keep
  float kr = l4 ? .60 : l3 ? .56 : .52, kh = l5 ? 1.45 : l4 ? 1.28 : l3 ? 1.05 : l2 ? .88 : .72;
  vec3 k = p - vec3(0, 0, -.12);
  add(cone(k, kh, kr * 1.08, kr, .05), CREAM);
  add(cyl(k - vec3(0, .05, 0), .09, kr * 1.2, .04), STONE);
  add(cyl(k - vec3(0, kh, 0), .08, kr * 1.15, .04), STONE);
  { vec3 c = polar(k - vec3(0, kh + .1, 0), 12.); add(box(c - vec3(kr * 1.08, 0, 0), vec3(.05, .07, .08), .02), STONE); }
  if (LV == 1) {
    add(cone(k - vec3(0, kh + .02, 0), .95, kr * 1.02, .02, .03), PURPLE);
    add(ball(k - vec3(0, kh + 1.0, 0), .09), PINK);
  } else {
    add(brain(k - vec3(0, kh + (l4 ? .33 : .27), 0), l5 ? .68 : l4 ? .62 : l3 ? .54 : .48), PINK);
  }
  // Door
  vec3 d = k - vec3(0, 0, kr * 1.07);
  add(arch(d, .235, .30, .09, .02), GOLD);
  add(arch(d - vec3(0, 0, .03), .175, .29, .085, .015), DARKWOOD);
  add(ball(d - vec3(.1, .2, .12), .025), GOLD);
  add(box(p - vec3(0, -.02, .75), vec3(.26, .05, .14), .03), CREAM);
  add(box(p - vec3(0, -.09, .92), vec3(.32, .05, .14), .03), CREAM);
  // Windows on the keep
  if (l2) { windowAt(ry(k, .62) - vec3(0, .42, kr * 1.02), 1.); windowAt(ry(k, -.62) - vec3(0, .42, kr * 1.02), 1.); }
  if (l3) windowAt(k - vec3(0, .72, kr * 1.02), 1.15);
  if (LV == 1) windowAt(k - vec3(0, .50, kr * 1.0), .8);
  if (l5) { windowAt(ry(k, .5) - vec3(0, .95, kr * 1.01), 1.); windowAt(ry(k, -.5) - vec3(0, .95, kr * 1.01), 1.); }
  // Towers
  if (l2) { vec3 q = p - vec3(.72, 0, .18); tower(q, .82, .22, PURPLE); windowAt(q - vec3(0, .42, .23), .8); }
  if (l3) { vec3 q = p - vec3(-.80, 0, .18); tower(q, l5 ? 1.12 : .95, .24, l4 ? CORAL : PURPLE); windowAt(q - vec3(0, .5, .25), .85); }
  if (l3) { wall(p, vec3(-.8, 0, .2), vec3(-.36, 0, .62), .34); wall(p, vec3(.72, 0, .2), vec3(.36, 0, .62), .34); }
  if (l4) { vec3 q = p - vec3(.62, 0, -.72); tower(q, 1.42, .2, SKY); windowAt(q - vec3(0, 1.0, .21), .75); }
  if (l5) { vec3 q = p - vec3(-.66, 0, -.74); tower(q, 1.72, .21, PURPLE); windowAt(q - vec3(0, 1.3, .22), .75); }
  // Flags, lamps, and the great star at the top level
  if (l4) { vec3 q = p - vec3(.72, .82 + .60, .18); flag(q, .34, CORAL); }
  if (l3) { vec3 q = p; q.x = abs(q.x); q -= vec3(.36, 0, .72); add(cyl(q - vec3(0, .15, 0), .16, .035, .01), DARK); add(ball(q - vec3(0, .37, 0), .075), GLOW); }
  if (l5) {
    vec3 q = k - vec3(0, kh + 1.22, 0);
    add(cap(q, vec3(0, -.36, 0), vec3(0, -.05, 0), .035), GOLD);
    add(star(q - vec3(0, .12, 0), .25, .05), GLOW);
  }
  // Greenery grows with the castle too
  vec3 b = p - vec3(-.55, .02, .70); if (LV <= 2) { add(ball(b, .16), LEAF); add(ball(b - vec3(.16, -.03, .04), .11), LIME); }
  b = p - vec3(.58, .02, .66); if (LV <= 1) { add(ball(b, .14), LEAF); add(ball(b - vec3(-.13, -.02, .05), .09), LIME); }
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m); float g = 0.;
  if (m == CREAM) { // faint brick lines
    float row = floor(p.y * 9.); float a = atan(p.z, p.x) * 6. + mod(row, 2.) * .5;
    float ln = smoothstep(.10, .02, abs(fract(p.y * 9.) - .5) * 0. + min(fract(p.y * 9.), 1. - fract(p.y * 9.)));
    c *= 1. - ln * .10; c *= .96 + .06 * hash(vec2(row, floor(a)));
  }
  if (m == PURPLE || m == CORAL || m == SKY) { float s = fract(p.y * 8.); c *= .90 + .16 * smoothstep(0., .35, s); }
  if (m == GLOW) g = 1.;
  if (m == PINK) c = mix(c, srgb(0xE8638F), smoothstep(.0, .5, -n.y * .5 + .2) * .35);
  return vec4(c, g);
}
