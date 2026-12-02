import { lazy, type ComponentType } from 'react';
import type { Theme } from '@portfolio/demo-engine/react';

/**
 * Two views kept in the private repo only: Options, where design questions are
 * weighed on the real site, and Archive, the experiments set aside. The public copy
 * leaves them out (tools/publish.ts), so the studio finds them with import.meta.glob
 * and shows them only where they're there.
 */
type ArchiveView = ComponentType<{ theme: Theme }>;
type OptionsView = ComponentType<{ theme: Theme; onTheme: (theme: Theme) => void }>;

const views = import.meta.glob<{ ArchiveStudio?: ArchiveView; OptionsStudio?: OptionsView }>(['./archive/ArchiveStudio.tsx', './options/OptionsStudio.tsx']);
const archive = views['./archive/ArchiveStudio.tsx'];
const options = views['./options/OptionsStudio.tsx'];

export const ArchiveStudio = archive ? lazy(() => archive().then(module => ({ default: module.ArchiveStudio as ArchiveView }))) : null;
export const OptionsStudio = options ? lazy(() => options().then(module => ({ default: module.OptionsStudio as OptionsView }))) : null;
