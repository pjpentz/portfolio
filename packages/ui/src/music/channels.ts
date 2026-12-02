import { GENRE_NAMES, type Genre } from './music.ts';

/**
 * The channels Music offers: the familiar one first, then calmest to liveliest.
 * Each is a music.ts genre, named as the engine names it. The site plays Lo-fi's
 * playlist; the studio auditions all four.
 */
export const CHANNELS = ['lofi', 'ambient', 'chillstep', 'house'] as const satisfies readonly Genre[];
export type Channel = (typeof CHANNELS)[number];

export const isChannel = (genre: string): genre is Channel => (CHANNELS as readonly string[]).includes(genre);
export const channelName = (channel: Channel) => GENRE_NAMES[channel];
