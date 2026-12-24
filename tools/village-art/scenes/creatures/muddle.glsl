// The Brain Fog: the storm itself, with three eyes and a crown. Freed, it is only a big soft cloud. Grows lightning, then a rainbow.
vec3 tint(int i) { return srgb(i == 0 ? 0xB59BFF : i == 1 ? 0x8566E8 : i == 2 ? 0xE6DAFF : 0xE6DAFF); }
vec4 face() { return vec4(0, .52, 1.25, .40); }
float cloud(vec3 p) {
  float b = egg(p - vec3(0, .62, 0), vec3(.66, .46, .46)); vec3 s = mirror(p);
  b = smin(b, ball(s - vec3(.60, .46, 0), .33), .10); b = smin(b, ball(p - vec3(-.36, .98, -.04), .34), .10); b = smin(b, ball(p - vec3(.34, 1.02, -.04), .36), .10); b = smin(b, ball(s - vec3(.32, .26, .16), .26), .08); return smin(b, ball(s - vec3(.70, .76, -.14), .22), .08);
}
void body(vec3 p) {
  add(cloud(p), SKIN); eyes(p - vec3(0, .78, .47), .27, .128); eye(p - vec3(0, 1.02, .40), .098, 0.);
  crown(p - vec3(0, LOOK == 3 ? 1.30 : 1.28, -.02), LOOK == 1 ? .27 : .33, LOOK == 1 ? .28 : .34);
  if (LOOK >= 2) { vec3 q = mirror(p); add(star(rz(q - vec3(.86, .22, .20), .3), .12, .03), SUNNY); add(star(rz(q - vec3(.86, 1.16, .0), -.3), .09, .025), SUNNY); }
  if (LOOK == 3) { vec3 r = p - vec3(0, .52, -.42); float a = max(abs(length(r.xy) - .90) - .13, abs(r.z) - .03); add(max(a, -r.y), STRIPE); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN) { c = mix(c, tint(1), .55 * smoothstep(.55, .05, p.y)); c = mix(c, tint(2), .5 * smoothstep(.95, 1.35, p.y)); }
  if (m == STRIPE) { float k = (length(p.xy - vec2(0, .52)) - .77) / .26 * 5.; return k < 1. ? srgb(0xB06BF7) : k < 2. ? srgb(0x4C9BFF) : k < 3. ? srgb(0x55DDAE) : k < 4. ? srgb(0xFFD84D) : srgb(0xFF5D73); }
  return c;
}
