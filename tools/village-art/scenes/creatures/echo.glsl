// Echo: a little bat with very good ears. Grows bigger wings, then rings of sound.
vec3 tint(int i) { return srgb(i == 0 ? 0x6FE3B6 : i == 1 ? 0x33B586 : i == 2 ? 0xFFB3C9 : 0xC9F7E3); }
vec4 face() { return vec4(0, .54, 1., .31); }
void body(vec3 p) {
  vec3 s = mirror(p); add(egg(p - vec3(0, .62, 0), vec3(.50, .50, .45)), SKIN);
  vec3 e = rz(s - vec3(.27, .94, -.02), -.30); add(egg(e - vec3(0, .27, 0), vec3(.20, .40, .10)), SKIN); add(egg(e - vec3(0, .27, .065), vec3(.12, .29, .06)), SKIN3);
  float w = LOOK == 1 ? .76 : .90; vec3 q = rz(ry(s - vec3(.40, .62, -.14), .25), .18) / w;
  float wing = egg(q - vec3(.34, .06, 0), vec3(.42, .30, .05)); for (int i = 0; i < 3; i++) wing = smax(wing, -ball((q - vec3(.14 + .24 * float(i), -.30, 0)) * vec3(1, 1, .3), .145), .02); add(wing * w, SKIN2); add(cap(q, vec3(0, .10, .02), vec3(.66, .24, .02), .035) * w, SKIN2);
  feet(p - vec3(0, .06, 0), .20, .16, .13, SKIN2); eyes(p - vec3(0, .74, .41), .20, .12);
  if (LOOK == 3) { vec3 r = p - vec3(0, .80, -.34); add(ringZ(r, .74, .028), GLOW); add(ringZ(r, .88, .020), GLOW); add(ringZ(s - vec3(.60, .94, .04), .085, .020), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) { return m == SKIN ? mix(c, tint(3), .9 * soft(length((p.xy - vec2(0, .28)) * vec2(1., 1.2)) - .25, .04) * step(0., n.z)) : c; }
