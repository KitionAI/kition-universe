// Loads data/game.yaml, the copy and the planets of the game at /play/.
import fs from 'node:fs';
import path from 'node:path';
import { load } from 'js-yaml';
import type { L, Lang } from './universe';

export interface GamePlanet { id: string; rule: string; level?: boolean; unreleased?: boolean; colors: [string, string, string]; sky: [number, number, number, number]; game: L; play: L; is: L }
export interface GameRule { id: string; name: L; body: L; khp?: string[] }
export interface GameQuestion { id: string; planet: string; rule: string; q: L; a: L }
interface GameFile { rules: GameRule[]; planets: GamePlanet[]; questions: GameQuestion[]; text: Record<string, L> }

/** The preview build shows planets whose kit is not released yet; no other build names them. */
const PREVIEW = process.env.GAME_PREVIEW === '1';
const RINGS = ['table', 'slide', 'design'];

export function game(lang: Lang) {
  const f = load(fs.readFileSync(path.resolve('data/game.yaml'), 'utf8')) as GameFile;
  const planets = f.planets.filter((p) => PREVIEW || !p.unreleased);
  const open = new Set(planets.map((p) => p.id));
  return {
    lang,
    planets: planets.map((p) => ({ id: p.id, name: p.id === 'cad' || p.id === 'pdf' || p.id === 'html' ? p.id.toUpperCase() : p.id[0].toUpperCase() + p.id.slice(1), rule: p.rule, level: !!p.level, page: !p.unreleased, ring: RINGS.includes(p.id), colors: p.colors, sky: p.sky, game: p.game[lang], play: p.play[lang], is: p.is[lang] })),
    rules: f.rules.map((r) => ({ id: r.id, name: r.name[lang], body: r.body[lang] })),
    questions: f.questions.filter((q) => open.has(q.planet)).map((q) => ({ id: q.id, planet: q.planet, q: q.q[lang], a: q.a[lang] })),
    text: Object.fromEntries(Object.entries(f.text).filter(([k]) => PREVIEW || !/^(card\.)?music\./.test(k)).map(([k, v]) => [k, v[lang]])),
  };
}
export type GameData = ReturnType<typeof game>;
