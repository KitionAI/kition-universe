import cv from './glsl/city.vert?raw';
import cf from './glsl/city.frag?raw';
import nf from './glsl/night.frag?raw';
import { type Gl, type Prog, TRI } from './core';
import { type Cam, rng, view } from './math';

export const BW = 53, BH = 50, OX = 26, OZ = 40; // blocks, and where block (0, 0) sits
const DARK = 1e6;

export class City {
  private c: Prog; private n: Prog; private va: WebGLVertexArrayObject; private count: number; private tex: WebGLTexture;
  /** city time at which each block gets its power */
  power = new Float32Array(BW * BH).fill(DARK);
  constructor(private g: Gl) {
    const gl = g.gl; this.c = g.program(cv, cf); this.n = g.program(TRI, nf);
    const v: number[] = [], h = 0.5, F = (n: number[], ...q: number[][]) => [0, 1, 2, 0, 2, 3].forEach((i) => v.push(...q[i], ...n));
    F([0, 1, 0], [-h, 1, -h], [-h, 1, h], [h, 1, h], [h, 1, -h]); F([1, 0, 0], [h, 0, -h], [h, 1, -h], [h, 1, h], [h, 0, h]); F([-1, 0, 0], [-h, 0, h], [-h, 1, h], [-h, 1, -h], [-h, 0, -h]); F([0, 0, 1], [h, 0, h], [h, 1, h], [-h, 1, h], [-h, 0, h]); F([0, 0, -1], [-h, 0, -h], [-h, 1, -h], [h, 1, -h], [h, 0, -h]);
    const r = rng(4242), I: number[] = [];
    for (let z = -40; z <= 9; z++) for (let x = -26; x <= 26; x++) {
      if (Math.abs(z + 7.3 + Math.sin(x * 0.32) * 0.9) < 1.3) continue; // the river
      const a = Math.hypot((x - 1.5) / 5.2, (z + 2.2) / 3.4), b = Math.hypot((x + 13) / 4, (z + 19) / 4), core = Math.exp(-a * a) + 0.7 * Math.exp(-b * b), far = z < -14;
      const n = far ? 1 : r() < 0.3 ? 1 : 2, m = far ? (r() < 0.5 ? 1 : 2) : r() < 0.3 ? 1 : 2; if (!far && r() < 0.05) continue;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const cw = 0.74 / n, cd = 0.74 / m; let t = 0.1 + r() * 0.24 + Math.pow(r(), 3) * 2.7 * core + core * 0.35 * r(); if (r() < 0.1) t *= 0.4;
        const w = cw * (0.66 + r() * 0.27), d = cd * (0.66 + r() * 0.27), px = x - 0.37 + cw * (i + 0.5), pz = z - 0.37 + cd * (j + 0.5); I.push(px, pz, w, d, t, r(), x, z);
        if (t > 0.9 && r() < 0.7) I.push(px, pz, w * 0.62, d * 0.62, t * (1.12 + r() * 0.2), r(), x, z);
      }
    }
    this.count = I.length / 8; this.va = gl.createVertexArray()!; gl.bindVertexArray(this.va);
    const buf = (d: number[], s: number, at: number[][], div: number) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); at.forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, s * 4, o * 4); gl.vertexAttribDivisor(l, div); }); };
    buf(v, 6, [[0, 3, 0], [1, 3, 3]], 0); buf(I, 8, [[2, 4, 0], [3, 4, 4]], 1);
    this.tex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, BW, BH); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    this.upload();
  }
  reset() { this.power.fill(DARK); this.upload(); }
  upload() { const gl = this.g.gl; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BW, BH, gl.RED, gl.FLOAT, this.power); }
  draw(cam: Cam, T: number, glow: number) {
    const { gl } = this.g, v = view(cam, this.g.W / this.g.H, 0.3, 80);
    gl.disable(gl.DEPTH_TEST); gl.useProgram(this.n.p); let u = this.n.u; gl.uniform2f(u.R, this.g.W, this.g.H); gl.uniform3fv(u.cw, v.w); gl.uniform3fv(u.cu, v.u); gl.uniform3fv(u.cv, v.v); gl.uniform1f(u.fl, cam.fl); gl.uniform1f(u.T, T); gl.uniform1f(u.lights, glow); this.g.tri();
    gl.enable(gl.DEPTH_TEST); gl.useProgram(this.c.p); gl.bindVertexArray(this.va); u = this.c.u; gl.uniformMatrix4fv(u.M, false, v.m); gl.uniform3fv(u.eye, cam.ro); gl.uniform1f(u.T, T); gl.uniform1f(u.lights, glow);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u.P, 3);
    gl.uniform1f(u.gnd, 1); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, 1); gl.uniform1f(u.gnd, 0); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, this.count);
  }
}
