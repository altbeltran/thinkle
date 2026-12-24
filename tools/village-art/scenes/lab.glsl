// Research Lab: a giant round flask of glowing potion on a little house, with a pipe to a smaller tank.
const float LEVEL = 1.34;
void scene(vec3 p) {
  add(cyl(p - vec3(0, .04, 0), .07, 1.02, .04), STONE); add(cyl(p - vec3(0, .1, 0), .05, .94, .03), CREAM);
  p.y -= .14; vec3 h = p - vec3(-.12, 0, -.12);
  add(cone(h, .46, .70, .60, .05), PAPER); add(cyl(h - vec3(0, .47, 0), .045, .64, .03), GOLD); add(cyl(h - vec3(0, .05, 0), .05, .73, .03), PURPLE);
  add(cone(h - vec3(0, .48, 0), .16, .46, .34, .03), PURPLE);
  // Flask: SKY is the glass, painted as potion below the surface
  float f = smin(ball(h - vec3(0, 1.08, 0), .54), cyl(h - vec3(0, 1.70, 0), .26, .17, .04), .14); add(f, SKY);
  add(cyl(h - vec3(0, 1.92, 0), .045, .235, .03), GOLD); add(cone(h - vec3(0, 1.95, 0), .16, .15, .18, .03), PEACH);
  // Claws that hold it
  vec3 c = polar(ry(h, .5), 5.); add(cap(c, vec3(.42, .52, 0), vec3(.57, .92, 0), .032), GOLD); add(ball(c - vec3(.57, .94, 0), .05), GOLD);
  vec3 d = h - vec3(.10, 0, .66); add(arch(d, .17, .24, .07, .02), GOLD); add(arch(d - vec3(0, 0, .03), .125, .23, .065, .015), CORAL); add(ball(d - vec3(.07, .16, .10), .02), GOLD);
  vec3 w = ry(h, -.66) - vec3(0, .27, .665); add(cyl(rx(w, 1.42), .04, .11, .015), GOLD); add(cyl(rx(w - vec3(0, 0, .02), 1.42), .04, .078, .01), GLOW);
  // The small tank and its pipe
  vec3 t = p - vec3(.72, 0, .22); add(cyl(t - vec3(0, .07, 0), .08, .20, .03), DARK); add(cyl(t - vec3(0, .32, 0), .20, .15, .05), MINT); add(cyl(t - vec3(0, .53, 0), .03, .17, .02), GOLD);
  add(cap(t, vec3(0, .54, 0), vec3(0, .84, 0), .035), GOLD); add(cap(t, vec3(0, .84, 0), vec3(-.34, .96, -.20), .035), GOLD); add(ball(t - vec3(0, .84, 0), .055), GOLD);
  // A test tube rack
  vec3 r = p - vec3(-.62, 0, .56); add(box(r - vec3(0, .14, 0), vec3(.20, .02, .06), .01), WOOD); add(box(r - vec3(0, .02, 0), vec3(.20, .02, .06), .01), WOOD);
  for (int i = 0; i < 3; i++) add(cap(r, vec3(-.12 + .12 * float(i), .06, 0), vec3(-.12 + .12 * float(i), .24, 0), .036), i == 0 ? PINK : i == 1 ? SUNNY : MINT);
  bush(p - vec3(-.84, 0, .02), .9, LEAF); flower(p - vec3(.40, 0, .80), .8, GRAPE);
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m); float g = 0.;
  if (m == SKY) {
    float y = p.y - .14 + .02 * sin(p.x * 9.);
    if (y < LEVEL) {
      c = mix(srgb(0x9C4DFF), srgb(0xF07BFF), smoothstep(.55, LEVEL, y)); g = uPass == 1 ? .85 : .28;
      vec2 b = vec2(p.x * 5.2, p.y * 5.2); vec2 i = floor(b); vec2 o = vec2(hash(i), hash(i + 5.)) * .5 + .25; if (hash(i + 9.) > .45) c = mix(c, srgb(0xFFE3FF), smoothstep(.17, .11, length(fract(b) - o)) * .8);
      c = mix(c, srgb(0xFFD0FF), smoothstep(LEVEL - .05, LEVEL - .02, y));
    } else c = srgb(0xD6EEFF);
  }
  if (m == MINT || m == PINK || m == SUNNY) g = uPass == 1 ? .7 : .2;
  if (m == GLOW) g = 1.;
  return vec4(c, g);
}
