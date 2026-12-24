// Floating stepping stones between two islands.
void slab(vec3 p, float r) { add(cyl(p, .055, r, .04), PATHM); add(cone((p + vec3(0, .05, 0)) * vec3(1, -1, 1), .20, r * .9, r * .25, .03), ROCK); }
void scene(vec3 p) { slab(p - vec3(-.62, .10, -.50), .24); slab(ry(p - vec3(-.02, 0, .02), .4), .27); slab(p - vec3(.60, -.06, .52), .25); }
vec4 paint(int m, vec3 p, vec3 n) { vec3 c = baseColor(m); if (m == PATHM) c = mix(srgb(0x8FD95C), c, smoothstep(.8, .95, 1. - noise(p.xz * 5.) * .5)); return vec4(c, 0.); }
