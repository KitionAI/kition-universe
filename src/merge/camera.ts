// One eye for the whole game: over the board it looks straight down on it, and then it can go anywhere.
export type V3 = [number, number, number];
/** How far the eye is from the board; at this distance the board looks flat, and its edge still has depth. */
export const FAR = 4.6;
/** The plane of the orbits, seen at a low angle from over the board; U and W lie in it. */
export const N: V3 = [0, Math.cos(0.2), Math.sin(0.2)], U: V3 = [1, 0, 0], W: V3 = [0, Math.sin(0.2), -Math.cos(0.2)];
const TAU = Math.PI * 2, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), lerp = (a: number, b: number, k: number) => a + (b - a) * k;
interface Pose { yaw: number; pitch: number; dist: number; at: V3; f: number; cx: number; cy: number }

export class Camera {
  now: Pose = { yaw: 0, pitch: 0, dist: FAR, at: [0, 0, 0], f: 500, cx: 0, cy: 0 }; to: Pose = { ...this.now, at: [0, 0, 0] }; private push = [0, 0];
  /** Turned by hand: follows at once, and glides on when let go. */
  drag(dx: number, dy: number, sec: number) { const n = this.now, k = 0.0052; for (const p of [n, this.to]) { p.yaw -= dx * k; p.pitch = clamp(p.pitch + dy * k, -1.45, 1.45); } if (sec > 0) this.push = [lerp(this.push[0], (-dx * k) / sec, 0.4), lerp(this.push[1], (dy * k) / sec, 0.4)]; }
  /** never faster than a turn in two seconds */
  private get calmer() { return this.push.map((q) => clamp(q, -3, 3)); }
  still() { this.push = [0, 0]; }
  zoom(k: number, min: number, max: number) { this.to.dist = clamp(this.to.dist * k, min, max); }
  /** The same direction, the short way round. */
  near(yaw: number) { return yaw + Math.round((this.now.yaw - yaw) / TAU) * TAU; }
  step(dt: number, rate: number, held: boolean) {
    const n = this.now, t = this.to; if (!held) { this.push = this.calmer; const s = Math.exp(-dt * 2.6); t.yaw += this.push[0] * dt; t.pitch = clamp(t.pitch + this.push[1] * dt, -1.45, 1.45); this.push = [this.push[0] * s, this.push[1] * s]; }
    const k = 1 - Math.exp(-dt * rate); for (const q of ['yaw', 'pitch', 'dist', 'f', 'cx', 'cy'] as const) n[q] = lerp(n[q], t[q], k); for (let i = 0; i < 3; i++) n.at[i] = lerp(n.at[i], t.at[i], k);
  }
  jump() { this.now = { ...this.to, at: [...this.to.at] }; this.still(); }
  /** Right, up and back, one after another. */
  get turn(): number[] { const { yaw, pitch } = this.now, a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch); return [a, 0, -b, -b * d, c, -a * d, b * c, d, a * c]; }
  get eye(): V3 { const m = this.turn, { at, dist } = this.now; return [at[0] + m[6] * dist, at[1] + m[7] * dist, at[2] + m[8] * dist]; }
  /** Where a place is on the screen, and how far away; behind the eye, `w` is below 0. */
  see(p: V3): { x: number; y: number; w: number } { const m = this.turn, e = this.eye, a = p[0] - e[0], b = p[1] - e[1], c = p[2] - e[2], w = -(a * m[6] + b * m[7] + c * m[8]), k = this.now.f / Math.max(w, 1e-3); return { x: this.now.cx + (a * m[0] + b * m[1] + c * m[2]) * k, y: this.now.cy - (a * m[3] + b * m[4] + c * m[5]) * k, w }; }
}
