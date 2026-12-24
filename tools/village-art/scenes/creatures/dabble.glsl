// Dabble: a hedgehog whose spikes took on every color of Hue Hunt. Grows more of them, then a full rainbow coat.
vec3 tint(int i) { return srgb(i == 0 ? 0xFFE6C9 : i == 1 ? 0xFF5D73 : i == 2 ? 0xE2A36B : 0xFFF4E3); }
vec4 face() { return vec4(0, .36, 1., .30); }
void body(vec3 p) {
  vec3 s = mirror(p); add(egg(p - vec3(0, .48, .06), vec3(.50, .46, .46)), SKIN);
  float r = LOOK == 1 ? .34 : LOOK == 2 ? .42 : .50; vec3 c = p - vec3(0, .56, -.06); add(ball(c + vec3(0, 0, .08), .50), SKIN2);
  vec3 a = polar(c.xzy, 13.), b = polar(ry((c + vec3(0, 0, .18)).xzy, .2417), 13.); float d = cone(vec3(a.y, a.x - .40, a.z), r, .125, .03, .025); d = min(d, cone(vec3(b.y, b.x - .38, b.z), r + .06, .125, .03, .025));
  if (LOOK == 3) { vec3 e = polar((c + vec3(0, 0, .30)).xzy, 13.); d = min(d, cone(vec3(e.y, e.x - .38, e.z), r + .12, .125, .03, .025)); } add(max(d, -(p.y - .10)), SKIN2);
  add(ball(s - vec3(.36, .88, .24), .11), SKIN3); add(ball(s - vec3(.36, .88, .31), .065), PINK);
  eyes(p - vec3(0, .58, .48), .19, .112); add(egg(p - vec3(0, .47, .53), vec3(.060, .045, .045)), BLACK); feet(p, .22, .32, .13, SKIN3); add(egg(rz(s - vec3(.40, .30, .40), .5), vec3(.07, .12, .07)), SKIN3);
}
vec3 hue(float h) { return clamp(abs(mod(h * 6. + vec3(0, 4, 2), 6.) - 3.) - 1., 0., 1.); }
vec3 pattern(int m, vec3 p, vec3 n, vec3 c) { if (m == SKIN2) { vec2 q = p.xy - vec2(0, .56); return mix(vec3(1), hue(atan(q.x, q.y) / 6.28318 + .5), .72) * vec3(1., .92, 1.); } return c; }
