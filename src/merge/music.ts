// The music: a pipe organ in a large hall, written for this game and played while you fly. Slow bars of
// five beats, ten eighths as 3 + 3 + 4, over eight chords. How full it is follows the flight: it grows on
// the way to the hole, is at its fullest on the edge, and stops where nothing gets out. The clock runs
// slower the deeper you fall, as clocks do there.

/** One bar: the pedal, what is held, what runs, and the tune as [note, beats]. */
interface Bar { p: number; c: number[]; r: number[]; m: [number, number][] }
const BARS: Bar[] = [
  { p: 38, c: [53, 57, 60, 64], r: [62, 69, 72, 76, 77], m: [[69, 3], [74, 2]] },
  { p: 34, c: [53, 57, 62, 65], r: [65, 69, 70, 74, 77], m: [[77, 4], [76, 1]] },
  { p: 31, c: [53, 58, 62, 65], r: [62, 67, 70, 74, 77], m: [[70, 3], [69, 2]] },
  { p: 40, c: [55, 60, 62, 67], r: [60, 64, 67, 74, 76], m: [[67, 3], [72, 2]] },
  { p: 41, c: [57, 62, 65, 69], r: [62, 65, 69, 74, 81], m: [[81, 3], [79, 2]] },
  { p: 39, c: [55, 58, 62, 67], r: [63, 67, 70, 74, 79], m: [[79, 3], [77, 1], [74, 1]] },
  { p: 41, c: [58, 62, 65, 70], r: [62, 65, 70, 74, 77], m: [[77, 3], [74, 2]] },
  { p: 33, c: [57, 64, 69], r: [57, 64, 69, 76, 81], m: [[74, 3], [73, 2]] },
];
const RUN = [0, 2, 4, 1, 3, 4, 0, 2, 3, 1], E = 0.42, BAR = E * 10, clamp = (x: number) => Math.min(1, Math.max(0, x)), hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** Three ranks of pipes, by how loud each overtone is: flutes, the choir, and the reeds on top. */
const RANKS = [[1, 0.16, 0.07, 0.02], [1, 0.8, 0.36, 0.6, 0.12, 0.3, 0.07, 0.34, 0, 0.1, 0, 0.2, 0, 0, 0, 0.14], Array.from({ length: 30 }, (_, i) => (i % 4 === 3 ? 1.3 : 1) / (i + 1) ** 0.72)], CHIP = [[1, 0, 0.33, 0, 0.2, 0, 0.14], [1, 0, 0.33, 0, 0.2, 0, 0.14], [1, 0.5, 0.33, 0.25, 0.2]];

interface Hall { all: GainNode; box: BiquadFilterNode; ranks: GainNode[]; sides: StereoPannerNode[][] }
export class Organ {
  private hall: Hall | null = null; private waves: PeriodicWave[]; private chip: PeriodicWave[]; private key = 0; private law = ''; private alone = false;
  /** which bar and which eighth comes next, and when */ private bar = 0; private i = 0; private next = 0; private tick = 0; private gap = E;
  /** how full it should be, how full it is, and what an arrival adds */ private want = 0.3; private x = 0.3; private push = 0; private last = 0; private fallen = 0; private sec = 0; private quiet = true;
  constructor(private ac: BaseAudioContext, private out: AudioNode, private wet: AudioNode, private noise: AudioBuffer) { const wave = (h: number[]) => ac.createPeriodicWave(new Float32Array(h.length + 1), Float32Array.from([0, ...h])); this.waves = RANKS.map(wave); this.chip = CHIP.map(wave); }

  /** A piece begins: in what key, under what law, how strongly; `alone` is the tune and nothing else. */
  begin(t: number, key: number, law = '', push = 0, alone = false, fade = 1.2) {
    this.stop(t, fade); const { ac } = this, all = ac.createGain(), box = ac.createBiquadFilter(), ranks = RANKS.map(() => ac.createGain()), sides = ranks.map((r) => [-0.45, 0.45].map((x) => { const p = ac.createStereoPanner(); p.pan.value = x; p.connect(r); return p; }));
    box.type = 'lowpass'; box.Q.value = 0.3; for (const r of ranks) r.connect(box); box.connect(all); all.connect(this.out); all.connect(this.wet); all.gain.setValueAtTime(0, t); all.gain.linearRampToValueAtTime(0.5, t + (push ? 0.02 : 1.5));
    this.hall = { all, box, ranks, sides }; Object.assign(this, { key, law, alone, push, bar: 0, i: 0, next: t + (alone ? 2 : 0.02), tick: t + 0.02, gap: E, fallen: 0, quiet: false, last: t, x: clamp(this.want + push) }); this.swell(t, 0.01);
  }
  /** Everything stops; what is in the air of the hall goes on. */
  stop(t: number, fade = 0.03) { const o = this.hall; this.quiet = true; this.hall = null; if (!o) return; o.all.gain.cancelScheduledValues(t); o.all.gain.setTargetAtTime(0, t, fade / 3); setTimeout(() => o.all.disconnect(), (fade + 9) * 1000); }
  /** Over the edge: the two last chords, growing, with a run that climbs, for as long as the fall takes. */
  fall(t: number, sec: number) {
    if (!this.hall) return; const x = this.x; this.begin(t, this.key, this.law, 0.01, false, 0.6); this.fallen = t; this.sec = sec; this.x = Math.max(x, 0.45); this.swell(t, 0.01); this.quiet = false; const half = sec * 0.5;
    [BARS[5], BARS[7]].forEach((b, k) => { const t0 = t + k * half; this.pipe(b.p, t0, half, [0.24, 0.2 + 0.08 * k, 0.2 + 0.1 * k], 0); this.pipe(b.p - 12, t0, half, [0.24, 0, 0.14], 1); for (const [i, m] of [...b.c, ...b.c.map((q) => q + 12)].entries()) this.pipe(m, t0, half, [0.11, 0.09 + 0.05 * k, 0.08 + 0.07 * k], i % 2, 0.12); });
    const n = Math.floor(sec / (E / 2)); for (let i = 0; i < n; i++) { const r = BARS[i < n / 2 ? 5 : 7].r, up = Math.floor((i / n) * 9); this.pipe(r[(up + (i % 3)) % 5] + 12 * Math.floor((up + (i % 3)) / 5), t + (i * E) / 2, E * 0.45, [0.14, 0.14, 0.1], i % 2, 0.01); }
  }
  /** How full it should be now, 0 to 1. */
  to(x: number) { this.want = clamp(x); }
  /** The notes of the chord that is sounding, from the lowest up, for bells and pops. */
  note(n: number) { const b = BARS[this.bar], L = [...new Set([...b.r, ...b.c].map((m) => m % 12))].sort((a, c) => a - c); return 60 + this.key + L[((n % L.length) + L.length) % L.length] + 12 * Math.floor(n / L.length); }

  /** More ranks speak and the shutters open. */
  private swell(t: number, tau: number) { const { hall: h, x } = this; if (!h) return; const all = 0.42 + 1.15 * x * x; [0.95 - 0.3 * x, 0.9 * clamp((x - 0.22) / 0.6) ** 1.3, 0.75 * clamp((x - 0.55) / 0.45) ** 1.4].forEach((v, i) => h.ranks[i].gain.setTargetAtTime(v * all, t, tau)); h.box.frequency.setTargetAtTime(800 * 14 ** x, t, tau); }
  /** One key held: how loud in each rank, and on which side. */
  private pipe(m: number, t: number, dur: number, v: number[], side: number, a = 0.06) {
    const { ac, hall: h } = this; if (!h) return; v.forEach((k, i) => { if (!k || (!this.fallen && ((i === 1 && this.x < 0.2) || (i === 2 && this.x < 0.5)))) return; const o = ac.createOscillator(), g = ac.createGain(), end = t + Math.max(a, dur); o.setPeriodicWave((this.law === 'pixel' ? this.chip : this.waves)[i]); o.frequency.value = hz(m + this.key); o.detune.value = m < 48 ? 0 : (i - 1) * 4 + (side % 2 ? 3 : -3); /* low pipes in tune, or they beat */ g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + a); g.gain.setValueAtTime(k, end); g.gain.setTargetAtTime(0, end, 0.09); o.connect(g); g.connect(h.sides[i][side % 2]); o.start(t); o.stop(end + 0.6); });
  }
  private clock(t: number, k: number, v: number) { const { ac, hall: h } = this; if (!h) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = 7; f.frequency.value = k; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045); s.connect(f); f.connect(g); g.connect(h.all); s.start(t, (t * 7.3) % 1.5, 0.06); }

  /** Called many times a second: writes down what comes in the next moment. */
  pump(t: number, ahead = 0.35) {
    if (this.quiet || !this.hall) return; const dt = Math.min(0.5, Math.max(0, t - this.last)); this.last = t; this.push *= Math.exp(-dt / 5); const goal = this.fallen ? Math.max(this.x, clamp(0.45 + 0.6 * ((t - this.fallen) / this.sec))) : clamp(this.want + this.push); this.x += (goal - this.x) * (1 - Math.exp(-dt * (this.fallen ? 9 : goal > this.x ? 0.9 : 1.6))); this.swell(t, 0.12);
    while (this.tick < t + ahead) { if (!this.alone) { const k = this.fallen ? clamp((this.tick - this.fallen) / this.sec) : 0; this.clock(this.tick, (this.i % 2 ? 2100 : 2700) * (1 - 0.6 * k), 0.16 + 0.5 * k); this.gap = E * 2 * (1 + 2.2 * k * k); } this.tick += this.gap; }
    if (this.fallen) return; if (this.next < t - 1) this.next = this.tick = t; // the page was asleep
    while (this.next < t + ahead) { this.eighth(this.next); this.next += E; if (++this.i > 9) { this.i = 0; this.bar = (this.bar + (this.law === 'negative' ? 7 : 1)) % 8; } }
  }
  /** What begins on this eighth. A universe with a law plays by it: backwards, folded in the middle, unfinished. */
  private eighth(t: number) {
    const { i, law, x } = this, b = BARS[this.bar], back = law === 'negative', full = x > 0.62; if (!i) {
      if (!this.alone) { this.pipe(b.p, t, BAR, [0.17, 0.12, 0.1], 0, 0.12); this.pipe(b.p - (b.p > 35 ? 12 : 0), t, BAR, [0.13, 0, full ? 0.06 : 0], 1, 0.12); b.c.forEach((m, k) => this.pipe(m, t, BAR, [0.1, 0.06, 0.04], k % 2, 0.25)); }
      let at = t; const L = back ? [...b.m].reverse() : b.m; L.forEach(([m, n], k) => { if (law !== 'draft' || this.bar % 4 < 3) { this.pipe(m, at, n * 2 * E - 0.03, this.alone ? [0.2, 0, 0] : [0.15, 0.13, 0.05], k % 2, 0.08); if (full) this.pipe(m + 12, at, n * 2 * E - 0.03, [0, 0.06, 0.05], (k + 1) % 2, 0.08); } at += n * 2 * E; });
    }
    if (this.alone || x < 0.12) return; const k = law === 'fold' && i > 4 ? 9 - i : back ? 9 - i : i; if (law === 'draft' && (this.bar * 3 + i * 7) % 10 < 4) return; const v = [0, 3, 6].includes(i) ? 1.25 : 0.9; this.pipe(b.r[RUN[k]], t, E * 0.8, [0.1 * v, 0.075 * v, 0.03 * v], i % 2, 0.015);
  }
}
