// Beep: a round little jeepney with fiesta flags. Grows chrome and mirrors, then a roof full of luggage.
vec3 tint(int i) { return srgb(i == 0 ? 0xFF7A6B : i == 1 ? 0x3FA7F5 : i == 2 ? 0xFFD84D : 0xFFE9A8); }
vec4 face() { return vec4(0, .40, 1., .40); }
void body(vec3 p) {
  vec3 s = mirror(p); add(box(p - vec3(0, .48, .02), vec3(.62, .27, .48), .14), SKIN); add(box(p - vec3(0, .92, -.10), vec3(.54, .30, .38), .12), SKIN);
  add(box(p - vec3(0, .92, .27), vec3(.44, .20, .03), .04), CRYSTAL); add(box(p - vec3(0, 1.22, -.08), vec3(.60, .045, .46), .04), SKIN2);
  vec3 w = s - vec3(.46, .17, .38); add(cyl(rz(w, 1.5708), .10, .17, .05), BLACK); add(cyl(rz(w, 1.5708), .115, .08, .02), GOLD); vec3 w2 = s - vec3(.46, .17, -.34); add(cyl(rz(w2, 1.5708), .10, .17, .05), BLACK);
  eyes(p - vec3(0, .60, .50), .30, .125);
  for (int i = 0; i < 5; i++) { float x = -.44 + .22 * float(i); vec3 f = p - vec3(x, 1.16 - .05 * cos(x * 3.), .42); add(max(max(abs(f.x) * .86 + (-f.y) * .5 - .075, f.y), abs(f.z) - .012), i == 0 ? SUNNY : i == 1 ? SKY : i == 2 ? CORAL : i == 3 ? MINT : GRAPE); }
  if (LOOK >= 2) { add(cap(p, vec3(-.52, .21, .52), vec3(.52, .21, .52), .045), GOLD); add(cap(s, vec3(.55, .84, .22), vec3(.74, .92, .28), .018), GOLD); add(egg(s - vec3(.77, .94, .28), vec3(.07, .09, .035)), GOLD); add(star(p - vec3(0, .80, .50), .11, .03), GOLD); }
  if (LOOK == 3) { add(box(p - vec3(-.26, 1.38, -.08), vec3(.20, .12, .22), .04), WOOD); add(box(ry(p - vec3(.22, 1.36, -.06), .2), vec3(.20, .10, .20), .04), CORAL); add(box(p - vec3(-.02, 1.55, -.10), vec3(.18, .07, .16), .04), SUNNY); add(ball(p - vec3(.30, 1.53, -.05), .09), LIME); add(cap(p, vec3(-.27, 1.28, .15), vec3(-.27, 1.51, .15), .014), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN && abs(p.y - .76) < .035) return tint(2); if (m == SKIN && LOOK >= 2 && abs(p.y - 1.05) < .03) return tint(1);
  return c;
}
