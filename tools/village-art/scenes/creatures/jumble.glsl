// Count Jumble: a very important count of numbers, with a crown, a monocle and a bow tie. Grows a mustache, then a grand cape.
vec3 tint(int i) { return srgb(i == 0 ? 0xA78DFF : i == 1 ? 0x5B3FC4 : i == 2 ? 0xFF5D73 : 0xD6C9FF); }
vec4 face() { return vec4(0, .60, LOOK == 1 ? .95 : 0., .32); }
void body(vec3 p) {
  vec3 s = mirror(p); add(egg(p - vec3(0, .66, 0), vec3(.52, .62, .46)), SKIN);
  float w = LOOK == 3 ? 1.16 : 1.; add(max(egg(p - vec3(0, .52, -.26), vec3(.70 * w, .66, .34)), -p.y), SKIN2); add(max(egg(rz(s - vec3(.50, .92, -.16), -.55), vec3(.19, .34, .07)), -(p.y - .5)), SKIN2);
  add(egg(rz(s - vec3(.54, .50, .14), .5), vec3(.08, .17, .08)), SKIN); feet(p, .22, .20, .15, SKIN2);
  eyes(p - vec3(0, .82, .42), .20, .115); add(ringZ(p - vec3(.20, .82, .47), .165, .020), GOLD); add(cap(p, vec3(.35, .76, .42), vec3(.47, .44, .36), .010), GOLD);
  bow(p - vec3(0, .36, .46), 1.15, SKIN3);
  if (LOOK >= 2) { vec3 q = s - vec3(0, .62, .47); add(smin(egg(rz(q - vec3(.09, .0, 0), .25), vec3(.12, .055, .05)), ball(q - vec3(.23, .055, -.02), .035), .06), DARKWOOD); }
  crown(p - vec3(0, 1.17, 0), LOOK == 3 ? .36 : .28, LOOK == 3 ? .38 : .28);
  if (LOOK == 3) { vec3 e = s - vec3(.50, .80, .10); add(egg(e, vec3(.13, .07, .13)), GOLD); for (int i = 0; i < 3; i++) add(cap(e, vec3(-.06 + .06 * float(i), 0, .08), vec3(-.06 + .06 * float(i), -.13, .10), .020), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) { if (m == SKIN2 && LOOK == 3 && p.y < .16 && p.z < .1) return srgb(0xFFC21F); return c; }
