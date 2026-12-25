// The same job in the new world: the thing itself is in front of you, so one step does it.
import { type Ctx, type Part, $, rich, show } from '../ui';
import { sound } from '../audio';
import { near } from '../sky';
import { tall } from '../stage';

export function again(x: Ctx): Part {
  const { stage: s, t, data } = x, me = data.planets.findIndex((p) => p.id === 'sheet'), box = $('#objs'), cols = t('old.col').split('|');
  const rows = [['100', '612'], ['100', '608'], ['98', '640'], ['100', '611'], ['99', '615'], ['100', '609']];
  function fix() {
    const b = box.querySelector('button')!; const r = b.parentElement!; b.outerHTML = `<b>${cols[1]} 100</b>`; r.classList.add('ok'); sound.good(); x.call('sheet_run  range.setValues  { range: "B4", values: [[100]] }');
    $('#again-h').innerHTML = rich(t('again.done.h')); $('#again-p').textContent = t('again.done.p'); $('#v1').textContent = String(x.stats.shots || 4); $('#v2').textContent = String(x.stats.misses || 3); show('#versus', true); show('#again-next', true); $('#again-next').focus({ preventScroll: true });
    const p = s.planet(me); if (p) void s.tween('beat', 1.4, (k) => { p.beat = (1 - k) * 0.8; });
  }
  $('#again-next').onclick = () => void x.go('pick', 'reveal');
  return {
    enter() {
      box.innerHTML = rows.map((r, i) => `<div><span>${t('old.row', { n: i + 1 })}</span>${i === 2 ? `<button type="button"><small>${cols[1]}</small><b>${r[0]}</b></button>` : `<span><small>${cols[1]}</small><b>${r[0]}</b></span>`}<span><small>${cols[2]}</small><b>${r[1]}</b></span></div>`).join('');
      box.querySelector('button')!.onclick = fix; $('#again-h').innerHTML = rich(t('again.h')); $('#again-p').textContent = t('again.p'); show('#versus', false); show('#again-next', false);
      s.core = 1; s.wave = 1.02; void s.to('cut', 0, 1.6); const p = s.planet(me); if (p) void s.fly(near(p, tall() ? 10.5 : 3.1, tall() ? 0 : 0.52, tall() ? 0.7 : 0), 1.9);
    },
    demo() { box.querySelector('button')?.click(); },
  };
}
