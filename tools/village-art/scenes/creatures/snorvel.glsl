// Snorvel: a mountain of snow with a cold nose and a warm heart. Grows a scarf, then shoulders of ice.
vec3 tint(int i) { return srgb(i == 0 ? 0xBFD9FF : i == 1 ? 0xF4F8FF : i == 2 ? 0x7FA6E8 : 0xE3EDFF); }
vec4 face() { return vec4(0, .68, .95, .28); }
void body(vec3 p) {
  vec3 s = mirror(p); float b = wool(p - vec3(0, .76, -.04), vec3(.66, .70, .52), 12., .075); b = smin(b, wool(rz(s - vec3(.70, .56, .10), .35), vec3(.16, .34, .18), 12., .05), .08); add(b, SKIN2);
  add(egg(p - vec3(0, .84, .24), vec3(.40, .34, .29)), SKIN); feet(p, .28, .24, .19, SKIN3);
  eyes(p - vec3(0, .92, .48), .18, .105); add(egg(p - vec3(0, .78, .54), vec3(.085, .062, .06)), SKY);
  float L = LOOK == 1 ? .30 : .44; vec3 h = rz(s - vec3(.38, 1.28, -.02), -.55); h.x += .5 * h.y * h.y; add(cone(h, L, .12, .02, .02), CREAM);
  if (LOOK == 3) { add(tor(h - vec3(0, .10, 0), .108, .024), GOLD); add(tor(h - vec3(0, .22, 0), .080, .020), GOLD); add(gem(rz(s - vec3(.62, 1.06, .0), -.45), .10, .30), CRYSTAL); add(gem(rz(s - vec3(.78, .92, .06), -.95), .085, .24), CRYSTAL); add(gem(rz(s - vec3(.48, 1.14, .16), -.2), .07, .20), SKY); }
  if (LOOK >= 2) scarf(p - vec3(0, .44, .04), .50, .09, CORAL);
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) { return m == CORAL && fract(atan(p.x, p.z) * 2.5) < .28 && p.y > .34 ? srgb(0xFFF8E6) : c; }
