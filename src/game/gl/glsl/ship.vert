layout(location = 0) in vec3 p; layout(location = 1) in vec3 q; layout(location = 2) in vec2 mp;
uniform mat4 VP, L; uniform mat4 M[6]; uniform mat3 N[6]; uniform float shade;
out vec3 w, nn, m, mn; flat out float mat; out vec4 lp;
void main() {
  int i = int(mp.y + .5); vec4 a = M[i] * vec4(p, 1.); w = a.xyz; nn = N[i] * q; m = p; mn = q; mat = mp.x; lp = L * vec4(a.xyz + nn * .03, 1.);
  gl_Position = shade > .5 ? L * a : VP * a;
}
