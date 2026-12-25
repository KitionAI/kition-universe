layout(location = 0) in vec4 A;  // x, y, how big, what (+1000: a place on the screen, in pixels)
layout(location = 1) in vec4 B;  // angle, own turn, glow, how solid
layout(location = 2) in vec4 C;  // z, and where the light is
layout(location = 3) in vec4 a0; layout(location = 4) in vec4 a1; layout(location = 5) in vec4 a2; layout(location = 6) in vec4 a3; // the four nearest
out vec2 q; flat out vec4 a, b, c, n0, n1, n2, n3; flat out vec3 X, Y, D; flat out float pr;
void main() {
  int t = int(A.w + .5) % 100; float e = t == 10 ? 2.9 : t == 8 ? 1.74 : t > 11 && a2.x > 0. ? (a2.x + a2.y) * 1.03 : 1.32; if (int(A.w + .5) % 1000 > 299) e = 1.; a = A; b = B; c = C; n0 = a0; n1 = a1; n2 = a2; n3 = a3;
  vec2 k = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., m; q = k * e; D = -V[2];
  if (A.w > 999.) { m = A.xy; pr = A.z; } else { vec3 p = vec3(A.xy, C.x) - eye, v = p * V; float w = -v.z; if (w < A.z * 1.05) { gl_Position = vec4(3., 3., 3., 1.); return; } D = normalize(p); m = lens.xy + v.xy / w * lens.z; pr = A.z * lens.z / sqrt(w * w - A.z * A.z); }
  Y = normalize(V[1] - D * dot(V[1], D)); X = cross(D, Y); gl_Position = vec4((m + q * pr) / R * 2. - 1., 0., 1.);
}
