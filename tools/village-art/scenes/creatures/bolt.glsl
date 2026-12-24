// Bolt: the fastest helper in the fog. Lime green, with two lightning bolts for ears. Grows goggles, then a racing cape.
vec3 tint(int i) { return srgb(i == 0 ? 0xA9E34B : i == 1 ? 0xFFB01F : i == 2 ? 0x7A52F0 : 0xE9FBC4); }
vec4 face() { return vec4(0, .50, 1., .31); }
// A lightning bolt standing on its point, s tall, t thick.
float zig(vec3 p, float s, float t) {
  vec2 q = p.xy / s; vec2 a = q - vec2(.03, .70), b = q - vec2(-.03, .30); a.x -= a.y * .45; b.x -= b.y * .45;
  float u = max(abs(a.x) - .13, abs(a.y) - .30), v = max(abs(b.x - .06 * (b.y + .3)) - .05 - .13 * (b.y + .30), abs(b.y) - .30);
  return smax(min(u, v) * s * .75, abs(p.z) - t, .03);
}
void body(vec3 p) {
  vec3 s = mirror(p); add(egg(p - vec3(0, .60, 0), vec3(.50, .48, .45)), SKIN);
  add(zig(rz(s - vec3(.20, .94, -.02), -.22), .66, .05), SKIN2);
  feet(p, .23, .20, .17, SKIN3); add(egg(rz(s - vec3(.52, .48, .16), .9), vec3(.08, .16, .08)), SKIN); eyes(p - vec3(0, .70, .41), .20, .118);
  if (LOOK >= 2) { vec3 g = rx(p - vec3(0, .98, .30), -.45); add(tor(rx(p - vec3(0, .90, 0), -.12), .385, .035), DARKWOOD); vec3 k = mirror(g) - vec3(.15, 0, .02); add(ringZ(k, .115, .035), GOLD); add(egg(k, vec3(.105, .105, .04)), CRYSTAL); }
  if (LOOK == 3) { vec3 k = p - vec3(0, .44, -.22); k.z += .12 * k.y; add(max(egg(k, vec3(.70, .56, .22)), -(p.y - .06)), CORAL); add(tor(p - vec3(0, .30, .0), .41, .045), CORAL); add(zig(p - vec3(0, .10, .46), .34, .03), SUNNY); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN) c = mix(c, tint(3), .85 * soft(length((p.xy - vec2(0, .26)) * vec2(1., 1.2)) - .23, .04) * step(0., n.z));
  return m == SKIN3 && p.y < .035 ? vec3(1) : c;
}
