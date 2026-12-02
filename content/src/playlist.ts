// The site's music: one short playlist that Music plays from its one button, in this
// order, then again from the start (Patrick, November 3, 2026). The two Lo-fi songs,
// then the second Chillstep. Picked from the shipped tracks in music.ts, which
// tools/music-ship.ts writes.

import { musicTracks, type MusicTrack } from './music.ts';

export const playlist: readonly MusicTrack[] = [musicTracks.lofi[0], musicTracks.lofi[1], musicTracks.chillstep[1]]
  .filter((track): track is MusicTrack => track !== undefined);
