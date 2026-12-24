// Smudge: a soft drop of pink paint with a sprout. Grows spots of every color, then a flower.
vec3 tint(int i) { return srgb(i == 0 ? 0xFF9EB5 : i == 1 ? 0xFFD84D : i == 2 ? 0x6CC9F5 : 0xFFD3DE); }
vec4 face() { return vec4(0, .54, 1., .33); }
void body(vec3 p) {
  vec3 s = mirror(p);
  float b = smin(egg(p - vec3(0, .62, 0), vec3(.58, .58, .50)), egg(p - vec3(0, .18, .02), vec3(.74, .20, .60)), .24);
  b = smin(b, egg(rz(s - vec3(.64, .46, .18), .5), vec3(.11, .19, .11)), .12); add(smax(b, -p.y, .04), SKIN);
  add(egg(p - vec3(-.80, .07, .32), vec3(.12, .08, .10)), SKIN); add(egg(p - vec3(.84, .05, .20), vec3(.08, .06, .07)), SKIN);
  eyes(p - vec3(0, .74, .46), .21, .118);
  vec3 t = p - vec3(0, 1.16, 0); add(cap(t, vec3(0), vec3(.02, .20, 0), .026), LEAF);
  if (LOOK < 3) { leaf(t - vec3(.02, .16, 0), -1.0, .28, LIME); leaf(t - vec3(.02, .14, 0), .95, .24, LEAF); }
  if (LOOK == 2) add(egg(t - vec3(.02, .28, 0), vec3(.07, .09, .07)), CORAL);
  if (LOOK == 3) {
    leaf(t - vec3(.02, .08, 0), -1.25, .26, LEAF); leaf(t - vec3(.02, .08, 0), 1.25, .26, LIME);
    vec3 f = rx(t - vec3(.02, .30, .04), 1.1); vec3 q = polar(f, 6.); add(egg(q - vec3(.15, 0, 0), vec3(.115, .045, .085)), PURPLE); add(ball(f, .085), SUNNY);
    flower(p - vec3(-.62, .05, .52), .95, SUNNY); flower(p - vec3(.64, .05, .50), .85, CORAL);
  }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m != SKIN || LOOK < 2) return c;
  c = mix(c, tint(1), soft(length(p - vec3(-.46, .98, .20)) - .13, .012)); c = mix(c, tint(2), soft(length(p - vec3(.50, .92, .18)) - .12, .012));
  c = mix(c, srgb(0x8EDB4F), soft(length(p - vec3(-.52, .22, .50)) - .13, .012)); c = mix(c, srgb(0xB794FF), soft(length(p - vec3(.50, .24, .50)) - .15, .012));
  return LOOK == 3 ? mix(c, srgb(0xFFA95E), soft(length(p - vec3(.10, .16, .62)) - .10, .012)) : c;
}
