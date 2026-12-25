// The music of /explore/: a recording (scripts/explore-song.mjs), in the organ's place. It is one piece from the first
// moment on: no hole stops it, no universe begins it again. It opens up on the way to the hole, is at its fullest in
// the fall, a little softer in the tunnel, and goes on in the next universe. Its end runs into its beginning.

const LAP = 5, SCALE = [0, 4, 7, 9, 12], clamp = (x: number) => Math.min(1, Math.max(0, x));
export class Song {
  private tape: AudioBuffer | null = null; private g: GainNode; private f: BiquadFilterNode; /** when the next round begins; 0 before the first */ private next = 0; private asked = false;
  private want = 0.3; private x = 0.3; private last = 0; private at: 'fly' | 'fall' | 'tube' | 'still' = 'fly';
  constructor(private ac: BaseAudioContext, out: AudioNode, wet: AudioNode, file: Promise<ArrayBuffer>) {
    this.g = ac.createGain(); this.f = ac.createBiquadFilter(); this.f.type = 'lowpass'; this.f.Q.value = 0.3; this.g.gain.value = 0; this.f.connect(this.g); this.g.connect(out); this.g.connect(wet); void file.then((b) => ac.decodeAudioData(b)).then((b) => { this.tape = b; }).catch(() => {});
  }
  /** One round of the piece; the next one begins while it ends. */
  private round(t: number, tape: AudioBuffer) { const s = this.ac.createBufferSource(), g = this.ac.createGain(), end = t + tape.duration; s.buffer = tape; g.gain.setValueAtTime(this.next ? 0 : 1, t); g.gain.linearRampToValueAtTime(1, t + LAP); g.gain.setValueAtTime(1, end - LAP); g.gain.linearRampToValueAtTime(0, end); s.connect(g); g.connect(this.f); s.start(t); this.next = end - LAP; }
  begin(t: number, _key: number, _law = '', _push = 0, alone = false) { this.asked = true; this.last ||= t; this.at = alone ? 'still' : 'fly'; }
  /** Into the tunnel. */
  stop() { this.at = 'tube'; }
  fall() { this.at = 'fall'; }
  /** How full it should be now, 0 to 1. */
  to(x: number) { this.want = clamp(x); }
  /** Notes that fit every chord of it, for bells. */
  note(n: number) { const k = SCALE.length - 1; return 60 + SCALE[((n % k) + k) % k] + 12 * Math.floor(n / k); }
  pump(t: number) {
    const { tape, at } = this; if (!tape || !this.asked) return; if (t > this.next - 0.4) this.round(Math.max(t + 0.05, this.next), tape);
    const dt = Math.min(0.5, Math.max(0, t - this.last)); this.last = t; this.x += (this.want - this.x) * (1 - Math.exp(-dt * 0.9)); const [v, hz, tau] = { fly: [0.38 + 0.18 * this.x, 5000 * 3.6 ** this.x, 2.2], fall: [0.6, 18000, 1.6], tube: [0.5, 7000, 1.2], still: [0.26, 4000, 2] }[at]; this.g.gain.setTargetAtTime(v, t, tau); this.f.frequency.setTargetAtTime(hz, t, tau);
  }
}
