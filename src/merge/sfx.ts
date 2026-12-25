// The sounds of the game, made here. Merges play notes of whatever chord is sounding, so a chain is a tune.
let ac: AudioContext | null = null, out: GainNode, wet: GainNode, noise: AudioBuffer, on = false, chord = 0, beat = 0;
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12), HOME = [[45, 52, 57, 60, 64], [41, 48, 57, 60, 65], [48, 52, 55, 60, 67], [43, 50, 55, 59, 62]], SCALE = [0, 2, 4, 7, 9];
/** a universe has its own four chords: bright, dark, wide, or strange */
const MOODS = [HOME, [[38, 50, 57, 62, 66], [43, 50, 59, 62, 66], [40, 52, 55, 59, 64], [45, 52, 57, 61, 64]], [[40, 47, 55, 59, 64], [36, 48, 55, 59, 64], [45, 52, 57, 60, 67], [35, 47, 54, 59, 62]], [[41, 53, 57, 60, 67], [43, 55, 57, 62, 67], [41, 53, 55, 60, 69], [38, 50, 57, 60, 65]], [[36, 48, 54, 58, 64], [38, 50, 56, 60, 66], [34, 46, 52, 56, 62], [36, 48, 54, 60, 64]]]; let CHORDS = HOME, wind: { f: BiquadFilterNode; g: GainNode; o: GainNode } | null = null;
function start() {
  if (ac) return ac; ac = new AudioContext(); out = ac.createGain(); out.gain.value = 0; const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; out.connect(cp); cp.connect(ac.destination);
  const n = ac.sampleRate * 2.6, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); } const rv = ac.createConvolver(); rv.buffer = ir; wet = ac.createGain(); wet.gain.value = 0.32; wet.connect(rv); rv.connect(out);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setInterval(() => { if (on && ac!.state === 'running') pad(); }, 6400); return ac;
}
const env = (t: number, a: number, peak: number, d: number, send = 1) => { const g = ac!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); if (send) g.connect(wet); return g; };
const tone = (type: OscillatorType, f0: number, f1: number, t: number, a: number, peak: number, d: number, glide = d, send = 1) => { const o = ac!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + glide); o.connect(env(t, a, peak, d, send)); o.start(t); o.stop(t + a + d + 0.05); };
const hiss = (type: BiquadFilterType, f0: number, f1: number, q: number, t: number, a: number, peak: number, d: number) => { const s = ac!.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac!.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d); s.connect(f); f.connect(env(t, a, peak, d)); s.start(t, Math.random()); s.stop(t + a + d + 0.05); };
const play = (f: (t: number) => void) => { if (on && ac) f(ac.currentTime + 0.004); };
function pad() { chord = (chord + 1) % CHORDS.length; play((t) => CHORDS[chord].forEach((m, i) => { const f = ac!.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; const g = env(t + i * 0.08, 2.6, i ? 0.028 : 0.06, 5.2); f.connect(g); for (const dt of [-5, 6]) { const o = ac!.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + 8.2); } })); }
/** the n-th note above the chord that is sounding */
const step = (n: number) => CHORDS[chord][0] + 24 + SCALE[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
export const sfx = {
  get on() { return on; },
  set(v: boolean) { const a = start(); void a.resume(); const first = !on && v; on = v; out.gain.cancelScheduledValues(a.currentTime); out.gain.setTargetAtTime(v ? 0.8 : 0, a.currentTime, 0.1); if (first) pad(); },
  hush(v: boolean) { if (ac && on) void (v ? ac.suspend() : ac.resume()); },
  fire() { play((t) => { tone('sine', 420, 180, t, 0.002, 0.16, 0.12, 0.12, 0); hiss('bandpass', 900, 2600, 1.4, t, 0.01, 0.05, 0.12); }); },
  thud(v: number, k: number) { play((t) => tone('sine', 150 - k * 8, 60, t, 0.002, Math.min(0.26, 0.07 + v * 0.07), 0.12, 0.1, 0)); },
  pop(k: number, combo: number) { play((t) => {
    const m = step(Math.min(combo - 1, 12) + 2), v = Math.min(1, 0.55 + k * 0.06); [[1, 0.16, 0.9], [2, 0.05, 0.5], [2.76, 0.035, 0.35]].forEach(([f, p, d]) => tone('sine', hz(m) * f, hz(m) * f, t, 0.002, p * v, d)); // a bell, higher with the chain
    tone('sine', 300 / (1 + k * 0.22), 90 / (1 + k * 0.16), t, 0.002, 0.26 + k * 0.03, 0.14 + k * 0.045, 0.1 + k * 0.02, k > 5 ? 1 : 0); hiss('bandpass', 1900 / (1 + k * 0.14), 500, 1.1, t, 0.002, 0.10 + k * 0.012, 0.07 + k * 0.03);
    if (k >= 6) { tone('sine', 82, 28, t, 0.004, 0.55 + (k - 6) * 0.09, 0.9 + (k - 6) * 0.3, 0.7); [0, 2, 4].forEach((n, i) => tone('triangle', hz(step(n + 5)), hz(step(n + 5)), t + 0.05 + i * 0.07, 0.004, 0.09, 1.1)); }
  }); },
  sweep() { play((t) => { hiss('bandpass', 500, 5200, 1.2, t, 0.35, 0.3, 0.5); [0, 1, 2, 3, 4, 5, 6, 7].forEach((n, i) => tone('sine', hz(step(n + 3)), hz(step(n + 3)), t + i * 0.045, 0.002, 0.08, 0.6)); }); },
  warn() { const n = performance.now(); if (n - beat < 480) return; beat = n; play((t) => { tone('sine', 62, 44, t, 0.004, 0.5, 0.16, 0.12, 0); tone('sine', 58, 42, t + 0.15, 0.004, 0.34, 0.16, 0.12, 0); }); },
  back() { play((t) => { hiss('bandpass', 3200, 300, 2, t, 0.3, 0.2, 0.15); tone('sawtooth', 160, 760, t, 0.25, 0.05, 0.14, 0.12); }); },
  hole() { play((t) => { tone('sine', 70, 24, t, 0.02, 0.9, 5, 4.4); tone('sawtooth', 42, 90, t, 3.6, 0.12, 0.8, 0.6); hiss('lowpass', 140, 1700, 1.2, t, 3.9, 0.34, 0.35); }); },
  eat(n: number) { play((t) => tone('sine', hz(step(n % 14)), hz(step(n % 14)) * 0.5, t, 0.002, 0.12, 0.35)); },
  warp() { play((t) => { hiss('bandpass', 220, 4200, 0.8, t, 0.45, 0.42, 0.7); tone('sawtooth', 48, 190, t, 0.4, 0.10, 0.6, 0.55); tone('sine', 40, 30, t + 0.42, 0.01, 0.5, 1.1, 0.9); }); },
  bang() { play((t) => { tone('sine', 130, 22, t, 0.003, 1, 3.2, 1.3); hiss('lowpass', 5200, 60, 0.7, t, 0.004, 0.75, 3); [0, 2, 4, 5, 7, 9].forEach((n, i) => tone('triangle', hz(step(n)), hz(step(n)), t + 0.25 + i * 0.09, 0.01, 0.10, 2.4)); }); },
  /** the chords of another universe */
  mood(n: number) { CHORDS = MOODS[n % MOODS.length]; chord = CHORDS.length - 1; if (on && ac) pad(); },
  /** the sound of going, from 0 to 1; it never stops, it only gets quiet */
  going(v: number) { if (!ac || (!wind && (!v || !on))) return; if (!wind) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createGain(), low = ac.createOscillator(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.6; g.gain.value = o.gain.value = 0; low.frequency.value = 46; s.connect(f); f.connect(g); g.connect(out); low.connect(o); o.connect(out); s.start(); low.start(); wind = { f, g, o }; } const t = ac.currentTime; wind.f.frequency.setTargetAtTime(160 + 1500 * v * v, t, 0.2); wind.g.gain.setTargetAtTime(v ? 0.035 + 0.16 * v : 0, t, 0.25); wind.o.gain.setTargetAtTime(v ? 0.05 + 0.10 * v : 0, t, 0.3); },
  fall() { play((t) => { tone('sine', 88, 24, t, 0.4, 0.75, 3.8, 3.4); tone('sawtooth', 36, 150, t, 3.3, 0.11, 0.5, 0.4); hiss('lowpass', 120, 2600, 1.4, t, 3.4, 0.36, 0.35); }); },
  tube(sec: number) { play((t) => { hiss('bandpass', 300, 2400, 0.7, t, sec * 0.8, 0.30, sec * 0.25); hiss('highpass', 5200, 2600, 0.7, t, sec * 0.5, 0.05, sec * 0.5); for (let i = 0; i < 9; i++) tone('sine', hz(step(i * 2)), hz(step(i * 2)), t + (sec * i) / 10, 0.02, 0.05, 1.2); }); },
  arrive() { play((t) => { tone('sine', 110, 34, t, 0.004, 0.8, 1.9, 1.1); hiss('lowpass', 4200, 90, 0.7, t, 0.004, 0.4, 1.8); [0, 2, 4, 7, 9].forEach((n, i) => tone('triangle', hz(step(n)), hz(step(n)), t + 0.06 + i * 0.05, 0.01, 0.08, 2.6)); }); },
  found() { play((t) => [4, 7, 9, 12].forEach((n, i) => { tone('sine', hz(step(n)), hz(step(n)), t + i * 0.09, 0.003, 0.13, 1.1); tone('sine', hz(step(n)) * 2.76, hz(step(n)) * 2.76, t + i * 0.09, 0.002, 0.025, 0.4); })); },
  over() { play((t) => { [7, 4, 2, 0].forEach((n, i) => tone('triangle', hz(step(n) - 12), hz(step(n) - 12.3), t + i * 0.17, 0.01, 0.16, 1.4)); tone('sine', 90, 30, t, 0.01, 0.6, 1.8, 1.4); }); },
};
