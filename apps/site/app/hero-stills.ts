import type { DemoId } from '@portfolio/content';
import type { DemoStillImage, DemoStillProps } from '@portfolio/ui';
import { stillData } from './stills.ts';

// The stills' files, as built URLs, never inlined: a page loads only the one its <picture> picks.
// tools/demo-stills.ts writes both the files and stills.ts.
const files = import.meta.glob<string>('../../../content/media/stills/*.avif', { eager: true, query: '?url&no-inline', import: 'default' });

/**
 * A hero's still where it opens: on its home card or its project page. The two
 * can differ, since a project page plays from the scene's start while a card
 * opens on its resting frame. `priority` fetches it at once: the first hero a
 * visitor sees. Undefined for a demo without one.
 */
export function heroStill(demo: DemoId, place: 'card' | 'page', priority = false): DemoStillProps | undefined {
  const data = stillData[demo];
  if (!data) return undefined;
  const image = (t: string): DemoStillImage => {
    const frame = data.frames[t];
    if (!frame) throw new Error(`stills.ts has no frame at ${t} for ${demo}; run tools/demo-stills.ts again.`);
    const url = (file: string) => {
      const found = files[`../../../content/media/stills/${file}`];
      if (!found) throw new Error(`${file} is missing; run tools/demo-stills.ts again.`);
      return found;
    };
    const sized = (files: Record<'small' | 'large', string>) => ({ small: url(files.small), large: url(files.large) });
    return { shot: frame.shot, crop: frame.crop, light: sized(frame.files.light), dark: sized(frame.files.dark) };
  };
  return { motion: image(data.moments[place]), reduced: image(data.moments.reduced), priority };
}
