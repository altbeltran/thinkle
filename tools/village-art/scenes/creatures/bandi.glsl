// Bandi: a dancing moth with wings like fiesta banners. Grows maracas, then a great feather fan.
vec3 tint(int i) { return srgb(i == 0 ? 0xFFC24B : i == 1 ? 0xFF6B6B : i == 2 ? 0x8A4B1C : 0xFFF0C9); }
vec4 face() { return vec4(0, .72, .85, .25); }
void body(vec3 p) {
  vec3 s = mirror(p); add(egg(p - vec3(0, .68, 0), vec3(.36, .52, .33)), SKIN);
  if (LOOK == 3) { vec3 f = polar(ry((p - vec3(0, .82, -.26)).xzy, .0), 15.); float keep = p.y - .62; add(max(egg(f - vec3(.62, 0, 0), vec3(.26, .05, .105)), -keep), MINT); add(max(egg(f - vec3(.80, .03, 0), vec3(.075, .04, .06)), -keep), GOLD); }
  float g = LOOK == 1 ? .92 : 1.; vec3 u = rz(s - vec3(.22, .86, -.12), -.30) / g; float w = max(max(-(u.x), u.y - .32 + u.x * .10), abs(u.z) - .04); w = max(w, dot(u.xy, normalize(vec2(.62, -.80))) - .33); w = smax(w, u.x - .66, .06); add(w * g * .9, SKIN2);
  add(cap(s, vec3(.10, 1.14, 0), vec3(.20, 1.34, .02), .024), SKIN3); add(max(ringZ(s - vec3(.28, 1.36, .02), .08, .024), -(s.y - 1.33)) * 1., SKIN3); add(ball(s - vec3(.35, 1.32, .02), .04), CORAL);
  eyes(p - vec3(0, .86, .28), .16, .100); feet(p - vec3(0, .10, 0), .14, .12, .11, SKIN3);
  if (LOOK >= 2) { vec3 k = rz(s - vec3(.44, .36, .30), -.5); add(cap(k, vec3(0, -.02, 0), vec3(0, .18, 0), .028), WOOD); add(egg(k - vec3(0, .27, 0), vec3(.105, .13, .105)), CORAL); add(tor(k - vec3(0, .27, 0), .098, .018), SUNNY); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN) c = mix(c, tint(2), .75 * smoothstep(.1, .4, sin(p.y * 38. + .6)) * step(p.y, .56));
  if (m == SKIN2) { float k = floor(mod((abs(p.x) * .8 + p.y * .5) * 11., 4.)); return k < 1. ? srgb(0xFF6B6B) : k < 2. ? srgb(0xFFF3D6) : k < 3. ? srgb(0x3FA7F5) : srgb(0xFFD84D); }
  if (m == MINT) return mod(floor(atan(p.y - .82, p.x) / .4189 + .5), 2.) < .5 ? srgb(0xFF7AAE) : srgb(0x55DDAE);
  return c;
}
