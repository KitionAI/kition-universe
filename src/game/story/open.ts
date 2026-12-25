import { type Ctx, type Part, $, hold } from '../ui';
import { sound } from '../audio';
import { giant } from '../sky';
import { tall } from '../stage';

export function open(x: Ctx): Part {
  const { stage: s } = x, sheet = x.data.planets.findIndex((p) => p.id === 'sheet');
  const h = hold($('#wake'), 1.3, () => { sound.whoosh(); void x.go('old'); }, (v) => { s.shake = v * v * 2; s.white = v * v * 0.06; });
  let stop = () => {};
  $('#open-snd').onclick = () => sound.set(!sound.on);
  sound.watch((on) => { $('#open-snd').hidden = on; });
  return {
    enter() {
      h.reset(); s.mode = 'space'; s.planets = giant(sheet, [-14, -62, -52]); s.near = sheet; s.cut = 0; s.wave = 1; s.bloom = 0.55;
      Object.assign(s.probe, { on: 1, at: [0, 0, 0], tilt: 1.15, burn: 0, rot: [0.62, 0.1, 0.16] });
      s.fly({ cam: { ro: [5.4, 2.6, 6.0], ta: [0, 0, 0], fl: tall() ? 1.35 : 1.9, sh: tall() ? [0, 0.3] : [0.66, 0.14] }, sun: [0.93, 0.2, -0.18] }, 0);
      stop = s.each(() => { s.probe.rot = [0.62 + Math.sin(s.T * 0.11) * 0.12, 0.1, 0.16 + Math.sin(s.T * 0.07) * 0.06]; });
      if (s.fade < 1) void s.to('fade', 1, 2.2);
    },
    leave() { stop(); s.shake = 0; s.white = 0; s.probe.on = 0; },
  };
}
