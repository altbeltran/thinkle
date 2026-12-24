// Kapitan Gulo: captain of every muddle at the market, in a wide woven hat. Grows a neckerchief, then a golden hat and a cape.
vec3 tint(int i) { return srgb(i == 0 ? 0xFFA071 : i == 1 ? 0xD9653A : i == 2 ? 0xE0AE5A : 0xFFD9C2); }
vec4 face() { return vec4(0, .50, LOOK == 1 ? 1. : 1., .33); }
void body(vec3 p) {
  vec3 s = mirror(p); add(smin(egg(p - vec3(0, .62, 0), vec3(.54, .56, .47)), egg(p - vec3(0, .26, 0), vec3(.60, .26, .50)), .15), SKIN);
  feet(p, .25, .24, .17, SKIN2); add(egg(rz(s - vec3(.60, .46, .16), .6), vec3(.09, .18, .09)), SKIN); eyes(p - vec3(0, .74, .42), .20, .115);
  vec3 q = s - vec3(0, .565, .47); add(smin(egg(rz(q - vec3(.08, 0, 0), .15), vec3(.11, .045, .045)), ball(q - vec3(.20, .045, -.02), .032), .05), DARKWOOD);
  vec3 h = p - vec3(0, 1.0, 0); add(max(cone(h, .46, .82, .05, .04), -cone(h + vec3(0, .06, 0), .44, .78, .03, .02)), LOOK == 3 ? GOLD : SKIN3); add(ball(h - vec3(0, .46, 0), .075), LOOK == 3 ? CORAL : GOLD);
  if (LOOK >= 2) { add(tor((p - vec3(0, .30, .02)) * vec3(1, .8, 1), .47, .07), RED); add(cone((p - vec3(0, .30, .52)) * vec3(1, -1, 1), .22, .13, .02, .02), RED); }
  if (LOOK == 3) { add(max(egg(p - vec3(0, .42, -.22), vec3(.84, .64, .42)), -p.y), PURPLE); add(star(p - vec3(0, .28, .56), .09, .025), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) {
  if (m == SKIN) c = mix(c, tint(3), .8 * soft(length((p.xy - vec2(0, .24)) * vec2(1., 1.3)) - .28, .05) * step(0., n.z));
  if (p.y > .96 && (m == SKIN3 || m == GOLD)) c *= .84 + .22 * smoothstep(-.3, .3, sin(length(p.xz) * 46.)) - .10 * smoothstep(.8, 1., sin(atan(p.z, p.x) * 18.));
  return c;
}
