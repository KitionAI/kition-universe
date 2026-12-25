// Starts the game and moves between its scenes. ?demo is for the tests and for looking around.
import { Stage, calm, wait } from './stage';
import { type Ctx, type Data, type Part, type SceneId, $, show } from './ui';
import { Player, sound, type Song } from './audio';
import { near, planetsAt } from './sky';
import { open } from './story/open';
import { old } from './story/old';
import { core } from './story/core';
import { again } from './story/again';
import { pick } from './story/pick';
import { card } from './story/card';

const data = JSON.parse($('#data').textContent!) as Data;
const LEVELS: Record<string, () => Promise<(x: Ctx) => Part>> = { sheet: () => import('./levels/sheet').then((m) => m.sheet), scene: () => import('./levels/scene').then((m) => m.scene) };
if (__GAME_PREVIEW__) LEVELS.music = () => import('./levels/music').then((m) => m.music); // its kit is not released: only the preview build has the code
const DARK: SceneId[] = ['old', 'core', 'scene', 'sheet']; // these start from black; the others fly

function boot() {
  let stage: Stage; try { stage = new Stage($<HTMLCanvasElement>('#sky'), data.planets.map((p) => ({ colors: p.colors, k: p.sky, ring: p.ring }))); } catch (e) { console.warn(e); show('#nogl', true); $('#hud').hidden = true; return; }
  const parts = new Map<SceneId, Part>(); let at: SceneId = 'open', busy = false, callT = 0; const song: { v: Song | null } = { v: null };
  const back = new Player(() => song.v ?? [[], [], [], []]);
  const x: Ctx = {
    stage, data, song, stats: { shots: 0, misses: 0, seconds: 0, runs: 0, mine: 0, ai: 0 }, at: () => at,
    t: (k, v) => { let s = data.text[k] ?? k; for (const [a, b] of Object.entries(v ?? {})) s = s.replaceAll(`{${a}}`, String(b)); return s; },
    call(s) { $('#call code').textContent = s; $('#call').classList.add('on'); clearTimeout(callT); callT = window.setTimeout(() => $('#call').classList.remove('on'), 5200); },
    async go(id, arg) {
      if (busy) return; busy = true;
      try {
        if (!parts.has(id)) parts.set(id, (await LEVELS[id]())(x)); const next = parts.get(id)!, prev = parts.get(at), from = at, n = data.planets.length;
        const swap = () => { prev?.leave?.(); at = id; document.querySelectorAll('.scr').forEach((e) => e.classList.toggle('on', e.id === id)); $('#call').classList.remove('on'); show('#skip', ['open', 'old', 'core', 'again'].includes(id)); show('#home', !['open', 'old', 'core', 'again', 'pick'].includes(id)); history.replaceState(null, '', `#${id}${id === 'card' && arg ? `-${arg}` : ''}`); if (song.v && ['pick', 'sheet', 'scene', 'card'].includes(id)) back.start(0.42); else back.stop(); };
        if (arg === 'land') { // down through the clouds, or into orbit
          const i = data.planets.findIndex((p) => p.id === id), p = stage.planet(i); if (p && id !== 'music') { $('#pick').classList.remove('on'); sound.whoosh(); const v = near(p, 1.25, 0, 0, [0.35, 0.1, 1]); void stage.fly({ ...v, cam: { ...v.cam, fl: 1.6 } }, 1.5); await wait(calm ? 200 : 850); }
        }
        const fly = !DARK.includes(id) && from !== 'scene' && from !== 'sheet' && stage.mode === 'space' && !(id === 'pick' && (from === 'card' || from === 'open' || from === 'old' || from === 'core' || from === 'music')) && !(id === 'music' && stage.planets.length !== n);
        if (id === 'card') { swap(); await next.enter(arg); }
        else if (fly && id !== 'open') { swap(); void next.enter(arg); if (stage.fade < 0.99) void stage.to('fade', 1, 0.8); }
        else await stage.cutTo(() => { swap(); if (id === 'music' && stage.planets.length !== n) { stage.planets = planetsAt(n, 1); stage.fly(near(stage.planets[n - 1], 12, 0, 0), 0); } void next.enter(arg); }, from === id ? 0 : 0.45, id === 'old' ? 0 : 0.9);
      } finally { busy = false; }
    },
  };
  for (const [id, f] of Object.entries({ open, old, core, again, pick, card })) parts.set(id as SceneId, f(x));
  sound.watch((on) => { const b = $('#snd'); b.setAttribute('aria-pressed', String(on)); b.querySelector('span')!.textContent = x.t(on ? 'hud.sound.on' : 'hud.sound.off'); });
  $('#snd').onclick = () => sound.set(!sound.on); $('#skip').onclick = () => void x.go('pick'); $('#home').onclick = () => void x.go('pick');
  document.addEventListener('visibilitychange', () => { const c = sound.ctx; if (c && sound.on) void (document.hidden ? c.suspend() : c.resume()); });
  addEventListener('resize', () => { if (at === 'pick') { stage.planets = planetsAt(data.planets.length, 1); } });
  const jump: SceneId[] = ['open', 'old', 'core', 'again', 'pick', 'sheet', 'scene', 'music'];
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'c' || e.key === 'C') document.body.classList.toggle('rec'); const i = Number(e.key) - 1; if (i >= 0 && jump[i] && (i < 5 || data.planets.some((p) => p.id === jump[i]))) void x.go(jump[i]); });
  Object.assign(window, { game: { x, parts, stage } });
  const [want, arg] = location.hash.slice(1).split('-') as [SceneId, string?]; const ok = [...parts.keys(), ...data.planets.filter((p) => p.level).map((p) => p.id)].includes(want);
  if (ok && want !== 'open') { stage.mode = 'space'; stage.planets = planetsAt(data.planets.length, 1); void x.go(want === 'again' ? 'core' : want, arg).then(() => { if (want === 'again') { parts.get('core')!.demo?.(); } }); } else void parts.get('open')!.enter();
}
boot();
