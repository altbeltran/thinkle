// Captain Swoop: flies in, steals the show, flies out. Grows a captain's hat, then golden wings and a medal.
vec3 tint(int i) { return srgb(i == 0 ? 0xFFAE6E : i == 1 ? 0xE8622C : i == 2 ? 0x3B4FB8 : 0xFFE3CC); }
vec4 face() { return vec4(0, .52, .95, .30); }
void body(vec3 p) {
  vec3 s = mirror(p); add(egg(p - vec3(0, .64, 0), vec3(.45, .50, .41)), SKIN);
  float w = LOOK == 3 ? 1.04 : LOOK == 2 ? .96 : .88; for (int i = 0; i < 3; i++) { float f = float(i); vec3 q = rz(s - vec3(.34, .66 - .10 * f, -.12 - .03 * f), -1.05 - .38 * f) / w; add(egg(q - vec3(0, .36 - .04 * f, 0), vec3(.12, .42 - .06 * f, .05)) * w, i == 1 ? SKIN : SKIN2); }
  feet(p, .18, .16, .13, SKIN2); eyes(p - vec3(0, .72, .37), .185, .112);
  vec3 h = p - vec3(0, 1.08, 0);
  if (LOOK == 1) { add(max(egg(p - vec3(0, .80, -.03), vec3(.47, .44, .42)), -(p.y - .98 + p.z * .22)), DARKWOOD); vec3 k = mirror(rx(p - vec3(0, 1.08, .31), -.45)) - vec3(.13, 0, 0); add(ringZ(k, .10, .032), GOLD); add(egg(k, vec3(.09, .09, .035)), CRYSTAL); }
  else { add(cyl(h - vec3(0, .0, 0), .07, .39, .03), SKIN3); add(egg(h - vec3(0, .15, -.02), vec3(.50, .15, .46)), PAPER); add(max(egg(h - vec3(0, -.05, .26), vec3(.34, .045, .27)), -(h.z - .16)), BLACK); add(star(h - vec3(0, .06, .42), .12, .03), GOLD); }
  scarf(p - vec3(0, .30, .0), .34, .065, RED);
  if (LOOK == 3) { vec3 m = p - vec3(-.16, .30, .44); add(cyl(m.xzy, .025, .10, .01), GOLD); add(star(m - vec3(0, 0, .03), .055, .015), CORAL); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN) c = mix(c, tint(3), .9 * soft(length((p.xy - vec2(0, .34)) * vec2(1., 1.1)) - .24, .04) * step(0., n.z) * step(abs(p.x), .4));
  return (m == SKIN2 || m == SKIN) && LOOK == 3 && abs(p.x) > .72 ? srgb(0xFFC21F) : c;
}
