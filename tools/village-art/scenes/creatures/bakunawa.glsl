// Bakunawa: a sea dragon that loves the moon a little too much. Grows a crest, then gets a moon of its own.
vec3 tint(int i) { return srgb(i == 0 ? 0x7BA8FF : i == 1 ? 0x4A6FE0 : i == 2 ? 0x55DDAE : 0xD9E6FF); }
vec4 face() { return vec4(0, .90, .85, .26); }
void body(vec3 p) {
  vec3 s = mirror(p); float b = tor(p - vec3(0, .17, -.02), .50, .175); b = smin(b, tor(rz(p - vec3(0, .42, -.05), .08), .35, .16), .03);
  add(b, SKIN); float n = cap(p, vec3(0, .46, -.10), vec3(0, .92, .04), .21); n = smin(n, egg(p - vec3(0, 1.04, .08), vec3(.42, .36, .38)), .12); add(n, SKIN); add(egg(p - vec3(0, .94, .34), vec3(.24, .16, .17)), SKIN);
  vec3 t = rz(p - vec3(.60, .20, .06), -.55); add(cone(t, .42, .13, .03, .03), SKIN); add(egg(rz(p - vec3(.86, .60, .06), -.55), vec3(.13, .10, .04)), SKIN3);
  eyes(p - vec3(0, 1.12, .38), .21, .110);
  vec3 h = rz(s - vec3(.22, 1.34, .0), -.35); h.x -= .6 * h.y * h.y; add(cone(h, LOOK == 1 ? .26 : .36, .075, .02, .02), CREAM);
  vec3 f = rz(s - vec3(.40, 1.06, -.02), -1.15); add(egg(f - vec3(0, .14, 0), vec3(.12, .21, .04)), SKIN3);
  if (LOOK >= 2) { for (int i = 0; i < 4; i++) { float k = float(i); add(cone(rx(p - vec3(0, 1.36 - .04 * k * k, .12 - .13 * k), -.35 * k + .1), .26 - .03 * k, .10, .02, .02), SKIN3); } add(cap(s, vec3(.20, .93, .44), vec3(.42, .84, .50), .016), SKIN3); }
  if (LOOK == 3) { add(ball(p - vec3(-.62, .50, .42), .20), GLOW); add(tor(rz(p - vec3(0, .66, -.04), 0.), .235, .032), GOLD); add(ball(p - vec3(0, .64, .20), .05), CORAL); vec3 q = polar(p - vec3(0, .17, -.02), 7.); add(tor((q - vec3(.50, 0, 0)).xzy, .185, .020), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN && p.y < .60) { c = mix(c, tint(3), .85 * smoothstep(.1, -.35, n.y) * step(0., n.z)); c = mix(c, tint(1), .45 * smoothstep(.55, .8, sin(atan(p.x, p.z) * 14.)) * step(-.2, n.y)); }
  if (m == GLOW) { c = mix(srgb(0xFFF3C0), srgb(0xF0CF7A), soft(length(p - vec3(-.56, .56, .61)) - .055, .012)); c = mix(c, srgb(0xF0CF7A), soft(length(p - vec3(-.70, .46, .60)) - .04, .012)); }
  return c;
}
