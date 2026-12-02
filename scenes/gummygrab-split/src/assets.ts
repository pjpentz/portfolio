import type { Theme } from '@portfolio/demo-engine/react';

/**
 * Patrick's captures of v0.app at 320 wide, October 4, 2026, one set per theme.
 * They are evidence, so they are his original files, only re-encoded by
 * `node tools/images.ts scenes/gummygrab-split/images.json` from `source/`:
 *  - piece 1, which the comparison zooms into, at full resolution and close to lossless;
 *  - piece 4, whose end the capture window shows at up to 100%, at full resolution;
 *  - pieces 2 and 3, which only ever appear at Figma's zoomed-out sizes, at half.
 * Static `new URL()` calls let Vite hash and bundle each file. The scene only
 * renders the current theme's set, so a visitor downloads one.
 */
export type ImageSet = { piece: Record<1 | 2 | 3 | 4 | 5, string>; goFullPage: string };

const light: ImageSet = {
  piece: {
    1: new URL('./assets/light/gummygrab-1.avif', import.meta.url).href,
    2: new URL('./assets/light/gummygrab-2.avif', import.meta.url).href,
    3: new URL('./assets/light/gummygrab-3.avif', import.meta.url).href,
    4: new URL('./assets/light/gummygrab-4.avif', import.meta.url).href,
    5: new URL('./assets/light/gummygrab-5.avif', import.meta.url).href,
  },
  goFullPage: new URL('./assets/light/gofullpage-figma.avif', import.meta.url).href,
};

const dark: ImageSet = {
  piece: {
    1: new URL('./assets/dark/gummygrab-1.avif', import.meta.url).href,
    2: new URL('./assets/dark/gummygrab-2.avif', import.meta.url).href,
    3: new URL('./assets/dark/gummygrab-3.avif', import.meta.url).href,
    4: new URL('./assets/dark/gummygrab-4.avif', import.meta.url).href,
    5: new URL('./assets/dark/gummygrab-5.avif', import.meta.url).href,
  },
  goFullPage: new URL('./assets/dark/gofullpage-figma.avif', import.meta.url).href,
};

/**
 * GummyGrab's pieces by sort number and the GoFullPage shot, for a theme.
 *
 * The GoFullPage images are Figma's own render of Patrick's GoFullPage captures,
 * exported at 1x: Figma keeps at most 4096px of an image, so the 640 × 16296
 * originals come back soft.
 */
export const images = (theme: Theme): ImageSet => (theme === 'dark' ? dark : light);

/** Every image of a theme, to fetch as soon as the scene mounts. */
export const allImages = (theme: Theme) => [...Object.values(images(theme).piece), images(theme).goFullPage];
