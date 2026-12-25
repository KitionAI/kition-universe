// The one place that holds what is on screen: the camera, the planets, the probe, the city.
// Scenes and levels change this state and ask it to move; nothing else draws.
import { Gl } from './gl/core';
import { Space, type Look, type PlanetAt } from './gl/space';
import { Ship, type ShipState } from './gl/ship';
import { City } from './gl/city';
import { type Cam, type V3, add, clamp, lerp3, mix, norm, rgb, rotX, smooth, sub, view } from './gl/math';

export interface Shot { cam: Cam; sun: V3 }
type Frame = (t: number, dt: number) => void;

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const tall = () => innerWidth < 820 || innerWidth < innerHeight;

export class Stage {
  g: Gl; space: Space; ship: Ship; city: City | null = null;
  mode: 'space' | 'city' | 'none' = 'none';
  cam: Cam = { ro: [0, 2, 30], ta: [0, 0, 0], fl: 2.2, sh: [0, 0] };
  sun: V3 = [-0.42, 0.55, 0.72];
  planets: PlanetAt[] = []; near = -1; cut = 0; core = 0; wave = 1;
  probe: ShipState = { on: 0, at: [0, 0, 0], rot: [0.6, 0.1, 0.16], tilt: 1.1, burn: 0, glow: [0, 0, 0], parts: Array.from({ length: 6 }, () => ({ off: [0, 0, 0] as V3, spin: rotX(0) })) };
  cityT = 0; cityGlow = 0;
  fade = 0; white = 0; rewind = 0; bloom = 0.5; shake = 0; sway = 1; drift = 1;
  T = 0;
  private mouse: [number, number] = [0, 0]; private look: [number, number] = [0, 0];
  private frames = new Set<Frame>(); private tweens = new Map<string, (t: number) => boolean>();
  private last = 0; private slow = 10; private seen = 0; private dpr = 1;
  /** a frame callback for the clip recorder and the tests */
  onframe: (() => void) | null = null;

  constructor(public canvas: HTMLCanvasElement, private looks: Look[]) {
    this.g = new Gl(canvas); this.space = new Space(this.g, looks); this.ship = new Ship(this.g);
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    if (tall()) { this.g.samples = 2; this.g.bgScale = 0.8; }
    if (this.dpr > 1.25) this.g.bgScale = 0.62;
    addEventListener('pointermove', (e) => { this.mouse = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1]; }, { passive: true });
    requestAnimationFrame((t) => { this.last = t; this.loop(t); });
  }
  /** the city's shaders and 8,000 buildings are made when the level needs them */
  needCity() { return (this.city ??= new City(this.g)); }
  each(f: Frame) { this.frames.add(f); return () => { this.frames.delete(f); }; }

  /** Runs f from 0 to 1. A new tween with the same key replaces the old one. */
  tween(key: string, sec: number, f: (k: number) => void, ease = smooth): Promise<void> {
    if (calm) sec = Math.min(sec, 0.35);
    return new Promise((done) => {
      const t0 = performance.now();
      this.tweens.set(key, () => { const k = sec ? clamp((performance.now() - t0) / 1000 / sec) : 1; f(ease(k)); if (k >= 1) { done(); return true; } return false; });
      f(ease(0));
    });
  }
  to(key: 'fade' | 'white' | 'cut' | 'core' | 'wave' | 'rewind' | 'cityGlow' | 'bloom' | 'shake', v: number, sec: number) { const a = this[key]; return this.tween(key, sec, (k) => { this[key] = mix(a, v, k); }); }
  /** Moves the camera. With `arc` it swings out on the way instead of cutting straight through. */
  fly(s: Shot, sec: number, arc = 0) {
    const a = this.cam, b = s.cam, s0 = this.sun, out = norm(add(sub(a.ro, a.ta), sub(b.ro, b.ta)));
    if (!sec) { this.tweens.delete('cam'); this.cam = { ...b }; this.sun = s.sun; return Promise.resolve(); }
    return this.tween('cam', sec, (k) => {
      this.cam = { ro: add(lerp3(a.ro, b.ro, k), out, Math.sin(k * Math.PI) * arc), ta: lerp3(a.ta, b.ta, k), fl: mix(a.fl, b.fl, k), sh: [mix(a.sh[0], b.sh[0], k), mix(a.sh[1], b.sh[1], k)] };
      this.sun = lerp3(s0, s.sun, k);
    }, (k) => { const x = clamp(k); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; });
  }
  /** Goes dark, changes everything, comes back. */
  async cutTo(change: () => void, out = 0.45, back = 0.8) { await this.to('fade', 0, out); change(); await wait(40); void this.to('fade', 1, back); }

  /** the camera with the breathing and the mouse on top */
  live(): Cam {
    const c = this.cam, k = calm ? 0 : this.sway, d = sub(c.ro, c.ta), a = (Math.sin(this.T * 0.05) * 0.035 + this.look[0] * 0.05) * k, y = this.look[1] * 0.02 * k;
    const co = Math.cos(a), si = Math.sin(a), l = Math.hypot(...d), q = this.shake;
    const j = (n: number) => (q ? (Math.sin(this.T * 61 + n * 9) + Math.sin(this.T * 83 + n * 5)) * q * 0.006 : 0);
    return { ro: add(c.ta, [d[0] * co + d[2] * si, d[1] + y * l, -d[0] * si + d[2] * co]), ta: c.ta, fl: c.fl, sh: [c.sh[0] + j(1), c.sh[1] + j(2)] };
  }
  /** Where a point of the world is on the page, in CSS pixels, and how far away. */
  project(p: V3, cam = this.live()): [number, number, number] {
    const m = view(cam, innerWidth / innerHeight, 0.1, 100).m, q = [0, 1, 3].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
    return [innerWidth * (0.5 + (q[0] / q[2]) * 0.5), innerHeight * (0.5 - (q[1] / q[2]) * 0.5), q[2]];
  }
  /** The world point that shows at a place on screen (x and y as the shaders count them) at a distance. */
  static at(cam: Cam, x: number, y: number, z: number): V3 {
    const v = view(cam, 1, 0.1, 10); return add(add(add(cam.ro, v.w, z), v.u, ((x - cam.sh[0]) * z) / cam.fl), v.v, ((y - cam.sh[1]) * z) / cam.fl);
  }
  planet(i: number) { return this.planets.find((p) => p.i === i); }

  private guard(ms: number) {
    if (document.hidden || ms > 250) return; this.slow = this.slow * 0.92 + ms * 0.08; if (++this.seen < 50) return;
    // too slow: first the background gets softer, then the whole picture
    if (this.slow > 22) { if (this.g.bgScale > 0.42) this.g.bgScale *= 0.82; else if (this.dpr > 0.8) this.dpr *= 0.85; else return; this.seen = 0; this.slow = 16; }
  }
  private loop = (ts: number) => {
    requestAnimationFrame(this.loop);
    const ms = ts - this.last; this.last = ts; const dt = Math.min(ms / 1000, 0.05); this.guard(ms); if (!calm) this.T += dt * this.drift;
    for (const i of [0, 1] as const) this.look[i] = mix(this.look[i], this.mouse[i], 1 - Math.exp(-dt * 3));
    for (const [k, f] of [...this.tweens]) if (f(ts) && this.tweens.get(k) === f) this.tweens.delete(k);
    for (const f of [...this.frames]) f(ts / 1000, dt);
    if (this.mode === 'none' || (this.fade <= 0.002 && this.seen > 3)) { this.canvas.style.visibility = 'hidden'; this.onframe?.(); return; }
    this.canvas.style.visibility = 'visible';
    this.g.size(Math.round(innerWidth * this.dpr), Math.round(innerHeight * this.dpr));
    const cam = this.live();
    if (this.mode === 'city' && this.city) { this.g.begin(false); this.city.draw(cam, this.cityT, this.cityGlow); }
    else {
      const s = this.probe; this.space.draw(cam, { sun: this.sun, planets: this.planets, near: this.near, cut: this.cut, core: this.core, wave: this.wave, burn: s.on ? s.burn : 0 }, Ship.inverse(s.rot), s.at, this.T); this.g.begin(true);
      if (s.on) { const p = this.planets.find((q) => q.i === this.near), l = p ? this.looks[p.i] : null; this.ship.draw(cam, s, this.sun, p ? sub(p.c, s.at) : [0, -1, 0], l && l.k[2] > 0 ? lerp3(rgb(l.colors[2]), [0.35, 0.6, 1], 0.5) : [0.32, 0.6, 1], this.T, () => this.g.begin(true)); }
    }
    this.g.end({ T: this.T, fade: this.fade, white: this.white, rewind: this.rewind, bloom: this.bloom }); this.onframe?.();
  };
}
