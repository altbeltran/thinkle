// The player: a student with a book, a bag and a big smile. Every part that can change color is its own layer.
// LV: mood * 10 + 1 (shorts) or 2 (skirt). 100 and up: hair. 200 and up: hats. 300 and up: glasses.
#define SKINP 50
#define UNIFORM 51
#define BAG 52
#define SHOES 53
#define HAIR 54
#define HIDDEN 60
#define BROW 61
#define MOOD (LV / 10)
#define SKIRT (LV % 10 == 2)

int region(int m) { return m == HIDDEN ? -1 : m >= SKINP && m <= HAIR ? m - SKINP + 1 : 0; }
// Two colors for each part, a light and a dark one. The app may use anything like them.
vec3 swatch(int part, int i) {
  if (part == 1) return i == 0 ? vec3(.99, .82, .70) : vec3(.50, .31, .22);
  if (part == 5) return i == 0 ? vec3(.92, .70, .42) : vec3(.24, .19, .28);
  return i == 0 ? vec3(.98, .80, .45) : vec3(.32, .34, .72);
}

const vec3 HEAD = vec3(0, 1.27, 0);
float headShape(vec3 p) { return smin(egg(p - HEAD, vec3(.445, .42, .405)), egg(p - vec3(0, 1.13, .06), vec3(.37, .25, .33)), .08); }
// Hair without a fringe: a cap that leaves the face open. `low` is where it ends at the sides.
float capOfHair(vec3 p, float grow, float low) {
  float d = egg(p - vec3(0, 1.30, -.02), vec3(.50, .48, .47) + grow);
  d = smax(d, -egg(p - vec3(0, 1.12, .36), vec3(.42, .30, .40)), .05);
  return smax(d, -(p.y - low), .05);
}
float lock(vec3 p, vec3 at, float a, vec3 r) { return egg(rz(p - at, a), r); }
float fringe(vec3 p, float d) {
  for (int i = ZERO; i < 4; i++) { float f = float(i); d = smin(d, lock(p, vec3(-.27 + .17 * f, 1.53 + .015 * f * (3. - f), .32), -.55, vec3(.075, .17, .11)), .045); }
  return d;
}
float curtains(vec3 p, float d) {
  d = smin(d, lock(p, vec3(-.20, 1.47, .33), .62, vec3(.24, .095, .13)), .05);
  return smin(d, lock(p, vec3(.20, 1.49, .32), -.55, vec3(.22, .09, .13)), .05);
}
void hair(vec3 p, int style) {
  vec3 s = mirror(p); float d;
  if (style == 1) { // short, with a tuft
    d = fringe(p, capOfHair(p, 0., 1.08));
    d = smin(d, lock(p, vec3(.05, 1.78, .02), -.55, vec3(.07, .16, .08)), .07); d = smin(d, lock(p, vec3(-.07, 1.77, 0), .35, vec3(.06, .12, .07)), .06);
  } else if (style == 2) { // ponytail
    d = curtains(p, capOfHair(p, 0., 1.02));
    vec3 q = p - vec3(.36, 1.62, -.20); add(tor(rz(q, -.8), .075, .04), CORAL);
    add(smin(ball(q - vec3(.12, .06, 0), .13), egg(rz(q - vec3(.25, -.17, -.02), -.35), vec3(.13, .27, .13)), .1), HAIR);
  } else if (style == 3) { // curls
    d = capOfHair(p, .03, 1.06) + .02;
    for (int i = ZERO; i < 9; i++) { float a = -1.95 + float(i) * .4875; d = smin(d, ball(p - vec3(sin(a) * .50, 1.30 + cos(a) * .44, .06), .155), .035); }
    for (int i = ZERO; i < 6; i++) { float a = -1.05 + float(i) * .42; d = smin(d, ball(p - vec3(sin(a) * .36, 1.27 + cos(a) * .36, .30), .115), .03); }
    for (int i = ZERO; i < 4; i++) { float f = float(i); d = smin(d, ball(p - vec3(-.27 + .18 * f, 1.68 + .02 * f * (3. - f), .16), .14), .035); }
  } else if (style == 4) { // long and straight
    d = capOfHair(p, .01, .98);
    d = smin(d, egg(s - vec3(.40, .98, -.06), vec3(.12, .36, .17)), .08);
    d = smin(d, egg(p - vec3(0, 1.0, -.30), vec3(.42, .42, .14)), .08);
    for (int i = ZERO; i < 5; i++) { float f = float(i) - 2.; d = smin(d, lock(p, vec3(.135 * f, 1.50 - .012 * f * f, .345 - .02 * f * f), -.06 * f, vec3(.085, .125, .09)), .03); }
  } else if (style == 5) { // two buns
    d = curtains(p, capOfHair(p, 0., 1.06));
    add(tor(rz(s - vec3(.31, 1.67, -.04), -.6), .085, .035), CORAL);
    d = min(d, egg(s - vec3(.38, 1.78, -.04), vec3(.165, .155, .16)));
  } else { // short, swept to the side
    d = capOfHair(p, -.005, 1.12);
    d = smin(d, lock(p, vec3(.10, 1.60, .27), -.28, vec3(.33, .13, .17)), .05); d = smin(d, lock(p, vec3(-.27, 1.53, .27), .75, vec3(.15, .08, .12)), .05);
    d = smin(d, lock(p, vec3(.33, 1.70, .12), .35, vec3(.17, .10, .15)), .06);
  }
  add(d, HAIR);
}

// The five petals of a small white flower.
void sampaguita(vec3 p) { vec3 k = polar(p.xzy, 5.).xzy; add(egg(k - vec3(.052, 0, 0), vec3(.045, .036, .02)), WHITE); add(ball(p - vec3(0, 0, .012), .026), SUNNY); }
void hat(vec3 p, int id) {
  if (id == 1) { vec3 q = rz(p - vec3(-.02, 1.66, .06), .10); add(cone(q, .50, .27, .02, .015), 70); add(ball(q - vec3(0, .52, 0), .07), CORAL); add(tor(q - vec3(0, .02, 0), .265, .03), SUNNY); }
  else if (id == 2) { vec3 q = p - vec3(0, 1.45, -.02); add(max(egg(q, vec3(.545, .46, .515)), -q.y), 71); add(tor(rx(q - vec3(0, .03, 0), -.10), .495, .085), 72); add(ball(q - vec3(0, .50, 0), .115), 72); }
  else if (id == 3) { vec3 q = rx(p - vec3(0, 1.66, 0), .04); add(cone(q - vec3(0, -.10, 0), .22, .43, .37, .03), 73); add(box(ry(q - vec3(0, .15, 0), .7854), vec3(.47, .035, .47), .02), 74); add(ball(q - vec3(0, .20, 0), .04), GOLD);
    add(cap(q, vec3(0, .195, 0), vec3(.42, .19, .26), .018), GOLD); add(cap(q, vec3(.42, .19, .26), vec3(.44, -.04, .28), .018), GOLD); add(cone(q - vec3(.44, -.19, .28), .15, .05, .025, .01), GOLD); }
  else if (id == 4) { vec3 q = p - vec3(0, 1.50, 0); float r = length(q.xz), y = .50 * pow(max(1. - r / .78, 0.), .85); add(max((abs(q.y - y) - .035) * .6, r - .74), 75); add(tor(q - vec3(0, .01, 0), .735, .028), WOOD); add(ball(q - vec3(0, .55, 0), .055), CORAL); }
  else if (id == 5) crown(p - vec3(0, 1.62, 0), .38, .34);
  else if (id == 6) { add(max(ringZ(p - vec3(0, 1.27, -.02), .575, .05), 1.22 - p.y), 74); vec3 s = mirror(p) - vec3(.545, 1.20, .02); add(cyl(s.yxz, .085, .165, .05), CORAL); add(cyl(s.yxz - vec3(0, .07, 0), .045, .10, .03), WHITE); }
  else if (id == 7) { vec3 q = rz(p - vec3(0, 1.60, 0), .05); add(cyl(q - vec3(0, .08, 0), .13, .37, .04), WHITE); vec3 k = polar(q - vec3(0, .32, 0), 6.); add(smin(smin(ball(k - vec3(.26, .01, 0), .185), ball(q - vec3(0, .42, 0), .24), .07), cyl(q - vec3(0, .28, 0), .08, .30, .06), .05), WHITE); }
  else if (id == 8) { vec3 q = rx(p - vec3(0, 1.57, -.01), -.10); add(tor(q, .485, .035), LEAF); for (int i = ZERO; i < 9; i++) { float a = -1.8 + float(i) * .45; vec3 f = ry(q, a) - vec3(0, .015, .50); sampaguita(f); } }
  else if (id == 9) { vec3 q = p - vec3(0, 1.60, 0); add(cyl(q, .035, .64, .03), 76); q.x -= .22 * smoothstep(.1, .75, q.y); add(cone(q, .60, .37, .05, .02), 77); add(tor(q - vec3(0, .06, 0), .355, .038), GOLD); }
  else if (id == 10) { vec3 q = rz(p - vec3(.24, 1.70, .20), -.35); vec3 s = mirror(q); add(egg(rz(s - vec3(.19, 0, 0), .25), vec3(.18, .145, .075)), CORAL); add(ball(q, .075), 78); }
}
float heart(vec2 p, float s) { p = p / s; p.x = abs(p.x); p.y += .45; float d = p.x + p.y > 1. ? length(p - vec2(.25, .75)) - .3536 : sqrt(min(dot(p - vec2(0, 1), p - vec2(0, 1)), dot(p - .5 * max(p.x + p.y, 0.), p - .5 * max(p.x + p.y, 0.)))) * sign(p.x - p.y); return d * s; }
float plate(float d, float z, float t) { vec2 q = vec2(d + .012, abs(z) - t + .012); return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - .012; }
void glasses(vec3 p, int id) {
  vec3 s = mirror(p) - vec3(.178, 1.225, .485); float hole = length(s.xy * vec2(1., .9)) - .112;
  if (id == 5) { float d = headShape(p) - .035; float band = max(abs(p.y - 1.235 - .05 * abs(p.x)) - .135 + .10 * abs(p.x), -p.z); vec2 e = s.xy * vec2(1., .92); add(smax(smax(d, band, .03), .125 - length(e), .02), SKY); return; }
  if (id != 4 && id != 3) add(cap(p, vec3(-.06, 1.24, .49), vec3(.06, 1.24, .49), .018), BLACK);
  if (id == 1) { add(ringZ(s, .135, .020), BLACK); add(cap(s, vec3(.13, .02, 0), vec3(.235, .04, -.20), .017), BLACK); }
  else if (id == 2) { vec2 q = s.xy; q.y += .015; float d = max(abs(q.x) - .150 - .25 * q.y, abs(q.y) - .115); d = smax(d, length(q - vec2(0, .05)) - .185, .05); add(plate(d, s.z, .028), 79); add(cap(s, vec3(.14, .07, -.01), vec3(.235, .06, -.20), .018), BLACK); }
  else if (id == 3) { add(plate(max(star2(s.xy, .235, .55), -hole), s.z, .025), SUNNY); add(cap(p, vec3(-.05, 1.24, .485), vec3(.05, 1.24, .485), .018), SUNNY); }
  else { add(plate(max(heart(s.xy + vec2(0, .02), .27), -hole), s.z, .025), CORAL); add(cap(p, vec3(-.05, 1.24, .485), vec3(.05, 1.24, .485), .018), CORAL); }
}

void book(vec3 p) { add(box(p, vec3(.15, .19, .05), .02), SKY); add(box(p - vec3(.015, 0, 0), vec3(.145, .17, .036), .01), PAPER); add(star(p - vec3(0, .02, .055), .065, .013), SUNNY); }
// An arm with a short sleeve, from the shoulder over the elbow to the hand. side: -1 = left, 1 = right.
void arm(vec3 p, float side, vec3 elbow, vec3 hand) {
  p.x *= side; vec3 from = vec3(.18, .80, 0), mid = mix(from, elbow, .92);
  add(cap(p, from, mid, .078), WHITE); add(cap(p, mid, elbow, .052), SKINP); add(cap(p, elbow, hand, .052), SKINP); add(ball(p - hand - normalize(hand - elbow) * .03, .074), SKINP);
}
void person(vec3 p) {
  vec3 s = mirror(p); int mood = MOOD;
  // Shoes, socks and legs
  add(egg(s - vec3(.15, .085, .045), vec3(.115, .09, .17)), SHOES); add(box(s - vec3(.15, .022, .045), vec3(.105, .025, .16), .02), WHITE);
  add(cap(s, vec3(.14, .13, 0), vec3(.135, .23, 0), .066), WHITE); add(cap(s, vec3(.135, .23, 0), vec3(.125, .42, 0), .060), SKINP);
  // School clothes
  if (SKIRT) add(cone(p - vec3(0, .36, 0), .22, .31, .20, .03), UNIFORM);
  else add(smin(cap(s, vec3(.13, .37, 0), vec3(.10, .50, 0), .105), egg(p - vec3(0, .52, 0), vec3(.23, .10, .18)), .05), UNIFORM);
  add(cone(p - vec3(0, .50, 0), .42, .245, .16, .07), WHITE);
  add(box(rz(rx(s - vec3(.075, .865, .150), -.35), .5), vec3(.085, .035, .02), .012), WHITE);
  add(box(rx(p - vec3(0, .69, .222), -.18), vec3(.036, .12, .018), .012), CORAL); add(ball(p - vec3(0, .835, .185), .04), CORAL);
  // School bag
  add(box(p - vec3(0, .68, -.28), vec3(.30, .30, .15), .11), BAG); add(cap(s, vec3(.155, .88, .06), vec3(.185, .60, .19), .034), BAG);
  // Arms
  if (mood == EXCITED) { arm(p, -1., vec3(.40, .88, .06), vec3(.60, 1.10, .10)); arm(p, 1., vec3(.40, .88, .06), vec3(.60, 1.10, .10)); }
  else {
    arm(p, -1., vec3(.33, .66, .05), vec3(.37, .55, .20)); book(rz(ry(p - vec3(-.36, .60, .32), .25), -.12));
    if (mood == HAPPY) { arm(p, 1., vec3(.38, .81, .05), vec3(.55, .98, .10)); add(cap(p, vec3(.55, 1.02, .13), vec3(.50, 1.09, .15), .026), SKINP); }
    else if (mood == ENCOURAGING) { arm(p, 1., vec3(.40, .70, .16), vec3(.55, .80, .32)); add(cap(p, vec3(.575, .84, .36), vec3(.555, .965, .37), .036), SKINP); for (int i = ZERO; i < 3; i++) add(cap(p, vec3(.525, .86 - .038 * float(i), .405), vec3(.60, .855 - .038 * float(i), .405), .022), SKINP); }
    else { arm(p, 1., vec3(.40, .64, .24), vec3(.19, .84, .42)); add(cap(p, vec3(.17, .90, .46), vec3(.12, .975, .46), .032), SKINP); }
  }
  // Head
  add(cap(p, vec3(0, .84, 0), vec3(0, .98, 0), .085), SKINP); add(headShape(p), SKINP);
  add(egg(s - vec3(.445, 1.19, -.01), vec3(.065, .09, .055)), SKINP); add(ball(p - vec3(0, 1.145, .415), .026), SKINP);
  vec3 e = p - vec3(0, 1.225, .375);
  if (mood == ENCOURAGING) eye(e - vec3(.175, 0, 0), .098, 1.);
  else eyes(e, .175, mood == EXCITED ? .103 : .098);
  float up = mood == EXCITED ? .03 : 0.;
  add(cap(p, vec3(-.225, 1.38 + up - (mood == CURIOUS ? .02 : 0.), .335), vec3(-.115, 1.375 + up - (mood == CURIOUS ? .025 : 0.), .375), .014), BROW);
  add(cap(p, vec3(.115, 1.375 + up + (mood >= ENCOURAGING ? .035 : 0.), .375), vec3(.225, 1.38 + up + (mood >= ENCOURAGING ? .025 : 0.), .335), .014), BROW);
}
void scene(vec3 p) {
  #if PART == 1
    person(p); if (ghost) add(capOfHair(p, -.035, 1.16), HIDDEN);
  #else
    add(headShape(p), HIDDEN);
    #if PART == 2
      add(cone(p - vec3(0, .42, 0), .50, .26, .16, .07), HIDDEN); add(egg(mirror(p) - vec3(.445, 1.19, -.01), vec3(.065, .09, .055)), HIDDEN);
      hair(p, LV - 100);
    #elif PART == 3
      add(capOfHair(p, 0., 1.05), HIDDEN); hat(p, LV - 200);
    #else
      glasses(p, LV - 300);
    #endif
  #endif
}
vec4 paint(int m, vec3 p, vec3 n, vec3 own) {
  vec3 c = m == SHINE ? vec3(1) : region(m) > 0 ? pow(own * .96, vec3(2.2)) : m == BROW ? srgb(0x4B3444) : m < 40 ? baseColor(m) : vec3(.5);
  if (m == UNIFORM && SKIRT) c *= .84 + .16 * smoothstep(-.4, .4, sin(atan(p.x, p.z) * 14.));
  if (m == SKINP && n.z > .05 && p.y > .9 && p.z > .2 && headShape(p) < .01) {
    vec2 q = p.xy - vec2(0, 1.075); c = smile(c, q / .82, MOOD);
    if (MOOD == ENCOURAGING) c = wink(c, p.xy - vec2(-.175, 1.225), .080);
    vec2 k = vec2(abs(q.x) - .27, q.y - .045); c = mix(c, srgb(0xFF6F93), .5 * edge(length(k * vec2(1., 1.5)) - .062, .035));
  }
  // Hats and glasses
  if (m == 70) c = mix(srgb(0x4C9BFF), srgb(0xFFD84D), edge(abs(fract((p.y + p.x * .25) * 5.5) - .5) - .17, .02));
  if (m == 71) c = srgb(0x2FB98A) * (.80 + .20 * smoothstep(-.5, .5, sin(atan(p.x, p.z + .02) * 22.)));
  if (m == 72) c = srgb(0xD9F8EC) * (.88 + .12 * smoothstep(-.5, .5, sin(atan(p.x, p.z + .02) * 30.)));
  if (m == 73) c = srgb(0x3F3B78); if (m == 74) c = srgb(0x544E9C);
  if (m == 75) { float r = length(p.xz); c = srgb(0xEDBE6C) * (.86 + .14 * smoothstep(-.3, .3, sin(r * 62.) * sin(atan(p.x, p.z) * 26.))); c = mix(c, srgb(0xC5823A), .8 * edge(abs(r - .42) - .025, .01)); }
  if (m == 76) c = srgb(0x8A66F5);
  if (m == 77) { c = srgb(0x7048E4); vec2 q = vec2(atan(p.x - .10, p.z), p.y - 1.86); c = mix(c, srgb(0xFFD84D), edge(min(star2(q * vec2(.30, 1.) , .085, .45), min(length((q - vec2(.75, .10)) * vec2(.28, 1.)) - .022, length((q - vec2(-.65, -.03)) * vec2(.28, 1.)) - .026)), .006)); }
  if (m == 78) c = srgb(0xFF9DAF);
  if (m == 79) { c = srgb(0x2F2A4C); vec2 q = vec2(abs(p.x) - .178, p.y - 1.225); float x = p.x < 0. ? -q.x : q.x; c = mix(c, srgb(0x8F8AC8), edge(abs(x * .8 + q.y - .02) - .022, .008) * step(0., n.z)); }
  if (m == BLACK && LV < 300) c = mix(srgb(0x2A1F45), srgb(0x5B45A8), smoothstep(.2, -.9, n.y));
  return vec4(c, m == SHINE ? 1. : 0.);
}
vec4 paint(int m, vec3 p, vec3 n) { int r = region(m); return paint(m, p, n, r > 0 ? swatch(r, 0) : vec3(0)); }
