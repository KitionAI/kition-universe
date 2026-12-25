// The world of screenshots. Three tries, three honest reasons why pointing at pixels goes wrong.
import { type Ctx, type Part, $, show } from '../ui';
import { sound } from '../audio';

const W = 288, H = 180;
export function old(x: Ctx): Part {
  const { t } = x, c = $<HTMLCanvasElement>('#shot'), g = c.getContext('2d', { willReadFrequently: true })!, bar = $('#wait'), log = $('#log');
  let n = 1, miss = 0, busy = false, ox = 0, oy = 0, rows: string[][] = [], pop = false, panel = false, mark: [number, number] | null = null, run = 0, cur: [number, number] = [90, 98];
  const cols = t('old.col').split('|');
  function paint() {
    g.fillStyle = '#8f949b'; g.fillRect(0, 0, W, H); g.save(); g.translate(ox, oy);
    g.fillStyle = '#d9dbde'; g.fillRect(14, 10, 250, 158); g.fillStyle = '#3d4a63'; g.fillRect(14, 10, 250, 11); g.fillStyle = '#c3c7cd'; g.fillRect(14, 21, 250, 24);
    for (let i = 0; i < 17; i++) { g.fillStyle = ['#8b93a0', '#a4766b', '#7a92a8', '#8f9a7a'][i % 4]; g.fillRect(19 + i * 14.2, 25, 9, 7); g.fillStyle = '#9aa0a9'; g.fillRect(19 + i * 14.2, 35, 9, 2); }
    g.fillStyle = '#f4f4f3'; g.fillRect(14, 45, 250, 123); g.strokeStyle = '#c6c9cd'; g.lineWidth = 1;
    for (let y = 0; y < 9; y++) { g.beginPath(); g.moveTo(14, 45.5 + y * 14); g.lineTo(264, 45.5 + y * 14); g.stroke(); }
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(14.5 + i * 48, 45); g.lineTo(14.5 + i * 48, 168); g.stroke(); }
    g.font = '8px sans-serif'; g.fillStyle = '#3b3b3b'; cols.forEach((s, i) => g.fillText(s, 18 + i * 48, 55));
    rows.forEach((r, i) => { g.fillText(t('old.row', { n: i + 1 }), 18, 69 + i * 14); g.fillText(r[0], 66, 69 + i * 14); g.fillText(r[1], 114, 69 + i * 14); });
    if (panel) { g.fillStyle = '#e6e7e9'; g.fillRect(190, 45, 74, 123); g.fillStyle = '#9ba1a9'; for (let i = 0; i < 8; i++) g.fillRect(196, 52 + i * 13, i % 3 ? 58 : 36, 4); }
    if (pop) { g.fillStyle = '#5a6270'; g.fillRect(70, 72, 140, 52); g.fillStyle = '#eceded'; g.fillRect(71, 80, 138, 43); g.fillStyle = '#444'; g.fillText(t('old.dialog'), 80, 94); g.fillStyle = '#b9bec6'; for (const a of [84, 124, 164]) g.fillRect(a, 104, 34, 12); }
    g.restore();
    const d = g.getImageData(0, 0, W, H), a = d.data; // the picture an AI gets: compressed, noisy, late
    for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { const i = (y * W + q) * 4, z = (Math.random() - 0.5) * 16 + ((((q >> 3) * 31 + (y >> 3) * 57) % 13) - 6); a[i] = a[i] * 0.8 + z + 10; a[i + 1] = a[i + 1] * 0.8 + z + 10; a[i + 2] = a[i + 2] * 0.82 + z + 12; }
    g.putImageData(d, 0, 0);
    if (mark) { g.strokeStyle = '#ff6a2b'; g.beginPath(); g.moveTo(mark[0] - 6, mark[1]); g.lineTo(mark[0] + 6, mark[1]); g.moveTo(mark[0], mark[1] - 6); g.lineTo(mark[0], mark[1] + 6); g.stroke(); }
  }
  const nums = () => { $('#n1').textContent = String(n); $('#n2').textContent = String(miss); $('#cap').textContent = t('old.cap', { n, s: (n * 1.7 + 0.6).toFixed(1) }); };
  function click(px: number, py: number) {
    if (busy || n > 3) return; busy = true; mark = [px, py]; paint(); sound.tick(); log.innerHTML += `<code>click(${Math.round(px * 6.6)}, ${Math.round(py * 6)})</code>`;
    bar.style.transition = 'none'; bar.style.width = '0'; void bar.offsetWidth; bar.style.transition = 'width 1.4s linear'; bar.style.width = '100%'; const mine = run;
    setTimeout(() => {
      if (mine !== run) return; n++; miss++; mark = null; sound.bad();
      if (n === 2) { panel = true; ox = -13; oy = 9; } else if (n === 3) { pop = true; ox = 6; oy = -4; } else { pop = false; ox = -4; oy = 3; rows[1] = ['10098', '608']; show('#old-next', true); $('#old-next').focus({ preventScroll: true }); }
      log.append(t(`old.log${n - 1}`)); log.innerHTML += '<br>'; paint(); nums(); bar.style.transition = 'none'; bar.style.width = '0'; busy = false; x.stats.shots = n; x.stats.misses = miss;
    }, 1450);
  }
  c.parentElement!.addEventListener('pointerdown', (e) => { const r = c.getBoundingClientRect(); click(Math.round(((e.clientX - r.left) / r.width) * W), Math.round(((e.clientY - r.top) / r.height) * H)); });
  c.addEventListener('keydown', (e) => { // the same guess, by keyboard: arrows move the cross, Enter clicks
    const d = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); cur = [cur[0] + d[0], cur[1] + d[1]]; if (!busy) { mark = cur; paint(); } } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(...cur); }
  });
  $('#old-next').onclick = () => void x.go('core');
  return {
    enter() { run++; n = 1; miss = 0; busy = false; ox = oy = 0; rows = [['100', '612'], ['100', '608'], ['98', '640'], ['100', '611'], ['99', '615'], ['100', '609']]; pop = panel = false; mark = null; log.innerHTML = ''; show('#old-next', false); paint(); nums(); x.stage.mode = 'none'; },
    leave() { run++; },
    demo() { let k = 0; const f = () => { if (k++ < 3) { click(80 + k * 9, 97); setTimeout(f, 1700); } }; f(); },
  };
}
