// Shared shapes, materials and light for every picture in the village.
// One camera (looking down at 36 degrees) and one sun, so separate pictures always fit together.
precision highp float;
uniform vec2 uTile;      // offset of the tile being drawn, in pixels
uniform vec2 uSize;      // full picture size, in pixels
uniform float uPpu;      // pixels per world unit
uniform vec2 uCenter;    // world point (in camera right/up units) at the middle of the picture
uniform int uPass;       // 0 = the picture, 1 = only what glows at night
uniform int LV;          // castle level, or a picture's variant
out vec4 outColor;

// The village is seen from 36 degrees up. Creatures are seen almost from the front.
#ifndef ELEV
#define ELEV 0.6283
#endif
const vec3 SUN = normalize(vec3(-0.62, 1.0, 0.55));

// Loops start at ZERO instead of 0 so that the compiler keeps them as loops: it prepares pictures much faster.
#define ZERO min(uPass, 0)

float gD; int gM;
void add(float d, int m) { if (d < gD) { gD = d; gM = m; } }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 ry(vec3 p, float a) { p.xz = rot(a) * p.xz; return p; }
vec3 rx(vec3 p, float a) { p.yz = rot(a) * p.yz; return p; }
vec3 rz(vec3 p, float a) { p.xy = rot(a) * p.xy; return p; }
vec3 polar(vec3 p, float n) { float a = 6.28318 / n; float t = mod(atan(p.z, p.x) + a * .5, a) - a * .5; float r = length(p.xz); return vec3(r * cos(t), p.y, r * sin(t)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }

float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cyl(vec3 p, float h, float rad, float r) { vec2 d = vec2(length(p.xz) - rad + r, abs(p.y) - h + r); return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - r; }
// A round cone standing on y = 0: radius a at the bottom, b at the top.
float cone(vec3 p, float h, float a, float b, float r) {
  vec2 q = vec2(length(p.xz), p.y - h * .5); h *= .5; a -= r; b -= r; h -= r;
  vec2 k1 = vec2(b, h), k2 = vec2(b - a, 2. * h);
  vec2 ca = vec2(q.x - min(q.x, (q.y < 0.) ? a : b), abs(q.y) - h);
  vec2 cb = q - k1 + k2 * clamp(dot(k1 - q, k2) / dot(k2, k2), 0., 1.);
  float s = (cb.x < 0. && ca.y < 0.) ? -1. : 1.;
  return s * sqrt(min(dot(ca, ca), dot(cb, cb))) - r;
}
float ball(vec3 p, float r) { return length(p) - r; }
float egg(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }
float cap(vec3 p, vec3 a, vec3 b, float r) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float tor(vec3 p, float R, float r) { vec2 q = vec2(length(p.xz) - R, p.y); return length(q) - r; }
// A door or window shape: a box with a round top, `t` deep along z.
float arch(vec3 p, float w, float h, float t, float r) { float d = max(abs(p.x) - w, abs(p.y - h * .5) - h * .5); d = min(d, length(p.xy - vec2(0, h)) - w); vec2 q = vec2(d + r, abs(p.z) - t + r); return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
// A gable roof: ridge along z, w wide, h tall, l long.
float gable(vec3 p, float w, float h, float l, float r) { p.x = abs(p.x); vec2 n = normalize(vec2(h, w)); float d = max(dot(p.xy - vec2(w, 0.), n), -p.y); return smax(d, abs(p.z) - l, r) - r * .3; }
float star2(vec2 p, float r, float rf) { const vec2 k1 = vec2(0.809016994375, -0.587785252292); const vec2 k2 = vec2(-k1.x, k1.y); p.x = abs(p.x); p -= 2. * max(dot(k1, p), 0.) * k1; p -= 2. * max(dot(k2, p), 0.) * k2; p.x = abs(p.x); p.y -= r; vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0, 1); float h = clamp(dot(p, ba) / dot(ba, ba), 0., r); return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y); }
float star(vec3 p, float r, float t) { float d = star2(p.xy, r, .45); vec2 q = vec2(d + .02, abs(p.z) - t + .02); return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - .03; }
float gem(vec3 p, float r, float h) { p.y -= 0.; float a = 0.; vec3 q = polar(p, 6.); float side = q.x * .95 + max(abs(p.y) - h * .35, 0.) * r / (h * .65) * 1. - r; return side * .7; }
// Mo's brain: a soft ball with round folds and a groove down the middle.
float brain(vec3 p, float r) {
  vec3 q = p / r; q.x = abs(q.x) + .12;
  float d = egg(p, vec3(r, r * .86, r * .94));
  float a = sin(q.x * 6. + 1.9 * sin(q.y * 4.2 + .6) + 1.4 * sin(q.z * 4. + 1.)) + .9 * sin(q.y * 6.5 + 1.8 * sin(q.z * 4.4) + 1.3 * sin(q.x * 4.6 + 2.));
  d -= r * .055 * sqrt(smoothstep(0., .9, abs(a)));
  d += exp(-pow(p.x / (r * .06), 2.)) * r * .09 * smoothstep(-.3, .3, p.y / r);
  return d * .62;
}

// Materials
#define CREAM 1
#define STONE 2
#define PURPLE 3
#define GRAPE 4
#define PINK 5
#define CORAL 6
#define GOLD 7
#define WOOD 8
#define DARKWOOD 9
#define GRASS 10
#define ROCK 11
#define LEAF 12
#define LIME 13
#define SKY 14
#define GLOW 15
#define WATER 16
#define PATHM 17
#define WHITE 18
#define RED 19
#define SUNNY 20
#define DARK 21
#define MINT 22
#define CRYSTAL 23
#define PEACH 24
#define FOG 25
#define SAND 26
#define BLACK 27
#define STRIPE 28
#define TILE 29
#define PAPER 30

vec3 srgb(int h) { vec3 c = vec3((h >> 16) & 255, (h >> 8) & 255, h & 255) / 255.; return pow(c, vec3(2.2)); }
vec3 baseColor(int m) {
  if (m == CREAM) return srgb(0xFFEBCF); if (m == STONE) return srgb(0xCFC6E6); if (m == PURPLE) return srgb(0x7A52F0);
  if (m == GRAPE) return srgb(0xB06BF7); if (m == PINK) return srgb(0xFF93B4); if (m == CORAL) return srgb(0xFF5D73);
  if (m == GOLD) return srgb(0xFFC21F); if (m == WOOD) return srgb(0xC98850); if (m == DARKWOOD) return srgb(0x8A5533);
  if (m == GRASS) return srgb(0x86D65A); if (m == ROCK) return srgb(0xA88BC4); if (m == LEAF) return srgb(0x37B06A);
  if (m == LIME) return srgb(0x8EDB4F); if (m == SKY) return srgb(0x4C9BFF); if (m == GLOW) return srgb(0xFFD56A);
  if (m == WATER) return srgb(0x49C6F2); if (m == PATHM) return srgb(0xF3D9A4); if (m == WHITE) return srgb(0xFFFFFF);
  if (m == RED) return srgb(0xE63E5C); if (m == SUNNY) return srgb(0xFFD84D); if (m == DARK) return srgb(0x4A3A74);
  if (m == MINT) return srgb(0x55DDAE); if (m == CRYSTAL) return srgb(0x5FE3FF); if (m == PEACH) return srgb(0xFFA95E);
  if (m == FOG) return srgb(0xA29DB6); if (m == SAND) return srgb(0xF7DFA8); if (m == BLACK) return srgb(0x2B2440);
  if (m == PAPER) return srgb(0xFFF8E6);
  return vec3(.5);
}

// Nature, shared by every island
void tree(vec3 p, float s, int m) {
  p /= s; float k = gD / s; float keep = gD; int km = gM; gD = 1e5;
  add(cone(p, .34, .075, .05, .01), WOOD);
  add(smin(ball(p - vec3(0, .58, 0), .30), smin(ball(p - vec3(.17, .44, .08), .19), ball(p - vec3(-.18, .46, .05), .18), .08), .1), m);
  float d = gD * s; int mm = gM; gD = keep; gM = km; add(d, mm);
}
void pine(vec3 p, float s) {
  p /= s; float keep = gD; int km = gM; gD = 1e5;
  add(cone(p, .22, .07, .06, .01), WOOD);
  add(cone(p - vec3(0, .16, 0), .42, .32, .05, .03), LEAF); add(cone(p - vec3(0, .40, 0), .36, .25, .04, .03), LEAF); add(cone(p - vec3(0, .62, 0), .32, .18, .012, .02), LEAF);
  float d = gD * s; int mm = gM; gD = keep; gM = km; add(d, mm);
}
void bush(vec3 p, float s, int m) { add(smin(ball(p - vec3(0, .06, 0) * s, .15 * s), smin(ball(p - vec3(.15, .02, .03) * s, .11 * s), ball(p - vec3(-.14, .03, .04) * s, .1 * s), .05), .05), m); }
void rock(vec3 p, float s) { p = ry(p, s * 9.); add(box(p - vec3(0, .07, 0) * s, vec3(.15, .11, .12) * s, .06 * s), STONE); add(box(rz(p - vec3(.17, .04, .05) * s, .3), vec3(.09, .07, .08) * s, .04 * s), STONE); }
void flower(vec3 p, float s, int m) {
  add(cap(p, vec3(0), vec3(0, .22 * s, 0), .018 * s), LEAF);
  vec3 q = rx(p - vec3(0, .25 * s, 0), .5); vec3 k = polar(q, 5.);
  add(egg(k - vec3(.085, 0, 0) * s, vec3(.075, .03, .055) * s), m); add(ball(q - vec3(0, .02, 0) * s, .045 * s), SUNNY);
}
