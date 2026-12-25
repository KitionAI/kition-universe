// One world on a square.
in vec2 q; flat in vec4 a, b, c, n0, n1, n2, n3; flat in vec3 X, Y, D; flat in float pr; out vec4 o;
void main() { o = world(q, D, X, Y, pr, a, b, c, n0, n1, n2, n3); }
