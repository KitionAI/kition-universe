// The journey: you fly through a universe, fall into its black hole, and come out in another one. In a few of them
// the planet of a kit is hidden, far off the way: a signal says so, and gets stronger when you turn to it and come
// closer. There the stars beside it become the figure of what it comes from. You can steer; when you do not, it
// flies by itself, past a world or two and on to the hole, and never to the hidden planet.
import type { V3 } from './camera';
import { Cosmos, type Home, type Thing } from './cosmos.ts';
import type { Item, Scene, View } from './draw';
import { light } from './kits.ts';
import { figure } from './origins.ts';

export interface Hand { /** -1 to 1, right and up */ x: number; y: number; hold: boolean; /** seconds since anybody touched anything */ idle: number }
interface Goal { what: 'kit' | 'hole' | 'thing'; at: () => V3; r: number }
/** A figure in the sky: since when, which way it faces, and on which side of its planet it stands. */
interface Lit { t0: number; X: V3; Y: V3; side: V3 }
export interface Mark { x: number; y: number; off: boolean; a: number; far: number; /** how large it is there, in pixels */ size: number }
export interface Told { arrive(c: Cosmos): void; /** at the planet of a kit */ met(id: string): void; fall(): void; /** `missed`: there was a planet to find, and nobody did */ tube(missed: boolean): void }
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], less = (a: V3, b: V3): V3 => add(a, b, -1), dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], long = (a: V3) => Math.hypot(...a), unit = (a: V3): V3 => { const l = long(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a: number, b: number, k: number) => a + (b - a) * k, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (x: number, a: number, b: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const round = (p: V3, n: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a), k = dot(p, n) * (1 - c), q = cross(n, p); return [p[0] * c + q[0] * s + n[0] * k, p[1] * c + q[1] * s + n[1] * k, p[2] * c + q[2] * s + n[2] * k]; };
const FALL = 3.8;
export const SIGHT = 0.95;

export class Trip {
  phase: 'show' | 'tube' | 'fly' | 'fall' = 'show'; pos: V3 = [0, 0, 0]; yaw = 0; pitch = 0; roll = 0; speed = 0; goal: Goal | null = null; /** the worlds it will look at on its way */ sights: Thing[] = []; /** the figure, once the planet is found */ lit: Lit | null = null; /** until then it flies by itself, so that you see what you found */ private held = 0; /** a window that is higher than wide */ tall = false; hops = 0; next: Cosmos | null = null; private t0 = 0; private turned = 0; private wait = 0; private from: V3 = [0, 0, 1]; private p = 0; private was = '#ffffff'; private rush = 0;
  c: Cosmos; private told: Told; private calm: boolean;
  constructor(c: Cosmos, told: Told, calm: boolean) { this.c = c; this.told = told; this.calm = calm; }
  /** Into the tunnel, to another universe. `last` is the colour of the place it leaves. */
  leave(c: Cosmos, last: string, T: number) { this.next = c; this.phase = 'tube'; this.t0 = T; this.p = 0; this.was = last; this.goal = null; this.told.tube(!!this.c.home && !this.lit); }
  private arrive(T: number) { this.c = this.next!; this.next = null; this.phase = 'fly'; this.t0 = T; this.hops++; this.wait = 0; this.pos = [0, 0, 32]; this.yaw = this.pitch = this.roll = this.turned = 0; this.speed = this.calm ? 8 : 58; this.goal = null; this.plan(); this.told.arrive(this.c); }
  /** What to look at on the way when nobody steers: the largest worlds near it, not two alike. */
  private plan() { this.lit = null; this.held = 0; this.sights = []; const { p } = this.c.hole; for (const u of [0.24, 0.48, 0.74]) { const at = p.map((x) => x * u) as V3, L = this.c.around(at).things.filter((o) => !o.kit && o.t !== 10 && o.r > 0.6 && long(less(o.c, at)) < 42 && this.sights.every((q) => q.t !== o.t && q.c !== o.c)).sort((a, b) => b.r - a.r); if (L[0]) this.sights.push(L[0]); } }
  /** Only looking: the picture behind the title, for a link to a universe. */
  show(T: number) { this.phase = 'show'; this.t0 = T; this.pos = [0, 0, 12]; this.yaw = this.pitch = this.roll = 0; }
  go(T: number) { this.phase = 'fly'; this.t0 = T; this.speed = 20; this.plan(); this.told.arrive(this.c); }
  /** How strong the signal of the hidden planet is, 0 to 1: by where you look, and by how far it is. */
  get signal(): number { const h = this.c.home; if (!h || this.lit || this.phase !== 'fly') return 0; const to = less(h.c, this.pos), d = long(to); return 0.1 + 0.9 * ((dot(this.ahead, to) / d + 1) / 2) ** 2.5 * (0.3 + 0.7 * clamp(1 - (d - 16) / 250)); }
  get age() { return this.t0; }
  get toHole() { return long(less(this.c.hole.p, this.pos)); }
  get turn(): number[] { const a = Math.cos(this.yaw), b = Math.sin(this.yaw), c = Math.cos(this.pitch), d = Math.sin(this.pitch), R = [a, 0, -b], U = [-b * d, c, -a * d], x = Math.cos(this.roll), y = Math.sin(this.roll); return [...R.map((q, i) => q * x + U[i] * y), ...U.map((q, i) => q * x - R[i] * y), b * c, d, a * c]; }
  get ahead(): V3 { const m = this.turn; return [-m[6], -m[7], -m[8]]; }
  see(p: V3, v: View): { x: number; y: number; w: number } { const m = v.turn, q = less(p, v.eye), w = -(q[0] * m[6] + q[1] * m[7] + q[2] * m[8]), k = v.f / Math.max(w, 1e-3); return { x: v.cx + (q[0] * m[0] + q[1] * m[1] + q[2] * m[2]) * k, y: v.cy - (q[0] * m[3] + q[1] * m[4] + q[2] * m[5]) * k, w }; }
  /** To a world, to the planet of the kit, or, without either, to the hole. */
  aim(o?: Thing) { const { hole } = this.c; let t = 0; this.goal = o ? { what: o.kit ? 'kit' : 'thing', at: () => Cosmos.at(o, (t = this.clock ?? t)), r: o.r } : { what: 'hole', at: () => hole.p, r: hole.r }; this.wait = 0; }
  /** Found: the stars beside it come together, facing you. */
  private meet(o: Home, T: number) { const Z = unit(less(o.c, this.pos)), X = unit(cross(Z, [0, 1, 0])), Y = cross(X, Z); this.lit = { t0: T, X, Y, side: this.tall ? Y : X }; this.aim(o); this.held = T + 7; this.told.met(o.kit.id); }

  step(dt: number, T: number, hand: Hand, ready: boolean) {
    const { c } = this; if (this.phase === 'show') { this.pos = add(this.pos, [0, 0, -0.25 * dt]); this.yaw = Math.sin((T - this.t0) * 0.12) * 0.05; return; }
    if (this.phase === 'tube') { const dur = this.calm ? 2 : this.hops ? 3.6 : 4.6; this.p = Math.min(this.p + dt / dur, ready ? 1 : 0.3); this.yaw = this.pitch = this.roll = 0; if (this.p >= 1) this.arrive(T); return; }
    if (this.phase === 'fall') { // round the hole once, and in
      const k = clamp((T - this.t0) / FALL), d0 = long(this.from), d = mix(d0, c.hole.r * 1.12, k ** 1.7), rel = round(unit(this.from), c.hole.n, this.calm ? 0 : 2.3 * k * k), lift = c.hole.r * 1.6 * Math.sin(Math.PI * k), p = add(add(c.hole.p, rel, d), c.hole.n, lift * (dot(unit(this.from), c.hole.n) < 0 ? -1 : 1)); this.face(unit(less(c.hole.p, p)), 1 - Math.exp(-dt * mix(3, 14, k))); this.roll = mix(this.roll, this.calm ? 0 : 0.5 * Math.sin(k * 3), 1 - Math.exp(-dt * 3)); this.pos = p; this.speed = 6 + 40 * k; return;
    }
    if (c.n < 1) { this.speed = mix(this.speed, 0.4, 1 - Math.exp(-dt * 1.5)); this.pos = add(this.pos, this.ahead, this.speed * dt); return; }
    // ── where to ──
    const mine = T > this.held && Math.hypot(hand.x, hand.y) > 0.02 && hand.idle < 2.5, fresh = T - this.t0; if (mine && fresh > 0.6) { this.goal = null; this.wait = 0; } else if (!this.goal && hand.idle > (fresh < 6 ? 0 : 3) && fresh > 3.2) this.aim(this.sights.shift());
    const m0 = this.yaw; let circle = false;
    if (this.goal) { const { what, r } = this.goal, at = this.goal.at(), to = less(at, this.pos), d = long(to), kit = what === 'kit', fig = kit && this.lit, stop = r * (kit ? 5.2 : 3.9); if (what !== 'hole' && d < stop * 1.25) { circle = true; this.wait += dt; this.pos = add(this.pos, unit(cross(to, [0, 1, 0])), dt * r * (kit ? 0.09 : 0.55)); this.pos = add(this.pos, unit(to), (d - stop) * (1 - Math.exp(-dt * 1.2))); if (this.wait > (kit ? 8 : 4)) this.aim(this.sights.shift()); } this.face(unit(fig ? /* a little below the two, so that the words have room */ add(add(to, fig.side, r * 1.5), fig.Y, r * (this.tall ? -1 : -0.6)) : to), 1 - Math.exp(-dt * (circle && !kit ? 4 : 1.5))); }
    else if (mine) { const k = (x: number) => Math.sign(x) * Math.max(0, Math.abs(x) - 0.1) ** 1.35; this.turned = mix(this.turned, 1, 1 - Math.exp(-dt * 6)); this.yaw -= k(hand.x) * 1.35 * dt; this.pitch = clamp(this.pitch - k(hand.y) * 1.1 * dt, -1.35, 1.35); }
    const turning = clamp((this.yaw - m0) / Math.max(dt, 1e-3), -1.4, 1.4); this.roll = mix(this.roll, this.calm ? 0 : turning * 0.42, 1 - Math.exp(-dt * 2.6));
    // ── how fast: slowly past what is near, quickly through what is empty ──
    const { things } = c.around(this.pos); let near = 60; for (const o of things) { const p = Cosmos.at(o, T), to = less(this.pos, p), d = long(to), top = o.r * (o.t === 10 ? 1.5 : 1.22); if (d < top + 0.3) this.pos = add(p, unit(to), Math.max(d, mix(d, top + 0.3, 1 - Math.exp(-dt * 8)))); if (dot(to, this.ahead) < o.r) near = Math.min(near, d - o.r); }
    const dh = long(less(c.hole.p, this.pos)); near = Math.min(near, dh);
    const aim = clamp(near * 0.55, circle ? 0 : 1.8, this.goal?.what === 'hole' ? 20 : 13) * (hand.hold && !circle ? 2.6 : 1), k = fresh < 2.6 ? 1.7 : aim > this.speed ? 1.1 : 2.4; this.speed = mix(this.speed, circle ? 0 : aim, 1 - Math.exp(-dt * k)); this.rush = mix(this.rush, hand.hold && !circle ? 1 : 0, 1 - Math.exp(-dt * 3)); this.pos = add(this.pos, this.ahead, this.speed * dt);
    if (c.home && !this.lit) { const to = less(c.home.c, this.pos), d = long(to); if (d < c.home.r * 8 && dot(to, this.ahead) > d * 0.6) this.meet(c.home, T); }
    if (dh < c.hole.r * 11) { this.phase = 'fall'; this.t0 = T; this.from = less(this.pos, c.hole.p); this.goal = null; this.told.fall(); }
  }
  private face(d: V3, k: number) { const yaw = Math.atan2(-d[0], -d[2]), pitch = -Math.asin(clamp(d[1], -1, 1)); let da = yaw - this.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); this.yaw += da * k; this.pitch += (pitch - this.pitch) * k; }
  /** The end of the fall: only black is left. */
  gone(T: number) { return this.phase === 'fall' && T - this.t0 > FALL; }

  view(T: number, W: { cx: number; cy: number; f: number }): View { const k = this.phase === 'fall' ? clamp((T - this.t0) / FALL) : 0, a = this.phase === 'fly' && !this.calm ? 0.42 * Math.exp(-(T - this.t0) * 1.5) : 0; return { eye: this.pos, turn: this.turn, cx: W.cx, cy: W.cy, f: W.f * (1 - 0.35 * k ** 2 - a - 0.13 * this.rush) }; }
  scene(T: number, v: View): Scene {
    const { c } = this, k = c.kind, { things, gas } = c.around(this.pos), day = light(k.day).map((q) => q * 2.35), late = T - this.t0, e = this.pos, h = c.hole, toH = less(h.p, e), dh = long(toH), eh = unit(toH);
    if (this.phase === 'tube') { const to = this.next!.kind; return { ...this.plain(v, T), deep: { gas: [], go: [0, 0, 0], flow: 0, star: [1, 1, 1], law: '', n: h.n, figs: [], tube: { p: this.p, k: this.p * (this.hops ? 3.6 : 4.6) * 0.8, from: this.was, to: to.clouds[0]?.[0] ?? '#0a0a10', end: to.band[2] } } }; }
    const all = things.map((o) => { const p = Cosmos.at(o, T), d = long(less(p, e)); return { o, p, d, a: o.r / Math.max(d, o.r) }; }).filter((q) => q.d < 96 && q.a * v.f > 0.9 && dot(less(q.p, e), this.ahead) > -q.o.r * 1.1).sort((a, b) => b.a - a.a).slice(0, 100).sort((a, b) => b.d - a.d);
    const items: Item[] = all.map(({ o, p, d }) => { const to = less(p, e), along = dot(to, eh), off = Math.sqrt(Math.max(0, d * d - along * along)); return { x: p[0], y: p[1], z: p[2], r: o.r, t: o.t, wild: c.wilds[o.t - 12], hue: o.t > 9 ? undefined : o.hue, dye: o.dye, a: o.lean, spin: o.spin + T * 0.05, light: o.t === 10 ? (light(o.hue).map((q) => q * 0.9 + 0.12) as V3) : o.sun ? unit(less(o.sun, p)) : /* some of the light comes from behind you, or there would be little to see */ unit(add(c.day, unit(less(e, p)), o.kit ? 1.1 : 0.7)), alpha: 1 - soft(d, 74, 95), far: along > dh && off < h.r * 16 * (d / dh) }; });
    const go = this.ahead.map((q) => q * this.speed * (this.calm ? 0 : 1)) as V3;
    return { ...this.plain(v, T), items, hole: { x: h.p[0], y: h.p[1], z: h.p[2], r: c.n > 0 && k.id !== 'empty' ? h.r : 0 }, sun: day, fill: 0.10, stars: k.stars, warp: this.calm ? 0 : clamp((this.speed - 20) / 60, 0, 0.7), bloom: 0.30, fade: this.phase === 'fall' ? 1 - soft(T - this.t0, FALL - 0.45, FALL) : this.phase === 'fly' && c.n < 1 ? clamp(late) : 1, white: this.phase === 'fly' && c.n > 0 && !this.calm ? 0.5 * Math.exp(-late * 5) : 0,
      deep: { shut: dh < 48, gas: gas.filter((g) => long(less(g.p, e)) < 330 + g.r).sort((a, b) => long(less(a.p, e)) - a.r - long(less(b.p, e)) + b.r), go, flow: k.stars > 0.1 ? k.stars : 0.12 * Math.sign(k.stars), star: light(k.band[2]).map((q) => 0.45 + q * 0.75), law: k.law, n: h.n, figs: this.figures(T, v), tube: null } };
  }
  private plain(v: View, T: number): Scene { return { items: [], trails: [], suns: [], view: v, T, danger: 0, ring: 0, hole: { x: 0, y: 0, r: 0 }, core: 0, belt: [0, 0, 0, 0], sun: [1, 1, 1], fill: 0, dim: 1, stars: 0, warp: 0, fade: 1, white: 0, rewind: 0, bloom: 0.3 }; }
  /** The stars beside the planet of the kit: loose, or, once it is found, a figure. Twelve numbers for each star and each line: from, how bright, to, how wide, colour. */
  private figures(T: number, v: View): number[] {
    const out: number[] = [], o = this.c.home; if (o) {
      const to = less(o.c, this.pos), d = long(to), see = 1 - soft(d, 50, 76), m = this.lit; if (see <= 0 || dot(to, this.ahead) < -o.r * 5) return out; const { P, S } = figure(o.kit.id), col = light(o.kit.hue), top = Math.max(...col), hue = col.map((q) => 0.5 + (0.9 * q) / top), age = m ? (this.calm ? 9 : T - m.t0) : 0, wide = clamp((o.r * 0.13 * v.f) / d, 3.5, 13);
      const at = P.map(([x, y], i): V3 => { const h = 1 - (2 * (i + 0.5)) / P.length, w = Math.sqrt(1 - h * h), a = i * 2.4 + o.spin, loose = add(o.c, [w * Math.cos(a), h, w * Math.sin(a)], o.r * (1.9 + ((i * 7) % 10) * 0.13)); if (!m) return loose; const late = (i / P.length) * 0.9, X = (x / 10 - 1) * 1.3, Y = (y / 10 - 1) * 1.3, Z = cross(m.X, m.Y), p = add(add(add(add(o.c, m.side, o.r * 3), m.X, o.r * X), m.Y, o.r * Y), Z, o.r * 0.08 * Math.sin(i * 2.4)); return add(loose, less(p, loose), soft(age, late + 0.1, late + 1.5)); });
      /** behind its planet nothing is seen */ const free = (p: V3) => { const q = less(p, this.pos), l = long(q), k = dot(to, q) / l; return l < k || long(less(to, q.map((x) => (x / l) * k) as V3)) > o.r; };
      at.forEach((p, i) => { if (free(p)) out.push(...p, see * (m ? 1.5 : 0.7) * (0.8 + 0.2 * Math.sin(T * 3 + i * 5)), ...p, wide * (0.8 + ((i * 3) % 5) * 0.12), ...hue, 0); });
      if (m) S.forEach(([a, b], i) => { const k = soft(age, 1.9 + (i / S.length) * 1.5, 2.3 + (i / S.length) * 1.5); if (k > 0) out.push(...at[a], see * 0.5, ...add(at[a], less(at[b], at[a]), k), wide * 0.62, ...hue, 0); });
    } return out;
  }
  /** Where the hole is on the screen; at the edge when it is outside it. */
  marks(v: View, W: number, H: number, edge: { x: number; top: number; bottom: number }): Mark[] {
    if (this.phase !== 'fly' || this.c.n < 1) return []; const { p, r } = this.c.hole, s = this.see(p, v), far = long(less(p, this.pos)); let { x, y } = s; const out = s.w <= 0 || x < 6 || x > W - 6 || y < 6 || y > H - 6; let dx = x - v.cx, dy = y - v.cy; if (s.w <= 0) { dx = -dx; dy = -dy; if (Math.hypot(dx, dy) < 1) dx = 1; } const a = Math.atan2(dy, dx); if (out) { const k = Math.min(Math.abs((dx > 0 ? W - edge.x - v.cx : v.cx - edge.x) / (dx || 1e-3)), Math.abs((dy > 0 ? H - edge.bottom - v.cy : v.cy - edge.top) / (dy || 1e-3))); x = v.cx + dx * k; y = v.cy + dy * k; } return [{ x, y, off: out, a, far, size: s.w > 0 ? (r * 3 * v.f) / s.w : 0 }];
  }
  /** Something was tapped: go there. */
  pick(x: number, y: number, v: View, T: number, marks: Mark[]): boolean {
    if (this.phase !== 'fly') return false; if (marks.some((q) => Math.hypot(q.x - x, q.y - y) < 36)) { this.aim(); return true; }
    let best: Thing | null = null, w0 = 1e9; for (const o of this.c.around(this.pos).things) { const p = Cosmos.at(o, T), s = this.see(p, v), R = Math.max((o.r * v.f) / s.w, 18); if (s.w > o.r && s.w < w0 && s.w < 80 && Math.hypot(s.x - x, s.y - y) < R) { best = o; w0 = s.w; } }
    if (best) this.aim(best); return !!best;
  }
  clock: number | undefined;
}
