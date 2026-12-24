// Gloomlet: a small castle ghost, once afraid of the dark. Grows a lantern, then a cloak with a clasp of stars.
vec3 tint(int i) { return srgb(i == 0 ? 0xD6BDFF : i == 1 ? 0x9A78EA : i == 2 ? 0x5A45B0 : 0xEBDDFF); }
vec4 face() { return vec4(0, .72, 1., .31); }
void body(vec3 p) {
  vec3 s = mirror(p); float a = atan(p.z, p.x); float skirt = .56 + .035 * sin(a * 7.);
  float b = smin(egg(p - vec3(0, .92, 0), vec3(.50, .52, .46)), cone(p - vec3(0, .16 + .05 * sin(a * 7. + 1.5), 0), .80, skirt, .44, .05) * .85, .10);
  vec3 t = p - vec3(.02, 1.42, 0); b = smin(b, cap(t, vec3(0, -.06, 0), vec3(-.05, .10, 0), .10), .12); b = smin(b, cap(t, vec3(-.05, .10, 0), vec3(.08, .20, 0), .055), .08);
  b = smin(b, egg(rz(s - vec3(.55, .66, .16), .9), vec3(.09, .18, .09)), .10); add(b, SKIN);
  eyes(p - vec3(0, .92, .43), .20, .122);
  if (LOOK >= 2) { vec3 l = p - vec3(.76, .48, .30); add(box(l, vec3(.10, .12, .10), .03), GLOW); add(cyl(l - vec3(0, .15, 0), .025, .13, .01), GOLD); add(cyl(l + vec3(0, .14, 0), .025, .13, .01), GOLD); add(ringZ(l - vec3(0, .22, 0), .055, .016), GOLD); vec3 q = mirror(l); q.z = abs(q.z); add(cap(q, vec3(.10, -.12, .10), vec3(.10, .13, .10), .016), GOLD); }
  if (LOOK == 3) { float c = max(egg(p - vec3(0, .74, -.16), vec3(.72, .86, .50)), -egg(p - vec3(0, .92, .26), vec3(.56, .92, .60))); add(max(c, -(p.y - .10)), SKIN3); add(tor(p - vec3(0, .50, .02), .50, .045), SKIN3); add(star(p - vec3(0, .47, .56), .13, .03), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN) c = mix(c, tint(1), .55 * smoothstep(.55, .10, p.y));
  if (m == SKIN3 && LOOK == 3) { vec2 g = fract(vec2(atan(p.x, -p.z) * 3., p.y * 5.)) - .5; c = mix(c, srgb(0xFFE79A), soft(length(g) - .09, .03)); }
  return c;
}
