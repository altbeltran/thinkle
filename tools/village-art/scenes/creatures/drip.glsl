// Drip: a one-eyed blob of cave water. Grows bubbles, then a crown of crystals.
vec3 tint(int i) { return srgb(i == 0 ? 0x6FE0D2 : i == 1 ? 0x35B8B0 : i == 2 ? 0xD5FFF8 : 0xBFF5EC); }
vec4 face() { return vec4(0, .36, .95, .34); }
void body(vec3 p) {
  vec3 q = polar(ry(p, .2), 9.); float b = smin(egg(p - vec3(0, .62, 0), vec3(.58, .58, .52)), egg(p - vec3(0, .16, 0), vec3(.66, .20, .60)), .2);
  b = smin(b, ball(q - vec3(.62, .08, 0), .13), .12);
  vec3 t = p; t.x += .16 * max(p.y - 1.2, 0.); if (LOOK < 3) b = smin(b, cone(t - vec3(0, 1.04, 0), .40, .16, .06, .05), .16);
  add(smax(b, -p.y, .04), SKIN); eye(p - vec3(0, .74, .47), .20, 0.);
  if (LOOK >= 2) { add(ball(p - vec3(.46, .98, .24), .12), SKIN3); add(ball(p - vec3(.60, 1.18, .16), .07), SKIN3); add(ball(p - vec3(-.54, .92, .22), .085), SKIN3); add(ball(p - vec3(-.66, 1.10, .16), .05), SKIN3); }
  if (LOOK == 3) { vec3 c = p - vec3(0, 1.16, 0); add(gem(c - vec3(0, .20, 0), .13, .38), CRYSTAL); add(gem(rz(mirror(c) - vec3(.20, .12, .02), -.40), .10, .29), GRAPE); add(gem(rz(mirror(c) - vec3(.36, .0, .04), -.80), .08, .22), CRYSTAL); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) { return m == SKIN ? mix(c, tint(1), .55 * smoothstep(.40, .0, p.y)) : c; }
