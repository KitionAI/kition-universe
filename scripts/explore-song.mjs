// A build with a recording as the music of /explore/, to listen to: EXPLORE_SONG=<file> pnpm build. It goes to
// dist-song/ and is never deployed. Without the variable the organ of src/merge/music.ts plays, and none of
// the code for recordings is in the page.
import path from 'node:path';

export const SONG = process.env.EXPLORE_SONG ? path.resolve(process.env.EXPLORE_SONG) : '';

export const exploreSong = () => ({
  name: 'explore-song',
  config: () => ({ define: { __SONG__: JSON.stringify(Boolean(SONG)) } }),
  resolveId: (id) => (id === 'virtual:song' ? '\0virtual:song' : null),
  load: (id) => (id === '\0virtual:song' ? (SONG ? `export { default } from ${JSON.stringify(`${SONG}?url`)};` : "export default '';") : null),
});
