// The universes. Each has a number, and the number decides everything in it: the same number is the same
// universe for everyone, and it goes on in every direction for as long as somebody flies.
import type { V3 } from './camera';
import { WORLDS, type KitWorld } from './kits.ts';

export const LAST = 9999999;
/** What the picture does to all it shows, in the order of post.frag. */
export const LAWS = ['', 'negative', 'noir', 'fold', 'draft', 'pixel'] as const;
export interface Kind {
  id: string; /** out of a hundred */ often: number; law?: (typeof LAWS)[number];
  /** the band of its galaxy, dim and bright, and the glow in the middle */ band: [string, string, string]; /** clouds in the sky, inner and outer colour */ clouds: [string, string][];
  /** colour of daylight, of its worlds, of the gas you can fly through */ day: string; worlds: string[]; gas: [string, string][];
  /** how many worlds, how large, how many stars; which maps they use */ many: number; big: number; stars: number; maps: number[];
}
const EARTHY = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const KINDS: Kind[] = [
  { id: 'sea', often: 10, band: ['#0a2f4a', '#12636b', '#6fe0d0'], clouds: [['#35e0cf', '#0a2c66'], ['#3b8bff', '#07204d'], ['#52ffc0', '#06384a'], ['#2f6bd8', '#101a4e']], day: '#d8fff6', worlds: ['#1fb8b0', '#2f7be0', '#7ff0d8', '#1d4f9c'], gas: [['#3df5dc', '#0b3f9c'], ['#4aa8ff', '#0a2a5c']], many: 1, big: 1, stars: 1, maps: [5, 6, 7, 1, 4] },
  { id: 'giant', often: 8, band: ['#33203f', '#7a4a2f', '#ffc27a'], clouds: [['#ffb066', '#4a1d4a'], ['#d9793a', '#2a1440'], ['#ffd9a0', '#5a2a22'], ['#9a5ad0', '#241238']], day: '#fff0d8', worlds: ['#d98a3a', '#c7a36a', '#8a4a9a', '#e0c08a'], gas: [['#ffb45e', '#5a1f55'], ['#ffd8a8', '#6b2f1c']], many: 0.7, big: 3.2, stars: 1, maps: [8, 9, 6, 4] },
  { id: 'ring', often: 8, band: ['#3a2430', '#8a5a5a', '#ffe0c8'], clouds: [['#ffc9b0', '#5a2440'], ['#f0a0a0', '#3a1a3a'], ['#ffe6c0', '#6a3a30'], ['#c890d0', '#2c1a3c']], day: '#fff4e6', worlds: ['#e8b898', '#d8a0a8', '#f0d8a8', '#b898c8'], gas: [['#ffcfb8', '#6a2a4a']], many: 1.1, big: 1.25, stars: 1, maps: [8] },
  { id: 'forge', often: 10, band: ['#3a0e0a', '#8a2a0c', '#ffb050'], clouds: [['#ff7a1e', '#5a0c12'], ['#ffb03a', '#6a1a06'], ['#ff4a2a', '#3a0618'], ['#ffd070', '#7a2408']], day: '#ffd9b0', worlds: ['#c03a14', '#e0701e', '#6a1a14', '#ffb050'], gas: [['#ff8a2a', '#7a0f14'], ['#ffc85a', '#8a2206']], many: 1.2, big: 1, stars: 0.8, maps: [0, 2, 3, 4, 10] },
  { id: 'gold', often: 8, band: ['#3a2c0c', '#8a6a1e', '#fff0b0'], clouds: [['#ffd860', '#4a2c08'], ['#e8b030', '#3a2010'], ['#fff0b0', '#6a4a10'], ['#c08a30', '#241808']], day: '#fff3cc', worlds: ['#e0a820', '#fff0c0', '#a87818', '#d8c070'], gas: [['#ffe070', '#6a3c08']], many: 1, big: 1.1, stars: 1.1, maps: [2, 4, 8, 9, 1] },
  { id: 'candy', often: 8, band: ['#4a1a4a', '#a83a7a', '#ffd0e0'], clouds: [['#ff7ac0', '#4a1a7a'], ['#ffa0d0', '#6a1a5a'], ['#8ad0ff', '#3a2a8a'], ['#ffc0a0', '#7a1a4a']], day: '#ffeef6', worlds: ['#ff6aa8', '#ffb0d0', '#8ac8ff', '#ffe0a0', '#b08aff'], gas: [['#ff8acb', '#5a1f9a'], ['#9ad8ff', '#6a2a9a']], many: 1.2, big: 1, stars: 1, maps: [4, 7, 8, 1, 9] },
  { id: 'aurora', often: 10, band: ['#0c2a2a', '#2a4a7a', '#c0ffd8'], clouds: [['#4aff9a', '#103a5a'], ['#a06aff', '#142a5a'], ['#7affc8', '#2a1a6a'], ['#d06aff', '#1a1a4a']], day: '#eafff2', worlds: ['#3ac890', '#8a5ae0', '#4a90d0', '#c0ffe0'], gas: [['#5affa8', '#3a2aa8'], ['#b87aff', '#0f4a6a']], many: 1, big: 1, stars: 1, maps: EARTHY },
  { id: 'crowd', often: 7, band: ['#1a2440', '#4a4a8a', '#ffe0b0'], clouds: [['#ff9a5a', '#3a2a6a'], ['#5ac8ff', '#1a2a6a'], ['#ffe07a', '#5a2a5a'], ['#7aff9a', '#1a3a5a']], day: '#ffffff', worlds: ['#e84a3a', '#f0a020', '#3aa850', '#2a7ae0', '#a04ad0', '#ff7ab0'], gas: [['#8ab8ff', '#3a2a7a']], many: 3.4, big: 0.62, stars: 0.8, maps: EARTHY },
  { id: 'broken', often: 7, band: ['#26282e', '#4a5058', '#ffd0a0'], clouds: [['#a0a8b8', '#24283a'], ['#d89a6a', '#2a1c20'], ['#8090a8', '#1a2030'], ['#c0b0a0', '#30241e']], day: '#fff2e0', worlds: ['#8a8078', '#6a7078', '#a08a70'], gas: [['#c8b8a8', '#2a3044']], many: 1.8, big: 0.9, stars: 0.9, maps: [0, 0, 0, 2, 1] },
  { id: 'draft', often: 5, law: 'draft', band: ['#1a2a4a', '#3a5a9a', '#ffffff'], clouds: [['#4a7ac0', '#14284a'], ['#6a9ae0', '#1a305a']], day: '#ffffff', worlds: ['#b0b8c8', '#8a98b0', '#d0d8e8'], gas: [], many: 1.4, big: 1.3, stars: 0.5, maps: [1, 2, 8, 9, 0] },
  { id: 'negative', often: 5, law: 'negative', band: ['#102a4a', '#4a2a5a', '#ffd0a0'], clouds: [['#ff8a5a', '#2a1a5a'], ['#5ac0ff', '#1a2a5a'], ['#c07aff', '#2a1a4a']], day: '#ffffff', worlds: ['#e07a4a', '#4a90d0', '#c0a060', '#a05ac0'], gas: [['#ff9a7a', '#3a2a8a']], many: 1, big: 1.1, stars: 1.2, maps: EARTHY },
  { id: 'fold', often: 5, law: 'fold', band: ['#2a0f3f', '#5a2a8a', '#ffc0e8'], clouds: [['#ff5a9a', '#2a1a7a'], ['#5affe0', '#2a1a6a'], ['#ffb04a', '#5a1a5a'], ['#7a8aff', '#1a1a5a']], day: '#fff0ff', worlds: ['#ff6a8a', '#5ad0e0', '#ffc05a', '#8a6aff'], gas: [['#ff6ac0', '#2a2aa8'], ['#5af0ff', '#5a1a9a']], many: 1.3, big: 1.3, stars: 1, maps: EARTHY },
  { id: 'pixel', often: 5, law: 'pixel', band: ['#141a4a', '#4a2a8a', '#ffe070'], clouds: [['#ff4a8a', '#2a1a7a'], ['#2ae0d0', '#141a6a'], ['#ffb02a', '#6a1a4a']], day: '#ffffff', worlds: ['#ff4a4a', '#ffc02a', '#2ac85a', '#2a8aff', '#c04aff'], gas: [['#ff5ab0', '#2a2ac0']], many: 1.5, big: 1.4, stars: 0.7, maps: [5, 3, 8, 9, 6, 10] },
  { id: 'noir', often: 3, law: 'noir', band: ['#22242c', '#5a5c66', '#ffffff'], clouds: [['#d0d0d8', '#20222c'], ['#a0a0a8', '#14161c'], ['#ffffff', '#34343c']], day: '#ffffff', worlds: ['#a0a0a0', '#d0d0d0', '#606060'], gas: [['#e0e0e8', '#24262e']], many: 0.9, big: 1.4, stars: 1, maps: [1, 2, 8, 9, 5] },
  { id: 'last', often: 1, band: ['#020204', '#050508', '#0a0606'], clouds: [], day: '#ffb890', worlds: ['#4a3a34', '#3a3434'], gas: [], many: 0, big: 1.2, stars: 0.012, maps: [1, 2, 0] },
];
/** Before anything: the one that is still to be made. */
export const EMPTY: Kind = { id: 'empty', often: 0, band: ['#000000', '#000000', '#000000'], clouds: [], day: '#ffffff', worlds: ['#ffffff'], gas: [], many: 0, big: 1, stars: 0, maps: [0] };
/** Numbers out of whole numbers: always the same ones. */
const stir = (h: number) => { h = Math.imul(h ^ (h >>> 16), 0x7a35b2d9); h = Math.imul(h ^ (h >>> 13), 0x5d8f4e6b); return (h ^ (h >>> 15)) >>> 0; };
const roll = (...of: number[]) => { let h = 0x3c91a7e5; for (const n of of) h = stir(h + (n | 0)); return () => { h = (h + 0x6d2b79f5) | 0; return stir(h) / 4294967296; }; };
export const kindOf = (n: number): Kind => { if (n < 1) return EMPTY; let x = roll(n, 1)() * 100; return KINDS.find((k) => (x -= k.often) < 0) ?? KINDS[0]; };
/** The kit whose planet is hidden in a universe: in most there is none. Not where half of the picture is missing, nor where all is dark. */
export const homeOf = (n: number): string => { const r = roll(n, 4); return n < 1 || r() > 0.12 || ['fold', 'last'].includes(kindOf(n).id) ? '' : WORLDS[Math.floor(r() * WORLDS.length)].kit.id; };
/** Any universe, or, when asked, one of a kind, or one that will do. */
export function some(rnd: () => number, kind?: string, ok?: (n: number) => boolean): number { let n = 2; for (let i = 0; i < 4000; i++) { n = 2 + Math.floor(rnd() * (LAST - 1)); if ((!kind || kindOf(n).id === kind) && (!ok || ok(n))) break; } return n; }
/** The first journey goes through these, and ends where there is nothing yet. */
export const PATH = ['sea', 'giant', 'draft', 'negative', 'fold', 'empty'];
/** Where the next hole leads: first the story of PATH, then anywhere, first of all to kinds nobody has seen. Hidden planets are rare: one near
 *  the end of the story, then never within three universes, and at the latest in the tenth; none twice before all are found. `q` moves on. */
export function onward(q: { path: number; dry: number }, found: Record<string, number>, seen: Set<string>, rnd = Math.random): number {
  const i = q.path, first = i < PATH.length, dry = ++q.dry, all = Object.keys(found).length >= WORLDS.length, hides = first ? i === 3 : dry > 3 && (dry > 9 || rnd() < 0.25), ok = (n: number) => { const id = homeOf(n); return hides ? !!id && (all || !found[id]) : !id; }, fresh = KINDS.filter((k) => !seen.has(k.id));
  if (hides) q.dry = 0; if (first) { q.path++; return PATH[i] === 'empty' ? 0 : some(rnd, PATH[i], ok); } return some(rnd, !hides && fresh.length && rnd() < 0.6 ? fresh[Math.floor(rnd() * fresh.length)].id : undefined, ok);
}
export const parse = (s: string | null) => (/^[1-9]\d{0,6}$/.test(s ?? '') ? Number(s) : 0);

/** Ground made for one universe: which way, from what number, in which colours (dark, middle, light, glow), and then: how thick its air is,
 *  how it shines, how much it glows by day, whether it is hollow, how it leans, and its ring, from where and how wide. */
export interface Wild { way: number; seed: number; ink: string[]; air: number; shine: number; day: number; hollow: boolean; lean: number; ring: [number, number] }
/** How many of them a universe has, and in how many ways the shader can make one (wild() in bake.frag). */
export const WILDS = 8, WAYS = 14;
const INKS = '1a10265a2f7ae7a6ffff5ad0 0d1b2a1f6f78c9f7e83dffd0 2b0f0aa33a12ffd08aff6a1a 14110f4a4540d8d0c4ffb347 0b2b143f8f3ae6f2a0b8ff3a 3b0a2ac2255cffd6e0ff3b6b 1010383b5bdbdbe4ff6aa8ff 3a2a05c99a1efff3bfffe14a 0a0a0c23242a8a8f98ff2a2a 20303a8fb8c4ffffff7fe8ff 3d1f10b5764af3dcc0ff9a4a 06222a0e7c86ff8a5cffd166 2a08457b1fa2ffb300ffe082 08310fc62828fdf0d5ff5252 1d2b1f7d8f69e9edc9d4ff8a 4a0d0d8d6e6390e0ef48cae4'.split(' ').map((s) => s.match(/.{6}/g)!.map((h) => `#${h}`));
/** A world on its way round a point; `sun` is where its light comes from, when it has one of its own. */
export interface Thing { c: V3; a: number; ph: number; w: number; tilt: number; r: number; t: number; hue: string; dye: number; sun?: V3; spin: number; lean: number; kit?: KitWorld }
/** The planet of a kit. */
export type Home = Thing & { kit: KitWorld };
export interface Gas { p: V3; r: number; galaxy: boolean; hue: [string, string]; seed: number; n: V3; k: number }
const CELL = 30, SEEN = 3;
const unit = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l) as V3; }, away = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export class Cosmos {
  n: number; kind: Kind; /** the one planet of a kit, if there is one */ home: Home | null = null; /** the grounds of this universe; a world has the one of its `t` less 12 */ wilds: Wild[] = []; hole: { p: V3; r: number; n: V3 }; day: V3; seed: number; private port: Thing[] = []; private gases: Gas[] = []; private cells = new Map<string, { L: Thing[]; g: Gas | null }>(); private last = ''; private seen: Thing[] = []; private fog: Gas[] = [];
  constructor(n: number) {
    this.n = n; const k = (this.kind = kindOf(n)), r = roll(n, 3), side = r() < 0.5 ? -1 : 1, up = r() < 0.5 ? -1 : 1; this.seed = stir(n) % 997;
    // you come out near something large with the light behind it; the hole is far ahead; if a kit has its planet here, it is far off the way
    this.day = unit([-side * 0.75, 0.28 * up, -0.62 + r() * 0.5]); this.hole = { p: [side * (18 + r() * 22), up * (6 + r() * 10), -150 - r() * 25], r: 1.15, n: unit([(r() - 0.5) * 0.7, 1, (r() - 0.2) * 0.5]) };
    if (n < 1) return; const g = roll(n, 5), mixed = <X>(L: X[]) => L.map((x) => ({ x, o: g() })).sort((a, b) => a.o - b.o).map((q) => q.x), ways = mixed([...Array(WAYS).keys()]).sort((a, b) => ({ forge: [0, 11, 12], broken: [11, 8, 0], crowd: [7, 13, 4] }[k.id] ?? []).indexOf(b) - ({ forge: [0, 11, 12], broken: [11, 8, 0], crowd: [7, 13, 4] }[k.id] ?? []).indexOf(a)), inks = mixed(INKS);
    this.wilds = ways.slice(0, WILDS).map((way, i) => { const [a, b, c, d] = inks[i], ring = k.id === 'ring' || g() < 0.24; return { way, seed: 1 + g() * 60, ink: [...(g() < 0.3 ? [c, b, a] : g() < 0.4 ? [b, a, c] : [a, b, c]), d], air: g() < 0.35 ? 0 : 0.3 + g() * 1.1, shine: [3, 4, 9, 10].includes(way) ? 0.2 + g() * 0.7 : g() * 0.15, day: way === 0 || way === 11 ? 1 : 0.12, hollow: way === 11, lean: (g() - 0.5) * 2.4, ring: ring ? [1.25 + g() * 0.6, 0.06 + g() ** 2 * 1.3] : [0, 0] }; });
    const t = k.maps[Math.floor(r() * k.maps.length)], R = Math.min(k.big, 2.2) * (2.6 + r() * 1.1), at: V3 = [side * (R + 3.2), -up * (R * 0.35), -17 - R]; this.port.push(this.world(r, at, R, k.id === 'last' ? t || 2 : 12));
    for (let i = 0; i < 2; i++) this.port.push({ ...this.world(r, at, 0.24 + r() * 0.3, 1), a: R * (1.7 + i * 0.6), ph: 2.2 + i * 2.5, w: 0.05 / (i + 1), tilt: 0.3 });
    if (k.id === 'last') { this.port.push(this.sun(r, [-side * 9, up * 2, -44], 2.2, '#ff7a4a')); this.port[0].sun = [-side * 9, up * 2, -44]; }
    const id = homeOf(n); if (id) { // far from the way to the hole, so that somebody has to look for it
      const q = roll(n, 6), { kit, t } = WORLDS.find((w) => w.kit.id === id)!; let c: V3 = [0, 0, 0]; for (let j = 0; j < 200; j++) { const th = 0.85 + q() * 1.35, a = (q() < 0.5 ? 0 : Math.PI) + (q() - 0.5) * 2.2 /* never straight above */, d = 170 + q() * 90; c = [Math.sin(th) * Math.cos(a) * d, Math.sin(th) * Math.sin(a) * d * 0.55, -Math.cos(th) * d]; if ([-0.2, 0, 0.3, 0.6, 1].every((u) => away(c, this.hole.p.map((x) => x * u) as V3) > 74)) break; } this.home = { ...this.world(q, c, 2.1 + q() * 0.6, t), hue: kit.hue, dye: kit.dye, kit };
    }
    if (k.gas.length) this.gases.push({ p: [side * 8, up * 4, -92], r: 30, galaxy: false, hue: k.gas[0], seed: r() * 9, n: unit([r() - 0.5, 1, r() - 0.5]), k: 1 }); if (k.stars > 0.1) this.gases.push({ p: [-side * (110 + r() * 30), up * (35 + r() * 25), -190], r: 62, galaxy: true, hue: k.gas[1] ?? k.gas[0] ?? [k.band[2], k.band[1]], seed: r() * 9, n: unit([side * 0.45, 0.75, 0.62]), k: 1 });
  }
  private world(r: () => number, c: V3, size: number, t: number): Thing { const { worlds, id } = this.kind; return { c, a: 0, ph: 0, w: 0, tilt: 0, r: size, t, hue: worlds[Math.floor(r() * worlds.length)], dye: id === 'crowd' || id === 'pixel' || id === 'candy' ? 0.9 : 0.35 + r() * 0.55, spin: r() * 6.28, lean: (r() - 0.5) * 1.1 }; }
  /** What a planet is made of: mostly ground of this universe, now and then one that looks like home. */
  private ground(r: () => number): number { const { maps } = this.kind, t = maps[Math.floor(r() * maps.length)]; return r() < 0.85 || t === 10 ? 12 + Math.floor(r() * WILDS) : t; }
  private sun(r: () => number, c: V3, size: number, hue?: string): Thing { return { ...this.world(r, c, size, 10), hue: hue ?? ['#ffffff', '#ffd9a8', '#a8d0ff', '#ff9a6a', '#ffffff'][Math.floor(r() * 5)], dye: 0 }; }
  /** What is in one box of space; nothing in it ever comes near the planet of a kit or the hole. */
  private cell(x: number, y: number, z: number) {
    const key = `${x},${y},${z}`, had = this.cells.get(key); if (had) return had; const { kind: k, n } = this, r = roll(n, x, y, z), c: V3 = [(x + 0.2 + r() * 0.6) * CELL, (y + 0.2 + r() * 0.6) * CELL, (z + 0.2 + r() * 0.6) * CELL], L: Thing[] = [];
    const clear = away(c, this.hole.p) > 40 && away(c, [0, 0, 10]) > 26 && away(c, [0, 0, -18]) > 20;
    if (clear && r() < 0.36 * Math.min(k.many, 2.4)) {
      const what = r(), more = Math.max(1, k.many / 2.4); if (k.id === 'broken' ? what < 0.75 : what < 0.13) { for (let i = 0, m = 9 + r() * 9; i < m; i++) L.push({ ...this.world(r, c, 0.07 + r() ** 3 * 1.1, 0), a: 1 + r() * 6, ph: r() * 6.28, w: 0.03, tilt: r() - 0.5, dye: 0.4 }); if (r() < 0.6) L.push(this.world(r, c, 1.1 + r(), 2)); }
      else if (what < 0.72) { const R = (0.9 + r() * 1.3) * Math.min(k.big, 1.7), m = (1 + Math.floor(r() * 3)) * more; L.push(this.sun(r, c, R)); if (what > 0.62) L.push({ ...this.sun(r, c, R * 0.7), a: R * 2.6, ph: 0, w: 0.12 }); let a = R * 2.2, t = this.ground(r); for (let i = 0; i < m; i++) { const z = (0.16 + r() ** 2.2 * 1.7) * k.big; a += z * 1.7 + 0.6 + (r() * 1.6) / more; L.push({ ...this.world(r, c, z, t), a, ph: r() * 6.28, w: 0.05 / (i + 1), tilt: (r() - 0.5) * 0.7, sun: c }); a += z * 1.7; /* never two alike side by side */ t = t > 11 ? 12 + ((t - 11 + Math.floor(r() * (WILDS - 2))) % WILDS) : this.ground(r); } }
      else { const R = (0.6 + r() ** 1.7 * 2.9) * Math.min(k.big, 2); L.push(this.world(r, c, R, this.ground(r))); for (let i = 0, m = r() * 4; i < m; i++) L.push({ ...this.world(r, c, (0.12 + r() * 0.24) * k.big, r() < 0.5 ? 1 : this.ground(r)), a: R * (2 + i * 0.6), ph: r() * 6.28, w: 0.09 / (i + 1), tilt: (r() - 0.5) * 0.6 }); }
    }
    const g = k.gas.length && ((x % 4) + 4) % 4 === 1 && ((y % 3) + 3) % 3 === 1 && ((z % 4) + 4) % 4 === 1 && away(c, this.hole.p) > 85 ? { p: c, r: 22 + r() * 18, galaxy: r() < 0.3, hue: k.gas[Math.floor(r() * k.gas.length)], seed: r() * 9, n: unit([r() - 0.5, r() + 0.2, r() - 0.5]), k: 1 } : null; const h = this.home, free = (o: Thing) => (!h || Math.abs(away(o.c, h.c) - o.a) > o.r + h.r * 4.6) && Math.abs(away(o.c, this.hole.p) - o.a) > o.r + 16, made = { L: L.filter(free), g }; if (this.cells.size > 1500) this.cells.clear(); this.cells.set(key, made); return made;
  }
  /** Everything around a place. */
  around(eye: V3): { things: Thing[]; gas: Gas[] } {
    const q = eye.map((v) => Math.floor(v / CELL)), key = q.join(); if (key !== this.last) { this.last = key; this.seen = this.home ? [...this.port, this.home] : [...this.port]; this.fog = [...this.gases]; if (this.n > 0) for (let x = -SEEN; x <= SEEN; x++) for (let y = -SEEN; y <= SEEN; y++) for (let z = -SEEN; z <= SEEN; z++) { const { L, g } = this.cell(q[0] + x, q[1] + y, q[2] + z); this.seen.push(...L); if (g) this.fog.push(g); } } return { things: this.seen, gas: this.fog };
  }
  static at(o: Thing, T: number): V3 { if (!o.a) return o.c; const p = o.ph + o.w * T, c = Math.cos(p) * o.a, s = Math.sin(p) * o.a; return [o.c[0] + c, o.c[1] + s * Math.sin(o.tilt), o.c[2] + s * Math.cos(o.tilt)]; }
}
