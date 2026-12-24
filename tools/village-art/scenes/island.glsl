// The home island: castle hill at the back, two building sites in front, a pond that spills over the edge.
const vec2 HALF = vec2(3.72, 2.90);
const vec2 POND = vec2(0., 1.98);
float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h); }
float edgeR(float a) { return 1. + .035 * sin(a * 3. + 1.) + .03 * sin(a * 5. + 2.) + .018 * sin(a * 9.); }
float land(vec3 p, out float rim) {
  float a = atan(p.z / HALF.y, p.x / HALF.x); float r = length(p.xz / HALF) / edgeR(a);
  float dep = clamp(-p.y / 2.5, 0., 1.);
  // Rock with big vertical folds: steep at first, closing at the bottom
  float prof = 1. - .06 * smoothstep(.03, .10, dep) - .50 * dep - .42 * pow(dep, 5.);
  float chunk = (.045 * sin(a * 13. + 2. * sin(dep * 5.)) + .05 * sin(a * 7. + 1.)) * smoothstep(.05, .35, dep) * (1. - dep * .6);
  rim = r;
  float side = (r - prof - chunk) * HALF.y * .72;
  return max(smax(side, p.y, .10), -p.y - 2.45) * .6;
}
float path(vec2 q) {
  q.x = abs(q.x);
  float d = seg(q, vec2(0, .5), vec2(0, 1.18)); d = min(d, seg(q, vec2(0, 1.18), vec2(1.25, 1.42))); d = min(d, seg(q, vec2(1.25, 1.42), vec2(2.2, 1.95))); return d;
}
float pond(vec2 q) { return length((q - POND) / vec2(.62, .30)) - 1. + .06 * sin(atan(q.y - POND.y, q.x - POND.x) * 3.); }
void scene(vec3 p) {
  float rim; float d = land(p, rim); vec2 q = p.xz;
  float po = pond(q); float st = min(abs(q.x) - .15, 99.); float stream = max(max(st, POND.y - q.y), q.y - HALF.y * .99); float wet = min(po * .28, stream);
  if (p.y > -.4) d = smax(d, -max(wet, -.12 - p.y), .05);
  add(d, gM == 0 ? GRASS : GRASS);
  add(max(wet + .02, max(p.y + .045, -p.y - .12)), WATER);
  // The waterfall
  float fz = HALF.y * .985; vec3 w = p - vec3(0, 0, fz); w.z -= .16 * smoothstep(.02, -.45, p.y);
  vec2 wq = vec2(abs(w.x) - .11 - .05 * smoothstep(-.2, -1.1, p.y), abs(w.z + .02) - .01); add(max(length(max(wq, 0.)) + min(max(wq.x, wq.y), 0.) - .045, max(p.y + .03, -p.y - 1.5)) * .7, WATER);
  for (int i = 0; i < 6; i++) { float f = float(i); add(ball(p - vec3((f - 2.5) * .115, -1.5 + .05 * sin(f * 2.3), fz + .22 + .05 * cos(f * 3.)), .125 + .03 * sin(f * 1.7)), WHITE); }
  // Stones round the pond
  for (int i = 0; i < 9; i++) { float an = float(i) * .56 + 1.9 + .9; vec2 c = POND + vec2(cos(an) * .70, sin(an) * .37); if (abs(c.x) > .24 || c.y < POND.y) add(egg(p - vec3(c.x, .02, c.y), vec3(.10, .07, .08)), STONE); }
  if (p.y > -.1) {
    // Trees stand behind and beside the buildings, never in front of them
    tree(p - vec3(-2.98, 0, -0.55), 1.15, LEAF); pine(p - vec3(-2.39, 0, -1.38), 1.15); tree(p - vec3(-1.68, 0, -1.99), 1., LIME); pine(p - vec3(-2.95, 0, 0.24), .8);
    tree(p - vec3(3.04, 0, -0.39), 1.1, LIME); pine(p - vec3(2.55, 0, -1.22), 1.25); tree(p - vec3(1.90, 0, -1.90), 1.05, LEAF); pine(p - vec3(1.25, 0, -2.32), .9); tree(p - vec3(-0.92, 0, -2.38), .85, LEAF);
    bush(p - vec3(-3.25, 0, 0.83), 1., LEAF); bush(p - vec3(3.31, 0, 0.66), 1.05, LEAF); bush(p - vec3(-1.03, 0, 2.41), .9, LIME); bush(p - vec3(1.08, 0, 2.38), .95, LEAF); bush(p - vec3(-1.74, 0, 0.06), .8, LIME); bush(p - vec3(1.79, 0, 0.00), .8, LEAF);
    rock(p - vec3(-2.50, 0, 2.23), .9); rock(p - vec3(2.66, 0, 2.19), .8); rock(p - vec3(3.25, 0, -0.94), .7);
    flower(p - vec3(-1.36, 0, 2.27), 1., PINK); flower(p - vec3(-1.57, 0, 2.41), .9, SUNNY); flower(p - vec3(1.46, 0, 2.32), 1., CORAL); flower(p - vec3(1.68, 0, 2.45), .85, WHITE); flower(p - vec3(-3.28, 0, 0.39), .9, GRAPE); flower(p - vec3(3.23, 0, 0.22), .9, SUNNY);
  }
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m);
  if (m == GRASS) {
    float a = atan(p.z / HALF.y, p.x / HALF.x); float lip = -.17 - .07 * abs(sin(a * 17.)) - .04 * sin(a * 7.);
    if (p.y < lip) {
      float band = p.y * 3.2 + .35 * sin(a * 5.) + .5 * noise(vec2(a * 6., p.y * 3.));
      c = mix(srgb(0xC69BD0), srgb(0x8E74B8), smoothstep(-.3, -2.2, p.y)); c = mix(c, srgb(0xE9BFD0), smoothstep(.62, .78, fract(band)) * .55); c *= .92 + .14 * noise(vec2(a * 14., p.y * 9.));
    } else {
      float f = fbm(p.xz * 1.3); c = mix(srgb(0x70C755), srgb(0x9FE06C), smoothstep(.3, .75, f)); c *= .97 + .05 * noise(p.xz * 22.);
      if (n.y > .7) {
        float d = path(p.xz) + (noise(p.xz * 7.) - .5) * .10; c = mix(c, srgb(0xD9B878), smoothstep(.235, .205, d)); c = mix(c, srgb(0xF5DEAE), smoothstep(.20, .16, d));
        float dot2 = hash(floor(p.xz * 5.)); vec2 l = fract(p.xz * 5.) - .5 - (vec2(hash(floor(p.xz * 5.) + 3.), hash(floor(p.xz * 5.) + 9.)) - .5) * .6;
        if (dot2 > .86 && d > .3) c = mix(c, dot2 > .95 ? srgb(0xFFF3F8) : srgb(0xFFE88A), smoothstep(.11, .08, length(l)));
      } else c = mix(c, srgb(0x5DB548), .35);
    }
  }
  if (m == WATER) { float s = n.z > .5 ? smoothstep(.55, .8, noise(vec2(p.x * 26., p.y * 2.2))) : smoothstep(.6, .85, noise(p.xz * 6.)); c = mix(c, srgb(0xDDF7FF), s * .7); }
  return vec4(c, 0.);
}
