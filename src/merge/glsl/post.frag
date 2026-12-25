// Bloom steps and the final picture. mode 0 copy, 5 copy softly, 1 down with a threshold, 2 down, 3 up, 4 final.
in vec2 u; out vec4 o; uniform sampler2D A, B; uniform vec2 px; uniform int mode, law; uniform float fade, white, T, old, rewind, bloom;
// the filmic curve of Krzysztof Narkowicz, in the public domain (CC0)
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  if (mode == 0) { o = texture(A, u); return; }
  if (mode == 5) { o = texture(A, u) * .4; for (int i = 0; i < 4; i++) o += texture(A, u + (vec2(i & 1, i >> 1) * 2. - 1.) * px * .75) * .15; return; }
  if (mode == 1 || mode == 2) {
    vec3 c = texture(A, u).rgb * .25; for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2. - 1.; c += texture(A, u + d * px).rgb * .125 + texture(A, u + d * px * vec2(.0, 1.5)).rgb * .0625; }
    if (mode == 1) { c = min(c, vec3(14.)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.0, 4.0, l); } o = vec4(c, 1.); return;
  }
  if (mode == 3) { vec3 c = vec3(0); for (int i = 0; i < 9; i++) { vec2 d = vec2(i % 3, i / 3) - 1.; c += texture(A, u + d * px * 1.2).rgb * (2. - abs(d.x)) * (2. - abs(d.y)) / 16.; } o = vec4(c, 1.); return; }
  vec2 q = u, N = vec2(textureSize(A, 0)); float cell = max(3., floor(N.y / 150.));
  if (law == 3) q.x = .5 - abs(q.x - .5); // only half of it was made
  if (law == 5) q = (floor(q * N / cell) + .5) * cell / N;
  if (rewind > 0.) { float l = floor(u.y * 190.); q.x += (h21(vec2(l, floor(T * 30.))) - .5) * .012 * rewind + sin(u.y * 9. + T * 22.) * .0016 * rewind; }
  vec3 c = texture(A, q).rgb; if (rewind > 0.) { c.r = texture(A, q + vec2(.0035 * rewind, 0.)).r; c.b = texture(A, q - vec2(.0035 * rewind, 0.)).b; }
  c += texture(B, q).rgb * bloom; if (rewind > 0.) c = mix(c, vec3(dot(c, vec3(.3, .55, .15))) * vec3(.75, .95, 1.2), .6 * rewind);
  c *= (1. - .5 * pow(length((u - .5) * vec2(1.1, 1.)), 2.2)) * 1.06; c = pow(aces(c), vec3(1. / 2.2));
  if (law == 1) { float a = max(c.r, max(c.g, c.b)), b = min(c.r, min(c.g, c.b)); c = clamp(c + 1. - a - b, 0., 1.); c = mix(c, c * c * (3. - 2. * c), .35); } // light for dark, and every colour stays
  else if (law == 2) { float l = dot(c, vec3(.4, .45, .15)); c = vec3(1., .985, .95) * clamp((l - .5) * 1.25 + .5, 0., 1.); }
  else if (law == 4) { // not finished: lines on blue paper
    vec2 e = vec2(max(1., N.y / 900.)) / N; float g[9]; for (int i = 0; i < 9; i++) { vec3 k = texture(A, q + vec2(i % 3 - 1, i / 3 - 1) * e).rgb; g[i] = sqrt(min(dot(k, vec3(.35, .5, .15)), 1.5)); } vec2 s = vec2(g[2] + 2. * g[5] + g[8] - g[0] - 2. * g[3] - g[6], g[6] + 2. * g[7] + g[8] - g[0] - 2. * g[1] - g[2]);
    float line = smoothstep(.10, .55, length(s)), m = N.y / 27.; vec2 at = abs(fract(gl_FragCoord.xy / m) - .5) * m, at5 = abs(fract(gl_FragCoord.xy / m / 5.) - .5) * m * 5.; float grid = smoothstep(1.2, .2, m * .5 - max(at.x, at.y)) * .05 + smoothstep(1.4, .2, m * 2.5 - max(at5.x, at5.y)) * .07, l = dot(c, vec3(.35, .5, .15)); vec2 h = gl_FragCoord.xy / N.y * 210.; float hatch = smoothstep(.35, .1, abs(fract(h.x + h.y) - .5)) * smoothstep(.62, .25, l) * smoothstep(.06, .16, l) * .22;
    c = mix(vec3(.030, .150, .420) * (.85 + .25 * l), vec3(.90, .95, 1.), clamp(line * .95 + grid + hatch + smoothstep(.75, 1., l) * .55, 0., 1.)); }
  else if (law == 5) { ivec2 b = ivec2(floor(gl_FragCoord.xy / cell)) & 3; int v = ((b.x ^ b.y) & 1) * 8 + (b.y & 1) * 4 + (((b.x ^ b.y) >> 1) & 1) * 2 + ((b.y >> 1) & 1); c = max(mix(c, c * c * (3. - 2. * c), .5) - .035, 0.) * 1.05; c = floor(c * 6. + (float(v) + .5) / 16. * .85) / 6.; }
  c = mix(c, vec3(1., .985, .96), white) * fade; c += (h21(gl_FragCoord.xy + fract(T) * 91.) - .5) * .020; o = vec4(c, 1.);
}
