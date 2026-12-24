// What every creature shares: how it grows, its face and its moods. Each one has its own file in scenes/creatures.
// LV is the look: 1, 2 or 3, and 11 while foggy (gray and grumpy).
// People (scenes/student.glsl and scenes/mo.glsl) borrow the shapes and eyes, and bring their own face and colors.
#ifdef PERSON
#define LOOK 1
#define SAD false
bool ghost = false; // true while shadows are worked out: hair throws a shadow, even in a picture without it
#define HAPPY 0
#define EXCITED 1
#define ENCOURAGING 2
#define CURIOUS 3
float edge(float d, float w) { return 1. - smoothstep(-w, w, d); }
// An eye that winks, painted on so it throws no shadow. q = from the middle of the eye, r = how wide.
vec3 wink(vec3 c, vec2 q, float r) { q.y += r * .35; vec2 end = vec2(abs(q.x) - r, q.y); float d = q.y > 0. ? abs(length(q) - r) : length(end); return mix(c, srgb(0x2F2350), edge(d - r * .21, .006)); }
// A smile for each mood, drawn on the face. q = from the middle of the mouth, in mouth sizes.
vec3 smile(vec3 c, vec2 q, int mood) {
  vec3 ink = srgb(0x3A2B55);
  if (mood == ENCOURAGING) return mix(c, ink, edge(max(abs(length(q - vec2(0, .06)) - .13) - .018, q.y + .005), .008));
  if (mood == CURIOUS) return mix(c, ink, edge(length((q - vec2(.01, -.055)) * vec2(1., .85)) - .048, .008));
  float r = mood == EXCITED ? .165 : .135;
  float open = max(length(q * vec2(1., 1.08)) - r, q.y - .012 * (1. - abs(q.x) * 7.));
  vec3 inside = mix(ink, srgb(0xFF6F8E), edge(length((q - vec2(0, -r)) * vec2(.9, 1.1)) - r * .56, .012));
  return mix(c, inside, edge(open, .008));
}
#else
#define LOOK (LV % 10)
#define SAD (LV > 10)
#endif
#define SKIN 40
#define SKIN2 41
#define SKIN3 42
#define BELLY 43
#define LID 44
#define SHINE 45
#define EYEW 46

#ifndef PERSON
// Every creature's file fills these in.
void body(vec3 p);
vec3 tint(int i);                               // 0 = skin, 1 and 2 = its other colors, 3 = belly
vec4 face();                                    // middle of the mouth (x, y), its size, and how far the cheeks are
vec3 pattern(int m, vec3 p, vec3 n, vec3 c);    // spots and stripes

float grow() { return LOOK == 1 ? .90 : LOOK == 2 ? .95 : 1.; }
void scene(vec3 p) { float g = grow(); body(p / g); gD *= g; }
#endif

vec3 mirror(vec3 p) { return vec3(abs(p.x), p.yz); }
float ringZ(vec3 p, float R, float r) { return tor(p.xzy, R, r); }   // a ring that faces us
float wool(vec3 p, vec3 r, float k, float amp) { vec3 q = p * k; return (egg(p, r) - amp * (sin(q.x) * sin(q.y + .8) + sin(q.y * 1.1 + 2.) * sin(q.z + .4)) * .5) * .75; }
void leaf(vec3 p, float a, float l, int m) { vec3 q = rz(p, a); add(egg(q - vec3(0, l * .5, 0), vec3(l * .27, l * .52, l * .14)), m); }
void feet(vec3 p, float x, float z, float r, int m) { add(egg(mirror(p) - vec3(x, r * .5, z), vec3(r, r * .55, r * 1.25)), m); }
void crown(vec3 p, float r, float h) {
  add(max(cyl(p - vec3(0, h * .3, 0), h * .3, r, .02), -cyl(p - vec3(0, h * .6, 0), h * .7, r * .84, .01)), GOLD);
  vec3 q = polar(ry(p, .3142), 5.);
  add(cone(q - vec3(r * .92, h * .45, 0), h * .62, r * .30, .025, .012), GOLD); add(ball(q - vec3(r * .92, h * 1.12, 0), r * .13), CORAL);
  add(ball(q - vec3(r * .99, h * .3, 0), r * .11), CRYSTAL);
}
void bow(vec3 p, float s, int m) { vec3 q = mirror(p); add(egg(rz(q - vec3(.10, 0, 0) * s, 0.) * vec3(1, 1, 1), vec3(.11, .085, .05) * s), m); add(ball(q, .045 * s), GOLD); }
void scarf(vec3 p, float R, float r, int m) { add(tor(p * vec3(1, .8, 1), R, r), m); add(box(rz(p - vec3(R * .45, -r * 1.7, R * .82), .15), vec3(.085, .17, .035), .03), m); }

// One eye. side: -1 = left, 1 = right, 0 = in the middle.
void eye(vec3 q, float r, float side) {
  if (SAD) {
    add(egg(q, vec3(r, r * 1.04, r * .62)), EYEW);
    add(egg(q - vec3(-side * r * .14, -r * .30, r * .36), vec3(r * .44, r * .46, r * .30)), BLACK);
    add(ball(q - vec3(-side * r * .14 - r * .16, -r * .14, r * .64), r * .11), SHINE);
    add(max(egg(q, vec3(r * 1.12, r * 1.16, r * .78)), -(q.y - .38 * side * q.x - r * .02)), LID);
    vec3 b = rz(q - vec3(0, r * 1.22, r * .42), side * .38); add(cap(b, vec3(-r * .78, 0, 0), vec3(r * .78, 0, 0), r * .15), BLACK);
  } else {
    add(egg(q, vec3(r * .90, r * 1.08, r * .60)), BLACK);
    add(ball(q - vec3(-r * .26, r * .42, r * .42), r * .28), SHINE); add(ball(q - vec3(r * .28, -r * .36, r * .45), r * .14), SHINE);
  }
}
void eyes(vec3 p, float x, float r) { eye(p + vec3(x, 0, 0), r, -1.); eye(p - vec3(x, 0, 0), r, 1.); }
// Eyes closed in a happy curve.
void sleepy(vec3 p, float x, float r) { if (SAD) { eyes(p, x, r); return; } vec3 q = mirror(p) - vec3(x, 0, r * .2); add(max(ringZ(q, r, r * .19), q.y), BLACK); }

float soft(float d, float w) { return 1. - smoothstep(-w, w, d); }
#ifndef PERSON
vec3 drawFace(vec3 p, vec3 n, vec3 c) {
  vec4 f = face(); if (n.z < .05 || f.z <= 0.) return c;
  vec2 q = (p.xy - f.xy) / f.z; vec3 ink = srgb(0x3A2B55);
  if (SAD) {
    float d = abs(q.y - .030 * cos(q.x * 26.)) - .016; d = max(d, abs(q.x) - .13);
    c = mix(c, ink, soft(d, .008));
    vec2 t = q - vec2(.05, -.02); float fang = max(abs(t.x) * 1.7 + (-t.y) * 1. - .05, t.y - .012); return mix(c, vec3(1), soft(fang, .006));
  }
  float open = max(length(q * vec2(1., 1.08)) - .135, q.y - .012 * (1. - abs(q.x) * 7.));
  vec3 inside = mix(ink, srgb(0xFF6F8E), soft(length((q - vec2(0, -.135)) * vec2(.9, 1.1)) - .075, .012));
  c = mix(c, inside, soft(open, .008));
  vec2 k = vec2(abs(p.x - f.x) - f.w, p.y - f.y - .055 * f.z);
  return mix(c, srgb(0xFF6F93), .55 * soft(length(k * vec2(1., 1.5)) - .075 * f.z, .035));
}

vec4 paint(int m, vec3 p, vec3 n) {
  p /= grow(); vec3 c = m == SHINE || m == EYEW ? vec3(1) : m == LID ? tint(0) * .82 : m >= SKIN ? tint(m - SKIN) : baseColor(m);
  c = pattern(m, p, n, c);
  if (m == SKIN || m == BELLY) c = drawFace(p, n, c);
  if (m == BLACK) c = mix(srgb(0x2A1F45), srgb(0x5B45A8), smoothstep(.2, -.9, n.y));
  if (SAD && m != SHINE && m != BLACK && m != EYEW) c = mix(vec3(dot(c, vec3(.30, .52, .18))) * vec3(.62, .60, .80), c, .10);
  return vec4(c, m == SHINE ? 1. : m == GLOW && !SAD ? .7 : 0.);
}
#endif
