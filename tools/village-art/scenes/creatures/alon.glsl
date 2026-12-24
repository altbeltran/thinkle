// Alon: a rolling wave from Lantern Bay. Grows more foam, then a crown of shells.
vec3 tint(int i) { return srgb(i == 0 ? 0x5CC4F5 : i == 1 ? 0x2E90DE : i == 2 ? 0xF4FCFF : 0xC9EEFF); }
vec4 face() { return vec4(0, .44, 1., .33); }
void body(vec3 p) {
  vec3 s = mirror(p); vec3 q = polar(p, 10.); float b = smin(egg(p - vec3(0, .54, 0), vec3(.60, .52, .50)), egg(p - vec3(0, .14, 0), vec3(.76, .16, .60)), .18);
  vec3 k = p - vec3(.10, 1.06, 0); float curl = max(ringZ(k, .24, .15), -max(-k.x + .02, k.y + .04)); curl = smin(curl, ball(k - vec3(.24, -.03, 0), .10), .10); b = smin(b, curl, .16); add(smax(b, -p.y, .03), SKIN);
  add(ball(k - vec3(.27, -.10, .02), .10), SKIN3); add(ball(k - vec3(.17, -.13, .05), .075), SKIN3); add(ball(k - vec3(.36, -.02, .0), .075), SKIN3);
  add(ball(q - vec3(.72, .06, 0), .10), SKIN3); vec3 f = rz(s - vec3(.60, .46, .10), -1.0); add(egg(f - vec3(0, .12, 0), vec3(.11, .20, .05)), SKIN2);
  eyes(p - vec3(0, .64, .44), .20, .118);
  if (LOOK >= 2) { add(ball(k - vec3(.10, .40, .02), .09), SKIN3); add(ball(k - vec3(-.08, .42, .02), .075), SKIN3); add(ball(k - vec3(-.24, .34, .02), .085), SKIN3); add(ball(k - vec3(.27, .29, .02), .08), SKIN3); add(star(rz(p - vec3(-.42, .22, .54), .3), .13, .03), CORAL); }
  if (LOOK == 3) { vec3 h = rx(p - vec3(-.12, 1.06, .34), -.35); vec3 g = polar(h.xzy, 16.); add(max(max(length(h.xy * vec2(1., 1.)) - .20 - .012 * cos(atan(h.y, h.x) * 16.), abs(h.z) - .05), -h.y - .10), PEACH); add(ball(p - vec3(-.12, 1.00, .43), .05), PAPER); add(ball(s - vec3(.50, .92, .26), .05), PAPER); add(egg(rz(s - vec3(.78, .20, .34), .4), vec3(.13, .10, .08)), PEACH); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN) { c = mix(c, tint(3), .8 * soft(length((p.xy - vec2(0, .22)) * vec2(1., 1.5)) - .28, .05) * step(0., n.z)); c = mix(c, tint(1), .45 * soft(abs(length(p.xy - vec2(.10, 1.06)) - .24) - .02, .02) * step(.8, p.y)); }
  if (m == PEACH) c = mix(c, srgb(0xFFF0D8), smoothstep(.0, .6, sin(atan(p.y - 1.0, p.x + .12) * 16.)) * .7);
  return c;
}
