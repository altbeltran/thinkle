// Keepsy: a snail that keeps every memory in its shell. The shell grows a door and a window, then a roof with a chimney.
vec3 tint(int i) { return srgb(i == 0 ? 0xFFB3D1 : i == 1 ? 0x7C9BFF : i == 2 ? 0xFFE08A : 0xFFE0EC); }
vec4 face() { return vec4(.46, .58, .80, .23); }
void body(vec3 p) {
  float b = smin(egg(p - vec3(-.06, .13, .06), vec3(.86, .15, .36)), egg(p - vec3(.46, .60, .16), vec3(.30, .32, .28)), .10); b = smin(b, cap(p, vec3(.40, .16, .12), vec3(.46, .56, .14), .20), .12); add(smax(b, -p.y, .03), SKIN);
  vec3 c = p - vec3(-.26, .74, -.08); add(egg(c, vec3(.56, .56, .36)), SKIN2);
  vec3 e = p - vec3(.46, .74, .38); eyes(e, .135, .095); vec3 h = mirror(p - vec3(.46, .88, .14)); add(cap(h, vec3(.10, 0, 0), vec3(.17, .24, 0), .032), SKIN); add(ball(h - vec3(.18, .27, 0), .062), SKIN3);
  if (LOOK >= 2) { vec3 d = p - vec3(-.32, .26, .24); add(arch(d, .10, .18, .05, .02), WOOD); add(ball(d - vec3(.05, .12, .06), .018), GOLD); vec3 w = p - vec3(-.52, .92, .18); add(cyl(w.xzy, .04, .105, .02), GLOW); add(ringZ(w - vec3(0, 0, .03), .11, .025), PAPER); }
  if (LOOK == 3) { vec3 r = p - vec3(-.26, 1.14, -.08); add(cone(r, .50, .50, .04, .04), CORAL); add(box(r - vec3(-.26, .30, .06), vec3(.075, .19, .075), .02), PEACH); add(ball(r - vec3(-.26, .58, .06), .075), PAPER); add(ball(r - vec3(-.18, .70, .06), .055), PAPER); add(star(r - vec3(0, .56, .0), .11, .025), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN2) { vec2 q = p.xy - vec2(-.26, .74); float r = length(q), a = atan(q.y, q.x) / 6.28318; float k = fract(r * 5.6 - a); return mix(c, tint(2), smoothstep(.50, .56, k) * smoothstep(1., .94, k)); }
  if (m == CORAL) return c * (.86 + .20 * smoothstep(-.2, .2, sin(p.y * 58.)));
  return c;
}
