import { playlist } from '@portfolio/content/playlist';
import type { Library } from '@portfolio/ui';

// The playlist's music files, as built URLs. Nothing here loads them: an audio
// element fetches a track only once someone presses play.
//
// Only the playlist's own files are listed, so the other shipped tracks stay out
// of the site's build (the studio still has them all). Change this list with
// content/src/playlist.ts: a song in the playlist that's missing here stops the
// site at once, below, rather than playing silence.
const files = import.meta.glob<string>([
  '../../../content/media/music/lofi-vibes-01.m4a',
  '../../../content/media/music/lofi-guitar-01.m4a',
  '../../../content/media/music/chillstep-strings-01.m4a',
], { eager: true, query: '?url', import: 'default' });

const src = (file: string) => {
  const url = files[`../../../content/media/music/${file}`];
  if (!url) throw new Error(`The playlist has ${file}, but apps/site/app/music.ts doesn't list it.`);
  return url;
};

/** The playlist (content/src/playlist.ts) as Lo-fi's tracks, the genre Music plays, for the music engine (music.setLibrary). */
export const musicLibrary: Library = {
  lofi: playlist.map(track => ({ id: track.file, title: track.file, src: src(track.file), lufs: track.lufs, scale: track.scale })),
};
