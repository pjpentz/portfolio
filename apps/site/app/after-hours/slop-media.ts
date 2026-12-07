// URLs for Slop machine clips and posters, kept separate from Archive and Photos media.
const slop = import.meta.glob<string>('../../../../content/media/slop/*.{mp4,avif}', { eager: true, query: '?url&no-inline', import: 'default' });

export const slopUrl = (file: string) => slop[`../../../../content/media/slop/${file}`] ?? '';
