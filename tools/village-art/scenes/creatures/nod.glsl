// Nod: a sleepy bean who thinks best with eyes closed. Grows a star pillow, then a blanket of night sky.
vec3 tint(int i) { return srgb(i == 0 ? 0xFFB870 : i == 1 ? 0xE98B3C : i == 2 ? 0x4F7BEA : 0xFFDDB3); }
vec4 face() { return vec4(0, .58, .85, .32); }
void body(vec3 p) {
  vec3 s = mirror(p); float b = smin(egg(p - vec3(0, .46, 0), vec3(.58, .46, .50)), egg(p - vec3(0, .88, 0), vec3(.50, .42, .44)), .25);
  b = smin(b, egg(rz(s - vec3(.58, .46, .20), .5), vec3(.09, .17, .10)), .08); add(b, SKIN);
  feet(p, .25, .30, .16, SKIN2); sleepy(p - vec3(0, .82, .43), .20, .095);
  vec3 h = p - vec3(0, 1.08, -.02); vec3 k = h; k.x -= .50 * pow(max(k.y, 0.), 1.4); add(cone(k, .54, .42, .07, .05), SKIN3); add(tor(h - vec3(0, .02, 0), .40, .075), PAPER); add(ball(h - vec3(.27, .56, 0), .10), PAPER);
  if (LOOK >= 2) { vec3 q = rz(p - vec3(-.44, .30, .52), .25); add(star2(q.xy, .22, .5) > 1e3 ? 1. : smax(star2(q.xy, .24, .5), abs(q.z) - .06, .07) - .035, SUNNY); }
  if (LOOK == 3) { add(max(egg(p - vec3(0, .40, -.20), vec3(.82, .66, .42)), -p.y), SKIN3); vec3 m = h - vec3(.0, .26, .30); add(max(egg(m, vec3(.13, .13, .04)), -ball(m - vec3(.07, .05, .02), .105)), GLOW); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN) c = mix(c, tint(3), .85 * soft(length((p.xy - vec2(0, .28)) * vec2(1., 1.25)) - .27, .05) * step(0., n.z));
  if (m == SKIN3) { vec2 g = fract(vec2(p.x * 3.6 + .5, p.y * 3.6)) - .5; c = mix(c, srgb(0xFFF0A8), soft(length(g) - .11, .03)); }
  return c;
}
