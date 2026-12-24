// The world of the opening film. It uses the same castle, islands and characters as the pictures in the game, but
// with a real camera, moving light and weather. shots.mjs decides what stands where and when: every `u...` below.
uniform vec2 uSize;        // of the frame, in pixels
uniform vec2 uJit;         // where in the pixel this sample looks, for smooth edges
uniform vec3 uRo, uTa;     // the camera, and what it looks at
uniform float uFl, uRoll;  // zoom and tilt
uniform vec3 uLens;        // x, y: this sample's place in the lens. z: the distance that is sharp
uniform vec3 uSun, uSunC;  // the light that throws shadows
uniform vec3 uDisc, uDiscC; // the sun or moon in the sky
uniform vec3 uZen, uHor, uSkyC, uGndC, uRim;
uniform vec4 uHaze;        // color, and how thick the air is
uniform float uStars, uFlash, uGlow;
uniform vec3 uBolt;        // where lightning strikes
uniform vec4 uSea;         // clouds: height, size of a puff, drift, how gray they are
uniform vec4 uWall;        // a wall of fog: direction (x, z), where its front is, how high
uniform float uWallW;     // how wide its slope is; below zero, the fog stands beyond the front instead of before it
uniform vec2 uCanyon;      // a way through the fog: how wide, and how high its sides are
uniform vec4 uRing, uRing2; // a ring of fog: middle and radius; size, height, turn, how gray
uniform float uRingOpen;   // 1 = no fog on the side of the camera
uniform vec4 uWave;        // where the color is already gone: direction (x, z), front, and 1 = everything or 2 = only the place
uniform vec4 uLamp;        // a warm light: place and reach
uniform vec3 uLampC;
uniform float uCastle;     // castle level
uniform float uEye;        // how much the Brain Fog's eyes burn
uniform vec4 uAct[18];     // characters: place and turn; lean, squash, size, look
uniform vec4 uFeet[18];    // their feet, left and right: how far from where they stand (x, y, z), and how tilted
uniform vec4 uPose[9];     // left and right arm, how much it runs, how far it leans forward
uniform vec4 uBit[24];     // broken pieces and keys: place and turn
uniform vec4 uSpark[40];   // lights in the air: place and size
uniform vec4 uSparkC[40];
uniform int uSparks;
out vec4 outColor;

int gO; bool gB;           // what is nearest, and whether that is only a guess from far away
float kD; int kM; bool kB;
void begin() { kD = gD; kM = gM; gD = 1e5; }
void done(int id, float k) { float d = gD * k; if (d < kD) { gD = d; gO = id; gB = false; } else { gD = kD; gM = kM; } }
// Far away from a thing, how far its ball is will do.
bool away(vec3 p, vec3 c, float r) { float b = length(p - c) - r; if (b > gD) return true; if (b > .3) { gD = b; gB = true; return true; } return false; }

vec3 into(int i, vec3 p) { vec4 a = uAct[i * 2], b = uAct[i * 2 + 1]; p = rz(ry(p - a.xyz, -a.w), b.x) / b.z; p.y /= b.y; p.xz *= sqrt(b.y); return rx(p, uPose[i].w); }
void pose(int i) { LEFT = uFeet[i * 2]; RIGHT = uFeet[i * 2 + 1]; POSE = uPose[i]; }
vec3 turned(int i, vec3 n) { return rx(rz(ry(n, -uAct[i * 2].w), uAct[i * 2 + 1].x), uPose[i].w); }
float actK(int i) { vec4 b = uAct[i * 2 + 1]; return b.z * min(b.y, 1. / sqrt(b.y)) * .95; }

// ---------- clouds and fog, all made of puffs ----------
float wallAt(vec2 q) { return uWall.w == 0. ? 0. : smoothstep(0., abs(uWallW), (uWall.z - dot(q, uWall.xy)) * sign(uWallW)); }
float canyon(vec2 q) { return uCanyon.y == 0. ? 0. : uCanyon.y * smoothstep(uCanyon.x, uCanyon.x + 6., abs(q.x - 2.2 * sin(q.y * .07))); }
float top(vec2 q) { float w = wallAt(q); return uSea.x + canyon(q) + uWall.w * w * (1. + .22 * sin(q.x * .7 + q.y * .3)) + .5 * uSea.y * sin(q.x * .13 + 1.) * sin(q.y * .11); }
float puffs(vec3 p) {
  // Where the fog is steep, more puffs under the top ones fill the slope.
  float cell = uSea.y; bool steep = uWall.w != 0. || uCanyon.y != 0.; vec2 g = floor(p.xz / cell); float d = steep ? (p.y - top(p.xz) + cell * 2.6) * .5 : p.y - top(p.xz) + cell * .75;
  for (int j = ZERO - 1; j <= 1; j++) for (int i = ZERO - 1; i <= 1; i++) {
    vec2 c = g + vec2(i, j); float h = hash(c + 3.7), k = hash(c * 1.7 + 9.1);
    vec2 o = (c + .5 + (vec2(h, k) - .5) * .6) * cell; float r = cell * (.50 + .28 * k);
    float y = top(o) - r * .7 + .16 * cell * sin(uSea.z + h * 6.283);
    d = smin(d, ball(p - vec3(o.x, y, o.y), r), cell * .30);
    if (steep) { d = smin(d, ball(p - vec3(o.x + .15 * cell * sin(h * 40.), y - cell * .95, o.y), r * 1.12), cell * .25); d = smin(d, ball(p - vec3(o.x, y - cell * 1.9, o.y + .15 * cell * sin(k * 40.)), r * 1.2), cell * .25); }
  }
  vec3 f = p * 5.4 / cell; f += vec3(sin(f.z), sin(f.x + uSea.z), sin(f.y)); d -= cell * .028 * sin(f.x) * sin(f.y) * sin(f.z);
  return d * (uWall.w == 0. && uCanyon.y == 0. ? .95 : .72);
}
float ringD(vec3 p) {
  vec3 q = p - uRing.xyz; float R = uRing.w, h = uRing2.y, r = uRing2.x * mix(1., smoothstep(.75, 1.45, abs(atan(q.x, q.z))), uRingOpen);
  vec3 a = polar(ry(q, uRing2.z), 11.) - vec3(R, r * .35, 0); vec3 b = polar(ry(q, .29 - uRing2.z * .7), 9.) - vec3(R + r * .7, r * .35 + h * .5, 0); vec3 c = polar(ry(q, 1.1 + uRing2.z * .5), 7.) - vec3(R + r * 1.5, h, 0);
  vec3 k = q * 2.1 / uRing2.x; k += vec3(sin(k.z), sin(k.x + uRing2.z), sin(k.y));
  return (smin(smin(ball(a, r), ball(b, r * 1.25), .1 + r * .3), ball(c, r * 1.5), .1 + r * .4) - uRing2.x * .13 * sin(k.x) * sin(k.y) * sin(k.z)) * .8;
}

// ---------- small things ----------
void keyShape(vec3 p, int i) {
  add(ringZ(p - vec3(0, .30, 0), .30, .085), GOLD); add(egg(p - vec3(0, .30, 0), vec3(.19, .19, .09)), i == 0 ? CORAL : i == 1 ? SKY : i == 2 ? MINT : PEACH);
  add(cap(p, vec3(0, -.05, 0), vec3(0, -.92, 0), .075), GOLD); add(cyl(p - vec3(0, -.10, 0), .04, .13, .02), GOLD);
  add(box(p - vec3(.15, -.84, 0), vec3(.13, .05, .05), .02), GOLD); add(box(p - vec3(.12, -.62, 0), vec3(.10, .05, .05), .02), GOLD);
}
void fist(vec3 p) {
  float d = egg(p - vec3(0, .1, 0), vec3(.92, .74, .84)); for (int i = ZERO; i < 4; i++) d = smin(d, ball(p - vec3(-.66 + .44 * float(i), .12 + .08 * sin(float(i) * 1.6), .62), .36), .12);
  vec3 k = p * 3.4; k += vec3(sin(k.z), sin(k.x), sin(k.y)); d -= .05 * sin(k.x) * sin(k.y) * sin(k.z);
  d = smin(d, ball(p - vec3(-.15, 1.0, -.55), .62), .25); d = smin(d, ball(p - vec3(-.3, 1.75, -1.1), .72), .25); add(d, FOG);
}
void piece(vec3 p, int i) { int k = i % 4; if (k == 0) add(cone(p + vec3(0, .25, 0), .55, .32, .02, .02), PURPLE); else if (k == 3) add(cone(p + vec3(0, .2, 0), .45, .28, .02, .02), CORAL); else add(box(p, vec3(.17, .12, .14), .03), k == 1 ? CREAM : STONE); }

void world(vec3 p);        // made by film.mjs for each shot
vec4 skin(int o, int m, vec3 p, inout vec3 n);

float map(vec3 p) { gD = 1e5; gM = 0; gO = 0; gB = false; world(p); return gD; }
vec3 normalAt(vec3 p, float e0) { vec3 n = vec3(0); for (int i = ZERO; i < 4; i++) { vec3 e = .5773 * (2. * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.); n += e * map(p + e0 * e); } return normalize(n); }
float shade(vec3 ro, vec3 rd, float reach) { float r = 1., t = .05; for (int i = ZERO; i < 44; i++) { float h = map(ro + rd * t); if (!gB) r = min(r, 8. * h / t); t += clamp(h, .035, 1.2); if (r < .004 || t > reach) break; } r = clamp(r, 0., 1.); return r * r * (3. - 2. * r); }
float occlusion(vec3 p, vec3 n) { float o = 0., s = 1.; for (int i = ZERO + 1; i <= 5; i++) { float h = .036 * float(i * i); float d = map(p + n * h); if (!gB) o += (h - d) * s; s *= .70; } return clamp(1. - 1.5 * o, 0., 1.); }

// ---------- sky ----------
vec3 skyAt(vec3 rd, float disc) {
  vec3 c = mix(uHor, uZen, pow(smoothstep(-.10, .80, rd.y), .75));
  float s = max(dot(rd, uDisc), 0.);
  c += uDiscC * (pow(s, 5.) * .16 + pow(s, 40.) * .35 + smoothstep(.9975, .9982, s) * 1.6 * disc);
  // Thin clouds, high up
if (rd.y > .02) { vec2 q = rd.xz / (rd.y + .3) * 1.6 + uSea.z * .02; q += .35 * sin(q.yx * 2.3 + 1.); float w = .5 + .25 * sin(q.x * 1.1 + 3. * sin(q.y * .7)) + .25 * sin(q.y * 3.7 + 2. * sin(q.x * 1.3)); c += (c * .16 + uDiscC * .035) * smoothstep(.45, 1., w) * smoothstep(.02, .3, rd.y); }
  if (uStars * disc > 0.) {
    vec2 q = vec2(atan(rd.x, -rd.z), asin(clamp(rd.y, -1., 1.))) * 26.; vec2 g = floor(q); float h = hash(g);
    if (h > .72) { vec2 f = fract(q) - .5 - (vec2(hash(g + 5.), hash(g + 11.)) - .5) * .7; float b = (h - .72) / .28; c += uStars * vec3(.85, .92, 1.) * exp(-dot(f, f) * mix(900., 260., b * b)) * (.3 + 1.6 * b * b); }
  }
  if (uFlash > 0.) {
    // Lightning: a jagged line with a branch, and light behind the clouds
    float y = rd.y, az = uBolt.x + atan(rd.x * cos(uBolt.x) + rd.z * sin(uBolt.x), rd.x * sin(uBolt.x) - rd.z * cos(uBolt.x)); float j = (noise(vec2(y * 14., uBolt.y)) - .5) * .20 + (noise(vec2(y * 46., uBolt.y + 4.)) - .5) * .06;
    float d = abs(az - uBolt.x - j); float b = abs(az - uBolt.x - j - (y - uBolt.z) * .7 - (noise(vec2(y * 40., 9.)) - .5) * .05) + (y > uBolt.z ? 9. : 0.);
    c += uFlash * (vec3(.75, .70, 1.) * (.0022 / (d * d + .00025) * .05 + .0012 / (b * b + .0002) * .035) + vec3(.34, .28, .62) * exp(-d * 2.2));
  }
  return c;
}

vec3 lights(vec3 ro, vec3 rd, float tmax) {
  vec3 c = vec3(0), tail = vec3(0);
  for (int i = ZERO; i < uSparks; i++) {
    vec3 at = uSpark[i].xyz; float size = uSpark[i].w, a = uSparkC[i].w; bool linked = a < 0.; a = abs(a);
    if (linked) { // part of a tail: a glowing line to the next light
      vec3 v = uSpark[i + 1].xyz - at, w = ro - at; float b = dot(rd, v), k = dot(v, v) - b * b; float s = k > 1e-6 ? clamp((dot(v, w) - b * dot(rd, w)) / k, 0., 1.) : 0.;
      at += v * s; size = mix(size, uSpark[i + 1].w, s); a = mix(a, abs(uSparkC[i + 1].w), s);
    }
    vec3 v = at - ro; float t = dot(v, rd); if (t < .02 || t > tmax + size) continue;
    vec3 o = v - rd * t; float d = length(o) / size; if (d > 14.) continue;
    float g = .10 / (d * d + .045) * smoothstep(14., 5., d);
    if (linked) { tail = max(tail, uSparkC[i].rgb * a * g); continue; }
    vec2 s = o.xy / size; if (a > 1.) g += .30 * (exp(-abs(s.x) * 5. - abs(s.y) * .42) + exp(-abs(s.y) * 5. - abs(s.x) * .42));
    c += uSparkC[i].rgb * min(a, 1.) * g;
  }
  return c + tail;
}

void main() {
  vec2 uv = (gl_FragCoord.xy + uJit - uSize * .5) / uSize.y;
  vec3 f = normalize(uTa - uRo), r = normalize(cross(f, vec3(sin(uRoll), cos(uRoll), 0))), u = cross(r, f);
  vec3 rd = normalize(f * uFl + r * uv.x + u * uv.y), ro = uRo;
  if (uLens.z > 0.) { vec3 at = ro + rd * uLens.z / dot(rd, f); ro += r * uLens.x + u * uLens.y; rd = normalize(at - ro); }

  float t = .05; bool hit = false;
  for (int i = ZERO; i < 170; i++) { float d = map(ro + rd * t); if (d < .0007 * t + .0006 && !gB) { hit = true; break; } t += d * .9; if (t > 130.) break; }
  // Along steep edges the last few steps don't matter
  if (!hit && t < 130. && gD < .02 * t) hit = true;
  vec3 col;
  if (!hit) { col = skyAt(rd, 1.); t = 1e3; }
  else {
    vec3 p = ro + rd * t; int o = gO, m = gM;
    vec3 n = normalAt(p, .0012 + .0006 * t), local = n;
    vec4 c = skin(o, m, p, local);
    float cloud = o == 1 || o == 2 ? 1. : 0.;
    // Where the fog has been, color is gone
    if (uWave.w > 0. && o != 1 && o != 2 && (uWave.w < 1.5 || o >= 100)) { float g = smoothstep(-.12, .12, uWave.z - dot(p.xz, uWave.xy)); float l = dot(c.rgb, vec3(.30, .52, .18)); c.rgb = mix(c.rgb, vec3(l) * vec3(.74, .72, .92), g * .88); c.a *= 1. - g; }
    float dif = clamp(mix(dot(n, uSun), dot(n, uSun) * .7 + .3, cloud), 0., 1.);
    float sh = dif > 0. ? shade(p + n * (.012 + .001 * t), uSun, cloud > 0. ? 18. : 9.) : 0.; sh = mix(sh, 1., cloud * .25);
    float ao = mix(occlusion(p, n), 1., cloud * .5);
    float up = .5 + .5 * n.y, fre = pow(1. - clamp(dot(n, -rd), 0., 1.), 3.);
    if (o == 1) c.rgb *= mix(.80, 1., uSea.w);
    vec3 h = normalize(uSun - rd); float gloss = (m == GOLD || m == CRYSTAL || m == WATER) ? 1. : cloud > 0. ? 0. : .20;
    vec3 L = dif * sh * uSunC + up * ao * uSkyC + (1. - up) * ao * uGndC;
    if (uLamp.w > 0.) { vec3 l = uLamp.xyz - p; float d = length(l); L += uLampC * (clamp(dot(n, l) / d, 0., 1.) * .8 + .2) * mix(ao, 1., .3) / (1. + pow(d / uLamp.w, 2.) * 4.); }
    if (uFlash > 0.) L += uFlash * vec3(.55, .50, .95) * (.25 + .75 * clamp(dot(n, normalize(vec3(sin(uBolt.x), .55, -cos(uBolt.x)))), 0., 1.));
    col = c.rgb * L * mix(.74, 1., ao) + c.rgb * c.rgb * (1. - sh * dif) * uSkyC * .22;
    col += uRim * fre * (.35 + .65 * up) * ao + pow(clamp(dot(n, h), 0., 1.), m == GOLD ? 26. : 48.) * gloss * sh * uSunC * .55;
    if (o != 1 && o != 2) col = mix(col, c.rgb * 2.6, c.a * (m == SHINE ? .35 : uGlow));
    if (m == EYEW && c.a > .5) col = c.rgb * 3.4 * uEye;
    float air = 1. - exp(-pow(t * uHaze.w, 1.35)); vec3 far = mix(uHaze.rgb, skyAt(normalize(vec3(rd.x, max(rd.y, .0) + .02, rd.z)), 0.), .35);
    col = mix(col, far, air);
  }
  col += lights(ro, rd, t);
  outColor = vec4(min(col, 24.), 1.);
}
