// Where the 17 planets are, and the camera set-ups of the story. One place, so every scene agrees.
import { Stage, tall, type Shot } from './stage';
import type { PlanetAt } from './gl/space';
import { type Cam, type V3, add, norm } from './gl/math';

export const SUN: V3 = [-0.62, 0.5, 0.6];
const HOME: Cam = { ro: [0, 0, 30], ta: [0, 0, 0], fl: 2.2, sh: [0, 0] };
let at: V3[] = [], key = '';

/** Across (of the width), up, and how much farther than the middle: a loose spiral from Motion outward. */
const SPIRAL = [[0.0, 0.1, 1], [0.17, 0.31, 3], [0.41, 0.24, 2], [0.48, -0.1, -1], [0.31, -0.36, -3], [0.05, -0.38, -4], [-0.2, -0.22, -2], [-0.29, 0.12, 0], [-0.13, 0.46, 3], [0.13, 0.67, 5], [0.42, 0.63, 4], [0.68, 0.42, 1], [0.8, 0.04, -2], [0.72, -0.35, -4], [0.49, -0.67, -5], [0.17, -0.74, -6], [-0.2, -0.64, -6]];

/** A spiral, laid out on the screen of the moment and then put at different depths. */
export function layout(n: number): V3[] {
  const k = `${tall()}|${(innerWidth / innerHeight).toFixed(2)}|${n}`; if (k === key) return at; key = k; const asp = innerWidth / innerHeight; at = [];
  for (let i = 0; i < n; i++) {
    let x: number, y: number, z: number;
    if (tall()) { const row = Math.floor(i / 3), c = i % 3; x = (c - 1) * asp * 0.62 + (row % 2 ? 0.05 : -0.05); y = 0.46 - row * 0.226 + (c === 1 ? 0.03 : 0); if (i >= n - (n % 3 || 3)) x = (c - ((n % 3 || 3) - 1) / 2) * asp * 0.7; z = 30 + ((i * 7) % 5) - 2; }
    else { const [a, b, d] = SPIRAL[i % SPIRAL.length]; x = a * asp; y = b; z = 30 + d; }
    at.push(Stage.at(HOME, x, y, z));
  }
  return at;
}
export const planetsAt = (n: number, lit = 1): PlanetAt[] => layout(n).map((c, i) => ({ i, c, r: tall() ? 0.8 : 1.25, lit }));
export const overview = (): Shot => ({ cam: HOME, sun: SUN });
/** Close to one planet. x and y say where it sits on the screen, k how many radii away. */
export function near(p: PlanetAt, k: number, x: number, y: number, dir: V3 = [0, 0.067, 1], sun: V3 = SUN): Shot { return { cam: { ro: add(p.c, norm(dir), p.r * k), ta: p.c, fl: 2.2, sh: [x, y] }, sun }; }
/** One world as big as a world, for the shots just above a planet. */
export const giant = (i: number, c: V3): PlanetAt[] => [{ i, c, r: 60, lit: 1 }];
