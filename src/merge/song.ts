// A recording in the organ's place, on /explore/ only, for a build that is given one (EXPLORE_SONG). It follows
// the flight like the organ does: it opens up on the way to the hole, jumps to its strongest moment when you
// fall, stops at the edge, and begins again in the next universe.

/** Moments of the recording, in seconds: where a universe begins, by turns; the fall; the empty universe. */
const FROM = [0, 19.3], DROP = 76.85, LAST = 106.4, SCALE = [0, 4, 7, 9, 12], clamp = (x: number) => Math.min(1, Math.max(0, x));
export class Song {
  private tape: AudioBuffer | null = null; private now: { s: AudioBufferSourceNode; g: GainNode; f: BiquadFilterNode } | null = null; private late: (() => void) | null = null;
  private want = 0.3; private x = 0.3; private last = 0; private falling = false; private turn = 0;
  constructor(private ac: BaseAudioContext, private out: AudioNode, private wet: AudioNode, url: string) { void fetch(url).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((b) => { this.tape = b; this.late?.(); this.late = null; }).catch(() => {}); }
  private play(t: number, from: number, fade: number) {
    const { ac, tape } = this; if (!tape) { this.late = () => this.play(ac.currentTime + 0.02, from, fade); return; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = tape; s.loop = true; f.type = 'lowpass'; f.Q.value = 0.3; g.gain.setValueAtTime(0, t); s.connect(f); f.connect(g); g.connect(this.out); g.connect(this.wet); s.start(t, from % tape.duration); this.now = { s, g, f }; this.last = t; this.level(t, fade / 3);
  }
  private level(t: number, tau: number) { const o = this.now; if (!o) return; o.g.gain.setTargetAtTime(this.falling ? 0.62 : 0.2 + 0.3 * this.x, t, tau); o.f.frequency.setTargetAtTime(this.falling ? 18000 : 2600 * 7 ** this.x, t, tau); }
  /** A universe begins, or the title, or (`alone`) the universe with nothing in it. */
  begin(t: number, _key: number, _law = '', push = 0, alone = false, fade = 1.2) { this.stop(t, fade); this.falling = false; this.x = this.want; this.play(t, alone ? LAST : FROM[push ? this.turn++ % FROM.length : 0], push ? 0.5 : 1.5); }
  stop(t: number, fade = 0.03) { const o = this.now; this.now = this.late = null; if (!o) return; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, fade / 3); o.s.stop(t + fade * 3 + 0.1); }
  /** Over the edge: straight to where the lowest notes come in. */
  fall(t: number, _sec: number) { this.stop(t, 0.25); this.falling = true; this.play(t, DROP, 0.06); }
  /** How full it should be now, 0 to 1. */
  to(x: number) { this.want = clamp(x); }
  /** Notes that fit every chord of it, for bells. */
  note(n: number) { const k = SCALE.length - 1; return 60 + SCALE[((n % k) + k) % k] + 12 * Math.floor(n / k); }
  pump(t: number) { const dt = Math.min(0.5, Math.max(0, t - this.last)); this.last = t; if (this.falling) return; this.x += (this.want - this.x) * (1 - Math.exp(-dt * 0.9)); this.level(t, 0.12); }
}
