// LV 0 to 2: clouds. LV 3: the Brain Fog, a gray fog that hides an island.
void puff(inout float d, vec3 p, vec3 c, float r) { d = smin(d, ball(p - c, r), .16); }
void scene(vec3 p) {
  float d = 1e5;
  if (LV == 3) {
    for (int i = 0; i < 9; i++) { float an = float(i) * .698 + .3; puff(d, p, vec3(cos(an) * 1.28, .18 + .12 * sin(an * 3.), sin(an) * 1.0), .56 + .10 * sin(an * 5.)); }
    puff(d, p, vec3(0, .55, 0), .92); puff(d, p, vec3(-.55, .85, -.15), .58); puff(d, p, vec3(.60, .78, -.05), .62); puff(d, p, vec3(.08, 1.18, -.2), .52);
    add(d, FOG);
  } else {
    float v = float(LV);
    puff(d, p, vec3(0, .30, 0), .50); puff(d, p, vec3(-.55, .16, .05), .36); puff(d, p, vec3(.58, .14, .05), .38); puff(d, p, vec3(.26, .46 + .1 * v, -.05), .34); puff(d, p, vec3(-.98 + .1 * v, .02, .05), .24);
    if (LV != 1) puff(d, p, vec3(1.02, .0, .05), .25);
    add(smax(d, -p.y - .16, .16), WHITE);
  }
}
vec4 paint(int m, vec3 p, vec3 n) { vec3 c = baseColor(m); if (m == WHITE) c = mix(srgb(0xE2ECFF), srgb(0xA9BEF5), smoothstep(.75, -.6, n.y)); else c = mix(c, srgb(0x716A8E), smoothstep(.5, -.6, n.y) * .8); return vec4(c, 0.); }
