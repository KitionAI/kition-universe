// The rules and the physics of the game, without a picture: circles that fall to the middle, and two
// of a kind that become one of the next. Lengths are in radii of the danger ring. Same seed, same shots,
// same universe.
export const RADII = [0.0577, 0.0800, 0.1042, 0.1330, 0.1655, 0.2027, 0.2437, 0.2864, 0.3329, 0.3813, 0.4371];
export const SUN = 10, LAUNCH = 1.13, POOL = 5;
export const worth = (t: number) => ((t * (t + 1)) / 2) * 10;

export interface Body { id: number; t: number; x: number; y: number; vx: number; vy: number; r: number; a: number; w: number; age: number; out: number; fresh: boolean; dead: boolean }
export type Happening =
  | { k: 'merge'; t: number; x: number; y: number; combo: number; points: number; a: Body; b: Body; into: Body }
  | { k: 'hit'; x: number; y: number; v: number; t: number }
  | { k: 'sweep'; t: number; gone: Body[] }
  | { k: 'hole'; x: number; y: number; points: number }
  | { k: 'over'; body: Body };

// mulberry32 by Tommy Ettinger, in the public domain (CC0)
const mulberry = (s: number) => { const f = () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; return { f, get s() { return s; }, set s(v) { s = v; } }; };
const H = 1 / 480, G = 2.6, OUT = 2.2, LINK = 0.85;

export class World {
  bodies: Body[] = []; score = 0; combo = 0; best = 0; shots = 0; merges = 0; universe = 1; floor = 0; over = false; frozen = false;
  now = 0; next = 0; time = 0; made = new Set<number>([0]); happened: Happening[] = [];
  private rnd; private id = 1; private rest = 0; private since = 9;
  seed: number;
  constructor(seed: number) { this.seed = seed; this.rnd = mulberry(seed); this.now = 0; this.next = 0; }
  private draw() { const n = this.shots; return n < 2 ? 0 : n < 6 ? Math.floor(this.rnd.f() * 3) : this.floor + Math.floor(this.rnd.f() * POOL); }

  /** Everything needed to come back to this moment. */
  save() { return { bodies: this.bodies.map((b) => ({ ...b })), score: this.score, best: this.best, shots: this.shots, merges: this.merges, now: this.now, next: this.next, made: new Set(this.made), dice: this.rnd.s, universe: this.universe, floor: this.floor }; }
  load({ dice, ...s }: ReturnType<World['save']>) { Object.assign(this, { ...s, bodies: s.bodies.map((b) => ({ ...b })), made: new Set(s.made) }); this.rnd.s = dice; this.combo = 0; this.over = false; }

  fire(angle: number): Body {
    const c = Math.cos(angle), s = Math.sin(angle), b: Body = { id: this.id++, t: this.now, x: c * LAUNCH, y: s * LAUNCH, vx: -c * 1.9, vy: -s * 1.9, r: RADII[this.now], a: 0, w: 0, age: 0, out: 0, fresh: true, dead: false };
    this.bodies.push(b); this.shots++; this.now = this.next; this.next = this.draw(); return b;
  }
  /** Where a shot from here would stop first: the ghost of the aim line. */
  aim(angle: number, r = RADII[this.now]): { x: number; y: number; hit: Body | null } {
    const c = Math.cos(angle), s = Math.sin(angle); let d = LAUNCH, hit: Body | null = null;
    for (const b of this.bodies) { const along = LAUNCH - (b.x * c + b.y * s), off = Math.abs(-b.x * s + b.y * c), sum = b.r + r; if (off >= sum) continue; const t = along - Math.sqrt(sum * sum - off * off); if (t > 0 && t < d) { d = t; hit = b; } }
    return { x: c * (LAUNCH - d), y: s * (LAUNCH - d), hit };
  }
  step(dt: number) {
    if (this.over || this.frozen) return; this.rest += Math.min(dt, 0.05); this.time += dt; while (this.rest >= H) { this.rest -= H; this.sub(); if (this.over || this.frozen) return; }
  }
  private sub() {
    const B = this.bodies, n = B.length; this.since += H; if (this.since > LINK) this.combo = 0;
    const px: number[] = [], py: number[] = [], damp = Math.exp(-1.15 * H);
    for (let i = 0; i < n; i++) {
      const b = B[i], d = Math.hypot(b.x, b.y) || 1e-6, g = (G * Math.min(1, d / 0.12)) / d; b.age += H; b.vx = (b.vx - b.x * g * H) * damp; b.vy = (b.vy - b.y * g * H) * damp; b.w *= Math.exp(-0.7 * H);
      if (b.r < RADII[b.t]) b.r = Math.min(RADII[b.t], b.r + RADII[b.t] * 3.4 * H);
      px[i] = b.x; py[i] = b.y; b.x += b.vx * H; b.y += b.vy * H; b.a += b.w * H;
    }
    const pairs: [Body, Body][] = [], hits: [Body, Body, number, number][] = [];
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, sum = a.r + b.r, q = dx * dx + dy * dy; if (q >= sum * sum) continue;
      const d = Math.sqrt(q) || 1e-6, nx = dx / d, ny = dy / d, ma = a.r * a.r, mb = b.r * b.r, deep = Math.min(sum - d, 0.02) * 0.6; a.x -= (nx * deep * mb) / (ma + mb); a.y -= (ny * deep * mb) / (ma + mb); b.x += (nx * deep * ma) / (ma + mb); b.y += (ny * deep * ma) / (ma + mb);
      if (!k) { hits.push([a, b, nx, ny]); if (a.t === b.t) pairs.push([a, b]); }
    }
    // speeds follow from where everything ended up; a push out of an overlap never becomes a throw
    for (let i = 0; i < n; i++) { const b = B[i]; let vx = (b.x - px[i]) / H, vy = (b.y - py[i]) / H; const v = Math.hypot(vx, vy), m = b.fresh ? 4 : 1.15; if (v > m) { vx *= m / v; vy *= m / v; } b.vx = vx; b.vy = vy; }
    for (const [a, b, nx, ny] of hits) {
      const tx = -ny, ty = nx, rel = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty - (a.w * a.r + b.w * b.r), ma = a.r * a.r, mb = b.r * b.r, f = rel * 0.045; // friction: surfaces drag each other, so planets roll
      a.vx += (tx * f * mb) / (ma + mb); a.vy += (ty * f * mb) / (ma + mb); b.vx -= (tx * f * ma) / (ma + mb); b.vy -= (ty * f * ma) / (ma + mb); a.w += (f * mb * 1.6) / (ma + mb) / a.r; b.w += (f * ma * 1.6) / (ma + mb) / b.r;
      for (const [p, q] of [[a, b], [b, a]]) if (p.fresh) { p.fresh = false; this.happened.push({ k: 'hit', x: (a.x * b.r + b.x * a.r) / (a.r + b.r), y: (a.y * b.r + b.y * a.r) / (a.r + b.r), v: Math.hypot(p.vx - q.vx, p.vy - q.vy), t: p.t }); }
    }
    for (const b of B) if (b.fresh && Math.hypot(b.x, b.y) < 0.05) b.fresh = false;
    for (const [a, b] of pairs) if (!a.dead && !b.dead && a.age > 0.06 && b.age > 0.06) { this.merge(a, b); if (this.frozen) return; }
    if (pairs.length) this.bodies = this.bodies.filter((b) => !b.dead);
    for (const b of this.bodies) { const far = Math.hypot(b.x, b.y) + b.r * 0.55; if (!b.fresh && far > 1) { b.out += H; if (b.out > OUT) { this.over = true; this.happened.push({ k: 'over', body: b }); return; } } else b.out = Math.max(0, b.out - H * 2); }
  }
  private merge(a: Body, b: Body) {
    a.dead = b.dead = true; this.combo = this.since < LINK ? this.combo + 1 : 1; this.since = 0; this.merges++; const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, t = a.t + 1;
    if (t > SUN) { const points = 5000 * this.universe; this.score += points; this.made.add(t); this.best = t; this.frozen = true; this.happened.push({ k: 'hole', x, y, points }); return; }
    const points = worth(t) * this.combo * this.universe, into: Body = { id: this.id++, t, x, y, vx: (a.vx + b.vx) / 2, vy: (a.vy + b.vy) / 2, r: RADII[a.t] * 1.02, a: a.a, w: (a.w + b.w) / 2, age: 0, out: 0, fresh: false, dead: false };
    this.score += points; this.best = Math.max(this.best, t); this.made.add(t); this.bodies.push(into);
    for (const o of this.bodies) { if (o === into || o.dead) continue; const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1, near = RADII[t] * 1.9 + o.r; if (d < near) { const k = (0.75 * (1 - d / near) * RADII[t]) / Math.max(o.r, 0.1); o.vx += (dx / d) * k; o.vy += (dy / d) * k; } }
    this.happened.push({ k: 'merge', t, x, y, combo: this.combo, points, a, b, into });
    // the first Saturn burns up every meteor, the first Jupiter every moon, the first Sun every Mercury; they do not come back
    if (t - 7 > this.floor) { this.floor = t - 7; const gone = this.bodies.filter((o) => !o.dead && o.t < this.floor); gone.forEach((o) => { o.dead = true; }); this.now = Math.max(this.now, this.floor); this.next = Math.max(this.next, this.floor); this.bodies = this.bodies.filter((o) => !o.dead); this.happened.push({ k: 'sweep', t: this.floor - 1, gone }); }
  }
  /** After the black hole: an empty, richer universe. */
  reborn() { this.bodies = []; this.universe++; this.floor = 0; this.now = this.next = 0; this.shots = 2; this.frozen = false; this.combo = 0; }
  get danger() { let m = 0; for (const b of this.bodies) if (!b.fresh) m = Math.max(m, Math.hypot(b.x, b.y) + b.r * 0.55); return m; }
}

/** A player that looks for its own kind: runs the title screen, and measures how hard the game is. */
export function think(w: World, skill = 1, rnd = Math.random): number {
  if (rnd() > skill) return rnd() * Math.PI * 2; let best = -1e9, at = 0;
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2 + rnd() * 0.05, p = w.aim(a), h = Math.hypot(p.x, p.y), s = (p.hit ? (p.hit.t === w.now ? 3 : -0.32 * Math.abs(p.hit.t - w.now - 1)) : 1) - h * 2.4 + rnd() * 0.25; if (s > best) { best = s; at = a; } } return at;
}
