// The last step for a frame: glow round bright things, rays from the sun, and the look of the film.
precision highp float;
uniform sampler2D uScene, uBloom1, uBloom2, uBloom3;
uniform vec2 uSize; uniform float uN, uExpo, uFade, uWhite, uSat; uniform vec3 uRays, uTint; uniform float uBloomK;
in vec2 vUv; out vec4 outColor;
void main() {
  vec3 c = texture(uScene, vUv).rgb / uN;
  c += uBloomK * (texture(uBloom1, vUv).rgb * .40 + texture(uBloom2, vUv).rgb * .45 + texture(uBloom3, vUv).rgb * .55);
  if (uRays.z > 0.) { vec3 r = vec3(0); vec2 d = (uRays.xy - vUv) / 28.; vec2 q = vUv; float w = 1.; for (int i = 0; i < 28; i++) { q += d; r += texture(uBloom2, q).rgb * w; w *= .94; } c += r / 14. * uRays.z; }
  c *= uExpo * uTint;
  c = c / (1. + max(max(c.r, c.g), c.b) * .24) * 1.06; c = pow(clamp(c, 0., 1.), vec3(.4545));
  float l = dot(c, vec3(.30, .59, .11)); c = clamp(mix(vec3(l), c, uSat), 0., 1.); c = mix(c, c * c * (3. - 2. * c), .28);
  vec2 v = (vUv - .5) * vec2(.86, 1.); c *= 1. - .62 * pow(length(v) * 1.18, 3.4);
  c = mix(c, vec3(1., .985, .95), uWhite) * uFade;
  // A little noise hides the steps in dark skies
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  outColor = vec4(c, 1.);
}
