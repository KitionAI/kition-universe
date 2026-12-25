// The worlds are the kits. Ten of them make a universe; the two sets take turns, so two games show all
// sixteen. Each one keeps the size and the ground of its place, and is coloured like its own icon.
export interface KitWorld { id: string; name: string; hue: string; /** how much of its ground takes the colour of the kit */ dye: number }
const K = (id: string, hue: string, dye: number, name = id[0].toUpperCase() + id.slice(1)): KitWorld => ({ id, name, hue, dye });
export const SETS: KitWorld[][] = [
  [K('film', '#2d2f3a', 0.3), K('cad', '#3f6690', 0.8, 'CAD'), K('motion', '#a93fd9', 0.55), K('pdf', '#df3a2c', 0.45, 'PDF'), K('board', '#f2a900', 0.75), K('sheet', '#1f9d4c', 0.15), K('doc', '#2b5cd9', 0.2), K('photo', '#0a96d1', 0.6), K('scene', '#c47a32', 0.6), K('slide', '#f2701a', 0.5)],
  [K('film', '#2d2f3a', 0.3), K('cad', '#3f6690', 0.8, 'CAD'), K('note', '#5645d4', 0.75), K('html', '#c65b32', 0.4, 'HTML'), K('layout', '#d62a88', 0.98), K('vector', '#7fc010', 0.95), K('doc', '#2b5cd9', 0.2), K('table', '#0f9a8c', 0.88), K('design', '#00a676', 0.92), K('slide', '#f2701a', 0.5)],
];
/** Every kit once, on the ground of its place. */
export const WORLDS = SETS.flatMap((s) => s.map((kit, t) => ({ kit, t }))).filter((q, i, L) => L.findIndex((p) => p.kit.id === q.kit.id) === i);
export const ALL = [...new Set(SETS.flat().map((k) => k.id))];
/** #rrggbb as light */
export const light = (h: string) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

/** The kits' own icons without their tile, as one white sheet of 4 by 4: coloured is solid, white is cut out. */
export async function icons(): Promise<HTMLCanvasElement> {
  const files = import.meta.glob<string>('./icons/*.svg', { query: '?raw', import: 'default', eager: true });
  const N = 256, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!; c.width = c.height = N * 4;
  await Promise.all(ALL.map(async (id, i) => { const svg = files[`./icons/${id}.svg`].replace(/(<svg[^>]*>)<rect[^>]*\/><rect[^>]*\/>/, '$1').replace('<svg ', `<svg width="${N}" height="${N}" `), m = new Image(); m.src = `data:image/svg+xml,${encodeURIComponent(svg)}`; await m.decode(); g.drawImage(m, (i % 4) * N, (i >> 2) * N, N, N); }));
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const lo = Math.min(a[i], a[i + 1], a[i + 2]) / 255, lum = (a[i] * 0.3 + a[i + 1] * 0.55 + a[i + 2] * 0.15) / 255, w = Math.min(1, Math.max(0, (lo - 0.78) / 0.17)); a[i + 3] = a[i + 3] * (1 - w) * (1 - 0.45 * Math.max(0, lum - 0.42)); a[i] = a[i + 1] = a[i + 2] = 255; } g.putImageData(d, 0, 0); return c;
}
