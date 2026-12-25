// The music of /explore/ is a recording, data/universe.mp3. Its licence lets a site play it but does not let
// anyone hand the file on by itself, so it is not in this repository: public/assets/merge/music-license.txt
// says what it is and where to get it. A build without the file plays the organ of src/merge/music.ts.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const FILE = path.resolve('data/universe.mp3'), NOTE = 'public/assets/merge/music-license.txt';
export const hasSong = () => fs.existsSync(FILE);
/** Is this the recording that the licence note is about? */
export const licensed = (file) => fs.readFileSync(NOTE, 'utf8').includes(createHash('sha256').update(fs.readFileSync(file)).digest('hex'));

export const exploreSong = () => ({
  name: 'explore-song',
  config: () => ({ define: { __SONG__: JSON.stringify(hasSong()) } }),
  resolveId: (id) => (id === 'virtual:song' ? '\0virtual:song' : null),
  load: (id) => (id === '\0virtual:song' ? (hasSong() ? `export { default } from ${JSON.stringify(`${FILE}?url`)};` : "export default '';") : null),
});
