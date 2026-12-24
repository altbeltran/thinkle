// Tally: a cheerful counting block. Grows a row of beads, then a second block on top.
vec3 tint(int i) { return srgb(i == 0 ? 0xFFD04F : i == 1 ? 0xF29E2E : i == 2 ? 0xA8621B : 0xFFE9A8); }
vec4 face() { return vec4(0, .68, 1., .30); }
void body(vec3 p) {
  vec3 s = mirror(p); add(box(p - vec3(0, .66, 0), vec3(.50, .46, .42), .13), SKIN);
  feet(p, .24, .14, .16, SKIN2); add(egg(rz(s - vec3(.58, .58, .10), .45), vec3(.09, .17, .09)), SKIN2);
  eyes(p - vec3(0, .86, .41), .20, .118);
  vec3 t = p - vec3(0, LOOK == 3 ? 1.50 : 1.12, 0);
  if (LOOK == 3) { vec3 k = ry(p - vec3(0, 1.33, 0), .35); add(box(k, vec3(.24, .21, .22), .07), CORAL); add(star(k - vec3(0, 0, .22), .13, .03), SUNNY); }
  if (LOOK != 2) { add(cap(t, vec3(0), vec3(.05, .20, 0), .026), SKIN3); add(ball(t - vec3(.05, .25, 0), .075), LOOK == 3 ? GLOW : CORAL); }
  else { vec3 q = mirror(t); add(cap(q, vec3(.12, 0, 0), vec3(.22, .20, 0), .026), SKIN3); add(ball(q - vec3(.24, .24, 0), .075), CORAL); }
  if (LOOK >= 2) { add(cap(p, vec3(-.50, .34, .47), vec3(.50, .34, .47), .018), SKIN3); for (int i = 0; i < 5; i++) add(egg(p - vec3(-.36 + .18 * float(i), .34, .47), vec3(.072, .088, .072)), i == 0 ? CORAL : i == 1 ? SKY : i == 2 ? MINT : i == 3 ? GRAPE : RED); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN && LOOK == 1 && n.z > .5) { float d = 9.; for (int i = 0; i < 4; i++) d = min(d, max(abs(p.x + .15 - .10 * float(i)) - .018, abs(p.y - .36) - .085)); vec2 q = p.xy - vec2(0, .36); d = min(d, max(abs(q.y - q.x * .35) - .018, abs(q.x) - .22)); c = mix(c, tint(2), .8 * soft(d, .008)); }
  return c;
}
