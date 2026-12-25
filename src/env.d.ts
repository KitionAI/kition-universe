/** Is this a build with a recording? See scripts/explore-song.mjs. */
declare const __SONG__: boolean;
declare module 'virtual:song' {
  const url: string;
  export default url;
}
