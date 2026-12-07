// URLs for Photos web copies, kept separate from Archive and Slop machine media.
const photos = import.meta.glob<string>('../../../../content/media/photos/web/*.avif', { eager: true, query: '?url&no-inline', import: 'default' });

export const photoUrl = (file: string) => photos[`../../../../content/media/photos/web/${file}`] ?? '';
