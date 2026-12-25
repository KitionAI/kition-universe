// Blackout. The city is a spreadsheet: a block is a cell, light is a value that arrived.
// You trace the first fault by asking cells what they wait for; then you read the sheet the way an agent does.
import { type Ctx, type Part, $, FONT, hold, overlay, show } from '../ui';
import { sound } from '../audio';
import { tall, wait } from '../stage';
import { BH, BW, OX, OZ } from '../gl/city';
import { type Cam, type V3, clamp, mix, rng, smooth } from '../gl/math';

interface Cell { x: number; y: number; d: number; src: number; par: Cell | null; f: string; on: boolean; p: [number, number, number] }
const name = (c: { x: number; y: number }) => String.fromCharCode(65 + c.x) + (c.y + 1);

export function sheet(x: Ctx): Part {
  const { stage: s, t } = x, o = overlay(); let N = [15, 9], cells: Cell[] = [], src: Cell[] = [], fixed: boolean[] = [], stop = () => {}, run = 0;
  let mx = 0, my = 0, all = 0, asked: Cell | null = null, trail: Cell[] = [], done = false, t0 = 0, keys: [number, number] | null = null, seen = 1;
  const bubble = $('#bubble'), say = bubble.querySelector('p')!, fixBtn = bubble.querySelector('button')!, ground = (c: Cell): V3 => [c.x - (N[0] - 1) / 2, 0, c.y - (N[1] - 1) / 2];
  const HI = (): Cam => (tall() ? { ro: [0, 13.6, 9.2], ta: [0, 0, 0.9], fl: 1.84, sh: [0, -0.1] } : { ro: [0, 8.3, 9.5], ta: [0, 0, 0.35], fl: 2.16, sh: [0, -0.05] });
  const LO = (): Cam => (tall() ? { ro: [-2.4, 2.5, 8.4], ta: [0.9, 1.2, -6], fl: 1.7, sh: [0, 0] } : { ro: [-3.4, 2.35, 8.2], ta: [1.2, 1.15, -6], fl: 1.75, sh: [0, 0] });
  const wantAll = hold($('#sheet-all'), 1.2, () => void readAll(), (v) => { if (!done && all < 1) all = v * 0.12; });

  function build() {
    N = tall() ? [7, 11] : [15, 9]; const where = tall() ? [[2, 4], [5, 7], [1, 9]] : [[4, 4], [12, 2], [10, 7]], r = rng(77); cells = [];
    for (let y = 0; y < N[1]; y++) for (let q = 0; q < N[0]; q++) cells.push({ x: q, y, d: -1, src: -1, par: null, f: '', on: false, p: [0, 0, 0] });
    const get = (a: number, b: number) => (a >= 0 && b >= 0 && a < N[0] && b < N[1] ? cells[b * N[0] + a] : null);
    src = where.map(([a, b], i) => { const c = get(a, b)!; c.d = 0; c.src = i; return c; }); let edge = [...src];
    while (edge.length) { const next: Cell[] = []; edge.sort(() => r() - 0.5).forEach((c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => r() - 0.5).forEach(([a, b]) => { const e = get(c.x + a, c.y + b); if (e && e.d < 0) { e.d = c.d + 1; e.src = c.src; e.par = c; next.push(e); } })); edge = next; }
    cells.forEach((c) => { if (!c.par) return; const two = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => get(c.x + a, c.y + b)).find((e) => e && e !== c.par && e.src === c.src && e.d === c.d - 1); c.f = two && r() < 0.5 ? `=${name(c.par)}+${name(two)}` : `=${name(c.par)}*${(0.4 + r() * 0.5).toFixed(1)}`; });
    src[0].f = '"40 kW"'; src[1].f = '=SUN(20,15)'; src[2].f = `=${name(src[2])}+35`; fixed = [false, false, false];
  }
  /** Gives a district its power, block by block outward from the cell that was fixed. */
  function light(i: number) {
    const P = s.city!.power, c0 = ground(src[i]);
    for (let z = 0; z < BH; z++) for (let q = 0; q < BW; q++) { const wx = q - OX, wz = z - OZ, cx = clamp(wx + (N[0] - 1) / 2, 0, N[0] - 1), cy = clamp(wz + (N[1] - 1) / 2, 0, N[1] - 1); if (cells[cy * N[0] + cx].src === i) P[z * BW + q] = s.cityT + 0.05 + Math.hypot(wx - c0[0], wz - c0[2]) * 0.15; }
    s.city!.upload(); cells.forEach((c) => { if (c.src === i) c.on = true; }); sound.power();
  }
  function hit(px: number, py: number): Cell | null { let b: Cell | null = null, d = 1e9; for (const c of cells) { const e = Math.hypot((c.p[0] - px) * 0.8, c.p[1] - py); if (e < d) { d = e; b = c; } } return d < 62 ? b : null; }
  function tell(c: Cell, msg: string, err = false) { say.textContent = msg; bubble.classList.toggle('err', err); fixBtn.hidden = !err; bubble.hidden = false; const w = Math.min(310, innerWidth - 40), h = bubble.offsetHeight; bubble.style.left = `${clamp(c.p[0] + 34, 20, innerWidth - w - 20)}px`; bubble.style.top = `${clamp(c.p[1] + 26, 60, innerHeight - h - 112)}px`; }
  function ask(c: Cell) {
    x.call(`sheet_run  sheet.read  { range: "${name(c)}", formulas: true }`);
    if (c.on) { trail = []; asked = null; sound.tick(); tell(c, t('sheet.lit')); return; } asked = c;
    if (!c.par) { trail = []; sound.bad(); tell(c, t(`sheet.err${c.src + 1}`, { ref: name(c) }), true); fixBtn.focus({ preventScroll: true }); return; }
    trail = [c, c.par]; sound.tick(); tell(c, t('sheet.wait', { ref: name(c.par) }));
  }
  async function repair() {
    const c = asked; if (!c || c.par || fixed[c.src]) return; const i = c.src, mine = run; fixed[i] = true; c.f = ['40', '=SUM(20,15)', '=35'][i]; bubble.hidden = true; trail = []; asked = null; light(i);
    x.call(`sheet_run  range.setValues  { range: "${name(c)}", values: [[${i ? `"${c.f}"` : 40}]] }`); void s.to('cityGlow', fixed.filter(Boolean).length / 3, 2.5);
    if (fixed.every(Boolean)) { await wait(1500); if (mine === run) void finale(); return; }
    if (all < 1) { await wait(1700); if (mine !== run) return; $('#sheet-p').textContent = t('sheet.p2'); show('#sheet-all', true); $('#sheet-all').focus({ preventScroll: true }); }
  }
  async function readAll() { const mine = run; show('#sheet-all', false); $('#sheet-p').textContent = t('sheet.p3'); x.call('sheet_check  { }'); sound.whoosh(); const a = all; await s.tween('all', 1.5, (k) => { all = mix(a, 1, k); }); if (mine === run) all = 1; }
  async function finale() {
    const mine = run; done = true; o.live(false); x.stats.seconds = Math.round((performance.now() - t0) / 1000); $('#sheet-h').textContent = t('sheet.done.h'); $('#sheet-p').textContent = t('sheet.done.p', { n: cells.length - 3 }); void s.tween('seen', 0.9, (k) => { seen = 1 - k; });
    void s.to('cityGlow', 1, 3); await s.fly({ cam: LO(), sun: s.sun }, 4.6); if (mine !== run) return; show('#sheet-what', true); $('#sheet-what').focus({ preventScroll: true });
  }
  fixBtn.onclick = () => void repair(); $('#sheet-what').onclick = () => void x.go('card', 'sheet');

  function frame(T: number, dt: number) {
    s.cityT += dt; cells.forEach((c) => { c.p = s.project(ground(c)); }); if (seen <= 0.01) { o.g.clearRect(0, 0, innerWidth, innerHeight); return; }
    const g = o.begin(), R0 = Math.min(200, innerWidth * 0.36), far = Math.hypot(innerWidth, innerHeight) * 1.1, R = mix(R0, far, smooth(all));
    if (keys) { const c = cells[keys[1] * N[0] + keys[0]]; mx = mix(mx, c.p[0], 0.25); my = mix(my, c.p[1], 0.25); }
    g.globalAlpha = seen; g.save(); g.beginPath(); g.arc(mx, my, R, 0, 7); g.clip(); g.fillStyle = `rgba(5,12,19,${mix(0.68, 0.5, all)})`; g.fillRect(0, 0, innerWidth, innerHeight);
    const vis = cells.filter((c) => Math.hypot(c.p[0] - mx, c.p[1] - my) < R + 90), small = all > 0.5 && (innerWidth / N[0] < 74);
    g.lineWidth = 1; for (const c of vis) { const q = ground(c), b = !c.par && !c.on, pts = [[-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]].map(([a, d]) => s.project([q[0] + a, 0, q[2] + d])); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); const warn = b && all >= 1; g.fillStyle = warn ? `rgba(255,106,43,${0.28 + 0.18 * Math.sin(T * 5)})` : c === asked ? 'rgba(159,216,255,.2)' : c.on ? 'rgba(255,170,90,.10)' : 'rgba(120,190,240,.05)'; g.fill(); g.strokeStyle = warn ? '#ff6a2b' : c.on ? 'rgba(255,178,122,.45)' : 'rgba(159,216,255,.32)'; g.lineWidth = warn ? 2 : 1; g.stroke(); }
    for (const c of vis) if (c.par) { const a = c.par.p, live = trail[0] === c; g.strokeStyle = live ? '#ffffff' : c.on ? 'rgba(255,178,122,.45)' : 'rgba(159,216,255,.34)'; g.lineWidth = live ? 2.5 : 1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c.p[0], c.p[1]); g.stroke(); if (c.on || live) { const k = live ? 1 - ((T * 1.3) % 1) : (T * 0.7 + c.d * 0.13) % 1; g.fillStyle = live ? '#fff' : '#ffb27a'; g.beginPath(); g.arc(mix(a[0], c.p[0], k), mix(a[1], c.p[1], k), live ? 3.5 : 1.8, 0, 7); g.fill(); } }
    const hot = (c: Cell) => all >= 1 && !c.par && !c.on; g.textAlign = 'center'; for (const c of [...vis.filter((c) => !hot(c)), ...vis.filter(hot)]) { const [px, py] = c.p, want = trail[1] === c, bad = hot(c); g.font = `${small ? 10 : 12}px ${FONT.code}`; const w = Math.max(g.measureText(c.f).width, 26) + 12; g.fillStyle = bad ? '#ff6a2b' : want ? 'rgba(255,255,255,.94)' : 'rgba(5,11,17,.86)'; g.fillRect(px - w / 2, py - 18, w, 35); g.fillStyle = bad ? '#160700' : want ? '#10222e' : c.on ? '#ffc79c' : '#9fd8ff'; g.font = `600 14px ${FONT.num}`; g.fillText(name(c), px, py - 4); g.fillStyle = bad ? '#160700' : want ? '#10222e' : c.on ? '#ffe3cf' : '#e1e7ec'; g.font = `${small ? 10 : 12}px ${FONT.code}`; g.fillText(c.f, px, py + 12); }
    g.restore(); g.globalAlpha = seen; if (all < 1) { g.strokeStyle = 'rgba(159,216,255,.8)'; g.lineWidth = 1.4; g.beginPath(); g.arc(mx, my, R, 0, 7); g.stroke(); g.fillStyle = '#9fd8ff'; g.fillRect(mx - 0.75, my - 8, 1.5, 16); g.fillRect(mx - 8, my - 0.75, 16, 1.5); } g.globalAlpha = 1;
  }
  const move = (e: PointerEvent) => { keys = null; if (bubble.hidden || e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } };
  const down = (e: PointerEvent) => { if (done) return; keys = null; mx = e.clientX; my = e.clientY; const c = hit(mx, my); if (c) ask(c); else bubble.hidden = true; };
  const key = (e: KeyboardEvent) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d && !done) { e.preventDefault(); e.stopPropagation(); const k = keys ?? [N[0] >> 1, N[1] >> 1]; keys = [clamp(k[0] + d[0], 0, N[0] - 1), clamp(k[1] + d[1], 0, N[1] - 1)]; } else if (e.key === 'Enter' && keys && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); ask(cells[keys[1] * N[0] + keys[0]]); } };
  return {
    async enter() {
      const mine = ++run; done = false; all = 0; seen = 0; asked = null; trail = []; keys = null; bubble.hidden = true; show('#sheet-all', false); show('#sheet-what', false); wantAll.reset(); $('#sheet-h').textContent = t('sheet.h'); $('#sheet-p').textContent = t('sheet.p1');
      s.needCity().reset(); build(); s.mode = 'city'; s.cityT = 0; s.cityGlow = 0; s.bloom = 0.75; mx = innerWidth * 0.62; my = innerHeight * 0.56;
      const h = HI(); s.fly({ cam: { ...h, ro: [0, h.ro[1] * 2.4, h.ro[2] * 1.5] }, sun: s.sun }, 0); stop = s.each(frame); void s.fly({ cam: h, sun: s.sun }, 2.2); await wait(1500); if (mine !== run) return; void s.tween('seen', 0.8, (k) => { seen = k; }); o.live(true); o.c.style.cursor = 'none'; t0 = performance.now(); o.c.addEventListener('pointermove', move); o.c.addEventListener('pointerdown', down); addEventListener('keydown', key, true);
    },
    leave() { run++; stop(); o.live(false); bubble.hidden = true; o.c.removeEventListener('pointermove', move); o.c.removeEventListener('pointerdown', down); removeEventListener('keydown', key, true); },
    async demo() { const f = async (i: number) => { asked = src[i]; ask(src[i]); await wait(500); await repair(); }; void f(0); await wait(3400); wantAll.finish(); await wait(1700); void f(1); await wait(1500); void f(2); },
    /** for the tests: where the broken cells are on the page */
    ...{ faults: () => src.map((c) => c.p), cell: (ref: string) => cells.find((c) => name(c) === ref)!.p.slice(0, 2) },
  } as Part;
}
