// The way a world has come: a band of light along its orbit, fading behind it.
layout(location = 0) in vec4 A; // how far out, where it is now, how much of the circle, how bright
layout(location = 1) in vec4 B; // colour, half as wide as this many pixels
layout(location = 2) in vec4 C; // how its circle leans, and how far it has risen
uniform vec3 N; uniform vec4 core; out float f, e; flat out vec3 col; const float SEG = 96.;
vec3 at(float ph) { vec3 U = normalize(cross(N, vec3(0., 0., 1.))), W = cross(N, U); float c = cos(ph), s = sin(ph); return A.x * (U * c + W * s + N * (C.x * c + C.y * s)); }
void main() {
  float i = float(gl_VertexID >> 1) / SEG, side = float(gl_VertexID & 1) * 2. - 1., ph = A.y - i * A.z; vec3 p = at(ph) - eye, v = p * V, v2 = (at(ph + .02) - eye) * V; vec4 c0 = clip(v), c1 = clip(v2); e = side; col = B.rgb;
  f = A.w * pow(1. - i, 1.6) * smoothstep(0., .02, i + .01) * smoothstep(.4, 2.6, c0.w); vec3 h = core.xyz - eye; float l = length(p), t = dot(h, p / l); if (t > 0. && t < l && length(h - p / l * t) < core.w) f = 0.; // hidden by what is in the middle
  vec2 d = (c1.xy / max(c1.w, .05) - c0.xy / max(c0.w, .05)) * R; d = normalize(d + 1e-6); gl_Position = c0 + vec4(vec2(-d.y, d.x) * side * B.w * 2. / R * c0.w, 0., 0.);
}
