// Decorations for the park. LV picks one, in the same order as DECORATIONS in workshop.ts.
void shroom(vec3 p, float s, int m) {
  p /= s; float keep = gD; int km = gM; gD = 1e5;
  add(cone(p, .34, .10, .075, .03), PAPER); float c = smax(egg(p - vec3(0, .32, 0), vec3(.27, .24, .27)), .30 - p.y, .05); add(c, m);
  for (int i = 0; i < 6; i++) { float an = float(i) * 1.15 + .3, el = i % 2 == 0 ? .5 : .95; vec3 n = vec3(cos(an) * cos(el), sin(el), sin(an) * cos(el)); add(ball(p - vec3(0, .32, 0) - n * vec3(.26, .235, .26), .035), WHITE); }
  float d = gD * s; int mm = gM; gD = keep; gM = km; add(d, mm);
}
void scene(vec3 p) {
  if (LV == 1) { // Flower box
    add(box(p - vec3(0, .13, 0), vec3(.46, .13, .20), .04), WOOD); add(box(p - vec3(0, .25, 0), vec3(.48, .03, .22), .02), PEACH); add(box(p - vec3(0, .27, 0), vec3(.42, .02, .16), .01), DARKWOOD);
    vec3 q = p - vec3(0, .26, 0); flower(q - vec3(-.32, 0, .03), 1.25, CORAL); flower(q - vec3(-.10, 0, -.06), 1.55, SUNNY); flower(q - vec3(.12, 0, .05), 1.2, GRAPE); flower(q - vec3(.33, 0, -.03), 1.45, PINK); bush(q - vec3(-.20, 0, .08), .5, LEAF); bush(q - vec3(.24, 0, .08), .5, LIME);
  }
  if (LV == 2) { // Bench
    for (int i = 0; i < 3; i++) { add(box(p - vec3(0, .27, .16 - .11 * float(i)), vec3(.50, .025, .045), .02), CORAL); add(box(rx(p - vec3(0, .42 + .12 * float(i), -.17 - .02 * float(i)), .16), vec3(.50, .045, .022), .02), CORAL); }
    vec3 q = p; q.x = abs(q.x) - .42; add(cap(q, vec3(0, .02, .18), vec3(0, .26, .16), .03), PURPLE); add(cap(q, vec3(0, .02, -.18), vec3(0, .72, -.23), .03), PURPLE); add(cap(q, vec3(0, .24, .18), vec3(0, .24, -.18), .028), PURPLE); add(cap(q, vec3(0, .42, .18), vec3(0, .42, -.17), .03), GOLD); add(cap(q, vec3(0, .26, .18), vec3(0, .42, .18), .025), GOLD); add(ball(q - vec3(0, .75, -.23), .045), GOLD);
    add(box(rz(rx(p - vec3(-.22, .41, -.05), .35), .15), vec3(.13, .12, .05), .05), SUNNY);
  }
  if (LV == 3) { // Star lamp
    add(cyl(p - vec3(0, .05, 0), .05, .19, .03), STONE); add(cone(p - vec3(0, .08, 0), .16, .12, .05, .02), PURPLE); add(cap(p, vec3(0, .1, 0), vec3(0, 1.02, 0), .042), PURPLE); add(tor(p - vec3(0, .55, 0), .045, .03), GOLD);
    add(cyl(p - vec3(0, 1.04, 0), .03, .10, .015), GOLD); add(star(p - vec3(0, 1.30, 0), .27, .06), GLOW); vec3 q = rx(p - vec3(0, 1.30, 0), 1.5708); add(tor(q, .32, .025), GOLD);
    bush(p - vec3(.24, 0, .06), .55, LEAF);
  }
  if (LV == 4) { shroom(p - vec3(-.05, 0, -.10), 1.75, GRAPE); shroom(ry(p - vec3(.34, 0, .12), 1.), 1.0, SKY); shroom(ry(p - vec3(-.36, 0, .18), 2.), .82, MINT); rock(p - vec3(.10, 0, .30), .45); }
  if (LV == 5) { // Picnic
    add(box(ry(p - vec3(0, .02, .02), .12), vec3(.62, .02, .46), .015), STRIPE);
    vec3 b = ry(p - vec3(.20, .06, -.12), .3); add(box(b - vec3(0, .11, 0), vec3(.22, .11, .15), .05), WOOD); add(box(b - vec3(0, .22, 0), vec3(.24, .025, .17), .02), PEACH); vec3 t = rx(b - vec3(0, .22, 0), 1.5708); add(max(tor(t, .19, .024), .0 - (b.y - .20)), DARKWOOD);
    vec3 w = rx(p - vec3(-.26, .05, .10), .25); add(smax(max(length(w.xy) - .20, abs(w.z) - .05), -w.y, .02) - .01, CORAL); add(max(max(abs(length(w.xy) - .215) - .02, abs(w.z) - .055), -w.y), LEAF);
    add(ball(p - vec3(-.02, .10, .26), .07), LIME); add(ball(p - vec3(.12, .09, .29), .06), SUNNY); add(cyl(p - vec3(-.22, .13, -.18), .10, .055, .02), SKY); add(cyl(p - vec3(-.22, .25, -.18), .03, .03, .01), WHITE);
  }
  if (LV == 6) { // Windmill
    add(cyl(p - vec3(0, .04, 0), .05, .36, .03), STONE); add(cone(p - vec3(0, .06, 0), .78, .29, .20, .04), PAPER); add(cyl(p - vec3(0, .32, 0), .03, .268, .01), SKY); add(smax(egg(p - vec3(0, .82, 0), vec3(.25, .27, .25)), .82 - p.y, .03), CORAL); add(ball(p - vec3(0, 1.10, 0), .04), GOLD);
    vec3 d = p - vec3(0, .06, .27); add(arch(d, .085, .13, .04, .01), GOLD); add(arch(d - vec3(0, 0, .02), .06, .12, .035, .01), DARKWOOD); add(cyl(rx(p - vec3(0, .55, .22), 1.5), .03, .06, .01), GLOW);
    vec3 q = p - vec3(0, .86, .30); add(cyl(rx(q, 1.5708), .06, .055, .02), GOLD); q = rz(q, .45); for (int i = 0; i < 4; i++) { vec3 k = rz(q, 1.5708 * float(i)); add(box(k - vec3(0, .26, .02), vec3(.02, .25, .018), .008), WOOD); add(box(k - vec3(.065, .32, .02), vec3(.075, .17, .012), .01), i % 2 == 0 ? SUNNY : WHITE); }
  }
  if (LV == 7) { // Telescope
    for (int i = 0; i < 3; i++) { float an = float(i) * 2.0944 + .5; add(cap(p, vec3(cos(an) * .30, .02, sin(an) * .30), vec3(0, .62, 0), .028), WOOD); add(ball(p - vec3(cos(an) * .30, .03, sin(an) * .30), .04), GOLD); }
    add(ball(p - vec3(0, .64, 0), .075), GOLD); vec3 q = ry(p - vec3(0, .78, 0), -.75); q = rz(q, -.52); vec3 c = rz(q, 1.5708); add(cyl(c, .34, .125, .02), PURPLE); add(cyl(c - vec3(0, .30, 0), .05, .15, .02), GOLD); add(cyl(c + vec3(0, .32, 0), .05, .135, .02), GOLD); add(cyl(c + vec3(0, .45, 0), .10, .075, .02), DARK); add(cyl(c - vec3(0, .345, 0), .02, .115, .01), SKY); add(star(rx(ry(q - vec3(0, 0, .115), 0.), 0.), .06, .015), SUNNY);
  }
  if (LV == 8) { // Fountain
    float r = length(p.xz); add(max(abs(r - .44) - .05, abs(p.y - .10) - .10) - .02, STONE); add(cyl(p - vec3(0, .02, 0), .03, .50, .01), STONE); add(cyl(p - vec3(0, .09, 0), .05, .42, .01), WATER);
    add(cone(p - vec3(0, .06, 0), .50, .12, .06, .02), STONE); add(smax(egg(p - vec3(0, .62, 0), vec3(.27, .13, .27)), p.y - .60, .02), STONE); add(cyl(p - vec3(0, .585, 0), .02, .235, .01), WATER);
    add(cone(p - vec3(0, .58, 0), .26, .06, .04, .01), STONE); add(ball(p - vec3(0, .88, 0), .075), GOLD);
    vec3 o = polar(p, 6.); add(cap(o, vec3(.25, .61, 0), vec3(.31, .53, 0), .024), WATER); add(cap(o, vec3(.31, .53, 0), vec3(.34, .12, 0), .024), WATER); add(ball(o - vec3(.34, .14, 0), .045), WHITE);
    vec3 k = polar(ry(p, .52), 6.); add(cap(k, vec3(.05, .84, 0), vec3(.11, .80, 0), .016), WATER); add(cap(k, vec3(.11, .80, 0), vec3(.14, .60, 0), .016), WATER);
  }
  if (LV == 9) { // Balloon
    vec3 b = p - vec3(0, 1.16, 0); float d = smin(ball(b, .42), cone(b + vec3(0, .56, 0), .30, .09, .30, .02), .12); add(d, STRIPE); add(cyl(b + vec3(0, .57, 0), .025, .11, .01), GOLD); add(ball(b - vec3(0, .43, 0), .05), GOLD);
    add(cyl(p - vec3(0, .24, 0), .10, .15, .03), WOOD); add(tor(p - vec3(0, .34, 0), .145, .025), DARKWOOD); vec3 q = polar(ry(p, .7854), 4.); add(cap(q, vec3(.13, .34, 0), vec3(.10, .60, 0), .010), DARKWOOD); add(ball(p - vec3(0, .44, 0), .045), GLOW);
    add(ball(q - vec3(.17, .22, 0), .045), PEACH); add(cap(p, vec3(.12, .18, .05), vec3(.40, .02, .20), .010), DARKWOOD); add(cone(p - vec3(.40, 0, .20), .09, .05, .02, .01), DARK); add(cap(p, vec3(-.12, .18, .05), vec3(-.40, .02, .20), .010), DARKWOOD); add(cone(p - vec3(-.40, 0, .20), .09, .05, .02, .01), DARK);
  }
  if (LV == 10) { // Rocket
    add(cyl(p - vec3(0, .04, 0), .05, .40, .03), STONE); add(cyl(p - vec3(0, .08, 0), .03, .30, .02), DARK); vec3 b = p - vec3(0, .72, 0); float d = smax(egg(b, vec3(.25, .72, .25)), -b.y - .50, .04); add(d, b.y > .30 ? CORAL : PAPER); add(max(d - .012, abs(b.y - .29) - .025), GOLD);
    add(cone(p - vec3(0, .10, 0), .14, .17, .11, .02), GOLD); vec3 q = polar(ry(p, .5236), 3.); float fin = max(max(abs(q.z) - .025, q.x - .42 + (q.y - .10) * .38), max(.10 - q.y, q.y - .52)); fin = max(fin, .14 - q.x); add(fin * .8 - .012, SKY);
    vec3 w = rx(b - vec3(0, .06, .235), 1.52); add(cyl(w, .03, .115, .015), GOLD); add(cyl(w - vec3(0, .015, 0), .03, .08, .01), GLOW); add(ball(b - vec3(0, .73, 0), .035), GOLD);
  }
  if (LV == 11) { // Rainbow
    vec3 q = p - vec3(0, .10, 0); vec3 k = rx(q, 1.5708); int m[5] = int[5](CORAL, PEACH, SUNNY, MINT, SKY); for (int i = 0; i < 5; i++) add(max(tor(k, .58 - .078 * float(i), .043), -q.y - .04), m[i]);
    vec3 c = p; c.x = abs(c.x) - .43; add(smin(ball(c - vec3(0, .13, .03), .16), smin(ball(c - vec3(.14, .09, .02), .10), ball(c - vec3(-.15, .09, .05), .11), .05), .05), WHITE); add(ball(c - vec3(.03, .09, .17), .10), WHITE);
  }
  if (LV == 12) { // Golden Mo
    add(cyl(p - vec3(0, .05, 0), .06, .42, .03), STONE); add(box(p - vec3(0, .22, 0), vec3(.27, .14, .23), .03), PURPLE); add(box(p - vec3(0, .37, 0), vec3(.31, .035, .27), .02), GOLD); add(star(p - vec3(0, .22, .23), .085, .02), GOLD);
    vec3 b = p - vec3(0, .82, 0); add(brain(b, .36), GOLD); vec3 q = b; q.x = abs(q.x); add(cap(q, vec3(.30, .02, .06), vec3(.45, .26, .10), .035), GOLD); add(ball(q - vec3(.46, .29, .10), .055), GOLD); add(egg(q - vec3(.12, -.39, .06), vec3(.09, .06, .12)), GOLD);
    add(egg(q - vec3(.115, .04, .315), vec3(.050, .070, .035)), BLACK); add(ball(q - vec3(.10, .065, .345), .016), WHITE); vec3 s = rx(b - vec3(0, -.075, .315), 1.5708); add(max(tor(s, .07, .016), b.y + .085), BLACK);
  }
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m); float g = 0.;
  if (m == STRIPE && LV == 5) { vec3 q = ry(p - vec3(0, .02, .02), .12); vec2 k = step(.5, fract(q.xz * 4.2)); c = mix(srgb(0xFFF6EE), srgb(0xFF6F84), (k.x + k.y) * .5); }
  if (m == STRIPE && LV == 9) { float a = fract(atan(p.z, p.x) * 8. / 6.28318); float i = floor(a * 4.); c = i < 1. ? srgb(0xFF5D73) : i < 2. ? srgb(0xFFD84D) : i < 3. ? srgb(0x4C9BFF) : srgb(0xFFF6EE); }
  if (m == WOOD) c *= .9 + .16 * noise(vec2(p.x * 12., p.y * 5. + p.z * 7.));
  if (m == WATER) c = mix(c, srgb(0xE4F9FF), smoothstep(.55, .8, noise(p.xz * 9. + p.y * 5.)) * .7);
  if (LV == 4 && (m == GRAPE || m == SKY || m == MINT)) g = uPass == 1 ? .85 : .15;
  if (m == GLOW) g = 1.;
  return vec4(c, g);
}
