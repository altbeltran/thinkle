// Crystal Mine: a rocky hill with a timbered tunnel and a cart. LV 1 to 3 grow more crystals.
void shard(vec3 p, float r, float h, float lean, int m) { add(gem(rz(p, lean) - vec3(0, h * .55, 0), r, h), m); }
void scene(vec3 p) {
  add(cyl(p - vec3(0, .04, 0), .07, 1.02, .04), STONE); add(cyl(p - vec3(0, .1, 0), .05, .94, .03), GRASS);
  p.y -= .13; vec3 h = p - vec3(-.04, 0, -.22);
  float hill = smin(egg(h - vec3(0, .10, 0), vec3(.86, .92, .64)), smin(egg(h - vec3(-.46, .02, .10), vec3(.46, .56, .46)), egg(h - vec3(.50, .0, .06), vec3(.42, .46, .44)), .1), .12);
  hill += .035 * sin(h.x * 9. + 2.) * sin(h.y * 8.) * sin(h.z * 9.); vec3 t = p - vec3(-.06, 0, .30);
  hill = smax(hill, -arch(t - vec3(0, 0, .1), .22, .30, .34, .02), .03); add(max(hill * .75, -p.y), ROCK);
  add(arch(t + vec3(0, 0, .16), .24, .30, .03, .01), BLACK);
  // Timber frame and lantern
  add(box(t - vec3(-.27, .24, .12), vec3(.055, .28, .06), .02), WOOD); add(box(t - vec3(.27, .24, .12), vec3(.055, .28, .06), .02), WOOD); add(box(rz(t - vec3(0, .57, .13), .03), vec3(.40, .06, .07), .02), WOOD);
  add(cap(t, vec3(.12, .54, .22), vec3(.12, .46, .24), .012), DARK); add(ball(t - vec3(.12, .39, .24), .055), GLOW); add(cone(t - vec3(.12, .42, .24), .06, .07, .02, .01), GOLD);
  // Rails, sleepers and the cart
  for (int i = 0; i < 4; i++) add(box(p - vec3(-.06, .01, .46 + float(i) * .13), vec3(.19, .02, .03), .01), DARKWOOD);
  add(box(p - vec3(-.17, .035, .66), vec3(.018, .02, .27), .008), STONE); add(box(p - vec3(.05, .035, .66), vec3(.018, .02, .27), .008), STONE);
  vec3 c = p - vec3(-.06, .20, .66); add(box(c, vec3(.17, .11, .15), .04), PURPLE); add(box(c - vec3(0, .10, 0), vec3(.19, .025, .17), .015), GOLD);
  vec3 wh = c; wh.x = abs(wh.x) - .12; wh.z = abs(wh.z) - .09; add(cyl(rz(wh + vec3(0, .12, 0), 1.5708), .03, .05, .015), DARK);
  shard(c - vec3(-.06, .06, 0), .055, .19, .2, CRYSTAL); shard(c - vec3(.06, .06, .02), .055, .20, -.2, GRAPE); shard(c - vec3(0, .08, -.05), .05, .18, 0., SKY);
  // Crystals on the hill
  shard(p - vec3(.52, .26, .10), .10, .40, -.35, CRYSTAL); shard(p - vec3(.36, .36, .08), .07, .28, .1, GRAPE); shard(p - vec3(.68, .16, .22), .065, .24, -.6, SKY);
  if (LV >= 2) { shard(p - vec3(-.62, .36, .02), .11, .46, .35, GRAPE); shard(p - vec3(-.46, .46, .04), .075, .32, .05, CRYSTAL); shard(p - vec3(-.76, .20, .14), .07, .26, .6, CRYSTAL); }
  if (LV >= 3) { shard(p - vec3(.02, .90, -.24), .16, .66, -.06, CRYSTAL); shard(p - vec3(-.22, .82, -.20), .10, .44, .35, SKY); shard(p - vec3(.26, .80, -.20), .11, .46, -.35, GRAPE); }
  rock(p - vec3(-.72, 0, .46), .8); rock(p - vec3(.58, 0, .60), .7); bush(p - vec3(.84, 0, .28), .8, LEAF);
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m);
  if (m == ROCK) { c = mix(srgb(0x8C7BB4), srgb(0xB9A9DB), smoothstep(-.1, .8, n.y)); c *= .92 + .12 * noise(p.xy * 7.); if (n.y > .72 && p.y > .35) c = mix(c, srgb(0x86D65A), smoothstep(.72, .9, n.y) * .9); }
  if (m == WOOD) c *= .88 + .2 * noise(vec2(p.x * 14., p.y * 3.));
  if (m == CRYSTAL || m == GRAPE || m == SKY) return vec4(c * (1.05 + .35 * n.y), uPass == 1 ? .8 : .2);
  return vec4(c, m == GLOW ? 1. : 0.);
}
