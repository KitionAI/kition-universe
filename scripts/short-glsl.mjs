// Shaders travel to the browser as text. This takes out the comments and the spaces that only people need,
// in development too, so that what is tested is what is sent.
import fs from 'node:fs';

/** The same shader in fewer characters. Lines that begin with # stay lines of their own. */
export function short(src) {
  const out = []; for (const raw of src.replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n')) {
    const line = raw.replace(/\/\/.*$/, '').replace(/\s+/g, ' ').trim(); if (!line) continue;
    if (line.startsWith('#')) { out.push('\n', line, '\n'); continue; }
    // two signs in a row must not become one: a - -b, a + +b
    out.push(' ', line.replace(/ ?([-+]) ([-+])/g, '$1\u0001$2').replace(/ ?([{}()[\];,<>=*/?:&|!+-]) ?/g, '$1').replace(/\u0001/g, ' ').replace(/(?<![\w.])0\.(?=\d)/g, '.'));
  }
  return out.join('').replace(/\n+/g, '\n').replace(/(^|[\n;{}]) /g, '$1').trim() + '\n';
}

export const shortGlsl = () => ({
  name: 'short-glsl', enforce: 'pre',
  load(id) { if (!/\.(glsl|frag|vert)\?raw$/.test(id)) return null; const file = id.replace(/\?raw$/, ''); this.addWatchFile(file); return `export default ${JSON.stringify(short(fs.readFileSync(file, 'utf8')))}`; },
});
