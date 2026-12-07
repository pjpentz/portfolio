import type { MetaDescriptor } from 'react-router';
import { profile } from '@portfolio/content/profile';

/**
 * A page's title and description, with what link previews and search engines read:
 * its canonical address on the site, and the Open Graph and card tags that show the
 * share image (apps/site/public/og.png: the top of the home page in dark at 1200 x 630, as a wide window shows it, down to the first card's edge).
 */
export function pageMeta({ title, description, path }: { title: string; description: string; path: string }): MetaDescriptor[] {
  const url = new URL(path.replace(/(.)\/$/, '$1'), profile.site).href;
  return [
    { title },
    { name: 'description', content: description },
    { tagName: 'link', rel: 'canonical', href: url },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: profile.name },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { property: 'og:image', content: new URL('/og.png', profile.site).href },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: 'Product design that you can count on' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ];
}
