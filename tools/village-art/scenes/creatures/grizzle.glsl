// Grizzle: a woolly peach cloud with curly horns. Grows golden bands, then a rainbow scarf.
vec3 tint(int i) { return srgb(i == 0 ? 0xFFE3D2 : i == 1 ? 0xFFB4A2 : i == 2 ? 0xE98A78 : 0xFFE3D2); }
vec4 face() { return vec4(0, .52, .95, .30); }
void body(vec3 p) {
  vec3 s = mirror(p); add(wool(p - vec3(0, .72, -.06), vec3(.68, .60, .52), 11., .10), SKIN2);
  add(egg(p - vec3(0, .62, .24), vec3(.44, .40, .30)), SKIN);
  add(wool(p - vec3(0, 1.20, .10), vec3(.34, .20, .28), 13., .08), SKIN2);
  float R = LOOK == 1 ? .15 : .19; vec3 h = s - vec3(.50 + R, 1.04, .12); add(max(ringZ(h, R, .08), -max(h.x + .01, h.y + .02)), CREAM); add(egg(h - vec3(-.02, -R, 0), vec3(.10, .072, .072)), CREAM);
  if (LOOK >= 2) { add(tor(h - vec3(R, 0, 0), .078, .024), GOLD); add(tor((h - vec3(0, R, 0)).yxz, .078, .024), GOLD); }
  feet(p, .28, .22, .17, SKIN3); eyes(p - vec3(0, .72, .50), .19, .108);
  add(egg(p - vec3(0, .60, .55), vec3(.055, .038, .035)), SKIN3);
  if (LOOK == 3) scarf(p - vec3(0, .27, .02), .50, .095, STRIPE);
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == CREAM) return c * (.80 + .20 * smoothstep(-.4, .4, sin(atan(p.y - 1.04, abs(p.x) - .67) * 14.)));
  if (m == STRIPE) { float k = floor(mod(atan(p.x, p.z + .02) * 3.2 + 20., 5.)); return k < 1. ? srgb(0xFF5D73) : k < 2. ? srgb(0xFFA95E) : k < 3. ? srgb(0xFFD84D) : k < 4. ? srgb(0x55DDAE) : srgb(0x4C9BFF); }
  return c;
}
