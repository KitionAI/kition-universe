// Guards for data/game.yaml (the game at /play/). Called by check-data.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';

/** @returns the parsed file; what is wrong goes into `errors` */
export function checkGame({ errors, order, marks, banned }) {
  const text = fs.readFileSync(path.resolve('data/game.yaml'), 'utf8');
  const game = load(text);
  const bad = (m) => errors.push(`game.yaml: ${m}`);
  const both = (v, where) => { if (!v?.en || !v?.zh) bad(`${where}: missing en/zh`); };
  const holes = (t) => [...String(t).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  const parts = (t) => String(t).split('|').length;

  const released = game.planets.filter((p) => !p.unreleased).map((p) => p.id);
  if (released.join() !== order.join()) bad(`released planets must be ${order.join(', ')}; got ${released.join(', ')}`);
  const rules = new Set(game.rules.map((r) => r.id));
  for (const r of game.rules) {
    both(r.name, `rule ${r.id}`); both(r.body, `rule ${r.id}`);
    for (const k of r.khp ?? []) if (!/^A\d+$/.test(k)) bad(`rule ${r.id}: ${k} is not a KHP assertion number`);
    if (!game.questions.some((q) => q.rule === r.id)) bad(`no question leads to the rule ${r.id}`);
  }
  for (const p of game.planets) {
    for (const k of ['game', 'play', 'is']) both(p[k], `${p.id}.${k}`);
    if (!rules.has(p.rule)) bad(`${p.id}: unknown rule ${p.rule}`);
    if (p.colors?.length !== 3 || p.colors.some((c) => !/^#[0-9a-f]{6}$/.test(c))) bad(`${p.id}: colors must be three #rrggbb`);
    if (p.sky?.length !== 4 || p.sky.some((x) => !(x >= 0))) bad(`${p.id}: sky must be [sea, clouds, bands, lights]`);
    const file = `src/game/levels/${p.id}.ts`;
    if (!!p.level !== fs.existsSync(path.resolve(file))) bad(`${p.id}: level is ${!!p.level}, but ${file} ${p.level ? 'is missing' : 'exists'}`);
    if (p.level && (!p.unreleased || process.env.GAME_PREVIEW === '1') && !fs.existsSync(path.resolve(`public/assets/game/${p.id}.webp`))) bad(`${p.id}: public/assets/game/${p.id}.webp (the kit's real interface) is missing`);
    if (marks.test(p.game.en + p.play.en + p.is.en)) bad(`${p.id}: trademark`);
    if (p.level) for (const k of ['h', 'did', 'is']) if (!game.text[`card.${p.id}.${k}`]) bad(`${p.id}: card.${p.id}.${k} is missing`);
  }
  for (const q of game.questions) {
    both(q.q, `question ${q.id}`); both(q.a, `question ${q.id}`);
    const p = game.planets.find((x) => x.id === q.planet);
    if (!p) bad(`question ${q.id}: unknown planet ${q.planet}`);
    else if (p.rule !== q.rule) bad(`question ${q.id} teaches ${q.rule}, but ${q.planet} teaches ${p.rule}`);
  }
  for (const [k, v] of Object.entries(game.text)) {
    both(v, k);
    if (holes(v?.en) !== holes(v?.zh)) bad(`${k}: the {holes} differ between en and zh`);
    if (/parts|tracks|col$|^layer/.test(k) && parts(v?.en) !== parts(v?.zh)) bad(`${k}: en and zh have a different number of parts`);
  }
  // every string a script asks for exists
  const src = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? src(path.join(d, e.name)) : /\.ts$/.test(e.name) ? [path.join(d, e.name)] : []));
  for (const f of src('src/game')) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bt\('([a-z0-9.]+)'/g)) if (!game.text[m[1]]) bad(`${f} asks for ${m[1]}, which has no text`);
  for (const re of banned) if (re.test(text)) errors.push(`game.yaml contains banned wording ${re}`);
  return game;
}

const picture = (id) => `assets/game/${id}.webp`;
const planets = () => load(fs.readFileSync(path.resolve('data/game.yaml'), 'utf8')).planets;

/** An Astro integration: takes the pictures of unreleased kits out of every build but the preview,
 * and keeps the preview out of search engines. */
export const gamePreview = (preview) => ({
  name: 'game-preview',
  hooks: { 'astro:build:done': ({ dir }) => {
    const out = fileURLToPath(dir);
    if (preview) fs.writeFileSync(path.join(out, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n');
    else for (const p of planets()) if (p.unreleased) fs.rmSync(path.join(out, picture(p.id)), { force: true });
  } },
});

const KB = 1024, FIRST = 300 * KB, LEVEL = 150 * KB;
/** The built site: /play/ is not listed anywhere, unreleased kits are not in it, and it loads fast. */
export function checkGameDist({ errors, game, files, preview = process.env.GAME_PREVIEW === '1' }) {
  const read = (f) => fs.readFileSync(f, 'utf8'), bad = (f, m) => errors.push(`${f}: ${m}`);
  for (const f of ['dist/play/index.html', 'dist/zh/play/index.html', 'dist/merge/index.html', 'dist/zh/merge/index.html']) if (!/<meta name="robots" content="noindex"/.test(read(f))) bad(f, 'the game is not listed yet, so it must be noindex');
  if (/\/(play|merge)\//.test(read('dist/sitemap.xml'))) bad('dist/sitemap.xml', 'lists a game that is noindex');
  if (!preview) for (const p of game.planets.filter((q) => q.unreleased)) {
    const name = `Kition ${p.id[0].toUpperCase()}${p.id.slice(1)}`, call = `${p.id}_run`;
    if (fs.existsSync(`dist/${picture(p.id)}`)) bad(`dist/${picture(p.id)}`, `${name} is not released yet`);
    for (const f of files.filter((q) => /\.(html|txt|xml|js|json)$/.test(q))) { const s = read(f); if (s.includes(name) || s.includes(call)) bad(f, `names ${name}, which is not released yet`); }
  }
  // what a visitor downloads before the first picture, and for a level; compressed, as it is sent
  const imports = (f, seen = new Set()) => { if (seen.has(f)) return seen; seen.add(f); for (const m of read(f).matchAll(/(?:from|import)\s*"(\.\/[^"]+\.js)"/g)) imports(path.join(path.dirname(f), m[1]), seen); return seen; };
  const size = (set) => [...set].reduce((n, f) => n + gzipSync(read(f)).length, 0);
  const html = read('dist/play/index.html'), entry = [...html.matchAll(/<script type="module" src="[^"]*?(\/_astro\/[^"]+\.js)"/g)].map((m) => `dist${m[1]}`);
  if (!entry.length) return bad('dist/play/index.html', 'loads no script');
  const first = new Set(entry.flatMap((f) => [...imports(f)])), sizes = { first: size(first) };
  if (sizes.first > FIRST) bad('dist/play/', `${Math.round(sizes.first / KB)} KB of scripts before the first picture; at most ${FIRST / KB}`);
  for (const f of files.filter((q) => /_astro\/(sheet|scene|music)\.[^/]+\.js$/.test(q))) { const own = size([...imports(f)].filter((q) => !first.has(q))); sizes[path.basename(f).split('.')[0]] = own; if (own > LEVEL) bad(f, `the level is ${Math.round(own / KB)} KB; at most ${LEVEL / KB}`); }
  return Object.entries(sizes).map(([k, n]) => `${k} ${Math.ceil(n / KB)} KB`).join(', ');
}
