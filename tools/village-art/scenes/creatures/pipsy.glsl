// Pipsy: a turtle with a dice for a shell, always counting. Grows a second dice, then a third with a star.
vec3 tint(int i) { return srgb(i == 0 ? 0x8EDB6A : i == 1 ? 0xFF6B7D : i == 2 ? 0x55B04A : 0xD9F5C4); }
vec4 face() { return vec4(0, .34, .92, .27); }
void body(vec3 p) {
  vec3 s = mirror(p); vec3 d = ry(p - vec3(0, .68, -.16), .52); add(box(d, vec3(.42, .36, .42), .12), SKIN2);
  if (LOOK >= 2) add(box(ry(p - vec3(-.04, 1.20, -.16), -.35), vec3(.24, .19, .24), .08), SUNNY);
  if (LOOK == 3) { add(box(ry(p - vec3(.03, 1.50, -.16), .5), vec3(.15, .13, .15), .05), SKY); add(star(p - vec3(.03, 1.74, -.12), .12, .03), GOLD); }
  add(cyl(p - vec3(0, .27, -.14), .06, .56, .05), PAPER); add(egg(p - vec3(0, .46, .40), vec3(.40, .36, .33)), SKIN);
  eyes(p - vec3(0, .56, .68), .17, .108); feet(p, .42, .30, .17, SKIN); feet(p, .42, -.36, .16, SKIN); add(egg(rx(p - vec3(0, .20, -.70), .4), vec3(.08, .08, .16)), SKIN3);
}
float pips(vec2 q, int n) { float d = 9.; if (n % 2 == 1) d = length(q); if (n > 1) d = min(d, min(length(q - .5), length(q + .5))); if (n > 3) d = min(d, min(length(q - vec2(.5, -.5)), length(q - vec2(-.5, .5)))); return d; }
vec3 dots(vec3 q, vec3 c, vec3 b) { vec3 a = abs(q / b); float d = a.x > a.y && a.x > a.z ? pips(q.zy / b.zy, q.x > 0. ? 4 : 2) : a.y > a.z ? pips(q.xz / b.xz, 5) : pips(q.xy / b.xy, 3); return mix(c, vec3(1), soft(d - .17, .03)); }
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN2) return dots(ry(p - vec3(0, .68, -.16), .52), c, vec3(.42, .36, .42)); if (m == SUNNY) return dots(ry(p - vec3(-.04, 1.20, -.16), -.35), c, vec3(.24, .19, .24)); if (m == SKY) return dots(ry(p - vec3(.03, 1.50, -.16), .5), c, vec3(.15, .13, .15)); return c;
}
