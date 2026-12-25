// Draws one moment of the game. Everything is a square, a band or a dot; the shaders make worlds of them.
import { Gl, TRI, type Prog } from './gl/core';
import { N, type V3 } from './camera';
import cam from './glsl/cam.glsl?raw';
import worldG from './glsl/world.glsl?raw';
import bake from './glsl/bake.frag?raw';
import back from './glsl/back.frag?raw';
import bodyV from './glsl/body.vert?raw';
import bodyF from './glsl/body.frag?raw';
import starV from './glsl/star.vert?raw';
import trailV from './glsl/trail.vert?raw';
import dustV from './glsl/dust.vert?raw';
import grain from './glsl/grain.frag?raw';
import gasF from './glsl/gas.frag?raw';
import tubeF from './glsl/tube.frag?raw';
import flowV from './glsl/flow.vert?raw';
import figV from './glsl/fig.vert?raw';
import { ALL, icons, light as light_, type KitWorld } from './kits';
import { LAWS, WILDS, type Gas, type Kind, type Wild } from './cosmos';

/** x, y, r in the world; tier (+100 not met yet, +300 a shock wave); angle, own turn, glow (below 0: danger), how solid */
export interface Item { x: number; y: number; z?: number; r: number; t: number; a?: number; spin?: number; glow?: number; alpha?: number; kit?: KitWorld; /** colour, and how much of it, of a world that is no kit */ hue?: string; dye?: number; /** ground made for its universe */ wild?: Wild; near?: { x: number; y: number; r: number }[]; /** where its light comes from */ light?: V3; /** x, y and r are pixels of the window */ flat?: boolean; /** behind the hole: drawn with it, along bent light */ far?: boolean }
export interface Trail { a: number; ph: number; span: number; k: number; hue: number[]; wide: number; lean: [number, number] }
export interface View { eye: V3; turn: number[]; /** middle of the picture and focal length, in pixels of the window */ cx: number; cy: number; f: number }
/** What only the flight has: gas, stars that pass, its law, the figures of stars, and the way between two universes. */
export interface Deep { gas: Gas[]; /** all of the gas is behind the hole */ shut?: boolean; go: V3; flow: number; star: number[]; law: Kind['law']; n: V3; /** twelve numbers for a star or a line, see fig.vert */ figs: number[]; tube: { p: number; k: number; from: string; to: string; end: string } | null }
export interface Scene { deep?: Deep; items: Item[]; trails: Trail[]; suns: { x: number; y: number; r: number; k: number }[]; view: View; T: number; danger: number; ring: number; hole: { x: number; y: number; z?: number; r: number }; /** what is in the middle hides what is behind it */ core: number; belt: [number, number, number, number]; sun: number[]; /** light on the dark side */ fill: number; dim: number; stars: number; warp: number; fade: number; white: number; rewind: number; bloom: number }
const MAX = 110, DOTS = 1600, F = 28, STARS = 9000, DUST = 7000, SEG = 96, FARS = 12, FLOW = 5200, FIGS = 1400, GRAIN = 64, WHITE = [1, 1, 1];
/** The sky at home. */
export const HOME = { seed: 0, clouds: 4, pal: [0.045, 0.085, 0.25, 0.24, 0.13, 0.27, 1, 0.6, 0.3, 0.95, 0.22, 0.3, 0.16, 0.07, 0.42, 0.1, 0.62, 0.66, 0.07, 0.12, 0.46, 1, 0.5, 0.16, 0.42, 0.07, 0.22, 0.42, 0.3, 1, 0.05, 0.2, 0.46] };
export type Sky = typeof HOME;
export const skyOf = (k: Kind, seed: number): Sky => ({ seed, clouds: k.clouds.length, pal: [...k.band, ...k.clouds.flat(), ...Array<string>(8).fill('#000000')].slice(0, 11).flatMap(light_) });
const known = new Map<string, number[]>(), light = (h: string) => { let c = known.get(h); if (!c) known.set(h, (c = light_(h))); return c; };
const rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

export class Draw {
  g: Gl; dpr: number; private body: Prog; private back: Prog; private dot: Prog; private star: Prog; private trail: Prog; private dust: Prog; private maps: WebGLTexture; private bake: Prog; private sky!: WebGLTexture; private marks: WebGLTexture; private va; private da; private sa; private ta; private ua;
  private data = new Float32Array(MAX * F); private dots = new Float32Array(DOTS * 9); private live = 0; private at = 0; private todo: (() => void)[] = []; private gas: Prog; private tube: Prog; private flow: Prog; private fig: Prog; private ga; private lumps: WebGLTexture; private paper: WebGLFramebuffer; private wide_: number; private fa;
  constructor(public canvas: HTMLCanvasElement) {
    this.g = new Gl(canvas); this.g.samples = 0; this.dpr = Math.min(devicePixelRatio || 1, 2); const { gl } = this.g, glow = 'in vec4 k; out vec4 o; void main() { float d = length(gl_PointCoord - .5) * 2.; o = vec4(k.rgb * (smoothstep(1., .0, d) * .5 + smoothstep(.4, .1, d)), 0.); }';
    this.body = this.g.program(cam + bodyV, cam + worldG + bodyF); this.back = this.g.program(TRI, cam + worldG + back);
    this.dot = this.g.program(`${cam}layout(location=0) in vec4 p; layout(location=1) in vec4 c; out vec4 k; void main() { k = c * p.w; vec4 q = clip((vec3(p.xy, 0.) - eye) * V); gl_Position = q; gl_PointSize = max(p.z * lens.z / max(q.w, .1), 1.5); }`, glow);
    this.star = this.g.program(cam + starV, 'in vec2 q; flat in vec4 k; out vec4 o; void main() { float d = k.a > .5 ? abs(q.y) : length(q), e = k.a > .5 ? smoothstep(1., .55, abs(q.x)) * (.5 + .5 * q.x) : 1.; o = vec4(k.rgb * (exp(-d * d * 5.) - .0067) * e, 0.); }');
    this.trail = this.g.program(cam + trailV, 'in float f, e; flat in vec3 col; out vec4 o; void main() { o = vec4(col * f * (exp(-e * e * 14.) + .25 * exp(-e * e * 3.)), 0.); }'); this.dust = this.g.program(cam + dustV, glow);
    this.gas = this.g.program(TRI, cam + gasF); this.tube = this.g.program(TRI, cam + tubeF); this.flow = this.g.program(cam + flowV, 'in vec2 q; flat in vec4 k; out vec4 o; void main() { float d = k.a > .5 ? abs(q.y) : length(q), e = k.a > .5 ? smoothstep(1., .0, abs(q.x)) : 1.; o = vec4(k.rgb * (exp(-d * d * 5.) - .0067) * e, 0.); }');
    this.fig = this.g.program(cam + figV, 'in vec2 q; flat in vec4 k; out vec4 o; void main() { float d = length(vec2(q.x - clamp(q.x, 0., k.a), q.y)); o = vec4(k.rgb * max(exp(-d * d * 26.) * 1.3 + exp(-d * d * 4.) * .26 - .006, 0.), 0.); }');
    /** a buffer of numbers, cut into attributes; each instance takes one step when `one` is 1 */
    const array = (sizes: number[], n: number, one: number, fill?: Float32Array) => { const b = gl.createBuffer()!, v = gl.createVertexArray()!, w = sizes.reduce((s, k) => s + k, 0); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (fill) gl.bufferData(gl.ARRAY_BUFFER, fill, gl.STATIC_DRAW); else gl.bufferData(gl.ARRAY_BUFFER, n * w * 4, gl.DYNAMIC_DRAW); let o = 0; sizes.forEach((k, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, w * 4, o); gl.vertexAttribDivisor(i, one); o += k * 4; }); gl.bindVertexArray(null); return { v, b }; };
    this.va = array([4, 4, 4, 4, 4, 4, 4], MAX, 1); this.da = array([4, 4], DOTS, 0); this.ta = array([4, 4, 4], 24, 1); this.ga = array([4, 4, 4], FIGS, 1);
    { // stars: everywhere, and more of them along the galaxy
      const r = rnd(7), d = new Float32Array(STARS * 6), G = [0.34, 0.8, -0.5].map((x) => x / Math.hypot(0.34, 0.8, 0.5)); for (let i = 0; i < STARS; i++) { const z = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - z * z); let v = [s * Math.cos(a), s * Math.sin(a), z]; if (i % 5 < 3) { const b = v[0] * G[0] + v[1] * G[1] + v[2] * G[2], k = b * (1 - 0.22 * r()); v = v.map((x, j) => x - G[j] * k); const l = Math.hypot(...v); v = v.map((x) => x / l); } d.set([v[0], v[1], v[2], r() ** 12, r() ** 1.6, r()], i * 6); } this.sa = array([4, 2], STARS, 1, d); const fl = new Float32Array(FLOW * 6); for (let i = 0; i < FLOW; i++) fl.set([r(), r(), r(), r() ** 9, r(), r()], i * 6); this.fa = array([4, 2], FLOW, 1, fl);
      const u = new Float32Array(DUST * 8); for (let i = 0; i < DUST; i++) { const g = Math.sqrt(-2 * Math.log(r() + 1e-6)) * Math.cos(r() * 6.2832); u.set([r(), r(), i < DUST - 500 ? g : r(), r() ** 3, 0, 0, r(), i < DUST - 500 ? 0 : 1], i * 8); } this.ua = array([4, 4], DUST, 0, u);
    }
    const tex = (kind: number, list: [number, number][]) => { for (const [k, v] of list) gl.texParameteri(kind, k, v); };
    this.marks = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.marks); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    void icons().then((c) => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.marks); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); tex(gl.TEXTURE_2D, [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]); gl.activeTexture(gl.TEXTURE0); });
    // the maps and the sky are painted once, one a frame, so the page answers while it happens
    this.bake = this.g.program(TRI, bake); const pg = this.g.program(TRI, grain), f = (this.paper = gl.createFramebuffer()!), wide = 1024, S = (this.wide_ = Math.min(innerWidth, innerHeight) < 600 ? 768 : 1024); this.maps = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.maps); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 11, gl.RGBA8, wide, wide / 2, 12 + WILDS);
    tex(gl.TEXTURE_2D_ARRAY, [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]);
    this.sky = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.sky); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 1, this.g.half ? gl.RGBA16F : gl.RGBA8, S, S); tex(gl.TEXTURE_CUBE_MAP, [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]);
    this.paint(HOME);
    this.lumps = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_3D, this.lumps); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, GRAIN, GRAIN, GRAIN); tex(gl.TEXTURE_3D, [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]);
    for (let i = 0; i < 4; i++) this.todo.push(() => { gl.bindTexture(gl.TEXTURE_3D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, GRAIN, GRAIN); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.useProgram(pg.p); for (let j = (i * GRAIN) / 4; j < ((i + 1) * GRAIN) / 4; j++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.lumps, 0, j); gl.uniform1f(pg.u.slice, (j + 0.5) / GRAIN); this.g.tri(); } });
    for (let i = 0; i < 12; i++) this.map(i); this.mip();
  }
  private map(i: number, w?: Wild) { this.todo.push(() => { const { gl } = this.g, { p, u } = this.bake; gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.paper); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.maps, 0, i); gl.viewport(0, 0, 1024, 512); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.useProgram(p); gl.uniform1i(u.t, i); if (w) { gl.uniform1i(u.way, w.way); gl.uniform1f(u.sd, w.seed); ['ca', 'cb', 'cc', 'cg'].forEach((k, j) => gl.uniform3fv(u[k], light(w.ink[j]))); } this.g.tri(); }); }
  private mip() { this.todo.push(() => { const { gl } = this.g; gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.maps); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }); }
  /** Paints the ground of a universe, one world a picture. */
  worlds(L: Wild[]) { L.forEach((w, i) => this.map(12 + i, w)); if (L.length) this.mip(); }
  /** Every kind of texture has its own unit, always. */
  private units({ p, u }: Prog) { const { gl } = this.g; gl.useProgram(p); gl.uniform1i(u.G, 0); gl.uniform1i(u.I, 1); gl.uniform1i(u.S, 2); gl.uniform1i(u.Q, 3); }
  /** Paints another sky, a quarter of a side at a time; `prepare` does the work. */
  paint(sky: Sky) {
    const { gl } = this.g, S = this.wide_, h = S / 2; for (let i = 0; i < 24; i++) this.todo.push(() => { const { u } = this.back; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.paper); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + (i >> 2), this.sky, 0); gl.viewport(0, 0, S, S); gl.enable(gl.SCISSOR_TEST); gl.scissor((i & 1) * h, ((i >> 1) & 1) * h, h, h); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); this.units(this.back); gl.uniform1i(u.mode, 0); gl.uniform1i(u.face, i >> 2); gl.uniform3fv(u.pal, sky.pal); gl.uniform1f(u.seed, sky.seed); gl.uniform1i(u.nc, sky.clouds); this.g.tri(); gl.disable(gl.SCISSOR_TEST); });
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
  private pack(q: Item, h: number, D: number, d: Float32Array, o: number) {
    const L = q.light ?? (q.t % 100 === 10 ? [1, 1, 1] : [-0.47, 0.6, 0.647]); d.fill(0, o, o + F); d.set(q.flat ? [q.x * D, h - q.y * D, q.r * D, q.t + 1000] : [q.x, q.y, q.r, q.t], o); d.set([q.a ?? 0, q.spin ?? 0, q.glow ?? 0, q.alpha ?? 1, q.z ?? 0, L[0], L[1], L[2]], o + 4); q.near?.forEach((k, j) => { d[o + 12 + j * 4] = (k.x - q.x) / q.r; d[o + 13 + j * 4] = (k.y - q.y) / q.r; d[o + 14 + j * 4] = k.r / q.r; });
    const w = q.wild; if (w) { const glow = light(w.ink[3]), air = light(w.ink[2]); for (let j = 0; j < 3; j++) { d[o + 12 + j] = (air[j] * 0.7 + glow[j] * 0.3) * w.air; d[o + 16 + j] = glow[j] * 2.4; } d.set([...w.ring, +w.hollow], o + 20); d.set([w.shine, w.day, w.lean], o + 24); }
    const c = q.kit ? light(q.kit.hue) : q.hue ? light(q.hue) : [0, 0, 0]; d[o + 15] = c[0]; d[o + 19] = c[1]; d[o + 23] = c[2]; d[o + 27] = q.kit ? ALL.indexOf(q.kit.id) + q.kit.dye * 0.99 : q.hue ? 16 + (q.dye ?? 0.5) * 0.99 : -1;
  }
  /** One picture: of the window, or, for a result to keep, of a size of its own. */
  frame(s: Scene, dt: number, own?: { w: number; h: number }) {
    const { gl } = this.g, D = own ? 1 : this.dpr, w = own?.w ?? Math.round(innerWidth * D), h = own?.h ?? Math.round(innerHeight * D), hole = [s.hole.x, s.hole.y, s.hole.z ?? 0, s.hole.r], deep = s.deep, tint = deep?.star ?? WHITE, core = [0, 0, 0, s.core]; this.g.size(w, h);
    const eye = (q: Prog) => { this.units(q); const { u } = q; gl.uniformMatrix3fv(u.V, false, s.view.turn); gl.uniform3fv(u.eye, s.view.eye); gl.uniform3f(u.lens, s.view.cx * D, h - s.view.cy * D, s.view.f * D); gl.uniform2f(u.R, w, h); gl.uniform1f(u.T, s.T); return u; };
    const worlds = (u: Prog['u']) => { const su = new Float32Array(16); s.suns.slice(0, 4).forEach((k, i) => su.set([k.x, k.y, k.r, k.k], i * 4)); gl.uniform4fv(u.suns, su); gl.uniform1i(u.ns, Math.min(4, s.suns.length)); gl.uniform3fv(u.K, s.sun); gl.uniform1f(u.fill, s.fill); };
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.sky); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.marks); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.maps);
    const far = s.items.filter((q) => q.far).slice(-FARS), front = s.items.filter((q) => !q.far).slice(0, MAX);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_3D, this.lumps); gl.activeTexture(gl.TEXTURE0);
    if (deep?.tube) { const t = deep.tube; this.g.background(() => { gl.disable(gl.BLEND); const u = eye(this.tube); gl.uniform1f(u.p, t.p); gl.uniform1f(u.k, t.k); gl.uniform3fv(u.ca, light(t.from)); gl.uniform3fv(u.cb, light(t.to)); gl.uniform3fv(u.cc, light(t.end)); this.g.tri(); }); this.g.begin(true); this.g.end({ ...s, law: 0 }); return; }
    const gas = (deep?.gas ?? []).slice(0, 4); if (gas.length) this.g.small(0.42, () => { const u = eye(this.gas), P = new Float32Array(64); gas.forEach((q, i) => P.set([...q.p, q.r, ...light(q.hue[0]), q.galaxy ? 1 : 0, ...light(q.hue[1]), q.seed, ...q.n, q.k], i * 16)); gl.uniform4fv(u.P, P); gl.uniform1i(u.ng, gas.length); this.g.tri(); });
    this.g.background(() => {
      gl.disable(gl.BLEND); const u = eye(this.back); worlds(u); gl.uniform1i(u.mode, 1); gl.uniform1f(u.danger, s.danger); gl.uniform1f(u.ring, s.ring); gl.uniform1f(u.dim, s.dim); gl.uniform4fv(u.hole, hole); gl.uniform3fv(u.N, deep?.n ?? N);
      gl.uniform1i(u.np, far.length); if (far.length) { const P = new Float32Array(FARS * F); far.forEach((q, i) => this.pack(q, h, D, P, i * F)); gl.uniform4fv(u.P, P); } this.g.tri();
      if (s.stars > 0) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE); const v = eye(this.star); gl.uniform4fv(v.hole, hole); gl.uniform1f(v.warp, s.warp); gl.uniform3fv(v.hue, tint); gl.uniform1f(v.D, own ? 1.5 : D); gl.bindVertexArray(this.sa.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(STARS * Math.min(1, s.stars))); }
      if (gas.length) { gl.enable(gl.BLEND); gl.blendFunc(deep!.shut ? gl.DST_ALPHA : gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.g.lay(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.maps); }
    });
    this.g.begin(true); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    if (deep && deep.flow > 0) { const u = eye(this.flow); gl.uniform3fv(u.go, deep.go); gl.uniform3fv(u.hue, tint); gl.uniform1f(u.D, own ? 1.5 : D); gl.uniform1f(u.k0, deep.flow); gl.uniform4fv(u.hole, hole); gl.bindVertexArray(this.fa.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, FLOW); }
    if (s.belt[2] > 0 || s.belt[3] > 0) { const u = eye(this.dust); gl.uniform3fv(u.N, N); gl.uniform4fv(u.core, core); gl.uniform4fv(u.belt, s.belt); gl.uniform1f(u.D, own ? 1.5 : D); gl.bindVertexArray(this.ua.v); gl.drawArrays(gl.POINTS, 0, DUST); }
    if (s.trails.length) { const u = eye(this.trail), L = s.trails.slice(0, 24), d = new Float32Array(L.length * 12); L.forEach((q, i) => d.set([q.a, q.ph, q.span, q.k, q.hue[0], q.hue[1], q.hue[2], q.wide * D, q.lean[0], q.lean[1], 0, 0], i * 12)); gl.uniform3fv(u.N, N); gl.uniform4fv(u.core, core); gl.bindVertexArray(this.ta.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.ta.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, SEG * 2 + 2, L.length); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (front.length) { const d = this.data; front.forEach((q, i) => this.pack(q, h, D, d, i * F)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.maps); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.marks); worlds(eye(this.body)); gl.bindVertexArray(this.va.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.va.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, front.length * F); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, front.length); }
    if (deep?.figs.length) { const n = Math.min(FIGS, deep.figs.length / 12); gl.uniform1f(eye(this.fig).D, own ? 1.5 : D); gl.bindVertexArray(this.ga.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.ga.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(deep.figs), 0, n * 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    const q = this.sparks(dt, { x: s.hole.x, y: s.hole.y, k: s.hole.r > 0.001 ? 3 : 0, r: s.hole.r * 2.6 });
    if (q.n && !own) { eye(this.dot); gl.bindVertexArray(this.da.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.da.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.out, 0, q.n * 8); gl.drawArrays(gl.POINTS, 0, q.n); }
    gl.disable(gl.BLEND); gl.bindVertexArray(null); this.g.end({ ...s, law: LAWS.indexOf(deep?.law ?? '') });
  }
}
