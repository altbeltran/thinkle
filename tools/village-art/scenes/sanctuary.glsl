// Monster Sanctuary: a house shaped like a friendly creature. You walk in through its smile.
void scene(vec3 p) {
  add(cyl(p - vec3(0, .04, 0), .07, 1.0, .04), STONE); add(cyl(p - vec3(0, .1, 0), .05, .92, .03), LIME);
  p.y -= .13;
  float body = egg(p - vec3(0, .58, -.08), vec3(.74, .80, .64)); body = smin(body, egg(p - vec3(0, .10, -.05), vec3(.84, .30, .70)), .25);
  vec3 s = p; s.x = abs(s.x);
  body = smin(body, cap(s, vec3(.62, .40, .10), vec3(.86, .22, .34), .11), .1);           // arms
  body = smin(body, egg(s - vec3(.34, .02, .62), vec3(.20, .12, .22)), .06);               // feet
  body = smax(body, -.02 - p.y, .02);
  // A wide smile: open at the bottom, so you can walk in
  vec3 dr = (p - vec3(0, 0, .60)) * vec3(.72, 1., 1.); float mouth = arch(dr, .25, .24, .34, .02);
  body = smax(body, -mouth, .05); add(body, MINT);
  add(max(egg(p - vec3(0, .50, -.10), vec3(.60, .66, .50)), -9.), DARK);
  add(arch(p - vec3(0, 0, .44), .12, .20, .06, .02), GLOW);
  add(cone((s - vec3(.13, .47, .60)) * vec3(1, -1, 1), .15, .065, .012, .01), WHITE);      // teeth
  // Eyes are windows
  vec3 e = s - vec3(.25, .98, .46); add(ball(e, .20), WHITE); add(egg(e - vec3(-.03, .0, .13), vec3(.105, .12, .085)), BLACK); add(ball(e - vec3(-.06, .05, .205), .032), GLOW);
  add(egg(s - vec3(.50, .78, .42), vec3(.10, .06, .07)), PINK);                              // cheeks
  // Horns, crest and tail
  vec3 h = rz(s - vec3(.36, 1.20, -.08), .42); add(cone(h, .46, .13, .02, .02), CREAM); add(tor(h - vec3(0, .12, 0), .115, .022), GOLD); add(tor(h - vec3(0, .24, 0), .085, .020), GOLD);
  add(smin(ball(p - vec3(0, 1.38, -.05), .13), smin(ball(p - vec3(-.13, 1.34, -.05), .10), ball(p - vec3(.13, 1.34, -.05), .10), .05), .05), GRAPE);
  for (int i = 0; i < 3; i++) { float f = float(i); add(ball(p - vec3(.50 - f * .13, .90 - f * .1 + .28 * f * .4, .22 + f * .02) - vec3(.12, -.32, .10), .055 - f * .008), GRAPE); }
  // Doormat and a paw sign
  add(cyl((p - vec3(0, .0, .74)) * vec3(1., 1., .7), .03, .20, .02), PINK);
  vec3 q = p - vec3(.82, 0, .56); add(cap(q, vec3(0), vec3(0, .34, 0), .028), WOOD); add(box(q - vec3(0, .42, .02), vec3(.17, .13, .035), .03), WOOD);
  add(egg(q - vec3(0, .395, .06), vec3(.055, .042, .02)), CREAM); vec3 t = q - vec3(0, .47, .06); add(ball(t, .024), CREAM); t.x = abs(t.x); add(ball(t - vec3(.055, -.015, 0), .022), CREAM);
  bush(p - vec3(-.80, 0, .48), .9, LEAF); flower(p - vec3(-.62, 0, .72), .85, CORAL);
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m); float g = m == GLOW ? 1. : 0.;
  if (m == MINT) c = mix(c, srgb(0x2FB98D), smoothstep(.55, .75, fbm(p.xy * 5. + p.z * 3.)) * .45);
  return vec4(c, g);
}
