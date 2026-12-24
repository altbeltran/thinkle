// Jig: a puzzle piece that always finds where things fit. Grows a second piece, then a third and a star.
vec3 tint(int i) { return srgb(i == 0 ? 0x6C8CFF : i == 1 ? 0xFFB13D : i == 2 ? 0x3F5BD0 : 0xD0DAFF); }
vec4 face() { return vec4(0, .52, 1., .30); }
float piece(vec3 p, float s) {
  vec2 q = p.xy / s; vec2 a = abs(q) - .42; float d = length(max(a, 0.)) + min(max(a.x, a.y), 0.) - .05;
  d = min(d, length(q - vec2(0, .56)) - .155); d = min(d, length(q - vec2(.56, 0)) - .155); d = smax(d, -(length(q - vec2(-.38, .0)) - .15), .03); return smax(d * s, abs(p.z) - .22 * s, .07 * s);
}
void body(vec3 p) {
  vec3 s = mirror(p); add(piece(p - vec3(0, .62, 0), 1.), SKIN); feet(p, .23, .12, .15, SKIN3); eyes(p - vec3(0, .72, .20), .20, .118); add(egg(rz(p - vec3(-.54, .40, .10), -.6), vec3(.075, .16, .075)), SKIN3); add(egg(rz(p - vec3(.56, .34, .10), .6), vec3(.075, .16, .075)), SKIN3);
  if (LOOK >= 2) add(piece(rz(p - vec3(-.10, 1.34, -.04), .22), .52), SKIN2);
  if (LOOK == 3) { add(piece(rz(p - vec3(.36, 1.42, -.10), -.35), .42), MINT); add(star(p - vec3(-.02, 1.80, -.02), .13, .03), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) { return c; }
