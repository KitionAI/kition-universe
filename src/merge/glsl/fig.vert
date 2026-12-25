// A star, or a line of light between two of them.
layout(location = 0) in vec4 a; // from where, and how bright
layout(location = 1) in vec4 b; // to where, and how wide, in pixels of the window
layout(location = 2) in vec4 c; uniform float D; out vec2 q; flat out vec4 k;
void main() {
  vec3 p = (a.xyz - eye) * V, r = (b.xyz - eye) * V; if (max(p.z, r.z) > -.1) { gl_Position = vec4(3., 3., 3., 1.); k = vec4(0); return; }
  vec2 s = lens.xy - p.xy / p.z * lens.z, d = lens.xy - r.xy / r.z * lens.z - s, m = vec2(gl_VertexID & 1, gl_VertexID >> 1); float l = length(d), w = b.w * D; d = l > .01 ? d / l : vec2(1., 0.);
  q = vec2(mix(-1., l / w + 1., m.x), m.y * 2. - 1.); k = vec4(c.rgb * a.w, l / w); gl_Position = vec4((s + (d * q.x + vec2(-d.y, d.x) * q.y) * w) / R * 2. - 1., 0., 1.);
}
