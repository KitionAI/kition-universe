// All the planets. They light up one by one the first time, and each has its own note.
import { type Ctx, type Part, $, show } from '../ui';
import { sound } from '../audio';
import { near, overview, planetsAt } from '../sky';
import { tall, wait } from '../stage';

export function pick(x: Ctx): Part {
  const { stage: s, data } = x, dock = [...document.querySelectorAll<HTMLButtonElement>('#dock button')], n = data.planets.length; let stop = () => {}, run = 0, sel = -1;
  function labels() { data.planets.forEach((_, i) => { const p = s.planet(i); if (!p) return; const a = s.project(p.c), b = s.project([p.c[0], p.c[1] + p.r, p.c[2]]), r = Math.abs(a[1] - b[1]); const e = dock[i].style; e.left = `${a[0]}px`; e.top = `${a[1]}px`; e.width = e.height = `${Math.max(r * 2, 28)}px`; }); }
  const all = (on: boolean) => { show('#pick-all', on); show('#pick-one', !on); dock.forEach((b, i) => b.classList.toggle('on', on && (s.planet(i)?.lit ?? 0) > 0.4)); show('#home', false); };
  async function focus(i: number) {
    const p = data.planets[i], r = data.rules.find((q) => q.id === p.rule)!; sel = i; run++; sound.bell(i); sound.whoosh(); all(false);
    $('#one-kit').textContent = `Kition ${p.name}`; $('#one-h').textContent = p.game; $('#one-p').textContent = p.play; $('#one-rule').textContent = r.name; $('#one-body').textContent = r.body;
    show('#land', p.level); show('#read', !p.level && p.page); $<HTMLAnchorElement>('#read').href = `${data.pages}${p.id}/`;
    s.near = i; const at = s.planet(i)!; at.lit = 1; await s.fly(near(at, tall() ? 5.6 : 3.9, tall() ? 0 : 0.46, tall() ? 0.38 : 0), 2.1, 2); if (sel === i) (p.level ? $('#land') : $('#read')).focus({ preventScroll: true });
  }
  async function back() { sel = -1; all(true); await s.fly(overview(), 1.9, 2); if (sel < 0) s.near = -1; }
  dock.forEach((b, i) => { b.onclick = () => void focus(i); b.onpointerenter = () => sound.tick(); b.classList.toggle('play', data.planets[i].level); });
  $('#pick-back').onclick = () => void back();
  $('#land').onclick = () => { const p = data.planets[sel]; if (p) void x.go(p.id as 'sheet', 'land'); };
  return {
    async enter(arg) {
      const mine = ++run; s.mode = 'space'; s.cut = 0; s.wave = 1; s.core = 1; s.probe.on = 0; s.bloom = 0.55; sel = -1;
      const first = arg === 'reveal' && s.planets.length === n; if (!first) { s.planets = planetsAt(n, 1); s.near = -1; }
      stop = s.each(labels); all(true);
      if (!first) { s.fly(overview(), 0); return; }
      void s.fly(overview(), 3.6, 3).then(() => { if (mine === run) s.near = -1; }); await wait(900);
      for (let k = 0; k < n; k++) { if (mine !== run) { s.planets.forEach((p) => { p.lit = 1; }); return; } const p = s.planet(k)!; if (p.lit < 1) void s.tween(`lit${k}`, 0.8, (v) => { p.lit = Math.max(p.lit, v); }); dock[k].classList.add('on'); sound.bell(k); await wait(150); }
    },
    leave() { run++; stop(); s.planets.forEach((p) => { p.lit = 1; }); },
    demo() { void focus(data.planets.findIndex((p) => p.id === 'sheet')); },
  };
}
