// The probe: six parts made of plain shapes, each with its own matrix so a level can take it apart.
import vert from './glsl/ship.vert?raw';
import frag from './glsl/ship.frag?raw';
import type { Gl, Prog } from './core';
import { type Cam, type M3, type V3, add, app3, cross, mat4, mul3, norm, rotZ, sub, t3, view } from './math';

export const PARTS = ['hull', 'tanks', 'engine', 'wingL', 'wingR', 'dish'] as const;
/** the middle of each part, for labels and for turning a loose part about itself */
export const CENTER: V3[] = [[0, 0, 0], [-1.02, 0, 0], [-1.7, 0, 0], [0, 0, 2.3], [0, 0, -2.3], [1.4, 0, 0]];
const F = { foil: 1, silver: 2, metal: 3, dark: 4, solar: 5, white: 6, lamp: 7 };

function build() {
  const d: number[] = [];
  let part = 0, mat = 1;
  const tri = (a: V3, b: V3, c: V3, na: V3, nb = na, nc = na) => { for (const [p, n] of [[a, na], [b, nb], [c, nc]]) d.push(...p, ...n, mat, part); };
  const quad = (a: V3, b: V3, c: V3, e: V3) => { const n = norm(cross(sub(b, a), sub(c, a))); tri(a, b, c, n); tri(a, c, e, n); };
  /** a turned shape about x: points are [x, radius]; flat shows the facets */
  const lathe = (pts: [number, number][], seg: number, at: V3 = [0, 0, 0], flat = false, off = 0) => {
    const P = (q: [number, number], i: number): V3 => { const a = (i / seg) * Math.PI * 2 + off; return [q[0] + at[0], Math.cos(a) * q[1] + at[1], Math.sin(a) * q[1] + at[2]]; };
    const side = (k: number): [number, number] => { const [a, b] = [pts[k], pts[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    /** the normal at an end of a side: shared with the next side when the profile only bends there, its own at a corner */
    const end = (k: number, j: number): [number, number] => { const a = side(k); if (j < 0 || j + 1 >= pts.length) return a; const b = side(j); if (a[0] * b[0] + a[1] * b[1] < 0.9) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    for (let k = 0; k + 1 < pts.length; k++) {
      const [a, b] = [pts[k], pts[k + 1]], ea = end(k, k - 1), eb = end(k, k + 1);
      const N = (i: number, [nx, nr]: [number, number]): V3 => { const t = ((flat ? Math.floor(i) + 0.5 : i) / seg) * Math.PI * 2 + off; return [nx, Math.cos(t) * nr, Math.sin(t) * nr]; };
      for (let i = 0; i < seg; i++) {
        const a0 = N(i, ea), a1 = flat ? a0 : N(i + 1, ea), b0 = N(i, eb), b1 = flat ? b0 : N(i + 1, eb), p00 = P(a, i), p01 = P(a, i + 1), p10 = P(b, i), p11 = P(b, i + 1);
        tri(p00, p01, p11, a0, a1, b1); tri(p00, p11, p10, a0, b1, b0);
      }
    }
  };
  const box = (c: V3, h: V3, m: M3 = rotZ(0), at: V3 = [0, 0, 0]) => {
    const p = (x: number, y: number, z: number): V3 => add(app3(m, [c[0] + x * h[0], c[1] + y * h[1], c[2] + z * h[2]]), at);
    quad(p(-1, 1, -1), p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1)); quad(p(-1, -1, 1), p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1)); quad(p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), p(1, -1, 1));
    quad(p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), p(-1, -1, -1)); quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)); quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1));
  };
  /** a thin rod between two points */
  const rod = (a: V3, b: V3, r: number) => {
    const x = norm(sub(b, a)), y = norm(cross(x, Math.abs(x[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), z = cross(x, y), n = 8;
    const at = (o: V3, i: number): [V3, V3] => { const t = (i / n) * Math.PI * 2, q = add([y[0] * Math.cos(t), y[1] * Math.cos(t), y[2] * Math.cos(t)], z, Math.sin(t)); return [add(o, q, r), q]; };
    for (let i = 0; i < n; i++) { const [a0, n0] = at(a, i), [a1, n1] = at(a, i + 1), [b0] = at(b, i), [b1] = at(b, i + 1); tri(a0, a1, b1, n0, n1, n1); tri(a0, b1, b0, n0, n1, n0); }
  };
  // 0 hull
  part = 0; mat = F.foil; const oct = 0.56 / Math.cos(Math.PI / 8), o8 = Math.PI / 8;
  lathe([[-0.72, 0], [-0.72, oct - 0.03], [-0.69, oct], [0.69, oct], [0.72, oct - 0.03], [0.72, 0]], 8, [0, 0, 0], true, o8);
  mat = F.metal; lathe([[0.71, 0], [0.71, 0.44], [0.81, 0.44], [0.81, 0]], 40); lathe([[-0.83, 0], [-0.83, 0.5], [-0.71, 0.5], [-0.71, 0]], 40);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + o8; rod([-0.7, Math.cos(a) * oct * 1.005, Math.sin(a) * oct * 1.005], [0.7, Math.cos(a) * oct * 1.005, Math.sin(a) * oct * 1.005], 0.013); }
  mat = F.white; box([-0.1, 0.6, 0], [0.2, 0.055, 0.16]); box([0.0, -0.02, 0.575], [0.26, 0.2, 0.02]); box([0.1, 0.03, -0.575], [0.2, 0.17, 0.02]);
  mat = F.dark; box([0.35, 0.59, 0.12], [0.09, 0.09, 0.07]); box([-0.45, 0.585, -0.1], [0.07, 0.05, 0.1]);
  const tilt = rotZ(-0.5); { const s: [number, number][] = [[-0.17, 0], [-0.17, 0.05], [0.13, 0.05], [0.17, 0.07], [0.17, 0.055], [0.05, 0]]; const from = d.length; lathe(s, 20); for (let i = from; i < d.length; i += 8) { const p = add(app3(tilt, [d[i], d[i + 1], d[i + 2]]), [0.42, 0.68, -0.2]), n = app3(tilt, [d[i + 3], d[i + 4], d[i + 5]]); d.splice(i, 6, ...p, ...n); } }
  mat = F.metal; for (const y of [-1, 1]) for (const z of [-1, 1]) for (const x of [-0.6, 0.62]) lathe([[-0.05, 0], [-0.05, 0.035], [0.0, 0.018], [0.03, 0.018], [0.03, 0]], 10, [x, y * 0.4, z * 0.46]);
  rod([-0.1, -0.56, 0.1], [-0.25, -1.15, 0.25], 0.009); rod([-0.1, -0.56, -0.1], [-0.25, -1.15, -0.25], 0.009); mat = F.lamp; box([-0.1, 0.665, 0], [0.018, 0.012, 0.018]);
  // 1 tanks
  part = 1; for (const y of [-1, 1]) for (const z of [-1, 1]) { mat = F.silver; const c: [number, number][] = []; for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 24) * Math.PI; c.push([Math.cos(a) * 0.27 - 0.13, Math.sin(a) * 0.27]); } for (let i = 12; i <= 24; i++) { const a = Math.PI - (i / 24) * Math.PI; c.push([Math.cos(a) * 0.27 + 0.13, Math.sin(a) * 0.27]); } lathe(c, 32, [-1.02, y * 0.33, z * 0.33]); mat = F.metal; lathe([[-0.012, 0.268], [-0.012, 0.281], [0.012, 0.281], [0.012, 0.268]], 32, [-1.02, y * 0.33, z * 0.33]); rod([-1.02, y * 0.33, z * 0.06], [-0.8, y * 0.2, z * 0.04], 0.018); }
  mat = F.metal; rod([-1.4, 0, 0], [-0.8, 0, 0], 0.09);
  // 2 engine
  part = 2; mat = F.metal; lathe([[-1.42, 0], [-1.42, 0.15], [-1.2, 0.15], [-1.2, 0]], 28); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; rod([-1.22, Math.cos(a) * 0.14, Math.sin(a) * 0.14], [-1.5, Math.cos(a) * 0.17, Math.sin(a) * 0.17], 0.018); }
  mat = F.dark; const bell: [number, number][] = [], inner: [number, number][] = []; for (let i = 0; i <= 18; i++) { const t = i / 18, r = 0.1 + 0.27 * Math.sqrt(t); bell.push([-1.32 - 0.72 * t, r + 0.012]); inner.push([-1.32 - 0.72 * t, r - 0.012]); }
  lathe([...bell].reverse(), 48); lathe(inner, 48); lathe([[-2.04, 0.358], [-2.04, 0.382]], 48);
  // 3, 4 solar wings, in their own frame: they turn about z
  for (const [i, s] of [[3, 1], [4, -1]] as const) {
    part = i; mat = F.metal; rod([0, 0, s * 0.5], [0, 0, s * 1.12], 0.03); rod([-0.02, 0, s * 0.95], [0.4, 0, s * 1.12], 0.012); rod([-0.02, 0, s * 0.95], [-0.4, 0, s * 1.12], 0.012);
    for (let k = 0; k < 3; k++) { mat = F.solar; box([0, 0, s * (1.6 + k * 1.02)], [0.62, 0.011, 0.482]); mat = F.metal; box([0, -0.02, s * (1.6 + k * 1.02)], [0.03, 0.012, 0.5]); for (const x of [-0.45, 0.45]) if (k) box([x, 0, s * (1.09 + k * 1.02)], [0.05, 0.018, 0.022]); }
  }
  // 5 dish
  part = 5; mat = F.metal; lathe([[0.76, 0], [0.76, 0.13], [0.96, 0.13], [0.96, 0]], 24); mat = F.white;
  const cap: [number, number][] = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.asin(0.74 / 0.95); cap.push([1.88 - 0.95 * Math.cos(a), 0.95 * Math.sin(a)]); }
  lathe(cap, 56, [-0.012, 0, 0]); lathe([...cap].reverse(), 56, [0.012, 0, 0]); lathe([[cap[16][0] + 0.012, 0.735], [cap[16][0] - 0.012, 0.745]], 56);
  mat = F.dark; lathe([[1.47, 0], [1.47, 0.055], [1.57, 0.04], [1.57, 0]], 20); mat = F.metal; for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; rod([1.2, Math.cos(a) * 0.62, Math.sin(a) * 0.62], [1.52, Math.cos(a) * 0.05, Math.sin(a) * 0.05], 0.012); }
  return new Float32Array(d);
}

export interface PartAt { off: V3; spin: M3 }
export interface ShipState { on: number; at: V3; rot: V3; tilt: number; burn: number; parts: PartAt[]; glow: number[] }
const SZ = 2048;

/** ship space to world space for the whole probe */
export const shipFrame = (rot: V3): M3 => {
  const cy = Math.cos(rot[0]), sy = Math.sin(rot[0]), cz = Math.cos(rot[1]), sz = Math.sin(rot[1]), cx = Math.cos(rot[2]), sx = Math.sin(rot[2]);
  return mul3(mul3([cy, 0, -sy, 0, 1, 0, sy, 0, cy], [cz, -sz, 0, sz, cz, 0, 0, 0, 1]), [1, 0, 0, 0, cx, -sx, 0, sx, cx]);
};

export class Ship {
  private p: Prog; private va: WebGLVertexArrayObject; private n = 0; private sf: WebGLFramebuffer; private st: WebGLTexture;
  constructor(private g: Gl) {
    const gl = g.gl, v = build(); this.n = v.length / 8; this.p = g.program(vert, frag); this.va = gl.createVertexArray()!; gl.bindVertexArray(this.va);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); });
    this.st = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.st); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SZ, SZ);
    for (const [k, x] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    this.sf = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.st, 0);
  }
  /** where a part's middle is in the world */
  static place(s: ShipState, i: number): V3 { return add(add(app3(shipFrame(s.rot), CENTER[i]), s.parts[i].off), s.at); }
  /** Draws the shadow map first, then the probe into the open picture. `resume` rebinds the picture. */
  draw(cam: Cam, s: ShipState, sun: V3, planet: V3, air: V3, T: number, resume: () => void) {
    const { gl } = this.g, { p, u } = this.p, B = shipFrame(s.rot), M: number[] = [], N: number[] = [], wing = rotZ(-s.tilt);
    for (let i = 0; i < 6; i++) { const m = mul3(s.parts[i].spin, i === 3 || i === 4 ? mul3(B, wing) : B), c = Ship.place(s, i), own = i === 3 || i === 4 ? app3(m, [0, 0, CENTER[i][2]]) : app3(m, CENTER[i]); M.push(...mat4(m, sub(c, own))); N.push(...m); }
    const w = norm(sun), r = 6.6, x = norm(cross(w, [0, 1, 0.01])), y = cross(x, w), L = [x[0] / r, y[0] / r, -w[0] / 12, 0, x[1] / r, y[1] / r, -w[1] / 12, 0, x[2] / r, y[2] / r, -w[2] / 12, 0, -(x[0] * s.at[0] + x[1] * s.at[1] + x[2] * s.at[2]) / r, -(y[0] * s.at[0] + y[1] * s.at[1] + y[2] * s.at[2]) / r, (w[0] * s.at[0] + w[1] * s.at[1] + w[2] * s.at[2]) / 12, 1];
    gl.useProgram(p); gl.bindVertexArray(this.va); gl.uniformMatrix4fv(u['M'], false, M); gl.uniformMatrix3fv(u['N'], false, N); gl.uniformMatrix4fv(u.L, false, L);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.uniform1i(u.S, 2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.viewport(0, 0, SZ, SZ); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(u.shade, 1); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.5, 6); gl.drawArrays(gl.TRIANGLES, 0, this.n); gl.disable(gl.POLYGON_OFFSET_FILL);
    resume(); gl.useProgram(p); gl.bindVertexArray(this.va); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.st);
    const v = view(cam, this.g.W / this.g.H, 0.2, 120); gl.uniformMatrix4fv(u.VP, false, v.m); gl.uniform1f(u.shade, 0);
    gl.uniform3fv(u.eye, cam.ro); gl.uniform3fv(u.sun, w); gl.uniform3fv(u.planet, norm(planet)); gl.uniform3fv(u.air, air); gl.uniform1f(u.burn, s.burn); gl.uniform1f(u.T, T); gl.uniform3f(u.glow, s.glow[0], s.glow[1], s.glow[2]);
    gl.drawArrays(gl.TRIANGLES, 0, this.n);
  }
  static inverse = (rot: V3) => t3(shipFrame(rot));
}
