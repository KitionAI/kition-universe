/** Is there a recording to play on /explore/? See scripts/explore-song.mjs. */
declare const __SONG__: boolean;
declare module 'virtual:song' {
  const url: string;
  export default url;
}
