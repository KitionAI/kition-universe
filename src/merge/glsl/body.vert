layout(location = 0) in vec4 A;  // where, how big, what
layout(location = 1) in vec4 B;  // angle, own turn, glow, how solid
layout(location = 2) in vec4 a0; layout(location = 3) in vec4 a1; layout(location = 4) in vec4 a2; layout(location = 5) in vec4 a3; // the four nearest
uniform vec4 cam; uniform vec2 R; out vec2 q; flat out vec4 a, b, n0, n1, n2, n3;
void main() {
  int t = int(A.w + .5) % 100; float e = t == 10 ? 2.3 : t == 8 ? 1.72 : 1.32; if (A.w > 299.) e = 1.;
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; q = c * e; a = A; b = B; n0 = a0; n1 = a1; n2 = a2; n3 = a3;
  vec2 px = cam.xy + (A.xy + q * A.z) * vec2(cam.z, cam.z); gl_Position = vec4(px / R * 2. - 1., 0., 1.);
}
