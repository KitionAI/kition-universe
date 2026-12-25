// Plays the game at /play/ in a real browser, the way people do: with a mouse, on a phone, with the
// keyboard only, with reduced motion, and without WebGL. Run: pnpm build && pnpm test:game
//   pnpm test:game --dir dist-preview      another build
//   pnpm test:game --url https://…         a site that is already up
//   pnpm test:game sheet keys              only these runs
//   pnpm test:game --shots <folder>        also keeps a picture of each step
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i < 0 ? '' : argv.splice(i, 2)[1]; };
const dir = opt('--dir') || 'dist', shots = opt('--shots'); let url = opt('--url'), server;
if (shots) fs.mkdirSync(shots, { recursive: true });
if (!url) {
  if (!fs.existsSync(`${dir}/play/index.html`)) { console.error(`✗ ${dir}/play/index.html is missing: run pnpm build first`); process.exit(1); }
  const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }, root = path.resolve(dir);
  server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith(path.sep)) f += 'index.html'; if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': type[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${server.address().port}`;
}
const browser = await chromium.launch({ args: [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const T = { timeout: 15000 }, DESK = { width: 1440, height: 810 }, PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
let failed = 0;

/** one visitor: a page, what went wrong on it, and a few ways to act */
async function visitor(name, lang, hash, ctx = { viewport: DESK }, prepare, expected = /^$/) {
  const p = await (await browser.newContext(ctx)).newPage(), log = []; let n = 0;
  const ok = (what, good) => { log.push(`${good ? '  ✓' : '  ✗'} ${what}`); if (!good) failed++; };
  p.on('pageerror', (e) => ok(`no script error: ${e.message}`, false)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|software WebGL/.test(m.text()) && !expected.test(m.text())) ok(`nothing on the console: ${m.text().slice(0, 300)}`, false); });
  if (prepare) await p.addInitScript(prepare);
  await p.goto(`${url}${lang === 'zh' ? '/zh' : ''}/play/${hash}`); await p.waitForTimeout(1200);
  const v = {
    p, ok, log, name, touch: !!ctx.hasTouch,
    snap: async (k) => { if (shots) await p.screenshot({ path: `${shots}/${name}-${String(n++).padStart(2, '0')}-${k}.png` }); },
    on: async (id) => { const good = await p.waitForFunction((i) => document.getElementById(i).classList.contains('on'), id, T).then(() => true, () => false); ok(`reaches ${id}`, good); if (!good) throw new Error(`stuck before ${id}`); },
    seen: (s) => p.locator(s).waitFor(T),
    at: async (x, y) => { if (v.touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); },
    hit: async (s) => { await p.locator(s).waitFor(T); if (v.touch) await p.locator(s).tap(T); else await p.locator(s).click(T); },
    hold: async (s, ms) => { await p.locator(s).waitFor(T); const r = await p.locator(s).boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); },
    ask: (part, f, ...a) => p.evaluate(([part, f, a]) => window.game.parts.get(part)[f](...a), [part, f, a]),
    stats: () => p.evaluate(() => ({ ...window.game.x.stats })),
    /** nothing sticks out of the page to the side, and no button is covered by another element */
    tidy: async (where) => { const bad = await p.evaluate(() => [...document.querySelectorAll('.scr.on .btn, .scr.on h2, .scr.on p, #hud button, #hud a')].filter((e) => e.offsetParent && !e.closest('[hidden]')).flatMap((e) => { const r = e.getBoundingClientRect(), t = e.textContent.trim().slice(0, 24); if (!r.width) return []; if (r.left < -1 || r.right > innerWidth + 1) return [`${t}: outside the page`]; if (e.matches('.btn') && r.bottom <= innerHeight) { const q = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (q && !e.contains(q)) return [`${t}: covered by ${q.id || q.className || q.tagName}`]; const c = document.querySelector('#call.on code')?.getBoundingClientRect(); if (c && r.right > c.left && r.left < c.right && r.bottom > c.top && r.top < c.bottom) return [`${t}: under the call`]; } return []; })); ok(`${where}: nothing covered or cut${bad.length ? ` (${bad.join('; ')})` : ''}`, !bad.length); },
  };
  return v;
}

/** the first 90 seconds, up to the planets */
async function story(v) {
  const { p, ok } = v, t = Date.now(); await v.tidy('open'); await v.snap('open'); await v.hold('#wake', 1700); await v.on('old');
  for (let i = 0; i < 3; i++) { const r = await p.locator('#shot').boundingBox(); await v.at(r.x + r.width * (0.3 + i * 0.1), r.y + r.height * 0.5); await p.waitForTimeout(1650); }
  ok('three clicks on a picture, three misses', (await v.stats()).misses === 3); await v.tidy('old'); await v.snap('old'); await v.hit('#old-next'); await v.on('core'); await p.waitForTimeout(700);
  await v.hit('#wrap'); ok('wrapping it explains why that is not enough', await p.locator('#why').isVisible()); await v.tidy('core'); await v.snap('core'); await v.hold('#dig', 2900); await v.seen('#core-next'); ok('three layers are named', (await p.locator('.lay.on').count()) === 3); await v.tidy('core, open'); await v.snap('layers');
  await v.hit('#core-next'); await v.on('again'); await p.waitForTimeout(900); await v.hit('#objs button'); ok('the same job, without a miss', (await p.locator('#versus td:last-child').allTextContents()).join() === ',0,0,1' || (await p.locator('#versus tbody td:last-child').allTextContents()).join() === '0,0,1'); await v.tidy('again'); await v.snap('again');
  await v.hit('#again-next'); await v.on('pick'); const all = await p.locator('#dock button').count(); await p.waitForFunction((n) => document.querySelectorAll('#dock button.on').length === n, all, T); await p.waitForTimeout(2600); ok(`all ${all} planets are lit, ${Math.round((Date.now() - t) / 1000)} s from the start`, all >= 16); await v.tidy('pick'); await v.snap('pick');
  const i = await p.evaluate(() => window.game.x.data.planets.findIndex((q) => q.id === 'sheet')); await p.locator(`#dock button[data-i="${i}"]`).dispatchEvent('click'); await p.waitForTimeout(2500); await v.tidy('one planet'); await v.snap('planet'); await v.hit('#land'); await v.on('sheet');
}
async function sheet(v) {
  const { p, ok } = v; await p.waitForTimeout(2300); let n = 0; const [w, h] = await p.evaluate(() => [innerWidth, innerHeight]), fix = p.locator('#bubble button');
  await v.at(w * 0.61, h * 0.64); while (n++ < 16 && !(await fix.isVisible())) { const m = /([A-Z]\d+)/.exec(await p.locator('#bubble p').textContent()); if (!m) break; const c = await v.ask('sheet', 'cell', m[1]); await p.waitForTimeout(120); await v.at(...c); }
  ok(`asking ${n} cells leads to what is broken`, await fix.isVisible()); await v.tidy('a broken cell'); await v.snap('ask'); await v.hit('#bubble button'); await v.hold('#sheet-all', 1500); await p.waitForTimeout(1700); await v.snap('all');
  for (let k = 0; k < 2; k++) for (const c of await v.ask('sheet', 'faults')) { await v.at(c[0], c[1]); await p.waitForTimeout(150); if (await fix.isVisible()) { await v.hit('#bubble button'); await p.waitForTimeout(500); break; } }
  await v.seen('#sheet-what'); await v.tidy('the lights are on'); await v.snap('lights'); ok('three repairs, and the time is known', (await v.stats()).seconds > 0); await card(v, '#sheet-what');
}
async function scene(v) {
  const { p, ok } = v; await p.waitForTimeout(900); await v.tidy('scene'); await v.snap('parts'); const worst = [5, 2, 0, 3, 1, 4];
  for (const i of worst) { const c = await v.ask('scene', 'spot', i); await v.at(c[0], c[1]); await p.waitForTimeout(150); } ok('six taps on parts fill six steps', (await p.locator('#steps li:not(.none)').count()) === 6); await v.hit('#scene-run'); let k = 1;
  for (; k < 8; k++) { await p.waitForFunction(() => !document.querySelector('#scene-fix').hidden || !document.querySelector('#scene-what').hidden, null, { timeout: 25000 }); if (await p.locator('#scene-what').isVisible()) break; if ((await v.ask('scene', 'built')) !== 0) ok('a failed run leaves nothing built', false); if (k === 1) { await v.tidy('a failed run'); await v.snap('failed'); } await v.hit('#scene-fix'); }
  ok(`the worst order is built in ${k} runs, and each failed one left nothing`, k > 1 && k < 7); await v.snap('launch'); await card(v, '#scene-what');
}
async function music(v) {
  const { p, ok } = v; await p.waitForTimeout(2600); await v.snap('orbits');
  for (const [k, i] of [[0, 0], [0, 4], [2, 0], [3, 3], [1, 2], [3, 14]]) { const q = await v.ask('music', 'spot', k, i); await v.at(q[0], q[1]); await p.waitForTimeout(160); } ok('six satellites', (await v.stats()).mine === 6);
  await v.hit('#music-ai'); await v.seen('#music-undo'); ok('the AI adds its part', (await v.stats()).ai > 8); await v.tidy('music'); await v.snap('both');
  await v.hit('#music-undo'); await p.waitForFunction(() => window.game.x.stats.ai === 0, null, T); ok('undoing the AI keeps every note of yours', (await v.stats()).mine === 6); await card(v, '#music-keep');
}
async function card(v, button) {
  const { p, ok } = v; await v.hit(button); await v.on('card'); await p.waitForTimeout(700); ok('the card shows the real interface', await p.evaluate(async () => { const m = document.querySelector('#card-img'); await m.decode(); return m.naturalWidth > 1000; })); await v.tidy('card'); await v.snap('card'); await v.hit('#card-next'); await v.on('pick');
}
/** from the first button to the end of a level without touching the mouse */
async function keys(v) {
  const { p, ok } = v, k = p.keyboard, now = () => p.evaluate(() => { const e = document.activeElement; return e.id || (e.closest('#objs') ? 'objs' : e.dataset?.i ?? e.closest('#bubble')?.id ?? ''); });
  const tab = async (id) => { for (let i = 0; i < 30; i++) { if ((await now()) === id) return; await k.press('Tab'); } throw new Error(`Tab never reaches ${id}`); }, held = async (ms) => { await k.down('Enter'); await p.waitForTimeout(ms); await k.up('Enter'); }, ready = (id) => p.waitForFunction((i) => document.activeElement.id === i, id, T);
  await tab('wake'); await held(1700); await v.on('old'); await tab('shot'); for (let i = 0; i < 3; i++) { await k.press('Enter'); await p.waitForTimeout(1650); } await ready('old-next'); await k.press('Enter'); await v.on('core'); await p.waitForTimeout(700); await tab('dig'); await held(2900); await ready('core-next'); await k.press('Enter'); await v.on('again'); await p.waitForTimeout(900); await tab('objs'); await k.press('Enter'); await ready('again-next'); await k.press('Enter'); await v.on('pick'); await p.waitForTimeout(4200);
  await tab(await p.evaluate(() => String(window.game.x.data.planets.findIndex((q) => q.id === 'sheet')))); await k.press('Enter'); await ready('land'); await k.press('Enter'); await v.on('sheet'); await p.waitForTimeout(2600);
  const go = async (dx, dy) => { for (let i = 0; i < Math.abs(dx); i++) await k.press(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); for (let i = 0; i < Math.abs(dy); i++) await k.press(dy > 0 ? 'ArrowDown' : 'ArrowUp'); await p.waitForTimeout(300); await k.press('Enter'); await p.locator('#bubble button').waitFor(T); await k.press('Enter'); await p.waitForTimeout(400); };
  await go(-3, 0); await ready('sheet-all'); await held(1500); await p.waitForTimeout(1700); await go(8, -2); await go(-2, 5); await ready('sheet-what'); await k.press('Enter'); await v.on('card'); ok('the whole way by keyboard', true);
}
const noGl = () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k === 'webgl2' ? null : g.call(this, k, ...a); }; };
const RUNS = {
  story: async () => { const v = await visitor('story', 'zh', ''); await run(v, story); },
  sheet: async () => { const v = await visitor('sheet', 'en', '#sheet'); await run(v, sheet); },
  scene: async () => { const v = await visitor('scene', 'zh', '#scene'); await run(v, scene); },
  music: async () => { const v = await visitor('music', 'en', '#music'); await run(v, music); },
  phone: async () => { const v = await visitor('phone', 'en', '', PHONE); await run(v, async (q) => { await story(q); await sheet(q); }); },
  'phone-scene': async () => { const v = await visitor('phone-scene', 'zh', '#scene', PHONE); await run(v, scene); },
  'phone-music': async () => { const v = await visitor('phone-music', 'zh', '#music', PHONE); await run(v, music); },
  keys: async () => { const v = await visitor('keys', 'en', ''); await run(v, keys); },
  calm: async () => { const v = await visitor('calm', 'zh', '', { viewport: DESK, reducedMotion: 'reduce' }); await run(v, story); },
  'no-webgl': async () => { const v = await visitor('no-webgl', 'en', '', { viewport: DESK }, noGl, /WebGL 2/); await run(v, async ({ p, ok, snap }) => { ok('the questions are there as text', (await p.locator('#nogl dt:visible').count()) >= 7); await snap('text'); }); },
  'no-script': async () => { const v = await visitor('no-script', 'zh', '', { viewport: DESK, javaScriptEnabled: false }); await run(v, async ({ p, ok }) => ok('the questions are there as text', (await p.locator('#nogl dt:visible').count()) >= 7)); },
};
async function run(v, f) { try { await f(v); } catch (e) { v.ok(e.message.split('\n').slice(0, 3).join(' '), false); await v.snap('stuck'); } console.log(`${v.name}\n${v.log.join('\n')}`); await v.p.context().close(); }

const html = await (await fetch(`${url}/play/`)).text(), hasMusic = html.includes('id="music"'), want = argv.filter((a) => !a.startsWith('-')), t = Date.now();
const list = Object.keys(RUNS).filter((k) => (!want.length || want.includes(k)) && (hasMusic || !k.includes('music')));
// the longest first, five at a time: more would slow each other down and miss their beats
const LONG = ['phone', 'keys', 'story', 'calm'], queue = [...LONG.filter((k) => list.includes(k)), ...list.filter((k) => !LONG.includes(k))]; await Promise.all([0, 1, 2, 3, 4].map(async () => { while (queue.length) await RUNS[queue.shift()](); }));
await browser.close(); server?.close();
console.log(failed ? `✗ ${failed} problem${failed === 1 ? '' : 's'}` : `✓ ${list.length} runs, ${Math.round((Date.now() - t) / 1000)} s`); process.exit(failed ? 1 : 0);
