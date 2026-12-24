// A smaller island with room for one building. LV 1 to 7 change its shape and plants.
float edgeR(float a) { float v = float(LV); return 1. + .05 * sin(a * 3. + v * 2.) + .035 * sin(a * 5. + v) + .02 * sin(a * 8.); }
const vec2 HALF = vec2(1.62, 1.34);
void scene(vec3 p) {
  float a = atan(p.z / HALF.y, p.x / HALF.x); float r = length(p.xz / HALF) / edgeR(a); float dep = clamp(-p.y / 1.7, 0., 1.);
  float prof = 1. - .06 * smoothstep(.04, .13, dep) - .52 * dep - .42 * pow(dep, 4.);
  float chunk = (.06 * sin(a * 9. + 2. * sin(dep * 5.) + float(LV)) + .04 * sin(a * 5.)) * smoothstep(.05, .35, dep) * (1. - dep * .6);
  add(max(smax((r - prof - chunk) * HALF.y * .7, p.y, .09), -p.y - 1.66) * .6, GRASS);
  // One small rock floats beside it
  vec3 f = p - vec3(LV == 2 ? -1.35 : 1.38, -.95, .5); add((egg(f, vec3(.20, .16, .17)) + .02 * sin(f.x * 22.) * sin(f.y * 19.)) * .8, ROCK);
  if (p.y > -.1) {
    if (LV == 1) { tree(p - vec3(-1.12, 0, -.62), .95, LEAF); pine(p - vec3(1.10, 0, -.62), .9); tree(p - vec3(.55, 0, -1.02), .8, LIME); }
    if (LV == 2) { pine(p - vec3(-1.12, 0, -.58), .95); pine(p - vec3(1.14, 0, -.55), 1.); pine(p - vec3(-.62, 0, -.98), .8); }
    if (LV == 3) { tree(p - vec3(-1.10, 0, -.62), .9, PINK); tree(p - vec3(1.12, 0, -.60), 1., PINK); tree(p - vec3(.45, 0, -1.02), .8, LIME); }
    if (LV == 4) { pine(p - vec3(-1.12, 0, -.60), 1.); tree(p - vec3(1.12, 0, -.58), .95, LEAF); pine(p - vec3(.58, 0, -1.02), .8); add(cyl(p - vec3(-1.22, .07, .74), .08, .13, .02), DARKWOOD); add(cyl(p - vec3(-1.22, .09, .74), .08, .10, .01), PEACH); }
    if (LV == 5) { rock(p - vec3(-1.18, 0, -.42), 1.5); pine(p - vec3(1.14, 0, -.58), .95); rock(p - vec3(-.62, 0, -.96), 1.2); pine(p - vec3(.52, 0, -1.04), .75); }
    if (LV == 6) { tree(p - vec3(-1.12, 0, -.60), .9, LIME); tree(p - vec3(1.12, 0, -.60), .9, LIME); tree(p - vec3(-.50, 0, -1.04), .75, LEAF); }
    if (LV == 7) { tree(p - vec3(-1.12, 0, -.58), .95, GRAPE); pine(p - vec3(1.14, 0, -.56), .95); tree(p - vec3(.55, 0, -1.02), .8, GRAPE); }
    bush(p - vec3(-1.30, 0, .30), .9, LEAF); bush(p - vec3(1.34, 0, .24), .8, LIME); rock(p - vec3(1.10, 0, .74), .7); flower(p - vec3(-1.02, 0, .78), .9, LV == 2 ? SUNNY : PINK); flower(p - vec3(-1.22, 0, .60), .8, WHITE);
  }
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m); float a = atan(p.z / HALF.y, p.x / HALF.x);
  if (m == PINK && p.y > .3 && p.y < 1.4) c = srgb(0xFF9CC2);
  if (m == GRAPE && p.y > .3) c = srgb(0xC79BFF);
  if (m == ROCK) c = srgb(0xA98BC6);
  if (m == GRASS) {
    float lip = -.15 - .06 * abs(sin(a * 11.)) - .03 * sin(a * 5.);
    if (p.y < lip) { float band = p.y * 4. + .35 * sin(a * 5.) + .5 * noise(vec2(a * 6., p.y * 3.)); c = mix(srgb(0xC69BD0), srgb(0x8E74B8), smoothstep(-.2, -1.5, p.y)); c = mix(c, srgb(0xE9BFD0), smoothstep(.62, .78, fract(band)) * .55); c *= .92 + .14 * noise(vec2(a * 14., p.y * 9.)); }
    else { float f = fbm(p.xz * 1.6 + float(LV)); c = mix(srgb(0x70C755), srgb(0x9FE06C), smoothstep(.3, .75, f)); c *= .97 + .05 * noise(p.xz * 22.); if (n.y > .7) { float d = abs(p.x + .05 * sin(p.z * 6.)) + (noise(p.xz * 7.) - .5) * .09; if (p.z > .5) { c = mix(c, srgb(0xD9B878), smoothstep(.20, .17, d)); c = mix(c, srgb(0xF5DEAE), smoothstep(.165, .13, d)); } } else c = mix(c, srgb(0x5DB548), .35); }
  }
  return vec4(c, 0.);
}
