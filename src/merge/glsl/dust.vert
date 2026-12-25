// Stones and dust: a belt that goes round, and a haze that is always close to the eye.
layout(location = 0) in vec4 A; layout(location = 1) in vec4 B; uniform vec3 N; uniform vec4 core, belt; uniform float D; out vec4 k;
void main() {
  vec3 p; float near = B.w; vec3 col = mix(vec3(.75, .62, .50), vec3(.55, .66, .85), B.z);
  if (near < .5) { vec3 U = normalize(cross(N, vec3(0., 0., 1.))), W = cross(N, U); float a = mix(belt.x, belt.y, A.x), ph = A.y * 6.2831853 + T * .76 / pow(a, 1.5); p = a * (U * cos(ph) + W * sin(ph)) + N * A.z * .16 * (1. + a * .12); col *= .55 * belt.z; }
  else { p = eye + (fract(A.xyz - eye / 5.) - .5) * 5.; float l = length(p - eye); col *= .20 * belt.w * smoothstep(2.5, 1.2, l) * smoothstep(.15, .5, l); }
  vec3 h = core.xyz - eye, w = p - eye; float l = length(w), t = dot(h, w / l); if (t > 0. && t < l && length(h - w / l * t) < core.w) col *= 0.;
  vec4 c = clip(w * V); gl_Position = c; float s = (.004 + .010 * A.w * A.w) * lens.z / max(c.w, .05); gl_PointSize = clamp(s, 1.2 * D, 7. * D); k = vec4(col * min(1., s / (1.2 * D)) * smoothstep(.1, .4, c.w), 0.);
}
