// Hash-based value noise. Shared by every shader of the game.
const float PI = 3.14159265;
// A place to a number from 0 to 1: the bits of the coordinates, stirred. Whole numbers, so every graphics card agrees.
uint stir(uint h) { h ^= h >> 16; h *= 0x7A35B2D9u; h ^= h >> 13; h *= 0x5D8F4E6Bu; return h ^ (h >> 15); }
float h13(vec3 p) { uvec3 b = floatBitsToUint(p); return float(stir(b.x + stir(b.y + stir(b.z + 0x3C91A7E5u))) >> 8) / 16777216.; }
float h21(vec2 p) { uvec2 b = floatBitsToUint(p); return float(stir(b.x + stir(b.y + 0x64E3D18Bu)) >> 8) / 16777216.; }
float vn(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float vn2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
const mat3 M3 = mat3(-19., 34., -2., -26., -13., 26., 22., 14., 29.) / 39.; // a turn that never lines up with itself, from the whole numbers 3, 1, 2, 5
float fbm(vec3 p, int n) { float a = .5, s = 0., w = 0.; for (int i = 0; i < n; i++) { s += a * vn(p); w += a; p = M3 * p * 2.03 + 7.1; a *= .5; } return s / w; }
