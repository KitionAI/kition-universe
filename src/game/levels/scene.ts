// Six steps to a probe. You order the parts, the kit runs all six or none:
// when a step fails, time runs backwards until nothing has happened.
import { type Ctx, type Part, $, rich, show } from '../ui';
import { sound } from '../audio';
import { giant } from '../sky';
import { calm, tall, wait } from '../stage';
import { CENTER, Ship, shipFrame } from '../gl/ship';
import { type M3, type V3, add, app3, mul3, rotX, rotY, sub } from '../gl/math';

const SHAPE = ['cylinder', 'uvSphere', 'cone', 'cube', 'cube', 'uvSphere'];
export function scene(x: Ctx): Part {
  const { stage: s, t, data } = x, me = data.planets.findIndex((p) => p.id === 'cad'), names = t('scene.parts').split('|'), loose = $('#loose'), list = $('#steps');
  let queue: number[] = [], busy = false, stop = () => {}, run = 0, fit = [0, 0, 0, 0, 0, 0], error: { at: number; msg: string; better: number[] } | null = null, flown = false, spin = 0, orbit = 0, drag: number | null = null, vel = 0;
  const btns = names.map((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => put(i); loose.append(b); return b; });
  // where the loose parts drift, as places on the screen of the first shot
  const SPOT = (): V3[] => (tall() ? [[0, -0.2, 0], [-1.7, 2.0, 0], [1.9, 2.1, 0], [-1.6, -1.6, 0.3], [1.7, -1.5, 0.3], [0.1, 3.5, 0]] : [[0.4, 0.2, 0], [-2.9, 1.7, 0], [-3.1, -1.4, 0], [1.4, -2.2, 0.6], [2.2, 2.0, -0.6], [4.5, -0.1, 0]]);

  /** the first step that cannot work, what it says, and the order it asks for */
  function check(q: number[]) {
    const pos = (p: number) => q.indexOf(p), before = (p: number, r: number) => { const a = q.filter((k) => k !== p); a.splice(a.indexOf(r), 0, p); return a; };
    for (let i = 0; i < q.length; i++) {
      const p = q[i]; if (p !== 0 && pos(0) > i) return { at: i, msg: t('scene.e.hull', { part: names[p] }), better: before(0, q[0]) };
      if (p === 2 && pos(1) > i) return { at: i, msg: t('scene.e.tank'), better: before(1, 2) };
      if (p === 5 && i < 5) return { at: i, msg: t('scene.e.dish'), better: [...q.filter((k) => k !== 5), 5] };
      if ((q[i - 1] === 3 || q[i - 1] === 4) && p !== 3 && p !== 4 && pos(q[i - 1] === 3 ? 4 : 3) > i) { const a = q[i - 1], b = a === 3 ? 4 : 3, r = q.filter((k) => k !== b); r.splice(r.indexOf(a) + 1, 0, b); return { at: i, msg: t('scene.e.wing'), better: r }; }
    } return null;
  }
  function draw(ok = -1, bad = -1) {
    list.innerHTML = ''; for (let i = 0; i < 6; i++) { const li = document.createElement('li'), p = queue[i], b = document.createElement('button'); b.type = 'button'; b.disabled = busy || p === undefined || flown; b.innerHTML = `<em>${i + 1}</em>`; b.append(p === undefined ? t('scene.empty') : names[p]); li.className = p === undefined ? 'none' : i === bad ? 'bad' : i <= ok ? 'ok' : ''; b.onclick = () => { queue.splice(i, 1); error = null; sound.tick(); draw(); }; li.append(b); list.append(li); }
    btns.forEach((b, i) => { b.hidden = busy || flown || queue.includes(i); }); $<HTMLButtonElement>('#scene-run').disabled = busy || queue.length < 6; show('#scene-run', !flown && !error); show('#scene-fix', !!error && !busy);
  }
  function put(i: number) { if (busy || queue.includes(i)) return; queue.push(i); error = null; sound.bell(queue.length); draw(); if (queue.length === 6) $('#scene-run').focus({ preventScroll: true }); }
  const ease = (k: number) => 1 - Math.pow(1 - k, 3);
  async function go() {
    if (busy || queue.length < 6) return; const mine = run; busy = true; error = null; x.stats.runs++; $('#scene-p').textContent = ''; const e = check(queue), last = e ? e.at : 6; draw();
    x.call(`scene_run  { steps: [ ${queue.slice(0, 2).map((p) => `mesh.add { shape: "${SHAPE[p]}" }`).join(', ')}, … ] }`);
    for (let i = 0; i < last; i++) { const p = queue[i]; await s.tween(`fit${p}`, 0.55, (k) => { fit[p] = k; }, ease); if (mine !== run) return; sound.clunk(); void s.tween('shake', 0.25, (k) => { s.shake = (1 - k) * 0.8; }); draw(i); await wait(90); if (mine !== run) return; }
    if (!e) { void win(); return; }
    const p = queue[e.at]; await s.tween(`fit${p}`, 0.5, (k) => { fit[p] = k * 0.72; }, ease); if (mine !== run) return; sound.bad(); draw(e.at - 1, e.at); s.probe.glow = [0.5, 0.12, 0.02]; $('#scene-p').textContent = t('scene.fail', { n: e.at + 1 }); await wait(950); if (mine !== run) return;
    // everything back, in reverse, faster and faster
    const sec = 1.1 + e.at * 0.28, from = [...fit], order = [...queue.slice(0, e.at + 1)].reverse(); sound.rewind(sec); s.probe.glow = [0, 0, 0]; void s.to('rewind', 1, 0.15); s.drift = -3;
    await s.tween('back', sec, (k) => order.forEach((q, i) => { const a = (i / order.length) * 0.7, u = Math.min(1, Math.max(0, (k - a) / 0.3)); fit[q] = from[q] * (1 - u * u); }), (k) => k); if (mine !== run) return; s.drift = 1; void s.to('rewind', 0, 0.35);
    error = e; busy = false; $('#scene-p').textContent = `${e.msg} ${t('scene.back')}`; draw(-1, e.at); $('#scene-fix').focus({ preventScroll: true });
  }
  async function win() {
    const mine = run; flown = true; busy = false; const n = x.stats.runs; $('#scene-h').innerHTML = rich(t('scene.done.h')); $('#scene-p').textContent = n > 1 ? t('scene.done.p', { n }) : t('scene.done.p1'); draw(5); list.innerHTML = ''; sound.good(); await wait(700); if (mine !== run) return;
    sound.engine(4); void s.tween('burn', 1.2, (k) => { s.probe.burn = k; }); void s.tween('shake', 3.4, (k) => { s.shake = Math.sin(k * Math.PI) * 1.4; }); await wait(900); if (mine !== run) return;
    const a = s.probe.at, d = app3(shipFrame(s.probe.rot), [1, 0, 0]); void s.tween('leave', 4.2, (k) => { s.probe.at = add(a, d, k * k * k * 34); }, (k) => k); await wait(1500); if (mine !== run) return; show('#scene-what', true); $('#scene-what').focus({ preventScroll: true });
  }
  $('#scene-run').onclick = () => void go(); $('#scene-what').onclick = () => void x.go('card', 'scene');
  $('#scene-fix').onclick = () => { if (!error) return; queue = error.better; error = null; $('#scene-p').textContent = ''; draw(); void go(); };
  const REST = [0.62, 0.1, 0.12] as V3;
  function frame(_T: number, dt: number) {
    if (drag === null) { spin += vel * dt; vel *= Math.exp(-dt * 2.2); } orbit = spin; const k = calm ? 0 : 1, spots = SPOT();
    s.probe.rot = [REST[0] + orbit + (flown ? 0 : Math.sin(s.T * 0.16) * 0.1 * k), REST[1], REST[2]]; const B = shipFrame(s.probe.rot);
    s.probe.parts.forEach((p, i) => {
      const f = fit[i], u = 1 - f, home = app3(B, CENTER[i]), bob: V3 = [Math.sin(s.T * 0.5 + i * 2) * 0.09 * k, Math.cos(s.T * 0.4 + i * 1.3) * 0.12 * k, 0]; p.off = [0, 1, 2].map((a) => (add(sub(spots[i], home), bob)[a]) * u) as V3;
      p.spin = f > 0.999 ? (rotX(0) as M3) : mul3(rotY(u * (Math.sin(s.T * 0.21 + i) * 0.5 * k + (i % 2 ? 0.5 : -0.4))), rotX(u * (s.T * 0.13 * k + i * 0.9)));
      if (!btns[i].hidden) { const q = s.project(Ship.place(s.probe, i)); btns[i].style.left = `${Math.min(Math.max(q[0], 46), innerWidth - 46)}px`; btns[i].style.top = `${q[1] + (tall() ? 34 : 52)}px`; }
    });
  }
  /** the loose part under a point of the page: a wing is long, the others are round */
  function under(px: number, py: number) {
    let best = -1, d = tall() ? 48 : 66;
    s.probe.parts.forEach((p, i) => {
      if (btns[i].hidden) return; const c = Ship.place(s.probe, i), h = i === 3 || i === 4 ? app3(mul3(p.spin, shipFrame(s.probe.rot)), [0, 0, 1.4]) : ([0, 0, 0] as V3), a = s.project(sub(c, h)), b = s.project(add(c, h)), x = b[0] - a[0], y = b[1] - a[1];
      const k = Math.min(1, Math.max(0, ((px - a[0]) * x + (py - a[1]) * y) / (x * x + y * y || 1))), e = Math.hypot(a[0] + x * k - px, a[1] + y * k - py); if (e < d) { d = e; best = i; }
    }); return best;
  }
  let lx = 0, far = 0;
  const pd = (e: PointerEvent) => { if ((e.target as HTMLElement).closest('button, a, .in')) return; drag = e.pointerId; lx = e.clientX; far = 0; }, pm = (e: PointerEvent) => { if (drag !== e.pointerId) { document.body.style.cursor = under(e.clientX, e.clientY) < 0 ? '' : 'pointer'; return; } far += Math.abs(e.clientX - lx); const d = (e.clientX - lx) * -0.008; spin += d; vel = d * 40; lx = e.clientX; }, pu = (e: PointerEvent) => { if (drag === e.pointerId && far < 6) { const i = under(e.clientX, e.clientY); if (i >= 0) put(i); } drag = null; };
  return {
    enter() {
      run++; queue = []; busy = flown = false; error = null; fit = [0, 0, 0, 0, 0, 0]; spin = vel = 0; x.stats.runs = 0; show('#scene-what', false); $('#scene-h').innerHTML = rich(t('scene.h')); $('#scene-p').textContent = t('scene.p');
      s.mode = 'space'; s.planets = giant(me, [-20, -66, -56]); s.near = me; s.cut = 0; s.wave = 1; s.bloom = 0.5; s.rewind = 0; s.drift = 1; Object.assign(s.probe, { on: 1, at: [0, 0, 0], tilt: 0.95, burn: 0, glow: [0, 0, 0] });
      s.fly({ cam: { ro: [3.4, 3.4, 7.6].map((v) => v * (tall() ? 1.25 : 1.12)) as V3, ta: [0, 0, 0], fl: tall() ? 1.3 : 1.9, sh: tall() ? [0, -0.42] : [0.46, 0.02] }, sun: [0.92, 0.3, 0.3] }, 0); stop = s.each(frame); draw(); addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu);
    },
    leave() { run++; stop(); s.rewind = 0; s.drift = 1; s.shake = 0; removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); document.body.style.cursor = ''; s.probe.on = 0; s.probe.parts.forEach((p) => { p.off = [0, 0, 0]; p.spin = rotX(0); }); },
    demo() { [0, 2, 1, 3, 4, 5].forEach(put); void go(); },
    /** for the tests: where a loose part is on the page, and how many are fitted */
    ...{ spot: (i: number) => s.project(Ship.place(s.probe, i)), built: () => fit.filter((f) => f > 0).length },
  } as Part;
}
