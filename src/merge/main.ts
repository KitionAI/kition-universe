// The game itself: aiming, what each event looks and sounds like, and the moments between games.
import { Camera, FAR, N, type V3 } from './camera';
import { Draw, type Item, type Scene, type Trail } from './draw';
import { Universe, type Seed } from './universe';
import { LAUNCH, RADII, SUN, World, think, type Body } from './world';
import { sfx } from './sfx';
import { ALL, SETS, light as light_ } from './kits';
import { CARD, letter } from './card';
import { SEEDS, daily, pack, today, unpack, type Dare } from './share';

type Words = (typeof import('./text'))['TEXT']['en'];
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T, t = JSON.parse($('#data').textContent!) as Words;
const say = (s: string, n: string | number) => s.replaceAll('{n}', String(n)), num = (n: number) => n.toLocaleString('en-US'), mix = (a: number, b: number, k: number) => a + (b - a) * k, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** sparks of each world, in light */
const TINT = [[1.4, 0.7, 0.3], [1.1, 1.1, 1.05], [1.2, 0.75, 0.45], [1.8, 0.55, 0.18], [1.7, 1.15, 0.5], [0.35, 0.95, 1.7], [0.25, 0.5, 2], [0.6, 1.5, 1.5], [1.8, 1.3, 0.65], [1.8, 1.0, 0.55], [2.6, 1.1, 0.25], [2.4, 1.5, 0.9]];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, KEY = 'kition.merge.best';
const store = { get: () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } }, set: (n: number) => { try { localStorage.setItem(KEY, String(n)); } catch { /* a private window */ } } };
/** the kits you have made so far, and how many games you have started, kept in this browser */
const kept = <T>(k: string, or: T) => { try { return (JSON.parse(localStorage.getItem(`kition.merge.${k}`) ?? 'null') as T) ?? or; } catch { return or; } }, keep = (k: string, v: unknown) => { try { localStorage.setItem(`kition.merge.${k}`, JSON.stringify(v)); } catch { /* a private window */ } };

const FONT = '"Barlow Semi Condensed", system-ui, sans-serif';
function boot() {
  let d: Draw; try { d = new Draw($<HTMLCanvasElement>('#sky')); } catch (e) { console.warn(e); $('#nogl').hidden = false; return; }
  const over = $<HTMLCanvasElement>('#over'), g = over.getContext('2d')!;
  let w = new World(1), mode: 'title' | 'play' | 'hole' | 'end' = 'title', T = 0, last = 0, slow = 1, zoom = 1, shake = 0, flash = 0, rewind = 0, want = Math.PI / 2, show = want, load = 1, cool = 0, queued = false, shown = 0, stage = 0, endAt = 0, hinted = '', undos = 1, before: ReturnType<World['save']> | null = null, white = 0, fade = 0, slowMs = 9, seen = 0, newsT = 0, best = store.get(), aiming = !touch, told = false;
  let spin = new Map<number, number>(), waves: { x: number; y: number; r: number; k: number; t: number }[] = [], floats: { x: number; y: number; s: string; big: boolean; age: number }[] = [], hole = { x: 0, y: 0, r: 0, k: 1 }, eaten = 0;

  // three ways in: any game, today's game (one go), and a game somebody dared you to beat
  interface Game { kind: 'free' | 'daily' | 'dare'; seed: number; set: number; goal: Dare | null; day: string }
  const dare = unpack(new URLSearchParams(location.search).get('g')), done = () => { const q = kept<{ day: string; score: number } | null>('day', null); return q?.day === today() ? q : null; };
  const free = (): Game => { const n = kept('games', 0); keep('games', n + 1); return { kind: 'free', seed: (Math.random() * SEEDS) | 0, set: n % 2, goal: null, day: '' }; }, ofDay = (): Game => { const day = today(), q = daily(day); return { kind: 'daily', ...q, goal: dare?.seed === q.seed ? dare : null, day }; }, dared = (q: Dare): Game => (q.seed === daily(today()).seed && !done() ? ofDay() : { kind: 'dare', seed: q.seed, set: q.set, goal: q, day: '' });
  let game: Game = { kind: 'free', seed: 1, set: 0, goal: null, day: '' }, ahead = false, end: { bodies: Body[]; set: number } = { bodies: [], set: 0 };
  // the sky: a universe to look round in, before a game and after it
  const cam = new Camera(); let uni: Universe | null = null, skyT = -99, leaveT = -1, focus = -2, paceT = 0, warp = 0, bare = false, moved = 0;
  let set = 0; const have = new Set(kept<string[]>('kits', []).filter((k) => ALL.includes(k)));
  const kit = (k: number, s = set) => SETS[s][k] as (typeof SETS)[number][number] | undefined, name = (k: number, s = set) => kit(k, s)?.name ?? t.names[k - SUN], named = (k: number, s = set) => (t.lang === 'zh' && kit(k, s) ? ` ${name(k, s)}` : name(k, s)), line = (k: number) => { const q = kit(k); return q ? t.kits[q.id as keyof typeof t.kits] : t.lines[k - SUN]; };
  const tint = (k: number) => { const q = kit(k); return q && k ? light_(q.hue).map((c) => 0.25 + c * 2.2) : TINT[k]; };
  const met_ = (k: number) => { met.add(k); const q = kit(k); if (q && !have.has(q.id) && mode === 'play') { have.add(q.id); keep('kits', [...have]); } };
  /** The board and the sky each have their place in the window, beside the words. */
  const view = () => { const W = innerWidth, H = innerHeight, tall = W < 820 || W < H, up = mode === 'title' || mode === 'end'; const b = tall ? { cx: W / 2, cy: Math.min(H * 0.53, H - 118 - (W / 2.4) * 1.06), s: Math.min(W / 2.4, (H - 250) / 2.36) } : { cx: W / 2, cy: H / 2, s: (H - 30) / 2.42 }; return { W, H, tall, ...b, ...(up ? { cx: tall || bare ? W / 2 : W / 2 + Math.min(W * 0.15, 240), cy: tall && !bare ? H * (mode === 'title' ? 0.34 : 0.27) : H / 2 } : {}), f: tall ? H * 0.6 : H * 0.95 }; };
  let v = view(); const inSky = () => mode === 'title' || mode === 'end', home = () => (uni?.middle === 'hole' ? 5.2 : Math.min(5.4, Math.max(3, (uni?.outer ?? 4) * 1.02))) * (v.tall ? 1.25 : 1);
  const px = (x: number, y: number): [number, number] => { const q = cam.see([x, y, 0]); return [q.x, q.y]; };
  const hint = (s: string) => { if (s === hinted) return; hinted = s; const e = $('#hint'); if (s) e.textContent = s; e.classList.toggle('on', !!s); };
  const news = (h: string, p: string) => { const e = $('#news'); e.children[0].textContent = h; e.children[1].textContent = p; e.classList.add('on'); clearTimeout(newsT); newsT = window.setTimeout(() => e.classList.remove('on'), 4200); };
  const low = () => { let m = 0; for (const b of w.bodies) m = Math.max(m, b.out); return m; };
  function burst(x: number, y: number, r: number, c: number[], n: number, v0: number) { if (calm) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r, v1 = v0 * (0.25 + Math.random()); d.spark(x + Math.cos(a) * q, y + Math.sin(a) * q, Math.cos(a) * v1, Math.sin(a) * v1, 0.010 + Math.random() * 0.026, 0.35 + Math.random() * 0.75, c.map((k) => k * (0.5 + Math.random()))); } }

  function events() {
    for (const e of w.happened) {
      if (e.k === 'merge') {
        const live = mode === 'play'; burst(e.x, e.y, RADII[e.t] * 0.8, tint(e.t), 12 + e.t * 9, 0.5 + e.t * 0.11); waves.push({ x: e.x, y: e.y, r: RADII[e.t], k: 1, t: e.t }); spin.set(e.into.id, spin.get(e.a.id) ?? 0); shake = Math.max(shake, e.t * e.t * 0.00026);
        if (e.t >= 6) { flash = Math.max(flash, (e.t - 5) * 0.05); if (live && !calm) { slow = 0.18; zoom = 1 + (e.t - 5) * 0.012; } } if (e.combo > 3 && live && !calm) slow = Math.min(slow, 0.5);
        if (!live) continue; sfx.pop(e.t, e.combo); floats.push({ x: e.x, y: e.y, s: `+${num(e.points)}${e.combo > 1 ? `  ×${e.combo}` : ''}`, big: e.t > 5 || e.combo > 3, age: 0 }); if (touch) navigator.vibrate?.(e.t > 5 ? 40 : 8); if (e.t >= 1 && stage < 2) stage = 2;
        if (!met.has(e.t)) news(name(e.t), line(e.t)); met_(e.t);
      } else if (e.k === 'hit') { if (mode === 'play') sfx.thud(e.v, e.t); burst(e.x, e.y, 0.01, [0.6, 0.6, 0.65], 5, 0.25); }
      else if (e.k === 'sweep') { for (const b of e.gone) { burst(b.x, b.y, b.r, tint(b.t), 26, 0.9); waves.push({ x: b.x, y: b.y, r: b.r, k: 1, t: 5 }); } if (mode === 'play') { floats.push({ x: 0, y: 0.3, s: say(t.sweep, name(e.t)), big: true, age: -0.35 }); sfx.sweep(); flash = Math.max(flash, 0.25); } }
      else if (e.k === 'hole') { mode = 'hole'; endAt = T; hole = { x: e.x, y: e.y, r: 0.002, k: 1 }; eaten = 0; burst(e.x, e.y, 0.3, TINT[10], 260, 1.6); flash = 0.5; shake = 0.05; sfx.hole(); hint(''); news(name(11), line(11)); floats.push({ x: 0, y: 0.62, s: `+${num(e.points)}`, big: true, age: -0.6 }); }
      else if (e.k === 'over') { finish(e.body); }
    } w.happened.length = 0;
  }
  let met = new Set<number>();
  function finish(b: Body) {
    mode = 'end'; endAt = T; end = { bodies: w.bodies.map((q) => ({ ...q })), set }; enter(new Universe(w.bodies.map((q) => ({ t: q.t, kit: kit(q.t), x: q.x, y: q.y, r: q.r, a: q.a, spin: turnOf(q) })), w.best > SUN), T); if (game.kind === 'daily' && !done()) keep('day', { day: game.day, score: w.score }); hint(''); sfx.over(); shake = 0.03; flash = 0.12; burst(b.x, b.y, b.r, [2.4, 0.4, 0.1], 90, 1); $('#news').classList.remove('on'); const rec = w.score > best; if (rec) { best = w.score; store.set(best); }
    setTimeout(() => { if (mode !== 'end') return; document.body.classList.add('ended'); $('#end h2').textContent = say(t.over, named(w.best)); $('#rec').hidden = !rec; $('#best').textContent = [rec ? '' : `${t.best} ${num(best)}`, say(t.have, `${have.size}/${ALL.length}`)].filter(Boolean).join(t.lang === 'zh' ? '，' : ', '); const won = game.goal ? w.score > game.goal.score : null; $('#next').textContent = game.goal ? (won ? say(t.won, num(w.score - game.goal.score)) : say(t.lost, num(game.goal.score - w.score + 10))) : w.best > SUN ? '' : say(t.next, named(w.best + 1)); $('#again').textContent = game.kind === 'dare' && !won ? t.retry : t.again; $('#sent').textContent = ''; $('#today2').hidden = !!done(); $('#end').hidden = false; $('#again').focus({ preventScroll: true }); hint(t.look); setTimeout(() => { if (mode === 'end') hint(''); }, 6000); const t0 = performance.now(), n = w.score, up = () => { const k = clamp((performance.now() - t0) / 900); $('#sum').textContent = num(Math.round((n * (1 - (1 - k) ** 3)) / 10) * 10); if (k < 1 && mode === 'end') requestAnimationFrame(up); }; up(); }, calm ? 300 : 2500);
  }
  /** Into the sky: the eye comes down from over the board while the worlds find their orbits. */
  function enter(u: Universe, at: number) { uni = u; skyT = at; paceT = T; leaveT = -1; focus = -2; v = view(); cam.still(); cam.to = { ...cam.to, yaw: cam.near(0) + 0.35, pitch: 0.3, dist: home(), at: [0, 0, 0] }; document.body.classList.add('sky'); }
  /** All released kits round a black hole; or, for a dare, the universe of whoever sent it. */
  function greeting() {
    const of = (t: number, k: number): Seed => ({ t, kit: kit(t, k) }), seen = new Set(SETS[0].map((q) => q.id)), all = [...SETS[0].map((_, i) => of(i, 0)), ...SETS[1].flatMap((q, i) => (seen.has(q.id) ? [] : [of(i, 1)]))];
    if (!dare) return new Universe(all, true, true); const hole = dare.best > SUN, k = hole ? 1 - dare.set : dare.set; return new Universe((dare.sky?.length ? dare.sky : Array.from({ length: Math.min(dare.best, SUN) + 1 }, (_, i) => i)).map((q) => of(q, k)), hole);
  }
  function begin(q: Game = free()) { sfx.on || told || sfx.set(true); told = true; if (uni && leaveT < 0) { leaveT = T; if (!calm) { warp = 1; sfx.warp(); } } look(-2); bare = false; cam.still(); cam.to = { ...cam.to, yaw: cam.near(0), pitch: 0, dist: FAR, at: [0, 0, 0] }; game = q; ahead = false; set = q.set; w = new World(q.seed); mode = 'play'; met = new Set(); met_(0); spin = new Map(); waves = []; floats = []; shown = 0; undos = 1; before = null; stage = 0; load = 0; cool = 0.35; queued = false; white = 0; hole.r = 0; document.body.classList.remove('title', 'ended', 'sky', 'bare'); $('#end').hidden = true; $('#news').classList.remove('on'); $<HTMLButtonElement>('#undo').disabled = true; over.focus({ preventScroll: true }); label(); if (q.kind === 'daily') news(t.daily, t.dailyLine); }
  const label = () => { const b = $('#snd'); b.textContent = sfx.on ? t.on : t.off; b.setAttribute('aria-pressed', String(sfx.on)); };
  function fire() {
    if (mode !== 'play') return; if (cool > 0) { queued = true; return; } before = w.save(); show = want; const b = w.fire(want); spin.set(b.id, nextSpin); nextSpin = Math.random() * 6; sfx.fire(); load = 0; cool = 0.34; queued = false; $<HTMLButtonElement>('#undo').disabled = !undos; if (stage < 1) stage = 1; else if (stage === 2 && w.shots > 5) stage = 3;
  }
  let nextSpin = 1;
  function undo() { if (mode !== 'play' || !undos || !before) return; undos--; w.load(before); before = null; waves = []; rewind = 1; sfx.back(); $<HTMLButtonElement>('#undo').disabled = true; load = 0; cool = 0.3; }

  // a hole takes everything, then gives a new universe
  function swallow(dt: number) {
    const k = T - endAt; hole.x *= Math.exp(-dt * 1.5); hole.y *= Math.exp(-dt * 1.5); const left = w.bodies.length; if (left || k < 4.6) hole.r = mix(hole.r, 0.036 + Math.min(eaten, 26) * 0.0014 + clamp(k / 3) * 0.036, 1 - Math.exp(-dt * 2.2)); shake = Math.max(shake, 0.004 + k * 0.0016);
    for (const b of w.bodies) { const dx = b.x - hole.x, dy = b.y - hole.y, q = Math.max(Math.hypot(dx, dy), 1e-3), a = Math.atan2(dy, dx) + (dt * (0.32 + k * 0.10)) / Math.pow(q + 0.1, 1.25), q2 = q - dt * (0.04 + k * k * 0.035) * (0.6 + 0.35 / (q + 0.25)); b.a += dt * 2; if (q2 < hole.r * 1.5 || k > 6.2) { b.dead = true; eaten++; w.score += 100 * w.universe; sfx.eat(eaten); burst(b.x, b.y, b.r * 0.5, tint(b.t), 12, 0.5); } else { b.x = hole.x + Math.cos(a) * q2; b.y = hole.y + Math.sin(a) * q2; b.r = RADII[b.t] * clamp(q2 / 0.5, 0.06, 1); if (Math.random() < 0.35) d.spark(b.x, b.y, 0, 0, 0.016, 0.7, tint(b.t).map((c) => c * 0.5)); } }
    w.bodies = w.bodies.filter((b) => !b.dead);
    if (!w.bodies.length && k > 4.6) { hole.r -= dt * 0.34; if (hole.r <= 0) { hole.r = 0; white = 1; shake = 0.07; sfx.bang(); for (let i = 0; i < 6; i++) burst(0, 0, 0.06, TINT[[10, 4, 5, 6, 8, 11][i]], 110, 1.2 + i * 0.6); waves.push({ x: 0, y: 0, r: 0.6, k: 1, t: 10 }); w.reborn(); set = 1 - set; undos = 1; before = null; mode = 'play'; load = 0; cool = 1; news(t.bang, say(t.universe, w.universe)); } }
  }

  /** worlds with their neighbours, which shade them */
  const ground = (B: Body[], turnOf: (b: Body) => number, glow: (b: Body) => number, s = set): Item[] => B.map((b) => ({ x: b.x, y: b.y, r: b.r, t: b.t, a: b.a, kit: kit(b.t, s), spin: turnOf(b), glow: glow(b), near: B.filter((q) => q !== b && q.t !== SUN).map((q) => ({ q, k: Math.hypot(q.x - b.x, q.y - b.y) - q.r })).sort((p, q) => p.k - q.k).slice(0, 4).map((k) => k.q) }));
  const turnOf = (b: Body) => (spin.get(b.id) ?? 0) + T * (0.12 + (b.id % 5) * 0.02), ease = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);
  /** Where the i-th world of the sky is now, from the board (0) to its orbit (1); -1 is the middle. */
  function place(i: number, whole = false): { p: V3; r: number; k: number } {
    const u = uni!, o = u.orbs[i], s = o ? o.from : u.sun, k = whole ? 1 : ease(clamp((T - skyT - 0.45 - (o?.order ?? 0) * 0.05) / 2.3)), g = whole || leaveT < 0 ? 0 : ease(clamp((T - leaveT) / 0.75)), to: V3 = o ? u.at(i, T) : [0, 0, 0], lift = Math.sin(Math.PI * k) * 0.35, r = o ? o.r : u.core;
    const p = to.map((q, j) => mix(j === 0 ? s?.x ?? 0 : j === 1 ? s?.y ?? 0 : 0, q, k) * (1 + g * g * 4) + (o ? N[j] * lift : 0)) as V3; return { p, r: Math.max(mix(s?.r ?? 0, r, k) * (1 - g), 1e-4), k };
  }
  /** Whoever flies between the eye and the world it has come to see turns to glass for a moment. */
  function clear(i: number, eye: Camera, whole: boolean): number {
    const u = uni!, o = u.orbs[i], h = u.orbs[focus]; if (!h || i === focus) return 1; const a = place(i, whole), b = place(focus, whole), A = eye.see(a.p), B = eye.see(b.p); if (A.w >= B.w || A.w <= 0) return 1; const k = eye.now.f, ra = (a.r * (o.t === 8 ? 1.72 : 1) * k) / A.w, rb = (b.r * k) / B.w;
    return mix(1, clamp((Math.hypot(A.x - B.x, A.y - B.y) - ra - rb) / (rb * 0.4)), clamp((B.w - A.w) / (h.r * 0.8)));
  }
  /** The worlds of the sky, far ones first, and the light they leave behind. */
  function heavens(eye: Camera, whole = false): { items: Item[]; trails: Trail[]; k: number; core: number } {
    if (!uni) return { items: [], trails: [], k: 0, core: 0 }; const u = uni, m = eye.turn, list: (Item & { w: number })[] = [], trails: Trail[] = [], mid = place(-1, whole), g = whole || leaveT < 0 ? 1 : 1 - clamp((T - leaveT) / 0.5), hot = u.middle === 'ember' ? [0.95, 0.30, 0.12] : [1, 1, 1];
    u.orbs.forEach((o, i) => {
      const { p, r, k } = place(i, whole), l = Math.hypot(...p) || 1, light = p.map((q, j) => mix([-0.47, 0.6, 0.647][j], -q / l, k)) as V3, n = Math.hypot(...light) || 1, deep = -(p[0] * m[6] + p[1] * m[7] + p[2] * m[8]), roll = o.from.a ?? 0;
      list.push({ x: p[0], y: p[1], z: p[2], r, t: o.t, kit: o.kit, a: Math.atan2(Math.sin(roll), Math.cos(roll)) * (1 - k * 0.8), spin: (o.from.spin ?? i) + (T - Math.max(skyT, 0)) * 0.16, light: o.t === SUN ? [1, 1, 1] : (light.map((q) => q / n) as V3), far: u.middle === 'hole' && deep > 0 && mid.r > 0.02, w: eye.see(p).w, alpha: clear(i, eye, whole) });
      if (o.host < 0 && k > 0.02) { const c = o.kit ? light_(o.kit.hue) : [1, 0.5, 0.2], q = Math.max(...c, 0.05); trails.push({ a: o.a, ph: o.ph + o.w * T, span: 2.1 * k, k: 0.45 * k * g, hue: c.map((z) => (z / q) * 0.75 + 0.14), wide: 2.2, lean: o.lean }); }
    });
    if (u.middle !== 'hole') list.push({ x: mid.p[0], y: mid.p[1], z: mid.p[2], r: mid.r, t: SUN, spin: T * 0.05, light: hot as V3, w: eye.see(mid.p).w });
    return { items: list.sort((a, b) => b.w - a.w), trails, k: mid.k * g, core: mid.r };
  }
  function items(): Item[] {
    if (inSky()) return []; const L: Item[] = [], B = [...w.bodies].sort((a, b) => b.r - a.r), aim = mode === 'play' && load > 0.6 && aiming ? w.aim(show) : null, kin = aim?.hit?.t === w.now ? aim.hit : null;
    L.push(...ground(B, turnOf, (b) => (b.out > 0.25 ? -(0.35 + 0.45 * Math.sin(T * 11)) * clamp(b.out) : b === kin ? 0.8 : 0)));
    for (const q of waves) L.push({ x: q.x, y: q.y, r: q.r * (1 + (1 - q.k) * 1.7), t: 300 + Math.min(q.t, 10), glow: q.k * q.k * (0.35 + q.t * 0.11) });
    if (mode === 'play') { const k = 1 - (1 - load) ** 3, at = (a: number, r: number) => ({ x: Math.cos(a) * r, y: Math.sin(a) * r }), now = w.now, nx = w.next, r = RADII[now] * k; L.push({ ...at(show, LAUNCH), r: Math.max(r, 0.001), t: now, kit: kit(now), spin: nextSpin + T * 0.3 }); const gap = (RADII[now] + RADII[nx] * 0.55 + 0.05) / LAUNCH; L.push({ ...at(show - gap - 0.0, LAUNCH), r: RADII[nx] * 0.55 * mix(0.6, 1, k), t: nx, kit: kit(nx), spin: T * 0.3, alpha: 0.82 }); }
    if (mode === 'play' || mode === 'hole') for (let i = 0; i <= 11; i++) { // the worlds there are, and which ones you have met
      const n = 12; let X: number, Y: number, R: number; if (v.tall) { const gap = (v.W - 36) / n; X = 18 + gap * (i + 0.5); Y = v.H - 30; R = Math.min(gap * 0.40, 6 + i * 0.75); } else { X = v.W - 58; Y = v.H - 44 - (i * (v.H - 150)) / 11; R = 9 + i * 1.2; if (v.cx + v.s * 1.24 > v.W - 100) continue; }
      if (i === 11) { continue; } L.push({ x: X, y: Y, r: R, flat: true, t: i + (met.has(i) || i === 0 ? 0 : 100), kit: kit(i), spin: T * 0.2 + i, glow: i === w.best ? 0.5 : 0 }); }
    return L;
  }
  const write = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col: string, side: CanvasTextAlign = 'center') => { g.font = `600 ${size}px ${FONT}`; g.textAlign = side; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = size * 0.35; g.fillStyle = col; g.fillText(s, x, y); g.shadowBlur = 0; };
  const names = (g: CanvasRenderingContext2D, B: Body[], S: number, at: (x: number, y: number) => [number, number], s = set) => { for (const b of B) { const R = b.r * S; if (R < 34) continue; const [x, y] = at(b.x, b.y); if (b.t === SUN) write(g, 'Kition', x, y + R * 0.11, R * 0.34, '#4a1500'); else write(g, name(b.t, s), x, y + R * 0.68, Math.max(11, R * 0.21), '#fff'); } };
  /** Behind a hole a world is not where it seems: its light comes round the side. The line of sight is walked as in back.frag, and turned until it meets the world. */
  function bent(eye: Camera, p: V3, s: { x: number; y: number; w: number }) {
    const e = eye.eye, L = Math.hypot(...e), h = uni?.core ?? 0; if (uni?.middle !== 'hole' || p[0] * e[0] + p[1] * e[1] + p[2] * e[2] >= 0 || s.w <= eye.see([0, 0, 0]).w || L < h * 3) return s;
    const A = e.map((q) => -q / L), along = p[0] * A[0] + p[1] * A[1] + p[2] * A[2], off = p.map((q, i) => q - A[i] * along), l = Math.hypot(...off) || 1e-6, B = off.map((q) => q / l), Z = 34, X = along / h, Y = l / h, E = L / h;
    const miss = (a: number) => { // how far above the bent line the world is
      let vx = Math.cos(a), vy = Math.sin(a); const b = E * vy, tc = E * vx; if (b > 18) { if (b >= Z) return (X + E) * -vy + Y * vx; const q = Math.sqrt(Z * Z - b * b), k = (b * q) / Z ** 3 + (2 * q) / (b * Z), mx = tc * vx - E, my = tc * vy, nx = vx - (mx / b) * k, ny = vy - (my / b) * k, n = Math.hypot(nx, ny); return ((X - mx) * -ny + (Y - my) * nx) / n; }
      const t0 = tc - Math.min(tc, Math.sqrt(Z * Z - b * b)), h2 = b * b; let x = vx * t0 - E, y = vy * t0; for (let i = 0; i < 150; i++) { const r2 = x * x + y * y, r = Math.sqrt(r2); if (r < 1) return 99; if (r > Z + 0.5 && x * vx + y * vy > 0) break; const st = r < 0.4 ? 0.04 : r > 30 ? 3 : r * 0.1, k = (-1.5 * h2 * st) / (r2 * r2 * r); vx += x * k; vy += y * k; x += vx * st; y += vy * st; } return ((X - x) * -vy + (Y - y) * vx) / Math.hypot(vx, vy);
    };
    let lo = Math.atan2(Y, X + E), hi = Math.min(lo + 0.6, 1.5); for (let i = 0; i < 10; i++) { const a = (lo + hi) / 2; if (miss(a) > 0) lo = a; else hi = a; } const a = (lo + hi) / 2, c = Math.cos(a), d = Math.sin(a), q = eye.see([0, 1, 2].map((i) => e[i] + A[i] * c + B[i] * d) as V3); return { x: q.x, y: q.y, w: s.w };
  }
  /** Names in the sky: on a world that is close, under one that is not, and none on what is hidden or where another name is. */
  function called(g: CanvasRenderingContext2D, eye: Camera, whole = false, small = 12.5) {
    if (!uni) return; const u = uni, e = eye.eye, mid = place(-1, whole), l0 = Math.hypot(...e), show = whole ? 1 : clamp((T - skyT - 2) / 0.8) * (leaveT < 0 ? 1 : 0); if (!show) return; g.globalAlpha = show; const c = eye.see(mid.p), R0 = (mid.r * eye.now.f) / c.w; if (u.middle === 'sun' && c.w > 0 && R0 > 20) write(g, 'Kition', c.x, c.y + R0 * 0.12, R0 * 0.36, '#4a1500');
    const front: { x: number; y: number; R: number }[] = [], said: { x: number; y: number; w: number }[] = [], covered = (x: number, y: number, more: number) => front.some((q) => Math.hypot(q.x - x, q.y - y) < q.R + more);
    u.orbs.map((o, i) => { const { p, r } = place(i, whole); return { o, p, r, s: eye.see(p), i }; }).filter((q) => q.s.w > q.r * 1.6 && clear(q.i, eye, whole) > 0.5).sort((a, b) => a.s.w - b.s.w).forEach(({ o, p, r, s }) => {
      const { x, y } = bent(eye, p, s), R = (r * eye.now.f) / s.w, d = p.map((q, j) => q - e[j]), l = Math.hypot(...d), near = -(e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / l, lost = near > 0 && near < l && Math.sqrt(Math.max(0, l0 * l0 - near * near)) < mid.r * (u.middle === 'hole' ? 7 : 1.1), on = R >= 34, size = on ? Math.max(small, R * 0.21) : small, ty = on ? y + R * 0.68 : y + R + small * 1.25, hidden = covered(x, y, on ? -R * 0.3 : 0) || (!on && covered(x, ty, 3)); front.push({ x, y, R });
      if (lost || hidden || R < 4.5 || (o.host >= 0 && R < 13)) return; const label = o.t === SUN ? 'Kition' : (o.kit?.name ?? ''), wide = label.length * size * 0.27; if (said.some((q) => Math.abs(q.x - x) < q.w + wide + 4 && Math.abs(q.y - ty) < size * 1.1)) return; said.push({ x, y: ty, w: wide });
      if (o.t === SUN) write(g, label, x, y + R * 0.11, Math.max(small, R * 0.34), '#4a1500'); else { g.globalAlpha = show * (on ? 1 : clamp((R - 4) / 6, 0.35, 0.85)); write(g, label, x, ty, size, '#fff'); g.globalAlpha = show; }
    }); g.globalAlpha = 1;
  }
  function paint(dt: number) {
    const D = Math.min(devicePixelRatio || 1, 2), W = Math.round(innerWidth * D), H = Math.round(innerHeight * D); if (over.width !== W || over.height !== H) { over.width = W; over.height = H; } g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); g.textAlign = 'center'; const S = v.s * zoom;
    if (mode === 'play' && load > 0.35 && aiming) { // where it would go
      const a = w.aim(show), r = RADII[w.now], [x1, y1] = px(a.x, a.y), c = Math.cos(show), s = Math.sin(show), far = LAUNCH - r - 0.02, d0 = Math.hypot(a.x, a.y) + r, kin = a.hit?.t === w.now; for (let q = far; q > d0; q -= 0.034) { const [x, y] = px(c * q, s * q); g.globalAlpha = 0.28 + 0.4 * (1 - (q - d0) / (far - d0 + 0.01)); g.fillStyle = kin ? '#ffc79f' : '#dfe8f5'; g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
      g.globalAlpha = 0.75; g.strokeStyle = kin ? '#ff9a5c' : 'rgba(223,232,245,.7)'; g.lineWidth = kin ? 2 : 1.2; g.beginPath(); g.arc(x1, y1, Math.max(r * S - 1, 2), 0, 7); g.stroke(); g.globalAlpha = 1;
    }
    // names: on every world that has room for one, and beside the worlds you have met
    if (inSky() || leaveT > 0) called(g, cam); if (!inSky()) names(g, w.bodies, S, px);
    if (!v.tall && (mode === 'play' || mode === 'hole') && v.cx + v.s * 1.24 <= v.W - 100) for (let i = 0; i <= SUN; i++) if (met.has(i)) write(g, i === SUN ? 'Kition' : name(i), v.W - 58 - 40, v.H - 44 - (i * (v.H - 150)) / 11 + 5, 13.5, i === w.best ? '#fff' : '#b9b5ac', 'right');
    g.textAlign = 'center';
    for (const b of w.bodies) if (mode === 'play' && b.out > 0.25) { const [x, y] = px(b.x, b.y); g.strokeStyle = '#ff5a26'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, b.r * S + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - b.out / 2.2)); g.stroke(); }
    floats = floats.filter((f) => (f.age += dt) < 1.15); for (const f of floats) { if (f.age < 0) continue; const [x, y] = px(f.x, f.y), k = f.age / 1.15, pop = 1 + 0.35 * Math.exp(-f.age * 14) * Math.sin(f.age * 40 + 1); g.globalAlpha = clamp((1 - k) * 2.4); g.font = `600 ${(f.big ? 30 : 19) * pop}px ${FONT}`; g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 8; g.fillStyle = f.big ? '#ffd9b8' : '#fff'; g.fillText(f.s, x, y - k * 42); g.shadowBlur = 0; } g.globalAlpha = 1;
  }
  let boardK = 0; const SUNS = { hole: [2.2, 1.75, 1.35], sun: [2.6, 2.3, 1.95], ember: [2.1, 1.45, 1.05] };
  /** Moves the eye: over the board it leans a little with the aim; in the sky it drifts, or goes along with a world. */
  function steer(real: number) {
    const q = cam.to; q.cx = v.cx; q.cy = v.cy;
    if (inSky()) { q.f = v.f; if (focus >= 0 && uni?.orbs[focus]) { const o = uni.orbs[focus]; q.at = place(focus).p; if (!down) q.yaw += (o.host < 0 ? o.w : uni.orbs[o.host].w) * real; } else { q.at = [0, 0, 0]; if (!down && !calm) q.yaw += real * 0.055; } cam.step(real, mix(1.3, 6, clamp((T - paceT - 1.2) / 2.4)), down); }
    else { q.f = v.s * FAR * zoom; q.dist = FAR; q.at = [0, 0, 0]; const a = mode === 'play' && !calm ? 0.030 : 0; q.yaw = cam.near(0) + Math.cos(show) * a; q.pitch = Math.sin(show) * a; cam.step(real, 7, true); }
  }
  /** Goes to a world: near enough to fill the view, with the light of the middle coming round its edge. -1 the middle, -2 back out. */
  function look(i: number) {
    focus = i; const e = $('#about'), o = uni?.orbs[i]; e.classList.toggle('on', i > -2 && !!uni); document.body.classList.toggle('looking', i > -2 && !!uni); paceT = T - 2.2; if (!uni) return; if (i < 0) { cam.to.dist = i === -1 ? home() * 0.62 : home(); } else if (o) { const p = place(i).p; cam.to.yaw = cam.near(Math.atan2(-p[0], -p[2]) + 2.45); cam.to.pitch = 0.13; cam.to.dist = o.r * (v.tall ? 6.4 : 5.2); }
    if (i < -1) return; const id = o?.kit?.id, [h, line_] = o ? (id ? [o.kit!.name, t.kits[id as keyof typeof t.kits]] : [t.names[0], t.lines[0]]) : { hole: [t.names[1], t.lines[1]], sun: ['Kition', t.lines[0]], ember: t.ember }[uni.middle]; e.children[0].textContent = h; e.children[1].textContent = line_; const a = e.children[2] as HTMLAnchorElement; a.hidden = !id; if (id) { a.textContent = say(t.real, h); a.href = `${e.dataset.planet}${id}/`; }
  }
  /** What is under the finger. */
  function pick(x: number, y: number): number { if (!uni) return -2; let best = -2, at = 1; const c = cam.see([0, 0, 0]), R0 = (uni.core * (uni.middle === 'hole' ? 3 : 1) * cam.now.f) / c.w; if (c.w > 0 && Math.hypot(c.x - x, c.y - y) < R0) { best = -1; at = c.w; } uni.orbs.forEach((_, i) => { const { p, r } = place(i), q = bent(cam, p, cam.see(p)), R = Math.max((r * cam.now.f) / q.w, touch ? 24 : 15); if (q.w > r * 1.2 && Math.hypot(q.x - x, q.y - y) < R && (best < 0 || q.w < at)) { best = i; at = q.w; } }); return best; }
  function loop(now: number) {
    requestAnimationFrame(loop); const ms = Math.min(now - last, 100); last = now; const real = ms / 1000; if (d.prepare()) return; // still painting the worlds
    if (!document.hidden && ms < 90) { slowMs = slowMs * 0.94 + ms * 0.06; if (++seen > 70 && slowMs > 21 && d.dpr > 0.7) { d.dpr *= 0.84; seen = 0; slowMs = 14; } }
    T += real; slow = Math.min(1, slow + real * 2.6); const dt = real * slow; fade = Math.min(1, fade + real * 1.2); zoom = mix(zoom, 1, 1 - Math.exp(-real * 6)); shake *= Math.exp(-real * 7); flash *= Math.exp(-real * 6); rewind = Math.max(0, rewind - real * 2.4); white *= Math.exp(-real * 2.1); v = view(); warp *= Math.exp(-real * 3.4); if (warp < 0.004) warp = 0; if (leaveT > 0 && T - leaveT > 1) { uni = null; leaveT = -1; } steer(real);
    waves = waves.filter((q) => (q.k -= dt * 2.3) > 0); cool -= real; load = Math.min(1, load + real * 4.2); let da = want - show; da = Math.atan2(Math.sin(da), Math.cos(da)); show += da * (1 - Math.exp(-real * 26)); if (turning) { want += turning * real * (0.5 + Math.min(1.8, (held += real) * 2.2)); }
    if (mode === 'hole') swallow(real); else if (mode === 'play') { w.step(dt); if (queued && cool <= 0) fire(); }
    if (!calm) for (const b of w.bodies) if (b.fresh && mode !== 'end') for (let i = 0; i < 2; i++) d.spark(b.x + (Math.random() - 0.5) * b.r, b.y + (Math.random() - 0.5) * b.r, -b.vx * 0.12, -b.vy * 0.12, 0.012 + b.r * 0.10, 0.4, tint(b.t).map((c) => c * 0.35));
    events(); const out = low(), dg = mode === 'play' ? clamp((w.danger - 0.86) / 0.14) * 0.45 + clamp(out / 1.2) * 0.55 : 0; if (mode === 'play' && out > 0.3) { sfx.warn(); if (stage < 4) { stage = 4; } }
    if (mode === 'play') { hint(stage === 0 ? (touch ? t.touch : t.mouse) : stage === 1 ? t.same : stage === 4 && out > 0.05 ? t.full : ''); if (shown !== w.score) { shown = w.score - shown < 10 ? w.score : Math.round(mix(shown, w.score, 1 - Math.exp(-real * 12))); $('#score b').textContent = num(shown); } $('#score small').textContent = game.goal ? (w.score > game.goal.score ? t.beat : say(t.goal, num(game.goal.score))) : game.kind === 'daily' ? t.daily : best ? `${t.best} ${num(Math.max(best, w.score))}` : ''; if (game.goal && !ahead && w.score > game.goal.score) { ahead = true; news(t.beat, t.beatLine); flash = Math.max(flash, 0.25); sfx.sweep(); } } else if (mode === 'hole') { shown = w.score; $('#score b').textContent = num(shown); }
    const sx = calm ? 0 : (Math.sin(T * 71) + Math.sin(T * 47)) * shake, sy = calm ? 0 : (Math.sin(T * 63 + 2) + Math.sin(T * 53)) * shake, sky = heavens(cam), list = [...sky.items, ...items()], dark = uni?.middle === 'hole' && (inSky() || leaveT > 0), n = cam.now, lit = SUNS[uni?.middle ?? 'sun'];
    boardK = mix(boardK, inSky() ? 0 : 1, 1 - Math.exp(-real * 3.2)); const ring = mode === 'play' ? clamp(boardK * 1.6 - 0.6) : 0;
    d.frame({ items: list, trails: sky.trails, suns: inSky() ? [] : w.bodies.filter((b) => b.t === SUN).map((b) => ({ x: b.x, y: b.y, r: b.r, k: 1 })), view: { eye: cam.eye, turn: cam.turn, cx: n.cx + sx * v.s, cy: n.cy + sy * v.s, f: n.f }, T, danger: dg, ring, hole: dark ? { x: 0, y: 0, r: sky.core } : hole, core: sky.core * (dark ? 2.7 : 1), belt: [(uni?.outer ?? 4) + 0.3, (uni?.outer ?? 4) + 1.5, sky.k, calm ? 0 : mix(1, 0.35, boardK)], sun: [2.35, 2.23, 2.07].map((q, k) => mix(q, lit[k], sky.k)), fill: 0.17 * sky.k, dim: mix(1, 0.5, boardK), stars: 1, warp: calm ? 0 : warp, fade, white: clamp(white + flash * 0.4), rewind, bloom: hole.r > 0 || dark ? 0.22 : 0.38 }, dt); paint(dt);
  }
  // ── telling others ──
  const result = (): Dare => ({ seed: game.seed, set: game.set, score: w.score, best: w.best, sky: end.bodies.map((q) => q.t).sort((a, b) => b - a).slice(0, 30) }), link = () => `${location.origin}${location.pathname}?g=${pack(result())}`, message = () => `${say(t.message, named(w.best, end.set)).replace('{s}', num(w.score))} ${link()}`;
  async function send() {
    const text = message(); if (touch && navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); $('#sent').textContent = t.sent; } catch { $('#sent').textContent = `${t.copy}: ${link()}`; }
  }
  /** The last moment as a picture; whoever made a black hole gets the hole, with their planets going round it. */
  function picture(): HTMLCanvasElement {
    const c = document.createElement('canvas'), g = c.getContext('2d')!, { w: W, h: H, cx, cy, f } = CARD, eye = new Camera(); c.width = W; c.height = H; uni ??= new Universe([], w.best > SUN); eye.now = { ...cam.now, cx, cy, f }; if (T - skyT < 3) Object.assign(eye.now, { yaw: cam.to.yaw, pitch: cam.to.pitch, dist: cam.to.dist, at: cam.to.at }); const sky = heavens(eye, true), dark = uni.middle === 'hole', o = uni.outer;
    const s: Scene = { items: sky.items, trails: sky.trails, suns: [], view: { eye: eye.eye, turn: eye.turn, cx, cy, f }, T, danger: 0, ring: 0, hole: { x: 0, y: 0, r: dark ? sky.core : 0 }, core: sky.core * (dark ? 2.7 : 1), belt: [o + 0.3, o + 1.5, 1, 1], sun: SUNS[uni.middle], fill: 0.17, dim: 1, stars: 1, warp: 0, fade: 1, white: 0, rewind: 0, bloom: dark ? 0.22 : 0.38 }; d.frame(s, 0, { w: W, h: H }); g.drawImage(d.canvas, 0, 0, W, H);
    called(g, eye, true, 21); letter(g, link(), { made: say(t.made, named(w.best, end.set)), score: num(w.score), hook: dark ? t.hole : t.hook, title: t.title, site: location.host, scan: t.scan, day: game.kind === 'daily' ? `${t.daily}  ${dayName(game.day)}` : '', num: FONT }); return c;
  }
  /** The picture leaves this computer, so it is written in fonts that may be used anywhere, and looks the same from every phone. */
  const fonts = () => Promise.all([`600 40px ${FONT.split(',')[0]}`, '700 40px "Noto Sans SC Card"', '500 40px "Noto Sans SC Card"'].map((f) => document.fonts.load(f, t.lang === 'zh' ? '宇宙 0' : 'A 0'))).catch(() => {});
  const dayName = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(t.lang === 'zh' ? 'zh-CN' : 'en-US', { month: 'long', day: 'numeric' });
  const card = $<HTMLDialogElement>('#card'); let file: File | null = null;
  async function photo() {
    await fonts(); const url = picture().toDataURL('image/jpeg', 0.92), label = `make-a-universe-${w.score}.jpg`, raw = atob(url.slice(url.indexOf(',') + 1)), bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0)); file = new File([bytes], label, { type: 'image/jpeg' });
    const img = card.querySelector('img')!; img.src = url; img.alt = message(); const a = $<HTMLAnchorElement>('#save'); a.href = url; a.download = label; $('#give').hidden = !(touch && navigator.canShare?.({ files: [file] })); card.showModal();
  }
  /** The title screen: a dare says what there is to beat, and today's game says whether it is played. */
  function greet() {
    if (dare) { const [a, b] = document.querySelectorAll('#start p'); a.textContent = say(t.dared, named(dare.best, dare.set)).replace('{s}', num(dare.score)); b.textContent = t.dare; $('#go').textContent = t.accept; $<HTMLAnchorElement>('#other').href += location.search; }
    const q = done(), b = $<HTMLButtonElement>('#today'); b.hidden = !!dare; b.disabled = !!q; b.textContent = q ? `${say(t.played, num(q.score))}${t.lang === 'zh' ? '，' : '. '}${t.tomorrow}` : `${t.daily} · ${dayName(today())}`;
  }
  // ── hands ──
  /** Only the sky, without a word, for looking and for filming. */
  const strip = (on: boolean) => { bare = on; document.body.classList.toggle('bare', on); if (on) hint(''); };
  const start = () => begin(dare ? dared(dare) : free());
  let turning = 0, held = 0, down = false;
  const point = (e: PointerEvent) => { const x = e.clientX - v.cx, y = v.cy - e.clientY; if (Math.hypot(x, y) > 12) want = Math.atan2(y, x); };
  // in the sky: one finger turns it, two come closer, a tap goes there
  const hands = new Map<number, { x: number; y: number; t: number }>(); let apart = 0;
  over.addEventListener('pointerdown', (e) => { if (!inSky() || e.button) return; hands.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); over.setPointerCapture(e.pointerId); down = true; moved = hands.size > 1 ? 99 : 0; cam.still(); if (hands.size === 2) { const [a, b] = [...hands.values()]; apart = Math.hypot(a.x - b.x, a.y - b.y); } });
  over.addEventListener('pointermove', (e) => { const h = hands.get(e.pointerId); if (!inSky()) return; if (!h) { if (e.pointerType === 'mouse') over.style.cursor = pick(e.clientX, e.clientY) > -2 ? 'pointer' : ''; return; } const dx = e.clientX - h.x, dy = e.clientY - h.y, sec = (e.timeStamp - h.t) / 1000; hands.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); if (hands.size === 1) { moved += Math.hypot(dx, dy); if (moved > 5) cam.drag(dx, dy, sec); } else { const [a, b] = [...hands.values()], q = Math.hypot(a.x - b.x, a.y - b.y); if (apart) closer(apart / q); apart = q; } });
  const closer = (k: number) => { const o = uni?.orbs[focus]; cam.zoom(k, o ? o.r * 2.2 : (uni?.core ?? 0.3) * (uni?.middle === 'hole' ? 6 : 2.2), 15); };
  for (const k of ['pointerup', 'pointercancel'] as const) over.addEventListener(k, (e) => { if (!hands.delete(e.pointerId)) return; down = hands.size > 0; apart = 0; if (k === 'pointerup' && moved <= 5 && inSky()) { const i = pick(e.clientX, e.clientY); if (i > -2 || focus > -2) look(i === focus ? -2 : i); } });
  over.addEventListener('wheel', (e) => { if (inSky()) closer(Math.exp(e.deltaY * (e.ctrlKey ? 0.012 : 0.0014))); }, { passive: true });
  over.addEventListener('pointermove', (e) => { if (mode !== 'play') return; if (e.pointerType === 'mouse' || down) { aiming = true; point(e); } });
  over.addEventListener('pointerdown', (e) => { if (mode !== 'play' || e.button) return; down = true; aiming = true; point(e); show = want; over.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') fire(); });
  over.addEventListener('pointerup', (e) => { if (!down || mode !== 'play') return; down = false; if (e.pointerType !== 'mouse') { point(e); fire(); } }); over.addEventListener('pointercancel', () => { down = false; });
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const on = document.activeElement?.closest('button, a'); if (inSky() && e.key.startsWith('Arrow')) { e.preventDefault(); const k = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key]!; cam.to.yaw -= k[0] * 0.0052; cam.to.pitch = Math.min(1.45, Math.max(-1.45, cam.to.pitch + k[1] * 0.0052)); return; } if (inSky() && (e.key === '+' || e.key === '=' || e.key === '-')) { closer(e.key === '-' ? 1.2 : 1 / 1.2); return; } if (e.key === 'Escape') { if (bare) strip(false); else look(-2); return; } if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); aiming = true; const n = e.key === 'ArrowLeft' ? 1 : -1; if (turning !== n) held = 0; turning = n; } else if ((e.key === ' ' || e.key === 'Enter') && !on && !e.repeat) { e.preventDefault(); if (mode === 'title') start(); else fire(); } else if (e.key === 'z' || e.key === 'Z') undo(); });
  addEventListener('keyup', (e) => { if (e.key.startsWith('Arrow')) turning = 0; });
  greet(); $('#go').onclick = start; $('#again').onclick = () => begin(game.kind === 'dare' && game.goal && w.score <= game.goal.score ? game : free()); for (const k of ['#today', '#today2']) $(k).onclick = () => { if (!done()) begin(ofDay()); }; $('#send').onclick = () => void send(); $('#photo').onclick = () => void photo(); $('#only').onclick = () => strip(true); $('#words').onclick = () => strip(false); $('#out').onclick = () => look(-2); $('#shut').onclick = () => card.close(); card.onclick = (e) => { if (e.target === card) card.close(); }; $('#give').onclick = () => { if (file) navigator.share({ files: [file], text: message() }).catch(() => {}); }; $('#undo').onclick = () => { undo(); over.focus({ preventScroll: true }); }; $('#snd').onclick = () => { told = true; sfx.set(!sfx.on); label(); }; document.addEventListener('visibilitychange', () => sfx.hush(document.hidden));
  Object.assign(window, { merge: { get w() { return w; }, get mode() { return mode; }, get set() { return set; }, set set(k: number) { set = k; }, get game() { return game; }, get uni() { return uni; }, cam, look, place, begin, link, picture, fire: (a: number) => { want = a; cool = 0; fire(); }, think: () => think(w), px, /** for looking at one moment: put worlds on the board */ put: (l: [number, number, number][]) => { for (const [k, x, y] of l) w.bodies.push({ id: 9000 + w.bodies.length, t: k, x, y, vx: 0, vy: 0, r: RADII[k], a: 0, w: 0, age: 1, out: 0, fresh: false, dead: false }); l.forEach(([k]) => met.add(k)); w.best = Math.max(w.best, ...l.map(([k]) => k)); }, meet: () => { for (let i = 0; i < 12; i++) met.add(i); } } });
  void fonts(); enter(greeting(), -99); T = paceT = 40; steer(0); cam.jump(); if (!calm) Object.assign(cam.now, { dist: 17, pitch: 1.15, yaw: cam.now.yaw - 1.9 }); // from far out, down into it
  requestAnimationFrame((n) => { last = n; loop(n); });
}
boot();
