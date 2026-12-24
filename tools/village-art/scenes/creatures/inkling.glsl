// Inkling: a shy purple squid. Grows fins, then a pearl tiara.
vec3 tint(int i) { return srgb(i == 0 ? 0xB794FF : i == 1 ? 0x9468F0 : i == 2 ? 0xFFC6F0 : 0xD9C6FF); }
vec4 face() { return vec4(0, .72, 1., .34); }
void body(vec3 p) {
  vec3 s = mirror(p); float b = smin(egg(p - vec3(0, 1.0, 0), vec3(.54, .58, .48)), egg(p - vec3(0, .62, 0), vec3(.50, .30, .44)), .2);
  vec3 q = polar(ry(p, .39), 8.); float t = cap(q, vec3(.28, .52, 0), vec3(.50, .16, 0), .105); t = smin(t, cap(q, vec3(.50, .16, 0), vec3(.70, .10, 0), .085), .10); t = smin(t, ball(q - vec3(.76, .20, 0), .075), .08);
  add(smin(b, t, .12), SKIN);
  add(ball(q - vec3(.62, .045, .06), .035), SKIN3);
  eyes(p - vec3(0, .92, .44), .21, .125);
  if (LOOK >= 2) { vec3 f = rz(s - vec3(.50, 1.24, -.06), -.75); add(egg(f - vec3(0, .14, 0), vec3(.17, .26, .06)), SKIN2); }
  if (LOOK == 3) { vec3 r = rx(p - vec3(0, 1.30, .02), .25); add(tor(r, .43, .035), GOLD); add(star(r - vec3(0, .10, .43), .12, .03), GOLD); add(ball(s - vec3(.23, 1.25, .37), .055), PAPER); add(ball(s - vec3(.36, 1.30, .22), .045), PAPER); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN) { c = mix(c, tint(1), .75 * soft(length(p - vec3(-.26, 1.40, .26)) - .085, .012)); c = mix(c, tint(1), .75 * soft(length(p - vec3(.02, 1.50, .20)) - .06, .012)); c = mix(c, tint(1), .75 * soft(length(p - vec3(.34, 1.30, .26)) - .065, .012)); }
  if (m == SKIN2 && LOOK >= 2) c = mix(c, tint(2), smoothstep(.62, .72, abs(p.x)) * .6);
  return c;
}
