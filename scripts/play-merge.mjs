// Checks the merge game at /merge/: its rules without a picture, then real games with a mouse, a finger
// and a keyboard. Run: pnpm build && pnpm test:merge [--dir dist-preview | --url http://…]
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { load } from 'js-yaml';
import { ALL, SETS } from '../src/merge/kits.ts';
import { TEXT } from '../src/merge/text.ts';
import { RADII, SUN, World, think } from '../src/merge/world.ts';

const ok = (s) => console.log(`✓ ${s}`), run = (w, sec) => { for (let i = 0; i < sec * 60 && !w.over && !w.frozen; i++) w.step(1 / 60); };
const put = (w, t, x, y) => w.bodies.push({ id: 900 + w.bodies.length, t, x, y, vx: 0, vy: 0, r: RADII[t], a: 0, w: 0, age: 1, out: 0, fresh: false, dead: false });
const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
{ // the rules
  const w = new World(1); w.fire(0); run(w, 1.5); w.fire(0); run(w, 1.5); assert.deepEqual(w.bodies.map((b) => b.t), [1]); assert.equal(w.score, 10); ok('two meteors become a moon');
  const play = (seed) => { const g = new World(seed), r = rng(seed); for (let i = 0; i < 60 && !g.over; i++) { g.fire(think(g, 1, r)); run(g, 0.8); assert(g.bodies.every((b) => Number.isFinite(b.x + b.y) && Math.hypot(b.x, b.y) < 2)); } return g; };
  assert.equal(play(11).score, play(11).score); assert(play(11).score > 1000); ok('the same seed and the same shots give the same universe');
  const u = play(12), s = u.save(), n = u.score, k = u.bodies.length; u.fire(1); run(u, 2); u.load(s); assert.equal(u.score, n); assert.equal(u.bodies.length, k); u.fire(1); run(u, 2); assert(u.shots > 1); ok('undo brings back the board and the score');
  const h = new World(3); put(h, 7, -0.15, 0); put(h, 7, 0.15, 0); put(h, 0, 0, 0.6); put(h, 0, 0, -0.6); put(h, 3, 0.7, 0); run(h, 0.3); assert.equal(h.best, 8); assert(h.bodies.every((b) => b.t > 0) && h.now > 0 && h.next > 0); ok('the first Saturn burns up every meteor, and none come back');
  const b = new World(4); put(b, SUN, -0.3, 0); put(b, SUN, 0.3, 0); run(b, 1); assert(b.frozen); assert.equal(b.score, 5000); b.reborn(); assert.equal(b.universe, 2); assert.equal(b.bodies.length, 0); b.fire(0); run(b, 1.5); b.fire(0); run(b, 1.5); assert.equal(b.score, 5020); ok('two suns make a black hole, and the next universe counts double');
  const o = new World(5); for (let i = 0; i < 9; i++) put(o, 8 + (i % 2), Math.cos(i * 0.7) * 0.75, Math.sin(i * 0.7) * 0.75); let sec = 0; while (!o.over && sec < 20) { o.step(1 / 60); sec += 1 / 60; if (sec < 2) assert(!o.over, 'over too early'); } assert(o.over); ok(`a crowded ring ends the game, after two seconds of warning (${sec.toFixed(1)} s)`);
}
{ // the worlds are the kits
  const here = path.join(import.meta.dirname, '..'), kits = load(fs.readFileSync(path.join(here, 'data/game.yaml'), 'utf8')).planets.filter((k) => !k.unreleased), names = Object.fromEntries(SETS.flat().map((k) => [k.id, k.name]));
  assert.deepEqual([...ALL].sort(), kits.map((k) => k.id).sort()); for (const s of SETS) { assert.equal(s.length, SUN); assert.equal(new Set(s.map((k) => k.id)).size, SUN); }
  for (const k of kits) { assert.equal(names[k.id].toLowerCase(), k.id); assert(fs.existsSync(path.join(here, `src/merge/icons/${k.id}.svg`)), `${k.id} has no icon`); } for (const l of ['en', 'zh']) assert.deepEqual(Object.keys(TEXT[l].kits).sort(), [...ALL].sort()); ok(`two games show all ${ALL.length} released kits, each with its name, its icon and its line`);
}
const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i < 0 ? '' : argv[i + 1]; }, dir = opt('--dir') || 'dist'; let url = opt('--url'), server;
if (!url) { const root = path.resolve(dir), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }; server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith(path.sep)) f += 'index.html'; if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': type[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((r) => server.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${server.address().port}`; }
const browser = await chromium.launch({ args: [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), T = { timeout: 15000 };
const open = async (lang, ctx, init) => { const p = await (await browser.newContext(ctx)).newPage(); p.bad = []; p.on('pageerror', (e) => p.bad.push(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|software WebGL/.test(m.text())) p.bad.push(m.text().slice(0, 300)); }); if (init) await p.addInitScript(init); await p.goto(`${url}${lang}/merge/`); await p.waitForTimeout(1500); return p; };
const board = (p) => p.evaluate(() => ({ n: merge.w.bodies.length, score: merge.w.score, shots: merge.w.shots, mode: merge.mode }));
const spot = (p) => p.evaluate(() => { const a = merge.think(); return merge.px(Math.cos(a) * 0.9, Math.sin(a) * 0.9); });
await Promise.all([
  (async () => { // a mouse, a whole game
    const p = await open('/zh', { viewport: { width: 1440, height: 810 } }); await p.click('#go', T); await p.waitForTimeout(700); for (let i = 0; i < 24; i++) { const [x, y] = await spot(p); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(520); } const a = await board(p); assert.equal(a.shots, 24); assert(a.score > 100);
    await p.waitForTimeout(900); const s = await board(p), [x, y] = await spot(p); await p.mouse.click(x, y); await p.waitForTimeout(300); await p.click('#undo', T); await p.waitForTimeout(200); const u = await board(p); assert.equal(u.shots, s.shots); assert.equal(u.score, s.score); assert(await p.locator('#undo').isDisabled());
    await p.evaluate(() => { const r = [8, 9, 8, 9, 8, 9, 8, 9]; merge.put(r.map((t, i) => [t, Math.cos(i * 0.8) * 0.8, Math.sin(i * 0.8) * 0.8])); }); await p.locator('#again').waitFor({ timeout: 25000 }); await p.waitForTimeout(1100); assert.equal((await p.locator('#sum').textContent()).replace(/,/g, ''), String((await board(p)).score)); await p.click('#again', T); await p.waitForTimeout(300); const g = await board(p); assert.equal(g.mode, 'play'); assert.equal(g.score, 0); assert.equal(await p.evaluate(() => merge.set), 1, 'the second game has the other kits');
    const had = await p.evaluate(() => JSON.parse(localStorage.getItem('kition.merge.kits'))); assert(had.length >= 3 && had.every((k) => SETS[0].some((q) => q.id === k))); await p.reload(); await p.waitForTimeout(1200); await p.click('#go', T); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => merge.set), 0); assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('kition.merge.kits')).filter((k) => k !== 'film').sort()), had.filter((k) => k !== 'film').sort()); assert.deepEqual(p.bad, []); ok('a mouse: a game, an undo, the end, and again');
  })(),
  (async () => { const p = await open('', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await p.tap('#go'); await p.waitForTimeout(700); for (let i = 0; i < 16; i++) { const [x, y] = await spot(p); await p.touchscreen.tap(x, y); await p.waitForTimeout(520); } const a = await board(p); assert.equal(a.shots, 16); assert(a.score > 50); assert.deepEqual(p.bad, []); ok('a finger on a phone'); })(),
  (async () => { const p = await open('', { viewport: { width: 1024, height: 640 } }); await p.keyboard.press('Space'); await p.waitForTimeout(700); for (let i = 0; i < 14; i++) { const k = i % 3 ? 'ArrowLeft' : 'ArrowRight'; await p.keyboard.down(k); await p.waitForTimeout(120); await p.keyboard.up(k); await p.keyboard.press('Space'); await p.waitForTimeout(480); } assert.equal((await board(p)).shots, 14); assert.deepEqual(p.bad, []); ok('only the keyboard'); })(),
  (async () => { const p = await open('/zh', { viewport: { width: 1440, height: 810 } }); await p.click('#go', T); const set = await p.evaluate(() => merge.set); await p.evaluate(() => merge.put([[10, -0.42, 0], [10, 0.44, 0], [5, 0, 0.7], [6, 0, -0.7]])); await p.waitForFunction(() => merge.mode === 'hole', null, T); await p.waitForFunction(() => merge.mode === 'play' && merge.w.universe === 2, null, T); assert.equal(await p.evaluate(() => merge.set), 1 - set); assert.deepEqual(p.bad, []); ok('two suns, a black hole, a second universe'); })(),
  (async () => { const p = await open('', { viewport: { width: 800, height: 600 } }, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k === 'webgl2' ? null : g.call(this, k, ...a); }; }); assert(await p.locator('#nogl').isVisible()); ok('without WebGL 2 it says so'); })(),
]).catch((e) => { console.error(`✗ ${e.stack.split('\n').slice(0, 6).join('\n')}`); process.exitCode = 1; });
await browser.close(); server?.close();
