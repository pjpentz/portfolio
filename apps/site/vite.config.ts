import { reactRouter } from '@react-router/dev/vite';
import { defineConfig } from 'vite';

// The client manifest tells the build each scene's stylesheets (scene-styles.ts,
// which deletes it afterwards).
export default defineConfig(({ isSsrBuild }) => ({ plugins: [reactRouter()], build: { manifest: !isSsrBuild } }));
