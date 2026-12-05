// URLs for After hours images. Vite fingerprints each file at build time; a page
// asks for one by its file name in content/media.

const archive = import.meta.glob<string>('../../../../content/media/archive/*.{avif,webp,mp4}', { eager: true, query: '?url&no-inline', import: 'default' });
// The Archive list's thumbnails, asked for as thumbs/<file>. Most are under Vite's
// 4 KB inline limit; they stay files rather than data in the script every After
// hours page loads. The sources they're made from (archive/sources) never ship.
const thumbs = import.meta.glob<string>('../../../../content/media/archive/thumbs/*.{avif,webp}', { eager: true, query: '?no-inline', import: 'default' });
const photos = import.meta.glob<string>('../../../../content/media/photos/web/*.avif', { eager: true, query: '?url&no-inline', import: 'default' });

export const archiveUrl = (file: string) => archive[`../../../../content/media/archive/${file}`] ?? thumbs[`../../../../content/media/archive/${file}`] ?? '';
export const photoUrl = (file: string) => photos[`../../../../content/media/photos/web/${file}`] ?? '';

const slop = import.meta.glob<string>('../../../../content/media/slop/*.{mp4,avif}', { eager: true, query: '?url&no-inline', import: 'default' });
export const slopUrl = (file: string) => slop[`../../../../content/media/slop/${file}`] ?? '';
