export type V3 = [number, number, number];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** #rrggbb to linear light */
export const rgb = (h: string): V3 => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)) as V3;
/** column-major 3x3 rotations */
export type M3 = number[];
export const rotX = (a: number): M3 => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; };
export const rotY = (a: number): M3 => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; };
export const rotZ = (a: number): M3 => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1]; };
export const mul3 = (a: M3, b: M3): M3 => { const o: number[] = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]); return o; };
export const app3 = (m: M3, v: V3): V3 => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
export const t3 = (m: M3): M3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
export const mat4 = (m: M3, t: V3): number[] => [m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, t[0], t[1], t[2], 1];
/** repeatable random numbers */
export const rng = (s: number) => () => { s = Math.imul(s ^ (s >>> 15), 1 | s); s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s; return ((s ^ (s >>> 14)) >>> 0) / 4294967296; };

export interface Cam { ro: V3; ta: V3; fl: number; sh: [number, number] }
/** The camera's axes, and the matrix that puts a mesh where the full-screen shaders put the same point. */
export function view(c: Cam, aspect: number, near: number, far: number) {
  const w = norm(sub(c.ta, c.ro)), u = norm(cross(w, [0, 1, 0])), v = cross(u, w);
  const row = (a: V3, k: number) => [a[0] * k, a[1] * k, a[2] * k, -dot(a, c.ro) * k];
  const X = row(u, c.fl / aspect), Y = row(v, c.fl), D = row(w, 1), a = (far + near) / (far - near), b = (-2 * far * near) / (far - near);
  const m: number[] = [];
  for (let i = 0; i < 4; i++) m.push(X[i] + (D[i] * c.sh[0]) / aspect, Y[i] + D[i] * c.sh[1], D[i] * a + (i === 3 ? b : 0), D[i]);
  return { w, u, v, m };
}
