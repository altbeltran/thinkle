// Splish: a quick drop of water. Grows a fin, then a crown made of a splash.
vec3 tint(int i) { return srgb(i == 0 ? 0x6FC0FF : i == 1 ? 0x3E97F0 : i == 2 ? 0xBFE6FF : 0xC7E8FF); }
vec4 face() { return vec4(0, .46, 1., .34); }
void body(vec3 p) {
  vec3 s = mirror(p), t = p; t.x -= .20 * pow(max(p.y - .8, 0.), 2.);
  float b = smin(egg(p - vec3(0, .54, 0), vec3(.62, .54, .54)), cone(t - vec3(0, .66, 0), LOOK == 3 ? .50 : .84, .44, .05, .05), .22); add(smax(b, -p.y, .05), SKIN);
  vec3 f = rz(ry(s - vec3(.60, .46, .04), .35), -1.15); add(egg(f - vec3(0, .15, 0), vec3(.13, .22, .055)), SKIN2);
  feet(p, .24, .26, .15, SKIN2); eyes(p - vec3(0, .66, .47), .21, .12);
  if (LOOK >= 2) { add(egg(rx(p - vec3(0, 1.06, -.26), -.5), vec3(.05, .30, .20)), SKIN2); add(ball(p - vec3(.74, .98, .1), .085), SKIN3); add(ball(p - vec3(.86, 1.18, .05), .05), SKIN3); add(ball(p - vec3(-.80, .92, .1), .06), SKIN3); }
  if (LOOK == 3) { vec3 c = p - vec3(0, 1.10, 0); vec3 q = polar(ry(c, .3142), 5.); float w = smin(tor(c, .24, .06), cap(q, vec3(.24, 0, 0), vec3(.36, .24, 0), .05), .08); w = smin(w, ball(q - vec3(.39, .34, 0), .065), .05); add(w, SKIN3); add(star(c - vec3(0, .10, .30), .13, .03), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN) { c = mix(c, tint(3), .85 * soft(length((p.xy - vec2(0, .24)) * vec2(1., 1.35)) - .30, .05) * step(0., n.z)); c = mix(c, tint(2), .6 * soft(length((p.xy - vec2(-.34, .90)) * vec2(1.5, .8)) - .07, .02)); }
  return c;
}
