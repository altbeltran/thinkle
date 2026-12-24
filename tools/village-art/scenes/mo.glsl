// Mo, the brain who floats along and helps. LV is the mood, or LOST: gray and fast asleep in the Brain Fog.
#define LOST 4
#define BODY 50
#define FOLD 51
int region(int m) { return 0; }
vec3 swatch(int part, int i) { return vec3(.5); }
float shape(vec3 p) { return smin(brain(p - vec3(0, .98, 0), .70), egg(p - vec3(0, .91, .12), vec3(.57, .42, .575)) * .8, .05); }
void hand(vec3 p, vec3 from, vec3 to) { add(cap(p, from, to, .062), FOLD); add(ball(p - to - normalize(to - from) * .06, .098), BODY); }
void scene(vec3 p) {
  vec3 s = mirror(p); int mood = LV;
  add(shape(p), BODY);
  vec3 e = p - vec3(0, 1.01, .655);
  if (mood == LOST) {}
  else if (mood == ENCOURAGING) eye(e - vec3(.215, 0, 0), .125, 1.);
  else eyes(e, .215, mood == EXCITED ? .132 : .125);
  // Short legs that dangle: Mo floats
  add(cap(s, vec3(.20, .16, .02), vec3(.19, .50, 0), .062), FOLD); add(egg(rx(s - vec3(.21, .10, .07), .25), vec3(.145, .095, .20)), GRAPE); add(box(rx(s - vec3(.21, .035, .085), .25), vec3(.13, .028, .19), .02), WHITE);
  if (mood == EXCITED) { hand(s, vec3(.60, .92, .05), vec3(.84, 1.28, .10)); }
  else if (mood == ENCOURAGING) { hand(p, vec3(-.60, .80, .08), vec3(-.80, .58, .18)); hand(p, vec3(.60, .76, .12), vec3(.84, .84, .30)); add(cap(p, vec3(.90, .92, .33), vec3(.88, 1.06, .33), .045), BODY); }
  else if (mood == LOST) { hand(s, vec3(.58, .74, .08), vec3(.72, .46, .16)); }
  else if (mood == CURIOUS) { hand(p, vec3(-.60, .80, .08), vec3(-.80, .58, .18)); hand(p, vec3(.62, .66, .20), vec3(.40, .62, .62)); }
  else { hand(p, vec3(-.60, .80, .08), vec3(-.82, .62, .18)); hand(p, vec3(.60, .86, .05), vec3(.86, 1.10, .10)); }
}
vec4 paint(int m, vec3 p, vec3 n, vec3 own) {
  vec3 c = m == SHINE ? vec3(1) : m == BODY ? srgb(0xFF9DBB) : m == FOLD ? srgb(0xF07F9F) : baseColor(m);
  if (m == BODY && n.z > .05 && p.z > .3 && p.y < 1.2) {
    vec2 q = p.xy - vec2(0, .825); if (LV != LOST) c = smile(c, q / 1.05, LV);
    else c = mix(c, srgb(0x3A2B55), edge(max(abs(length(q - vec2(0, -.12)) - .11) - .015, .045 - q.y - .12), .008));
    if (LV == ENCOURAGING) c = wink(c, p.xy - vec2(-.215, 1.01), .105);
    if (LV == LOST) c = wink(c, vec2(abs(p.x) - .215, 1.0 - p.y), .105);
    vec2 k = vec2(abs(q.x) - .36, q.y - .06); c = mix(c, srgb(0xFF5F88), .5 * edge(length(k * vec2(1., 1.5)) - .08, .04));
  }
  if (m == BLACK) c = mix(srgb(0x2A1F45), srgb(0x5B45A8), smoothstep(.2, -.9, n.y));
  else if (LV == LOST) c = mix(vec3(dot(c, vec3(.30, .52, .18))) * vec3(.72, .68, .88), c, .16);
  return vec4(c, m == SHINE ? 1. : 0.);
}
vec4 paint(int m, vec3 p, vec3 n) { return paint(m, p, n, vec3(0)); }
