// A star far away: a dot, or, while we rush past, a line. A hole pushes it aside, as it does the sky.
layout(location = 0) in vec4 A; // where in the sky, how bright
layout(location = 1) in vec2 B; // warm or cold, its own beat
uniform vec4 hole; uniform float warp, D; uniform vec3 hue; out vec2 q; flat out vec4 k;
void main() {
  vec3 d = A.xyz; if (hole.w > .001) { vec3 h = hole.xyz - eye; float l = length(h); h /= l; float c = dot(d, h), b = acos(clamp(c, -1., 1.)), th = .5 * (b + sqrt(b * b + 8. * hole.w / l)); vec3 s = normalize(d - h * c + 1e-6); if (c > -.6) d = normalize(mix(d, h * cos(th) + s * sin(th), smoothstep(-.6, -.2, c))); }
  vec3 v = d * V; float z = 2. + B.y * 7.; vec3 p0 = v * z, p1 = p0 + vec3(0., 0., warp * 5.); vec2 e = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; q = e; float r = (1.05 + 1.7 * A.w) * D * (1. + warp * .5), tw = .72 + .28 * sin(T * (.6 + B.y * 2.6) + B.y * 90.);
  if (p0.z > -.05) { gl_Position = vec4(3., 3., 3., 1.); k = vec4(0); return; } p1.z = min(p1.z, -.05); vec2 s0 = lens.xy + p0.xy / -p0.z * lens.z, s1 = lens.xy + p1.xy / -p1.z * lens.z, dir = s1 - s0; float l = length(dir); dir = l > .5 ? dir / l : vec2(1., 0.); vec2 side = vec2(-dir.y, dir.x), s = mix(s0, s1, e.x * .5 + .5) + (dir * e.x + side * e.y) * r;
  gl_Position = vec4(s / R * 2. - 1., 0., 1.); float fl = A.w * 3.2 + .30; k = vec4(mix(vec3(.60, .75, 1.), vec3(1., .74, .48), B.x) * hue * fl * tw, l);
}
