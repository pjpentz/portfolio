import { reactRouter } from '@react-router/dev/vite';
import { archive, photos, projects, slopTools } from '@portfolio/content';
import { defineConfig } from 'vite';
import { leadDemos } from './lead-demos.ts';

// Modules in packages/ui that stay lazy-loaded on demand (WebGL, Motion, audio visuals).
const LAZY_UI = /\/packages\/ui\/src\/(?:AfterHoursRoom\/RoomLight|HomeHero\/(?:HeroPalms|palms-))/;

// Coded demo playback UI and engine: grouped together so demo pages load one chunk
// instead of half a dozen micro-chunks, while non-demo pages never load it.
const DEMO_PLAYER = /\/packages\/(?:demo-engine\/|ui\/src\/(?:demo\/(?:DemoPlayback|DemoStill|HeroPlayback|StillStage|VideoPlayback|useCoordinatedPlayback|useStageReady|handoff|heroClock|demo-playback|demo-still|hero-playback)|PlayerControls\/|MediaFrame\/))/;

// Shared root chrome, navigation, behaviors, music core and token stylesheets used
// across routes. Consolidating them eliminates ~15 tiny CSS/JS chunks from the critical
// path without pulling in design-system metadata (*.meta.ts, tokens.ts), scenes,
// products, system-viewer, route essays or lazy effects.
const DESIGN_SYSTEM_META = /(?:\/packages\/ui\/src\/(?:meta|manifest)\.ts|\.meta\.ts)$/;
const UI_CORE = /\/(?:packages\/(?:tokens\/(?:src\/(?:fonts\.css|tokens\.css|motion\.ts)|fonts\/)|ui\/src\/(?:AfterHoursRoom\/|Breadcrumbs\/|Button\/|DisplayControl\/|DisplayControls\/|DisplayOptions\/|DisplayRail\/|Icon\/|IconButton\/|Link\/|MetadataItem\/|MusicControl\/|PageIntro\/|PageProgress\/|ProjectIntro\/|ProjectNavigationLink\/|ProjectPagination\/|SectionHeading\/|SidePanel\/|SiteFooter\/|SiteHeader\/|SiteMenu\/|Tooltip\/|behaviors\/|demo\/(?:PlaybackCoordinator|playbackQueue|sceneStylesheets)|music\/|settings\/|cx\.ts))|apps\/site\/app\/(?:scene-files|share|route-prefetch|music|after-hours\/rooms)\.ts|content\/src\/(?:profile|flags|music|playlist)\.ts)/;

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
  environments: {
    client: {
      build: {
        rollupOptions: {
          output: {
            manualChunks(id) {
              const path = id.replaceAll('\\', '/');
              if (path.includes('/node_modules/')) return undefined;
              if (path.includes('/scenes/') || path.includes('/products/') || path.includes('/packages/demo-kit/') || path.includes('/packages/system-viewer/')) return undefined;
              if (path.endsWith('/packages/tokens/src/tokens.ts')) return 'tokens-meta';
              if (LAZY_UI.test(path) || DESIGN_SYSTEM_META.test(path)) return undefined;
              // The demos' shared look imports all of tokens.css; in demo-player it would
              // load a second, render-blocking copy of the tokens after the page's own styles.
              if (path.includes('/packages/demo-engine/src/react/look.css')) return undefined;
              if (DEMO_PLAYER.test(path)) return 'demo-player';
              if (UI_CORE.test(path)) return 'ui-core';
              return undefined;
            },
          },
        },
      },
    },
  },
}));
