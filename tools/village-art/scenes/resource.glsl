// LV 1 gold, 2 wood, 3 stone, 4 crystal.
void scene(vec3 p) {
  if (LV == 1) {
    for (int i = 0; i < 2; i++) add(cyl(rx(rz(p - vec3(-.38, -.42 + float(i) * .17, .12), .06), -.1), .075, .50, .04), GOLD);
    vec3 q = rx(ry(p - vec3(.12, .12, 0), -.3), 1.05); add(cyl(q, .10, .66, .05), GOLD); add(tor(q - vec3(0, .10, 0), .56, .045), SUNNY); add(star(rx(q - vec3(0, .11, 0), -1.5708) * vec3(1, 1, 1), .36, .05), SUNNY);
  }
  if (LV == 2) for (int i = 0; i < 3; i++) {
    vec3 c = i == 0 ? vec3(-.32, -.30, .0) : i == 1 ? vec3(.34, -.30, .0) : vec3(.02, .24, .0); vec3 q = rx(ry(p - c, -.55), 1.5708); add(cyl(q, .62, .31, .06), WOOD); add(cyl(q - vec3(0, .02, 0), .62, .25, .02), PEACH);
  }
  if (LV == 3) { add(box(ry(rz(p - vec3(-.22, -.10, 0), .12), .5), vec3(.46, .42, .40), .16), STONE); add(box(ry(rz(p - vec3(.42, -.28, .20), -.2), -.3), vec3(.34, .28, .30), .13), STONE); add(box(ry(p - vec3(-.10, -.40, .50), .9), vec3(.24, .18, .20), .09), STONE); }
  if (LV == 4) { add(gem(p - vec3(0, .10, 0), .30, .86), CRYSTAL); add(gem(rz(p - vec3(.44, -.18, .10), -.42), .21, .56), GRAPE); add(gem(rz(p - vec3(-.44, -.16, .10), .42), .22, .60), SKY); add(egg(p - vec3(0, -.62, .06), vec3(.62, .18, .44)), STONE); }
}
vec4 paint(int m, vec3 p, vec3 n) {
  vec3 c = baseColor(m);
  if (m == PEACH) { vec3 q = p; c = mix(srgb(0xF3C68B), srgb(0xD9995C), smoothstep(.35, .65, fract(length(q.xy - (q.y > 0. ? vec2(.02, .24) : vec2(q.x < 0. ? -.32 : .34, -.30))) * 9.))); }
  if (m == WOOD) c *= .88 + .2 * noise(vec2(atan(p.y, p.x) * 9., p.z * 2.));
  if (m == STONE && LV == 3) c = mix(srgb(0x7F87B0), srgb(0xB4BDE0), smoothstep(.2, .9, n.y));
  if (m == CRYSTAL || (LV == 4 && (m == GRAPE || m == SKY))) return vec4(c * (1.05 + .4 * n.y), .18);
  return vec4(c, 0.);
}
