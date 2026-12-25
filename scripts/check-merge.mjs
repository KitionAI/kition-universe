// Guards for the merge game at /merge/ and the journey at /explore/: their words, and the built pages. Called by check-data.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { KINDS } from '../src/merge/cosmos.ts';
import { ALL } from '../src/merge/kits.ts';
import { ORIGINS, figure } from '../src/merge/origins.ts';
import { TEXT } from '../src/merge/text.ts';
import { hasSong, licensed } from './explore-song.mjs';

export function checkMerge({ errors, order, marks, banned }) {
  const bad = (m) => errors.push(`src/merge/text.ts: ${m}`), holes = (s) => [...String(s).matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join(), { en, zh } = TEXT;
  if ([...ALL].sort().join() !== [...order].sort().join()) errors.push(`src/merge/kits.ts: the worlds must be the released kits; got ${ALL.join(', ')}`);
  for (const id of ALL) if (!fs.existsSync(`src/merge/icons/${id}.svg`)) errors.push(`src/merge/icons/${id}.svg is missing`);
  for (const k of new Set([...Object.keys(en), ...Object.keys(zh)])) { if (!en[k] || !zh[k]) bad(`${k}: missing en/zh`); else if (typeof en[k] === 'string' && holes(en[k]) !== holes(zh[k])) bad(`${k}: the {holes} differ between en and zh`); }
  // the picture of a result is written in a font cut down to these characters
  const chars = fs.readFileSync('src/merge/fonts/chars.txt', 'utf8'); for (const l of ['en', 'zh']) for (const k of ['made', 'hook', 'hole', 'title', 'explore', 'scan', 'scan2', 'daily', 'names', 'kinds']) for (const c of (typeof TEXT[l][k] === 'object' ? Object.values(TEXT[l][k]) : [TEXT[l][k]]).flat().join('')) if (!chars.includes(c)) bad(`${l}.${k}: "${c}" is not in the font of the picture (src/merge/fonts/chars.txt)`);
  for (const l of ['en', 'zh']) for (const [k, ids] of [['kinds', KINDS.map((q) => q.id)], ['origins', [...ALL]]]) if (Object.keys(TEXT[l][k]).sort().join() !== ids.sort().join()) bad(`${l}.${k}: must name exactly ${ids.join(', ')}`);
  if (Object.keys(ORIGINS).sort().join() !== [...ALL].sort().join()) errors.push('src/merge/origins.ts: every kit needs its figure'); else for (const id of ALL) if (figure(id).P.some((p) => p.some((q) => !(q >= 0 && q <= 20)))) errors.push(`src/merge/origins.ts: ${id} leaves its field of 21 by 21`);
  for (const l of ['en', 'zh']) { for (const id of order) if (!TEXT[l].kits[id]) bad(`${l}: ${id} has no line`); const all = JSON.stringify(TEXT[l]); if (marks.test(all)) bad(`${l}: trademark ${all.match(marks)[0]}`); for (const re of banned) if (re.test(all)) bad(`${l}: banned wording ${re}`); }
}

const MOST = 60 * 1024;
/** The journey is the front page and may be found, /explore/ says so too, the game is in no list yet; both have their picture for links, and their scripts stay small. */
export function checkMergeDist({ errors }) {
  const read = (f) => fs.readFileSync(f, 'utf8'), bad = (f, m) => errors.push(`${f}: ${m}`), seen = new Set(), walk = (f) => { if (seen.has(f)) return; seen.add(f); for (const m of read(f).matchAll(/(?:from|import)\s*"(\.\/[^"]+\.js)"/g)) walk(path.join(path.dirname(f), m[1])); };
  for (const [f, home] of [['dist/merge/index.html'], ['dist/zh/merge/index.html'], ['dist/index.html', '/'], ['dist/zh/index.html', '/zh/'], ['dist/explore/index.html', '/'], ['dist/zh/explore/index.html', '/zh/']]) { const html = read(f), hides = /<meta name="robots" content="noindex"/.test(html), at = new URL(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? 'http://none/none').pathname; if (!home && !hides) bad(f, 'the game is not listed yet, so it must be noindex'); if (home && hides) bad(f, 'the front page must not be noindex'); if (home && at !== home) bad(f, `its canonical address must be ${home}, not ${at}`); for (const m of html.matchAll(/<script type="module" src="[^"]*?(\/_astro\/[^"]+\.js)"/g)) walk(`dist${m[1]}`); }
  if (/\/(merge|explore)\//.test(read('dist/sitemap.xml'))) bad('dist/sitemap.xml', 'lists a game that is noindex');
  for (const f of ['og', 'og-explore']) if (!fs.existsSync(`dist/assets/merge/${f}.jpg`)) bad(`dist/assets/merge/${f}.jpg`, 'the picture for links is missing');
  if (!fs.existsSync('dist/assets/merge/fonts-license.txt')) bad('dist/assets/merge/fonts-license.txt', 'the licences of the fonts are missing');
  let sounds = 0; for (const f of fs.readdirSync('dist', { recursive: true })) if (/\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i.test(String(f))) { sounds++; if (!licensed(`dist/${f}`)) bad(`dist/${f}`, 'a recording must not be published without its licence (public/assets/merge/music-license.txt)'); }
  if (sounds !== Number(hasSong())) bad('dist/', `has ${sounds} recordings; /explore/ plays one when there is data/universe.mp3, else none`); if (!fs.existsSync('dist/assets/merge/music-license.txt')) bad('dist/assets/merge/music-license.txt', 'the licence of the music is missing');
  if (!seen.size) bad('dist/merge/index.html', 'loads no script'); const n = [...seen].reduce((s, f) => s + gzipSync(read(f)).length, 0); if (n > MOST) bad('dist/merge/', `${Math.round(n / 1024)} KB of scripts; at most ${MOST / 1024}`); return `${Math.ceil(n / 1024)} KB`;
}
