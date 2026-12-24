// The park: an open island with nine stone circles for decorations, joined by a path. Keep SPOTS in step with map.ts.
const vec2 HALF = vec2(3.72, 2.90);
float spots(vec2 q) { q.x = abs(q.x); float d = length(q); d = min(d, length(q - vec2(0, -1.87))); d = min(d, length(q - vec2(1.63, -1.59))); d = min(d, length(q - vec2(2.70, 0))); d = min(d, length(q - vec2(1.63, 1.42))); return min(d, length(q - vec2(0, 1.81))); }
float edgeR(float a) { return 1. + .03 * sin(a * 3. + 2.6) + .03 * sin(a * 5. + .4) + .018 * sin(a * 9. + 1.); }
float ring(vec2 q) { float r = length(q / vec2(1.72, .98)); return abs(r - 1.) * mix(.98, 1.72, clamp(abs(q.x) / 1.72, 0., 1.)) * .8; }
void scene(vec3 p) {
  float a = atan(p.z / HALF.y, p.x / HALF.x); float r = length(p.xz / HALF) / edgeR(a); float dep = clamp(-p.y / 2.2, 0., 1.);
  float prof = 1. - .06 * smoothstep(.03, .10, dep) - .52 * dep - .42 * pow(dep, 5.);
  float chunk = (.045 * sin(a * 12. + 2. * sin(dep * 5.)) + .05 * sin(a * 7. + 3.)) * smoothstep(.05, .35, dep) * (1. - dep * .6);
  add(max(smax((r - prof - chunk) * HALF.y * .72, p.y, .10), -p.y - 2.15) * .6, GRASS);
  if (p.y > -.1) {
    vec2 q = p.xz; float s = spots(q); add(max(s - .40, abs(p.y - .015) - .02) * .8 - .012, STONE); add(max(s - .33, abs(p.y - .03) - .02) * .8 - .008, PATHM);
    tree(p - vec3(-3.05, 0, -.62), 1.1, PINK); tree(p - vec3(-2.48, 0, -1.42), 1.05, LEAF); pine(p - vec3(-.98, 0, -2.36), .9); tree(p - vec3(.92, 0, -2.40), .95, PINK);
    tree(p - vec3(3.08, 0, -.60), 1.1, LEAF); tree(p - vec3(2.52, 0, -1.40), 1.05, LIME);
    bush(p - vec3(-3.22, 0, .72), 1., LIME); bush(p - vec3(3.24, 0, .70), 1., LEAF); bush(p - vec3(-.80, 0, 2.36), .85, LEAF); bush(p - vec3(.82, 0, 2.38), .85, LIME); bush(p - vec3(2.62, 0, 1.52), .8, LEAF); bush(p - vec3(-2.64, 0, 1.52), .8, LIME);
    flower(p - vec3(-2.36, 0, 1.92), 1., SUNNY); flower(p - vec3(-2.12, 0, 2.02), .9, CORAL); flower(p - vec3(2.34, 0, 1.94), 1., PINK); flower(p - vec3(2.10, 0, 2.06), .85, WHITE); flower(p - vec3(-3.34, 0, .24), .9, SKY); flower(p - vec3(3.34, 0, .22), .9, GRAPE);
  }
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m); float a = atan(p.z / HALF.y, p.x / HALF.x);
  if (m == PINK && p.y > .3) c = srgb(0xFF9CC2);
  if (m == PATHM) c *= .95 + .08 * noise(p.xz * 9.);
  if (m == GRASS) {
    float lip = -.17 - .07 * abs(sin(a * 17.)) - .04 * sin(a * 7.);
    if (p.y < lip) { float band = p.y * 3.2 + .35 * sin(a * 5.) + .5 * noise(vec2(a * 6., p.y * 3.)); c = mix(srgb(0xC69BD0), srgb(0x8E74B8), smoothstep(-.3, -2., p.y)); c = mix(c, srgb(0xE9BFD0), smoothstep(.62, .78, fract(band)) * .55); c *= .92 + .14 * noise(vec2(a * 14., p.y * 9.)); }
    else {
      float f = fbm(p.xz * 1.3 + 4.); c = mix(srgb(0x74CB58), srgb(0xA6E474), smoothstep(.3, .75, f)); c *= .97 + .05 * noise(p.xz * 22.);
      if (n.y > .7) {
        float d = ring(p.xz) + (noise(p.xz * 7.) - .5) * .08; c = mix(c, srgb(0xD9B878), smoothstep(.20, .17, d)); c = mix(c, srgb(0xF5DEAE), smoothstep(.165, .13, d));
        float dot2 = hash(floor(p.xz * 5.)); vec2 l = fract(p.xz * 5.) - .5 - (vec2(hash(floor(p.xz * 5.) + 3.), hash(floor(p.xz * 5.) + 9.)) - .5) * .6;
        if (dot2 > .84 && d > .3) c = mix(c, dot2 > .94 ? srgb(0xFFF3F8) : srgb(0xFFE88A), smoothstep(.11, .08, length(l)));
      } else c = mix(c, srgb(0x5DB548), .35);
    }
  }
  return vec4(c, 0.);
}
