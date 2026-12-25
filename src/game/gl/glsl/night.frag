// The sky over the city, with a sister planet low over the skyline.
out vec4 o; uniform vec2 R; uniform vec3 cw, cu, cv; uniform float fl, T, lights;
void main() {
  vec2 uv = (gl_FragCoord.xy * 2. - R) / R.y; vec3 d = normalize(uv.x * cu + uv.y * cv + fl * cw); float y = max(d.y, 0.);
  vec3 c = mix(mix(vec3(.007, .012, .021), vec3(.050, .034, .026), lights), vec3(.004, .007, .014), 1. - exp(-y * 9.));
  vec2 g = vec2(atan(d.x, -d.z), d.y) * 150., i = floor(g), f = fract(g) - .5; c += step(.988, h21(i)) * smoothstep(.22, .0, length(f)) * pow(h21(i + 3.), 4.) * 1.3 * smoothstep(.03, .2, y);
  vec3 P = normalize(vec3(.66, .27, -1.)), X = normalize(cross(P, vec3(0, 1, 0))), Y = cross(X, P); vec2 q = vec2(dot(d, X), dot(d, Y)) / .155; float rr = dot(q, q);
  if (dot(d, P) > 0. && rr < 1.25) {
    float z = sqrt(max(1. - rr, 0.)); vec3 n = vec3(q, z), L = normalize(vec3(-.75, .45, .12)); float nl = max(dot(n, L), 0.);
    vec3 al = mix(vec3(.42, .20, .10), vec3(.95, .72, .46), vn2(vec2(q.x * 2. + vn2(q * 4.) * 1.2, q.y * 9. + vn2(q * 3.) * 2.)));
    c = mix(c, al * nl * 1.7 + vec3(.004, .006, .01), smoothstep(1., .985, sqrt(rr)));
    c += exp(-max(sqrt(rr) - 1., 0.) * 26.) * step(1., rr) * max(dot(normalize(vec3(q, .2)), L) + .15, 0.) * vec3(1., .7, .45) * .22;
  }
  o = vec4(c, 1.);
}
