import frag from './glsl/space.frag?raw';
import { type Gl, type Prog, TRI } from './core';
import { type Cam, type M3, type V3, mul3, norm, rgb, rotX, rotY, view } from './math';

export interface Look { colors: [string, string, string]; k: [number, number, number, number]; ring?: boolean }
export interface PlanetAt { i: number; c: V3; r: number; lit: number; beat?: number }
export interface SpaceState { sun: V3; planets: PlanetAt[]; near: number; cut: number; core: number; wave: number; burn: number }

export class Space {
  private p: Prog;
  private col: V3[][];
  constructor(private g: Gl, private looks: Look[]) { this.p = g.program(TRI, frag); this.col = looks.map((l) => l.colors.map(rgb)); }
  draw(cam: Cam, s: SpaceState, shipM: M3, shipAt: V3, T: number) {
    const { gl } = this.g, { p, u } = this.p, [w, h] = this.g.bgSize, v = view(cam, w / h, 0.1, 10), P = s.planets;
    this.g.background(() => {
      gl.useProgram(p); gl.uniform2f(u.R, w, h); gl.uniform1f(u.T, T); gl.uniform1f(u.fl, cam.fl); gl.uniform2fv(u.sh, cam.sh);
      gl.uniform3fv(u.ro, cam.ro); gl.uniform3fv(u.cw, v.w); gl.uniform3fv(u.cu, v.u); gl.uniform3fv(u.cv, v.v); gl.uniform3fv(u.sun, norm(s.sun));
      gl.uniform1i(u.n, P.length); gl.uniform1i(u.near, P.findIndex((q) => q.i === s.near));
      if (P.length) {
        gl.uniform4fv(u.C, P.flatMap((q) => [...q.c, q.r]));
        gl.uniform3fv(u.lo, P.flatMap((q) => this.col[q.i][0])); gl.uniform3fv(u.mi, P.flatMap((q) => this.col[q.i][1])); gl.uniform3fv(u.hi, P.flatMap((q) => this.col[q.i][2]));
        gl.uniform4fv(u.K, P.flatMap((q) => this.looks[q.i].k)); gl.uniform4fv(u.E, P.flatMap((q) => [q.i * 3.7 + 1.3, this.looks[q.i].ring ? 1 : 0, q.lit, q.beat ?? 0]));
      }
      gl.uniform1f(u.cut, s.cut); gl.uniform1f(u.core, s.core); gl.uniform1f(u.wave, s.wave); gl.uniform1f(u.burn, s.burn);
      // the octant that opens faces the camera
      gl.uniformMatrix3fv(u.PB, false, mul3(rotY(0.74), rotX(-0.46))); gl.uniformMatrix3fv(u.SB, false, shipM); gl.uniform3fv(u.so, shipAt);
      this.g.tri();
    });
  }
}
