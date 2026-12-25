// Stars close enough to pass: they fill a box that goes with the eye, and stretch as it goes faster.
layout(location = 0) in vec4 A; layout(location = 1) in vec2 B; uniform vec3 go, hue; uniform vec4 hole; uniform float D, k0; out vec2 q; flat out vec4 k;
void main() {
  const float L = 110.; vec3 f = vec3(A.xy, B.y + A.z * .61), p = (fract(f * 7.31 + A.zxy - eye / L) - .5) * L, v = p * V, w = go * V * .045; vec3 p0 = v, p1 = v + w; vec2 e = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; q = e;
  if (p0.z > -.4) { gl_Position = vec4(3., 3., 3., 1.); k = vec4(0); return; } p1.z = min(p1.z, -.4); vec2 s0 = lens.xy + p0.xy / -p0.z * lens.z, s1 = lens.xy + p1.xy / -p1.z * lens.z, dir = s1 - s0; float l = min(length(dir), R.y * .5), far = length(p), r = clamp((.03 + .09 * A.w) * lens.z / far, .75 * D, 2.6 * D); dir = l > .5 ? normalize(dir) : vec2(1., 0.); s1 = s0 + dir * l; vec2 side = vec2(-dir.y, dir.x), s = mix(s0, s1, e.x * .5 + .5) + (dir * e.x + side * e.y) * r;
  gl_Position = vec4(s / R * 2. - 1., 0., 1.); k = vec4(mix(vec3(.62, .78, 1.), vec3(1., .76, .5), B.x) * hue * (.5 + 3. * A.w) * smoothstep(L * .5, L * .28, far) * smoothstep(.5, 3., far) * k0 / (1. + l * .012), l); vec3 h = hole.xyz - eye; float c = dot(h, p / far); if (c > 0. && c < far && length(h - p / far * c) < hole.w * 2.7) k = vec4(0);
}
