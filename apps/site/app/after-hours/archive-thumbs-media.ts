// URLs for Archive list thumbnails, kept separate from full archive screens, photos and clips.
const thumbs = import.meta.glob<string>('../../../../content/media/archive/thumbs/*.{avif,webp}', { eager: true, query: '?no-inline', import: 'default' });

export const archiveThumbUrl = (file: string) => thumbs[`../../../../content/media/archive/${file}`] ?? '';
