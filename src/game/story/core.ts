// Wrap the old world, or replace what it stands on.
import { type Ctx, type Part, $, hold, rich, show } from '../ui';
import { sound } from '../audio';
import { near, planetsAt } from '../sky';
import { tall, wait } from '../stage';
import { smooth } from '../gl/math';

export function core(x: Ctx): Part {
  const { stage: s, t, data } = x, me = data.planets.findIndex((p) => p.id === 'sheet'); let stop = () => {}, run = 0, swapped = false;
  const lays = ['khp', 'kca', 'kdm'].map((k) => $(`#lay-${k}`));
  const dig = hold($('#dig'), 2.4, () => void swap(), (v) => { if (!swapped) { s.cut = smooth(v); s.shake = v * (1 - v) * 5; } });
  async function swap() {
    const mine = run; swapped = true; s.shake = 0; s.cut = 1; show('#core-row', false); show('#why', false); $('#core-h').innerHTML = rich(t('core.done.h')); $('#core-p').textContent = t('core.done.p');
    sound.boom(); void s.tween('shake', 1.6, (k) => { s.shake = (1 - k) * 4; }); await s.to('core', 1, 1.3); if (mine !== run) return; lays[2].classList.add('on');
    void s.to('wave', 1.02, 3.4); await wait(1100); if (mine !== run) return; lays[1].classList.add('on'); sound.bell(5); await wait(1100); if (mine !== run) return; lays[0].classList.add('on'); sound.bell(8);
    await wait(900); if (mine !== run) return; show('#core-next', true); $('#core-next').focus({ preventScroll: true });
  }
  $('#wrap').onclick = () => { sound.bad(); show('#why', true); };
  $('#core-next').onclick = () => void x.go('again');
  function place() { // the three labels, each with a line to its layer
    if (tall()) return; const p = s.planet(me); if (!p) return; const c = s.project(p.c), e = s.project([p.c[0], p.c[1] + p.r, p.c[2]]), R = Math.abs(e[1] - c[1]) * 1.035, X = Math.min(c[0] + R * 1.13, innerWidth - 256);
    [[0.62, -0.74], [0.6, -0.14], [0.3, 0.42]].forEach(([a, b], i) => { const l = lays[i].style; l.left = `${X}px`; l.top = `${c[1] + b * R - 10}px`; l.setProperty('--w', `${Math.max(0, X - 12 - (c[0] + a * R))}px`); });
  }
  return {
    enter() {
      run++; swapped = false; s.mode = 'space'; s.planets = planetsAt(data.planets.length, 0); s.planet(me)!.lit = 1; s.near = me; s.cut = s.core = s.wave = 0; s.probe.on = 0; s.bloom = 0.42; dig.reset(); lays.forEach((l) => l.classList.remove('on'));
      show('#core-row', true); show('#why', false); show('#core-next', false); $('#core-h').innerHTML = rich(t('core.h')); $('#core-p').textContent = t('core.p');
      s.fly(near(s.planet(me)!, tall() ? 5.0 : 3.5, tall() ? 0 : 0.4, tall() ? 0.36 : -0.02), 0); stop = s.each(place);
    },
    leave() { run++; stop(); s.shake = 0; },
    demo() { dig.finish(); },
  };
}
