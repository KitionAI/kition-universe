// Bloom steps and the final picture. mode 0 copy, 1 down with a threshold, 2 down, 3 up, 4 final.
in vec2 u; out vec4 o; uniform sampler2D A, B; uniform vec2 px; uniform int mode; uniform float fade, white, T, old, rewind, bloom;
// the filmic curve of Krzysztof Narkowicz, in the public domain (CC0)
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  if (mode == 0) { o = texture(A, u); return; }
  if (mode == 1 || mode == 2) {
    vec3 c = texture(A, u).rgb * .25; for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2. - 1.; c += texture(A, u + d * px).rgb * .125 + texture(A, u + d * px * vec2(.0, 1.5)).rgb * .0625; }
    if (mode == 1) { c = min(c, vec3(14.)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.0, 4.0, l); } o = vec4(c, 1.); return;
  }
  if (mode == 3) { vec3 c = vec3(0); for (int i = 0; i < 9; i++) { vec2 d = vec2(i % 3, i / 3) - 1.; c += texture(A, u + d * px * 1.2).rgb * (2. - abs(d.x)) * (2. - abs(d.y)) / 16.; } o = vec4(c, 1.); return; }
  vec2 q = u;
  if (rewind > 0.) { float l = floor(u.y * 190.); q.x += (h21(vec2(l, floor(T * 30.))) - .5) * .012 * rewind + sin(u.y * 9. + T * 22.) * .0016 * rewind; }
  vec3 c = texture(A, q).rgb; if (rewind > 0.) { c.r = texture(A, q + vec2(.0035 * rewind, 0.)).r; c.b = texture(A, q - vec2(.0035 * rewind, 0.)).b; }
  c += texture(B, q).rgb * bloom; if (rewind > 0.) c = mix(c, vec3(dot(c, vec3(.3, .55, .15))) * vec3(.75, .95, 1.2), .6 * rewind);
  c *= (1. - .5 * pow(length((u - .5) * vec2(1.1, 1.)), 2.2)) * 1.06; c = pow(aces(c), vec3(1. / 2.2));
  c = mix(c, vec3(1., .985, .96), white) * fade; c += (h21(gl_FragCoord.xy + fract(T) * 91.) - .5) * .020; o = vec4(c, 1.);
}
