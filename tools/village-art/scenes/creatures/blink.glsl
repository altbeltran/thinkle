// Blink: a firefly that notices everything. Grows a second pair of wings, then a halo of light.
vec3 tint(int i) { return srgb(i == 0 ? 0x8FA8FF : i == 1 ? 0xE6F6FF : i == 2 ? 0x4A5FC4 : 0xC4D0FF); }
vec4 face() { return vec4(0, .80, .90, .28); }
void body(vec3 p) {
  vec3 s = mirror(p); add(egg(p - vec3(0, 1.0, .04), vec3(.44, .40, .40)), SKIN); add(egg(p - vec3(0, .44, -.02), vec3(.30, .36, .30)), GLOW); add(egg(p - vec3(0, .62, -.01), vec3(.32, .20, .31)), SKIN3);
  add(tor(p - vec3(0, .40, -.02), .285, .026), SKIN3);
  vec3 u = rz(s - vec3(.24, .78, -.20), -1.05); add(egg(u - vec3(0, .32, 0), vec3(.19, .38, .04)), SKIN2); if (LOOK >= 2) { vec3 l = rz(s - vec3(.22, .62, -.22), -1.85); add(egg(l - vec3(0, .24, 0), vec3(.14, .29, .04)), SKIN2); }
  add(cap(s, vec3(.14, 1.34, .02), vec3(.22, 1.54, .04), .022), SKIN3); add(ball(s - vec3(.23, 1.58, .04), .06), GLOW);
  eyes(p - vec3(0, 1.02, .36), .20, .145); feet(p - vec3(0, .0, 0), .13, .10, .085, SKIN3);
  if (LOOK == 3) { add(tor(rx(p - vec3(0, 1.52, -.04), .28), .40, .030), GLOW); vec3 q = polar(rx(p - vec3(0, 1.52, -.04), .28), 6.); add(star(rx(ry(q - vec3(.40, 0, 0), 0.), -.28), .085, .02), GOLD); }
}
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) { if (m == SKIN2) c = mix(c, srgb(0xA9D8FF), .6 * smoothstep(.45, .75, sin(length(p.xy - vec2(sign(p.x) * .24, .78)) * 34.))); return m == GLOW ? srgb(0xFFE98A) : c; }
