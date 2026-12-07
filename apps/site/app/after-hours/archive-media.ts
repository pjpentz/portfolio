// URLs for Archive project screens and videos, kept separate from photos and Slop machine clips.
const archive = import.meta.glob<string>('../../../../content/media/archive/*.{avif,webp,mp4}', { eager: true, query: '?url&no-inline', import: 'default' });

export const archiveUrl = (file: string) => archive[`../../../../content/media/archive/${file}`] ?? '';
