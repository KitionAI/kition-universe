import type { GameData } from '../lib/game';
import type { Stage } from './stage';
import { clamp } from './gl/math';
import { sound, type Song } from './audio';

declare global { /** set in astro.config.mjs: is this the preview build (GAME_PREVIEW=1)? */ const __GAME_PREVIEW__: boolean }

export type Data = GameData & { img: string; pages: string };
export type Planet = Data['planets'][number];
export type SceneId = 'open' | 'old' | 'core' | 'again' | 'pick' | 'sheet' | 'scene' | 'music' | 'card';
/** A scene or a level. `enter` runs while the screen is dark or as the camera leaves; `leave` undoes everything. */
export interface Part { enter(arg?: string): void | Promise<void>; leave?(): void; demo?(): void | Promise<void> }
/** what the player's own run added up to; the card and the report read it */
export interface Stats { shots: number; misses: number; seconds: number; runs: number; mine: number; ai: number }
export interface Ctx { stage: Stage; data: Data; t: (k: string, v?: Record<string, string | number>) => string; go: (id: SceneId, arg?: string) => Promise<void>; at: () => SceneId; call: (s: string) => void; stats: Stats; song: { v: Song | null } }

export const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
export const show = (s: string, on: boolean) => { const e = $(s); if (e) e.hidden = !on; };
export const label = (s: string, x: string) => { $(`${s} span`).textContent = x; };
export const rich = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').split('|').map((x) => `<span class="nb">${x.trim()}</span>${/\s$/.test(x) ? ' ' : ''}`).join('');

/** A button you hold until it fills. Follows real time, so a slow computer does not make it longer. */
export function hold(el: HTMLElement, sec: number, done: () => void, each?: (v: number) => void) {
  let v = 0, on = false, was = 0, raf = 0, over = false; const bar = el.querySelector('i')!;
  const set = (x: number) => { v = x; bar.style.transform = `scaleX(${v})`; each?.(v); sound.hold(on ? v : 0); };
  const step = (n: number) => { const dt = Math.min((n - was) / 1000, 0.4); was = n; set(clamp(v + (on ? dt / sec : (-dt / sec) * 1.7))); if (v >= 1) { over = true; on = false; raf = 0; sound.hold(0); done(); return; } raf = on || v > 0 ? requestAnimationFrame(step) : 0; };
  const down = () => { if (over || on) return; on = true; if (!raf) { was = performance.now(); raf = requestAnimationFrame(step); } };
  el.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); el.focus({ preventScroll: true }); down(); });
  for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { on = false; });
  el.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) down(); } });
  el.addEventListener('keyup', () => { on = false; }); el.addEventListener('contextmenu', (e) => e.preventDefault());
  return { reset() { cancelAnimationFrame(raf); raf = 0; over = on = false; set(0); }, finish() { over = true; set(1); done(); } };
}

/** The 2D layer over the picture: labels, the scanner, orbits. Sharp at any pixel ratio. */
export function overlay() {
  const c = $<HTMLCanvasElement>('#over'), g = c.getContext('2d')!;
  return { c, g, begin() { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); return g; }, live(on: boolean) { c.classList.toggle('live', on); if (!on) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); c.style.cursor = ''; } } };
}
export const FONT = { num: '"DIN Alternate", Bahnschrift, "PingFang SC", sans-serif', code: 'ui-monospace, Menlo, Consolas, monospace', txt: '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif' };
