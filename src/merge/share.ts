// One game, small enough for a link: its seed, which kits it starts with, and how far somebody got.
// There is no server, so nobody checks the score in a link.
export interface Dare { seed: number; set: number; score: number; best: number; /** the worlds that were left, big ones first */ sky?: number[] }
export const SEEDS = 1e9;
export const pack = (d: Dare) => [d.seed, d.set, d.score, d.best].map((n) => n.toString(36)).join('-') + (d.sky?.length ? `-${d.sky.map((n) => n.toString(36)).join('')}` : '');
export function unpack(s: string | null): Dare | null {
  if (!/^[0-9a-z]{1,6}-[01]-[0-9a-z]{1,6}-[0-9ab](-[0-9a]{1,40})?$/.test(s ?? '')) return null; const [seed, set, score, best] = s!.split('-').map((n) => parseInt(n, 36)), sky = s!.split('-')[4]; return seed < SEEDS ? { seed, set, score, best, ...(sky ? { sky: [...sky].map((n) => parseInt(n, 36)) } : {}) } : null;
}
/** Today, by the clock of whoever plays: everyone has the same game on the same date. */
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function daily(day: string): { seed: number; set: number } { let h = 2166136261; for (const c of `universe ${day}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; return { seed: (Math.imul(h, 2246822519) >>> 0) % SEEDS, set: Math.floor(Date.parse(`${day}T00:00:00Z`) / 864e5) & 1 }; }
