// What a game leaves behind: its worlds in orbit, small ones round big ones, and in the middle a black
// hole, the Sun, or an ember that is still waiting to become one.
import type { Wild } from './cosmos';
import type { KitWorld } from './kits';
import { RADII, SUN } from './world';
import { N, U, W, type V3 } from './camera';

export interface Seed { t: number; kit?: KitWorld; /** ground of its own, and in which place it is painted */ wild?: Wild; map?: number; /** where it was on the board */ x?: number; y?: number; r?: number; a?: number; spin?: number }
export interface Orb { t: number; kit?: KitWorld; r: number; a: number; ph: number; w: number; lean: [number, number]; host: number; from: Seed; order: number }
export type Middle = 'ember' | 'sun' | 'hole';
/** the ring of Saturn needs room too */
const room = (o: { t: number; r: number }) => o.r * (o.t === 8 ? 1.72 : 1.05);
export class Universe {
  orbs: Orb[] = []; middle: Middle; core: number; outer: number; sun?: Seed;
  constructor(seeds: Seed[], hole: boolean, /** two on each circle, and no moons */ pairs = false) {
    const L = seeds.slice(0, 40).sort((a, b) => b.t - a.t || (b.r ?? 0) - (a.r ?? 0)), grow = hole ? 1 : Math.min(1.7, Math.max(1.15, 2 - seeds.length * 0.05)), size = (t: number) => (t === SUN ? 0.34 : (0.05 + RADII[t] * 0.56) * grow); this.middle = hole ? 'hole' : L[0]?.t === SUN ? 'sun' : 'ember'; if (this.middle === 'sun') this.sun = L.shift(); this.core = { hole: 0.2, sun: 0.74, ember: 0.40 }[this.middle];
    // the small ones become moons when there are many worlds; the others get a circle of their own, big ones not all outside
    const big = L.filter((s, i) => pairs || i < 6 || (s.t > 3 && i < 13)), small = L.filter((s) => !big.includes(s)), order = big.map((_, i) => i).sort((a, b) => ((a * 5 + 2) % 11) - ((b * 5 + 2) % 11) || a - b); let at = { hole: 2.0, sun: 1.02, ember: 0.62 }[this.middle], last = 0;
    order.forEach((i, n) => { const s = big[i], r = size(s.t), moons = small.filter((_, m) => m % big.length === i).length, wide = Math.max(room({ t: s.t, r }), moons ? r * 1.5 + 0.16 : 0); const twin = pairs && n % 2; if (!twin) { at += n ? last + wide + 0.10 : wide; last = wide; } else last = Math.max(last, wide); this.orbs.push({ t: s.t, kit: s.kit, r, a: at, ph: (pairs ? (n >> 1) * 1.9 + (n % 2) * Math.PI : n * 2.4) + 0.6, w: 0.76 / at ** 1.5, lean: [Math.sin((pairs ? n >> 1 : n) * 1.9) * 0.055, Math.cos((pairs ? n >> 1 : n) * 2.7) * 0.055], host: -1, from: s, order: n }); (s as Seed & { n?: number }).n = n; });
    small.forEach((s, m) => { const host = order.indexOf(m % big.length), h = this.orbs[host], k = Math.floor(m / big.length), r = Math.min(size(s.t), h.r * 0.5) * 0.8; this.orbs.push({ t: s.t, kit: s.kit, r, a: Math.max(room(h), h.r * 1.5) + r + 0.03 + k * 0.09, ph: m * 1.7, w: 0.9 - k * 0.2, lean: [0.2, 0.1], host, from: s, order: this.orbs.length }); }); this.outer = at + last;
  }
  /** Where a world is at a time; the moons follow theirs. */
  at(i: number, T: number): V3 { const o = this.orbs[i], p = o.ph + o.w * T, c = Math.cos(p) * o.a, s = Math.sin(p) * o.a, h = c * o.lean[0] + s * o.lean[1], m: V3 = o.host < 0 ? [0, 0, 0] : this.at(o.host, T); return [m[0] + U[0] * c + W[0] * s + N[0] * h, m[1] + U[1] * c + W[1] * s + N[1] * h, m[2] + U[2] * c + W[2] * s + N[2] * h]; }
}
