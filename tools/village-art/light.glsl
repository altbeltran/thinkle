// `scene` and `paint` come from the picture being drawn.
#ifdef PERSON
uniform int uLayer; // 0 = everything, 1 to 8 = where one color goes, 9 = light, shade and everything with a fixed color
#endif
float dist(vec3 p) { gD = 1e5; gM = 0; scene(p); return gD; }
vec3 normal(vec3 p) { vec3 n = vec3(0); for (int i = ZERO; i < 4; i++) { vec3 e = .5773 * (2. * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.); n += e * dist(p + .002 * e); } return normalize(n); }
float shadow(vec3 ro, vec3 rd) { float r = 1., t = .03; for (int i = ZERO; i < 60; i++) { float h = dist(ro + rd * t); r = min(r, 9. * h / t); t += clamp(h, .02, .25); if (r < .002 || t > 9.) break; } r = clamp(r, 0., 1.); return r * r * (3. - 2. * r); }
float occl(vec3 p, vec3 n) { float o = 0., s = 1.; for (int i = ZERO + 1; i <= 6; i++) { float h = .045 * float(i) * float(i) * .55; o += (h - dist(p + n * h)) * s; s *= .72; } return clamp(1. - 1.5 * o, 0., 1.); }

// The finished color of a surface: `a` is its own color, `glow` how much it shines by itself.
vec3 finish(vec3 a, float glow, vec3 L, vec3 extra, float ao, float dark) {
  vec3 col = a * L * mix(.72, 1., ao);
  // Light passing through thin or soft things keeps shadows colorful instead of gray.
  col += a * a * dark * .16;
  col += extra;
  col = mix(col, a * 1.25 + .05, glow * .75);
  col = col / (1. + max(max(col.r, col.g), col.b) * .13);
  return pow(clamp(col, 0., 1.), vec3(.4545));
}

void main() {
  vec2 px = gl_FragCoord.xy + uTile;
  vec2 uv = (px - uSize * .5) / uPpu + uCenter;
  float ce = cos(ELEV), se = sin(ELEV);
  vec3 fwd = vec3(0, -se, -ce), up = vec3(0, ce, -se);
  vec3 ro = vec3(uv.x, 0, 0) + up * uv.y - fwd * 14.;
  float t = 0.; bool hit = false;
  for (int i = ZERO; i < 220; i++) { float d = dist(ro + fwd * t); if (d < .0012) { hit = true; break; } t += d * .85; if (t > 30.) break; }

  vec3 p = ro + fwd * t, n;
  int m = gM;
  vec4 c = vec4(0);
  if (hit) {
    n = normal(p);
    c = paint(m, p, n); // rgb = color (linear), a = how much it glows by itself
    if (uPass == 1) { outColor = vec4(pow(c.rgb, vec3(.4545)), c.a); return; }
  } else {
    #ifndef GROUND_SHADOW
      outColor = vec4(0); return;
    #endif
    if (uPass == 1) { outColor = vec4(0); return; }
    p = ro + fwd * (ro.y / se); n = vec3(0, 1, 0);
  }
  #ifdef PERSON
    int part = region(m);
    if (part < 0) { outColor = vec4(0); return; }
    if (uLayer > 0 && uLayer < 9) { outColor = vec4(1, 1, 1, uLayer == 1 || part == uLayer ? 1. : 0.); return; }
    ghost = true;
  #endif
  float sh = shadow(p + n * .012, SUN);
  float ao = occl(p, n);
  #ifdef GROUND_SHADOW
    // The ground isn't drawn under buildings: only the shadow they throw on it.
    if (!hit) {
      float fade = smoothstep(GROUND_SHADOW, GROUND_SHADOW * .6, length(p.xz));
      outColor = vec4(vec3(.09, .06, .24), clamp(((1. - sh) * .30 + (1. - ao) * .34) * fade, 0., .6)); return;
    }
  #endif
  float dif = clamp(dot(n, SUN) * .85 + .15, 0., 1.);
  float sky = .5 + .5 * n.y;
  float back = clamp(dot(n, normalize(vec3(.7, .15, .5))), 0., 1.);
  float fre = pow(1. - clamp(dot(n, -fwd), 0., 1.), 3.);
  vec3 h = normalize(SUN - fwd);
  float gloss = (m == GOLD || m == CRYSTAL || m == WATER) ? 1. : .22;
  float spec = pow(clamp(dot(n, h), 0., 1.), m == GOLD ? 26. : 48.) * gloss * sh;
  vec3 L = vec3(0);
  L += dif * sh * vec3(1.62, 1.44, 1.16);
  L += sky * ao * vec3(.42, .50, .78);
  L += back * ao * vec3(.30, .20, .34);
  L += (1. - sky) * ao * vec3(.34, .26, .24);
  vec3 extra = fre * vec3(.55, .5, .8) * .32 * (.4 + .6 * sky) * ao + spec * vec3(1., .95, .8) * .8;
  vec3 col = finish(c.rgb, c.a, L, extra, ao, 1. - sh * dif);
  #ifdef PERSON
    if (uLayer == 9 && part > 0) {
      // The app paints this part in any color, and this layer goes on top. Light the part in two colors: what
      // changes is the color showing through, and what stays the same is the light and shade to put over it.
      vec3 one = swatch(part, 0), two = swatch(part, 1);
      vec3 c1 = finish(paint(m, p, n, one).rgb, 0., L, extra, ao, 1. - sh * dif), c2 = finish(paint(m, p, n, two).rgb, 0., L, extra, ao, 1. - sh * dif);
      float through = clamp(dot(c1 - c2, vec3(1)) / dot(one - two, vec3(1)), 0., 1.);
      vec3 over = ((c1 - one * through) + (c2 - two * through)) * .5 / max(1. - through, .02);
      outColor = vec4(clamp(over, 0., 1.), 1. - through); return;
    }
  #endif
  outColor = vec4(col, 1.);
}
