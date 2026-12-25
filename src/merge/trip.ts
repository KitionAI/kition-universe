// The journey: you fly through a universe, find what is odd in it, fall into its black hole, and come out in
// another one. You can steer; when you do not, it flies by itself, past the odd thing and on to the hole.
import type { V3 } from './camera';
import { Cosmos, type Find, type Thing } from './cosmos';
import type { Item, Scene, View } from './draw';
import { light } from './kits';

export interface Hand { /** -1 to 1, right and up */ x: number; y: number; hold: boolean; /** seconds since anybody touched anything */ idle: number }
interface Goal { what: 'find' | 'hole' | 'thing' | 'door'; at: () => V3; r: number }
export interface Mark { what: 'find' | 'hole'; x: number; y: number; off: boolean; a: number; far: number; /** how large it is there, in pixels */ size: number }
export interface Told { arrive(c: Cosmos): void; found(id: Find): void; fall(): void; tube(): void; /** somebody went through the door */ through(): void }
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], less = (a: V3, b: V3): V3 => add(a, b, -1), dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], long = (a: V3) => Math.hypot(...a), unit = (a: V3): V3 => { const l = long(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a: number, b: number, k: number) => a + (b - a) * k, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (x: number, a: number, b: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const round = (p: V3, n: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a), k = dot(p, n) * (1 - c), q = cross(n, p); return [p[0] * c + q[0] * s + n[0] * k, p[1] * c + q[1] * s + n[1] * k, p[2] * c + q[2] * s + n[2] * k]; };
const FALL = 3.8, POSE: Record<Find, [number, number, number, number]> = { teapot: [0.22, -0.35, 0.3, 0], duck: [0.18, -0.5, 0.35, 0], donut: [1.1, 0, 0, 0.25], cube: [0.5, 0, 0, 0.2], signal: [0.05, 0.35, 0.3, 0], door: [0.08, 0.3, 0.25, 0], whale: [0.3, 2.1, 0.25, 0], lighthouse: [0.1, 0, 0.3, 0], turtle: [0.55, 2.35, 0.3, 0], astronaut: [0.1, 0.25, 0.4, 0], box: [0.5, 0.35, 0.3, 0], plane: [0.95, 2.5, 0.3, 0] };
export const SIGHT = 0.95;

export class Trip {
  phase: 'show' | 'tube' | 'fly' | 'fall' = 'show'; pos: V3 = [0, 0, 0]; yaw = 0; pitch = 0; roll = 0; speed = 0; goal: Goal | null = null; found = false; hops = 0; next: Cosmos | null = null; private t0 = 0; private turned = 0; private wait = 0; private from: V3 = [0, 0, 1]; private p = 0; private was = '#ffffff'; private rush = 0;
  constructor(public c: Cosmos, private told: Told, private calm: boolean) {}
  /** Into the tunnel, to another universe. `last` is the colour of the place it leaves. */
  leave(c: Cosmos, last: string, T: number) { this.next = c; this.phase = 'tube'; this.t0 = T; this.p = 0; this.was = last; this.goal = null; this.told.tube(); }
  private arrive(T: number) { this.c = this.next!; this.next = null; this.phase = 'fly'; this.t0 = T; this.hops++; this.found = false; this.wait = 0; this.pos = [0, 0, 32]; this.yaw = this.pitch = this.roll = this.turned = 0; this.speed = this.calm ? 8 : 58; this.goal = null; this.told.arrive(this.c); }
  /** Only looking: the picture behind the title, for a link to a universe. */
  show(T: number) { this.phase = 'show'; this.t0 = T; this.pos = [0, 0, 12]; this.yaw = this.pitch = this.roll = 0; }
  go(T: number) { this.phase = 'fly'; this.t0 = T; this.speed = 20; this.told.arrive(this.c); }
  get age() { return this.t0; }
  get toHole() { return long(less(this.c.hole.p, this.pos)); }
  get turn(): number[] { const a = Math.cos(this.yaw), b = Math.sin(this.yaw), c = Math.cos(this.pitch), d = Math.sin(this.pitch), R = [a, 0, -b], U = [-b * d, c, -a * d], x = Math.cos(this.roll), y = Math.sin(this.roll); return [...R.map((q, i) => q * x + U[i] * y), ...U.map((q, i) => q * x - R[i] * y), b * c, d, a * c]; }
  get ahead(): V3 { const m = this.turn; return [-m[6], -m[7], -m[8]]; }
  see(p: V3, v: View): { x: number; y: number; w: number } { const m = v.turn, q = less(p, v.eye), w = -(q[0] * m[6] + q[1] * m[7] + q[2] * m[8]), k = v.f / Math.max(w, 1e-3); return { x: v.cx + (q[0] * m[0] + q[1] * m[1] + q[2] * m[2]) * k, y: v.cy - (q[0] * m[3] + q[1] * m[4] + q[2] * m[5]) * k, w }; }
  private toward(what: 'find' | 'hole'): Goal { const { find, hole } = this.c; return what === 'find' ? { what, at: () => find.p, r: find.r } : { what, at: () => hole.p, r: hole.r }; }
  aim(what: 'find' | 'hole') { this.goal = this.toward(what); this.wait = 0; }

  step(dt: number, T: number, hand: Hand, ready: boolean) {
    const { c } = this; if (this.phase === 'show') { this.pos = add(this.pos, [0, 0, -0.25 * dt]); this.yaw = Math.sin((T - this.t0) * 0.12) * 0.05; return; }
    if (this.phase === 'tube') { const dur = this.calm ? 2 : this.hops ? 3.6 : 4.6; this.p = Math.min(this.p + dt / dur, ready ? 1 : 0.3); this.yaw = this.pitch = this.roll = 0; if (this.p >= 1) this.arrive(T); return; }
    if (this.phase === 'fall') { // round the hole once, and in
      const k = clamp((T - this.t0) / FALL), d0 = long(this.from), d = mix(d0, c.hole.r * 1.12, k ** 1.7), rel = round(unit(this.from), c.hole.n, this.calm ? 0 : 2.3 * k * k), lift = c.hole.r * 1.6 * Math.sin(Math.PI * k), p = add(add(c.hole.p, rel, d), c.hole.n, lift * (dot(unit(this.from), c.hole.n) < 0 ? -1 : 1)); this.face(unit(less(c.hole.p, p)), 1 - Math.exp(-dt * mix(3, 14, k))); this.roll = mix(this.roll, this.calm ? 0 : 0.5 * Math.sin(k * 3), 1 - Math.exp(-dt * 3)); this.pos = p; this.speed = 6 + 40 * k; return;
    }
    if (c.n < 1) { this.speed = mix(this.speed, 0.4, 1 - Math.exp(-dt * 1.5)); this.pos = add(this.pos, this.ahead, this.speed * dt); return; }
    // ── where to ──
    const mine = Math.hypot(hand.x, hand.y) > 0.02 && hand.idle < 2.5, fresh = T - this.t0; if (mine && fresh > 0.6) { this.goal = null; this.wait = 0; } else if (!this.goal && hand.idle > (fresh < 6 ? 0 : 3) && fresh > 3.2) this.aim(this.found ? 'hole' : 'find');
    const m0 = this.yaw; let circle = false;
    if (this.goal) { const at = this.goal.at(), to = less(at, this.pos), d = long(to), stop = this.goal.r * (this.goal.what === 'find' ? 3.3 : 3.6); if (this.goal.what === 'door') { if (d < this.goal.r * 0.55) { this.told.through(); return; } } else if (this.goal.what !== 'hole' && d < stop * 1.25) { circle = true; this.wait += dt; const side = unit(cross(to, [0, 1, 0])); this.pos = add(this.pos, side, dt * this.goal.r * 0.55); this.pos = add(this.pos, unit(to), (d - stop) * (1 - Math.exp(-dt * 1.2))); if (this.wait > (this.goal.what === 'find' ? 6 : 5)) this.aim(this.found ? 'hole' : 'find'); } this.face(unit(to), 1 - Math.exp(-dt * (circle ? 4 : 1.5))); }
    else if (mine) { const k = (x: number) => Math.sign(x) * Math.max(0, Math.abs(x) - 0.1) ** 1.35; this.turned = mix(this.turned, 1, 1 - Math.exp(-dt * 6)); this.yaw -= k(hand.x) * 1.35 * dt; this.pitch = clamp(this.pitch - k(hand.y) * 1.1 * dt, -1.35, 1.35); }
    const turning = clamp((this.yaw - m0) / Math.max(dt, 1e-3), -1.4, 1.4); this.roll = mix(this.roll, this.calm ? 0 : turning * 0.42, 1 - Math.exp(-dt * 2.6));
    // ── how fast: slowly past what is near, quickly through what is empty ──
    const { things } = c.around(this.pos); let near = 60; for (const o of things) { const p = Cosmos.at(o, T), to = less(this.pos, p), d = long(to), top = o.r * (o.t === 10 ? 1.5 : 1.22); if (d < top + 0.3) this.pos = add(p, unit(to), Math.max(d, mix(d, top + 0.3, 1 - Math.exp(-dt * 8)))); if (dot(to, this.ahead) < o.r) near = Math.min(near, d - o.r); }
    const df = long(less(c.find.p, this.pos)), dh = long(less(c.hole.p, this.pos)); near = Math.min(near, Math.max(0, df - c.find.r * 2) + (this.found && this.goal?.what !== 'find' ? 8 : 0), dh); if (this.goal?.what === 'door') near = Math.max(near, 6); else if (df < c.find.r * 1.6) this.pos = add(c.find.p, unit(less(this.pos, c.find.p)), c.find.r * 1.6);
    const aim = clamp(near * 0.55, circle ? 0 : 1.8, this.goal?.what === 'hole' ? 20 : 13) * (hand.hold && !circle ? 2.6 : 1), k = fresh < 2.6 ? 1.7 : aim > this.speed ? 1.1 : 2.4; this.speed = mix(this.speed, circle ? 0 : aim, 1 - Math.exp(-dt * k)); this.rush = mix(this.rush, hand.hold && !circle ? 1 : 0, 1 - Math.exp(-dt * 3)); this.pos = add(this.pos, this.ahead, this.speed * dt);
    if (!this.found && df < c.find.r * 8 && dot(less(c.find.p, this.pos), this.ahead) > 0) { this.found = true; this.told.found(c.find.id); }
    if (dh < c.hole.r * 11) { this.phase = 'fall'; this.t0 = T; this.from = less(this.pos, c.hole.p); this.goal = null; this.told.fall(); }
  }
  private face(d: V3, k: number) { const yaw = Math.atan2(-d[0], -d[2]), pitch = -Math.asin(clamp(d[1], -1, 1)); let da = yaw - this.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); this.yaw += da * k; this.pitch += (pitch - this.pitch) * k; }
  /** The end of the fall: only black is left. */
  gone(T: number) { return this.phase === 'fall' && T - this.t0 > FALL; }

  view(T: number, W: { cx: number; cy: number; f: number }): View { const k = this.phase === 'fall' ? clamp((T - this.t0) / FALL) : 0, a = this.phase === 'fly' && !this.calm ? 0.42 * Math.exp(-(T - this.t0) * 1.5) : 0; return { eye: this.pos, turn: this.turn, cx: W.cx, cy: W.cy, f: W.f * (1 - 0.35 * k ** 2 - a - 0.13 * this.rush) }; }
  scene(T: number, v: View): Scene {
    const { c } = this, k = c.kind, { things, gas } = c.around(this.pos), day = light(k.day).map((q) => q * 2.35), late = T - this.t0, e = this.pos, h = c.hole, toH = less(h.p, e), dh = long(toH), eh = unit(toH);
    if (this.phase === 'tube') { const to = this.next!.kind; return { ...this.plain(v, T), deep: { gas: [], go: [0, 0, 0], flow: 0, star: [1, 1, 1], law: '', n: h.n, odd: null, tube: { p: this.p, k: this.p * (this.hops ? 3.6 : 4.6) * 0.8, from: this.was, to: to.clouds[0]?.[0] ?? '#0a0a10', end: to.band[2] } } }; }
    const all = things.map((o) => { const p = Cosmos.at(o, T), d = long(less(p, e)); return { o, p, d, a: o.r / Math.max(d, o.r) }; }).filter((q) => q.d < 96 && q.a * v.f > 0.9 && dot(less(q.p, e), this.ahead) > -q.o.r * 1.1).sort((a, b) => b.a - a.a).slice(0, 100).sort((a, b) => b.d - a.d);
    const items: Item[] = all.map(({ o, p, d }) => { const to = less(p, e), along = dot(to, eh), off = Math.sqrt(Math.max(0, d * d - along * along)); return { x: p[0], y: p[1], z: p[2], r: o.r, t: o.t, hue: o.t === 10 ? undefined : o.hue, dye: o.dye, a: o.lean, spin: o.spin + T * 0.05, light: o.t === 10 ? (light(o.hue).map((q) => q * 0.9 + 0.12) as V3) : o.sun ? unit(less(o.sun, p)) : c.day, alpha: 1 - soft(d, 74, 95), far: along > dh && off < h.r * 16 * (d / dh) }; });
    const odd = c.n > 0 ? this.odd(T) : null, go = this.ahead.map((q) => q * this.speed * (this.calm ? 0 : 1)) as V3;
    return { ...this.plain(v, T), items, hole: { x: h.p[0], y: h.p[1], z: h.p[2], r: c.n > 0 && k.id !== 'empty' ? h.r : 0 }, sun: day, fill: 0.10, stars: k.stars, warp: this.calm ? 0 : clamp((this.speed - 20) / 60, 0, 0.7), bloom: 0.30, fade: this.phase === 'fall' ? 1 - soft(T - this.t0, FALL - 0.45, FALL) : this.phase === 'fly' && c.n < 1 ? clamp(late) : 1, white: this.phase === 'fly' && c.n > 0 && !this.calm ? 0.5 * Math.exp(-late * 5) : 0,
      deep: { shut: dh < 48, gas: gas.filter((g) => long(less(g.p, e)) < 330 + g.r).sort((a, b) => long(less(a.p, e)) - a.r - long(less(b.p, e)) + b.r), go, flow: k.stars > 0.1 ? k.stars : 0.12 * Math.sign(k.stars), star: light(k.band[2]).map((q) => 0.45 + q * 0.75), law: k.law, n: h.n, odd, tube: null } };
  }
  private plain(v: View, T: number): Scene { return { items: [], trails: [], suns: [], view: v, T, danger: 0, ring: 0, hole: { x: 0, y: 0, r: 0 }, core: 0, belt: [0, 0, 0, 0], sun: [1, 1, 1], fill: 0, dim: 1, stars: 0, warp: 0, fade: 1, white: 0, rewind: 0, bloom: 0.3 }; }
  private odd(T: number) {
    const { find: q, kind, day } = this.c, d = long(less(q.p, this.pos)); if (d > 90 || dot(less(q.p, this.pos), this.ahead) < -q.r * 2) return null;
    // each has its good side: how far its top leans to you, how it is turned, how much it sways, how fast it spins
    const [lean, turn, sway, spin] = POSE[q.id], to = unit(less(this.pos, q.p)), Y: V3 = q.id === 'astronaut' ? round([0, 1, 0], to, 0.35 + 0.3 * Math.sin(T * 0.23)) : [0, 1, 0], u = unit(add(Y, to, lean)), z = round(unit(less(to, u.map((k) => k * dot(to, u)) as V3)), u, turn + sway * Math.sin(T * 0.4) + spin * T), x = cross(u, z);
    // the light comes from behind you, so that you see it well
    const L = unit(add(add(day, unit(less(this.pos, q.p)), 0.9), [0, 0.5, 0])), amb = light(kind.band[1]).map((k, i) => k * 0.5 + light(kind.clouds[0]?.[0] ?? '#333333')[i] * 0.16 + 0.03); return { id: q.id, p: q.p, r: q.r, M: [...x, ...u, ...z], light: L, amb, seen: 1 - soft(d, 70, 88) };
  }
  /** Where the two things worth flying to are on the screen; at the edge when they are outside it. */
  marks(v: View, W: number, H: number, edge: { x: number; top: number; bottom: number }): Mark[] {
    if (this.phase !== 'fly' || this.c.n < 1) return []; const L: Mark[] = []; for (const what of ['find', 'hole'] as const) { if (what === 'find' && this.found) continue; const p = this.c[what].p, s = this.see(p, v), far = long(less(p, this.pos)); let { x, y } = s; const out = s.w <= 0 || x < 6 || x > W - 6 || y < 6 || y > H - 6; let dx = x - v.cx, dy = y - v.cy; if (s.w <= 0) { dx = -dx; dy = -dy; if (Math.hypot(dx, dy) < 1) dx = 1; } const a = Math.atan2(dy, dx); if (out) { const k = Math.min(Math.abs((dx > 0 ? W - edge.x - v.cx : v.cx - edge.x) / (dx || 1e-3)), Math.abs((dy > 0 ? H - edge.bottom - v.cy : v.cy - edge.top) / (dy || 1e-3))); x = v.cx + dx * k; y = v.cy + dy * k; } L.push({ what, x, y, off: out, a, far, size: s.w > 0 ? (this.c[what].r * (what === 'hole' ? 3 : 1) * v.f) / s.w : 0 }); } return L;
  }
  /** Something was tapped: go there. */
  pick(x: number, y: number, v: View, T: number, marks: Mark[]): boolean {
    if (this.phase !== 'fly') return false; const m = marks.find((q) => Math.hypot(q.x - x, q.y - y) < 36); if (m) { this.aim(m.what); return true; }
    const f = this.c.find, s0 = this.see(f.p, v); if (s0.w > 0 && s0.w < 60 && Math.hypot(s0.x - x, s0.y - y) < Math.max((f.r * v.f) / s0.w, 18)) { if (this.found && f.id === 'door') this.goal = { what: 'door', at: () => f.p, r: f.r }; else this.aim('find'); return true; }
    let best: Thing | null = null, w0 = 1e9; for (const o of this.c.around(this.pos).things) { const p = Cosmos.at(o, T), s = this.see(p, v), R = Math.max((o.r * v.f) / s.w, 18); if (s.w > o.r && s.w < w0 && s.w < 80 && Math.hypot(s.x - x, s.y - y) < R) { best = o; w0 = s.w; } }
    if (best) { const o = best; let t = T; this.goal = { what: 'thing', at: () => Cosmos.at(o, (t = this.clock ?? t)), r: o.r }; this.wait = 0; return true; } return false;
  }
  clock: number | undefined;
}
