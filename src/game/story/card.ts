// What a level was really about: three facts and the kit's real interface.
import { type Ctx, type Part, $, label, rich } from '../ui';

export function card(x: Ctx): Part {
  const { t, data, stage: s } = x;
  $('#card-next').onclick = () => void x.go('pick');
  return {
    enter(id = 'sheet') {
      const p = data.planets.find((q) => q.id === id)!, r = data.rules.find((q) => q.id === p.rule)!, q = data.questions.find((k) => k.planet === id) ?? { q: r.name, a: r.body }, kit = `Kition ${p.name}`, z = x.stats;
      $('#card-h').innerHTML = rich(t(`card.${id}.h`)); $('#card-did').parentElement!.hidden = !(z.seconds || z.runs || z.mine); $('#card-did').textContent = t(`card.${id}.did`, { s: z.seconds, n: z.runs, a: z.mine, b: z.ai }); $('#card-kit').textContent = kit; $('#card-is').textContent = t(`card.${id}.is`); $('#card-q').textContent = q.q; $('#card-a').textContent = q.a;
      const m = $<HTMLImageElement>('#card-img'); m.src = `${data.img}${id}.webp`; m.alt = t('card.shot', { kit }); $('#card-cap').textContent = m.alt; const a = $<HTMLAnchorElement>('#card-more'); a.hidden = !p.page; a.href = `${data.pages}${id}/`; label('#card-more', t('card.more', { kit }));
      s.bloom = 0.35; void s.tween('fade', 0.8, (k) => { s.fade = 1 - k * 0.45; }); $('#card-next').focus({ preventScroll: true });
    },
    leave() { s.fade = Math.min(s.fade, 0.55); },
  };
}
