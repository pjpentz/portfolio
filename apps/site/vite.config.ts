import { reactRouter } from '@react-router/dev/vite';
import { archive, photos, projects, slopTools } from '@portfolio/content';
import { defineConfig } from 'vite';
import { leadDemos } from './lead-demos.ts';

// The client manifest tells the build each scene's files (scene-files.ts,
// which deletes it afterwards). After hours room counts, the last project's
// slug and each page's lead demos are injected at build time so root.tsx
// doesn't pull the full project, archive, photo and slop-machine lists into
// every route's initial bundle.
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [reactRouter()],
  define: {
    __AFTER_HOURS_COUNTS__: JSON.stringify({
      archive: archive.length,
      slop: slopTools.length,
      photos: photos.length,
    }),
    __LAST_PROJECT_SLUG__: JSON.stringify(projects.at(-1)?.slug ?? ''),
    __LEAD_DEMOS__: JSON.stringify(leadDemos(projects, archive)),
  },
  build: { manifest: !isSsrBuild },
}));
