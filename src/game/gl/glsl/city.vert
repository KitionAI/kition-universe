layout(location = 0) in vec3 p; layout(location = 1) in vec3 n; layout(location = 2) in vec4 a; layout(location = 3) in vec4 b;
uniform mat4 M; uniform float gnd; out vec3 w; flat out vec3 nn; flat out vec4 A, B;
void main() {
  vec3 q = gnd > .5 ? vec3(p.x * 120., 0., p.z * 120. - 20.) : vec3(a.x + p.x * a.z, p.y * b.x, a.y + p.z * a.w);
  w = q; nn = n; A = a; B = b; gl_Position = M * vec4(q, 1.);
}
