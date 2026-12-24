// Tingi: a tiny corner shop that sells everything one piece at a time. Grows a row of jars, then a sign and a pile of coins.
vec3 tint(int i) { return srgb(i == 0 ? 0x6FD6B0 : i == 1 ? 0x2F8F72 : i == 2 ? 0xFF7A6B : 0xD6F7EA); }
vec4 face() { return vec4(0, .47, 1., .31); }
void body(vec3 p) {
  vec3 s = mirror(p); add(box(p - vec3(0, .58, 0), vec3(.52, .46, .42), .12), SKIN); feet(p, .26, .16, .16, SKIN2); add(egg(rz(s - vec3(.60, .46, .12), .5), vec3(.085, .17, .09)), SKIN2);
  vec3 a = rx(p - vec3(0, 1.17, .14), .42); add(box(a, vec3(.66, .04, .40), .03), STRIPE); vec3 k = p - vec3(clamp(floor(p.x / .22 + .5), -2., 2.) * .22 , .985, .50); add(max(cyl(k.xzy, .03, .105, .02), k.y - .03), STRIPE);
  eyes(p - vec3(0, .68, .41), .20, .112); add(ringZ(p - vec3(.20, .68, .46), .155, .020), GOLD);
  if (LOOK >= 2) { add(box(p - vec3(0, .15, .48), vec3(.50, .03, .11), .02), WOOD); for (int i = 0; i < 4; i++) { vec3 j = p - vec3(-.36 + .24 * float(i), .25, .49); add(cyl(j, .070, .075, .03), i == 0 ? CORAL : i == 1 ? SUNNY : i == 2 ? SKY : GRAPE); add(cyl(j - vec3(0, .085, 0), .018, .068, .01), GOLD); } }
  if (LOOK == 3) { add(box(p - vec3(0, 1.46, -.10), vec3(.36, .14, .04), .04), PAPER); add(star(p - vec3(0, 1.46, -.05), .13, .03), GOLD); for (int i = 0; i < 5; i++) add(cyl(p - vec3(.80 + .015 * float(i % 2), .04 + .065 * float(i), .22), .028, .13, .012), GOLD); for (int i = 0; i < 3; i++) add(cyl(p - vec3(-.80, .04 + .065 * float(i), .26), .028, .13, .012), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) { return m == STRIPE ? (fract(p.x / .44 + .25) < .5 ? srgb(0xFF6B6B) : srgb(0xFFF8E6)) : c; }
