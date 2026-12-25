// Draws one moment of the game. Everything is a square or a dot; the shaders make worlds of them.
import { Gl, TRI, type Prog } from './gl/core';
import bake from './glsl/bake.frag?raw';
import back from './glsl/back.frag?raw';
import bodyV from './glsl/body.vert?raw';
import bodyF from './glsl/body.frag?raw';
import { ALL, icons, light, type KitWorld } from './kits';

/** x, y, r in the world; tier (+100 not met yet, +300 a shock wave); angle, own turn, glow (below 0: danger), how solid */
export interface Item { x: number; y: number; r: number; t: number; a?: number; spin?: number; glow?: number; alpha?: number; kit?: KitWorld; near?: { x: number; y: number; r: number }[] }
export interface View { cx: number; cy: number; s: number }
export interface Scene { items: Item[]; suns: { x: number; y: number; r: number; k: number }[]; view: View; T: number; turn: number; danger: number; ring: number; hole: { x: number; y: number; r: number; k: number }; fade: number; white: number; rewind: number; bloom: number }
const MAX = 110, DOTS = 1600, F = 24;

export class Draw {
  g: Gl; dpr: number; private body: Prog; private back: Prog; private dot: Prog; private maps: WebGLTexture; private sky!: WebGLTexture; private marks: WebGLTexture; private va: WebGLVertexArrayObject; private vb: WebGLBuffer; private da: WebGLVertexArrayObject; private db: WebGLBuffer;
  private data = new Float32Array(MAX * F); private dots = new Float32Array(DOTS * 9); private live = 0; private at = 0; private todo: (() => void)[] = [];
  constructor(public canvas: HTMLCanvasElement) {
    this.g = new Gl(canvas); this.g.samples = 0; this.dpr = Math.min(devicePixelRatio || 1, 2); const { gl } = this.g;
    this.body = this.g.program(bodyV, bodyF); this.back = this.g.program(TRI, back);
    this.dot = this.g.program('layout(location=0) in vec4 p; layout(location=1) in vec4 c; uniform vec4 cam; uniform vec2 R; out vec4 k; void main() { k = c * p.w; gl_Position = vec4((cam.xy + p.xy * cam.z) / R * 2. - 1., 0., 1.); gl_PointSize = max(p.z * cam.z, 1.5); }', 'in vec4 k; out vec4 o; void main() { float d = length(gl_PointCoord - .5) * 2.; o = vec4(k.rgb * (smoothstep(1., .0, d) * .5 + smoothstep(.4, .1, d)), 0.); }');
    this.vb = gl.createBuffer()!; this.va = gl.createVertexArray()!; gl.bindVertexArray(this.va); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, i * 16); gl.vertexAttribDivisor(i, 1); }
    this.db = gl.createBuffer()!; this.da = gl.createVertexArray()!; gl.bindVertexArray(this.da); gl.bindBuffer(gl.ARRAY_BUFFER, this.db); gl.bufferData(gl.ARRAY_BUFFER, DOTS * 32, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); } gl.bindVertexArray(null);
    this.marks = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.marks); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    void icons().then((c) => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.marks); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE0); });
    // the maps are painted once, one a frame, so the page answers while it happens
    const p = this.g.program(TRI, bake), f = gl.createFramebuffer()!, W = 1024; this.maps = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.maps); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 11, gl.RGBA8, W, W / 2, 12);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    this.todo.push(() => { const N = 1536, t = (this.sky = gl.createTexture()!); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, this.g.half ? gl.RGBA16F : gl.RGBA8, N, N); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, N, N); gl.useProgram(this.back.p); gl.uniform1i(this.back.u.mode, 0); this.g.tri(); });
    for (let i = 0; i < 12; i++) this.todo.push(() => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.maps, 0, i); gl.viewport(0, 0, W, W / 2); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.useProgram(p.p); gl.uniform1i(p.u.t, i); this.g.tri(); if (i === 11) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.maps); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } });
  }
  /** Paints one map; false when there is nothing left to paint. */
  prepare() { this.todo.shift()?.(); return this.todo.length > 0; }

  /** A spark: place, speed, size, seconds, colour. */
  spark(x: number, y: number, vx: number, vy: number, size: number, sec: number, c: number[]) { const i = this.at * 9; this.at = (this.at + 1) % DOTS; this.dots.set([x, y, vx, vy, size, sec, c[0], c[1], c[2]], i); this.live = Math.max(this.live, this.at || DOTS); }
  private sparks(dt: number, pull: { x: number; y: number; k: number; r: number }) {
    const d = this.dots, out = new Float32Array(this.live * 8); let n = 0; const drag = Math.exp(-dt * 1.9);
    for (let i = 0; i < this.live; i++) { const k = i * 9; if (d[k + 5] <= 0) continue; d[k + 5] -= dt; if (pull.k) { const dx = pull.x - d[k], dy = pull.y - d[k + 1], q = Math.max(Math.hypot(dx, dy), 0.05); if (Math.hypot(dx, dy) < pull.r) { d[k + 5] = 0; continue; } d[k + 2] += (dx / q) * pull.k * dt; d[k + 3] += (dy / q) * pull.k * dt; } d[k + 2] *= drag; d[k + 3] *= drag; d[k] += d[k + 2] * dt; d[k + 1] += d[k + 3] * dt; out.set([d[k], d[k + 1], d[k + 4], Math.min(1, Math.max(0, d[k + 5]) * 1.8), d[k + 6], d[k + 7], d[k + 8], 1], n * 8); n++; }
    return { out, n };
  }
  /** One picture: of the window, or, for a result to keep, of a size of its own. */
  frame(s: Scene, dt: number, own?: { w: number; h: number }) {
    const { gl } = this.g, D = own ? 1 : this.dpr, w = own?.w ?? Math.round(innerWidth * D), h = own?.h ?? Math.round(innerHeight * D), cam = [s.view.cx * D, h - s.view.cy * D, s.view.s * D, 0]; this.g.size(w, h);
    this.g.background(() => { const { p, u } = this.back; gl.disable(gl.BLEND); gl.useProgram(p); gl.uniform1i(u.mode, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sky); gl.uniform1i(u.S, 0); gl.uniform4fv(u.cam, cam); gl.uniform2f(u.R, w, h); gl.uniform1f(u.T, s.T); gl.uniform1f(u.turn, s.turn); gl.uniform1f(u.danger, s.danger); gl.uniform1f(u.ring, s.ring); gl.uniform4f(u.hole, s.hole.x, s.hole.y, s.hole.r, s.hole.k); this.g.tri(); });
    this.g.begin(true); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const n = Math.min(s.items.length, MAX), d = this.data; d.fill(0, 0, n * F);
    for (let i = 0; i < n; i++) { const q = s.items[i], o = i * F; d[o] = q.x; d[o + 1] = q.y; d[o + 2] = q.r; d[o + 3] = q.t; d[o + 4] = q.a ?? 0; d[o + 5] = q.spin ?? 0; d[o + 6] = q.glow ?? 0; d[o + 7] = q.alpha ?? 1; q.near?.forEach((k, j) => { d[o + 8 + j * 4] = (k.x - q.x) / q.r; d[o + 9 + j * 4] = (k.y - q.y) / q.r; d[o + 10 + j * 4] = k.r / q.r; }); const c = q.kit ? light(q.kit.hue) : [0, 0, 0]; d[o + 11] = c[0]; d[o + 15] = c[1]; d[o + 19] = c[2]; d[o + 23] = q.kit ? ALL.indexOf(q.kit.id) + q.kit.dye * 0.99 : -1; }
    if (n) {
      const { p, u } = this.body; gl.useProgram(p); gl.bindVertexArray(this.va); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, n * F); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.maps); gl.uniform1i(u.G, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.marks); gl.uniform1i(u.I, 1); gl.uniform4fv(u.cam, cam); gl.uniform2f(u.R, w, h); gl.uniform1f(u.T, s.T); gl.uniform3f(u.L, -0.47, 0.6, 0.647);
      const su = new Float32Array(16); s.suns.slice(0, 4).forEach((k, i) => su.set([k.x, k.y, k.r, k.k], i * 4)); gl.uniform4fv(u['suns'], su); gl.uniform1i(u.ns, Math.min(4, s.suns.length)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
    const q = this.sparks(dt, { x: s.hole.x, y: s.hole.y, k: s.hole.r > 0.001 ? 3 : 0, r: s.hole.r * 2.6 });
    if (q.n && !own) { const { p, u } = this.dot; gl.useProgram(p); gl.bindVertexArray(this.da); gl.bindBuffer(gl.ARRAY_BUFFER, this.db); gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.out, 0, q.n * 8); gl.uniform4fv(u.cam, cam); gl.uniform2f(u.R, w, h); gl.drawArrays(gl.POINTS, 0, q.n); }
    gl.disable(gl.BLEND); gl.bindVertexArray(null); this.g.end(s);
  }
}
