// The picture of a result: the last moment of the game, how far it got, and a code that opens the same game.
import { encode } from 'uqr';

export const CARD = { w: 1080, h: 1440, cx: 540, cy: 548, s: 452 }, HOT = '#ff7a33';
export interface Words { made: string; score: string; hook: string; title: string; site: string; scan: string; day: string; font: string }
/** Writes the words and the code over a finished picture of the sky. */
export function letter(g: CanvasRenderingContext2D, url: string, t: Words) {
  const { w, h } = CARD, num = '"DIN Alternate", Bahnschrift, system-ui, sans-serif', dark = g.createLinearGradient(0, 980, 0, 1130); dark.addColorStop(0, 'rgba(0,0,0,0)'); dark.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = dark; g.fillRect(0, 980, w, h - 980);
  const put = (s: string, x: number, y: number, size: number, col: string, o: { font?: string; weight?: number; side?: CanvasTextAlign; max?: number } = {}) => { g.textAlign = o.side ?? 'left'; g.fillStyle = col; do g.font = `${o.weight ?? 600} ${size}px ${o.font ?? t.font}`; while (o.max && g.measureText(s).width > o.max && (size -= 2) > 12); g.fillText(s, x, y); };
  const { data, size } = encode(url, { ecc: 'M', border: 3 }), k = Math.max(4, Math.floor(262 / size)), side = k * size, x0 = w - 70 - side, y0 = 1078; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x0, y0, side, side, 14); g.fill(); g.fillStyle = '#000'; data.forEach((row, y) => row.forEach((on, x) => { if (on) g.fillRect(x0 + x * k, y0 + y * k, k, k); }));
  put(t.scan, x0 + side / 2, y0 + side + 40, 27, '#e8e3d8', { side: 'center', weight: 500, max: side + 60 });
  const room = x0 - 70 - 40; put(t.made, 70, 1128, 54, '#fff', { weight: 700, max: room }); put(t.score, 66, 1268, 156, HOT, { font: num, max: room }); put(t.hook, 70, 1326, 30, '#cfcabf', { weight: 500, max: room });
  put(t.title, 70, 1398, 30, '#fff', { weight: 700 }); const at = 70 + g.measureText(t.title).width + 18; put(t.site, at, 1398, 26, '#a8a398', { weight: 500 }); if (t.day) put(t.day, 70, 92, 32, '#fff', { weight: 600 });
}
