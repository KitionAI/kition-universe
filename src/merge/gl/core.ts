// A small WebGL 2 pipeline: a background pass at its own resolution, meshes with antialiasing
// on top, bloom, and one final picture. No library: the whole game is a handful of draw calls.
import noise from '../glsl/noise.glsl?raw';
import post from '../glsl/post.frag?raw';

export const TRI = 'out vec2 u; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); u = p; gl_Position = vec4(p * 2. - 1., 1., 1.); }';
export type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Tex = { t: WebGLTexture; f: WebGLFramebuffer; w: number; h: number };

export class Gl {
  gl: WebGL2RenderingContext;
  half = false;
  samples = 4;
  W = 0; H = 0;
  private bg!: Tex; private low?: Tex; private main!: Tex; private ms!: { f: WebGLFramebuffer; c: WebGLRenderbuffer; d: WebGLRenderbuffer };
  private chain: Tex[] = [];
  private va: WebGLVertexArrayObject;
  private post: Prog;
  bgScale = 1;

  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    if (!gl) throw new Error('no WebGL 2');
    this.gl = gl;
    this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    gl.getExtension('OES_texture_float_linear');
    this.va = gl.createVertexArray()!;
    this.post = this.program(TRI, post);
  }
  program(vs: string, fs: string): Prog {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, `#version 300 es\nprecision highp float;\nprecision highp int;\n${noise}\n${src}`);
      gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const cache: Record<string, WebGLUniformLocation | null> = {};
    let checked = false;
    // asking for the status waits for the driver, so it is asked at first use, not when the page opens
    const u = new Proxy(cache, { get: (c, k: string) => {
      if (!checked) { checked = true; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n')); }
      return k in c ? c[k] : (c[k] = gl.getUniformLocation(p, k));
    } });
    return { p, u };
  }
  private tex(w: number, h: number): Tex {
    const gl = this.gl, t = gl.createTexture()!, f = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, this.half ? gl.RGBA16F : gl.RGBA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }
  private free(x?: Tex) { if (x) { this.gl.deleteTexture(x.t); this.gl.deleteFramebuffer(x.f); } }
  /** Sizes everything; cheap when nothing changed. */
  size(w: number, h: number) {
    const gl = this.gl;
    if (w !== this.W || h !== this.H) {
      this.W = this.canvas.width = w; this.H = this.canvas.height = h;
      this.free(this.main); this.chain.forEach((c) => this.free(c)); this.free(this.bg); this.bg = undefined as never;
      if (this.ms) { gl.deleteFramebuffer(this.ms.f); gl.deleteRenderbuffer(this.ms.c); gl.deleteRenderbuffer(this.ms.d); }
      this.main = this.tex(w, h); this.chain = [];
      for (let i = 1; i < 7; i++) { const a = Math.max(2, w >> i), b = Math.max(2, h >> i); this.chain.push(this.tex(a, b)); }
      const fmt = this.half ? gl.RGBA16F : gl.RGBA8, max = (gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES) as Int32Array)[0] ?? 0, n = Math.min(this.samples, max);
      const f = gl.createFramebuffer()!, c = gl.createRenderbuffer()!, d = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, w, h);
      gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      this.ms = { f, c, d };
    }
    const bw = Math.max(16, Math.round(w * this.bgScale)), bh = Math.max(16, Math.round(h * this.bgScale));
    if (!this.bg || this.bg.w !== bw || this.bg.h !== bh) { this.free(this.bg); this.bg = this.tex(bw, bh); }
  }
  get bgSize(): [number, number] { return [this.bg.w, this.bg.h]; }
  tri() { this.gl.bindVertexArray(this.va); this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }
  /** Draws the background into its own texture. */
  background(draw: () => void) { const gl = this.gl; gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, this.bg.f); gl.viewport(0, 0, this.bg.w, this.bg.h); draw(); }
  /** Paints something soft into a smaller picture of its own; `lay` puts it over what is open. */
  small(k: number, draw: () => void) { const gl = this.gl, w = Math.max(16, Math.round(this.W * k)), h = Math.max(16, Math.round(this.H * k)); if (!this.low || this.low.w !== w || this.low.h !== h) { this.free(this.low); this.low = this.tex(w, h); } gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, this.low.f); gl.viewport(0, 0, w, h); draw(); }
  lay() { const gl = this.gl, q = this.low!; gl.useProgram(this.post.p); gl.uniform1i(this.post.u.mode, 5); gl.uniform2f(this.post.u.px, 1 / q.w, 1 / q.h); this.bind(q.t, 0, this.post.u.A); this.tri(); gl.bindTexture(gl.TEXTURE_2D, null); }
  quad() { this.gl.bindVertexArray(this.va); this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4); }
  /** Opens the antialiased picture, on top of the background when there is one. */
  begin(withBg: boolean) {
    const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.f); gl.viewport(0, 0, this.W, this.H); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
    if (withBg) { gl.useProgram(this.post.p); gl.uniform1i(this.post.u.mode, 0); this.bind(this.bg.t, 0, this.post.u.A); this.tri(); }
    gl.enable(gl.DEPTH_TEST);
  }
  private bind(t: WebGLTexture, i: number, u: WebGLUniformLocation | null) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); }
  /** Resolves, blooms and shows the picture. */
  end(o: { law: number; T: number; fade: number; white: number; rewind: number; bloom: number }) {
    const gl = this.gl, { p, u } = this.post;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.main.f); gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST); gl.useProgram(p); gl.uniform1i(u.B, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); // a texture being drawn into must not be bound
    let src = this.main;
    this.chain.forEach((d, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); gl.uniform1i(u.mode, i ? 2 : 1); gl.uniform2f(u.px, 1 / src.w, 1 / src.h); this.bind(src.t, 0, u.A); this.tri(); src = d; });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1i(u.mode, 3);
    for (let i = this.chain.length - 1; i > 0; i--) { const d = this.chain[i - 1], s = this.chain[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); gl.uniform2f(u.px, 1 / s.w, 1 / s.h); this.bind(s.t, 0, u.A); this.tri(); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.W, this.H); gl.uniform1i(u.mode, 4); gl.uniform1i(u.law, o.law);
    this.bind(this.main.t, 0, u.A); this.bind(this.chain[0].t, 1, u.B);
    gl.uniform1f(u.T, o.T); gl.uniform1f(u.fade, o.fade); gl.uniform1f(u.white, o.white); gl.uniform1f(u.rewind, o.rewind); gl.uniform1f(u.bloom, o.bloom); this.tri();
  }
}
