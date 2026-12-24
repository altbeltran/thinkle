// Kislap: a star lantern that came to life. Grows lights on its points, then a second ring and long paper tails.
vec3 tint(int i) { return srgb(i == 0 ? 0xFF93C2 : i == 1 ? 0xF0559B : i == 2 ? 0x55DDAE : 0xFFD3E6); }
vec4 face() { return vec4(0, .70, .95, .27); }
void body(vec3 p) {
  vec3 c = p - vec3(0, .88, 0), s = mirror(p); float d = star2(c.xy, .72, .62); add(smax(d, abs(c.z) - .20 + .10 * length(c.xy), .14) - .05, SKIN);
  float R = .80; add(ringZ(c + vec3(0, 0, .06), R, .035), GOLD);
  for (int i = 0; i < 3; i++) { float f = float(i); vec3 t = rz(s - vec3(.42, .24, .0), .12 + .16 * f); float L = LOOK == 3 ? .30 : .22; add(cap(t, vec3(0), vec3(0, -L * .8, 0), .030), i == 1 ? SUNNY : SKIN3); }
  add(ball(s - vec3(.42, .25, .02), .065), GOLD); eyes(p - vec3(0, .90, .24), .17, .108);
  if (LOOK >= 2) { vec3 q = polar(ry(c.xzy, -.3142), 5.); add(ball(q - vec3(.77, .06, 0), .085), GLOW); }
  if (LOOK == 3) { vec3 q = polar(ry((c + vec3(0, 0, .10)).xzy, .3142), 5.); add(egg(q - vec3(.78, 0, 0), vec3(.13, .05, .20)), SKIN2); add(ringZ(c + vec3(0, 0, .10), .93, .028), MINT); add(star(c - vec3(0, .44, .20), .10, .025), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m != SKIN) return c; vec2 q = p.xy - vec2(0, .88); float a = atan(q.x, q.y); float r = abs(fract(a / 1.25664 + .5) - .5);
  c = mix(c, tint(3), smoothstep(.34, .32, length(q)) * .55); return mix(c, tint(1), .7 * soft(r - .035, .012) * smoothstep(.34, .40, length(q)));
}
