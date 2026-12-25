// One slice of a block of noise that repeats without a seam: soft lumps, finer lumps, threads, and lumps again.
in vec2 u; out vec4 o; uniform float slice;
float rn(vec3 p, float n) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 a, b; for (int k = 0; k < 4; k++) { vec3 e = vec3(k & 1, k >> 1, 0); a[k] = h13(mod(i + e, n) + n * 3.); b[k] = h13(mod(i + e + vec3(0, 0, 1), n) + n * 3.); } vec4 m = mix(a, b, f.z); vec2 c = mix(m.xz, m.yw, f.x); return mix(c.x, c.y, f.y); }
float lumps(vec3 p, float n, float at) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * rn(p * n + at, n); n *= 2.; a *= .5; } return clamp((s / .9375 - .5) * 1.9 + .5, 0., 1.); }
void main() { vec3 p = vec3(u, slice); o = vec4(lumps(p, 4., 0.), lumps(p, 8., 3.), 1. - abs(lumps(p, 4., 7.) * 2. - 1.), lumps(p, 3., 11.)); }
