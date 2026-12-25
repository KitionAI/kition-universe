// Every sound is made here; the game loads no audio files. Silent until the visitor turns it on.
import { clamp } from './gl/math';

let ac: AudioContext | null = null, out: GainNode, wet: GainNode, noise: AudioBuffer, drone: GainNode | null = null;
let on = false; const subs = new Set<(on: boolean) => void>();
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

function start() {
  if (ac) return ac; ac = new AudioContext(); out = ac.createGain(); out.gain.value = 0;
  const cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; out.connect(cp); cp.connect(ac.destination);
  const n = ac.sampleRate * 3, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); }
  const rv = ac.createConvolver(); rv.buffer = ir; wet = ac.createGain(); wet.gain.value = 0.3; wet.connect(rv); rv.connect(out);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  drone = ac.createGain(); drone.gain.value = 0.05; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 210; f.connect(drone); drone.connect(out); drone.connect(wet);
  for (const [m, dt] of [[33, -6], [33, 7], [40, 3], [45, -4]]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = dt; const g = ac.createGain(); g.gain.value = m > 40 ? 0.16 : 0.34; o.connect(g); g.connect(f); o.start(); }
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.06; lg.gain.value = 90; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
  return ac;
}
const env = (t: number, a: number, peak: number, d: number, send = 1) => { const g = ac!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); if (send) g.connect(wet); return g; };
const tone = (type: OscillatorType, f0: number, f1: number, t: number, a: number, peak: number, d: number, glide = d, send = 1) => { const o = ac!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + glide); o.connect(env(t, a, peak, d, send)); o.start(t); o.stop(t + a + d + 0.05); };
const hiss = (type: BiquadFilterType, f0: number, f1: number, q: number, t: number, a: number, peak: number, d: number) => { const s = ac!.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac!.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d); s.connect(f); f.connect(env(t, a, peak, d)); s.start(t); s.stop(t + a + d + 0.05); };
const play = (f: (t: number) => void) => { if (on && ac) f(ac.currentTime + 0.005); };

let rise: { o: OscillatorNode; f: BiquadFilterNode; g: GainNode } | null = null;
export const sound = {
  get on() { return on; },
  get ctx() { return ac; },
  watch(f: (on: boolean) => void) { subs.add(f); f(on); },
  /** call from a click: browsers only start sound then */
  set(v: boolean) { const a = start(); void a.resume(); on = v; out.gain.cancelScheduledValues(a.currentTime); out.gain.setTargetAtTime(v ? 0.85 : 0, a.currentTime, 0.12); subs.forEach((f) => f(v)); },
  tick() { play((t) => { tone('sine', 1500, 900, t, 0.002, 0.10, 0.06, 0.06, 0); }); },
  bad() { play((t) => { tone('triangle', 170, 70, t, 0.003, 0.34, 0.2); hiss('lowpass', 700, 200, 1, t, 0.002, 0.16, 0.09); }); },
  good() { play((t) => [72, 79, 84].forEach((m, i) => tone('sine', hz(m), hz(m), t + i * 0.07, 0.004, 0.13, 0.7))); },
  /** a hold button being pressed: follows how far it is, 0 lets go */
  hold(v: number) {
    if (!on || !ac) return; const t = ac.currentTime;
    if (v > 0.02 && !rise) { const o = ac.createOscillator(); o.type = 'sawtooth'; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6; const g = ac.createGain(); g.gain.value = 0; o.connect(f); f.connect(g); g.connect(out); g.connect(wet); o.start(); rise = { o, f, g }; }
    if (!rise) return; if (v <= 0.02 || v >= 1) { rise.g.gain.setTargetAtTime(0, t, 0.05); rise.o.stop(t + 0.4); rise = null; return; }
    rise.o.frequency.setTargetAtTime(36 + v * 70, t, 0.04); rise.f.frequency.setTargetAtTime(110 + v * v * 1500, t, 0.04); rise.g.gain.setTargetAtTime(0.05 + v * 0.16, t, 0.05);
  },
  boom() { play((t) => { tone('sine', 110, 26, t, 0.004, 1.0, 2.2, 0.9); hiss('lowpass', 1800, 60, 0.7, t, 0.01, 0.6, 2.4); hiss('bandpass', 300, 2600, 1.2, t + 0.1, 1.2, 0.16, 1.6); }); },
  whoosh() { play((t) => { hiss('bandpass', 240, 1500, 0.8, t, 0.7, 0.2, 0.9); }); },
  /** the n-th planet lights up, or the n-th step works */
  bell(n: number) { const S = [57, 60, 62, 64, 67]; const m = S[n % 5] + 12 * Math.floor(n / 5); play((t) => { [[1, 0.13, 1.6], [2.76, 0.05, 0.8], [5.4, 0.018, 0.4]].forEach(([k, a, d]) => tone('sine', hz(m) * k, hz(m) * k, t, 0.002, a, d)); }); },
  clunk() { play((t) => { hiss('bandpass', 900, 500, 3, t, 0.001, 0.5, 0.07); [196, 523, 811, 1307].forEach((f, i) => tone('triangle', f, f * 0.985, t, 0.001, 0.16 / (i + 1), 0.28 - i * 0.05)); tone('sine', 90, 50, t, 0.002, 0.5, 0.16); }); },
  rewind(sec: number) { play((t) => { hiss('bandpass', 3200, 300, 2, t, sec * 0.8, 0.22, sec * 0.25); tone('sawtooth', 900, 70, t, sec * 0.7, 0.05, sec * 0.35, sec * 0.3); }); },
  power() { play((t) => { [45, 52, 57, 61, 64].forEach((m, i) => tone('sawtooth', hz(m) * 0.5, hz(m), t + i * 0.05, 1.1, 0.035, 2.6, 0.6)); tone('sine', 50, 100, t, 0.6, 0.3, 1.6, 0.4); }); },
  engine(sec: number) { play((t) => { hiss('lowpass', 90, 900, 0.8, t, sec * 0.5, 0.7, sec * 0.6); tone('sine', 40, 62, t, sec * 0.4, 0.4, sec * 0.7); }); },
};

// ── the song: four orbits, sixteen steps, scheduled ahead so it never stumbles ──
export type Song = number[][];
const BASS = [45, 45, 41, 43], BELL = [69, 72, 76, 79, 81, 76, 72, 74];
export function note(track: number, step: number, t: number, bar: number, vol = 1) {
  if (!ac) return;
  if (track === 0) { tone('sine', 150, 42, t, 0.002, 0.8 * vol, 0.4, 0.13, 0); hiss('highpass', 3000, 2000, 1, t, 0.001, 0.05 * vol, 0.02); }
  else if (track === 1) hiss('highpass', 7800, 9000, 1, t, 0.001, 0.16 * vol, step % 4 === 2 ? 0.14 : 0.05);
  else if (track === 2) { const m = BASS[bar % 4]; tone('sawtooth', hz(m), hz(m), t, 0.004, 0.10 * vol, 0.42, 0.42, 0); tone('sine', hz(m - 12), hz(m - 12), t, 0.004, 0.32 * vol, 0.45, 0.45, 0); }
  else { const f = hz(BELL[(step + bar * 3) % 8]); [[1, 0.15, 1.5], [2.76, 0.055, 0.7], [5.4, 0.02, 0.35]].forEach(([k, a, d]) => tone('sine', f * k, f * k, t, 0.002, a * vol, d)); }
}
export class Player {
  bpm = 104; vol = 1; playing = false; private next = 0; private n = 0; private timer = 0; private q: { t: number; n: number }[] = [];
  constructor(public song: () => Song) {}
  start(vol = 1) { if (this.playing || !ac) return; this.vol = vol; this.playing = true; this.n = 0; this.next = ac.currentTime + 0.06; this.q = []; const step = 60 / this.bpm / 4; this.timer = window.setInterval(() => { while (this.next < ac!.currentTime + 0.14) { const s = this.n % 16, bar = Math.floor(this.n / 16); if (on) this.song().forEach((r, k) => { if (r.includes(s)) note(k, s, this.next, bar, this.vol); }); this.q.push({ t: this.next, n: this.n }); this.next += step; this.n++; } }, 40); }
  stop() { this.playing = false; clearInterval(this.timer); }
  /** where the sound is now, in steps, with the fraction */
  get pos() { if (!this.playing || !ac) return 0; const t = ac.currentTime; while (this.q.length > 1 && this.q[1].t <= t) this.q.shift(); const h = this.q[0]; return h ? h.n + clamp((t - h.t) / (60 / this.bpm / 4)) : 0; }
}
