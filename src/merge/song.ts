// The music of /explore/: a recording (scripts/explore-song.mjs), in the organ's place. It is one piece from the first
// moment on: no hole stops it, no universe begins it again. It opens up on the way to the hole, is at its fullest in
// the fall, a little softer in the tunnel, and goes on in the next universe. Its end runs into its beginning.

/** The recording on its way: its first part, twenty seconds of it however fast the line is (a longer one would be taken for all of it), and then all of it. */
export interface Tape { head: Promise<ArrayBuffer>; all: Promise<ArrayBuffer> }
const HEAD = 640 * 1024;
export function stream(url: string): Tape {
  let first!: (b: ArrayBuffer) => void; const head = new Promise<ArrayBuffer>((ok) => { first = ok; });
  const load = async () => { const r = (await fetch(url, { priority: 'low' })).body!.getReader(), L: BlobPart[] = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) return new Blob(L).arrayBuffer(); L.push(value); if (n < HEAD && (n += value.length) >= HEAD) void new Blob(L).slice(0, HEAD).arrayBuffer().then(first); } }; const all = load(); all.catch(() => {}); return { head, all };
}
const LAP = 5, SCALE = [0, 4, 7, 9, 12], clamp = (x: number) => Math.min(1, Math.max(0, x));
export class Song {
  private tape: AudioBuffer | null = null; /** the first part, while it plays alone: its sound, and since when */ private part: { g: GainNode; t: number; sec: number } | null = null; private g: GainNode; private f: BiquadFilterNode; /** when the next round begins; 0 before the first */ private next = 0; private asked = false;
  private want = 0.3; private x = 0.3; private last = 0; private at: 'fly' | 'fall' | 'tube' | 'still' = 'fly';
  constructor(private ac: BaseAudioContext, out: AudioNode, wet: AudioNode, file: Tape) {
    this.g = ac.createGain(); this.f = ac.createBiquadFilter(); this.f.type = 'lowpass'; this.f.Q.value = 0.3; this.g.gain.value = 0; this.f.connect(this.g); this.g.connect(out); this.g.connect(wet); const get = (p: Promise<ArrayBuffer>, f: (b: AudioBuffer) => void) => void p.then((b) => ac.decodeAudioData(b)).then(f).catch(() => {}); get(file.head, (b) => { this.tape ??= b; }); get(file.all, (b) => this.whole(b));
  }
  /** All of it is here: it takes over from the first part at the same place, so nobody hears it. When that part is over, it goes on from there. */
  private whole(b: AudioBuffer) { const { part: p, ac } = this; this.tape = b; if (!p) return; const t = ac.currentTime + 0.05, at = Math.min(t - p.t, p.sec), s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.1); if (at < p.sec - 0.2) { p.g.gain.setValueAtTime(1, t); p.g.gain.linearRampToValueAtTime(0, t + 0.1); } const end = t + b.duration - at; g.gain.setValueAtTime(1, end - LAP); g.gain.linearRampToValueAtTime(0, end); s.connect(g); g.connect(this.f); s.start(t, at); this.part = null; this.next = end - LAP; }
  /** One round of the piece; the next one begins while it ends. */
  private round(t: number, tape: AudioBuffer) { const s = this.ac.createBufferSource(), g = this.ac.createGain(), end = t + tape.duration; s.buffer = tape; if (tape.duration < 60) { this.part = { g, t, sec: tape.duration }; this.next = Infinity; s.connect(g); g.connect(this.f); s.start(t); return; } g.gain.setValueAtTime(this.next ? 0 : 1, t); g.gain.linearRampToValueAtTime(1, t + LAP); g.gain.setValueAtTime(1, end - LAP); g.gain.linearRampToValueAtTime(0, end); s.connect(g); g.connect(this.f); s.start(t); this.next = end - LAP; }
  begin(t: number, _key: number, _law = '', _push = 0, alone = false) { this.asked = true; if (!this.last) { /* there from the first moment, not coming up slowly */ this.last = t; this.g.gain.setValueAtTime(0.55, t); this.f.frequency.setValueAtTime(12000, t); } this.at = alone ? 'still' : 'fly'; }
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
