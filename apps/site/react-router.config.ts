import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Config } from '@react-router/dev/config';
import { archive } from '@portfolio/content/archive';
import { profile } from '@portfolio/content';
import { flags } from '@portfolio/content/flags';
import { projectSlugs } from '@portfolio/content/paths';
import { stylesheetsFirst } from './head-order.ts';
import { writeSceneFiles } from './scene-files.ts';

// Static site: every route is prerendered to HTML at build time, then runs as
// one app, so display settings and playing demos survive page changes.
export default {
  ssr: false,
  prerender: [
    '/',
    '/resume',
    '/design-system',
    ...projectSlugs.map(slug => `/work/${slug}`),
    ...(flags.afterHours ? ['/archive', ...archive.map(project => `/archive/${project.id}`), '/photos'] : []),
    ...(flags.afterHours && flags.slopMachine ? ['/side-projects'] : []),
    '/404',
  ],
  // Static hosts have no server for lazy route discovery. The site is small, so load the manifest up front.
  routeDiscovery: { mode: 'initial' },
  // Vercel and Cloudflare Pages both serve /404.html for unknown paths.
  async buildEnd({ reactRouterConfig }) {
    const client = join(reactRouterConfig.buildDirectory, 'client');
    // Each page, the SPA fallback included, asks for its stylesheets before its scripts (head-order.ts).
    for (const name of await readdir(client, { recursive: true })) {
      if (!name.endsWith('.html')) continue;
      const file = join(client, name);
      await writeFile(file, stylesheetsFirst(await readFile(file, 'utf8')));
    }
    await copyFile(join(client, '404', 'index.html'), join(client, '404.html'));
    writeSceneFiles(client);
    // Search engines' map of the site: every prerendered page but the 404, at its address on the site.
    const pages = (Array.isArray(reactRouterConfig.prerender) ? reactRouterConfig.prerender : []).filter(path => path !== '/404');
    const urls = pages.map(path => `  <url><loc>${new URL(path, profile.site).href}</loc></url>`).join('\n');
    await writeFile(join(client, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
    await writeFile(join(client, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', profile.site).href}\n`);
  },
} satisfies Config;
