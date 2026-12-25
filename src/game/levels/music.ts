// The planet that sings. Four orbits, sixteen places, one bar a lap. Yours are blue, the AI's are orange,
// and undo knows whose is whose.
import { type Ctx, type Part, $, FONT, overlay, show } from '../ui';
import { Player, note, sound, type Song } from '../audio';
import { near, planetsAt } from '../sky';
import { tall, wait } from '../stage';
import type { V3 } from '../gl/math';

interface Sat { k: number; s: number; ai: boolean; born: number }
const R = [1.42, 1.74, 2.08, 2.42], NEED = 6, AI: [number, number][] = [[1, 2], [1, 6], [1, 10], [1, 14], [3, 0], [3, 3], [2, 4], [3, 6], [2, 14], [3, 8], [1, 15], [3, 11], [3, 14], [0, 15]];
export function music(x: Ctx): Part {
  const { stage: s, t, data } = x, me = data.planets.findIndex((p) => p.id === 'music'), o = overlay(), names = t('music.tracks').split('|');
  let sats: Sat[] = [], stop = () => {}, run = 0, hov: [number, number] | null = null, flash: { k: number; s: number; v: number }[] = [], lastN = -1, beat = 0, phase = 0, adding = false, keys: [number, number] | null = null;
  const song = (): Song => { const v: Song = [[], [], [], []]; sats.forEach((q) => v[q.k].push(q.s)); return v; }, pl = new Player(song);
  /** where a place on an orbit is: the orbits are tilted circles in the planet's own space */
  const at = (k: number, step: number): V3 => { const p = s.planet(me)!, a = (step / 16) * Math.PI * 2, r = p.r * R[k] * (tall() ? 0.8 : 1); return [p.c[0] + Math.sin(a) * r, p.c[1] + Math.cos(a) * r * 0.12, p.c[2] + Math.cos(a) * r]; };
  const hidden = (q: V3) => { const p = s.planet(me)!, c = s.project(p.c), e = s.project([p.c[0], p.c[1] + p.r, p.c[2]]), a = s.project(q); return a[2] > c[2] && Math.hypot(a[0] - c[0], a[1] - c[1]) < Math.abs(e[1] - c[1]) * 1.03; };
  function pick(px: number, py: number): [number, number] | null { let b: [number, number] | null = null, d = tall() ? 22 : 26; for (let k = 0; k < 4; k++) for (let i = 0; i < 16; i++) { const w = at(k, i); if (hidden(w)) continue; const q = s.project(w), e = Math.hypot(q[0] - px, q[1] - py); if (e < d) { d = e; b = [k, i]; } } return b; }
  function toggle(k: number, i: number) {
    sound.on || sound.set(true); if (!pl.playing) pl.start(); const j = sats.findIndex((q) => q.k === k && q.s === i); if (j >= 0) { sats.splice(j, 1); sound.tick(); } else { sats.push({ k, s: i, ai: false, born: performance.now() }); if (sound.ctx) note(k, i, sound.ctx.currentTime + 0.01, 0); flash.push({ k, s: i, v: 1 }); x.call(`music_run  note.add  { pattern: "${names[k]}", notes: [{ start: ${i / 4}, duration: 0.25, pitch: ${[36, 42, 33, 69][k]} }] }`); } state();
  }
  function state() { const mine = sats.filter((q) => !q.ai).length, ai = sats.length - mine; x.stats.mine = mine; x.stats.ai = ai; if (adding) return; const ready = mine >= NEED; $('#music-p').textContent = ai ? t('music.p3') : ready ? t('music.p2') : mine ? `${t('music.p1')} ${t('music.left', { n: NEED - mine })}` : t('music.p1'); show('#music-ai', ready && !ai); show('#music-undo', ai > 0); show('#music-keep', ready); $('#music-keep').classList.toggle('q', !ai); }
  $('#music-ai').onclick = async () => { const mine = run; adding = true; show('#music-ai', false); show('#music-keep', false); x.call(`music_run  { steps: [ ${names.map((n) => `note.add { pattern: "${n}" }`).join(', ')} ] }`); for (const [k, i] of AI) { if (mine !== run) return; if (!sats.some((q) => q.k === k && q.s === i)) { sats.push({ k, s: i, ai: true, born: performance.now() }); flash.push({ k, s: i, v: 1 }); } await wait(110); } adding = false; state(); };
  $('#music-undo').onclick = async () => { const mine = run; adding = true; show('#music-undo', false); sound.rewind(0.9); while (sats.some((q) => q.ai)) { if (mine !== run) return; const j = sats.map((q) => q.ai).lastIndexOf(true); sats.splice(j, 1); await wait(55); } adding = false; state(); };
  $('#music-keep').onclick = () => { x.song.v = song(); void x.go('card', 'music'); };
  function frame(T: number, dt: number) {
    const p = s.planet(me); if (!p) return; const pos = pl.playing ? pl.pos : 0, n = Math.floor(pos); if (pl.playing) { phase = (pos % 16) / 16; if (n !== lastN) { lastN = n; const st = n % 16; sats.forEach((q) => { if (q.s === st) { flash.push({ k: q.k, s: q.s, v: 1 }); if (q.k === 0) beat = 1; else if (q.k === 2) beat = Math.max(beat, 0.5); } }); } } beat *= Math.exp(-dt * 5); p.beat = beat;
    const g = o.begin(); flash.forEach((f) => { f.v -= dt * 2.4; }); flash = flash.filter((f) => f.v > 0); const lit = (k: number, i: number) => flash.find((f) => f.k === k && f.s === i)?.v ?? 0;
    for (let k = 0; k < 4; k++) {
      let pen = false; g.lineWidth = 1; g.strokeStyle = `rgba(243,239,232,${sats.some((q) => q.k === k) ? 0.5 : 0.26})`; g.beginPath(); for (let i = 0; i <= 192; i++) { const w = at(k, i / 12); if (hidden(w)) { pen = false; continue; } const q = s.project(w); if (pen) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); pen = true; } g.stroke();
      for (let i = 0; i < 16; i++) {
        const w = at(k, i); if (hidden(w)) continue; const [px, py, z] = s.project(w), c = s.project(p.c)[2], sc = Math.min(1.35, Math.pow(c / z, 1.4)) * (tall() ? 0.8 : 1), q = sats.find((e) => e.k === k && e.s === i), v = lit(k, i), col = q?.ai ? '255,106,43' : '159,216,255';
        if (v > 0) { const G = g.createRadialGradient(px, py, 0, px, py, 58 * sc); G.addColorStop(0, `rgba(${col},${v * 0.95})`); G.addColorStop(1, `rgba(${col},0)`); g.fillStyle = G; g.beginPath(); g.arc(px, py, 58 * sc, 0, 7); g.fill(); }
        if (q) { const b = Math.min(1, (performance.now() - q.born) / 260), u = sc * (0.6 + 0.4 * b) * (1 + v * 0.3); g.fillStyle = `rgba(${col},.95)`; g.fillRect(px - 15 * u, py - 2.6 * u, 9.5 * u, 5.2 * u); g.fillRect(px + 5.5 * u, py - 2.6 * u, 9.5 * u, 5.2 * u); g.fillStyle = '#f3efe8'; g.fillRect(px - 4 * u, py - 4.6 * u, 8 * u, 9.2 * u); }
        else { const h = (hov && hov[0] === k && hov[1] === i) || (keys && keys[0] === k && keys[1] === i); g.fillStyle = h ? '#9fd8ff' : `rgba(243,239,232,${i % 4 ? 0.36 : 0.75})`; g.beginPath(); g.arc(px, py, h ? 7 : (i % 4 ? 2 : 3) * sc, 0, 7); g.fill(); }
      }
      const e = s.project(at(k, 4)), y = e[1] + (tall() ? 18 : 26); g.fillStyle = '#d2cec5'; g.font = `${tall() ? 12 : 15}px ${FONT.txt}`; g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = 6; g.fillText(names[k], e[0], y); g.shadowBlur = 0;
    }
    if (pl.playing) { const a = s.project(at(0, phase * 16)), b = s.project(at(3, phase * 16)); if (!hidden(at(1, phase * 16))) { const G = g.createLinearGradient(a[0], a[1], b[0], b[1]); G.addColorStop(0, 'rgba(255,255,255,.95)'); G.addColorStop(1, 'rgba(255,255,255,.15)'); g.strokeStyle = G; g.lineWidth = 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } } void T;
  }
  const move = (e: PointerEvent) => { keys = null; hov = pick(e.clientX, e.clientY); o.c.style.cursor = hov ? 'pointer' : 'default'; }, down = (e: PointerEvent) => { const h = pick(e.clientX, e.clientY); if (h && !adding) toggle(...h); };
  const key = (e: KeyboardEvent) => { const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); const k = keys ?? [0, 0]; keys = [(k[0] + d[0] + 4) % 4, (k[1] + d[1] + 16) % 16]; } else if (e.key === 'Enter' && keys && document.activeElement?.tagName !== 'BUTTON' && !adding) { e.preventDefault(); toggle(...keys); } };
  return {
    enter() { run++; sats = []; flash = []; hov = keys = null; adding = false; beat = phase = 0; lastN = -1; s.mode = 'space'; s.near = me; s.bloom = 0.6; state(); const p = s.planet(me); if (!p) return; const home = planetsAt(data.planets.length); void s.tween('aside', 2.4, (k) => s.planets.forEach((q) => { if (q.i !== me) { const c = home[q.i].c; q.c = [c[0] * (1 + k), c[1] * (1 + k), c[2] - (tall() ? 320 : 80) * k]; } })); void s.fly(near(p, tall() ? 10.5 : 6.4, tall() ? 0 : 0.42, tall() ? -0.12 : -0.06, [0, 0.36, 1]), 1.9); stop = s.each(frame); o.live(true); o.c.addEventListener('pointermove', move); o.c.addEventListener('pointerdown', down); addEventListener('keydown', key, true); },
    leave() { run++; stop(); pl.stop(); o.live(false); const p = s.planet(me); if (p) p.beat = 0; o.c.removeEventListener('pointermove', move); o.c.removeEventListener('pointerdown', down); removeEventListener('keydown', key, true); },
    demo() { [[0, 0], [0, 4], [0, 8], [0, 12], [2, 0], [2, 10]].forEach(([k, i]) => toggle(k, i)); },
    ...{ spot: (k: number, i: number) => s.project(at(k, i)) },
  } as Part;
}
