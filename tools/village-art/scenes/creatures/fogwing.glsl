// Fogwing: a three-eyed moth that never forgets a light. Grows a fluffy collar, then glowing wings.
vec3 tint(int i) { return srgb(i == 0 ? 0x5FD4A6 : i == 1 ? 0x2FA97C : i == 2 ? 0xFFE08A : 0xD3F7E6); }
vec4 face() { return vec4(0, .68, .80, .24); }
void body(vec3 p) {
  vec3 s = mirror(p); add(egg(p - vec3(0, .66, 0), vec3(.35, .52, .32)), SKIN);
  float g = LOOK == 3 ? 1.08 : LOOK == 2 ? 1. : .9; vec3 u = rz(s - vec3(.24, .78, -.14), -.95) / g, l = rz(s - vec3(.22, .54, -.12), -2.0) / g;
  add(egg(u - vec3(0, .38, 0), vec3(.30, .44, .05)) * g, SKIN2); add(egg(l - vec3(0, .30, 0), vec3(.22, .32, .05)) * g, SKIN2);
  add(ball((u - vec3(0, .48, .035)) * vec3(1, 1, 1.6), .13) * .6 * g, SKIN3); add(ball((l - vec3(0, .38, .035)) * vec3(1, 1, 1.6), .09) * .6 * g, SKIN3);
  add(cap(s, vec3(.10, 1.12, 0), vec3(.22, 1.36, .02), .024), SKIN2); add(cap(s, vec3(.22, 1.36, .02), vec3(.38, 1.46, .02), .024), SKIN2); add(ball(s - vec3(.40, 1.47, .02), .065), SKIN3);
  eyes(p - vec3(0, .82, .27), .155, .092); eye(p - vec3(0, 1.02, .22), .072, 0.); feet(p - vec3(0, .10, 0), .13, .12, .10, SKIN2);
  if (LOOK >= 2) add(wool(p - vec3(0, .44, .06), vec3(.36, .13, .32), 15., .06), PAPER);
  if (LOOK == 3) { add(ringZ(rx(p - vec3(0, 1.14, .02), 1.2), .20, .022), GOLD); add(star(p - vec3(0, 1.24, .20), .10, .025), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN) c = mix(c, tint(1), .5 * smoothstep(.2, .5, sin(p.y * 44.)) * step(p.y, .44));
  if (m == SKIN2 && LOOK == 3) c = mix(c, srgb(0x9BFFD9), smoothstep(.70, .95, abs(p.x)));
  return m == SKIN3 && LOOK == 3 ? srgb(0xFFF3B0) : c;
}
