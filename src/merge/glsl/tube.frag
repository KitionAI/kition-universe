// Inside: the way from one universe to the next. At the far end the new sky shows, first as a point.
in vec2 u; out vec4 o; uniform samplerCube S; uniform mediump sampler3D Q; uniform vec3 ca, cb, cc; uniform float p, k;
void main() {
  vec2 q = (u * R - lens.xy) / lens.z, m = vec2(sin(T * .9) + .5 * sin(T * 1.7), cos(T * .7) + .4 * cos(T * 2.1)) * .16 * (1. - p); float z = 1.; for (int i = 0; i < 5; i++) { vec2 c = q - m * (1. - 1. / (1. + z * .35)); z = .62 / max(length(c), .02); }
  vec2 c = q - m * (1. - 1. / (1. + z * .35)); float r = length(c), a = atan(c.y, c.x) + z * .10 + T * .22, s = k; vec3 w = vec3(cos(a), sin(a), 0.); float near = exp(-z * .05);
  vec4 g = texture(Q, vec3(w.xy * .32, z * .045 + s * .55)), g2 = texture(Q, vec3(w.xy * .9 + .3, z * .028 + s * .8)), g3 = texture(Q, vec3(w.xy * 1.9, z * .012 + s * .9)); float thread = pow(g.b * .5 + g2.b * .5, 11.), fine = pow(g3.b, 14.);
  vec3 body = mix(ca, cb, smoothstep(.2, .85, g.a + p * .9 - .35)), col = body * (g.r * g2.g * 1.5) * near + (body * .6 + cc * .6) * thread * 2.4 * near + vec3(.8, .9, 1.) * fine * 1.6 * near; col *= smoothstep(0., .10, k) * (1. + 1.2 * smoothstep(6., 40., z));
  col += cc * exp(-r * r * 40.) * (.4 + p * 2.); // light at the end
  float hole = .02 + 3.4 * pow(p, 6.), e = length(q - m * .9 * (1. - p)); if (p > .3 && e < hole * 1.25) { float x = e / hole; vec3 dir = ray(u * R); vec2 off = (q - m * .9 * (1. - p)) * (1. + 2.2 * pow(min(x, 1.), 6.)); dir = normalize(mix(normalize(V * vec3(off * 1.3, -1.)), dir, smoothstep(.75, 1., p))); vec3 sky = textureLod(S, dir, 0.).rgb; col = mix(col, sky, smoothstep(1., .94, x) * smoothstep(.3, .45, p)); col += cc * (exp(-pow((x - 1.) * 14., 2.)) * 1.6 + .5 * exp(-abs(x - 1.) * 7.)) * smoothstep(.3, .5, p) * (1. - smoothstep(.93, 1., p)); }
  o = vec4(col, 0.);
}
